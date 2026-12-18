# Câmpurile UA în ordinea și pe rândurile fișei de descriere tipărite (fotografia din 18.12.2026).
import os, sys, time, subprocess
from playwright.sync_api import sync_playwright
R = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))); D = R + '/test/date/5004'
RANDURI = [
    ['ua1', 'ua2', 'dec1', 'dec2', 'dec3', 'sup', 'ff', 'spr', 'fls', 'gf', 'fct1', 'fct2', 'fct3'],
    ['rlf', 'cnf', 'exp', 'inc', 'alt1', 'alt2', 'sol', 'erz', 'flr', 'ts', 'inv'],
    ['tp', 'crti', 'pol1', 'pol2', 'pol3', 'lit', 'drm', 'dst', 'str', 'cns', 'clp', 'ta', 'reg'],
    ['te', 'ex', 'urg', 'prm', 'nin', 'nid', 'lx1', 'lx2', 'lp1', 'lp2', 'lp3', 'dc1', 'dc2', 'dc3', 'dc4'],
    ['cel1', 'cpr1', 'cel', 'sba', 'so', 'mr', 'ds'],
    ['vs', 'mel1', 'mpr1', 'mel', 'soc', 'rs']]
srv = subprocess.Popen([sys.executable, '-m', 'http.server', '8836'], cwd=R, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1)
rez = []
def ok(n, c, i=''): rez.append(c); print(('OK  ' if c else 'EȘEC') + ' ' + n + (' — ' + str(i) if i else ''))
try:
    with sync_playwright() as p:
        b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        ctx = b.new_context(viewport={'width': 1366, 'height': 900}); XL = open(R + '/node_modules/xlsx/dist/xlsx.full.min.js').read()
        ctx.route('**/cdnjs.cloudflare.com/**', lambda r: r.fulfill(status=200, content_type='application/javascript', body=XL if 'xlsx' in r.request.url else ''))
        pg = ctx.new_page(); errs = []; pg.on('pageerror', lambda e: errs.append(str(e))); pg.on('dialog', lambda d: d.accept())
        pg.goto('http://localhost:8836/birou.html'); pg.wait_for_timeout(800)
        pg.set_input_files('#o-fis', [D + '/os5004a.xls', D + '/os5004s.xls']); pg.click('#o-imp'); pg.wait_for_timeout(2500)
        pg.click('#meniu a[data-s=culegere]'); pg.select_option('#c-up select', '4'); pg.click('#c-uas tr[data-k="4|58| A"]'); pg.wait_for_timeout(300)
        r = pg.evaluate("() => [...document.querySelectorAll('#c-fisa .fisa')].map(f => [...f.querySelectorAll('[data-a]')].map(i => i.dataset.a))")
        ok('câmpurile UA pe rândurile fișei tipărite', r == RANDURI, r)
        # fiecare rând al fișei stă pe o singură linie pe ecran (1366 px)
        linii = pg.evaluate("() => [...document.querySelectorAll('#c-fisa .fisa')].map(f => new Set([...f.querySelectorAll('label')].map(l => Math.round(l.getBoundingClientRect().top))).size)")
        ok('fiecare rând al fișei încape pe o linie', all(n == 1 for n in linii), linii)
        # Enter trece la câmpul următor în ordinea fișei
        pg.click('[data-a="fct3"]'); pg.keyboard.press('Enter')
        ok('Enter după FCT3 duce la RLF (rândul 2)', pg.evaluate("() => document.activeElement.dataset.a") == 'rlf')
        pg.screenshot(path=R + '/test/e2e-out/fisa-ua.png', full_page=True)
        ok('fără erori JS', not errs, errs)
        b.close()
finally: srv.terminate()
sys.exit(0 if all(rez) else 1)
