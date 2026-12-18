const test = require('node:test'), assert = require('node:assert');
const XLSX = require('xlsx');
const { req, areDate, fis } = require('./helpers');
const C = () => req('forestral-culegere.js');
const sk = { skip: !areDate() };
const CALC = ['cpc', 'hmc', 'dmc', 'vol', 'crsc', 'vexpr', 'vextc', 'vexig', 'vexra', 'vexcu'];
const date = () => req('forestral-import.js').dinXls(XLSX.readFile(fis('os5004a.xls')), XLSX.readFile(fis('os5004s.xls')));
const els = (S, a) => S.filter((e) => e.up == a.up && e.ua1 == a.ua1 && e.ua2 === a.ua2);

test('calculeaza reface câmpurile calculate șterse ale unei UA din 5004 (INV=1)', sk, () => {
  const { A, S } = date();
  const a = A.find((r) => +r.up === 4 && +r.inv === 1 && els(S, r).length >= 3 && els(S, r).some((e) => +e.vexpr > 0 || +e.vextc > 0));
  const orig = els(S, a), gol = orig.map((e) => { const x = { ...e }; CALC.forEach((k) => { x[k] = ''; }); return x; });
  const r = C().calculeaza(a, gol);
  r.s.forEach((e, i) => CALC.forEach((k) => assert.equal(+e[k], +orig[i][k], `${a.ua1}${a.ua2} ${e.elm} ${k}`)));
  assert.deepStrictEqual(r.diferente, []);
});
test('o UA neatinsă din 5004 nu are diferențe față de calcul', sk, () => {
  const { A, S } = date(); const a = A.find((r) => +r.up === 4 && +r.inv === 1 && els(S, r).length >= 2);
  assert.deepStrictEqual(C().calculeaza(a, els(S, a)).diferente, []);
});
test('o valoare introdusă diferită de calcul e raportată și nu e suprascrisă', sk, () => {
  const { A, S } = date(); const a = A.find((r) => +r.up === 4 && +r.inv === 1 && els(S, r).length >= 2);
  const e = els(S, a).map((x) => ({ ...x })); const vechi = +e[0].cpc; e[0].cpc = vechi + 1;
  const r = C().calculeaza(a, e);
  assert.equal(+r.s[0].cpc, vechi + 1);
  assert.deepStrictEqual(r.diferente.map((d) => [d.elm, d.camp, d.calculat]), [[e[0].elm, 'cpc', vechi]]);
});
test('nu modifică obiectele primite', sk, () => {
  const { A, S } = date(); const a = A.find((r) => +r.up === 4 && els(S, r).length >= 2);
  const e = els(S, a).map((x) => ({ ...x, vol: '' })); const copie = JSON.stringify(e);
  C().calculeaza(a, e); assert.equal(JSON.stringify(e), copie);
});
