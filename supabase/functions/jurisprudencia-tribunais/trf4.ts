import { buscarInteiroTeorEproc, EprocConfig, mapearPesquisaEproc, montarParametrosEproc, pesquisarEproc, textoInteiroTeorEproc } from "./eproc.ts";
import type { DecisaoTribunal, FiltrosTribunal } from "./tipos.ts";

export const TRF4_BASE = "https://jurisprudencia.trf4.jus.br/eproc2trf4/";
export const TRF4_FONTE = "TRF4 — Jurisprudência eproc";
export const BASES_TRF4 = { acordaos: "Acórdãos", decisoes: "Decisões monocráticas" } as const;
export const TRF4_CONFIG: EprocConfig = {
  tribunal: "TRF4", baseUrl: TRF4_BASE, fonte: TRF4_FONTE, origem: "1",
  bases: BASES_TRF4, tipoDocumentos: { acordaos: "1", decisoes: "2" },
};

export const montarParametrosTrf4 = (f: FiltrosTribunal) => montarParametrosEproc(TRF4_CONFIG, f);
export const mapearPesquisaTrf4 = (html: string, f: FiltrosTribunal) => mapearPesquisaEproc(TRF4_CONFIG, html, f);
export const pesquisarTrf4 = (f: FiltrosTribunal) => pesquisarEproc(TRF4_CONFIG, f);
export const buscarInteiroTeorTrf4 = (id: string, anterior?: DecisaoTribunal) => buscarInteiroTeorEproc(TRF4_CONFIG, id, anterior);
export const textoInteiroTeorTrf4 = textoInteiroTeorEproc;
