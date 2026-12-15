const test = require('node:test'), assert = require('node:assert');
const XLSX = require('xlsx');
require('fake-indexeddb/auto');
const { req, areDate, fis } = require('./helpers');
const DB = () => req('forestral-db.js');
const os5004 = () => req('forestral-import.js').dinXls(XLSX.readFile(fis('os5004a.xls')), XLSX.readFile(fis('os5004s.xls')));
const sk = { skip: !areDate() };
let n = 0;
const backenduri = () => [['memorie', DB().memorie()], ['indexedDB', DB().indexedDB('test-' + (++n))]];

for (const nume of ['memorie', 'indexedDB']) {
  test(`${nume}: scrie -> citeste dă același ocol, câmpurile goale rămân goale`, async () => {
    const be = backenduri().find((x) => x[0] === nume)[1];
    const o = DB().ocolNou({ cod: '5004', os: '4', denumire: 'Piciorul Bătrân Banciu' });
    o.A.push({ up: 4, ua1: 58, ua2: ' A', vol: '', spr: 4.18 });
    const d = await DB().deschide(be); await d.scrie(o);
    const c = await d.citeste('5004');
    assert.equal(c.A[0].vol, ''); assert.equal(c.A[0].ua2, ' A'); assert.equal(c.denumire, 'Piciorul Bătrân Banciu');
    assert.ok(c.modificat);
    assert.deepStrictEqual((await d.lista()).map((x) => x.cod), ['5004']);
    await d.sterge('5004'); assert.equal(await d.citeste('5004'), null);
  });
}
test('ocolNou are modelul complet', () => {
  const o = DB().ocolNou({ cod: '5004', os: '4', denumire: 'x' });
  assert.deepStrictEqual({ ...o, modificat: null }, { versiune: 1, cod: '5004', os: '4', denumire: 'x', structura: { ups: [] }, eco: [], A: [], S: [], prognoza: {}, modificat: null, salvatFisier: null });
});
test('primul import: toate UA-urile adăugate; al doilea: 0 adăugate, 790 identice, 0 conflicte', sk, () => {
  const o = DB().ocolNou({ cod: '5004' }); const x = os5004();
  const r1 = DB().reuneste(o, x); assert.deepStrictEqual([r1.adaugate, r1.identice, r1.conflicte.length], [790, 0, 0]);
  assert.equal(o.S.length, 2423);
  const r2 = DB().reuneste(o, os5004()); assert.deepStrictEqual([r2.adaugate, r2.identice, r2.conflicte.length], [0, 790, 0]);
  assert.equal(o.A.length, 790); assert.equal(o.S.length, 2423);
});
test('UA modificată apare ca un singur conflict; aplicaConflict „nou” o înlocuiește', sk, () => {
  const o = DB().ocolNou({ cod: '5004' }); DB().reuneste(o, os5004());
  const x = os5004(); const k = x.A.findIndex((r) => r.up == 4); x.A[k].tp = '9999';
  const r = DB().reuneste(o, x); assert.equal(r.conflicte.length, 1);
  assert.equal(r.conflicte[0].cheie, '4|58| A');
  DB().aplicaConflict(o, r.conflicte[0], 'nou');
  assert.equal(o.A.find((a) => a.up == 4 && a.ua1 == 58 && a.ua2 === ' A').tp, '9999'); assert.equal(o.A.length, 790); assert.equal(o.S.length, 2423);
});
test('element schimbat = conflict; valori 4.18 și "4.18" sunt identice', () => {
  const o = DB().ocolNou({ cod: '1' });
  DB().reuneste(o, { A: [{ up: 1, ua1: 1, ua2: ' A', spr: 4.18 }], S: [{ up: 1, ua1: 1, ua2: ' A', elm: 'FA', prp: 10 }] });
  assert.equal(DB().reuneste(o, { A: [{ up: '1', ua1: '1', ua2: ' A', spr: '4.18' }], S: [{ up: 1, ua1: 1, ua2: ' A', elm: 'FA', prp: '10' }] }).identice, 1);
  assert.equal(DB().reuneste(o, { A: [{ up: 1, ua1: 1, ua2: ' A', spr: 4.18 }], S: [{ up: 1, ua1: 1, ua2: ' A', elm: 'FA', prp: 9 }] }).conflicte.length, 1);
});
test("' A' și 'A' sunt UA-uri diferite", () => {
  const o = DB().ocolNou({ cod: '1' });
  const r = DB().reuneste(o, { A: [{ up: 1, ua1: 1, ua2: ' A' }, { up: 1, ua1: 1, ua2: 'A' }], S: [] });
  assert.equal(r.adaugate, 2);
});
test('laJSON/dinJSON păstrează tot; versiune 99 și JSON stricat -> eroare FORMAT', () => {
  const o = DB().ocolNou({ cod: '5004', os: '4', denumire: 'Ă' }); o.A.push({ up: 4, ua1: 1, ua2: ' A', vol: '' }); o.prognoza = { 4: { A: [1, 2, 3, 4] } };
  assert.deepStrictEqual(DB().dinJSON(DB().laJSON(o)), o);
  assert.throws(() => DB().dinJSON(JSON.stringify({ ...o, versiune: 99 })), (e) => e.cod === 'FORMAT');
  assert.throws(() => DB().dinJSON('{nu e json'), (e) => e.cod === 'FORMAT');
});
test('backend care aruncă la scriere -> Error cu cod STOCARE', async () => {
  const rau = { lista: async () => [], citeste: async () => null, scrie: async () => { throw new Error('QuotaExceededError'); }, sterge: async () => {} };
  const d = await DB().deschide(rau);
  await assert.rejects(d.scrie(DB().ocolNou({ cod: '1' })), (e) => e.cod === 'STOCARE' && /Quota/.test(e.message));
});
test('IndexedDB lipsă -> deschide aruncă STOCARE', async () => {
  const salvat = globalThis.indexedDB; globalThis.indexedDB = undefined;
  try { await assert.rejects(DB().deschide(DB().indexedDB('x')), (e) => e.cod === 'STOCARE'); } finally { globalThis.indexedDB = salvat; }
});
