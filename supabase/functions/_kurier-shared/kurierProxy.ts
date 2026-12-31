// Todas as chamadas ao Kurier saem pela Hostinger: o IP das Edge Functions
// está bloqueado pela Cloudflare do Kurier desde 29/12/2026.
// O serviço /kurier da VPS devolve a resposta original do Kurier, sem envelope.

export function buildKurierProxyUrl(baseUrl: string, targetUrl: string): string {
  const base = String(baseUrl || "").replace(/\/+$/, "");
  if (!/^https:\/\//i.test(base)) throw new Error("URL do proxy Kurier inválida");
  const target = new URL(targetUrl);
  if (target.protocol !== "https:" || target.hostname !== "www.kurierservicos.com.br") {
    throw new Error("Destino Kurier não permitido");
  }
  return `${base}/kurier?url=${encodeURIComponent(target.toString())}`;
}

type KurierProxyAdmin = {
  from: (table: string) => any;
};

export async function fetchKurierViaHostinger(
  admin: KurierProxyAdmin,
  targetUrl: string,
  init: { method?: "GET" | "POST"; headers?: Record<string, string>; body?: string } = {},
): Promise<Response> {
  const { data, error } = await admin
    .from("djen_proxy_pool")
    .select("base_url, token")
    .eq("enabled", true)
    .ilike("base_url", "%djen-hostinger%")
    .order("created_at", { ascending: true })
    .limit(1);

  if (error) throw new Error(`Falha ao localizar o proxy Kurier: ${error.message}`);
  const proxy = Array.isArray(data) ? data[0] : null;
  if (!proxy?.base_url || !proxy?.token) {
    throw new Error("Proxy Kurier da Hostinger não configurado no pool de proxies");
  }

  const resp = await fetch(buildKurierProxyUrl(proxy.base_url, targetUrl), {
    method: init.method ?? "GET",
    headers: {
      ...(init.headers ?? {}),
      "x-proxy-token": proxy.token,
    },
    body: init.body,
  });
  const recusa = mensagemRecusaProxy(resp.status, resp.headers.get("x-kurier-via"));
  if (recusa) {
    const corpo = await resp.text().catch(() => "");
    throw new Error(`${recusa}${corpo ? `: ${corpo.slice(0, 160)}` : ""}`);
  }
  return resp;
}

// Só a resposta que veio do Kurier traz "x-kurier-via". Sem ela, quem respondeu
// foi a VPS (token, rota ou serviço parado) e o erro não pode ser lido como
// login recusado pelo Kurier.
export function mensagemRecusaProxy(status: number, via: string | null): string | null {
  if (via) return null;
  return `Proxy da Hostinger não repassou a chamada ao Kurier (HTTP ${status})`;
}
