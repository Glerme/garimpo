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

## Deploy automático (GitHub Actions)

Depois de montar a VPS, o deploy passa a ser automático: **PR → CI → aprovação → merge → deploy**.

1. Abra uma **PR para a `main`**. O workflow `CI` (`.github/workflows/ci.yml`) roda o `npm run typecheck`.
2. Alguém revisa e **aprova** a PR.
3. No **merge**, o GitHub recebe o push na `main` e o workflow `Deploy` (`.github/workflows/deploy.yml`) roda: primeiro o typecheck (job separado); se passar, entra na VPS por SSH e roda o script `scripts/deploy-vps.sh`.
4. O script faz só `git pull` (avanço simples), uma cópia do banco (`npm run backup`, se o sistema estiver no ar) e `docker compose up -d --build`. Ele **nunca** roda `docker compose down`, `-v` nem `prune`: os volumes (`dados`, `rastro`, `sessao`), o `.env` e o `APP_SECRET` ficam como estão.
5. Um deploy por vez (`concurrency` no workflow e `flock` no script). Se a VPS não conseguir avançar a `main` (alteração local) ou o sistema não subir, o deploy **falha** com a mensagem do motivo.

Também dá para disparar à mão: **Actions → Deploy → Run workflow** (publica a `main` atual).

### Ver o resultado

- **Actions → Deploy → a execução**: o resumo mostra `success` ou `failure` e o commit. O log do passo "Rodar o deploy na VPS" traz a saída do script (versão anterior → nova, `docker compose ps`).
- Opcional: a variável `DEPLOY_HEALTHCHECK_URL` (ex.: `https://garimpo.glerme.com/entrar`) faz o workflow conferir se o site responde depois do deploy.
- Na VPS: `docker compose ps` e `docker compose logs --tail=100 sistema`.

### Reverter

- **Caminho normal:** `git revert <commit ou merge>` numa branch, PR, aprovação e merge. O deploy automático publica a versão revertida e o histórico fica registrado.
- **Emergência (sem esperar a PR):** na VPS, `cd ~/garimpo && git checkout --detach <commit-bom> && docker compose up -d --build`. No próximo deploy automático o script volta para a `main`.
- Reverter o código **não desfaz** mudanças no banco. Antes de cada deploy fica uma cópia em `dados/backups` (dentro do volume), e o script falha antes de tocar no banco se algo do `git` der errado.

### Configuração única

Faça uma vez; depois cada merge publica sozinho.

1. **Instale o script na VPS** (usuário que é dono do clone e roda `docker`):

   ```bash
   cd ~/garimpo && git pull
   sudo install -m 755 scripts/deploy-vps.sh /usr/local/bin/garimpo-deploy
   ```

   Se o clone não estiver em `~/garimpo`, use `GARIMPO_DIR` (passo 3). Reinstale o script quando `scripts/deploy-vps.sh` mudar.

2. **Gere uma chave SSH só para o deploy**, no seu computador (não reutilize chave de outro serviço):

   ```bash
   ssh-keygen -t ed25519 -N "" -C garimpo-deploy-github -f ./garimpo-deploy
   ```

3. **Autorize a chave pública na VPS**, restrita ao comando de deploy. No `~/.ssh/authorized_keys` do usuário da VPS, acrescente **uma linha** (cole o conteúdo de `garimpo-deploy.pub` no lugar de `ssh-ed25519 AAAA...`):

   ```
   command="/usr/local/bin/garimpo-deploy",restrict ssh-ed25519 AAAA... garimpo-deploy-github
   ```

   Com `command=` e `restrict`, essa chave não abre shell, não encaminha portas e só consegue rodar o script. Clone em outro caminho: `command="env GARIMPO_DIR=/caminho/garimpo /usr/local/bin/garimpo-deploy",restrict ssh-ed25519 ...`.

4. **Pegue a impressão digital do servidor** (evita ataque de intermediário) e confira com a da VPS:

   ```bash
   ssh-keyscan -t ed25519 garimpo.glerme.com > known_hosts.txt
   ssh-keygen -lf known_hosts.txt                    # no seu computador
   ssh-keygen -lf /etc/ssh/ssh_host_ed25519_key.pub  # na VPS: tem que ser a mesma
   ```

5. **Cadastre os secrets** em **GitHub → Settings → Secrets and variables → Actions → New repository secret**:

   | Nome | O que vai nele |
   | --- | --- |
   | `DEPLOY_HOST` | domínio ou IP da VPS (ex.: `garimpo.glerme.com`) |
   | `DEPLOY_USER` | usuário SSH da VPS que é dono do clone e usa o `docker` |
   | `DEPLOY_SSH_KEY` | conteúdo **inteiro** do arquivo `garimpo-deploy` (a chave privada, com as linhas `BEGIN`/`END`) |
   | `DEPLOY_KNOWN_HOSTS` | conteúdo de `known_hosts.txt` (a linha do `ssh-keyscan`) |
   | `DEPLOY_PORT` | (opcional) porta SSH, se não for a 22 |

   E, se quiser a checagem do site, em **Variables** (não é secret): `DEPLOY_HEALTHCHECK_URL`.

6. **Apague a chave privada do seu computador** (`rm garimpo-deploy`): ela agora só existe no GitHub Secrets. Nunca coloque chave, senha ou token no repositório, no chat ou em logs.

7. **Teste**: Actions → Deploy → Run workflow. Sem algum secret, o workflow falha logo no início e lista quais faltam.

> **Proteja a `main`** (sugestão; não é feito pelo workflow): em Settings → Branches, exija PR com ao menos uma aprovação e o check `Typecheck`, e bloqueie push direto. Assim só código revisado e que passa no tsc chega à produção.
>
> Usuário no grupo `docker` equivale a administrador do servidor. Por isso a chave de deploy só roda o comando fixo acima.

## Atualizar à mão (alternativa)

Sem o deploy automático, ou numa emergência:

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
