const test = require('node:test'), assert = require('node:assert');
const { req, ROOT } = require('./helpers');
const PL = req('as2007-pdf-liste.js'); const { jsPDF } = require(ROOT + '/node_modules/jspdf');
const M = require(ROOT + '/as2007_machete.json');
const p = { ocol: '5004', os: '4', up: 4 };
const t219 = [['ts', 'uauri'], ['', '5004'], ['', 'O.S.4 UP: 4'], ['1310', ' 58 A  58 B'], ['', '           TOTAL TS   2 UA      9.00 HA'], ['', '           TOTAL UP   2 UA      9.00 HA']];
test('adauga: lista cu machetă AS2007 intră în documentul în mm, pe pagină nouă când documentul are deja pagini', () => {
  const doc = new jsPDF({ orientation: PL.orientare('219', M), unit: 'mm', format: 'a4' });
  assert.equal(PL.adauga(doc, '219', t219, p, M, false), true); assert.equal(doc.getNumberOfPages(), 1);
  assert.equal(PL.adauga(doc, '219', t219, p, M, true), true); assert.equal(doc.getNumberOfPages(), 2);
  const s = doc.output();
  assert.match(s, /58 A/); assert.match(s, /TOTAL TS/); assert.match(s, /9\.00/);
});
test('adauga: listele fără adaptor verificat rămân la tabelul simplu', () => {
  const doc = new jsPDF({ unit: 'mm', format: 'a4' });
  assert.equal(PL.areAS('301'), false); assert.equal(PL.adauga(doc, '301', [['a'], ['x']], p, M, false), false);
});
