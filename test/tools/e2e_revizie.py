# Verificări în browser pentru constatările reviziei finale (Forestral Birou).
# Rulare: python3 test/tools/e2e_revizie.py (playwright, Chrome la /usr/bin/google-chrome, npm install, date 5004 în test/date).
import sys, time, subprocess, os, json
from playwright.sync_api import sync_playwright
R = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))); D = R + '/test/date/5004'; OUT = os.path.join(R, 'test', 'e2e-out'); os.makedirs(OUT, exist_ok=True)
LIB = {'xlsx': R + '/node_modules/xlsx/dist/xlsx.full.min.js', 'jspdf.umd': R + '/node_modules/jspdf/dist/jspdf.umd.min.js', 'autotable': R + '/node_modules/jspdf-autotable/dist/jspdf.plugin.autotable.min.js'}
def lib(route):
    u = route.request.url; f = next((v for k, v in LIB.items() if k in u), None)
    route.fulfill(status=200, content_type='application/javascript', body=open(f).read() if f else '')
srv = subprocess.Popen([sys.executable, '-m', 'http.server', '8834'], cwd=R, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1)
rez = {}
def ok(nume, cond, info=''):
    rez[nume] = bool(cond); print(('OK  ' if cond else 'EȘEC') + ' ' + nume + (' — ' + str(info) if info else ''))
try:
    with sync_playwright() as p:
        b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        ctx = b.new_context(viewport={'width': 1366, 'height': 900}); ctx.route('**/cdnjs.cloudflare.com/**', lib)
        pg = ctx.new_page(); errs = []; pg.on('pageerror', lambda e: errs.append(str(e))); pg.on('dialog', lambda d: d.accept())
        pg.goto('http://localhost:8834/birou.html'); pg.wait_for_timeout(800)
        pg.set_input_files('#o-fis', [D + '/os5004a.xls', D + '/os5004s.xls', D + '/tot5004.dbf']); pg.click('#o-imp'); pg.wait_for_timeout(2500)
        pg.click('#meniu a[data-s=structura]'); pg.fill('#s-os', '4'); pg.press('#s-os', 'Tab')
        # Critic 1: un rând eco în UP 5 nu blochează listele UP 4
        pg.click('#meniu a[data-s=eco]'); pg.select_option('#e-up select', '5'); pg.click('#e-add'); pg.wait_for_timeout(200)
        pg.fill('#e-t input[data-k=ts]', '3311'); pg.press('#e-t input[data-k=ts]', 'Tab')
        pg.click('#meniu a[data-s=liste]'); pg.select_option('#l-up select', '4'); pg.wait_for_timeout(400)
        ok('C1 eco în alt UP: listele UP 4 rămân active', not pg.is_disabled('#l-xls'), pg.inner_text('#b-stare'))
        # I8: validare UP 4, apoi selector pe UP 5 -> rezultatul e al UP 5
        pg.click('#meniu a[data-s=validare]'); pg.select_option('#v-up select', '4'); pg.click('#v-go'); pg.wait_for_timeout(300)
        pg.select_option('#v-up select', '5'); pg.wait_for_timeout(400)
        ok('I8 validarea arată UP-ul selectat', 'UP 5' in pg.inner_text('#v-rez') and pg.evaluate('() => (Birou._st.erori || {}).up') == 5, pg.inner_text('#v-rez')[:120])
        # I2: UA nouă cu litera B la FLS=21 -> ' B'
        pg.click('#meniu a[data-s=culegere]'); pg.select_option('#c-up select', '4'); pg.keyboard.press('F2'); pg.wait_for_timeout(300)
        pg.fill('[data-a=ua2]', 'B'); pg.press('[data-a=ua2]', 'Tab'); pg.fill('[data-a=fls]', '21'); pg.press('[data-a=fls]', 'Tab'); pg.wait_for_timeout(200)
        ok('I2 UA2 „B” cu FLS=21 devine „ B”', pg.evaluate("() => JSON.stringify(Birou._st.ua)").endswith('| B"'), pg.evaluate('() => Birou._st.ua'))
        # I3: valoare tastată + F9 fără Enter
        pg.click('#c-uas tr[data-k="4|58| A"]'); pg.wait_for_timeout(300)
        pg.fill('#c-els tr[data-i="0"] [data-e="dm"]', '77'); pg.keyboard.press('F9'); pg.wait_for_timeout(800)
        st = pg.evaluate("() => { const e = Birou.ocol.S.filter(x => +x.up === 4 && +x.ua1 === 58 && x.ua2 === ' A')[0]; return [e.dm, document.querySelector('#c-els tr[data-i=\"0\"] [data-e=\"dm\"]').value]; }")
        ok('I3 F9 folosește valoarea tastată (date = ecran = 77)', st == [77, '77'], st)
        # I5: modificare și schimbarea imediată a ocolului -> modificarea nu se pierde
        pg.fill('[data-a=tp]', '1111'); pg.press('[data-a=tp]', 'Tab')
        pg.evaluate("async () => { const o = ForestralDB.ocolNou({ cod: '9999' }); const d = await ForestralDB.deschide(ForestralDB.indexedDB()); await d.scrie(o); }")
        pg.click('#meniu a[data-s=ocol]'); pg.wait_for_timeout(300); pg.click('[data-d="9999"]'); pg.wait_for_timeout(500)
        tp = pg.evaluate("async () => { const d = await ForestralDB.deschide(ForestralDB.indexedDB()); const o = await d.citeste('5004'); return o.A.find(x => +x.up === 4 && +x.ua1 === 58 && x.ua2 === ' A').tp; }")
        ok('I5 schimbarea ocolului salvează întâi modificările', tp == 1111, tp)
        # I4: conflicte rămase nu se aplică altui ocol
        pg.click('#meniu a[data-s=ocol]'); pg.click('[data-d="5004"]'); pg.wait_for_timeout(500)
        pg.click('#meniu a[data-s=ocol]'); pg.set_input_files('#o-fis', [D + '/os5004a.xls', D + '/os5004s.xls']); pg.click('#o-imp'); pg.wait_for_timeout(2500)
        n_conf = pg.evaluate('() => Birou._st.conflicte.length'); print('conflicte după reimport:', n_conf)
        pg.click('[data-d="9999"]'); pg.wait_for_timeout(500)
        ok('I4 deschiderea altui ocol golește conflictele', n_conf > 0 and pg.evaluate('() => Birou._st.conflicte.length') == 0)
        # M2: HTML din copie JSON nu se interpretează
        o = ForestralJSON = {'versiune': 1, 'cod': '7777', 'os': '1', 'denumire': 'x', 'structura': {'ups': [{'up': '<img id=xss1 src=x>', 'anj': 0, 'anjv': 0, 'nrua': 0, 'sprt': 0, 'stare': 0, 'period': 1, 'sups': []}]},
                             'eco': [], 'A': [{'up': 1, 'ua1': 1, 'ua2': '', 'sup': 'A'}], 'S': [], 'prognoza': {'1': {'A': ['"><img id=xss2 src=x>', 0, 0, 0]}}, 'modificat': None, 'salvatFisier': None}
        json.dump(o, open(OUT + '/xss.json', 'w'))
        pg.click('#meniu a[data-s=ocol]'); pg.set_input_files('#o-fis', OUT + '/xss.json'); pg.click('#o-imp'); pg.wait_for_timeout(800)
        pg.click('#meniu a[data-s=structura]'); pg.wait_for_timeout(200); pg.click('#meniu a[data-s=prognoza]'); pg.wait_for_timeout(200)
        ok('M2 HTML din JSON nu creează elemente', pg.evaluate("() => !document.getElementById('xss1') && !document.getElementById('xss2')"))
        # M3: ștergerea ocolului deschis nu e anulată de salvarea automată
        pg.click('#meniu a[data-s=ocol]'); pg.wait_for_timeout(300); pg.click('[data-d="9999"]'); pg.wait_for_timeout(300)
        pg.evaluate('() => Birou.marcheazaModificat()'); pg.click('#meniu a[data-s=ocol]'); pg.wait_for_timeout(300); pg.click('[data-x="9999"]'); pg.wait_for_timeout(3000)
        ok('M3 ocolul șters nu reapare', pg.evaluate("async () => { const d = await ForestralDB.deschide(ForestralDB.indexedDB()); return await d.citeste('9999'); }") is None)
        ok('fără erori JS', not errs, errs)
        b.close()
finally: srv.terminate()
print('REZULTAT', sum(rez.values()), '/', len(rez))
