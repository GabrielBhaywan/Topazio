# Relatório — Projeto Topázio: administração e segurança multiempresa

**Data e hora:** 30/10/2026 às 15:15 (America/Fortaleza)
**Escopo:** implementação da administração de empresas e proteção de acesso no projeto Next.js com Supabase, além das verificações locais realizadas nesta etapa.

## 1. Objetivo

Foi preparada a base para que um usuário administrador da plataforma gerencie empresas e convide seus primeiros usuários, enquanto o acesso ao painel e os dados são limitados por autenticação, perfil e estado da empresa.

## 2. Implementações realizadas

### Autenticação, autorização e proteção de rotas

- `proxy.ts`: atualiza/verifica a sessão do Supabase e protege as rotas do painel. Consulta o perfil e considera a empresa vinculada e seu estado antes de permitir o acesso. Redireciona usuários sem sessão, perfil reconhecido ou empresa ativa conforme o fluxo implementado. As rotas da API fazem sua própria autorização; o proxy não é a única barreira.
- `lib/admin-auth.ts`: concentra a verificação, no servidor, de que a sessão pertence a um administrador da plataforma (`rumofalcao_admin`) sem empresa associada.
- `app/painel/page.tsx`: ajustada para diferenciar o acesso administrativo do fluxo de usuário de empresa.
- `app/auth/callback/route.ts`: troca o código de autenticação recebido no callback do Supabase e encaminha o fluxo de convite.
- `app/definir-senha/page.tsx` e `app/definir-senha/set-password-form.tsx`: adicionam a tela e o formulário para definir senha após o convite.

### Administração de empresas

- `app/painel/empresas/page.tsx` e `app/painel/empresas/companies-manager.tsx`: página e interface para listar empresas, cadastrar uma empresa com o e-mail do primeiro usuário e alterar o estado de uma empresa.
- `app/api/admin/companies/route.ts`: endpoint para listar empresas e criar uma empresa/iniciar o convite do usuário. Valida a origem da requisição e exige autorização administrativa.
- `app/api/admin/companies/[id]/route.ts`: endpoint para atualizar o estado da empresa, também protegido por autorização administrativa.
- A criação usa o convite de usuário do Supabase e uma função SQL transacional para inserir empresa e perfil com papel `company_user`. Se houver falha depois do convite, o código verifica o resultado da operação e tenta remover somente o usuário recém-convidado quando apropriado; falhas de compensação são comunicadas para investigação.
- O cliente administrativo é utilizado somente no servidor e após autorização. As consultas de listagem usam o cliente autenticado sujeito às políticas de acesso.

### Cliente administrativo e banco de dados

- `lib/supabase-admin.ts`: cliente servidor do Supabase com chave secreta, sem persistência ou renovação automática de sessão no cliente administrativo, e marcado como exclusivo do servidor.
- `supabase/migrations/20261030000100_admin_company_management.sql`: migração com políticas restritivas para impedir que usuários de empresas bloqueadas consultem o perfil próprio ou a empresa, além da função transacional de criação. A função é restrita ao papel `service_role`; não remove políticas nem dados existentes.
- A chave secreta não deve ser prefixada com `NEXT_PUBLIC_` nem exposta ao navegador.

### Configuração e documentação

- `.env.example`: atualizado para `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` e inclui `SUPABASE_SECRET_KEY` e `NEXT_PUBLIC_SITE_URL` como variáveis esperadas.
- `README.md`: atualizado com orientação de configuração e execução.
- `docs/admin-company-testing.md`: contém roteiro de validação manual, inclusive convites, autorização, bloqueio/reativação, isolamento entre empresas e falhas parciais.
- `eslint.config.mjs`: atualizado para a configuração Flat Config compatível com a versão atual do Next.js/ESLint usada no projeto.

## 3. Arquivos alterados e criados

**Alterados:** `.env.example`, `README.md`, `app/page.tsx`, `app/painel/page.tsx`, `eslint.config.mjs`, `lib/supabase-admin.ts` e `proxy.ts`.

**Criados:** `lib/admin-auth.ts`, `app/api/admin/companies/route.ts`, `app/api/admin/companies/[id]/route.ts`, `app/auth/callback/route.ts`, `app/definir-senha/page.tsx`, `app/definir-senha/set-password-form.tsx`, `app/painel/empresas/page.tsx`, `app/painel/empresas/companies-manager.tsx`, `supabase/migrations/20261030000100_admin_company_management.sql` e `docs/admin-company-testing.md`.

O arquivo `.env.local` não foi alterado e valores de credenciais não foram incluídos neste relatório.

## 4. Verificações executadas

- `npm run typecheck`: concluído com sucesso na execução final.
- `npm run lint`: concluído com sucesso na execução final.
- `npm run build`: concluído com sucesso; o Next.js reconheceu o proxy e gerou as rotas da API administrativa, callback, definição de senha, painel e gerenciamento de empresas.
- `git diff --check`: sem erros de espaços em branco. O Git emitiu avisos de conversão de finais de linha LF/CRLF, sem falha no comando.
- Foi verificado que o valor da chave secreta configurada não aparece nos arquivos estáticos produzidos em `.next/static`. A cadeia genérica `sb_secret_` encontrada no bundle pertence à validação de tipos de chave do SDK, não é o valor da credencial.
- Durante os ajustes, uma primeira execução do lint apontou incompatibilidade na configuração antiga do ESLint, corrigida no `eslint.config.mjs`. A verificação de tipos também apontou inicialmente um uso incorreto do retorno de `getClaims()` no proxy; o acesso às claims foi corrigido. As execuções finais passaram.

## 5. Pendências e validações ainda necessárias

1. **Aplicar a migração no Supabase:** a migração SQL foi criada, mas não foi executada no banco remoto. Aplicá-la pelo mecanismo de migrações adotado pelo projeto ou pelo SQL Editor do projeto Supabase, depois de revisar o conteúdo.
2. **Configurar `NEXT_PUBLIC_SITE_URL`:** a variável não está configurada no `.env.local` atual. Para desenvolvimento, definir `http://localhost:3000`; em produção, usar a URL HTTPS real do site. Reiniciar o servidor após alterar variáveis.
3. **Configurar convites no Supabase:** revisar a URL de redirecionamento permitida para `/auth/callback` e a configuração de SMTP/modelo de e-mail. O recebimento e a conclusão de um convite real ainda não foram testados.
4. **Executar o roteiro manual:** não foram feitos testes de integração com o Supabase remoto nem testes reais de autorização, isolamento RLS, bloqueio/reativação ou falhas parciais. Seguir `docs/admin-company-testing.md`, de preferência em ambiente de teste, antes de disponibilizar a funcionalidade.
5. **Verificar os papéis e dados existentes:** confirmar no Supabase se o usuário administrador tem `profiles.role = 'rumofalcao_admin'` e `company_id = NULL`, e se os nomes/tipos das colunas e políticas atuais correspondem às premissas da migração.
6. **Revisar as páginas de diagnóstico:** `/teste-login` e `/teste-conexao` continuam no projeto para diagnóstico local. Removê-las quando não forem mais necessárias. O proxy as restringe em produção conforme a implementação atual.
7. **Tabelas futuras:** tabelas comerciais ainda não fazem parte desta implementação. Ao criá-las, definir políticas RLS que também impeçam leitura/escrita por empresas inativas e garantam isolamento entre empresas.
8. **Finais de linha:** o Git avisou que alguns arquivos LF poderão ser convertidos para CRLF em futuras operações; não impediu as verificações.

## 6. Observações

- O build local comprova compilação e geração das rotas; não comprova funcionamento de configuração externa, entrega de e-mail ou comportamento das políticas no banco remoto.
- A variável `SUPABASE_SECRET_KEY` está configurada no ambiente local segundo a verificação feita, mas seu conteúdo foi deliberadamente omitido. Não compartilhar essa chave em mensagens, código de cliente ou repositório.
- A configuração de produção ainda requer URL pública correta e validação no projeto Supabase correspondente.
- O estado do repositório inclui outras alterações e arquivos não rastreados do trabalho; este relatório descreve a implementação, mas não afirma que houve commit ou publicação.

## Versão resumida

Foi implementada a base de administração multiempresa: proteção do painel, verificação do papel administrativo, cadastro e bloqueio/reativação de empresas, convite do primeiro usuário, definição de senha, endpoints protegidos, cliente administrativo servidor, migração SQL e documentação. As verificações locais finais de tipos, lint e build passaram. Ainda falta aplicar a migração no Supabase, configurar `NEXT_PUBLIC_SITE_URL` e os redirecionamentos/e-mails, e executar testes manuais de integração e RLS antes de liberar a funcionalidade.

# Adendo — investigação do convite e definição de senha

**Data e hora:** 30/10/2026 às 22:22 (America/Fortaleza)
**Escopo:** análise do retorno do convite Supabase, persistência da sessão no callback e submissão da nova senha. Este adendo complementa o relatório anterior.

## Investigação e causa identificada

- `app/api/admin/companies/route.ts` envia o convite por `admin.auth.admin.inviteUserByEmail` com `redirectTo` para `/auth/callback?next=%2Fdefinir-senha`. Portanto, quando o Supabase respeita essa URL, o destino esperado após a confirmação é `/definir-senha`.
- O callback anterior só aceitava o parâmetro `code` e executava `exchangeCodeForSession`. Quando o link/template de convite entrega o formato `token_hash` (com `type=invite`), ou não entrega os parâmetros que esse callback espera, o fluxo terminava no erro genérico. Essa incompatibilidade é uma causa plausível e diretamente tratável no código.
- O repositório não contém o link real recebido nem a configuração do modelo de e-mail do Supabase. Assim, não foi possível confirmar qual formato específico o convite enviado ao usuário usou. O fluxo PKCE de servidor retorna `code`; templates de e-mail configurados para verificação no servidor podem enviar `token_hash` e `type`. Um fluxo implícito que entregue tokens no fragmento da URL também não é processável por um Route Handler, pois o fragmento não é enviado ao servidor.
- `lib/supabase-server.ts` usa `createServerClient` de `@supabase/ssr`, lê cookies com a API assíncrona `cookies()` do Next.js e grava os cookies da sessão com `cookieStore.set` em `setAll`. Em Route Handlers do Next.js 16, essa API permite escrever cookies na resposta. Portanto, a implementação atual consegue persistir a sessão do callback; não foi identificada uma falha estrutural de cookies. O `catch` existente evita erros em contextos somente de leitura, mas pode ocultar uma falha de gravação; o callback executado como Route Handler é um contexto gravável.

## Correções feitas

- `app/auth/callback/route.ts` agora aceita o código PKCE por `exchangeCodeForSession(code)` e, alternativamente, um `token_hash` somente quando `type=invite`, validado por `verifyOtp`.
- O `next` continua validado contra caminhos locais, bloqueando URLs externas, caminhos iniciados por `//` e barras invertidas. Se estiver ausente ou for inválido, o destino seguro padrão passou a ser `/definir-senha`.
- O servidor registra apenas a categoria do problema e campos técnicos não secretos (`code`/`status` do erro, ou presença dos parâmetros). Não registra código de autenticação, token hash, URL completa, senha, e-mail ou chave secreta. A mensagem para o navegador continua genérica.
- `app/definir-senha/set-password-form.tsx` confirma a sessão com `auth.getUser()` antes de chamar `auth.updateUser({ password })`. Se a sessão tiver expirado ou estiver ausente, informa que o link precisa ser aberto novamente; erros ao atualizar a senha e falhas de conexão continuam tratados sem expor detalhes internos.
- Não houve alteração no banco ou na migração, criação de usuário/empresa, envio de convite, nem modificação da autorização administrativa, do proxy ou das políticas de isolamento entre empresas.

## Verificações desta etapa

- `npm run typecheck`: passou (código de saída zero).
- `npm run lint`: passou (código de saída zero).
- `npm run build`: passou. O Next.js compilou o projeto, concluiu verificação de TypeScript, gerou as páginas e incluiu `/auth/callback` e `/definir-senha` na saída.
- O build atualizou `next-env.d.ts` automaticamente; a alteração gerada foi restaurada para o estado anterior ao build.
- A variável `NEXT_PUBLIC_SITE_URL` está definida no `.env.local` (foi verificada somente sua presença, sem ler ou exibir seu valor). O usuário também informou que a URL de redirecionamento local foi autorizada no Supabase; essa configuração remota não foi inspecionada por esta sessão.

## Pendências e observações

- Não foi aberto nem validado um convite real, e não houve autenticação contra o Supabase remoto. Logo, não afirmo que a aceitação do convite foi testada com sucesso.
- Conferir o modelo **Invite user** no Supabase. Com o modelo padrão usando `{{ .ConfirmationURL }}`, confirmar que após a verificação o redirecionamento chega ao callback com `code`. Se o modelo estiver configurado para servidor, direcionar o link com `token_hash` e `type=invite` ao callback. Não usar um modelo que dependa de access token no fragmento para esse callback servidor.
- Como `code` PKCE é de uso único e temporário, testar com um convite novo somente quando a administração decidir fazê-lo; esta alteração não solicita nem dispara convites automaticamente.
- Após teste real autorizado, confirmar no navegador a presença de cookie de sessão (sem copiar seu valor), o acesso a `/definir-senha`, atualização de senha e encaminhamento ao painel. A autorização do painel e o isolamento por empresa permanecem protegidos pelos controles existentes e não foram revalidados contra o banco remoto.

## Versão resumida

O callback aceitava somente `code`, enquanto links/templates de convite podem chegar como `token_hash`/`type=invite`; o link real e o template remoto não estavam disponíveis para confirmar qual formato causou o erro. Agora o callback valida os dois formatos, preserva a validação de `next`, grava diagnóstico seguro e encaminha ao formulário de senha. O formulário verifica a sessão antes de atualizar a senha. O cliente SSR existente pode gravar cookies em Route Handler do Next.js. Typecheck, lint e build passaram. Falta testar um convite real e confirmar o modelo de e-mail no Supabase; nenhum teste remoto foi declarado como concluído.

# Adendo — análise de recuperação de senha da conta de teste

**Data e hora:** 31/10/2026 às 15:04 (America/Fortaleza)
**Escopo:** verificar se a conta de teste existente pode definir uma nova senha por recuperação de e-mail, identificar o que falta no aplicativo e registrar o procedimento recomendado.

## 1. Objetivo

Determinar se o Topázio já oferece recuperação de senha por e-mail e se essa alternativa pode ser usada pela conta de teste já confirmada no Supabase, sem recriar usuário ou empresa.

## 2. Arquivos e fluxos analisados

- `app/login-form.tsx`: formulário atual permite entrar com e-mail e senha. Não oferece ação para solicitar redefinição.
- `app/page.tsx`: exibe o formulário de login e mensagens de erro; não contém fluxo de recuperação.
- `app/auth/callback/route.ts`: aceita retorno PKCE pelo parâmetro `code`, trocando-o por sessão; também aceita `token_hash` quando `type=invite`. Atualmente não trata `type=recovery` para o formato de token hash.
- `app/definir-senha/page.tsx`: exige usuário autenticado via `auth.getUser()` e apresenta a página de definição de senha, com texto associado ao convite.
- `app/definir-senha/set-password-form.tsx`: confirma a sessão com `auth.getUser()` antes de executar `auth.updateUser({ password })`. A alteração é aplicada à identidade da sessão atual, sem receber ID de outro usuário.
- `lib/supabase-client.ts`: cria o cliente Supabase no navegador com `createBrowserClient`.
- `lib/supabase-server.ts`: cria o cliente SSR com `createServerClient` e cookies do Next.js para compartilhar a sessão entre navegador e servidor.
- `lib/supabase.ts`, `proxy.ts` e `app/api/admin/companies/route.ts`: examinados como fluxos relacionados; não implementam recuperação de senha.

## 3. Conclusão

O projeto não possui um fluxo completo de recuperação por e-mail: não há chamada a `resetPasswordForEmail`, interface para solicitar o e-mail ou página de recuperação dedicada.

A conta de teste confirmada pode, em princípio, usar a recuperação do Supabase sem novo convite. A recuperação solicita um link enviado ao endereço da própria conta; após validar esse link, a aplicação deve exigir a sessão resultante e chamar `updateUser({ password })`. O Supabase documenta que `resetPasswordForEmail()` não revela se o endereço existe, ajudando a evitar enumeração de contas.

A página e o formulário atuais de definição de senha já fornecem parte do fluxo, pois exigem sessão e atualizam a senha do usuário autenticado. Contudo, isoladamente, não iniciam recuperação por e-mail, e a apresentação atual é voltada a convites.

## 4. Estrutura mínima recomendada

1. Adicionar ao login uma opção “Esqueci minha senha” que chame `supabase.auth.resetPasswordForEmail(email, { redirectTo })` usando o cliente do navegador.
2. Apontar `redirectTo` para `app/auth/callback/route.ts` com destino interno a uma tela própria de redefinição, e manter essa URL de retorno na lista permitida do Supabase.
3. Reutilizar o formulário atual de senha ou torná-lo neutro quanto à origem (convite/recuperação). A tela final deve continuar verificando a sessão e usar `updateUser({ password })`; não criar endpoint administrativo que altere a senha de outro ID.
4. Se o modelo de recuperação do Supabase usar `token_hash`, estender o callback para validar `type=recovery` com `verifyOtp`. O suporte atual para `token_hash` cobre somente `type=invite`. No fluxo PKCE, o retorno `code` pode usar o tratamento existente.
5. Mostrar uma resposta genérica após a solicitação, sem informar se o e-mail corresponde a uma conta.

Referências: [guia de recuperação de senha do Supabase](https://supabase.com/docs/guides/auth/passwords), [API `resetPasswordForEmail`](https://supabase.com/docs/reference/javascript/auth-resetpasswordforemail) e [API `updateUser`](https://supabase.com/docs/reference/javascript/auth-updateuser).

## 5. Procedimento manual recomendado após implementação

1. Abrir a tela de login e solicitar redefinição usando o e-mail da conta de teste existente.
2. Verificar a caixa de entrada e abrir o link no mesmo ambiente/navegador em que o endereço de retorno do Topázio pode ser acessado; para desenvolvimento local, isso requer o servidor em execução no endereço configurado.
3. Confirmar que o callback cria a sessão e direciona à tela de redefinição.
4. Definir uma senha nova e entrar com ela na tela de login.
5. Verificar no Supabase o último acesso, sem copiar ou compartilhar link, código, token ou cookies.

## 6. Pendências e observações

- A análise foi somente do código local. Não foi testada uma conta no Supabase remoto, nem foi verificado o modelo de e-mail ou a allowlist de redirecionamento do projeto Supabase.
- Não foi enviada mensagem de recuperação, convite ou qualquer outro e-mail.
- Não foram criados, alterados ou removidos usuários ou empresas, e o banco/migração não foi modificado.
- Não houve alteração de arquivos de código nesta etapa; por isso, `npm run typecheck`, `npm run lint` e `npm run build` não foram executados.
- A confirmação de conta e o registro de último acesso relatados pelo usuário não provam, por si só, que a recuperação por e-mail esteja configurada ou que a autenticação remota funcione.

## Versão resumida

O Topázio ainda não tem recuperação de senha por e-mail: o login não chama `resetPasswordForEmail`. A conta confirmada pode, em princípio, redefinir a própria senha pelo fluxo do Supabase, sem novo convite. A implementação mínima é oferecer a solicitação no login, validar o retorno no callback (`code` ou `token_hash` do tipo `recovery`) e exigir sessão antes de atualizar a senha com `updateUser`. Nenhum e-mail ou dado remoto foi acessado e não houve teste real; o procedimento manual está descrito acima.

# Adendo — implementação de recuperação de senha por e-mail

**Data e hora:** 31/10/2026 às 15:15 (America/Fortaleza)
**Escopo:** adicionar recuperação de senha pelo Supabase Auth, validar o retorno por callback e permitir que cada usuário altere somente a senha da própria sessão autenticada.

## 1. Objetivo

Completar o fluxo que antes não tinha opção “Esqueci minha senha”: solicitar um link por e-mail, validar o retorno e abrir uma tela de redefinição que atualiza a senha do usuário autenticado.

## 2. Alterações realizadas

- `app/login-form.tsx`: adicionada a opção **Esqueci minha senha**, com modo de solicitação, campo de e-mail `type=email` obrigatório e validação nativa do navegador. O envio usa `supabase.auth.resetPasswordForEmail` e o destino local `/auth/callback?next=%2Fredefinir-senha`. Após sucesso, apresenta mensagem genérica que não revela se o e-mail existe. Erros de rede/configuração têm mensagens genéricas, sem registrar tokens, e-mail ou detalhes internos. A senha digitada para login é limpa ao alternar de modo.
- `app/auth/callback/route.ts`: preservado o tratamento PKCE por `exchangeCodeForSession`; o caminho por hash agora aceita `type=invite` e `type=recovery` usando `verifyOtp`. Continua validando `next` como caminho local e usa mensagem genérica para links inválidos/expirados. O diagnóstico de servidor registra apenas categorias e metadados não secretos.
- `app/redefinir-senha/page.tsx`: criada tela dedicada de recuperação. Exige usuário validado com `auth.getUser()` no servidor antes de renderizar o formulário; sem sessão, encaminha para mensagens compreensíveis na página inicial.
- `app/definir-senha/page.tsx`: mantém o fluxo de convite, com texto neutro de definição de senha e validação da sessão; erros de indisponibilidade e ausência de sessão retornam mensagens próprias.
- `app/definir-senha/set-password-form.tsx`: compartilhado entre convite e recuperação. Antes da alteração, confirma a sessão com `auth.getUser()` e chama `auth.updateUser({ password })` sem receber ou permitir selecionar ID de usuário. Trata divergência, sessão expirada, falha de atualização e erro de conexão com mensagens ao usuário.
- `app/page.tsx`: adicionadas mensagens de retorno para link inválido/expirado, sessão ausente e indisponibilidade.
- `README.md` e `docs/admin-company-testing.md`: documentados o fluxo, os destinos permitidos e as etapas para teste manual.

## 3. Segurança e limites

- A atualização de senha está vinculada à sessão autenticada do navegador. Não existe endpoint de alteração administrativa de senha nem campo de ID de conta.
- O cliente do navegador continua usando apenas `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`; nenhuma chave secreta foi adicionada ao bundle ou ao fluxo do navegador.
- A autorização administrativa, o proxy, o isolamento multiempresa, o banco e as migrações não foram alterados.
- A solicitação mostra sempre uma resposta genérica de sucesso, como recomendado pelo Supabase para evitar enumeração de contas.
- A variável de redirecionamento usada é `NEXT_PUBLIC_SITE_URL`; a origem é validada como HTTPS, ou localhost/127.0.0.1 para desenvolvimento.

## 4. URLs necessárias no Supabase

Em **Authentication > URL Configuration > Redirect URLs**, permitir os destinos exatos usados pelo sistema:

- Recuperação local: `http://localhost:3000/auth/callback?next=%2Fredefinir-senha`
- Convite local: `http://localhost:3000/auth/callback?next=%2Fdefinir-senha`
- Produção: cadastrar os mesmos caminhos e parâmetros usando a origem HTTPS real do Topázio.

Manter `NEXT_PUBLIC_SITE_URL` igual à origem ativa da aplicação. O modelo **Reset password** deve preservar o destino `redirectTo` enviado pelo cliente. Se o modelo usar token hash, ele deve retornar com `type=recovery`; o callback reconhece esse tipo. A lista remota não foi consultada nesta tarefa.

## 5. Verificações executadas

- `npm run typecheck`: passou.
- `npm run lint`: passou.
- `npm run build`: passou com Next.js 16.4.3. A compilação e verificação de TypeScript concluíram e a saída incluiu `/auth/callback`, `/definir-senha` e `/redefinir-senha`.
- `git diff --check`: sem erros de whitespace. O Git emitiu apenas avisos de conversão LF/CRLF.
- O build atualizou automaticamente os imports de rotas em `next-env.d.ts`; o arquivo foi restaurado ao estado anterior ao build.

## 6. Procedimento manual e pendências

1. No Dashboard do Supabase, conferir/adicionar as URLs de recuperação e convite acima, com a URL de produção correta quando aplicável.
2. Conferir o modelo **Reset password** e o serviço de e-mail configurado.
3. Com o Topázio em execução e acessível pelo endereço configurado, abrir **Esqueci minha senha**, inserir o e-mail da conta de teste e solicitar o link.
4. Abrir o link no mesmo navegador em que a solicitação foi iniciada, confirmar que `/redefinir-senha` aparece com sessão válida, definir senha e entrar novamente.
5. Testar link expirado, sessão ausente e endereço sem conta; verificar que a interface não revela a existência da conta e não imprime tokens/cookies nos logs.

Nenhum e-mail foi enviado durante a implementação. Não foram criados, alterados ou excluídos usuários ou empresas. O fluxo não foi testado contra o Supabase remoto; portanto, não se afirma que a recuperação remota esteja operacional. A confirmação depende da configuração real de redirect URL, template e e-mail do projeto.

## Versão resumida

Foi implementado o fluxo de recuperação por e-mail: opção no login, solicitação genérica com `resetPasswordForEmail`, callback para PKCE e `token_hash` de convite/recuperação, página dedicada e atualização de senha somente após validar a sessão do próprio usuário. Documentação e URLs permitidas foram atualizadas. Typecheck, lint e build passaram. Falta conferir as configurações do Supabase e testar manualmente com uma conta real; nenhum e-mail ou alteração remota foi feito.

# Relatório de auditoria de segurança — Topázio

**Data e hora:** 31/10/2026 às 15:57 (America/Fortaleza)
**Escopo prioritário:** isolamento entre empresas, bloqueio com sessão existente e privilégios administrativos.
**Método:** inspeção somente de leitura do código e dos SQL versionados; verificações locais não destrutivas. Não houve acesso ao Supabase Dashboard ou execução de consultas no banco remoto.

## A. Resumo executivo

O repositório contém controles relevantes no servidor: o proxy verifica a sessão e o estado atual do perfil/empresa para as rotas `/painel/**`; as rotas administrativas verificam sessão e papel no servidor antes de carregar a chave administrativa; e a migração adiciona políticas RLS restritivas de **SELECT** para `companies` e `profiles` que pretendem limitar leitura por empresa e negar leitura de empresa bloqueada.

Os três pontos mais importantes, porém, não podem ser certificados somente pelo repositório. Há apenas uma migração SQL versionada, e ela não cria o esquema base, não habilita RLS e não define as políticas permissivas existentes ou as funções `current_user_company_id()` e `is_rumofalcao_admin()` das quais depende. As guardas adicionadas cobrem SELECT, não INSERT/UPDATE/DELETE. Assim, o comportamento real de escrita e a eficácia integral do bloqueio direto no banco dependem de configuração remota não inspecionada.

Não foi demonstrado um caminho de exploração no código atual para um usuário empresarial chamar as duas rotas administrativas. Ambas exigem papel administrativo no servidor. Isso não prova que o papel não possa ser alterado por acesso direto ao banco: as políticas e grants preexistentes de `profiles` não estão no repositório.

**Veredito: PARCIALMENTE VALIDADO.** Não foi confirmada uma exploração entre empresas, mas faltam evidências do banco e testes RLS com usuários independentes para garantir os controles fundamentais de isolamento e bloqueio.

## B. Arquitetura encontrada

- `lib/supabase-client.ts`: cliente de navegador `createBrowserClient` com URL e chave publishable.
- `lib/supabase-server.ts`: cliente SSR `createServerClient`, usa a API assíncrona `cookies()` do Next.js para ler e gravar cookies.
- `lib/supabase-admin.ts`: módulo `server-only`; obtém `SUPABASE_SECRET_KEY` somente no servidor e desabilita persistência/renovação automática da sessão administrativa.
- `proxy.ts`: atualiza/valida claims, protege `/painel` e subrotas, consulta o perfil e o estado atual da empresa e encaminha acesso negado. Não faz o papel de proteção do banco nem substitui autorização nas APIs.
- `lib/admin-auth.ts`: usa `auth.getUser()` no servidor e exige perfil `rumofalcao_admin` com `company_id = null`. `hasTrustedOrigin()` compara a origem em chamadas de escrita.
- APIs presentes: `GET/POST /api/admin/companies` e `PATCH /api/admin/companies/[id]`. Não há API empresarial de pedidos, produtos ou finanças no código atual.
- Tabelas referenciadas: `public.profiles` e `public.companies`. Os módulos empresariais adicionais aparecem como planejados, sem tabelas ou APIs de dados correspondentes neste repositório.
- Migrações versionadas: somente `supabase/migrations/20261030000100_admin_company_management.sql`.
- Essa migração referencia `current_user_company_id()` e `is_rumofalcao_admin()`, mas suas definições e grants não estão presentes nos arquivos versionados. Ela define também `admin_create_company_for_user(text,text,uuid)` como `SECURITY INVOKER`, com `search_path` vazio e execução concedida somente a `service_role`.
- Fluxo Auth: login no navegador; recuperação por e-mail com sessão resultante; callback para `code` PKCE ou `token_hash`; páginas de definição/redefinição de senha exigem usuário autenticado e atualizam somente a senha da sessão atual.

## C. Problemas, riscos e lacunas prioritárias

### AUD-01 — Escritas RLS e isolamento de todas as tabelas não comprováveis

**Gravidade:** alta (controle fundamental pendente de comprovação; vulnerabilidade não confirmada).

**Evidência:** a única migração versionada cria guardas restritivas `FOR SELECT` para `companies` e `profiles`. Não contém `ALTER TABLE ... ENABLE ROW LEVEL SECURITY`, políticas `INSERT`, `UPDATE` ou `DELETE`, nem definições de schema/tabelas base. Não há outras tabelas empresariais implementadas no repositório.

**Cenário e impacto:** se no banco real RLS estiver desabilitado, ou se políticas/grants permissivos de escrita permitirem operações sem checar `company_id` e o estado ativo, uma pessoa autenticada pode tentar ler ou alterar registros por chamadas diretas à API PostgREST, ignorando a interface. As guardas restritivas de SELECT, por si só, não bloqueiam escrita. Não há evidência local suficiente para dizer que essa exploração é possível no projeto remoto.

**Recomendação:** inventariar no Supabase, sem alterar dados, o estado de RLS/`FORCE ROW LEVEL SECURITY`, políticas e grants de cada tabela e as definições/atributos de segurança das duas funções auxiliares. Depois, com aprovação separada, garantir políticas por comando e `WITH CHECK` para cada tabela que guarde dados empresariais; testes devem cobrir alteração de `company_id`, inserção, atualização e exclusão entre duas empresas.

### AUD-02 — Bloqueio da empresa é verificado nas páginas e em SELECT, mas o bloqueio de escrita direta depende de políticas ausentes

**Gravidade:** alta para certificação do controle (lacuna não confirmada como falha remota).

**Evidência favorável:** em cada requisição ao painel, `proxy.ts` obtém claims e consulta perfil/empresa; empresa que não esteja `active` é redirecionada. `app/painel/page.tsx` repete a verificação no servidor. A migração define `companies_active_status_guard` e `profiles_active_company_guard` como políticas restritivas `FOR SELECT`, verificando o status ativo.

**Limite:** isso protege as rotas do painel e pretende limitar leitura. Não invalida o token Auth da pessoa e não impede, por si só, chamadas diretas de escrita ao PostgREST. As políticas de INSERT/UPDATE/DELETE, o RLS efetivamente habilitado e o resultado com as funções reais não estão disponíveis. A sessão continuará autenticada para rotas não protegidas até expirar ou ser encerrada.

**APIs:** atualmente as únicas APIs são administrativas. As duas verificam o papel administrativo em cada requisição; usuário empresarial deve receber 403 antes do uso da chave elevada. Não há APIs empresariais de negócio para avaliar. Portanto, o código local não oferece uma API empresarial conhecida que continue operando após bloqueio, mas isso não demonstra a proteção de escrita direta no banco.

**Recomendação:** em ambiente de teste, manter uma sessão de uma empresa ativa, bloqueá-la com administrador e repetir leituras e escritas diretas com a mesma sessão. As políticas RLS de cada escrita devem avaliar o estado atual, não apenas dados antigos do JWT. Fazer também a chamada direta às APIs encontradas e confirmar 403 para o perfil empresarial.

### AUD-03 — Não é possível confirmar que usuários comuns não alterem papel/perfil diretamente

**Gravidade:** alta (elevação de privilégio não confirmada; depende de políticas/grants remotos).

**Evidência favorável:** `getAdminAuthorization()` usa `auth.getUser()` e lê o perfil no servidor; exige explicitamente `role = 'rumofalcao_admin'` e `company_id = null`. POST e PATCH só criam ou alteram empresa depois dessa validação. O POST fixa o novo papel como `company_user`. A função RPC revoga EXECUTE de `public`, `anon` e `authenticated`, concede apenas a `service_role` e confere `auth.role()`.

**Limite:** nenhuma rota da aplicação permite alterar papel ou perfil. Contudo, as políticas e privilégios preexistentes de `profiles` não estão versionados; não dá para descartar que uma chamada direta ao banco permita atualizar `role` ou `company_id`.

**Recomendação:** verificar grants e políticas de `profiles` no Supabase. Garantir que usuários comuns não tenham INSERT/UPDATE/DELETE nesses campos, inclusive via triggers, funções, views ou RPCs. Testar acesso direto às rotas GET/POST/PATCH administrativas e a chamada RPC como `authenticated`, sem usar a chave secreta.

### AUD-04 — Funções de autorização do banco não auditáveis localmente

**Gravidade:** média/alta, pois são dependência direta das guardas RLS.

**Evidência:** `current_user_company_id()` e `is_rumofalcao_admin()` são chamadas nas políticas, mas não há definição local. Não é possível avaliar se derivam a empresa do `auth.uid()` sem aceitar valor enviado pelo cliente, como tratam perfil inexistente, se têm `SECURITY DEFINER`, `search_path` fixo, proprietário/grants seguros ou se podem ser usadas para escalada.

**Recomendação:** obter no Dashboard/SQL Editor a definição, proprietário, `prosecdef`, `search_path` e ACL/grants das funções e revisar sua relação com `auth.uid()` e RLS. Não alterar funções durante esta auditoria.

### AUD-05 — RLS aplicado no ambiente remoto não verificado

**Gravidade:** alta como pendência operacional.

**Evidência:** não foi acessado o Supabase remoto. O repositório não comprova que a única migração está aplicada nem quais políticas anteriores existem. A migração em questão cria políticas e RPC, mas não constitui o schema completo.

**Recomendação:** comparar migrations aplicadas com o repositório e inventariar políticas/grants do projeto correto antes de declarar o isolamento validado.

## D. Controles que parecem corretos no código

- **Autorização administrativa nas rotas presentes:** GET/POST/PATCH chamam `getAdminAuthorization()` e validam a identidade com `getUser()` no servidor antes de operações elevadas. POST e PATCH também verificam `Origin`; PATCH valida UUID e restringe status aos valores `active`/`blocked`; POST valida tamanho/formato/campos.
- **Chave administrativa:** `lib/supabase-admin.ts` é `server-only`, e os handlers só constroem o cliente privilegiado depois da checagem administrativa. O cliente de navegador usa apenas a chave publishable; `.env.local` não é rastreado e a regra `.env*` do `.gitignore` o ignora. O arquivo `.env.example` é a configuração de exemplo versionada. Nenhum valor secreto foi lido ou reproduzido neste relatório.
- **RPC de criação:** a função versionada não é `SECURITY DEFINER`, fixa `search_path` vazio, revoga a execução de papéis públicos/autenticados e concede ao `service_role`; a API atribui sempre papel `company_user`.
- **Bloqueio no painel:** as requisições para `/painel/**` consultam estado atual no banco, além de validar claims; o bloqueio não depende exclusivamente de um valor de status antigo no JWT.
- **Redirecionamento do callback:** `safeNextPath()` exige caminho iniciado por `/`, rejeita `//` e barras invertidas. Os caminhos enviados pela recuperação são internos.
- **Recuperação/definição de senha:** as páginas exigem usuário verificado e `updateUser({ password })` não recebe ID de alvo, limitando a alteração à sessão atual.
- **Escopo de tabelas:** no código atual, só há consultas aos recursos `profiles` e `companies`; módulos de negócio ainda são placeholders. Novas tabelas exigirão auditoria e políticas próprias antes de serem disponibilizadas.

Esses pontos demonstram o desenho implementado no repositório, não substituem verificação de configuração ou teste do banco real.

## E. Testes e verificações realizados

- Inspeção somente de leitura dos arquivos de cliente Supabase, `proxy.ts`, `lib/admin-auth.ts`, `lib/supabase-admin.ts`, páginas do painel, APIs administrativas, callback de autenticação, páginas de redefinição e migração versionada.
- Inventário de arquivos/migrações Supabase: uma migração SQL no repositório; não foram encontradas outras definições SQL locais.
- Verificação de `.gitignore`, rastreamento e histórico disponível: `.env.local` não é rastreado, está coberto pela regra `.env*`, e não há commit desse arquivo nas referências Git disponíveis. Nenhum conteúdo de ambiente foi exibido.
- `npm run typecheck`: passou.
- `npm run lint`: passou.
- `npm run build`: passou; build Next.js 16.4.3 gerou painel, APIs administrativas e páginas de autenticação.
- `git diff --check`: não apontou erros de whitespace; o Git apresentou avisos de conversão de LF/CRLF.
- Não foi executado teste automatizado de segurança: o `package.json` contém scripts de typecheck, lint e build, sem script de testes.

## F. Testes ainda necessários

**Não executados:** chamadas contra Supabase/PostgREST com usuários de duas empresas; tentativa de INSERT/UPDATE/DELETE e troca de `company_id`; bloqueio com sessão já aberta seguido de consultas REST diretas; chamadas de usuário empresarial às APIs/RPC administrativas; testes de administrador legítimo; análise do estado remoto de RLS e funções; verificação de tabelas e views no banco.

**Matriz manual recomendada, em projeto de teste:**

1. Com usuário da Empresa A e chave publishable, tentar SELECT de registros da Empresa B em cada tabela empresarial; resultado esperado: zero linhas/negação.
2. Tentar INSERT com `company_id` da Empresa B; UPDATE de linha da Empresa B; troca do próprio `company_id`; DELETE de linha da Empresa B. Resultado esperado: negação RLS.
3. Abrir sessão da Empresa A, bloquear a empresa como administrador e, sem renovar a sessão, repetir chamadas à API e ao banco. Confirmar bloqueio imediato de rotas e leituras e negação das escritas diretas.
4. Como usuário empresarial, chamar `GET/POST /api/admin/companies`, `PATCH /api/admin/companies/{id}` e RPC administrativo. Resultado esperado: 403/401 ou privilégio negado sem alteração de dados.
5. Como administrador autorizado, confirmar somente as operações previstas; não usar `service_role` como substituto de uma sessão comum nos testes RLS.
6. Fazer inventário SQL somente de leitura para `relrowsecurity`/`relforcerowsecurity`, `pg_policies`, grants das tabelas e definições/ACL das funções auxiliares; comparar com os resultados de chamadas autenticadas.

O usuário informa no contexto que alguns fluxos foram testados manualmente. Esses testes não foram repetidos nem há evidências de suas chamadas/RLS disponíveis nesta auditoria; por isso não foram contabilizados como testes realizados.

## G. Plano de correção/validação priorizado

1. **Prioridade máxima:** obter schema, estado de RLS e todas as políticas/grants remotos para `profiles` e `companies`; confirmar aplicação da migração e definições seguras das funções helper.
2. **Alta:** validar políticas de escrita com `USING` e `WITH CHECK` para cada operação e assegurar que verificam identidade, empresa proprietária e status atual. Tratar separadamente acesso administrativo autorizado.
3. **Alta:** executar matriz de duas empresas e bloqueio com sessão ativa usando contas de teste, PostgREST e APIs, sem usar chave secreta para simular usuário comum.
4. **Alta:** confirmar que perfil empresarial não pode alterar `profiles.role`, `company_id` ou executar funções administrativas diretamente.
5. **Antes de novos módulos:** definir e testar RLS para cada nova tabela/view/RPC empresarial antes da exposição pela API ou interface.
6. **Depois da validação:** registrar evidências de resultados e reavaliar a classificação. Nenhuma correção foi aplicada nesta auditoria, conforme o escopo somente de leitura.

## H. Veredito

**PARCIALMENTE VALIDADO.** A proteção administrativa e o bloqueio de navegação no painel estão sustentados pelo código local. As políticas SQL locais pretendem restringir leituras entre empresas e de empresas bloqueadas. Porém, as políticas de escrita, habilitação RLS, funções auxiliares, grants e estado real da migração não podem ser confirmados sem inspeção e testes no Supabase. Não se declara o sistema totalmente seguro nem se afirma que os cenários remotos passaram.

## Versão resumida — pontos de maior atenção

- **Isolamento de dados:** as guardas versionadas cobrem SELECT em `companies` e `profiles`; não há políticas de INSERT/UPDATE/DELETE nem schema completo no repositório. A proteção contra escrita cruzada e a configuração real do RLS permanecem sem comprovação.
- **Empresa bloqueada:** o proxy e o painel consultam o estado atual e devem negar `/painel/**` mesmo com sessão aberta; guardas SELECT também verificam status. A sessão Auth não é revogada, APIs empresariais ainda não existem e a negação de escrita direta depende de políticas remotas não inspecionadas.
- **Privilégios administrativos:** as APIs existentes verificam `getUser()` e papel administrativo no servidor antes de usar chave privilegiada; a RPC local é concedida apenas a `service_role`. Falta comprovar que políticas/grants remotos impedem alteração direta de `role` e `company_id` por usuário empresarial.
- **Resultado:** typecheck, lint e build passaram, mas não são testes de segurança. Sem consulta/teste remoto das políticas e funções, o veredito é **PARCIALMENTE VALIDADO**.

# Adendo — auditoria estática dos caminhos de escrita em companies e profiles

**Data e hora:** 16/11/2026 às 11:42 (America/Fortaleza)
**Escopo:** análise somente de leitura do código local para localizar operações que possam inserir, atualizar ou excluir dados em `public.companies` e `public.profiles`, revisar autorização dos caminhos encontrados e separar evidência local do que depende do Supabase remoto.

## 1. Estado da solicitação

Esta etapa específica ainda não constava no relatório. A análise abaixo foi feita sem conexão ou consulta ao Supabase. O contexto remoto descrito pelo usuário foi tratado como informação fornecida, não como resultado verificado nesta execução.

Foi feita alteração somente neste arquivo de relatório, conforme solicitado. Nenhum arquivo de código, migration ou dado remoto foi alterado.

## 2. Inventário de caminhos de escrita encontrados

### 2.1 Criação de empresa e perfil pelo endpoint administrativo

- `app/api/admin/companies/route.ts:30-40` — o handler `POST` chama `getAdminAuthorization()` antes de processar a solicitação e rejeita origem não confiável. A validação é feita no servidor.
- `app/api/admin/companies/route.ts:103-125` — depois dessas verificações, cria cliente privilegiado, envia convite pelo Supabase Auth e chama a RPC `admin_create_company_for_user` com nome, nome completo e ID retornado pelo convite.
- `supabase/migrations/20261030000100_admin_company_management.sql:44-59,70-89` — a RPC é `SECURITY INVOKER`, fixa `search_path` vazio, exige `auth.role() = service_role` e insere uma linha em `public.companies` e outra em `public.profiles`. O perfil criado recebe `role = 'company_user'` e `company_id` da empresa recém-criada.
- `supabase/migrations/20261030000100_admin_company_management.sql:95-98` — a migration revoga execução de `PUBLIC`, `anon` e `authenticated` e concede `EXECUTE` a `service_role`.
- `app/api/admin/companies/route.ts:135-188` — após falha no RPC, o handler consulta profile e company para detectar se a transação foi concluída. Se não encontra profile, chama `admin.auth.admin.deleteUser` para remover o usuário Auth recém-convidado. Essa chamada altera o registro de usuário no Supabase Auth; não é um `DELETE` explícito em `public.profiles` ou `public.companies`. Efeitos indiretos por foreign keys ou triggers dependem do estado remoto e não foram verificados.

**Classificação:** **CONFIRMADO NO CÓDIGO** — há criação indireta de registros nas duas tabelas por RPC, acessível pelo endpoint depois de autenticação e autorização administrativa no servidor. **DEPENDE DA CONFIGURAÇÃO REMOTA DO SUPABASE** — a proteção efetiva da RPC depende de a definição e os privilégios implantados corresponderem à migration; a migration ledger indicada no contexto não foi encontrada na consulta remota anterior relatada pelo usuário.

### 2.2 Alteração do status de uma empresa

- `app/api/admin/companies/[id]/route.ts:10-22` — o handler `PATCH` exige autorização administrativa antes de continuar.
- `app/api/admin/companies/[id]/route.ts:24-53` — valida origem, UUID e status permitido (`active` ou `blocked`).
- `app/api/admin/companies/[id]/route.ts:55-62` — só então instancia o cliente administrativo e executa `.update()` em `companies`, filtrado pelo ID informado.

**Classificação:** **CONFIRMADO NO CÓDIGO** — existe caminho de update em `companies`, protegido por verificação server-side de usuário e perfil administrativo. O cliente privilegiado não é criado antes da autorização neste handler.

### 2.3 Alterações em profiles e exclusões diretas

- A busca estática por operações `.insert()`, `.update()`, `.upsert()`, `.delete()` e chamadas RPC no código de `app`, `lib` e `proxy.ts` encontrou o update administrativo de `companies` acima e a RPC de criação. Não encontrou chamada TypeScript que faça escrita direta em `profiles`, nem exclusão direta em `companies` ou `profiles`.
- A única escrita em `profiles` encontrada no código versionado é o `INSERT` dentro da RPC descrita acima (`supabase/migrations/20261030000100_admin_company_management.sql:74-89`).
- `app/api/admin/companies/route.ts:137-158` apenas lê `profiles` e `companies` durante a verificação compensatória.
- `app/painel/page.tsx:26,43`, `app/painel/empresas/page.tsx:15`, `proxy.ts:65-80` e `lib/admin-auth.ts:22-26` contêm leituras, não escritas, dessas tabelas.
- A busca por Server Actions não encontrou diretivas `'use server'` no escopo pesquisado (`app`, `lib`, `proxy.ts`). As rotas de API encontradas são `app/api/admin/companies/route.ts` e `app/api/admin/companies/[id]/route.ts`.

**Classificação:** **NÃO ENCONTRADO NO CÓDIGO ANALISADO** — não foi localizado caminho de usuário comum para alterar `profiles.role` ou `profiles.company_id`, nem para excluir diretamente empresas ou perfis. Isso não exclui triggers, funções ou objetos remotos não presentes no repositório.

## 3. Identidade, autorização e risco de elevação de privilégio

- `lib/admin-auth.ts:11-20` valida a sessão com `supabase.auth.getUser()` no servidor.
- `lib/admin-auth.ts:22-35` busca o profile correspondente ao ID autenticado e só autoriza quando `role === 'rumofalcao_admin'` e `company_id === null`. Erro ou ausência de profile resulta em negação.
- Os dois handlers que usam o cliente privilegiado chamam essa autorização primeiro: `app/api/admin/companies/route.ts:30-40,103-105` e `app/api/admin/companies/[id]/route.ts:10-12,55-59`.
- A RPC local recebe `p_user_id`, mas limita a chamada a `service_role`; não há execução concedida a `authenticated` na migration (`supabase/migrations/20261030000100_admin_company_management.sql:57-59,95-98`). O endpoint obtém o ID do resultado do convite, e não de um campo livre do cliente (`app/api/admin/companies/route.ts:105-124`).

**Classificação:** **CONFIRMADO NO CÓDIGO** — os fluxos de escrita identificados são expostos por rotas administrativas e verificam papel no servidor; a RPC versionada restringe sua execução a `service_role`. **NÃO ENCONTRADO NO CÓDIGO ANALISADO** — não foi achado caminho comum que aceite do navegador alteração de `role` ou `company_id`. **PRECISA DE TESTE** — confirmar que chamadas diretas autenticadas e tentativas de alterar os próprios campos são efetivamente negadas no banco remoto.

## 4. Bloqueio de empresa com sessão aberta

- `proxy.ts:50-51` limita a checagem de autorização de página às rotas `/painel/**`; o proxy não faz ali uma checagem de status para toda rota de API.
- `proxy.ts:61-89` valida claims, lê profile e, para `company_user`, lê o status atual da empresa. Se a leitura falhar, a empresa não existir ou o status não for `active`, redireciona para `/sem-permissao`. Isso deve bloquear a navegação do painel em uma sessão cuja autenticação ainda seja válida, desde que essas consultas RLS funcionem como esperado.
- As rotas administrativas têm sua própria autorização (`lib/admin-auth.ts:11-35`), que só permite o administrador global. Não foram encontradas outras APIs de negócio no inventário de rotas local.
- A migration contém guardas **somente de SELECT**: `companies_active_status_guard` (`supabase/migrations/20261030000100_admin_company_management.sql:5-16`) e `profiles_active_company_guard` (`:18-41`). Elas pretendem impedir leitura de profile/empresa por empresa bloqueada, se a migration estiver implantada e as funções auxiliares fizerem o que o contexto informado descreve.
- O bloqueio de empresa não revoga a sessão do Supabase Auth. Também não se pode concluir, apenas com guardas SELECT, que escritas por outros caminhos ou futuras APIs sejam recusadas.

**Classificação:** **CONFIRMADO NO CÓDIGO** — o acesso às páginas `/painel/**` verifica o estado atual da empresa no servidor. **DEPENDE DA CONFIGURAÇÃO REMOTA DO SUPABASE** — as guardas RLS de leitura só produzem esse efeito no banco se estiverem implantadas e corretas. **NÃO ENCONTRADO NO CÓDIGO ANALISADO** — APIs empresariais adicionais ou revogação de sessão por bloqueio não foram encontradas. **PRECISA DE TESTE** — repetir chamadas com sessão aberta após bloquear a empresa, tanto para painel como para API e acesso direto ao banco.

## 5. Uso e exposição de chave privilegiada

- `lib/supabase-admin.ts:1` importa `server-only`; `:5-21` lê `SUPABASE_SECRET_KEY` no servidor e constrói cliente sem persistência de sessão.
- As referências encontradas a `createAdminClient()` estão nos dois handlers administrativos e são executadas depois da autorização: `app/api/admin/companies/route.ts:103-105` e `app/api/admin/companies/[id]/route.ts:55-57`.
- `proxy.ts:19-26` usa a chave publishable pública, não a chave secreta.
- A busca estática não encontrou importação do módulo administrativo por componente cliente nem uso de `NEXT_PUBLIC_SUPABASE_SECRET_KEY`.

**Classificação:** **CONFIRMADO NO CÓDIGO** — a chave privilegiada é lida por módulo marcado `server-only` e os usos encontrados estão nas rotas server-side autorizadas. **NÃO ENCONTRADO NO CÓDIGO ANALISADO** — não foi localizada referência que envie a chave ao navegador. **PRECISA DE TESTE** — uma inspeção do bundle de produção e dos artefatos implantados pode confirmar que nenhum segredo foi incorporado por configuração externa; nenhum valor de segredo foi lido nesta auditoria.

## 6. Necessidade de políticas RLS de escrita

O contexto remoto fornecido informa grants `SELECT` para `authenticated` nas duas tabelas e políticas existentes apenas para `SELECT`. A migration local também cria somente políticas `SELECT`; ela não cria políticas de escrita para empresas ou perfis.

- Para `authenticated` comum, INSERT/UPDATE/DELETE diretos precisam continuar negados por grants efetivos e RLS. A informação fornecida de que não apareceram grants explícitos de escrita é um indício, mas não comprova privilégios efetivos herdados de `PUBLIC`, grants por coluna, ownership, funções `SECURITY DEFINER` ou outros mecanismos remotos.
- O fluxo intencional de cadastro cria empresa e profile pela RPC privilegiada. Portanto, não se deve adicionar políticas amplas de escrita para `authenticated` sem requisito funcional e revisão do modelo de autorização.
- A atualização de status usa `service_role` via API após autorização administrativa; RLS não protege operações feitas por uma chave que ignora RLS. A segurança desse caminho depende do controle server-side da rota e da proteção da chave.
- Outras tabelas empresariais e futuras funcionalidades de escrita não podem ser avaliadas a partir desta migration isolada. Cada tabela exposta precisa de grants e políticas adequados ao seu conjunto real de operações.

**Classificação:** **DEPENDE DA CONFIGURAÇÃO REMOTA DO SUPABASE** — confirmar grants efetivos e ausência de funções/triggers remotos que ofereçam escrita adicional. **CONFIRMADO NO CÓDIGO** — não há política de escrita criada pela migration analisada; as escritas implementadas passam pela rota/RPC administrativas identificadas. A existência de RLS, isoladamente, não demonstra isolamento seguro.

## 7. Testes somente de leitura recomendados para a próxima etapa

Executar em ambiente controlado com duas empresas e contas de teste, sem usar `service_role` para representar usuário comum:

1. Com sessão `company_user` da Empresa A, consultar via API autenticada e PostgREST cada tabela empresarial relevante, incluindo registros da Empresa B; verificar que não são retornados.
2. Tentar, em transação de teste descartável ou ambiente dedicado, INSERT com `company_id` da Empresa B, UPDATE de registro alheio, tentativa de mudar o próprio `profiles.company_id`/`role` e DELETE. Registrar erros e confirmar que nenhum dado mudou. Se a auditoria exigir proibição absoluta de escrita, não executar esses ensaios no banco de produção; usar inspeção de privilégios e ambiente de teste.
3. Como usuário comum, chamar diretamente `POST /api/admin/companies`, `PATCH /api/admin/companies/{id}` e a RPC `admin_create_company_for_user`; esperar negação e verificar que não houve efeito.
4. Manter sessão de Empresa A aberta, bloquear a empresa como administrador e testar novamente `/painel/**`, APIs existentes e consultas diretas. Distinguir redirecionamento de interface, resposta da API e negação RLS; a sessão Auth pode continuar válida.
5. Inspecionar no SQL Editor, somente leitura, grants efetivos, RLS/FORCE RLS, políticas, privilégios de execução de funções, triggers, views e migrations aplicadas. Comparar resultado remoto com a migration versionada, sem assumir que são iguais.
6. Revisar o bundle de produção e configurações de deploy para garantir que `SUPABASE_SECRET_KEY` não aparece em código ou artefatos enviados ao cliente, sem imprimir o valor da variável.

**Classificação:** **PRECISA DE TESTE** — nenhum desses testes foi executado nesta etapa. Esta análise é estática e não comprova o comportamento do banco remoto.

## 8. Limitações e conclusão

O repositório versiona apenas a migration `supabase/migrations/20261030000100_admin_company_management.sql`; ela não representa necessariamente o schema completo nem o estado remoto. O usuário informou que a tabela de histórico `supabase_migrations.schema_migrations` não foi encontrada em consulta anterior. Não foram consultados o SQL Editor, catálogo remoto, logs, bundle implantado ou valores de configuração.

**Conclusão — PARCIALMENTE VALIDADO.** Foram localizados e revisados os caminhos locais de escrita em `companies` e `profiles`: criação via RPC privilegiada acionada por endpoint administrativo e atualização de status de `companies` por endpoint administrativo. Não foi encontrado caminho comum para alterar `role`/`company_id`, nem exclusão direta dessas tabelas no código analisado. A autorização server-side e a proteção de chave têm evidência estática no código. O estado efetivo de grants, políticas, triggers, funções e comportamento após bloqueio ainda depende do Supabase remoto e de testes controlados. Não se declara a aplicação segura somente com base nesta revisão.

## Versão resumida

A escrita local identificada em `companies` e `profiles` ocorre na RPC `admin_create_company_for_user`, chamada pelo POST administrativo após verificar usuário e papel no servidor. O status de empresa é atualizado por PATCH igualmente protegido. Não foi encontrada escrita de perfil por usuário comum nem exclusão direta dessas tabelas. A chave `SUPABASE_SECRET_KEY` fica em módulo `server-only` e só é usada nos handlers server-side encontrados. O proxy bloqueia `/painel/**` quando a empresa está bloqueada, mas não revoga a sessão Auth; o bloqueio de outras operações depende de RLS e de não existirem caminhos remotos adicionais. Grants efetivos, triggers e comportamento real ainda precisam de inspeção/teste no Supabase. Auditoria estática; nenhuma alteração de código ou banco foi feita.


# Adendo — diagnóstico técnico geral do projeto Topázio

**Data e hora:** 28/12/2026 às 18:09 (America/Fortaleza)
**Escopo:** diagnóstico estático e somente de leitura do código e da configuração versionados disponíveis no checkout local. Não houve conexão com Supabase, GitHub ou Vercel, nem execução de testes ou comandos de alteração.

## 1. Resumo executivo

O checkout contém uma aplicação Next.js com autenticação Supabase, fluxo de recuperação de senha, proteção server-side das páginas do painel e uma área administrativa inicial para listar, cadastrar, bloquear e reativar empresas. A criação de empresa e profile é delegada a uma RPC SQL e o status é alterado por endpoint administrativo.

O painel empresarial ainda é uma base de acesso e apresentação. Produtos, pedidos, financeiro, relatórios e atividades são mostrados como módulos futuros; não há rotas desses módulos no inventário local. Não foram encontradas páginas/componentes próprios de estoque ou configurações empresariais. O PWA tem manifest, ícones e metadata, mas não foi encontrada implementação de service worker ou estratégia offline.

A migration local não é o schema completo. Ela referencia tabelas e duas funções auxiliares preexistentes, acrescenta guardas RLS de leitura e define a RPC de cadastro. Estado remoto, constraints, índices, triggers, políticas anteriores e dados reais não foram consultados nesta etapa. O relatório não considera a presença de RLS prova suficiente de isolamento.

## 2. Tecnologias e dependências

Fonte principal: `package.json` e `package-lock.json`.

- Next.js App Router: declaração `^16.5.3` (`package.json:13`); a README descreve Next.js 16 (`README.md:7`).
- React e React DOM: `^19.3.0` (`package.json:14-15`).
- TypeScript: `^5.9.3` (`package.json:25`).
- Supabase: `@supabase/ssr ^0.12.7` e `@supabase/supabase-js ^2.118.0` (`package.json:11-12`).
- Estilo: Tailwind CSS 4 via `@tailwindcss/postcss` e import em `app/globals.css:1`, além de CSS próprio e estilos inline. Não foi encontrado framework visual de componentes.
- Ferramentas: ESLint 9 com presets do Next (`eslint.config.mjs:1-7`), npm lockfile e TypeScript strict (`tsconfig.json:1-30`).
- Não foram encontradas dependências dedicadas de formulários, validação de schema, ícones, gráficos, tabelas, toast ou estado global. O formulário usa validação HTML e estado React; a tabela administrativa é HTML.
- Node.js: a README requer `20.9 ou superior` (`README.md:11-12`). `package.json` não define `engines`; a versão efetivamente instalada/ativa do Node não pôde ser confirmada nesta análise.
- Scripts declarados: `dev`, `build`, `start`, `lint` e `typecheck`; não existe script `test` em `package.json:5-10`.

## 3. Estrutura do projeto

Inventário local relevante, sem `node_modules`:

```text
app/
  api/admin/companies/route.ts
  api/admin/companies/[id]/route.ts
  auth/callback/route.ts
  definir-senha/page.tsx
  definir-senha/set-password-form.tsx
  redefinir-senha/page.tsx
  painel/page.tsx
  painel/empresas/page.tsx
  painel/empresas/companies-manager.tsx
  page.tsx
  login-form.tsx
  sem-permissao/page.tsx
  teste-login/page.tsx
  teste-conexao/page.tsx
  layout.tsx
  globals.css
  manifest.ts
lib/
  admin-auth.ts
  supabase-admin.ts
  supabase-client.ts
  supabase-server.ts
  supabase.ts
public/icons/
supabase/migrations/20261030000100_admin_company_management.sql
docs/admin-company-testing.md
README.md
```

Não foram encontrados diretórios próprios de `hooks`, `contexts`, `providers`, `services`, tipos compartilhados gerados pelo Supabase ou componentes gerais. Os componentes principais estão próximos às rotas; `CompaniesManager` é o componente cliente específico da administração de empresas. Não há sidebar ou layout independente para os módulos comerciais no inventário atual.

## 4. Autenticação e recuperação de senha

- Login: `app/login-form.tsx:9-18,68-88` alterna entre login e recuperação; no login chama `signInWithPassword`, e em sucesso navega para `/painel`. Mensagens de falha são genéricas; o código do erro de autenticação é registrado sem senha ou token (`:80-88`).
- Recuperação: `app/login-form.tsx:27-67` valida a origem configurada para HTTPS ou localhost e chama `resetPasswordForEmail` com retorno local pelo callback. A mensagem de sucesso é genérica (`:59-66`).
- Callback: `app/auth/callback/route.ts:4-9` restringe `next` a caminho local iniciado por `/`, rejeitando `//` e barras invertidas. `:11-51` processa PKCE `code` com `exchangeCodeForSession`, ou `token_hash` dos tipos `invite` e `recovery` com `verifyOtp`; falhas redirecionam com mensagem genérica. Logs registram categorias/códigos e status, não os valores de código/token.
- Sessão: `lib/supabase-client.ts:1-11` cria cliente de navegador com `createBrowserClient`; `lib/supabase-server.ts:1-28` cria cliente SSR com cookies do Next. `proxy.ts:26-45` também atualiza cookies durante verificação de claims.
- Definição de senha: `app/definir-senha/page.tsx:8-18` e `app/redefinir-senha/page.tsx:7-17` validam sessão no servidor com `getUser`. O formulário compartilhado (`app/definir-senha/set-password-form.tsx:20-42`) valida sessão novamente e chama `updateUser({ password })`, sem receber ID de outra conta. Há confirmação de senha e mínimo HTML de 12 caracteres (`:22-24,48-69`).
- Logout: não foi encontrado fluxo de logout na interface normal nem chamada de logout em `app`/`lib`, exceto na página diagnóstica `app/teste-login/page.tsx:42`. **NÃO ENCONTRADO NO CÓDIGO ANALISADO:** ação de logout disponível ao usuário.
- Links redirecionam para as telas de definir/redefinir senha; destinos e configuração dos templates do Supabase dependem do ambiente remoto. Não foi testado e-mail ou autenticação remota.
- Não há fluxo administrativo separado para recuperação de senha: o login genérico expõe recuperação por e-mail para contas elegíveis; política operacional específica para administradores é uma decisão pendente.

## 5. Perfis, permissões e rotas protegidas

Os perfis usados no código são `rumofalcao_admin` e `company_user`.

- `lib/admin-auth.ts:11-37` usa `auth.getUser()` no servidor, consulta o profile daquele usuário e só autoriza perfil `rumofalcao_admin` sem `company_id`. Falha de sessão retorna 401; demais casos negam com 403.
- `proxy.ts:47-92` verifica claims e protege `/painel` e seus descendentes. Para usuário empresarial consulta perfil e status atual da empresa; role inválido, empresa bloqueada ou erro de leitura resulta em redirecionamento para `/sem-permissao`. Para sessão ausente, redireciona a `/` (`:50-89`).
- `app/painel/page.tsx:13-61` repete verificações de usuário, profile, vínculo e status ativo. A página administrativa e APIs também verificam autorização no servidor (`app/painel/empresas/page.tsx:8-12`; `lib/admin-auth.ts:11-35`; rotas API listadas na seção 11).
- `app/sem-permissao/page.tsx:3-10` é uma página estática de apresentação e contém texto dizendo que aquela tela, sozinha, não faz verificação. A proteção efetiva está nos guards que redirecionam para ela; não se deve tratar essa tela como mecanismo de autorização.
- **CONFIRMADO NO CÓDIGO:** verificações server-side existem para o painel e os fluxos administrativos identificados. **DEPENDE DA CONFIGURAÇÃO REMOTA DO SUPABASE:** a leitura de perfis/empresas e RLS precisam estar corretamente configurados para que a decisão use dados confiáveis. Não há teste remoto nesta análise.

## 6. Banco de dados e Supabase

Arquivos: `supabase/migrations/20261030000100_admin_company_management.sql`, `lib/supabase*.ts`, consultas listadas nas rotas/páginas. Apenas uma migration SQL aparece no inventário local.

O código e a migration referenciam:

- `public.companies`: `id`, `name`, `status`, `created_at`, `updated_at` (migration `:70-72`; consultas em `app/api/admin/companies/route.ts:19-21` e `[id]/route.ts:58-62`).
- `public.profiles`: `id`, `company_id`, `full_name`, `role`, `created_at`, `updated_at` (migration `:74-89`; leituras em `lib/admin-auth.ts:22-26` e `app/painel/page.tsx:25-29`).
- A assinatura da RPC usa UUID para o ID do usuário e retorna UUID (`:44-52`). Isso não substitui a definição integral de tipos e constraints das tabelas.
- A migration cria `admin_create_company_for_user` (`:44-93`), chama `public.is_rumofalcao_admin()` e `public.current_user_company_id()` nas guardas (`:11-14,24-39`), mas não define essas duas funções auxiliares. Não há definição local de triggers, índices, chaves estrangeiras, constraints completas ou schema base.
- `companies_active_status_guard` e `profiles_active_company_guard` são políticas `AS RESTRICTIVE FOR SELECT` para `authenticated` (`:5-41`). A RPC é `SECURITY INVOKER`, exige `auth.role() = service_role`, insere empresa e perfil em transação e limita `EXECUTE` a `service_role` (`:44-98`).
- A rota diagnóstica `app/teste-conexao/page.tsx:3-7` tenta ler `teste_conexao`; isso é apenas referência no código e não comprova que a tabela exista.

Em etapa anterior, o usuário informou resultados remotos de RLS, grants e funções para `companies`/`profiles`; esses resultados estão registrados nos adendos anteriores de `relatorio.md`, mas não foram reconsultados nem validados aqui. A migration local não permite inferir o schema remoto inteiro.

## 7. Isolamento e segurança dos dados

- As páginas do painel usam sessão SSR e consultas com chave publishable (`lib/supabase-server.ts:4-28`, `proxy.ts:19-26`). As consultas de negócio atuais são poucas e limitadas a profile/empresa; não existe ainda módulo comercial com dados de produto/pedido para auditar.
- As políticas da migration protegem leituras relacionadas a empresas bloqueadas, mas não definem políticas de escrita para tabelas comerciais. O código administrativo usa `service_role` via API; esse papel ignora RLS e por isso a proteção depende da autorização server-side e do isolamento da chave.
- `lib/supabase-admin.ts:1-21` importa `server-only`, lê `SUPABASE_SECRET_KEY` apenas no servidor e desabilita persistência de sessão. `createAdminClient` é usado nas rotas administrativas encontradas depois da checagem do servidor (`app/api/admin/companies/route.ts:103-105`; `[id]/route.ts:55-57`). Não foi localizado uso da chave secreta em variável `NEXT_PUBLIC_*` nem importação do cliente administrativo por componente cliente.
- `.env.example` contém nomes de configuração vazios e URL local; `.gitignore:1-5` ignora `.env*`, exceto `.env.example`. Os valores de `.env.local` não foram lidos nem reproduzidos.
- A análise estática não confirma o bundle de produção, o ambiente de deploy, grants efetivos, triggers remotos ou ausência de caminhos externos. **PRECISA DE TESTE/INSPEÇÃO REMOTA:** isolamento entre duas empresas, acesso direto via PostgREST, escritas indevidas, bloqueio com sessão ativa e validação do bundle sem imprimir segredos.

## 8. Painel administrativo

- Página `app/painel/empresas/page.tsx:8-47`: verifica autorização, consulta empresas e mostra erro quando a lista não pode ser carregada.
- `app/painel/empresas/companies-manager.tsx:16-31,177-242`: formulário de cadastro, busca local na lista recebida, tabela com status e ação bloquear/reativar. A busca é apenas filtro em memória; não há paginação.
- Cadastro envia POST para `/api/admin/companies` (`companies-manager.tsx:33-63`); o endpoint autentica e autoriza, valida origem e campos, convida por e-mail e chama RPC (`app/api/admin/companies/route.ts:30-126`).
- Alteração de status usa PATCH (`companies-manager.tsx:65-97`) e o servidor aceita apenas `active`/`blocked` depois de autorização e validações (`app/api/admin/companies/[id]/route.ts:10-62`).
- A UI implementa estados busy, erro, sucesso, confirmação antes de bloquear/reativar. O endpoint fornece os dados reais consultados ao Supabase quando a configuração remota está disponível; isso não foi testado nesta auditoria.
- **Não encontrado:** edição de nome, remoção de empresa, gestão de múltiplos usuários por empresa, paginação ou histórico/auditoria de mudanças.

## 9. Painel empresarial

`app/painel/page.tsx:13-61` autentica e identifica empresa pelo profile; para usuário empresarial valida `company_id` e status ativo, para administrador valida role e ausência de empresa. Exibe nome do usuário, empresa ou administração e um link administrativo quando a role é de administrador (`:90-114`).

Os cartões em `app/painel/page.tsx:5-11,124-139` são rótulos de módulos planejados com “Disponível em etapa futura”. Não há sidebar, tabela de dados de empresa, configurações ou telas comerciais completas. O layout geral é simples e reutiliza classes globais.

## 10. Situação dos módulos

| Módulo | Página/componente encontrado | Integração e estado observado | Classificação |
|---|---|---|---|
| Início | `/painel`, `app/painel/page.tsx` | Lê sessão, profile e empresa; apresenta identificação e cartões futuros | Parcial: início autenticado, sem indicadores operacionais |
| Produtos | Nenhuma rota ou componente próprio | Sem tabela/consulta de produto no código analisado | Planejado, não implementado |
| Pedidos | Nenhuma rota ou componente próprio | Sem integração encontrada | Planejado, não implementado |
| Financeiro | Nenhuma rota ou componente próprio | Sem integração encontrada | Planejado, não implementado |
| Relatórios | Nenhuma rota ou componente próprio | Apenas cartão do painel | Planejado, não implementado |
| Atividades | Nenhuma rota ou componente próprio | Apenas cartão do painel | Planejado, não implementado |
| Configurações | Nenhuma rota empresarial própria | Sem funcionalidade encontrada | Não encontrado no código analisado |
| Controle de estoque | Nenhuma rota ou componente próprio | Sem tabela/consulta de estoque encontrada | Não implementado; opção funcional pendente |

Um cartão ou nome na lista do painel não equivale a módulo funcional. O banco remoto pode conter objetos que não estão versionados; não se presume sua existência.

## 11. Integração Supabase, APIs e lógica server-side

Clientes:

- `lib/supabase-client.ts:1-11`: navegador, chave publishable, `createBrowserClient`.
- `lib/supabase-server.ts:1-28`: cliente SSR com cookies do Next.
- `lib/supabase-admin.ts:1-21`: cliente privilegiado server-only.
- `lib/supabase.ts:1-13`: cliente simples `supabase-js` com chave publishable, usado pela página diagnóstica `teste-conexao`; não foi encontrada outra referência.

Rotas API locais:

| Rota e método | Finalidade, validações e acesso |
|---|---|
| `GET /api/admin/companies` — `app/api/admin/companies/route.ts:9-28` | Exige `getAdminAuthorization`; consulta e retorna lista de empresas ordenada por nome; responde erro genérico em falha de leitura. |
| `POST /api/admin/companies` — `app/api/admin/companies/route.ts:30-189` | Exige autorização e origem confiável; valida tamanho, JSON, nome da empresa/responsável/e-mail e URL; chama convite Auth e RPC de criação. Se necessário, faz consulta de confirmação e limpeza compensatória do usuário Auth. Não é operação silenciosa: falhas retornam mensagens e status HTTP. |
| `PATCH /api/admin/companies/[id]` — `app/api/admin/companies/[id]/route.ts:10-75` | Exige autorização e origem confiável; valida UUID e status; atualiza status e timestamp da empresa via cliente administrativo; trata erro e ausência de registro. |

`app/auth/callback/route.ts:11-51` também é uma rota HTTP GET, de callback de autenticação, não uma API de dados. Não foram encontradas outras rotas API ou Server Actions no inventário. `app/teste-login` é página diagnóstica que autentica e depois encerra sua sessão de teste (`app/teste-login/page.tsx:20-42`); `app/teste-conexao` faz consulta de leitura a tabela de teste (`app/teste-conexao/page.tsx:3-7`). O proxy retorna 404 para essas duas páginas em produção (`proxy.ts:7-13`).

## 12. Interface e padrões visuais

`app/globals.css:1-32` importa Tailwind e define cores por variáveis CSS, fonte Arial/Helvetica, container responsivo, topbar, marca, eyebrow, card, botões, campos e notice. Páginas usam esses nomes de classe junto com bastante estilo inline. A administração usa tabela HTML com rolagem horizontal (`companies-manager.tsx:177-242`). Não foram encontradas bibliotecas de ícones, modal ou toast; a confirmação de status usa `window.confirm` (`:65-70`).

Para manter consistência nos módulos futuros, os padrões existentes a reconhecer são fundo claro, verde de destaque, cards, campos rotulados, mensagens de erro/sucesso e container fluido. Não existe biblioteca de componentes formal nem sistema tipográfico além do CSS atual.

## 13. PWA

- Manifest gerado por `app/manifest.ts:4-35`, com nome, escopo `/`, `display: standalone`, cores e três ícones.
- Ícones existentes: `public/icons/icon-192.png`, `icon-512.png` e `icon-maskable-512.png`.
- Metadata Apple e viewport/theme color em `app/layout.tsx:5-23`.
- Não foi encontrada dependência PWA, service worker, registro de worker, estratégia offline/cache, sincronização em segundo plano ou telas de instalação. A configuração Next está vazia em `next.config.ts:1-5`.
- Estado: suporte básico de metadata/manifest presente; PWA operacional completo não confirmado e desenvolvimento consta como adiado na documentação (`README.md:41-45`).

## 14. Git, GitHub e Vercel

Na leitura local, branch atual reportada como `main`, HEAD `3e7e958` (2026-12-27, mensagem `1.19`) e `git status --porcelain` sem alterações reportadas no momento da inspeção. `git remote -v` não apresentou remoto configurado no checkout inspecionado. O `.gitignore` exclui `.env*`, mantendo `.env.example`.

`package.json` contém scripts de build, lint e typecheck, e `next.config.ts` não apresenta configuração de deploy. Não foram encontrados arquivos locais de configuração Vercel ou GitHub no inventário. Não foi acessado GitHub/Vercel, não foi feito deploy e não há evidência sobre o estado da produção.

## 15. Testes e qualidade

- Não foram encontrados arquivos de testes automatizados, configuração de Jest/Vitest/Playwright ou script `test` no inventário e `package.json`.
- Existem páginas diagnósticas temporárias `/teste-login` e `/teste-conexao`; não são suíte automatizada e retornam 404 em produção via proxy.
- Há roteiro manual de administração e autenticação em `docs/admin-company-testing.md`, incluindo cenários de acesso, bloqueio, chave e links de convite/recuperação. O documento descreve testes a executar; não prova que tenham sido executados.
- TypeScript está em modo `strict` (`tsconfig.json:1-30`) e ESLint usa presets Next (`eslint.config.mjs:1-7`).
- Não executei `typecheck`, `lint`, `build` ou testes nesta análise. Portanto, não há resultado novo de validação dinâmica.
- A tela `/sem-permissao` afirma que ela própria não verifica permissões, embora os guards de rota façam as verificações antes do redirecionamento; esse texto pode causar confusão de entendimento, mas não foi alterado.

## 16. Desempenho e escalabilidade

O principal ponto visível é a lista administrativa: a página consulta todas as empresas (`app/painel/empresas/page.tsx:14-19`) e o navegador filtra o conjunto com `useMemo` (`companies-manager.tsx:27-31`). Não há paginação ou busca no servidor. Isso pode aumentar transferência e renderização conforme o número de empresas crescer.

O painel inicial faz leituras pequenas de profile e uma empresa (`app/painel/page.tsx:25-49`). Os módulos comerciais ainda não existem; por isso não há consultas de pedidos/produtos cuja carga ou índices possam ser avaliados. Índices, planos de execução, constraints e volume são informações do banco remoto e não foram verificados. Reutilização atual é limitada aos clientes Supabase e ao formulário compartilhado de senha.

## 17. Pontos de atenção para o módulo Produtos

Nada foi implementado nesta seção; são critérios de planejamento derivados do desenho atual.

- Reutilizar as rotas protegidas do painel, `lib/supabase-server.ts` para leituras server-side, cliente browser apenas quando necessário e as classes de interface existentes. As verificações do servidor e RLS devem proteger operações, não apenas filtros na tela.
- Projetar cada produto e categoria com vínculo obrigatório à empresa no banco; usar a identidade autenticada para derivar ou validar esse vínculo, e políticas que confiram tanto leitura quanto `WITH CHECK` de escrita. A empresa não deve poder enviar livremente outro `company_id` como se isso fosse autorização.
- Códigos de produto devem ter unicidade no escopo da empresa (por exemplo, chave/constraint composta empresa + código no desenho futuro), não apenas validação JavaScript. A definição real exige revisar schema e regras funcionais antes de migration.
- Categorias também devem ter escopo empresarial e validação para impedir associação de produto a categoria de outra empresa.
- Para preservar histórico de pedidos, planejar itens de pedido que mantenham descrição/código/preço relevantes no momento da venda e regras de exclusão que não apaguem histórico. O modelo ainda precisa ser decidido e não existe no código atual.
- Incluir paginação e busca server-side se o volume puder crescer; criar testes com duas empresas para leitura e escrita; manter o escopo isolado em rotas, consultas, constraints e RLS.
- Evitar alterar os caminhos atuais de login, callback, proxy e administração sem testes de regressão. Os módulos comerciais devem ser rotas/componentes próprios, sem reaproveitar cliente privilegiado do administrador.

## 18. Pendências e decisões futuras

**Pendências técnicas visíveis ou não comprovadas:**

- Verificar banco remoto completo: schema, grants, RLS/FORCE RLS, todas as políticas, funções, triggers, views, constraints, índices e migrations aplicadas. A única migration local não cobre tudo.
- Executar testes de isolamento entre empresas e de empresa bloqueada com sessões existentes, incluindo acesso direto via API/PostgREST.
- Testar fluxos de login, convite e recuperação em conta autorizada no Supabase real; verificar templates e URLs permitidas. Nenhum e-mail foi enviado nesta auditoria.
- Definir e validar logout na interface comum; o logout localizado é apenas da página diagnóstica.
- Avaliar paginação da lista administrativa conforme volume.
- Implementar os módulos planejados, começando por Produtos conforme solicitação do projeto, com schema/RLS e testes próprios.
- Decidir se as páginas diagnósticas permanecem no desenvolvimento ou são removidas em uma etapa autorizada; o proxy já as oculta em produção.

**Decisões funcionais adiadas ou não encontradas:**

- Limite de dispositivos simultâneos por conta e política de sessões simultâneas.
- Recuperação de senha com orientação específica para contas administrativas; o fluxo genérico de recuperação já existe no código.
- Controle de estoque opcional.
- Desenvolvimento completo de PWA.
- Manual de instruções em PDF.
- Modelo de categorias, códigos de produto, histórico de preços e retenção de produtos usados em pedidos.
- Regras de auditoria e histórico de alterações administrativas.

## 19. Arquivos consultados

- Configuração/dependências: `package.json`, `package-lock.json`, `tsconfig.json`, `next.config.ts`, `eslint.config.mjs`, `postcss.config.mjs`, `.gitignore`, `.env.example`, `AGENTS.md`.
- Rotas/páginas e interface: `app/page.tsx`, `app/login-form.tsx`, `app/layout.tsx`, `app/globals.css`, `app/painel/page.tsx`, `app/painel/empresas/page.tsx`, `app/painel/empresas/companies-manager.tsx`, `app/sem-permissao/page.tsx`, `app/definir-senha/page.tsx`, `app/definir-senha/set-password-form.tsx`, `app/redefinir-senha/page.tsx`, `app/auth/callback/route.ts`, `app/api/admin/companies/route.ts`, `app/api/admin/companies/[id]/route.ts`, `app/teste-login/page.tsx`, `app/teste-conexao/page.tsx`, `app/manifest.ts`.
- Integração e banco: `lib/admin-auth.ts`, `lib/supabase-admin.ts`, `lib/supabase-client.ts`, `lib/supabase-server.ts`, `lib/supabase.ts`, `proxy.ts`, `supabase/migrations/20261030000100_admin_company_management.sql`.
- Documentação: `README.md`, `docs/admin-company-testing.md`.
- Inventário de arquivos feito com `rg --files`, excluindo dependências internas de `node_modules`.

## 20. Limitações e conclusão

Esta análise cobre o código/configuração visível no checkout e não consulta serviços externos. Não confirma banco remoto, contas reais, estado do e-mail, bundle/deploy, produção, schema completo ou resultados de execução. A ausência de um arquivo de objeto de banco no repositório não prova que o objeto não exista remotamente; referências isoladas, como `teste_conexao`, também não provam que exista.

**Conclusão:** a fundação de autenticação e administração está implementada localmente, enquanto módulos comerciais e PWA completo permanecem por fazer. A proteção de páginas e endpoints tem verificações no servidor, mas o isolamento final depende do banco e precisa de evidência remota/testes. O painel contém placeholders que não devem ser tratados como funcionalidades concluídas. Nenhuma correção foi feita.

**Alteração realizada:** apenas este adendo foi acrescentado a `relatorio.md`, a pedido do usuário. Nenhum outro arquivo, banco, usuário, empresa ou serviço externo foi alterado. Não foram executados migrations, testes, build, lint ou typecheck.

## Versão resumida

O Topázio usa Next.js 16, React 19, TypeScript 5.9, Tailwind 4 e Supabase. Login, convite, recuperação de senha, proteção server-side do painel e administração básica de empresas estão presentes no código. O logout da interface comum não foi encontrado. Produtos, pedidos, financeiro, relatórios, atividades, configurações empresariais e estoque não estão implementados; os cartões são placeholders. O PWA tem manifest, metadata e ícones, sem service worker ou funcionamento offline identificado. A migration local cobre somente parte do banco, então schema, políticas, triggers, índices e comportamento remoto não foram confirmados. A lista administrativa não tem paginação. Não há suíte automatizada encontrada e nenhuma verificação foi executada nesta etapa. Só `relatorio.md` foi atualizado; não houve alteração no código, banco ou serviços.

# Adendo — preparação do banco para Produtos e Categorias

**Data e hora:** 29/12/2026 às 13:53 (America/Fortaleza)
**Escopo:** desenho técnico e rascunho de migration, somente para revisão. Não foi criado arquivo de migration, não houve execução SQL, alteração de schema, alteração de código ou acesso ao Supabase remoto.

## 1. Especificação funcional consultada

O pedido não trouxe o PDF como anexo da conversa; encontrei e li `Topazio_Especificacao_Funcional_Modulo_Produtos_v1.pdf` na raiz do projeto. O documento é a versão 1.0, marcada como planejamento (`página 1`). A página 7 informa expressamente que complementa e prevalece sobre formulações diferentes nas páginas anteriores.

Regras confirmadas pela especificação:

- Produtos e serviços ficam no mesmo catálogo e têm tipo obrigatório `Produto` ou `Serviço` (páginas 2-3).
- Nome, tipo e preço de venda são obrigatórios; código e descrição são opcionais. Não haverá imagem nem custo de aquisição no cadastro inicial (página 3).
- O código é digitado pela empresa, não gerado pelo Topázio; deve ser único por empresa, com trim automático das pontas e preservação de espaços internos. Empresas diferentes podem repetir o mesmo código. A comparação case-sensitive/case-insensitive está pendente de confirmação expressa (páginas 3 e 7).
- Categoria padrão `Outros` deve existir para cada empresa e não pode ser editada ou excluída. Categorias personalizadas podem ser criadas, editadas e excluídas. Ao excluir uma categoria com itens, os itens vão para `Outros` após confirmação (páginas 3-4).
- **A categoria não deve ser tratada como obrigatória por enquanto.** A página 7 declara que essa decisão ainda não foi confirmada e manda prevalecer a proposta inicial de categoria opcional. Isso corrige a tabela da página 3 que a chamava obrigatória.
- Estoque, custo de aquisição e cadastro em lote ficam fora desta primeira etapa (páginas 4-5).
- Itens associados a pedidos futuros precisam preservar nome, código, preço e demais dados históricos pertinentes; pedidos antigos não podem ser comprometidos (páginas 4-5).
- A listagem futura deve paginar (25 por padrão; opções 25, 50 e 100), pesquisar por nome/código, filtrar por categoria/tipo e ordenar por nome, preço e data (páginas 2 e 5).

## 2. Convenção local e compatibilidade com a estrutura existente

Há uma única migration versionada: `supabase/migrations/20261030000100_admin_company_management.sql`. Ela usa prefixo de data/hora, transação `BEGIN`/`COMMIT`, qualifica objetos como `public.*`, fixa `search_path = ''` na função administrativa e concede a RPC somente a `service_role` (`migration:3-4,44-52,95-100`). A nova migration, se aprovada, deverá receber prefixo timestamp único no mesmo padrão. Nenhum arquivo de migration foi criado nesta etapa.

A migration existente mostra que `companies` possui ao menos `id`, `name`, `status`, `created_at` e `updated_at`, e usa IDs UUID na RPC (`migration:44-52,70-89`). O código e as funções existentes identificam o vínculo empresarial por `profiles.company_id`; `public.current_user_company_id()` aparece nas guardas SQL (`migration:11-14,32-39`). Conforme contexto remoto fornecido anteriormente pelo usuário, essa helper retorna a empresa do perfil autenticado `company_user`; isso não foi reconsultado nesta etapa.

A migration local não contém o DDL completo de `companies`/`profiles` nem a definição da helper. Antes de transformar este rascunho em migration executável, é necessário confirmar no banco remoto o tipo exato de `companies.id`, constraints, grants das helpers e o estado de RLS. O desenho abaixo usa UUID porque a RPC atual usa UUID, mas o tipo de `company_id` deverá ser idêntico ao tipo real de `companies.id`.

## 3. Modelo proposto

### `public.categories`

- `id uuid` como PK.
- `company_id uuid NOT NULL` como FK para `companies.id`, vinculando categoria a uma empresa.
- `name text NOT NULL`, sem string vazia ou só espaços.
- `is_system boolean NOT NULL DEFAULT false`, marcando a categoria gerenciada pelo sistema.
- `created_at` e `updated_at` como `timestamptz`.
- `UNIQUE (company_id, id)` para permitir FK composta a partir de products e provar que a categoria referenciada é da mesma empresa.
- Índice único parcial em `company_id WHERE is_system`, garantindo no máximo uma categoria de sistema por empresa. `CHECK` impede `is_system=true` com nome diferente de `Outros`.

Não imponho unicidade de nomes para categorias personalizadas, pois essa regra não consta da especificação. Também não proíbo neste rascunho que a empresa crie uma categoria personalizada chamada `Outros`; esse comportamento deve ser decidido para evitar duas categorias visualmente homônimas.

### `public.products`

- `id uuid` como PK.
- `company_id uuid NOT NULL` como FK a `companies.id`.
- `category_id uuid NULL`, conforme esclarecimento da página 7. Quando preenchido, FK composta `(company_id, category_id)` para `categories(company_id, id)`, impedindo associação cruzada mesmo se a aplicação enviar ID de outra empresa. A exclusão de categoria personalizada será feita primeiro pela RPC que move seus itens para `Outros`, então a FK usa `ON DELETE RESTRICT`.
- `name text NOT NULL`, não vazio.
- `item_type text NOT NULL`, `CHECK` limitado a `product`/`service`.
- `code text NULL`, opcional e manual. Trigger no banco aplica `btrim`, converte resultado vazio em `NULL` e preserva espaços internos.
- `description text NULL`.
- `sale_price numeric(12,2) NOT NULL`, com `CHECK (sale_price >= 0)`. A precisão/escala é uma proposta para valores monetários de duas casas; validar antes da migration se há necessidade de preço com outra precisão/moeda.
- `created_at` e `updated_at` como `timestamptz`.

Não incluo campos de imagem, custo de aquisição, quantidade ou movimentação de estoque. Também não crio tabela de pedidos nesta etapa. Para a integração futura, itens de pedido precisam manter snapshots do nome/código/preço e das demais informações relevantes no momento do pedido. A política futura de FK para produto excluído deve preservar esses snapshots; não deve depender do valor atual em `products`.

### Índices iniciais

- `categories(company_id, name)` para catálogo e ordenação de categorias.
- `products(company_id, name, id)` para listagem por nome/paginação.
- `products(company_id, item_type)` e `products(company_id, category_id)` para filtros.
- `products(company_id, sale_price, id)` e `products(company_id, created_at DESC, id)` para ordenações previstas.
- Índice de código único por empresa, ainda pendente da escolha de sensibilidade a caixa descrita na seção 6.
- Busca por substring (`ILIKE '%texto%'`) pode precisar `pg_trgm`/GIN. O tipo de busca e a disponibilidade da extensão devem ser confirmados antes de adicionar essa dependência; não proponho instalar extensão automaticamente.

## 4. Categoria `Outros` para empresas atuais e futuras

Para empresas que já existem, a migration faria `INSERT ... SELECT` em `categories` usando `companies.id`, com `is_system=true`, antes de ativar RLS na nova tabela. Para empresas criadas depois, será necessário um trigger `AFTER INSERT ON public.companies` que insere `Outros` na mesma transação. Assim, a criação e a categoria padrão são atômicas: se a inserção da categoria falhar, a transação que cria a empresa deve falhar também.

Esse trigger não adiciona coluna nem altera constraints de `companies`, mas adiciona um efeito à criação de toda nova empresa. É uma dependência explícita do requisito de criação automática e modifica o comportamento de inserção da tabela existente. O conteúdo fica apenas proposto; a criação desse trigger requer aprovação e validação da migration, conforme os limites definidos pelo usuário. O caminho conhecido `admin_create_company_for_user` faz `INSERT` em `companies`, então receberia a categoria pelo trigger sem alterar a função existente (`supabase/migrations/20261030000100_admin_company_management.sql:70-89`).

A proteção de `Outros` teria duas camadas: `is_system` e unicidade parcial no banco; e políticas RLS que permitem SELECT, mas negam UPDATE/DELETE de linhas `is_system=true`, além de não permitir que usuário autenticado crie/transforme uma categoria em categoria de sistema. `service_role` e o proprietário do banco continuam sendo papéis privilegiados; a proteção é contra usuários empresariais autenticados.

## 5. RLS e privilégios propostos

As duas tabelas novas terão RLS habilitado e `FORCE ROW LEVEL SECURITY`. Para `authenticated`, grants CRUD serão acompanhados por políticas para cada comando, todas restringindo `company_id = public.current_user_company_id()` e exigindo empresa ativa. `WITH CHECK` em INSERT/UPDATE também verifica o vínculo novo, impedindo que uma empresa transfira um registro para outro `company_id`.

A condição de empresa ativa consultará `public.companies` para o mesmo `company_id` e status `active`. A migration existente já instala política restritiva de SELECT em companies que oculta empresas bloqueadas (`supabase/migrations/20261030000100_admin_company_management.sql:5-16`). O efeito real depende de essa policy e a helper estarem implantadas como relatado, por isso é obrigatório validar no projeto de teste e conferir o catálogo remoto.

O acesso inicial fica apenas para `company_user` da própria empresa por meio da helper atual. Um administrador global não receberá política RLS para ler todas as empresas nesta etapa; eventual suporte administrativo aos produtos deverá ser tratado em fluxo específico server-side e autorizado separadamente, sem expor chave privilegiada ao navegador.

Para inserir automaticamente a categoria no trigger de criação da empresa, a migration precisa garantir que o contexto que insere a linha em `companies` também possa inserir em `categories`. O caminho conhecido usa `service_role`; o rascunho prevê grant mínimo de INSERT a `service_role` em categories para o trigger. Não há concessão de chave ou privilégio ao cliente do navegador.

## 6. Pendências funcionais que impedem fechar o índice único de código

A especificação ordena não assumir as duas decisões da página 7. A categoria opcional está resolvida pela própria nota final e foi adotada no modelo. A comparação do código não está resolvida:

- **Case-sensitive:** após trim, `PROD-001` e `prod-001` são códigos diferentes. Índice candidato: `UNIQUE (company_id, code) WHERE code IS NOT NULL`.
- **Case-insensitive:** após trim, os dois exemplos são duplicados. Índice candidato: `UNIQUE (company_id, lower(code)) WHERE code IS NOT NULL`.

A migration final deve conter exatamente uma opção, aprovada pelo usuário. Até essa confirmação, o bloco abaixo deixa a criação do índice como TODO e não é SQL completo para aplicação. A regra confirmada já garante que códigos idênticos não se repetem dentro da empresa e podem repetir em empresas diferentes.

## 7. Exclusão de categorias com produtos vinculados

Uma constraint sozinha não atende à especificação de mover produtos para `Outros` antes da exclusão. Proponho RPC `SECURITY INVOKER`, com `search_path=''`, sem `company_id` como parâmetro: ela deriva a empresa pela sessão autenticada, bloqueia categoria de sistema, encontra `Outros` da mesma empresa, atualiza todos os produtos vinculados e exclui a categoria personalizada na mesma transação.

A RPC executa como o usuário autenticado e permanece sujeita às políticas de UPDATE/DELETE. ID de outra empresa não passa na consulta nem nas políticas. Se não houver categoria padrão, a função falha sem apagar a categoria; essa situação deve ser corrigida como inconsistência de provisionamento, não silenciosamente ignorada. `SECURITY DEFINER` não é necessário para essa operação.

## 8. Conteúdo proposto da migration (rascunho para revisão, não executado)

Nome futuro: `<timestamp>_products_categories.sql`, seguindo a convenção observada. O bloco ainda não pode ser aplicado antes de confirmar tipo real de `companies.id`, helper/funções/grants e a sensibilidade do código.

```sql
begin;

create table public.categories (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null
    references public.companies (id) on delete restrict,
  name text not null
    check (length(btrim(name)) > 0),
  is_system boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint categories_company_id_id_key unique (company_id, id),
  constraint categories_system_name_check
    check (not is_system or name = 'Outros')
);

create unique index categories_one_system_per_company_uidx
  on public.categories (company_id)
  where is_system;

create index categories_company_name_idx
  on public.categories (company_id, name, id);

create table public.products (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null
    references public.companies (id) on delete restrict,
  category_id uuid null,
  name text not null
    check (length(btrim(name)) > 0),
  item_type text not null
    check (item_type in ('product', 'service')),
  code text null,
  description text null,
  sale_price numeric(12, 2) not null
    check (sale_price >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint products_category_same_company_fk
    foreign key (company_id, category_id)
    references public.categories (company_id, id)
    on delete restrict
);

create index products_company_name_idx
  on public.products (company_id, name, id);
create index products_company_type_idx
  on public.products (company_id, item_type);
create index products_company_category_idx
  on public.products (company_id, category_id);
create index products_company_price_idx
  on public.products (company_id, sale_price, id);
create index products_company_created_idx
  on public.products (company_id, created_at desc, id);

-- Categoria padrão para as empresas já existentes.
insert into public.categories (company_id, name, is_system)
select company.id, 'Outros', true
from public.companies as company
on conflict (company_id) where is_system do nothing;

-- Categorias de novas empresas são criadas na mesma transação do INSERT da empresa.
create function public.seed_default_product_category()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $function$
begin
  insert into public.categories (company_id, name, is_system)
  values (new.id, 'Outros', true)
  on conflict (company_id) where is_system do nothing;
  return new;
end;
$function$;

create trigger companies_seed_default_product_category
  after insert on public.companies
  for each row execute function public.seed_default_product_category();

grant insert on public.categories to service_role;

-- Aplica trim automático ao código; espaços internos permanecem intactos.
create function public.normalize_product_code_and_touch()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $function$
begin
  new.code := nullif(btrim(new.code), '');
  new.updated_at := now();
  return new;
end;
$function$;

create trigger products_normalize_code_and_touch
  before insert or update on public.products
  for each row execute function public.normalize_product_code_and_touch();

-- PENDENTE: escolher exatamente um índice após a decisão case-sensitive.
-- Case-sensitive:
-- create unique index products_company_code_uidx
--   on public.products (company_id, code) where code is not null;
-- Case-insensitive:
-- create unique index products_company_code_uidx
--   on public.products (company_id, lower(code)) where code is not null;

alter table public.categories enable row level security;
alter table public.categories force row level security;
alter table public.products enable row level security;
alter table public.products force row level security;

revoke all on public.categories, public.products from public, anon, authenticated;
grant select, insert, update, delete
  on public.categories, public.products to authenticated;

create policy categories_select_own_active_company
on public.categories for select to authenticated
using (
  company_id = public.current_user_company_id()
  and exists (
    select 1 from public.companies as c
    where c.id = categories.company_id and c.status = 'active'
  )
);

create policy categories_insert_custom_own_company
on public.categories for insert to authenticated
with check (
  company_id = public.current_user_company_id()
  and not is_system
  and exists (
    select 1 from public.companies as c
    where c.id = categories.company_id and c.status = 'active'
  )
);

create policy categories_update_custom_own_company
on public.categories for update to authenticated
using (
  company_id = public.current_user_company_id()
  and not is_system
  and exists (
    select 1 from public.companies as c
    where c.id = categories.company_id and c.status = 'active'
  )
)
with check (
  company_id = public.current_user_company_id()
  and not is_system
  and exists (
    select 1 from public.companies as c
    where c.id = categories.company_id and c.status = 'active'
  )
);

create policy categories_delete_custom_own_company
on public.categories for delete to authenticated
using (
  company_id = public.current_user_company_id()
  and not is_system
  and exists (
    select 1 from public.companies as c
    where c.id = categories.company_id and c.status = 'active'
  )
);

create policy products_select_own_active_company
on public.products for select to authenticated
using (
  company_id = public.current_user_company_id()
  and exists (
    select 1 from public.companies as c
    where c.id = products.company_id and c.status = 'active'
  )
);

create policy products_insert_own_active_company
on public.products for insert to authenticated
with check (
  company_id = public.current_user_company_id()
  and exists (
    select 1 from public.companies as c
    where c.id = products.company_id and c.status = 'active'
  )
);

create policy products_update_own_active_company
on public.products for update to authenticated
using (
  company_id = public.current_user_company_id()
  and exists (
    select 1 from public.companies as c
    where c.id = products.company_id and c.status = 'active'
  )
)
with check (
  company_id = public.current_user_company_id()
  and exists (
    select 1 from public.companies as c
    where c.id = products.company_id and c.status = 'active'
  )
);

create policy products_delete_own_active_company
on public.products for delete to authenticated
using (
  company_id = public.current_user_company_id()
  and exists (
    select 1 from public.companies as c
    where c.id = products.company_id and c.status = 'active'
  )
);

create function public.delete_category_and_reassign_products(p_category_id uuid)
returns void
language plpgsql
security invoker
set search_path = ''
as $function$
declare
  v_company_id uuid := public.current_user_company_id();
  v_other_id uuid;
begin
  if v_company_id is null then
    raise exception 'company context required' using errcode = '42501';
  end if;

  select c.id into v_other_id
  from public.categories as c
  where c.company_id = v_company_id and c.is_system
  for update;

  if v_other_id is null then
    raise exception 'default category missing' using errcode = '23514';
  end if;

  if p_category_id = v_other_id then
    raise exception 'system category cannot be deleted' using errcode = '42501';
  end if;

  update public.products
  set category_id = v_other_id
  where company_id = v_company_id and category_id = p_category_id;

  delete from public.categories
  where id = p_category_id
    and company_id = v_company_id
    and not is_system;

  if not found then
    raise exception 'category not found or not deletable' using errcode = 'P0002';
  end if;
end;
$function$;

revoke all on function public.delete_category_and_reassign_products(uuid)
  from public, anon;
grant execute on function public.delete_category_and_reassign_products(uuid)
  to authenticated;

commit;
```

Este é um rascunho para revisão, não uma migration pronta: a escolha do índice de código permanece comentário pendente; os IDs devem ser compatibilizados com o tipo real; `gen_random_uuid()` deve ser confirmado no PostgreSQL remoto; e nomes de policies/funções devem ser verificados contra objetos remotos antes da criação. As políticas assumem que `current_user_company_id()` está correta e que o usuário autenticado pode ler somente a linha ativa da própria empresa sob as policies de `companies`.

### Ajustes necessários antes de converter o rascunho em SQL final

1. Confirmar formalmente se códigos diferindo apenas em caixa são iguais ou diferentes. A especificação manda não supor isso.
2. Confirmar tipo/PK e políticas reais de `companies`, definição/execute grants de `current_user_company_id()`, versão PostgreSQL e disponibilidade de `gen_random_uuid()`.
3. Conferir que as consultas `EXISTS` às empresas respeitam a policy restritiva de SELECT no contexto real e negam empresa bloqueada.
4. Validar grants do papel que executará o trigger de criação de `Outros`; o grant proposto é mínimo para `service_role` inserir em categories.
5. Decidir se categorias personalizadas podem ter nomes repetidos, inclusive uma categoria personalizada chamada `Outros`. Não foi definida unicidade de nome na especificação.
6. Validar o campo de preço (`numeric(12,2)`, moeda e escala) conforme o uso real esperado.
7. Confirmar que incluir o trigger `AFTER INSERT` em `companies` é a integração autorizada para provisionar novas categorias padrão. Ele não altera colunas existentes, mas amplia o efeito da criação da empresa.
8. Definir estratégia de busca: prefixo/exato ou substring; GIN/`pg_trgm` só após confirmar extensão e comportamento.

## 9. Validação necessária antes de qualquer aplicação

- Primeiro, rodar as consultas de inspeção já preparadas no adendo de auditoria do relatório, apenas para verificar schema, policies, grants e helpers. Isso é leitura.
- Depois de fechar as pendências funcionais/técnicas, revisar o SQL final em ambiente Supabase descartável/de teste.
- Testar com duas empresas e dois usuários `company_user`: cada um não pode ler, inserir, alterar, mover, excluir ou associar categoria/produto da outra empresa.
- Testar empresa bloqueada com sessão aberta: operações de leitura e escrita em products/categories devem falhar no banco, não apenas no proxy.
- Testar categoria `Outros`: provisionamento para empresa existente e nova; SELECT permitido; UPDATE/DELETE negados; não pode ser duplicada.
- Testar categoria personalizada com produtos: RPC move todos para `Outros` e exclui a categoria na mesma transação. Em falha, nenhum produto fica parcialmente movido.
- Testar código: trim nas pontas, espaços internos preservados, repetição entre empresas aceita e duplicação na mesma empresa rejeitada. Fazer o teste de caixa conforme a decisão ainda pendente.
- Testar tipos, preço obrigatório, zero e valores no limite definido; verificar consultas paginadas e índices com volume representativo sem leitura integral do catálogo.
- Validar que as rotas atuais de login, painel e administração continuam funcionando depois da migration no ambiente de teste.

Não executei nenhum desses testes. Testes que escrevem devem ocorrer somente no projeto de teste, com dados descartáveis; não há recomendação para experimentar INSERT/UPDATE/DELETE em produção.

## 10. Conclusão e estado de aprovação

O desenho incorpora o isolamento por `company_id`, FK composta para categoria da mesma empresa, RLS CRUD com `USING`/`WITH CHECK`, categoria de sistema `Outros`, provisionamento de empresas atuais/futuras e reatribuição atômica de itens ao excluir categoria. Estoque, imagem e custo de aquisição permanecem fora da estrutura inicial.

A especificação consultada deixa duas decisões explícitas: categoria opcional (resolvida pela página 7) e comparação de caixa do código pendente. Por isso, o SQL exibido tem um bloco deliberadamente não selecionado e ainda não pode ser tratado como conteúdo final aplicável. Há também uma integração proposta por trigger em `companies`, que deve ser revisada por afetar o side-effect de criação de empresa.

**Nenhuma migration foi criada ou aplicada e nenhum objeto/banco/código foi alterado.** O conteúdo acima é somente proposta para revisão. A criação de arquivo de migration e qualquer aplicação ficam aguardando aprovação explícita após as pendências serem resolvidas.

## Versão resumida

Foi lida a especificação PDF local. A página final prevalece: categoria fica opcional por enquanto e a regra sobre diferença entre maiúsculas/minúsculas em códigos ainda precisa de decisão. O desenho propõe `categories` e `products` com `company_id`, FK composta para impedir categoria de outra empresa, RLS em todos os comandos, unicidade do código por empresa, `Outros` protegido e reatribuição atômica de itens ao excluir categoria. Um trigger em `companies` provisionaria `Outros` para novas empresas; a migration também faria backfill das existentes. O SQL completo de revisão está neste adendo, mas não é aplicável até confirmar schema/helpers remotos, tipo/preço, busca e a decisão de caixa. Não foi criado arquivo de migration nem alterado o Supabase, código ou dados.

# Adendo — categoria padrão quando não houver seleção

**Data e hora:** 29/12/2026 às 17:27 (America/Fortaleza)
**Escopo:** registrar a regra funcional de categoria padrão para Produtos e corrigir o desenho/rascunho da migration apresentado no adendo anterior. Nenhum arquivo de migration foi criado e nenhum SQL foi executado no Supabase.

## 1. Regra definida

A empresa poderá deixar a categoria sem seleção no formulário. Nesse caso, o produto será associado automaticamente à categoria de sistema `Outros`. Portanto, a escolha é opcional na interface, mas todo produto persistido terá categoria: `products.category_id` será `NOT NULL`.

A atribuição deve ser garantida no banco, para que a regra também valha em gravações feitas por caminhos diferentes da interface. Um trigger `BEFORE INSERT OR UPDATE` preencherá `category_id` com a categoria `Outros` da mesma empresa sempre que o valor recebido for `NULL`. Se a categoria padrão não existir, a operação deve falhar; não deve salvar produto sem categoria nem escolher categoria de outra empresa.

Quando a empresa enviar uma categoria explícita, a FK composta `(company_id, category_id)` continuará exigindo que ela pertença à mesma empresa. A RLS continua sendo a barreira de autorização por empresa, junto às políticas `USING` e `WITH CHECK`.

## 2. Correção do rascunho SQL anterior

Este adendo substitui no rascunho anterior a definição `category_id uuid NULL` e o trigger que tratava somente código/data. O trecho corrigido é:

```sql
-- Na tabela products:
category_id uuid not null,

-- Trigger de normalização e categoria padrão:
create function public.normalize_product_code_category_and_touch()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $function$
begin
  new.code := nullif(btrim(new.code), '');
  new.updated_at := now();

  if new.category_id is null then
    select c.id
      into new.category_id
    from public.categories as c
    where c.company_id = new.company_id
      and c.is_system
    limit 1;

    if new.category_id is null then
      raise exception 'default category missing' using errcode = '23514';
    end if;
  end if;

  return new;
end;
$function$;

create trigger products_normalize_code_category_and_touch
  before insert or update on public.products
  for each row execute function public.normalize_product_code_category_and_touch();
```

O trigger executa antes da validação `NOT NULL` e da FK composta. A criação de `Outros` para empresas existentes (backfill) e futuras (trigger na inserção de `companies`) continua necessária para que o fallback esteja provisionado. A categoria de outra empresa não é usada como alternativa.

## 3. Efeitos para operações futuras

- Criar produto omitindo `category_id` ou enviando `NULL`: associa `Outros` da própria empresa.
- Criar produto com categoria válida da mesma empresa: mantém a categoria indicada.
- Criar produto com categoria de outra empresa: a FK composta e RLS devem rejeitar a operação.
- Excluir categoria personalizada com produtos: a operação transacional já proposta move esses produtos para `Outros` antes de excluir a categoria.
- Excluir ou editar a categoria de sistema `Outros`: continua proibido para usuários empresariais pelas políticas propostas.
- Se o provisionamento de `Outros` estiver inconsistente, a gravação que depende do fallback falha e exige correção do provisionamento.

## 4. Pendências e estado

A interpretação da categoria está definida: seleção opcional, associação persistida obrigatória com fallback automático para `Outros`. A decisão sobre códigos que diferem apenas por maiúsculas/minúsculas permanece pendente, assim como a confirmação dos tipos e objetos reais do banco remoto e a revisão final das permissões da função/trigger. O SQL segue como proposta não executável até essas verificações e aprovação explícita.

Nenhuma tabela, trigger, política, migration ou dado foi criado ou alterado no projeto ou no Supabase. Este adendo registra somente a decisão e corrige o rascunho no relatório.

## Versão resumida

A empresa pode não selecionar categoria no formulário; nesse caso, o banco atribui `Outros` da própria empresa. Para garantir isso em todos os caminhos, `products.category_id` será `NOT NULL` e um trigger preencherá o padrão antes das constraints. Se `Outros` não existir, a gravação falha. A FK composta e a RLS continuam protegendo o vínculo empresarial. O rascunho anterior foi corrigido neste adendo; nenhuma migration ou mudança remota foi feita. A sensibilidade a maiúsculas/minúsculas dos códigos e as verificações do schema remoto seguem pendentes.

# Adendo — comparação case-insensitive dos códigos

**Data e hora:** 29/12/2026 às 17:29 (America/Fortaleza)
**Escopo:** registrar a decisão sobre unicidade dos códigos e atualizar o rascunho de migration. Nenhum arquivo de migration foi criado e nenhum SQL foi executado no Supabase.

## 1. Regra definida

A comparação de códigos será case-insensitive dentro de cada empresa:

- `PROD-001` e `prod-001` representam o mesmo código e não podem coexistir na mesma empresa.
- Espaços no início e no fim são removidos antes da validação de unicidade.
- Espaços internos são preservados, portanto `PROD 001` continua distinto de `PROD001`.
- Empresas diferentes podem usar o mesmo código.

## 2. Índice único do rascunho

A alternativa case-insensitive passa a ser a única prevista no desenho. O trigger `products_normalize_product_code_category_and_touch` (registrado no adendo anterior) aplica `btrim` em `code` antes da validação das constraints e do índice. Em seguida, o índice compara o valor normalizado sem diferenciar caixa:

```sql
create unique index products_company_code_uidx
  on public.products (company_id, lower(code))
  where code is not null;
```

Código vazio ou composto apenas por espaços vira `NULL` no trigger e, por isso, fica fora do índice parcial. Espaços internos não são alterados. O escopo `company_id` permite que empresas distintas repitam um código.

## 3. Atualização das pendências

A decisão funcional de comparação de caixa está resolvida. O rascunho não deve mais apresentar a alternativa case-sensitive nem deixar a escolha do índice como TODO. Ainda é necessário confirmar os tipos e objetos reais do Supabase, os grants e o comportamento das helpers/policies, além de revisar o restante do SQL em ambiente de teste antes de qualquer aprovação para criação/aplicação da migration.

A regra de categoria também permanece conforme o adendo anterior: seleção opcional no formulário; se omitida, o banco atribui `Outros` da própria empresa, e `products.category_id` é `NOT NULL`.

Nenhuma migration ou objeto de banco foi criado, aplicado ou alterado. Este adendo atualiza apenas o registro da decisão e o desenho no relatório.

## Versão resumida

Códigos são únicos por empresa sem diferenciar maiúsculas/minúsculas: `PROD-001` e `prod-001` são duplicados. O trigger remove espaços das pontas e preserva espaços internos; o índice será `UNIQUE (company_id, lower(code)) WHERE code IS NOT NULL`. A decisão foi registrada; migration e banco não foram alterados. A validação dos objetos remotos e a revisão final do SQL seguem pendentes.

# Adendo — confirmação do tipo de `companies.id`

**Data e hora:** 29/12/2026 às 17:33 (America/Fortaleza)
**Escopo:** registrar informação confirmada pelo usuário a partir de consultas anteriores ao Supabase. Não foi feita nova consulta remota nem executada alteração.

## 1. Confirmação registrada

Conforme informado pelo usuário, as consultas anteriores ao Supabase já confirmaram que `public.companies.id` é do tipo UUID. Assim, o desenho de `categories.company_id`, `products.company_id` e os vínculos relacionados poderá usar UUID compatível com a estrutura encontrada.

## 2. Efeito no desenho e nas pendências

A confirmação remove a necessidade de repetir a consulta do tipo de `companies.id`. A definição real desse campo não permanece pendente para o desenho.

Continuam necessárias, antes de fechar a migration executável, as verificações ou revisões ainda não documentadas como concluídas: definição e privilégios das funções auxiliares; estado efetivo de RLS/grants e comportamento das policies; versão/recursos relevantes do PostgreSQL; e revisão do SQL no ambiente de teste. As decisões funcionais já registradas são: categoria omitida recebe `Outros` e os códigos são únicos por empresa usando `lower(code)` após trim das pontas.

A informação de UUID foi aceita com base no resultado remoto relatado pelo usuário; não foi reconsultado nem validado independentemente nesta etapa. Nenhuma migration, tabela, dado ou configuração remota foi alterada.

## Versão resumida

O usuário confirmou que consultas anteriores já mostraram `companies.id` como UUID. O desenho pode usar UUID nos vínculos de Produtos e Categorias; não é necessário repetir essa consulta. Funções, grants/RLS e validação final do SQL ainda precisam ser revisados. Nenhuma consulta ou alteração remota foi feita agora.
