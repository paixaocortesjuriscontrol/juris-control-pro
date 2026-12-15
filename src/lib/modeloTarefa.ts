export interface ModeloDoItem {
  nome: string;
  cor?: string | null;
}

export interface ModeloCatalogoLinha {
  id?: string | null;
  nome?: string | null;
  tipo?: string | null;
  coordenacao_id?: string | null;
  padroes?: { cor?: string | null } | null;
  ativo?: boolean | null;
}

export type CatalogoModelosPorChave = ReadonlyMap<string, ModeloDoItem | null>;

export const normalizarTituloModelo = (valor?: string | null) =>
  (valor || "")
    .trim()
    .toUpperCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/\s+/g, " ");

/** Branco é o padrão antigo dos modelos e equivale a não ter faixa colorida. */
export function corDefinidaModelo(cor?: string | null): string | null {
  const valor = (cor || "").trim();
  if (!valor || /^#?f{3}(f{3})?$/i.test(valor)) return null;
  return valor;
}

export function tipoModeloDoRegistro(tipo?: string | null): string {
  const valor = normalizarTituloModelo(tipo);
  if (valor === "AUDIENCIA") return "audiencia";
  if (valor === "EVENTO") return "evento";
  if (valor === "ATA") return "ata";
  if (valor === "PRAZO" || valor === "PRAZO PARCELA") return "prazo";
  return "tarefa";
}

function chaveModelo(tipo: string | null | undefined, coordenacaoId: string | null | undefined, titulo: string | null | undefined) {
  return `${tipoModeloDoRegistro(tipo)}|${coordenacaoId || ""}|${normalizarTituloModelo(titulo)}`;
}

/**
 * Indexa somente modelos ativos. Se houver mais de um modelo ativo com a mesma
 * identidade, não escolhe uma cor arbitrária: a chave ambígua fica sem modelo.
 */
export function montarCatalogoModelos(linhas: ModeloCatalogoLinha[]): Map<string, ModeloDoItem | null> {
  const catalogo = new Map<string, ModeloDoItem | null>();
  for (const linha of linhas) {
    if (linha.ativo === false) continue;
    const chave = chaveModelo(linha.tipo, linha.coordenacao_id, linha.nome);
    if (catalogo.has(chave)) {
      catalogo.set(chave, null);
      continue;
    }
    catalogo.set(chave, {
      nome: (linha.nome || "").trim(),
      cor: corDefinidaModelo(linha.padroes?.cor),
    });
  }
  return catalogo;
}

/** Busca o modelo apenas para itens que ainda não possuem modelo_tarefa_id. */
export function modeloSemVinculo(
  registro: { titulo?: string | null; coordenacao_id?: string | null; modelo_tarefa_id?: string | null },
  catalogo: CatalogoModelosPorChave,
  tipo: string,
): ModeloDoItem | undefined {
  if (registro.modelo_tarefa_id) return undefined;
  return catalogo.get(chaveModelo(tipo, registro.coordenacao_id, registro.titulo)) ?? undefined;
}

/**
 * Resolve o modelo pela configuração atual da atividade. Ao converter tarefa em
 * prazo (ou o contrário), um vínculo antigo de outro tipo não pode continuar
 * definindo o nome e a cor usados nos filtros da agenda.
 */
export function modeloAtualDoRegistro(
  registro: {
    titulo?: string | null;
    coordenacao_id?: string | null;
    modelo_tarefa_id?: string | null;
    tipo_tarefa?: string | null;
    tipo_registro?: string | null;
    origem?: string | null;
  },
  catalogo: CatalogoModelosPorChave,
  modelosPorId: ReadonlyMap<string, ModeloCatalogoLinha>,
  modeloVinculado?: ModeloDoItem,
): ModeloDoItem | undefined {
  const tipoAtual = registro.tipo_tarefa || registro.tipo_registro || "tarefa";
  if (!registro.modelo_tarefa_id) {
    if (registro.origem === "workflow" && modeloVinculado?.cor) return modeloVinculado;
    return modeloSemVinculo(registro, catalogo, tipoAtual);
  }

  const vinculado = modelosPorId.get(registro.modelo_tarefa_id);
  if (!vinculado || tipoModeloDoRegistro(vinculado.tipo) === tipoModeloDoRegistro(tipoAtual)) {
    // Atividade renomeada: se o nome atual é o de outro modelo ativo, vale o
    // modelo do nome atual, senão ela continuaria no filtro do nome antigo.
    const nomeVinculado = vinculado?.nome ?? modeloVinculado?.nome;
    if (nomeVinculado && normalizarTituloModelo(nomeVinculado) !== normalizarTituloModelo(registro.titulo)) {
      const peloNome = modeloSemVinculo({ ...registro, modelo_tarefa_id: null }, catalogo, tipoAtual);
      if (peloNome) {
        return registro.origem === "workflow" && modeloVinculado?.cor
          ? { nome: peloNome.nome, cor: modeloVinculado.cor }
          : peloNome;
      }
    }
    return modeloVinculado ?? (vinculado ? {
      nome: (vinculado.nome || "").trim(),
      cor: corDefinidaModelo(vinculado.padroes?.cor),
    } : undefined);
  }

  const atual = modeloSemVinculo({ ...registro, modelo_tarefa_id: null }, catalogo, tipoAtual);
  if (registro.origem === "workflow" && modeloVinculado?.cor) {
    return { nome: atual?.nome ?? "", cor: modeloVinculado.cor };
  }
  return atual;
}

/**
 * Modelo ativo que tem exatamente o nome atual da atividade (mesmo tipo e
 * coordenação). Com mais de um candidato só escolhe o que a pessoa selecionou;
 * sem candidato devolve null, para quem chama manter o vínculo existente.
 */
export function modeloIdPeloTitulo(
  modelos: ModeloCatalogoLinha[],
  registro: { titulo?: string | null; tipo?: string | null; coordenacao_id?: string | null },
  preferidoId?: string | null,
): string | null {
  const titulo = normalizarTituloModelo(registro.titulo);
  if (!titulo) return null;
  const tipo = tipoModeloDoRegistro(registro.tipo);
  const candidatos = modelos.filter((m) =>
    m.ativo !== false && !!m.id
    && tipoModeloDoRegistro(m.tipo) === tipo
    && (m.coordenacao_id || "") === (registro.coordenacao_id || "")
    && normalizarTituloModelo(m.nome) === titulo);
  if (preferidoId && candidatos.some((m) => m.id === preferidoId)) return preferidoId;
  return candidatos.length === 1 ? (candidatos[0].id as string) : null;
}
