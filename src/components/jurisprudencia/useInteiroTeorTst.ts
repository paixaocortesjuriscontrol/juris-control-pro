import { supabase } from "@/integrations/supabase/client";

/** Busca (sob demanda) o inteiro teor de uma decisão do TST pelo servidor. */
export async function buscarInteiroTeorTst(id: string, destaque?: string): Promise<string> {
  const { data, error } = await supabase.functions.invoke("jurisprudencia-tst", { body: { acao: "inteiro_teor", id, destaque: destaque || undefined } });
  if (error || data?.error) throw new Error(data?.error || "O TST não respondeu, tente em alguns minutos.");
  return data.html as string;
}
