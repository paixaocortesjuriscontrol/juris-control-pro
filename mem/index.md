- [DJEN Servidor Refila Loop](mem://logic/djen/servidor-refila-timeout-loop) — Lentidão vem do refila de timeouts; medir cards por rodada em execucoes_servidor
- [Gemini Deprecations](mem://infrastructure/api/gemini-model-deprecations) — gemini-2.5-pro removido; pro→gemini-3.1-pro-preview e fallback 404→flash-latest
- [Outra Matéria neutra](mem://logic/distribuicao-tst/outra-materia-neutra) — Não gera pendência/aviso, não rejeita e vai literal para a Carga Benner
- [Pendências = rejeições da Carga](mem://features/distribuicao-tst/pendencias-espelham-rejeicao-carga) — Tipo de recurso fora da lista e dossiê inválido geram pendência na lista

- [Sem criação automática de tarefas](mem://constraints/no-auto-task-creation-triggers) — Gatilhos de tarefa por intimação/audiência removidos do banco; não reintroduzir
- [Distribuição TST perf](mem://performance/distribuicao-tst-shared-cache) — Cards devem reutilizar distribuicaoTstCache (dedupe + TTL) em vez de varrer dados_benner
- [403 upstream vs 403 do proxy](mem://logic/djen/upstream-403-vs-proxy-403) — 403 com HTML nginx é bloqueio temporário do WAF do DJEN, não erro de token da VPS
- [Análise por matéria sem órfãs](mem://logic/distribuicao-tst/analise-materias-orfas) — Matérias removidas não podem gerar aviso/pendência nem exportar
- [Arquivados fora do total](mem://features/distribuicao-tst/arquivados-fora-do-total) — Situação 'arquivado' fora de todas as contagens/listas; card Arquivados clicável
- [Índice DEJT informativo](mem://logic/dejt/indice-html-nao-e-porteiro) — dejt.html só loga; validar edição pela data interna do PDF Judiciário
- [PJe direto com certificado A1](mem://features/cofre-senhas/pje-direto-certificado-a1) — Credenciais PJe aceita A1 (.pfx no bucket certificados-a1) além de CPF+senha; A3 não é automatizável
- [Distribuição de publicações](mem://preferences/distribuicao-publicacoes) — Usar nomes cadastrados completos das coordenações e revisão detalhada em painel lateral direito

- [Upload das planilhas das equipes](mem://features/pautas-tst/upload-equipes) — Tatiana atualiza por upload com confirmação lateral, igual à Priscila
