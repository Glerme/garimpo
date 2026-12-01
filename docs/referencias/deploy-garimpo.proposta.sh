#!/usr/bin/env bash
# PROPOSTA (não aplicada) para /root/deploy-garimpo.sh. Compare com deploy-garimpo.atual.sh.
# Atualiza o Garimpo inteiro (sistema, rastro, whatsapp, voz): pull, rebuild e troca dos 4 serviços.
# Uso: /root/deploy-garimpo.sh [branch] [sha]      (padrão: main, ponta da branch)
# Via SSH (chave de deploy com command=,restrict) o pedido do cliente chega em SSH_ORIGINAL_COMMAND
# e só são aceitos "deploy" (ponta da branch, com aviso) e "deploy <sha de 40 hex>".
#
# O que muda em relação ao script atual:
#  1. SHA fixo: publica exatamente o commit pedido (e só se ele estiver em origin/<branch>).
#  2. Trava própria (flock): um deploy por vez, inclusive deploy manual.
#  3. Recusa clone com alterações locais.
#  4. :anterior só é regravada quando a versão no ar é de outro commit (reexecutar não perde o rollback).
#  5. Backup do banco antes da troca (melhor esforço).
#  6. Healthcheck depois da troca; se falhar, rollback automático para :anterior e saída com erro.
#  7. Desfaz o pull se algo falhar antes da troca (o clone do Easypanel volta ao commit anterior).
set -euo pipefail

CODE=${GARIMPO_CODE:-/etc/easypanel/projects/apps/garimpo/code}
BR=${1:-main}
SHA=${2:-}
LOCK=${GARIMPO_LOCK:-/run/lock/garimpo-deploy-script.lock}
HEALTH_URL=${GARIMPO_HEALTH_URL:-https://garimpo.glerme.com/entrar}
HEALTH_TENTATIVAS=${GARIMPO_HEALTH_TENTATIVAS:-12}
HEALTH_INTERVALO=${GARIMPO_HEALTH_INTERVALO:-5}
IMG=easypanel/apps/garimpo
SUF=("" -rastro -whatsapp -voz)   # sufixos das imagens e dos serviços (apps_garimpo<sufixo>)
LABEL=org.opencontainers.image.revision

erro() { echo "ERRO: $*" >&2; }
envde(){ docker service inspect "$1" --format "{{range .Spec.TaskTemplate.ContainerSpec.Env}}{{println .}}{{end}}" | grep "^$2=" | cut -d= -f2-; }

# --- pedido via SSH: só formas conhecidas
if [ -n "${SSH_ORIGINAL_COMMAND:-}" ]; then
  if [ "$SSH_ORIGINAL_COMMAND" = "deploy" ]; then
    echo "AVISO: pedido sem SHA; vou publicar a ponta de origin/$BR."
  elif [[ $SSH_ORIGINAL_COMMAND =~ ^deploy\ ([0-9a-f]{40})$ ]]; then
    SHA=${BASH_REMATCH[1]}
  else
    erro "comando SSH não permitido."; exit 2
  fi
fi
[[ $BR =~ ^[A-Za-z0-9._/-]+$ ]] || { erro "branch inválida."; exit 2; }
[[ -z $SHA || $SHA =~ ^[0-9a-f]{40}$ ]] || { erro "SHA inválido (use 40 caracteres hex)."; exit 2; }

# --- um deploy por vez
exec 9>"$LOCK"
flock -n 9 || { erro "já existe um deploy em andamento."; exit 75; }

cd "$CODE"
if ! git diff --quiet || ! git diff --cached --quiet; then
  erro "o clone em $CODE tem alterações locais; resolva à mão antes do deploy."; exit 1
fi
PREV=$(git rev-parse HEAD)
trocado=0

reverter_servicos() {
  echo "==> ROLLBACK: voltando os serviços para :anterior"
  for s in "${SUF[@]}"; do
    docker image inspect "$IMG$s:anterior" >/dev/null 2>&1 && docker tag "$IMG$s:anterior" "$IMG$s:latest"
  done
  for s in -rastro -whatsapp -voz; do
    docker service update --detach=false --force --image "$IMG$s:latest" "apps_garimpo$s" >/dev/null \
      || erro "rollback de apps_garimpo$s falhou; confira no Easypanel."
  done
  docker service update --detach=false --force --image "$IMG:latest" --env-add GIT_SHA="$PREV" apps_garimpo >/dev/null \
    || erro "rollback de apps_garimpo falhou; confira no Easypanel."
}
ao_sair() {
  local rc=$?
  [ "$rc" -eq 0 ] && return 0
  trap - EXIT
  [ "$trocado" = 1 ] && reverter_servicos || true
  git reset -q --hard "$PREV" 2>/dev/null || true   # o clone do Easypanel volta ao commit que estava no ar
  erro "deploy falhou (código $rc). Clone em ${PREV:0:7}."
  exit "$rc"
}
trap ao_sair EXIT

# --- atualiza o clone para o commit certo (nunca além do pedido)
git fetch --prune origin "$BR"
ALVO="origin/$BR"
if [ -n "$SHA" ]; then
  git cat-file -e "$SHA^{commit}" 2>/dev/null || { erro "commit $SHA desconhecido."; exit 1; }
  git merge-base --is-ancestor "$SHA" "origin/$BR" || { erro "o commit ${SHA:0:7} não está em origin/$BR."; exit 1; }
  ALVO=$SHA
fi
git merge --ff-only "$ALVO"
DEST=$(git rev-parse HEAD)
if [ -n "$SHA" ] && [ "$DEST" != "$SHA" ]; then
  erro "o clone está à frente do commit pedido (${DEST:0:7} > ${SHA:0:7}); não publico mais do que foi validado."; exit 1
fi
echo "commit: $(git log --oneline -1)"

# --- guarda a versão atual para rollback (só se for de outro commit) e builda tudo em paralelo
for s in "${SUF[@]}"; do
  no_ar=$(docker image inspect "$IMG$s:latest" --format "{{index .Config.Labels \"$LABEL\"}}" 2>/dev/null || true)
  if [ "$no_ar" != "$DEST" ]; then docker tag "$IMG$s:latest" "$IMG$s:anterior" 2>/dev/null || true; fi
done
pids=()
docker build -q --label "$LABEL=$DEST" -t "$IMG:latest" . >/dev/null & pids+=($!)
for s in rastro whatsapp voz; do docker build -q --label "$LABEL=$DEST" -t "$IMG-$s:latest" "./servicos/$s" >/dev/null & pids+=($!); done
for p in "${pids[@]}"; do wait "$p"; done   # falhou um build: set -e aborta antes de trocar qualquer serviço
echo "builds ok"

# --- backup do banco antes de trocar (melhor esforço; Postgres/Supabase usa o backup do provedor)
cid=$(docker ps -q -f "name=apps_garimpo\\." | head -n 1 || true)
if [ -n "$cid" ]; then
  timeout 180 docker exec "$cid" npm run backup >/dev/null || echo "AVISO: backup do banco falhou ou não se aplica; seguindo."
else
  echo "AVISO: o sistema não está rodando; backup pulado."
fi

# --- troca os 3 auxiliares e o sistema (com as variáveis que o painel do Easypanel não conhece)
RT=$(envde apps_garimpo-rastro RASTRO_TOKEN); WT=$(envde apps_garimpo-whatsapp WHATSAPP_TOKEN); VT=$(envde apps_garimpo-voz VOZ_TOKEN)
trocado=1
for s in rastro whatsapp voz; do docker service update --detach=false --force --image "$IMG-$s:latest" "apps_garimpo-$s" >/dev/null; done
docker service update --detach=false --force --image "$IMG:latest" \
  --env-add RASTRO_URL=http://garimpo-rastro:4310 --env-add RASTRO_TOKEN="$RT" \
  --env-add WHATSAPP_URL=http://garimpo-whatsapp:4320 --env-add WHATSAPP_TOKEN="$WT" \
  --env-add VOZ_URL=http://garimpo-voz:4330 --env-add VOZ_TOKEN="$VT" \
  --env-add GIT_SHA="$DEST" apps_garimpo >/dev/null

# --- healthcheck: 4 serviços com todas as réplicas e o site respondendo; senão, rollback (via trap)
ok=0
for i in $(seq 1 "$HEALTH_TENTATIVAS"); do
  if docker service ls --format "{{.Name}} {{.Replicas}}" | grep "^apps_garimpo" \
       | awk '{split($2,r,"/"); if (r[1]!=r[2] || r[2]==0) bad=1; n++} END{exit (bad || n<4)}' \
     && curl -fsSL -o /dev/null --max-time 10 "$HEALTH_URL"; then ok=1; break; fi
  echo "healthcheck $i/$HEALTH_TENTATIVAS: ainda não saudável; aguardando ${HEALTH_INTERVALO}s"
  sleep "$HEALTH_INTERVALO"
done
if [ "$ok" != 1 ]; then erro "healthcheck falhou depois da troca (serviços ou $HEALTH_URL)."; exit 1; fi

trap - EXIT
echo "==> Deploy concluído: ${PREV:0:7} -> ${DEST:0:7}"
docker service ls --format "{{.Name}} {{.Replicas}}" | grep garimpo
