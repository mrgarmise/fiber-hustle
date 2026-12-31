#!/usr/bin/env python3
"""Download the English-language source files into a local raw-source directory."""
import pathlib,sys,urllib.request
out=pathlib.Path(sys.argv[1]) if len(sys.argv)>1 else pathlib.Path.cwd()
out.mkdir(parents=True,exist_ok=True)
sources=[
('prefixes','https://kaikki.org/dictionary/English/pos-prefix/kaikki.org-dictionary-English-by-pos-prefix.jsonl'),
('suffixes','https://kaikki.org/dictionary/English/pos-suffix/kaikki.org-dictionary-English-by-pos-suffix.jsonl'),
('simple_english','https://kaikki.org/simplewiktionary/English/kaikki.org-dictionary-English.jsonl')]
for name,url in sources:
 path=out/(name+'.jsonl')
 if path.exists():
  print('Existing:',path);continue
 tmp=path.with_suffix('.tmp')
 with urllib.request.urlopen(url,timeout=60) as res, tmp.open('wb') as f:
  while block:=res.read(1024*1024):f.write(block)
 tmp.replace(path);print(path,path.stat().st_size)

path=out/'eng.derivational.v1.tsv'
if not path.exists():
 tmp=path.with_suffix('.tmp')
 with urllib.request.urlopen('https://raw.githubusercontent.com/kbatsuren/MorphyNet/main/eng/eng.derivational.v1.tsv',timeout=60) as res,tmp.open('wb') as f:
  while block:=res.read(1024*1024):f.write(block)
 tmp.replace(path)
 print(path,path.stat().st_size)
