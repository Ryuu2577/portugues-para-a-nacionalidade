/* Prioridade pedagógica provisória; não é uma probabilidade de ocorrência. */
(() => {
  let ranks=Object.create(null), active=false;
  const labels={alta:'Alta',media:'Média',complementar:'Complementar'};
  const reasons={
    alta:'Tema diretamente previsto na legislação. Não significa que esta pergunta apareça na prova.',
    media:'Prática relacionada com os temas oficiais; o formato e programa detalhado carecem de confirmação.',
    complementar:'Conhecimento complementar, sem previsão expressa deste tema na lista de matérias.'
  };
  const lookup=id=>ranks[id]||null;
  const valid=r=>Object.hasOwn(labels,r);
  const badge=r=>{if(!valid(r))return '';return '<a class="relevance-badge relevance-'+r+'" href="atualizacoes.html#relevancia" target="_blank" rel="noopener noreferrer" aria-label="Relevância '+labels[r]+': consultar critérios">Relevância '+labels[r]+'</a>';};
  const source=(category,rank)=>{
    if(!valid(rank))return '';
    const url=category==='Língua Portuguesa'||category==='Compreensão e vida quotidiana'?'https://caple.letras.ulisboa.pt/exame/2/ciple':category==='Cidadania e Instituições'?'https://diariodarepublica.pt/dr/legislacao-consolidada/decreto-aprovacao-constituicao/1976-34520775-48335375':'https://diariodarepublica.pt/dr/detalhe/lei-organica/1-2026-1123539996';
    return '<p class="relevance-context">'+reasons[rank]+' <a href="'+url+'" target="_blank" rel="noopener noreferrer">Referência temática</a> · <a href="atualizacoes.html#relevancia" target="_blank" rel="noopener noreferrer">Critérios</a></p>';
  };
  function appendBadge(container,r){if(!valid(r))return;const a=document.createElement('a');a.className='relevance-badge relevance-'+r;a.href='atualizacoes.html#relevancia';a.target='_blank';a.rel='noopener noreferrer';a.textContent='Relevância '+labels[r];container.append(a);}
  function appendContext(container,category,r){if(!valid(r))return;const wrap=document.createElement('div');wrap.innerHTML=source(category,r);container.append(wrap);}
  const lock='<a class="relevance-locked" href="premium.html" target="_blank" rel="noopener noreferrer">🔒 Relevância · Premium</a>';
  const badgeSlot=id=>'<span data-relevance-id="'+Number(id)+'">'+(active?badge(lookup(id)):lock)+'</span>';
  const contextSlot=(id,category)=>'<div data-relevance-context="'+Number(id)+'" data-relevance-category="'+String(category).replace(/&/g,'&amp;').replace(/"/g,'&quot;').replace(/</g,'&lt;').replace(/>/g,'&gt;')+'">'+(active?source(category,lookup(id)):'')+'</div>';
  function appendForId(container,id,category){const el=document.createElement('div');el.innerHTML=badgeSlot(id)+contextSlot(id,category);container.append(el);}
  function refresh(){
    document.querySelectorAll('[data-relevance-id]').forEach(n=>{n.innerHTML=active?badge(lookup(n.dataset.relevanceId)):lock;});
    document.querySelectorAll('[data-relevance-context]').forEach(n=>{n.innerHTML=active?source(n.dataset.relevanceCategory,lookup(n.dataset.relevanceContext)):'';});
    document.querySelectorAll('[data-relevance-unlocked]').forEach(n=>n.hidden=!active);
    document.querySelectorAll('[data-relevance-locked]').forEach(n=>n.hidden=active);
    const filter=document.getElementById('relevance');
    if(filter){filter.disabled=!active;if(!active)filter.value='';}
    document.dispatchEvent(new Event('pn-relevance-change'));
  }
  window.PNRelevance=Object.freeze({lookup,labels:Object.freeze(labels),badge,source,appendBadge,appendContext,badgeSlot,contextSlot,appendForId,isActive:()=>active});
  // No ranks are stored in public scripts or local storage. A failed membership request leaves the free experience usable.
  async function loadSdk(){
    if(window.supabase?.createClient)return;
    await new Promise((resolve,reject)=>{
      const existing=document.querySelector('script[src*="@supabase/supabase-js"]');
      const script=existing||document.createElement('script');
      const timer=setTimeout(()=>reject(Error('SDK indisponível')),10000);
      script.addEventListener('load',()=>{clearTimeout(timer);resolve();},{once:true});
      script.addEventListener('error',()=>{clearTimeout(timer);reject(Error('SDK indisponível'));},{once:true});
      if(!existing){script.src='https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2';script.async=true;document.head.append(script);}
      if(window.supabase?.createClient){clearTimeout(timer);resolve();}
    });
  }
  let generation=0, client, current=null;
  const project='https://ngdjipshgmifieqxbenp.supabase.co',key='sb_publishable_mzGxIqSt9sf4GOZdd5lnSQ_UOAEln08';
  function clear(){active=false;ranks=Object.create(null);refresh();}
  async function load(session,stamp){
    if(stamp!==generation||!session?.access_token)return;
    try{
      const response=await fetch(project+'/functions/v1/premium-quiz',{method:'POST',headers:{Authorization:'Bearer '+session.access_token,apikey:key,'Content-Type':'application/json'},cache:'no-store',body:JSON.stringify({action:'relevance'}),signal:AbortSignal.timeout(15000)});
      if(!response.ok||stamp!==generation)return;
      const data=await response.json();
      if(stamp!==generation||data.relevanceVersion!==2||!['premium','sandbox'].includes(data.access)||!data.ranks||typeof data.ranks!=='object')return;
      const entries=Object.entries(data.ranks);
      if(entries.length!==600||entries.some(([id,r])=>!/^\d+$/.test(id)||!valid(r)))return;
      ranks=Object.assign(Object.create(null),data.ranks);active=true;refresh();
    }catch{/* free study stays available */}
  }
  async function init(){
    const page=document.body.dataset.page;
    if(!['home','quiz','results','custom','premium-study'].includes(page)&&!page.startsWith('cat'))return;
    if(location.origin!=='https://ryuu2577.github.io')return;
    try{
      await loadSdk();
      client=window.supabase.createClient(project,key,{auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:true,flowType:'implicit'}});
      client.auth.onAuthStateChange((event,session)=>{
        if(!['INITIAL_SESSION','SIGNED_IN','SIGNED_OUT','TOKEN_REFRESHED','USER_UPDATED'].includes(event))return;
        const id=session?.user?.id||null;
        if(event==='SIGNED_IN'&&id&&id===current)return;
        current=id;const stamp=++generation;clear();
        if(id)setTimeout(()=>load(session,stamp),0);
      });
    }catch{/* no access granted on errors */}
  }
  document.addEventListener('DOMContentLoaded',init,{once:true});
})();
