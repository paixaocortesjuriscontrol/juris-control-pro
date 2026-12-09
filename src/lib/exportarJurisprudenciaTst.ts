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

export interface ParecerIaTst {
  markdown?: string; removidos?: number;
  resumo: string; tese: string[];
  precedentes: { id: string; numero: string; orgao: string; relator: string; julgamento: string; resultado: string; tese: string }[];
  citados_nos_votos: { referencia: string; observacao: string }[];
  pendencias: string[]; divergencias: string[]; ressalvas: string[];
}

/** Markdown da resposta em texto simples (sem links internos #tst-). */
export function markdownParaTexto(md: string): string {
  return md.replace(/\[([^\]]*)\]\(#tst-[^)]*\)/g, "$1").replace(/\[([^\]]*)\]\(([^)]*)\)/g, "$1 ($2)")
    .replace(/^#{1,6}\s*/gm, "").replace(/\*\*([^*]+)\*\*/g, "$1").replace(/(^|\s)\*([^*]+)\*/g, "$1$2");
}

export function parecerIaTexto(pergunta: string, r: ParecerIaTst): string {
  if (r.markdown) return `Pergunta: ${pergunta}\n\n${markdownParaTexto(r.markdown)}`;
  const sec = (t: string, l: string[]) => (l.length ? `\n${t}\n${l.map((x) => "• " + x).join("\n")}\n` : "");
  return [`Pergunta: ${pergunta}`, "", r.resumo,
    sec("Tese", r.tese),
    sec("Precedentes", r.precedentes.map((p) => `${p.numero}, ${p.orgao}, Rel. ${tituloCaso(p.relator)}, julgado em ${p.julgamento}. ${p.resultado}. ${p.tese}`)),
    sec("Citados nos votos", r.citados_nos_votos.map((c) => `${c.referencia}: ${c.observacao}`)),
    sec("Pendências", r.pendencias), sec("Divergências", r.divergencias), sec("Ressalvas", r.ressalvas)].join("\n");
}

export async function gerarWordParecerIa(pergunta: string, r: ParecerIaTst) {
  const h = (t: string) => new Paragraph({ heading: HeadingLevel.HEADING_2, children: [new TextRun(t)] });
  const lista = (l: string[]) => l.map((x) => new Paragraph({ bullet: { level: 0 }, spacing: { after: 80 }, children: [new TextRun(x)] }));
  const children: Paragraph[] = [
    new Paragraph({ heading: HeadingLevel.TITLE, children: [new TextRun({ text: "Pesquisa de jurisprudência do TST (IA)", bold: true })] }),
    rotulo("Pergunta", pergunta), ...(r.markdown ? [] : paragrafosTexto(r.resumo)),
  ];
  if (r.markdown) {
    const runs = (t: string) => t.replace(/\[([^\]]*)\]\(#tst-[^)]*\)/g, "$1").split(/(\*\*[^*]+\*\*)/).filter(Boolean)
      .map((x) => x.startsWith("**") ? new TextRun({ text: x.slice(2, -2), bold: true }) : new TextRun(x));
    for (const linha of r.markdown.split("\n")) {
      const l = linha.trim();
      if (!l) continue;
      const tit = l.match(/^#{1,6}\s+(.*)/);
      const item = l.match(/^(?:[-*]|\d+\.)\s+(.*)/);
      if (tit) children.push(h(tit[1].replace(/\*\*/g, "")));
      else if (item) children.push(new Paragraph({ bullet: { level: 0 }, spacing: { after: 80 }, children: runs(item[1]) }));
      else children.push(new Paragraph({ spacing: { after: 120 }, children: runs(l) }));
    }
  }
  if (r.tese.length) children.push(h("Tese"), ...lista(r.tese));
  if (r.precedentes.length) children.push(h("Precedentes"), ...lista(r.precedentes.map((p) => `${p.numero}, ${p.orgao}, Rel. ${tituloCaso(p.relator)}, julgado em ${p.julgamento}. ${p.resultado}. ${p.tese}`)));
  if (r.citados_nos_votos.length) children.push(h("Citados nos votos"), ...lista(r.citados_nos_votos.map((c) => `${c.referencia}: ${c.observacao}`)));
  if (r.pendencias.length) children.push(h("Pendências"), ...lista(r.pendencias));
  if (r.divergencias.length) children.push(h("Divergências"), ...lista(r.divergencias));
  if (r.ressalvas.length) children.push(h("Ressalvas"), ...lista(r.ressalvas));
  const doc = new Document({ styles: { default: { document: { run: { font: "Calibri", size: 22 } } } }, sections: [{ children }] });
  baixar(await Packer.toBlob(doc), "pesquisa_ia_tst.docx");
}
