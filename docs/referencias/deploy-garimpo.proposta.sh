#!/usr/bin/env bash
# PROPOSTA (não aplicada) para /root/deploy-garimpo.sh. Compare com deploy-garimpo.atual.sh.
# Atualiza o Garimpo inteiro (sistema, rastro, whatsapp, voz): pull, rebuild e troca dos 4 serviços.
# Uso: /root/deploy-garimpo.sh [branch] [sha]      (padrão: main, ponta da branch)
# Via SSH (chave de deploy com command=,restrict) o pedido do cliente chega em SSH_ORIGINAL_COMMAND
# e só são aceitos "deploy" (ponta da branch, com aviso) e "deploy <sha de 40 hex>".
#
# O que muda em relação ao script atual:
#  1. SHA fixo: publica exatamente o commit pedido (e só se ele estiver em origin/<branch>).
#  2. As imagens são construídas a partir de `git archive` do commit (nunca do clone): arquivos não
#     rastreados ou alterados no clone não entram na imagem.
#  3. Cada imagem nasce com a tag do commit; ":latest" só é apontada para ela no momento da troca,
#     então um build que falha (ou falha pela metade) não toca em ":latest" nem em ":anterior".
#  4. ":anterior" é tirada da imagem que está de fato rodando (não de ":latest") e só é regravada
#     quando a versão no ar é de outro commit: reexecutar não perde o rollback.
#  5. Trava própria (flock): um deploy por vez, inclusive deploy manual. Recusa clone com alterações.
#  6. Backup do banco antes da troca (melhor esforço).
#  7. Healthcheck depois da troca (exatamente os 4 serviços + o site); se falhar, rollback para a imagem que
#     ESTAVA rodando, com verificação real (imagem em execução, GIT_SHA, réplicas e site). Se o rollback não
#     puder ser confirmado (inclusive quando só havia :anterior, sem prova de ser a versão que estava no ar),
#     sai com código 70 e lista o que ficou fora do lugar ("ESTADO PARCIAL").
#  8. Se algo falhar antes da troca, o clone do Easypanel volta ao commit que estava.
# Códigos de saída: 0 ok; 1 falhou (nada trocado, ou rollback completo e verificado); 2 pedido inválido;
# 70 estado parcial ou recuperação sem confirmação (intervenção manual); 75 já há um deploy em andamento.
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
declare -A RODANDO TROCADO        # chave "s<sufixo>": imagem em execução antes da troca / serviço já atualizado
BDIR=""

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
  erro "o clone em $CODE tem alterações locais em arquivos rastreados; resolva à mão antes do deploy."; exit 1
fi
PREV=$(git rev-parse HEAD)
trocado=0

# imagem (ID) do container que está rodando o serviço; vazio se não há container
rodando_id() {
  local cid
  cid=$(docker ps -q -f "name=apps_garimpo$1\\." | head -n 1 || true)
  if [ -n "$cid" ]; then docker inspect --format '{{.Image}}' "$cid"; fi
}
# EXATAMENTE os 4 serviços esperados, cada um com todas as réplicas, e o site respondendo
# (um serviço a mais com prefixo parecido, como apps_garimpo-extra, não pode mascarar a falta de um deles)
saudavel() {
  docker service ls --format "{{.Name}} {{.Replicas}}" \
    | awk 'BEGIN{n=split("apps_garimpo apps_garimpo-rastro apps_garimpo-whatsapp apps_garimpo-voz",e," "); for(i=1;i<=n;i++) quer[e[i]]=1}
           ($1 in quer){vi[$1]=1; split($2,r,"/"); if (r[1]!=r[2] || r[2]==0) bad=1}
           END{for(k in quer) if(!(k in vi)) bad=1; exit bad}' \
  && curl -fsSL -o /dev/null --max-time 10 "$HEALTH_URL"
}
espera_saude() {
  local i
  for i in $(seq 1 "$1"); do
    saudavel && return 0
    echo "healthcheck $i/$1: ainda não saudável; aguardando ${HEALTH_INTERVALO}s"
    sleep "$HEALTH_INTERVALO"
  done
  return 1
}

# Volta cada serviço para a imagem que ESTAVA rodando e confere de verdade. Retorna 1 se algo não pôde ser confirmado.
reverter_servicos() {
  local s k alvo falhas=() incertos=() usa_anterior
  echo "==> ROLLBACK: voltando os serviços para a imagem que estava rodando"
  for s in "${SUF[@]}"; do
    k="s$s"; alvo=${RODANDO[$k]:-}; usa_anterior=0
    if [ -z "$alvo" ] && docker image inspect "$IMG$s:anterior" >/dev/null 2>&1; then
      alvo=$(docker image inspect --format '{{.Id}}' "$IMG$s:anterior"); usa_anterior=1
      incertos+=("apps_garimpo$s: não havia container rodando antes; usei :anterior, e não há prova de que seja a versão que estava no ar")
    fi
    if [ -z "$alvo" ]; then falhas+=("apps_garimpo$s: não há imagem anterior para voltar"); continue; fi
    docker tag "$alvo" "$IMG$s:latest" || { falhas+=("apps_garimpo$s: não consegui restaurar :latest"); continue; }
    [ "${TROCADO[$k]:-0}" = 1 ] || continue            # nunca chegou a ser trocado: só o :latest foi restaurado
    if [ "$s" = "" ]; then
      docker service update --detach=false --force --image "$IMG:latest" --env-add GIT_SHA="$PREV" apps_garimpo >/dev/null \
        || falhas+=("apps_garimpo: o rollback do serviço falhou")
    else
      docker service update --detach=false --force --image "$IMG$s:latest" "apps_garimpo$s" >/dev/null \
        || falhas+=("apps_garimpo$s: o rollback do serviço falhou")
    fi
    [ "$usa_anterior" = 1 ] && continue
    [ "$(rodando_id "$s")" = "$alvo" ] || falhas+=("apps_garimpo$s: depois do rollback não está rodando a imagem anterior")
  done
  if [ "${TROCADO[s]:-0}" = 1 ] && [ "$(envde apps_garimpo GIT_SHA 2>/dev/null || true)" != "$PREV" ]; then
    falhas+=("apps_garimpo: GIT_SHA não voltou para ${PREV:0:7}")
  fi
  if [ "${#falhas[@]}" -eq 0 ] && ! espera_saude 6; then falhas+=("serviços ou $HEALTH_URL não ficaram saudáveis depois do rollback"); fi
  if [ "${#falhas[@]}" -gt 0 ] || [ "${#incertos[@]}" -gt 0 ]; then
    erro "o rollback NÃO pôde ser confirmado:"
    [ "${#falhas[@]}" -gt 0 ] && printf '  - falhou: %s\n' "${falhas[@]}" >&2
    [ "${#incertos[@]}" -gt 0 ] && printf '  - recuperação sem confirmação: %s\n' "${incertos[@]}" >&2
    return 1
  fi
  echo "==> ROLLBACK COMPLETO e verificado (serviços na imagem anterior, GIT_SHA ${PREV:0:7}, site respondendo)."
}

ao_sair() {
  local rc=$? parcial=0
  [ "$rc" -eq 0 ] && return 0
  trap - EXIT
  [ -n "$BDIR" ] && rm -rf "$BDIR"
  if [ "$trocado" = 1 ]; then reverter_servicos || parcial=1; fi
  git reset -q --hard "$PREV" 2>/dev/null || true
  if [ "$(git rev-parse HEAD)" != "$PREV" ]; then erro "o clone NÃO voltou para ${PREV:0:7}."; parcial=1; fi
  if [ "$parcial" = 1 ]; then erro "ESTADO PARCIAL: confira os serviços no Easypanel e o clone em $CODE (código $rc)."; exit 70; fi
  erro "deploy falhou (código $rc). Clone em ${PREV:0:7}."
  exit "$rc"
}
trap ao_sair EXIT

# --- atualiza o clone para o commit certo (nunca além do pedido)
git fetch --prune origin "$BR"
ALVO_GIT="origin/$BR"
if [ -n "$SHA" ]; then
  git cat-file -e "$SHA^{commit}" 2>/dev/null || { erro "commit $SHA desconhecido."; exit 1; }
  git merge-base --is-ancestor "$SHA" "origin/$BR" || { erro "o commit ${SHA:0:7} não está em origin/$BR."; exit 1; }
  ALVO_GIT=$SHA
fi
git merge --ff-only "$ALVO_GIT"
DEST=$(git rev-parse HEAD)
if [ -n "$SHA" ] && [ "$DEST" != "$SHA" ]; then
  erro "o clone está à frente do commit pedido (${DEST:0:7} > ${SHA:0:7}); não publico mais do que foi validado."; exit 1
fi
echo "commit: $(git log --oneline -1)"

# --- builda a partir do commit exato (git archive), em paralelo; as imagens ganham a tag do commit
BDIR=$(mktemp -d /tmp/garimpo-build.XXXXXX)
git archive "$DEST" | tar -x -C "$BDIR"
pids=()
docker build -q --label "$LABEL=$DEST" -t "$IMG:$DEST" "$BDIR" >/dev/null & pids+=($!)
for s in rastro whatsapp voz; do docker build -q --label "$LABEL=$DEST" -t "$IMG-$s:$DEST" "$BDIR/servicos/$s" >/dev/null & pids+=($!); done
for p in "${pids[@]}"; do wait "$p"; done   # falhou um build: set -e aborta; ":latest" e ":anterior" não foram tocadas
echo "builds ok"

# --- backup do banco antes de trocar (melhor esforço; Postgres/Supabase usa o backup do provedor)
cid=$(docker ps -q -f "name=apps_garimpo\\." | head -n 1 || true)
if [ -n "$cid" ]; then
  timeout 180 docker exec "$cid" npm run backup >/dev/null || echo "AVISO: backup do banco falhou ou não se aplica; seguindo."
else
  echo "AVISO: o sistema não está rodando; backup pulado."
fi

# --- o que está rodando agora é a base do rollback; ":anterior" guarda essa versão se for de outro commit
RT=$(envde apps_garimpo-rastro RASTRO_TOKEN); WT=$(envde apps_garimpo-whatsapp WHATSAPP_TOKEN); VT=$(envde apps_garimpo-voz VOZ_TOKEN)
for s in "${SUF[@]}"; do
  id=$(rodando_id "$s"); RODANDO["s$s"]=$id
  if [ -z "$id" ]; then echo "AVISO: apps_garimpo$s não tem container rodando; :anterior preservada."; continue; fi
  no_ar=$(docker inspect --format "{{index .Config.Labels \"$LABEL\"}}" "$id" 2>/dev/null || true)
  if [ "$no_ar" != "$DEST" ]; then
    docker tag "$id" "$IMG$s:anterior" || { erro "não consegui guardar :anterior de apps_garimpo$s; nada foi trocado."; exit 1; }
  fi
done

# --- troca: aponta ":latest" para as imagens novas e atualiza os 3 auxiliares e o sistema
trocado=1
for s in "${SUF[@]}"; do docker tag "$IMG$s:$DEST" "$IMG$s:latest"; done
for s in rastro whatsapp voz; do
  TROCADO["s-$s"]=1
  docker service update --detach=false --force --image "$IMG-$s:latest" "apps_garimpo-$s" >/dev/null
done
TROCADO[s]=1
docker service update --detach=false --force --image "$IMG:latest" \
  --env-add RASTRO_URL=http://garimpo-rastro:4310 --env-add RASTRO_TOKEN="$RT" \
  --env-add WHATSAPP_URL=http://garimpo-whatsapp:4320 --env-add WHATSAPP_TOKEN="$WT" \
  --env-add VOZ_URL=http://garimpo-voz:4330 --env-add VOZ_TOKEN="$VT" \
  --env-add GIT_SHA="$DEST" apps_garimpo >/dev/null

# --- healthcheck: se falhar, o trap faz o rollback verificado
if ! espera_saude "$HEALTH_TENTATIVAS"; then erro "healthcheck falhou depois da troca (serviços ou $HEALTH_URL)."; exit 1; fi

trap - EXIT
rm -rf "$BDIR"
echo "==> Deploy concluído: ${PREV:0:7} -> ${DEST:0:7}"
docker service ls --format "{{.Name}} {{.Replicas}}" | grep garimpo
