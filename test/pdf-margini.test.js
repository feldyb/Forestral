const test = require('node:test'), assert = require('node:assert');
const { req } = require('./helpers');
// doc fals: înregistrează marginea cerută pe fiecare pagină (prin funcția margin / willDrawPage) și desenează 2 pagini
function docFals() {
  const d = { pagini: [], internal: { pageSize: { getWidth: () => 210, getHeight: () => 297 } }, setFont() {}, setFontSize() {}, text() {}, setTextColor() {}, addPage() {},
    autoTable(o) {
      for (let pag = 1; pag <= 2; pag++) {
        const data = { pageNumber: pag, settings: { margin: { ...o.margin } }, table: {} };
        if (o.willDrawPage) o.willDrawPage(data);
        d.pagini.push({ left: data.settings.margin.left, right: data.settings.margin.right });
        if (o.didDrawPage) o.didDrawPage(data);
      }
    } };
  return d;
}
const T = [['a', 'b'], ['', '5004'], ['', 'UP'], ['x', 1]];
const rul = (mod) => { const d = docFals(); req('forestral-as.js').pdfLista(d, '011', 'Titlu', T, { ocol: '5004', os: '4', up: 4 }, true, mod); return d.pagini; };

test('fără mod: marginile de azi (8 mm) pe toate paginile', () => assert.deepStrictEqual(rul(), [{ left: 8, right: 8 }, { left: 8, right: 8 }]));
test('conferință: 20 mm stânga pe toate paginile', () => assert.deepStrictEqual(rul('conferinta'), [{ left: 20, right: 8 }, { left: 20, right: 8 }]));
test('proiect final: 20 mm stânga la impare, 20 mm dreapta la pare', () => assert.deepStrictEqual(rul('final'), [{ left: 20, right: 8 }, { left: 8, right: 20 }]));
