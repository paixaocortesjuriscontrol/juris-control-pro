import { useEffect, useState } from "react";
import { MainLayout } from "@/components/layout/MainLayout";
import { AssuntosCoordenacaoConteudo } from "@/components/coordenacoes/AssuntosCoordenacaoDialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useCoordenacoesDoUsuario } from "@/hooks/useCoordenacoesDoUsuario";

export default function Assuntos() {
  const { coordenacoes, coordenacaoSugeridaId, isLoading } = useCoordenacoesDoUsuario();
  const [coordenacaoId, setCoordenacaoId] = useState("");
  const idsCoordenacoes = coordenacoes.map((c) => c.id).join("|");

  useEffect(() => {
    if (coordenacaoId && coordenacoes.some((c) => c.id === coordenacaoId)) return;
    const inicial = coordenacaoSugeridaId && coordenacoes.some((c) => c.id === coordenacaoSugeridaId)
      ? coordenacaoSugeridaId
      : coordenacoes[0]?.id || "";
    if (inicial !== coordenacaoId) setCoordenacaoId(inicial);
  }, [coordenacaoId, coordenacaoSugeridaId, idsCoordenacoes]);

  const coordenacaoAtual = coordenacoes.find((c) => c.id === coordenacaoId);

  return (
    <MainLayout title="Assuntos">
      <div className="flex h-[calc(100dvh-14rem)] min-h-[24rem] flex-col gap-4 md:h-[calc(100dvh-12rem)]">
        <div className="flex shrink-0 flex-col justify-between gap-3 sm:flex-row sm:items-end">
          <div>
            <h1 className="text-xl font-semibold">Assuntos (objeto da ação)</h1>
            <p className="text-sm text-muted-foreground">Cadastre os assuntos usados nos processos de cada coordenação.</p>
          </div>
          <Select value={coordenacaoId} onValueChange={setCoordenacaoId} disabled={isLoading || !coordenacoes.length}>
            <SelectTrigger className="w-full sm:w-80" aria-label="Coordenação dos assuntos">
              <SelectValue placeholder={isLoading ? "Carregando coordenações..." : "Selecione a coordenação"} />
            </SelectTrigger>
            <SelectContent>
              {coordenacoes.map((c) => <SelectItem key={c.id} value={c.id}>{c.nome}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>

        {coordenacaoAtual ? (
          <AssuntosCoordenacaoConteudo
            key={coordenacaoAtual.id}
            coordenacaoId={coordenacaoAtual.id}
            className="rounded-lg border bg-card p-4 shadow-sm"
          />
        ) : !isLoading ? (
          <div className="flex flex-1 items-center justify-center rounded-lg border bg-card p-6 text-center text-sm text-muted-foreground">
            Nenhuma coordenação disponível para gerenciar assuntos.
          </div>
        ) : null}
      </div>
    </MainLayout>
  );
}
