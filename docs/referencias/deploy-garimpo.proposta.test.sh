#!/usr/bin/env bash
# Roda a proposta contra git real e um docker/curl falsos que entendem imagens (IDs, tags, labels),
# containers e serviços: bash docs/referencias/deploy-garimpo.proposta.test.sh
S="${PROPOSTA:-$(cd "$(dirname "$0")" && pwd)/deploy-garimpo.proposta.sh}"
T=$(mktemp -d); export T
mkdir -p "$T/bin" "$T/st"
cat > "$T/bin/docker" <<'D'
#!/usr/bin/env bash
echo "docker $*" >> "$T/log"
S="$T/st"
key(){ echo "$1" | tr '/:@' '___'; }
rid(){ local f="$S/img_$(key "$1")"; if [ -f "$f" ]; then cat "$f"; else case "$1" in sha256:*) echo "$1";; *) return 1;; esac; fi; }
setimg(){ echo "$2" > "$S/img_$(key "$1")"; }
lab(){ cat "$S/lab_$(key "$1")" 2>/dev/null; }
svcimg(){ cat "$S/svc_$1" 2>/dev/null; }
dest(){ cat "$S/dest" 2>/dev/null; }
nova(){ [ "$(lab "$(svcimg "$1")")" = "$(dest)" ] && [ -n "$(dest)" ]; }
SVCS="apps_garimpo apps_garimpo-rastro apps_garimpo-whatsapp apps_garimpo-voz"
case "$1" in
  tag) id=$(rid "$2") || exit 1; setimg "$3" "$id"; exit 0;;
  build)
    rev=$(echo "$*" | grep -o 'revision=[0-9a-f]*' | cut -d= -f2); tags=(); ctx="${*: -1}"
    while [ $# -gt 0 ]; do [ "$1" = "-t" ] && tags+=("$2"); shift; done
    [ "${FALHA_BUILD:-0}" = 1 ] && exit 1
    if [ -n "${FALHA_BUILD_SVC:-}" ] && [[ "${tags[0]}" == *"-$FALHA_BUILD_SVC:"* ]]; then exit 1; fi
    id="sha256:$(key "${tags[0]}")"; for t in "${tags[@]}"; do setimg "$t" "$id"; done; echo "$rev" > "$S/lab_$(key "$id")"; echo "$rev" > "$S/dest"
    echo "BUILDCTX $ctx :: $(ls -A "$ctx" | tr '\n' ' ')" >> "$T/log"; exit 0;;
  image)
    shift 2; ref=""; fmt=""
    while [ $# -gt 0 ]; do case "$1" in --format) fmt=$2; shift 2;; *) ref=$1; shift;; esac; done
    id=$(rid "$ref") || exit 1
    case "$fmt" in *".Id"*) echo "$id";; *Labels*) lab "$id";; esac; exit 0;;
  inspect)
    fmt=$3; alvo=$4
    if [[ "$alvo" == c_* ]]; then svcimg "${alvo#c_}"; else lab "$alvo"; fi; exit 0;;
  ps)
    nome=$(echo "$*" | sed 's/.*name=\(apps_garimpo[a-z-]*\).*/\1/')
    [ "${NO_CONTAINER:-0}" = 1 ] && exit 0; [ -n "$(svcimg "$nome")" ] && echo "c_$nome"; exit 0;;
  exec) [ "${BACKUP_FALHA:-0}" = 1 ] && exit 1; exit 0;;
  service)
    case "$2" in
      inspect) echo "RASTRO_TOKEN=rt"; echo "WHATSAPP_TOKEN=wt"; echo "VOZ_TOKEN=vt"; echo "GIT_SHA=$(cat "$S/gitsha" 2>/dev/null)"; exit 0;;
      ls) for v in $SVCS; do [ "${FALTA_SERVICO:-}" = "$v" ] && continue
            if [ "${SAUDE_NOVA_RUIM:-0}" = 1 ] && nova "$v"; then echo "$v 0/1"; else echo "$v 1/1"; fi; done
          [ -n "${EXTRA_SERVICO:-}" ] && echo "$EXTRA_SERVICO 1/1"; exit 0;;
      update)
        img=""; env=""; svc="${*: -1}"; args=("$@")
        for i in "${!args[@]}"; do [ "${args[$i]}" = "--image" ] && img=${args[$((i+1))]}; [[ "${args[$i]}" == GIT_SHA=* ]] && env=${args[$i]#GIT_SHA=}; done
        id=$(rid "$img") || exit 1
        [ "${FALHA_UPDATE_NOVA:-}" = "$svc" ] && [ "$(lab "$id")" = "$(dest)" ] && exit 1
        [ "${FALHA_UPDATE_REVERT:-}" = "$svc" ] && [ "$(lab "$id")" != "$(dest)" ] && exit 1
        echo "$id" > "$S/svc_$svc"; [ -n "$env" ] && echo "$env" > "$S/gitsha"; exit 0;;
    esac;;
esac
exit 0
D
cat > "$T/bin/curl" <<'C'
#!/usr/bin/env bash
echo "curl $*" >> "$T/log"
S="$T/st"; id=$(cat "$S/svc_apps_garimpo" 2>/dev/null); d=$(cat "$S/dest" 2>/dev/null)
[ "${SITE_SEMPRE_RUIM:-0}" = 1 ] && exit 22
[ "${SITE_NOVA_RUIM:-0}" = 1 ] && [ -n "$d" ] && [ "$(cat "$S/lab_$(echo "$id" | tr '/:@' '___')" 2>/dev/null)" = "$d" ] && exit 22
exit 0
C
printf '#!/usr/bin/env bash\nexit 0\n' > "$T/bin/sleep"; chmod +x "$T/bin/"*
export PATH=$T/bin:$PATH GARIMPO_LOCK=$T/lock GARIMPO_CODE=$T/code GARIMPO_HEALTH_TENTATIVAS=3 GARIMPO_HEALTH_INTERVALO=0
git init -q --bare -b main "$T/origin.git"
git clone -q "$T/origin.git" "$T/w" 2>/dev/null; cd "$T/w" || exit 1; git config user.email t@t; git config user.name t; git checkout -q -B main
mkdir -p servicos/rastro servicos/whatsapp servicos/voz; touch Dockerfile servicos/rastro/Dockerfile servicos/whatsapp/Dockerfile servicos/voz/Dockerfile
c(){ echo "$1" > f; git add -A; git commit -qm "$1"; git push -q origin main 2>/dev/null; git rev-parse HEAD; }
C1=$(c c1); C2=$(c c2); C3=$(c c3)
git clone -q "$T/origin.git" "$T/code"; (cd "$T/code" && git config user.email t@t && git config user.name t && git reset -q --hard "$C1")
SVCS=(apps_garimpo apps_garimpo-rastro apps_garimpo-whatsapp apps_garimpo-voz); SUFS=("" -rastro -whatsapp -voz)
reset() {  # estado "no ar": versão antiga (oldrev) rodando e como :latest; sem :anterior
  (cd "$T/code" && git reset -q --hard "$1" && git clean -qfd); : > "$T/log"; rm -f "$T/st/dest"
  unset FALTA_SERVICO EXTRA_SERVICO NO_CONTAINER BACKUP_FALHA FALHA_BUILD FALHA_BUILD_SVC FALHA_UPDATE_NOVA FALHA_UPDATE_REVERT SAUDE_NOVA_RUIM SITE_NOVA_RUIM SITE_SEMPRE_RUIM SSH_ORIGINAL_COMMAND
  rm -f "$T"/st/img_* "$T"/st/lab_* "$T"/st/svc_*; echo "$1" > "$T/st/gitsha"
  for i in 0 1 2 3; do id="sha256:old${SVCS[$i]}"; echo oldrev > "$T/st/lab_$(echo "$id" | tr '/:@' '___')"
    echo "$id" > "$T/st/svc_${SVCS[$i]}"; echo "$id" > "$T/st/img_$(echo "easypanel/apps/garimpo${SUFS[$i]}:latest" | tr '/:@' '___')"; done; }
img(){ cat "$T/st/img_$(echo "$1" | tr '/:@' '___')" 2>/dev/null; }
svc(){ cat "$T/st/svc_$1" 2>/dev/null; }
rotulo(){ cat "$T/st/lab_$(echo "$1" | tr '/:@' '___')" 2>/dev/null; }
run(){ bash "$S" "$@" > "$T/out" 2>&1; echo $? > "$T/rc"; }
rc(){ cat "$T/rc"; }
head_(){ git -C "$T/code" rev-parse HEAD; }
FALHAS=0; chk(){ if eval "$2"; then echo "  ok  - $1"; else echo "  FALHOU - $1"; FALHAS=$((FALHAS+1)); fi; }
todos_antigos(){ for i in 0 1 2 3; do [ "$(svc "${SVCS[$i]}")" = "sha256:old${SVCS[$i]}" ] || return 1; done; }
latest_antigos(){ for i in 0 1 2 3; do [ "$(img "easypanel/apps/garimpo${SUFS[$i]}:latest")" = "sha256:old${SVCS[$i]}" ] || return 1; done; }

echo "### 1) SHA pedido via SSH, caminho feliz (com arquivo NÃO rastreado no clone)"
reset "$C1"; echo segredo > "$T/code/untracked.txt"; export SSH_ORIGINAL_COMMAND="deploy $C2"; run main
chk "exit 0" '[ "$(rc)" = 0 ]'; chk "clone exatamente no SHA pedido (c2, não c3)" '[ "$(head_)" = "$C2" ]'
chk "GIT_SHA=c2 no serviço" '[ "$(cat "$T/st/gitsha")" = "$C2" ]'
chk "build NÃO usa o clone (contexto é um diretório temporário)" '! grep "^BUILDCTX" "$T/log" | grep -q "$T/code"'
chk "arquivo não rastreado NÃO entrou no contexto de build" '! grep "^BUILDCTX" "$T/log" | grep -q untracked.txt'
chk "os 4 serviços rodam a imagem nova (label = c2)" 'for v in "${SVCS[@]}"; do [ "$(rotulo "$(svc "$v")")" = "$C2" ] || exit 1; done'
chk ":anterior = a imagem que estava rodando (4 serviços)" 'for i in 0 1 2 3; do [ "$(img "easypanel/apps/garimpo${SUFS[$i]}:anterior")" = "sha256:old${SVCS[$i]}" ] || exit 1; done'
chk "backup antes da troca" '[ $(grep -n "npm run backup" "$T/log" | head -1 | cut -d: -f1) -lt $(grep -n "service update" "$T/log" | head -1 | cut -d: -f1) ]'
chk "nada destrutivo (rm/prune/down)" '! grep -qE "docker (system|image) prune|docker rm|stack rm|service rm" "$T/log"'
echo "### 2) reexecutar o MESMO commit não perde :anterior"
# shellcheck disable=SC2034  # usada dentro do chk (eval)
antes=$(img easypanel/apps/garimpo:anterior); export SSH_ORIGINAL_COMMAND="deploy $C2"; run main
chk "exit 0" '[ "$(rc)" = 0 ]'; chk ":anterior continua sendo a versão antiga" '[ "$(img easypanel/apps/garimpo:anterior)" = "$antes" ] && [ "$antes" = sha256:oldapps_garimpo ]'
echo "### 3) commit fora de origin/main (branch solta)"
reset "$C2"; (cd "$T/w" && git checkout -q -b solta && echo x > g && git add -A && git commit -qm solta && git push -q origin solta 2>/dev/null); SOLTO=$(git -C "$T/w" rev-parse HEAD)
export SSH_ORIGINAL_COMMAND="deploy $SOLTO"; run main
chk "recusa (exit 1)" '[ "$(rc)" = 1 ]'; chk "nenhum build/serviço tocado" '! grep -qE "docker (build|service)" "$T/log"'; chk "clone intacto" '[ "$(head_)" = "$C2" ]'
echo "### 4) clone já à frente do SHA pedido"
reset "$C3"; export SSH_ORIGINAL_COMMAND="deploy $C2"; run main
chk "recusa (exit 1) com mensagem" '[ "$(rc)" = 1 ] && grep -q "à frente" "$T/out"'; chk "nada buildado" '! grep -q "docker build" "$T/log"'; chk "clone permanece em c3" '[ "$(head_)" = "$C3" ]'
echo "### 5) clone com alteração em arquivo rastreado"
reset "$C1"; echo sujo >> "$T/code/f"; export SSH_ORIGINAL_COMMAND="deploy $C2"; run main
chk "recusa (exit 1) com mensagem" '[ "$(rc)" = 1 ] && grep -q "alterações locais" "$T/out"'; chk "nada buildado" '! grep -q "docker build" "$T/log"'
echo "### 6) comandos SSH inválidos"
for cmd in 'rm -rf /' "deploy $C2; id" 'deploy abc' "deploy ${C2^^}"; do reset "$C1"; export SSH_ORIGINAL_COMMAND="$cmd"; run main; chk "recusa '$cmd' (exit 2)" '[ "$(rc)" = 2 ]'; done
reset "$C1"; export SSH_ORIGINAL_COMMAND="deploy"; run main
chk "'deploy' sem SHA: aviso e publica a ponta (c3)" '[ "$(rc)" = 0 ] && grep -q AVISO "$T/out" && [ "$(head_)" = "$C3" ]'
echo "### 7) build falha por completo: nada muda"
reset "$C1"; export SSH_ORIGINAL_COMMAND="deploy $C3" FALHA_BUILD=1; run main
chk "exit != 0" '[ "$(rc)" != 0 ]'; chk "nenhum service update" '! grep -q "service update" "$T/log"'; chk "clone voltou para c1" '[ "$(head_)" = "$C1" ]'
chk ":latest intactas e sem :anterior" 'latest_antigos && [ -z "$(img easypanel/apps/garimpo:anterior)" ]'
echo "### 7b) build falha PELA METADE (rastro quebra, sistema compila): :latest e :anterior não são contaminadas"
reset "$C1"; export SSH_ORIGINAL_COMMAND="deploy $C2" FALHA_BUILD_SVC=rastro; run main
chk "exit != 0, nada trocado" '[ "$(rc)" != 0 ] && ! grep -q "service update" "$T/log"'
chk ":latest dos 4 continuam as antigas (o build novo do sistema NÃO virou :latest)" 'latest_antigos'
chk "sem :anterior inventada" '[ -z "$(img easypanel/apps/garimpo:anterior)" ]'
unset FALHA_BUILD_SVC; : > "$T/log"; run main
chk "deploy seguinte funciona (exit 0)" '[ "$(rc)" = 0 ]'
chk ":anterior = a versão que estava no ar (e não o build que falhou)" '[ "$(img easypanel/apps/garimpo:anterior)" = sha256:oldapps_garimpo ]'
echo "### 7c) :latest difere do que está rodando (ex.: build anterior contaminou): :anterior vem da imagem RODANDO"
reset "$C1"; echo "sha256:contaminada" > "$T/st/img_easypanel_apps_garimpo_latest"; echo X > "$T/st/lab_sha256_contaminada"
export SSH_ORIGINAL_COMMAND="deploy $C2"; run main
chk "exit 0" '[ "$(rc)" = 0 ]'; chk ":anterior = imagem que rodava (não a :latest contaminada)" '[ "$(img easypanel/apps/garimpo:anterior)" = sha256:oldapps_garimpo ]'
echo "### 8) healthcheck falha: rollback automático VERIFICADO"
reset "$C1"; export SSH_ORIGINAL_COMMAND="deploy $C2" SAUDE_NOVA_RUIM=1; run main
chk "exit 1" '[ "$(rc)" = 1 ]'; chk "mensagem 'ROLLBACK COMPLETO e verificado'" 'grep -q "ROLLBACK COMPLETO e verificado" "$T/out"'
chk "os 4 serviços voltaram à imagem antiga" 'todos_antigos'; chk ":latest restaurada" 'latest_antigos'
chk "GIT_SHA voltou para c1" '[ "$(cat "$T/st/gitsha")" = "$C1" ]'; chk "clone de volta em c1" '[ "$(head_)" = "$C1" ]'
echo "### 9) site fora do ar só na versão nova: também reverte"
reset "$C1"; export SSH_ORIGINAL_COMMAND="deploy $C2" SITE_NOVA_RUIM=1; run main
chk "exit 1 e rollback verificado" '[ "$(rc)" = 1 ] && grep -q "ROLLBACK COMPLETO" "$T/out" && todos_antigos'
echo "### 10) rollback FALHA em um serviço: estado parcial (exit 70) e lista o serviço"
reset "$C1"; export SSH_ORIGINAL_COMMAND="deploy $C2" SAUDE_NOVA_RUIM=1 FALHA_UPDATE_REVERT=apps_garimpo-voz; run main
chk "exit 70" '[ "$(rc)" = 70 ]'; chk "mensagem 'ESTADO PARCIAL'" 'grep -q "ESTADO PARCIAL" "$T/out"'
chk "diz qual serviço não voltou" 'grep -q "apps_garimpo-voz: o rollback do serviço falhou" "$T/out"'; chk "NÃO diz que o rollback foi completo" '! grep -q "ROLLBACK COMPLETO" "$T/out"'
echo "### 11) a troca quebra no meio (voz falha ao atualizar): reverte o que trocou"
reset "$C1"; export SSH_ORIGINAL_COMMAND="deploy $C2" FALHA_UPDATE_NOVA=apps_garimpo-voz; run main
chk "exit 1 e rollback verificado" '[ "$(rc)" = 1 ] && grep -q "ROLLBACK COMPLETO" "$T/out"'; chk "todos de volta à imagem antiga" 'todos_antigos'; chk "clone em c1" '[ "$(head_)" = "$C1" ]'
echo "### 12) sem container rodando nem :anterior e o healthcheck falha: não finge rollback"
reset "$C1"; export SSH_ORIGINAL_COMMAND="deploy $C2" NO_CONTAINER=1 SITE_SEMPRE_RUIM=1; run main
chk "exit 70 (estado parcial)" '[ "$(rc)" = 70 ]'; chk "diz que não há imagem anterior" 'grep -q "não há imagem anterior" "$T/out"'
echo "### 12b) serviço esperado FALTA e existe um parecido (apps_garimpo-extra): o healthcheck não pode passar"
reset "$C1"; export SSH_ORIGINAL_COMMAND="deploy $C2" FALTA_SERVICO=apps_garimpo-voz EXTRA_SERVICO=apps_garimpo-extra; run main
chk "NÃO conclui o deploy (exit != 0)" '[ "$(rc)" != 0 ] && ! grep -q "Deploy concluído" "$T/out"'
chk "healthcheck reprovou a troca" 'grep -q "healthcheck falhou depois da troca" "$T/out"'
echo "### 12c) só havia :anterior (sem container rodando antes): recuperação NÃO é declarada verificada"
reset "$C1"; for i in 0 1 2 3; do echo "sha256:ant${SVCS[$i]}" > "$T/st/img_$(echo "easypanel/apps/garimpo${SUFS[$i]}:anterior" | tr '/:@' '___')"; echo velha > "$T/st/lab_sha256_ant${SVCS[$i]}"; done
export SSH_ORIGINAL_COMMAND="deploy $C2" NO_CONTAINER=1 SAUDE_NOVA_RUIM=1; run main
chk "exit 70" '[ "$(rc)" = 70 ]'; chk "diz 'recuperação sem confirmação' por serviço" '[ $(grep -c "recuperação sem confirmação" "$T/out") = 4 ]'
chk "NÃO diz 'ROLLBACK COMPLETO e verificado'" '! grep -q "ROLLBACK COMPLETO" "$T/out"'; chk "mesmo assim recolocou o :anterior no ar (recuperação tentada)" '[ "$(svc apps_garimpo)" = sha256:antapps_garimpo ]'
echo "### 13) backup falha: só avisa e segue"
reset "$C1"; export SSH_ORIGINAL_COMMAND="deploy $C2" BACKUP_FALHA=1; run main
chk "exit 0 e aviso" '[ "$(rc)" = 0 ] && grep -q "backup do banco falhou" "$T/out"'
echo "### 14) sem container do sistema: pula backup, preserva :anterior"
reset "$C1"; echo guardada > "$T/st/img_easypanel_apps_garimpo_anterior"; export SSH_ORIGINAL_COMMAND="deploy $C2" NO_CONTAINER=1; run main
chk "exit 0, backup pulado" '[ "$(rc)" = 0 ] && grep -q "backup pulado" "$T/out"'; chk ":anterior preservada (não sobrescrita)" '[ "$(img easypanel/apps/garimpo:anterior)" = guardada ]'
echo "### 15) trava: segundo deploy em paralelo"
reset "$C1"; export SSH_ORIGINAL_COMMAND="deploy $C2"
( exec 9>"$T/lock"; flock -n 9; run main; chk "exit 75 e nada tocado" '[ "$(rc)" = 75 ] && ! grep -q docker "$T/log"' )
echo "### 16) uso manual sem SSH: [branch] [sha]"
reset "$C1"; unset SSH_ORIGINAL_COMMAND; run main "$C2"
chk "exit 0 e clone em c2" '[ "$(rc)" = 0 ] && [ "$(head_)" = "$C2" ]'
chk "diretório de build temporário é removido" '! ls /tmp/garimpo-build.* >/dev/null 2>&1'
echo; [ "$FALHAS" = 0 ] && echo "TODOS OS TESTES OK" || echo "$FALHAS FALHAS"; rm -rf "$T"
