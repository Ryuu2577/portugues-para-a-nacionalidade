(() => {
  'use strict';
  const root=document.getElementById('main'),store=window.PNStudy,api=window.PNRevision,account=window.PNAccountStudy,sync=window.PNSync;
  if(!root||!store||!api||!account||!sync)return;
  const totals=Object.fromEntries(cats.map(c=>[c,{normal:bank.filter(q=>q.cat===c).length,premium:100}]));
  const scopes={all:'Todos',normal:'Normais',premium:'Exclusivos'};
  const stateNames={new:'Não praticada',learning:'Em aprendizagem',consolidating:'Em consolidação',mastered:'Dominada'};
  const descriptions={due:'Perguntas que atingiram a data recomendada de revisão.',recurring:'Dois ou mais dias com erros nos últimos 30 dias, ainda não dominadas.',mistakes:'Última resposta incorreta.',saved:'Perguntas que guardaste durante os testes.',learning:'A última resposta foi incorreta.',consolidating:'Acertos em consolidação.',mastered:'Quatro etapas de acertos espaçados.'};
  let category='',scope='all',kind='due',count=10,owner=null,error='',renderDay='';
  const e=esc;
  const pct=(n,total)=>total?Math.round(n*100/total):0;
  const fmtDate=d=>d?new Intl.DateTimeFormat('pt-PT',{day:'numeric',month:'short',year:'numeric',timeZone:'UTC'}).format(new Date(d+'T00:00:00Z')):'—';
  function gate(){
    const uid=account.uid(),phase=account.phase(),cloud=sync.status();
    // An access denial during sync detaches the account. Never display that account's review history.
    if(!uid||cloud.kind==='disabled'){
      owner=null;
      root.innerHTML=`<section class="revision-center"><a class="study-back" href="progresso.html">← Voltar ao progresso</a><h1>Centro de Revisão</h1><section class="card revision-gate"><h2>${phase==='checking'?'A verificar o acesso…':phase==='unverified'||uid?'Não foi possível verificar o acesso':'Centro de Revisão Premium'}</h2><p>${phase==='checking'?'Aguarda enquanto verificamos a tua conta.':'A revisão inteligente requer uma conta Premium verificada. Os testes e a revisão de erros gratuita continuam disponíveis no progresso.'}</p>${phase==='checking'?'':'<div class="revision-actions"><a class="btn" href="conta.html">A minha conta</a><a class="btn secondary" href="premium.html">Conhecer Premium</a><a class="btn secondary" href="progresso.html?view=free">Revisão gratuita</a></div>'}</section></section>`;
      return null;
    }
    if(uid!==owner){category='';scope='all';kind='due';count=10;error='';owner=uid;}
    return uid;
  }
  function launch(launchScope,id){
    if(!owner||account.uid()!==owner||sync.status().kind==='disabled')return render();
    const summary=store.summary(owner),list=api.select(summary,kind,{scope:launchScope,category});
    if(id!==undefined){
      if(!list.some(r=>r.qid===id))return render();
    }
    const ids=id===undefined?list.slice(0,count).map(r=>r.qid):[id];
    if(!ids.length){error='Não há perguntas nesta seleção.';return render();}
    if(launchScope==='normal'){
      const pool=ids.map(qid=>byId.get(qid)).filter(Boolean);
      if(!pool.length){error='Não há perguntas normais disponíveis.';return render();}
      // Existing ordinary quiz stores progress against the verified Premium owner.
      start(pool,pool.length,false,owner);
    }else{
      const qs=new URLSearchParams({revision:kind,category,count:String(count)});
      if(id!==undefined)qs.set('qid',String(id));
      location.href='simulado-premium.html?'+qs.toString();
    }
  }
  function render(){
    const uid=gate();if(!uid)return;
    const cloud=sync.status(),date=api.today();renderDay=date;
    const summary=store.summary(uid),rows=api.analyze(summary,date),options={scope,category,date,rows};
    const metrics=api.metrics(rows,totals,options);
    const list=api.select(summary,kind,options);
    const normal=list.filter(r=>store.isNormal(r.qid)).length,premium=list.length-normal;
    const next=rows.filter(r=>r.due>date&&(scope==='all'||(scope==='normal')===store.isNormal(r.qid))&&(!category||r.category===category)).sort((a,b)=>a.due.localeCompare(b.due))[0];
    const catRows=Object.keys(totals).filter(c=>!category||category===c);
    const stateCards=[['new','Não praticadas',metrics.new],['learning','Em aprendizagem',metrics.learning],['consolidating','Em consolidação',metrics.consolidating],['mastered','Dominadas',metrics.mastered]];
    const countFor=k=>api.select(summary,k,options).length;
    const actionLink=(k,label)=>`<button type="button" class="secondary revision-queue" data-kind="${k}" aria-pressed="${kind===k}"><span>${label}</span><strong>${countFor(k)}</strong></button>`;
    const listHtml=list.length?list.slice(0,12).map(r=>{
      const normalQ=store.isNormal(r.qid),label=normalQ?(byId.get(r.qid)?.q||'Pergunta #'+r.qid):'Pergunta exclusiva #'+r.qid;
      return `<article class="revision-list-row"><div><div class="revision-entry-meta"><small>${e(r.category)} · ${normalQ?'Normal':'Premium'}</small><span class="revision-badge state-${r.state}">${stateNames[r.state]||'Não praticada'}</span></div><strong>${e(label)}</strong><small>${r.attempts} tentativas · ${r.errors} erros · Próxima revisão: ${fmtDate(r.due)}</small></div><button type="button" class="secondary" data-qid="${r.qid}" data-bank="${normalQ?'normal':'premium'}">Praticar</button></article>`;
    }).join(''):'<p class="muted revision-empty">Não há perguntas nesta seleção. Pratica mais ou escolhe outro filtro.</p>';
    root.innerHTML=`<section class="revision-center">
      <a class="study-back" href="progresso.html?view=premium">← Voltar ao progresso</a>
      <div class="revision-heading"><div><h1>Centro de Revisão</h1><p class="muted">Consolida o que aprendeste, revê no momento certo e acompanha o domínio das perguntas.</p></div><span class="revision-badge state-mastered">Premium</span></div>
      <div class="card revision-toolbar"><div class="revision-scopes" aria-label="Banco de perguntas">${Object.entries(scopes).map(([v,label])=>`<button type="button" class="secondary" data-scope="${v}" aria-pressed="${scope===v}">${label}</button>`).join('')}</div><label>Categoria<select id="revision-category"><option value="">Todas as categorias</option>${cats.map(c=>`<option value="${e(c)}" ${category===c?'selected':''}>${e(c)}</option>`).join('')}</select></label></div>
      <div class="revision-cloud"><span id="revision-sync-label" role="status">${e(cloud.label)}</span><button type="button" class="secondary" id="revision-sync" ${cloud.kind==='pending'?'disabled':''}>Sincronizar agora</button></div>
      ${error?`<p class="notice" role="alert">${e(error)}</p>`:''}
      <section class="card revision-today"><div><h2>Revisão recomendada para hoje</h2><div class="revision-today-number">${metrics.due}<span> perguntas para rever</span></div><p class="muted">${metrics.due?'Começa pelas perguntas que já atingiram a data de revisão.':metrics.practiced?'Hoje não há revisões pendentes nesta seleção.':'Faz um teste para começares a receber recomendações.'} ${next?'Próxima revisão agendada: '+fmtDate(next.due)+'.':''}</p></div><button type="button" data-kind="due" class="btn">Ver revisão de hoje</button></section>
      <div class="revision-metrics">${stateCards.map(([id,label,n])=>`<article class="card revision-metric state-${id}"><span>${label}</span><strong>${n}</strong><small>${pct(n,metrics.total)}% do banco selecionado</small></article>`).join('')}</div>
      <div class="revision-columns">
        <section class="card"><h2>Domínio por categoria</h2><p class="muted">Perguntas dominadas em relação ao banco selecionado.</p>${catRows.map(c=>{const m=api.metrics(rows,totals,{scope,category:c,date});return `<div class="revision-category"><div><span>${e(c)}</span><strong>${pct(m.mastered,m.total)}%</strong></div><progress max="${m.total||1}" value="${m.mastered}" aria-label="Domínio de ${e(c)}"></progress><small>${m.mastered} dominadas · ${m.practiced} praticadas de ${m.total}</small></div>`;}).join('')}</section>
        <section class="card revision-method"><h2>Como funciona a revisão</h2><p>Um erro reinicia o ciclo e agenda a revisão para o dia seguinte. Acertos em dias de revisão distintos fazem avançar a aprendizagem.</p><div class="revision-intervals">${api.intervals.map((n,i)=>`<div><strong>${n} dias</strong><small>${i===3?'Dominada':'Etapa '+(i+1)}</small></div>`).join('')}</div><p class="muted">Acertos antes da data recomendada não antecipam a próxima etapa. Uma pergunta dominada continua a ser revista periodicamente.</p><p class="muted">Indicadores pedagógicos calculados do histórico disponível; não são previsões de aprovação.</p></section>
      </div>
      <section class="card revision-work"><div class="revision-heading"><div><h2>Escolhe o que rever</h2><p class="muted">Seleciona uma fila, uma categoria e o número de perguntas.</p></div><label>Por sessão<select id="revision-count">${[5,10,20,30,50].map(n=>`<option value="${n}" ${count===n?'selected':''}>${n}</option>`).join('')}</select></label></div>
        <div class="revision-queues">${actionLink('due','Para rever hoje')}${actionLink('recurring','Erros recorrentes')}${actionLink('mistakes','Rever erros')}${actionLink('saved','Guardadas')}${actionLink('learning','Em aprendizagem')}${actionLink('consolidating','Em consolidação')}${actionLink('mastered','Dominadas')}</div>
        <div class="revision-selection"><h3>${e(api.labels[kind])} · ${list.length}</h3><p class="muted">${e(descriptions[kind])}</p><div class="revision-actions">${scope!=='premium'?`<button type="button" id="launch-normal" ${normal?'':'disabled'}>Praticar normais (${Math.min(normal,count)})</button>`:''}${scope!=='normal'?`<button type="button" id="launch-premium" ${premium?'':'disabled'}>Praticar exclusivas (${Math.min(premium,count)})</button>`:''}</div><small class="muted">Os dois bancos têm sessões próprias; ambos contam para o mesmo progresso. Se existirem menos perguntas, a sessão será mais curta.</small></div>
        <div class="revision-list">${listHtml}</div>${list.length>12?`<p class="muted">A mostrar as primeiras 12 de ${list.length}; a sessão usa até ${count} da fila selecionada, em cada banco.</p>`:''}
      </section>
      <section class="card revision-other"><h2>Outras formas de reforçar</h2><div class="revision-actions"><a class="btn secondary" href="simulado-premium.html?plan=weak">Treino adaptativo</a><a class="btn secondary" href="simulado-premium.html?plan=priority">Alta relevância</a><a class="btn secondary" href="progresso.html?view=premium">Plano inteligente</a><a class="btn secondary" href="simulado-premium.html">Novo simulado</a></div></section>
    </section>`;
    // Bind only after verifying the current account and re-check the account before action.
    root.querySelectorAll('[data-scope]').forEach(b=>b.onclick=()=>{scope=b.dataset.scope;render();});
    root.querySelectorAll('[data-kind]').forEach(b=>b.onclick=()=>{kind=b.dataset.kind;render();document.querySelector('.revision-work')?.scrollIntoView?.({block:'nearest'});});
    root.querySelectorAll('[data-qid]').forEach(b=>b.onclick=()=>launch(b.dataset.bank,Number(b.dataset.qid)));
    document.getElementById('revision-category').onchange=ev=>{category=ev.target.value;render();};
    document.getElementById('revision-count').onchange=ev=>{count=Number(ev.target.value);render();};
    const n=document.getElementById('launch-normal'),p=document.getElementById('launch-premium');
    if(n)n.onclick=()=>launch('normal');if(p)p.onclick=()=>launch('premium');
    document.getElementById('revision-sync').onclick=()=>sync.syncNow();
  }
  // Existing auth and sync lifecycle, no new account storage.
  window.addEventListener('pn-account-progress',render);
  window.addEventListener('pn-cloud-status',()=>{
    const state=sync.status(),label=document.getElementById('revision-sync-label'),btn=document.getElementById('revision-sync');
    if(!owner||owner!==account.uid()||state.kind==='disabled'||!label||!btn){render();return;}
    label.textContent=state.label;btn.disabled=state.kind==='pending';
  });
  window.addEventListener('pn-study-sync',ev=>{if(ev.detail?.uid===owner)render();});
  window.addEventListener('pn-study-change',ev=>{if(ev.detail?.uid===owner)render();});
  window.addEventListener('storage',ev=>{if(owner&&ev.key==='pn-study-v13:premium:'+owner)render();});
  window.addEventListener('focus',()=>{if(renderDay!==api.today())render();});
  document.addEventListener('visibilitychange',()=>{if(!document.hidden&&renderDay!==api.today())render();});
  setInterval(()=>{if(!document.hidden&&renderDay!==api.today())render();},60000);
  render();account.ready().then(render);
})();
