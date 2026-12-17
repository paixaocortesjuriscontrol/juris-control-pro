import { aplicarMascaraCnj, mascararCnjDigitacao } from "@/utils/cnjMask";

export type TipoProcessoNumero = "judicial" | "administrativo" | "outro";

export const OPCOES_TIPO_PROCESSO: Array<{ value: TipoProcessoNumero; label: string }> = [
  { value: "judicial", label: "Judicial" },
  { value: "administrativo", label: "Administrativo" },
  { value: "outro", label: "Outro" },
];

export function tipoProcessoNumeroValido(valor: unknown): valor is TipoProcessoNumero {
  return valor === "judicial" || valor === "administrativo" || valor === "outro";
}

export function placeholderNumeroProcesso(tipo: TipoProcessoNumero): string {
  if (tipo === "administrativo") return "14152.127256/2023-39";
  if (tipo === "outro") return "Digite o número em qualquer formato";
  return "0000000-00.0000.0.00.0000";
}

export function placeholderBuscaProcesso(tipo: TipoProcessoNumero): string {
  if (tipo === "administrativo") return "Número administrativo ou parte...";
  if (tipo === "outro") return "Número em qualquer formato ou parte...";
  return "Número CNJ ou parte...";
}

function conteudoApenasNumerico(valor: string): boolean {
  return /^[\d\s./-]*$/.test(valor);
}

/** Mantém a pesquisa por nomes utilizável mesmo quando o tipo escolhido é Judicial. */
export function formatarBuscaProcessoDigitacao(valor: string, tipo: TipoProcessoNumero): string {
  const bruto = String(valor ?? "");
  if (tipo !== "judicial" || !conteudoApenasNumerico(bruto)) return bruto;
  return mascararCnjDigitacao(bruto);
}

export function formatarBuscaProcessoAoSair(valor: string, tipo: TipoProcessoNumero): string {
  const bruto = String(valor ?? "");
  if (tipo !== "judicial" || !conteudoApenasNumerico(bruto)) return bruto;
  return aplicarMascaraCnj(bruto);
}

/** Variantes do número para localizar o cadastro sem impor CNJ aos demais tipos. */
export function variantesBuscaNumeroProcesso(valor: string, tipo: TipoProcessoNumero): string[] {
  const bruto = String(valor ?? "").trim();
  if (!bruto) return [];
  const digitos = bruto.replace(/\D/g, "");
  const variantes = tipo === "judicial"
    ? [aplicarMascaraCnj(bruto), bruto, digitos]
    : tipo === "administrativo" && digitos.length >= 4
      ? [bruto, digitos]
      : [bruto];
  return Array.from(new Set(variantes.filter(Boolean)));
}
