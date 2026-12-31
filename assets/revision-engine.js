/* Pedagogical estimates derived from existing answer events; no new database state. */
(() => {
  'use strict';
  const intervals=[3,7,15,30], dayMs=86400000;
  const kinds=['due','recurring','mistakes','saved','learning','consolidating','mastered'];
  const labels={due:'Revisão de hoje',recurring:'Erros recorrentes',mistakes:'Rever erros',saved:'Perguntas guardadas',learning:'Em aprendizagem',consolidating:'Em consolidação',mastered:'Dominadas'};
  const validDay=d=>typeof d==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(d)&&Number.isFinite(Date.parse(d+'T00:00:00Z'));
  const addDays=(d,n)=>new Date(Date.parse(d+'T00:00:00Z')+dayMs*n).toISOString().slice(0,10);
  const today=()=>window.PNStudy.day(Date.now());
  function analyze(summary,date=today()){
    const groups=new Map();
    for(const a of summary.answers||[]){
      if(!Number.isInteger(a.qid)||a.qid<=0||typeof a.category!=='string'||typeof a.correct!=='boolean'||!validDay(a.day)||!Number.isFinite(a.t)||a.day>date)continue;
      if(!groups.has(a.qid))groups.set(a.qid,[]);
      groups.get(a.qid).push(a);
    }
    const result=[];
    for(const [qid,events] of groups){
      // Stable replay: calendar day first, then time, ties prefer mistakes.
      events.sort((a,b)=>a.day.localeCompare(b.day)||a.t-b.t||Number(b.correct)-Number(a.correct));
      const days=new Map();
      for(const row of events){const d=days.get(row.day)||{last:row,hadError:false};d.last=row;d.hadError ||= !row.correct;days.set(row.day,d);}
      let stage=0,due=null,errors=0,last=null,errorDays=0;
      const recentFrom=addDays(date,-29);
      for(const [day,{last:answer,hadError}] of days){
        last=answer;
        if(hadError){stage=0;due=addDays(day,1);if(day>=recentFrom)errorDays++;}
        if(!answer.correct){stage=0;due=addDays(day,1);}
        else if(stage===0||day>=due){stage=Math.min(stage+1,intervals.length);due=addDays(day,intervals[stage-1]);}
        // Early correct practice is useful but does not advance or postpone the review.
      }
      errors=events.filter(a=>!a.correct).length;
      const state=stage===0?'learning':stage===intervals.length?'mastered':'consolidating';
      result.push({qid,category:last.category,stage,state,due,lastDay:last.day,t:last.t,correct:last.correct,attempts:events.length,errors,errorDays,recurring:errorDays>=2&&state!=='mastered'});
    }
    return result;
  }
  const bankMatch=(qid,scope)=>scope==='all'||(scope==='normal'?window.PNStudy.isNormal(qid):!window.PNStudy.isNormal(qid));
  const order=(a,b)=>String(a.due||'9999-12-31').localeCompare(String(b.due||'9999-12-31'))||b.errorDays-a.errorDays||a.qid-b.qid;
  function select(summary,kind,{scope='all',category='',date=today(),rows}={}){
    if(!kinds.includes(kind)||!['all','normal','premium'].includes(scope))return [];
    const source=rows||analyze(summary,date),lookup=new Map(source.map(r=>[r.qid,r]));
    let list;
    if(kind==='saved')list=(summary.saved||[]).map(r=>lookup.get(r.qid)||{...r,state:'new',due:null,attempts:0,errors:0,errorDays:0});
    else if(kind==='mistakes')list=source.filter(r=>!r.correct);
    else if(kind==='due')list=source.filter(r=>r.due<=date);
    else if(kind==='recurring')list=source.filter(r=>r.recurring);
    else list=source.filter(r=>r.state===kind);
    const unique=new Map(list.filter(r=>Number.isInteger(r.qid)&&bankMatch(r.qid,scope)&&(!category||r.category===category)).map(r=>[r.qid,r]));
    return [...unique.values()].sort(kind==='recurring'?(a,b)=>b.errorDays-a.errorDays||order(a,b):order);
  }
  function metrics(rows,totals,{scope='all',category='',date=today()}={}){
    const filtered=rows.filter(r=>bankMatch(r.qid,scope)&&(!category||r.category===category));
    const total=Object.entries(totals).filter(([cat])=>!category||cat===category).reduce((n,[,v])=>n+(scope==='all'?v.normal+v.premium:v[scope]),0);
    const state={learning:0,consolidating:0,mastered:0};
    for(const r of filtered)state[r.state]++;
    return {total,new:Math.max(0,total-filtered.length),...state,practiced:filtered.length,due:filtered.filter(r=>r.due<=date).length,recurring:filtered.filter(r=>r.recurring).length};
  }
  window.PNRevision={intervals,kinds,labels,today,addDays,analyze,select,metrics};
})();
