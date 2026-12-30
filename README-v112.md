# Português para a Nacionalidade — atualização visual 1.1.2

Pré-requisito: instalação das versões 1.0 e 1.1 Premium, incluindo as respetivas funções e páginas.

1. Extrai o ZIP.
2. Na raiz do repositório GitHub, substitui index.html e premium.html.
3. Na pasta assets existente substitui app.js e theme.js; adiciona premium-design.css.
4. Faz commit. Não substituas style.css, sandbox-checkout.js ou outros ficheiros.
5. Aguarda a publicação e atualiza com Ctrl+F5 (também nas restantes páginas para atualizar o tema).

As perguntas gratuitas e adicionais não são alteradas. A página inicial mostra percentagens em vez de números fixos de perguntas. A comparação utiliza “Limitado” e “Acesso completo” para o banco de perguntas e “Ilimitadas” para as tentativas. O botão Premium utiliza um gradiente verde/vermelho. O checkout existente continua exclusivamente Sandbox; não é necessário alterar Supabase.

Validação: sintaxe JS, renderização da página inicial em VM, sessão de teste rápido, contrato DOM Premium, alternância e persistência de tema. O executável local do browser estava indisponível, pelo que a validação visual em browser fica pendente.
