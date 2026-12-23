import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { MSG_DATAS_NAO_SALVAS } from "@/lib/dataPassada";

/** Avisa ao fechar uma ficha com alterações ainda não salvas. */
export function useAvisoDatasNaoSalvas(opts: {
  open: boolean;
  pendente: boolean;
  chave?: string;
  titulo?: string | null;
  limpar: () => void;
  fechar: () => void;
}) {
  const [tentouFechar, setTentouFechar] = useState(false);
  const ref = useRef({ pendente: opts.pendente, titulo: opts.titulo });
  const chaveSalva = useRef<string | null>(null);
  if (opts.open) ref.current = { pendente: opts.pendente && chaveSalva.current !== opts.chave, titulo: opts.titulo };

  const avisarPerda = () => {
    toast.dismiss("confirmacao-datas");
    toast.error(MSG_DATAS_NAO_SALVAS, {
      description: `${ref.current.titulo ? `${ref.current.titulo}: ` : ""}a ficha foi fechada antes de clicar em Salvar. A atividade continua com as datas anteriores.`,
      duration: 20000,
    });
  };

  useEffect(() => {
    if (!opts.pendente) setTentouFechar(false);
  }, [opts.pendente]);

  // Fechada por fora (botão X do painel, clique fora) sem confirmar.
  useEffect(() => {
    if (!opts.open && ref.current.pendente) { avisarPerda(); opts.limpar(); }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [opts.open]);
  useEffect(() => () => { if (ref.current.pendente) avisarPerda(); }, []);

  /** Pedido de fechar vindo da própria ficha (Cancelar, X, Esc). */
  const pedirFechar = () => {
    if (ref.current.pendente && !tentouFechar) {
      setTentouFechar(true);
      toast.error(MSG_DATAS_NAO_SALVAS, {
        id: "datas-nao-salvas",
        description: "Clique em Salvar para gravar. Para descartar as mudanças, clique novamente em Cancelar.",
      });
      return;
    }
    fecharSemSalvar();
  };
  const fecharSemSalvar = () => {
    toast.dismiss("confirmacao-datas");
    toast.dismiss("datas-nao-salvas");
    ref.current.pendente = false;
    opts.limpar();
    setTentouFechar(false);
    opts.fechar();
  };

  const marcarSalvo = () => {
    chaveSalva.current = opts.chave ?? "";
    ref.current.pendente = false;
    toast.dismiss("datas-nao-salvas");
  };
  useEffect(() => { if (!opts.open) chaveSalva.current = null; }, [opts.open]);
  return { tentouFechar, pedirFechar, fecharSemSalvar, marcarSalvo };
}
