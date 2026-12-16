// Regras únicas para a busca da Judit em tribunais superiores (STF, STJ, TST).
// Usadas pelo botão da ficha e pelo Acompanhamento Especial, para que os dois
// escolham a mesma instância e tratem igual os processos relacionados.

const ORDEM_SUPERIOR = ["STF", "STJ", "TST"];

export function siglaTribunal(rd: any): string | null {
  const t = String(rd?.tribunal_acronym || rd?.tribunal || "").trim().toUpperCase();
  return t || null;
}

export function ehTribunalSuperior(sigla: string | null | undefined): boolean {
  return ORDEM_SUPERIOR.includes(String(sigla || "").trim().toUpperCase());
}

/** Corpo do POST /requests. O parâmetro superior só é enviado quando pedido (custa 30% a mais). */
export function corpoRequisicaoJudit(
  cnj: string,
  cacheTtlDias: number,
  comAnexos: boolean,
  tribunaisSuperiores: boolean,
): Record<string, unknown> {
  const search: Record<string, unknown> = {
    search_type: "lawsuit_cnj",
    search_key: cnj,
    cache_ttl_in_days: cacheTtlDias,
  };
  if (tribunaisSuperiores) search.search_params = { should_search_superior_instances: true };
  return { search, with_attachments: comAnexos };
}

function nivel(rd: any): number {
  const n = Number(rd?.instance);
  return Number.isFinite(n) ? n : 0;
}

/**
 * Instância que vai para a capa.
 * Sem busca superior: a de mais andamentos (comportamento antigo).
 * Com busca superior: STF > STJ > TST > maior instância; empate pela de mais andamentos.
 */
export function selecionarInstancia(rds: any[], tribunaisSuperiores: boolean): any | null {
  const lista = (rds || []).filter((r) => r && typeof r === "object");
  if (!lista.length) return null;
  const porAndamentos = (a: any, b: any) => (b?.steps?.length || 0) - (a?.steps?.length || 0);
  if (!tribunaisSuperiores) return [...lista].sort(porAndamentos)[0];
  const peso = (rd: any) => {
    const i = ORDEM_SUPERIOR.indexOf(siglaTribunal(rd) || "");
    return i >= 0 ? 100 - i : nivel(rd);
  };
  return [...lista].sort((a, b) => peso(b) - peso(a) || porAndamentos(a, b))[0];
}

export type InstanciaResumo = {
  tribunal: string | null;
  instancia: number | null;
  classe: string | null;
  orgao: string | null;
  andamentos: number;
  ultimo_andamento_data: string | null;
  superior: boolean;
};

export function resumirInstancias(rds: any[]): InstanciaResumo[] {
  const vistos = new Set<string>();
  const out: InstanciaResumo[] = [];
  for (const rd of rds || []) {
    if (!rd || typeof rd !== "object") continue;
    const tribunal = siglaTribunal(rd);
    const instancia = nivel(rd) || null;
    const chave = `${tribunal}|${instancia}`;
    if (vistos.has(chave)) continue;
    vistos.add(chave);
    const steps: any[] = Array.isArray(rd.steps) ? rd.steps : [];
    const ultimo = steps.reduce((m: string | null, s: any) => {
      const d = s?.step_date || s?.created_at || null;
      return d && (!m || d > m) ? d : m;
    }, null as string | null);
    const classe = Array.isArray(rd.classifications) ? rd.classifications[0]?.name : null;
    const orgao = Array.isArray(rd.courts) ? rd.courts[0]?.name : null;
    out.push({
      tribunal,
      instancia,
      classe: classe || null,
      orgao: orgao || null,
      andamentos: steps.length,
      ultimo_andamento_data: ultimo ? String(ultimo).slice(0, 10) : null,
      superior: ehTribunalSuperior(tribunal) || (instancia ?? 0) >= 3,
    });
  }
  return out.sort((a, b) => (b.instancia ?? 0) - (a.instancia ?? 0));
}

export type RelacionadoSuperior = { numero: string; instancia: number | null; tribunal: string | null };

const soDigitos = (v: unknown) => String(v ?? "").replace(/\D/g, "");

/**
 * Números relacionados em tribunal superior (instância 3 ou mais) que a Judit
 * devolveu só como referência, sem capa nem andamentos. Ignora o próprio número
 * consultado e os que já vieram com dados completos.
 */
export function relacionadosSuperiores(rds: any[], cnjConsultado: string): RelacionadoSuperior[] {
  const proprio = soDigitos(cnjConsultado);
  const comDados = new Set((rds || []).map((r) => soDigitos(r?.code)).filter(Boolean));
  const vistos = new Set<string>();
  const out: RelacionadoSuperior[] = [];
  for (const rd of rds || []) {
    for (const rel of Array.isArray(rd?.related_lawsuits) ? rd.related_lawsuits : []) {
      const numero = String(rel?.code || "").trim();
      const dig = soDigitos(numero);
      const inst = Number(rel?.instance);
      const tribunal = String(rel?.tribunal_acronym || rel?.tags?.tribunal_acronym || "").toUpperCase() || null;
      const superior = (Number.isFinite(inst) && inst >= 3) || ehTribunalSuperior(tribunal);
      if (!numero || !dig || !superior) continue;
      if (dig === proprio || comDados.has(dig) || vistos.has(dig)) continue;
      vistos.add(dig);
      out.push({ numero, instancia: Number.isFinite(inst) ? inst : null, tribunal });
    }
  }
  return out;
}

/** A Judit só aceita `lawsuit_cnj` para número no padrão CNJ (20 dígitos). */
export function numeroConsultavel(numero: string): boolean {
  return soDigitos(numero).length === 20;
}
