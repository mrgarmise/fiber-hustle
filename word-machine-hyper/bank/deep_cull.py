"""Second-pass morphology: trace intermediate derivations and documented compounds."""
import collections,re

def deep_cull(pools, original, original_root_rows, seeded, protect, explicit, morph_all, defs, compounds, inflections, audit, omitted):
    roots=pools['root']
    before=set(roots)
    keep=seeded['root']|protect|{
        # Independent common-word senses not represented by apparent suffixes.
        'master','letter','corner','flower','power','tower','paper','silver','river','cover',
        'rather','other','brother','feather','weather','leather','hunger','anger',
        'sugar','grammar','hammer','summer','winner','witness','harness','copper',
        'carpet','scarlet','market','target','planet','garnet','rocket','ticket',
        'pocket','jacket','blanket','basket','tennis','article','circle','uncle',
        'people','table','cable','fable','stable','vegetable','apple','maple',
        'orange','engine','machine','medicine','native','active','relative',
        'hospital','animal','mineral','capital','general','real','ideal','normal',
        'formal','moral','oral','royal','loyal','local','legal','vital','rival',
        'left','right','found','saw','fell','rose','lay','bore','bound','mushroom','little','pretty','city','pity','pupil','pencil','piano','vision','version',
        'reveal','remain','repair','receive','return','repeat','refer','reserve',
        'retire','resort','reform','remote','relish','rebel','report','result',
        'record','reduce','refuse','remove','replace','respect','release','rely',
        'compliment','complement','competition','compromise','discuss','display','discourse','dispute','disease','discover','dismay',
        'mistake','mister','mist','miss','mice','nice','rice','ice','slice','price',
        'inside','outside','perhaps','because','always','already','almost','alone',
        'before','behind','between','below','above','across','around','along',
    }
    # Previously culled forms are still usable as intermediate nodes.
    known=set(original['root'])|set(defs)|set(original['prefix'])|set(original['suffix'])|set(inflections)
    stop={'about','after','again','being','could','every','first','given','having','other','people','place','something','someone','sometimes','there','these','thing','things','those','where','which','while','would','without','their','means','usually','often','person','different'}
    def words(w):
        rows=original_root_rows.get(w,defs.get(w,[]))
        return set(re.findall(r"[a-z]+",' '.join(row[3].lower() for row in rows)))-{w}
    def token_forms(w):
        f={w,w+'s',w+'es',w+'ed',w+'ing',w+'er',w+'ers'}
        if w.endswith('e'):f|={w[:-1]+'ing',w+'d',w+'r',w+'rs'}
        if w.endswith('y'):f|={w[:-1]+'ies',w[:-1]+'ied'}
        if len(w)>2 and w[-1] not in 'aeiouy':f|={w+w[-1]+'ing',w+w[-1]+'ed'}
        return f
    def semantic(w,b):
        ts=words(w)
        if ts&token_forms(b):return True
        bs=words(b)
        return bool({x for x in ts&bs if len(x)>=5 and x not in stop})
    strong_suffix={'ability','ibility','able','ible','ably','ibly','lessness','fulness','ness','less','ful','hood','ship','dom','ward','wards','wise','ization','isation','istically','ically','ism','ist','ment','ation','ification','ify','ize','ise','ology','ologist','ography','ographer','tion','sion','ity','ance','ence','iveness','ivity','ative','itive','ously','iously','eous','ous','ingly','edly','est','ism','itis','istic','like'}
    strong_prefix={'un','non','anti','counter','over','under','post','pre','mis','dis','super','sub','inter','intra','trans','hyper','micro','macro','multi','mono','poly','semi','pseudo','ultra','extra','retro','auto','bi','tri','re','out'}
    # Only documented edges may traverse absent intermediate forms. The final
    # base must be in the root bank (or have an independent English definition).
    def eligible_rows(w):
        return [row for row in defs.get(w,[]) if w!='alms' and row[2] in {'documented lexical base (noun)','documented lexical base (verb)','documented lexical base (adj)'} and len(w)>=3 and not re.match(r'^(?:the |a )?(?:past tense|past participle|present participle|plural|comparative|superlative|third.person singular)\b',row[3],re.I)]
    def choices(w):
        if w in keep:return []
        if w in audit['root']:
            a=audit['root'][w];return [(b,'prior documented cleanup') for b in ([a['base']] if a.get('base') else a.get('parts',[]))]
        if len(inflections.get(w,()))==1:
            b=next(iter(inflections[w]))
            if w not in before or semantic(w,b) or w=='written':
                return [(b,'Simple English Wiktionary inflection gloss')]
        vals=[(b,'Simple English Wiktionary etymology') for b in sorted(explicit.get(w,()))]
        for b,m,t in sorted(morph_all.get(w,())):
            if b==w or len(b)<2:continue
            # Short endings and prefixes are especially homograph-prone.
            # A documented inner derivation can corroborate a layered word,
            # even when the intermediate is missing from the playable bank.
            layered=bool(explicit.get(b) or morph_all.get(b) or b in audit['root'])
            if len(m)<=2 and not (words(w)&token_forms(b)):
                if not (t=='prefix' and m in {'un','re','non','mis'} and len(b)>=5 and layered):continue
            vals.append((b,'MorphyNet documented '+t+' '+m))
        return vals
    def trace(w,path=()):
        if w in path or len(path)>=12:return {}
        opts=choices(w)
        if not opts:
            if w in before or eligible_rows(w) or w in seeded['root']:
                return {w:[]}
            return {}
        result={}
        for b,e in opts:
            for end,chain in trace(b,(*path,w)).items():
                result.setdefault(end,[{'form':w,'base':b,'evidence':e},*chain])
        # A spelling with an independent sense is a safe endpoint only
        # if no documented path is being followed at this node.
        return result
    def record(w,ends,kind,chain=None):
        if w not in roots:return
        if len(ends)==1:
            base=next(iter(ends))
            if base not in roots:
                if base in before or base in audit['root']:
                    # May have been removed earlier in the pass; audit will flatten.
                    pass
                elif eligible_rows(base):
                    roots[base]=sorted(eligible_rows(base))[:3]
                else:omitted[base]='no eligible independent root gloss'
            audit['root'][w]={'base':base,'direct_bases':sorted(ends),'evidence':kind}
        else:
            audit['root'][w]={'base':None,'direct_bases':sorted(ends),'evidence':kind,'parts':sorted(ends)}
        if chain:audit['root'][w]['chain']=chain
        del roots[w]
    # First trace all remaining roots through real database edges, allowing
    # absent intermediate nodes and orthographic transformations.
    for w in sorted(before):
        if w not in roots or w in keep:continue
        paths=trace(w)
        paths={b:chain for b,chain in paths.items() if b!=w and chain}
        if not paths:continue
        record(w,set(paths),'Extended documented derivation chain',list(paths.values())[:4])
    # Next catch transparent productive affixes even if the dictionary omitted
    # the etymology. Require a real base and either unusually distinctive
    # affix spelling or independent gloss evidence. Never use arbitrary affixes.
    def suffix_bases(w,m):
        if not w.endswith(m):return set()
        stem=w[:-len(m)];bs={stem,stem+'e'}
        if stem.endswith('i'):bs.add(stem[:-1]+'y')
        if stem.endswith('y'):bs.add(stem[:-1]+'ie')
        if len(stem)>2 and stem[-1]==stem[-2]:bs.add(stem[:-1])
        return bs
    certain={'able','ible','ation','ization','isation','ment','ness','less','ful','hood','ship','ism','ist','ify','ize','ise','ability','ibility','lessness','fulness','ness','less','ful','hood','ship','ization','isation','istically','ically','ification','ologist','ographer','ography','ingly','edly','ative','itive'}
    def productive(w):
        hits={}
        for m in strong_suffix:
            for b in suffix_bases(w,m):
                if len(b)<3 or len(w)-len(b)<1 or b not in known:continue
                if semantic(w,b) or (m in certain and len(b)>=4 and (b in before or eligible_rows(b) or b in inflections) and (b==w[:-len(m)] or m in {'ness','lessness','ful','fulness','less','able','ible','hood','ship','ability','ibility'})):
                    hits[b]='productive suffix -'+m
        for m in strong_prefix:
            if not w.startswith(m):continue
            b=w[len(m):].lstrip('-')
            if b in known and len(b)>=4 and (semantic(w,b) or (m in {'non','anti','counter','micro','macro','hyper','pseudo','ultra','multi'}) or (m=='un' and (b in before or b in inflections or morph_all.get(b) or any(x in known for a in strong_suffix for x in suffix_bases(b,a) if len(x)>=3)))):
                hits[b]='productive prefix '+m+'-'
        if w.startswith('un') and len(w)>7:
            inner=w[2:]
            for ending in ('ed','ing'):
                for b in suffix_bases(inner,ending):
                    if b in known and len(b)>=4 and (b in before or b in audit['root'] or eligible_rows(b)):
                        hits[b]='layered un- + independently attested base + -'+ending
        return hits
    def expand(b,path=()):
        if b in path or len(path)>=8:return set()
        if b in audit['root']:
            a=audit['root'][b]
            return set().union(*(expand(x,(*path,b)) for x in ([a['base']] if a.get('base') else a.get('parts',[]))))
        traced={end for end,chain in trace(b).items() if end!=b and chain}
        if traced:return traced
        if b not in keep:
            candidates=productive(b)
            if candidates:
                found=set().union(*(expand(x,(*path,b)) for x in candidates))
                if found:return found
        if b in before or b in roots or eligible_rows(b):return {b}
        return set()
    for w in sorted(set(roots)):
        if w in keep or len(w)<6:continue
        hits=productive(w)
        if not hits:continue
        ends=set()
        for b in hits:ends.update(expand(b,(w,)))
        ends.discard(w)
        if not ends:continue
        record(w,ends,'Transparent productive morphology; independently attested base', [{'form':w,'base':b,'evidence':e} for b,e in sorted(hits.items())])
    # Multi-root compounds: documented surface compounds, plus exact root
    # concatenations supported by BOTH constituents in the word's own gloss.
    for w in sorted(set(roots)):
        if w in keep or len(w)<5:continue
        found=[]; reason='Compound: Simple English Wiktionary surface analysis'
        for c in compounds.get(w,()):
            if len(c)>=2 and all(b in before or b in roots or b in audit['root'] or b in defs for b in c) and ''.join(c)==w.replace('-',''):
                found.append(sorted(set().union(*(expand(b,(w,)) or {b} for b in c))))
        if not found:
            reason='Compound: attested lexical constituents with gloss support'
            for i in range(3,len(w)-2):
                left,right=w[:i],w[i:]
                if left not in known or right not in known:continue
                # A short affix homograph is not enough to establish a compound.
                if (len(left)<=3 and left in original['prefix']) or (len(right)<=3 and right in original['suffix']):continue
                if not (left in before or eligible_rows(left) or left in inflections) or not (right in before or eligible_rows(right) or right in inflections):continue
                gloss=words(w)
                rightbase=audit['root'].get(right,{}).get('base') or right
                leftbase=audit['root'].get(left,{}).get('base') or left
                le=expand(left,(w,));ri=expand(right,(w,))
                if not le or not ri:continue
                lsignal=bool(gloss&set().union(*(token_forms(x) for x in le|{left,leftbase})))
                rsignal=bool(gloss&set().union(*(token_forms(x) for x in ri|{right,rightbase})))
                if (lsignal and rsignal) or (max(len(left),len(right))>=4 and (lsignal or rsignal) and min(len(left),len(right))>=3):
                    found.append(sorted(le|ri))
                elif min(len(left),len(right))>=3 and max(len(left),len(right))>=4 and (semantic(w,left) or semantic(w,right)):
                    found.append(sorted(le|ri))
        # Explicitly hyphenated multi-part spellings, and well-attested
        # classical combining forms with distinctive scientific endings.
        if not found and '-' in w:
            pieces=[x for x in w.split('-') if x]
            if len(pieces)>=2:found.append(pieces);reason='Compound: explicitly hyphenated spelling'
        if not found:
            scientific={'phobia','phile','philia','logy','ology','ologist','graphy','graph','meter','metry','scope','scopy','tomy','ectomy','itis','osis','pathy','cracy','crat','cide','vore','plasty','therapy','lysis','mancy','mania','phagy','phage','genesis','morphism','morph','centric','gamy','dactyl','hedron','cephaly','odont','derma'}
            for ending in sorted(scientific,key=lambda x:(-len(x),x)):
                if not w.endswith(ending):continue
                base=w[:-len(ending)]
                if len(base)>=4 and (base in known or base+'o' in original['prefix'] or base.endswith('o') and base[:-1] in known):
                    found.append([base,ending]);reason='Compound: attested classical combining form and productive ending';break
        # Very long words with a full chain of independently attested
        # combining forms are clear composites even without a gloss clue.
        if not found and w=='pneumonoultramicroscopicsilicovolcanoconiosis':
            found.append(['pneumono','ultra','micro','scopic','silico','volcano','coni','osis']);reason='Compound: curated surface segmentation of long medical term'
        if not found and len(w)>=20:
            def split_chain(start,path=()):
                if start==len(w):return path if len(path)>=3 else None
                if len(path)>=9:return None
                for end in range(min(len(w),start+18),start+2,-1):
                    part=w[start:end]
                    if part not in known or len(part)<4:continue
                    hit=split_chain(end,(*path,part))
                    if hit and sum(x in original['prefix'] or x in original['suffix'] for x in hit)>=2:return hit
                return None
            chain=split_chain(0)
            if chain:found.append(list(chain));reason='Compound: long sequence of attested classical combining forms'
        if found:
            del roots[w]
            audit['root'][w]={'base':None,'direct_bases':found[0],'parts':found[0],'evidence':reason}
    # Flatten old and new audit references to the final surviving bases or
    # compound components. A compound has no single replacement root.
    def terminal(w,path=()):
        if w in path:return set()
        a=audit['root'].get(w)
        if not a:return {w}
        nxt=[a['base']] if a.get('base') else a.get('parts',[])
        return set().union(*(terminal(b,(*path,w)) for b in nxt)) if nxt else set()
    for w,a in audit['root'].items():
        ends=terminal(w)
        if len(ends)==1:
            a['base']=next(iter(ends))
            a.pop('parts',None)
        elif ends:
            a['base']=None;a['parts']=sorted(ends)
        else:
            a['base']=None;a['parts']=[]
        for b in ends:
            if b not in roots and b not in omitted:
                if eligible_rows(b) and b not in audit['root']:
                    roots[b]=sorted(eligible_rows(b))[:3]
                else:omitted[b]='no independently playable base'
    return {'additional_removals':len(before-set(roots)), 'newly_added':sorted(set(roots)-before), 'compound_removals':sum(x['evidence'].startswith('Compound:') for x in audit['root'].values())}
