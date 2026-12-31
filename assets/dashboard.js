(() => {
  'use strict';
  const root=document.getElementById('main'), store=window.PNStudy, sync=window.PNSync;
  if(!root||!store)return;
  let uid=null, scope='free', epoch=0, authState='A verificar a conta…', error='';
  const categoryPaths=Object.fromEntries(cats.map((c,i)=>[c,paths[i]+'.html']));
  const pct=(n,d)=>d?Math.round(n/d*100):0;
  const fmt=t=>new Intl.DateTimeFormat('pt-PT',{dateStyle:'short',timeStyle:'short'}).format(new Date(t));
  const recent=(s,n)=>s.slice(0,n);
  const escText=esc;
  function render(){
    const active=scope==='premium'&&uid?uid:null;
    const s=store.summary(active), total=s.answers.length, correct=s.answers.filter(a=>a.correct).length;
    const streak=store.streak(s.days), worst=Object.entries(s.categories).filter(([,v])=>v.total>=3).sort((a,b)=>a[1].correct/a[1].total-b[1].correct/b[1].total)[0];
    const reviewLink=kind=>active?'simulado-premium.html?review='+kind:'#';
    const cards=[['Respostas',total,'Desde a versão 1.3'],['Taxa de acerto',total?pct(correct,total)+'%':'—',correct+' respostas certas'],['Testes concluídos',s.tests.length,'Histórico de estudo'],['Dias consecutivos',streak,streak===1?'1 dia de estudo':'Sequência atual']];
    const days=Array.from({length:7},(_,i)=>{const d=new Date();d.setDate(d.getDate()-6+i);return {label:new Intl.DateTimeFormat('pt-PT',{weekday:'short'}).format(d),active:s.days.has(store.day(d))};});
    root.innerHTML=`<section class="study-dashboard">
      <div class="dash-heading"><div><h1>O teu progresso</h1><p class="muted">Acompanha o teu estudo e concentra-te no que ainda precisas de praticar.</p></div><a class="btn" href="${active?'simulado-premium.html':'personalizado.html'}">Começar teste</a></div>
      <div class="dash-toolbar"><div class="dash-tabs"><button type="button" class="secondary" data-scope="free" aria-pressed="${!active}">Gratuito</button><button type="button" class="secondary" data-scope="premium" aria-pressed="${!!active}" ${uid?'':'disabled'}>Premium</button></div><span class="muted">${escText(authState)} · ${active?'Conta Premium':'Neste navegador'}</span></div>
      ${active?`<section class="card dash-cloud"><div><h2>Sincronização na nuvem</h2><p class="muted" id="cloud-state" role="status"></p></div><button type="button" class="secondary" id="cloud-sync">Sincronizar agora</button></section>`:''}
      ${error?'<p role="alert" class="notice">'+escText(error)+'</p>':''}
      <div class="dash-metrics">${cards.map(([label,value,description])=>`<article class="card dash-metric"><span class="muted">${label}</span><strong>${value}</strong><small>${description}</small></article>`).join('')}</div>
      <div class="dash-columns"><section class="card dash-card"><h2>Desempenho por categoria</h2><p class="muted">Taxa de acerto nas respostas dadas.</p>${cats.map(c=>{const a=s.categories[c];return `<div class="dash-category"><div><span>${escText(c)}</span><strong>${a?pct(a.correct,a.total)+'%':'—'}</strong></div><progress value="${a?a.correct:0}" max="${a?a.total:1}"></progress><small>${a?a.total+' respostas':'Ainda não praticada'}</small></div>`;}).join('')}</section>
      <section class="card dash-card"><h2>Hábitos de estudo</h2><p class="muted">Últimos sete dias · dias com respostas registadas.</p><div class="dash-week">${days.map(d=>`<div><span class="dash-day ${d.active?'done':''}" aria-label="${d.active?'Estudado':'Sem estudo'}">${d.active?'✓':'·'}</span><small>${d.label}</small></div>`).join('')}</div><hr><h3>Próximo passo</h3><p>${worst?'Reforça '+escText(worst[0])+', a categoria com menor taxa de acerto (pelo menos três respostas).':'Responde a mais perguntas para receberes uma recomendação baseada no desempenho.'}</p><a class="btn secondary" href="${active?'simulado-premium.html':worst?categoryPaths[worst[0]]:'personalizado.html'}">Praticar agora</a></section></div>
      <div class="dash-columns"><section class="card dash-card"><h2>Rever erros <span class="dash-count">${s.mistakes.length}</span></h2><p class="muted">Perguntas cuja última resposta foi incorreta. Acertar numa revisão remove-as desta lista.</p><a class="btn secondary dash-review" data-review="mistakes" href="${reviewLink('mistakes')}" ${s.mistakes.length?'':'aria-disabled="true"'}>Rever perguntas incorretas</a>${list(s.mistakes,active,false)}</section>
      <section class="card dash-card"><h2>Perguntas guardadas <span class="dash-count">${s.saved.length}</span></h2><p class="muted">Guarda perguntas durante um teste para voltares a praticá-las.</p><a class="btn secondary dash-review" data-review="saved" href="${reviewLink('saved')}" ${s.saved.length?'':'aria-disabled="true"'}>Praticar guardadas</a>${list(s.saved,active,true)}</section></div>
      <section class="card dash-card"><h2>Histórico de testes</h2>${s.tests.length?`<div class="dash-history">${recent(s.tests,30).map(t=>`<div class="dash-record"><div><strong>${escText(t.mode)}</strong><small>${fmt(t.t)} · ${t.answered}/${t.total} respondidas</small></div><strong>${t.correct}/${t.total} · ${pct(t.correct,t.total)}%</strong></div>`).join('')}</div>`:'<p class="muted">Os teus próximos testes concluídos aparecem aqui.</p>'}</section>
      ${active?'':`<section class="card dash-card"><h2>Progresso acumulado no dispositivo</h2><p class="muted">Inclui a atividade anterior à versão 1.3. Não é possível reconstruir datas nem a distribuição das respostas antigas.</p><p><strong>${stats.seen.length}</strong> perguntas praticadas · <strong>${stats.correct}/${stats.total}</strong> respostas certas</p><progress value="${stats.seen.length}" max="${bank.length}"></progress></section>`}
      <p class="muted dash-note">O histórico detalhado começa na versão 1.3. As atividades do separador Gratuito permanecem neste navegador; o histórico dos simulados Premium é sincronizado com a conta, quando existe ligação à internet.</p>
    </section>`;
    paintCloud();
    const cloudButton=document.getElementById('cloud-sync');if(cloudButton)cloudButton.onclick=()=>sync.syncNow();
    root.querySelectorAll('[data-scope]').forEach(b=>b.onclick=()=>{scope=b.dataset.scope;render();});
    root.querySelectorAll('[data-review]').forEach(a=>a.onclick=e=>{const entries=s[a.dataset.review];if(!entries.length){e.preventDefault();return;}if(!active){e.preventDefault();const pool=entries.map(r=>byId.get(r.qid)).filter(Boolean);if(pool.length)start(pool,Math.min(pool.length,100));}});
    root.querySelectorAll('[data-remove]').forEach(b=>b.onclick=()=>{if(store.toggle(active,Number(b.dataset.remove),b.dataset.cat))render();});
  }
  function paintCloud(){
    const state=sync.status(),node=document.getElementById('cloud-state'),btn=document.getElementById('cloud-sync');
    if(!node||!btn)return;
    node.textContent=state.label+(state.last?' · '+fmt(state.last):'');
    btn.disabled=state.kind==='pending'||state.kind==='disabled';
    btn.textContent=state.kind==='pending'?'A sincronizar…':'Sincronizar agora';
  }
  window.addEventListener('pn-cloud-status',paintCloud);
  window.addEventListener('pn-study-sync',e=>{if(uid&&scope==='premium'&&e.detail?.uid===uid)render();});
  function list(entries,active,canRemove){
    if(!entries.length)return '<p class="muted">Ainda não há perguntas nesta lista.</p>';
    return '<div class="dash-list">'+recent(entries,5).map(r=>`<div class="dash-list-row"><div><small>${escText(r.category)}</small><span>${active?'Pergunta #'+r.qid:escText(byId.get(r.qid)?.q||'Pergunta #'+r.qid)}</span></div>${canRemove?`<button type="button" class="secondary" data-remove="${r.qid}" data-cat="${escText(r.category)}" aria-label="Remover pergunta guardada">Remover</button>`:''}</div>`).join('')+(entries.length>5?'<small>Mais '+(entries.length-5)+' perguntas na lista. O treino inclui até 100 de cada vez.</small>':'')+'</div>';
  }
  window.addEventListener('pn-study-error',()=>{error='Não foi possível guardar o progresso. Verifica o armazenamento do navegador.';render();});
  render();
  if(!window.supabase?.createClient||location.origin!=='https://ryuu2577.github.io'){authState='Conta indisponível';render();return;}
  const project='https://ngdjipshgmifieqxbenp.supabase.co',key='sb_publishable_mzGxIqSt9sf4GOZdd5lnSQ_UOAEln08';
  const client=window.supabase.createClient(project,key,{auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:true,flowType:'implicit'}});
  async function check(session){
    const stamp=++epoch;sync.detach();uid=null;scope='free';authState=session?'A verificar Premium…':'Sem sessão iniciada';render();
    if(!session)return;
    try{
      const res=await fetch(project+'/functions/v1/premium-quiz',{method:'POST',headers:{Authorization:'Bearer '+session.access_token,apikey:key,'Content-Type':'application/json'},body:JSON.stringify({action:'status'}),cache:'no-store',signal:AbortSignal.timeout(15000)});
      const data=await res.json();if(stamp!==epoch)return;
      if(res.ok&&['premium','sandbox'].includes(data.access)){
        uid=session.user.id;authState=data.access==='sandbox'?'Premium de teste ativo':'Premium ativo';
        const owner=uid;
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
  client.auth.onAuthStateChange((event,session)=>{if(!['INITIAL_SESSION','SIGNED_IN','SIGNED_OUT'].includes(event))return;if(event==='SIGNED_IN'&&uid===session?.user?.id)return;if(event==='SIGNED_OUT'||(uid&&session?.user?.id!==uid)){++epoch;sync.detach();uid=null;scope='free';authState=session?'A verificar a conta…':'Sem sessão iniciada';render();}setTimeout(()=>check(session),0);});
})();
