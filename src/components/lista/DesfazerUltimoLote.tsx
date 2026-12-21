import { useEffect, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Undo2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/contexts/AuthContext";
import { useUltimoLoteConcluido } from "@/hooks/useUltimoLoteConcluido";
import { MSG_SOMENTE_RESPONSAVEL } from "@/hooks/usePodeAlterarItem";
import { desfazerLote, EVENTO_ABRIR_DESFAZER, limparUltimoLote, resumoDesfazerLote } from "@/lib/desfazerConclusaoLote";
import { gravadorDesfazerBanco } from "@/lib/gravadorDesfazerLote";
import { invalidarItensAgenda } from "@/lib/invalidarItensAgenda";
import { ConferenciaLoteSheet } from "./ConferenciaLoteSheet";

const situacao = (s: string) => s.replace(/_/g, " ");
const TIPO: Record<string, string> = { tarefa: "Tarefa", prazo: "Prazo", evento: "Evento", audiencia: "Audiência", ata: "Ata" };

/** Botão + painel lateral que devolvem o último "Concluir em lote" da pessoa à situação anterior. */
export function DesfazerUltimoLote({ className, onDesfeito }: { className?: string; onDesfeito?: () => void }) {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const registro = useUltimoLoteConcluido(user?.id);
  const [aberto, setAberto] = useState(false);
  const [carregando, setCarregando] = useState(false);

  useEffect(() => {
    const abrir = () => setAberto(true);
    window.addEventListener(EVENTO_ABRIR_DESFAZER, abrir);
    return () => window.removeEventListener(EVENTO_ABRIR_DESFAZER, abrir);
  }, []);

  if (!registro) return null;
  const hora = new Date(registro.carimbo)
    .toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit", timeZone: "America/Sao_Paulo" })
    .replace(":", "h");
  const total = registro.itens.length;

  async function executar() {
    if (!registro) return;
    setCarregando(true);
    try {
      const r = await desfazerLote(registro, gravadorDesfazerBanco);
      limparUltimoLote(registro.userId);
      await invalidarItensAgenda(queryClient);
      const texto = resumoDesfazerLote({
        restaurados: r.restaurados.length,
        alteradosDepois: r.alteradosDepois.length,
        semPermissao: r.semPermissao.length,
      });
      if (r.semPermissao.length > 0) toast.warning(texto, { description: MSG_SOMENTE_RESPONSAVEL, duration: 15000 });
      else if (r.alteradosDepois.length > 0) toast.warning(texto, { duration: 12000 });
      else toast.success(texto);
      setAberto(false);
      onDesfeito?.();
    } catch (e: any) {
      toast.error("Erro ao desfazer o lote: " + (e?.message || ""));
    } finally {
      setCarregando(false);
    }
  }

  return (
    <>
      <Button size="sm" variant="outline" className={className ?? "h-7 gap-1.5"} onClick={() => setAberto(true)}>
        <Undo2 className="h-3.5 w-3.5" />
        Desfazer último lote ({total} · {hora})
      </Button>
      <ConferenciaLoteSheet
        open={aberto}
        onOpenChange={setAberto}
        titulo={`Desfazer a conclusão de ${total} atividade(s)?`}
        descricao={`Lote concluído às ${hora}. Ao confirmar, cada atividade abaixo volta à situação que tinha antes. O que foi alterado depois do lote fica como está.`}
        linhas={registro.itens.map((i, idx) => ({
          id: `${i.alvo}-${i.id}-${i.dataOcorrencia ?? idx}`,
          titulo: i.titulo || "(sem título)",
          detalhes: [
            TIPO[String(i.tipo ?? "").toLowerCase()] ?? "",
            i.dataOcorrencia ? `Ocorrência de ${i.dataOcorrencia.split("-").reverse().join("/")}` : "",
            `Volta para: ${situacao(i.statusAnterior)}`,
          ],
        }))}
        rotuloConfirmar={`Desfazer ${total} atividade(s)`}
        onConfirmar={executar}
        carregando={carregando}
      />
    </>
  );
}
