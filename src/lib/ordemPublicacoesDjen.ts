export type OrdemPublicacoesDjen =
  | "captura_desc" | "captura_asc" | "disp_desc" | "disp_asc" | "pub_desc" | "pub_asc" | "processo";

export const OPCOES_ORDEM_DJEN: { value: OrdemPublicacoesDjen; label: string }[] = [
  { value: "captura_desc", label: "Capturadas mais recentes" },
  { value: "captura_asc", label: "Capturadas mais antigas" },
  { value: "disp_desc", label: "Disponibilizações mais recentes" },
  { value: "disp_asc", label: "Disponibilizações mais antigas" },
  { value: "pub_desc", label: "Publicações mais recentes" },
  { value: "pub_asc", label: "Publicações mais antigas" },
  { value: "processo", label: "Número do processo" },
];

/** Valor salvo inválido ou ausente volta para a ordem padrão (captura mais recente). */
export function normalizarOrdemDjen(v: unknown): OrdemPublicacoesDjen {
  return OPCOES_ORDEM_DJEN.some((o) => o.value === v) ? (v as OrdemPublicacoesDjen) : "captura_desc";
}

/** Coluna e direção para ordenar no banco (consultas diretas, fora da RPC). */
export function colunaOrdemDjen(ordem: OrdemPublicacoesDjen): { coluna: string; asc: boolean } {
  switch (ordem) {
    case "captura_asc": return { coluna: "created_at", asc: true };
    case "disp_desc": return { coluna: "data_disponibilizacao", asc: false };
    case "disp_asc": return { coluna: "data_disponibilizacao", asc: true };
    case "pub_desc": return { coluna: "data_publicacao", asc: false };
    case "pub_asc": return { coluna: "data_publicacao", asc: true };
    case "processo": return { coluna: "processo_numero", asc: true };
    default: return { coluna: "created_at", asc: false };
  }
}

type LinhaOrdenavel = {
  created_at?: string | null; data_disponibilizacao?: string | null;
  data_publicacao?: string | null; processo_numero?: string | null;
};

/** Ordena no navegador com a mesma regra do servidor (processo por dígitos; desempate captura mais recente). */
export function ordenarPublicacoesDjen<T extends LinhaOrdenavel>(lista: T[], ordem: OrdemPublicacoesDjen): T[] {
  const t = (v?: string | null) => (v ? new Date(v).getTime() || 0 : 0);
  const desempate = (a: T, b: T) => t(b.created_at) - t(a.created_at);
  const dig = (v?: string | null) => (v || "").replace(/\D/g, "");
  return [...lista].sort((a, b) => {
    let r = 0;
    switch (ordem) {
      case "captura_asc": r = t(a.created_at) - t(b.created_at); break;
      case "disp_desc": r = t(b.data_disponibilizacao) - t(a.data_disponibilizacao); break;
      case "disp_asc": r = t(a.data_disponibilizacao) - t(b.data_disponibilizacao); break;
      case "pub_desc": r = t(b.data_publicacao) - t(a.data_publicacao); break;
      case "pub_asc": r = t(a.data_publicacao) - t(b.data_publicacao); break;
      case "processo": {
        const da = dig(a.processo_numero), db = dig(b.processo_numero);
        if (!da !== !db) return da ? -1 : 1;
        r = da.localeCompare(db);
        break;
      }
      default: return desempate(a, b);
    }
    return r || desempate(a, b);
  });
}
