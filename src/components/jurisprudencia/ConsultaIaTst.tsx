import { useEffect, useState } from "react";
import { motivoFalhaFuncao } from "@/lib/motivoFalhaFuncao";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Copy, FileDown, History, Link2, Loader2, Sparkles, Trash2 } from "lucide-react";
import { toast } from "sonner";
import ReactMarkdown from "react-markdown";
import { supabase } from "@/integrations/supabase/client";
import { chaveHistoricoIaTst, DecisaoTst, dataBr, tituloCaso } from "@/lib/jurisprudenciaTst";
import { useAuth } from "@/contexts/AuthContext";
import { useIaPessoal } from "@/hooks/useIaPessoal";
import { SeloIaUsada } from "@/components/comum/SeloIaUsada";
import { ParecerIaTst, gerarWordParecerIa, parecerIaTexto } from "@/lib/exportarJurisprudenciaTst";

type Orgao = { codigo: number; descricao: string };
type Consulta = { id?: string | null; pergunta: string; resposta: ParecerIaTst | null; precedentes: DecisaoTst[]; aviso?: string };

const ETAPAS = ["Planejando a busca", "Consultando o TST", "Lendo os acórdãos", "Escrevendo a resposta"];

export function ConsultaIaTst({ orgaos, onAbrir, onVincular }: { orgaos: Orgao[]; onAbrir: (d: DecisaoTst) => void; onVincular: (d: DecisaoTst) => void }) {
  const { user } = useAuth();
  const { avisarFalhaIa } = useIaPessoal();
  const userId = user?.id;
  const qc = useQueryClient();
  const [pergunta, setPergunta] = useState("");
  const [clientePolo, setClientePolo] = useState("");
  const [orgaosSel, setOrgaosSel] = useState<Orgao[]>([{ codigo: 53, descricao: "Subseção I Especializada em Dissídios Individuais" } as Orgao]);
  const [ini, setIni] = useState(""); const [fim, setFim] = useState("");
  const [carregando, setCarregando] = useState(false);
  const [etapa, setEtapa] = useState(0);
  const [conversa, setConversa] = useState<Consulta[]>([]);

  useEffect(() => { setConversa([]); setPergunta(""); }, [userId]);

  const historico = useQuery({
    queryKey: chaveHistoricoIaTst(userId),
    enabled: Boolean(userId),
    queryFn: async () => {
      if (!userId) return [];
      const { data, error } = await supabase.from("jurisprudencia_tst_consultas_ia").select("id,pergunta,resposta,precedentes,created_at").eq("user_id", userId).order("created_at", { ascending: false }).limit(30);
      if (error) throw error; return data || [];
    },
  });

  const perguntar = async (aprofundar: boolean) => {
    if (pergunta.trim().length < 5) { toast.error("Escreva a pergunta com um pouco mais de detalhe."); return; }
    if (!userId) { toast.error("Sua sessão expirou. Entre novamente."); return; }
    setCarregando(true); setEtapa(0);
    const t = setInterval(() => setEtapa((e) => Math.min(e + 1, ETAPAS.length - 1)), 6000);
    const ultima = aprofundar ? conversa[conversa.length - 1] : null;
    try {
      const { data, error } = await supabase.functions.invoke("jurisprudencia-tst", { body: {
        acao: "consulta_ia", pergunta: pergunta.trim(), cliente_polo: clientePolo.trim() || undefined, orgaosJudicantes: orgaosSel,
        julgamentoInicial: ini || null, julgamentoFinal: fim || null,
        anterior: ultima?.resposta ? parecerIaTexto(ultima.pergunta, ultima.resposta).slice(0, 7500) : undefined,
      } });
      if (error || data?.error) throw new Error(typeof data?.error === "string" ? data.error : await motivoFalhaFuncao(error, "A consulta não respondeu, tente de novo."));
      const nova: Consulta = { id: data.id, pergunta: pergunta.trim(), resposta: data.resposta, precedentes: data.precedentes || [], aviso: data.aviso };
      setConversa((c) => (aprofundar ? [...c, nova] : [nova]));
      setPergunta("");
      await qc.invalidateQueries({ queryKey: chaveHistoricoIaTst(userId) });
    } catch (e) { avisarFalhaIa((e as Error).message); }
    finally { clearInterval(t); setCarregando(false); }
  };

  const apagar = async (id: string) => {
    const { error } = await supabase.from("jurisprudencia_tst_consultas_ia").delete().eq("id", id);
    if (error) { toast.error("Não foi possível apagar."); return; }
    await qc.invalidateQueries({ queryKey: chaveHistoricoIaTst(userId) });
  };

  return (
    <div className="grid gap-4 lg:grid-cols-[1fr_280px]">
      <div className="space-y-4">
        <Card><CardContent className="p-4 space-y-3">
          <div className="space-y-1">
            <Label htmlFor="ia-cliente" className="text-xs">Cliente e polo (opcional)</Label>
            <Input id="ia-cliente" value={clientePolo} onChange={(e) => setClientePolo(e.target.value)} maxLength={200} className="h-8"
              placeholder="ex.: Santander – reclamado" />
          </div>
          <Label htmlFor="ia-pergunta">Sua pergunta</Label>
          <Textarea id="ia-pergunta" rows={3} value={pergunta} onChange={(e) => setPergunta(e.target.value)}
            placeholder="ex.: Qual o posicionamento da SBDI-1 sobre o direito dos aposentados do Santander (ex-Banespa) à PLR?" />
          <div className="flex flex-wrap gap-3 items-end">
            <div className="space-y-1"><Label className="text-xs">Julgados de</Label><Input type="date" value={ini} onChange={(e) => setIni(e.target.value)} className="h-8 w-40" /></div>
            <div className="space-y-1"><Label className="text-xs">até</Label><Input type="date" value={fim} onChange={(e) => setFim(e.target.value)} className="h-8 w-40" /></div>
          </div>
          {orgaos.length > 0 && (
            <details className="text-sm"><summary className="cursor-pointer text-muted-foreground">Limitar órgão julgador ({orgaosSel.length || "todos"})</summary>
              <div className="grid gap-1 mt-2 sm:grid-cols-2 max-h-48 overflow-auto">
                {orgaos.map((o) => (
                  <label key={o.codigo} className="flex items-center gap-2 text-xs">
                    <Checkbox checked={orgaosSel.some((x) => x.codigo === o.codigo)}
                      onCheckedChange={(v) => setOrgaosSel((s) => v ? [...s, { codigo: o.codigo, descricao: o.descricao }] : s.filter((x) => x.codigo !== o.codigo))} />{o.descricao}
                  </label>))}
              </div></details>)}
          <div className="flex flex-wrap items-center gap-2">
            <Button onClick={() => perguntar(false)} disabled={carregando}>{carregando ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}Pesquisar com IA</Button>
            {conversa.length > 0 && <Button variant="outline" onClick={() => perguntar(true)} disabled={carregando}>Aprofundar na mesma conversa</Button>}
            <SeloIaUsada className="ml-auto" />
          </div>
          {carregando && <p className="text-sm text-muted-foreground">{ETAPAS[etapa]}… (pode levar até 1 minuto)</p>}
        </CardContent></Card>

        {conversa.map((c, i) => <Parecer key={c.id || i} c={c} onAbrir={onAbrir} onVincular={onVincular} />)}
      </div>

      <Card className="h-fit"><CardContent className="p-3 space-y-2">
        <p className="text-sm font-medium flex items-center gap-1"><History className="h-4 w-4" />Minhas consultas</p>
        {historico.isLoading && <Loader2 className="h-4 w-4 animate-spin" />}
        {(historico.data || []).length === 0 && !historico.isLoading && <p className="text-xs text-muted-foreground">Nenhuma ainda.</p>}
        {(historico.data || []).map((h: any) => (
          <div key={h.id} className="flex items-start gap-1 group">
            <button className="text-left text-xs hover:underline flex-1 line-clamp-2"
              onClick={() => setConversa([{ id: h.id, pergunta: h.pergunta, resposta: h.resposta, precedentes: h.precedentes || [] }])}>
              {h.pergunta}<span className="block text-muted-foreground">{new Date(h.created_at).toLocaleString("pt-BR", { timeZone: "America/Sao_Paulo" })}</span>
            </button>
            <Button variant="ghost" size="icon" className="h-6 w-6" title="Apagar" onClick={() => apagar(h.id)}><Trash2 className="h-3 w-3" /></Button>
          </div>))}
      </CardContent></Card>
    </div>
  );
}

function Lista({ titulo, itens }: { titulo: string; itens: string[] }) {
  if (!itens?.length) return null;
  return <div><h3 className="font-semibold mt-3 mb-1">{titulo}</h3><ul className="list-disc pl-5 space-y-1 text-sm">{itens.map((x, i) => <li key={i}>{x}</li>)}</ul></div>;
}

function Parecer({ c, onAbrir, onVincular }: { c: Consulta; onAbrir: (d: DecisaoTst) => void; onVincular: (d: DecisaoTst) => void }) {
  const r = c.resposta;
  return (
    <Card><CardContent className="p-4 space-y-2">
      <p className="text-sm text-muted-foreground">Pergunta: <span className="text-foreground font-medium">{c.pergunta}</span></p>
      {!r ? <p className="text-sm">{c.aviso || "Sem resposta."}</p> : r.markdown ? <>
        {(r.removidos || 0) > 0 && <p className="text-xs rounded bg-amber-50 border border-amber-200 text-amber-900 p-2">A IA citou {r.removidos} link(s) ou número(s) que não vieram da pesquisa; foram retirados ou marcados como "não conferido".</p>}
        <div className="prose prose-sm max-w-none dark:prose-invert prose-headings:mt-4 prose-headings:mb-1 prose-h3:text-base">
          <ReactMarkdown components={{ a: ({ href, children }) => {
            if (href?.startsWith("#tst-")) {
              const d = c.precedentes.find((x) => String(x.id) === href.slice(5));
              return d ? <button type="button" className="text-primary underline" onClick={() => onAbrir(d)}>{children}</button> : <>{children}</>;
            }
            return <a href={href} target="_blank" rel="noreferrer" className="text-primary underline">{children}</a>;
          } }}>{r.markdown}</ReactMarkdown>
        </div>
        {c.precedentes.length > 0 && <div className="flex flex-wrap gap-2 text-xs">
          <span className="text-muted-foreground self-center">Vincular a processo:</span>
          {c.precedentes.map((d) => <Button key={d.id} size="sm" variant="ghost" className="h-6" onClick={() => onVincular(d)}><Link2 className="h-3 w-3" />{d.numero_formatado || d.id}</Button>)}
        </div>}
        <div className="flex gap-2 pt-2">
          <Button size="sm" variant="outline" onClick={async () => { await navigator.clipboard.writeText(parecerIaTexto(c.pergunta, r)); toast.success("Resposta copiada"); }}><Copy className="h-4 w-4" />Copiar</Button>
          <Button size="sm" variant="outline" onClick={() => gerarWordParecerIa(c.pergunta, r)}><FileDown className="h-4 w-4" />Word</Button>
        </div>
      </> : <>
        <div className="rounded-md border-l-4 border-primary bg-primary/5 p-3"><h3 className="font-semibold mb-1">Resposta</h3><p className="text-sm whitespace-pre-line leading-relaxed">{r.resumo}</p></div>
        <Lista titulo="A tese" itens={r.tese} />
        {r.precedentes.length > 0 && <div><h3 className="font-semibold mt-3 mb-1">Principais acórdãos (mais recentes primeiro)</h3>
          <div className="space-y-2">{r.precedentes.map((p, i) => {
            const d = c.precedentes.find((x) => x.id === p.id);
            return (
              <div key={p.id} className="rounded border p-2 text-sm">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-semibold text-primary">{i + 1}.</span>
                  <span className="font-medium">{p.numero || d?.numero_formatado}</span>
                  {i === 0 && <Badge>Mais recente</Badge>}
                  {p.orgao && <Badge variant="secondary">{p.orgao}</Badge>}
                  {p.resultado && <Badge variant="outline">{p.resultado}</Badge>}
                </div>
                <p className="text-xs text-muted-foreground">Rel. {tituloCaso(p.relator || d?.relator || "")}{d?.dta_julgamento ? ` · julgado em ${dataBr(d.dta_julgamento)}` : p.julgamento ? ` · julgado em ${p.julgamento}` : ""}</p>
                <p className="mt-1">{p.tese}</p>
                {d && <div className="flex gap-2 mt-1">
                  <Button size="sm" variant="link" className="h-6 px-0" onClick={() => onAbrir(d)}>Íntegra</Button>
                  <Button size="sm" variant="ghost" className="h-6" onClick={() => onVincular(d)}><Link2 className="h-3 w-3" />Vincular a processo</Button>
                </div>}
              </div>);
          })}</div></div>}
        {r.citados_nos_votos.length > 0 && <Lista titulo="Precedentes citados nos votos" itens={r.citados_nos_votos.map((x) => `${x.referencia} — ${x.observacao}`)} />}
        <Lista titulo="Pendências (repetitivos, IRR, repercussão geral)" itens={r.pendencias} />
        <Lista titulo="Divergências" itens={r.divergencias} />
        <div className="rounded bg-muted p-2 mt-2"><Lista titulo="Ressalvas sobre a pesquisa" itens={r.ressalvas} /></div>
        <div className="flex gap-2 pt-2">
          <Button size="sm" variant="outline" onClick={async () => { await navigator.clipboard.writeText(parecerIaTexto(c.pergunta, r)); toast.success("Resposta copiada"); }}><Copy className="h-4 w-4" />Copiar</Button>
          <Button size="sm" variant="outline" onClick={() => gerarWordParecerIa(c.pergunta, r)}><FileDown className="h-4 w-4" />Word</Button>
        </div>
      </>}
    </CardContent></Card>
  );
}
