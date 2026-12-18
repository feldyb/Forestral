# Coloanele elementelor de arboret în ordinea fișei de descriere tipărite.
import os, sys, time, subprocess
from playwright.sync_api import sync_playwright
R = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))); D = R + '/test/date/5004'
FISA = ['ELM', 'MRG', 'VRT', 'PRP', 'DM', 'HM', 'M', 'CP', 'AMS', 'ELG', 'VIT', 'TEL', 'CAL', 'VOL', 'CRS', 'PEX1', 'PEX2', 'PEX3', 'PROV']
srv = subprocess.Popen([sys.executable, '-m', 'http.server', '8835'], cwd=R, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1)
try:
    with sync_playwright() as p:
        b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        ctx = b.new_context(); XL = open(R + '/node_modules/xlsx/dist/xlsx.full.min.js').read()
        ctx.route('**/cdnjs.cloudflare.com/**', lambda r: r.fulfill(status=200, content_type='application/javascript', body=XL if 'xlsx' in r.request.url else ''))
        pg = ctx.new_page(); pg.on('dialog', lambda d: d.accept()); pg.goto('http://localhost:8835/birou.html'); pg.wait_for_timeout(800)
        pg.set_input_files('#o-fis', [D + '/os5004a.xls', D + '/os5004s.xls']); pg.click('#o-imp'); pg.wait_for_timeout(2500)
        pg.click('#meniu a[data-s=culegere]'); pg.select_option('#c-up select', '4'); pg.click('#c-uas tr[data-k="4|58| A"]'); pg.wait_for_timeout(300)
        cap = pg.evaluate("() => [...document.querySelectorAll('#c-els tr:first-child th')].map(t => t.textContent.trim()).filter(Boolean)")
        ok = cap[:len(FISA)] == FISA
        print(('OK  ' if ok else 'EȘEC') + ' ordinea coloanelor elementelor ca în fișă: ' + ' '.join(cap))
        b.close()
finally: srv.terminate()
