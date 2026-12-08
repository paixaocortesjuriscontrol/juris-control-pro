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
