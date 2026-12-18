// Desenează o listă (sau toate) pentru ocolul 5004, UP 4, după machetele AS2007: node test/tools/randeaza-lista.js <cod|toate> <dir_iesire>
const path = require('path'), fs = require('fs');
const R = path.join(__dirname, '..', '..'); const X = require('xlsx');
const { jsPDF } = require('jspdf');
const AS = require(R + '/as2007.js'); AS.init(require(R + '/as2007_data.json'));
const L = require(R + '/as2007-liste.js'); L.init(AS);
const I = require(R + '/forestral-import.js'), FA = require(R + '/forestral-as.js'), PL = require(R + '/as2007-pdf-liste.js');
const machete = require(R + '/as2007_machete.json');
const D = path.join(R, 'test/date/5004');
const { A, S } = I.dinXls(X.readFile(D + '/os5004a.xls'), X.readFile(D + '/os5004s.xls'));
const p = { ocol: '5004', os: '4', up: 4, cic: { A: 100 } };
const ctx = L.context(A, S, p);
const [cod, out] = process.argv.slice(2); fs.mkdirSync(out, { recursive: true });
for (const [c] of FA.LISTE.filter(([c]) => cod === 'toate' || c === cod)) {
  let t; try { t = L.lista(c, ctx); } catch (e) { console.log(c, 'eroare listă', e.message); continue; }
  try { const doc = PL.pdf(jsPDF, c, t, p, machete); if (!doc) { console.log(c, 'fără machetă'); continue; } fs.writeFileSync(path.join(out, c + '.pdf'), Buffer.from(doc.output('arraybuffer'))); }
  catch (e) { console.log(c, 'eroare desen', e.stack.split('\n').slice(0, 3).join(' | ')); }
}
