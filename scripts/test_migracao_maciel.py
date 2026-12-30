import asyncio, base64, json, re, urllib.request
from pathlib import Path
from urllib.parse import urlparse, parse_qs
from playwright.async_api import async_playwright, expect

SHOTS = Path('/tmp/browser/migracao-maciel/screenshots')
XLSX = '/mnt/user-uploads/projects/671ea0fa-b063-4a5f-868c-a7eebee4bc12/Migração_DE_Maciel_PARA_Paixão_C..xlsx'
expect.set_options(timeout=30_000)
module = urllib.request.urlopen('http://localhost:8080/src/hooks/useAgendaUnificada.ts').read().decode()
V = re.search(r'react__oj_named.mjs\?v=([^\"]+)', module).group(1)
CID = 'c548515f-4bf1-4c9f-b8fa-1f85d1765258'
OUTRA = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'
ISABELA = 'b38bf917-6370-48f4-a2fa-40408c43cb45'
GISELE = '6faf6142-eea5-44e0-8ddf-ef5d18263ccc'
PROTEGE = 'caa7d671-0f56-4139-b137-7f259df3ad08'
UID = '11111111-1111-4111-8111-111111111111'
USER = {'id': UID, 'aud': 'authenticated', 'role': 'authenticated', 'email': 'teste@teste.com', 'app_metadata': {}, 'user_metadata': {}, 'created_at': '2026-01-01T00:00:00Z'}

HTML = f'''<!doctype html><html lang="pt-BR"><head><meta charset="utf-8">
<script type="module" src="/@oj/refresh-preamble.js"></script><script type="module" src="/@oj/client.js"></script></head>
<body><div id="root"></div><script type="module">
import React from "/@oj-deps/react__oj_named.mjs?v={V}";
import {{ createRoot }} from "/@oj-deps/react-dom_client__oj_named.mjs?v={V}";
import {{ EnvioLoteProcessosSheet }} from "/src/components/coordenacoes/EnvioLoteProcessosSheet.tsx";
import "/src/index.css?import";
const h = React.createElement;
createRoot(document.getElementById("root")).render(h(EnvioLoteProcessosSheet, {{ open: true, onOpenChange: () => null, coordenacaoId: "{CID}", coordenacaoNome: "Coordenação Dra. Isabela Ribeiro" }}));
</script></body></html>'''

nums_isabela = ['0000936-35.2025.5.10.0005', '0001349-95.2023.5.10.0012']
nums_outras = ['0003215-30.2012.5.02.0083', '0011894-90.2016.5.03.0005', '0010326-65.2015.5.01.0058', '0010852-41.2014.5.15.0005', '0000880-86.2017.5.10.0003', '0000113-91.2017.5.10.0021', '0000658-83.2020.5.10.0013', '0100326-75.2022.5.01.0023']
EXISTENTES = [
    *[{'id': f'10000000-0000-4000-8000-{i:012d}', 'numero': n, 'coordenacao_id': CID, 'cliente_id': PROTEGE} for i, n in enumerate(nums_isabela, 1)],
    *[{'id': f'20000000-0000-4000-8000-{i:012d}', 'numero': n, 'coordenacao_id': OUTRA, 'cliente_id': None} for i, n in enumerate(nums_outras, 1)],
]
CLIENTE_IDS = {'PROAIR': '30000000-0000-4000-8000-000000000001', 'SEG': '30000000-0000-4000-8000-000000000002', 'PROSESP': '30000000-0000-4000-8000-000000000003', 'Marcelo Baptista de Oliveira': '30000000-0000-4000-8000-000000000004'}
processos_criados, clientes_criados, responsaveis, compartilhamentos, vinculos_clientes, patches = [], [], [], [], [], []
seq = 0

def novo_id(numero):
    global seq
    seq += 1
    return f'40000000-0000-4000-8000-{seq:012d}'

async def rest(route):
    req = route.request
    url = req.url
    qs = parse_qs(urlparse(url).query)
    tabela = re.search(r'/rest/v1/(?:rpc/)?([^?]+)', url).group(1)
    obj = 'vnd.pgrst.object' in (req.headers.get('accept') or '')
    async def J(v):
        await route.fulfill(status=200, content_type='application/json', body=json.dumps(v))
    if req.method == 'POST':
        body = json.loads(req.post_data or '{}')
        rows = body if isinstance(body, list) else [body]
        if tabela == 'processos':
            processos_criados.extend(rows)
            return await J([{'id': novo_id(r['numero']), 'numero': r['numero']} for r in rows])
        if tabela == 'clientes':
            clientes_criados.extend(rows)
            return await J({'id': CLIENTE_IDS[rows[0]['nome']]} if obj else [{'id': CLIENTE_IDS[rows[0]['nome']]}])
        if tabela == 'processos_responsaveis':
            responsaveis.extend(rows); return await J([])
        if tabela == 'processos_coordenacoes_responsaveis':
            compartilhamentos.extend(rows); return await J([])
        if tabela == 'clientes_coordenacoes':
            vinculos_clientes.extend(rows); return await J([])
        return await J([])
    if req.method == 'PATCH':
        patches.append((url, json.loads(req.post_data or '{}'))); return await J([])
    if req.method == 'DELETE': return await J([])
    if tabela == 'profiles_basic':
        return await J([{'id': ISABELA, 'nome': 'Isabela Ribeiro'}, {'id': GISELE, 'nome': 'Gisele Santos'}, {'id': UID, 'nome': 'Admin. Paixão Cortes'}])
    if tabela == 'membros_coordenacao': return await J([{'usuario_id': ISABELA}, {'usuario_id': GISELE}])
    if tabela == 'clientes': return await J([{'id': PROTEGE, 'nome': 'Protege S.A. Proteção e Transporte de Valores'}])
    if tabela == 'processos':
        data = EXISTENTES
        if 'numero' in qs and qs['numero'][0].startswith('in.'):
            raw = qs['numero'][0]
            nums = raw[raw.find('(')+1:raw.rfind(')')].split(',')
            data = [p for p in data if p['numero'] in nums]
        return await J(data)
    if tabela in ('clientes_coordenacoes', 'processos_coordenacoes_responsaveis', 'etiquetas', 'ritos_processuais'):
        return await J([])
    return await J(None if obj else [])

async def auth(route):
    await route.fulfill(status=200, content_type='application/json', body=json.dumps(USER))

async def main():
    async with async_playwright() as pw:
        browser = await pw.chromium.launch(headless=True)
        ctx = await browser.new_context(viewport={'width': 1280, 'height': 1800}, timezone_id='America/Sao_Paulo')
        page = await ctx.new_page()
        errors = []
        page.on('pageerror', lambda e: (errors.append(str(e)), print('PAGEERROR:', e)))
        page.on('console', lambda m: m.type == 'error' and print('CONSOLE ERROR:', m.text.split('\n', 1)[0]))
        await page.route('**/__migracao_maciel', lambda r: r.fulfill(status=200, content_type='text/html', body=HTML))
        await page.route('**/rest/v1/**', rest)
        await page.route('**/auth/v1/**', auth)
        try:
            await page.goto('http://localhost:8080/__migracao_maciel', wait_until='domcontentloaded')
            await expect(page.get_by_role('heading', name='Envio em lote de processos', exact=True)).to_be_visible()
            await page.locator('input[type="file"]').set_input_files(XLSX)
            await expect(page.get_by_role('button', name='Enviar 190 processos', exact=True)).to_be_visible()
            await expect(page.get_by_text(re.compile(r'PROSESP \(28\)'))).to_be_visible()
            await expect(page.get_by_text(re.compile(r'PROAIR \(25\)'))).to_be_visible()
            await expect(page.get_by_text(re.compile(r'SEG \(15\)'))).to_be_visible()
            await page.screenshot(path=str(SHOTS / '1_conferencia.png'))
            print('OK: planilha real lida, 190 processos e clientes conferidos')

            await page.get_by_role('button', name='Enviar 190 processos', exact=True).click()
            await expect(page.get_by_text('Criados:', exact=False)).to_be_visible()
            await page.screenshot(path=str(SHOTS / '2_resultado.png'))
            assert len(processos_criados) == 180, len(processos_criados)
            assert {c['nome'] for c in clientes_criados} == set(CLIENTE_IDS), clientes_criados
            assert len(vinculos_clientes) == 5, vinculos_clientes
            assert len(compartilhamentos) == 8, compartilhamentos
            assert len(responsaveis) == 380, len(responsaveis)
            assert len(patches) == 2, patches
            assert {re.search(r'id=eq\.([^&]+)', u).group(1) for u, _ in patches} == {p['id'] for p in EXISTENTES if p['coordenacao_id'] == CID}
            primeiro = next(p for p in processos_criados if p['numero'] == '0001402-08.2025.5.10.0012')
            assert primeiro['cliente_id'] == PROTEGE
            assert primeiro['advogado_responsavel_id'] == ISABELA
            assert primeiro['tribunal'] == 'TRT10'
            assert 'Data de Início: 25/08/2025' in primeiro['observacoes_processo']
            assert 'Estabelecimento: 209 - Brasília - PROTEGE' in primeiro['observacoes_processo']
            assert all(p['coordenacao_id'] == CID and p['status'] == 'ativo' for p in processos_criados)
            print('OK: 180 criados, 2 atualizados, 8 compartilhados, 5 clientes vinculados e 380 responsáveis')
            print('OK: campos, observações, datas e responsável principal conferidos')
            if errors: raise AssertionError(errors)
        except Exception:
            print('FAILED at', page.url)
            print(await page.locator('body').aria_snapshot())
            await page.screenshot(path=str(SHOTS / 'failure.png'))
            raise
        finally:
            await browser.close()

asyncio.run(main())
