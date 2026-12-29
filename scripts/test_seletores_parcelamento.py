import asyncio, base64, json, re, urllib.request
from pathlib import Path
from urllib.parse import urlparse, parse_qs
from playwright.async_api import async_playwright, expect

SHOTS = Path('/tmp/browser/seletores-parcelamento/screenshots')
expect.set_options(timeout=20_000)
module = urllib.request.urlopen('http://localhost:8080/src/hooks/useAgendaUnificada.ts').read().decode()
V = re.search(r'react__oj_named.mjs\?v=([^\"]+)', module).group(1)
UID = '11111111-1111-4111-8111-111111111111'
U2 = '22222222-2222-4222-8222-222222222222'
U3 = '33333333-3333-4333-8333-333333333333'
U4 = '44444444-4444-4444-8444-444444444444'
CID1 = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'
CID2 = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb'
P1 = '0000001-17.2024.5.10.0009'
P2 = '0000002-18.2024.5.10.0010'
P3 = '0009999-19.2024.5.10.0011'
P4 = '0000004-20.2024.5.10.0012'
PID1 = '10000000-0000-4000-8000-000000000001'
PID2 = '10000000-0000-4000-8000-000000000002'
PID3 = '10000000-0000-4000-8000-000000000003'
PID4 = '10000000-0000-4000-8000-000000000004'
EID = 'e3dbc54b-59a0-435b-b95f-07430e529881'

USERS = [
    {'id': UID, 'nome': 'Admin. Paixão Cortes'},
    {'id': U2, 'nome': 'Felipe Leite'},
    {'id': U3, 'nome': 'Maria Silva'},
    {'id': U4, 'nome': 'Beatriz Costa'},
]
COORDS = [
    {'id': CID1, 'nome': 'Coordenação Alfa', 'area': 'civil', 'coordenador_id': UID,
     'membros': [{'usuario_id': UID}, {'usuario_id': U2}, {'usuario_id': U3}]},
    {'id': CID2, 'nome': 'Coordenação Beta', 'area': 'civil', 'coordenador_id': U4,
     'membros': [{'usuario_id': U4}]},
]
PROCS = [
    {'id': PID1, 'numero': P1, 'polo_ativo': 'JONAS FLAVIO', 'polo_passivo': 'BANCO ALFA', 'coordenacao_id': CID1},
    {'id': PID2, 'numero': P2, 'polo_ativo': 'MARIA SOUZA', 'polo_passivo': 'BANCO ALFA', 'coordenacao_id': CID1},
    {'id': PID3, 'numero': P3, 'polo_ativo': 'EDINO SANTOS', 'polo_passivo': 'PROTEGE', 'coordenacao_id': CID2},
    {'id': PID4, 'numero': P4, 'polo_ativo': 'ANA LIMA', 'polo_passivo': 'BANCO BETA', 'coordenacao_id': CID2},
]
EVENTO = {
    'id': EID, 'titulo': 'Parcelamento existente', 'descricao': '', 'tipo': 'parcelamento',
    'data_inicio': '2027-01-04T12:00:00+00:00', 'data_fim': None, 'dia_inteiro': True,
    'local': None, 'recorrente': True, 'recorrencia_tipo': None, 'recorrencia_intervalo': None,
    'recorrencia_fim': None, 'recorrencia_dias_semana': None, 'processo_id': PID1,
    'criado_por': UID, 'status': 'pendente', 'concluido_em': None,
    'created_at': '2026-12-29T12:00:00+00:00', 'updated_at': '2026-12-29T12:00:00+00:00',
    'enviar_whatsapp': False, 'total_parcelas': 2, 'coordenacao_id': CID1,
    'participantes': [{'usuario_id': U2}],
}

b64 = lambda o: base64.urlsafe_b64encode(json.dumps(o).encode()).decode().rstrip('=')
TOKEN = f'{b64({"alg":"HS256","typ":"JWT"})}.{b64({"sub":UID,"role":"authenticated","aud":"authenticated","exp":4102444800,"email":"teste@teste.com"})}.assinatura-de-teste'
USER = {'id': UID, 'aud': 'authenticated', 'role': 'authenticated', 'email': 'teste@teste.com', 'app_metadata': {}, 'user_metadata': {}, 'created_at': '2026-01-01T00:00:00Z'}
SESSAO = {'access_token': TOKEN, 'token_type': 'bearer', 'expires_in': 3600, 'expires_at': 4102444800, 'refresh_token': 'renovacao-de-teste', 'user': USER}

HTML = f'''<!doctype html><html lang="pt-BR"><head><meta charset="utf-8">
<script type="module" src="/@oj/refresh-preamble.js"></script><script type="module" src="/@oj/client.js"></script></head>
<body><div id="root"></div><script type="module">
import React from "/@oj-deps/react__oj_named.mjs?v={V}";
import {{ createRoot }} from "/@oj-deps/react-dom_client__oj_named.mjs?v={V}";
import {{ QueryClient, QueryClientProvider }} from "/@oj-deps/tanstack_react-query.mjs?v={V}";
import {{ MemoryRouter }} from "/@oj-deps/react-router-dom.mjs?v={V}";
import {{ AuthProvider }} from "/src/contexts/AuthContext.tsx";
import {{ Toaster }} from "/src/components/ui/sonner.tsx";
import {{ TooltipProvider }} from "/src/components/ui/tooltip.tsx";
import {{ supabase }} from "/src/integrations/supabase/client.ts";
import {{ GerarParcelasDialog }} from "/src/components/agenda/GerarParcelasDialog.tsx";
import {{ Sheet, SheetContent, SheetHeader, SheetTitle }} from "/src/components/ui/sheet.tsx";
import "/src/index.css?import";
const h = React.createElement;
const cenario = new URLSearchParams(location.search).get("cenario") || "novo";
const evento = cenario === "edicao" ? {json.dumps(EVENTO)} : null;
const defaultProcessoId = cenario === "fixo" ? {json.dumps(PID1)} : undefined;
const formulario = h(GerarParcelasDialog, {{ open: true, inline: true, evento, defaultProcessoId, onOpenChange: () => null }});
const conteudo = cenario === "painel"
  ? h(Sheet, {{ open: true }}, h(SheetContent, {{ side: "right", className: "w-full sm:max-w-xl p-0" }},
      h(SheetHeader, {{ className: "sr-only" }}, h(SheetTitle, null, "Novo parcelamento")), formulario))
  : formulario;
await supabase.auth.signInWithPassword({{ email: "teste@teste.com", password: "senha-de-teste" }});
createRoot(document.getElementById("root")).render(
  h(QueryClientProvider, {{ client: new QueryClient({{ defaultOptions: {{ queries: {{ retry: false }} }} }}) }},
    h(TooltipProvider, null, h(MemoryRouter, {{ initialEntries: ["/"] }},
      h(AuthProvider, null, conteudo, h(Toaster))))));
</script></body></html>'''

writes = []
cenario_atual = 'novo'

async def rest(route):
    req = route.request
    url = req.url
    parsed = urlparse(url)
    qs = parse_qs(parsed.query)
    match = re.search(r'/rest/v1/(rpc/)?([^?]+)', url)
    tabela = match.group(2) if match else ''
    obj = 'vnd.pgrst.object' in (req.headers.get('accept') or '')

    async def J(value):
        await route.fulfill(status=200, content_type='application/json', body=json.dumps(value))

    if req.method == 'POST':
        body = json.loads(req.post_data or '{}')
        writes.append((tabela, body))
        if tabela == 'eventos_agenda':
            return await J({'id': EID})
        if tabela == 'parcelas_evento':
            rows = body if isinstance(body, list) else [body]
            return await J([{'id': f'parcela-{i+1}'} for i, _ in enumerate(rows)])
        return await J([])
    if req.method in ('DELETE', 'PATCH'):
        return await J([])

    if tabela == 'user_roles':
        return await J([{'role': 'admin', 'user_id': UID}])
    if tabela == 'profiles':
        profile = {'id': UID, 'nome': 'Admin. Paixão Cortes', 'ativo': True, 'coordenacao_padrao_id': CID1}
        return await J(profile if obj else [profile])
    if tabela == 'profiles_basic':
        return await J(USERS)
    if tabela == 'coordenacoes':
        if 'id' in qs and qs['id'][0].startswith('eq.'):
            cid = qs['id'][0][3:]
            found = next((c for c in COORDS if c['id'] == cid), None)
            return await J(found if obj else ([found] if found else []))
        return await J(COORDS)
    if tabela == 'membros_coordenacao':
        return await J([])
    if tabela == 'processos':
        data = PROCS[:]
        if 'id' in qs and qs['id'][0].startswith('in.'):
            raw = qs['id'][0]
            ids = raw[raw.find('(') + 1:raw.rfind(')')].split(',')
            data = [p for p in data if p['id'] in ids]
        if 'coordenacao_id' in qs and qs['coordenacao_id'][0].startswith('eq.'):
            cid = qs['coordenacao_id'][0][3:]
            data = [p for p in data if p['coordenacao_id'] == cid]
        if 'or' in qs:
            m = re.search(r'numero\.ilike\.%([^%]+)%', qs['or'][0])
            if m:
                termo = m.group(1).lower()
                data = [p for p in data if termo in (p['numero'] + ' ' + p['polo_ativo'] + ' ' + p['polo_passivo']).lower()]
        return await J(data)
    if tabela == 'evento_processos':
        return await J([{'processo_id': PID1}, {'processo_id': PID2}])
    if tabela == 'responsaveis_fixos_tipo_tarefa':
        if cenario_atual == 'fixos':
            return await J({'responsaveis': [U2], 'envolvidos': []} if obj else [{'responsaveis': [U2], 'envolvidos': []}])
        return await J(None if obj else [])
    return await J(None if obj else [])

async def auth(route):
    url = route.request.url
    corpo = SESSAO if '/token' in url else USER if url.endswith('/user') else {}
    await route.fulfill(status=200, content_type='application/json', body=json.dumps(corpo))

async def abrir(browser, cenario):
    global cenario_atual
    cenario_atual = cenario
    ctx = await browser.new_context(viewport={'width': 1280, 'height': 1800}, timezone_id='America/Sao_Paulo')
    page = await ctx.new_page()
    page.on('pageerror', lambda e: print('PAGEERROR:', e))
    page.on('console', lambda m: m.type == 'error' and print('CONSOLE ERROR:', m.text))
    await page.route('**/__seletores_parcelamento*', lambda r: r.fulfill(status=200, content_type='text/html', body=HTML))
    await page.route('**/rest/v1/**', rest)
    await page.route('**/auth/v1/**', auth)
    await page.route('**/functions/v1/**', lambda r: r.fulfill(status=200, content_type='application/json', body='{}'))
    await page.route('**/realtime/**', lambda r: r.abort())
    await page.goto(f'http://localhost:8080/__seletores_parcelamento?cenario={cenario}', wait_until='domcontentloaded')
    return page

async def main():
    async with async_playwright() as pw:
        browser = await pw.chromium.launch(headless=True)
        page = await abrir(browser, 'novo')
        try:
            await expect(page.get_by_role('heading', name='Parcelamento', exact=True)).to_be_visible()
            await expect(page.get_by_role('button', name='Selecionar processos', exact=True)).to_be_visible()
            await expect(page.get_by_role('button', name='Selecionar responsáveis ou envolvidos', exact=True)).to_be_visible()
            await expect(page.get_by_role('option', name=re.compile(P1))).to_have_count(0)
            await expect(page.get_by_text(P1, exact=True)).to_have_count(0)
            print('OK: formulário abre compacto, sem as listas abertas')

            await page.get_by_role('button', name='Selecionar processos', exact=True).click()
            busca_processos = page.get_by_role('combobox', name='Buscar processos', exact=True)
            await expect(busca_processos).to_be_visible()
            await page.get_by_role('option', name=re.compile(P1)).click()
            await page.get_by_role('option', name=re.compile(P2)).click()
            await expect(page.get_by_role('button', name=f'Remover processo {P1}', exact=True)).to_be_visible()
            await expect(page.get_by_role('button', name=f'Remover processo {P2}', exact=True)).to_be_visible()
            await page.keyboard.press('Escape')
            await page.get_by_role('button', name=f'Remover processo {P2}', exact=True).click()
            await expect(page.get_by_role('button', name=f'Remover processo {P2}', exact=True)).to_have_count(0)
            await expect(page.get_by_role('button', name=f'Remover processo {P1}', exact=True)).to_be_visible()
            print('OK: dois processos selecionados e remoção individual mantém o outro')

            await page.get_by_role('button', name='Selecionar processos', exact=True).click()
            filtro = page.get_by_role('combobox', name='Filtrar processos por coordenação', exact=True)
            await filtro.click()
            await page.get_by_role('option', name='Coordenação Beta', exact=True).click()
            await expect(page.get_by_role('option', name=re.compile(P3))).to_be_visible()
            await expect(page.get_by_role('option', name=re.compile(P1))).to_have_count(0)
            await busca_processos.fill('999')
            await expect(page.get_by_role('option', name=re.compile(P3))).to_be_visible()
            await expect(page.get_by_role('option', name=re.compile(P4))).to_have_count(0)
            await page.screenshot(path=str(SHOTS / '0_lista_processos.png'))
            await page.get_by_role('option', name=re.compile(P3)).click()
            await page.keyboard.press('Escape')
            print('OK: filtro por coordenação e busca por número funcionam dentro da lista')

            await page.get_by_label(re.compile('Título do Parcelamento')).fill('Parcelamento de teste')
            await page.get_by_label(re.compile('Nº de Parcelas')).fill('2')
            await page.get_by_role('button', name='Criar Parcelamento', exact=True).first.click()
            await expect(page.get_by_text('Selecione pelo menos um responsável ou envolvido.', exact=True)).to_be_visible()
            print('OK: validação de responsável/envolvido continua ativa')

            await page.get_by_role('button', name='Selecionar responsáveis ou envolvidos', exact=True).click()
            busca_pessoas = page.get_by_role('combobox', name='Buscar pessoa', exact=True)
            await expect(busca_pessoas).to_be_visible()
            await busca_pessoas.fill('Felipe')
            await page.get_by_role('option', name=re.compile('Felipe Leite')).click()
            await page.keyboard.press('Escape')
            await expect(page.get_by_role('button', name='Remover Felipe Leite', exact=True)).to_be_visible()
            print('OK: pessoa selecionada pela lista suspensa')

            await page.get_by_role('button', name='Criar Parcelamento', exact=True).first.click()
            await expect(page.get_by_text('Parcelamento criado com 2 parcelas!', exact=True)).to_be_visible()
            evento_write = next(body for table, body in writes if table == 'eventos_agenda')
            links_write = next(body for table, body in writes if table == 'evento_processos')
            pessoas_write = next(body for table, body in writes if table == 'participantes_evento')
            parcelas_write = next(body for table, body in writes if table == 'parcelas_evento')
            assert evento_write['processo_id'] == PID1, evento_write
            assert {row['processo_id'] for row in links_write} == {PID1, PID3}, links_write
            assert {row['usuario_id'] for row in pessoas_write} == {U2}, pessoas_write
            assert len(parcelas_write) == 2, parcelas_write
            print('OK: gravação simulada preserva processos, responsável e duas parcelas')
            await page.screenshot(path=str(SHOTS / '1_seletores.png'))
        except Exception:
            print('FAILED at', page.url)
            print(await page.locator('body').aria_snapshot())
            await page.screenshot(path=str(SHOTS / 'failure.png'))
            raise
        await page.context.close()

        page = await abrir(browser, 'edicao')
        try:
            await expect(page.get_by_role('heading', name='Parcelamento', exact=True)).to_be_visible()
            await expect(page.get_by_role('button', name=f'Remover processo {P1}', exact=True)).to_be_visible()
            await expect(page.get_by_role('button', name=f'Remover processo {P2}', exact=True)).to_be_visible()
            await expect(page.get_by_role('button', name='Remover Felipe Leite', exact=True)).to_be_visible()
            await expect(page.get_by_role('option', name=re.compile(P1))).to_have_count(0)
            print('OK: edição carrega processos e pessoa já vinculados, sem abrir as listas')
            await page.screenshot(path=str(SHOTS / '2_edicao.png'))
        except Exception:
            print('FAILED at', page.url)
            print(await page.locator('body').aria_snapshot())
            await page.screenshot(path=str(SHOTS / 'failure_edicao.png'))
            raise
        await page.context.close()

        page = await abrir(browser, 'fixo')
        try:
            await expect(page.get_by_role('button', name=f'Remover processo {P1}', exact=True)).to_be_visible()
            await expect(page.get_by_role('button', name='Selecionar processos', exact=True)).to_have_count(0)
            print('OK: processo vindo da ficha aparece sem o seletor de busca')
            await page.screenshot(path=str(SHOTS / '3_processo_fixo.png'))
        except Exception:
            print('FAILED at', page.url)
            print(await page.locator('body').aria_snapshot())
            await page.screenshot(path=str(SHOTS / 'failure_fixo.png'))
            raise
        await page.context.close()

        page = await abrir(browser, 'fixos')
        try:
            await expect(page.get_by_text('Felipe Leite', exact=True)).to_be_visible()
            await expect(page.get_by_role('button', name='Remover Felipe Leite', exact=True)).to_have_count(0)
            await expect(page.get_by_label('Responsável obrigatório', exact=True)).to_be_visible()
            print('OK: pessoa fixa da coordenação aparece protegida contra remoção')
        except Exception:
            print('FAILED at', page.url)
            print(await page.locator('body').aria_snapshot())
            await page.screenshot(path=str(SHOTS / 'failure_fixos.png'))
            raise
        await page.context.close()

        page = await abrir(browser, 'painel')
        try:
            await expect(page.get_by_role('button', name='Selecionar processos', exact=True)).to_be_visible()
            await page.get_by_role('button', name='Selecionar processos', exact=True).click()
            await expect(page.get_by_role('option', name=re.compile(P1))).to_be_visible()
            popover = page.get_by_role('dialog').last
            await expect(popover).to_have_css('opacity', '1')
            await page.screenshot(path=str(SHOTS / '4_painel_lateral.png'))
            await page.get_by_role('option', name=re.compile(P1)).click()
            await expect(page.get_by_role('button', name=f'Remover processo {P1}', exact=True)).to_be_visible()
            print('OK: lista de processos funciona sobre o painel lateral direito')
        except Exception:
            print('FAILED at', page.url)
            print(await page.locator('body').aria_snapshot())
            await page.screenshot(path=str(SHOTS / 'failure_painel.png'))
            raise
        await browser.close()

asyncio.run(main())
