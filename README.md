# Português para a Nacionalidade — v0.5

## Atualizar GitHub Pages
1. Extrai o ZIP.
2. Na raiz do repositório, carrega os 12 ficheiros HTML e README.md. Confirma o commit na branch main.
3. Abre a pasta assets existente no GitHub e carrega os 5 ficheiros que estão dentro de assets: app.js, style.css, theme.js, paypal.js e background.png. Substitui os ficheiros com o mesmo nome. Não cries assets/assets.
4. Não carregues sandbox-local: contém apenas ferramentas de desenvolvimento, não é necessário no GitHub Pages.
5. Espera pelo deployment na aba Actions e atualiza o site (Ctrl+F5). O endereço não muda.

## Conteúdo e privacidade
600 perguntas (100 por categoria), IDs e dados originais da v0.4. O motor de testes, resultados, cronómetro e progresso local são preservados. O tema é escolhido pelo utilizador, guardado no navegador e aplicado em todas as páginas. O tema inicial segue a preferência do sistema. O mapa é decorativo. O conteúdo é educativo, não oficial, e carece de revisão editorial antes de comercialização. Não existem contas nem exclusividade Premium ativa.

## PayPal Sandbox (opcional, apenas no computador)
O botão no GitHub Pages fica desativado. Nenhum pagamento real ou ativação de acesso está disponível.
Para testar o fluxo real de Sandbox, instala Node.js 20+ e cria uma aplicação REST **Sandbox** em https://developer.paypal.com/dashboard/. Usa exclusivamente credenciais Sandbox e uma conta de comprador de teste. Não publiques segredos no GitHub nem os coloques em ficheiros JavaScript.

No terminal, na pasta extraída, define as variáveis de ambiente de forma privada e executa:
PowerShell (Windows):
    $env:PAYPAL_SANDBOX_CLIENT_ID = "CLIENT_ID_SANDBOX"
    $env:PAYPAL_SANDBOX_CLIENT_SECRET = "SECRET_SANDBOX"
    node sandbox-local/server.mjs

macOS/Linux:
    export PAYPAL_SANDBOX_CLIENT_ID="CLIENT_ID_SANDBOX"
    export PAYPAL_SANDBOX_CLIENT_SECRET="SECRET_SANDBOX"
    node sandbox-local/server.mjs

Abre http://127.0.0.1:8787/premium.html e clica no botão PayPal.
O servidor só escuta no endereço local, usa exclusivamente a API Sandbox e fixa o preço em 19,99 EUR no servidor. A aprovação regressa à página local e a captura é verificada no servidor. Sem credenciais, fica desativado. Não existe cobrança real nem ativação Premium. As encomendas de teste ficam apenas em memória. Não uses este servidor em produção.

Antes de vender: alojamento que permita comércio, autenticação, base de dados de direitos de acesso, verificação de pagamentos e webhooks, idempotência persistente, conteúdos exclusivos protegidos no servidor e condições de venda. O GitHub Pages restringe alojamento de negócios/comércio eletrónico; consulta https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits.

Documentação PayPal: https://developer.paypal.com/checkout/integrate/
