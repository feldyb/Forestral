const test = require('node:test'), assert = require('node:assert'), fs = require('fs');
const XLSX = require('xlsx');
const { req, areDate, fis } = require('./helpers');
const I = () => req('forestral-import.js');
const wb = (f) => XLSX.readFile(fis(f));
const rescrie = (w) => XLSX.read(XLSX.write(w, { bookType: 'biff8', type: 'buffer' }));
const struct5004 = () => { const D = req('forestral-dbf.js'); return D.structuraDinTot(D.citesteDbf(fs.readFileSync(fis('tot5004.dbf'))).randuri); };
const os5004 = () => I().dinXls(wb('os5004a.xls'), wb('os5004s.xls'));
const sk = { skip: !areDate() };

test('os5004: 790 UA, 2423 elemente, NRUA pe UP ca în tot5004', sk, () => {
  const { A, S } = os5004();
  assert.equal(A.length, 790); assert.equal(S.length, 2423);
  assert.deepStrictEqual(I().verificaNrUA(struct5004(), A), []);
});
test('antetele sunt minuscule, numerele rămân numere, ua2 cu spațiu în față se păstrează', sk, () => {
  const { A, S } = os5004();
  assert.equal(typeof A[0].spr, 'number'); assert.ok('ua1' in A[0] && !('UA1' in A[0]));
  assert.ok(A.some((r) => /^ [A-Z]$/.test(r.ua2))); assert.ok(S.some((r) => /^ [A-Z]$/.test(r.ua2)));
});
test('export -> reimport dă aceleași A și S, cu numele os5004a/s.xls', sk, () => {
  const x = os5004(); const w = I().laXls(x.A, x.S, '5004');
  assert.equal(w.numeA, 'os5004a.xls'); assert.equal(w.numeS, 'os5004s.xls');
  assert.deepStrictEqual(I().dinXls(rescrie(w.a), rescrie(w.s)), x);
});
test('exportul păstrează ordinea coloanelor AS2007', sk, () => {
  const x = os5004(); const w = I().laXls(x.A, x.S, '5004');
  const cap = (b) => XLSX.utils.sheet_to_json(b.Sheets[b.SheetNames[0]], { header: 1 })[0];
  assert.deepStrictEqual(cap(w.a), cap(wb('os5004a.xls'))); assert.deepStrictEqual(cap(w.s), cap(wb('os5004s.xls')));
});
test('fișa telefonului importată dă aceleași A/S ca fisaLaAS', () => {
  const data = require('./fixtures/fisa-5004-up4.json'); const ref = require('./fixtures/fisa-5004-up4.as.json');
  assert.deepStrictEqual(JSON.parse(JSON.stringify(I().dinFiseTelefon([{ data }]))), { A: [ref.a], S: ref.s });
});
test('verificaNrUA raportează UP-ul cu o UA lipsă', sk, () => {
  const { A } = os5004(); const k = A.findIndex((r) => r.up == 4);
  assert.deepStrictEqual(I().verificaNrUA(struct5004(), A.filter((r, i) => i !== k)), [{ up: 4, asteptat: 62, gasit: 61 }]);
});
test('cheieUA deosebește " A" de "A"', () => {
  assert.notEqual(I().cheieUA({ up: 4, ua1: 58, ua2: ' A' }), I().cheieUA({ up: 4, ua1: 58, ua2: 'A' }));
  assert.equal(I().cheieUA({ up: '4', ua1: '58', ua2: ' A' }), I().cheieUA({ up: 4, ua1: 58, ua2: ' A' }));
});
