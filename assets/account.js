/* Configuração pública. Nunca colocar aqui chaves secretas ou credenciais PayPal. */
(() => {
  const PROJECT_URL = 'https://ngdjipshgmifieqxbenp.supabase.co';
  const PUBLISHABLE_KEY = 'sb_publishable_mzGxIqSt9sf4GOZdd5lnSQ_UOAEln08';
  const redirect = new URL('conta.html',location.href).href;
  const account = document.body.dataset.page === 'account';
  const panel = document.getElementById('account-panel');
  const status = document.getElementById('account-status');
  const premium = document.getElementById('premium-account');
  if(!account && !premium) return;
  const setStatus = s => { if(status) status.textContent = s; };
  if (!window.supabase?.createClient) {
    setStatus('Não foi possível carregar o serviço de autenticação. Verifica a ligação e atualiza a página.');
    return;
  }
  const client = window.supabase.createClient(PROJECT_URL,PUBLISHABLE_KEY,{
    auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:true,flowType:'implicit'}
  });
  let epoch=0, recovery=false, busy=false, mode='login';
  let callbackError = new URLSearchParams(location.hash.slice(1)).get('error') || new URLSearchParams(location.search).get('error');
  const explain = error => {
    switch(error?.code){
      case 'invalid_credentials': return 'Email ou palavra-passe inválidos.';
      case 'email_address_not_authorized': return 'O email não está autorizado neste ambiente de testes. Contacta o administrador.';
      case 'email_not_confirmed': return 'Confirma primeiro o endereço de email através da mensagem de confirmação.';
      case 'weak_password': return 'Escolhe uma palavra-passe mais forte.';
      case 'over_email_send_rate_limit': case 'over_request_rate_limit': return 'Demasiadas tentativas. Aguarda alguns minutos.';
      case 'same_password': return 'Escolhe uma palavra-passe diferente da anterior.';
      default: return 'Não foi possível concluir o pedido. Verifica os dados e tenta novamente.';
    }
  };
  const membership = async user => {
    const {data,error} = await client.from('memberships').select('is_premium,activated_at').eq('user_id',user.id).maybeSingle();
    if(error) throw error;
    return data?.is_premium === true;
  };
  // Sandbox eligibility and entitlement are checked by the existing authenticated Edge Function.
  // Never infer membership from browser data or grant real access from Sandbox purchases.
  async function sandboxMembership(user){
    if(location.origin!=='https://ryuu2577.github.io')return false;
    const {data,error}=await client.auth.getSession();
    if(error||!data.session?.access_token||data.session.user?.id!==user.id)
      throw new Error('Sessão inválida');
    const response=await fetch(PROJECT_URL+'/functions/v1/paypal-checkout',{
      method:'POST',
      headers:{Authorization:'Bearer '+data.session.access_token,apikey:PUBLISHABLE_KEY,'Content-Type':'application/json'},
      body:JSON.stringify({action:'status'}),
      signal:AbortSignal.timeout(15000)
    });
    if(!response.ok)throw new Error('Estado Sandbox indisponível');
    const payload=await response.json();
    if(payload.sandbox!==true)throw new Error('Resposta Sandbox inválida');
    return payload.allowed===true&&payload.active===true;
  }
  function renderForm(next='login'){
    mode=next;
    const signup=mode==='signup', reset=mode==='reset';
    panel.hidden=false;
    panel.innerHTML=`<div class="account-tabs" aria-label="Opções de conta"><button class="secondary" type="button" data-mode="login" aria-pressed="${mode==='login'}">Iniciar sessão</button><button class="secondary" type="button" data-mode="signup" aria-pressed="${signup}">Criar conta</button></div><h2>${reset?'Recuperar palavra-passe':signup?'Criar conta':'Iniciar sessão'}</h2><form id="auth-form"><label>Email<input id="auth-email" type="email" autocomplete="email" required maxlength="254"></label>${reset?'':`<label>Palavra-passe<input id="auth-password" type="password" autocomplete="${signup?'new-password':'current-password'}" ${signup?'minlength="10"':''} required></label>`}<button type="submit">${reset?'Enviar ligação de recuperação':signup?'Criar conta':'Iniciar sessão'}</button></form>${reset?'<button type="button" class="text-button" data-mode="login">Voltar ao início de sessão</button>':'<button type="button" class="text-button" data-mode="reset">Esqueci-me da palavra-passe</button>'}`;
    panel.querySelectorAll('[data-mode]').forEach(b=>b.onclick=()=>{if(!busy){setStatus('');renderForm(b.dataset.mode);}});
    panel.querySelector('form').onsubmit=async e=>{
      e.preventDefault(); if(busy)return;
      const email=panel.querySelector('#auth-email').value.trim(), password=panel.querySelector('#auth-password')?.value;
      busy=true;const submit=e.currentTarget.querySelector('button');submit.disabled=true;
      try{
        let result;
        if(reset)result=await client.auth.resetPasswordForEmail(email,{redirectTo:redirect});
        else if(signup)result=await client.auth.signUp({email,password,options:{emailRedirectTo:redirect}});
        else result=await client.auth.signInWithPassword({email,password});
        if(result.error){setStatus(explain(result.error));return;}
        if(reset){setStatus('Se existir uma conta para este email, receberás uma ligação de recuperação.');e.target.reset();}
        else if(signup&&!result.data.session){setStatus('Se o registo foi aceite, verifica o teu email para confirmares a conta.');e.target.reset();}
        else if(result.data.session){setStatus('Sessão iniciada.');}
      }catch{setStatus('Falha de ligação ao serviço. Tenta novamente.');}finally{busy=false;submit.disabled=false;}
    };
  }
  function renderRecovery(){
    panel.hidden=false;
    panel.innerHTML='<h2>Definir nova palavra-passe</h2><form><label>Nova palavra-passe<input id="new-password" type="password" autocomplete="new-password" minlength="10" required></label><label>Confirmar palavra-passe<input id="confirm-password" type="password" autocomplete="new-password" minlength="10" required></label><button type="submit">Guardar palavra-passe</button></form><button type="button" class="text-button" id="cancel-reset">Cancelar e terminar sessão</button>';
    panel.querySelector('#cancel-reset').onclick=async()=>{if(busy)return;await client.auth.signOut();recovery=false;};
    panel.querySelector('form').onsubmit=async e=>{
      e.preventDefault();if(busy)return;
      const password=panel.querySelector('#new-password').value;
      if(password!==panel.querySelector('#confirm-password').value){setStatus('As palavras-passe não coincidem.');return;}
      busy=true;const submit=e.currentTarget.querySelector('button');submit.disabled=true;
      try{
        const {error}=await client.auth.updateUser({password});
        if(error){setStatus(explain(error));return;}
        recovery=false; const result=await client.auth.signOut();if(result.error){setStatus('Palavra-passe atualizada. Termina a sessão manualmente.');return;}
        setStatus('Palavra-passe atualizada. Inicia sessão com a nova palavra-passe.');renderForm();
      }catch{setStatus('Não foi possível atualizar a palavra-passe.');}finally{busy=false;submit.disabled=false;}
    };
  }
  function renderAccount(user){
    panel.hidden=false;
    panel.innerHTML='<h2>Dados da conta</h2><p id="member-email"></p><div class="notice" id="member-status" aria-live="polite">A consultar estado Premium…</div><div class="actions"><a class="btn" href="premium.html">Ver Premium</a><button type="button" class="secondary" id="logout">Terminar sessão</button></div><p class="muted">Os resultados dos testes continuam guardados apenas neste dispositivo.</p>';
    panel.querySelector('#member-email').textContent=user.email||'Conta autenticada';
    panel.querySelector('#logout').onclick=async()=>{
      if(busy)return;busy=true;try{const {error}=await client.auth.signOut();if(error)setStatus(explain(error));}finally{busy=false;}
    };
  }
  async function renderSession(session){
    const stamp=++epoch;
    if(!session){
      recovery=false;
      if(account){setStatus(callbackError?'A ligação expirou ou não é válida. Pede uma nova ligação.':'Inicia sessão ou cria uma conta gratuita.');callbackError=null;renderForm();}
      else premium.innerHTML='<a href="conta.html">Inicia sessão ou cria uma conta</a> para consultares o teu estado Premium.';
      return;
    }
    if(account&&recovery){setStatus('Define uma nova palavra-passe.');renderRecovery();return;}
    const {data,error}=await client.auth.getUser();
    if(stamp!==epoch)return;
    if(error||!data.user){if(account)setStatus('Não foi possível validar a sessão. Atualiza a página ou volta a iniciar sessão.');else premium.textContent='Não foi possível validar a sessão.';return;}
    const user=data.user;
    if(account){setStatus('Sessão iniciada.');renderAccount(user);}else{premium.textContent='Sessão iniciada. A consultar estado Premium…';}
    const [realResult,sandboxResult]=await Promise.allSettled([membership(user),sandboxMembership(user)]);
    if(stamp!==epoch)return;
    const target=account?panel.querySelector('#member-status'):premium;
    if(!target)return;
    const real=realResult.status==='fulfilled'&&realResult.value===true;
    const sandbox=sandboxResult.status==='fulfilled'&&sandboxResult.value===true;
    const realKnown=realResult.status==='fulfilled', testKnown=sandboxResult.status==='fulfilled';
    let headline, detail;
    if(real&&sandbox){
      headline='Premium ativo — acesso vitalício registado.';
      detail='Premium de teste ativo — pagamento Sandbox confirmado.';
    }else if(real){
      headline='Premium ativo — acesso vitalício registado.';
      detail=testKnown?'':'Estado de teste temporariamente indisponível.';
    }else if(sandbox){
      headline='Premium de teste ativo — pagamento Sandbox confirmado.';
      detail=realKnown?'Plano real: gratuito. Nenhum dinheiro real foi cobrado.':'Não foi possível consultar a adesão real.';
    }else if(realKnown&&testKnown){
      headline='Plano gratuito — ainda não tens Premium.';
      detail='';
    }else{
      headline=realKnown?'Plano real: gratuito.':'Não foi possível consultar a adesão real.';
      detail=testKnown?'':'Não foi possível consultar o estado de teste. Atualiza a página.';
    }
    target.textContent=headline;
    target.classList.toggle('status-active',real||sandbox);
    if(detail){const p=document.createElement('p');p.className='muted';p.style.margin='6px 0 0';p.textContent=detail;target.append(p);}
    if(!account){const a=document.createElement('a');a.href='conta.html';a.textContent=' · A minha conta';target.append(a);}

  }
  client.auth.onAuthStateChange((event,session)=>{
    if(event==='PASSWORD_RECOVERY')recovery=true;
    if(event==='SIGNED_OUT')recovery=false;
    // Do not call other Supabase methods while inside the auth-state callback lock.
    if(['INITIAL_SESSION','SIGNED_IN','SIGNED_OUT','PASSWORD_RECOVERY'].includes(event))setTimeout(()=>renderSession(session).catch(()=>setStatus('Não foi possível carregar a conta. Atualiza a página.')),0);
  });
  for(const a of document.querySelectorAll('nav a'))if(a.getAttribute('href')===location.pathname.split('/').pop())a.setAttribute('aria-current','page');
})();
