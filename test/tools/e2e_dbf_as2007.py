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
        p2.set_input_files('#o-dir', out); p2.wait_for_timeout(1500); p2.click('#o-alege-ok'); p2.wait_for_timeout(3000)
        rap = p2.inner_text('#o-rap')
        ok('folderul AS2007 se citește: fișe, elemente, structură', p2.evaluate('() => Birou.ocol && Birou.ocol.cod') == '5004' and p2.evaluate('() => Birou.ocol.A.length') == na and p2.evaluate('() => Birou.ocol.S.length') == ns and p2.evaluate('() => Birou.ocol.structura.ups.length') == 10, rap)
        ok('valorile calculate vin din osc', p2.evaluate("() => Birou.ocol.S.some(e => e.dmc > 0 && e.vextc > 0)"))
        ok('fișierele străine din folder sunt ignorate', 'altceva' not in rap, rap)
        # 3. folder cu două ocoale: alegi ocolul și UP-urile din listă
        subprocess.run(['node', '-e', """
const fs=require('fs'),D=require('./forestral-dbf.js'),I=require('./forestral-import.js'),o=process.argv[1];
const os=D.citesteDbf(fs.readFileSync(o+'/os5004.dbf')).randuri.filter(r=>r.UP===4), osc=D.citesteDbf(fs.readFileSync(o+'/osc5004.dbf')).randuri.filter(r=>r.UP===4);
fs.writeFileSync(o+'/os5099.dbf',D.scrieDbf({campuri:D.STRUCTURA.os,randuri:os}));fs.writeFileSync(o+'/osc5099.dbf',D.scrieDbf({campuri:D.STRUCTURA.osc,randuri:osc}));""", out], cwd=R, check=True)
        ctx3 = b.new_context(viewport={'width': 1366, 'height': 900}); ctx3.route('**/cdnjs.cloudflare.com/**', lib)
        p3 = ctx3.new_page(); p3.on('pageerror', lambda e: errs.append(str(e))); p3.on('dialog', lambda d: (errs.append('dialog: ' + d.message), d.dismiss()))
        p3.goto('http://localhost:8839/birou.html'); p3.wait_for_timeout(800)
        p3.set_input_files('#o-dir', out); p3.wait_for_timeout(2000)
        p3.screenshot(path=R + '/test/e2e-out/alege-ocol-up.png')
        oc = p3.evaluate("() => [...document.querySelectorAll('#o-alege [name=ocol]')].map(i => i.value)")
        ok('lista ocoalelor din folder', oc == ['5004', '5099'], oc)
        ups = p3.evaluate("() => [...document.querySelectorAll('#o-alege [data-up]:not([hidden])')].map(i => i.dataset.up)")
        ok('lista UP-urilor ocolului ales (5004, din tot și os)', ups == ['1', '2', '3', '4', '5', '6', '7', '8', '9', '10'], ups)
        ok('fiecare UP arată câte UA are', '62 UA' in p3.inner_text('#o-alege'), p3.inner_text('#o-alege')[:300])
        p3.click('#o-alege [data-ups=niciunul]'); p3.check('#o-alege [data-up="4"]'); p3.check('#o-alege [data-up="2"]')
        p3.click('#o-alege-ok'); p3.wait_for_timeout(2500)
        ok('se importă doar UP-urile bifate', p3.evaluate('() => Birou.ocol.cod') == '5004' and p3.evaluate('() => [...new Set(Birou.ocol.A.map(a => a.up))].sort((a,b)=>a-b).join()') == '2,4', p3.evaluate('() => [...new Set(Birou.ocol.A.map(a => a.up))].join()'))
        ok('structura doar pentru UP-urile bifate', p3.evaluate('() => Birou.ocol.structura.ups.map(u => u.up).sort((a,b)=>a-b).join()') == '2,4')
        p3.set_input_files('#o-dir', out); p3.wait_for_timeout(1500)
        p3.check('#o-alege [name=ocol][value="5099"]'); p3.wait_for_timeout(300)
        ups2 = p3.evaluate("() => [...document.querySelectorAll('#o-alege [data-up]:not([hidden])')].map(i => i.dataset.up)")
        ok('alt ocol → lista lui de UP-uri', ups2 == ['4'], ups2)
        ok('fără erori JS', not errs, errs)
        b.close()
finally: srv.terminate()
sys.exit(0 if all(rez) else 1)
