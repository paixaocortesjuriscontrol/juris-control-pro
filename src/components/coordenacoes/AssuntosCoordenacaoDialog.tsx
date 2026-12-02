import { useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import * as XLSX from "xlsx";
import { supabase } from "@/integrations/supabase/client";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { toast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";
import { FileSpreadsheet, Loader2, Plus, X } from "lucide-react";

interface ConteudoProps {
  coordenacaoId: string;
  className?: string;
}

export function AssuntosCoordenacaoConteudo({ coordenacaoId, className }: ConteudoProps) {
  const qc = useQueryClient();
  const [novo, setNovo] = useState("");
  const [busca, setBusca] = useState("");
  const [salvando, setSalvando] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const key = ["assuntos-coordenacao", coordenacaoId];

  const { data: assuntos = [], isLoading } = useQuery({
    queryKey: key,
    enabled: !!coordenacaoId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("assuntos_coordenacao" as any)
        .select("id, nome")
        .eq("coordenacao_id", coordenacaoId)
        .order("nome");
      if (error) throw error;
      return (data || []) as unknown as { id: string; nome: string }[];
    },
  });

  const refresh = () => qc.invalidateQueries({ queryKey: ["assuntos-coordenacao"] });

  const inserir = async (nomes: string[]) => {
    const existentes = new Set(assuntos.map((a) => a.nome.trim().toUpperCase()));
    const vistos = new Set<string>();
    const linhas = nomes
      .map((n) => n.trim())
      .filter((n) => {
        const k = n.toUpperCase();
        if (!n || existentes.has(k) || vistos.has(k)) return false;
        vistos.add(k);
        return true;
      })
      .map((nome) => ({ coordenacao_id: coordenacaoId, nome }));
    if (!linhas.length) {
      toast({ title: "Nada novo para incluir" });
      return;
    }
    setSalvando(true);
    try {
      for (let i = 0; i < linhas.length; i += 200) {
        const { data, error } = await supabase.from("assuntos_coordenacao" as any).insert(linhas.slice(i, i + 200)).select("id");
        if (error) throw error;
        if (!data?.length) throw new Error("Sem permissão para alterar os assuntos desta coordenação.");
      }
      await refresh();
      toast({ title: `${linhas.length} assunto(s) incluído(s)` });
    } catch (e: any) {
      toast({ title: "Erro ao salvar", description: e.message, variant: "destructive" });
    } finally {
      setSalvando(false);
    }
  };

  const remover = async (id: string) => {
    const { data, error } = await supabase.from("assuntos_coordenacao" as any).delete().eq("id", id).select("id");
    if (error || !data?.length) {
      toast({ title: "Não foi possível excluir", description: error?.message || "Sem permissão.", variant: "destructive" });
      return;
    }
    await refresh();
  };

  const importar = async (file: File) => {
    const wb = XLSX.read(await file.arrayBuffer());
    const rows = XLSX.utils.sheet_to_json<any[]>(wb.Sheets[wb.SheetNames[0]], { header: 1, defval: "" });
    const nomes = rows.slice(1).map((r) => String(r[0] ?? "")).filter(Boolean);
    await inserir(nomes);
  };

  const filtrados = assuntos.filter((a) => a.nome.toLowerCase().includes(busca.toLowerCase()));

  return (
    <div className={cn("flex min-h-0 flex-1 flex-col gap-3", className)}>
      <div className="flex shrink-0 flex-col gap-2 sm:flex-row">
        <Input
          placeholder="Novo assunto e Enter"
          value={novo}
          onChange={(e) => setNovo(e.target.value)}
          onKeyDown={async (e) => {
            if (e.key === "Enter" && novo.trim()) {
              await inserir([novo]);
              setNovo("");
            }
          }}
        />
        <div className="flex gap-2">
          <Button className="flex-1 sm:flex-none" disabled={!novo.trim() || salvando} onClick={async () => { await inserir([novo]); setNovo(""); }}>
            {salvando ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
            <span className="ml-1 sm:hidden">Adicionar</span>
          </Button>
          <Button variant="outline" disabled={salvando} onClick={() => fileRef.current?.click()} title="Importar planilha (1ª coluna)">
            <FileSpreadsheet className="w-4 h-4 mr-1" /> Planilha
          </Button>
        </div>
        <input
          ref={fileRef}
          type="file"
          accept=".xlsx,.xls,.csv"
          className="hidden"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) importar(f);
            e.target.value = "";
          }}
        />
      </div>
      <Input className="shrink-0" placeholder="Buscar..." value={busca} onChange={(e) => setBusca(e.target.value)} />
      <div className="flex shrink-0 items-center justify-between text-xs text-muted-foreground">
        <span>{assuntos.length} assunto(s) cadastrado(s)</span>
        {busca && <span>{filtrados.length} encontrado(s)</span>}
      </div>
      <ScrollArea className="min-h-0 flex-1 rounded-md border bg-background">
        {isLoading ? (
          <div className="p-4 text-sm text-muted-foreground">Carregando...</div>
        ) : filtrados.length === 0 ? (
          <div className="p-4 text-sm text-muted-foreground">Nenhum assunto.</div>
        ) : (
          filtrados.map((a) => (
            <div key={a.id} className="group flex min-h-10 items-center justify-between gap-3 border-b px-3 py-2 text-sm last:border-0">
              <span className="min-w-0 flex-1 break-words">{a.nome}</span>
              <Button
                variant="ghost"
                size="icon"
                className="h-8 w-8 shrink-0 text-muted-foreground hover:text-destructive sm:opacity-0 sm:group-hover:opacity-100 sm:focus-visible:opacity-100"
                onClick={() => remover(a.id)}
                aria-label={`Excluir assunto ${a.nome}`}
                title="Excluir assunto"
              >
                <X className="w-4 h-4" />
              </Button>
            </div>
          ))
        )}
      </ScrollArea>
    </div>
  );
}

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  coordenacaoId: string;
  coordenacaoNome?: string;
}

export function AssuntosCoordenacaoDialog({ open, onOpenChange, coordenacaoId, coordenacaoNome }: Props) {
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="right" className="flex h-dvh max-h-dvh w-full flex-col overflow-hidden sm:max-w-2xl">
        <SheetHeader className="shrink-0">
          <SheetTitle>Assuntos (objeto da ação)</SheetTitle>
          <SheetDescription>{coordenacaoNome}</SheetDescription>
        </SheetHeader>
        <AssuntosCoordenacaoConteudo coordenacaoId={coordenacaoId} />
      </SheetContent>
    </Sheet>
  );
}
