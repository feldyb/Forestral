# Telefon (Chrome Android nu are showSaveFilePicker): salvarea fișei cere numele și locul, nu descarcă pe tăcute.
import os, sys, time, subprocess
from playwright.sync_api import sync_playwright
R = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
srv = subprocess.Popen([sys.executable, '-m', 'http.server', '8837'], cwd=R, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1)
rez = []
def ok(n, c, i=''): rez.append(bool(c)); print(('OK  ' if c else 'EȘEC') + ' ' + n + (' — ' + str(i) if i else ''))
try:
    with sync_playwright() as p:
        b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        ctx = b.new_context(accept_downloads=True, viewport={'width': 400, 'height': 800}, is_mobile=True, has_touch=True)
        ctx.route('**/cdnjs.cloudflare.com/**', lambda r: r.fulfill(status=200, content_type='application/javascript', body=''))
        ctx.add_init_script('delete window.showSaveFilePicker;')
        pg = ctx.new_page(); errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
        pg.goto('http://localhost:8837/index.html'); pg.wait_for_timeout(1200)
        pg.evaluate("() => manualSave()"); pg.wait_for_timeout(300)
        dlg = pg.locator('#salv-dlg')
        ok('apare fereastra de salvare cu numele fișierului', dlg.is_visible() and pg.input_value('#salv-nume').startswith('fisa_UP'))
        pg.fill('#salv-nume', 'fisa_proba')
        with pg.expect_download() as dl: pg.click('#salv-desc')
        ok('descărcarea folosește numele ales (.json adăugat)', dl.value.suggested_filename == 'fisa_proba.json', dl.value.suggested_filename)
        ok('fereastra se închide', not dlg.is_visible())
        pg.evaluate("() => manualSave()"); pg.wait_for_timeout(200); pg.click('#salv-renunt'); pg.wait_for_timeout(200)
        ok('Renunță închide fără descărcare', not dlg.is_visible())
        ok('fără erori JS', not errs, errs)
        b.close()
finally: srv.terminate()
sys.exit(0 if all(rez) else 1)
