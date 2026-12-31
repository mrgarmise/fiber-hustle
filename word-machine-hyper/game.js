'use strict';
const $=id=>document.getElementById(id), roles=['prefix','prefix','root','root','root','suffix','suffix'];
const configKey='neospectscope-hyper-reel-counts-v1',configIds=['prefix-count','root-count','suffix-count'];
let configuration=[2,3,2];
try{const stored=JSON.parse(localStorage.getItem(configKey)||'null');if(Array.isArray(stored)&&stored.length===3&&stored.every((n,i)=>Number.isInteger(n)&&n>=(i===1?1:0)&&n<=(i===1?3:2)))configuration=stored;}catch{}
function activeSlots(c=configuration){return [...[0,1].slice(0,c[0]),...(c[1]===1?[3]:c[1]===2?[2,3]:[2,3,4]),...[5,6].slice(0,c[2])];}
let active=new Set(activeSlots());
const labelFor=i=>{const title=roles[i][0].toUpperCase()+roles[i].slice(1);return title+' '+([...active].filter(n=>roles[n]===roles[i]&&n<=i).length||1);};
const required=3, blank=-1, optional=i=>i!==required;let bank=null,indices=Array(7).fill(blank),locks=Array(7).fill(false),views=[],busy=false,shown=false,count=0,detailToken=0,suggestionToken=0;
const memo=new Map(),storageKey='neospectscope-hyper-discoveries-v1';let entries=[];try{entries=JSON.parse(localStorage.getItem(storageKey)||'[]');if(!Array.isArray(entries))entries=[];}catch{entries=[];}
function el(tag,cls,txt){const n=document.createElement(tag);if(cls)n.className=cls;if(txt!==undefined)n.textContent=txt;return n;}
function button(text,label,fn,cls='secondary'){const b=el('button',cls,text);b.type='button';b.setAttribute('aria-label',label);b.addEventListener('click',fn);return b;}
function options(i){return bank.pools[roles[i]];}
function part(i,n){return n===blank?'':options(i)[n];}
function random(i){const length=options(i).length+(optional(i)?1:0);return Math.floor(Math.random()*length)-(optional(i)?1:0);}
function neighbor(i,d){let n=indices[i],minimum=optional(i)?-1:0,range=options(i).length-minimum;return ((n-minimum+d+range)%range)+minimum;}
function currentWord(){return [...active].map(i=>part(i,indices[i])).join('');}
function makeViews(){for(let i=0;i<7;i++){const wrap=el('div','reel'),label=el('div','reel-label',labelFor(i)),win=el('div','window'),prev=el('div','neighbor','—'),mid=el('div','fragment','—'),next=el('div','neighbor','—');prev.setAttribute('aria-hidden','true');next.setAttribute('aria-hidden','true');mid.dir='auto';prev.dir='auto';next.dir='auto';win.append(prev,mid,next);const buttons=el('div','reel-actions'),spin=button('↻','Spin '+labelFor(i),()=>roll([i])),lock=button('Lock','Lock '+labelFor(i),()=>{locks[i]=!locks[i];paint(i);controls();},'lock');lock.setAttribute('aria-pressed','false');buttons.append(spin,lock);wrap.append(label,win,buttons);if(optional(i)){const clear=button('Blank','Clear '+labelFor(i),()=>{if(busy||locks[i])return;indices[i]=blank;changed();});buttons.append(clear);views.push({wrap,label,win,prev,mid,next,spin,lock,clear});}else views.push({wrap,label,win,prev,mid,next,spin,lock});$('reels').append(wrap);}}
function paint(i){const v=views[i];v.label.textContent=labelFor(i);v.spin.setAttribute('aria-label','Spin '+labelFor(i));if(v.clear)v.clear.setAttribute('aria-label','Clear '+labelFor(i));v.prev.textContent=part(i,neighbor(i,-1))||'—';v.mid.textContent=part(i,indices[i])||'—';v.next.textContent=part(i,neighbor(i,1))||'—';v.mid.setAttribute('aria-label',labelFor(i)+': '+(part(i,indices[i])||'blank'));v.wrap.classList.toggle('locked',locks[i]);v.lock.textContent=locks[i]?'Unlock':'Lock';v.lock.setAttribute('aria-pressed',String(locks[i]));v.lock.setAttribute('aria-label',(locks[i]?'Unlock ':'Lock ')+labelFor(i));}
function controls(){const ready=!!bank&&!busy;views.forEach((v,i)=>{const enabled=ready&&active.has(i);v.spin.disabled=!enabled||locks[i];v.lock.disabled=!enabled;if(v.clear)v.clear.disabled=!enabled||locks[i]||indices[i]===blank;});configIds.forEach(id=>$(id).disabled=!ready);$('spin').disabled=!ready||[...active].every(i=>locks[i]);$('clear').disabled=!ready||![...active].some(i=>optional(i)&&!locks[i]&&indices[i]!==blank);$('meanings').disabled=!ready;$('copy').disabled=!ready;$('save').disabled=!ready;$('suggest').disabled=!ready;}
function hideSuggestion(){suggestionToken++;$('suggestion-panel').hidden=true;$('suggest').textContent='Suggest meaning';$('suggest').setAttribute('aria-expanded','false');}
function changed(){hideSuggestion();active.forEach(i=>paint(i));$('word').textContent=currentWord();$('count').textContent=count;controls();if(shown)renderDetails();}
async function roll(which){if(!bank||busy)return;const targets=which.filter(i=>active.has(i)&&!locks[i]);if(!targets.length)return;const final=targets.map(i=>[i,random(i)]);busy=true;hideSuggestion();controls();count++;const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;const duration=700;try{if(!reduced){targets.forEach(i=>views[i].win.classList.add('spin'));const start=performance.now();await new Promise(resolve=>{const timer=setInterval(()=>{const elapsed=performance.now()-start;for(const [i,target] of final){const end=duration+i*55;indices[i]=elapsed>=end?target:random(i);paint(i);if(elapsed>=end)views[i].win.classList.remove('spin');}if(elapsed>=duration+330){clearInterval(timer);resolve();}},65);});}for(const [i,n] of final)indices[i]=n;}finally{busy=false;targets.forEach(i=>views[i].win.classList.remove('spin'));changed();}}
function updateConfiguration(){
 const total=active.size,layout=$('reels');
 layout.style.setProperty('--reel-columns',total);layout.style.setProperty('--mobile-reel-columns',Math.min(total,4));
 views.forEach((v,i)=>v.wrap.hidden=!active.has(i));
 configIds.forEach((id,i)=>$(id).value=String(configuration[i]));
 $('active-count').textContent=total+' reel'+(total===1?'':'s')+' active';
 const [p,q,s]=['prefix','root','suffix'].map(k=>BigInt(bank.pools[k].length));
 const [pc,rc,sc]=configuration.map(BigInt);
 $('total').textContent=((p+1n)**pc*q*(q+1n)**(rc-1n)*(s+1n)**sc).toLocaleString('en-US');
}
function configure(){
 if(!bank||busy)return;
 const next=configIds.map(id=>Number($(id).value));
 const old=active;configuration=next;active=new Set(activeSlots());
 for(let i=0;i<7;i++){
  if(!active.has(i)){indices[i]=blank;locks[i]=false;}
  else if(!old.has(i)){indices[i]=random(i);locks[i]=false;}
 }
 try{localStorage.setItem(configKey,JSON.stringify(configuration));}catch{}
 updateConfiguration();changed();
}
configIds.forEach(id=>$(id).addEventListener('change',configure));
function detailFile(role,n){return 'bank/v3/'+role+'-'+Math.floor(n/bank.shardSize)+'.b64';}
async function getDetail(role,n){const url=detailFile(role,n);if(!memo.has(url)){const promise=fetch(url).then(async r=>{if(!r.ok)throw Error('Detail unavailable');const encoded=await r.text();const bytes=Uint8Array.from(atob(encoded),c=>c.charCodeAt(0));const stream=new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'));return new Response(stream).json();}).catch(e=>{memo.delete(url);throw e;});memo.set(url,promise);if(memo.size>32)memo.delete(memo.keys().next().value);}return (await memo.get(url))[n%bank.shardSize];}
async function suggestMeaning(){
  if(!bank||busy)return;
  if(!$('suggestion-panel').hidden){hideSuggestion();return;}
  const token=++suggestionToken,snapshot=indices.map((n,i)=>active.has(i)?n:blank);
  $('suggestion-panel').hidden=false;$('suggest').textContent='Hide suggestion';$('suggest').setAttribute('aria-expanded','true');
  $('suggestion-text').textContent='Interpreting the selected fragments…';$('suggestion-status').textContent='Using the English word bank and local rules.';
  const list=$('suggestion-unresolved');list.replaceChildren();list.hidden=true;
  let misses=0;
  const items=await Promise.all(snapshot.map(async(n,i)=>{
    if(n===blank)return {form:'',rows:[]};
    const form=part(i,n);
    try{return {form,rows:await getDetail(roles[i],n)};}catch{misses++;return {form,rows:[]};}
  }));
  if(token!==suggestionToken||$('suggestion-panel').hidden)return;
  try{
    const result=HyperMeaning.interpret(items);
    $('suggestion-text').textContent=result.text;
    $('suggestion-status').textContent=(result.partial?'Partial interpretation — not all fragments could be combined reliably.':'Possible interpretation — not an established dictionary definition.')+(misses?' Some word-bank details could not be loaded; available rules were used.':'')+' Rule-based; no AI or outside services.';
    for(const x of result.unresolved){const detail=el('li','',x.role+' “'+x.form+'”'+(x.gloss?' — '+x.gloss:' — meaning unavailable'));list.append(detail);}
    list.hidden=!result.unresolved.length;
  }catch(e){$('suggestion-text').textContent='A reliable combined meaning could not be suggested.';$('suggestion-status').textContent='Reveal the individual meanings and use them to invent your own definition.';console.error(e);}
}
async function renderDetails(){const token=++detailToken,container=$('details');container.replaceChildren();if(!shown)return;for(const i of active){const n=indices[i],box=el('article','detail'),title=el('strong','',part(i,n)||'—');box.append(title,el('small','',labelFor(i)));container.append(box);if(n===blank){box.append(el('p','','Blank reel'));continue;}const waiting=el('p','','Loading meanings…');box.append(waiting);getDetail(roles[i],n).then(rows=>{if(token!==detailToken||!shown)return;waiting.remove();if(!Array.isArray(rows)||!rows.length){box.append(el('p','','No description available.'));return;}for(const row of rows){const [original,lang,kind,gloss,url,etymology]=row;const p=el('p');p.append(el('b','',lang+' · '+kind),document.createElement('br'),document.createTextNode((original!==part(i,n)?original+' — ':'')+(gloss||'No recorded gloss.')));if(etymology)p.append(document.createElement('br'),el('span','',etymology));if(url&&/^https:\/\/(en|simple)\.wiktionary\.org\//.test(url)){const a=el('a','','Source ↗');a.href=url;a.target='_blank';a.rel='noopener';p.append(document.createElement('br'),a);}box.append(p);}}).catch(()=>{if(token===detailToken)waiting.textContent='Meaning data unavailable. You can still spin.';});}}
function persist(){try{localStorage.setItem(storageKey,JSON.stringify(entries));return true;}catch{return false;}}
function drawEntries(){const list=$('entries');list.replaceChildren();if(!entries.length){list.append(el('p','muted','No discoveries saved yet.'));return;}entries.forEach((entry,i)=>{const card=el('article','entry'),title=el('h3','',String(entry.word||'')),summary=el('p','muted',(entry.parts||[]).join(' · ')),note=el('textarea');note.value=String(entry.note||'');note.placeholder='Invent a definition or example sentence…';note.maxLength=3000;note.setAttribute('aria-label','Definition of '+entry.word);note.addEventListener('input',()=>{entry.note=note.value;persist();});const actions=el('div','entry-actions');actions.append(button('Remove','Remove '+entry.word,()=>{entries.splice(i,1);persist();drawEntries();}));card.append(title,summary,note,actions);list.append(card);});}
$('spin').addEventListener('click',()=>roll([...active]));$('clear').addEventListener('click',()=>{indices=indices.map((n,i)=>active.has(i)&&optional(i)&&!locks[i]?blank:n);changed();});$('meanings').addEventListener('click',()=>{shown=!shown;$('details').hidden=!shown;$('meanings').textContent=shown?'Hide meanings':'Reveal meanings';$('meanings').setAttribute('aria-expanded',String(shown));renderDetails();});$('suggest').addEventListener('click',suggestMeaning);$('copy').addEventListener('click',async()=>{try{await navigator.clipboard.writeText(currentWord());$('copy').textContent='Copied!';setTimeout(()=>$('copy').textContent='Copy',900);}catch{const selection=window.getSelection(),range=document.createRange();range.selectNodeContents($('word'));selection.removeAllRanges();selection.addRange(range);$('copy').textContent='Word selected';setTimeout(()=>$('copy').textContent='Copy',1500);}});$('save').addEventListener('click',()=>{const word=currentWord(),parts=[...active].map(i=>part(i,indices[i]));if(!entries.some(e=>e.word===word&&JSON.stringify(e.parts)===JSON.stringify(parts)))entries.unshift({word,parts,note:'',createdAt:new Date().toISOString()});const ok=persist();drawEntries();$('save').textContent=ok?'Saved!':'Saved for this session';setTimeout(()=>$('save').textContent='Save discovery',1500);});$('export').addEventListener('click',()=>{const blob=new Blob([JSON.stringify(entries,null,2)],{type:'application/json'}),url=URL.createObjectURL(blob),a=el('a');a.href=url;a.download='neospectscope-discoveries.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);});drawEntries();
(async()=>{try{const r=await fetch('bank/v3/forms.json');if(!r.ok)throw Error('Bank unavailable');const b=await r.json();if(b.version!==3||b.languages!==1||!b.pools||!Number.isInteger(b.shardSize)||b.shardSize<1||!['prefix','root','suffix'].every(k=>Array.isArray(b.pools[k])&&b.pools[k].length))throw Error('Bank invalid');bank=b;makeViews();const [p,q,s]=['prefix','root','suffix'].map(k=>bank.pools[k].length);$('poolstats').textContent=p.toLocaleString('en-US')+' prefixes · '+q.toLocaleString('en-US')+' roots / bases · '+s.toLocaleString('en-US')+' suffixes';updateConfiguration();$('bank-status').textContent='English only · unrestricted word creation';indices=indices.map((_,i)=>active.has(i)?random(i):blank);changed();}catch(e){$('bank-status').textContent='Word bank unavailable. Reload the page to try again.';console.error(e);}})();
