const test = require('node:test'), assert = require('node:assert'), fs = require('fs');
const XLSX = require('xlsx');
const { req, areDate, fis } = require('./helpers');
const V = () => req('forestral-validare.js');
const sk = { skip: !areDate() };
let _d = null;
function d5004() {
  if (!_d) {
    const D = req('forestral-dbf.js');
    const x = req('forestral-import.js').dinXls(XLSX.readFile(fis('os5004a.xls')), XLSX.readFile(fis('os5004s.xls')));
    _d = { ...x, st: D.structuraDinTot(D.citesteDbf(fs.readFileSync(fis('tot5004.dbf'))).randuri) };
  }
  return { A: JSON.parse(JSON.stringify(_d.A)), S: JSON.parse(JSON.stringify(_d.S)), st: _d.st };
}
const elemente = (S, a) => S.filter((e) => e.up == a.up && e.ua1 == a.ua1 && e.ua2 === a.ua2);
const toate = (e) => e;

test('5004 nu are nicio eroare (toate regulile, fără avertismente)', sk, () => {
  const { A, S, st } = d5004();
  assert.deepStrictEqual(V().valideaza(A, S, st).filter((x) => !x.avertisment), []);
});
test('PEX: TP 5611, MO mrg 3 -> "56 0"', () => assert.equal(V().cheiePEX('5611', 'MO', 3), '56 0'));
test('PEX: TP 9311, PLA mrg 3 -> "91 1"; mrg 2 -> "91 2"', () => { assert.equal(V().cheiePEX('9311', 'PLA', 3), '91 1'); assert.equal(V().cheiePEX('9311', 'PLA', 2), '91 2'); });
test('PEX: ELMMAX SA, mrg 4 -> "SA 0"; mrg 1 -> "95 0"', () => { assert.equal(V().cheiePEX('9511', 'SA', 4), 'SA 0'); assert.equal(V().cheiePEX('9511', 'SA', 1), '95 0'); });
test('PEX: ELMMAX PLY -> "PLY0"', () => assert.equal(V().cheiePEX('9411', 'PLY', 1), 'PLY0'));
test('PEX: ELMMAX TEM -> "02 0"', () => assert.equal(V().cheiePEX('9211', 'TEM', 3), '02 0'));
test('PEX: ELMMAX PI -> "PI 0"; SC -> "SC 0"; DU -> "DU 0"', () => {
  assert.equal(V().cheiePEX('1311', 'PI', 1), 'PI 0'); assert.equal(V().cheiePEX('9611', 'SC', 3), 'SC 0'); assert.equal(V().cheiePEX('9611', 'DU', 3), 'DU 0');
});
test('PEX: TP 9311, MO mrg 5 -> "93 1"; mrg 1 -> "93 2"', () => { assert.equal(V().cheiePEX('9311', 'MO', 5), '93 1'); assert.equal(V().cheiePEX('9311', 'MO', 1), '93 2'); });
test('toate cheile rezultate pe 5004 sunt în CHEI_PEX_VALIDE', sk, () => {
  const { A, S } = d5004(); const bad = [];
  A.filter((a) => +a.fls < 30 && +a.tp > 0).forEach((a) => {
    const e = elemente(S, a); if (!e.length) return; const m = e.reduce((x, y) => (+y.prp > +x.prp ? y : x));
    const k = V().cheiePEX(a.tp, m.elm, m.mrg); if (!V().CHEI_PEX_VALIDE.has(k)) bad.push([a.up, a.ua1, a.tp, m.elm, k]);
  });
  assert.deepStrictEqual(bad, []);
});

const pad = (r) => +r.fls === 11 && r.sup === 'A' && +r.te > 0 && +r.ta > 0;
const CAZURI = [
  [60, 'sup', (r) => +r.fls === 21, (a) => { a.sup = 'A'; }],
  [61, 'reg', pad, (a) => { a.sup = 'Q'; }],
  [62, 'ex', (r) => r.sup === 'E', (a) => { a.ex = 1; }],
  [63, 'prm', pad, (a) => { a.sup = 'G'; a.prm = 0; }],
  [64, 'ex', pad, (a) => { a.ex = (+a.ex % 3) + 1; }],
  [66, 'ua2', pad, (a) => { a.ua2 = 'L1'; }],
  [67, 'ua2', (r) => +r.fls === 32, (a) => { a.ua2 = 'K'; }],
  [68, 'ua2', (r) => +r.fls === 32, (a) => { a.ua2 = 'L'; }],
  [69, 'te', pad, (a) => { a.te = 0; }],
  [70, 'ff', pad, (a) => { a.ff = 501; }],
  [71, 'spr', pad, (a) => { a.spr = 0; }],
  [73, 'fct1', pad, (a) => { a.fct1 = ''; }],
  [74, 'gf', pad, (a) => { a.inc = 40; a.gf = 2; }],
  [75, 'flr', (r) => pad(r) && String(r.tp)[0] === '1', (a) => { a.flr = 0; }],
  [76, 'inv', pad, (a) => { a.inv = 0; }],
  [77, 'crti', pad, (a) => { a.crti = ''; }],
  [78, 'lit', pad, (a) => { a.lit = 0; }],
  [79, 'str', pad, (a) => { a.str = 0; }],
  [80, 'cns', (r) => +r.fls === 15 || +r.fls === 23, (a) => { a.fls = 15; a.cns = 0.5; }],
  [83, 'reg', (r) => +r.fls === 21, (a) => { a.reg = 2; }],
  [84, 'ex', (r) => +r.fls === 21, (a) => { a.ex = 1; }],
  [88, 'inc', pad, (a) => { a.rlf = 31; a.inc = 3; a.exp = ''; }],
  [89, 'exp', pad, (a) => { a.inc = 4; a.exp = 'N'; a.rlf = 11; }],
  [91, 'vol', pad, (a) => { a.inv = 2; }, (e) => { e[0].vol = 2; }],
  [93, 'clp', (r) => pad(r) && r.crti === '2', (a) => { a.clp = 1; }],
  [94, 'ta', pad, (a) => { a.crti = 'C'; a.ta = 30; }],
  [96, 'ta', pad, (a) => { a.str = 4; a.ta = 50; }],
  [97, 'str', pad, (a) => { a.str = 1; }, (e) => { e[0].vrt = 10; e[1].vrt = 100; }],
  [99, 'clp', pad, (a) => { a.clp = 1; }, (e) => { e.forEach((x) => { x.cp = 3; }); }],
  [100, 'ta', pad, (a) => { a.ta = 299; }],
  [102, 'prm', pad, (a) => { a.ex = 1; a.reg = 1; a.lp1 = 'P0'; a.prm = 10; a.nin = 1; a.nid = 0; }],
  [104, 'vrt', pad, (a) => { a.reg = 5; }, (e) => { e[0].elm = 'SC'; e[0].vrt = 70; }],
  [105, 'cal', pad, (a) => { a.ex = 1; }, (e) => { e[0].cal = 0; }],
  [106, 'nin', pad, (a) => { a.prm = 10; a.nin = 0; a.nid = 0; }],
  [107, 'nid', pad, (a) => { a.nin = 1; a.nid = 2; }],
  [108, 'pex1', pad, (a) => { a.lp1 = 'P2'; }, (e) => { e.forEach((x) => { x.pex1 = 0; }); }],
  [111, 'tel', pad, null, (e) => { e.forEach((x) => { x.tel = 1; x.elm = 'FA'; }); }],
  [112, 'prov', pad, null, (e) => { e[0].elm = 'SC'; e[0].prov = 'RN'; }],
  [113, 'prov', pad, null, (e) => { e[0].elm = 'FA'; e[0].mrg = 1; e[0].prov = 'NEC'; }],
  [114, 'prp', pad, null, (e) => { e[0].prp = +e[0].prp + 1; }],
  [115, 'ams', pad, null, (e) => { e[0].prp = 6; e[0].ams = 3; }],
  [116, 'dm', pad, null, (e) => { e[0].hm = 0; e[0].dm = 4; }],
  [117, 'dec1', pad, (a) => { a.dec1 = 10; }],
  [118, 'gf', pad, (a) => { a.gf = 3; }],
  [119, 'lp1', pad, (a) => { a.reg = 1; a.te = +a.ta + 5; a.lp1 = '47'; a.ex = 1; a.urg = 11; }],
  [120, 'fct1', pad, (a) => { a.pol1 = 1; a.pol2 = 1; a.pol3 = 1; a.fct1 = '2A'; a.fct2 = ''; a.fct3 = ''; }],
  [127, 'ts', (r) => +r.fls === 32, (a) => { a.ts = 3311; }],
  [128, 'prm', pad, (a) => { a.sup = 'X'; a.ex = 1; a.prm = 20; }]
];
for (const [nr, camp, alege, modA, modS] of CAZURI) {
  test(`(${nr}) ${camp}: combinația stricată e respinsă`, sk, () => {
    const { A, S, st } = d5004();
    const a = A.find((r) => alege(r) && (modS ? elemente(S, r).length >= 2 : true)); assert.ok(a, 'nu găsesc UA de test');
    if (modA) modA(a); if (modS) modS(elemente(S, a));
    if (a.sup && !st.ups.find((u) => u.up == a.up).sups.some((s) => s.sup === a.sup)) st.ups.find((u) => u.up == a.up).sups.push({ sup: a.sup, spr: 0, cic: 0 });
    const e = V().valideaza(A, S, st, +a.up).filter((x) => x.ua1 == a.ua1 && x.ua2 === a.ua2 && !x.avertisment);
    assert.ok(e.some((x) => x.nr === nr && x.camp === camp), `lipsește (${nr}) ${camp}; am: ${JSON.stringify(e.map((x) => [x.nr, x.camp]))}`);
  });
}
test('avertismentele (90) INC>50 și (124) TG la SUP≠G sunt marcate avertisment', sk, () => {
  const { A, S, st } = d5004(); const a = A.find(pad); a.inc = 55; a.lp2 = 'TG';
  const e = V().valideaza(A, S, st, +a.up).filter((x) => x.ua1 == a.ua1 && x.ua2 === a.ua2);
  assert.ok(e.some((x) => x.nr === 90 && x.avertisment)); assert.ok(e.some((x) => x.nr === 124 && x.avertisment));
  assert.equal(V().stareUP(e.filter((x) => x.avertisment), +a.up), 'corect');
});
