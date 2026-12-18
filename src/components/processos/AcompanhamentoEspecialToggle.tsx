import { useEffect, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Switch } from "@/components/ui/switch";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Sparkles } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";

import { acompanhamentoEspacado } from "@/lib/ritmoAcompanhamento";
import { opcaoProcessoTravada } from "@/lib/resumoIaAcompanhamento";

interface Props {
  processoId: string | null | undefined;
  /** Processo ainda não salvo: guarda a escolha para gravar junto no cadastro. */
  onLocalChange?: (patch: Record<string, unknown>) => void;
  acompanhamentoEspecial?: boolean;
  frequenciaDiaria?: number;
  comAnexos?: boolean;
  /** Verificação automática também em STJ, STF e TST (30% a mais por checagem). */
  tribunaisSuperiores?: boolean;
  /** Última movimentação conhecida e data da marcação: definem o ritmo da verificação. */
  ultimaMovimentacao?: string | null;
  marcadoEm?: string | null;
  /** Resumo das movimentações com IA neste processo (vale quando a coordenação deixa a escolha em cada processo). */
  resumoIa?: boolean;
  /** Coordenação do processo: define se a IA vale para todos ou é escolhida aqui. */
  coordenacaoId?: string | null;
}

export function AcompanhamentoEspecialToggle({
  processoId,
  acompanhamentoEspecial = false,
  frequenciaDiaria = 1,
  comAnexos = false,
  tribunaisSuperiores = false,
  ultimaMovimentacao,
  marcadoEm,
  resumoIa = false,
  coordenacaoId,
  onLocalChange,
}: Props) {
  const { toast } = useToast();
  const [ativo, setAtivo] = useState(acompanhamentoEspecial);
  const [freq, setFreq] = useState<number>(frequenciaDiaria || 1);
  const [anexos, setAnexos] = useState<boolean>(comAnexos);
  const [superiores, setSuperiores] = useState<boolean>(tribunaisSuperiores);
  const [confirmarSuperiores, setConfirmarSuperiores] = useState(false);
  const [ia, setIa] = useState<boolean>(resumoIa);
  const { data: modoIa } = useQuery({
    queryKey: ["coord-acompanhamento-ia-modo", coordenacaoId],
    enabled: !!coordenacaoId,
    queryFn: async () => {
      const { data, error } = await (supabase as any)
        .from("coordenacoes").select("acompanhamento_ia_modo").eq("id", coordenacaoId).maybeSingle();
      if (error) throw error;
      return (data?.acompanhamento_ia_modo ?? "por_processo") as string;
    },
  });
  const iaTravada = opcaoProcessoTravada(modoIa);
  const [saving, setSaving] = useState(false);
  const lastSavedRef = useRef({
    ativo: acompanhamentoEspecial,
    freq: frequenciaDiaria || 1,
    anexos: comAnexos,
    superiores: tribunaisSuperiores,
    ia: resumoIa,
  });

  useEffect(() => {
    // Só sincroniza a partir das props quando o valor recebido diverge
    // do último valor persistido localmente. Isso evita que uma re-render
    // do pai com dados em cache (antes do refetch) reverta o switch que
    // o usuário acabou de marcar.
    if (acompanhamentoEspecial !== lastSavedRef.current.ativo) {
      setAtivo(acompanhamentoEspecial);
      lastSavedRef.current.ativo = acompanhamentoEspecial;
    }
    const nextFreq = frequenciaDiaria || 1;
    if (nextFreq !== lastSavedRef.current.freq) {
      setFreq(nextFreq);
      lastSavedRef.current.freq = nextFreq;
    }
    if (comAnexos !== lastSavedRef.current.anexos) {
      setAnexos(comAnexos);
      lastSavedRef.current.anexos = comAnexos;
    }
    if (tribunaisSuperiores !== lastSavedRef.current.superiores) {
      setSuperiores(tribunaisSuperiores);
      lastSavedRef.current.superiores = tribunaisSuperiores;
    }
    if (resumoIa !== lastSavedRef.current.ia) {
      setIa(resumoIa);
      lastSavedRef.current.ia = resumoIa;
    }
  }, [acompanhamentoEspecial, frequenciaDiaria, comAnexos, tribunaisSuperiores, resumoIa]);

  const save = async (patch: Record<string, unknown>) => {
    if (!processoId) {
      onLocalChange?.(patch);
      return true;
    }
    setSaving(true);
    try {
      const { data, error } = await supabase
        .from("processos")
        .update(patch)
        .eq("id", processoId)
        .select("id");
      if (error) throw error;
      if (!data || data.length === 0) {
        throw new Error(
          "Sem permissão para alterar este processo (RLS). Peça a um admin/coordenador."
        );
      }
      return true;
    } catch (e: any) {
      toast({ title: "Erro", description: e.message ?? "Falha ao atualizar acompanhamento", variant: "destructive" });
      return false;
    } finally {
      setSaving(false);
    }
  };

  const handleToggle = async (checked: boolean) => {
    setAtivo(checked);
    const ok = await save({
      acompanhamento_especial: checked,
      acompanhamento_ativado_em: checked ? new Date().toISOString() : null,
    });
    if (!ok) {
      setAtivo(!checked);
      return;
    }
    lastSavedRef.current.ativo = checked;
    if (!processoId) return;
    toast({
      title: checked ? "Acompanhamento Especial ativado" : "Acompanhamento Especial desativado",
      description: checked
        ? "A Judit passará a verificar este processo conforme a frequência definida."
        : "Este processo não será mais monitorado com prioridade.",
    });
  };

  const handleFreq = async (val: number) => {
    const v = Math.max(1, Math.min(3, Math.floor(val) || 1));
    setFreq(v);
    const ok = await save({ acompanhamento_freq_diaria: v });
    if (ok) lastSavedRef.current.freq = v;
  };

  const handleAnexos = async (checked: boolean) => {
    setAnexos(checked);
    const ok = await save({ acompanhamento_com_anexos: checked });
    if (ok) lastSavedRef.current.anexos = checked;
    else setAnexos(!checked);
  };

  const salvarSuperiores = async (checked: boolean) => {
    setSuperiores(checked);
    const ok = await save({ acompanhamento_tribunais_superiores: checked });
    if (ok) lastSavedRef.current.superiores = checked;
    else setSuperiores(!checked);
  };

  const handleIa = async (checked: boolean) => {
    if (iaTravada) return;
    setIa(checked);
    const ok = await save({ acompanhamento_ia: checked });
    if (ok) lastSavedRef.current.ia = checked;
    else setIa(!checked);
  };

  // Ligar custa mais em cada verificação: pede confirmação. Desligar é direto.
  const handleSuperiores = (checked: boolean) => {
    if (checked) setConfirmarSuperiores(true);
    else void salvarSuperiores(false);
  };

  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center gap-2">
        <Sparkles className="w-4 h-4 text-amber-500" />
        <span className="text-sm text-muted-foreground">Acompanhamento Especial</span>
        <Switch checked={ativo} onCheckedChange={handleToggle} disabled={saving} />
      </div>
      {ativo && (
        <div className="flex flex-wrap items-center gap-3 pl-6 text-xs text-muted-foreground">
          <div className="flex items-center gap-1">
            <Label htmlFor={`freq-${processoId}`} className="text-xs">Vezes ao dia:</Label>
            <Input
              id={`freq-${processoId}`}
              type="number"
              min={1}
              max={3}
              value={freq}
              onChange={(e) => setFreq(Number(e.target.value))}
              onBlur={(e) => handleFreq(Number(e.target.value))}
              className="h-7 w-16 text-xs"
              disabled={saving}
            />
          </div>
          <div className="flex items-center gap-1">
            <span>Baixar anexos</span>
            <Switch checked={anexos} onCheckedChange={handleAnexos} disabled={saving} />
          </div>
          <div className="flex items-center gap-1">
            <span>Verificar também nos tribunais superiores</span>
            <Switch
              checked={superiores}
              onCheckedChange={handleSuperiores}
              disabled={saving}
              aria-label="Verificar também nos tribunais superiores"
            />
          </div>
          <div className="flex items-center gap-1">
            <span>Resumo das movimentações com IA</span>
            <Switch
              checked={iaTravada || ia}
              onCheckedChange={handleIa}
              disabled={saving || iaTravada}
              aria-label="Resumo das movimentações com IA"
            />
            {iaTravada && <span className="text-[11px] italic">definido pela coordenação</span>}
          </div>
          <span className="italic text-[11px]">
            Execução em horário fixo BRT: 1x=10h, 2x=10h/18h, 3x=10h/14h/18h. Cada checagem consome créditos Judit.
          </span>
          {processoId && acompanhamentoEspecial && acompanhamentoEspacado(ultimaMovimentacao, marcadoEm) && (
            <span className="w-full text-[11px] text-amber-700 dark:text-amber-400">
              Parado há mais de 5 dias úteis: verificado a cada 2 dias úteis. Volta a ser diário quando houver
              movimentação nova.
            </span>
          )}
        </div>
      )}
      <AlertDialog open={confirmarSuperiores} onOpenChange={setConfirmarSuperiores}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Verificar também nos tribunais superiores?</AlertDialogTitle>
            <AlertDialogDescription>
              Cada verificação automática deste processo passará a procurar também no STJ, STF e TST, com 30% a
              mais na Judit. Se a Judit informar um número novo no tribunal superior, esse número também será
              consultado a cada verificação, com cobrança própria.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                setConfirmarSuperiores(false);
                void salvarSuperiores(true);
              }}
            >
              Ativar
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}