/* Pedagogical recommendations from practice activity, not official exam predictions. */
(() => {
  'use strict';
  const durations=[7,15,30],goals=[5,10,15,20,30,50],dayMs=86400000;
  const goalKey='pn-free-daily-goal-v15';
  function freeGoal(){try{const n=Number(localStorage.getItem(goalKey));return goals.includes(n)?n:10;}catch{return 10;}}
  function setFreeGoal(n){if(!goals.includes(n))return false;try{localStorage.setItem(goalKey,String(n));return true;}catch{return false;}}
  const offset=(from,to)=>Math.round((Date.parse(to+'T00:00:00Z')-Date.parse(from+'T00:00:00Z'))/dayMs);
  const addDays=(d,n)=>new Date(Date.parse(d+'T00:00:00Z')+dayMs*n).toISOString().slice(0,10);
  const today=()=>window.PNStudy.day(Date.now());
  function counts(summary){
    const days=Object.create(null);
    for(const a of summary.answers)days[a.day]=(days[a.day]||0)+1;
    return days;
  }
  function latest(summary){
    const map=new Map();
    for(const a of summary.answers){const old=map.get(a.qid);if(!old||a.t>=old.t)map.set(a.qid,a);}
    return [...map.values()];
  }
  function ranking(summary,categories){
    const map=Object.fromEntries(categories.map(c=>[c,{category:c,total:0,correct:0}]));
    for(const a of latest(summary)){const c=map[a.category];if(c){c.total++;c.correct+=Number(a.correct);}}
    return Object.values(map).sort((a,b)=>{
      // Unpractised categories first; then a smoothed accuracy to avoid one lucky answer.
      if(!a.total||!b.total)return Number(!!a.total)-Number(!!b.total);
      return (a.correct+1)/(a.total+2)-(b.correct+1)/(b.total+2)||a.total-b.total;
    });
  }
  function readiness(summary,categories){
    const all=latest(summary),rank=ranking(summary,categories);
    const total=all.length,accuracy=total?all.filter(a=>a.correct).length/total:0;
    const represented=rank.filter(c=>c.total>=3).length,covered=rank.filter(c=>c.total>=5).length;
    return {score:total>=20&&represented>=3?Math.round(100*(.8*accuracy+.2*covered/categories.length)):null,total,accuracy:Math.round(accuracy*100),covered,represented};
  }
  function progress(plan,summary,date=today()){
    const n=counts(summary),index=offset(plan.startDay,date);
    const calendar=Array.from({length:plan.duration},(_,i)=>{const day=addDays(plan.startDay,i);return {day,index:i,answered:n[day]||0,done:day<=date&&(n[day]||0)>=plan.daily};});
    return {calendar,index,ended:index>=plan.duration,notStarted:index<0,complete:calendar.filter(d=>d.done).length,answered:n[date]||0,remaining:Math.max(0,plan.daily-(n[date]||0))};
  }
  function focus(summary,categories,index=0){
    const ranked=ranking(summary,categories);
    const anchor=categories[((index%categories.length)+categories.length)%categories.length];
    const other=ranked.find(r=>r.category!==anchor)?.category;
    return [anchor,other].filter(Boolean);
  }
  function recommendation(kind,plan,summary,categories,date=today()){
    const ranked=ranking(summary,categories);
    let focusCats, count=10;
    if(kind==='day'){
      if(!plan?.active)return null;
      const p=progress(plan,summary,date);if(p.ended||p.notStarted)return null;
      focusCats=focus(summary,categories,p.index);
      count=p.remaining||10;
    }else if(kind==='weak'){focusCats=ranked.slice(0,2).map(r=>r.category);}
    else if(kind==='priority'){focusCats=categories.slice();}
    else return null;
    const all=latest(summary).filter(a=>!window.PNStudy.isNormal(a.qid));
    const review=all.filter(a=>!a.correct&&focusCats.includes(a.category)).sort((a,b)=>a.t-b.t);
    return {action:'study_plan',kind,count,categories:focusCats,review_ids:review.slice(0,15).map(a=>a.qid),seen_ids:all.map(a=>a.qid).slice(0,600)};
  }
  window.PNPlan={durations,goals,freeGoal,setFreeGoal,today,counts,latest,ranking,readiness,progress,focus,recommendation,addDays};
})();
