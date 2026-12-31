// Proxy Kurier — serviço separado, sem alterar o proxy do DJEN.
// Uso: PROXY_TOKEN=<token da VPS> PORT=8092 node kurier-proxy-server.js
const http = require('http');
const https = require('https');
const os = require('os');
const { URL } = require('url');

const PORT = parseInt(process.env.PORT || '8092', 10);
const PROXY_TOKEN = process.env.PROXY_TOKEN || '';
const KURIER_HOST = 'www.kurierservicos.com.br';
const KURIER_PATHS = new Set([
  '/wsservicos/api/KJuridico/ConsultarPublicacoes',
  '/wsservicos/api/KJuridico/ConsultarPublicacoesPersonalizado',
  '/wsservicos/api/KJuridico/ConsultarQuantidadePublicacoesDisponiveis',
  '/wsservicos/api/KJuridico/ConfirmarPublicacoes',
]);
if (!PROXY_TOKEN) { console.error('FATAL: PROXY_TOKEN não definido.'); process.exit(1); }

function corsHeaders() {
  return {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'content-type, x-proxy-token, authorization',
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
  };
}
function json(res, status, obj) {
  const body = JSON.stringify(obj);
  res.writeHead(status, { ...corsHeaders(), 'Content-Type': 'application/json; charset=utf-8', 'Content-Length': Buffer.byteLength(body) });
  res.end(body);
}
function ipLocal() {
  for (const items of Object.values(os.networkInterfaces())) {
    for (const item of items || []) if (item.family === 'IPv4' && !item.internal) return item.address;
  }
  return null;
}
function readBody(req, maxBytes = 5 * 1024 * 1024) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let total = 0;
    req.on('data', (chunk) => {
      total += chunk.length;
      if (total > maxBytes) { reject(new Error('payload_too_large')); req.destroy(); return; }
      chunks.push(chunk);
    });
    req.on('end', () => resolve(Buffer.concat(chunks)));
    req.on('error', reject);
  });
}
function targetFrom(parsedUrl) {
  const raw = String(parsedUrl.searchParams.get('url') || '');
  if (!raw || raw.length > 8192) return null;
  let target;
  try { target = new URL(raw); } catch (_) { return null; }
  if (target.protocol !== 'https:' || target.hostname !== KURIER_HOST) return null;
  if (!KURIER_PATHS.has(target.pathname) || target.username || target.password) return null;
  return target;
}

async function handleKurier(req, res, parsedUrl) {
  const token = String(req.headers['x-proxy-token'] || '').split(',').map((t) => t.trim()).find(Boolean) || '';
  if (token !== PROXY_TOKEN) return json(res, 401, { error: 'unauthorized' });
  if (req.method !== 'GET' && req.method !== 'POST') return json(res, 405, { error: 'method_not_allowed' });
  const target = targetFrom(parsedUrl);
  if (!target) return json(res, 403, { error: 'forbidden_kurier_target' });
  const authorization = String(req.headers.authorization || '');
  if (!authorization.startsWith('Basic ')) return json(res, 400, { error: 'basic_auth_required' });

  let body = null;
  if (req.method === 'POST') {
    try { body = await readBody(req); } catch (e) { return json(res, 413, { error: String((e && e.message) || e) }); }
  }
  const headers = {
    Authorization: authorization,
    Accept: 'application/json, text/plain, */*',
    'User-Agent': 'JurisControl-Kurier-Proxy/1.0',
    Connection: 'keep-alive',
  };
  if (req.method === 'POST') {
    headers['Content-Type'] = String(req.headers['content-type'] || 'application/json');
    headers['Content-Length'] = body.length;
  }

  const upstream = https.request({
    method: req.method,
    hostname: target.hostname,
    port: 443,
    path: target.pathname + target.search,
    headers,
    timeout: 180000,
  }, (upRes) => {
    res.writeHead(upRes.statusCode || 502, {
      ...corsHeaders(),
      'Content-Type': upRes.headers['content-type'] || 'application/json; charset=utf-8',
      'X-Kurier-Via': 'hostinger',
    });
    upRes.pipe(res);
  });
  upstream.on('timeout', () => upstream.destroy(new Error('upstream_timeout')));
  upstream.on('error', (err) => {
    if (res.headersSent) return res.destroy();
    json(res, 502, { error: 'upstream_error', code: err.code || null, message: err.message });
  });
  if (body) upstream.write(body);
  upstream.end();
}

http.createServer(async (req, res) => {
  if (req.method === 'OPTIONS') { res.writeHead(204, corsHeaders()); return res.end(); }
  let parsedUrl;
  try { parsedUrl = new URL(req.url, 'http://localhost'); } catch (_) { return json(res, 400, { error: 'invalid_url' }); }
  if (req.method === 'GET' && parsedUrl.pathname === '/kurier/health') {
    return json(res, 200, { ok: true, service: 'kurier-proxy', ip: ipLocal(), uptime_s: Math.floor(process.uptime()) });
  }
  if (parsedUrl.pathname === '/kurier') return handleKurier(req, res, parsedUrl);
  return json(res, 404, { error: 'not_found' });
}).listen(PORT, '0.0.0.0', () => console.log(`[kurier-proxy] ouvindo na porta ${PORT}`));
