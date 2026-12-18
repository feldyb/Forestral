const test = require('node:test'), assert = require('node:assert');
const { req } = require('./helpers');
const P = req('as2007-pdf.js');
// document jsPDF minimal care reține textele scrise
const docFals = () => { const t = []; return { t, internal: { pageSize: { getHeight: () => 842, getWidth: () => 595 } }, text: (s) => t.push(s), setFont() {}, setFontSize() {}, setLineWidth() {}, line() {}, rect() {}, addPage() {}, getTextWidth: (s) => s.length * 3 }; };
const mac = { lat: 85000, ob: [
  { t: 9, c: 3, e: 'g', ht: 0, v: 0 },
  { t: 9, c: 4, e: '', ht: 1667, v: 100 },
  { t: 8, v: 2100, h: 1000, w: 5000, ht: 1500, e: 'cv', sv: 1, sg: 6 },
  { t: 8, v: 2100, h: 8000, w: 5000, ht: 1500, e: 'elm' },
  { t: 9, c: 5, e: '', ht: 0, v: 5833 },
] };
test('valoarea nerepetată se tipărește din nou la schimbarea grupului (SUPGROUP)', () => {
  const d = docFals();
  P.randeaza(d, mac, [
    { banda: 3, grup: 0, v: { g: 1, cv: '2' } }, { banda: 4, v: { cv: '2', elm: 'MO' } }, { banda: 4, v: { cv: '2', elm: 'BR' } }, { banda: 5, grup: 0, v: {} },
    { banda: 3, grup: 0, v: { g: 2, cv: '2' } }, { banda: 4, v: { cv: '2', elm: 'FA' } },
  ], {});
  assert.deepEqual(d.t, ['2', 'MO', 'BR', '2', 'FA']);
});
test('grupul cu „pagină nouă” (PAGEBREAK) începe o pagină nouă', () => {
  const d = docFals(); let pagini = 1; d.addPage = () => { pagini++; };
  const m = { ob: [{ t: 9, c: 3, e: 'g', ht: 0, pb: 1 }, { t: 9, c: 4, e: '', ht: 1667 }, { t: 8, v: 2100, h: 1000, w: 5000, ht: 1500, e: 'x' }] };
  P.randeaza(d, m, [{ banda: 3, grup: 0, v: {} }, { banda: 4, v: { x: 'a' } }, { banda: 3, grup: 0, v: {} }, { banda: 4, v: { x: 'b' } }], {});
  assert.equal(pagini, 2); assert.deepEqual(d.t, ['a', 'b']);
});
test('„Remove line if blank”: rândul cu toate câmpurile goale dispare, cele de sub el urcă', () => {
  const d = docFals(); const ys = []; d.text = (s, x, y) => { d.t.push(s); ys.push(Math.round(y)); };
  const m = { ob: [{ t: 9, c: 4, e: '', ht: 5000 },
    { t: 8, v: 0, h: 1000, w: 5000, ht: 1500, e: 'a', rb: 1 }, { t: 8, v: 1700, h: 1000, w: 5000, ht: 1500, e: 'b', rb: 1 }, { t: 8, v: 3400, h: 1000, w: 5000, ht: 1500, e: 'c', rb: 1 }] };
  P.randeaza(d, m, [{ banda: 4, v: { a: 'x', b: '', c: 'z' } }, { banda: 4, v: { a: 'y', b: 'q', c: '' } }], {});
  assert.deepEqual(d.t, ['x', 'z', 'y', 'q']);
  const pas = 1700 / 10000 * 72;
  assert.ok(Math.abs((ys[1] - ys[0]) - pas) < 1.5, 'z urcă în locul lui b');
  assert.ok(Math.abs((ys[2] - ys[0]) - 2 * pas) < 1.5, 'banda se scurtează cu rândul eliminat');
});
test('documentul în mm: pozițiile și lățimile se convertesc din pt', () => {
  const k = 72 / 25.4;   // pt pe mm
  const d = docFals(); d.internal.scaleFactor = k; d.internal.pageSize = { getHeight: () => 297, getWidth: () => 210 };
  const xs = []; d.text = (s, x) => { d.t.push(s); xs.push(x); };
  const m = { ob: [{ t: 9, c: 4, e: '', ht: 1667 }, { t: 8, v: 0, h: 10000, w: 5000, ht: 1500, e: 'x' }] };
  P.randeaza(d, m, [{ banda: 4, v: { x: 'a' } }], {});
  assert.deepEqual(d.t, ['a']); assert.ok(Math.abs(xs[0] - 25.4) < 0.01, 'x = 1 inch = 25.4 mm, nu ' + xs[0]);
});
