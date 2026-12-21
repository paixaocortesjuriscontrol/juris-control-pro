# Shared helpers

- Single-occurrence rescheduling lives in `reagendarOcorrencia.ts`: preserve the recurring parent, validate and copy its people before hiding the original date, and remove an incomplete copy on failure to prevent silent loss or duplicate retries.- Painel Lista "Mostrar por" (fatal/data-base/cadastro) and "Cadastradas por mim" use `buscarItensDoDiaPorReferencia`: it finds the agenda days holding the matches, then reads only those days through `fetchAgendaPage`, so scope/permissions match the agenda and no ID lists are sent.
