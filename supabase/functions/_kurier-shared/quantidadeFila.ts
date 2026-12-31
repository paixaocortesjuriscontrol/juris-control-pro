// Leitura única da fila do Kurier (quantas publicações aguardam retirada por login).
// Usada pelo botão da tela de logins e pelo registro ao fim da busca automática.
// A consulta só lê o número: não retira nem confirma publicações.
import { buildKurierAuthHeaders, buildKurierUrl, decryptKurier } from "./crypto.ts";
import { fetchKurierViaHostinger } from "./kurierProxy.ts";

export type CredencialFila = { id: string; login: string; senha_encrypted: string | null };

export type FilaLogin = {
  credencial_id: string;
  login: string;
  /** null = o Kurier não informou um número reconhecível; nunca tratar como zero. */
  total: number | null;
  http?: number;
  erro?: string;
};

export type FilaRestante = {
  consultado_em: string;
  /** Soma só dos logins que responderam; null quando nenhum respondeu. */
  total_geral: number | null;
  logins_sem_resposta: number;
  por_login: FilaLogin[];
};

const CAMPOS_TOTAL = [
  "total",
  "quantidade",
  "quantidadedisponivel",
  "quantidadepublicacoesdisponiveis",
  "qtd",
  "count",
];

function inteiroNaoNegativo(valor: unknown): number | null {
  if (typeof valor === "number") return Number.isInteger(valor) && valor >= 0 ? valor : null;
  if (typeof valor === "string" && /^\d+$/.test(valor.trim())) return Number(valor.trim());
  return null;
}

/** Converte o corpo devolvido pelo Kurier em número; formato desconhecido vira null. */
export function lerTotalFila(texto: string): number | null {
  const limpo = String(texto ?? "").trim();
  if (!limpo) return null;
  const direto = inteiroNaoNegativo(limpo);
  if (direto !== null) return direto;
  let json: unknown;
  try { json = JSON.parse(limpo); } catch { return null; }
  const simples = inteiroNaoNegativo(json);
  if (simples !== null) return simples;
  if (!json || typeof json !== "object" || Array.isArray(json)) return null;
  const entradas = Object.entries(json as Record<string, unknown>);
  for (const campo of CAMPOS_TOTAL) {
    const achado = entradas.find(([k]) => k.toLowerCase() === campo);
    if (achado) {
      const n = inteiroNaoNegativo(achado[1]);
      if (n !== null) return n;
    }
  }
  return null;
}

type Resposta = { status: number; texto: string };
type Buscar = (cred: CredencialFila) => Promise<Resposta>;

function comLimite<T>(promessa: Promise<T>, ms: number): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const limite = new Promise<never>((_, rejeitar) => {
    timer = setTimeout(() => rejeitar(new Error("Kurier não respondeu a tempo")), ms);
  });
  return Promise.race([promessa, limite]).finally(() => clearTimeout(timer));
}

export function buscarFilaNoKurier(admin: { from: (t: string) => any }, baseUrl: string): Buscar {
  return async (cred) => {
    const senha = await decryptKurier(String(cred.senha_encrypted));
    const url = buildKurierUrl(baseUrl, "/api/KJuridico/ConsultarQuantidadePublicacoesDisponiveis", {});
    const resp = await fetchKurierViaHostinger(admin, url, { headers: buildKurierAuthHeaders(cred.login, senha) });
    return { status: resp.status, texto: await resp.text() };
  };
}

export async function consultarFilaKurier(
  creds: CredencialFila[],
  buscar: Buscar,
  opts: { porLoginMs?: number; totalMs?: number } = {},
): Promise<FilaRestante> {
  const porLoginMs = opts.porLoginMs ?? 10_000;
  const fim = Date.now() + (opts.totalMs ?? 60_000);
  const por_login: FilaLogin[] = [];
  for (const cred of creds) {
    const base = { credencial_id: cred.id, login: cred.login };
    const restante = fim - Date.now();
    if (restante <= 0) {
      por_login.push({ ...base, total: null, erro: "Consulta interrompida por tempo" });
      continue;
    }
    try {
      const { status, texto } = await comLimite(buscar(cred), Math.min(porLoginMs, restante));
      if (status < 200 || status >= 300) {
        const motivo = status === 401 || status === 403 ? "login ou senha recusados pela Kurier" : "falha na Kurier";
        por_login.push({ ...base, total: null, http: status, erro: `HTTP ${status} — ${motivo}` });
        continue;
      }
      const total = lerTotalFila(texto);
      por_login.push(total === null
        ? { ...base, total, http: status, erro: `Resposta não reconhecida: ${texto.trim().slice(0, 80) || "vazia"}` }
        : { ...base, total, http: status });
    } catch (e) {
      por_login.push({ ...base, total: null, erro: String((e as Error)?.message ?? e).slice(0, 200) });
    }
  }
  const respondidos = por_login.filter((r) => r.total !== null);
  return {
    consultado_em: new Date().toISOString(),
    total_geral: respondidos.length ? respondidos.reduce((s, r) => s + (r.total as number), 0) : null,
    logins_sem_resposta: por_login.length - respondidos.length,
    por_login,
  };
}

/**
 * A fila de um login só acabou quando o Kurier devolveu menos que o seu limite
 * por chamada E tudo o que ele devolveu coube na fatia processada. Sem a segunda
 * condição, devolver 30 e processar 5 encerrava o login com 25 na fila.
 */
export function filaEsvaziou(recebidasDaApi: number, fatiaProcessada: number, limiteApi: number): boolean {
  return recebidasDaApi < limiteApi && recebidasDaApi <= fatiaProcessada;
}

/** Etapas seguidas sem nenhuma confirmação: o Kurier está repetindo os mesmos itens. */
export const MAX_ETAPAS_SEM_CONFIRMAR = 2;

export function etapasSemConfirmar(anteriores: number, recebidas: number, confirmadas: number): number {
  return recebidas > 0 && confirmadas === 0 ? anteriores + 1 : 0;
}
