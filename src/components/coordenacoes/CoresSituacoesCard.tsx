import { useEffect, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Palette } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";
import { CorSituacaoKey, PALETA_SITUACAO, SITUACOES_CONFIGURAVEIS, corSituacao } from "@/lib/coresSituacao";
import { CORES_SITUACAO_QUERY_KEY, useCoresSituacaoCoordenacoes } from "@/hooks/useCoresSituacaoCoordenacoes";

/** Cores das etiquetas de situação usadas no Painel e em Minhas Responsabilidades. */
export function CoresSituacoesCard({ coordenacaoId }: { coordenacaoId: string }) {
  const qc = useQueryClient();
  const { toast } = useToast();
  const mapa = useCoresSituacaoCoordenacoes();
  const atuais = mapa[coordenacaoId] ?? {};
  const [cores, setCores] = useState<Record<string, string>>(atuais);
  const [salvando, setSalvando] = useState(false);
  useEffect(() => { setCores(mapa[coordenacaoId] ?? {}); }, [JSON.stringify(mapa[coordenacaoId] ?? {}), coordenacaoId]);

  const salvar = async (novo: Record<string, string>) => {
    setSalvando(true);
    try {
      const { error } = await (supabase as any).rpc("salvar_cores_situacoes", { _coord: coordenacaoId, _cores: novo });
      if (error) throw error;
      await qc.invalidateQueries({ queryKey: CORES_SITUACAO_QUERY_KEY });
      setCores(novo);
      toast({ title: "Cores das situações salvas" });
    } catch (e: any) {
      toast({ title: "Não foi possível salvar", description: e?.message, variant: "destructive" });
    } finally {
      setSalvando(false);
    }
  };

  return (
    <Card>
      <CardContent className="p-4 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 font-medium"><Palette className="w-4 h-4" /> Cores das situações</div>
          <Button size="sm" variant="outline" disabled={salvando} onClick={() => salvar({})}>Voltar ao padrão</Button>
        </div>
        <p className="text-xs text-muted-foreground">Cor da etiqueta de situação no Painel de Controle e em Minhas Responsabilidades.</p>
        <div className="grid gap-2 sm:grid-cols-2">
          {SITUACOES_CONFIGURAVEIS.map((s) => {
            const cor = corSituacao(s.status, cores);
            return (
              <div key={s.status} className="flex items-center justify-between gap-2">
                <span className={cn("rounded-md border px-2 py-0.5 text-[11px] font-semibold", PALETA_SITUACAO[cor].classe)}>{s.rotulo}</span>
                <Select value={cor} disabled={salvando} onValueChange={(v) => salvar({ ...cores, [s.status]: v as CorSituacaoKey })}>
                  <SelectTrigger className="h-8 w-36"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {(Object.keys(PALETA_SITUACAO) as CorSituacaoKey[]).map((k) => (
                      <SelectItem key={k} value={k}>
                        <span className="flex items-center gap-2"><span className={cn("h-3 w-3 rounded-sm", PALETA_SITUACAO[k].classe)} />{PALETA_SITUACAO[k].rotulo}</span>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
}
