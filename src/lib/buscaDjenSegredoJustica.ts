import { supabase } from "@/integrations/supabase/client";

/**
 * Processo marcado como Segredo de Justiça na Distribuição TST ganha, pelo
 * trigger `trg_busca_djen_segredo_justica`, uma busca por processo no DJEN
 * Termos (tribunal TST) nesta coordenação. Aqui só montamos o aviso da tela.
 */
export const COORD_BUSCA_SEGREDO = "b0f690ad-68da-43d7-af5f-9adafeab3fd5";
const NOME_PADRAO = "Coordenação Dra. Renata Oficial";
const JANELA_RECEM_CRIADA_MS = 2 * 60 * 1000;

export type SituacaoBuscaSegredo = "sem_numero" | "criada" | "ja_existia" | "nao_visivel";

const soDigitos = (v: unknown) => String(v ?? "").replace(/\D/g, "");

export const mascararCnj20 = (d: string) =>
  `${d.slice(0, 7)}-${d.slice(7, 9)}.${d.slice(9, 13)}.${d.slice(13, 14)}.${d.slice(14, 16)}.${d.slice(16, 20)}`;

export function situacaoBuscaSegredo(
  processo: unknown,
  criadaEm: string | null | undefined,
  agora: number = Date.now(),
): SituacaoBuscaSegredo {
  if (soDigitos(processo).length !== 20) return "sem_numero";
  if (!criadaEm) return "nao_visivel";
  const t = new Date(criadaEm).getTime();
  if (Number.isNaN(t)) return "nao_visivel";
  return agora - t <= JANELA_RECEM_CRIADA_MS ? "criada" : "ja_existia";
}

export async function avisoBuscaDjenSegredo(
  processo: unknown,
): Promise<{ nivel: "info" | "warning"; texto: string }> {
  const dig = soDigitos(processo);
  if (dig.length !== 20) {
    return {
      nivel: "warning",
      texto: "Processo sem número completo: a busca no DJEN Termos não foi cadastrada.",
    };
  }
  const [{ data: busca }, { data: coord }] = await Promise.all([
    supabase
      .from("monitoramentos_djen")
      .select("created_at")
      .eq("tipo", "processo")
      .eq("coordenacao_id", COORD_BUSCA_SEGREDO)
      .eq("termo_busca", mascararCnj20(dig))
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle(),
    supabase.from("coordenacoes").select("nome").eq("id", COORD_BUSCA_SEGREDO).maybeSingle(),
  ]);
  const nome = (coord as any)?.nome || NOME_PADRAO;
  const situacao = situacaoBuscaSegredo(dig, (busca as any)?.created_at);
  if (situacao === "criada") {
    return { nivel: "info", texto: `Busca no DJEN Termos (TST) cadastrada para a ${nome}.` };
  }
  if (situacao === "ja_existia") {
    return { nivel: "info", texto: `A busca deste processo no DJEN Termos já existia na ${nome}.` };
  }
  return { nivel: "info", texto: `A busca deste processo no DJEN Termos (TST) fica cadastrada na ${nome}.` };
}
