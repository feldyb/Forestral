const test = require('node:test'), assert = require('node:assert'), fs = require('fs');
const { req, areDate, fis } = require('./helpers');
const structura = () => { const D = req('forestral-dbf.js'); return D.structuraDinTot(D.citesteDbf(fs.readFileSync(fis('tot5004.dbf'))).randuri); };

test('tot5004: 10 UP-uri, rândurile șterse și UP 0 ignorate', { skip: !areDate() }, () => {
  assert.deepStrictEqual(structura().ups.map((u) => u.up).sort((a, b) => a - b), [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
});
test('UP 4: ANJ, NRUA, suprafață, SUP-uri și ciclu', { skip: !areDate() }, () => {
  const u4 = structura().ups.find((u) => u.up === 4);
  assert.equal(u4.anj, 2024); assert.equal(u4.anjv, 2014); assert.equal(u4.nrua, 62); assert.equal(u4.sprt, 570.86);
  assert.equal(u4.stare, 1); assert.equal(u4.period, 1);
  assert.deepStrictEqual(u4.sups.map((x) => [x.sup, x.spr]), [['A', 47.41], ['E', 241.27], ['M', 281.96], ['=', 0.22]]);
  assert.equal(u4.sups.find((x) => x.sup === 'A').cic, 100);
  assert.equal(u4.sups.find((x) => x.sup === 'E').cic, 0);
});
test('UP 6 are ciclul 110 pe SUP A și ANJ 2015', { skip: !areDate() }, () => {
  const u6 = structura().ups.find((u) => u.up === 6);
  assert.equal(u6.anj, 2015); assert.equal(u6.sups.find((x) => x.sup === 'A').cic, 110);
});

// DBF minim construit în test: un câmp C(6) și un N(5,1); un rând normal, unul cu N gol, unul șters
function dbfMinim() {
  const campuri = [['DEN', 'C', 6, 0], ['VAL', 'N', 5, 1]]; const rl = 1 + 6 + 5, hl = 32 + 32 * campuri.length + 1;
  const randuri = [[' ', 'Brad\xE3', '  2.5'], [' ', 'Fag', '     '], ['*', 'Sters', '  9.0']];
  const b = Buffer.alloc(hl + rl * randuri.length + 1, 0x20);
  b[0] = 0x30; b.writeUInt32LE(randuri.length, 4); b.writeUInt16LE(hl, 8); b.writeUInt16LE(rl, 10); b.fill(0, 12, 32);
  campuri.forEach(([n, t, l, z], i) => { const o = 32 + 32 * i; b.fill(0, o, o + 32); b.write(n, o, 'latin1'); b.write(t, o + 11, 'latin1'); b[o + 16] = l; b[o + 17] = z; });
  b[hl - 1] = 0x0d;
  randuri.forEach(([d, c, n], i) => { const o = hl + rl * i; b.write(d, o, 'latin1'); b.write(c.padEnd(6), o + 1, 'latin1'); b.write(n, o + 7, 'latin1'); });
  b[b.length - 1] = 0x1a; return b;
}
test('câmp N gol devine 0, C cu diacritice cp1250, marcajul de ștergere', () => {
  const { campuri, randuri } = req('forestral-dbf.js').citesteDbf(dbfMinim());
  assert.deepStrictEqual(campuri, [{ nume: 'DEN', tip: 'C', lung: 6, zec: 0 }, { nume: 'VAL', tip: 'N', lung: 5, zec: 1 }]);
  assert.deepStrictEqual(randuri.map((r) => [r.DEN, r.VAL, r._sters]), [['Bradă', 2.5, false], ['Fag', 0, false], ['Sters', 9, true]]);
});
