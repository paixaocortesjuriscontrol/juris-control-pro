import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Sparkles } from "lucide-react";
import { useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import type { ModoIaAcompanhamento } from "@/lib/resumoIaAcompanhamento";

/** Forma de uso do resumo com IA no Acompanhamento Especial da coordenação. */
export function ResumoIaAcompanhamentoCard({ coordenacaoId }: { coordenacaoId: string }) {
  const qc = useQueryClient();
  const { toast } = useToast();
  const [salvando, setSalvando] = useState(false);
  const key = ["coord-acompanhamento-ia-modo", coordenacaoId];
  const { data: modo, isLoading } = useQuery({
    queryKey: key,
    queryFn: async () => {
      const { data, error } = await (supabase as any)
        .from("coordenacoes").select("acompanhamento_ia_modo").eq("id", coordenacaoId).maybeSingle();
      if (error) throw error;
      return (data?.acompanhamento_ia_modo === "todos" ? "todos" : "por_processo") as ModoIaAcompanhamento;
    },
  });

  const alterar = async (valor: string) => {
    if (valor === modo || (valor !== "todos" && valor !== "por_processo")) return;
    setSalvando(true);
    try {
      const { error } = await (supabase.rpc as any)("salvar_modo_ia_acompanhamento", { _coord: coordenacaoId, _modo: valor });
      if (error) throw error;
      await qc.invalidateQueries({ queryKey: ["coord-acompanhamento-ia-modo"] });
      toast({
        title: valor === "todos"
          ? "Resumo com IA ligado para todos os processos em acompanhamento"
          : "Resumo com IA passa a ser escolhido em cada processo",
      });
    } catch (e: any) {
      toast({ title: "Não foi possível salvar", description: e?.message, variant: "destructive" });
    } finally {
      setSalvando(false);
    }
  };

  return (
    <Card className="h-full border-border">
      <CardContent className="flex items-start gap-4 p-5">
        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-accent/10 text-accent">
          <Sparkles className="h-5 w-5" />
        </div>
        <div className="min-w-0 flex-1">
          <h3 className="font-semibold text-foreground">Resumo das movimentações com IA</h3>
          <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
            No Acompanhamento Especial, classifica cada movimentação nova e resume apenas quando isso ajuda a ler textos longos, sem repetir andamentos curtos.
          </p>
          <RadioGroup
            value={modo ?? "por_processo"}
            onValueChange={alterar}
            disabled={isLoading || salvando}
            className="mt-3 gap-2"
            aria-label="Resumo das movimentações com IA"
          >
            <div className="flex items-start gap-2">
              <RadioGroupItem value="por_processo" id={`ia-acomp-pp-${coordenacaoId}`} className="mt-0.5" />
              <Label htmlFor={`ia-acomp-pp-${coordenacaoId}`} className="text-xs font-normal leading-relaxed">
                <span className="font-medium text-foreground">Escolha em cada processo</span> — só onde alguém ligar na ficha.
              </Label>
            </div>
            <div className="flex items-start gap-2">
              <RadioGroupItem value="todos" id={`ia-acomp-todos-${coordenacaoId}`} className="mt-0.5" />
              <Label htmlFor={`ia-acomp-todos-${coordenacaoId}`} className="text-xs font-normal leading-relaxed">
                <span className="font-medium text-foreground">Todos os processos</span> — todo processo em acompanhamento, inclusive os marcados depois.
              </Label>
            </div>
          </RadioGroup>
        </div>
      </CardContent>
    </Card>
  );
}
