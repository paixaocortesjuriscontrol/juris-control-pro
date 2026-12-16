import { FunctionsHttpError } from "@supabase/supabase-js";

/** Recupera a mensagem que o servidor devolveu junto com a falha, em vez do aviso genérico. */
export async function motivoFalhaFuncao(erro: unknown, padrao: string): Promise<string> {
  if (erro instanceof FunctionsHttpError) {
    try {
      const corpo = await erro.context.json();
      if (typeof corpo?.error === "string" && corpo.error.trim()) return corpo.error;
    } catch { /* corpo sem JSON: fica o aviso padrão */ }
  }
  return padrao;
}
