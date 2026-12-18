// Teste pentru constatările reviziei finale (validare).
const test = require('node:test'), assert = require('node:assert'), fs = require('fs');
const XLSX = require('xlsx');
const { req, areDate, fis } = require('./helpers');
const V = () => req('forestral-validare.js');
const sk = { skip: !areDate() };
const date = () => { const D = req('forestral-dbf.js'); const x = req('forestral-import.js').dinXls(XLSX.readFile(fis('os5004a.xls')), XLSX.readFile(fis('os5004s.xls'))); return { ...x, st: D.structuraDinTot(D.citesteDbf(fs.readFileSync(fis('tot5004.dbf'))).randuri) }; };

test('(1) UP absent din structură: SUP completat dă eroarea (1)', sk, () => {
  const { A, S } = date();
  const e = V().valideaza(A, S, { ups: [] }, 4).filter((x) => x.nr === 1);
  assert.ok(e.length > 0 && e.every((x) => x.camp === 'sup'));
});
test('(60) FLS=11 cu SUP necompletat e respins', sk, () => {
  const { A, S, st } = date(); const a = A.find((r) => +r.fls === 11 && r.sup === 'A'); a.sup = '';
  assert.ok(V().valideaza(A, S, st, +a.up).some((x) => x.nr === 60 && x.ua1 == a.ua1 && x.ua2 === a.ua2));
});
test('(60) FLS=21, SUP=K, FCT1≠5H e respins', sk, () => {
  const { A, S, st } = date(); const a = A.find((r) => +r.fls === 21 && r.sup === 'M');
  a.sup = 'K'; a.fct1 = '2A'; st.ups.find((u) => u.up == a.up).sups.push({ sup: 'K', spr: 0, cic: 0 });
  assert.ok(V().valideaza(A, S, st, +a.up).some((x) => x.nr === 60 && x.camp === 'fct1' && x.ua1 == a.ua1 && x.ua2 === a.ua2));
});
test('5004 rămâne fără erori după completarea regulii (60)', sk, () => {
  const { A, S, st } = date(); assert.deepStrictEqual(V().valideaza(A, S, st).filter((x) => !x.avertisment), []);
});
test('(60) SUP=E cu o categorie din lista SUP M (2A) e respins', sk, () => {
  const { A, S, st } = date(); const a = A.find((r) => +r.fls === 21 && r.sup === 'E'); a.fct1 = '2A';
  assert.ok(V().valideaza(A, S, st, +a.up).some((x) => x.nr === 60 && x.camp === 'fct1' && x.ua1 == a.ua1 && x.ua2 === a.ua2));
});
