import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { Download, ExternalLink, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { cn } from "@/lib/utils";
import { rotuloCategoria } from "@/lib/resumoIaAcompanhamento";
import { baixarPlanilhaSaneamento } from "@/lib/exportarSaneamentoCarteira";
import {
  ROTULO_SITUACAO_ITEM, ROTULO_SITUACAO_SANEAMENTO, dataHoraBrasilia, nomesCamposDivergentes, resultadoDoItem,
  situacaoSaneamento, type ItemSaneamento, type Saneamento, type SituacaoItemSaneamento,
} from "@/lib/saneamentoCarteira";

const COR_SITUACAO: Record<SituacaoItemSaneamento, string> = {
  com_novidade: "border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400",
  sem_novidade: "border-border bg-muted text-muted-foreground",
  sem_dados: "border-amber-500/40 bg-amber-500/10 text-amber-700 dark:text-amber-400",
  falha: "border-destructive/40 bg-destructive/10 text-destructive",
  ja_em_consulta: "border-sky-500/40 bg-sky-500/10 text-sky-700 dark:text-sky-400",
  nao_consultado: "border-border bg-background text-muted-foreground",
};

type Props = {
  saneamento: Saneamento;
  itens: ItemSaneamento[];
  carregando: boolean;
  coordenacao: string;
  quemFez: string;
  filtro: string;
  onFiltro: (v: string) => void;
};

/** Relatório gravado de um saneamento: totais e uma linha por processo. */
export function RelatorioSaneamento({ saneamento: s, itens, carregando, coordenacao, quemFez, filtro, onFiltro }: Props) {
  const [baixando, setBaixando] = useState(false);
  const visiveis = useMemo(() => (filtro === "todas" ? itens : itens.filter((i) => i.situacao === filtro)), [itens, filtro]);
  const cartoes: [string, number][] = [
    ["Consultados", s.consultados],
    ["Com novidade", s.com_novidade],
    ["Movimentações novas", s.movimentacoes_novas],
    ["Campos divergentes", s.divergencias],
    ["Sem dados", s.sem_dados],
    ["Falhas", s.falhas],
    ["Já em consulta", s.ja_em_consulta],
    ["Não consultados", s.nao_consultados],
  ];

  const baixar = async () => {
    setBaixando(true);
    try {
      await baixarPlanilhaSaneamento(s, itens, coordenacao, quemFez);
    } catch (e: any) {
      toast.error("Não foi possível gerar a planilha", { description: e?.message ?? String(e) });
    } finally {
      setBaixando(false);
    }
  };

  return (
    <section className="space-y-4" aria-label="Relatório do saneamento">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold">Relatório de {dataHoraBrasilia(s.iniciado_em)}</h2>
          <p className="text-sm text-muted-foreground">
            {quemFez} · {s.total_processos} processo(s) · {ROTULO_SITUACAO_SANEAMENTO[situacaoSaneamento(s)]}
            {s.finalizado_em ? ` · terminou em ${dataHoraBrasilia(s.finalizado_em)}` : ""}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Select value={filtro} onValueChange={onFiltro}>
            <SelectTrigger className="h-9 w-48" aria-label="Filtrar por situação"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="todas">Todas as situações</SelectItem>
              {(Object.keys(ROTULO_SITUACAO_ITEM) as SituacaoItemSaneamento[]).map((k) => (
                <SelectItem key={k} value={k}>{ROTULO_SITUACAO_ITEM[k]}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Button variant="outline" size="sm" className="h-9" onClick={() => void baixar()} disabled={baixando || itens.length === 0}>
            {baixando ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Download className="mr-2 h-4 w-4" />}
            Baixar planilha
          </Button>
        </div>
      </div>

      <dl className="grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-8">
        {cartoes.map(([rotulo, valor]) => (
          <div key={rotulo} className="rounded-md border bg-card p-3">
            <dt className="text-xs text-muted-foreground">{rotulo}</dt>
            <dd className="text-xl font-semibold tabular-nums">{valor}</dd>
          </div>
        ))}
      </dl>
      {s.consultados > 0 && (
        <p className="text-sm text-muted-foreground">
          A Judit mostrou {s.movimentacoes_vistas} movimentação(ões) nos {s.consultados} processo(s) consultado(s)
          {s.movimentacoes_novas === 0 ? ", e nenhuma delas era nova" : `, das quais ${s.movimentacoes_novas} nova(s)`}.
          {s.partes_atualizadas > 0 && ` ${s.partes_atualizadas} parte(s) atualizadas na aba Partes.`}
          {s.andamentos_registrados > 0 && ` ${s.andamentos_registrados} andamento(s) registrados na aba Andamentos.`}
          {s.campos_preenchidos > 0 && ` ${s.campos_preenchidos} campo(s) vazio(s) do cadastro foram preenchidos.`}
          {s.divergencias > 0 && " Nos campos divergentes, o valor digitado pelo advogado foi preservado."}
        </p>
      )}

      <div className="overflow-x-auto rounded-md border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="min-w-[220px]">Processo</TableHead>
              <TableHead>Situação</TableHead>
              <TableHead className="min-w-[260px]">Resultado</TableHead>
              <TableHead className="min-w-[220px]">Campos divergentes</TableHead>
              <TableHead className="whitespace-nowrap">Consultado em</TableHead>
              <TableHead className="w-10"><span className="sr-only">Abrir processo</span></TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {carregando ? (
              <TableRow><TableCell colSpan={6} className="text-sm text-muted-foreground">Carregando relatório…</TableCell></TableRow>
            ) : visiveis.length === 0 ? (
              <TableRow><TableCell colSpan={6} className="text-sm text-muted-foreground">Nenhum processo nesta situação.</TableCell></TableRow>
            ) : visiveis.map((i) => {
              const campos = nomesCamposDivergentes(i.campos_divergentes);
              return (
                <TableRow key={i.id} className="align-top">
                  <TableCell>
                    <span className="font-mono text-sm">{i.numero || "Sem número"}</span>
                    <p className="max-w-[320px] truncate text-xs text-muted-foreground" title={i.partes ?? undefined}>{i.partes || "Partes não informadas"}</p>
                  </TableCell>
                  <TableCell>
                    <Badge variant="outline" className={cn("whitespace-nowrap", COR_SITUACAO[i.situacao])}>{ROTULO_SITUACAO_ITEM[i.situacao] ?? i.situacao}</Badge>
                  </TableCell>
                  <TableCell className="text-sm">
                    {resultadoDoItem(i)}
                    {i.categorias_ia && (
                      <div className="mt-1 flex flex-wrap gap-1">
                        {Object.entries(i.categorias_ia).map(([k, v]) => (
                          <Badge key={k} variant="secondary" className="text-[10px]">{rotuloCategoria(k) ?? k}: {v}</Badge>
                        ))}
                      </div>
                    )}
                  </TableCell>
                  <TableCell className="text-sm">
                    {i.divergencias === 0 ? <span className="text-muted-foreground">—</span> : (
                      <>
                        <span className="font-medium text-amber-700 dark:text-amber-400">{i.divergencias}</span>
                        {campos.length > 0 && <span className="text-muted-foreground">: {campos.join(", ")}</span>}
                      </>
                    )}
                  </TableCell>
                  <TableCell className="whitespace-nowrap text-sm tabular-nums text-muted-foreground">{dataHoraBrasilia(i.consultado_em)}</TableCell>
                  <TableCell>
                    {i.processo_id && (
                      <Button asChild variant="ghost" size="icon" className="h-8 w-8">
                        <Link to={`/processos/${i.processo_id}`} aria-label={`Abrir processo ${i.numero ?? ""}`}><ExternalLink className="h-4 w-4" /></Link>
                      </Button>
                    )}
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </div>
    </section>
  );
}
