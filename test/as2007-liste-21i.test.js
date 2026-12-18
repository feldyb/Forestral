const test = require('node:test'), assert = require('node:assert');
const { req } = require('./helpers');
const L = req('as2007-liste.js'), PL = req('as2007-pdf-liste.js');
const ua = (nr, sup, dc1, spr) => ({ ua: nr, ua1: nr, sup, dc1, dc2: '', dc3: '', dc4: '', lp1: 'TC', spr });
const c = { ocol: '5004', titlu: 'O.S.4 UP: 4', uas: [ua(58, 'B', 'U1', 5), ua(58, 'C', 'U2', 5.89)] };
const txt = (t) => t.map((r) => r.join('|')).join('\n');
test('L21.I .xls: bucla AS2007 continuă grupa LP1 la un grad nou cu același LP1', () => {
  assert.match(txt(L.lista('21i', c)), /TOTAL U1\|\|\s+2 UA\s+10\.89 HA/);
});
test('L21.I PDF: fiecare grad are grupul și totalul lui (U1 și U2 separat, ca în l21ips.pdf 5004)', () => {
  const s = txt(L.lista('21i', c).pdf);
  assert.match(s, /TOTAL U1\|\|\s+1 UA\s+5\.00 HA/); assert.match(s, /TOTAL U2\|\|\s+1 UA\s+5\.89 HA/);
});
test('adaptorul PDF al L21.I folosește rândurile pentru PDF', () => {
  const t = L.lista('21i', c), M = require('../as2007_machete.json');
  const r = PL.inregistrari('21i', t, { ocol: '5004', os: '4', up: 4 }, PL.machetaPentru('21i', M));
  assert.ok(r.some((x) => x.banda === 5 && x.v.grad === 'U2'));
});
