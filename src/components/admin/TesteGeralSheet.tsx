import { useState } from "react";
import { CheckCircle2, CircleHelp, Loader2, Stethoscope, XCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { supabase } from "@/integrations/supabase/client";
import { motivoFalhaFuncao } from "@/lib/motivoFalhaFuncao";
import {
  avaliarTesteGeral, dataHoraBrasilia, resumoTesteGeral, type Conferencia, type FatosTesteGeral,
} from "@/lib/testeGeral";

const ICONE = {
  ok: <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600" aria-label="Em ordem" />,
  falhou: <XCircle className="h-5 w-5 shrink-0 text-destructive" aria-label="Falhou" />,
  nao_conferido: <CircleHelp className="h-5 w-5 shrink-0 text-muted-foreground" aria-label="Não conferido" />,
} as const;

export function TesteGeralButton() {
  const [aberto, setAberto] = useState(false);
  const [rodando, setRodando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [resultado, setResultado] = useState<{ quando: string; lista: Conferencia[] } | null>(null);

  const rodar = async () => {
    setRodando(true);
    setErro(null);
    try {
      const { data, error } = await supabase.functions.invoke("teste-geral-sistema", { body: {} });
      if (error) throw new Error(await motivoFalhaFuncao(error, "Não foi possível rodar o teste geral"));
      if (!data || data.error) throw new Error(data?.error ?? "Sem resposta do servidor");
      const fatos = data as FatosTesteGeral;
      setResultado({ quando: fatos.conferido_em, lista: avaliarTesteGeral(fatos) });
    } catch (e) {
      setErro(e instanceof Error ? e.message : "Não foi possível rodar o teste geral");
    } finally {
      setRodando(false);
    }
  };

  const abrir = () => {
    setAberto(true);
    if (!resultado && !rodando) void rodar();
  };

  const resumo = resultado ? resumoTesteGeral(resultado.lista) : null;

  return (
    <>
      <Button variant="outline" onClick={abrir}>
        <Stethoscope className="w-4 h-4 mr-2" />
        Teste geral
      </Button>
      <Sheet open={aberto} onOpenChange={setAberto}>
        <SheetContent side="right" className="flex w-full flex-col gap-0 p-0 sm:max-w-lg">
          <SheetHeader className="border-b p-6">
            <SheetTitle>Teste geral do sistema</SheetTitle>
            <SheetDescription>
              Só confere: não cria, altera nem apaga nada, e não faz consulta paga.
            </SheetDescription>
          </SheetHeader>

          <div className="flex-1 overflow-y-auto p-6">
            {rodando && (
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <Loader2 className="h-4 w-4 animate-spin" /> Conferindo…
              </div>
            )}
            {!rodando && erro && (
              <p className="rounded-md border border-destructive/40 bg-destructive/10 p-3 text-sm text-destructive">
                O teste não rodou: {erro}
              </p>
            )}
            {!rodando && resultado && resumo && (
              <div className="space-y-4">
                <p className="text-sm">
                  <span className="font-medium">
                    {resumo.falhou > 0
                      ? `${resumo.falhou} conferência(s) com falha`
                      : resumo.naoConferido > 0
                        ? "Nenhuma falha, mas há itens não conferidos"
                        : "Tudo em ordem"}
                  </span>
                  <span className="text-muted-foreground"> — teste de {dataHoraBrasilia(resultado.quando)} (Brasília)</span>
                </p>
                <ul className="space-y-2">
                  {resultado.lista.map((c) => (
                    <li key={c.chave} className="flex gap-3 rounded-md border p-3">
                      {ICONE[c.situacao]}
                      <div className="min-w-0">
                        <p className="text-sm font-medium">{c.titulo}</p>
                        <p className="break-words text-sm text-muted-foreground">{c.detalhe}</p>
                      </div>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>

          <div className="flex justify-end gap-2 border-t p-4">
            <Button variant="outline" onClick={() => setAberto(false)}>Fechar</Button>
            <Button onClick={rodar} disabled={rodando}>
              {rodando && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Testar de novo
            </Button>
          </div>
        </SheetContent>
      </Sheet>
    </>
  );
}
