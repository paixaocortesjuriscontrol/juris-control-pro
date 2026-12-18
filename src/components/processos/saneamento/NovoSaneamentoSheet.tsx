import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { ListChecks, Search } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";
import { Sheet, SheetContent, SheetDescription, SheetFooter, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { iaValeNoProcesso } from "@/lib/resumoIaAcompanhamento";
import { dataHoraBrasilia } from "@/lib/saneamentoCarteira";

type Proc = {
  id: string; numero: string | null; polo_ativo: string | null; polo_passivo: string | null;
  acompanhamento_tribunais_superiores: boolean | null; acompanhamento_ia: boolean | null;
  acompanhamento_ultima_checagem_em: string | null;
};

const norm = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

type Props = {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  coordenacaoId: string;
  coordenacaoNome: string;
  modoIa: string | null;
  onIniciar: (processoIds: string[]) => void;
};

/** Escolha dos processos em Acompanhamento Especial que entram em um novo saneamento. */
export function NovoSaneamentoSheet({ open, onOpenChange, coordenacaoId, coordenacaoNome, modoIa, onIniciar }: Props) {
  const [busca, setBusca] = useState("");
  const [selecionados, setSelecionados] = useState<Set<string>>(new Set());
  const [confirmar, setConfirmar] = useState(false);

  const { data: processos, isLoading, isError } = useQuery({
    queryKey: ["saneamento-carteira-processos", coordenacaoId],
    enabled: open && !!coordenacaoId,
    queryFn: async () => {
      const todos: Proc[] = [];
      for (let de = 0; ; de += 1000) {
        const { data, error } = await (supabase as any)
          .from("processos")
          .select("id, numero, polo_ativo, polo_passivo, acompanhamento_tribunais_superiores, acompanhamento_ia, acompanhamento_ultima_checagem_em")
          .eq("acompanhamento_especial", true)
          .eq("coordenacao_id", coordenacaoId)
          .order("numero")
          .range(de, de + 999);
        if (error) throw error;
        todos.push(...((data ?? []) as Proc[]));
        if (!data || data.length < 1000) break;
      }
      return todos;
    },
  });

  const filtrados = useMemo(() => {
    const t = norm(busca.trim());
    const lista = processos ?? [];
    if (!t) return lista;
    const dig = t.replace(/\D/g, "");
    return lista.filter((p) =>
      norm(`${p.numero ?? ""} ${p.polo_ativo ?? ""} ${p.polo_passivo ?? ""}`).includes(t) ||
      (dig.length >= 4 && String(p.numero ?? "").replace(/\D/g, "").includes(dig)),
    );
  }, [processos, busca]);

  const escolhidos = useMemo(() => (processos ?? []).filter((p) => selecionados.has(p.id)), [processos, selecionados]);
  const comSuperiores = escolhidos.filter((p) => p.acompanhamento_tribunais_superiores).length;
  const comIa = escolhidos.filter((p) => iaValeNoProcesso(modoIa, p.acompanhamento_ia)).length;
  const todosMarcados = filtrados.length > 0 && filtrados.every((p) => selecionados.has(p.id));

  const alternar = (ids: string[], marcado: boolean) => {
    setSelecionados((atual) => {
      const novo = new Set(atual);
      for (const id of ids) { if (marcado) novo.add(id); else novo.delete(id); }
      return novo;
    });
  };

  return (
    <>
      <Sheet open={open} onOpenChange={onOpenChange}>
        <SheetContent side="right" className="flex w-full flex-col gap-0 p-0 sm:max-w-2xl">
          <SheetHeader className="border-b p-5">
            <SheetTitle className="flex items-center gap-2"><ListChecks className="h-4 w-4 text-primary" /> Novo saneamento</SheetTitle>
            <SheetDescription>
              {coordenacaoNome}: escolha os processos em Acompanhamento Especial que serão consultados agora. Cada processo consultado consome uma consulta da franquia.
            </SheetDescription>
          </SheetHeader>

          <div className="flex min-h-0 flex-1 flex-col gap-3 p-5">
            <div className="relative">
              <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input value={busca} onChange={(e) => setBusca(e.target.value)} placeholder="Buscar por número ou parte" className="pl-8" aria-label="Buscar processo" />
            </div>
            <div className="flex items-center justify-between gap-3 text-xs text-muted-foreground">
              <label className="flex items-center gap-2">
                <Checkbox checked={todosMarcados} onCheckedChange={(v) => alternar(filtrados.map((p) => p.id), v === true)} disabled={filtrados.length === 0} aria-label="Selecionar todos da lista" />
                Selecionar todos da lista ({filtrados.length})
              </label>
              <span>{selecionados.size} selecionado(s)</span>
            </div>
            <div className="min-h-0 flex-1 overflow-y-auto rounded-md border">
              {isLoading ? (
                <p className="p-4 text-sm text-muted-foreground">Carregando processos…</p>
              ) : isError ? (
                <p className="p-4 text-sm text-destructive">Não foi possível carregar os processos. Feche e abra de novo.</p>
              ) : filtrados.length === 0 ? (
                <p className="p-4 text-sm text-muted-foreground">Nenhum processo em Acompanhamento Especial nesta coordenação.</p>
              ) : filtrados.map((p) => (
                <label key={p.id} className="flex cursor-pointer items-start gap-3 border-b p-3 last:border-b-0 hover:bg-muted/40">
                  <Checkbox className="mt-0.5" checked={selecionados.has(p.id)} onCheckedChange={(v) => alternar([p.id], v === true)} aria-label={`Selecionar ${p.numero ?? "processo"}`} />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-sm">{p.numero || "Sem número"}</span>
                      {p.acompanhamento_tribunais_superiores && <Badge variant="outline" className="h-4 text-[10px]">Tribunais superiores</Badge>}
                      {iaValeNoProcesso(modoIa, p.acompanhamento_ia) && <Badge variant="outline" className="h-4 text-[10px]">Resumo com IA</Badge>}
                    </div>
                    <p className="truncate text-xs text-muted-foreground">{[p.polo_ativo, p.polo_passivo].filter(Boolean).join(" × ") || "Partes não informadas"}</p>
                    <p className="text-[11px] text-muted-foreground">
                      Última verificação: {p.acompanhamento_ultima_checagem_em ? dataHoraBrasilia(p.acompanhamento_ultima_checagem_em) : "nunca"}
                    </p>
                  </div>
                </label>
              ))}
            </div>
          </div>

          <SheetFooter className="border-t p-4 sm:justify-between">
            <Button variant="outline" onClick={() => onOpenChange(false)}>Fechar</Button>
            <Button disabled={selecionados.size === 0} onClick={() => setConfirmar(true)}>
              Consultar {selecionados.size || ""} processo(s)
            </Button>
          </SheetFooter>
        </SheetContent>
      </Sheet>

      <AlertDialog open={confirmar} onOpenChange={setConfirmar}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Consultar {escolhidos.length} processo(s) agora?</AlertDialogTitle>
            <AlertDialogDescription asChild>
              <div className="space-y-2 text-sm text-muted-foreground">
                <p>Cada processo consome uma consulta da franquia mensal, mesmo sem novidade.</p>
                {comSuperiores > 0 && (
                  <p>{comSuperiores} deles verificam também os tribunais superiores: 30% a mais por consulta, e os números já encontrados no tribunal superior são consultados à parte.</p>
                )}
                <p>
                  {comIa > 0
                    ? `${comIa} terão as movimentações novas classificadas e resumidas com IA.`
                    : "Nenhum dos escolhidos usa o resumo com IA; o saneamento não liga essa opção."}
                </p>
                <p>As novidades seguem os avisos de sempre. O resultado fica gravado no histórico desta coordenação.</p>
              </div>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction onClick={() => { const ids = escolhidos.map((p) => p.id); setSelecionados(new Set()); setBusca(""); onIniciar(ids); }}>
              Consultar
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
