const test = require('node:test'), assert = require('node:assert');
const { req } = require('./helpers');
const E = (e, v) => req('as2007-pdf.js').evalueaza(e, v || {});
test('literali, nume, alias', () => {
  assert.equal(E('"Pag.:"'), 'Pag.:'); assert.equal(E("'UP:'"), 'UP:'); assert.equal(E('12.5'), 12.5);
  assert.equal(E('wup', { wup: 4 }), 4); assert.equal(E('t101t.dd1', { dd1: -3747 }), -3747); assert.equal(E('T101T.DD1', { 't101t.dd1': 7 }), 7);
});
test('operatori FoxPro', () => {
  assert.equal(E('wup=0', { wup: 4 }), false); assert.equal(E("sup#' '", { sup: 'A' }), true); assert.equal(E("sup=' '", { sup: '' }), true);
  assert.equal(E('secv<=4 or secv=7', { secv: 7 }), true); assert.equal(E('a+b*2', { a: 1, b: 3 }), 7); assert.equal(E("fct1$'1A*1C'", { fct1: '1C' }), true);
  assert.equal(E("GF<2 or gf=2 and fct1$'1A*1C'", { gf: 2, fct1: '2A' }), false); assert.equal(E('not .t.'), false); assert.equal(E('(1+2)*3'), 9);
  assert.equal(E('x<>1', { x: 2 }), true); assert.equal(E('-a', { a: 2 }), -2);
});
test('funcții', () => {
  assert.equal(E("iif(wup=0,'    ','UP:')", { wup: 4 }), 'UP:'); assert.equal(E('round(10/3,1)'), 3.3); assert.equal(E('str(7,3)'), '  7');
  assert.equal(E("substr('abcdef',2,3)"), 'bcd'); assert.equal(E("allt('  x ')"), 'x'); assert.equal(E("alltrim(' y')+space(2)"), 'y  ');
  assert.equal(E("iif(sup='J',.t.,.f.)", { sup: 'J' }), true); assert.equal(E('str(4.567,5,1)'), '  4.6');
});
test('nume necunoscut -> gol, funcție necunoscută -> gol, fără excepții', () => {
  assert.equal(E('necunoscut'), ''); assert.equal(E('adun()'), ''); assert.equal(E('))(('), '');
});
