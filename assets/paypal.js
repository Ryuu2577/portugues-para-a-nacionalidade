document.addEventListener('DOMContentLoaded', async () => {
  const button = document.getElementById('paypal-test'), status = document.getElementById('payment-status');
  if (!button || !['localhost','127.0.0.1'].includes(location.hostname)) return;
  const post = async (path, body = {}) => {
    const response = await fetch(path, {method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});
    const result = await response.json();
    if (!response.ok) throw new Error(result.error || 'Não foi possível concluir o teste.');
    return result;
  };
  try {
    const response = await fetch('/api/sandbox/config', {cache:'no-store'});
    if (!response.ok) return;
    const cfg = await response.json();
    if (!cfg.enabled) { status.textContent = 'Sandbox local: configura as credenciais de teste para experimentar o PayPal. Não são aceites pagamentos reais.'; return; }
    status.textContent = 'Ambiente de testes PayPal Sandbox. Utiliza apenas uma conta de teste. Não será cobrado dinheiro real nem ativado Premium.';
    button.disabled = false;
    button.textContent = 'PayPal · testar pagamento de 19,99 €';
    button.onclick = async () => {
      button.disabled = true;
      status.textContent = 'A preparar pagamento de teste…';
      try {
        const {id, approval} = await post('/api/sandbox/create');
        const url = new URL(approval);
        if (url.protocol !== 'https:' || url.hostname !== 'www.sandbox.paypal.com') throw new Error('Endereço de teste inválido.');
        sessionStorage.setItem('pn-sandbox-order', id);
        location.assign(url.href);
      } catch(e) { status.textContent = 'Não foi possível iniciar o teste. ' + e.message; button.disabled = false; }
    };
    const params = new URLSearchParams(location.search);
    if (params.get('sandbox') === 'cancel') {
      sessionStorage.removeItem('pn-sandbox-order');
      status.textContent = 'Pagamento de teste cancelado. Não foi cobrado dinheiro real.';
      history.replaceState(null,'',location.pathname);
    } else if (params.get('sandbox') === 'return') {
      const expected = sessionStorage.getItem('pn-sandbox-order'), token = params.get('token');
      history.replaceState(null,'',location.pathname);
      if (!expected || expected !== token) { status.textContent = 'Não foi encontrada uma encomenda de teste válida.'; return; }
      button.disabled = true;
      try {
        const result = await post('/api/sandbox/capture',{id:token});
        status.textContent = result.completed ? 'Pagamento Sandbox concluído: 19,99 € de teste. Nenhuma cobrança real. Premium não foi ativado.' : 'Pagamento de teste não concluído.';
      } catch(e) { status.textContent = 'Não foi possível confirmar o pagamento de teste. ' + e.message; }
      finally { sessionStorage.removeItem('pn-sandbox-order'); button.disabled = false; }
    }
  } catch { /* On static hosting the public payment button remains disabled. */ }
});
