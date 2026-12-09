// Grade das Pautas de Julgamento no formato do modelo "Agenda 2027".
// As cores fixas aqui reproduzem a planilha das advogadas (exigência do modelo),
// por isso não usam os tokens de tema do sistema.
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Download, ExternalLink, Loader2, Paintbrush, Redo2, Trash2, Undo2, ArrowUpDown, Check, Maximize2, Minimize2, Info } from "lucide-react";
import type { PautaTst } from "@/hooks/usePautasTst";
import {
  ABAS, COR_SEPARADOR, PALETA, abaDaPauta, colunasDaAba, corDaCelula, corDoTexto, larguraPx, lerTsv,
  montarLinhas, paraTsv, valorExibido, valorParaGravar, type AbaPlanilha, type ColunaPlanilha, MODELOS_EQUIPE, abasDaEquipe, type ModeloEquipe,
} from "@/lib/planilhaPautas";
import { exportarPlanilhaPautas } from "@/lib/exportarPlanilhaPautas";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { ASSUNTOS_EQUIPE, PESSOAS_EQUIPE, TRTS_SUDESTE } from "@/lib/divisaoEquipesPautas";

export interface AtualizacaoPauta { id: string; campos: Record<string, any> }
interface Mudanca { id: string; campo: string; antes: any; depois: any }
type Pos = { r: number; c: number };

interface Props {
  pautas: PautaTst[];
  loading?: boolean;
  salvar: (atualizacoes: AtualizacaoPauta[]) => Promise<boolean>;
  sel: Set<string>;
  setSel: (s: Set<string>) => void;
  onAbrir: (p: PautaTst) => void;
  onExcluir: (p: PautaTst) => void;
  nomeExportacao: string;
}

const VERDE = "#217346";
const GRADE = "#D4D4D4";
const FONTE = "Calibri, Carlito, 'Segoe UI', sans-serif";
const GUTTER = 92;

export function PlanilhaPautas({ pautas, loading, salvar, sel, setSel, onAbrir, onExcluir, nomeExportacao }: Props) {
  const [params, setParams] = useSearchParams();
  const equipe: ModeloEquipe = params.get("modelo") === "priscila" ? "priscila" : "tatiana";
  const abas = abasDaEquipe(equipe);
  const aba = (abas.some((x) => x.id === params.get("aba")) ? params.get("aba") : abas[0].id) as AbaPlanilha;
  const setAba = (a: AbaPlanilha) => { const n = new URLSearchParams(params); n.set("aba", a); setParams(n, { replace: true }); };
  const info = abas.find((x) => x.id === aba)!;
  const setEquipe = (v: ModeloEquipe) => { const n = new URLSearchParams(params); n.set("modelo", v); n.delete("aba"); setParams(n, { replace: true }); };
  const cols = useMemo(() => colunasDaAba(aba, equipe), [aba, equipe]);

  const [telaCheia, setTelaCheia] = useState(false);
  useEffect(() => {
    if (!telaCheia) return;
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape" && !editRef.current) setTelaCheia(false); };
    window.addEventListener("keydown", esc);
    document.body.style.overflow = "hidden";
    return () => { window.removeEventListener("keydown", esc); document.body.style.overflow = ""; };
  }, [telaCheia]);
  // No modo normal a grade preenche o espaço que sobra até o fim da área útil da
  // página, terminando com o mesmo respiro de baixo que a tela cheia deixa (o
  // padding do contêiner). Medir na hora evita a conta fixa em rem, que grudava a
  // grade na barra inferior quando a barra de ferramentas ocupava mais linhas.
  const [alturaGrade, setAlturaGrade] = useState<number | null>(null);
  const medirAltura = useCallback(() => {
    const el = raiz.current;
    if (!el || telaCheia) return;
    const cont = el.closest("[data-page-scroll-container]") as HTMLElement | null;
    let nova: number;
    // A área da página encolhe até o conteúdo, então medir pela janela evita
    // um ciclo em que a grade fica do tamanho de uma linha.
    const padBaixo = cont ? parseFloat(getComputedStyle(cont).paddingBottom) || 0 : 0;
    nova = Math.floor(window.innerHeight - el.getBoundingClientRect().top - Math.max(24, padBaixo));
    nova = Math.max(240, nova);
    setAlturaGrade((a) => (a !== null && Math.abs(a - nova) <= 1 ? a : nova));
  }, [telaCheia]);
  // Sem lista de dependências: re-medir sempre que algo acima da grade mudar de
  // altura (barra de ferramentas que quebra linha, barra de seleção que aparece).
  useEffect(() => { medirAltura(); });
  useEffect(() => {
    const onResize = () => medirAltura();
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, [medirAltura]);

  const [ordem, setOrdem] = useState<{ campo: string; asc: boolean } | null>(null);
  const [filtros, setFiltros] = useState<Record<string, string>>({});
  useEffect(() => { setOrdem(null); setFiltros({}); setAnchor({ r: 0, c: 0 }); setFoco({ r: 0, c: 0 }); setEdit(null); }, [aba]);

  const contagem = useMemo(() => {
    const n: Record<string, number> = { agenda: 0, audiencias: 0, dispensas: 0 };
    pautas.forEach((p) => { n[abaDaPauta(p)]++; });
    return n;
  }, [pautas]);

  const linhas = useMemo(() => {
    let lista = pautas.filter((p) => abaDaPauta(p) === aba);
    const fs = Object.entries(filtros).filter(([, v]) => v.trim());
    if (fs.length) lista = lista.filter((p) => fs.every(([campo, v]) => {
      const c = cols.find((x) => x.campo === campo)!;
      return valorExibido(p, c).toLowerCase().includes(v.trim().toLowerCase());
    }));
    if (ordem) {
      const c = cols.find((x) => x.campo === ordem.campo)!;
      lista = [...lista].sort((x, y) => {
        const vx = String((x as any)[c.campo] ?? ""), vy = String((y as any)[c.campo] ?? "");
        if (!vx && vy) return 1; if (vx && !vy) return -1;
        return (ordem.asc ? 1 : -1) * vx.localeCompare(vy, "pt-BR", { numeric: true });
      });
    }
    return montarLinhas(lista, aba, !ordem);
  }, [pautas, aba, filtros, ordem, cols]);
  const dados = useMemo(() => linhas.flatMap((l) => (l.tipo === "dado" ? [l.pauta] : [])), [linhas]);

  const [anchor, setAnchor] = useState<Pos>({ r: 0, c: 0 });
  const [foco, setFoco] = useState<Pos>({ r: 0, c: 0 });
  const [edit, setEdit] = useState<{ r: number; c: number; texto: string } | null>(null);
  const [arrastando, setArrastando] = useState(false);
  const [preenchendo, setPreenchendo] = useState<number | null>(null);
  const [salvando, setSalvando] = useState(0);
  const desfazer = useRef<Mudanca[][]>([]);
  const refazer = useRef<Mudanca[][]>([]);
  const raiz = useRef<HTMLDivElement>(null);

  const ret = useMemo(() => ({
    r0: Math.min(anchor.r, foco.r), r1: Math.max(anchor.r, foco.r),
    c0: Math.min(anchor.c, foco.c), c1: Math.max(anchor.c, foco.c),
  }), [anchor, foco]);
  const maxR = dados.length - 1, maxC = cols.length - 1;
  const limitar = (p: Pos): Pos => ({ r: Math.max(0, Math.min(maxR, p.r)), c: Math.max(0, Math.min(maxC, p.c)) });

  const gravar = useCallback(async (mud: Mudanca[], registrar = true) => {
    const reais = mud.filter((m) => JSON.stringify(m.antes ?? null) !== JSON.stringify(m.depois ?? null));
    if (!reais.length) return;
    const porId = new Map<string, Record<string, any>>();
    reais.forEach((m) => porId.set(m.id, { ...(porId.get(m.id) || {}), [m.campo]: m.depois }));
    setSalvando((n) => n + 1);
    const ok = await salvar([...porId.entries()].map(([id, campos]) => ({ id, campos })));
    setSalvando((n) => n - 1);
    if (ok && registrar) { desfazer.current.push(reais); refazer.current = []; }
  }, [salvar]);

  /** Aplica textos digitados/colados nas células (r, c relativos à grade). */
  const aplicarTextos = useCallback((cels: { r: number; c: number; texto: string }[]) => {
    const mud: Mudanca[] = [];
    let invalidas = 0;
    for (const { r, c, texto } of cels) {
      const p = dados[r], col = cols[c];
      if (!p || !col) continue;
      const v = valorParaGravar(col, texto);
      if (v === undefined) { invalidas++; continue; }
      mud.push({ id: p.id, campo: col.campo, antes: (p as any)[col.campo] ?? null, depois: v });
    }
    if (invalidas) toast.error(`${invalidas} data(s) inválida(s) não foram gravadas. Use o formato DD/MM/AAAA.`);
    return gravar(mud);
  }, [dados, cols, gravar]);

  const iniciarEdicao = (texto?: string) => {
    const p = dados[foco.r], col = cols[foco.c];
    if (!p || !col) return;
    setEdit({ ...foco, texto: texto ?? valorExibido(p, col) });
  };

  const editRef = useRef(edit);
  editRef.current = edit;
  const confirmarEdicao = async (mover: Pos | null, emTodas = false) => {
    const e = editRef.current;
    if (!e) return;
    editRef.current = null;
    setEdit(null);
    if (emTodas) {
      const cels: { r: number; c: number; texto: string }[] = [];
      for (let r = ret.r0; r <= ret.r1; r++) for (let c = ret.c0; c <= ret.c1; c++) cels.push({ r, c, texto: e.texto });
      aplicarTextos(cels);
    } else {
      const p = dados[e.r], col = cols[e.c];
      if (p && col && e.texto !== valorExibido(p, col)) aplicarTextos([{ r: e.r, c: e.c, texto: e.texto }]);
    }
    if (mover) { const n = limitar({ r: e.r + mover.r, c: e.c + mover.c }); setAnchor(n); setFoco(n); }
    raiz.current?.focus();
  };

  const limparSelecao = () => {
    const cels: { r: number; c: number; texto: string }[] = [];
    for (let r = ret.r0; r <= ret.r1; r++) for (let c = ret.c0; c <= ret.c1; c++) cels.push({ r, c, texto: "" });
    aplicarTextos(cels);
  };

  const desfazerUltimo = async (inverso = false) => {
    const pilha = inverso ? refazer.current : desfazer.current;
    const lote = pilha.pop();
    if (!lote) return;
    await gravar(lote.map((m) => (inverso ? m : { ...m, antes: m.depois, depois: m.antes })), false);
    (inverso ? desfazer.current : refazer.current).push(lote);
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (edit) return;
    if ((e.target as HTMLElement).closest?.("[data-filtro-planilha]")) return;
    const ctrl = e.ctrlKey || e.metaKey;
    const mover = (dr: number, dc: number) => {
      e.preventDefault();
      const n = limitar({ r: foco.r + dr, c: foco.c + dc });
      setFoco(n); if (!e.shiftKey) setAnchor(n);
    };
    if (ctrl && e.key.toLowerCase() === "z") { e.preventDefault(); desfazerUltimo(e.shiftKey); return; }
    if (ctrl && e.key.toLowerCase() === "y") { e.preventDefault(); desfazerUltimo(true); return; }
    if (ctrl && e.key.toLowerCase() === "a") { e.preventDefault(); setAnchor({ r: 0, c: 0 }); setFoco({ r: maxR, c: maxC }); return; }
    switch (e.key) {
      case "ArrowUp": return mover(-1, 0);
      case "ArrowDown": return mover(1, 0);
      case "ArrowLeft": return mover(0, -1);
      case "ArrowRight": return mover(0, 1);
      case "Tab": return mover(0, e.shiftKey ? -1 : 1);
      case "Enter": e.preventDefault(); return iniciarEdicao();
      case "F2": e.preventDefault(); return iniciarEdicao();
      case "Delete": case "Backspace": e.preventDefault(); return limparSelecao();
    }
    if (!ctrl && !e.altKey && e.key.length === 1) { e.preventDefault(); iniciarEdicao(e.key); }
  };

  const onCopy = (e: React.ClipboardEvent) => {
    if (edit) return;
    const m: string[][] = [];
    for (let r = ret.r0; r <= ret.r1; r++) {
      const l: string[] = [];
      for (let c = ret.c0; c <= ret.c1; c++) l.push(dados[r] ? valorExibido(dados[r], cols[c]) : "");
      m.push(l);
    }
    e.clipboardData.setData("text/plain", paraTsv(m));
    e.preventDefault();
  };

  const onPaste = (e: React.ClipboardEvent) => {
    if (edit) return;
    e.preventDefault();
    const bloco = lerTsv(e.clipboardData.getData("text/plain"));
    if (!bloco.length) return;
    const cels: { r: number; c: number; texto: string }[] = [];
    if (bloco.length === 1 && bloco[0].length === 1) {
      for (let r = ret.r0; r <= ret.r1; r++) for (let c = ret.c0; c <= ret.c1; c++) cels.push({ r, c, texto: bloco[0][0] });
    } else {
      bloco.forEach((l, i) => l.forEach((t, j) => {
        const r = ret.r0 + i, c = ret.c0 + j;
        if (r <= maxR && c <= maxC) cels.push({ r, c, texto: t });
      }));
      const fim = limitar({ r: ret.r0 + bloco.length - 1, c: ret.c0 + Math.max(...bloco.map((l) => l.length)) - 1 });
      setAnchor({ r: ret.r0, c: ret.c0 }); setFoco(fim);
    }
    aplicarTextos(cels);
  };

  // Alça de preenchimento: copia as linhas selecionadas para baixo, repetindo o padrão.
  useEffect(() => {
    const up = () => {
      setArrastando(false);
      if (preenchendo != null && preenchendo > ret.r1) {
        const altura = ret.r1 - ret.r0 + 1;
        const mud: Mudanca[] = [];
        for (let r = ret.r1 + 1; r <= preenchendo; r++) for (let c = ret.c0; c <= ret.c1; c++) {
          const origem = dados[ret.r0 + ((r - ret.r1 - 1) % altura)], alvo = dados[r], col = cols[c];
          if (!origem || !alvo) continue;
          mud.push({ id: alvo.id, campo: col.campo, antes: (alvo as any)[col.campo] ?? null, depois: (origem as any)[col.campo] ?? null });
        }
        gravar(mud);
        setFoco({ r: preenchendo, c: ret.c1 });
      }
      setPreenchendo(null);
    };
    window.addEventListener("mouseup", up);
    return () => window.removeEventListener("mouseup", up);
  }, [preenchendo, ret, dados, cols, gravar]);

  const pintar = (cor: string | null) => {
    const mud: Mudanca[] = [];
    for (let r = ret.r0; r <= ret.r1; r++) {
      const p = dados[r];
      if (!p) continue;
      const antes = p.cores_celulas || {};
      const depois = { ...antes };
      for (let c = ret.c0; c <= ret.c1; c++) { if (cor) depois[cols[c].campo] = cor; else delete depois[cols[c].campo]; }
      mud.push({ id: p.id, campo: "cores_celulas", antes, depois });
    }
    gravar(mud);
  };

  const moverParaAba = (destino: AbaPlanilha) => {
    const ids = new Set<string>(sel);
    for (let r = ret.r0; r <= ret.r1; r++) if (dados[r]) ids.add(dados[r].id);
    const mud = dados.filter((p) => ids.has(p.id)).map((p) => ({ id: p.id, campo: "aba_planilha", antes: p.aba_planilha ?? "agenda", depois: destino }));
    gravar(mud).then(() => toast.success(`${mud.length} linha(s) movida(s) para ${abas.find((x) => x.id === destino)!.titulo}`));
  };

  const [verDivisao, setVerDivisao] = useState(false);
  const moverParaEquipe = async (destino: ModeloEquipe) => {
    const ids = new Set<string>(sel);
    for (let r = ret.r0; r <= ret.r1; r++) if (dados[r]) ids.add(dados[r].id);
    if (!ids.size) { toast.error("Selecione as linhas que vão para a outra equipe"); return; }
    const abaDestino = destino === "priscila" ? "prazos" : "agenda";
    const ok = await salvar([...ids].map((id) => ({ id, campos: { planilha_equipe: destino, aba_planilha: abaDestino } })));
    if (ok) toast.success(`${ids.size} linha(s) enviada(s) para a planilha da ${MODELOS_EQUIPE.find((m) => m.id === destino)!.titulo}. Recarregue para atualizar a lista.`);
  };

  // Nenhuma coluna fica fixa à esquerda: a planilha inteira rola para a direita.
  const alturaPx = Math.round(info.alturaLinha * 1.333);
  const corCab = `#${info.cabecalho}`;
  // Títulos longos quebram em várias linhas: a linha de filtro fica logo abaixo da altura real.
  const linhaTitulos = useRef<HTMLTableRowElement>(null);
  const [alturaTitulos, setAlturaTitulos] = useState(0);
  useEffect(() => {
    const el = linhaTitulos.current;
    if (!el) return;
    const medir = () => setAlturaTitulos(Math.ceil(el.getBoundingClientRect().height));
    medir();
    const ro = new ResizeObserver(medir);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const topoFiltro = Math.max(alturaPx, alturaTitulos);
  const largTotal = GUTTER + cols.reduce((s, c) => s + larguraPx(c.largura), 0);

  const thBase = (i: number): React.CSSProperties => ({
    background: corCab, color: `#${corDoTexto(info.cabecalho)}`, fontFamily: FONTE, fontSize: "16px",
    border: "1px solid #000", width: larguraPx(cols[i].largura), minWidth: larguraPx(cols[i].largura),
    position: "sticky", zIndex: 3,
  });

  let rDado = -1;

  return (
    <div className={telaCheia ? "fixed inset-0 z-[60] bg-background p-3 flex flex-col gap-2" : "space-y-2"}>
      <div className="flex flex-wrap items-center gap-2">
        <div className="flex rounded-md border border-border overflow-hidden" role="tablist" aria-label="Abas da planilha">
          {abas.map((a) => (
            <button key={a.id} role="tab" aria-selected={aba === a.id} onClick={() => setAba(a.id)}
              className={`px-3 py-1.5 text-sm font-medium transition-colors ${aba === a.id ? "bg-primary text-primary-foreground" : "bg-card hover:bg-muted"}`}>
              {a.titulo} <span className="opacity-70">({contagem[a.id]})</span>
            </button>
          ))}
        </div>
        <Button size="sm" variant="outline" onClick={() => desfazerUltimo()} title="Desfazer (Ctrl+Z)"><Undo2 className="w-4 h-4" /></Button>
        <Button size="sm" variant="outline" onClick={() => desfazerUltimo(true)} title="Refazer (Ctrl+Y)"><Redo2 className="w-4 h-4" /></Button>
        <Popover>
          <PopoverTrigger asChild><Button size="sm" variant="outline"><Paintbrush className="w-4 h-4 mr-1" /> Cor da célula</Button></PopoverTrigger>
          <PopoverContent className="w-auto p-2">
            <div className="grid grid-cols-5 gap-1">
              {PALETA.map((c) => (
                <button key={c} aria-label={`Cor ${c}`} onClick={() => pintar(c)} className="h-7 w-7 rounded border border-border" style={{ background: `#${c}` }} />
              ))}
            </div>
            <Button size="sm" variant="ghost" className="w-full mt-2" onClick={() => pintar(null)}>Cor padrão</Button>
          </PopoverContent>
        </Popover>
        <Select value={equipe} onValueChange={(v) => setEquipe(v as ModeloEquipe)}>
          <SelectTrigger className="w-52 h-9" title="Modelo de planilha"><SelectValue /></SelectTrigger>
          <SelectContent>{MODELOS_EQUIPE.map((m) => <SelectItem key={m.id} value={m.id}>{m.titulo}</SelectItem>)}</SelectContent>
        </Select>
        <Button size="sm" variant="outline" onClick={() => setVerDivisao(true)}><Info className="w-4 h-4 mr-1" /> Como as pautas são separadas</Button>
        <Select value="" onValueChange={(v) => moverParaEquipe(v as ModeloEquipe)}>
          <SelectTrigger className="w-52 h-9"><SelectValue placeholder="Mudar de equipe…" /></SelectTrigger>
          <SelectContent>{MODELOS_EQUIPE.filter((m) => m.id !== equipe).map((m) => <SelectItem key={m.id} value={m.id}>{m.titulo}</SelectItem>)}</SelectContent>
        </Select>
        <Sheet open={verDivisao} onOpenChange={setVerDivisao}>
          <SheetContent side="right" className="w-full sm:max-w-lg overflow-y-auto">
            <SheetHeader>
              <SheetTitle>Como as pautas são separadas</SheetTitle>
              <SheetDescription>Regra usada para mandar cada pauta nova do DJEN para a planilha certa.</SheetDescription>
            </SheetHeader>
            <div className="space-y-4 mt-4 text-sm">
              {MODELOS_EQUIPE.map((m) => {
                const a = ASSUNTOS_EQUIPE.find((x) => x.equipe === m.id)!;
                return (
                  <div key={m.id} className="rounded-md border p-3 space-y-1">
                    <p className="font-semibold">{m.titulo}</p>
                    <p className="text-muted-foreground">{PESSOAS_EQUIPE[m.id]}</p>
                    <p>Assuntos: {a.rotulos.join(", ")}</p>
                    <p>Região: {m.id === "tatiana" ? `Sudeste (TRT ${TRTS_SUDESTE.join(", ")})` : "Outros Estados (demais TRTs)"}</p>
                  </div>
                );
              })}
              <div className="rounded-md bg-muted p-3 space-y-1">
                <p className="font-semibold">Ordem de decisão</p>
                <p>1. Se a equipe da pauta for um dos assuntos acima, ela vai para a planilha desse assunto.</p>
                <p>2. Se não for (ex.: Sudeste, Noroeste Sul, Execução, Especiais ou vazia), vale o TRT do número do processo.</p>
                <p>3. Na planilha da Dra. Priscila, a pauta entra na aba PRAZOS 2026.</p>
                <p>Se a regra errar, selecione as linhas e use "Mudar de equipe…". A atualização pela planilha da equipe não apaga as pautas vindas do DJEN.</p>
              </div>
            </div>
          </SheetContent>
        </Sheet>
        <Select value="" onValueChange={(v) => moverParaAba(v as AbaPlanilha)}>
          <SelectTrigger className="w-48 h-9"><SelectValue placeholder="Mover linhas para…" /></SelectTrigger>
          <SelectContent>{abas.filter((a) => a.id !== aba).map((a) => <SelectItem key={a.id} value={a.id}>{a.titulo}</SelectItem>)}</SelectContent>
        </Select>
        <Button size="sm" variant="outline" onClick={() => exportarPlanilhaPautas(pautas, nomeExportacao, equipe)}>
          <Download className="w-4 h-4 mr-1" /> Baixar planilha
        </Button>
        <Button size="sm" variant={telaCheia ? "default" : "outline"} onClick={() => setTelaCheia((v) => !v)} title={telaCheia ? "Sair da tela cheia (Esc)" : "Tela cheia"}>
          {telaCheia ? <><Minimize2 className="w-4 h-4 mr-1" /> Sair da tela cheia</> : <><Maximize2 className="w-4 h-4 mr-1" /> Tela cheia</>}
        </Button>
        <span className="text-xs text-muted-foreground ml-auto flex items-center gap-1">
          {salvando > 0 ? <><Loader2 className="w-3 h-3 animate-spin" /> Salvando…</> : <><Check className="w-3 h-3" /> Tudo salvo</>}
        </span>
      </div>
      <p className="text-xs text-muted-foreground">
        Clique e digite para editar. Arraste ou use Shift para selecionar várias células; cole do Excel com Ctrl+V, apague com Delete,
        Ctrl+Enter grava o mesmo valor em todas as selecionadas e o quadradinho verde copia para baixo.
      </p>

      <div ref={raiz} tabIndex={0} onKeyDown={onKeyDown} onCopy={onCopy} onPaste={onPaste}
        className={`border border-border rounded-lg overflow-auto outline-none select-none ${telaCheia ? "flex-1 min-h-0" : alturaGrade === null ? "max-h-[calc(100vh-13rem)]" : ""}`}
        style={{ background: "#FFFFFF", fontFamily: FONTE, height: telaCheia ? undefined : alturaGrade ?? undefined }} aria-label={`Planilha ${info.titulo}`} role="grid">
        <table style={{ borderCollapse: "collapse", tableLayout: "fixed", width: largTotal }}>
          <thead>
            <tr ref={linhaTitulos} style={{ height: alturaPx }}>
              <th style={{ position: "sticky", top: 0, left: 0, zIndex: 5, width: GUTTER, minWidth: GUTTER, background: "#F2F2F2", border: `1px solid ${GRADE}` }}>
                <Checkbox aria-label="Selecionar todas" checked={dados.length > 0 && dados.every((d) => sel.has(d.id))}
                  onCheckedChange={(v) => setSel(v ? new Set(dados.map((d) => d.id)) : new Set())} />
              </th>
              {cols.map((c, i) => (
                <th key={c.campo} style={{ ...thBase(i), top: 0, fontWeight: c.tituloNegrito ? 700 : 400 }} className="px-1">
                  <button className="w-full flex items-center justify-center gap-1" title="Ordenar"
                    onClick={() => setOrdem((o) => (o?.campo === c.campo ? (o.asc ? { campo: c.campo, asc: false } : null) : { campo: c.campo, asc: true }))}>
                    {c.titulo}{ordem?.campo === c.campo ? (ordem.asc ? " ▲" : " ▼") : <ArrowUpDown className="w-3 h-3 opacity-50" />}
                  </button>
                </th>
              ))}
            </tr>
            <tr>
              <th style={{ position: "sticky", top: topoFiltro, left: 0, zIndex: 5, background: "#F2F2F2", border: `1px solid ${GRADE}` }} className="text-[10px] font-normal text-neutral-500">filtro</th>
              {cols.map((c, i) => (
                <th key={c.campo} style={{ position: "sticky", top: topoFiltro, zIndex: 3, background: "#F2F2F2", border: `1px solid ${GRADE}`, padding: 2 }}>
                  <input value={filtros[c.campo] || ""} onChange={(e) => setFiltros((f) => ({ ...f, [c.campo]: e.target.value }))}
                    data-filtro-planilha aria-label={`Filtrar ${c.titulo}`} onKeyDown={(e) => e.stopPropagation()} onPaste={(e) => e.stopPropagation()} onCopy={(e) => e.stopPropagation()} onMouseDown={(e) => e.stopPropagation()} className="w-full text-xs px-1 py-0.5 border rounded bg-white text-black" style={{ borderColor: GRADE }} />
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan={cols.length + 1} className="py-10 text-center"><Loader2 className="w-6 h-6 animate-spin mx-auto text-neutral-500" /></td></tr>
            ) : dados.length === 0 ? (
              <tr><td colSpan={cols.length + 1} className="py-10 text-center text-neutral-500">Nenhuma linha nesta aba</td></tr>
            ) : linhas.map((l) => {
              if (l.tipo === "separador") return (
                <tr key={l.chave} style={{ height: 12 }} aria-hidden>
                  <td style={{ position: "sticky", left: 0, zIndex: 2, background: "#F2F2F2", border: `1px solid ${GRADE}` }} />
                  {cols.map((c, i) => <td key={c.campo} style={{ background: `#${COR_SEPARADOR}`, border: `1px solid ${GRADE}` }} />)}
                </tr>
              );
              if (l.tipo === "mes") return (
                <tr key={l.chave} style={{ height: alturaPx }}>
                  <td style={{ position: "sticky", left: 0, zIndex: 2, background: "#F2F2F2", border: `1px solid ${GRADE}` }} />
                  <td style={{ background: "#FF0000", color: "#FFFFFF", fontWeight: 700, fontSize: 16, textAlign: "left", padding: "0 6px", whiteSpace: "nowrap" }}>{l.rotulo}</td>
                  <td colSpan={cols.length - 1} style={{ background: "#FFFFFF" }} />
                </tr>
              );
              rDado++;
              const r = rDado, p = l.pauta;
              return (
                <tr key={p.id} style={{ height: alturaPx }}>
                  <td style={{ position: "sticky", left: 0, zIndex: 2, background: sel.has(p.id) ? "#E2EFDA" : "#F2F2F2", border: `1px solid ${GRADE}`, color: "#595959", fontSize: 12 }}>
                    <div className="flex items-center justify-center gap-1">
                      <Checkbox aria-label={`Selecionar ${p.processo_numero || "linha"}`} checked={sel.has(p.id)}
                        onCheckedChange={(v) => { const n = new Set(sel); v ? n.add(p.id) : n.delete(p.id); setSel(n); }} />
                      <button title="Abrir ficha da pauta" onClick={() => onAbrir(p)} className="hover:text-black"><ExternalLink className="w-3.5 h-3.5" /></button>
                      <button title="Excluir" onClick={() => onExcluir(p)} className="hover:text-red-600"><Trash2 className="w-3.5 h-3.5" /></button>
                    </div>
                  </td>
                  {cols.map((c, i) => (
                    <Celula key={c.campo} p={p} col={c} r={r} i={i}
                      selecionada={r >= ret.r0 && r <= ret.r1 && i >= ret.c0 && i <= ret.c1}
                      focada={foco.r === r && foco.c === i}
                      preenchimento={preenchendo != null && r > ret.r1 && r <= preenchendo && i >= ret.c0 && i <= ret.c1}
                      alca={r === ret.r1 && i === ret.c1 && !edit}
                      editando={edit && edit.r === r && edit.c === i ? edit.texto : null}
                      onTexto={(t) => setEdit((e) => (e ? { ...e, texto: t } : e))}
                      onConfirmar={confirmarEdicao}
                      onCancelar={() => { setEdit(null); raiz.current?.focus(); }}
                      onMouseDown={(ev) => {
                        if (edit) confirmarEdicao(null);
                        const pos = { r, c: i };
                        if (ev.shiftKey) setFoco(pos); else { setAnchor(pos); setFoco(pos); }
                        setArrastando(true);
                        raiz.current?.focus();
                      }}
                      onMouseEnter={() => {
                        if (preenchendo != null) setPreenchendo(Math.max(ret.r1, r));
                        else if (arrastando) setFoco({ r, c: i });
                      }}
                      onDoubleClick={() => { setAnchor({ r, c: i }); setFoco({ r, c: i }); setEdit({ r, c: i, texto: valorExibido(p, c) }); }}
                      onAlca={() => setPreenchendo(ret.r1)}
                    />
                  ))}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

interface CelulaProps {
  p: PautaTst; col: ColunaPlanilha; r: number; i: number;
  selecionada: boolean; focada: boolean; preenchimento: boolean; alca: boolean; editando: string | null;
  onTexto: (t: string) => void;
  onConfirmar: (mover: Pos | null, emTodas?: boolean) => void;
  onCancelar: () => void;
  onMouseDown: (e: React.MouseEvent) => void;
  onMouseEnter: () => void;
  onDoubleClick: () => void;
  onAlca: () => void;
}

function Celula({ p, col, selecionada, focada, preenchimento, alca, editando, onTexto, onConfirmar, onCancelar, onMouseDown, onMouseEnter, onDoubleClick, onAlca }: CelulaProps) {
  const fundo = corDaCelula(p, col);
  const estilo: React.CSSProperties = {
    background: `#${fundo}`,
    color: `#${corDoTexto(fundo)}`,
    fontWeight: col.negrito ? 700 : 400,
    fontSize: "16px",
    textAlign: "center",
    verticalAlign: "middle",
    border: "1px solid #000",
    padding: "1px 4px",
    whiteSpace: "pre-wrap",
    wordBreak: "break-word",
    position: "relative",
    boxShadow: focada ? `inset 0 0 0 2px ${VERDE}` : undefined,
    backgroundImage: (selecionada && !focada) || preenchimento ? "linear-gradient(rgba(33,115,70,.18), rgba(33,115,70,.18))" : undefined,
    cursor: "cell",
  };
  return (
    <td style={estilo} onMouseDown={onMouseDown} onMouseEnter={onMouseEnter} onDoubleClick={onDoubleClick} role="gridcell" aria-selected={selecionada}>
      {editando != null ? (
        <textarea autoFocus value={editando} onChange={(e) => onTexto(e.target.value)}
          onFocus={(e) => { const t = e.currentTarget; t.setSelectionRange(t.value.length, t.value.length); }}
          onKeyDown={(e) => {
            if (e.key === "Enter" && e.altKey) {
              e.preventDefault();
              const t = e.currentTarget, a = t.selectionStart, b = t.selectionEnd;
              onTexto(t.value.slice(0, a) + "\n" + t.value.slice(b));
            } else if (e.key === "Enter") { e.preventDefault(); onConfirmar({ r: 1, c: 0 }, e.ctrlKey || e.metaKey); }
            else if (e.key === "Tab") { e.preventDefault(); onConfirmar({ r: 0, c: e.shiftKey ? -1 : 1 }); }
            else if (e.key === "Escape") { e.preventDefault(); onCancelar(); }
          }}
          onBlur={() => onConfirmar(null)}
          aria-label={col.titulo}
          className="w-full h-full resize-none outline-none bg-white text-black text-center"
          style={{ fontFamily: "inherit", fontSize: "16px", minHeight: 28 }} />
      ) : (
        <>
          {valorExibido(p, col)}
          {alca && (
            <span onMouseDown={(e) => { e.stopPropagation(); e.preventDefault(); onAlca(); }} title="Arraste para copiar para baixo"
              style={{ position: "absolute", right: -4, bottom: -4, width: 8, height: 8, background: VERDE, border: "1px solid #fff", cursor: "crosshair", zIndex: 6 }} />
          )}
        </>
      )}
    </td>
  );
}
