/*
 * forestral-db.js - ocolul in Forestral Birou: modelul de date, stocarea (memorie / IndexedDB),
 * copia de siguranta JSON si reunirea la import.
 * Browser: window.ForestralDB (dupa forestral-import.js). Node: require('./forestral-db.js').
 *
 * Ocol: {versiune: 1, cod, os, denumire, structura: {ups: []}, eco: [], A: [], S: [], prognoza: {}, modificat, salvatFisier}
 * Erorile de stocare au e.cod === 'STOCARE'; cele de format (JSON) e.cod === 'FORMAT'.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./forestral-import.js'));
  else root.ForestralDB = factory(root.ForestralImport);
})(typeof self !== 'undefined' ? self : this, function (ForestralImport) {
  'use strict';
  const VERSIUNE = 1;
  const { cheieUA } = ForestralImport;

  function eroare(cod, mesaj) { const e = new Error(mesaj); e.cod = cod; return e; }

  function ocolNou({ cod, os, denumire }) {
    return { versiune: VERSIUNE, cod: String(cod), os: os === undefined ? '' : String(os), denumire: denumire || '',
      structura: { ups: [] }, eco: [], A: [], S: [], prognoza: {}, modificat: null, salvatFisier: null };
  }

  // ---------- backend-uri ----------
  function memorie() {
    const m = new Map(); const copie = (o) => JSON.parse(JSON.stringify(o));
    return {
      lista: async () => [...m.values()].map((o) => ({ cod: o.cod, denumire: o.denumire, modificat: o.modificat })),
      citeste: async (cod) => (m.has(cod) ? copie(m.get(cod)) : null),
      scrie: async (o) => { m.set(o.cod, copie(o)); },
      sterge: async (cod) => { m.delete(cod); }
    };
  }

  function indexedDB(nume = 'forestral-birou') {
    let db = null;
    const cerere = (r) => new Promise((ok, nu) => { r.onsuccess = () => ok(r.result); r.onerror = () => nu(r.error); });
    const magazin = (mod) => db.transaction('ocoale', mod).objectStore('ocoale');
    const tranz = (mod, f) => new Promise((ok, nu) => {
      const t = db.transaction('ocoale', mod); let rez; t.oncomplete = () => ok(rez); t.onerror = () => nu(t.error); t.onabort = () => nu(t.error);
      Promise.resolve(f(t.objectStore('ocoale'))).then((x) => { rez = x; }, nu);
    });
    return {
      init: () => new Promise((ok, nu) => {
        const idb = globalThis.indexedDB;
        if (!idb) { nu(new Error('IndexedDB nu este disponibil în acest browser')); return; }
        const r = idb.open(nume, 1);
        r.onupgradeneeded = () => { r.result.createObjectStore('ocoale', { keyPath: 'cod' }); };
        r.onsuccess = () => { db = r.result; ok(); }; r.onerror = () => nu(r.error); r.onblocked = () => nu(new Error('Baza de date e blocată de altă filă'));
      }),
      lista: async () => (await cerere(magazin('readonly').getAll())).map((o) => ({ cod: o.cod, denumire: o.denumire, modificat: o.modificat })),
      citeste: async (cod) => (await cerere(magazin('readonly').get(cod))) || null,
      scrie: (o) => tranz('readwrite', (st) => { st.put(o); }),
      sterge: (cod) => tranz('readwrite', (st) => { st.delete(cod); })
    };
  }

  async function deschide(backend) {
    const prinde = (f) => async (...a) => { try { return await f(...a); } catch (e) { throw eroare('STOCARE', (e && (e.message || e.name)) || String(e)); } };
    if (backend.init) await prinde(backend.init)();
    return {
      lista: prinde(backend.lista),
      citeste: prinde(backend.citeste),
      scrie: prinde(async (o) => { o.modificat = new Date().toISOString(); await backend.scrie(o); }),
      sterge: prinde(backend.sterge)
    };
  }

  // ---------- copia JSON ----------
  function laJSON(o) { return JSON.stringify(o); }
  function dinJSON(text) {
    let o; try { o = JSON.parse(text); } catch (e) { throw eroare('FORMAT', 'Fișierul nu este un JSON valid'); }
    if (!o || o.versiune !== VERSIUNE) throw eroare('FORMAT', 'Fișierul nu este o copie Forestral Birou (versiune necunoscută)');
    return o;
  }

  // ---------- reunire la import ----------
  const val = (v) => (v === undefined || v === null ? '' : String(v).trim());
  function laFel(x, y) {
    const k = new Set([...Object.keys(x), ...Object.keys(y)]);
    for (const c of k) if (val(x[c]) !== val(y[c])) return false;
    return true;
  }
  function grupeaza(Sx) { const g = new Map(); Sx.forEach((e) => { const k = cheieUA(e); if (!g.has(k)) g.set(k, []); g.get(k).push(e); }); return g; }

  function reuneste(ocol, { A, S }) {
    const exA = new Map(ocol.A.map((a) => [cheieUA(a), a])), exS = grupeaza(ocol.S), nouS = grupeaza(S);
    const rez = { adaugate: 0, identice: 0, conflicte: [] };
    A.forEach((a) => {
      const k = cheieUA(a), s = nouS.get(k) || [];
      const e = exA.get(k);
      if (!e) { ocol.A.push(a); s.forEach((x) => ocol.S.push(x)); exA.set(k, a); rez.adaugate++; return; }
      const es = exS.get(k) || [];
      if (laFel(e, a) && es.length === s.length && es.every((x, i) => laFel(x, s[i]))) { rez.identice++; return; }
      rez.conflicte.push({ cheie: k, existent: { a: e, s: es }, nou: { a, s } });
    });
    return rez;
  }
  function aplicaConflict(ocol, conflict, alegere) {
    if (alegere !== 'nou') return;
    const k = conflict.cheie;
    ocol.A = ocol.A.map((a) => (cheieUA(a) === k ? conflict.nou.a : a));
    ocol.S = ocol.S.filter((e) => cheieUA(e) !== k).concat(conflict.nou.s);
  }

  return { VERSIUNE, ocolNou, memorie, indexedDB, deschide, laJSON, dinJSON, reuneste, aplicaConflict };
});
