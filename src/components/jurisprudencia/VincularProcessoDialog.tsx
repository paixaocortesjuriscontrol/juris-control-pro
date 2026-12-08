import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { DecisaoTst } from "@/lib/jurisprudenciaTst";

interface Props { decisao: DecisaoTst | null; onClose: () => void; }

export function VincularProcessoDialog({ decisao, onClose }: Props) {
  const { user } = useAuth();
  const qc = useQueryClient();
  const [termo, setTermo] = useState("");
  const [escolhido, setEscolhido] = useState<{ id: string; numero: string } | null>(null);
  const [obs, setObs] = useState("");
  const [salvando, setSalvando] = useState(false);
  const busca = useQuery({
    queryKey: ["jurisprudencia-vincular-busca", termo],
    queryFn: async () => {
      const { data, error } = await (supabase.rpc as any)("buscar_processos_global", { _termo: termo, _limite: 20 });
      if (error) throw error;
      return (data || []) as { id: string; numero: string; polo_ativo: string; polo_passivo: string }[];
    },
    enabled: termo.trim().length >= 3 && !escolhido,
  });
  const fechar = () => { setTermo(""); setEscolhido(null); setObs(""); onClose(); };
  const salvar = async () => {
    if (!decisao || !escolhido || !user) return;
    setSalvando(true);
    const { error } = await (supabase.from as any)("processo_jurisprudencias").upsert({
      processo_id: escolhido.id, id_tst: decisao.id, numero_formatado: decisao.numero_formatado,
      orgao_judicante: decisao.orgao_judicante, relator: decisao.relator,
      dta_julgamento: decisao.dta_julgamento, dta_publicacao: decisao.dta_publicacao,
      ementa: decisao.ementa, observacao: obs.trim() || null, criado_por: user.id,
    }, { onConflict: "processo_id,id_tst" });
    if (error) { setSalvando(false); toast.error("Não foi possível vincular: " + error.message); return; }
    await qc.invalidateQueries({ queryKey: ["processo-jurisprudencias", escolhido.id] });
    setSalvando(false);
    toast.success(`Decisão vinculada ao processo ${escolhido.numero}`);
    fechar();
  };
  return (
    <Dialog open={!!decisao} onOpenChange={(v) => !v && fechar()}>
      <DialogContent>
        <DialogHeader><DialogTitle>Vincular {decisao?.numero_formatado} a um processo</DialogTitle></DialogHeader>
        {escolhido ? (
          <div className="flex items-center justify-between rounded border p-2 text-sm">
            <span className="font-medium">{escolhido.numero}</span>
            <Button variant="ghost" size="sm" onClick={() => setEscolhido(null)}>Trocar</Button>
          </div>
        ) : (
          <div className="space-y-2">
            <Input autoFocus placeholder="Número do processo ou nome da parte" value={termo} onChange={(e) => setTermo(e.target.value)} />
            <div className="max-h-60 overflow-y-auto space-y-1">
              {busca.isFetching && <Loader2 className="h-4 w-4 animate-spin" />}
              {(busca.data || []).map((p) => (
                <button key={p.id} type="button" className="w-full text-left rounded p-2 hover:bg-muted text-sm" onClick={() => setEscolhido({ id: p.id, numero: p.numero })}>
                  <div className="font-medium">{p.numero}</div>
                  <div className="text-xs text-muted-foreground truncate">{[p.polo_ativo, p.polo_passivo].filter(Boolean).join(" x ")}</div>
                </button>
              ))}
              {busca.data && busca.data.length === 0 && <p className="text-sm text-muted-foreground">Nenhum processo encontrado.</p>}
            </div>
          </div>
        )}
        <Textarea placeholder="Observação (opcional)" value={obs} onChange={(e) => setObs(e.target.value)} />
        <DialogFooter>
          <Button variant="outline" onClick={fechar}>Cancelar</Button>
          <Button disabled={!escolhido || salvando} onClick={salvar}>{salvando && <Loader2 className="h-4 w-4 mr-1 animate-spin" />}Vincular</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
