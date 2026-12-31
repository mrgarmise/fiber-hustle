"""Evidence-driven cleanup of English root and affix pools; never strip by substring alone."""
import collections, csv, json, re, hashlib
from urllib.parse import quote
from pathlib import Path

def cleanup(pools, source, surface, link):
    def norm(x): return surface(x,'root','English') if isinstance(x,str) else None
    def components(t, simple=False):
        a=t.get('args',{}); name=t.get('name','')
        if simple:
            if name not in {'ety-prefix','ety-suffix','ety-affix','word parts','confix'}: return []
            keys=sorted(int(k) for k in a if k.isdigit() and int(k)>0)
            return [a[str(k)] for k in keys if a[str(k)] not in {'en','English',''}]
        if name not in {'af','affix','prefix','suffix','suf','surf','surface analysis','compound','confix'}: return []
        # +suf/+pre surface analysis templates have a leading operation.
        start=3 if a.get('1','').startswith('+') and a.get('2')=='en' else 2
        if a.get(str(start-1))!='en':return []
        keys=sorted(int(k) for k in a if k.isdigit() and int(k)>=start)
        return [re.split(r'[<#]',a[str(k)])[0] for k in keys]
    # Exact spelling or limited English orthographic alternations, with an actual documented edge.
    def matches(b,w,m,t):
        if not b or not w or not m or b==w or len(b)<2 or len(w)<len(b) or len(w)<=len(m): return False
        if t=='prefix': return w==m+b or w==m+'-'+b
        if t!='suffix':return False
        stems={b}
        if b.endswith('e') and len(b)>2:stems.add(b[:-1])
        if b.endswith('y') and len(b)>2:stems.update({b[:-1]+'i',b[:-1]})
        if b[-1] not in 'aeiouy' and len(b)>2:stems.add(b+b[-1])
        if b.endswith('ie'):stems.add(b[:-2]+'y')
        return any(w==v+m or w==v+'-'+m for v in stems)
    original={k:set(v) for k,v in pools.items()}
    original_root_rows=dict(pools['root'])
    seeded={k:{w for w,rows in v.items() if any(row[2].startswith('original Word Machine') for row in rows)} for k,v in pools.items()}
    explicit=collections.defaultdict(set); morph=collections.defaultdict(set); defs=collections.defaultdict(list); inflections=collections.defaultdict(set); gloss_inflections=collections.defaultdict(set); morph_all=collections.defaultdict(set); compounds=collections.defaultdict(set)
    # Independently attested lexical meanings can distinguish short-affix homographs.
    protect={'butter','vapor','understand','uncle','father','mother','sister','winter','water','happy'}
    audit={k:{} for k in pools}; added={}; conflicts=[]; omitted={}
    for d in map(json.loads,(source/'simple_english.jsonl').open()):
        if d.get('lang')!='English':continue
        w=norm(d.get('word')); pos=d.get('pos','')
        if not w:continue
        # Simple Wiktionary often expresses inflection through glosses rather than form_of metadata.
        for sense in d.get('senses',[]):
            for g in sense.get('glosses',[]):
                inf=re.match(r'^(?:the |a )?(?:past tense(?: and past participle)?|past participle|present participle|third[- ]person singular(?: present tense)?|plural|comparative|superlative)(?: form)? of ([A-Za-z][A-Za-z-]*)[.!]?(?:$|\s)',g.strip(),re.I)
                if inf:
                    b=norm(inf.group(1))
                    if b and b!=w:gloss_inflections[w].add(b)
        # Independent lexical definitions for documented missing bases.
        for s in d.get('senses',[]):
            for entry in s.get('form_of',[]):
                b=norm(entry.get('word')) if isinstance(entry,dict) else None
                if b and b!=w:inflections[w].add(b)
            if s.get('form_of') or s.get('alt_of') or set(s.get('tags',[]))&{'form-of','alt-of','obsolete-form'}:continue
            glosses=s.get('glosses',[])
            if glosses and isinstance(glosses[0],str) and glosses[0].strip() and not re.match(r'^(?:the |a )?(?:plural|past tense|present participle|comparative|superlative|third.person singular)\b',glosses[0],re.I):
                defs[w].append([d['word'],'English','documented lexical base ('+pos+')',' '.join(glosses[0].split())[:260],link(d['word'],'English',True),''])
                break
        for t in d.get('etymology_templates',[]):
            c=components(t,True); name=t.get('name')
            if name=='compound':
                a=t.get('args',{}); pieces=tuple(norm(a[k]) for k in sorted((k for k in a if k.isdigit()),key=int) if a[k] not in {'en','English',''})
                if len(pieces)>=2 and all(pieces):compounds[w].add(pieces)
                continue
            if name=='ety-prefix' and len(c)==2: base=c[1]
            elif name=='ety-suffix' and len(c)==2: base=c[0]
            elif name=='ety-affix' and len(c)==3:base=c[1]
            elif name=='word parts' and len(c)>1:
                bare=[x for x in c if not x.startswith('-') and not x.endswith('-')]
                if len(bare)!=1:continue
                base=bare[0]
            else:continue
            b=norm(base)
            if b and b!=w and len(b)>1 and len(b)<=len(w):explicit[w].add(b)
    f=source/'eng.derivational.v1.tsv'
    for row in csv.reader(f.open(),delimiter='\t'):
        if len(row)!=6:continue
        b,w,_,_,m,t=row; b,w,m=norm(b),norm(w),norm(m)
        # Complete graph also includes intermediate forms absent from the original bank,
        # and the documented -ion -> -ive stem alternation (e.g. argumentative).
        if t in ('prefix','suffix') and b and w and m and m in original[t]:
            extended=matches(b,w,m,t) or (t=='suffix' and m=='ive' and b.endswith('ion') and w==b[:-3]+m)
            if extended:morph_all[w].add((b,m,t))
        if matches(b,w,m,t) and m in original[t] and (b in defs or any(b in v for v in original.values())):
            morph[w].add((b,m,t))
    # Graph resolution: direct dictionary analyses outrank corroborating MorphyNet;
    # conflicting terminal bases are held, not guessed. Prefer shortest unambiguous path only.
    def options(w):
        if w in protect:return set()
        if w not in original['root'] and len(inflections.get(w,()))==1:return inflections[w]
        if explicit.get(w):return explicit[w]
        choices=set()
        for b,m,t in morph.get(w,()):
            if len(m)<=2:
                target=' '.join(row[3].lower() for row in original_root_rows.get(w,defs.get(w,[])))
                base=' '.join(row[3].lower() for row in original_root_rows.get(b,defs.get(b,[])))
                target_words=set(re.findall(r'[a-z]+',target))-{w}
                base_words=set(re.findall(r'[a-z]+',base))-{b}
                shared={x for x in target_words & base_words if len(x)>4}
                if b not in target_words and not shared:continue
            choices.add(b)
        return choices
    def resolve(w,path=()):
        if w in seeded['root'] or w in protect:return w
        if w in path or len(path)>=12:return None
        opts=options(w)
        if not opts:return w
        targets={resolve(b,(*path,w)) for b in opts}
        return next(iter(targets)) if len(targets)==1 and None not in targets else None
    for w in sorted(original['root']):
        if w in seeded['root']:continue
        if not options(w):continue
        base=resolve(w)
        if not base or base==w:
            conflicts.append(w);continue
        source_kind='Simple English Wiktionary etymology' if w in explicit else 'MorphyNet English derivational relation'
        audit['root'][w]={'base':base,'direct_bases':sorted(options(w)),'evidence':source_kind}
        del pools['root'][w]
        if base not in original['root'] and base not in pools['root']:
            if defs.get(base):
                pools['root'][base]=sorted(defs[base])[:3]
                added[base]='independent English definition'
            elif any(base in pools[k] for k in ('prefix','suffix')):
                k=next(k for k in ('prefix','suffix') if base in pools[k])
                pools['root'][base]=[list(row[:2])+['documented combining base',*row[3:]] for row in sorted(pools[k][base])[:3]]
                added[base]='independent English combining-form definition'
            else:
                # Do not introduce uncertain stems or inflected forms lacking their own
                # eligible English definition. Record removal and omitted base for audit.
                omitted[base]='no independent English gloss'
    # Affix cleanup: remove surface compounds of two meaningful word parts, but
    # not ordinary combining-vowel variants (-o-, -i-, -a-, etc.).
    linking={'o','a','e','i','u','y'} # only when explicitly marked as interfix below
    for pool,filename in [('prefix','prefixes'),('suffix','suffixes')]:
        records=list(map(json.loads,(source/(filename+'.jsonl')).open()))
        inflection=re.compile(r'^(?:the )?(?:plural|past tense|past participle|present participle|comparative|superlative|third.person singular)(?: and \w+)?(?: form)? of [-\w]',re.I)
        gloss_by_form=collections.defaultdict(list)
        for d in records:
            if d.get('lang')=='English':
                gloss_by_form[norm(d.get('word'))].extend(g for se in d.get('senses',[]) for g in se.get('glosses',[]))
        for d in records:
            w=norm(d.get('word'))
            if w not in original[pool] or d.get('lang')!='English':continue
            removal=None
            for t in d.get('etymology_templates',[]):
                c=components(t)
                if not c:continue
                meaningful=[norm(x) for x in c if not (x.startswith('-') and x.endswith('-') and norm(x) in linking)]
                meaningful=[x for x in meaningful if x and x!=w]
                # Some Wiktionary templates leave the base blank. Only accept a
                # supplied semantic ending when a matching, independently listed stem exists.
                if len(meaningful)>=2:
                    # Exclude non-compositional historical blends and coincidental forms.
                    first,last=meaningful[0],meaningful[-1]
                    compositional=(w==''.join(meaningful) or matches(first,w,last,'suffix') or matches(last,w,first,'prefix') or
                        (len(first)>=3 and len(last)>=2 and w.startswith(first[:-1]) and w.endswith(last)) or
                        (len(first)>=3 and len(last)>=3 and w.startswith(first) and w.endswith(last[:-1])))
                    if not compositional and not (first in original['suffix'] and last in original['suffix'] and len(first)>=3 and len(last)>=2 and w.startswith(first[:2]) and w.endswith(last[-2:])):continue
                    removal={'parts':meaningful,'evidence':'English Wiktionary '+t['name']+' analysis'}
                    break
                if len(meaningful)==1 and pool=='suffix' and t['name'] in {'af','affix','suffix','suf'}:
                    m=meaningful[0]
                    if m in original['suffix'] and len(m)>1 and w.endswith(m) and len(w)-len(m)>=3:
                        b=w[:-len(m)]
                        if b in original['root'] or b in original['prefix'] or b in original['suffix']:
                            removal={'parts':[b,m],'evidence':'English Wiktionary affix analysis with attested stem'}
                            break
            if not removal:
                # Explicit lexical inflection of another affix; not a separate element.
                for s in d.get('senses',[]):
                    for g in s.get('glosses',[]):
                        if inflection.match(g) and all(inflection.match(x) for x in gloss_by_form[w]):
                            removal={'parts':[],'evidence':'English Wiktionary inflection gloss: '+g[:140]};break
                    if removal:break
            if removal:audit[pool][w]=removal
        # Cross-check independent English morphological relations. Avoid short homographs,
        # connecting-vowel forms, and unrelated matches (both pieces must be listed).
        for w in sorted(original[pool]):
            if w in audit[pool] or w in seeded[pool]:continue
            for b,m,t in sorted(morph.get(w,())):
                if len(b)<3 or len(w)<5 or m in {'o','a','e','i','u','s'} or (t=='suffix' and m not in original['suffix']) or (t=='prefix' and m not in original['prefix']):continue
                if b not in original['root'] and b not in original['prefix'] and b not in original['suffix']:continue
                audit[pool][w]={'parts':[b,m] if t=='suffix' else [m,b],'evidence':'MorphyNet documented English derivation; both pieces attested'}
                break
        # Keep the original elementary grammatical morphemes; some have a
        # historical etymology but are synchronically single productive affixes.
        for w in {'ity','ist','tion','ism','able','al','ous','ic','ive','ance','ence','ment','er','ful','less','ize','oid','ology','scope','meter','arium','ette','osis'} & seeded[pool]:
            audit[pool].pop(w,None)
        for w in audit[pool]:del pools[pool][w]
    # Cross-role evidence: a documented composed ending is not an elementary
    # lexical root either, when its base is already a verified root and the
    # documented decomposition reaches it unambiguously.
    def affix_base(w,path=()):
        if w in path:return None
        if w in audit['suffix']:
            parts=audit['suffix'][w]['parts']
            if len(parts)>=2:
                return affix_base(parts[0],(*path,w))
        if w in audit['prefix']:
            parts=audit['prefix'][w]['parts']
            if len(parts)>=2:
                return affix_base(parts[-1],(*path,w))
        if w in audit['root']:return audit['root'][w]['base']
        return w if w in pools['root'] else None
    for w in sorted(set(pools['root']) & (set(audit['prefix']) | set(audit['suffix']))):
        if w in seeded['root'] or w in protect or len(w)<5:continue
        b=affix_base(w)
        if b and b!=w and b in pools['root']:
            audit['root'][w]={'base':b,'direct_bases':[b],'evidence':'English affix decomposition with verified lexical root'}
            del pools['root'][w]
    # Retain genuinely simple curated seed entries; roots are expressly protected by resolution.
    for w,v in audit['root'].items():
        b=v['base'];seen={w}
        while b in audit['root'] and b not in seen:
            seen.add(b);b=audit['root'][b]['base']
        v['base']=b
    from deep_cull import deep_cull
    refinement=deep_cull(pools,original,original_root_rows,seeded,protect,explicit,morph_all,defs,compounds,gloss_inflections,audit,omitted)
    for b in refinement['newly_added']:added[b]='independent English definition (extended cleanup)'
    added={b:why for b,why in added.items() if b in pools['root']}
    conflicts=[w for w in conflicts if w in pools['root']]
    assert not (set(audit['root']) & set(pools['root']))
    assert all((v['base'] in pools['root'] or v['base'] in omitted) if v['base'] else all(b in pools['root'] or b in omitted for b in v.get('parts',[])) for v in audit['root'].values())
    assert all(not (set(audit[k]) & set(pools[k])) for k in pools)
    report={'removed':{k:len(v) for k,v in audit.items()},'added_roots':len(added),'unverified_bases_not_added':len(omitted),'ambiguous_roots_retained':len(conflicts),'retained_connecting_vowel_forms':True,'extended_cleanup':refinement,'examples':{k:dict(list(sorted(v.items()))[:12]) for k,v in audit.items()}}
    data={'summary':report,'removed':audit,'added':added,'omitted_unverified_bases':omitted,'ambiguous_roots_retained':conflicts}
    return data,{'name':'morphynet_english_derivational','url':'https://raw.githubusercontent.com/kbatsuren/MorphyNet/main/eng/eng.derivational.v1.tsv','sha256':hashlib.sha256(f.read_bytes()).hexdigest(),'raw_bytes':f.stat().st_size,'source_records':sum(1 for _ in f.open()),'license':'CC BY-SA 3.0','attribution':'K. Batsuren, G. Bella, F. Giunchiglia, MorphyNet (2021), https://github.com/kbatsuren/MorphyNet'}
