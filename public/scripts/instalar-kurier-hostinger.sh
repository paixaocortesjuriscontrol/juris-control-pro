#!/usr/bin/env bash
# Instala o proxy Kurier separado, sem alterar o proxy do DJEN.
# Uso na Hostinger, como root, na pasta com os dois arquivos:
#   bash instalar-kurier-hostinger.sh
# O token é reaproveitado do serviço DJEN Cadernos já instalado.
set -euo pipefail
DIR=/opt/kurier-proxy
DYN=/root/traefik-dynamic
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
SERVICE_FILE=/etc/systemd/system/djen-cadernos.service

if [ -z "${PROXY_TOKEN:-}" ] && [ -f "$SERVICE_FILE" ]; then
  PROXY_TOKEN="$(sed -n 's/^Environment=PROXY_TOKEN=//p' "$SERVICE_FILE" | head -1)"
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

docker restart root-traefik-1 >/dev/null
for i in $(seq 1 20); do
  if curl -fsS https://djen-hostinger.juriscontrol.adv.br/kurier/health; then echo; break; fi
  sleep 1
done
echo "Proxy Kurier instalado. Nenhuma senha ou token foi exibido."
