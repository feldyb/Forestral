const test = require('node:test'), assert = require('node:assert');
const { req } = require('./helpers');
const L = req('as2007-liste.js');
test('L21.I: fiecare grad de manifestare are grupul și totalul lui (U1 și U2 separat, ca în AS2007 5004)', () => {
  const ua = (nr, sup, dc1, spr) => ({ ua: nr, ua1: nr, sup, dc1, dc2: '', dc3: '', dc4: '', lp1: 'TC', spr });
  const t = L.lista('21i', { ocol: '5004', titlu: 'O.S.4 UP: 4', uas: [ua(58, 'B', 'U1', 5), ua(58, 'C', 'U2', 5.89)] });
  const s = t.map((r) => r.join('|')).join('\n');
  assert.match(s, /TOTAL U1\|\|\s+1 UA\s+5\.00 HA/);
  assert.match(s, /TOTAL U2\|\|\s+1 UA\s+5\.89 HA/);
});
