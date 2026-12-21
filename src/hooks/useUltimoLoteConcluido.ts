import { useEffect, useState } from "react";
import { EVENTO_ULTIMO_LOTE, lerUltimoLote, type RegistroLote } from "@/lib/desfazerConclusaoLote";

/** Último "Concluir em lote" da pessoa neste navegador (até 24 horas), atualizado ao concluir ou desfazer. */
export function useUltimoLoteConcluido(userId?: string | null): RegistroLote | null {
  const [registro, setRegistro] = useState<RegistroLote | null>(() => lerUltimoLote(userId));
  useEffect(() => {
    const atualizar = () => setRegistro(lerUltimoLote(userId));
    atualizar();
    window.addEventListener(EVENTO_ULTIMO_LOTE, atualizar);
    window.addEventListener("storage", atualizar);
    return () => {
      window.removeEventListener(EVENTO_ULTIMO_LOTE, atualizar);
      window.removeEventListener("storage", atualizar);
    };
  }, [userId]);
  return registro;
}
