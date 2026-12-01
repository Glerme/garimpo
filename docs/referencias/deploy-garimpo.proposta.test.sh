#!/usr/bin/env bash
# Roda a proposta contra git real e docker/curl falsos: bash docs/referencias/deploy-garimpo.proposta.test.sh
# Teste da proposta: git real (origin + clone), docker/curl falsos que gravam o que foi chamado.
S="$(cd "$(dirname "$0")" && pwd)/deploy-garimpo.proposta.sh"
T=$(mktemp -d); export T
mkdir -p $T/bin $T/st
cat > $T/bin/docker <<'D'
#!/usr/bin/env bash
echo "docker $*" >> "$T/log"
lab(){ echo "$T/st/lab_$(echo "$1" | tr '/:' '__')"; }
case "$1 $2" in
  "image inspect") [ -f "$(lab "$3")" ] && cat "$(lab "$3")" || exit 1; exit 0;;
  "ps -q") [ "${NO_CONTAINER:-0}" = 1 ] || echo abc123; exit 0;;
  "service inspect") echo "RASTRO_TOKEN=rt"; echo "WHATSAPP_TOKEN=wt"; echo "VOZ_TOKEN=vt"; exit 0;;
  "service ls") if [ "${REPLICAS_RUIM:-0}" = 1 ]; then n=0; else n=1; fi
      for s in apps_garimpo apps_garimpo-rastro apps_garimpo-whatsapp apps_garimpo-voz; do echo "$s $n/1"; done; exit 0;;
  "exec abc123") [ "${BACKUP_FALHA:-0}" = 1 ] && exit 1; exit 0;;
esac
case "$1" in
  tag) [ -f "$(lab "$2")" ] || exit 1; cp "$(lab "$2")" "$(lab "$3")"; exit 0;;
  build) [ "${FALHA_BUILD:-0}" = 1 ] && exit 1
     rev=$(echo "$*" | grep -o 'revision=[0-9a-f]*' | cut -d= -f2); tag=$(echo "$*" | sed 's/.* -t \([^ ]*\) .*/\1/'); echo "$rev" > "$(lab "$tag")"; exit 0;;
  service) [ "${FALHA_UPDATE:-0}" = 1 ] && [[ "$*" != *"--force --image easypanel/apps/garimpo-rastro"* ]] && exit 1; exit 0;;
esac
exit 0
D
cat > $T/bin/curl <<'C'
#!/usr/bin/env bash
echo "curl $*" >> "$T/log"; [ "${SITE_FORA:-0}" = 1 ] && exit 22; exit 0
C
cat > $T/bin/sleep <<'C'
#!/usr/bin/env bash
exit 0
C
chmod +x $T/bin/*
export PATH=$T/bin:$PATH GARIMPO_LOCK=$T/lock GARIMPO_CODE=$T/code GARIMPO_HEALTH_TENTATIVAS=3 GARIMPO_HEALTH_INTERVALO=0
git init -q --bare -b main $T/origin.git
git clone -q $T/origin.git $T/w 2>/dev/null; cd $T/w; git config user.email t@t; git config user.name t; git checkout -q -B main
mkdir -p servicos/rastro servicos/whatsapp servicos/voz
c(){ echo "$1" > f; git add -A; git commit -qm "$1"; git push -q origin main 2>/dev/null; git rev-parse HEAD; }
C1=$(c c1); C2=$(c c2); C3=$(c c3)
git clone -q $T/origin.git $T/code; (cd $T/code; git config user.email t@t; git config user.name t; git reset -q --hard $C1)
for i in "" -rastro -whatsapp -voz; do echo old > "$T/st/lab_easypanel_apps_garimpo${i}_latest"; done
reset(){ (cd $T/code && git reset -q --hard "$1" && git clean -qfd); : > $T/log; unset NO_CONTAINER BACKUP_FALHA FALHA_BUILD FALHA_UPDATE REPLICAS_RUIM SITE_FORA SSH_ORIGINAL_COMMAND; }
run(){ bash $S "$@" > $T/out 2>&1; echo $? > $T/rc; }
chk(){ if eval "$2"; then echo "  ok  - $1"; else echo "  FALHOU - $1"; FALHAS=$((FALHAS+1)); fi; }
FALHAS=0; head_(){ git -C $T/code rev-parse HEAD; }; rc(){ cat $T/rc; }
echo "### 1) SHA pedido via SSH, caminho feliz"
reset $C1; export SSH_ORIGINAL_COMMAND="deploy $C2"; run main
chk "exit 0" '[ "$(rc)" = 0 ]'; chk "clone ficou exatamente no SHA pedido (c2, não c3)" '[ "$(head_)" = "$C2" ]'
chk "GIT_SHA=c2 injetado" 'grep -q "GIT_SHA=$C2 apps_garimpo" $T/log'
chk ":anterior regravada (versão no ar era outra)" 'grep -q "docker tag easypanel/apps/garimpo:latest easypanel/apps/garimpo:anterior" $T/log'
chk "imagens com label do commit" 'grep -q "revision=$C2" $T/log'
chk "backup chamado" 'grep -q "docker exec abc123 npm run backup" $T/log'
chk "backup antes da troca dos serviços" '[ $(grep -n "npm run backup" $T/log | head -1 | cut -d: -f1) -lt $(grep -n "service update" $T/log | head -1 | cut -d: -f1) ]'
chk "healthcheck HTTP chamado" 'grep -q "^curl .*garimpo.glerme.com/entrar" $T/log'
chk "nada de rm/prune/down" '! grep -qE "docker (system|image) prune|docker rm|stack rm|service rm" $T/log'
echo "### 2) reexecutar o MESMO commit não perde :anterior"
: > $T/log; export SSH_ORIGINAL_COMMAND="deploy $C2"; run main
chk "exit 0" '[ "$(rc)" = 0 ]'; chk "não retaguea :anterior" '! grep -q ":anterior" $T/log'
echo "### 3) commit fora de origin/main (branch solta)"
reset $C2; (cd $T/w && git checkout -q -b solta && echo x > g && git add -A && git commit -qm solta && git push -q origin solta 2>/dev/null); SOLTO=$(git -C $T/w rev-parse HEAD)
export SSH_ORIGINAL_COMMAND="deploy $SOLTO"; run main
chk "recusa (exit 1)" '[ "$(rc)" = 1 ]'; chk "nenhum build/serviço tocado" '! grep -qE "docker (build|service)" $T/log'; chk "clone intacto" '[ "$(head_)" = "$C2" ]'
echo "### 4) clone já à frente do SHA pedido"
reset $C3; export SSH_ORIGINAL_COMMAND="deploy $C2"; run main
chk "recusa (exit 1)" '[ "$(rc)" = 1 ]'; chk "mensagem 'à frente'" 'grep -q "à frente" $T/out'; chk "nada buildado" '! grep -q "docker build" $T/log'; chk "clone volta/permanece em c3" '[ "$(head_)" = "$C3" ]'
echo "### 5) clone com alteração local"
reset $C1; echo sujo >> $T/code/f; export SSH_ORIGINAL_COMMAND="deploy $C2"; run main
chk "recusa (exit 1)" '[ "$(rc)" = 1 ]'; chk "mensagem 'alterações locais'" 'grep -q "alterações locais" $T/out'; chk "nada buildado" '! grep -q "docker build" $T/log'; (cd $T/code && git checkout -q -- f)
echo "### 6) comandos SSH inválidos"
for cmd in 'rm -rf /' "deploy $C2; id" 'deploy abc' "deploy ${C2^^}"; do reset $C1; export SSH_ORIGINAL_COMMAND="$cmd"; run main; chk "recusa '$cmd' (exit 2)" '[ "$(rc)" = 2 ]'; done
reset $C1; export SSH_ORIGINAL_COMMAND="deploy"; run main
chk "'deploy' sem SHA: aviso e publica a ponta (c3)" '[ "$(rc)" = 0 ] && grep -q AVISO $T/out && [ "$(head_)" = "$C3" ]'
echo "### 7) build falha: nada trocado, clone volta ao commit anterior"
reset $C1; export SSH_ORIGINAL_COMMAND="deploy $C3" FALHA_BUILD=1; run main
chk "exit != 0" '[ "$(rc)" != 0 ]'; chk "nenhum service update" '! grep -q "service update" $T/log'; chk "clone voltou para c1" '[ "$(head_)" = "$C1" ]'
echo "### 8) healthcheck falha: rollback automático"
reset $C1; for i in "" -rastro -whatsapp -voz; do echo old > "$T/st/lab_easypanel_apps_garimpo${i}_latest"; echo velho > "$T/st/lab_easypanel_apps_garimpo${i}_anterior"; done
export SSH_ORIGINAL_COMMAND="deploy $C2" SITE_FORA=1; run main
chk "exit 1" '[ "$(rc)" = 1 ]'; chk "mensagem de rollback" 'grep -q ROLLBACK $T/out'
chk "volta :anterior para :latest nos 4" '[ $(grep -c "docker tag easypanel/apps/garimpo[a-z-]*:anterior easypanel/apps/garimpo[a-z-]*:latest" $T/log) = 4 ]'
chk "GIT_SHA do rollback = c1 (anterior)" 'grep -q "GIT_SHA=$C1 apps_garimpo" $T/log'
chk "clone de volta em c1" '[ "$(head_)" = "$C1" ]'
echo "### 9) réplicas ruins: também falha e reverte"
reset $C1; export SSH_ORIGINAL_COMMAND="deploy $C2" REPLICAS_RUIM=1; run main
chk "exit 1" '[ "$(rc)" = 1 ]'; chk "rollback" 'grep -q ROLLBACK $T/out'
echo "### 10) backup falha: só avisa e segue"
reset $C1; export SSH_ORIGINAL_COMMAND="deploy $C2" BACKUP_FALHA=1; run main
chk "exit 0" '[ "$(rc)" = 0 ]'; chk "aviso do backup" 'grep -q "backup do banco falhou" $T/out'
echo "### 11) sem container do sistema: pula backup"
reset $C1; export SSH_ORIGINAL_COMMAND="deploy $C2" NO_CONTAINER=1; run main
chk "exit 0" '[ "$(rc)" = 0 ]'; chk "backup pulado" 'grep -q "backup pulado" $T/out'
echo "### 12) trava: segundo deploy em paralelo"
reset $C1; export SSH_ORIGINAL_COMMAND="deploy $C2"
( exec 9>$T/lock; flock -n 9; run main; chk "exit 75" '[ "$(rc)" = 75 ]'; chk "nada tocado" '! grep -q docker $T/log' )
echo "### 13) uso manual sem SSH: [branch] [sha]"
reset $C1; unset SSH_ORIGINAL_COMMAND; run main $C2
chk "exit 0 e clone em c2" '[ "$(rc)" = 0 ] && [ "$(head_)" = "$C2" ]'
echo; [ "$FALHAS" = 0 ] && echo "TODOS OS TESTES OK" || echo "$FALHAS FALHAS"; rm -rf $T
