import { useRef, useState } from "react";
import { MainLayout } from "@/components/layout/MainLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
import { Upload, Loader2, Download, Tag as TagIcon, Plus, Check, FilePlus2 } from "lucide-react";
import * as XLSX from "xlsx";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { iniciarAuditoriaLote, finalizarAuditoriaLote } from "@/lib/auditoriaLoteAdminTst";
import {
  useProcessoTagsCatalogo,
  useCriarTag,
  fetchDadoIdsByTag,
  TAG_COLOR_PALETTE,
} from "@/hooks/useProcessoTags";
import { ColorPalettePicker } from "@/components/distribuicao-tst/ColorPalettePicker";
import { ehMarcadorNaoDefinido, ehValorNuloPlanilha } from "@/lib/planilhaTstValores";

type MatchMode = "exact" | "broad";

interface LinhaPlanilha {
  dossie: string;
  processo: string;
  processoDigitos: string;
  /** Demais campos da planilha já mapeados para colunas de dados_benner. */
  campos?: Record<string, any>;
}

interface CandidateRow {
  id: string;
  dossie: string | null;
  processo: string | null;
  updated_at?: string | null;
}

const stripAspa = (v: unknown) => String(v ?? "").trim().replace(/^'/, "").trim();
const soDigitos = (v: unknown) => String(v ?? "").replace(/\D/g, "");

const normHeader = (v: unknown) =>
  String(v ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/gi, " ")
    .trim()
    .toLowerCase();

const txt = (v: unknown) => {
  // "N/D", "#N/A" e células vazias nunca viram valor de campo.
  if (ehValorNuloPlanilha(v)) return null;
  const s = stripAspa(v).replace(/\s+/g, " ").trim();
  return s ? s : null;
};

/** "Reclamada |  Reclamante |" -> "Reclamada, Reclamante" */
const limparRecorrente = (v: unknown) => {
  const s = txt(v);
  if (!s) return null;
  const partes = s
    .split("|")
    .map((p) => p.replace(/\s+/g, " ").trim())
    .filter(Boolean);
  return partes.length ? partes.join(", ") : s;
};

const simNao = (v: unknown) => {
  const s = normHeader(v);
  if (!s) return null;
  if (s.startsWith("sim") || s === "s" || s === "x" || s === "true") return "Sim";
  if (s.startsWith("nao") || s === "n" || s === "false") return "Não";
  return txt(v);
};

const parseDataPlanilha = (val: unknown): string | null => {
  const raw = stripAspa(val);
  if (!raw) return null;
  const t = raw.split(/[\sT]/)[0];
  const m = t.match(/^(\d{1,2})[\/\-.](\d{1,2})[\/\-.](\d{2}|\d{4})$/);
  if (m) {
    const dia = m[1].padStart(2, "0");
    const mes = m[2].padStart(2, "0");
    let ano = m[3];
    if (ano.length === 2) ano = (Number(ano) >= 70 ? 1900 + Number(ano) : 2000 + Number(ano)).toString();
    if (Number(mes) < 1 || Number(mes) > 12 || Number(dia) < 1 || Number(dia) > 31) return null;
    if (Number(ano) < 1900 || Number(ano) > 2100) return null;
    return `${ano}-${mes}-${dia}`;
  }
  const iso = t.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (iso) return t;
  const n = Number(raw);
  if (!isNaN(n) && n > 30000 && n < 100000) {
    const d = new Date(Math.round((n - 25569) * 86400 * 1000));
    if (!isNaN(d.getTime())) {
      return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}-${String(
        d.getUTCDate(),
      ).padStart(2, "0")}`;
    }
  }
  return null;
};

/** Extrai apenas HH:MM (planilha pode trazer "30/12/1899 09:00:00" ou fração de dia). */
const parseHora = (val: unknown): string | null => {
  const raw = stripAspa(val);
  if (!raw) return null;
  const m = raw.match(/(\d{1,2}):(\d{2})/);
  if (m) return `${m[1].padStart(2, "0")}:${m[2]}`;
  const n = Number(raw);
  if (!isNaN(n) && n > 0 && n < 1) {
    const total = Math.round(n * 24 * 60);
    return `${String(Math.floor(total / 60)).padStart(2, "0")}:${String(total % 60).padStart(2, "0")}`;
  }
  return null;
};

/**
 * Mapeia todas as colunas úteis da Base PCA para as colunas de dados_benner.
 * `get(header)` devolve o valor bruto da coluna pelo nome (sem acento/caixa).
 */
function mapearCamposPlanilha(get: (header: string) => unknown): Record<string, any> {
  const materiaFav = txt(get("recorrente pos turma objeto recurso favoravel"));
  const materiaDesfav = txt(get("recorrente pos turma objeto recurso desfavoravel"));
  const relatorFav = txt(get("posicionamento relator objeto recurso favoravel"));
  const relatorDesfav = txt(get("posicionamento relator objeto recurso desfavoravel"));
  const bemAparelhado = txt(get("recorrente recurso bem aparelhado"));
  const malAparelhado = txt(get("recorrente recurso mal aparelhado"));
  const comChance = txt(get("recorrente com chance de exito"));
  const semChance = txt(get("recorrente sem chance de exito"));
  const ganhamos = txt(get("resumo ganhamos"));
  const perdemos = txt(get("resumo perdemos"));
  const dataDist = parseDataPlanilha(get("data da distribuicao no tst stf"));

  const materias = [comChance, semChance, materiaFav, materiaDesfav].filter(Boolean).join("; ") || null;

  const notas = [
    materiaFav && `Pos. Turma favorável: ${materiaFav}`,
    materiaDesfav && `Pos. Turma desfavorável: ${materiaDesfav}`,
    relatorFav && `Pos. Relator favorável: ${relatorFav}`,
    relatorDesfav && `Pos. Relator desfavorável: ${relatorDesfav}`,
    bemAparelhado && `Recurso bem aparelhado: ${bemAparelhado}`,
    malAparelhado && `Recurso mal aparelhado: ${malAparelhado}`,
    comChance && `Com chance de êxito: ${comChance}`,
    semChance && `Sem chance de êxito: ${semChance}`,
  ]
    .filter(Boolean)
    .join("\n") || null;

  const observacoes = [
    ganhamos && `Resumo (ganhamos): ${ganhamos}`,
    perdemos && `Resumo (perdemos): ${perdemos}`,
  ]
    .filter(Boolean)
    .join("\n") || null;

  return {
    centralizador: txt(get("centralizador")),
    comarca: txt(get("comarca")),
    juizo: txt(get("juizo")),
    uf: txt(get("uf")),
    objeto_padrao: txt(get("objeto padrao")),
    assunto: txt(get("assunto")),
    categoria: txt(get("categoria")),
    subcategoria: txt(get("subcategoria")),
    equipe: txt(get("equipe")),
    tribunal: txt(get("tribunal")) || "TST",
    tipo_recurso: txt(get("tipo de recurso")),
    data_distribuicao_planilha: dataDist,
    data_distribuicao: dataDist,
    recorrente: limparRecorrente(get("recorrente")),
    turma: txt(get("turma")),
    relator: txt(get("relator")),
    posicao_turma_favoravel: materiaFav ? true : null,
    posicao_turma_desfavoravel: materiaDesfav ? true : null,
    posicao_relator_favoravel: relatorFav ? true : null,
    posicao_relator_desfavoravel: relatorDesfav ? true : null,
    recurso_bem_aparelhado: bemAparelhado ? true : null,
    recurso_mal_aparelhado: malAparelhado ? true : null,
    chance_exito: comChance ? "Sim" : semChance ? "Não" : null,
    chance_exito_reclamante: comChance ? "Sim" : semChance ? "Não" : null,
    materias_recurso_reclamante: materias,
    aparelhamento_reclamante: bemAparelhado ? "Bem aparelhado" : malAparelhado ? "Mal aparelhado" : null,
    analise_quarteirizado: txt(get("analise do quarteirizado")),
    decisao_quarteirizado: txt(get("retorno esclarecimentos dos quarteirizado")),
    risco_midia: simNao(get("ha risco de midia negativa")),
    midia_negativa: simNao(get("ha risco de midia negativa")),
    provas_digitais: simNao(get("ha discussao sobre provas digitais")),
    tem_data_julgamento: simNao(get("temos data de julgamento")),
    data_julgamento: parseDataPlanilha(get("datajulgamento")),
    horario_julgamento: parseHora(get("horajulgamento")),
    tipo_julgamento: txt(get("julgamento")),
    materia_honra: simNao(get("materia de honra")),
    honra: simNao(get("materia de honra")),
    entrega_memoriais: simNao(get("entrega de memoriais")),
    sustentacao_oral: txt(get("sustentacao oral")),
    resultado_sem_transcendencia: txt(get("resultado sem transcendencia")) ? true : null,
    resultado_nao_conhecido: txt(get("resultado recurso nao conhecido")) ? true : null,
    resultado_conhecido_provido: txt(get("resultado recurso conhecido e provido")) ? true : null,
    resultado_conhecido_nao_provido: txt(get("resultado recurso conhecido e nao provido")) ? true : null,
    resultado_outra: txt(get("resultado outra")),
    ganhamos: ganhamos ? true : null,
    perdemos: perdemos ? true : null,
    processo_baixado: txt(get("processo baixado do tst")),
    notas,
    observacoes,
  };
}


const COORD_TST_PADRAO = "b0f690ad-68da-43d7-af5f-9adafeab3fd5";
const mascararCnj = (d: string) =>
  `${d.slice(0, 7)}-${d.slice(7, 9)}.${d.slice(9, 13)}.${d.slice(13, 14)}.${d.slice(14, 16)}.${d.slice(16, 20)}`;

/** Cria busca DJEN por processo (TST) para cada número que ainda não tem busca. */
async function criarBuscasDjenTst(digitosLista: string[]): Promise<{ criadas: number; jaExistiam: number }> {
  const digitos = Array.from(new Set(digitosLista.filter((d) => d.length === 20)));
  if (digitos.length === 0) return { criadas: 0, jaExistiam: 0 };
  const existentes = new Set<string>();
  let from = 0;
  for (;;) {
    const { data, error } = await supabase
      .from("monitoramentos_djen")
      .select("termo_busca")
      .eq("tipo", "processo")
      .range(from, from + 999);
    if (error) throw error;
    for (const r of (data ?? []) as any[]) existentes.add(soDigitos(r.termo_busca));
    if (!data || data.length < 1000) break;
    from += 1000;
  }
  const novos = digitos.filter((d) => !existentes.has(d));
  const { data: u } = await supabase.auth.getUser();
  for (let i = 0; i < novos.length; i += 200) {
    const rows = novos.slice(i, i + 200).map((d) => ({
      tipo: "processo",
      termo_busca: mascararCnj(d),
      tribunais: ["TST"],
      coordenacao_id: COORD_TST_PADRAO,
      criado_por: u.user?.id ?? null,
      ativo: true,
    }));
    const { error } = await (supabase.from("monitoramentos_djen") as any).insert(rows);
    if (error) throw error;
  }
  return { criadas: novos.length, jaExistiam: digitos.length - novos.length };
}

const SEARCH_CHUNK = 400;
const APPLY_CHUNK = 200;

const buildItemKey = (item: LinhaPlanilha) => {
  const d = item.dossie.trim().toLowerCase();
  const p = item.processo.trim().toLowerCase();
  if (d && p) return `pair:${d}||${p}`;
  if (d) return `d:${d}`;
  if (p) return `p:${p}`;
  return "";
};

const buildRowKeys = (row: CandidateRow) => {
  const d = String(row.dossie || "").trim().toLowerCase();
  const p = String(row.processo || "").trim().toLowerCase();
  const keys: string[] = [];
  if (d && p) keys.push(`pair:${d}||${p}`);
  if (d) keys.push(`d:${d}`);
  if (p) keys.push(`p:${p}`);
  return keys;
};

function findHeaderRow(
  rows: any[][],
): { idx: number; colDossie: number; colProcesso: number; mapa: Record<string, number> } | null {
  for (let i = 0; i < Math.min(rows.length, 20); i++) {
    const r = rows[i] || [];
    let cd = -1;
    let cp = -1;
    const mapa: Record<string, number> = {};
    for (let j = 0; j < r.length; j++) {
      const cell = String(r[j] ?? "").trim().toLowerCase();
      const key = normHeader(r[j]);
      if (key && mapa[key] === undefined) mapa[key] = j;
      if (cd === -1 && key === "dossie") cd = j;
      if (cp === -1 && (key === "processo" || key === "numero do processo")) cp = j;
    }
    if (cd !== -1 && cp !== -1) return { idx: i, colDossie: cd, colProcesso: cp, mapa };
  }
  return null;
}

export default function AdminTstBasePcaDistribuicoes() {
  const fileRef = useRef<HTMLInputElement>(null);
  const [loadingSearch, setLoadingSearch] = useState(false);
  const [applying, setApplying] = useState(false);
  const [progress, setProgress] = useState(0);
  const [progressLabel, setProgressLabel] = useState("");

  const [linhas, setLinhas] = useState<LinhaPlanilha[]>([]);
  const [foundIds, setFoundIds] = useState<string[]>([]);
  const [notFound, setNotFound] = useState<LinhaPlanilha[]>([]);
  const [fileName, setFileName] = useState<string>("");

  const [selectedTagId, setSelectedTagId] = useState<string | null>(null);
  const [novoNome, setNovoNome] = useState("");
  const [novaCor, setNovaCor] = useState<string>(TAG_COLOR_PALETTE[10]);
  const [matchMode, setMatchMode] = useState<MatchMode>("exact");
  const [cadastrando, setCadastrando] = useState(false);
  const [tagCadastroId, setTagCadastroId] = useState<string | null>(null);
  const [ultimoCadastro, setUltimoCadastro] = useState<number>(0);
  const [linhasNd, setLinhasNd] = useState<number>(0);

  const { data: catalogo = [], isLoading: loadingTags } = useProcessoTagsCatalogo();
  const criar = useCriarTag();

  const handleFile = async (file: File) => {
    setLoadingSearch(true);
    setFoundIds([]);
    setNotFound([]);
    setLinhas([]);
    setLinhasNd(0);
    setFileName(file.name);
    setProgress(0);
    setProgressLabel("Lendo planilha...");

    try {
      const buf = await file.arrayBuffer();
      const wb = XLSX.read(new Uint8Array(buf), { type: "array", cellDates: false });
      const ws = wb.Sheets[wb.SheetNames[0]];
      const rows = XLSX.utils.sheet_to_json<any[]>(ws, { header: 1, defval: "", raw: false });

      const header = findHeaderRow(rows);
      if (!header) {
        toast.error("Não foi possível localizar as colunas 'Dossiê' e 'Processo' na planilha.");
        setLoadingSearch(false);
        return;
      }

      const items: LinhaPlanilha[] = [];
      const seen = new Set<string>();
      let comNd = 0;
      for (let i = header.idx + 1; i < rows.length; i++) {
        const r = rows[i] || [];
        const dossie = stripAspa(r[header.colDossie]);
        const processo = stripAspa(r[header.colProcesso]);
        if (!dossie && !processo) continue;
        // "N/D" (não definido) no processo: a linha não entra no banco.
        if (ehMarcadorNaoDefinido(processo)) {
          comNd++;
          continue;
        }
        // "N/D" no dossiê: não há dossiê para essa linha, mas o processo segue.
        const dossieLinha = ehMarcadorNaoDefinido(dossie) ? "" : dossie;
        const key = `${dossieLinha}||${processo}`;
        if (seen.has(key)) continue;
        seen.add(key);
        const get = (h: string) => {
          const col = header.mapa[normHeader(h)];
          return col === undefined ? "" : r[col];
        };
        items.push({
          dossie: dossieLinha,
          processo,
          processoDigitos: soDigitos(processo),
          campos: mapearCamposPlanilha(get),
        });
      }

      setLinhas(items);
      setLinhasNd(comNd);

      if (comNd > 0) {
        toast.warning(`${comNd} linha(s) com "N/D" não entram no banco de dados.`);
      }

      if (items.length === 0) {
        toast.warning("Nenhuma linha válida encontrada na planilha.");
        setLoadingSearch(false);
        return;
      }

      // Search in batches. No modo seguro, quando a planilha tem Dossiê + Processo,
      // o match precisa ser do PAR exato; usar Dossiê OU Processo pode inflar a TAG
      // em bases com dossiês/processos reaproveitados. O modo amplo reproduz o
      // comportamento anterior para auditoria/correção manual.
      const foundSet = new Set<string>();
      const matchedItemKeys = new Set<string>();
      const desiredKeys = new Set(items.map(buildItemKey).filter(Boolean));
      const desiredDossieKeys = new Set(items.map((i) => i.dossie.trim().toLowerCase()).filter(Boolean));
      const desiredProcessoKeys = new Set(items.map((i) => i.processo.trim().toLowerCase()).filter(Boolean));
      const bestByKey = new Map<string, CandidateRow>();

      const dossies = Array.from(new Set(items.map((i) => i.dossie).filter(Boolean)));
      const processos = Array.from(new Set(items.map((i) => i.processo).filter(Boolean)));

      const totalBatches =
        Math.ceil(dossies.length / SEARCH_CHUNK) + Math.ceil(processos.length / SEARCH_CHUNK);
      let done = 0;

      for (let i = 0; i < dossies.length; i += SEARCH_CHUNK) {
        const slice = dossies.slice(i, i + SEARCH_CHUNK);
        const { data, error } = await supabase
          .from("dados_benner")
          .select("id, dossie, processo, updated_at")
          .not("aba_origem", "is", null)
          .in("dossie", slice);
        if (error) throw error;
        for (const row of ((data ?? []) as CandidateRow[])) {
          if (matchMode === "broad") {
            const d = String(row.dossie || "").trim().toLowerCase();
            if (!d || !desiredDossieKeys.has(d)) continue;
            foundSet.add(row.id);
            matchedItemKeys.add(`d:${d}`);
          } else {
            for (const key of buildRowKeys(row)) {
              if (!desiredKeys.has(key)) continue;
              const current = bestByKey.get(key);
              if (!current || String(row.updated_at || "") > String(current.updated_at || "")) {
                bestByKey.set(key, row);
              }
            }
          }
        }
        done++;
        setProgress(Math.round((done / totalBatches) * 100));
        setProgressLabel(
          `Buscando lote ${done}/${totalBatches} — encontrados: ${matchMode === "broad" ? foundSet.size : bestByKey.size}`,
        );
      }

      for (let i = 0; i < processos.length; i += SEARCH_CHUNK) {
        const slice = processos.slice(i, i + SEARCH_CHUNK);
        const { data, error } = await supabase
          .from("dados_benner")
          .select("id, dossie, processo, updated_at")
          .not("aba_origem", "is", null)
          .in("processo", slice);
        if (error) throw error;
        for (const row of ((data ?? []) as CandidateRow[])) {
          if (matchMode === "broad") {
            const p = String(row.processo || "").trim().toLowerCase();
            if (!p || !desiredProcessoKeys.has(p)) continue;
            foundSet.add(row.id);
            matchedItemKeys.add(`p:${p}`);
          } else {
            for (const key of buildRowKeys(row)) {
              if (!desiredKeys.has(key)) continue;
              const current = bestByKey.get(key);
              if (!current || String(row.updated_at || "") > String(current.updated_at || "")) {
                bestByKey.set(key, row);
              }
            }
          }
        }
        done++;
        setProgress(Math.round((done / totalBatches) * 100));
        setProgressLabel(
          `Buscando lote ${done}/${totalBatches} — encontrados: ${matchMode === "broad" ? foundSet.size : bestByKey.size}`,
        );
      }

      if (matchMode === "exact") {
        for (const item of items) {
          const key = buildItemKey(item);
          if (!key) continue;
          const row = bestByKey.get(key);
          if (row?.id) {
            foundSet.add(row.id);
            matchedItemKeys.add(key);
          }
        }
      }

      const naoEncontrados = items.filter(
        (it) => {
          if (matchMode === "broad") {
            const d = it.dossie.trim().toLowerCase();
            const p = it.processo.trim().toLowerCase();
            return !(d && matchedItemKeys.has(`d:${d}`)) && !(p && matchedItemKeys.has(`p:${p}`));
          }
          return !matchedItemKeys.has(buildItemKey(it));
        },
      );

      setFoundIds(Array.from(foundSet));
      setNotFound(naoEncontrados);
      setProgress(100);
      setProgressLabel(
        `Concluído: ${foundSet.size} encontrado(s), ${naoEncontrados.length} não encontrado(s)`,
      );
      toast.success(`${foundSet.size} processo(s) localizados na base`);
    } catch (err: any) {
      console.error(err);
      toast.error("Erro ao processar planilha: " + (err?.message || String(err)));
    } finally {
      setLoadingSearch(false);
    }
  };

  const exportarNaoEncontrados = () => {
    if (notFound.length === 0) return;
    const rows = [["Dossiê", "Processo"], ...notFound.map((n) => [n.dossie, n.processo])];
    const ws = XLSX.utils.aoa_to_sheet(rows);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Nao_Encontrados");
    XLSX.writeFile(wb, `nao_encontrados_${Date.now()}.xlsx`);
  };

  const COLUNAS_MODELO = [
    "Dossiê",
    "Processo",
    "Centralizador",
    "Comarca",
    "Juízo",
    "UF",
    "Objeto Padrão",
    "Assunto",
    "Categoria",
    "Subcategoria",
    "Equipe",
    "Tribunal",
    "Tipo de Recurso",
    "Data da Distribuição no TST STF",
    "Recorrente",
    "Turma",
    "Relator",
    "Recorrente Pos Turma Objeto Recurso Favorável",
    "Recorrente Pos Turma Objeto Recurso Desfavorável",
    "Posicionamento Relator Objeto Recurso Favorável",
    "Posicionamento Relator Objeto Recurso Desfavorável",
    "Recorrente Recurso Bem Aparelhado",
    "Recorrente Recurso Mal Aparelhado",
    "Recorrente com Chance de Êxito",
    "Recorrente sem Chance de Êxito",
    "Resumo Ganhamos",
    "Resumo Perdemos",
    "Análise do Quarteirizado",
    "Retorno Esclarecimentos dos Quarteirizado",
    "Há Risco de Mídia Negativa",
    "Há Discussão sobre Provas Digitais",
    "Temos Data de Julgamento",
    "Datajulgamento",
    "Horajulgamento",
    "Julgamento",
    "Matéria de Honra",
    "Entrega de Memoriais",
    "Sustentação Oral",
    "Resultado sem Transcendência",
    "Resultado Recurso não Conhecido",
    "Resultado Recurso Conhecido e Provido",
    "Resultado Recurso Conhecido e não Provido",
    "Resultado Outra",
    "Processo Baixado do TST",
  ];

  const baixarPlanilhaModelo = () => {
    const exemplo = [
      "0001",
      "0000000-00.0000.5.00.0000",
      "São Paulo",
      "São Paulo",
      "Vara do Trabalho",
      "SP",
      "Indenização",
      "Verbas Rescisórias",
      "Trabalhista",
      "Recurso Ordinário",
      "Equipe A",
      "TST",
      "AgR",
      "01/09/2026",
      "Reclamante | Reclamada",
      "1ª Turma",
      "Min. Relator",
      "Provimento",
      "Improcedência",
      "Provimento",
      "Improcedência",
      "Recurso bem fundamentado",
      "",
      "Sim",
      "",
      "Provimento parcial",
      "Improcedência",
      "",
      "",
      "Não",
      "Não",
      "Sim",
      "15/09/2026",
      "09:00",
      "Presencial",
      "Não",
      "Sim",
      "Sim",
      "",
      "",
      "",
      "",
      "",
      "Sim",
    ];
    const ws = XLSX.utils.aoa_to_sheet([COLUNAS_MODELO, exemplo]);
    ws["!cols"] = COLUNAS_MODELO.map(() => ({ wch: 22 }));
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Base PCA");
    XLSX.writeFile(wb, "modelo_base_pca_distribuicoes.xlsx");
  };

  const aplicarTag = async (tagId: string, replaceExisting = false) => {
    if (foundIds.length === 0) {
      toast.info("Nenhum processo encontrado para aplicar a TAG");
      return;
    }
    setApplying(true);
    setProgress(0);
    setProgressLabel("Aplicando TAG...");
    const tagNome = catalogo.find((t: any) => t.id === tagId)?.nome || tagId;
    const auditId = await iniciarAuditoriaLote({
      tipo: "base_pca_distribuicoes",
      arquivoNome: fileName || undefined,
      detalhes: {
        tag_id: tagId,
        tag_nome: tagNome,
        substituir_existentes: replaceExisting,
        modo_correspondencia: matchMode,
        linhas_planilha: linhas.length,
        linhas_com_nd: linhasNd,
        nao_encontrados: notFound.length,
      },
    });
    try {
      const { data: userData } = await supabase.auth.getUser();
      const uid = userData.user?.id;
      if (replaceExisting) {
        setProgressLabel("Limpando vínculos anteriores da TAG...");
        const currentIds = await fetchDadoIdsByTag(tagId);
        for (let i = 0; i < currentIds.length; i += APPLY_CHUNK) {
          const slice = currentIds.slice(i, i + APPLY_CHUNK);
          const { error: deleteError } = await supabase
            .from("dados_benner_processo_tags" as any)
            .delete()
            .eq("tag_id", tagId)
            .in("dado_benner_id", slice);
          if (deleteError) throw deleteError;
        }
      }
      const total = Math.ceil(foundIds.length / APPLY_CHUNK);
      for (let i = 0; i < foundIds.length; i += APPLY_CHUNK) {
        const slice = foundIds.slice(i, i + APPLY_CHUNK);
        const rows = slice.map((dado_benner_id) => ({
          dado_benner_id,
          tag_id: tagId,
          created_by: uid,
        }));
        const { error } = await supabase
          .from("dados_benner_processo_tags" as any)
          .upsert(rows as any, { onConflict: "dado_benner_id,tag_id", ignoreDuplicates: true });
        if (error) throw error;
        const lote = Math.floor(i / APPLY_CHUNK) + 1;
        setProgress(Math.round((lote / total) * 100));
        setProgressLabel(`Aplicando lote ${lote}/${total}`);
      }
      toast.success(
        replaceExisting
          ? `TAG substituída por ${foundIds.length} processo(s)`
          : `TAG aplicada a ${foundIds.length} processo(s)`,
      );
      setProgressLabel(
        replaceExisting
          ? `TAG substituída por ${foundIds.length} processo(s)`
          : `TAG aplicada a ${foundIds.length} processo(s)`,
      );
      await finalizarAuditoriaLote(auditId, {
        status: "concluida",
        totalLinhas: linhas.length,
        atualizados: foundIds.length,
        ignorados: notFound.length,
        resumo: `TAG "${tagNome}" ${replaceExisting ? "substituída por" : "aplicada a"} ${foundIds.length} processo(s)`,
        itens: [
          ...foundIds.map((id) => ({
            acao: "atualizado",
            detalhe: `TAG "${tagNome}" aplicada`,
            campos: { dados_benner_id: id },
          })),
          ...notFound.map((l) => ({
            processo: l.processo || null,
            dossie: l.dossie || null,
            acao: "ignorado",
            detalhe: "Não encontrado na base",
          })),
        ],
      });
    } catch (err: any) {
      toast.error("Erro ao aplicar TAG: " + (err?.message || ""));
      await finalizarAuditoriaLote(auditId, { status: "erro", erro: err?.message || String(err) });
    } finally {
      setApplying(false);
    }
  };

  const handleCriarEAplicar = async () => {
    const nome = novoNome.trim();
    if (!nome) return;
    try {
      const tag = await criar.mutateAsync({ nome, cor: novaCor });
      setNovoNome("");
      if (tag?.id) {
        setSelectedTagId(tag.id);
        await aplicarTag(tag.id);
      }
    } catch {
      /* toast handled in hook */
    }
  };

  /**
   * Blindagem contra duplicidade: antes de cadastrar, confere na base inteira
   * (inclusive fichas sem aba de origem e com qualquer formatação do número)
   * quais números de processo já existem. A comparação é feita SEMPRE por
   * dígitos, via RPC, para não depender da máscara gravada no banco.
   */
  const carregarProcessosExistentes = async (alvo: LinhaPlanilha[]) => {
    const digitos = Array.from(
      new Set(alvo.map((it) => it.processoDigitos).filter((d) => d && d.length >= 20)),
    );
    const porDigitos = new Map<string, Set<string>>();
    for (let i = 0; i < digitos.length; i += SEARCH_CHUNK) {
      const { data, error } = await supabase.rpc("dados_benner_processos_existentes" as any, {
        _digitos: digitos.slice(i, i + SEARCH_CHUNK),
      });
      if (error) throw error;
      for (const row of ((data ?? []) as any[])) {
        const d = String(row.digitos || "");
        if (!d) continue;
        if (!porDigitos.has(d)) porDigitos.set(d, new Set<string>());
        porDigitos.get(d)!.add(String(row.dossie || "").trim().toLowerCase());
      }
      const { data: arq, error: errArq } = await supabase.rpc("dados_benner_arquivados_existentes" as any, {
        _digitos: digitos.slice(i, i + SEARCH_CHUNK),
      });
      if (errArq) throw errArq;
      for (const row of ((arq ?? []) as any[])) {
        const d = String(row.digitos || "");
        if (!d) continue;
        if (!porDigitos.has(d)) porDigitos.set(d, new Set<string>());
        porDigitos.get(d)!.add("__arquivado__");
      }
    }
    return porDigitos;
  };

  const gerarBuscasDaPlanilha = async () => {
    try {
      const r = await criarBuscasDjenTst(linhas.map((l) => l.processoDigitos));
      toast.success(`Buscas DJEN no TST: ${r.criadas} criada(s), ${r.jaExistiam} já existiam`);
      return r;
    } catch (err: any) {
      toast.error("Erro ao criar buscas DJEN: " + (err?.message || String(err)));
      return { criadas: 0, jaExistiam: 0 };
    }
  };

  const [criandoBuscas, setCriandoBuscas] = useState(false);

  const cadastrarNaoEncontrados = async () => {
    const alvo = notFound.filter((n) => n.processo.trim().length > 0);
    if (alvo.length === 0) {
      toast.info("Não há processos não encontrados com número informado.");
      return;
    }
    if (!tagCadastroId) {
      toast.info("Selecione a TAG que será aplicada aos processos cadastrados.");
      return;
    }
    const tagNome = catalogo.find((t: any) => t.id === tagCadastroId)?.nome || tagCadastroId;
    const ok = window.confirm(
      `Cadastrar ${alvo.length} processo(s) na Distribuição TST aplicando a TAG "${tagNome}"?`,
    );
    if (!ok) return;

    setCadastrando(true);
    setProgress(0);
    setProgressLabel("Cadastrando processos não encontrados...");
    const auditId = await iniciarAuditoriaLote({
      tipo: "base_pca_cadastro_novos",
      arquivoNome: fileName || undefined,
      detalhes: {
        tag_id: tagCadastroId,
        tag_nome: tagNome,
        modo_correspondencia: matchMode,
        linhas_planilha: linhas.length,
        linhas_com_nd: linhasNd,
        a_cadastrar: alvo.length,
      },
    });

    try {
      const { data: userData } = await supabase.auth.getUser();
      const uid = userData.user?.id;
      let coordenacaoId: string | null = null;
      if (uid) {
        const { data: prof } = await supabase
          .from("profiles")
          .select("coordenacao_id")
          .eq("id", uid)
          .maybeSingle();
        coordenacaoId = (prof as any)?.coordenacao_id ?? null;
      }

      const novosIds: string[] = [];
      const itensAudit: any[] = [];

      // Nunca cadastrar processo que já existe na base (mesmo com máscara ou
      // dossiê diferentes) nem repetir a mesma linha da planilha.
      setProgressLabel("Conferindo duplicidades na base...");
      const existentes = await carregarProcessosExistentes(alvo);
      const vistosNaPlanilha = new Set<string>();
      const aCadastrar: LinhaPlanilha[] = [];
      const duplicados: LinhaPlanilha[] = [];
      const motivos = new Map<LinhaPlanilha, string>();
      for (const it of alvo) {
        const dig = it.processoDigitos || "";
        if (dig.length !== 20) {
          duplicados.push(it);
          motivos.set(it, "Número de processo incompleto — não cadastrado");
          continue;
        }
        if (existentes.has(dig)) {
          duplicados.push(it);
          motivos.set(
            it,
            existentes.get(dig)!.has("__arquivado__")
              ? "Já existe como arquivado — nenhum processo duplicado foi criado"
              : "Já existe na base — nenhum processo duplicado foi criado",
          );
          continue;
        }
        if (vistosNaPlanilha.has(dig)) {
          duplicados.push(it);
          motivos.set(it, "Processo repetido na planilha — cadastrado só uma vez");
          continue;
        }
        vistosNaPlanilha.add(dig);
        aCadastrar.push(it);
      }
      for (const it of duplicados) {
        itensAudit.push({
          processo: it.processo || null,
          dossie: it.dossie || null,
          acao: "ignorado",
          detalhe: motivos.get(it) || "Já existe na base",
        });
      }
      if (aCadastrar.length === 0) {
        setProgress(100);
        setProgressLabel(`Nada a cadastrar: ${duplicados.length} processo(s) já existem na base`);
        toast.info(`Nenhum cadastro feito — ${duplicados.length} processo(s) já existem na base.`);
        setNotFound((prev) => prev.filter((n) => !n.processo.trim()));
        await gerarBuscasDaPlanilha();
        await finalizarAuditoriaLote(auditId, {
          status: "concluida",
          totalLinhas: linhas.length,
          criados: 0,
          ignorados: duplicados.length,
          resumo: `Nenhum processo cadastrado: ${duplicados.length} já existiam na base`,
          itens: itensAudit,
        });
        setCadastrando(false);
        return;
      }

      const total = Math.ceil(aCadastrar.length / APPLY_CHUNK);

      for (let i = 0; i < aCadastrar.length; i += APPLY_CHUNK) {
        const sliceBruto = aCadastrar.slice(i, i + APPLY_CHUNK);
        // Reconfere logo antes de gravar (outra importação pode ter cadastrado nesse meio tempo)
        const recheck = await carregarProcessosExistentes(sliceBruto);
        const slice = sliceBruto.filter((it) => {
          if (!recheck.has(it.processoDigitos)) return true;
          itensAudit.push({
            processo: it.processo || null,
            dossie: it.dossie || null,
            acao: "ignorado",
            detalhe: "Cadastrado por outra importação durante este lote — não duplicado",
          });
          return false;
        });
        if (slice.length === 0) continue;
        const payload = slice.map((it) => {
          const campos = { ...(it.campos || {}) };
          // Remove chaves nulas para não sobrescrever defaults do banco
          for (const k of Object.keys(campos)) {
            if (campos[k] === null || campos[k] === undefined || campos[k] === "") delete campos[k];
          }
          return {
            ...campos,
            processo: it.processo,
            dossie: it.dossie || null,
            aba_origem: "Base PCA",
            tribunal: campos.tribunal || "TST",
            coordenacao_id: coordenacaoId,
          };
        });
        const { data, error } = await (supabase.from("dados_benner") as any)
          .insert(payload)
          .select("id, processo, dossie, turma, relator, data_distribuicao_planilha");
        if (error) throw error;
        for (const row of (data ?? []) as any[]) {
          novosIds.push(row.id);
          itensAudit.push({
            processo: row.processo || null,
            dossie: row.dossie || null,
            acao: "criado",
            detalhe: `Cadastrado pela Base PCA com TAG "${tagNome}"`,
            campos: {
              turma: row.turma || null,
              relator: row.relator || null,
              data_distribuicao_planilha: row.data_distribuicao_planilha || null,
            },
          });
        }
        const lote = Math.floor(i / APPLY_CHUNK) + 1;
        setProgress(Math.round((lote / total) * 80));
        setProgressLabel(`Cadastrando lote ${lote}/${total} — criados: ${novosIds.length}`);
      }

      setProgressLabel(`Aplicando TAG "${tagNome}" aos ${novosIds.length} novos processos...`);
      for (let i = 0; i < novosIds.length; i += APPLY_CHUNK) {
        const slice = novosIds.slice(i, i + APPLY_CHUNK);
        const rows = slice.map((dado_benner_id) => ({
          dado_benner_id,
          tag_id: tagCadastroId,
          created_by: uid,
        }));
        const { error } = await supabase
          .from("dados_benner_processo_tags" as any)
          .upsert(rows as any, { onConflict: "dado_benner_id,tag_id", ignoreDuplicates: true });
        if (error) throw error;
      }

      setProgressLabel("Criando buscas DJEN por processo no TST...");
      const buscas = await gerarBuscasDaPlanilha();
      itensAudit.push({ acao: "buscas_djen", detalhe: `${buscas.criadas} busca(s) DJEN por processo criadas no TST; ${buscas.jaExistiam} já existiam` });
      setFoundIds((prev) => Array.from(new Set([...prev, ...novosIds])));
      setNotFound((prev) => prev.filter((n) => !n.processo.trim()));
      setUltimoCadastro(novosIds.length);
      setProgress(100);
      const sufixoDup = duplicados.length > 0 ? ` — ${duplicados.length} já existiam na base (não duplicados)` : "";
      setProgressLabel(`${novosIds.length} processo(s) cadastrado(s) com a TAG "${tagNome}"${sufixoDup}`);
      toast.success(`${novosIds.length} processo(s) cadastrado(s) e marcado(s) com "${tagNome}"${sufixoDup}`);

      await finalizarAuditoriaLote(auditId, {
        status: "concluida",
        totalLinhas: linhas.length,
        criados: novosIds.length,
        ignorados: duplicados.length,
        resumo: `${novosIds.length} processo(s) cadastrado(s) pela Base PCA com TAG "${tagNome}"${sufixoDup}`,
        itens: itensAudit,
      });
    } catch (err: any) {
      console.error(err);
      toast.error("Erro ao cadastrar processos: " + (err?.message || String(err)));
      await finalizarAuditoriaLote(auditId, { status: "erro", erro: err?.message || String(err) });
    } finally {
      setCadastrando(false);
    }
  };

  const busy = loadingSearch || applying || cadastrando;

  return (
    <MainLayout
      title="Base PCA - TST - Distribuições"
      subtitle="Upload de planilha, busca por Dossiê/Processo na base e aplicação de TAG em lote."
    >
      <div className="p-4 lg:p-6 space-y-6">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">1. Upload da planilha</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center gap-3">
              <input
                ref={fileRef}
                type="file"
                accept=".xlsx,.xls"
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) handleFile(f);
                  if (fileRef.current) fileRef.current.value = "";
                }}
              />
              <Button onClick={() => fileRef.current?.click()} disabled={busy}>
                {loadingSearch ? (
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                ) : (
                  <Upload className="w-4 h-4 mr-2" />
                )}
                Escolher planilha (.xlsx)
              </Button>
              <Button variant="outline" onClick={baixarPlanilhaModelo}>
                <Download className="w-4 h-4 mr-2" />
                Baixar planilha modelo
              </Button>
              {fileName && <span className="text-xs text-muted-foreground">{fileName}</span>}
            </div>

            <div className="flex flex-col gap-2 rounded border p-3 text-xs sm:flex-row sm:items-center sm:justify-between">
              <div>
                <div className="font-semibold">Modo de busca</div>
                <div className="text-muted-foreground">
                  Par exato evita inflar TAGs; busca ampla reproduz a regra antiga por Dossiê OU Processo.
                </div>
              </div>
              <div className="flex rounded border p-1">
                <Button
                  type="button"
                  size="sm"
                  variant={matchMode === "exact" ? "default" : "ghost"}
                  className="h-7 text-xs"
                  disabled={busy}
                  onClick={() => setMatchMode("exact")}
                >
                  Par exato
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant={matchMode === "broad" ? "default" : "ghost"}
                  className="h-7 text-xs"
                  disabled={busy}
                  onClick={() => setMatchMode("broad")}
                >
                  Dossiê OU Processo
                </Button>
              </div>
            </div>

            {(busy || progress > 0) && (
              <div className="space-y-1">
                <Progress value={progress} />
                <p className="text-xs text-muted-foreground">{progressLabel}</p>
              </div>
            )}

            {linhas.length > 0 && !loadingSearch && (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2">
                <Stat label="Total lido" value={linhas.length} />
                <Stat
                  label={matchMode === "exact" ? "Encontrados por par exato" : "Encontrados por busca ampla"}
                  value={foundIds.length}
                  tone="emerald"
                />
                <Stat label="Não encontrados" value={notFound.length} tone="rose" />
                <div className="flex items-end">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={exportarNaoEncontrados}
                    disabled={notFound.length === 0}
                  >
                    <Download className="w-4 h-4 mr-2" />
                    Exportar não encontrados
                  </Button>
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <TagIcon className="w-4 h-4" /> 2. Selecionar TAG a aplicar aos{" "}
              {foundIds.length} encontrado(s)
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="max-h-72 overflow-y-auto border rounded p-2 space-y-1">
              {loadingTags && <Loader2 className="w-4 h-4 animate-spin" />}
              {!loadingTags && catalogo.length === 0 && (
                <p className="text-xs text-muted-foreground py-2 px-1">
                  Nenhuma TAG criada ainda. Crie a primeira abaixo.
                </p>
              )}
              {catalogo.map((t) => {
                const active = selectedTagId === t.id;
                return (
                  <div
                    key={t.id}
                    className={`flex items-center gap-2 text-sm px-2 py-1.5 rounded hover:bg-muted/50 ${
                      active ? "bg-muted/60" : ""
                    }`}
                  >
                    <span
                      className="inline-block w-3 h-3 rounded-full border border-border flex-shrink-0"
                      style={{ backgroundColor: t.cor }}
                    />
                    <span className="flex-1 truncate">{t.nome}</span>
                    <Button
                      size="sm"
                      variant={active ? "default" : "outline"}
                      className="h-7 px-2 text-xs"
                      disabled={busy || foundIds.length === 0}
                      onClick={() => {
                        setSelectedTagId(t.id);
                        aplicarTag(t.id);
                      }}
                    >
                      {applying && selectedTagId === t.id ? (
                        <Loader2 className="w-3 h-3 mr-1 animate-spin" />
                      ) : (
                        <Check className="w-3 h-3 mr-1" />
                      )}
                      Aplicar
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      className="h-7 px-2 text-xs"
                      disabled={busy || foundIds.length === 0}
                      onClick={() => {
                        const ok = window.confirm(
                          `Substituir esta TAG pelos ${foundIds.length} processos encontrados agora? Os vínculos anteriores desta TAG na Distribuição TST serão removidos.`,
                        );
                        if (!ok) return;
                        setSelectedTagId(t.id);
                        aplicarTag(t.id, true);
                      }}
                    >
                      Substituir
                    </Button>
                  </div>
                );
              })}
            </div>

            <div className="border-t pt-3 space-y-2">
              <div className="text-xs font-semibold">Criar nova TAG e aplicar</div>
              <div className="flex items-center gap-2">
                <span
                  className="inline-block w-4 h-4 rounded-full border border-border flex-shrink-0"
                  style={{ backgroundColor: novaCor }}
                />
                <Input
                  value={novoNome}
                  onChange={(e) => setNovoNome(e.target.value)}
                  placeholder="Nome da nova TAG..."
                  className="h-8 text-sm"
                  disabled={busy}
                />
                <Button
                  size="sm"
                  onClick={handleCriarEAplicar}
                  disabled={!novoNome.trim() || busy || foundIds.length === 0 || criar.isPending}
                >
                  {criar.isPending ? (
                    <Loader2 className="w-3 h-3 mr-1 animate-spin" />
                  ) : (
                    <Plus className="w-3 h-3 mr-1" />
                  )}
                  Criar e aplicar
                </Button>
              </div>
              <ColorPalettePicker value={novaCor} onChange={setNovaCor} />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <FilePlus2 className="w-4 h-4" /> 3. Cadastrar os não encontrados aplicando TAG
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <p className="text-xs text-muted-foreground">
              Cria na Distribuição TST os processos da planilha que não existem na base
              (Processo + Dossiê, aba de origem "Base PCA", tribunal TST e coordenação do usuário
              logado) e já aplica a TAG escolhida. Linhas sem número de processo são ignoradas e
              linhas com "N/D" no processo não entram no banco de dados.
            </p>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              <Stat
                label="A cadastrar (não encontrados com processo)"
                value={notFound.filter((n) => n.processo.trim()).length}
                tone="rose"
              />
              <Stat label="Cadastrados nesta sessão" value={ultimoCadastro} tone="emerald" />
            </div>

            <div className="max-h-56 overflow-y-auto border rounded p-2 space-y-1">
              {catalogo.map((t) => {
                const active = tagCadastroId === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    disabled={busy}
                    onClick={() => setTagCadastroId(t.id)}
                    className={`w-full flex items-center gap-2 text-sm px-2 py-1.5 rounded text-left hover:bg-muted/50 ${
                      active ? "bg-muted/60 ring-1 ring-primary/40" : ""
                    }`}
                  >
                    <span
                      className="inline-block w-3 h-3 rounded-full border border-border flex-shrink-0"
                      style={{ backgroundColor: t.cor }}
                    />
                    <span className="flex-1 truncate">{t.nome}</span>
                    {active && <Check className="w-3 h-3 text-primary" />}
                  </button>
                );
              })}
              {!loadingTags && catalogo.length === 0 && (
                <p className="text-xs text-muted-foreground py-2 px-1">
                  Crie uma TAG na seção anterior para usar aqui.
                </p>
              )}
            </div>

            <Button
              onClick={cadastrarNaoEncontrados}
              disabled={
                busy || !tagCadastroId || notFound.filter((n) => n.processo.trim()).length === 0
              }
            >
              {cadastrando ? (
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
              ) : (
                <FilePlus2 className="w-4 h-4 mr-2" />
              )}
              Cadastrar não encontrados e aplicar TAG
            </Button>
            <Button
              variant="outline"
              className="ml-2"
              disabled={busy || criandoBuscas || linhas.length === 0}
              onClick={async () => {
                setCriandoBuscas(true);
                await gerarBuscasDaPlanilha();
                setCriandoBuscas(false);
              }}
            >
              {criandoBuscas && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
              Criar buscas DJEN no TST (processos da planilha sem busca)
            </Button>
            <p className="text-xs text-muted-foreground mt-2">
              Os processos cadastrados também entram em Processos e Casos, e cada número da planilha que ainda não tem
              busca DJEN por processo ganha uma busca no TST.
            </p>
          </CardContent>
        </Card>
      </div>
    </MainLayout>
  );
}

function Stat({
  label,
  value,
  tone,
}: {
  label: string;
  value: number;
  tone?: "emerald" | "rose";
}) {
  const color =
    tone === "emerald"
      ? "text-emerald-600 dark:text-emerald-400"
      : tone === "rose"
        ? "text-rose-600 dark:text-rose-400"
        : "text-foreground";
  return (
    <div className="border rounded p-3">
      <div className="text-xs text-muted-foreground">{label}</div>
      <div className={`text-2xl font-semibold ${color}`}>{value}</div>
    </div>
  );
}