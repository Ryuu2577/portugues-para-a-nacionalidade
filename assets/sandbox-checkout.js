/* Pagamentos de teste exclusivamente. Nenhum segredo do servidor neste ficheiro. */
(() => {
  const PROJECT='https://ngdjipshgmifieqxbenp.supabase.co';
  const KEY='sb_publishable_mzGxIqSt9sf4GOZdd5lnSQ_UOAEln08';
  const SITE='https://ryuu2577.github.io';
  const button=document.getElementById('paypal-test'), status=document.getElementById('payment-status'),
    account=document.getElementById('premium-account');
  if(!button||!status||!account)return;
  button.disabled=true;button.textContent='PayPal · indisponível';
  if(location.origin!==SITE||!window.supabase?.createClient)return;
  const client=window.supabase.createClient(PROJECT,KEY,{auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:true,flowType:'implicit'}});
  const params=new URLSearchParams(location.search), marker=params.get('sandbox'), returnedOrder=params.get('token');
  let session=null, confirmedUser=null, allowed=false, active=false, busy=false, retryOrder=null, initialized=false, generation=0;
  const validOrder=id=>typeof id==='string'&&/^[A-Za-z0-9-]{1,64}$/.test(id);
  const message=text=>{status.textContent=text;};
  const historyPanel=document.createElement('section');
  historyPanel.className='card';historyPanel.style.marginTop='20px';historyPanel.hidden=true;
  historyPanel.setAttribute('aria-label','Histórico de pagamentos Sandbox');
  document.getElementById('main').append(historyPanel);
  function showAccount(text){
    account.textContent=text;
    const link=document.createElement('a');link.href='conta.html';link.textContent=' · A minha conta';account.append(link);
  }
  function cleanReturn(){
    const url=new URL(location.href);
    ['sandbox','token','PayerID'].forEach(k=>url.searchParams.delete(k));
    history.replaceState(null,'',url.pathname+url.search+url.hash);
  }
  function ready(label){
    button.textContent=label||(!allowed?'PayPal · indisponível':active?'Premium de teste ativo':retryOrder?'Verificar pagamento de teste':'PayPal · testar 19,99 €');
    button.disabled=busy||!allowed||active||!confirmedUser;
  }
  function formatDate(value){
    const d=new Date(value);
    return value&&!Number.isNaN(d.getTime())?d.toLocaleString('pt-PT',{dateStyle:'medium',timeStyle:'short'}):'Data indisponível';
  }
  function renderHistory(data){
    historyPanel.replaceChildren();historyPanel.hidden=!data.allowed;
    if(!data.allowed)return;
    const title=document.createElement('h2');title.textContent='Histórico de pagamentos de teste';historyPanel.append(title);
    const note=document.createElement('p');note.className='muted';note.textContent='Apenas operações Sandbox. Não são compras reais.';historyPanel.append(note);
    if(!data.purchases?.length){const p=document.createElement('p');p.textContent='Ainda não existem pagamentos de teste confirmados.';historyPanel.append(p);return;}
    for(const purchase of data.purchases){
      const p=document.createElement('p');p.className='plan-feature';p.textContent='✓ 19,99 € · Confirmado · '+formatDate(purchase.completed_at);historyPanel.append(p);
    }
  }
  async function request(action,id){
    const {data,error}=await client.auth.getSession();
    if(error||!data.session?.access_token||data.session.user.id!==confirmedUser?.id)throw new Error('Inicia sessão novamente.');
    const response=await fetch(PROJECT+'/functions/v1/paypal-checkout',{
      method:'POST',headers:{Authorization:'Bearer '+data.session.access_token,apikey:KEY,'Content-Type':'application/json'},
      body:JSON.stringify({action,...(id?{order_id:id}:{})})
    });
    let payload;
    try{payload=await response.json();}catch{throw new Error('Resposta inválida do servidor.');}
    if(!response.ok){
      const text=({401:'Sessão não autorizada. Volta a iniciar sessão.',403:'Este checkout está limitado às contas de teste.',404:'Encomenda ou função não encontrada.',409:'Pagamento ainda não confirmado ou já existe um pedido.',429:'Limite de testes atingido. Tenta mais tarde.'})[response.status]||'Erro do servidor ('+response.status+'). Consulta os logs da Edge Function.';
      const err=new Error(text);err.code=payload.code;throw err;
    }
    if(payload.sandbox!==true)throw new Error('Resposta fora do ambiente Sandbox.');
    return payload;
  }
  function applyStatus(data){
    allowed=data.allowed===true;active=allowed&&data.active===true;
    retryOrder=allowed&&!active&&validOrder(data.pending_order)?data.pending_order:null;
    renderHistory(data);
    if(active)message('Premium de teste ativo — pagamento Sandbox confirmado. O acesso Premium real não foi alterado.');
    else if(!allowed)message('O Premium ainda não está à venda. Os pagamentos reais estão desativados.');
    else if(retryOrder)message('Existe uma confirmação pendente. Verifica o pagamento de teste antes de iniciar outro.');
    else message('Ambiente PayPal Sandbox — exclusivo das contas de teste. Nenhum dinheiro real será cobrado.');
    ready();
  }
  async function syncStatus(){
    const id=confirmedUser?.id, stamp=generation;
    const data=await request('status');
    if(stamp!==generation||id!==confirmedUser?.id)return false;
    applyStatus(data);return true;
  }
  async function capture(id){
    if(busy||!validOrder(id)||!allowed||active||!confirmedUser)return;
    const stamp=generation;
    busy=true;retryOrder=id;ready('A confirmar pagamento…');
    message('A confirmar o pagamento de teste junto do PayPal…');
    try{
      const payload=await request('capture',id);
      if(stamp!==generation)return;
      if(payload.completed!==true||payload.active!==true)throw new Error('O pagamento continua por confirmar.');
      active=true;retryOrder=null;cleanReturn();
      message('Pagamento Sandbox confirmado — Premium de teste ativado automaticamente. Nenhum dinheiro real foi cobrado.');
      try{await syncStatus();}catch{/* keep confirmed access and button locked */}
    }catch(error){
      if(stamp!==generation)return;
      if(error.code==='DUPLICATE'){
        try{await syncStatus();}catch{message('Já existe um pedido. Atualiza a página para confirmar o estado.');allowed=false;}
      }else message(error.message+' Nenhum pagamento real foi efetuado.');
    }finally{if(stamp===generation){busy=false;ready();}}
  }
  async function start(){
    if(busy||!allowed||active||!confirmedUser)return;
    if(retryOrder){await capture(retryOrder);return;}
    const stamp=generation;
    busy=true;ready('A preparar pagamento…');message('A criar uma encomenda de teste de 19,99 €…');
    try{
      const payload=await request('create');
      if(stamp!==generation)return;
      const approval=new URL(payload.approval_url);
      if(!validOrder(payload.order_id)||approval.protocol!=='https:'||approval.hostname!=='www.sandbox.paypal.com'||approval.port||approval.username||approval.password)
        throw new Error('Endereço de aprovação Sandbox inválido.');
      location.assign(approval.href);
    }catch(error){
      if(stamp!==generation)return;
      if(['ALREADY_ACTIVE','CAPTURE_PENDING'].includes(error.code)){
        try{await syncStatus();}catch{allowed=false;message('Atualiza a página para consultar o estado do pedido.');}
      }else message(error.message+' Nenhum pagamento real foi efetuado.');
      busy=false;ready();
    }
  }
  button.addEventListener('click',start);
  async function refresh(next){
    const stamp=++generation;
    session=next;confirmedUser=null;allowed=false;active=false;retryOrder=null;busy=false;
    historyPanel.hidden=true;historyPanel.replaceChildren();ready();
    if(!session){showAccount('Inicia sessão para consultares o teu estado Premium.');message('Pagamentos reais desativados.');return;}
    const {data,error}=await client.auth.getUser();
    if(stamp!==generation)return;
    if(error||!data.user){showAccount('Não foi possível validar a sessão.');return;}
    confirmedUser=data.user;
    const membership=await client.from('memberships').select('is_premium').eq('user_id',data.user.id).maybeSingle();
    if(stamp!==generation)return;
    showAccount(membership.error?'Não foi possível consultar o estado Premium real.':membership.data?.is_premium?'Premium real ativo — acesso vitalício registado.':'Plano gratuito — sem adesão Premium real.');
    try{
      if(!await syncStatus())return;
    }catch(error){if(stamp===generation){allowed=false;ready();message(error.message);}return;}
    if(!initialized&&allowed){
      initialized=true;
      if(marker==='cancel'){cleanReturn();if(!active&&!retryOrder)message('Pagamento de teste cancelado. Nenhum dinheiro real foi cobrado.');}
      if(marker==='return'){
        if(active){cleanReturn();return;}
        if(validOrder(returnedOrder)){await capture(returnedOrder);}
        else{cleanReturn();message('Não foi encontrada uma encomenda de teste válida.');}
      }
    }
  }
  client.auth.onAuthStateChange((event,next)=>{
    if(!['INITIAL_SESSION','SIGNED_IN','SIGNED_OUT'].includes(event))return;
    if(event==='SIGNED_IN'&&session?.user?.id===next?.user?.id&&confirmedUser)return;
    setTimeout(()=>refresh(next).catch(()=>{allowed=false;ready();message('Não foi possível carregar o checkout de teste. Atualiza a página.');}),0);
  });
})();
