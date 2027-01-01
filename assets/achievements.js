/* Milestones calculated from the existing study record, not from new counters. */
(() => {
  'use strict';
  const dayMs=86400000;
  const validDay=d=>typeof d==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(d)&&Number.isFinite(Date.parse(d+'T00:00:00Z'))&&new Date(Date.parse(d+'T00:00:00Z')).toISOString().slice(0,10)===d;
  const safeInt=n=>Number.isSafeInteger(n)&&n>=0;
  const definitions=[
    ['first','Primeiro passo','✦','bronze','common',1,'distinct','perguntas distintas','Responde à tua primeira pergunta.','personalizado.html'],
    ['correct25','A ganhar confiança','✓','bronze','common',25,'correct','perguntas distintas acertadas','Acerta em 25 perguntas distintas.','personalizado.html'],
    ['tests5','Em ritmo de estudo','▤','bronze','common',5,'tests','testes concluídos','Conclui 5 testes com pelo menos uma resposta.','personalizado.html'],
    ['streak3','Três dias seguidos','◷','bronze','common',3,'streak','dias consecutivos','Regista respostas durante 3 dias consecutivos.','personalizado.html'],
    ['streak7','Uma semana de dedicação','✶','silver','common',7,'streak','dias consecutivos','Regista respostas durante 7 dias consecutivos.','personalizado.html'],
    ['distinct100','Explorador','⌖','silver','common',100,'distinct','perguntas distintas','Pratica 100 perguntas distintas.','personalizado.html'],
    ['breadth','Horizontes completos','◇','silver','common',6,'categories','categorias praticadas','Pratica pelo menos 5 perguntas distintas em cada categoria.','personalizado.html'],
    ['firstexam','Desafio aceite','⚑','bronze','premium',1,'exams','simulações concluídas','Conclui a tua primeira simulação de exame com respostas.','simulado-premium.html'],
    ['exam80','Simulação de excelência','★','gold','premium',80,'examBest','%','Alcança pelo menos 80% numa simulação de 30 perguntas.','simulado-premium.html'],
    ['recovery','Aprender com os erros','↗','silver','premium',10,'recovered','perguntas recuperadas','Acerta mais tarde em 10 perguntas distintas que tinhas errado.','revisao.html'],
    ['streak30','Um mês de coragem','☀','gold','premium',30,'streak','dias consecutivos','Regista respostas durante 30 dias consecutivos.','personalizado.html'],
    ['lessons1','Aluno atento','Aa','bronze','premium',1,'lessons','aulas concluídas','Conclui uma aula de português.','aulas.html'],
    ['lessons8','Oito aulas conquistadas','✺','gold','premium',8,'lessons','aulas concluídas','Conclui 8 aulas de português distintas.','aulas.html'],
    ['audio1','Ouvido atento','♫','bronze','premium',1,'audio','exercícios de áudio','Conclui um exercício de compreensão oral em modo áudio.','compreensao-oral.html'],
    ['audio10','Escuta dedicada','≋','gold','premium',10,'audio','exercícios de áudio','Conclui 10 exercícios distintos em modo áudio.','compreensao-oral.html'],
    ['audio5','Compreensão em evolução','✷','silver','premium',5,'audioGood','exercícios com 2+ acertos','Obtém pelo menos 2 acertos em 5 exercícios distintos de áudio.','compreensao-oral.html'],
    ['reading5','Leitura atenta','≡','silver','premium',5,'reading','exercícios de leitura','Conclui 5 exercícios distintos em modo leitura.','compreensao-oral.html']
  ].map(([id,title,icon,tier,group,goal,key,unit,description,href])=>({id,title,icon,tier,group,goal,key,unit,description,href}));
  function bestStreak(days){
    const ordered=[...new Set(days.filter(validDay))].map(d=>Date.parse(d+'T00:00:00Z')/dayMs).sort((a,b)=>a-b);
    let best=0,current=0,last=null;
    for(const n of ordered){current=last!==null&&n===last+1?current+1:1;best=Math.max(best,current);last=n;}
    return best;
  }
  function analyze(summary,categories,learning=[],premium=false,date=window.PNStudy?.day(Date.now())){
    const allowed=new Set(categories), answers=(summary.answers||[]).filter(a=>a&&Number.isSafeInteger(a.qid)&&a.qid>0&&allowed.has(a.category)&&typeof a.correct==='boolean'&&Number.isFinite(a.t)&&validDay(a.day)&&(!date||a.day<=date));
    const distinct=new Set(),correct=new Set(),recovered=new Set(),catSets=new Map(categories.map(c=>[c,new Set()])),wrong=new Map();
    const ordered=[...answers].sort((a,b)=>a.day.localeCompare(b.day)||a.t-b.t||Number(a.correct)-Number(b.correct));
    for(const a of ordered){
      distinct.add(a.qid);catSets.get(a.category).add(a.qid);
      if(a.correct){
        correct.add(a.qid);
        const prev=wrong.get(a.qid);
        if(prev&&(prev.day<a.day||(prev.day===a.day&&prev.t<a.t)))recovered.add(a.qid);
      }else if(!wrong.has(a.qid))wrong.set(a.qid,a);
    }
    const tests=(summary.tests||[]).filter(t=>t&&validDay(t.day)&&(!date||t.day<=date)&&safeInt(t.total)&&t.total>0&&safeInt(t.answered)&&t.answered>0&&t.answered<=t.total&&safeInt(t.correct)&&t.correct<=t.answered);
    const exams=tests.filter(t=>t.mode==='Simulação de exame'&&t.total===30);
    const examBest=exams.reduce((best,t)=>Math.max(best,Math.floor(t.correct/t.total*100)),0);
    const learn=new Map();
    if(premium)for(const r of learning){
      if(!r||!['lesson','audio','reading'].includes(r.kind)||typeof r.item_id!=='string'||!/^[a-z0-9-]{1,60}$/.test(r.item_id)||!safeInt(r.score)||(r.kind==='lesson'?r.score!==1:r.score>3))continue;
      const key=r.kind+':'+r.item_id,old=learn.get(key);if(!old||r.score>old.score)learn.set(key,r);
    }
    const records=[...learn.values()];
    const metrics={distinct:distinct.size,correct:correct.size,tests:tests.length,streak:bestStreak(answers.map(a=>a.day)),categories:[...catSets.values()].filter(s=>s.size>=5).length,exams:exams.length,examBest,recovered:recovered.size,lessons:records.filter(r=>r.kind==='lesson').length,audio:records.filter(r=>r.kind==='audio').length,audioGood:records.filter(r=>r.kind==='audio'&&r.score>=2).length,reading:records.filter(r=>r.kind==='reading').length};
    const medals=definitions.filter(d=>premium||d.group==='common').map(d=>({...d,value:Math.min(d.goal,metrics[d.key]),earned:metrics[d.key]>=d.goal}));
    const earned=medals.filter(m=>m.earned).length;
    const upcoming=medals.filter(m=>!m.earned).sort((a,b)=>b.value/b.goal-a.value/a.goal||a.goal-b.goal);
    return {medals,earned,total:medals.length,metrics,next:upcoming[0]||null};
  }
  const status=m=>m.earned?'Conquistada':'Por conquistar';
  function countText(m){return m.unit==='%'?m.value+'% / '+m.goal+'%':m.value+' / '+m.goal+' '+m.unit;}
  function medal(m){
    return `<article class="achievement-medal ${m.earned?'is-earned':'is-locked'} tier-${m.tier}">
      <div class="achievement-medal-top"><span class="achievement-emblem" aria-hidden="true">${m.icon}</span><span class="achievement-status">${m.earned?'✓ ':''}${status(m)}</span></div>
      <h4>${m.title}</h4><p class="muted">${m.description}</p>
      <div class="achievement-medal-progress"><progress value="${m.value}" max="${m.goal}" aria-label="${m.title}"></progress><small>${countText(m)}</small></div>
    </article>`;
  }
  function render(summary,categories,learning,premium,{open=false,date,hasPremium=false}={}){
    const r=analyze(summary,categories,learning,premium,date);
    const previews=r.medals.filter(m=>m.earned).slice(0,3);
    if(previews.length<3)previews.push(...r.medals.filter(m=>!m.earned).slice(0,3-previews.length));
    const common=r.medals.filter(m=>m.group==='common'),advanced=r.medals.filter(m=>m.group==='premium');
    return `<section class="card achievements-card" id="conquistas" aria-labelledby="achievement-title">
      <div class="achievement-heading"><div><h2 id="achievement-title">As tuas conquistas</h2><p class="muted">${premium?'Marcos do progresso geral da conta.':'Marcos do teu histórico de testes normais.'}</p></div><strong class="achievement-total">${r.earned}<span> / ${r.total}</span></strong></div>
      <progress class="achievement-overall" max="${r.total}" value="${r.earned}" aria-label="Medalhas conquistadas"></progress>
      <div class="achievement-preview">${previews.map(m=>`<div class="achievement-mini ${m.earned?'is-earned':'is-locked'} tier-${m.tier}"><span class="achievement-emblem" aria-hidden="true">${m.icon}</span><div><strong>${m.title}</strong><small>${status(m)}</small></div></div>`).join('')}</div>
      ${r.next?`<div class="achievement-next"><div><h3>Próximo objetivo</h3><p><strong>${r.next.title}</strong> · ${countText(r.next)}</p></div><a class="btn secondary" href="${r.next.href}">Continuar a praticar</a></div>`:'<div class="achievement-next"><strong>Parabéns! Conquistaste todas as medalhas disponíveis.</strong></div>'}
      <details class="achievement-gallery" id="achievement-gallery" ${open?'open':''}><summary>Ver coleção completa · ${r.earned} de ${r.total}</summary><h3>Conquistas de estudo</h3><div class="achievement-grid">${common.map(medal).join('')}</div>
       ${premium?`<h3>Conquistas Premium</h3><div class="achievement-grid">${advanced.map(medal).join('')}</div>`:hasPremium?'<aside class="achievement-offer"><div><strong>Conquistas Premium</strong><p class="muted">Consulta as medalhas do progresso geral da tua conta.</p></div><a class="btn" href="conquistas.html?view=premium">Ver as minhas conquistas</a></aside>':'<aside class="achievement-offer"><div><strong>Mais conquistas com Premium</strong><p class="muted">Desbloqueia objetivos de simulados, aulas, compreensão oral e revisão.</p></div><a class="btn" href="premium.html">Conhecer Premium</a></aside>'}
       <p class="muted achievement-note">As medalhas são calculadas a partir do histórico detalhado. A melhor sequência continua a contar mesmo após uma pausa. São objetivos de estudo, não certificados de competência.</p>
      </details>
    </section>`;
  }
  function renderSummary(summary,categories,learning,premium){
    const r=analyze(summary,categories,learning,premium);
    return `<section class="card achievement-summary" id="conquistas" aria-labelledby="achievement-summary-title">
      <div class="achievement-summary-copy"><span class="achievement-summary-icon" aria-hidden="true">★</span><div><h2 id="achievement-summary-title">Conquistas</h2><p class="muted">${r.earned} de ${r.total} medalhas conquistadas</p></div></div>
      <a class="btn secondary" href="conquistas.html?view=${premium?'premium':'free'}">Ver conquistas</a>
    </section>`;
  }
  function renderPage(summary,categories,learning,premium,{filter='all',date,hasPremium=false}={}){
    const r=analyze(summary,categories,learning,premium,date);
    const matches=m=>filter==='earned'?m.earned:filter==='pending'?!m.earned:true;
    const visible=r.medals.filter(matches);
    const section=(group,label)=>{const all=r.medals.filter(m=>m.group===group),items=visible.filter(m=>m.group===group);return items.length?`<section class="achievement-group"><h3>${label} <small>${all.filter(m=>m.earned).length} / ${all.length}</small></h3><div class="achievement-grid">${items.map(medal).join('')}</div></section>`:'';};
    return `<section class="card achievements-card" id="conquistas" aria-labelledby="achievement-title">
      <div class="achievement-heading"><div><h2 id="achievement-title">Coleção de medalhas</h2><p class="muted">${premium?'Marcos do progresso geral da conta.':'Marcos do teu histórico de testes normais.'}</p></div><strong class="achievement-total">${r.earned}<span> / ${r.total}</span></strong></div>
      <progress class="achievement-overall" max="${r.total}" value="${r.earned}" aria-label="Medalhas conquistadas"></progress>
      ${r.next?`<div class="achievement-next"><div><h3>Próximo objetivo</h3><p><strong>${r.next.title}</strong> · ${countText(r.next)}</p></div><a class="btn secondary" href="${r.next.href}">Continuar a praticar</a></div>`:'<div class="achievement-next"><strong>Parabéns! Conquistaste todas as medalhas disponíveis.</strong></div>'}
      <div class="achievement-filters" role="group" aria-label="Filtrar medalhas">${[['all','Todas',r.total],['earned','Conquistadas',r.earned],['pending','Por conquistar',r.total-r.earned]].map(([key,label,n])=>`<button type="button" class="secondary" data-filter="${key}" aria-pressed="${filter===key}">${label} <span>${n}</span></button>`).join('')}</div>
      ${visible.length?section('common','Conquistas de estudo')+section('premium','Conquistas Premium'):'<p class="achievement-empty muted" role="status">Não há medalhas neste filtro.</p>'}
      ${premium?'':hasPremium?'<aside class="achievement-offer"><div><strong>Conquistas Premium</strong><p class="muted">Consulta as medalhas do progresso geral da tua conta.</p></div><a class="btn" href="conquistas.html?view=premium">Ver as minhas conquistas</a></aside>':'<aside class="achievement-offer"><div><strong>Mais conquistas com Premium</strong><p class="muted">Desbloqueia objetivos de simulados, aulas, compreensão oral e revisão.</p></div><a class="btn" href="premium.html">Conhecer Premium</a></aside>'}
      <p class="muted achievement-note">As medalhas são calculadas a partir do histórico detalhado. A melhor sequência continua a contar mesmo após uma pausa. São objetivos de estudo, não certificados de competência.</p>
    </section>`;
  }
  window.PNAchievements={analyze,render,renderSummary,renderPage,bestStreak};
})();
