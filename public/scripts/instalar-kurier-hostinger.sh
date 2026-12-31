#!/usr/bin/env bash
# Instala o proxy Kurier separado, sem alterar o proxy do DJEN.
# Uso na Hostinger, como root, na pasta com os dois arquivos:
#   bash instalar-kurier-hostinger.sh
# O token deve ser o mesmo gravado em djen_proxy_pool (linha djen-hostinger).
# Sem PROXY_TOKEN no ambiente, procura nos serviços djen/proxy antes de qualquer outro.
set -euo pipefail
DIR=/opt/kurier-proxy
DYN=/root/traefik-dynamic
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
if [ -z "${PROXY_TOKEN:-}" ]; then
  for SVC in /etc/systemd/system/*djen*.service /etc/systemd/system/*proxy*.service /etc/systemd/system/*.service; do
    [ -f "$SVC" ] || continue
    PROXY_TOKEN="$(grep -m1 '^Environment=PROXY_TOKEN=' "$SVC" 2>/dev/null | cut -d= -f2- || true)"
    [ -n "$PROXY_TOKEN" ] && break
  done
fi
if [ -z "${PROXY_TOKEN:-}" ]; then
  for TOKEN_FILE in /root/djen-proxy/.token /opt/djen-proxy/.token; do
    [ -f "$TOKEN_FILE" ] && PROXY_TOKEN="$(cat "$TOKEN_FILE")" && break
  done
fi
: "${PROXY_TOKEN:?Não encontrei o token da VPS. Defina PROXY_TOKEN com o token da Hostinger VPS 1.}"
command -v node >/dev/null
NODE=$(command -v node)
mkdir -p "$DIR"
cp "$SCRIPT_DIR/kurier-proxy-server.js" "$DIR/server.js"

cat > /etc/systemd/system/kurier-proxy.service <<UNIT
[Unit]
Description=Proxy Kurier via Hostinger
After=network.target
[Service]
Environment=PROXY_TOKEN=${PROXY_TOKEN}
Environment=PORT=8092
ExecStart=${NODE} ${DIR}/server.js
Restart=always
RestartSec=5
[Install]
WantedBy=multi-user.target
UNIT
systemctl daemon-reload
systemctl enable kurier-proxy >/dev/null
systemctl restart kurier-proxy

for i in $(seq 1 20); do
  if curl -fsS http://127.0.0.1:8092/kurier/health; then echo; break; fi
  sleep 1
done

[ -f "$DYN/djen.yml" ] || { echo "Não encontrei $DYN/djen.yml"; exit 1; }
cp "$DYN/djen.yml" "$DYN/djen.yml.bak.kurier.$(date +%Y%m%d%H%M%S)"
python3 - "$DYN/djen.yml" "$DYN/kurier-proxy.yml" <<'PY'
import re, sys
src = open(sys.argv[1]).read()
out = src.replace("https://host.docker.internal:8443", "http://host.docker.internal:8092")
out = re.sub(r"Host\(`([^`]+)`\)", r"Host(`\1`) && PathPrefix(`/kurier`)", out, count=1)
out = re.sub(r"^(    )([A-Za-z0-9_-]+):\s*$", r"\1\2-kurier:", out, flags=re.M)
out = re.sub(r"(service:\s*)([A-Za-z0-9_-]+)", r"\1\2-kurier", out)
out = re.sub(r"^\s*serversTransport:.*\n", "", out, flags=re.M)
open(sys.argv[2], "w").write(out)
PY

if systemctl is-active --quiet nginx; then
  systemctl stop nginx
  systemctl disable nginx >/dev/null 2>&1 || true
fi
docker restart root-traefik-1 >/dev/null || docker start root-traefik-1 >/dev/null
for i in $(seq 1 20); do
  if curl -fsS https://djen-hostinger.juriscontrol.adv.br/kurier/health; then echo; break; fi
  sleep 1
done
echo "Proxy Kurier instalado. Nenhuma senha ou token foi exibido."
