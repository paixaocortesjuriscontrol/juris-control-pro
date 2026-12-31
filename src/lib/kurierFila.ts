// Textos da fila do Kurier (quantas publicações aguardam retirada por login).
// "total: null" significa que o Kurier não informou; nunca é mostrado como zero.

export type FilaLoginKurier = {
  credencial_id: string;
  login: string;
  total: number | null;
  http?: number;
  erro?: string;
};

export type FilaKurier = {
  consultado_em: string;
  total_geral: number | null;
  logins_sem_resposta: number;
  por_login: FilaLoginKurier[];
};

export function dataHoraBrasilia(iso: string | null | undefined): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleString("pt-BR", {
    timeZone: "America/Sao_Paulo",
    day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit",
  });
}

export function textoTotalFila(fila: Pick<FilaKurier, "total_geral" | "logins_sem_resposta">): string {
  if (fila.total_geral === null) return "fila não informada pelo Kurier";
  const base = fila.total_geral === 0
    ? "nenhuma publicação na fila"
    : `${fila.total_geral} ${fila.total_geral === 1 ? "publicação" : "publicações"} ainda na fila`;
  return fila.logins_sem_resposta > 0
    ? `${base} (${fila.logins_sem_resposta} login(s) sem resposta)`
    : base;
}

export function filaValida(valor: unknown): FilaKurier | null {
  const v = valor as FilaKurier | null;
  if (!v || typeof v !== "object" || !Array.isArray(v.por_login) || typeof v.consultado_em !== "string") return null;
  return v;
}
