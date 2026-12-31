/* Deterministic, offline-capable semantic composition for Neospectscope Hyper.
   Operates only on selected forms and their existing English dictionary glosses.
   A suggestion is an interpretation, not a dictionary definition. */
(function (global) {
  'use strict';
  const rootMeanings = {
    lum:'light', phon:'sound', graph:'writing', port:'carrying', spect:'seeing',
    dict:'speech', scrib:'writing', chron:'time', chronos:'time', therm:'heat',
    hydr:'water', hydro:'water', terr:'earth', aer:'air', bio:'life',
    psych:'the mind', morph:'form or shape', cycl:'cycles', metr:'measurement',
    tele:'distance', voc:'voice', cred:'belief', mov:'movement', sens:'sensation',
    vid:'vision', form:'form or shape', geo:'earth', astro:'stars', neuro:'the nervous system',
    path:'disease or feeling', derm:'skin', cardi:'the heart', cardio:'the heart',
    photo:'light', lith:'stone', zoo:'animals', anthro:'humans', anthrop:'humans',
    phyto:'plants', phono:'sound', thermo:'heat', chrono:'time', psycho:'the mind',
    morpho:'form or shape', auto:'the self', log:'words or study', logo:'words or study',
    nom:'names or rules', pneum:'air or breath', oste:'bone', dent:'teeth',
    hema:'blood', hemat:'blood', myo:'muscle', gastr:'the stomach', gastro:'the stomach',
    cyto:'cells', cyt:'cells', tox:'poison', toxico:'poison', helio:'the sun',
    luna:'the moon', noct:'night', sol:'the sun', audi:'hearing', opt:'vision',
    lingu:'language', lex:'words', semiot:'signs', dynam:'power or motion',
    kinet:'movement', kine:'movement', mech:'mechanisms', somat:'the body',
    somno:'sleep', oneir:'dreams', phob:'fear', phil:'affinity', theo:'religion',
    tect:'building', architect:'design and construction', arch:'rule or origin',
    micro:'small things', macro:'large things', nano:'very small things',
    homo:'similarity', hetero:'difference', iso:'equality'
  };
  const pref = {
    a:{fn:x=>'absence of '+x,outer:true}, an:{fn:x=>'absence of '+x,outer:true},
    anti:{fn:x=>'opposition to '+x,outer:true}, counter:{fn:x=>'opposition to '+x,outer:true},
    non:{fn:x=>'absence or exclusion of '+x,outer:true}, dis:{fn:x=>'reversal or separation of '+x,outer:true},
    un:{fn:x=>/^(?:capable|suitable|relating|characterized|having|full of|resembling)\b/.test(x)?'not '+x:'absence or reversal of '+x,outer:true}, de:{fn:x=>'removal or reversal of '+x,outer:true},
    pseudo:{fn:x=>'an imitation or apparent form of '+x,outer:true},
    pro:{fn:x=>'support for or movement toward '+x,outer:true}, contra:{fn:x=>'opposition to '+x,outer:true},
    ex:{fn:x=>'former or outward-directed '+x}, extra:{fn:x=>'forms of '+x+' beyond the usual limits'},
    hyper:{fn:x=>x.startsWith('time')?'accelerated or excessive passage of '+x:'heightened or excessive '+x}, hypo:{fn:x=>'reduced or below-normal '+x},
    ultra:{fn:x=>'extreme forms of '+x}, super:{fn:x=>'enhanced or higher-level '+x},
    sub:{fn:x=>'lower-level or underlying '+x}, infra:{fn:x=>'underlying '+x}, supra:{fn:x=>'above-normal '+x},
    over:{fn:x=>'excessive '+x}, under:{fn:x=>'insufficient or underlying '+x},
    micro:{fn:x=>'small-scale '+x}, macro:{fn:x=>'large-scale '+x}, nano:{fn:x=>'very small-scale '+x},
    mega:{fn:x=>'very large-scale '+x}, mini:{fn:x=>'miniature forms of '+x},
    hecto:{fn:x=>'hundredfold '+x}, kilo:{fn:x=>'thousandfold '+x}, giga:{fn:x=>'very large-scale '+x},
    tera:{fn:x=>'very large-scale '+x}, deca:{fn:x=>'tenfold '+x}, deci:{fn:x=>'one-tenth-scale '+x},
    centi:{fn:x=>'one-hundredth-scale '+x}, milli:{fn:x=>'one-thousandth-scale '+x},
    pico:{fn:x=>'extremely small-scale '+x}, femto:{fn:x=>'extremely small-scale '+x}, atto:{fn:x=>'extremely small-scale '+x},
    tachy:{fn:x=>'rapid '+x}, brady:{fn:x=>'slow '+x}, synchro:{fn:x=>'synchronized '+x},
    neo:{fn:x=>x.startsWith('form or shape')?x.replace(/^form or shape/,'new forms or shapes'):'new forms of '+x}, proto:{fn:x=>'early or original forms of '+x},
    paleo:{fn:x=>'ancient forms of '+x}, palaeo:{fn:x=>'ancient forms of '+x},
    archaeo:{fn:x=>'ancient forms of '+x}, pre:{fn:x=>x+' before a reference event'},
    post:{fn:x=>x+' after a reference event'}, retro:{fn:x=>'backward-looking or earlier forms of '+x},
    re:{fn:x=>'renewed or repeated '+x}, co:{fn:x=>'joint '+x}, con:{fn:x=>'combined '+x},
    syn:{fn:x=>'combined '+x}, sym:{fn:x=>'joint '+x}, inter:{fn:x=>x+' between entities'},
    intra:{fn:x=>x+' within an entity'}, trans:{fn:x=>x+' across boundaries'},
    cross:{fn:x=>x+' across boundaries'}, circum:{fn:x=>x+' around a boundary'},
    peri:{fn:x=>x+' around a surrounding area'}, para:{fn:x=>x+' alongside or beyond a usual form'},
    meta:{fn:x=>'higher-level reflection on '+x}, epi:{fn:x=>x+' upon or above something'},
    endo:{fn:x=>'internal '+x}, exo:{fn:x=>'external '+x}, ecto:{fn:x=>'external '+x},
    ect:{fn:x=>'external '+x}, ento:{fn:x=>'internal '+x}, meso:{fn:x=>'intermediate '+x},
    auto:{fn:x=>'self-directed '+x}, allo:{fn:x=>'externally directed or other-related '+x},
    hetero:{fn:x=>'diverse forms of '+x}, homo:{fn:x=>'similar forms of '+x},
    iso:{fn:x=>'equal or uniform '+x}, ortho:{fn:x=>'correct or straight '+x},
    dys:{fn:x=>'impaired or difficult '+x}, eu:{fn:x=>'healthy or favorable '+x},
    mal:{fn:x=>'harmful or faulty '+x}, pan:{fn:x=>'all forms of '+x},
    omni:{fn:x=>'all forms of '+x}, poly:{fn:x=>'many forms of '+x},
    multi:{fn:x=>'multiple forms of '+x}, mono:{fn:x=>'a single form of '+x},
    uni:{fn:x=>'a single form of '+x}, bi:{fn:x=>'two forms of '+x},
    di:{fn:x=>'two forms of '+x}, tri:{fn:x=>'three forms of '+x},
    tetra:{fn:x=>'four forms of '+x}, quadri:{fn:x=>'four forms of '+x},
    semi:{fn:x=>'partial '+x}, hemi:{fn:x=>'half of '+x}, demi:{fn:x=>'partial '+x},
    quasi:{fn:x=>'something resembling '+x},
    tele:{fn:x=>x+' at a distance'}, geo:{fn:x=>x+' related to the earth'},
    bio:{fn:x=>x+' related to life'}, electro:{fn:x=>x+' related to electricity'},
    hydro:{fn:x=>x+' related to water'}, thermo:{fn:x=>x+' related to heat'},
    photo:{fn:x=>x+' related to light'}, neuro:{fn:x=>x+' related to the nervous system'},
    psycho:{fn:x=>x+' related to the mind'}, chrono:{fn:x=>x+' related to time'},
    aero:{fn:x=>x+' related to air'}, eco:{fn:x=>x+' related to the environment'}
  };
  const suffix = {
    ology:x=>'the study of '+x, logy:x=>'the study of '+x, iology:x=>'the study of '+x,
    nomy:x=>'the systematic organization or study of '+x, graphy:x=>'the recording or description of '+x,
    graph:x=>'a device or record for representing '+x, gram:x=>'a written or recorded representation of '+x,
    scope:x=>'an instrument for viewing or examining '+x, scopy:x=>'the visual examination of '+x,
    meter:x=>'an instrument for measuring '+x, metre:x=>'an instrument for measuring '+x,
    metry:x=>'the measurement of '+x, metric:x=>'relating to the measurement of '+x,
    phone:x=>'a sound-producing or sound-related device for '+x, phony:x=>'sounds associated with '+x,
    phobia:x=>'fear of or aversion to '+x, phobic:x=>'having a fear of or aversion to '+x,
    phile:x=>'a person with an affinity for '+x, philia:x=>'an affinity for '+x,
    philic:x=>'having an affinity for '+x, mania:x=>'an intense preoccupation with '+x,
    maniac:x=>'a person intensely preoccupied with '+x,
    cracy:x=>'a system of rule based on '+x, crat:x=>'a person associated with rule based on '+x,
    archy:x=>'a system of rule or authority involving '+x, arch:x=>'a ruler or chief associated with '+x,
    ism:x=>'a practice, belief, or system associated with '+x,
    ist:x=>'a person who studies, practices, or supports '+x,
    ian:x=>'a person associated with '+x, ite:x=>'a member, follower, or substance associated with '+x,
    er:x=>'a person or thing associated with '+x, or:x=>'a person or thing associated with '+x, ifier:x=>'a person or device that causes or produces '+x,
    inator:x=>'a person or device that carries out an action associated with '+x,
    ee:x=>'a person affected by or receiving '+x, ess:x=>'a feminine person or role associated with '+x,
    ity:x=>'a quality or state associated with '+x, ty:x=>'a state or quality associated with '+x, ia:x=>'a condition or state associated with '+x,
    ness:x=>'a quality or state associated with '+x, hood:x=>'a state or collective condition associated with '+x,
    ship:x=>'a status, relationship, or condition involving '+x, dom:x=>'a domain or condition of '+x,
    ment:x=>'a result or process involving '+x, tion:x=>'an action or process involving '+x,
    ation:x=>'an action or process involving '+x, sion:x=>'an action or process involving '+x,
    ance:x=>'an action or state associated with '+x, ence:x=>'an action or state associated with '+x,
    al:x=>'relating to '+x, ial:x=>'relating to '+x, ic:x=>'relating to '+x,
    ical:x=>'relating to '+x, ac:x=>'relating to '+x, ary:x=>'relating to '+x,
    ous:x=>'characterized by '+x, eous:x=>'characterized by '+x, ious:x=>'characterized by '+x,
    ive:x=>'having a tendency toward '+x, ative:x=>'having a tendency toward '+x,
    able:x=>'capable of or suitable for '+x, ible:x=>'capable of or suitable for '+x,
    ful:x=>'full of or characterized by '+x, less:x=>'without '+x,
    ly:x=>'in a manner associated with '+x, ish:x=>'somewhat like '+x, like:x=>'resembling '+x,
    oid:x=>'something resembling '+x, oidal:x=>'resembling '+x,
    esque:x=>'in the style of '+x, wise:x=>'with respect to '+x,
    let:x=>'a small form of '+x, ette:x=>'a small or related form of '+x,
    ling:x=>'a small or related being associated with '+x, kin:x=>'a small or related form of '+x,
    arium:x=>'a place or container for '+x, orium:x=>'a place or container for '+x,
    ery:x=>'a place, activity, or collection associated with '+x,
    ize:x=>'to make, cause, or convert something in relation to '+x,
    ise:x=>'to make, cause, or convert something in relation to '+x,
    ify:x=>'to cause or make something related to '+x, en:x=>'to make or become related to '+x,
    gen:x=>'something that produces or originates '+x, genesis:x=>'the formation or origin of '+x,
    genic:x=>'producing or originating from '+x, genous:x=>'producing or originating from '+x,
    logue:x=>'a discourse or account involving '+x, pathy:x=>'a condition, feeling, or treatment associated with '+x,
    path:x=>'a person or condition associated with '+x, osis:x=>'a process or condition associated with '+x,
    iasis:x=>'a condition associated with '+x, itis:x=>'inflammation associated with '+x,
    oma:x=>'a growth or mass associated with '+x, algia:x=>'pain associated with '+x,
    ectomy:x=>'the surgical removal of something associated with '+x,
    tomy:x=>'a cutting or incision associated with '+x, plasty:x=>'repair or reshaping associated with '+x,
    therapy:x=>'treatment associated with '+x, cide:x=>'the killing or destruction of '+x,
    vore:x=>'an organism that consumes '+x, vorous:x=>'consuming '+x,
    morph:x=>'a form or shape associated with '+x, morphic:x=>'having a form associated with '+x,
    troph:x=>'an organism nourished by '+x, trophy:x=>'nourishment or growth associated with '+x
  };
  function cleanGloss(value) {
    return String(value||'').split(/\s+\/\s+/)[0].replace(/^(?:\s*\([^)]{1,55}\)\s*)+/,'')
      .replace(/^[“"']|[”"']$/g,'').replace(/[.?!;]+$/,'').replace(/\s+/g,' ').trim();
  }
  function usefulGloss(value) {
    const g=cleanGloss(value);
    if(!g || g.length>260 || /^(?:see\s|alternative\s+(?:form|spelling)|variant\s+(?:form|spelling)|obsolete\s+(?:form|spelling)|a misspelling|the (?:plural|past|present|comparative|superlative) (?:form|tense|participle)\b)/i.test(g))return '';
    return g;
  }
  function evidence(item) {
    if(!item)return {form:'',kind:'',gloss:'',rows:[]};
    const rows=Array.isArray(item.rows)?item.rows:[];
    const ranked=rows.map((r,i)=>({r,i,g:usefulGloss(r?.[3])})).filter(x=>x.g);
    ranked.sort((a,b)=>{
      const rank=x=>(/original Word Machine/i.test(String(x.r[2]))?100:0)+(/lexical base \(noun\)/i.test(String(x.r[2]))?10:0)+(x.g.length<75?5:0);
      return rank(b)-rank(a)||a.i-b.i;
    });
    const chosen=ranked[0];return {form:String(item.form||''),kind:String(chosen?.r[2]||''),gloss:chosen?.g||'',rows};
  }
  const capitalize=s=>s? s[0].toUpperCase()+s.slice(1):s;
  const join=xs=>xs.length<2?(xs[0]||''):xs.length===2?xs.join(' and '):xs.slice(0,-1).join(', ')+', and '+xs[xs.length-1];
  function gerund(word) {
    const irregular={be:'being',run:'running',sit:'sitting',get:'getting',swim:'swimming',stop:'stopping',begin:'beginning',put:'putting',cut:'cutting',set:'setting',let:'letting',hit:'hitting',hop:'hopping',plan:'planning',prefer:'preferring',refer:'referring',forget:'forgetting',admit:'admitting',occur:'occurring',lie:'lying',die:'dying',tie:'tying',see:'seeing',agree:'agreeing',dye:'dyeing'};
    if(Object.hasOwn(irregular,word))return irregular[word];
    if(!/^[a-z]+$/.test(word))return '';
    if(/ie$/.test(word))return word.slice(0,-2)+'ying';
    if(/[^eoy]e$/.test(word))return word.slice(0,-1)+'ing';
    return word+'ing';
  }
  function rootConcept(ev) {
    if(Object.hasOwn(rootMeanings,ev.form))return {text:rootMeanings[ev.form],certain:true};
    if(/lexical base \(noun\)/i.test(ev.kind))return {text:ev.form,certain:true};
    if(/lexical base \(adjective\)/i.test(ev.kind))return {text:'the quality of being '+ev.form,certain:true};
    if(/lexical base \(verb\)/i.test(ev.kind))return {text:gerund(ev.form)||'the action denoted by “'+ev.form+'”',certain:true};
    if(ev.gloss && ev.gloss.length<=65 && !/^(?:forms?|used\s+(?:to|in)|relating to|denoting|indicating|a prefix|a suffix)\b/i.test(ev.gloss))return {text:ev.gloss.replace(/^the meaning of\s+/i,''),certain:true};
    return {text:'the concept of “'+ev.form+'”',certain:false};
  }
  function inferPrefix(ev) {
    if(Object.hasOwn(pref,ev.form))return pref[ev.form];
    const g=ev.gloss.toLowerCase();
    if(!g)return null;
    // Match a narrow, explicit semantic clue; lengthy grammatical descriptions may describe several incompatible senses.
    if(/^against(?:\b|$)|^oppos(?:ite of|ition to|ing)(?:\b|$)/.test(g))return {fn:x=>'opposition to '+x,outer:true};
    if(/^before(?:\b|$)|^prior to\b/.test(g))return {fn:x=>x+' before a reference event'};
    if(/^after(?:\b|$)|^following\b/.test(g))return {fn:x=>x+' after a reference event'};
    if(/^(?:small|tiny|minute|very small)(?:\b|$)/.test(g))return {fn:x=>'small-scale '+x};
    if(/^(?:large|huge|great|very large)(?:\b|$)/.test(g))return {fn:x=>'large-scale '+x};
    if(/^(?:new|novel|recent)(?:\b|$)/.test(g))return {fn:x=>'new forms of '+x};
    if(/^without(?:\b|$)|^absence of\b|^not$/.test(g))return {fn:x=>'absence of '+x,outer:true};
    if(/^(?:one|single)$/.test(g))return {fn:x=>'a single form of '+x};
    if(/^(?:two|double)$/.test(g))return {fn:x=>'two forms of '+x};
    if(/^(?:many|multiple)$/.test(g))return {fn:x=>'multiple forms of '+x};
    if(/^self(?:\b|$)/.test(g))return {fn:x=>'self-directed '+x};
    const alias=g.match(/^(?:a )?(?:variant|alternative form) of ([a-z]+)-/);
    if(alias&&Object.hasOwn(pref,alias[1]))return pref[alias[1]];
    const topic=g.match(/^(?:(?:of or )?(?:relating|related|pertaining) to|combining form of|forms? (?:medical |scientific |technical )?terms relating to)\s+(.+)/);
    if(topic&&topic[1].length<=65)return {fn:x=>x+' related to '+topic[1]};
    if(g.length<=45&&!/\b(?:form|spelling|used|forming|prefix|suffix|plural|tense|participle|verb|noun|adjective|variant|indicat|denot|refers|meaning|multiplies)\b/.test(g)&&!/[();:]/.test(g))return {fn:x=>x+' associated with '+g};
    return null;
  }
  function inferSuffix(ev) {
    if(Object.hasOwn(suffix,ev.form))return suffix[ev.form];
    const g=ev.gloss.toLowerCase().replace(/^(?:a|an)\s+/,'');
    if(!g)return null;
    if(/^study of\b|^the study of\b/.test(g))return x=>'the study of '+x;
    if(/^(?:fear of|aversion to)\b/.test(g))return x=>'fear of or aversion to '+x;
    if(/^(?:relating to|pertaining to|of or pertaining to|of or relating to)\b/.test(g))return x=>'relating to '+x;
    if(/(?:forms?|forming|to form|creates?|creating)\s+(?:an?\s+)?(?:[\w-]+\s+){0,2}adjectives?\b/.test(g))return x=>'characterized by or relating to '+x;
    if(/(?:forms?|forming|to form|creates?|creating)\s+(?:an?\s+)?(?:[\w-]+\s+){0,2}adverbs?\b/.test(g))return x=>'in a manner associated with '+x;
    if(/(?:forms?|forming|to form|creates?|creating)\s+(?:an?\s+)?(?:[\w-]+\s+){0,2}verbs?\b/.test(g))return x=>'to act on or make something related to '+x;
    if(/(?:forms?|forming|to form|creates?|creating)\s+(?:an?\s+)?(?:[\w-]+\s+){0,2}nouns?\b/.test(g))return x=>'a thing, state, or concept associated with '+x;
    if(/^(?:state|quality|condition)\b/.test(g))return x=>'a quality or state associated with '+x;
    if(/^(?:person|one who|someone who)\b/.test(g))return x=>'a person associated with '+x;
    if(/^(?:without|lacking)\b/.test(g))return x=>'without '+x;
    const plural=g.match(/^plural of -([a-z]+)/);
    if(plural&&Object.hasOwn(suffix,plural[1]))return x=>'multiple instances of '+suffix[plural[1]](x).replace(/^(?:a|an|the)\s+/,'');
    const ref=g.match(/^(?:variant|alternative form) of -([a-z]+)/);
    if(ref&&Object.hasOwn(suffix,ref[1]))return suffix[ref[1]];
    if(/^(?:fictional|metaphorical|fictional or metaphorical)?\s*(?:place|region|location)\b|\bplace names\b/.test(g))return x=>'a place or region associated with '+x;
    if(/^denoting an? (?:end|conclusion)\b/.test(g))return x=>'an ending or conclusion involving '+x;
    if(/^(?:used to form names of|used in the names of)\b/.test(g)&&g.length<=90)return x=>'a name associated with '+x+' and '+g.replace(/^(?:used to form names of|used in the names of)\s+/,'');
    return null;
  }
  function tidyPhrase(s) {
    return capitalize(s.replace(/\s+/g,' ').trim().replace(/[.?!]+$/,''))+'.';
  }
  function interpret(items) {
    // Positions matter: prefix-prefix-root-root-root-suffix-suffix.
    const ev=items.map(evidence), center=ev[3], limited=[], roots=ev.slice(2,5);
    if(!center?.form)return {text:'No central root is selected.',partial:true,unresolved:[],clues:[]};
    const primary=rootConcept(center);
    if(!primary.certain)limited.push({form:center.form,role:'root',gloss:center.gloss});
    const extras=roots.filter((e,i)=>e.form&&i!==1).map(e=>{const c=rootConcept(e);if(!c.certain)limited.push({form:e.form,role:'root',gloss:e.gloss});return c.text;});
    const uniqueExtras=[...new Set(extras.filter(x=>x!==primary.text))];
    let phrase=primary.text+(uniqueExtras.length?' involving '+join(uniqueExtras):'');
    const modifiers=[],outer=[];
    // Nearest prefixes modify the roots first. Negation/opposition may modify the finished concept.
    for(const e of [ev[1],ev[0]])if(e.form){const rule=inferPrefix(e);if(!rule)limited.push({form:e.form,role:'prefix',gloss:e.gloss});else (rule.outer?outer:modifiers).push(rule.fn);}
    for(const fn of modifiers)phrase=fn(phrase);
    for(const e of ev.slice(5,7))if(e.form){const rule=inferSuffix(e);if(rule)phrase=rule(phrase);else limited.push({form:e.form,role:'suffix',gloss:e.gloss});}
    for(const fn of outer)phrase=fn(phrase);
    // Preserve missing/unsupported parts explicitly rather than silently assuming their meaning.
    return {text:tidyPhrase(phrase),partial:limited.length>0,unresolved:limited,
      clues:ev.filter(e=>e.form).map(e=>({form:e.form,gloss:e.gloss,kind:e.kind}))};
  }
  const api={interpret,cleanGloss};
  if(typeof module!=='undefined'&&module.exports)module.exports=api;
  else global.HyperMeaning=api;
})(typeof globalThis!=='undefined'?globalThis:this);
