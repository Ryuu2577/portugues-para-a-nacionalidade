(() => {
  'use strict';
  const prefix='pn-study-v13:';
  const key=uid=>prefix+(uid?'premium:'+uid:'device');
  const blank=()=>({answers:{},tests:{},saved:{},bookmarks:{},plan:null});
  function read(uid){
    try{
      const d=JSON.parse(localStorage.getItem(key(uid)));
      if(!(d&&d.answers&&d.tests&&d.saved))return blank();
      if(!d.bookmarks){
        d.bookmarks={};
        for(const [k,v] of Object.entries(d.saved))d.bookmarks[k]={...v,active:true,op:'legacy-'+k};
      }
      if(!d.plan)d.plan=null;
      return d;
    }catch{return blank();}
  }
  function change(uid,fn){
    const d=read(uid);fn(d);
    try{localStorage.setItem(key(uid),JSON.stringify(d));window.dispatchEvent(new CustomEvent('pn-study-change',{detail:{uid}}));return true;}
    catch{window.dispatchEvent(new Event('pn-study-error'));return false;}
  }
  function id(){return crypto.randomUUID?crypto.randomUUID():Date.now().toString(36)+'-'+Math.random().toString(36).slice(2);}
  function day(t){const d=new Date(t);return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');}
  function answer(uid,sid,qid,category,correct,t=Date.now()){
    return change(uid,d=>{const k=sid+':'+qid;if(!d.answers[k])d.answers[k]={qid,category,correct:!!correct,t,day:day(t)};});
  }
  function finish(uid,sid,record,rows=[]){
    return change(uid,d=>{
      if(d.tests[sid])return;
      const t=Date.now();
      for(const r of rows){const k=sid+':'+r.qid;if(!d.answers[k])d.answers[k]={...r,t,day:day(t)};}
      d.tests[sid]={...record,t,day:day(t)};
    });
  }
  function toggle(uid,qid,category){
    const ok=change(uid,d=>{
      const active=!d.saved[qid],t=Math.max(Date.now(),(d.bookmarks[qid]?.t||0)+1);
      const event={qid,category,t,active,op:id()};
      d.bookmarks[qid]=event;
      if(active)d.saved[qid]={qid,category,t};else delete d.saved[qid];
    });
    return ok;
  }
  const bookmarkPainters=new WeakMap();
  window.addEventListener('pn-study-sync',()=>{document.querySelectorAll('.study-bookmark').forEach(b=>bookmarkPainters.get(b)?.());});
  function bookmark(uid,qid,category){
    const b=document.createElement('button');b.type='button';b.className='secondary study-bookmark';
    function paint(){const active=!!read(uid).saved[qid];b.textContent=active?'★ Guardada':'☆ Guardar pergunta';b.setAttribute('aria-pressed',String(active));}
    bookmarkPainters.set(b,paint);paint();b.onclick=()=>{if(toggle(uid,qid,category))paint();else b.textContent='Não foi possível guardar';};return b;
  }
  const isNormal=qid=>Number.isInteger(qid)&&qid>0&&qid<1000;
  function summary(uid,scope='all'){
    const d=read(uid),accept=qid=>scope==='all'||(scope==='normal'?isNormal(qid):!isNormal(qid));
    const answers=Object.values(d.answers).filter(a=>accept(a.qid)).sort((a,b)=>a.t-b.t),latest=new Map(),categories={},days=new Set();
    for(const a of answers){latest.set(a.qid,a);days.add(a.day);const c=categories[a.category]??={total:0,correct:0};c.total++;c.correct+=Number(a.correct);}
    const tests=Object.values(d.tests).filter(t=>scope==='all'||(scope==='normal'?t.mode==='Gratuito':t.mode!=='Gratuito')).sort((a,b)=>b.t-a.t);for(const t of tests)if(t.answered>0)days.add(t.day);
    return {answers,categories,days,tests,mistakes:[...latest.values()].filter(a=>!a.correct),saved:Object.values(d.saved).filter(a=>accept(a.qid)),unique:latest.size};
  }
  function streak(days){
    const cursor=new Date();cursor.setHours(12,0,0,0);
    if(!days.has(day(cursor)))cursor.setDate(cursor.getDate()-1);
    let count=0;while(days.has(day(cursor))){count++;cursor.setDate(cursor.getDate()-1);}return count;
  }
  function setPlan(uid,duration,daily,active=true){
    if(!uid||![7,15,30].includes(duration)||![5,10,15,20,30,50].includes(daily))return false;
    return change(uid,d=>{
      const t=Math.max(Date.now(),(d.plan?.t||0)+1);
      d.plan={active,duration,daily,startDay:active?day(Date.now()):(d.plan?.startDay||day(Date.now())),t,op:id()};
    });
  }
  // Explicit one-account claim of old shared-device history. Persist a journal
  // before copying so a partial failure can be retried only by the same account.
  const importKey='pn-study-import-v151';
  function importDevice(uid){
    if(!uid)return false;
    try{
      const inProgress=JSON.parse(localStorage.getItem('pn-session')||'null');
      if(inProgress&&!inProgress.finished&&!inProgress.studyOwner)return false;
      const src=read(null),journal=JSON.parse(localStorage.getItem(importKey)||'null');
      if(journal&&journal.uid!==uid)return false;
      const selection=journal||{uid,answers:Object.keys(src.answers).filter(k=>isNormal(src.answers[k].qid)),tests:Object.keys(src.tests).filter(k=>src.tests[k].mode==='Gratuito'),saved:Object.keys(src.saved).filter(k=>isNormal(src.saved[k].qid))};
      localStorage.setItem(importKey,JSON.stringify(selection));
      const d=read(uid);
      for(const k of selection.answers)if(src.answers[k]&&!d.answers[k])d.answers[k]=src.answers[k];
      for(const k of selection.tests)if(src.tests[k]&&!d.tests[k])d.tests[k]=src.tests[k];
      for(const k of selection.saved){
        const v=src.saved[k];if(!v)continue;
        // Never overwrite an account's more recent save/remove action.
        const event={...v,active:true,op:'legacy-'+k};
        const old=d.bookmarks[k];
        if(!old||event.t>old.t||(event.t===old.t&&event.op>old.op)){
          d.bookmarks[k]=event;d.saved[k]={qid:v.qid,category:v.category,t:v.t};
        }
      }
      localStorage.setItem(key(uid),JSON.stringify(d));
      // Remove only the local entries transferred. Preserve the legacy
      // aggregate pn-v02, new records and any unrelated data.
      const current=read(null);
      for(const k of selection.answers)if(JSON.stringify(current.answers[k])===JSON.stringify(src.answers[k]))delete current.answers[k];
      for(const k of selection.tests)if(JSON.stringify(current.tests[k])===JSON.stringify(src.tests[k]))delete current.tests[k];
      for(const k of selection.saved)if(JSON.stringify(current.saved[k])===JSON.stringify(src.saved[k])){delete current.saved[k];delete current.bookmarks[k];}
      localStorage.setItem(key(null),JSON.stringify(current));
      localStorage.removeItem(importKey);
      window.dispatchEvent(new CustomEvent('pn-study-change',{detail:{uid}}));
      return true;
    }catch{window.dispatchEvent(new Event('pn-study-error'));return false;}
  }
  function exportCloud(uid){
    if(!uid)throw Error('Conta não autorizada');
    const d=read(uid);
    return {answers:d.answers,tests:d.tests,bookmarks:d.bookmarks,plan:d.plan};
  }
  function applyCloud(uid,cloud){
    if(!uid||!cloud||!cloud.answers||!cloud.tests||!cloud.bookmarks)return false;
    const d=read(uid);
    // Keep local activity recorded while the request was in flight. Cloud wins
    // immutable ID collisions; bookmark operations use last-write-wins with ties by ID.
    d.answers={...d.answers,...cloud.answers};
    d.tests={...d.tests,...cloud.tests};
    for(const [k,v] of Object.entries(cloud.bookmarks)){
      const old=d.bookmarks[k];
      if(!old||v.t>old.t||(v.t===old.t&&v.op>old.op))d.bookmarks[k]=v;
    }
    const plan=cloud.plan;
    if(plan&&(!d.plan||plan.t>d.plan.t||(plan.t===d.plan.t&&plan.op>d.plan.op)))d.plan=plan;
    d.saved={};
    for(const [k,v] of Object.entries(d.bookmarks))if(v.active)d.saved[k]={qid:v.qid,category:v.category,t:v.t};
    try{
      const value=JSON.stringify(d);
      if(localStorage.getItem(key(uid))!==value){
        localStorage.setItem(key(uid),value);
        window.dispatchEvent(new CustomEvent('pn-study-sync',{detail:{uid}}));
      }
      return true;
    }catch{return false;}
  }
  window.PNStudy={id,read,answer,finish,toggle,bookmark,summary,streak,day,exportCloud,applyCloud,setPlan,isNormal,importDevice};
})();
