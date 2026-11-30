#!/usr/bin/env bash
# Deploy do Garimpo na VPS. É instalado UMA VEZ na VPS como /usr/local/bin/garimpo-deploy e
# vira o comando fixo da chave SSH de deploy (authorized_keys: command="...",restrict).
# O GitHub Actions entra com essa chave; o argumento que ele manda é ignorado.
# Faz: git pull (só avanço) + docker compose up -d --build. Nunca roda down, -v nem prune:
# volumes (dados, rastro, sessao) e o .env ficam como estão.
# Ver docs/deploy-vps.md. Reinstale o script quando este arquivo mudar.
set -euo pipefail

REPO_DIR="${GARIMPO_DIR:-$HOME/garimpo}"
LOCK_FILE="${GARIMPO_LOCK:-/tmp/garimpo-deploy.lock}"

erro() { echo "ERRO: $*" >&2; exit 1; }

# um deploy por vez (o GitHub também enfileira, mas o lock protege de um deploy manual em paralelo)
exec 9>"$LOCK_FILE"
flock -n 9 || { echo "ERRO: já existe um deploy em andamento." >&2; exit 75; }

[ -d "$REPO_DIR/.git" ] || erro "clone não encontrado em $REPO_DIR (defina GARIMPO_DIR no authorized_keys ou no ambiente)."
cd "$REPO_DIR"

echo "==> Deploy do Garimpo em $(date -Is)"
antes="$(git rev-parse --short HEAD)"
echo "Versão atual: $antes"

git fetch --prune origin main || erro "git fetch falhou (rede ou acesso ao GitHub)."
git checkout main >/dev/null 2>&1 || erro "não foi possível voltar para a branch main (há alterações locais na VPS?)."
git merge --ff-only origin/main || erro "a VPS tem commits ou alterações que impedem o avanço simples. Resolva à mão na VPS; nada foi alterado."
depois="$(git rev-parse --short HEAD)"
echo "Nova versão: $depois"

# cópia do banco antes de trocar a versão (só se o sistema já estiver no ar); falha aqui não impede o deploy
if docker compose ps --status running --services 2>/dev/null | grep -qx sistema; then
  docker compose exec -T sistema npm run backup || echo "AVISO: o backup antes do deploy falhou; seguindo mesmo assim."
else
  echo "AVISO: sistema não estava rodando; backup pulado."
fi

docker compose up -d --build || erro "docker compose up falhou. Veja o log acima."
docker compose ps

if ! docker compose ps --status running --services | grep -qx sistema; then
  docker compose logs --tail=80 sistema || true
  erro "o serviço sistema não está rodando depois do deploy (versão $depois; anterior $antes)."
fi

echo "==> Deploy concluído: $antes -> $depois"
