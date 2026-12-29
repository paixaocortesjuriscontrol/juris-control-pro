import asyncio, base64, json, re, sys, urllib.request
from datetime import date, datetime, timedelta, timezone
from pathlib import Path
from playwright.async_api import async_playwright, expect

SHOTS = Path("/tmp/browser/conta-coordenacao/screenshots"); SHOTS.mkdir(parents=True, exist_ok=True)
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
import {{ Header }} from "/src/components/layout/Header.tsx";
import {{ useCoordenacaoPadrao }} from "/src/hooks/useCoordenacaoPadrao.ts";
import "/src/index.css?import";
const h = React.createElement;
function Probe() {{ const q = useCoordenacaoPadrao(); return h("p", {{"data-testid":"principal"}}, q.data || "sem preferência"); }}
await supabase.auth.signInWithPassword({{ email: "teste@teste.com", password: "senha-de-teste" }});
createRoot(document.getElementById("root")).render(
  h(QueryClientProvider, {{ client: new QueryClient({{ defaultOptions: {{ queries: {{ retry: false }} }} }}) }},
    h(TooltipProvider, null, h(MemoryRouter, {{ initialEntries: ["/painel-controle"] }},
      h(AuthProvider, null, h(SidebarContextProvider, null, h(ImportProvider, null,
        h(Routes, null,
          h(Route, {{ path: "/painel-controle", element: h(React.Fragment, null, h(Header, {{title:"Teste da conta"}}), h(Probe)) }}),
          h(Route, {{ path: "*", element: h("p", {{ "data-testid": "fora-da-tela" }}, "Fora da tela") }})),
        h(Toaster)))))) ));
</script></body></html>"""


COORDS=[{"id":"aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa","nome":"Coordenação Alfa"},{"id":"bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb","nome":"Coordenação Beta"}]
state={"principal":COORDS[0]["id"]}; patches=[]
async def rest(route):
    req=route.request; url=req.url
    tabela=re.search(r"/rest/v1/(rpc/)?([^?]+)",url).group(2)
    obj="vnd.pgrst.object" in req.headers.get("accept", "")
    if req.method=="PATCH":
        body=json.loads(req.post_data); patches.append(body); state["principal"]=body["coordenacao_padrao_id"]
    v=[]
    if tabela=="user_roles": v=[{"role":"admin","user_id":UID}]
    if tabela=="coordenacoes": v=COORDS
    if tabela=="profiles":
        p={"id":UID,"nome":"Pessoa Teste","ativo":True,"coordenacao_padrao_id":state["principal"]}; v=p if obj else [p]
    await route.fulfill(status=200,content_type="application/json",body=json.dumps(v))
async def auth(route):
    corpo=SESSAO if "/token" in route.request.url else USER if "/user" in route.request.url else {}
    await route.fulfill(status=200,content_type="application/json",body=json.dumps(corpo))
async def main():
    async with async_playwright() as pw:
        browser=await pw.chromium.launch(headless=True)
        ctx=await browser.new_context(viewport={"width":1280,"height":1800})
        page=await ctx.new_page()
        page.on("pageerror",lambda e: print("PAGEERROR:",e))
        await page.route("**/__comparacao_check",lambda r:r.fulfill(status=200,content_type="text/html",body=HTML))
        await page.route("**/rest/v1/**",rest)
        await page.route("**/auth/v1/**",auth)
        await page.route("**/functions/v1/**",lambda r:r.fulfill(status=200,content_type="application/json",body="{}"))
        try:
            await page.goto("http://localhost:8080/__comparacao_check",wait_until="domcontentloaded")
            await expect(page.get_by_test_id("principal")).to_have_text(COORDS[0]["id"])
            await page.get_by_role("button",name="Abrir menu da conta",exact=True).click()
            await page.get_by_role("button",name="Coordenação principal",exact=True).click()
            combo=page.get_by_role("combobox",name="Coordenação principal",exact=True)
            await expect(combo).to_have_text("Coordenação Alfa")
            await combo.click()
            await page.get_by_role("option",name="Coordenação Beta",exact=True).click()
            await page.get_by_role("button",name="Salvar",exact=True).click()
            await expect(page.get_by_test_id("principal")).to_have_text(COORDS[1]["id"])
            await expect(page.get_by_text("Coordenação principal atualizada",exact=True)).to_be_visible()
            assert patches==[{"coordenacao_padrao_id":COORDS[1]["id"]}]
            print("OK: opção em Minha conta, duas coordenações, gravação pessoal e seleção inicial atualizada")
            await page.screenshot(path=str(SHOTS/"principal.png"))
            await page.get_by_role("button",name="Voltar às opções da conta",exact=True).click()
            await page.get_by_role("button",name="Coordenação principal",exact=True).click()
            await expect(combo).to_have_text("Coordenação Beta")
            print("OK: preferência preservada ao reabrir")
        except Exception:
            print(await page.locator("body").aria_snapshot()); raise
        await browser.close()
asyncio.run(main())
