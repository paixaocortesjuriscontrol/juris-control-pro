import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Landmark, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { motivoFalhaFuncao } from "@/lib/motivoFalhaFuncao";

type Instancia = {
  tribunal: string | null;
  instancia: number | null;
  classe: string | null;
  orgao: string | null;
  andamentos: number;
  ultimo_andamento_data: string | null;
  superior: boolean;
};
type Relacionado = { numero: string; instancia: number | null; tribunal: string | null };

interface Props {
  /** Sem processo vinculado, o resultado fica só no histórico de consultas do número. */
  processoId?: string | null;
  processoNumero?: string | null;
  /** Última resposta da Judit exibida na aba. */
  payload: any;
  onDados: (dados: any) => void;
}

const dataBR = (iso: string | null) => (iso ? iso.slice(0, 10).split("-").reverse().join("/") : "—");

/** Instâncias devolvidas pela Judit e números só referenciados em tribunal superior. */
export function InstanciasJuditCard({ processoId, processoNumero, payload, onDados }: Props) {
  const queryClient = useQueryClient();
  const [confirmar, setConfirmar] = useState<Relacionado | null>(null);
  const [consultando, setConsultando] = useState(false);

  const instancias: Instancia[] = Array.isArray(payload?.instancias) ? payload.instancias : [];
  const relacionados: Relacionado[] = Array.isArray(payload?.relacionados_superiores)
    ? payload.relacionados_superiores
    : [];
  const pediuSuperiores = payload?._judit_meta?.tribunais_superiores === true;
  if (instancias.length < 2 && relacionados.length === 0 && !pediuSuperiores) return null;

  const consultarRelacionado = async (rel: Relacionado) => {
    setConsultando(true);
    try {
      const { data, error } = await supabase.functions.invoke("busca-judit-processos-e-casos", {
        body: { numero_processo: rel.numero, with_attachments: false, force_refresh: true },
      });
      if (error) throw new Error(await motivoFalhaFuncao(error, error.message));
      if ((data as any)?.error) { toast.error((data as any).error); return; }
      const dados = {
        ...(data as any),
        _judit_meta: { ...((data as any)?._judit_meta || {}), numero_consultado: rel.numero, relacionado_de: processoNumero || null },
      };
      const { data: u } = await supabase.auth.getUser();
      if (processoId) {
        await supabase.from("consultas_judit").insert({
          processo_id: processoId,
          requisitada_em: new Date().toISOString(),
          status_http: 200,
          payload_resposta: dados,
          erro: null,
        });
      }
      try {
        await supabase.from("judit_logs" as any).insert({
          origem: "processos-e-casos",
          // Fica no histórico do processo de origem, para aparecer na Análise Judit dele.
          processo_numero: processoNumero || rel.numero,
          tribunal: dados?.tribunal || rel.tribunal || null,
          request_payload: {
            numero_processo: rel.numero,
            fonte: "busca-judit-processos-e-casos",
            force_refresh: true,
            origem_dado: "consulta_nova",
            relacionado_de: processoNumero || null,
            processo_relacionado_superior: true,
          },
          raw_response: dados,
          status: "sucesso",
          error_message: null,
          created_by: u?.user?.id || null,
        });
      } catch { /* registro de consumo é complementar */ }
      if (processoId) await queryClient.invalidateQueries({ queryKey: ["consultas_judit", processoId] });
      await queryClient.invalidateQueries({ queryKey: ["judit_logs"] });
      onDados(dados);
      toast.success(`Dados de ${rel.numero} carregados${dados?.tribunal ? ` (${dados.tribunal})` : ""}.`);
    } catch (e: any) {
      toast.error("Erro ao consultar a Judit: " + (e?.message || "desconhecido"));
    } finally {
      setConsultando(false);
    }
  };

  return (
    <Card>
      <CardHeader className="py-3 px-4">
        <CardTitle className="text-sm flex items-center gap-2">
          <Landmark className="w-4 h-4 text-emerald-600" />
          Instâncias encontradas
        </CardTitle>
      </CardHeader>
      <CardContent className="py-3 px-4 space-y-3 text-xs">
        {payload?._judit_meta?.numero_consultado && (
          <p className="text-muted-foreground">
            Dados exibidos do número <span className="font-mono">{payload._judit_meta.numero_consultado}</span>, relacionado a este processo.
          </p>
        )}
        {instancias.length > 0 && (
          <ul className="divide-y divide-border rounded-md border border-border">
            {instancias.map((i, idx) => (
              <li key={`${i.tribunal}-${i.instancia}-${idx}`} className="flex flex-wrap items-center gap-x-3 gap-y-1 px-3 py-2">
                <span className="font-semibold">{i.tribunal || "Tribunal não informado"}</span>
                {i.instancia != null && <span className="text-muted-foreground">{i.instancia}ª instância</span>}
                {i.superior && <Badge variant="secondary">Tribunal superior</Badge>}
                {payload?.tribunal && i.tribunal === payload.tribunal && idx === instancias.findIndex((x) => x.tribunal === payload.tribunal) && (
                  <Badge variant="outline">Na capa</Badge>
                )}
                <span className="text-muted-foreground">{i.classe || "Classe não informada"}</span>
                <span className="ml-auto text-muted-foreground">
                  {i.andamentos} andamento(s) · último em {dataBR(i.ultimo_andamento_data)}
                </span>
              </li>
            ))}
          </ul>
        )}
        {pediuSuperiores && !instancias.some((i) => i.superior) && relacionados.length === 0 && (
          <p className="text-muted-foreground">A Judit não encontrou este processo no STJ, STF ou TST nesta consulta.</p>
        )}
        {relacionados.length > 0 && (
          <div className="space-y-2">
            <p className="text-muted-foreground">
              A Judit informou apenas o número no tribunal superior, sem a capa e os andamentos:
            </p>
            {relacionados.map((r) => (
              <div key={r.numero} className="flex flex-wrap items-center gap-2 rounded-md border border-border px-3 py-2">
                <span className="font-mono font-medium">{r.numero}</span>
                {r.tribunal && <Badge variant="secondary">{r.tribunal}</Badge>}
                {r.instancia != null && <span className="text-muted-foreground">{r.instancia}ª instância</span>}
                <Button
                  size="sm"
                  variant="outline"
                  className="ml-auto h-7 text-xs"
                  disabled={consultando}
                  onClick={() => setConfirmar(r)}
                >
                  {consultando && <Loader2 className="w-3.5 h-3.5 mr-1 animate-spin" />}
                  Consultar dados completos
                </Button>
              </div>
            ))}
          </div>
        )}
      </CardContent>

      <AlertDialog open={!!confirmar} onOpenChange={(o) => { if (!o) setConfirmar(null); }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Consultar os dados completos?</AlertDialogTitle>
            <AlertDialogDescription>
              Será feita uma nova consulta à Judit para o número {confirmar?.numero}, cobrada à parte como uma consulta comum.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                const alvo = confirmar;
                setConfirmar(null);
                if (alvo) void consultarRelacionado(alvo);
              }}
            >
              Consultar
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Card>
  );
}
