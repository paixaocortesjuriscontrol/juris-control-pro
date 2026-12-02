ALTER TABLE public.acompanhamento_especial_eventos ADD COLUMN IF NOT EXISTS email_enviado_em timestamptz;
UPDATE public.acompanhamento_especial_eventos SET email_enviado_em = coalesce(notificou_em, criado_em)
 WHERE email_enviado_em IS NULL AND NOT (processo_id='5fdce3f4-3e92-4364-a1ff-2890b6d3c642' AND retroativo=false AND step_date >= '2026-11-28');