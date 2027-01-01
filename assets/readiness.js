/* Study indicator v1.8: derived from existing account history, not an official exam prediction. */
(() => {
  'use strict';
  const pct=(n,d)=>d?Math.round(100*n/d):null;
  const ratio=(n,d)=>d?n/d:0;
  const validDay=d=>typeof d==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(d)&&Number.isFinite(Date.parse(d+'T00:00:00Z'));
  const dayBefore=(d,n)=>new Date(Date.parse(d+'T00:00:00Z')-n*86400000).toISOString().slice(0,10);
  const latest=events=>{
    const m=new Map();
    for(const a of events){
      const old=m.get(a.qid);
      if(!old||a.day>old.day||(a.day===old.day&&(a.t>old.t||(a.t===old.t&&!a.correct&&old.correct))))m.set(a.qid,a);
    }
    return [...m.values()];
  };
  const rate=rows=>pct(rows.filter(r=>r.correct).length,rows.length);
  function analyze(summary,categories,date=window.PNRevision.today()){
    const events=(summary.answers||[]).filter(a=>Number.isSafeInteger(a.qid)&&a.qid>0&&categories.includes(a.category)&&typeof a.correct==='boolean'&&Number.isFinite(a.t)&&validDay(a.day)&&a.day<=date);
    const all=latest(events), recent=latest(events.filter(a=>a.day>=dayBefore(date,6))), prior=latest(events.filter(a=>a.day>=dayBefore(date,13)&&a.day<dayBefore(date,6)));
    const recent30=latest(events.filter(a=>a.day>=dayBefore(date,29)));
    const revision=window.PNRevision.analyze({answers:events},date);
    const mastered=revision.filter(r=>r.state==='mastered').length, recurring=revision.filter(r=>r.recurring).length;
    const groups=categories.map(category=>{
      const a=all.filter(r=>r.category===category), rows=revision.filter(r=>r.category===category);
      return {category,total:a.length,accuracy:rate(a),mastered:rows.filter(r=>r.state==='mastered').length,recurring:rows.filter(r=>r.recurring).length};
    });
    const represented=groups.filter(g=>g.total>=3).length;
    const ready=all.length>=20&&represented>=3;
    const accuracy=rate(all), recentAccuracy=rate(recent), priorAccuracy=rate(prior);
    const trend=recent.length>=5&&prior.length>=5?recentAccuracy-priorAccuracy:null;
    const recentDays=new Set(events.filter(a=>a.day>=dayBefore(date,13)).map(a=>a.day)).size;
    const exams=(summary.tests||[]).filter(t=>t.mode==='Simulação de exame'&&validDay(t.day)&&t.day<=date&&Number.isFinite(t.t)&&Number.isInteger(t.total)&&t.total>0&&Number.isInteger(t.answered)&&t.answered>=0&&t.answered<=t.total&&Number.isInteger(t.correct)&&t.correct>=0&&t.correct<=t.answered)
      .sort((a,b)=>b.t-a.t||a.correct-b.correct||a.total-b.total).slice(0,3);
    const examAccuracy=pct(exams.reduce((n,t)=>n+t.correct,0),exams.reduce((n,t)=>n+t.total,0));
    // Missing evidence contributes zero; never interpret absence as a wrong answer.
    const components=[
      {label:'Acerto nas últimas respostas',weight:35,value:accuracy,ratio:ratio(all.filter(a=>a.correct).length,all.length)},
      {label:'Diversidade de estudo',weight:15,value:pct(groups.reduce((n,g)=>n+Math.min(g.total,10),0),categories.length*10),ratio:ratio(groups.reduce((n,g)=>n+Math.min(g.total,10),0),categories.length*10)},
      {label:'Desempenho nos últimos 7 dias',weight:10,value:recentAccuracy,ratio:ratio(recent.filter(a=>a.correct).length,recent.length)},
      {label:'Consolidação espaçada',weight:15,value:pct(revision.reduce((n,r)=>n+r.stage,0),revision.length*4),ratio:ratio(revision.reduce((n,r)=>n+r.stage,0),revision.length*4)},
      {label:'Controlo de erros recorrentes (30 dias)',weight:10,value:pct(recent30.length-recurring,recent30.length),ratio:ratio(recent30.length-recurring,recent30.length)},
      {label:'Simulações de exame recentes',weight:10,value:examAccuracy,ratio:ratio(exams.reduce((n,t)=>n+t.correct,0),exams.reduce((n,t)=>n+t.total,0))},
      {label:'Regularidade (últimos 14 dias)',weight:5,value:pct(Math.min(recentDays,7),7),ratio:Math.min(recentDays,7)/7}
    ];
    const score=ready?Math.round(components.reduce((n,c)=>n+c.weight*Math.max(0,Math.min(1,c.ratio)),0)):null;
    const focus=[...groups].sort((a,b)=>Number(a.total>=5)-Number(b.total>=5)||(a.accuracy??-1)-(b.accuracy??-1)||a.total-b.total)[0];
    return {score,total:all.length,represented,groups,components,mastered,recurring,trend,recentDays,examAccuracy,examCount:exams.length,focus};
  }
  function render(summary,categories,esc){
    const r=analyze(summary,categories);
    const label=r.score===null?'A recolher dados':r.score<50?'A desenvolver bases':r.score<75?'Em preparação':'Bom ritmo de preparação';
    const recommendation=!r.total?'Começa por praticar várias categorias para criar o teu histórico.':r.recurring?'Revê os erros recorrentes no Centro de Revisão.':r.focus.total<5?'Explora também '+r.focus.category+', onde tens menos prática.':r.examCount===0?'Completa uma simulação de exame para incluir esse desempenho no indicador.':'Reforça '+r.focus.category+' com treino adaptativo.';
    const href=r.recurring?'revisao.html':r.examCount===0&&r.focus?.total>=5?'simulado-premium.html':'simulado-premium.html?plan=weak';
    const action=r.recurring?'Rever erros':r.examCount===0&&r.focus?.total>=5?'Fazer simulação':'Treino adaptativo';
    return `<section class="card readiness-card" id="preparacao" aria-labelledby="readiness-title">
      <div class="readiness-head"><div><h2 id="readiness-title">A tua preparação</h2><p class="muted">Indicador de estudo · testes normais e Premium</p></div><span class="readiness-badge">Premium</span></div>
      <div class="readiness-layout"><div class="readiness-overview">
        <div class="readiness-gauge" style="--readiness-progress:${r.score??0}%" role="img" aria-label="${r.score===null?'Ainda sem dados suficientes':r.score+' de 100 pontos'}"><div><strong>${r.score??'—'}</strong><span> / 100</span></div></div>
        <h3>${label}</h3><p class="muted">${r.score===null?'São necessárias 20 perguntas distintas e pelo menos 3 categorias com 3 perguntas distintas cada.':'Índice baseado no teu histórico. Continua a praticar para consolidar os conhecimentos.'}</p>
        <div class="readiness-evidence"><div><strong>${r.total}</strong><small>Perguntas distintas</small></div><div><strong>${r.mastered}</strong><small>Dominadas</small></div><div><strong>${r.recurring}</strong><small>Erros recorrentes</small></div><div><strong>${r.trend===null?'—':(r.trend>0?'+':'')+r.trend+' pp'}</strong><small>Evolução semanal</small></div></div>
      </div><div class="readiness-categories"><h3>Preparação por categoria</h3><p class="muted">Taxa de acerto na última resposta de cada pergunta distinta.</p>
        ${r.groups.map(g=>`<div class="readiness-category"><div><span>${esc(g.category)}</span><strong>${g.accuracy===null?'—':g.accuracy+'%'}</strong></div><progress aria-label="${esc(g.category)}: ${g.accuracy===null?'sem dados':g.accuracy+'%'}" max="100" value="${g.accuracy??0}"></progress><small>${g.total?g.total+' distintas · '+g.mastered+' dominadas':'Ainda não praticada'}</small></div>`).join('')}
      </div></div>
      <div class="readiness-next"><div><h3>Recomendação personalizada</h3><p>${esc(recommendation)}</p></div><a class="btn" href="${href}">${action}</a></div>
      <details class="readiness-method"><summary>Como é calculado o índice?</summary><p>O índice combina os fatores abaixo. A ausência de dados não soma pontos. A evolução compara a taxa de acerto das últimas duas semanas, com pelo menos 5 perguntas distintas em cada período; pp = pontos percentuais.</p><div class="readiness-factor-list">${r.components.map(c=>`<div><span>${c.label}</span><strong>${c.value===null?'Sem dados':c.value+'%'}</strong><small>Peso: ${c.weight}%</small></div>`).join('')}</div><p>Diversidade: até 10 perguntas distintas por categoria. Consolidação: etapas do Centro de Revisão. Regularidade: até 7 dias de prática nos últimos 14. Simulações: até 3 exames concluídos mais recentes, incluindo perguntas sem resposta na nota. ${r.examCount?'Simulações consideradas: '+r.examCount+'.':''}</p></details>
      <p class="readiness-disclaimer muted">Estimativa pedagógica interna, não é uma nota de exame, previsão de aprovação ou certificação oficial.</p>
    </section>`;
  }
  window.PNReadiness={analyze,render};
})();
