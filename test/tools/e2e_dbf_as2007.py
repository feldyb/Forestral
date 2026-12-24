# Birou: deschide folderul AS2007 (os/osc/tot .dbf) și exportă os/osc .dbf pentru „Import UP selectat” din AS2007.
import os, sys, time, subprocess, shutil, tempfile
from playwright.sync_api import sync_playwright
R = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))); D = R + '/test/date/5004'
sys.path.insert(0, R)
srv = subprocess.Popen([sys.executable, '-m', 'http.server', '8839'], cwd=R, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1)
rez = []
def ok(n, c, i=''): rez.append(bool(c)); print(('OK  ' if c else 'EȘEC') + ' ' + n + (' — ' + str(i) if i else ''))
LIB = {'xlsx': R + '/node_modules/xlsx/dist/xlsx.full.min.js', 'jspdf.umd': R + '/node_modules/jspdf/dist/jspdf.umd.min.js', 'autotable': R + '/node_modules/jspdf-autotable/dist/jspdf.plugin.autotable.min.js'}
def lib(route):
    u = route.request.url; f = next((v for k, v in LIB.items() if k in u), None)
    route.fulfill(status=200, content_type='application/javascript', body=open(f).read() if f else '')
try:
    with sync_playwright() as p:
        b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        ctx = b.new_context(accept_downloads=True, viewport={'width': 1366, 'height': 900}); ctx.route('**/cdnjs.cloudflare.com/**', lib)
        ctx.add_init_script('delete window.showDirectoryPicker;')   # descărcare clasică, verificabilă
        pg = ctx.new_page(); errs = []; pg.on('pageerror', lambda e: errs.append(str(e))); pg.on('dialog', lambda d: d.accept())
        pg.goto('http://localhost:8839/birou.html'); pg.wait_for_timeout(800)
        # 1. din .xls -> export os5004.dbf / osc5004.dbf
        pg.set_input_files('#o-fis', [D + '/os5004a.xls', D + '/os5004s.xls', D + '/tot5004.dbf']); pg.click('#o-imp'); pg.wait_for_timeout(3000)
        na = pg.evaluate('() => Birou.ocol.A.length'); ns = pg.evaluate('() => Birou.ocol.S.length')
        pg.click('#meniu a[data-s=salvare]'); pg.wait_for_timeout(300)
        out = tempfile.mkdtemp()
        dls = []; pg.on('download', lambda d: dls.append(d)); pg.click('#z-dbf'); pg.wait_for_timeout(2500)
        for d in dls: d.save_as(out + '/' + d.suggested_filename)
        ok('export pentru AS2007: os5004.dbf și osc5004.dbf', sorted(os.listdir(out)) == ['os5004.dbf', 'osc5004.dbf'], os.listdir(out))
        shutil.copy(D + '/tot5004.dbf', out + '/tot5004.dbf'); open(out + '/altceva.txt', 'w').write('x')
        # 2. ocol nou din folderul AS2007 (alt browser = fără date)
        ctx2 = b.new_context(viewport={'width': 1366, 'height': 900}); ctx2.route('**/cdnjs.cloudflare.com/**', lib)
        p2 = ctx2.new_page(); p2.on('pageerror', lambda e: errs.append(str(e))); p2.on('dialog', lambda d: d.accept())
        p2.goto('http://localhost:8839/birou.html'); p2.wait_for_timeout(800)
        p2.set_input_files('#o-dir', out); p2.wait_for_timeout(3000)
        rap = p2.inner_text('#o-rap')
        ok('folderul AS2007 se citește: fișe, elemente, structură', p2.evaluate('() => Birou.ocol && Birou.ocol.cod') == '5004' and p2.evaluate('() => Birou.ocol.A.length') == na and p2.evaluate('() => Birou.ocol.S.length') == ns and p2.evaluate('() => Birou.ocol.structura.ups.length') == 10, rap)
        ok('valorile calculate vin din osc', p2.evaluate("() => Birou.ocol.S.some(e => e.dmc > 0 && e.vextc > 0)"))
        ok('fișierele străine din folder sunt ignorate', 'altceva' not in rap, rap)
        ok('fără erori JS', not errs, errs)
        b.close()
finally: srv.terminate()
sys.exit(0 if all(rez) else 1)
