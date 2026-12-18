import { assertEquals } from "https://deno.land/std@0.224.0/assert/mod.ts";
import { itemDoResultado } from "./saneamento.ts";

Deno.test("consulta sem novidade guarda o que a Judit mostrou e os campos divergentes", () => {
  const item = itemDoResultado({
    processo_id: "p", novos: 0, total_steps: 245,
    sync: { partes: 7, andamentos: 0, campos_preenchidos: 0, divergencias: 8,
      campos_divergentes: ["classe", "assunto", "materia", "natureza", "fase", "data_distribuicao", "data_recebimento", "orgao_julgador"] },
  });
  assertEquals(item.situacao, "sem_novidade");
  assertEquals(item.movimentacoes_vistas, 245);
  assertEquals(item.partes_atualizadas, 7);
  assertEquals(item.divergencias, 8);
  assertEquals(item.campos_divergentes.length, 8);
});

Deno.test("movimentação nova vira com_novidade e leva as categorias da IA", () => {
  const item = itemDoResultado({ novos: 2, total_steps: 10, ia: { categorias: { decisao: 2 }, erro: "tempo" } });
  assertEquals(item.situacao, "com_novidade");
  assertEquals(item.movimentacoes_novas, 2);
  assertEquals(item.categorias_ia, { decisao: 2 });
  assertEquals(item.resumo_ia_pendente, true);
});

Deno.test("sem dados, falha, já em consulta e não consultado ficam separados", () => {
  assertEquals(itemDoResultado({ erro: "x", falha: "sem_dados" }).situacao, "sem_dados");
  assertEquals(itemDoResultado({ erro: "x", falha: "passageira" }).situacao, "falha");
  assertEquals(itemDoResultado({ skipped: "consulta-em-andamento" }).situacao, "ja_em_consulta");
  assertEquals(itemDoResultado({ skipped: "adiado-tempo" }).situacao, "nao_consultado");
  assertEquals(itemDoResultado({ skipped: "sem-cnj" }).situacao, "falha");
  assertEquals(itemDoResultado({ skipped: "sem-cnj" }).erro, "Processo sem número cadastrado");
});

Deno.test("processo pedido e não devolvido é falha, nunca sucesso", () => {
  const item = itemDoResultado(undefined);
  assertEquals(item.situacao, "falha");
  assertEquals(item.erro, "Processo fora do Acompanhamento Especial ou sem acesso");
});
