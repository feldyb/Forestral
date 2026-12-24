const test = require('node:test'), assert = require('node:assert'), fs = require('fs');
const { req, ROOT } = require('./helpers');
const D = req('forestral-dbf.js'), I = req('forestral-import.js');

test('scrieDbf + citesteDbf: dus-întors cu numere, zecimale și texte cu spațiu în față', () => {
  const campuri = [{ nume: 'UP', tip: 'N', lung: 2, zec: 0 }, { nume: 'UA2', tip: 'C', lung: 2, zec: 0 }, { nume: 'SPR', tip: 'N', lung: 5, zec: 2 }];
  const b = D.scrieDbf({ campuri, randuri: [{ UP: 4, UA2: ' A', SPR: 10.7 }, { UP: 12, UA2: '', SPR: 0 }] });
  const r = D.citesteDbf(b);
  assert.deepEqual(r.campuri, campuri);
  assert.equal(r.randuri.length, 2);
  assert.deepEqual([r.randuri[0].UP, r.randuri[0].UA2, r.randuri[0].SPR], [4, ' A', 10.7]);
  assert.equal(Buffer.from(b).toString('latin1', 32 * 4 + 1 + 1, 32 * 4 + 1 + 1 + 9), ' 4 A10.70');   // formatul AS2007: numere aliniate la dreapta
  assert.equal(b[0], 0x03); assert.equal(b[28], 0);   // dBase III ca os0.dbf, fără index (.cdx) — AS2007 îl citește cu APPEND FROM
});

test('os/osc AS2007: fișa (A) + elementele (S) → un rând pe UA cu 8 elemente și înapoi', () => {
  const A = [{ adm: 1, up: 4, ua1: 58, ua2: ' A', sup: 'M', spr: 10.7, fct1: '2A', cel1: 'MO', cpr1: 6, cel: 'FA 2BR 2   0   0   0', mel: '   0   0   0   0   0', ts: 3312 }];
  const S = [{ adm: 1, up: 4, ua1: 58, ua2: ' A', elm: 'MO', mrg: 1, prov: 'RN', prp: 7, spf: 7.49, vrt: 90, pex1: 17, dm: 40, dmc: 39.5, hm: 28, hmc: 27.9, cp: 3, cpc: 2.8, vol: 120, crs: 4.1, crsc: 4.2, vexpr: 0, vexra: 10, vexcu: 0, vexig: 5, vextc: 300 },
    { adm: 1, up: 4, ua1: 58, ua2: ' A', elm: 'FA', mrg: 2, prov: 'RN', prp: 3, spf: 3.21, vrt: 90, dm: 36, hm: 27, cp: 3, vol: 50, crs: 1.2 }];
  const d = I.laDbfAS(A, S);
  assert.equal(d.os.length, 1); assert.equal(d.osc.length, 1);
  assert.equal(d.os[0].ELM2, 'FA'); assert.equal(d.os[0].PEX11, 17); assert.equal(d.os[0].CRSC1, 4.2); assert.equal(d.osc[0].VEXTC1, 300); assert.equal(d.osc[0].DMC1, 39.5);
  const os = D.citesteDbf(D.scrieDbf({ campuri: D.STRUCTURA.os, randuri: d.os })).randuri;
  const osc = D.citesteDbf(D.scrieDbf({ campuri: D.STRUCTURA.osc, randuri: d.osc })).randuri;
  const r = I.dinDbfAS(os, osc);
  for (const k of Object.keys(A[0])) assert.equal(r.A[0][k], A[0][k], 'A.' + k);
  assert.equal(r.S.length, 2);
  for (const [i, e] of S.entries()) for (const k of Object.keys(e)) assert.equal(r.S[i][k], e[k], 'S' + i + '.' + k);
  assert.equal(r.S[1].pex1, 0);
});

test('mai mult de 8 elemente pe UA: AS2007 nu le poate ține, se semnalează', () => {
  const A = [{ up: 1, ua1: 1, ua2: '' }], S = Array.from({ length: 9 }, (_, i) => ({ up: 1, ua1: 1, ua2: '', elm: 'E' + i }));
  assert.throws(() => I.laDbfAS(A, S), /UA 1: 9 elemente/);
});

// cu fișierele AS2007 reale (negite): os0/osc0 din as2007.exe și fișele ocolului 5004
const OS0 = '/tmp/os0.dbf', X = ROOT + '/test/date/5004';
test('os0.dbf + osc0.dbf din as2007.exe: citit → scris → citit dă aceleași valori', { skip: !fs.existsSync(OS0) }, () => {
  const os = D.citesteDbf(fs.readFileSync(OS0)), osc = D.citesteDbf(fs.readFileSync('/tmp/osc0.dbf'));
  assert.deepEqual(os.campuri, D.STRUCTURA.os); assert.deepEqual(osc.campuri, D.STRUCTURA.osc);
  const d = I.dinDbfAS(os.randuri, osc.randuri), w = I.laDbfAS(d.A, d.S);
  const os2 = D.citesteDbf(D.scrieDbf({ campuri: D.STRUCTURA.os, randuri: w.os })).randuri;
  const fara = (r) => { const o = Object.assign({}, r); delete o._sters; return o; };
  assert.deepEqual(os2.map(fara), os.randuri.filter((r) => !r._sters).map(fara));
});
test('fișele 5004 din .xls → os5004.dbf/osc5004.dbf → înapoi, la fel', { skip: !fs.existsSync(X + '/os5004a.xls') }, () => {
  const XLSX = require(ROOT + '/node_modules/xlsx');
  const d = I.dinXls(XLSX.readFile(X + '/os5004a.xls'), XLSX.readFile(X + '/os5004s.xls'));
  const w = I.laDbfAS(d.A, d.S);
  const r = I.dinDbfAS(D.citesteDbf(D.scrieDbf({ campuri: D.STRUCTURA.os, randuri: w.os })).randuri, D.citesteDbf(D.scrieDbf({ campuri: D.STRUCTURA.osc, randuri: w.osc })).randuri);
  assert.equal(r.A.length, d.A.length); assert.equal(r.S.length, d.S.length);
  const norm = (v) => (typeof v === 'string' ? v.replace(/\s+$/, '') : v === '' ? 0 : v);
  d.A.forEach((a, i) => I.COLOANE_A.forEach((k) => assert.equal(norm(r.A[i][k]), norm(a[k]), `A${i}.${k}`)));
  const pe = (L) => { const m = new Map(); L.forEach((e) => { const k = I.cheieUA(e); if (!m.has(k)) m.set(k, []); m.get(k).push(e); }); return m; };   // ordinea elementelor în UA contează
  const ps = pe(r.S); pe(d.S).forEach((es, k) => es.forEach((s, i) => I.COLOANE_S.forEach((c) => assert.equal(norm(ps.get(k)[i][c]), norm(s[c]), `${k} el.${i}.${c}`))));
});
