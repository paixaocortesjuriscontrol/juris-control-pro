import { useState } from "react";
import * as XLSX from "xlsx";
import { MainLayout } from "@/components/layout/MainLayout";
import { VoltarAdminTstButton } from "@/components/admin-tst/VoltarAdminTstButton";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
import { Loader2, Download, Save } from "lucide-react";
import { toast } from "sonner";
import { useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { lerPlanilhaRetificacaoComResumo, type LinhaRetificacao } from "@/lib/retificarDistribuicaoTst";
import { iniciarAuditoriaLote, finalizarAuditoriaLote } from "@/lib/auditoriaLoteAdminTst";
import { normalizeMateriaNome } from "@/utils/outraMateria";
import { resetPedidosPorDossie } from "@/utils/pedidosPorDossieCache";
import { resetMateriasOficiais } from "@/utils/materiasOficiaisCache";

type Base = { id: string; processo: string; dossie: string | null; equipe: string | null; centralizador: string | null; advogados_internos: string[] | null };
type Mudanca = { base: Base; linha: LinhaRetificacao; campos: Record<string, any>; pedidosDossie: string | null };

const fmtCnj = (d: string) => `${d.slice(0, 7)}-${d.slice(7, 9)}.${d.slice(9, 13)}.${d.slice(13, 14)}.${d.slice(14, 16)}.${d.slice(16)}`;

export default function RetificarDistribuicao() {
  const qc = useQueryClient();
  const [arquivo, setArquivo] = useState<File | null>(null);
  const [lendo, setLendo] = useState(false);
  const [gravando, setGravando] = useState(false);
  const [progresso, setProgresso] = useState(0);
  const [mudancas, setMudancas] = useState<Mudanca[] | null>(null);
  const [naoEncontrados, setNaoEncontrados] = useState<LinhaRetificacao[]>([]);
  const [totalLinhas, setTotalLinhas] = useState(0);
  const [ndCentralizador, setNdCentralizador] = useState(0);
  const [feito, setFeito] = useState<{ ok: number; erros: string[] } | null>(null);

  const ler = async (f: File) => {
    setArquivo(f); setLendo(true); setMudancas(null); setFeito(null);
    try {
      const wb = XLSX.read(new Uint8Array(await f.arrayBuffer()), { type: "array" });
      let nd = 0;
      const linhas = wb.SheetNames.flatMap((n) => {
        const r = lerPlanilhaRetificacaoComResumo(XLSX.utils.sheet_to_json<any[]>(wb.Sheets[n], { header: 1, raw: false, defval: "" }));
        nd += r.ndCentralizador;
        return r.linhas;
      });
      setNdCentralizador(nd);
      setTotalLinhas(linhas.length);
      const cnjs = [...new Set(linhas.map((l) => fmtCnj(l.digitos)))];
      const base: Base[] = [];
      for (let i = 0; i < cnjs.length; i += 200) {
        const { data, error } = await supabase.from("dados_benner").select("id, processo, dossie, equipe, centralizador, advogados_internos").in("processo", cnjs.slice(i, i + 200));
        if (error) throw error;
        base.push(...((data as any[]) || []));
      }
      const porCnj = new Map<string, Base[]>();
      for (const b of base) { const d = b.processo.replace(/\D/g, ""); porCnj.set(d, [...(porCnj.get(d) || []), b]); }
      const lista: Mudanca[] = [];
      const faltam: LinhaRetificacao[] = [];
      for (const l of linhas) {
        const achados = porCnj.get(l.digitos);
        if (!achados?.length) { faltam.push(l); continue; }
        for (const b of achados) {
          const campos: Record<string, any> = {};
          if (l.dossie && l.dossie !== b.dossie) campos.dossie = l.dossie;
          if (l.equipe && l.equipe !== b.equipe) campos.equipe = l.equipe;
          if (l.centralizador && l.centralizador !== b.centralizador) campos.centralizador = l.centralizador;
          if (l.advogado && (b.advogados_internos || []).join("|") !== l.advogado) campos.advogados_internos = [l.advogado];
          const pedidosDossie = l.pedidos ? (l.dossie || b.dossie) : null;
          if (Object.keys(campos).length || pedidosDossie) lista.push({ base: b, linha: l, campos, pedidosDossie });
        }
      }
      setMudancas(lista); setNaoEncontrados(faltam);
    } catch (e: any) {
      toast.error("Não foi possível ler a planilha: " + (e?.message || e));
    } finally { setLendo(false); }
  };

  const gravar = async () => {
    if (!mudancas?.length) return;
    setGravando(true); setProgresso(0);
    const erros: string[] = [];
    let ok = 0;
    const auditId = await iniciarAuditoriaLote({ tipo: "retificar_distribuicao", ferramenta: "Retificar dossiê, equipe, advogado, centralizador e pedidos", arquivoNome: arquivo?.name, totalLinhas, detalhes: { linhas_nd_centralizador: ndCentralizador } });
    try {
      // Lista oficial de matérias recebe pedidos que ainda não existem
      const todos = new Map<string, string>();
      mudancas.forEach((m) => m.linha.pedidos?.forEach((p) => { const n = normalizeMateriaNome(p); if (n && !todos.has(n)) todos.set(n, p); }));
      if (todos.size) {
        const { data } = await supabase.from("materias_pedidos_oficiais" as any).select("nome").limit(5000);
        const tem = new Set(((data as any[]) || []).map((r) => normalizeMateriaNome(r.nome)));
        const novos = [...todos].filter(([n]) => !tem.has(n)).map(([, nome]) => ({ nome, ativo: true }));
        if (novos.length) await supabase.from("materias_pedidos_oficiais" as any).insert(novos as any);
      }
      const dossiesFeitos = new Set<string>();
      for (let i = 0; i < mudancas.length; i++) {
        const m = mudancas[i];
        try {
          if (Object.keys(m.campos).length) {
            const { data, error } = await supabase.from("dados_benner").update(m.campos as any).eq("id", m.base.id).select("id");
            if (error) throw error;
            if (!data?.length) throw new Error("sem permissão para alterar");
          }
          if (m.pedidosDossie && m.linha.pedidos && !dossiesFeitos.has(m.pedidosDossie)) {
            dossiesFeitos.add(m.pedidosDossie);
            const { error: eDel } = await supabase.from("pedidos_por_dossie" as any).delete().eq("dossie", m.pedidosDossie);
            if (eDel) throw eDel;
            const { error: eIns } = await supabase.from("pedidos_por_dossie" as any).insert(
              m.linha.pedidos.map((p) => ({ dossie: m.pedidosDossie, pedido: p, pedido_normalizado: normalizeMateriaNome(p), origem: arquivo?.name || "retificacao" })) as any);
            if (eIns) throw eIns;
          }
          ok++;
        } catch (e: any) { erros.push(`${m.base.processo}: ${e?.message || e}`); }
        setProgresso(Math.round(((i + 1) / mudancas.length) * 100));
      }
      resetPedidosPorDossie(); resetMateriasOficiais();
      await qc.invalidateQueries();
      await finalizarAuditoriaLote(auditId, {
        status: "concluida", totalLinhas, atualizados: ok, erros: erros.length,
        itens: mudancas.map((m) => ({ processo: m.base.processo, dossie: m.base.dossie, acao: "retificado", campos: { antes: { dossie: m.base.dossie, equipe: m.base.equipe, centralizador: m.base.centralizador, advogados_internos: m.base.advogados_internos }, depois: m.campos, pedidos: m.linha.pedidos } })),
      } as any);
      setFeito({ ok, erros });
      toast.success(`${ok} processo(s) retificados${erros.length ? `, ${erros.length} com erro` : ""}.`);
    } catch (e: any) {
      await finalizarAuditoriaLote(auditId, { status: "erro", erro: e?.message, atualizados: ok } as any);
      toast.error("Erro ao gravar: " + (e?.message || e));
    } finally { setGravando(false); }
  };

  const baixarFaltantes = () => {
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(naoEncontrados.map((l) => ({ Processo: l.processo, "Dossiê": l.dossie || "" }))), "Não encontrados");
    XLSX.writeFile(wb, "retificacao_nao_encontrados.xlsx");
  };

  const conta = (k: string) => mudancas?.filter((m) => k in m.campos).length ?? 0;

  return (
    <MainLayout title="Retificar Distribuição">
      <div className="space-y-4 p-4 max-w-4xl">
        <VoltarAdminTstButton />
        <Card>
          <CardHeader>
            <CardTitle>Retificar dossiê, equipe, advogado, centralizador e pedidos</CardTitle>
            <CardDescription>
              Lê a planilha (todas as abas) pela coluna Processo e corrige na Distribuição TST os campos Dossiê, Equipe, Advogado interno, Centralizador e Pedidos.
              Células vazias, "#N/A" ou "N/D" e dossiê inválido (ex.: "BANCO NÃO É PARTE") não mudam nada. Linha com "N/D" no Centralizador não entra no banco de dados. Quando a linha traz pedidos, eles substituem os pedidos do dossiê.
              Mostra a conferência antes de gravar e registra os valores antigos na auditoria de lotes.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <Input type="file" accept=".xlsx,.xls" disabled={lendo || gravando} onChange={(e) => e.target.files?.[0] && ler(e.target.files[0])} />
            {lendo && <p className="flex items-center gap-2 text-sm"><Loader2 className="w-4 h-4 animate-spin" /> Lendo e conferindo...</p>}
            {mudancas && (
              <div className="space-y-3 text-sm">
                <p><b>{totalLinhas}</b> linhas com dados para corrigir · <b>{mudancas.length}</b> processos a alterar · <b>{naoEncontrados.length}</b> não encontrados na Distribuição TST</p>
                {ndCentralizador > 0 && (
                  <p className="text-amber-700">{ndCentralizador} linha(s) com "N/D" no Centralizador não entram no banco de dados.</p>
                )}
                <ul className="list-disc pl-5">
                  <li>Dossiê: {conta("dossie")}</li>
                  <li>Equipe: {conta("equipe")}</li>
                  <li>Advogado interno: {conta("advogados_internos")}</li>
                  <li>Centralizador: {conta("centralizador")}</li>
                  <li>Pedidos: {mudancas.filter((m) => m.pedidosDossie).length}</li>
                </ul>
                <div className="flex gap-2">
                  <Button onClick={gravar} disabled={gravando || !mudancas.length}>
                    {gravando ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Save className="w-4 h-4 mr-2" />} Gravar correções
                  </Button>
                  {naoEncontrados.length > 0 && <Button variant="outline" onClick={baixarFaltantes}><Download className="w-4 h-4 mr-2" /> Baixar não encontrados</Button>}
                </div>
                {gravando && <Progress value={progresso} />}
                {feito && (
                  <div>
                    <p className="text-emerald-700">{feito.ok} processo(s) corrigidos.</p>
                    {feito.erros.slice(0, 20).map((e) => <p key={e} className="text-destructive">{e}</p>)}
                  </div>
                )}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </MainLayout>
  );
}
