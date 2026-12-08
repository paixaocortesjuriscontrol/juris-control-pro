import { useMemo, useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Tag, Loader2, Plus } from "lucide-react";
import { Link } from "react-router-dom";
import {
  useEtiquetas,
  useEtiquetasDoItem,
  useToggleEtiquetaItem,
  useRemoverTodasEtiquetasDoItem,
  useCriarEtiqueta,
  useAplicarEtiquetaClienteBase,
  agruparEtiquetasPorNome,
  moduloDaEntidade,
  ETIQUETA_COLOR_PALETTE,
  type Etiqueta,
  type EtiquetaEntidade,
} from "@/hooks/useEtiquetas";
import { useCoordenacoesDoUsuario } from "@/hooks/useCoordenacoesDoUsuario";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { EtiquetaBadges } from "./EtiquetaBadges";

interface Props {
  entidade: EtiquetaEntidade;
  entidadeId?: string | null;
  /** Coordenação do item; sem ela lista as etiquetas de todas as coordenações do usuário. */
  coordenacaoId?: string | null;
  readOnly?: boolean;
  compact?: boolean;
  /** Ids já carregados em lote (evita uma consulta por linha). */
  etiquetaIds?: string[];
  /** Nome da coordenação, exibido no cabeçalho do painel. */
  coordenacaoNome?: string | null;
  /**
   * Habilita o atalho "Criar etiqueta com o nome do cliente". A etiqueta criada
   * fica vinculada ao cliente e é aplicada automaticamente aos processos dele.
   */
  clienteParaEtiqueta?: { id: string; nome: string } | null;
  /** Modo local (item ainda não salvo): seleção fica em memória até salvar. */
  onSelecaoLocalChange?: (ids: string[]) => void;
  /**
   * Modo local: processo vinculado. As etiquetas dele aparecem já marcadas
   * (o banco as copia ao salvar) e não entram na seleção local, que fica só
   * com as etiquetas novas escolhidas para a atividade.
   */
  processoId?: string | null;
}


/**
 * Popover de etiquetas (modelo Astrea): ícone de etiqueta, busca em ordem
 * alfabética e checkboxes para aplicar/remover. Somente etiquetas da
 * coordenação do item e habilitadas para o módulo são exibidas.
 */
export function EtiquetaPicker({
  entidade,
  entidadeId: entidadeIdBruto,
  coordenacaoId,
  readOnly,
  compact,
  etiquetaIds,
  coordenacaoNome,
  clienteParaEtiqueta,
  onSelecaoLocalChange,
  processoId,
}: Props) {
  // Itens da agenda chegam com prefixo ("audiencia-det-") e sufixo de recorrência ("::data"); a tabela guarda só o UUID.
  const entidadeId = entidadeIdBruto ? String(entidadeIdBruto).replace(/^audiencia-det-/, "").split("::")[0] : entidadeIdBruto;
  const modoLocal = !entidadeId && !!onSelecaoLocalChange;
  const modulo = moduloDaEntidade(entidade);
  const { data: catalogo = [], isLoading } = useEtiquetas(coordenacaoId ?? undefined, modulo);
  const { data: idsDoItem = [] } = useEtiquetasDoItem(
    entidade,
    etiquetaIds ? null : entidadeId,
  );
  const { data: idsDoProcesso = [] } = useEtiquetasDoItem(
    "processo",
    modoLocal && processoId ? processoId : null,
  );
  const [locais, setLocais] = useState<string[]>([]);
  const herdadas = useMemo(() => new Set(modoLocal ? idsDoProcesso : []), [modoLocal, idsDoProcesso]);
  const aplicadosIds = modoLocal
    ? Array.from(new Set([...idsDoProcesso, ...locais]))
    : etiquetaIds ?? idsDoItem;
  const atualizarLocais = (prox: string[]) => {
    const limpos = prox.filter((i) => !herdadas.has(i));
    setLocais(limpos);
    onSelecaoLocalChange?.(limpos);
  };
  const toggleRemoto = useToggleEtiquetaItem();
  const removerTodasRemoto = useRemoverTodasEtiquetasDoItem();
  const toggle = modoLocal
    ? {
        isPending: false,
        mutateAsync: async ({ etiquetaId, checked }: { etiquetaId: string; checked: boolean; entidade?: any; entidadeId?: any }) => {
          atualizarLocais(checked ? Array.from(new Set([...locais, etiquetaId])) : locais.filter((i) => i !== etiquetaId));
        },
      }
    : toggleRemoto;
  const removerTodas = modoLocal
    ? { isPending: false, mutate: (_: any) => atualizarLocais([]) }
    : removerTodasRemoto;
  const criar = useCriarEtiqueta();
  const aplicarNaBase = useAplicarEtiquetaClienteBase();
  const { coordenacoes, unicaCoordenacaoId } = useCoordenacoesDoUsuario();
  const [busca, setBusca] = useState("");
  const [open, setOpen] = useState(false);
  const [coordEscolhida, setCoordEscolhida] = useState<string>("");

  const aplicadas: Etiqueta[] = useMemo(() => {
    const s = new Set(aplicadosIds);
    return catalogo.filter((e) => s.has(e.id));
  }, [catalogo, aplicadosIds]);

  const filtradas = useMemo(() => {
    const q = busca.trim().toLowerCase();
    const base = q ? catalogo.filter((e) => e.nome.toLowerCase().includes(q)) : catalogo;
    return agruparEtiquetasPorNome(base, coordenacaoId ?? null);
  }, [catalogo, busca, coordenacaoId]);

  const nomeCliente = (clienteParaEtiqueta?.nome || "").trim();
  const jaTemEtiquetaDoCliente = useMemo(() => {
    if (!clienteParaEtiqueta) return false;
    return catalogo.some(
      (e) =>
        e.cliente_id === clienteParaEtiqueta.id ||
        e.nome.trim().toLowerCase() === nomeCliente.toLowerCase(),
    );
  }, [catalogo, clienteParaEtiqueta, nomeCliente]);

  const coordParaCriar = coordEscolhida || coordenacaoId || unicaCoordenacaoId || "";
  const criandoEtiquetaCliente = criar.isPending || aplicarNaBase.isPending;

  const criarEtiquetaDoCliente = async () => {
    if (!clienteParaEtiqueta || !coordParaCriar) return;
    const cor =
      ETIQUETA_COLOR_PALETTE[
        Math.floor(Math.random() * ETIQUETA_COLOR_PALETTE.length)
      ];
    const nova = await criar.mutateAsync({
      coordenacao_id: coordParaCriar,
      nome: nomeCliente,
      cor,
      modulos: ["clientes", "processos", "publicacoes"],
      cliente_id: clienteParaEtiqueta.id,
    });
    if (entidadeId || modoLocal) {
      await toggle.mutateAsync({
        etiquetaId: nova.id,
        entidade,
        entidadeId,
        checked: true,
      });
    }
    await aplicarNaBase.mutateAsync({ etiquetaId: nova.id, dryRun: false });
  };



  if (readOnly || (!entidadeId && !modoLocal)) return <EtiquetaBadges etiquetas={aplicadas} />;

  return (
    <>
      <span
        className="inline-flex min-w-0 max-w-full flex-wrap items-start gap-1.5 align-middle"
        onPointerDown={(e) => e.stopPropagation()}
        onMouseDown={(e) => e.stopPropagation()}
        onClick={(e) => e.stopPropagation()}
      >
        {aplicadas.length > 0 && <EtiquetaBadges etiquetas={aplicadas} />}
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="h-7 shrink-0 gap-1.5 px-2 text-xs"
          title="Aplicar etiqueta"
          onClick={(ev) => {
            ev.preventDefault();
            ev.stopPropagation();
            setOpen(true);
          }}
        >
          <Tag className="h-3.5 w-3.5" />
          {aplicadas.length > 0
            ? `Etiquetas (${aplicadas.length})`
            : compact
              ? "Etiqueta"
              : "Adicionar etiqueta"}
        </Button>
      </span>
      <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent
        className="max-w-sm p-4"
        onClick={(e) => e.stopPropagation()}
      >
        <DialogHeader>
          <DialogTitle className="text-sm">Aplicar etiqueta</DialogTitle>
          <DialogDescription className="text-[11px]">
            {coordenacaoNome || "Selecione as etiquetas deste item"}
          </DialogDescription>
        </DialogHeader>
        {clienteParaEtiqueta && nomeCliente && !jaTemEtiquetaDoCliente && (
          <div className="rounded-md border bg-muted/40 p-2 space-y-2">
            <p className="text-[11px] text-muted-foreground">
              Criar uma etiqueta com o nome do cliente. Ela será aplicada
              automaticamente a todos os processos e casos deste cliente.
            </p>
            {!coordenacaoId && !unicaCoordenacaoId && coordenacoes.length > 0 && (
              <Select value={coordEscolhida} onValueChange={setCoordEscolhida}>
                <SelectTrigger className="h-7 text-xs">
                  <SelectValue placeholder="Escolha a coordenação" />
                </SelectTrigger>
                <SelectContent>
                  {coordenacoes.map((c) => (
                    <SelectItem key={c.id} value={c.id} className="text-xs">
                      {c.nome}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
            <Button
              type="button"
              size="sm"
              className="h-7 w-full gap-1.5 text-xs"
              disabled={!coordParaCriar || criandoEtiquetaCliente}
              onClick={criarEtiquetaDoCliente}
            >
              {criandoEtiquetaCliente ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Plus className="h-3.5 w-3.5" />
              )}
              Criar etiqueta "{nomeCliente}"
            </Button>
          </div>
        )}

        <div className="flex items-start justify-end gap-2">
          {aplicadas.length > 0 && (
            <button
              type="button"
              className="text-[10px] text-destructive hover:underline"
              onClick={() => removerTodas.mutate({ entidade, entidadeId })}
              disabled={removerTodas.isPending}
            >
              Remover todas
            </button>
          )}
        </div>
        <Input
          value={busca}
          onChange={(e) => setBusca(e.target.value)}
          placeholder="Buscar etiqueta..."
          className="h-7 text-xs mb-2"
        />
        {isLoading ? (
          <div className="flex items-center gap-2 text-xs text-muted-foreground py-2">
            <Loader2 className="w-3 h-3 animate-spin" /> Carregando...
          </div>
        ) : filtradas.length === 0 ? (
          <div className="text-xs text-muted-foreground py-2 space-y-1">
            {catalogo.length > 0 ? (
              <p>Nenhuma etiqueta encontrada para "{busca.trim()}".</p>
            ) : (
              <>
                <p>
                  Nenhuma etiqueta cadastrada para este módulo
                  {coordenacaoNome ? ` na coordenação ${coordenacaoNome}` : ""}.
                </p>
                <p>Cadastre a etiqueta e habilite o módulo correspondente.</p>
              </>
            )}
            <Link
              to="/etiquetas"
              className="inline-flex items-center gap-1 text-primary hover:underline"
            >
              <Plus className="w-3 h-3" /> Gerenciar etiquetas
            </Link>
          </div>

        ) : (
          <div className="max-h-64 overflow-auto space-y-1">
            {filtradas.map((g) => {
              const e = g.principal;
              const aplicadosDoGrupo = g.ids.filter((id) => aplicadosIds.includes(id));
              const checked = aplicadosDoGrupo.length > 0;
              const doProcesso = aplicadosDoGrupo.some((id) => herdadas.has(id));
              return (
                <label
                  key={e.id}
                  className="flex items-center gap-2 text-xs px-1 py-1 rounded hover:bg-muted/60 cursor-pointer"
                >
                  <Checkbox
                    checked={checked}
                    disabled={doProcesso}
                    onCheckedChange={async (v) => {
                      if (v) {
                        await toggle.mutateAsync({
                          etiquetaId: e.id,
                          entidade,
                          entidadeId,
                          checked: true,
                        });
                      } else {
                        // remove todas as variações do mesmo nome
                        for (const id of aplicadosDoGrupo) {
                          await toggle.mutateAsync({
                            etiquetaId: id,
                            entidade,
                            entidadeId,
                            checked: false,
                          });
                        }
                      }
                    }}
                  />
                  <span
                    className="w-3 h-3 rounded-full shrink-0"
                    style={{ backgroundColor: e.cor }}
                  />
                  <span className="truncate">{e.nome}</span>
                  {doProcesso && (
                    <span className="ml-auto shrink-0 text-[10px] text-muted-foreground">do processo</span>
                  )}
                </label>
              );
            })}
          </div>
        )}
      </DialogContent>
      </Dialog>
    </>
  );
}