import { supabase } from "@/integrations/supabase/client";
import { modeloIdPeloTitulo, normalizarTituloModelo } from "@/lib/modeloTarefa";

/**
 * Ao salvar a edição de uma tarefa/prazo/ata: devolve o modelo que deve ficar
 * gravado quando o nome mudou (ou um modelo foi escolhido). Devolve undefined
 * quando nada deve mudar: nome igual, ou nome que não é de nenhum modelo.
 */
export async function modeloParaTituloEditado(p: {
  tituloNovo?: string | null;
  tituloAnterior?: string | null;
  tipo?: string | null;
  coordenacaoId?: string | null;
  modeloAtualId?: string | null;
  modeloEscolhidoId?: string | null;
}): Promise<string | undefined> {
  const mudou = normalizarTituloModelo(p.tituloNovo) !== normalizarTituloModelo(p.tituloAnterior);
  if ((!mudou && !p.modeloEscolhidoId) || !p.coordenacaoId) return undefined;
  const { data, error } = await (supabase as any)
    .from("modelos_titulo_coordenacao")
    .select("id,nome,tipo,coordenacao_id,ativo")
    .eq("coordenacao_id", p.coordenacaoId)
    .or("ativo.is.null,ativo.eq.true");
  if (error) return undefined; // nunca impedir o salvamento por causa do vínculo
  const id = modeloIdPeloTitulo(data || [], { titulo: p.tituloNovo, tipo: p.tipo, coordenacao_id: p.coordenacaoId }, p.modeloEscolhidoId);
  return id && id !== p.modeloAtualId ? id : undefined;
}
