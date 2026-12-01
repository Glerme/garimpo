# Subir o Garimpo numa VPS

O caminho de VPS é o **Docker**. O `docker-compose.yml` exige a variável `DOMINIO` (sem ela o `docker compose` nem sobe) e o **Caddy** que vem junto cuida do HTTPS (certificado Let's Encrypt, renovação automática). Só o Caddy publica portas (80 e 443); o sistema, o Rastro e o WhatsApp ficam na rede interna do compose.

Para uso no seu computador, não use Docker: `npm install && npm run dev` (ou `npm run tudo`) e abra http://localhost:3000.

## Pré-requisitos

- VPS Linux (Ubuntu/Debian) com acesso por SSH.
- [Docker Engine](https://docs.docker.com/engine/install/) com o plugin Compose (`docker compose version` responde).
- Git e [Node.js 20.19+](https://nodejs.org) (só para rodar o `npm run setup`, que gera o `.env`).
- Um domínio ou subdomínio seu (ex.: `garimpo.seudominio.com.br`).

## 1. DNS

Crie um registro **A** (e **AAAA**, se a VPS tiver IPv6) do domínio apontando para o IP da VPS. Confira antes de subir: `dig +short garimpo.seudominio.com.br` tem que devolver o IP da VPS. Sem isso o Caddy não consegue emitir o certificado.

## 2. Firewall

Libere só **22** (SSH), **80** e **443**. Nunca exponha **3000** (sistema), **4310** (Rastro) nem **4320** (WhatsApp): eles não têm HTTPS e os dois últimos só aceitam o token.

```bash
sudo ufw allow 22/tcp
sudo ufw allow 80/tcp
sudo ufw allow 443/tcp
sudo ufw enable
```

> O Docker publica portas direto no iptables e pode furar o `ufw`. O `docker-compose.yml` já só publica 80 e 443; não adicione `ports:` aos outros serviços.

## 3. Baixar e configurar

```bash
git clone https://github.com/matheusmongarde/garimpo.git
cd garimpo
npm install && npm run setup
```

No setup:

- **Banco:** `1` (SQLite, fica no volume `dados`) ou `2` (Postgres/Supabase).
- **Domínio público:** informe o domínio real (ex.: `garimpo.seudominio.com.br`, sem `https://`). Deixar vazio ou `localhost` gera um `.env` **sem** `DOMINIO` e o compose se recusa a subir.
- **Instalar Rastro / WhatsApp:** pode responder `n`. Dentro do Docker eles são construídos pela imagem; essas instalações só servem para rodar fora dele.

O setup grava `.env` com `DATABASE_URL`, `APP_SECRET`, `DOMINIO`, `APP_URL=https://<domínio>` e os tokens `RASTRO_TOKEN` e `WHATSAPP_TOKEN`. Não suba o `.env` para o GitHub.

Se preferir sem o setup: `cp .env.example .env` e preencha `DOMINIO`, `APP_URL`, `APP_SECRET`, `RASTRO_TOKEN` e `WHATSAPP_TOKEN` (valores longos e aleatórios).

## 4. Subir

```bash
docker compose up -d --build
docker compose ps          # sistema, rastro, whatsapp e caddy em "running"
docker compose logs -f caddy
```

O container do sistema aplica as tabelas sozinho (`node scripts/db.mjs`) antes de iniciar.

## 5. Primeiro acesso

Abra `https://<seu domínio>`. A primeira tela cria a sua conta (nome, e-mail, senha); crie logo, porque quem chegar primeiro vira o dono. Depois ligue checkout, WhatsApp, Rastro e e-mail em **Conexões** (todo passo tem "pular por agora").

## Backup

O banco SQLite fica no volume `dados` do Docker. O backup usa `npm run backup` (`scripts/backup.mjs`): faz uma cópia consistente do SQLite em `dados/backups/garimpo-AAAAMMDD-HHMMSS.db` e apaga as mais antigas, mantendo `BACKUP_MANTER` cópias (padrão **14**; defina no `.env` para mudar). Com Postgres/Supabase ele recusa: use o backup do provedor.

Dentro do Docker, rode pelo container:

```bash
docker compose exec -T sistema npm run backup
```

Cron diário, às 3h (`crontab -e`, ajuste o caminho do clone):

```cron
0 3 * * * cd /home/usuario/garimpo && docker compose exec -T sistema npm run backup >> /var/log/garimpo-backup.log 2>&1
```

No Docker, `dados/backups` fica **dentro do volume**, não na pasta do clone. Copie para fora da VPS (um backup que mora na mesma máquina não protege de nada):

```bash
docker compose cp sistema:/app/dados/backups ./backups-vps
# no seu computador:
rsync -av usuario@vps:garimpo/backups-vps/ ./garimpo-backups/
```

## Produção (garimpo.glerme.com): deploy automático

A produção **não** roda pelo `docker-compose.yml` deste repositório. Ela roda no **Easypanel** (Docker Swarm, com o Traefik na frente), no projeto `apps`, em quatro serviços: `apps_garimpo`, `apps_garimpo-rastro`, `apps_garimpo-whatsapp` e `apps_garimpo-voz`. O deploy é feito pelo script **`/root/deploy-garimpo.sh [branch]`** (padrão `main`), que já existe na VPS. Ele:

1. faz `git pull --ff-only` em `/etc/easypanel/projects/apps/garimpo/code` (o clone que o Easypanel usa);
2. guarda a imagem atual com a tag `:anterior` (para reverter);
3. constrói em paralelo as 4 imagens (`easypanel/apps/garimpo` e, a partir de `./servicos/*`, `-rastro`, `-whatsapp` e `-voz`);
4. só então troca os 4 serviços do swarm, reinjetando com `--env-add` as variáveis que o painel do Easypanel não conhece (`RASTRO_URL`/`TOKEN`, `WHATSAPP_URL`/`TOKEN`, `VOZ_URL`/`TOKEN`, `GIT_SHA`).

> **Não use** o botão/webhook de deploy do Easypanel nem `docker compose up` para atualizar a produção: eles recriariam o serviço **sem** as variáveis do passo 4 e quebrariam a integração com Rastro, WhatsApp e voz. O `docker-compose.yml` e o `/opt/garimpo` não são o que roda no ar.

O GitHub Actions apenas chama esse script por SSH. Fluxo: **PR → CI → aprovação → merge → SSH → `/root/deploy-garimpo.sh main` → serviços trocados**.

1. Abra uma **PR para a `main`**. O workflow `CI` (`.github/workflows/ci.yml`) roda o `npm run typecheck`.
2. Alguém revisa e **aprova** a PR.
3. No **merge**, o GitHub recebe o push na `main` e o workflow `Deploy` (`.github/workflows/deploy.yml`) roda: o typecheck (job separado) e, se passar, entra na VPS por SSH com uma **chave dedicada** que só consegue rodar `/root/deploy-garimpo.sh main`.
4. **Só publica o que foi validado.** O script da VPS publica sempre a `main` **atual**, não um commit específico. Por isso, antes de chamá-lo, o workflow confere se a `main` ainda é exatamente o commit que passou no typecheck. Se a `main` já avançou, o deploy desse run é **pulado** (aviso no resumo) e o run do commit mais novo publica. Fica uma janela de segundos entre essa conferência e o `git pull` do script; ela some se o script aceitar o SHA (proposta abaixo) e fica coberta se a `main` exigir o check `Typecheck` antes do merge.
5. **Um deploy por vez.** No GitHub, `concurrency` (sem cancelar o que está rodando). Na VPS, a própria chave de deploy entra com `flock` no comando forçado (veja a configuração): um segundo deploy, do GitHub ou à mão pelo mesmo lock, é recusado com a mensagem "Deploy já em andamento".
6. **Falhas claras.** Sem algum secret, o workflow falha logo e lista quais faltam. SSH que não conecta, lock ocupado e script que sai com erro têm cada um a sua mensagem, e o job fica vermelho com a saída do script.

Também dá para disparar à mão: **Actions → Deploy → Run workflow** (publica a `main` atual).

### Ver o resultado

- **GitHub → Actions → Deploy → a execução**: o log do passo "Rodar o deploy na VPS" traz a saída do script; o resumo mostra `success` ou `failure` e o commit.
- **Easypanel → projeto `apps`**: `garimpo`, `garimpo-rastro`, `garimpo-voz` e `garimpo-whatsapp`, com estado e logs de cada serviço. **Atenção:** o painel mostra o commit e o estado do último "Syncing" dele, que pode ficar **atrás** do deploy feito pelo script; o que vale é o serviço rodando (e o `GIT_SHA` que o script injeta).
- Opcional: a variável `DEPLOY_HEALTHCHECK_URL` (ex.: `https://garimpo.glerme.com/entrar`) faz o workflow conferir se o site responde depois do deploy.

### Reverter

- **Caminho normal:** `git revert <commit ou merge>` numa branch, PR, aprovação e merge. O deploy automático publica a versão revertida e o histórico fica registrado.
- **Emergência (sem esperar a PR), na VPS:** o script deixa a imagem anterior com a tag `:anterior`. Para voltar um serviço, aponte-o para ela com `docker service update` (por exemplo `docker service update --image easypanel/apps/garimpo:anterior apps_garimpo`; o mesmo vale para os outros três). Confira o procedimento exato lendo o próprio `/root/deploy-garimpo.sh`: estes comandos seguem a descrição do script e **não foram testados** aqui. Depois corrija a `main`, senão o próximo deploy volta à versão problemática.
- Reverter a imagem **não desfaz** mudanças no banco. Faça cópia antes de mudanças que mexem em tabelas (seção "Backup").

### Configuração única (só o Guilherme)

Faça uma vez; depois cada merge publica sozinho.

1. **Gere uma chave SSH só para o deploy**, no seu computador (não reutilize chave de outro serviço):

   ```bash
   ssh-keygen -t ed25519 -N "" -C garimpo-deploy-github -f ./garimpo-deploy
   ```

2. **Autorize a chave pública na VPS**, restrita ao script. No `/root/.ssh/authorized_keys`, acrescente **uma linha** (cole o conteúdo de `garimpo-deploy.pub` no lugar de `ssh-ed25519 AAAA...`):

   ```
   command="/usr/bin/flock -n -E 75 /run/lock/garimpo-deploy.lock /root/deploy-garimpo.sh main",restrict ssh-ed25519 AAAA... garimpo-deploy-github
   ```

   Com `command=` e `restrict`, essa chave não abre shell, não encaminha portas e só consegue rodar o script com a branch `main`. O `flock` (confira o caminho com `command -v flock`) faz o segundo deploy simultâneo sair com código 75 em vez de rodar em paralelo. Para um deploy manual na VPS usar o **mesmo lock**: `flock -n -E 75 /run/lock/garimpo-deploy.lock /root/deploy-garimpo.sh main`. O login do `root` por chave precisa estar liberado no `sshd` (`PermitRootLogin prohibit-password` ou `forced-commands-only`).

3. **Pegue a impressão digital do servidor** (evita ataque de intermediário) e confira com a da VPS:

   ```bash
   ssh-keyscan -t ed25519 garimpo.glerme.com > known_hosts.txt
   ssh-keygen -lf known_hosts.txt                    # no seu computador
   ssh-keygen -lf /etc/ssh/ssh_host_ed25519_key.pub  # na VPS: tem que ser a mesma
   ```

4. **Cadastre os secrets** em **GitHub → Settings → Secrets and variables → Actions → New repository secret**:

   | Nome | O que vai nele |
   | --- | --- |
   | `DEPLOY_HOST` | domínio ou IP da VPS (ex.: `garimpo.glerme.com`) |
   | `DEPLOY_USER` | `root` (o usuário dono de `/root/deploy-garimpo.sh` e do `authorized_keys` do passo 2) |
   | `DEPLOY_SSH_KEY` | conteúdo **inteiro** do arquivo `garimpo-deploy` (a chave privada, com as linhas `BEGIN`/`END`) |
   | `DEPLOY_KNOWN_HOSTS` | conteúdo de `known_hosts.txt` (a linha do `ssh-keyscan`) |
   | `DEPLOY_PORT` | (opcional) porta SSH, se não for a 22 |

   E, se quiser a checagem do site, em **Variables** (não é secret): `DEPLOY_HEALTHCHECK_URL`.

5. **Apague a chave privada do seu computador** (`rm garimpo-deploy`): ela agora só existe no GitHub Secrets. Nunca coloque chave, senha ou token no repositório, no chat ou em logs.

6. **Teste**: Actions → Deploy → Run workflow e acompanhe o log e o Easypanel. Sem algum secret, o workflow falha logo e lista quais faltam.

> **Proteja a `main`** (recomendado; não é feito pelo workflow): em Settings → Branches, exija PR com ao menos uma aprovação e o check `Typecheck`, e bloqueie push direto. É isso que garante que todo commit da `main` já passou no typecheck **antes** do merge. O script constrói e publica o código da `main` como `root`; quem consegue mudar a `main` controla o que roda em produção.

### Propostas para o `/root/deploy-garimpo.sh` (não aplicadas)

Este repositório não altera o script na VPS. Os pontos abaixo vêm da leitura dele (feita pelo PO, sem editar) e da revisão do QA; quem tem acesso à VPS decide se aplica:

- **Aceitar o SHA a publicar.** Hoje ele faz `git pull --ff-only origin "$BR"`, que publica a ponta **atual** da `main`, não o commit que o workflow validou. Proposta: `/root/deploy-garimpo.sh main <sha>` fazendo `git fetch` e `git merge --ff-only <sha>` (ou recusando se `origin/main` não for esse commit). Fecha de vez a janela entre "validado" e "publicado"; o workflow passaria `$GITHUB_SHA` e o comando forçado precisaria repassar o argumento.
- **Não perder a imagem de rollback ao reexecutar.** Cada execução recoloca a tag `:anterior` na imagem que está no ar. Rodar o deploy **duas vezes para o mesmo commit** faz `:anterior` apontar para a mesma versão nova e perde a versão antiga. Proposta: só retaguear `:anterior` quando o commit (ou o ID da imagem) mudou. Até lá, **não reexecute o deploy do mesmo commit** (nem o "Re-run" do workflow nem o "Run workflow" repetido).
- **Trava contra deploy manual.** O script não tem `flock`. A chave de deploy já entra com o lock (veja a configuração); para um deploy manual, use o mesmo lock, ou ponha o `flock` dentro do script.
- **Recusar árvore suja.** Falhar com mensagem se o clone do Easypanel tiver alterações locais, em vez de seguir com o `git pull`.
- **Backup do banco antes do deploy.** Hoje ele não faz. Algo como `docker exec $(docker ps -q -f name=apps_garimpo.) npm run backup` antes da troca dos serviços, tolerando falha com aviso.
- **Healthcheck depois da troca.** Não existe hoje. Esperar o serviço `apps_garimpo` ficar saudável (ou um `curl` ao domínio) e **falhar o script** se não ficar, para o workflow ficar vermelho. Enquanto isso, configure `DEPLOY_HEALTHCHECK_URL` para o workflow ao menos conferir que o site responde.
- **Rollback automático** para `:anterior` se o healthcheck falhar (hoje o rollback é manual: `docker tag` + `docker service update`).
- **`set -euo pipefail`** no começo do script, para qualquer falha intermediária interromper a troca dos serviços.

O painel do Easypanel continua mostrando os 4 serviços normalmente com o fluxo atual.

## Atualizar à mão (instalação própria com Docker)

Para uma instalação própria com o `docker-compose.yml` deste repositório (não é o caso da produção em garimpo.glerme.com, que usa o Easypanel):

```bash
cd garimpo
git pull
docker compose up -d --build
```

Os volumes (`dados`, `rastro`, `sessao`) são mantidos.

## Atenção com o APP_SECRET

O `APP_SECRET` cifra as chaves que você salvou no painel (Mercado Pago, Stripe, Asaas, WhatsApp, e-mail…). **Trocar o `APP_SECRET` invalida todas elas**: será preciso colar de novo em **Conexões**. Guarde uma cópia do `.env` junto com os backups, e não rode `npm run setup` de novo achando que ele vai "refazer" o segredo (ele mantém o existente).

## Alternativa: PM2 (sem Docker)

Só se você não quiser Docker. **Não há HTTPS aqui**: o `ecosystem.config.cjs` sobe o sistema na porta 3000 em HTTP, então coloque o seu próprio nginx ou Caddy na frente (proxy reverso para `127.0.0.1:3000`, com certificado) e mantenha 3000, 4310 e 4320 fechadas no firewall.

```bash
git clone https://github.com/matheusmongarde/garimpo.git && cd garimpo
npm install
npm install && npm run setup # informe o domínio real; instale o Rastro e o WhatsApp
npm run build
npm i -g pm2
pm2 start ecosystem.config.cjs && pm2 save && pm2 startup
```

Exemplo mínimo de Caddy (`/etc/caddy/Caddyfile`):

```
garimpo.seudominio.com.br {
  reverse_proxy 127.0.0.1:3000
}
```

O `ecosystem.config.cjs` roda o Rastro escondido (`GOOGLE_MAPS_HEADLESS=1`). Backup: `npm run backup` direto no host (grava em `dados/backups` do clone). Atualizar: `git pull && npm install && npm run build && pm2 restart all`.
