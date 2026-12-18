# Verificare in Chrome headless a ecranelor Forestral Birou (Task 8-10). CDN-urile se servesc din node_modules.
# Rulare: python3 test/tools/e2e_birou.py (necesită playwright, Chrome la /usr/bin/google-chrome, npm install, datele 5004 în test/date).
import sys, time, subprocess, os, json
from playwright.sync_api import sync_playwright
R = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))); D = R + '/test/date/5004'; OUT = os.path.join(R, 'test', 'e2e-out'); os.makedirs(OUT, exist_ok=True)
LIB = {'xlsx': R + '/node_modules/xlsx/dist/xlsx.full.min.js', 'jspdf.umd': R + '/node_modules/jspdf/dist/jspdf.umd.min.js', 'autotable': R + '/node_modules/jspdf-autotable/dist/jspdf.plugin.autotable.min.js'}
def lib(route):
    u = route.request.url; f = next((v for k, v in LIB.items() if k in u), None)
    route.fulfill(status=200, content_type='application/javascript', body=open(f).read() if f else '')
srv = subprocess.Popen([sys.executable, '-m', 'http.server', '8833'], cwd=R, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1)
rez = {}
def ok(nume, cond, info=''):
    rez[nume] = bool(cond); print(('OK  ' if cond else 'EȘEC') + ' ' + nume + (' — ' + str(info) if info else ''))
try:
    with sync_playwright() as p:
        b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        ctx = b.new_context(accept_downloads=True, viewport={'width': 1366, 'height': 900}, service_workers='allow'); ctx.route('**/cdnjs.cloudflare.com/**', lib)
        pg = ctx.new_page(); errs = []; pg.on('pageerror', lambda e: errs.append(str(e))); pg.on('dialog', lambda d: d.accept())
        pg.goto('http://localhost:8833/birou.html'); pg.wait_for_timeout(800)
        # import os5004a/s.xls + tot5004.dbf
        pg.set_input_files('#o-fis', [D + '/os5004a.xls', D + '/os5004s.xls', D + '/tot5004.dbf']); pg.click('#o-imp'); pg.wait_for_timeout(2500)
        rap = pg.inner_text('#o-rap'); print(rap)
        n = pg.evaluate('() => [Birou.ocol.A.length, Birou.ocol.S.length, Birou.ocol.structura.ups.length]')
        ok('import 790 UA / 2423 elemente / 10 UP', n == [790, 2423, 10], n)
        ok('raport NRUA fără diferențe', 'corespunde pe toate' in rap, rap)
        pg.wait_for_timeout(2300)
        pg.reload(); pg.wait_for_timeout(1500)
        n2 = pg.evaluate('() => Birou.ocol ? [Birou.ocol.cod, Birou.ocol.A.length] : null'); ok('după reîncărcare ocolul e tot acolo', n2 == ['5004', 790], n2)
        pg.click('#meniu a[data-s=ocol]'); pg.set_input_files('#o-fis', [D + '/os5004a.xls', D + '/os5004s.xls']); pg.click('#o-imp'); pg.wait_for_timeout(2500)
        rap2 = pg.inner_text('#o-rap'); ok('reimport: 0 adăugate, 790 identice', '0 UA adăugate, 790 identice, 0 diferite' in rap2, rap2)
        pg.screenshot(path=OUT + '/1-ocol.png')
        # structura UP 4
        pg.click('#meniu a[data-s=structura]'); pg.fill('#s-os', '4'); pg.press('#s-os', 'Tab'); pg.click('[data-sel="4"]'); pg.wait_for_timeout(300); pg.screenshot(path=OUT + '/2-structura.png')
        ok('structura UP 4 are SUP A/E/M/=', pg.evaluate("() => [...document.querySelectorAll('#s-sups input[data-k=sup]')].map(i=>i.value).join(',')") == 'A,E,M,=')
        # culegere: UP 4, UA 58 A, F9
        pg.click('#meniu a[data-s=culegere]'); pg.select_option('#c-up select', '4'); pg.wait_for_timeout(300)
        pg.click('#c-uas tr[data-k="4|58| A"]'); pg.wait_for_timeout(300)
        pg.keyboard.press('F9'); pg.wait_for_timeout(800); pg.screenshot(path=OUT + '/3-culegere.png', full_page=True)
        ok('F9 pe UA 58A: fără diferențe', pg.evaluate('() => Object.keys(Birou._st.dif).length') == 0)
        # UA noua din tastatura cu 2 elemente
        pg.keyboard.press('F2'); pg.wait_for_timeout(300)
        k = pg.evaluate('() => Birou._st.ua'); print('UA nouă', k)
        def scrie(sel, v): pg.fill(sel, str(v)); pg.press(sel, 'Enter')
        a = {'sup': 'M', 'ff': 101, 'spr': 2.5, 'fls': 21, 'gf': 1, 'fct1': '2A', 'alt1': 1200, 'alt2': 1300, 'rlf': 31, 'cnf': 'F', 'exp': 'N', 'inc': 30, 'sol': '3201', 'flr': 21, 'ts': 3311, 'tp': 1311,
             'crti': '1', 'lit': 3, 'drm': 'DE001', 'dst': 10, 'inv': 1, 'str': 2, 'cns': 0.7, 'clp': 2, 'ta': 60, 'reg': 1, 'urg': 0, 'lp1': '57', 'cel1': 'MO', 'cpr1': 10, 'cel': '   0   0   0   0   0'}
        for kk, v in a.items(): scrie(f'[data-a="{kk}"]', v)
        for i, el in enumerate([{'elm': 'MO', 'mrg': 1, 'prov': 'RN', 'prp': 7, 'vrt': 60, 'vit': 3, 'dm': 24, 'hm': 22, 'cp': 2}, {'elm': 'FA', 'mrg': 1, 'prov': 'RN', 'prp': 3, 'vrt': 60, 'ams': 6, 'vit': 3, 'dm': 20, 'hm': 20, 'cp': 2}]):
            pg.keyboard.press('F3'); pg.wait_for_timeout(200)
            for kk, v in el.items(): scrie(f'#c-els tr[data-i="{i}"] [data-e="{kk}"]', v)
        pg.keyboard.press('F9'); pg.wait_for_timeout(800)
        nou = pg.evaluate("() => { const k = Birou._st.ua; return Birou.ocol.S.filter(e => (+e.up)+'|'+(+e.ua1)+'|'+e.ua2 === k).map(e => [e.elm, e.vol, e.cpc, e.hmc]); }")
        ok('UA nouă are ADM din fișele UP-ului', pg.evaluate("() => Birou.ocol.A.find(a => (+a.up)+'|'+(+a.ua1)+'|'+a.ua2 === Birou._st.ua).adm") == 1)
        ok('UA nouă: 2 elemente cu volum calculat', len(nou) == 2 and all(x[1] != '' for x in nou), nou)
        pg.screenshot(path=OUT + '/4-ua-noua.png', full_page=True)
        # validare
        pg.click('#meniu a[data-s=validare]'); pg.click('#v-go'); pg.wait_for_timeout(500); pg.screenshot(path=OUT + '/5-validare.png')
        ok('UA nouă introdusă din tastatură nu are erori', 'Nicio eroare' in pg.inner_text('#v-rez'), pg.inner_text('#v-rez')[:300])
        # liste: stricam o UA -> blocat; reparam -> activ
        pg.evaluate("() => { const a = Birou.ocol.A.find(x => +x.up === 4 && +x.ua1 === 58 && x.ua2 === ' A'); a._ff = a.ff; a.ff = 999; }")
        pg.click('#meniu a[data-s=liste]'); pg.wait_for_timeout(400)
        ok('UP cu eroare: butoanele listelor dezactivate', pg.is_disabled('#l-xls') and pg.is_disabled('[data-x="011"]'))
        pg.evaluate("() => { const a = Birou.ocol.A.find(x => +x.up === 4 && +x.ua1 === 58 && x.ua2 === ' A'); a.ff = a._ff; delete a._ff; }")
        # stergem UA noua ca listele sa compare cu AS2007
        pg.evaluate("() => { const k = Birou._st.ua; Birou.ocol.A = Birou.ocol.A.filter(a => (+a.up)+'|'+(+a.ua1)+'|'+a.ua2 !== k); Birou.ocol.S = Birou.ocol.S.filter(e => (+e.up)+'|'+(+e.ua1)+'|'+e.ua2 !== k); }")
        pg.click('#meniu a[data-s=liste]'); pg.wait_for_timeout(400); pg.screenshot(path=OUT + '/6-liste.png')
        ok('UP corect: butoanele active', not pg.is_disabled('#l-xls'), pg.inner_text('#b-stare'))
        with pg.expect_download() as dl: pg.click('#l-xls')
        dl.value.save_as(OUT + '/liste_500404.xlsx'); ok('toate listele XLS descărcate', os.path.getsize(OUT + '/liste_500404.xlsx') > 10000)
        pg.select_option('#l-mod', 'final')
        with pg.expect_download() as dl: pg.click('#l-pdf')
        dl.value.save_as(OUT + '/liste_500404.pdf'); ok('toate listele PDF descărcate', os.path.getsize(OUT + '/liste_500404.pdf') > 10000)
        txt = subprocess.run(['pdftotext', '-layout', OUT + '/liste_500404.pdf', '-'], capture_output=True, text=True).stdout
        ok('PDF-ul tuturor listelor folosește machetele AS2007 (L011, L21.I)', '(L011) DESCRIERE PARCELARA (SINTEZA)' in txt and '(L21.I)' in txt)
        with pg.expect_download() as dl: pg.click('[data-p="011"]')
        dl.value.save_as(OUT + '/l011.pdf')
        t11 = subprocess.run(['pdftotext', '-layout', OUT + '/l011.pdf', '-'], capture_output=True, text=True).stdout
        o11 = subprocess.run(['pdftotext', '-layout', D + '/l011s.pdf', '-'], capture_output=True, text=True).stdout
        cuv = lambda s: sorted(s.replace(':', ' ').split())
        ok('L011 din Birou are aceleași cuvinte ca originalul AS2007', cuv(t11) == cuv(o11), len(cuv(t11)))
        # prognoza
        pg.click('#meniu a[data-s=prognoza]'); pg.fill('[data-s="A"][data-i="0"]', '1500'); pg.press('[data-s="A"][data-i="0"]', 'Tab'); pg.wait_for_timeout(200)
        ok('prognoza salvată în ocol', pg.evaluate("() => Birou.ocol.prognoza[4].A") == [1500, 0, 0, 0]); pg.screenshot(path=OUT + '/7-prognoza.png')
        # salvare copie + export
        pg.click('#meniu a[data-s=salvare]')
        with pg.expect_download() as dl: pg.click('#z-copie')
        dl.value.save_as(OUT + '/copie.json'); ok('copie JSON', json.load(open(OUT + '/copie.json'))['versiune'] == 1)
        with pg.expect_download() as dl: pg.click('#z-xls')
        dl.value.save_as(OUT + '/os5004a.xls'); ok('export os5004a.xls', os.path.getsize(OUT + '/os5004a.xls') > 100000)
        # ciclu complet: șterge ocolul, restaurează din copie, aceleași liste
        pg.click('#meniu a[data-s=ocol]'); pg.wait_for_timeout(400); pg.click('[data-x="5004"]'); pg.wait_for_timeout(400)
        ok('ocol șters', pg.evaluate('() => Birou.ocol') is None)
        pg.click('#meniu a[data-s=salvare]'); pg.set_input_files('#z-fis', OUT + '/copie.json'); pg.click('#z-rest'); pg.wait_for_timeout(1500)
        ok('restaurat din copie', pg.evaluate('() => Birou.ocol && [Birou.ocol.A.length, Birou.ocol.prognoza[4].A[0]]') == [790, 1500])
        pg.click('#meniu a[data-s=liste]'); pg.select_option('#l-up select', '4'); pg.wait_for_timeout(300)
        with pg.expect_download() as dl: pg.click('#l-xls')
        dl.value.save_as(OUT + '/liste_dupa_restaurare.xlsx')
        import zipfile
        f1 = [zipfile.ZipFile(OUT + '/liste_500404.xlsx').read(n) for n in sorted(zipfile.ZipFile(OUT + '/liste_500404.xlsx').namelist()) if 'worksheets' in n]
        f2 = [zipfile.ZipFile(OUT + '/liste_dupa_restaurare.xlsx').read(n) for n in sorted(zipfile.ZipFile(OUT + '/liste_dupa_restaurare.xlsx').namelist()) if 'worksheets' in n]
        ok('aceleași liste după restaurare', f1 == f2 and len(f1) > 50, len(f1))
        ok('fără erori JS în pagină', not errs, errs)
        # offline: după prima încărcare, fără rețea
        pg.wait_for_function('navigator.serviceWorker && navigator.serviceWorker.controller !== null || true'); pg.reload(); pg.wait_for_timeout(1500)
        ok('service worker activ', pg.evaluate('() => !!navigator.serviceWorker.controller'))
        ctx.set_offline(True); pg.reload(); pg.wait_for_timeout(1500)
        ok('offline: pagina se deschide cu ocolul', pg.evaluate('() => Birou.ocol && Birou.ocol.cod') == '5004')
        pg.click('#meniu a[data-s=liste]'); pg.select_option('#l-up select', '4'); pg.wait_for_timeout(300)
        with pg.expect_download() as dl: pg.click('[data-x="011"]')
        dl.value.save_as(OUT + '/l500404_011_offline.xls'); ok('offline: lista 011 generată', os.path.getsize(OUT + '/l500404_011_offline.xls') > 1000)
        ctx.set_offline(False)
        # stocare blocata
        ctx2 = b.new_context(); ctx2.route('**/cdnjs.cloudflare.com/**', lib); ctx2.add_init_script('Object.defineProperty(window, "indexedDB", {value: undefined});')
        p2 = ctx2.new_page(); p2.goto('http://localhost:8833/birou.html'); p2.wait_for_timeout(800)
        ok('IndexedDB indisponibil: banda roșie vizibilă', p2.is_visible('#banda') and 'nu se pot salva' in p2.inner_text('#banda'))
        p2.screenshot(path=OUT + '/8-fara-stocare.png')
        b.close()
finally: srv.terminate()
print('REZULTAT', sum(rez.values()), '/', len(rez))
