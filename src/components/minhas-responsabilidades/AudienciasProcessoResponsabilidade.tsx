import { useQuery } from "@tanstack/react-query";
import { AlertCircle, CalendarDays, Clock, Gavel, Loader2, MapPin, UserCheck, Users } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { SituacaoBadge } from "@/components/situacao/SituacaoBadge";
import { useAudienciasPessoas } from "@/hooks/useAudienciasPessoas";
import { supabase } from "@/integrations/supabase/client";
import { anoDataPermitido } from "@/lib/dataSegura";
import { cn } from "@/lib/utils";
import { diaBrt, horaBrt } from "@/utils/date";

export interface AudienciaProcessoFicha {
  id: string;
  titulo: string | null;
  tipo_audiencia: string | null;
  data_audiencia: string | null;
  hora: string | null;
  hora_fim: string | null;
  hora_local: string | null;
  hora_brasilia: string | null;
  status: string | null;
  modalidade: string | null;
  local_audiencia: string | null;
  forum: string | null;
  sala_forum: string | null;
  vara_camara: string | null;
  comarca: string | null;
  coordenacao_id: string | null;
}

const CAMPOS_AUDIENCIA = "id, titulo, tipo_audiencia, data_audiencia, hora, hora_fim, hora_local, hora_brasilia, status, modalidade, local_audiencia, forum, sala_forum, vara_camara, comarca, coordenacao_id";

/** Inclui também audiências antigas ligadas ao processo apenas pelo número. */
export function useAudienciasProcessoFicha(processoId?: string | null, processoNumero?: string | null) {
  return useQuery({
    queryKey: ["minhas-responsabilidades", "audiencias-processo", processoId, processoNumero],
    enabled: !!processoId,
    staleTime: 30_000,
    queryFn: async () => {
      let consulta = supabase
        .from("audiencias_detectadas")
        .select(CAMPOS_AUDIENCIA);
      consulta = processoNumero
        ? consulta.or(`processo_id.eq.${processoId},processo_numero.eq.${processoNumero}`)
        : consulta.eq("processo_id", processoId!);
      const { data, error } = await consulta
        .order("data_audiencia", { ascending: true, nullsFirst: false })
        .order("created_at", { ascending: true });
      if (error) throw error;
      return (data || []) as AudienciaProcessoFicha[];
    },
  });
}

function dataAudiencia(valor: string | null) {
  if (!valor) return "—";
  if (!anoDataPermitido(valor)) return "Data inválida";
  const dia = diaBrt(valor);
  const partes = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dia);
  return partes ? `${partes[3]}/${partes[2]}/${partes[1]}` : "Data inválida";
}

function horarioAudiencia(audiencia: AudienciaProcessoFicha) {
  const inicio = horaBrt(audiencia.hora_brasilia || audiencia.hora_local || audiencia.hora);
  const fim = horaBrt(audiencia.hora_fim);
  if (!inicio || inicio === "00:00") return "Horário não informado";
  return fim && fim !== "00:00" ? `${inicio} às ${fim} (Brasília)` : `${inicio} (Brasília)`;
}

interface Props {
  audiencias: AudienciaProcessoFicha[];
  carregando: boolean;
  erro: unknown;
  audienciaAbertaId?: string | null;
}

/** Lista cronológica e somente leitura de todas as audiências do processo. */
export function AudienciasProcessoResponsabilidade({
  audiencias,
  carregando,
  erro,
  audienciaAbertaId,
}: Props) {
  const { data: pessoas = {} } = useAudienciasPessoas(audiencias.map((audiencia) => audiencia.id));

  if (carregando) {
    return (
      <div className="flex h-full min-h-40 items-center justify-center gap-2 text-sm text-muted-foreground">
        <Loader2 className="h-4 w-4 animate-spin" /> Carregando audiências...
      </div>
    );
  }

  if (erro) {
    return (
      <div className="m-4 flex items-start gap-2 rounded-md border border-destructive/30 bg-destructive/5 p-4 text-sm text-destructive" role="alert">
        <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
        Não foi possível carregar as audiências deste processo.
      </div>
    );
  }

  if (audiencias.length === 0) {
    return (
      <div className="flex h-full min-h-56 flex-col items-center justify-center gap-2 p-6 text-center">
        <Gavel className="h-8 w-8 text-muted-foreground" />
        <p className="text-sm font-medium">Nenhuma audiência agendada</p>
        <p className="text-xs text-muted-foreground">As audiências passadas e futuras deste processo aparecerão aqui.</p>
      </div>
    );
  }

  return (
    <div className="space-y-3 p-4 sm:p-5">
      <p className="text-xs text-muted-foreground">
        Todas as audiências do processo, em ordem cronológica.
      </p>
      {audiencias.map((audiencia) => {
        const aberta = audiencia.id === audienciaAbertaId;
        const nomes = pessoas[audiencia.id] || { responsaveis: [], envolvidos: [] };
        const locais = Array.from(new Set([
          audiencia.local_audiencia,
          audiencia.forum,
          audiencia.sala_forum,
          audiencia.vara_camara,
          audiencia.comarca,
        ].filter((valor): valor is string => !!valor?.trim())));

        return (
          <article
            key={audiencia.id}
            className={cn(
              "rounded-lg border bg-card p-4",
              aberta && "border-primary bg-primary/5 ring-1 ring-primary/20",
            )}
            aria-label={`${audiencia.titulo || audiencia.tipo_audiencia || "Audiência"}${aberta ? ", audiência aberta" : ""}`}
          >
            <div className="flex flex-wrap items-start justify-between gap-3 border-b pb-3">
              <div className="min-w-0 space-y-2">
                <div className="flex flex-wrap items-center gap-2">
                  <Gavel className="h-4 w-4 shrink-0 text-primary" />
                  <h3 className="break-words text-sm font-semibold">
                    {audiencia.titulo || audiencia.tipo_audiencia || "Audiência"}
                  </h3>
                  {aberta && <Badge variant="default" className="text-[10px]">Audiência aberta</Badge>}
                </div>
                <div className="flex flex-wrap gap-2">
                  {audiencia.tipo_audiencia && (
                    <Badge variant="secondary" className="text-[10px] uppercase">{audiencia.tipo_audiencia}</Badge>
                  )}
                  {audiencia.modalidade && (
                    <Badge variant="outline" className="text-[10px] capitalize">{audiencia.modalidade}</Badge>
                  )}
                </div>
              </div>
              <SituacaoBadge status={audiencia.status} coordenacaoId={audiencia.coordenacao_id} />
            </div>

            <dl className="grid gap-x-5 gap-y-3 py-3 text-xs sm:grid-cols-2 lg:grid-cols-3">
              <div className="flex items-start gap-2">
                <CalendarDays className="mt-0.5 h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                <div><dt className="text-[10px] uppercase tracking-wide text-muted-foreground">Data</dt><dd className="mt-0.5 font-medium">{dataAudiencia(audiencia.data_audiencia)}</dd></div>
              </div>
              <div className="flex items-start gap-2">
                <Clock className="mt-0.5 h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                <div><dt className="text-[10px] uppercase tracking-wide text-muted-foreground">Horário</dt><dd className="mt-0.5 font-medium">{horarioAudiencia(audiencia)}</dd></div>
              </div>
              <div className="flex items-start gap-2 sm:col-span-2 lg:col-span-1">
                <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                <div className="min-w-0"><dt className="text-[10px] uppercase tracking-wide text-muted-foreground">Local / sala</dt><dd className="mt-0.5 break-words font-medium">{locais.join(" • ") || "—"}</dd></div>
              </div>
            </dl>

            <div className="flex flex-wrap items-center gap-x-4 gap-y-2 border-t pt-3 text-xs">
              <div className="flex flex-wrap items-center gap-2">
                <UserCheck className="h-3.5 w-3.5 text-muted-foreground" />
                <span className="text-[10px] uppercase tracking-wide text-muted-foreground">Responsáveis</span>
                {nomes.responsaveis.length > 0
                  ? nomes.responsaveis.map((nome) => <Badge key={nome} variant="secondary" className="text-[10px]">{nome}</Badge>)
                  : <span className="text-muted-foreground">Sem responsável</span>}
              </div>
              {nomes.envolvidos.length > 0 && (
                <div className="flex flex-wrap items-center gap-2">
                  <Users className="h-3.5 w-3.5 text-muted-foreground" />
                  <span className="text-[10px] uppercase tracking-wide text-muted-foreground">Envolvidos</span>
                  {nomes.envolvidos.map((nome) => <Badge key={nome} variant="outline" className="text-[10px]">{nome}</Badge>)}
                </div>
              )}
            </div>
          </article>
        );
      })}
    </div>
  );
}
