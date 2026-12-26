// Test automat al aplicației Windows (rulează Electron pe Linux sub xvfb):  xvfb-run -a node e2e.js
// Importă ocolul 5004 (test/date, negit), exportă L011 în PDF și compară cuvintele cu originalul AS2007.
const { _electron: electron } = require('playwright-core');
require('./pregateste.js');   // web/ = fișierele Birou de acum
const path = require('path'), fs = require('fs'), os = require('os'), { execSync } = require('child_process');
const D = path.join(__dirname, '..', 'test', 'date', '5004');
let esec = 0; const ok = (n, c, i) => { if (!c) esec++; console.log((c ? 'OK   ' : 'EȘEC ') + n + (i ? ' — ' + i : '')); };
(async () => {
  const sal = fs.mkdtempSync(path.join(os.tmpdir(), 'fb-')), date = fs.mkdtempSync(path.join(os.tmpdir(), 'fbu-'));
  const app = await electron.launch({ args: [__dirname, '--no-sandbox', '--user-data-dir=' + date], env: Object.assign({}, process.env, { FORESTRAL_TEST_SALVARE: sal, FORESTRAL_TEST_INCHIDE: 'da' }) });
  const pg = await app.firstWindow(); const err = []; pg.on('pageerror', (e) => err.push(String(e))); pg.on('dialog', (d) => d.accept().catch(() => {}));
  await pg.waitForLoadState('load'); await pg.waitForTimeout(1500);
  ok('fereastra Forestral Birou', (await pg.title()).includes('Birou'), await pg.title());
  ok('bibliotecile merg fără internet (xlsx, jsPDF)', await pg.evaluate(() => !!(window.XLSX && window.jspdf && window.jspdf.jsPDF)));
  await pg.setInputFiles('#o-fis', [D + '/os5004a.xls', D + '/os5004s.xls', D + '/tot5004.dbf']); await pg.click('#o-imp'); await pg.waitForTimeout(5000);
  await pg.click('#meniu a[data-s=structura]'); await pg.fill('#s-os', '4'); await pg.press('#s-os', 'Tab'); await pg.click('[data-sel="4"]'); await pg.waitForTimeout(300);   // ocolul silvic, ca în AS2007
  await pg.click('#meniu a[data-s=liste]'); await pg.waitForTimeout(500);
  await pg.selectOption('#l-up select >> nth=0', '4'); await pg.waitForTimeout(800);   // UP 4 = PDF-urile originale
  await pg.click('[data-p="011"]'); await pg.waitForTimeout(3000);
  const f = fs.readdirSync(sal).find((x) => x.endsWith('.pdf'));
  ok('PDF-ul L011 salvat prin „Salvare ca”', !!f, f);
  if (f) {
    const cuv = (p) => execSync('pdftotext -layout "' + p + '" -').toString().replace(/:/g, ' ').split(/\s+/).filter(Boolean).sort().join(' ');
    ok('L011 la fel ca originalul AS2007', cuv(path.join(sal, f)) === cuv(D + '/l011s.pdf'));
  }
  await app.close();
  const a2 = await electron.launch({ args: [__dirname, '--no-sandbox', '--user-data-dir=' + date] }); const p2 = await a2.firstWindow(); await p2.waitForTimeout(1500);
  ok('datele rămân după repornire', (await p2.evaluate(() => document.body.innerText)).includes('5004'));
  await a2.close();
  // folderul de lucru AS2007 (os/osc/tot .dbf), într-un profil gol
  const R = path.join(__dirname, '..'), XL = require(R + '/node_modules/xlsx'), DB = require(R + '/forestral-dbf.js'), IM = require(R + '/forestral-import.js');
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'as-')), x = IM.dinXls(XL.readFile(D + '/os5004a.xls'), XL.readFile(D + '/os5004s.xls')), w = IM.laDbfAS(x.A, x.S);
  fs.writeFileSync(dir + '/os5004.dbf', DB.scrieDbf({ campuri: DB.STRUCTURA.os, randuri: w.os })); fs.writeFileSync(dir + '/osc5004.dbf', DB.scrieDbf({ campuri: DB.STRUCTURA.osc, randuri: w.osc }));
  fs.copyFileSync(D + '/tot5004.dbf', dir + '/tot5004.dbf');
  const a3 = await electron.launch({ args: [__dirname, '--no-sandbox', '--user-data-dir=' + fs.mkdtempSync(path.join(os.tmpdir(), 'fbu-'))], env: Object.assign({}, process.env, { FORESTRAL_TEST_INCHIDE: 'da' }) }); const p3 = await a3.firstWindow(); await p3.waitForTimeout(1500);
  await p3.setInputFiles('#o-dir', dir); await p3.waitForTimeout(1500); await p3.click('#o-alege-ok'); await p3.waitForTimeout(3000);
  ok('deschide folderul AS2007 (os5004/osc5004/tot5004.dbf)', await p3.evaluate(() => Birou.ocol && Birou.ocol.A.length === 790 && Birou.ocol.structura.ups.length === 10), await p3.innerText('#o-rap'));
  await a3.close();
  ok('fără erori JS', !err.length, err.slice(0, 3).join(' | '));
  process.exit(esec ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
