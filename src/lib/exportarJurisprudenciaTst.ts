import { Document, Packer, Paragraph, TextRun, HeadingLevel, ExternalHyperlink, AlignmentType } from "docx";
import * as XLSX from "xlsx";
import { separarLinks } from "./separarLinks";
import { DecisaoTst, dataBr, htmlParaTexto, referenciaDecisao, tituloCaso } from "./jurisprudenciaTst";

function baixar(blob: Blob, nome: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url; a.download = nome;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

function paragrafosTexto(texto: string): Paragraph[] {
  return texto.split(/\n+/).map((linha) => linha.trim()).filter(Boolean).map((linha) => new Paragraph({
    spacing: { after: 120 }, alignment: AlignmentType.JUSTIFIED,
    children: separarLinks(linha).map((t) => t.url
      ? new ExternalHyperlink({ link: t.url, children: [new TextRun({ text: t.texto, color: "1155CC", underline: {} })] })
      : new TextRun({ text: t.texto })),
  }));
}

function rotulo(r: string, v: string) {
  return new Paragraph({ spacing: { after: 60 }, children: [new TextRun({ text: `${r}: `, bold: true }), new TextRun(v)] });
}

export async function gerarWordDecisoes(decisoes: DecisaoTst[], inteiros: Record<string, string> = {}) {
  const children: Paragraph[] = [
    new Paragraph({ heading: HeadingLevel.TITLE, children: [new TextRun({ text: "Jurisprudência do TST", bold: true })] }),
    new Paragraph({ spacing: { after: 240 }, children: [new TextRun({ text: `${decisoes.length} decisão(ões) — gerado pelo Juris Control`, italics: true })] }),
  ];
  decisoes.forEach((d, i) => {
    children.push(new Paragraph({ heading: HeadingLevel.HEADING_1, pageBreakBefore: i > 0, children: [new TextRun({ text: d.numero_formatado || "Decisão do TST", bold: true })] }));
    if (d.tipo) children.push(rotulo("Tipo", d.tipo));
    if (d.orgao_judicante) children.push(rotulo("Órgão julgador", d.orgao_judicante));
    if (d.relator) children.push(rotulo("Relator", tituloCaso(d.relator)));
    if (d.dta_julgamento) children.push(rotulo("Julgamento", dataBr(d.dta_julgamento)));
    if (d.dta_publicacao) children.push(rotulo("Publicação", dataBr(d.dta_publicacao)));
    children.push(rotulo("Referência", referenciaDecisao(d)));
    if (d.ementa) { children.push(new Paragraph({ heading: HeadingLevel.HEADING_2, children: [new TextRun("Ementa")] })); children.push(...paragrafosTexto(d.ementa)); }
    if (d.dispositivo) { children.push(new Paragraph({ heading: HeadingLevel.HEADING_2, children: [new TextRun("Dispositivo")] })); children.push(...paragrafosTexto(d.dispositivo)); }
    const teor = inteiros[d.id];
    if (teor) { children.push(new Paragraph({ heading: HeadingLevel.HEADING_2, children: [new TextRun("Inteiro teor")] })); children.push(...paragrafosTexto(htmlParaTexto(teor))); }
  });
  const doc = new Document({ styles: { default: { document: { run: { font: "Calibri", size: 22 } } } }, sections: [{ children }] });
  const blob = await Packer.toBlob(doc);
  const nome = decisoes.length === 1 ? `TST_${(decisoes[0].numero_formatado || "decisao").replace(/[^\w.-]+/g, "_")}.docx` : `jurisprudencia_tst_${decisoes.length}.docx`;
  baixar(blob, nome);
}

export function gerarPlanilhaDecisoes(decisoes: DecisaoTst[]) {
  const linhas = decisoes.map((d) => ({
    "Número": d.numero_formatado || "", "Tipo": d.tipo || "", "Órgão julgador": d.orgao_judicante || "",
    "Relator": tituloCaso(d.relator), "Julgamento": dataBr(d.dta_julgamento), "Publicação": dataBr(d.dta_publicacao),
    "Ementa": d.ementa || "", "Dispositivo": d.dispositivo || "",
  }));
  const ws = XLSX.utils.json_to_sheet(linhas);
  ws["!cols"] = [{ wch: 36 }, { wch: 14 }, { wch: 22 }, { wch: 30 }, { wch: 12 }, { wch: 12 }, { wch: 90 }, { wch: 60 }];
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, "Jurisprudência TST");
  const buf = XLSX.write(wb, { type: "array", bookType: "xlsx" });
  baixar(new Blob([buf], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" }), `jurisprudencia_tst_${decisoes.length}.xlsx`);
}
