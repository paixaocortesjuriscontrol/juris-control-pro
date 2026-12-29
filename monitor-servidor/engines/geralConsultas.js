// Busca Geral: a API do DJEN só olha o corpo da publicação quando recebe
// `texto`. Para a Geral alcançar os quatro campos prometidos na tela (partes,
// advogados, conteúdo e processo), cada termo também é consultado por
// `nomeAdvogado` e `nomeParte` (ou `numeroProcesso`, quando o termo é um número).
// A consulta por `texto` continua sendo feita pelo fluxo normal do motor.

function normalizarChave(text) {
  return String(text || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .toUpperCase();
}

function paraApi(text) {
  return String(text || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[\/]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * Lista as consultas adicionais de um termo de Busca Geral.
 * @param {object} mon monitoramento (tipo, termo_busca, termos_or)
 * @param {{ limparNome?: (raw: string) => string }} [opts]
 * @returns {{ campo: "nomeAdvogado"|"nomeParte"|"numeroProcesso", valor: string, termo: string }[]}
 */
function consultasExtrasGeral(mon, opts = {}) {
  if (!mon || mon.tipo !== "geral") return [];
  const limparNome = typeof opts.limparNome === "function" ? opts.limparNome : (x) => x;
  const out = [];
  const seen = new Set();
  const add = (campo, valor, termo) => {
    const key = `${campo}|${normalizarChave(valor)}`;
    if (!valor || seen.has(key)) return;
    seen.add(key);
    out.push({ campo, valor, termo });
  };
  const termos = [mon.termo_busca, ...(Array.isArray(mon.termos_or) ? mon.termos_or : [])];
  for (const raw of termos) {
    let termo = String(raw || "").trim();
    if (!termo) continue;
    // Termo composto (A + B): consulta pela parte mais longa, como no `texto`.
    if (termo.includes("+")) {
      termo = termo
        .split("+")
        .map((p) => p.trim())
        .filter((p) => p && !/^OAB\s/i.test(p))
        .sort((a, b) => b.length - a.length)[0] || "";
      if (!termo) continue;
    }
    // Termo numérico: só faz sentido como número de processo.
    if (/^[\d.\-\/\s]+$/.test(termo)) {
      const digitos = termo.replace(/\D/g, "");
      if (digitos.length >= 15) add("numeroProcesso", digitos, termo);
      continue;
    }
    const nome = paraApi(limparNome(termo));
    if (nome.length < 3) continue;
    add("nomeAdvogado", nome, termo);
    add("nomeParte", nome, termo);
  }
  return out;
}

module.exports = { consultasExtrasGeral };
