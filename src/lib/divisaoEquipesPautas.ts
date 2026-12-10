// Mesma regra da função SQL equipe_da_pauta: decide a planilha de cada pauta vinda do DJEN.
import type { ModeloEquipe } from "@/lib/planilhaPautas";

export const TRTS_SUDESTE = [1, 2, 3, 15, 17];
export const ASSUNTOS_EQUIPE: { equipe: ModeloEquipe; termos: string[]; rotulos: string[] }[] = [
  { equipe: "tatiana", termos: ["TERCEIROS", "COLIGADAS", "ACORDO"], rotulos: ["Terceiros", "Coligadas", "Acordos"] },
  { equipe: "priscila", termos: ["CORPORATIV", "COMPLEMENTA", "APOSENTADORIA"], rotulos: ["Corporativos", "Complementação de Aposentadoria"] },
];
export const PESSOAS_EQUIPE: Record<Exclude<ModeloEquipe, "geral">, string> = {
  tatiana: "Anna, Tatiana, Daniela e Lienne",
  priscila: "Renata, Taís, Priscila e Paula",
};

const norm = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toUpperCase();

export function equipeDaPauta(equipe: string | null | undefined, numero: string | null | undefined): ModeloEquipe {
  const e = norm(equipe || "");
  for (const a of ASSUNTOS_EQUIPE) if (a.termos.some((t) => e.includes(t))) return a.equipe;
  const d = (numero || "").replace(/\D/g, "");
  if (d.length === 20) return TRTS_SUDESTE.includes(Number(d.slice(14, 16))) ? "tatiana" : "priscila";
  if (e.includes("NOROESTE")) return "priscila";
  return "tatiana";
}
