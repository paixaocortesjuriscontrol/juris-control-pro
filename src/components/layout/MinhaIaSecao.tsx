import { useState } from "react";
import { CheckCircle2, ExternalLink, Loader2, TriangleAlert } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useIaPessoal } from "@/hooks/useIaPessoal";
import { FORNECEDORES_IA, type FornecedorIa, type ModeloIa } from "@/lib/iaPessoal";

const MESMO = "__mesmo__";

function dataHoraBrasilia(iso?: string | null): string {
  if (!iso) return "nunca";
  return new Date(iso).toLocaleString("pt-BR", { timeZone: "America/Sao_Paulo", dateStyle: "short", timeStyle: "short" });
}

/** Seção "Inteligência artificial" do painel Minha conta. */
export function MinhaIaSecao() {
  const { status, salvar, alternar, testar, remover, listarModelos } = useIaPessoal();
  const s = status.data;

  const [editando, setEditando] = useState(false);
  const [fornecedor, setFornecedor] = useState<FornecedorIa>("gemini");
  const [chave, setChave] = useState("");
  const [modelos, setModelos] = useState<ModeloIa[] | null>(null);
  const [conferindo, setConferindo] = useState(false);
  const [modelo, setModelo] = useState("");
  const [avancado, setAvancado] = useState(MESMO);
  const [aceite, setAceite] = useState(false);
  const [confirmarRemocao, setConfirmarRemocao] = useState(false);

  const ocupado = salvar.isPending || alternar.isPending || testar.isPending || remover.isPending;
  const mostrarFormulario = editando || (s && !s.configurada && editando);
  const dadosFornecedor = FORNECEDORES_IA.find((f) => f.codigo === fornecedor)!;
  const mantemChave = Boolean(s?.configurada && s.fornecedor === fornecedor && !chave.trim());

  const abrirFormulario = () => {
    setFornecedor(s?.fornecedor ?? "gemini");
    setChave("");
    setModelos(null);
    setModelo(s?.modelo ?? "");
    setAvancado(s?.modelo_avancado ?? MESMO);
    setAceite(false);
    setEditando(true);
  };

  const trocarFornecedor = (f: FornecedorIa) => {
    setFornecedor(f);
    setModelos(null);
    setModelo("");
    setAvancado(MESMO);
  };

  const conferirChave = async () => {
    if (!mantemChave && chave.trim().length < 20) { toast.error("Cole a chave inteira do fornecedor."); return; }
    setConferindo(true);
    try {
      const lista = await listarModelos(fornecedor, mantemChave ? undefined : chave.trim());
      setModelos(lista);
      if (!lista.some((m) => m.id === modelo)) setModelo("");
      if (avancado !== MESMO && !lista.some((m) => m.id === avancado)) setAvancado(MESMO);
    } catch (e) {
      setModelos(null);
      toast.error((e as Error).message);
    } finally {
      setConferindo(false);
    }
  };

  const gravar = async () => {
    if (!modelo) { toast.error("Escolha o modelo."); return; }
    if (!aceite) { toast.error("Confirme o aviso de sigilo para ativar a IA pessoal."); return; }
    try {
      await salvar.mutateAsync({
        fornecedor,
        ...(mantemChave ? {} : { chave: chave.trim() }),
        modelo,
        modelo_avancado: avancado === MESMO ? null : avancado,
      });
      setChave("");
      setEditando(false);
      toast.success("IA pessoal ativada. As suas próximas consultas usam a sua conta.");
    } catch (e) {
      toast.error((e as Error).message, { duration: 12000 });
    }
  };

  const escolherOrigem = async (valor: string) => {
    if (valor === "pessoal") {
      if (!s?.configurada) { abrirFormulario(); return; }
      if (s.ativo) return;
    } else if (!s?.configurada || !s.ativo) {
      setEditando(false);
      return;
    }
    try {
      await alternar.mutateAsync(valor === "pessoal");
      toast.success(valor === "pessoal" ? "Agora as suas consultas usam a sua IA pessoal." : "Agora as suas consultas usam o Gemini do escritório.");
    } catch (e) {
      toast.error((e as Error).message);
    }
  };

  const testarAgora = async () => {
    try {
      const r = await testar.mutateAsync();
      if (r.teste_ok) toast.success("A sua IA pessoal respondeu ao teste.");
      else toast.error(r.teste_erro || "A sua IA pessoal não respondeu ao teste.", { duration: 12000 });
    } catch (e) {
      toast.error((e as Error).message);
    }
  };

  const removerAgora = async () => {
    try {
      await remover.mutateAsync();
      setConfirmarRemocao(false);
      setEditando(false);
      toast.success("Chave removida. As suas consultas voltam a usar o Gemini do escritório.");
    } catch (e) {
      toast.error((e as Error).message);
    }
  };

  if (status.isLoading) {
    return <div className="flex flex-1 items-center justify-center p-6 text-sm text-muted-foreground"><Loader2 className="mr-2 h-4 w-4 animate-spin" />Carregando…</div>;
  }
  if (status.isError || !s) {
    return (
      <div className="space-y-3 p-6 text-sm">
        <p className="text-destructive">{(status.error as Error)?.message || "Não foi possível carregar a sua configuração de IA."}</p>
        <Button variant="outline" size="sm" onClick={() => status.refetch()}>Tentar de novo</Button>
      </div>
    );
  }

  const origem = s.configurada && s.ativo ? "pessoal" : mostrarFormulario && !s.configurada ? "pessoal" : "escritorio";
  const nomeFornecedorAtual = FORNECEDORES_IA.find((f) => f.codigo === s.fornecedor)?.nome;

  return (
    <div className="min-h-0 flex-1 space-y-5 overflow-y-auto px-6 py-4 text-sm">
      <RadioGroup value={origem} onValueChange={escolherOrigem} disabled={ocupado} className="space-y-2" aria-label="Qual IA responde às minhas consultas">
        <label htmlFor="ia-origem-escritorio" className="flex cursor-pointer items-start gap-3 rounded-md border p-3">
          <RadioGroupItem id="ia-origem-escritorio" value="escritorio" className="mt-0.5" />
          <span>
            <span className="block font-medium text-foreground">Gemini do escritório</span>
            <span className="block text-muted-foreground">Padrão. O consumo fica na conta do escritório.</span>
          </span>
        </label>
        <label htmlFor="ia-origem-pessoal" className="flex cursor-pointer items-start gap-3 rounded-md border p-3">
          <RadioGroupItem id="ia-origem-pessoal" value="pessoal" className="mt-0.5" />
          <span>
            <span className="block font-medium text-foreground">Minha IA pessoal</span>
            <span className="block text-muted-foreground">Usa a sua chave de API. O consumo fica na sua conta no fornecedor.</span>
          </span>
        </label>
      </RadioGroup>

      {s.configurada && !mostrarFormulario && (
        <div className="space-y-3 rounded-md border p-4">
          <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1">
            <dt className="text-muted-foreground">Fornecedor</dt><dd className="font-medium">{nomeFornecedorAtual}</dd>
            <dt className="text-muted-foreground">Modelo</dt><dd className="break-all">{s.modelo}</dd>
            {s.modelo_avancado && (<><dt className="text-muted-foreground">Modelo avançado</dt><dd className="break-all">{s.modelo_avancado}</dd></>)}
            <dt className="text-muted-foreground">Chave</dt><dd>termina em <span className="font-mono">••••{s.chave_final}</span></dd>
            <dt className="text-muted-foreground">Último teste</dt><dd>{dataHoraBrasilia(s.testado_em)}</dd>
          </dl>
          {s.ultimo_erro ? (
            <p className="flex gap-2 rounded-md bg-destructive/10 p-2 text-destructive"><TriangleAlert className="mt-0.5 h-4 w-4 shrink-0" /><span>{s.ultimo_erro}</span></p>
          ) : (
            <p className="flex items-center gap-2 text-muted-foreground"><CheckCircle2 className="h-4 w-4" />Sem falhas registradas.</p>
          )}
          <div className="flex flex-wrap gap-2">
            <Button size="sm" variant="outline" onClick={testarAgora} disabled={ocupado}>{testar.isPending && <Loader2 className="h-4 w-4 animate-spin" />}Testar</Button>
            <Button size="sm" variant="outline" onClick={abrirFormulario} disabled={ocupado}>Trocar chave ou modelo</Button>
            {!confirmarRemocao ? (
              <Button size="sm" variant="ghost" className="text-destructive hover:text-destructive" onClick={() => setConfirmarRemocao(true)} disabled={ocupado}>Remover</Button>
            ) : (
              <>
                <Button size="sm" variant="destructive" onClick={removerAgora} disabled={ocupado}>{remover.isPending && <Loader2 className="h-4 w-4 animate-spin" />}Confirmar remoção</Button>
                <Button size="sm" variant="ghost" onClick={() => setConfirmarRemocao(false)} disabled={ocupado}>Cancelar</Button>
              </>
            )}
          </div>
        </div>
      )}

      {mostrarFormulario && (
        <div className="space-y-4 rounded-md border p-4">
          <div className="space-y-1">
            <Label htmlFor="ia-fornecedor">Fornecedor</Label>
            <Select value={fornecedor} onValueChange={(v) => trocarFornecedor(v as FornecedorIa)}>
              <SelectTrigger id="ia-fornecedor"><SelectValue /></SelectTrigger>
              <SelectContent>
                {FORNECEDORES_IA.map((f) => <SelectItem key={f.codigo} value={f.codigo}>{f.nome}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1">
            <Label htmlFor="ia-chave">Chave de API</Label>
            <Input
              id="ia-chave"
              type="password"
              autoComplete="off"
              spellCheck={false}
              value={chave}
              onChange={(e) => { setChave(e.target.value); setModelos(null); }}
              placeholder={s.configurada && s.fornecedor === fornecedor ? `Manter a chave atual (••••${s.chave_final})` : "Cole aqui a chave"}
            />
            <p className="text-xs text-muted-foreground">
              A chave é criada na sua conta do fornecedor e é cobrada à parte da assinatura do aplicativo.{" "}
              <a href={dadosFornecedor.ondeObterChave} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 underline">
                Onde criar a chave <ExternalLink className="h-3 w-3" />
              </a>
            </p>
          </div>

          <Button size="sm" variant="outline" onClick={conferirChave} disabled={conferindo || ocupado}>
            {conferindo && <Loader2 className="h-4 w-4 animate-spin" />}Conferir chave e listar modelos
          </Button>

          {modelos && (
            <>
              <div className="space-y-1">
                <Label htmlFor="ia-modelo">Modelo do dia a dia</Label>
                <Select value={modelo} onValueChange={setModelo}>
                  <SelectTrigger id="ia-modelo"><SelectValue placeholder="Escolha o modelo" /></SelectTrigger>
                  <SelectContent className="max-h-72">
                    {modelos.map((m) => <SelectItem key={m.id} value={m.id}>{m.nome}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1">
                <Label htmlFor="ia-modelo-avancado">Modelo para análises mais pesadas (opcional)</Label>
                <Select value={avancado} onValueChange={setAvancado}>
                  <SelectTrigger id="ia-modelo-avancado"><SelectValue /></SelectTrigger>
                  <SelectContent className="max-h-72">
                    <SelectItem value={MESMO}>Usar o mesmo modelo</SelectItem>
                    {modelos.map((m) => <SelectItem key={m.id} value={m.id}>{m.nome}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>

              <label htmlFor="ia-aceite" className="flex cursor-pointer items-start gap-2 rounded-md bg-muted p-3">
                <Checkbox id="ia-aceite" checked={aceite} onCheckedChange={(v) => setAceite(v === true)} className="mt-0.5" />
                <span>
                  Estou ciente de que, com a IA pessoal ativa, os textos das minhas consultas (publicações, documentos e dados de processos)
                  são enviados para a minha conta em {dadosFornecedor.nome}, e não para a conta do escritório.
                </span>
              </label>
            </>
          )}

          <div className="flex flex-wrap justify-end gap-2 border-t pt-3">
            <Button size="sm" variant="ghost" onClick={() => setEditando(false)} disabled={ocupado}>Cancelar</Button>
            <Button size="sm" onClick={gravar} disabled={ocupado || !modelos || !modelo || !aceite}>
              {salvar.isPending && <Loader2 className="h-4 w-4 animate-spin" />}Testar e salvar
            </Button>
          </div>
        </div>
      )}

      <p className="text-xs text-muted-foreground">
        As rotinas automáticas do sistema continuam sempre no Gemini do escritório. Se a sua IA pessoal falhar, o sistema avisa e não troca sozinho.
      </p>
    </div>
  );
}
