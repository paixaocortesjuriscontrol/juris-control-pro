import test from "node:test";
import assert from "node:assert/strict";
import { QueryClient, QueryObserver } from "@tanstack/react-query";
import { AGENDA_INFINITE_QUERY_KEY } from "./agendaQueryKey";
import { invalidarItensAgenda } from "./invalidarItensAgenda";

test("salvar renova a agenda aberta com 24/12 antes de resolver", async () => {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: 0 } } });
  const key = [AGENDA_INFINITE_QUERY_KEY, { pessoal: false }, "pessoa"];
  client.setQueryData(key, { data_vencimento: "2026-12-28" });
  let reads = 0;
  const observer = new QueryObserver(client, { queryKey: key, staleTime: Infinity,
    queryFn: async () => { reads++; return { data_vencimento: "2026-12-24" }; } });
  const stop = observer.subscribe(() => {});
  await invalidarItensAgenda(client);
  assert.equal(reads, 1);
  assert.deepEqual(client.getQueryData(key), { data_vencimento: "2026-12-24" });
  stop(); client.clear();
});

test("salvar marca a agenda fechada para renovar na próxima abertura", async () => {
  const client = new QueryClient();
  const key = [AGENDA_INFINITE_QUERY_KEY, { pessoal: false }, "pessoa"];
  client.setQueryData(key, { data_vencimento: "2026-12-28" });
  await invalidarItensAgenda(client);
  assert.equal(client.getQueryState(key)?.isInvalidated, true);
  client.clear();
});
