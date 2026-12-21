import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { Sparkles, Paperclip } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { resumoAgregaInformacao, rotuloCategoria } from "@/lib/resumoIaAcompanhamento";

interface Props {
  processoId?: string;
  limit?: number;
  showProcesso?: boolean;
  /** Não renderiza nada quando não há eventos (evita mensagem duplicada ao lado das divergências) */
  hideWhenEmpty?: boolean;
}

export function AcompanhamentoEspecialEventos({ processoId, limit = 20, showProcesso = false, hideWhenEmpty = false }: Props) {
  const { data, isLoading } = useQuery({
    queryKey: ["acompanhamento-eventos", "novidades", processoId, limit],
    queryFn: async () => {
      let q = supabase
        .from("acompanhamento_especial_eventos")
        .select("id, step_date, conteudo, instancia, tribunal, anexos_count, processo_id, criado_em, retroativo, lido_em, ia_categoria, ia_resumo, ia_pendente, processo:processos(numero, polo_ativo)")
        // Novidades = apenas movimentações realmente novas (não retroativas e ainda não lidas)
        .or("retroativo.is.null,retroativo.eq.false")
        .is("lido_em", null)
        .order("step_date", { ascending: false })
        .limit(limit);
      if (processoId) q = q.eq("processo_id", processoId);
      const { data, error } = await q;
      if (error) throw error;
      const lista = data || [];
      if (lista.length === 0) return lista;
      // Leitura é individual: remove o que o usuário logado já leu
      const { data: lidas } = await (supabase.from as any)("acompanhamento_especial_leituras")
        .select("evento_id")
        .in("evento_id", lista.map((e: any) => e.id));
      const lidasSet = new Set(((lidas ?? []) as any[]).map((l) => l.evento_id));
      return lista.filter((e: any) => !lidasSet.has(e.id));
    },
    refetchInterval: 60_000,
  });

  if (isLoading) {
    return <p className="text-xs text-muted-foreground">Carregando novidades…</p>;
  }

  if (!data || data.length === 0) {
    if (hideWhenEmpty) return null;
    return (
      <div className="text-center py-6 text-xs text-muted-foreground">
        <Sparkles className="w-6 h-6 mx-auto mb-2 text-amber-500/60" />
        Nenhuma novidade do Acompanhamento Especial.
      </div>
    );
  }

  return (
    <div className="space-y-2">
      {data.map((ev: any) => {
        const resumoVisivel = resumoAgregaInformacao(ev.conteudo, ev.ia_resumo)
          ? String(ev.ia_resumo).trim()
          : "";
        const categoriaVisivel = ev.ia_categoria === "outra" ? null : rotuloCategoria(ev.ia_categoria);
        return (
          <div key={ev.id} className="border-l-2 border-amber-500/60 pl-3 py-2">
            <div className="flex items-center gap-2 flex-wrap text-xs text-muted-foreground">
              <Sparkles className="w-3 h-3 text-amber-500" />
              <span>{ev.step_date ? format(new Date(ev.step_date), "dd/MM/yyyy HH:mm", { locale: ptBR }) : "—"}</span>
              {ev.tribunal && <Badge variant="outline" className="text-[10px] h-4">{ev.tribunal}</Badge>}
              {ev.instancia && <Badge variant="outline" className="text-[10px] h-4">{ev.instancia}</Badge>}
              {ev.anexos_count > 0 && (
                <span className="inline-flex items-center gap-1"><Paperclip className="w-3 h-3" />{ev.anexos_count}</span>
              )}
              {showProcesso && ev.processo?.numero && (
                <span className="font-mono">{ev.processo.numero}</span>
              )}
            </div>
            <div className="mt-1 flex items-start gap-2">
              {categoriaVisivel && <Badge className="h-5 shrink-0 text-[10px]">{categoriaVisivel}</Badge>}
              <p className={`text-sm whitespace-pre-wrap ${resumoVisivel ? "font-medium" : ""}`}>
                {resumoVisivel || ev.conteudo}
              </p>
            </div>
            {resumoVisivel && (
              <>
                <p className="mt-1 text-[11px] uppercase tracking-wide text-muted-foreground">Texto original · resumo feito por IA, confira</p>
                <p className="text-sm whitespace-pre-wrap text-muted-foreground">{ev.conteudo}</p>
              </>
            )}
            {!resumoVisivel && ev.ia_pendente && (
              <p className="mt-1 text-[11px] italic text-muted-foreground">Resumo com IA pendente: será refeito na próxima verificação.</p>
            )}
          </div>
        );
      })}
    </div>
  );
}