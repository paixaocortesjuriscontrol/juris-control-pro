import asyncio, base64, json, re, sys, urllib.request
from datetime import date, datetime, timedelta, timezone
from pathlib import Path
from playwright.async_api import async_playwright, expect

SHOTS = Path("/tmp/browser/comparacao-kurier/screenshots"); SHOTS.mkdir(parents=True, exist_ok=True)
expect.set_options(timeout=20_000)
module = urllib.request.urlopen("http://localhost:8080/src/hooks/useAgendaUnificada.ts").read().decode()
V = re.search(r"react__oj_named.mjs\?v=([^\"]+)", module).group(1)
UID = "11111111-1111-4111-8111-111111111111"

hoje = datetime.now(timezone(timedelta(hours=-3))).date()
uteis = []
d = hoje
while len(uteis) < 12:
    if d.weekday() < 5: uteis.insert(0, d)
    d -= timedelta(days=1)
iso = lambda x: x.isoformat()
br = lambda x: x.strftime("%d/%m/%Y")
ULT = uteis[-1]

def linha(**k):
    base = dict(kurier=0, id=0, id_outro=0, aprox_conf=0, aprox_nao=0, fora=0, nao_consta=0, nao_capturada=0, teste=0, teste_sem_kurier=0, teste_mesmo_processo=0)
    base.update(k); return base

DIAS = []
for x in uteis:
    ultimo = x == ULT
    gol = linha(termo="GOL LINHAS", kurier=10, id=7, id_outro=1, fora=2, teste=9, teste_sem_kurier=1)
    heinz = linha(termo="HEINZ", kurier=4, id=3 if ultimo else 4, nao_capturada=1 if ultimo else 0, teste=4)
    smiles = linha(termo="SMILES", kurier=2, id=1 if ultimo else 2, aprox_nao=1 if ultimo else 0, teste=3, teste_sem_kurier=1, teste_mesmo_processo=1)
    tot = {k: gol[k] + heinz[k] + smiles[k] for k in gol if k != "termo"}
    DIAS.append({"data": iso(x), "totais": tot, "por_termo": [gol, heinz, smiles],
      "por_tribunal": [linha(tribunal="TST", kurier=14, id=tot["id"], id_outro=1, nao_capturada=tot["nao_capturada"], aprox_nao=tot["aprox_nao"], teste=16, teste_sem_kurier=2),
                       linha(tribunal="DJMG", kurier=2, fora=2)],
      "outro_termo": [{"termo_kurier": "GOL LINHAS", "termo_teste": "SMILES", "registros": 1}],
      "sem_base": [{"termo": "CITIBANK", "kurier": 3}], "origem": "automatico", "atualizado_em": f"{iso(x)}T12:30:00+00:00"})

def item(i, **k):
    base = dict(id=f"00000000-0000-4000-8000-{i:012d}", data=iso(ULT), lado="kurier", termo=None, tribunal=None, processo=None, id_djen=None, id_kurier=None,
      id_djen_candidato=None, categoria="", motivo="Motivo de teste", acao_sugerida="Ação de teste", logins="paixaoc", entregue_em=None, onde_termo=None,
      trecho=None, tipo_publicacao=None, termo_relacionado=None, conferencia_manual=None, observacao=None, conferido_em=None)
    base.update(k); return base

ITENS = [
  item(1, termo="HEINZ", tribunal="TRT 4_DJEN", processo="0020409-52.2024.5.04.0702", id_djen="818492429", id_kurier="3123532185", categoria="nao_capturada", onde_termo="No texto", trecho="Trecho da publicação de teste"),
  item(2, termo="GOL LINHAS", tribunal="DJMG", processo="5001234-11.2025.8.13.0024", id_kurier="3123000001", categoria="fora_djen"),
  item(3, termo="SMILES", tribunal="TJSP_DJEN", processo="1004246-81.2024.8.26.0066", id_djen="819000001", id_kurier="3123000002", id_djen_candidato="819000009", categoria="aproximado_nao_confirmado"),
  item(4, lado="teste", termo="SMILES", tribunal="TJSP", processo="1009999-10.2024.8.26.0100", id_djen="819555001", categoria="teste_exclusiva", tipo_publicacao="Intimação"),
  item(5, lado="teste", termo="GOL LINHAS", tribunal="TST", processo="0000431-50.2025.5.14.0161", id_djen="819555002", categoria="teste_mesmo_processo", termo_relacionado="GOL LINHAS"),
]
estado = {"minimo_publicacoes": 20, "dias_para_liberar": 10, "papel": "admin"}
patches, rpcs = [], []

b64 = lambda o: base64.urlsafe_b64encode(json.dumps(o).encode()).decode().rstrip("=")
TOKEN = f'{b64({"alg":"HS256","typ":"JWT"})}.{b64({"sub":UID,"role":"authenticated","aud":"authenticated","exp":4102444800,"email":"teste@teste.com"})}.assinatura-de-teste'
USER = {"id": UID, "aud": "authenticated", "role": "authenticated", "email": "teste@teste.com", "app_metadata": {}, "user_metadata": {}, "created_at": "2026-01-01T00:00:00Z"}
SESSAO = {"access_token": TOKEN, "token_type": "bearer", "expires_in": 3600, "expires_at": 4102444800, "refresh_token": "renovacao-de-teste", "user": USER}

HTML = f"""<!doctype html><html lang="pt-BR"><head><meta charset="utf-8">
<script type="module" src="/@oj/refresh-preamble.js"></script><script type="module" src="/@oj/client.js"></script></head>
<body><div id="root"></div><script type="module">
import React from "/@oj-deps/react__oj_named.mjs?v={V}";
import {{ createRoot }} from "/@oj-deps/react-dom_client__oj_named.mjs?v={V}";
import {{ QueryClient, QueryClientProvider }} from "/@oj-deps/tanstack_react-query.mjs?v={V}";
import {{ MemoryRouter, Routes, Route }} from "/@oj-deps/react-router-dom.mjs?v={V}";
import {{ AuthProvider }} from "/src/contexts/AuthContext.tsx";
import {{ SidebarContextProvider }} from "/src/contexts/SidebarContext.tsx";
import {{ ImportProvider }} from "/src/contexts/ImportContext.tsx";
import {{ Toaster }} from "/src/components/ui/sonner.tsx";
import {{ TooltipProvider }} from "/src/components/ui/tooltip.tsx";
import {{ supabase }} from "/src/integrations/supabase/client.ts";
import ComparacaoKurierTeste from "/src/pages/ComparacaoKurierTeste.tsx";
import "/src/index.css?import";
const h = React.createElement;
await supabase.auth.signInWithPassword({{ email: "teste@teste.com", password: "senha-de-teste" }});
createRoot(document.getElementById("root")).render(
  h(QueryClientProvider, {{ client: new QueryClient({{ defaultOptions: {{ queries: {{ retry: false }} }} }}) }},
    h(TooltipProvider, null, h(MemoryRouter, {{ initialEntries: ["/comparacao-kurier-teste"] }},
      h(AuthProvider, null, h(SidebarContextProvider, null, h(ImportProvider, null,
        h(Routes, null,
          h(Route, {{ path: "/comparacao-kurier-teste", element: h(ComparacaoKurierTeste) }}),
          h(Route, {{ path: "*", element: h("p", {{ "data-testid": "fora-da-tela" }}, "Fora da tela") }})),
        h(Toaster)))))) ));
</script></body></html>"""

async def rest(route):
    req = route.request; url = req.url
    tabela = re.search(r"/rest/v1/(rpc/)?([^?]+)", url).group(2)
    obj = "vnd.pgrst.object" in (req.headers.get("accept") or "")
    J = lambda v: route.fulfill(status=200, content_type="application/json", body=json.dumps(v))
    if "rpc/" in url:
        if tabela == "atualizar_comparacao_kurier_teste":
            rpcs.append(json.loads(req.post_data or "{}")); return await J(1)
        return await J(None)
    if req.method == "PATCH" and tabela == "comparacoes_kurier_teste_itens":
        body = json.loads(req.post_data or "{}"); alvo = re.search(r"id=eq\.([0-9a-f-]+)", url).group(1)
        patches.append({"tabela": tabela, "id": alvo, **body})
        for i in ITENS:
            if i["id"] == alvo: i.update({k: v for k, v in body.items() if k in i})
        return await J([{"id": alvo}])
    if req.method == "PATCH" and tabela == "comparacao_kurier_teste_config":
        body = json.loads(req.post_data or "{}"); patches.append({"tabela": tabela, **body})
        estado.update({k: v for k, v in body.items() if k in estado})
        return await J([{"id": True}])
    if req.method != "GET": return await J([])
    if tabela == "comparacoes_kurier_teste": return await J(DIAS)
    if tabela == "comparacoes_kurier_teste_itens":
        lado = re.search(r"lado=eq\.(\w+)", url).group(1)
        return await J([i for i in ITENS if i["lado"] == lado])
    if tabela == "comparacao_kurier_teste_config":
        linha_cfg = {"dias_para_liberar": estado["dias_para_liberar"], "minimo_publicacoes": estado["minimo_publicacoes"]}
        return await J(linha_cfg if obj else [linha_cfg])
    if tabela == "user_roles": return await J([{"role": estado["papel"], "user_id": UID}])
    if tabela in ("profiles", "profiles_basic"):
        p = {"id": UID, "nome": "Pessoa Teste", "email": "teste@teste.com", "ativo": True}
        return await J(p if obj else [p])
    return await J(None if obj else [])

async def auth(route):
    url = route.request.url
    corpo = SESSAO if "/token" in url else USER if url.endswith("/user") else {}
    await route.fulfill(status=200, content_type="application/json", body=json.dumps(corpo))

async def abrir(browser):
    ctx = await browser.new_context(viewport={"width": 1280, "height": 1800}, timezone_id="America/Sao_Paulo", accept_downloads=True)
    page = await ctx.new_page()
    page.on("pageerror", lambda e: print("PAGEERROR:", e))
    await page.route("**/__comparacao_check", lambda r: r.fulfill(status=200, content_type="text/html", body=HTML))
    await page.route("**/rest/v1/**", rest)
    await page.route("**/auth/v1/**", auth)
    await page.route("**/functions/v1/**", lambda r: r.fulfill(status=200, content_type="application/json", body="{}"))
    await page.route("**/realtime/**", lambda r: r.abort())
    await page.goto("http://localhost:8080/__comparacao_check", wait_until="domcontentloaded")
    return page

async def main():
    async with async_playwright() as pw:
        browser = await pw.chromium.launch(headless=True)
        page = await abrir(browser)
        try:
            await expect(page.get_by_role("heading", name="Comparação Kurier × Teste")).to_be_visible()
            kpi = lambda rotulo: page.get_by_text(rotulo, exact=True).locator("xpath=following-sibling::div")
            # período padrão: últimos 5 dias úteis -> 5 x 16 registros do Kurier
            await expect(kpi("Registros do Kurier")).to_have_text("80")
            await expect(kpi("Perdas reais após a conferência manual")).to_have_text("2")
            await expect(page.get_by_text("Última atualização:")).to_contain_text(f"{br(ULT)} 09:30 (Brasília)")
            await page.screenshot(path=str(SHOTS / "1_resumo.png"), clip={"x": 0, "y": 0, "width": 1280, "height": 900})
            print("check 1 ok: resumo soma os 5 dias úteis (80 do Kurier, 2 perdas) e mostra a hora de Brasília")

            await page.get_by_role("tab", name="Por termo").click()
            lin = page.get_by_role("row").filter(has_text="GOL LINHAS")
            await expect(lin).to_contain_text("50")
            await page.get_by_role("tab", name="Por tribunal").click()
            await expect(page.get_by_role("row").filter(has_text="DJMG")).to_be_visible()
            print("check 2 ok: abas por termo e por tribunal somam o período")

            await page.get_by_role("tab", name="O que pode sair do Kurier").click()
            sit = lambda termo: page.get_by_role("row").filter(has_text=re.compile(rf"^{termo}"))
            await expect(sit("GOL LINHAS")).to_contain_text("Pode sair")
            await expect(sit("HEINZ")).to_contain_text("Ainda não")
            await expect(sit("SMILES")).to_contain_text("Ainda não")
            await expect(sit("CITIBANK")).to_contain_text("Sem base")
            await expect(page.get_by_role("row").filter(has_text="DJMG")).to_contain_text("10")
            await page.screenshot(path=str(SHOTS / "2_veredito.png"), clip={"x": 0, "y": 0, "width": 1280, "height": 1000})
            print("check 3 ok: veredito inicial (GOL pode sair; HEINZ e SMILES ainda não; CITIBANK sem base; DJMG depende do Kurier)")

            await page.get_by_role("tab", name="Só no Kurier (2)").click()
            await page.get_by_role("row").filter(has_text="0020409-52.2024.5.04.0702").click()
            painel = page.get_by_role("dialog", name="Conferência da diferença")
            await expect(painel).to_contain_text("Trecho da publicação de teste")
            await painel.get_by_role("combobox", name="Conferência manual").click()
            await page.get_by_role("option", name="Ruído do Kurier", exact=True).click()
            await painel.get_by_label("Observação").fill("HEINZ é sobrenome de advogado")
            await page.screenshot(path=str(SHOTS / "3_painel.png"), clip={"x": 500, "y": 0, "width": 780, "height": 1000})
            await painel.get_by_role("button", name="Salvar conferência").click()
            await expect(page.get_by_text("Conferência gravada.")).to_be_visible()
            await expect(painel).to_have_count(0)
            p = [x for x in patches if x["tabela"] == "comparacoes_kurier_teste_itens"]
            assert len(p) == 1 and p[0]["conferencia_manual"] == "ruido_kurier" and p[0]["observacao"] == "HEINZ é sobrenome de advogado" and p[0]["conferido_por"] == UID, p
            await expect(page.get_by_role("row").filter(has_text="0020409-52.2024.5.04.0702")).to_contain_text("Ruído do Kurier")
            print("check 4 ok: conferência manual gravada pelo painel lateral e mostrada na linha")

            await page.get_by_role("tab", name="O que pode sair do Kurier").click()
            await expect(sit("HEINZ")).to_contain_text("Pode sair")
            await expect(sit("SMILES")).to_contain_text("Ainda não")
            print("check 5 ok: ruído marcado deixa de contar como perda e HEINZ passa a Pode sair")

            amostra = page.get_by_label("Mínimo de publicações do Kurier para liberar")
            await expect(amostra).to_have_value("20")
            await amostra.fill("101"); await amostra.press("Enter")
            await expect(sit("GOL LINHAS")).to_contain_text("Pouco movimento — aguardar")
            assert any(x.get("minimo_publicacoes") == 101 for x in patches), patches
            await page.screenshot(path=str(SHOTS / "4_pouco_movimento.png"))
            await amostra.fill("20"); await amostra.press("Enter")
            await expect(sit("GOL LINHAS")).to_contain_text("Pode sair")
            print("check mínimo ok: amostra insuficiente impede liberar e alteração renova a tela")

            campo = page.get_by_label("Dias úteis seguidos sem perda real para liberar um termo")
            await expect(campo).to_be_enabled()
            await campo.fill("20"); await campo.press("Enter")
            await expect(sit("GOL LINHAS")).to_contain_text("Em observação")
            assert any(x["tabela"] == "comparacao_kurier_teste_config" and x["dias_para_liberar"] == 20 for x in patches), patches
            await expect(sit("GOL LINHAS")).to_contain_text("Em observação")
            print("check 6 ok: regra de 20 dias gravada; com 12 dias observados GOL fica Em observação")

            await page.get_by_role("button", name="Atualizar agora").click()
            await expect(page.get_by_text("Comparação atualizada.")).to_be_visible()
            assert rpcs == [{"p_de": iso(uteis[-5]), "p_ate": iso(hoje)}], rpcs
            print("check 7 ok: Atualizar agora pede o período escolhido:", rpcs)

            async with page.expect_download() as dl:
                await page.get_by_role("button", name="Baixar planilha").click()
            arq = await dl.value
            destino = SHOTS.parent / arq.suggested_filename
            await arq.save_as(str(destino))
            import openpyxl
            wb = openpyxl.load_workbook(destino)
            assert wb.sheetnames == ["Resumo", "Por termo", "Por tribunal", "Só no Kurier", "Aproximados", "Teste sem Kurier", "Outro termo", "O que pode sair"], wb.sheetnames
            so = list(wb["Só no Kurier"].values)
            assert so[1][1] == br(ULT) and "Ruído do Kurier" in so[1], so[1]
            assert list(wb["Resumo"].values)[4][1] == 80
            assert "20 publicações" in wb["O que pode sair"]["A1"].value
            print("check 8 ok: planilha", arq.suggested_filename, "com as 8 abas, data em DD/MM/AAAA e a conferência manual")
        except Exception:
            print("FAILED at", page.url); print("PATCHES", patches, "RPCS", rpcs)
            print((await page.locator("body").aria_snapshot())[:7000])
            await page.screenshot(path=str(SHOTS / "failure.png"))
            raise

        estado["papel"] = "coordenador"
        page2 = await abrir(browser)
        try:
            await expect(page2.get_by_test_id("fora-da-tela")).to_be_visible()
            print("check 9 ok: coordenador é levado para fora da tela")
        except Exception:
            print("FAILED (coordenador)"); print((await page2.locator("body").aria_snapshot())[:3000]); raise
        await browser.close()
asyncio.run(main())
