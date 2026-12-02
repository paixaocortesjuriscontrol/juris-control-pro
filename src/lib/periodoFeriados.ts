/** Datas civis inclusivas, sem conversões de fuso horário. */
export function datasPeriodoFeriados(inicio: string, fim: string): string[] {
  const ler = (valor: string) => {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(valor)) throw new Error("Informe datas válidas.");
    const data = new Date(`${valor}T12:00:00Z`);
    if (!Number.isFinite(data.getTime()) || data.toISOString().slice(0, 10) !== valor) {
      throw new Error("Informe datas válidas.");
    }
    return data;
  };
  const atual = ler(inicio);
  const final = ler(fim);
  if (atual > final) throw new Error("A data final deve ser igual ou posterior à data inicial.");
  const datas: string[] = [];
  while (atual <= final) {
    datas.push(atual.toISOString().slice(0, 10));
    atual.setUTCDate(atual.getUTCDate() + 1);
  }
  return datas;
}

export interface FeriadoProprio { id: string; data: string; nome: string }

/** Agrupa somente dias consecutivos com o mesmo nome; lacunas continuam visíveis. */
export function agruparPeriodosFeriados(lista: FeriadoProprio[]) {
  const grupos: { inicio: string; fim: string; nome: string; ids: string[] }[] = [];
  for (const feriado of [...lista].sort((a, b) => a.data.localeCompare(b.data))) {
    const anterior = grupos.at(-1);
    const proximo = anterior ? new Date(`${anterior.fim}T12:00:00Z`) : null;
    proximo?.setUTCDate(proximo.getUTCDate() + 1);
    if (anterior && anterior.nome === feriado.nome && proximo?.toISOString().slice(0, 10) === feriado.data) {
      anterior.fim = feriado.data;
      anterior.ids.push(feriado.id);
    } else {
      grupos.push({ inicio: feriado.data, fim: feriado.data, nome: feriado.nome, ids: [feriado.id] });
    }
  }
  return grupos;
}