import asyncio, json, re, urllib.request
from pathlib import Path
from playwright.async_api import async_playwright, expect

SHOTS = Path("/tmp/browser/salvar-datas-regression/screenshots"); SHOTS.mkdir(parents=True, exist_ok=True)
expect.set_options(timeout=20_000)
module = urllib.request.urlopen("http://localhost:8080/src/hooks/useAgendaUnificada.ts").read().decode()
V = re.search(r"react__oj_named.mjs\?v=([^\"]+)", module).group(1)
UID = "11111111-1111-4111-8111-111111111111"
PRAZO = {"id": "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa", "titulo": "DEFESA", "tipo_tarefa": "PRAZO", "eh_defesa": True,
  "data_vencimento": "2026-12-28", "data_fatal": "2026-12-28", "data_base": "2026-12-01", "prazo_dias": None, "prazo_unidade": None,
  "status": "pendente", "responsavel_id": UID, "coordenacao_id": "cccccccc-cccc-4ccc-8ccc-cccccccccccc", "processo_id": None,
  "observacoes": None, "recorrente": False, "recorrencia_tipo": None, "modelo_tarefa_id": None, "prioridade": "media"}
HTML = f"""<!doctype html><html lang="pt-BR"><head><meta charset="utf-8">
<script type="module" src="/@oj/refresh-preamble.js"></script><script type="module" src="/@oj/client.js"></script></head>
<body><div id="root"></div><script type="module">
import React from "/@oj-deps/react__oj_named.mjs?v={V}";
import {{ createRoot }} from "/@oj-deps/react-dom_client__oj_named.mjs?v={V}";
import {{ QueryClient, QueryClientProvider, useQuery }} from "/@oj-deps/tanstack_react-query.mjs?v={V}";
import {{ MemoryRouter }} from "/@oj-deps/react-router-dom.mjs?v={V}";
import {{ AuthProvider }} from "/src/contexts/AuthContext.tsx";
import {{ Toaster }} from "/src/components/ui/sonner.tsx";
import {{ TooltipProvider }} from "/src/components/ui/tooltip.tsx";
import {{ AGENDA_INFINITE_QUERY_KEY }} from "/src/lib/agendaQueryKey.ts";
import {{ supabase }} from "/src/integrations/supabase/client.ts";
import {{ PrazoDialog }} from "/src/components/prazos/PrazoDialog.tsx";
import "/src/index.css?import";
const h = React.createElement;
function Harness() {{
  const [open, setOpen] = React.useState(true);
  const agenda = useQuery({{ queryKey: [AGENDA_INFINITE_QUERY_KEY, {{ pessoal: false }}], staleTime: Infinity,
    queryFn: async () => {{ const {{ data }} = await supabase.from("tarefas").select("*"); return data; }} }});
  return h("div", null, h("p", {{ "data-testid": "estado" }}, open ? "aberta" : "fechada"),
    h("p", {{ "data-testid": "calendario-dia24" }}, "Calendário 24/12: " + (agenda.data?.filter(x => x.data_vencimento === "2026-12-24").map(x => x.titulo).join(", ") || "vazio")),
    h("p", {{ "data-testid": "lista-dia24" }}, "Lista 24/12: " + (agenda.data?.filter(x => x.data_vencimento === "2026-12-24").map(x => x.titulo).join(", ") || "vazio")),
    h(PrazoDialog, {{ open, onOpenChange: setOpen, prazo: {json.dumps(PRAZO)} }}));
}}
createRoot(document.getElementById("root")).render(
  h(QueryClientProvider, {{ client: new QueryClient() }}, h(MemoryRouter, null, h(AuthProvider, null, h(TooltipProvider, null, h(Harness), h(Toaster))))));
</script></body></html>"""

patches = []
async def rest(route):
    req = route.request; url = req.url
    tabela = re.search(r"/rest/v1/(rpc/)?([^?]+)", url).group(2)
    obj = "vnd.pgrst.object" in (req.headers.get("accept") or "")
    if req.method == "PATCH" and tabela == "tarefas":
        body = json.loads(req.post_data or "{}"); patches.append(body)
        row = {**PRAZO, **body}
        return await route.fulfill(status=200, content_type="application/json", body=json.dumps(row if obj else [row]))
    if req.method != "GET":
        return await route.fulfill(status=200, content_type="application/json", body="null" if "rpc/" in url else "[]")
    if tabela == "tarefas":
        return await route.fulfill(status=200, content_type="application/json", body=json.dumps({**PRAZO, **(patches[-1] if patches else {})} if obj else [{**PRAZO, **(patches[-1] if patches else {})}]))
    if tabela == "tarefa_responsaveis":
        return await route.fulfill(status=200, content_type="application/json", body=json.dumps([{"tarefa_id": PRAZO["id"], "usuario_id": UID}]))
    if tabela in ("profiles", "profiles_basic"):
        p = {"id": UID, "nome": "Pessoa Teste", "email": "t@t.com"}
        return await route.fulfill(status=200, content_type="application/json", body=json.dumps(p if obj else [p]))
    return await route.fulfill(status=200, content_type="application/json", body="null" if obj else "[]")

async def main():
    async with async_playwright() as pw:
        browser = await pw.chromium.launch(headless=True)
        ctx = await browser.new_context(viewport={"width": 1280, "height": 1800}, timezone_id="America/Sao_Paulo")
        page = await ctx.new_page()
        page.on("pageerror", lambda e: print("PAGEERROR:", e))
        page.on("console", lambda m: m.type == "error" and print("CONSOLE ERROR:", m.text[:300]))
        await page.route("**/__datas_check", lambda r: r.fulfill(status=200, content_type="text/html", body=HTML))
        await page.route("**/rest/v1/**", rest)
        await page.route("**/auth/v1/**", lambda r: r.fulfill(status=200, content_type="application/json", body="{}"))
        await page.route("**/functions/v1/**", lambda r: r.fulfill(status=200, content_type="application/json", body="{}"))
        await page.route("**/realtime/**", lambda r: r.abort())
        try:
            await page.goto("http://localhost:8080/__datas_check", wait_until="domcontentloaded")
            dlg = page.get_by_role("dialog", name="Prazo", exact=True)
            await expect(dlg.get_by_role("button", name="28/12/2026")).to_have_count(2)
            print("check 1 ok: ficha abre com limite e fatal em 28/12/2026")
            for _ in range(2):
                await dlg.get_by_role("button", name="28/12/2026").first.click()
                await page.locator("[data-radix-popper-content-wrapper]").last.get_by_role("gridcell", name="24", exact=True).click()
            await expect(dlg.get_by_role("button", name="24/12/2026")).to_have_count(2)
            print("check 2 ok: limite e fatal escolhidos em 24/12/2026")
            await dlg.get_by_role("button", name="24/12/2026", exact=True).last.click()
            await expect(page.get_by_test_id("calendario-dia24")).to_have_text("Calendário 24/12: vazio")
            await dlg.get_by_role("button", name="Cancelar", exact=True).click()
            await expect(page.get_by_test_id("estado")).to_have_text("aberta")
            await expect(page.get_by_text("As datas novas não foram salvas", exact=True)).to_be_visible()
            print("check 3 ok: fechamento avisa de mudanças ainda não salvas")
            await dlg.get_by_role("button", name=re.compile("^Salvar")).first.click()
            await expect(page.get_by_test_id("estado")).to_have_text("fechada")
            assert len(patches) == 1, patches
            assert patches[0].get("data_vencimento") == "2026-12-24" and patches[0].get("data_fatal") == "2026-12-24", patches
            await expect(page.get_by_role("button", name="Confirmar e salvar", exact=True)).to_have_count(0)
            print("check 4 ok: um clique envia limite e fatal em 24/12 e fecha")
            await expect(page.get_by_test_id("calendario-dia24")).to_have_text("Calendário 24/12: DEFESA")
            await expect(page.get_by_test_id("lista-dia24")).to_have_text("Lista 24/12: DEFESA")
            print("check 5 ok: consulta da agenda já aberta renova para 24/12 sem recarregar")
            await expect(page.get_by_text("Salvo: limite 24/12/2026, fatal 24/12/2026")).to_be_visible()
            await page.screenshot(path=str(SHOTS / "2_salvo.png"), clip={"x": 0, "y": 0, "width": 1280, "height": 400})
            print("check 6 ok: aviso mostra as datas gravadas")
        except Exception:
            print("FAILED at", page.url); print("PATCHES", patches)
            print((await page.locator("body").aria_snapshot())[:6000])
            await page.screenshot(path=str(SHOTS / "failure.png"))
            raise
        finally:
            await browser.close()
asyncio.run(main())
