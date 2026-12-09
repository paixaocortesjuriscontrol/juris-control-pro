CREATE TABLE public.backup_unificacao_clientes_20261209 AS
SELECT now() AS feito_em, 'clientes'::text AS tabela, to_jsonb(c) AS linha FROM public.clientes c WHERE false;
ALTER TABLE public.backup_unificacao_clientes_20261209 ENABLE ROW LEVEL SECURITY;
GRANT ALL ON public.backup_unificacao_clientes_20261209 TO service_role;

DO $$
DECLARE pares text[][] := ARRAY[
 ['BANCO SANTANDER (BRASIL) S.A.','BANCO SANTANDER (BRASIL) S/A'],
 ['GOL LINHAS AEREAS S.A.','Gol Linhas Aereas S/A'],
 ['OSMAR MENDES PAIXÃO CÔRTES','OSMAR MENDES PAIXAO CORTES'],
 ['SANTANDER BRASIL ADMINISTRADORA DE CONSÓRCIO LTDA.','SANTANDER BRASIL ADMINISTRADORA DE CONSÓRCIO LTDA'],
 ['SANTANDER CORRETORA DE SEGUROS, INVESTIMENTOS E SERVIÇOS S.A.','SANTANDER CORRETORA DE SEGUROS, INVESTIMENTOS E SERVIÇOS S/A'],
 ['SANTANDER LEASING S.A. ARRENDAMENTO MERCANTIL','SANTANDER LEASING S/A - ARRENDAMENTO MERCANTIL'],
 ['SANTANDER SOCIEDADE DE CRÉDITO, FINANCIAMENTO E INVESTIMENTO S.A.','SANTANDER SOCIEDADE DE CREDITO, FINANCIAMENTO E INVESTIMENTO S.A.'],
 ['SANTANDER SOCIEDADE DE CRÉDITO, FINANCIAMENTO E INVESTIMENTO S.A.','SANTANDER SOCIEDADE DE CREDITO, FINANCIAMENTO E INVESTIMENTO S/A'],
 ['ZURICH SANTANDER BRASIL SEGUROS E PREVIDÊNCIA S.A.','ZURICH SANTANDER BRASIL SEGUROS E PREVIDENCIA S/A']];
 i int; k uuid; d uuid; n int;
BEGIN
 FOR i IN 1..array_length(pares,1) LOOP
  SELECT count(*), min(id::text)::uuid INTO n,k FROM clientes WHERE nome=pares[i][1];
  IF n<>1 THEN RAISE EXCEPTION 'cadastro mantido ambiguo/ausente: % (%)', pares[i][1], n; END IF;
  SELECT count(*), min(id::text)::uuid INTO n,d FROM clientes WHERE nome=pares[i][2];
  IF n<>1 THEN RAISE EXCEPTION 'cadastro repetido ambiguo/ausente: % (%)', pares[i][2], n; END IF;
  INSERT INTO backup_unificacao_clientes_20261209 SELECT now(),'clientes',to_jsonb(c)||jsonb_build_object('_mantido',k) FROM clientes c WHERE id=d;
  INSERT INTO backup_unificacao_clientes_20261209 SELECT now(),'processos',jsonb_build_object('id',id,'cliente_id',d) FROM processos WHERE cliente_id=d;
  INSERT INTO backup_unificacao_clientes_20261209 SELECT now(),'clientes_coordenacoes',to_jsonb(x) FROM clientes_coordenacoes x WHERE cliente_id=d;
  INSERT INTO backup_unificacao_clientes_20261209 SELECT now(),'clientes_grupos',to_jsonb(x) FROM clientes_grupos x WHERE cliente_id=d;
  INSERT INTO backup_unificacao_clientes_20261209 SELECT now(),'clientes_usuarios',to_jsonb(x) FROM clientes_usuarios x WHERE cliente_id=d;
  INSERT INTO backup_unificacao_clientes_20261209 SELECT now(),'pastas',jsonb_build_object('id',id,'cliente_id',d) FROM pastas WHERE cliente_id=d;
  INSERT INTO backup_unificacao_clientes_20261209 SELECT now(),'etiquetas',jsonb_build_object('id',id,'cliente_id',d) FROM etiquetas WHERE cliente_id=d;
  INSERT INTO backup_unificacao_clientes_20261209 SELECT now(),'convites_cliente',jsonb_build_object('id',id,'cliente_id',d) FROM convites_cliente WHERE cliente_id=d;

  DELETE FROM clientes_coordenacoes x WHERE cliente_id=d AND EXISTS(SELECT 1 FROM clientes_coordenacoes y WHERE y.cliente_id=k AND y.coordenacao_id=x.coordenacao_id);
  DELETE FROM clientes_grupos x WHERE cliente_id=d AND EXISTS(SELECT 1 FROM clientes_grupos y WHERE y.cliente_id=k AND y.grupo_id=x.grupo_id);
  DELETE FROM clientes_usuarios x WHERE cliente_id=d AND EXISTS(SELECT 1 FROM clientes_usuarios y WHERE y.cliente_id=k AND y.user_id=x.user_id);
  UPDATE clientes_coordenacoes SET cliente_id=k WHERE cliente_id=d;
  UPDATE clientes_grupos SET cliente_id=k WHERE cliente_id=d;
  UPDATE clientes_usuarios SET cliente_id=k WHERE cliente_id=d;
  UPDATE pastas SET cliente_id=k WHERE cliente_id=d;
  UPDATE etiquetas SET cliente_id=k WHERE cliente_id=d;
  UPDATE convites_cliente SET cliente_id=k WHERE cliente_id=d;
  UPDATE processos SET cliente_id=k WHERE cliente_id=d;
  DELETE FROM clientes WHERE id=d;
 END LOOP;
END $$;