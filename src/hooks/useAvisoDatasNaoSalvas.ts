import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { MSG_DATAS_NAO_SALVAS } from "@/lib/dataPassada";

/**
 * A ficha pede "Confirme as datas" antes de gravar. Se ela for fechada com essa
 * confirmação pendente, a data nova se perdia sem aviso. Este hook:
 * - segura o primeiro pedido de fechar e destaca o que falta (`tentouFechar`);
 * - avisa com erro quando a ficha é fechada/desmontada por fora com datas pendentes.
 */
export function useAvisoDatasNaoSalvas(opts: {
  open: boolean;
  pendente: boolean;
  titulo?: string | null;
  limpar: () => void;
  fechar: () => void;
}) {
  const [tentouFechar, setTentouFechar] = useState(false);
  const ref = useRef({ pendente: opts.pendente, titulo: opts.titulo });
  ref.current = { pendente: opts.pendente, titulo: opts.titulo };

  const avisarPerda = () => {
    toast.dismiss("confirmacao-datas");
    toast.error(MSG_DATAS_NAO_SALVAS, {
      description: `${ref.current.titulo ? `${ref.current.titulo}: ` : ""}a ficha foi fechada antes de clicar em Confirmar e salvar. A atividade continua com as datas anteriores.`,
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
    if (opts.pendente && !tentouFechar) {
      setTentouFechar(true);
      toast.error(MSG_DATAS_NAO_SALVAS, {
        id: "datas-nao-salvas",
        description: "Clique em Confirmar e salvar para gravar, ou em Fechar sem salvar para manter as datas anteriores.",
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

  return { tentouFechar, pedirFechar, fecharSemSalvar };
}
