(() => {
  'use strict';
  const root=document.getElementById('main'), store=window.PNStudy, sync=window.PNSync, planner=window.PNPlan, learning=window.PNLearningSync;
  if(!root||!store)return;
  let readinessAnchorPending=location.hash==='#preparacao', achievementsAnchorPending=location.hash==='#conquistas';
  const achievementsPage=document.body?.dataset?.page==='achievements';
  let medalFilter='all';
  let uid=null, scope='free', epoch=0, authState='A verificar a conta…', error='', planReady=false, unifiedReady=false;
  const categoryPaths=Object.fromEntries(cats.map((c,i)=>[c,paths[i]+'.html']));
  const pct=(n,d)=>d?Math.round(n/d*100):0;
  const fmt=t=>new Intl.DateTimeFormat('pt-PT',{dateStyle:'short',timeStyle:'short'}).format(new Date(t));
  const recent=(s,n)=>s.slice(0,n);
  const escText=esc;
  function render(){
    const active=scope==='premium'&&uid?uid:null;
    const owner=uid&&unifiedReady?uid:active;
    const s=store.summary(owner,active?'all':'normal');
    if(achievementsPage){renderAchievements(active,owner,s);return;}
    const normalCount=store.summary(owner,'normal').answers.length, premiumCount=store.summary(owner,'premium').answers.length, total=s.answers.length, correct=s.answers.filter(a=>a.correct).length;
    const streak=store.streak(s.days), worst=Object.entries(s.categories).filter(([,v])=>v.total>=3).sort((a,b)=>a[1].correct/a[1].total-b[1].correct/b[1].total)[0];
    const reviewButtons=(kind,label)=>{const entries=s[kind],normal=entries.filter(a=>store.isNormal(a.qid)),exclusive=entries.filter(a=>!store.isNormal(a.qid));
      return '<div class="dash-review-actions">'+
        ((!active||normal.length)?`<a class="btn secondary dash-review" data-review="${kind}" href="#" ${normal.length?'':'aria-disabled="true"'}>${label}${active?' · normais':''} (${normal.length})</a>`:'')+
        (active?`<a class="btn secondary dash-review" href="simulado-premium.html?review=${kind}" ${exclusive.length?'':'aria-disabled="true"'}>${label} · Premium (${exclusive.length})</a>`:'')+'</div>';
    };
    const device=store.summary(null,'normal'), importable=device.answers.length||device.tests.length||device.saved.length;
    const cards=[['Respostas',total,'Desde a versão 1.3'],['Taxa de acerto',total?pct(correct,total)+'%':'—',correct+' respostas certas'],['Testes concluídos',s.tests.length,'Histórico de estudo'],['Dias consecutivos',streak,streak===1?'1 dia de estudo':'Sequência atual']];
    const days=Array.from({length:7},(_,i)=>{const d=new Date();d.setDate(d.getDate()-6+i);return {label:new Intl.DateTimeFormat('pt-PT',{weekday:'short'}).format(d),active:s.days.has(store.day(d))};});
    root.innerHTML=`<section class="study-dashboard">
      <div class="dash-heading"><div><h1>O teu progresso</h1><p class="muted">Acompanha o teu estudo e concentra-te no que ainda precisas de praticar.</p></div><a class="btn" href="${active?'simulado-premium.html':'personalizado.html'}">Começar teste</a></div>
      <div class="dash-toolbar"><div class="dash-tabs"><button type="button" class="secondary" data-scope="free" aria-pressed="${!active}">Gratuito</button><button type="button" class="secondary" data-scope="premium" aria-pressed="${!!active}" ${uid?'':'disabled'}>Premium</button></div><span class="muted">${escText(authState)} · ${owner?(active?'Progresso geral da conta':'Testes normais da conta'):'Neste navegador'}</span></div>
      ${owner?`<section class="card dash-cloud"><div><h2>Sincronização na nuvem</h2><p class="muted" id="cloud-state" role="status"></p></div><button type="button" class="secondary" id="cloud-sync">Sincronizar agora</button></section>`:''}
      ${active?`<section class="card dash-overall"><div><h2>Progresso geral</h2><p class="muted">Testes normais e simulados exclusivos, reunidos na tua conta.</p></div><div class="dash-overall-counts"><span>Normais <strong>${normalCount}</strong></span><span>Premium <strong>${premiumCount}</strong></span></div></section>`:''}
      ${owner&&unifiedReady&&importable?`<section class="card dash-import"><div><h2>Transferir progresso deste navegador</h2><p class="muted">${device.answers.length} respostas · ${device.tests.length} testes · ${device.saved.length} guardadas. Transfere apenas atividades que realizaste tu.</p></div><button type="button" class="secondary" id="import-device">Transferir para a minha conta</button></section>`:''}
      ${error?'<p role="alert" class="notice">'+escText(error)+'</p>':''}
      <div class="dash-metrics">${cards.map(([label,value,description])=>`<article class="card dash-metric"><span class="muted">${label}</span><strong>${value}</strong><small>${description}</small></article>`).join('')}</div>
      ${active?`<section class="card plan-promo"><div class="plan-row"><div><h2>Centro de Revisão</h2><p class="muted">Revisão espaçada, perguntas dominadas e erros recorrentes, num só lugar.</p></div><a class="btn" href="revisao.html">Abrir centro de revisão</a></div></section>`:''}
      ${window.PNAchievements?.renderSummary?window.PNAchievements.renderSummary(s,cats,active&&learning?learning.snapshot().records:[],!!active):'<section class="card"><a class="btn secondary" href="conquistas.html">Ver conquistas</a></section>'}
      ${active&&learning?learningCard():''}
      ${active&&window.PNReadiness&&window.PNRevision?window.PNReadiness.render(s,cats,escText):''}
      ${studyPlan(active,s)}
      <div class="dash-columns"><section class="card dash-card"><h2>Desempenho por categoria</h2><p class="muted">Taxa de acerto nas respostas dadas.</p>${cats.map(c=>{const a=s.categories[c];return `<div class="dash-category"><div><span>${escText(c)}</span><strong>${a?pct(a.correct,a.total)+'%':'—'}</strong></div><progress value="${a?a.correct:0}" max="${a?a.total:1}"></progress><small>${a?a.total+' respostas':'Ainda não praticada'}</small></div>`;}).join('')}</section>
      <section class="card dash-card"><h2>Hábitos de estudo</h2><p class="muted">Últimos sete dias · dias com respostas registadas.</p><div class="dash-week">${days.map(d=>`<div><span class="dash-day ${d.active?'done':''}" aria-label="${d.active?'Estudado':'Sem estudo'}">${d.active?'✓':'·'}</span><small>${d.label}</small></div>`).join('')}</div><hr><h3>Próximo passo</h3><p>${worst?'Reforça '+escText(worst[0])+', a categoria com menor taxa de acerto (pelo menos três respostas).':'Responde a mais perguntas para receberes uma recomendação baseada no desempenho.'}</p><a class="btn secondary" href="${active?'simulado-premium.html':worst?categoryPaths[worst[0]]:'personalizado.html'}">Praticar agora</a></section></div>
      <div class="dash-columns"><section class="card dash-card"><h2>Rever erros <span class="dash-count">${s.mistakes.length}</span></h2><p class="muted">Perguntas cuja última resposta foi incorreta. Acertar numa revisão remove-as desta lista.</p>${reviewButtons('mistakes','Rever erros')}${list(s.mistakes,active,false)}</section>
      <section class="card dash-card"><h2>Perguntas guardadas <span class="dash-count">${s.saved.length}</span></h2><p class="muted">Guarda perguntas durante um teste para voltares a praticá-las.</p>${reviewButtons('saved','Praticar guardadas')}${list(s.saved,active,true)}</section></div>
      <section class="card dash-card"><h2>Histórico de testes</h2>${s.tests.length?`<div class="dash-history">${recent(s.tests,30).map(t=>`<div class="dash-record"><div><strong>${escText(t.mode)}</strong><small>${fmt(t.t)} · ${t.answered}/${t.total} respondidas</small></div><strong>${t.correct}/${t.total} · ${pct(t.correct,t.total)}%</strong></div>`).join('')}</div>`:'<p class="muted">Os teus próximos testes concluídos aparecem aqui.</p>'}</section>
       ${owner?'':`<section class="card dash-card"><h2>Progresso acumulado no dispositivo</h2><p class="muted">Inclui a atividade anterior à versão 1.3. Não é possível reconstruir datas nem a distribuição das respostas antigas.</p><p><strong>${stats.seen.length}</strong> perguntas praticadas · <strong>${stats.correct}/${stats.total}</strong> respostas certas</p><progress value="${stats.seen.length}" max="${bank.length}"></progress></section>`}
      <p class="muted dash-note">O histórico detalhado começa na versão 1.3. Com Premium verificado, o separador Gratuito mostra os testes normais da conta e o separador Premium mostra todo o progresso da conta. Sem Premium verificado, os testes ficam neste navegador.</p>
    </section>`;
    paintCloud();
    paintLearning();
    const learningButton=document.getElementById('learning-cloud-retry');if(learningButton)learningButton.onclick=()=>learning?.syncNow();
    if(readinessAnchorPending&&active&&document.getElementById('preparacao')){
      readinessAnchorPending=false;
      requestAnimationFrame(()=>document.getElementById('preparacao')?.scrollIntoView?.({block:'start'}));
    }
    if(achievementsAnchorPending&&document.getElementById('conquistas')&&(active||new URLSearchParams(location.search).get('view')==='free'||!location.search.includes('view=premium'))){
      achievementsAnchorPending=false;
      requestAnimationFrame(()=>document.getElementById('conquistas')?.scrollIntoView?.({block:'start'}));
    }
    const importButton=document.getElementById('import-device');
    if(importButton)importButton.onclick=async()=>{
      if(!owner||owner!==uid||!unifiedReady)return;
      if(!confirm('Confirmas que as atividades deste navegador foram realizadas por ti? Serão transferidas para a tua conta Premium, não para outras contas.'))return;
      const run=()=>{if(uid!==owner)return false;return store.importDevice(owner);};
      const ok=navigator.locks?.request?await navigator.locks.request('pn-study-import-v151',run):run();
      if(ok){sync.syncNow();}else error='Não foi possível transferir o progresso local. Termina primeiro qualquer teste local em curso, verifica a conta e o armazenamento.';
      render();
    };
    const daily=document.getElementById('free-goal');
    if(daily)daily.onchange=()=>{if(!planner.setFreeGoal(Number(daily.value)))error='Não foi possível guardar a meta.';render();};
    const planForm=document.getElementById('study-plan-form');
    if(planForm)planForm.onsubmit=e=>{
      e.preventDefault();if(!active||uid!==active||!planReady)return;
      const duration=Number(document.getElementById('plan-duration').value),goal=Number(document.getElementById('plan-goal').value);
      if(store.read(active).plan?.active&&!confirm('Iniciar um novo plano? O histórico de estudo será mantido.'))return;
      if(store.setPlan(active,duration,goal)){sync.syncNow();}else error='Não foi possível guardar o plano.';
      render();
    };
    const stopPlan=document.getElementById('stop-plan');
    if(stopPlan)stopPlan.onclick=()=>{
      if(!active||uid!==active||!planReady||!confirm('Terminar o plano atual? O histórico de estudo será mantido.'))return;
      const plan=store.read(active).plan;
      if(plan?.active&&store.setPlan(active,plan.duration,plan.daily,false))sync.syncNow();else error='Não foi possível terminar o plano.';
      render();
    };
    const cloudButton=document.getElementById('cloud-sync');if(cloudButton)cloudButton.onclick=()=>sync.syncNow();
    root.querySelectorAll('[data-scope]').forEach(b=>b.onclick=()=>{scope=b.dataset.scope;render();});
    root.querySelectorAll('[data-review]').forEach(a=>a.onclick=e=>{e.preventDefault();const pool=s[a.dataset.review].filter(r=>store.isNormal(r.qid)).map(r=>byId.get(r.qid)).filter(Boolean);if(pool.length)start(pool,Math.min(pool.length,100),false,owner||undefined);});
    root.querySelectorAll('[data-remove]').forEach(b=>b.onclick=()=>{if(store.toggle(owner,Number(b.dataset.remove),b.dataset.cat))render();});
  }
  function renderAchievements(active,owner,s){
    root.innerHTML=`<section class="study-dashboard achievements-page">
      <div class="dash-heading"><div><h1>As tuas conquistas</h1><p class="muted">Celebra os teus marcos e acompanha os próximos objetivos.</p></div><a class="btn secondary" href="progresso.html?view=${active?'premium':'free'}">Voltar ao progresso</a></div>
      <div class="dash-toolbar"><div class="dash-tabs"><button type="button" class="secondary" data-scope="free" aria-pressed="${!active}">Gratuito</button><button type="button" class="secondary" data-scope="premium" aria-pressed="${!!active}" ${uid?'':'disabled'}>Premium</button></div><span class="muted">${escText(authState)} · ${owner?(active?'Progresso geral da conta':'Testes normais da conta'):'Neste navegador'}</span></div>
      ${owner?`<section class="card achievement-sync"><div><h2>Sincronização</h2><p class="muted" id="cloud-state" role="status"></p>${active&&learning?'<p class="muted" id="learning-cloud-label" role="status"></p>':''}</div><div class="achievement-sync-actions"><button type="button" class="secondary" id="cloud-sync">Sincronizar agora</button>${active&&learning?'<button type="button" class="secondary" id="learning-cloud-retry">Sincronizar aprendizagem</button>':''}</div></section>`:''}
      ${error?'<p role="alert" class="notice">'+escText(error)+'</p>':''}
      ${window.PNAchievements?.renderPage?window.PNAchievements.renderPage(s,cats,active&&learning?learning.snapshot().records:[],!!active,{filter:medalFilter,hasPremium:!!uid}):'<p role="status">Não foi possível carregar as conquistas. Atualiza a página.</p>'}
    </section>`;
    paintCloud();paintLearning();
    const cloudButton=document.getElementById('cloud-sync');if(cloudButton)cloudButton.onclick=()=>sync.syncNow();
    const learningButton=document.getElementById('learning-cloud-retry');if(learningButton)learningButton.onclick=()=>learning?.syncNow();
    root.querySelectorAll('[data-scope]').forEach(b=>b.onclick=()=>{if(b.dataset.scope==='premium'&&!uid)return;scope=b.dataset.scope;medalFilter='all';render();});
    root.querySelectorAll('[data-filter]').forEach(b=>b.onclick=()=>{medalFilter=b.dataset.filter;render();root.querySelectorAll('[data-filter]').forEach(n=>{if(n.dataset.filter===medalFilter)n.focus?.();});});
    if(achievementsAnchorPending&&document.getElementById('conquistas')){achievementsAnchorPending=false;requestAnimationFrame(()=>document.getElementById('conquistas')?.scrollIntoView?.({block:'start'}));}
  }
  function studyPlan(active,s){
    const today=planner.today(),answered=planner.counts(s)[today]||0;
    const selectOptions=(choices,value,suffix='')=>choices.map(n=>`<option value="${n}" ${n===value?'selected':''}>${n}${suffix}</option>`).join('');
    const dailyCard=(goal,link,config)=>`<section class="card plan-daily"><div class="plan-row"><div><h2>Meta diária</h2><p class="muted">Respostas registadas hoje</p></div><strong class="plan-number">${answered}<span> / ${goal}</span></strong></div><progress value="${Math.min(answered,goal)}" max="${goal}"></progress><p class="plan-progress-text">${answered>=goal?'✓ Meta de hoje atingida!':'Faltam '+(goal-answered)+' respostas para a tua meta.'}</p>${config||''}<a class="btn secondary" href="${link}">Praticar agora</a></section>`;
    if(!active){
      const goal=planner.freeGoal();
      return `<div class="dash-columns">${dailyCard(goal,'personalizado.html',`<label class="plan-field" for="free-goal">Meta de perguntas por dia<select id="free-goal">${selectOptions(planner.goals,goal,' perguntas')}</select></label>`)}
        <section class="card plan-promo"><h2>Plano de estudo inteligente</h2><p>Cria um plano de 7, 15 ou 30 dias, com perguntas ajustadas ao teu desempenho e revisão automática dos teus erros.</p><p class="muted">Com Premium, as respostas de ambos os tipos de teste contam para o plano e para o índice detalhado de preparação.</p><a class="btn" href="${uid?'progresso.html?view=premium':'premium.html'}">${uid?'Ver o meu plano':'Conhecer Premium'}</a></section></div>`;
    }
    if(!planReady)return '<section class="card"><h2>Plano de estudo inteligente</h2><p class="muted">Atualiza a função Premium para utilizar os novos planos.</p></section>';
    const plan=store.read(active).plan, hasPlan=!!plan?.active;
    const progress=hasPlan?planner.progress(plan,s,today):null;
    const current=hasPlan&&!progress.ended&&!progress.notStarted;
    const chosen=hasPlan?plan.daily:15;
    const readiness=planner.readiness(s,cats);
    const focus=current?planner.focus(s,cats,progress.index):[];
    const calendar=hasPlan?`<div class="plan-calendar">${progress.calendar.map(d=>`<div class="plan-day ${d.done?'complete':''} ${d.day===today?'today':''}" aria-label="Dia ${d.index+1}: ${d.answered} de ${plan.daily} respostas"><span>Dia ${d.index+1}</span><strong>${d.done?'✓':Math.min(d.answered,plan.daily)+'/'+plan.daily}</strong></div>`).join('')}</div>`:'';
    const dateFmt=d=>new Intl.DateTimeFormat('pt-PT',{day:'numeric',month:'short',timeZone:'UTC'}).format(new Date(d+'T00:00:00Z'));
    const form=`<form id="study-plan-form" class="plan-config"><label class="plan-field" for="plan-duration">Duração<select id="plan-duration">${selectOptions(planner.durations,plan?.duration||15,' dias')}</select></label><label class="plan-field" for="plan-goal">Perguntas por dia<select id="plan-goal">${selectOptions(planner.goals,chosen,' perguntas')}</select></label><button type="submit">${hasPlan?'Iniciar novo plano':'Criar plano'}</button>${hasPlan?'<button type="button" class="secondary" id="stop-plan">Terminar plano</button>':''}</form>`;
    return `<div class="dash-columns">${dailyCard(chosen,current?'simulado-premium.html?plan=day':'simulado-premium.html','')}
      ${window.PNReadiness&&window.PNRevision? `<section class="card plan-readiness"><h2>O teu plano</h2><p class="muted">${hasPlan?'Acompanha as tuas metas e continua a praticar.':'Cria uma rotina de estudo com metas ajustadas ao teu tempo.'}</p><div class="plan-row"><strong class="plan-number">${hasPlan?progress.complete+' / '+plan.duration:'—'}</strong><span class="muted">Dias com meta atingida</span></div><progress value="${hasPlan?progress.complete:0}" max="${hasPlan?plan.duration:1}"></progress><a class="btn secondary" href="#study-plan-form">Gerir plano</a></section>` : `      <section class="card plan-readiness"><h2>Índice de preparação</h2><p class="muted">Indicador do teu desempenho nesta plataforma</p>
        <div class="plan-row"><strong class="plan-number">${readiness.score===null?'—':readiness.score+' / 100'}</strong><span class="muted">${readiness.total} perguntas distintas</span></div>
        <progress value="${readiness.score??0}" max="100"></progress><p>${readiness.score===null?'São necessárias pelo menos 20 perguntas distintas e 3 categorias com 3 ou mais perguntas cada.':'Taxa de acerto (última resposta) '+readiness.accuracy+'% · '+readiness.covered+'/6 categorias com pelo menos 5 perguntas distintas.'}</p>
        <small>80% taxa de acerto + 20% proporção das categorias com pelo menos 5 perguntas distintas. Não é uma nota de exame, previsão de aprovação ou certificação.</small></section> `}</div>
      <section class="card plan-main"><div class="plan-row"><div><h2>Plano de estudo inteligente</h2><p class="muted">${hasPlan?dateFmt(plan.startDay)+' – '+dateFmt(planner.addDays(plan.startDay,plan.duration-1)):'Define uma rotina adaptada ao teu tempo e desempenho.'}</p></div>${hasPlan?`<span class="plan-pill">${progress.ended?'Período terminado':progress.notStarted?'Agendado':'Dia '+(progress.index+1)+' de '+plan.duration}</span>`:''}</div>
        ${hasPlan?`<p><strong>${progress.complete} de ${plan.duration}</strong> dias com meta atingida</p><progress value="${progress.complete}" max="${plan.duration}"></progress>${calendar}`:''}
        ${current?`<div class="plan-today"><div><h3>Foco de hoje</h3><p>${focus.map(escText).join(' · ')}</p><small>Rotação de temas, perguntas ainda não praticadas e revisão automática de erros.</small></div><a class="btn" href="simulado-premium.html?plan=day">${progress.remaining?'Treinar '+progress.remaining+' perguntas':'Praticar mais'}</a></div>`:''}
        ${form}<small class="muted">As metas são contadas por dia de calendário. Iniciar um novo plano não apaga o histórico; as configurações sincronizam com a conta.</small>
      </section>
      <div class="dash-columns"><section class="card plan-promo"><h2>Reforçar pontos fracos</h2><p>${planner.ranking(s,cats).slice(0,2).map(r=>escText(r.category)).join(' · ')}</p><p class="muted">Uma seleção adaptada às categorias menos praticadas ou com menor desempenho.</p><a class="btn secondary" href="simulado-premium.html?plan=weak">Treino adaptativo</a></section>
      <section class="card plan-promo"><h2>Praticar alta relevância</h2><p>Treina perguntas com maior alinhamento temático provisório, privilegiando material ainda não praticado.</p><p class="muted">Não é uma previsão da prova oficial.</p><a class="btn secondary" href="simulado-premium.html?plan=priority">Treinar relevância alta</a></section></div>`;
  }
  function learningCard(){
    const s=learning.snapshot(),values=['lesson','audio','reading'].map(k=>[k,s.records.filter(r=>r.kind===k).length]);
    const labels={lesson:'Aulas concluídas',audio:'Exercícios de áudio',reading:'Exercícios de leitura'};
    return `<section class="card learning-path">
      <div class="learning-cloud"><div><h2>Percurso de aprendizagem</h2><p id="learning-cloud-label" class="muted" role="status"></p></div><button id="learning-cloud-retry" type="button" class="secondary">Sincronizar agora</button></div>
      <div class="learning-path-grid">${values.map(([k,n])=>`<div><span class="muted">${labels[k]}</span><strong>${n}${s.totals?' / '+s.totals[k]:''}</strong></div>`).join('')}</div>
      <div class="learning-path-actions"><a class="btn" href="aulas.html">Aulas de português</a><a class="btn secondary" href="compreensao-oral.html">Compreensão oral</a></div>
      <small class="muted">Histórico de aprendizagem independente dos resultados dos testes e do índice de preparação.</small>
    </section>`;
  }
  function paintLearning(){
    if(!learning)return;
    const s=learning.snapshot(),label=document.getElementById('learning-cloud-label'),btn=document.getElementById('learning-cloud-retry');
    if(label)label.textContent=s.label;if(btn)btn.disabled=s.kind==='pending'||s.kind==='disabled';
  }
  function paintCloud(){
    const state=sync.status(),node=document.getElementById('cloud-state'),btn=document.getElementById('cloud-sync');
    if(!node||!btn)return;
    node.textContent=state.label+(state.last?' · '+fmt(state.last):'');
    btn.disabled=state.kind==='pending'||state.kind==='disabled';
    btn.textContent=state.kind==='pending'?'A sincronizar…':'Sincronizar agora';
  }
  window.addEventListener('pn-cloud-status',paintCloud);
  window.addEventListener('pn-study-sync',e=>{if(uid&&e.detail?.uid===uid)render();});
  function list(entries,active,canRemove){
    if(!entries.length)return '<p class="muted">Ainda não há perguntas nesta lista.</p>';
    return '<div class="dash-list">'+recent(entries,5).map(r=>`<div class="dash-list-row"><div><small>${escText(r.category)}</small><span>${store.isNormal(r.qid)?escText(byId.get(r.qid)?.q||'Pergunta #'+r.qid):'Pergunta Premium #'+r.qid}</span></div>${canRemove?`<button type="button" class="secondary" data-remove="${r.qid}" data-cat="${escText(r.category)}" aria-label="Remover pergunta guardada">Remover</button>`:''}</div>`).join('')+(entries.length>5?'<small>Mais '+(entries.length-5)+' perguntas na lista. O treino inclui até 100 de cada vez.</small>':'')+'</div>';
  }
  window.addEventListener('pn-study-error',()=>{error='Não foi possível guardar o progresso. Verifica o armazenamento do navegador.';render();});
  render();
  if(!window.supabase?.createClient||location.origin!=='https://ryuu2577.github.io'){authState='Conta indisponível';render();return;}
  const project='https://ngdjipshgmifieqxbenp.supabase.co',key='sb_publishable_mzGxIqSt9sf4GOZdd5lnSQ_UOAEln08';
  const client=window.supabase.createClient(project,key,{auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:true,flowType:'implicit'}});
  async function check(session){
    const stamp=++epoch;medalFilter='all';sync.detach();learning?.detach();uid=null;planReady=false;unifiedReady=false;scope='free';authState=session?'A verificar Premium…':'Sem sessão iniciada';render();
    if(!session)return;
    try{
      const res=await fetch(project+'/functions/v1/premium-quiz',{method:'POST',headers:{Authorization:'Bearer '+session.access_token,apikey:key,'Content-Type':'application/json'},body:JSON.stringify({action:'status'}),cache:'no-store',signal:AbortSignal.timeout(15000)});
      const data=await res.json();if(stamp!==epoch)return;
      if(res.ok&&['premium','sandbox'].includes(data.access)){
        uid=session.user.id;planReady=data.planVersion===1;unifiedReady=data.unifiedVersion===1;if(new URLSearchParams(location.search).get('view')!=='free')scope='premium';authState=data.access==='sandbox'?'Premium de teste ativo':'Premium ativo';
        const owner=uid;
        learning?.attach(owner,client,(snapshot,changed)=>{if(uid!==owner||stamp!==epoch)return;if(changed&&scope==='premium')render();else paintLearning();});
        sync.attach(owner,async body=>{
          const {data:current,error}=await client.auth.getSession();
          if(error||current.session?.user?.id!==owner||uid!==owner||stamp!==epoch)throw Error('Sessão alterada');
          const response=await fetch(project+'/functions/v1/premium-quiz',{method:'POST',headers:{Authorization:'Bearer '+current.session.access_token,apikey:key,'Content-Type':'application/json'},body:JSON.stringify(body),cache:'no-store',signal:AbortSignal.timeout(20000)});
          if(uid!==owner||stamp!==epoch)throw Error('Sessão alterada');
          const result=await response.json();
          if(!response.ok){const e=Error('Sincronização indisponível');e.code=response.status;e.denied=response.status===401||response.status===403;throw e;}
          return result;
        });
      }
      else authState=res.status===403?'Plano gratuito':'Não foi possível verificar Premium';
    }catch{if(stamp!==epoch)return;authState='Não foi possível verificar Premium';}render();
  }
  client.auth.onAuthStateChange((event,session)=>{if(!['INITIAL_SESSION','SIGNED_IN','SIGNED_OUT'].includes(event))return;if(event==='SIGNED_IN'&&uid===session?.user?.id)return;if(event==='SIGNED_OUT'||(uid&&session?.user?.id!==uid)){++epoch;sync.detach();learning?.detach();uid=null;planReady=false;unifiedReady=false;scope='free';authState=session?'A verificar a conta…':'Sem sessão iniciada';render();}setTimeout(()=>check(session),0);});
})();
