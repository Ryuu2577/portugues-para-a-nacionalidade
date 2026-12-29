/* Pagamento de teste: todas as operações de criação e captura são feitas na Edge Function.
   Apenas a chave publicável Supabase está neste ficheiro. Nunca usar credenciais PayPal Live. */
(() => {
  const PROJECT='https://ngdjipshgmifieqxbenp.supabase.co';
  const KEY='sb_publishable_mzGxIqSt9sf4GOZdd5lnSQ_UOAEln08';
  const TEST_USER='d46ad076-f547-4c6c-9a3f-b3e8ebdf1bb1';
  const SITE='https://ryuu2577.github.io';
  const button=document.getElementById('paypal-test');
  const status=document.getElementById('payment-status');
  const account=document.getElementById('premium-account');
  if(!button || !status || !account)return;
  button.disabled=true;
  button.textContent='PayPal · indisponível';
  if(location.origin!==SITE || !window.supabase?.createClient){
    status.textContent='Pagamentos reais desativados. O teste PayPal só está disponível no site autorizado.';
    return;
  }
  const client=window.supabase.createClient(PROJECT,KEY,{
    auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:true,flowType:'implicit'}
  });
  const params=new URLSearchParams(location.search);
  const marker=params.get('sandbox');
  const returnedOrder=params.get('token');
  let session=null, confirmedUser=null, busy=false, retryOrder=null, initialized=false;
  const validOrder=id=>typeof id==='string' && /^[A-Za-z0-9-]{1,64}$/.test(id);
  const message=text=>{status.textContent=text;};
  function showAccount(text){
    account.textContent=text;
    const link=document.createElement('a');link.href='conta.html';link.textContent=' · A minha conta';
    account.append(link);
  }
  function cleanReturn(){
    const url=new URL(location.href);
    ['sandbox','token','PayerID'].forEach(k=>url.searchParams.delete(k));
    history.replaceState(null,'',url.pathname+url.search+url.hash);
  }
  function ready(label='PayPal · testar 19,99 €'){
    button.textContent=label;button.disabled=busy||confirmedUser?.id!==TEST_USER;
  }
  async function request(action,id){
    const {data,error}=await client.auth.getSession();
    if(error||!data.session?.access_token)throw new Error('Inicia sessão novamente.');
    const response=await fetch(PROJECT+'/functions/v1/paypal-checkout',{
      method:'POST',
      headers:{'Authorization':'Bearer '+data.session.access_token,'apikey':KEY,'Content-Type':'application/json'},
      body:JSON.stringify({action,...(id?{order_id:id}:{})})
    });
    let payload;
    try{payload=await response.json();}catch{throw new Error('Resposta inválida do servidor.');}
    if(!response.ok){
      // A função fornece mensagens de erro em português; não expor respostas de diagnóstico.
      if(response.status===401)throw new Error('Sessão não autorizada. Volta a iniciar sessão.');
      if(response.status===403)throw new Error('Este checkout está limitado à conta de teste.');
      if(response.status===409)throw new Error('Pagamento ainda não confirmado. Podes tentar verificar novamente.');
      if(response.status===429)throw new Error('Limite de testes atingido. Tenta mais tarde.');
      if(response.status===404)throw new Error('Encomenda ou função não encontrada.');
      throw new Error('Erro do servidor ('+response.status+'). Consulta os logs da Edge Function.');
    }
    if(payload.sandbox!==true)throw new Error('Resposta fora do ambiente Sandbox.');
    return payload;
  }
  async function capture(id){
    if(busy||!validOrder(id)||confirmedUser?.id!==TEST_USER)return;
    busy=true;retryOrder=id;ready('A confirmar pagamento…');
    message('A confirmar o pagamento de teste junto do PayPal…');
    try{
      const payload=await request('capture',id);
      if(payload.completed!==true)throw new Error('O pagamento continua por confirmar.');
      retryOrder=null;cleanReturn();
      message('Pagamento Sandbox confirmado — 19,99 € de teste. Nenhum dinheiro real foi cobrado e o acesso Premium real não foi alterado.');
    }catch(error){
      message(error.message+' Nenhum pagamento real foi efetuado.');
    }finally{
      busy=false;ready(retryOrder?'Verificar pagamento de teste':'PayPal · testar novamente');
    }
  }
  async function start(){
    if(busy||confirmedUser?.id!==TEST_USER)return;
    if(retryOrder){await capture(retryOrder);return;}
    busy=true;ready('A preparar pagamento…');
    message('A criar uma encomenda de teste de 19,99 €…');
    try{
      const payload=await request('create');
      const approval=new URL(payload.approval_url);
      if(!validOrder(payload.order_id)||approval.protocol!=='https:'||approval.hostname!=='www.sandbox.paypal.com'||approval.port||approval.username||approval.password)
        throw new Error('Endereço de aprovação Sandbox inválido.');
      location.assign(approval.href);
    }catch(error){
      message(error.message+' Nenhum pagamento real foi efetuado.');
      busy=false;ready();
    }
  }
  button.addEventListener('click',start);
  let generation=0;
  async function refresh(next){
    const nonce=++generation;
    session=next;confirmedUser=null;button.disabled=true;
    if(!session){
      showAccount('Inicia sessão para consultares o teu estado Premium.');
      message('Pagamentos reais desativados. Inicia sessão na conta de teste para experimentar o PayPal Sandbox.');
      return;
    }
    const {data,error}=await client.auth.getUser();
    if(nonce!==generation)return;
    if(error||!data.user){
      showAccount('Não foi possível validar a sessão.');
      message('A sessão não é válida. Inicia sessão novamente.');
      return;
    }
    confirmedUser=data.user;
    const user=data.user;
    const membership=await client.from('memberships').select('is_premium').eq('user_id',user.id).maybeSingle();
    if(nonce!==generation)return;
    showAccount(membership.error?'Não foi possível consultar o estado Premium.':membership.data?.is_premium?'Premium ativo — acesso vitalício registado.':'Plano gratuito — ainda não tens Premium.');
    if(user.id!==TEST_USER){
      message('O Premium ainda não está à venda. Os pagamentos reais estão desativados.');
      button.textContent='PayPal · indisponível';
      return;
    }
    message('Ambiente PayPal Sandbox — exclusivo da conta de teste. Usa apenas uma conta PayPal de comprador Sandbox. Não será cobrado dinheiro real.');
    ready();
    if(!initialized){
      initialized=true;
      if(marker==='cancel'){
        cleanReturn();message('Pagamento de teste cancelado. Nenhum dinheiro real foi cobrado.');
      }else if(marker==='return'){
        if(validOrder(returnedOrder)){await capture(returnedOrder);return;}
        cleanReturn();message('Não foi encontrada uma encomenda de teste válida.');
      }else{
        const result=await client.from('paypal_sandbox_orders').select('order_id').eq('user_id',user.id).eq('status','completed').limit(1);
        if(nonce===generation&&!result.error&&result.data?.length)message('Já existe um pagamento Sandbox confirmado nesta conta. Os pagamentos reais continuam desativados.');
      }
    }
  }
  client.auth.onAuthStateChange((event,next)=>{
    if(!['INITIAL_SESSION','SIGNED_IN','SIGNED_OUT'].includes(event))return;
    if(event==='SIGNED_IN' && session?.user?.id===next?.user?.id && initialized)return;
    setTimeout(()=>refresh(next).catch(()=>message('Não foi possível carregar o checkout de teste. Atualiza a página.')),0);
  });
})();
