ALTER TABLE public.tarefas ADD COLUMN lembretes_personalizados jsonb;
ALTER TABLE public.audiencias_detectadas ADD COLUMN lembretes_personalizados jsonb;
ALTER TABLE public.eventos_agenda ADD COLUMN lembretes_personalizados jsonb;

UPDATE public.tarefas
SET lembretes_personalizados = jsonb_build_array(jsonb_build_object('dias', lembrete_dias, 'uteis', lembrete_uteis))
WHERE lembrete_dias IS NOT NULL;
UPDATE public.audiencias_detectadas
SET lembretes_personalizados = jsonb_build_array(jsonb_build_object('dias', lembrete_dias, 'uteis', lembrete_uteis))
WHERE lembrete_dias IS NOT NULL;
UPDATE public.eventos_agenda
SET lembretes_personalizados = jsonb_build_array(jsonb_build_object('dias', lembrete_dias, 'uteis', lembrete_uteis))
WHERE lembrete_dias IS NOT NULL;

CREATE OR REPLACE FUNCTION public.validar_lembrete_atividade()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $function$
DECLARE
  base date;
  coord uuid;
  jnovo jsonb := to_jsonb(NEW);
  jvelho jsonb;
  lista_mudou boolean;
  legado_mudou boolean;
  elemento jsonb;
  normalizada jsonb := '[]'::jsonb;
  numero numeric;
  dias_item integer;
  uteis_item boolean;
  chave_item text;
  chaves text[] := ARRAY[]::text[];
BEGIN
  IF TG_OP = 'UPDATE' THEN
    jvelho := to_jsonb(OLD);
    lista_mudou := (jnovo->'lembretes_personalizados') IS DISTINCT FROM (jvelho->'lembretes_personalizados');
    legado_mudou := (jnovo->'lembrete_dias') IS DISTINCT FROM (jvelho->'lembrete_dias')
      OR (jnovo->'lembrete_uteis') IS DISTINCT FROM (jvelho->'lembrete_uteis');

    IF NOT lista_mudou AND NOT legado_mudou
      AND (jnovo->'coordenacao_id') IS NOT DISTINCT FROM (jvelho->'coordenacao_id')
      AND (jnovo->'processo_id') IS NOT DISTINCT FROM (jvelho->'processo_id')
      AND (jnovo->'tipo_tarefa') IS NOT DISTINCT FROM (jvelho->'tipo_tarefa')
      AND (jnovo->'data_fatal') IS NOT DISTINCT FROM (jvelho->'data_fatal')
      AND (jnovo->'data_vencimento') IS NOT DISTINCT FROM (jvelho->'data_vencimento')
      AND (jnovo->'data_audiencia') IS NOT DISTINCT FROM (jvelho->'data_audiencia')
      AND (jnovo->'data_inicio') IS NOT DISTINCT FROM (jvelho->'data_inicio') THEN
      NEW.lembrete_data := OLD.lembrete_data;
      RETURN NEW;
    END IF;

    IF NOT lista_mudou AND legado_mudou THEN
      IF NEW.lembrete_dias IS NULL THEN
        NEW.lembretes_personalizados := NULL;
      ELSE
        NEW.lembretes_personalizados := jsonb_build_array(
          jsonb_build_object('dias', NEW.lembrete_dias, 'uteis', coalesce(NEW.lembrete_uteis, false))
        );
      END IF;
    END IF;
  ELSIF NEW.lembretes_personalizados IS NULL AND NEW.lembrete_dias IS NOT NULL THEN
    NEW.lembretes_personalizados := jsonb_build_array(
      jsonb_build_object('dias', NEW.lembrete_dias, 'uteis', coalesce(NEW.lembrete_uteis, false))
    );
  END IF;

  IF NEW.lembretes_personalizados IS NOT NULL THEN
    IF jsonb_typeof(NEW.lembretes_personalizados) <> 'array' THEN
      RAISE EXCEPTION 'Os lembretes personalizados devem formar uma lista';
    END IF;

    FOR elemento IN SELECT value FROM jsonb_array_elements(NEW.lembretes_personalizados) LOOP
      IF jsonb_typeof(elemento) <> 'object'
        OR NOT (elemento ? 'dias')
        OR jsonb_typeof(elemento->'dias') <> 'number'
        OR NOT (elemento ? 'uteis')
        OR jsonb_typeof(elemento->'uteis') <> 'boolean' THEN
        RAISE EXCEPTION 'Cada lembrete precisa ter dias e a opção de dias úteis';
      END IF;

      numero := (elemento->>'dias')::numeric;
      IF numero < 0 OR numero > 3660 OR numero <> trunc(numero) THEN
        RAISE EXCEPTION 'Informe de 0 a 3660 dias inteiros para cada lembrete';
      END IF;
      dias_item := numero::integer;
      uteis_item := (elemento->>'uteis')::boolean;
      chave_item := dias_item::text || ':' || uteis_item::text;
      IF chave_item = ANY(chaves) THEN
        RAISE EXCEPTION 'Remova os lembretes personalizados repetidos';
      END IF;
      chaves := array_append(chaves, chave_item);
      normalizada := normalizada || jsonb_build_array(
        jsonb_build_object('dias', dias_item, 'uteis', uteis_item)
      );
    END LOOP;
  END IF;

  IF jsonb_array_length(normalizada) = 0 THEN
    NEW.lembretes_personalizados := NULL;
    NEW.lembrete_dias := NULL;
    NEW.lembrete_uteis := false;
    NEW.lembrete_data := NULL;
    RETURN NEW;
  END IF;

  NEW.lembretes_personalizados := normalizada;
  NEW.lembrete_dias := (normalizada->0->>'dias')::integer;
  NEW.lembrete_uteis := (normalizada->0->>'uteis')::boolean;

  coord := NEW.coordenacao_id;
  IF coord IS NULL AND NEW.processo_id IS NOT NULL THEN
    SELECT coordenacao_id INTO coord FROM public.processos WHERE id = NEW.processo_id;
  END IF;

  IF TG_TABLE_NAME = 'tarefas' THEN
    base := CASE WHEN upper(NEW.tipo_tarefa) LIKE '%PRAZO%'
      THEN coalesce(NEW.data_fatal, NEW.data_vencimento)
      ELSE NEW.data_vencimento END;
  ELSIF TG_TABLE_NAME = 'audiencias_detectadas' THEN
    base := (NEW.data_audiencia AT TIME ZONE 'America/Sao_Paulo')::date;
  ELSE
    base := (NEW.data_inicio AT TIME ZONE 'America/Sao_Paulo')::date;
  END IF;

  NEW.lembrete_data := public._calcular_data_lembrete_interno(
    base, NEW.lembrete_dias, NEW.lembrete_uteis, coord
  );
  RETURN NEW;
END
$function$;

COMMENT ON COLUMN public.tarefas.lembretes_personalizados IS 'Lista de lembretes: dias inteiros de 0 a 3660 e opção individual de dias úteis.';
COMMENT ON COLUMN public.audiencias_detectadas.lembretes_personalizados IS 'Lista de lembretes: dias inteiros de 0 a 3660 e opção individual de dias úteis.';
COMMENT ON COLUMN public.eventos_agenda.lembretes_personalizados IS 'Lista de lembretes: dias inteiros de 0 a 3660 e opção individual de dias úteis.';