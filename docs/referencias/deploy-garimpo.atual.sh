#!/usr/bin/env bash
# Atualiza o Garimpo inteiro (sistema, rastro, whatsapp, voz): pull, rebuild e troca dos 4 serviços.
# Uso: /root/deploy-garimpo.sh [branch]   (padrão: main)
set -euo pipefail
CODE=/etc/easypanel/projects/apps/garimpo/code
BR=${1:-main}
envde(){ docker service inspect "$1" --format "{{range .Spec.TaskTemplate.ContainerSpec.Env}}{{println .}}{{end}}" | grep "^$2=" | cut -d= -f2-; }

cd "$CODE"
git pull --ff-only origin "$BR"
echo "commit: $(git log --oneline -1)"

# guarda a versão atual para rollback e builda tudo em paralelo
for s in "" -rastro -whatsapp -voz; do docker tag easypanel/apps/garimpo$s:latest easypanel/apps/garimpo$s:anterior 2>/dev/null || true; done
pids=()
docker build -q -t easypanel/apps/garimpo:latest . >/dev/null & pids+=($!)
for s in rastro whatsapp voz; do docker build -q -t easypanel/apps/garimpo-$s:latest ./servicos/$s >/dev/null & pids+=($!); done
for p in "${pids[@]}"; do wait "$p"; done   # falhou um build: set -e aborta antes de trocar qualquer serviço
echo "builds ok"

# troca os 3 auxiliares e o sistema (com as variáveis que o painel do Easypanel não conhece)
RT=$(envde apps_garimpo-rastro RASTRO_TOKEN); WT=$(envde apps_garimpo-whatsapp WHATSAPP_TOKEN); VT=$(envde apps_garimpo-voz VOZ_TOKEN)
for s in rastro whatsapp voz; do docker service update --detach=false --force --image easypanel/apps/garimpo-$s:latest apps_garimpo-$s >/dev/null; done
docker service update --detach=false --force --image easypanel/apps/garimpo:latest \
  --env-add RASTRO_URL=http://garimpo-rastro:4310 --env-add RASTRO_TOKEN="$RT" \
  --env-add WHATSAPP_URL=http://garimpo-whatsapp:4320 --env-add WHATSAPP_TOKEN="$WT" \
  --env-add VOZ_URL=http://garimpo-voz:4330 --env-add VOZ_TOKEN="$VT" \
  --env-add GIT_SHA="$(git rev-parse HEAD)" apps_garimpo >/dev/null
docker service ls --format "{{.Name}} {{.Replicas}}" | grep garimpo
