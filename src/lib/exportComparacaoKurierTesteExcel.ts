import * as XLSX from "xlsx";
import {
  dataBr, percentual, rotuloCategoria, rotuloMarca, ROTULO_VEREDITO,
  type Indicadores, type ItemComparacao, type TotaisComparacao, type Veredito,
} from "@/lib/comparacaoKurierTeste";

type Linha = TotaisComparacao & { nome: string };

export type DadosPlanilhaComparacao = {
  de: string;
  ate: string;
  atualizadoEm: string;
  totais: TotaisComparacao;
  ind: Indicadores;
  porTermo: Linha[];
  porTribunal: Linha[];
  soKurier: ItemComparacao[];
  aproximados: ItemComparacao[];
  testeSemKurier: ItemComparacao[];
  outroTermo: { termo_kurier: string; termo_teste: string; registros: number }[];
  vereditos: Veredito[];
  fontesFora: { tribunal: string; registros: number }[];
  diasParaLiberar: number;
  minimoPublicacoes: number;
};

function aba(wb: XLSX.WorkBook, nome: string, linhas: (string | number)[][], larguras: number[]) {
  const ws = XLSX.utils.aoa_to_sheet(linhas);
  ws["!cols"] = larguras.map((wch) => ({ wch }));
  XLSX.utils.book_append_sheet(wb, ws, nome);
}

const capturado = (l: TotaisComparacao) => l.id + l.id_outro + l.aprox_conf;

/** Gera o Excel com as mesmas abas da conferência Kurier × Coordenação Teste. */
export function baixarPlanilhaComparacao(d: DadosPlanilhaComparacao) {
  const wb = XLSX.utils.book_new();
  const t = d.totais;

  aba(wb, "Resumo", [
    [`Comparação Kurier × Coordenação Teste | ${dataBr(d.de)} a ${dataBr(d.ate)}`],
    [`Última atualização: ${d.atualizadoEm} (horário de Brasília)`],
    [],
    ["Indicador", "Valor", "Leitura"],
    ["Registros do Kurier", t.kurier, "Termo × ID Kurier, pela data de disponibilização."],
    ["Mesmo ID DJEN na Teste", t.id + t.id_outro, "Captura confirmada pelo identificador do DJEN."],
    ["… capturados sob outro termo", t.id_outro, "A publicação está na Teste, ligada a outro termo."],
    ["Aproximados confirmados como a mesma publicação", t.aprox_conf, "Mesmo processo e texto, com outro ID."],
    ["Aproximados não confirmados", t.aprox_nao, "Mesmo processo, texto diferente."],
    ["Fora do DJEN", t.fora, "Diários estaduais e cadernos que a Teste não consulta."],
    ["Termo não consta da publicação", t.nao_consta, "O Kurier entrega pelo cadastro do processo."],
    ["Publicações com o termo ainda não capturadas", t.nao_capturada, "O termo consta e a Teste não capturou."],
    ["Perdas reais após a conferência manual", d.ind.perdas, "O que de fato falta resolver na Teste."],
    ["Cobertura confirmada (ID + conteúdo)", percentual(d.ind.coberturaTotal), "Sobre todos os registros do Kurier."],
    ["Cobertura do que é alcançável por nome no DJEN", percentual(d.ind.coberturaAlcancavel), "Desconta fontes fora do DJEN, ruído e publicações sem o termo."],
    ["Registros da Teste", t.teste, "Publicações da Coordenação Teste no período."],
    ["Teste sem ID no Kurier", t.teste_sem_kurier, "A Teste achou e o Kurier não trouxe o mesmo ID."],
    ["… com o mesmo processo no Kurier", t.teste_mesmo_processo, "Provável mesma publicação."],
  ], [52, 14, 70]);

  const cab = ["Kurier", "ID na Teste", "ID em outro termo", "Aprox. confirmados", "Aprox. não confirmados", "Fora do DJEN",
    "Termo não consta", "Ainda não capturadas", "Teste", "Teste sem Kurier", "% capturado"];
  const numeros = (l: Linha) => [l.kurier, l.id, l.id_outro, l.aprox_conf, l.aprox_nao, l.fora, l.nao_consta, l.nao_capturada,
    l.teste, l.teste_sem_kurier, l.kurier > 0 ? percentual(capturado(l) / l.kurier) : "—"];
  aba(wb, "Por termo", [["Termo", ...cab], ...d.porTermo.map((l) => [l.nome, ...numeros(l)])], [38, ...cab.map(() => 14)]);
  aba(wb, "Por tribunal", [["Tribunal/diário", ...cab], ...d.porTribunal.map((l) => [l.nome, ...numeros(l)])], [22, ...cab.map(() => 14)]);

  aba(wb, "Só no Kurier", [
    ["Termo", "Disponibilização", "Diário", "Processo", "ID DJEN", "ID Kurier", "Classificação", "O que foi verificado", "O que resolve",
      "Onde o termo aparece", "Onde o Kurier entregou", "Logins", "Conferência manual", "Observação", "Trecho"],
    ...d.soKurier.map((i) => [i.termo ?? "", dataBr(i.data), i.tribunal ?? "", i.processo ?? "", i.id_djen ?? "", i.id_kurier ?? "",
      rotuloCategoria(i.categoria), i.motivo ?? "", i.acao_sugerida ?? "", i.onde_termo ?? "", i.entregue_em ?? "", i.logins ?? "",
      rotuloMarca(i.conferencia_manual), i.observacao ?? "", i.trecho ?? ""]),
  ], [34, 16, 14, 28, 12, 12, 30, 60, 50, 24, 40, 24, 28, 40, 80]);

  aba(wb, "Aproximados", [
    ["Termo", "ID Kurier", "Disponibilização", "Tribunal", "Processo", "ID DJEN no Kurier", "ID DJEN candidato na Teste", "Conclusão",
      "O que foi verificado", "Conferência manual", "Observação"],
    ...d.aproximados.map((i) => [i.termo ?? "", i.id_kurier ?? "", dataBr(i.data), i.tribunal ?? "", i.processo ?? "", i.id_djen ?? "",
      i.id_djen_candidato ?? "", rotuloCategoria(i.categoria), i.motivo ?? "", rotuloMarca(i.conferencia_manual), i.observacao ?? ""]),
  ], [34, 12, 16, 14, 28, 18, 24, 30, 70, 28, 40]);

  aba(wb, "Teste sem Kurier", [
    ["Termo de captura", "Disponibilização", "Tribunal", "Processo", "ID DJEN", "Tipo", "Conclusão", "O que foi verificado",
      "Termo do Kurier no mesmo processo", "Conferência manual", "Observação"],
    ...d.testeSemKurier.map((i) => [i.termo ?? "", dataBr(i.data), i.tribunal ?? "", i.processo ?? "", i.id_djen ?? "",
      i.tipo_publicacao ?? "", rotuloCategoria(i.categoria), i.motivo ?? "", i.termo_relacionado ?? "",
      rotuloMarca(i.conferencia_manual), i.observacao ?? ""]),
  ], [34, 16, 12, 28, 12, 18, 28, 56, 34, 28, 40]);

  aba(wb, "Outro termo", [
    ["Termo no Kurier", "Termo de captura na Teste", "Registros"],
    ...d.outroTermo.map((o) => [o.termo_kurier, o.termo_teste, o.registros]),
  ], [38, 38, 12]);

  aba(wb, "O que pode sair", [
    [`Regra: ${d.diasParaLiberar} dias úteis seguidos sem perda real e pelo menos ${d.minimoPublicacoes} publicações do Kurier na janela`],
    [],
    ["Termo", "Situação", "Dias úteis observados", "Dias seguidos sem perda", "Perdas na janela", "Última perda", "Kurier na janela",
      "Fora do DJEN", "Termo não consta", "Leitura"],
    ...d.vereditos.map((v) => [v.termo, ROTULO_VEREDITO[v.situacao], v.diasObservados, v.diasSemPerda, v.perdasNaJanela,
      v.ultimaPerda ? dataBr(v.ultimaPerda) : "", v.kurier, v.fora, v.nao_consta, v.leitura]),
    [],
    ["Diários que dependem do Kurier (fora do DJEN)", "Registros no período"],
    ...d.fontesFora.map((f) => [f.tribunal, f.registros]),
  ], [44, 16, 20, 22, 16, 14, 16, 14, 16, 90]);

  XLSX.writeFile(wb, `comparacao_kurier_teste_${d.de}_a_${d.ate}.xlsx`);
}
