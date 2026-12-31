(() => {
  'use strict';
  const prefix='pn-study-v13:';
  const key=uid=>prefix+(uid?'premium:'+uid:'device');
  const blank=()=>({answers:{},tests:{},saved:{}});
  function read(uid){try{const d=JSON.parse(localStorage.getItem(key(uid)));return d&&d.answers&&d.tests&&d.saved?d:blank();}catch{return blank();}}
  function change(uid,fn){
    const d=read(uid);fn(d);
    try{localStorage.setItem(key(uid),JSON.stringify(d));window.dispatchEvent(new Event('pn-study-change'));return true;}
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
    const ok=change(uid,d=>{if(d.saved[qid])delete d.saved[qid];else d.saved[qid]={qid,category,t:Date.now()};});
    return ok;
  }
  function bookmark(uid,qid,category){
    const b=document.createElement('button');b.type='button';b.className='secondary study-bookmark';
    function paint(){const active=!!read(uid).saved[qid];b.textContent=active?'★ Guardada':'☆ Guardar pergunta';b.setAttribute('aria-pressed',String(active));}
    paint();b.onclick=()=>{if(toggle(uid,qid,category))paint();else b.textContent='Não foi possível guardar';};return b;
  }
  function summary(uid){
    const d=read(uid),answers=Object.values(d.answers).sort((a,b)=>a.t-b.t),latest=new Map(),categories={},days=new Set();
    for(const a of answers){latest.set(a.qid,a);days.add(a.day);const c=categories[a.category]??={total:0,correct:0};c.total++;c.correct+=Number(a.correct);}
    const tests=Object.values(d.tests).sort((a,b)=>b.t-a.t);for(const t of tests)if(t.answered>0)days.add(t.day);
    return {answers,categories,days,tests,mistakes:[...latest.values()].filter(a=>!a.correct),saved:Object.values(d.saved),unique:latest.size};
  }
  function streak(days){
    const cursor=new Date();cursor.setHours(12,0,0,0);
    if(!days.has(day(cursor)))cursor.setDate(cursor.getDate()-1);
    let count=0;while(days.has(day(cursor))){count++;cursor.setDate(cursor.getDate()-1);}return count;
  }
  window.PNStudy={id,read,answer,finish,toggle,bookmark,summary,streak,day};
})();
