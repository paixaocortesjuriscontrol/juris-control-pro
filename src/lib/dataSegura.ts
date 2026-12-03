/** Converte um valor de data em Date válida (ano 1000–9999), ou null. Evita RangeError de toISOString com datas digitadas errado (ex.: ano 22027). */
export function dataSegura(valor: string | number | Date | null | undefined): Date | null {
  if (valor === null || valor === undefined || valor === "") return null;
  const d = valor instanceof Date ? valor : new Date(valor);
  const t = d.getTime();
  if (Number.isNaN(t)) return null;
  const ano = d.getUTCFullYear();
  if (ano < 1000 || ano > 9999) return null;
  return d;
}

/** Ano permitido para datas de atividades (mesma regra do banco). */
export function anoDataPermitido(valor: string | Date | null | undefined): boolean {
  const d = dataSegura(valor ?? null);
  if (!d) return false;
  const ano = d.getUTCFullYear();
  return ano >= 2000 && ano <= 2100;
}
