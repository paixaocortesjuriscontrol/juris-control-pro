import { useEffect, useState } from "react";
import { motivoFalhaFuncao } from "@/lib/motivoFalhaFuncao";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import ReactMarkdown from "react-markdown";
import { Copy, FileDown, History, Link2, Loader2, Sparkles, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { useIaPessoal } from "@/hooks/useIaPessoal";
import { SeloIaUsada } from "@/components/comum/SeloIaUsada";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { BaseTribunal, chaveHistoricoIaTribunal, DecisaoTribunal, filtrosDataIaTribunal, ParecerIaTribunal, TribunalCodigo } from "@/lib/jurisprudenciaTribunais";
import { gerarWordParecerIaTribunal, parecerIaTribunalTexto } from "@/lib/exportarJurisprudenciaTribunais";

type Consulta = {
  id?: string | null;
  pergunta: string;
  resposta: ParecerIaTribunal | null;
  precedentes: DecisaoTribunal[];
  aviso?: string;
  falhas?: { id: string; numero: string; erro: string }[];
};
const ETAPAS = ["Planejando as buscas", "Consultando a fonte oficial", "Lendo as decisões", "Escrevendo a resposta"];

export function ConsultaIaTribunais({ tribunal, bases, onAbrir, onVincular }: { tribunal: TribunalCodigo; bases: { codigo: BaseTribunal; nome: string }[]; onAbrir: (d: DecisaoTribunal) => void; onVincular: (d: DecisaoTribunal) => void }) {
  const { user } = useAuth();
  const { avisarFalhaIa } = useIaPessoal();
  const userId = user?.id;
  const qc = useQueryClient();
  const [pergunta, setPergunta] = useState("");
  const [base, setBase] = useState<BaseTribunal>("acordaos");
  const [ini, setIni] = useState("");
  const [fim, setFim] = useState("");
  const [carregando, setCarregando] = useState(false);
  const [etapa, setEtapa] = useState(0);
  const [conversa, setConversa] = useState<Consulta[]>([]);

  useEffect(() => { setConversa([]); setPergunta(""); }, [userId]);

  const historico = useQuery({
    queryKey: chaveHistoricoIaTribunal(userId, tribunal),
    enabled: Boolean(userId),
    queryFn: async () => {
      if (!userId) return [];
      const { data, error } = await supabase.from("jurisprudencia_tribunais_consultas_ia")
        .select("id,pergunta,resposta,precedentes,created_at").eq("user_id", userId).eq("tribunal", tribunal)
        .order("created_at", { ascending: false }).limit(30);
      if (error) throw error;
      return data || [];
    },
  });

  const perguntar = async (aprofundar: boolean) => {
    if (pergunta.trim().length < 5) { toast.error("Escreva a pergunta com um pouco mais de detalhe."); return; }
    if (!user) { toast.error("Sua sessão expirou. Entre novamente."); return; }
    setCarregando(true); setEtapa(0);
    const t = setInterval(() => setEtapa((e) => Math.min(e + 1, ETAPAS.length - 1)), 6000);
    const ultima = aprofundar ? conversa[conversa.length - 1] : null;
    const filtros = filtrosDataIaTribunal(tribunal, base, ini, fim);
    try {
      const { data, error } = await supabase.functions.invoke("jurisprudencia-tribunais", { body: {
        acao: "consulta_ia", tribunal, pergunta: pergunta.trim(), filtros,
        anterior: ultima?.resposta ? parecerIaTribunalTexto(ultima.pergunta, ultima.resposta).slice(0, 7500) : undefined,
      } });
      if (error || data?.error) throw new Error(typeof data?.error === "string" ? data.error : await motivoFalhaFuncao(error, "A consulta não respondeu. Tente de novo."));
      const nova: Consulta = { pergunta: pergunta.trim(), resposta: data.resposta, precedentes: data.precedentes || [], aviso: data.aviso, falhas: data.falhas || [] };
      const { data: salvo, error: erroHistorico } = await supabase.from("jurisprudencia_tribunais_consultas_ia").insert({
        user_id: user.id, tribunal, pergunta: nova.pergunta, filtros,
        buscas: (data.buscas || []) as any, resposta: data.resposta as any,
        precedentes: (data.precedentes || []) as any,
      }).select("id").single();
      if (erroHistorico) toast.warning("A resposta foi concluída, mas não foi possível salvar o histórico.");
      else {
        nova.id = salvo.id;
        await qc.invalidateQueries({ queryKey: chaveHistoricoIaTribunal(userId, tribunal) });
      }
      setConversa((c) => (aprofundar ? [...c, nova] : [nova]));
      setPergunta("");
    } catch (e) { avisarFalhaIa((e as Error).message); }
    finally { clearInterval(t); setCarregando(false); }
  };

  const apagar = async (id: string) => {
    const { error } = await supabase.from("jurisprudencia_tribunais_consultas_ia").delete().eq("id", id);
    if (error) { toast.error("Não foi possível apagar."); return; }
    await qc.invalidateQueries({ queryKey: chaveHistoricoIaTribunal(userId, tribunal) });
  };

  return (
    <div className="grid gap-4 lg:grid-cols-[1fr_280px]">
      <div className="space-y-4">
        <Card><CardContent className="p-4 space-y-3">
          <div className="space-y-1"><Label htmlFor="ia-tribunal-pergunta">Sua pergunta ao {tribunal}</Label>
            <Textarea id="ia-tribunal-pergunta" rows={3} value={pergunta} onChange={(e) => setPergunta(e.target.value)}
              placeholder={`ex.: Qual o posicionamento do ${tribunal} sobre a incidência de horas extras no divisor de férias?`} /></div>
          <div className="flex flex-wrap gap-3 items-end">
            <div className="space-y-1"><Label className="text-xs">Tipo de documento</Label>
              <Select value={base} onValueChange={(v) => setBase(v as BaseTribunal)}><SelectTrigger className="h-8 w-56"><SelectValue /></SelectTrigger><SelectContent>
                {bases.map((b) => <SelectItem key={b.codigo} value={b.codigo}>{b.nome}</SelectItem>)}
              </SelectContent></Select></div>
            <div className="space-y-1"><Label className="text-xs">{tribunal === "STJ" ? "Publicação de" : "Julgados de"}</Label><Input aria-label={tribunal === "STJ" ? "Publicação de" : "Julgados de"} type="date" value={ini} onChange={(e) => setIni(e.target.value)} className="h-8 w-40" /></div>
            <div className="space-y-1"><Label className="text-xs">{tribunal === "STJ" ? "Publicação até" : "até"}</Label><Input aria-label={tribunal === "STJ" ? "Publicação até" : "Julgados até"} type="date" value={fim} onChange={(e) => setFim(e.target.value)} className="h-8 w-40" /></div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Button onClick={() => perguntar(false)} disabled={carregando}>{carregando ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}Pesquisar com IA</Button>
            {conversa.length > 0 && <Button variant="outline" onClick={() => perguntar(true)} disabled={carregando}>Aprofundar na mesma conversa</Button>}
            <SeloIaUsada className="ml-auto" />
          </div>
          {carregando && <p className="text-sm text-muted-foreground">{ETAPAS[etapa]}… (pode levar até 1 minuto)</p>}
        </CardContent></Card>
        {conversa.map((c, i) => <Parecer key={c.id || i} c={c} tribunal={tribunal} onAbrir={onAbrir} onVincular={onVincular} />)}
      </div>
      <Card className="h-fit"><CardContent className="p-3 space-y-2">
        <p className="text-sm font-medium flex items-center gap-1"><History className="h-4 w-4" />Minhas consultas</p>
        {historico.isLoading && <Loader2 className="h-4 w-4 animate-spin" />}
        {historico.error && <p className="text-xs text-destructive">Não foi possível carregar o histórico.</p>}
        {(historico.data || []).length === 0 && !historico.isLoading && <p className="text-xs text-muted-foreground">Nenhuma ainda.</p>}
        {(historico.data || []).map((h) => <div key={h.id} className="flex items-start gap-1 group">
          <button className="text-left text-xs hover:underline flex-1 line-clamp-2" onClick={() => setConversa([{ id: h.id, pergunta: h.pergunta, resposta: h.resposta as unknown as ParecerIaTribunal, precedentes: (h.precedentes || []) as unknown as DecisaoTribunal[] }])}>
            {h.pergunta}<span className="block text-muted-foreground">{new Date(h.created_at).toLocaleString("pt-BR", { timeZone: "America/Sao_Paulo" })}</span>
          </button>
          <Button variant="ghost" size="icon" className="h-6 w-6" title="Apagar" onClick={() => apagar(h.id)}><Trash2 className="h-3 w-3" /></Button>
        </div>)}
      </CardContent></Card>
    </div>
  );
}

function Parecer({ c, tribunal, onAbrir, onVincular }: { c: Consulta; tribunal: TribunalCodigo; onAbrir: (d: DecisaoTribunal) => void; onVincular: (d: DecisaoTribunal) => void }) {
  const r = c.resposta;
  return <Card><CardContent className="p-4 space-y-2">
    <p className="text-sm text-muted-foreground">Pergunta: <span className="text-foreground font-medium">{c.pergunta}</span></p>
    {!r ? <p className="text-sm">{c.aviso || "Sem resposta."}</p> : <>
      {(r.removidos || 0) > 0 && <p className="text-xs rounded bg-amber-50 border border-amber-200 text-amber-900 p-2">A IA citou {r.removidos} link(s) ou número(s) que não vieram da pesquisa; foram retirados ou marcados como não conferidos.</p>}
      {(c.falhas?.length || 0) > 0 && <p className="text-xs rounded bg-muted p-2">{c.falhas!.length} decisão(ões) não tiveram a íntegra recuperada e não foram apresentadas como lidas.</p>}
      {r.markdown ? <div className="prose prose-sm max-w-none dark:prose-invert prose-headings:mt-4 prose-headings:mb-1 prose-h3:text-base">
        <ReactMarkdown components={{ a: ({ href, children }) => {
          const prefixo = `#${tribunal.toLowerCase()}-`;
          if (href?.toLowerCase().startsWith(prefixo)) {
            const d = c.precedentes.find((x) => x.id === href.slice(prefixo.length));
            return d ? <button type="button" className="text-primary underline" onClick={() => onAbrir(d)}>{children}</button> : <>{children}</>;
          }
          return <a href={href} target="_blank" rel="noreferrer" className="text-primary underline">{children}</a>;
        } }}>{r.markdown}</ReactMarkdown>
      </div> : <p className="text-sm whitespace-pre-line">{r.resumo}</p>}
      {c.precedentes.length > 0 && <div className="flex flex-wrap gap-2 text-xs">
        <span className="text-muted-foreground self-center">Decisões recuperadas:</span>
        {c.precedentes.map((d) => <Button key={d.id} size="sm" variant="ghost" className="h-6" onClick={() => onVincular(d)}><Link2 className="h-3 w-3" />{d.numero_formatado || d.id}</Button>)}
      </div>}
      <div className="flex gap-2 pt-2">
        <Button size="sm" variant="outline" onClick={async () => { await navigator.clipboard.writeText(parecerIaTribunalTexto(c.pergunta, r)); toast.success("Resposta copiada"); }}><Copy className="h-4 w-4" />Copiar</Button>
        <Button size="sm" variant="outline" onClick={() => gerarWordParecerIaTribunal(c.pergunta, r, tribunal)}><FileDown className="h-4 w-4" />Word</Button>
      </div>
    </>}
  </CardContent></Card>;
}
