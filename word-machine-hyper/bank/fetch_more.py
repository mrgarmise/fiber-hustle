import urllib.request, concurrent.futures, pathlib, json, re
from urllib.parse import quote
base="https://kaikki.org/dictionary/"
langs={"Proto-Indo-European":["root","prefix","suffix"],"Proto-Germanic":["prefix","suffix"],"Latin":["prefix","suffix"],"Ancient Greek":["prefix","suffix","combining_form"],"Sanskrit":["root","prefix","suffix"],"Arabic":["root","prefix","suffix"],"Hebrew":["root","prefix","suffix"],"Japanese":["prefix","suffix"],"French":["prefix","suffix"],"Spanish":["prefix","suffix"],"German":["prefix","suffix"],"Turkish":["prefix","suffix"]}
langs.update({"Old English":["prefix","suffix"],"Middle English":["prefix","suffix"],"Russian":["prefix","suffix"],"Polish":["prefix","suffix"],"Italian":["prefix","suffix"],"Portuguese":["prefix","suffix"],"Dutch":["prefix","suffix"],"Korean":["prefix","suffix"],"Chinese":["prefix","suffix"],"Hindi":["prefix","suffix"],"Finnish":["prefix","suffix"],"Hungarian":["prefix","suffix"],"Swahili":["prefix","suffix"],"Esperanto":["prefix","suffix"],"Proto-Semitic":["root","prefix","suffix"],"Proto-Slavic":["root","prefix","suffix"]})
jobs=[]
for lang,poses in langs.items():
 for pos in poses:
  key=lang.lower().replace(" ","_").replace("-","_")+"_"+pos
  url=base+quote(lang)+"/pos-"+pos+"/kaikki.org-dictionary-"+re.sub(r"[^A-Za-z]","",lang)+"-by-pos-"+pos+".jsonl"
  jobs.append((key,url))
jobs.append(("simple_english","https://kaikki.org/simplewiktionary/English/kaikki.org-dictionary-English.jsonl"))
def fetch(job):
 key,url=job;path=pathlib.Path(key+".jsonl")
 try:
  if path.exists():
   with open(path) as f: d=json.loads(f.readline())
   return key,url,path.stat().st_size,d.get("word"),d.get("pos"),d.get("lang")
  with urllib.request.urlopen(url, timeout=40) as r, open(path,"wb") as out:
   while b:=r.read(1024*1024):out.write(b)
  with open(path) as f: d=json.loads(f.readline())
  if not d.get("word"):raise ValueError("not a data record")
  return key,url,path.stat().st_size,d.get("word"),d.get("pos"),d.get("lang")
 except Exception as e:
  path.unlink(missing_ok=True);return key,url,0,str(e)
with concurrent.futures.ThreadPoolExecutor(max_workers=8) as pool:
 out=list(pool.map(fetch,jobs))
pathlib.Path("download_results.json").write_text(json.dumps(out,ensure_ascii=False,indent=2))
for row in out: print(*row,sep=" | ",flush=True)
