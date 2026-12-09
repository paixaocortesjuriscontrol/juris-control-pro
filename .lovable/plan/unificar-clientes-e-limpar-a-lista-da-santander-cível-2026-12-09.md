# Unificar clientes e limpar a lista da Santander Cível

## 1. Unificar os cadastros marcados em verde
A planilha voltou com 8 grupos marcados em verde. Os processos dos outros nomes passam para o cadastro verde:

| Grupo | Fica (verde) | Sai |
|---|---|---|
| 1 | BANCO SANTANDER (BRASIL) S.A. | ... S/A (389 processos) |
| 4 | GOL LINHAS AEREAS S.A. | Gol Linhas Aereas S/A (10.519 processos) |
| 7 | OSMAR MENDES PAIXÃO CÔRTES | sem acentos (0) |
| 10 | SANTANDER BRASIL ADM. DE CONSÓRCIO LTDA. | sem ponto (0) |
| 11 | SANTANDER CORRETORA ... S.A. | ... S/A (0) |
| 12 | SANTANDER LEASING S.A. ... | ... S/A (0) |
| 13 | SANTANDER SOCIEDADE DE CRÉDITO ... S.A. (com acento) | as duas outras versões (2) |
| 16 | ZURICH SANTANDER ... S.A. | ... S/A (0) |

Os 8 grupos sem marcação (Base, CITY, Hospital Santa Lúcia, New York, Protege, Rede D'Or, SENAI, S.S.L.) ficam como estão.

Para cada grupo: cópia de segurança; processos, coordenações, grupos, usuários de cliente, convites e etiquetas de cliente passam para o cadastro verde; o cadastro repetido é apagado. Sem avisos a ninguém.

## 2. Lista de clientes da Santander Cível
Hoje a coordenação tem 83 clientes vinculados, e só 7 têm processos. Muitos são pessoas físicas sem CPF, cadastradas na migração de 14/11/2026 (autores das ações, como "CARLOS JOSE ELIAS JUNIOR"). Há também cerca de 20 empresas do grupo Santander com CNPJ (Getnet, Esfera, Banesprev, Aymoré...) cadastradas em 13/11, sem processos.

Passos:
1. Gerar planilha com os 83 clientes, coluna "Sugestão" (MANTER para empresas do grupo e quem tem processos; RETIRAR para pessoas/empresas sem processo e sem CNPJ) para a advogada confirmar.
2. Depois da confirmação, retirar o vínculo com a coordenação (com cópia de segurança). Cadastros sem processos e sem outra coordenação são apagados; os nomes continuam nas partes dos processos.

## Detalhes técnicos
- Unificação em migração única com tabela `backup_unificacao_clientes_20261209` (RLS ligada, sem política), `UPDATE ... SET cliente_id = verde` em todas as tabelas com FK para `clientes`, deduplicando `clientes_coordenacoes`/`clientes_grupos` antes; depois `DELETE` dos repetidos.
- Limpeza da etapa 2 só após a planilha confirmada.
