/** Quantos documentos a tela mostra por página. */
export const DOCUMENTOS_POR_PAGINA = 50;

/** Limpa o texto digitado para uso em filtros (remove curingas e separadores do filtro). */
export function termoBuscaDocumentos(texto: string): string {
  return (texto || "").replace(/[%_,()"\\*]/g, " ").replace(/\s+/g, " ").trim();
}

/**
 * Filtro "nome OU processo OU quem cadastrou" da busca de documentos.
 * Os IDs vêm de buscas curtas e limitadas, para a URL nunca ficar longa.
 */
export function filtroBuscaDocumentos(termo: string, processoIds: string[], usuarioIds: string[]): string {
  const partes = [`nome.ilike.%${termo}%`];
  if (processoIds.length) partes.push(`processo_id.in.(${processoIds.join(",")})`);
  if (usuarioIds.length) partes.push(`uploaded_by.in.(${usuarioIds.join(",")})`);
  return partes.join(",");
}

/** Intervalo (inclusive) pedido ao banco: uma linha a mais para saber se existe próxima página. */
export function intervaloPaginaDocumentos(pagina: number): [number, number] {
  const inicio = Math.max(0, pagina) * DOCUMENTOS_POR_PAGINA;
  return [inicio, inicio + DOCUMENTOS_POR_PAGINA];
}


/** Formatos realmente gravados em documentos.tipo (MIME), não tipos jurídicos. */
export const MIME_TIPOS_DOCUMENTO = {
  pdf: ["application/pdf"],
  word: [
    "application/msword",
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  ],
  excel: [
    "application/vnd.ms-excel",
    "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    "text/csv",
  ],
  imagem: ["image/png", "image/jpeg", "image/jpg"],
} as const;

export const TIPOS_DOCUMENTO_FILTRO = [
  { value: "all", label: "Todos os tipos" },
  { value: "pdf", label: "PDF" },
  { value: "word", label: "Word" },
  { value: "excel", label: "Excel" },
  { value: "imagem", label: "Imagem" },
  { value: "sem_tipo", label: "Sem tipo" },
  { value: "outros", label: "Outros" },
] as const;

const MIME_CONHECIDOS = Object.values(MIME_TIPOS_DOCUMENTO).flat();

type CondicaoTipoDocumento =
  | { operacao: "in" | "notIn"; valores: readonly string[] }
  | { operacao: "is" }
  | { operacao: "nenhuma" };

/** Condição aplicada no banco; "Outros" não engloba os documentos sem tipo. */
export function condicaoTipoDocumento(tipo: string): CondicaoTipoDocumento {
  if (tipo === "sem_tipo") return { operacao: "is" };
  if (tipo === "outros") return { operacao: "notIn", valores: MIME_CONHECIDOS };
  const valores = MIME_TIPOS_DOCUMENTO[tipo as keyof typeof MIME_TIPOS_DOCUMENTO];
  return valores ? { operacao: "in", valores } : { operacao: "nenhuma" };
}

const ROTULOS_TIPO_DOCUMENTO: Record<string, string> = {
  "application/pdf": "PDF",
  "application/msword": "Word",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document": "Word",
  "application/vnd.ms-excel": "Excel",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet": "Excel",
  "text/csv": "CSV",
  "image/png": "Imagem PNG",
  "image/jpeg": "Imagem JPEG",
  "image/jpg": "Imagem JPG",
  peticao: "Petição",
  contrato: "Contrato",
  procuracao: "Procuração",
  sentenca: "Sentença",
  acordao: "Acórdão",
  recurso: "Recurso",
  notificacao: "Notificação",
  certidao: "Certidão",
  comprovante: "Comprovante",
  outros: "Outros",
};

export function rotuloTipoDocumento(tipo: string | null): string {
  return tipo ? ROTULOS_TIPO_DOCUMENTO[tipo] || tipo : "Sem tipo";
}
