/*
 * as2007-pdf-liste.js - leaga tabelele listelor (AS2007L.lista) de machetele AS2007 si produce PDF-ul ca in AS2007.
 *   areMacheta(cod), pdf(jsPDF, cod, tabel, p, machete) -> doc | null
 *   inregistrari(cod, tabel, p, macheta) -> [{banda, grup, v, paginaNoua}]   (pentru teste)
 * Fiecare lista are un adaptor; listele fara adaptor propriu folosesc adaptorul general (detaliu rand cu rand).
 * Browser: window.AS2007PDFListe (dupa as2007-pdf.js). Node: require('./as2007-pdf-liste.js').
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./as2007-pdf.js'));
  else root.AS2007PDFListe = factory(root.AS2007PDF);
})(typeof self !== 'undefined' ? self : this, function (P) {
  'use strict';
  const S = (v) => (v === undefined || v === null ? '' : String(v));
  // codul listei -> titlul machetei
  const MACHETA = {
    '011': 'L011', '021': 'L021', '022': 'L022', '023': 'L023', '024': 'L024', '025': 'L025', '026': 'L026', '028': 'L028', '030': 'L030',
    '041': 'L041', '042': 'L042', '051': 'L051', '052': 'L052', '061': 'L061', '062': 'L062', '070': 'L070', '080': 'L080', '090': 'L090',
    '101': 'L101', '1011': 'L101.1', '102': 'L102', '1021': 'L102.1', '120': 'L120', '130_1': 'L130.1', '130_2': 'L130.2', '140': 'L140',
    '140_1': 'L140.1', '150_1': 'L150', '150_2': 'L150', '160': 'L160', '170': 'L170', '180': 'L180', '190': 'L190', '20_0': 'L20.0', '20_1': 'L20.1',
    '211_UP': 'L21.1', '211_SUP': 'L21.1.1', '212': 'L21.2', '213': 'L21.3', '214': 'L21.4', '215': 'L21.5', '216': 'L21.6', '217': 'L21.7', '218': 'L21.8',
    '219': 'L21.9', '21a': 'L21.A', '21b': 'L21.B', '21f': 'L21.F', '21g': 'L21.G', '21h': 'L21.H', '21i': 'L21.I', '301': 'L30.1', '302': 'L30.2',
    '303': 'L30.3', '304': 'L30.4', '305': 'L30.5'
  };
  const machetaPentru = (cod, machete) => (MACHETA[cod] && machete['(' + MACHETA[cod] + ')']) || null;

  // ---------- utilitare comune ----------
  const cap = (t) => t[0].map((x) => S(x).toLowerCase());
  // rândurile 1-2 ale tabelelor sunt titlurile din xls-ul AS2007 (codul ocolului, „O.S.x UP: y”)
  function fărăTitluri(t, p) {
    const r = t.slice(1); let k = 0;
    while (k < r.length && k < 3 && r[k].every((v) => v === '' || v === 0 || S(v) === S(p.ocol) || /^O\.S\./.test(S(v)))) k++;
    return r.slice(k);
  }
  // zecimalele fiecărei coloane = maximul din coloană (cursorul AS2007 are zecimale fixe pe câmp)
  function zecimale(rows) {
    const z = []; rows.forEach((r) => r.forEach((v, j) => { if (typeof v === 'number' && !Number.isInteger(v)) z[j] = Math.max(z[j] || 0, (S(v).split('.')[1] || '').length); }));
    return z;
  }
  const varsRand = (c, r, z) => { const v = {}; c.forEach((k, j) => { const x = r[j]; v[k] = typeof x === 'number' && z[j] ? x.toFixed(z[j]) : x; }); return v; };

  // ---------- adaptorul general: un rând = o bandă de detaliu; grupurile după expresia benzii ----------
  function general(t, p, mac) {
    const c = cap(t), rows = fărăTitluri(t, p), z = zecimale(rows);
    const grupuri = P.benzi(mac).filter((b) => b.c === 3);
    const out = []; let chei = null, ultim = null;
    rows.forEach((r) => {
      const v = varsRand(c, r, z);
      const k = grupuri.map((g, i) => {
        const x = S(P.evalueaza(g.e, v)).trim();
        return x === '' || /^total$/i.test(x) ? (chei ? chei[i] : '') : x;        // gol / Total = același grup (AS2007 nu repetă valoarea)
      });
      if (chei) {
        const sch = k.findIndex((x, i) => x !== chei[i]);
        if (sch >= 0) for (let i = grupuri.length - 1; i >= sch; i--) out.push({ banda: 5, grup: grupuri.length - 1 - i, v: ultim });
      }
      const de = chei ? k.findIndex((x, i) => x !== chei[i]) : 0;
      if (de >= 0) for (let i = de; i < grupuri.length; i++) out.push({ banda: 3, grup: i, v });
      out.push({ banda: 4, v }); chei = k; ultim = v;
    });
    if (chei) for (let i = grupuri.length - 1; i >= 0; i--) out.push({ banda: 5, grup: grupuri.length - 1 - i, v: ultim });
    return out;
  }

  // ---------- L101 / L101.1: pe SUP; antetul SUP cu speciile, detaliu CI..V6, subsolul SUP cu DD..POSIB, ciclu, suprafețe ----------
  function posibilitate(t, p) {
    const rows = fărăTitluri(t, p), nume = (r) => S(r[1]).trim();
    const sups = [...new Set(rows.map((r) => S(r[0])).filter(Boolean))];
    const out = [];
    sups.forEach((sup) => {
      const rs = rows.filter((r) => S(r[0]) === sup);
      const dupa = (n) => rs.find((r) => nume(r) === n) || [];
      const tot = (n) => dupa(n)[12] || 0, v1 = (n) => dupa(n)[2] || 0;
      const sp = S((rs.find((r) => /^[A-Z]{1,3}\s*,/.test(nume(r))) || [])[1]).split(',').map((x) => x.trim());
      const v = { sup, dd1: tot('DD1'), dd2: tot('DD2'), ddv3: tot('DD3'), dd3: tot('DD4'), ddv5: tot('DD5'), dd4: tot('DD6'), dm: tot('DM'),
        q: S(tot('Q') ? Number(tot('Q')).toFixed(2) : ''), posib: tot('POSIB.'), aaa: v1('A:'), mmm: v1('M:'), cic: v1('CICLUL'),
        spr: v1('SUPRAFATA TOTALA'), spr1: v1('SUPRAFATA IN GR.I FUNCTIONALA'), spr2: v1('SUPRAFATA IN GR.II FUNCTIONALA') };
      // V1/10 … V6/60 sunt deja împărțite în tabel; macheta le împarte din nou -> le dăm înmulțite
      [['vd', 'V1/10', 10], ['ve', 'V2/20', 20], ['v3', 'V3/30', 30], ['vf', 'V4/40', 40], ['v5', 'V5/50', 50], ['vg', 'V6/60', 60]].forEach(([k, n, f]) => { v[k] = tot(n) * f; });
      sp.forEach((s, i) => { v['elm' + (i + 1)] = s; });
      const det = []; for (const r of rs) { if (/^DD1$/.test(nume(r))) break; det.push(r); }
      out.push({ banda: 3, grup: 0, v, paginaNoua: true });
      det.forEach((r) => { const d = Object.assign({}, v, { nume: r[1] }); for (let j = 1; j <= 11; j++) d['vl' + j] = r[j + 1]; out.push({ banda: 4, v: d }); });
      out.push({ banda: 5, grup: 0, v });
    });
    return out;
  }

  const ADAPTOARE = { '101': posibilitate, '1011': posibilitate };

  function inregistrari(cod, t, p, mac) { return (ADAPTOARE[cod] || general)(t, p, mac); }

  function pdf(jsPDF, cod, t, p, machete) {
    const mac = machetaPentru(cod, machete); if (!mac || !t || t.length < 2) return null;
    const doc = new jsPDF({ orientation: P.paginaPeisaj(mac) ? 'l' : 'p', unit: 'pt', format: 'a4' });
    const glob = { wdenjd: S(p.ocol), wdenos: 'O.S.' + S(p.os), wup: +p.up || 0, wprop: 1, sw_proj: 'C', sww: 0 };
    P.randeaza(doc, mac, inregistrari(cod, t, p, mac), { glob });
    return doc;
  }
  const areMacheta = (cod) => !!MACHETA[cod];

  return { MACHETA, areMacheta, inregistrari, pdf, machetaPentru, general };
});
