import { mensagemBloqueioSituacao } from "@/hooks/usePodeAlterarItem";
import { useEffect, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { format, parseISO } from "date-fns";
import { ptBR } from "date-fns/locale";
import { CalendarClock, Loader2, RotateCcw, Repeat } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { useUserRole } from "@/hooks/useUserRole";
import { usePermissoesSituacao } from "@/hooks/usePermissoesSituacao";
import { usePodeAlterarDatas } from "@/hooks/usePodeAlterarDatas";
import { situacoesDisponiveis, valorConcluidoSucesso, type TipoSituacaoItem } from "@/constants/situacoesItem";
import { invalidarItensAgenda } from "@/lib/invalidarItensAgenda";
import { tipoSituacaoDoItemAgenda, tipoTarefaPermissao } from "@/utils/tipoItemPermissao";

import {
  buscarBaixaOcorrencia,
  dadosOcorrencia,
  removerBaixaOcorrencia,
  reagendarSomenteOcorrencia,
  salvarBaixaOcorrencia,
} from "@/lib/baixaOcorrencia";
import { enviarAnexosPendentes } from "@/lib/anexosPendentes";
import { toast } from "sonner";
import type { ItemAgendaUnificado } from "@/hooks/useAgendaUnificada";

interface Props {
  item: ItemAgendaUnificado;
  onUpdate?: () => void;
}

/**
 * Baixa de item recorrente: o usuário escolhe se a situação vale
 * SOMENTE PARA A OCORRÊNCIA exibida ou para TODA A SÉRIE.
 * - "Somente esta": grava em `ocorrencias_recorrentes_status`.
 * - "Toda a série": atualiza o registro-pai (tarefas / eventos_agenda).
 */
export function BaixaOcorrenciaBar({ item, onUpdate }: Props) {
  const info = dadosOcorrencia(item);
  const { user } = useAuth();
  const { isAdmin, role, isAdminOrCoordinator } = useUserRole();
  const queryClient = useQueryClient();
  const tipoSituacao: TipoSituacaoItem = tipoSituacaoDoItemAgenda(item as any);
  const { podeUsarSituacao, situacaoAtiva, comentarioObrigatorio } = usePermissoesSituacao(
    (item.coordenacao_id as string) || (item.processo?.coordenacao_id as string) || null,
    tipoTarefaPermissao(tipoSituacao),
  );


  const [situacao, setSituacao] = useState<string>(
    item.status || valorConcluidoSucesso(tipoSituacao),
  );
  const [observacao, setObservacao] = useState("");
  const [novaData, setNovaData] = useState("");
  const [reagendando, setReagendando] = useState(false);
  const { datasBloqueadas, loading: carregandoPermissao, motivoBloqueio } = usePodeAlterarDatas(
    item.coordenacao_id || item.processo?.coordenacao_id || null,
    tipoTarefaPermissao(tipoSituacao),
  );
  const [temBaixa, setTemBaixa] = useState(!!item.baixa_individual);
  const [salvando, setSalvando] = useState<"esta" | "serie" | "reabrir" | null>(null);

  useEffect(() => {
    if (!info) return;
    let cancelado = false;
    (async () => {
      const baixa = await buscarBaixaOcorrencia(info);
      if (cancelado) return;
      setTemBaixa(!!baixa);
      if (baixa) {
        setSituacao(baixa.status);
        setObservacao(baixa.observacao ?? "");
      }
    })();
    return () => {
      cancelado = true;
    };
  }, [info?.origem, info?.itemId, info?.dataOcorrencia]);

  if (!info) return null;

  const podeGerenciar = isAdminOrCoordinator;
  const opcoes = situacoesDisponiveis(tipoSituacao, { podeGerenciar, atual: situacao }).filter(
    (s) => s.value === situacao || (situacaoAtiva(s.value) && podeUsarSituacao(s.value)),
  );

  const dataLabel = format(parseISO(`${info.dataOcorrencia}T12:00:00`), "dd/MM/yyyy", {
    locale: ptBR,
  });

  const finalizar = async (msg: string) => {
    await invalidarItensAgenda(queryClient);
    toast.success(msg);
    onUpdate?.();
  };

  const situacaoMudou = situacao !== (item.status || "");

  const validar = () => {
    if (situacaoMudou && comentarioObrigatorio && !observacao.trim()) {
      toast.error("O comentário da mudança de situação é obrigatório.");
      return false;
    }
    return true;
  };

  const reagendarEsta = async () => {
      if (salvando) return;
      if (datasBloqueadas || carregandoPermissao) { toast.error(motivoBloqueio); return; }
      if (!novaData) { toast.error("Informe a nova data desta ocorrência."); return; }
      setSalvando("esta");
      try {
        await enviarAnexosPendentes();
        await reagendarSomenteOcorrencia({ itemId: info.itemId, dataOcorrencia: info.dataOcorrencia, novaData, observacao: observacao.trim() || null, userId: user?.id ?? null });
        setReagendando(false);
        setNovaData("");
        await finalizar(`Ocorrência de ${dataLabel} reagendada para ${novaData.split("-").reverse().join("/")}. As demais datas da série não mudaram.`);
      } catch (e: any) {
        toast.error(mensagemBloqueioSituacao(e) ?? e?.message ?? "Erro ao reagendar esta ocorrência.", { duration: 10000 });
      } finally {
        setSalvando(null);
      }
  };

  const baixarSomenteEsta = async () => {
    if (!validar()) return;
    if (situacao === "reagendado" && info.origem === "tarefa") return reagendarEsta();
    setSalvando("esta");
    try {

      await enviarAnexosPendentes();
      await salvarBaixaOcorrencia({
        origem: info.origem,
        itemId: info.itemId,
        dataOcorrencia: info.dataOcorrencia,
        status: situacao,
        observacao: observacao.trim() || null,
        userId: user?.id ?? null,
      });
      setTemBaixa(true);
      await finalizar(`Situação aplicada somente à ocorrência de ${dataLabel}.`);
    } catch (e: any) {
      toast.error(mensagemBloqueioSituacao(e) ?? e?.message ?? "Erro ao aplicar a situação nesta ocorrência.", { duration: 10000 });
    } finally {
      setSalvando(null);
    }
  };

  const baixarSerie = async () => {
    if (!validar()) return;
    setSalvando("serie");

    try {
      if (info.origem === "tarefa") {
        const { data: auth } = await supabase.auth.getUser();
        if (auth?.user) {
          const { data: pode } = await (supabase.rpc as any)("pode_alterar_situacao_item", { _user: auth.user.id, _tarefa: info.itemId, _status: situacao });
          if (pode === false) throw new Error("Somente o responsável pode alterar a situação deste item.");
        }
      }
      await enviarAnexosPendentes();
      const concluido = situacao === valorConcluidoSucesso(tipoSituacao);
      if (info.origem === "tarefa") {
        const { error } = await supabase
          .from("tarefas")
          .update({ status: situacao as any })
          .eq("id", info.itemId);
        if (error) throw error;
      } else {
        const { error } = await supabase
          .from("eventos_agenda")
          .update({
            status: situacao,
            concluido_em: concluido ? new Date().toISOString() : null,
          })
          .eq("id", info.itemId);
        if (error) throw error;
      }
      // Baixas individuais deixam de fazer sentido: a série toda foi baixada
      await supabase
        .from("ocorrencias_recorrentes_status")
        .delete()
        .eq("origem", info.origem)
        .eq("item_id", info.itemId);
      setTemBaixa(false);
      await finalizar("Situação aplicada a toda a série recorrente.");
    } catch (e: any) {
      toast.error(mensagemBloqueioSituacao(e) ?? e?.message ?? "Erro ao aplicar a situação na série.", { duration: 10000 });
    } finally {
      setSalvando(null);
    }
  };

  const reabrirEsta = async () => {
    setSalvando("reabrir");
    try {
      await removerBaixaOcorrencia(info);
      setTemBaixa(false);
      await finalizar(`Situação de ${dataLabel} voltou a seguir a série.`);
    } catch (e: any) {
      toast.error(e?.message ?? "Erro ao desfazer a situação desta ocorrência.");
    } finally {
      setSalvando(null);
    }
  };

  return (
    <div className="border-b bg-muted/40 px-4 py-3 space-y-2">
      <div className="flex items-center gap-2 text-xs font-semibold text-foreground">
        <Repeat className="w-3.5 h-3.5 text-primary" />
        Atividade recorrente — ocorrência de {dataLabel}
        {temBaixa && (
          <span className="ml-1 rounded-full bg-green-600/10 text-green-700 dark:text-green-400 px-2 py-0.5 text-[10px] font-medium">
            situação própria deste dia
          </span>
        )}
      </div>
      {info.origem === "tarefa" && (
        <div className="rounded-md border bg-background p-3 space-y-2">
          <Button type="button" size="sm" variant="outline" onClick={() => setReagendando(!reagendando)} disabled={!!salvando || carregandoPermissao || datasBloqueadas} title={datasBloqueadas ? motivoBloqueio : undefined}>
            <CalendarClock className="h-4 w-4 mr-2" /> Reagendar somente este dia
          </Button>
          <p className="text-xs text-muted-foreground">Mude apenas a ocorrência de {dataLabel}, sem concluir o prazo e sem alterar as próximas datas.</p>
          {datasBloqueadas && <p className="text-xs text-destructive">{motivoBloqueio}</p>}
          {(reagendando || situacao === "reagendado") && (
            <div className="flex flex-wrap items-end gap-2">
              <div className="space-y-1">
                <Label htmlFor="nova-data-ocorrencia">Nova data (só esta)</Label>
                <Input id="nova-data-ocorrencia" type="date" value={novaData} onChange={(e) => setNovaData(e.target.value)} disabled={!!salvando} className="w-[170px]" />
              </div>
              <Button type="button" size="sm" onClick={reagendarEsta} disabled={!!salvando || !novaData || datasBloqueadas || carregandoPermissao}>
                {salvando === "esta" && <Loader2 className="h-4 w-4 mr-2 animate-spin" />} Salvar nova data somente deste dia
              </Button>
            </div>
          )}
        </div>
      )}
      <p className="text-[11px] text-muted-foreground">
        Escolha se a situação vale somente para este dia ou para todas as ocorrências da série.
        Os documentos anexados no formulário abaixo são salvos automaticamente ao serem escolhidos.
      </p>

      <div className="flex flex-wrap items-end gap-2">
        <div className="space-y-1">
          <Label className="text-[11px] text-muted-foreground">Situação</Label>
          <Select value={situacao} onValueChange={setSituacao}>
            <SelectTrigger className="h-8 w-[190px] text-xs">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {opcoes.map((s) => (
                <SelectItem key={s.value} value={s.value}>
                  {s.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-1 flex-1 min-w-[180px]">
          <Label className="text-[11px] text-muted-foreground">
            Comentário{comentarioObrigatorio ? " (obrigatório)" : " (opcional)"}
          </Label>

          <Input
            value={observacao}
            onChange={(e) => setObservacao(e.target.value)}
            placeholder="Ex.: conferido, sem novidades"
            className="h-8 text-xs"
          />
        </div>
        <Button size="sm" className="h-8 text-xs" onClick={baixarSomenteEsta} disabled={!!salvando}>
          {salvando === "esta" ? (
            <Loader2 className="w-3.5 h-3.5 mr-1 animate-spin" />
          ) : (
            <CalendarClock className="w-3.5 h-3.5 mr-1" />
          )}
          Somente esta
        </Button>
        <Button
          size="sm"
          variant="outline"
          className="h-8 text-xs"
          onClick={baixarSerie}
          disabled={!!salvando}
        >
          {salvando === "serie" ? (
            <Loader2 className="w-3.5 h-3.5 mr-1 animate-spin" />
          ) : (
            <Repeat className="w-3.5 h-3.5 mr-1" />
          )}
          Toda a série
        </Button>
        {temBaixa && (
          <Button
            size="sm"
            variant="ghost"
            className="h-8 text-xs"
            onClick={reabrirEsta}
            disabled={!!salvando}
            title="Voltar esta ocorrência à situação da série"
          >
            {salvando === "reabrir" ? (
              <Loader2 className="w-3.5 h-3.5 mr-1 animate-spin" />
            ) : (
              <RotateCcw className="w-3.5 h-3.5 mr-1" />
            )}
            Reabrir esta
          </Button>
        )}
      </div>
    </div>
  );
}
