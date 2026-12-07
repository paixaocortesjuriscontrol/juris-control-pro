# Documento PDF de funcionalidades para currículo

## Objetivo
Gerar um PDF profissional, em português, listando as funcionalidades do Juris Control que você construiu, escrito para currículo e portfólio.

## Conteúdo
1. Capa: nome do sistema, seu nome (Eduardo Torres), papel (idealizador e responsável pelo produto), período e versão atual.
2. Resumo do projeto: sistema de gestão jurídica para escritório com várias coordenações, usado diariamente por advogados, assistentes e estagiários.
3. Funcionalidades por área, em frases curtas de resultado:
   - Agenda e Painel de Controle (tarefas, prazos, eventos, audiências, cards totalizadores, cores por modelo, eventos de vários dias, horário de Brasília).
   - Prazos (dias úteis e corridos, feriados por coordenação, antecipação para dia útil anterior, validação de datas).
   - Processos e Casos (ficha completa, processos vinculados, etiquetas automáticas, busca em todas as coordenações, inclusão como responsável).
   - Workflows e modelos de tarefa.
   - Monitoramento de publicações DJEN (servidor e navegador, repescagem, termos, leitura por usuário).
   - Distribuição TST e Pautas de Julgamento (importação, ligação automática com Processos e Casos, planilhas padronizadas, carga Benner).
   - Integrações: Judit, DataJud, PJe/MNI, Projuris (migração de dados), WhatsApp e e-mail.
   - Inteligência artificial (extração de prazos, análise de documentos, formulários TST).
   - Notificações por e-mail e no sistema com responsáveis e envolvidos.
   - Segurança e permissões por coordenação e perfil, cofre de senhas.
   - Aplicativo instalável no celular e manuais oficiais.
4. Números de destaque (ex.: mais de 14 mil processos ligados da Distribuição TST, migração de mais de 700 atividades Projuris).
5. Tecnologias usadas: React, TypeScript, Supabase (PostgreSQL, funções), integrações por API, IA da OpenAI.
6. Sugestão de texto pronto para colar no currículo (3 a 5 linhas).

## Entrega
Arquivo `juris_control_funcionalidades_curriculo.pdf` na sua pasta de arquivos, sem alterar o sistema.

## Detalhes técnicos
Levantamento a partir do código (rotas, módulos, changelog em `src/constants/version.ts`) e do histórico; PDF gerado com Python (reportlab), conferido visualmente página a página.
