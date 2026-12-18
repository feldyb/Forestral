# birou.html deschis direct de pe disc (file://): tabelele AS2007 trebuie să se încarce.
import os
from playwright.sync_api import sync_playwright
R = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
LIB = {'xlsx': R + '/node_modules/xlsx/dist/xlsx.full.min.js'}
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
    ctx = b.new_context(); ctx.route('**/cdnjs.cloudflare.com/**', lambda r: r.fulfill(status=200, content_type='application/javascript', body=open(LIB['xlsx']).read() if 'xlsx' in r.request.url else ''))
    pg = ctx.new_page(); pg.goto('file://' + R + '/birou.html'); pg.wait_for_timeout(2500)
    ok = pg.evaluate('() => !!(window.AS2007 && AS2007.rnd && window.AS2007L && AS2007L.context && document.getElementById("toast").textContent.indexOf("Nu pot") < 0)')
    print('OK  file://: tabelele AS2007 încărcate' if ok else 'EȘEC file://: ' + pg.inner_text('#toast'))
    b.close()
