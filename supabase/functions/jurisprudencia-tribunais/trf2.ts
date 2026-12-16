import { buscarInteiroTeorEproc, EprocConfig, mapearPesquisaEproc, montarParametrosEproc, pesquisarEproc, textoInteiroTeorEproc } from "./eproc.ts";
import type { DecisaoTribunal, FiltrosTribunal } from "./tipos.ts";

export const TRF2_BASE = "https://eproc.jfes.jus.br/eproc/";
export const TRF2_FONTE = "TRF2 — Jurisprudência eproc";
export const BASES_TRF2 = { acordaos: "Acórdãos", decisoes: "Decisões monocráticas" } as const;
export const TRF2_CONFIG: EprocConfig = {
  tribunal: "TRF2", baseUrl: TRF2_BASE, fonte: TRF2_FONTE, origem: "1",
  bases: BASES_TRF2, tipoDocumentos: { acordaos: "1", decisoes: "2" },
};

export const montarParametrosTrf2 = (f: FiltrosTribunal) => montarParametrosEproc(TRF2_CONFIG, f);
export const mapearPesquisaTrf2 = (html: string, f: FiltrosTribunal) => mapearPesquisaEproc(TRF2_CONFIG, html, f);
export const pesquisarTrf2 = (f: FiltrosTribunal) => pesquisarEproc(TRF2_CONFIG, f);
export const buscarInteiroTeorTrf2 = (id: string, anterior?: DecisaoTribunal) => buscarInteiroTeorEproc(TRF2_CONFIG, id, anterior);
export const textoInteiroTeorTrf2 = textoInteiroTeorEproc;
