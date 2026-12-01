# Painel de Controle: abrir na hora com dados guardados

## Situação atual (conferida no código)
- Toda vez que o Painel abre, as atividades do mês são buscadas do zero, em partes de 1.000, uma após a outra.
- Os dados ficam guardados por apenas 1 minuto e só enquanto a aba estiver aberta; ao recarregar a página ou entrar de novo, tudo é buscado outra vez.
- Ao trocar de mês, a tela fica vazia até chegar a nova busca.

## Proposta
1. **Abrir com a última versão guardada no navegador**
   O Painel mostra imediatamente a lista e os cartões da última visita (do mesmo usuário, mês e filtros) e atualiza em segundo plano. Um aviso discreto "atualizando…" aparece até chegar a versão nova; aí a tela troca sozinha.
2. **Trocar de mês sem tela vazia**
   Mantém o mês anterior visível (esmaecido) enquanto o novo carrega.
3. **Mês seguinte e anterior adiantados**
   Depois que o mês atual termina e os ícones aparecem, o sistema busca em silêncio o mês seguinte, deixando a navegação instantânea.
4. **Guardar por mais tempo dentro da sessão**
   Voltar ao Painel vindo de outra tela não refaz a busca se ela tiver menos de 5 minutos; qualquer cadastro, edição ou remanejamento continua atualizando na hora.

Segurança: os dados guardados ficam só no navegador da própria pessoa, separados por usuário, e são apagados ao sair do sistema. Nenhuma mudança no banco ou nas permissões.

## Detalhes técnicos
- `useAgendaUnificada`: `placeholderData: keepPreviousData`; `staleTime` 5 min; `gcTime` 30 min.
- Persistência em IndexedDB (`idb-keyval`) só das chaves da agenda do Painel, com `userId` na chave, validade de 24 h e limpeza no `signOut`; hidratação como `initialData` + `initialDataUpdatedAt` antigo para forçar a atualização em segundo plano.
- Datas (`Date`) serializadas/reidratadas; versão do formato no registro para descartar caches antigos.
- Prefetch do mês seguinte via `queryClient.prefetchInfiniteQuery` após `agendaPronta`, um mês só, para não pesar no banco.
- Cartões continuam com "…" enquanto a versão nova não terminou (regra existente).
- Teste unitário da serialização/expiração do cache.
