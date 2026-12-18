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
const erori = (e) => e.filter((x) => !x.avertisment);
const ua = (A, f) => A.find(f);
const elemente = (S, a) => S.filter((e) => e.up == a.up && e.ua1 == a.ua1 && e.ua2 === a.ua2);
const padure = (r) => +r.fls === 11 && r.sup === 'A' && +r.te > 0 && +r.ta > 0;

test('REGULI are 128 de numere distincte, fiecare cu cod și mesaj', () => {
  const nr = new Set(V().REGULI.map((r) => r.nr));
  for (let i = 1; i <= 128; i++) assert.ok(nr.has(i), 'lipsește regula ' + i);
  V().REGULI.forEach((r) => { assert.ok(r.cod && r.mesaj, 'regula ' + r.nr); });
});
test('ocolul 5004 (stare „corect” în AS2007) nu are erori pe câmp (1–59)', sk, () => {
  const { A, S, st } = d5004();
  assert.deepStrictEqual(erori(V().valideaza(A, S, st)).filter((x) => x.nr <= 59), []);
});
test('UP fără nicio UA și structură goală nu aruncă excepție', sk, () => {
  assert.doesNotThrow(() => V().valideaza([], [], d5004().st, 4));
  assert.doesNotThrow(() => V().valideaza(d5004().A, d5004().S, { ups: [] }));
});
test('valideaza(…, up) verifică doar UP-ul cerut', sk, () => {
  const { A, S, st } = d5004(); ua(A, (r) => r.up == 3).ff = 999;
  assert.equal(erori(V().valideaza(A, S, st, 4)).length, 0);
  assert.ok(erori(V().valideaza(A, S, st, 3)).some((x) => x.nr === 2));
});
test('stareUP: corect fără erori, „cu erori” altfel; avertismentele nu contează', () => {
  assert.equal(V().stareUP([], 4), 'corect');
  assert.equal(V().stareUP([{ nr: 90, up: 4, avertisment: true }], 4), 'corect');
  assert.equal(V().stareUP([{ nr: 2, up: 4 }], 4), 'cu erori');
  assert.equal(V().stareUP([{ nr: 2, up: 3 }], 4), 'corect');
});

// Câte o UA corectă din 5004, stricată pe o singură regulă: trebuie să apară exact acea regulă, pe câmpul indicat.
// [nr, câmp, alegerea UA, modificarea UA, modificarea elementelor (opțional)]
const CAZURI = [
  [1, 'sup', padure, (a) => { a.sup = 'Q'; }],
  [1, 'sup', padure, (a) => { a.sup = 'H'; }],
  [2, 'ff', padure, (a) => { a.ff = 104; }],
  [3, 'fls', padure, (a) => { a.fls = 18; }],
  [4, 'fct2', padure, (a) => { a.fct2 = '9Z'; }],
  [5, 'rlf', padure, (a) => { a.rlf = 0; }],
  [5, 'rlf', padure, (a) => { a.rlf = 24; }],
  [6, 'cnf', padure, (a) => { a.cnf = 'X'; }],
  [7, 'exp', padure, (a) => { a.exp = 'NN'; }],
  [8, 'inc', padure, (a) => { a.inc = 81; }],
  [9, 'alt1', padure, (a) => { a.alt1 = 0; }],
  [9, 'alt1', padure, (a) => { a.alt1 = 2100; }],
  [10, 'sol', padure, (a) => { a.sol = ''; }],
  [11, 'erz', padure, (a) => { a.erz = 'A6'; }],
  [12, 'flr', padure, (a) => { a.flr = 19; }],
  [13, 'ts', padure, (a) => { a.ts = 0; a.sol = ''; a.tp = 0; }],
  [14, 'inv', padure, (a) => { a.inv = 7; }],
  [15, 'tp', padure, (a) => { a.tp = 0; }],
  [16, 'crti', padure, (a) => { a.crti = 'D'; }],
  [17, 'pol1', padure, (a) => { a.pol1 = 7; a.pol2 = 1; a.pol3 = 1; }],
  [17, 'pol2', padure, (a) => { a.pol1 = 1; }],
  [18, 'lit', padure, (a) => { a.lit = 6; }],
  [19, 'drm', padure, (a) => { a.drm = 'XX001'; }],
  [19, 'drm', padure, (a) => { a.drm = 'DP151'; }],
  [19, 'drm', padure, (a) => { a.drm = ''; }],
  [20, 'dst', padure, (a) => { a.dst = 0; }],
  [21, 'str', padure, (a) => { a.str = 5; }],
  [22, 'cns', padure, (a) => { a.cns = 1.4; }],
  [22, 'cns', padure, (a) => { a.cns = 0; }],
  [23, 'clp', padure, (a) => { a.clp = 6; }],
  [24, 'ta', padure, (a) => { a.ta = 301; }],
  [25, 'te', padure, (a) => { a.te = 5; }],
  [26, 'ex', padure, (a) => { a.ex = 4; }],
  [27, 'urg', padure, (a) => { a.urg = 16; }],
  [28, 'prm', padure, (a) => { a.prm = 61; }],
  [29, 'nin', padure, (a) => { a.nin = 9; }],
  [30, 'nid', padure, (a) => { a.nid = 4; }],
  [31, 'lx1', padure, (a) => { a.lx1 = 'XX3'; }],
  [31, 'lx1', padure, (a) => { a.lx1 = 'TCG'; }],
  [32, 'lp1', padure, (a) => { a.lp1 = 'Q5'; }],
  [32, 'lp2', padure, (a) => { a.lp2 = '46'; }],
  [33, 'dc1', padure, (a) => { a.dc1 = 'V5'; }],
  [34, 'cel1', padure, (a) => { a.cel1 = ''; a.cpr1 = 0; a.cel = '   0   0   0   0   0'; }],
  [35, 'cel1', padure, (a) => { a.cel1 = 'XYZ'; }],
  [35, 'cel', padure, (a) => { a.cel = 'QQ 1' + a.cel.slice(4); }],
  [36, 'cpr1', padure, (a) => { a.cpr1 = +a.cpr1 + 1; }],
  [37, 'sba', padure, (a) => { a.sba = '1'; a.so = 1; a.mr = 1; a.ds = 1; }],
  [37, 'ds', padure, (a) => { a.sba = 'A'; a.so = 1; a.mr = 1; a.ds = 0; }],
  [38, 'so', padure, (a) => { a.sba = 'A'; a.so = 0; a.mr = 1; a.ds = 1; }],
  [39, 'mr', padure, (a) => { a.sba = 'A'; a.so = 1; a.mr = 8; a.ds = 1; }],
  [40, 'vs', padure, (a) => { a.vs = 21; }],
  [41, 'mel1', padure, (a) => { a.mel1 = 'XYZ'; a.mpr1 = 10; a.mel = '   0   0   0   0   0'; a.vs = 5; a.soc = 1; a.rs = 1; }],
  [42, 'mpr1', padure, (a) => { a.mel1 = 'FA'; a.mpr1 = 9; a.mel = '   0   0   0   0   0'; a.vs = 5; a.soc = 1; a.rs = 1; }],
  [43, 'rs', padure, (a) => { a.rs = 8; }],
  [44, 'vs', padure, (a) => { a.mel1 = 'FA'; a.mpr1 = 10; a.mel = '   0   0   0   0   0'; a.vs = 0; a.soc = 1; a.rs = 1; }],
  [45, 'elm', padure, null, (e) => { e[0].elm = 'XX'; }],
  [46, 'mrg', padure, null, (e) => { e[0].mrg = 9; }],
  [47, 'vrt', padure, null, (e) => { e[0].vrt = 0; }],
  [48, 'prp', padure, null, (e) => { e[0].prp = 11; }],
  [49, 'hm', padure, null, (e) => { e[0].hm = 51; }],
  [50, 'm', padure, null, (e) => { e[0].m = 2; }],
  [51, 'cp', padure, null, (e) => { e[0].cp = 6; }],
  [52, 'ams', padure, null, (e) => { e[0].ams = 8; }],
  [53, 'elg', padure, null, (e) => { e[0].elg = 9; }],
  [54, 'vit', padure, null, (e) => { e[0].vit = 0; }],
  [55, 'tel', padure, null, (e) => { e[0].tel = 4; }],
  [56, 'cal', padure, null, (e) => { e[0].cal = 9; }],
  [57, 'vol', (r) => padure(r), (a) => { a.inv = 2; }, (e) => { e.forEach((x) => { x.vol = 100; }); e[0].vol = 1000; }],
  [58, 'crs', padure, null, (e) => { e[0].crs = 18.1; }],
  [59, 'prov', padure, null, (e) => { e[0].prov = 'XX'; }]
];
for (const [nr, camp, alege, modA, modS] of CAZURI) {
  test(`(${nr}) ${camp}: valoarea stricată e respinsă`, sk, () => {
    const { A, S, st } = d5004();
    const a = ua(A, (r) => alege(r) && elemente(S, r).length >= 2); assert.ok(a, 'nu găsesc UA de test');
    if (modA) modA(a); if (modS) modS(elemente(S, a));
    const e = erori(V().valideaza(A, S, st, +a.up)).filter((x) => x.ua1 == a.ua1 && x.ua2 === a.ua2);
    assert.ok(e.some((x) => x.nr === nr && x.camp === camp), `lipsește (${nr}) ${camp}; am: ${JSON.stringify(e.map((x) => [x.nr, x.camp]))}`);
  });
}
