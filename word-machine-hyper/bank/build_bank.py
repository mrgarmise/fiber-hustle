#!/usr/bin/env python3
"""Build Hyper's static bank from the pinned Kaikki source inventory. Raw JSONL stays outside the deployed directory."""
import json, hashlib, pathlib, unicodedata as ud, re, collections, sys, gzip, base64
from urllib.parse import quote
root=pathlib.Path(__file__).resolve().parent
source=pathlib.Path(sys.argv[1]) if len(sys.argv)>1 else root/'source'
out=pathlib.Path(sys.argv[2]) if len(sys.argv)>2 else root/'word-machine-hyper'/'bank'
out.mkdir(parents=True,exist_ok=True)
shard_size=1000
pools={k:collections.defaultdict(list) for k in ('prefix','root','suffix')}
rejects=collections.Counter(); source_stats=collections.Counter(); language_stats=collections.Counter()
marker='-*‐‑‒–—−﹣－'
# Only documented English forms in Latin script are playable; English loans may retain accents.
def surface(raw,kind,lang):
 if lang!='English':return None
 w=ud.normalize('NFC',raw.strip()).strip(marker)
 if not w or len(w)>50 or not any(ud.category(c).startswith('L') for c in w):return None
 if any(not (ud.category(c)[0] in 'LM' or c in "'-’") for c in w):return None
 if not w[0].isalpha():return None
 if any(ud.category(c).startswith('L') and 'LATIN' not in ud.name(c,'') for c in w):return None
 # Casefold comparison is intentionally not used for display; lexical case variants collapse in selection.
 return w.lower()
def trim(txt,n):
 txt=' '.join(str(txt).split());return txt if len(txt)<=n else txt[:n-1].rstrip()+'…'
def link(word,lang,simple):
 title=word
 if lang.startswith('Proto-'):title='Reconstruction:'+lang+'/'+word.lstrip('*')
 return 'https://'+('simple' if simple else 'en')+'.wiktionary.org/wiki/'+quote(title,safe='/:')+('' if simple else '#'+quote(lang.replace(' ','_')))
def add(pool,form,row,src):
 if row not in pools[pool][form]:pools[pool][form].append(row);source_stats[src]+=1;language_stats[row[1]]+=1
srcs=[['prefixes','https://kaikki.org/dictionary/English/pos-prefix/kaikki.org-dictionary-English-by-pos-prefix.jsonl'],['suffixes','https://kaikki.org/dictionary/English/pos-suffix/kaikki.org-dictionary-English-by-pos-suffix.jsonl']]
srcs.append(['simple_english','https://kaikki.org/simplewiktionary/English/kaikki.org-dictionary-English.jsonl'])
manifest=[]
for key,url in srcs:
 f=source/(key+'.jsonl');simple=key=='simple_english';stats_before=source_stats[key];lines=0
 if not f.exists():raise FileNotFoundError(f)
 digest=hashlib.sha256()
 with f.open('rb') as handle:
  for rawline in handle:
   lines+=1;digest.update(rawline);d=json.loads(rawline);pos=d.get('pos','');lang=d.get('lang','');raw=d.get('word','')
   if lang!='English':rejects['non-English source language']+=1;continue
   if simple:
    if pos not in ('noun','verb','adj') or lang!='English':rejects['non-lexical-base POS']+=1;continue
    pool='root';kind={'noun':'lexical base (noun)','verb':'lexical base (verb)','adj':'lexical base (adjective)'}[pos]
    heads=[]
    for form in d.get('forms',[]):
     tags=set(form.get('tags',[]));rawtags=set(form.get('raw_tags',[]))
     if 'canonical' in tags or (pos=='noun' and ('Singular' in rawtags or 'singular' in tags and 'plural' not in tags)) or (pos=='adj' and 'positive' in tags):
      if form.get('form'):heads.append(ud.normalize('NFC',form['form']).lower())
    if heads and ud.normalize('NFC',raw).lower() not in heads:
     rejects['noncanonical lexical form']+=1;continue
   else:
    pool={'prefix':'prefix','suffix':'suffix','root':'root','combining_form':'root'}.get(pos);kind=pos.replace('_',' ')
    if not pool:rejects['unsupported POS']+=1;continue
   w=surface(raw,pool,lang)
   if not w:rejects['non-joinable spelling']+=1;continue
   glosses=[]
   for sense in d.get('senses',[]):
    tags=set(sense.get('tags',[]))
    if simple and ('form-of' in tags or sense.get('form_of') or tags.intersection({'alt-of','obsolete-form'})):continue
    for gloss in sense.get('glosses',[]):
     if not isinstance(gloss,str) or not gloss.strip() or gloss in glosses:continue
     if simple and re.match(r'^(?:the |a )?(?:third[- ]person singular|plural|past tense|past participle|present participle|comparative|superlative)(?: form| tense| and past participle)? (?:of|for)\b',gloss.strip(),re.I):continue
     glosses.append(gloss)
   if not glosses:rejects['no eligible gloss']+=1;continue
   gloss=trim(' / '.join(glosses[:2]),260);etym=trim(d.get('etymology_text',''),180) if not simple else ''
   row=[raw,lang,kind,gloss,link(raw,lang,simple),etym]
   add(pool,w,row,key)

 manifest.append({'name':key,'url':url,'sha256':digest.hexdigest(),'raw_bytes':f.stat().st_size,'source_records':lines,'retained_rows':source_stats[key]-stats_before})
# Curated, owner-provided original game seed. Each is a single distinct source record.
seed={
'prefix':(['uni','bi','tri','multi','anti','auto','pre','post','re','sub','super','inter','intra','trans','micro','macro','hyper','hypo','neo','proto','pseudo','poly','mono','semi'],['one','two','three','many','against','self','before','after','again','under','above','between','within','across','small','large','excessive','below normal','new','first','false','many','one','half']),
'root':(['lum','phon','graph','port','spect','dict','scrib','chron','therm','hydr','terr','aer','bio','psych','morph','cycl','metr','tele','voc','cred','mov','sens','vid','form'],['light','sound','writing','carry','look','say','write','time','heat','water','earth','air','life','mind','form','circle','measure','far','voice','believe','move','feel','see','shape']),
'suffix':(['ize','ism','ist','able','al','ity','ous','ic','ive','ance','ence','ment','tion','oid','ology','scope','meter','less','ful','er','arium','ette','osis','genic'],['make or become','practice or system','person associated with','capable of','relating to','state or quality','full of','relating to','having a tendency','state or action','state or quality','result or process','action or process','resembling','study of','viewing instrument','measuring instrument','without','full of','person or device','place or container','small version','condition','producing or originating'])}
for pool,(words,meanings) in seed.items():
 for w,g in zip(words,meanings):add(pool,w,[w,'English','original Word Machine '+('combining form' if pool=='root' else pool),g,'',''],'original-game')
from clean_roots import cleanup
cleanup_data, morph_source=cleanup(pools,source,surface,link)
manifest.append(morph_source)
language_stats=collections.Counter(row[1] for pool in pools.values() for rows in pool.values() for row in rows)
# Protect against order-dependent normalization: sort both forms and rows.
def dump(path,data):path.write_text(json.dumps(data,ensure_ascii=False,separators=(',',':'))+'\n',encoding='utf8')
for old in list(out.glob('*.json'))+list(out.glob('*.b64')):old.unlink()
version_dir=out/'v4';version_dir.mkdir(exist_ok=True)
for old in version_dir.glob('*'):old.unlink()
forms={k:sorted(v) for k,v in pools.items()};sizes={k:len(v) for k,v in forms.items()};language_set=sorted(language_stats)
dump(version_dir/'forms.json',{'version':4,'shardSize':shard_size,'pools':forms,'languages':len(language_set)})
for k,words in forms.items():
 for offset in range(0,len(words),shard_size):
  data=json.dumps([sorted(pools[k][w]) for w in words[offset:offset+shard_size]],ensure_ascii=False,separators=(',',':')).encode('utf8')
  (version_dir/f'{k}-{offset//shard_size}.b64').write_bytes(base64.b64encode(gzip.compress(data,compresslevel=9,mtime=0)))
p,r,s=(sizes[x] for x in ('prefix','root','suffix'));count=(p+1)**2*(r+1)**2*r*(s+1)**2
report={'version':4,'retrieved':'2026-12-30','license':'CC BY-SA 4.0 (Wiktionary-derived data); original Word Machine seed from owner-provided game','source_notice':'Selected normalized forms, first two available glosses, excerpted etymology, source links; full entries and history via source links. English edition data is extracted by Kaikki/Wiktextract; Simple English Wiktionary supplies lexical bases, screened with documented English derivational relations from Wiktionary and MorphyNet. Documented intermediate derivation chains, transparent productive affixes with independently attested bases, and documented or gloss-confirmed compounds are screened. Legitimate combining-vowel variants are retained. Only English-language entries using Latin-script letters are eligible. English borrowings retain documented spellings and etymologies. Original seed is curated game data.','sources':manifest,'languages':language_set,'language_rows':dict(language_stats),'unique_forms':sizes,'reel_configurations':str(count),'rejections':dict(rejects),'scope':'English only; Latin-script English forms (including documented accents); no foreign-language entries or transliterations','failed_sources':[],'morphology_cleanup':cleanup_data['summary']}
dump(out/'sources.json',report)
(out/'root-cleanup-audit.b64').write_bytes(base64.b64encode(gzip.compress(json.dumps(cleanup_data,ensure_ascii=False,separators=(',',':')).encode(),compresslevel=9,mtime=0)))
print(json.dumps({'counts':sizes,'languages':len(language_set),'configurations':str(count),'source_records':sum(x['source_records'] for x in manifest),'shards':len(list(version_dir.glob('*.b64'))),'raw_bytes':sum(x.stat().st_size for x in out.rglob('*') if x.is_file()),'forms_bytes':(version_dir/'forms.json').stat().st_size,'largest_shard':max(x.stat().st_size for x in version_dir.glob('*.b64')),'rejections':dict(rejects)},ensure_ascii=False,indent=2))
