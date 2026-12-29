Português para a Nacionalidade — atualização 0.7 Sandbox
1. Substituir premium.html na raiz do repositório.
2. Adicionar assets/sandbox-checkout.js à pasta assets existente.
3. Fazer commit na branch main e aguardar o deployment. Não alterar outros ficheiros.
4. Iniciar sessão com a conta de teste (a mesma cujo UID foi configurado na Edge Function).
5. Abrir premium.html e clicar PayPal · testar 19,99 €. Usar só conta pessoal de teste de PayPal Sandbox, não uma conta real.
6. Confirmar o registo em Table Editor > paypal_sandbox_orders; status completed e capture_id preenchido.
A função paypal-checkout e as duas credenciais PayPal Sandbox devem estar já configuradas em Supabase. Nenhuma compra real ou ativação de acesso real: o resultado é guardado separadamente.
A conta, as perguntas, os ficheiros app.js/account.js e as correções de layout mantêm-se.
