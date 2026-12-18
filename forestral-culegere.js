/*
 * forestral-culegere.js - calculul unei UA la culegere (F9 in Forestral Birou), la fel ca fisaLaAS:
 * completeaza doar campurile calculate goale si raporteaza valorile introduse care difera de calcul.
 *   calculeaza(a, s) -> {s: elementeCuCalcul, diferente: [{elm, idx, camp, introdus, calculat}]}
 * Browser: window.ForestralCulegere (dupa as2007.js, as2007-forestral.js). Node: require('./forestral-culegere.js').
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./as2007.js'), require('./as2007-forestral.js'));
  else root.ForestralCulegere = factory(root.AS2007, root.AS2007F);
})(typeof self !== 'undefined' ? self : this, function (AS2007, AS2007F) {
  'use strict';
  const N = (v) => { const x = parseFloat(v); return isNaN(x) ? 0 : x; };
  const T = (v) => (v === undefined || v === null ? '' : String(v)).trim();
  const CALC = ['cpc', 'hmc', 'dmc', 'vol', 'crsc', 'vexpr', 'vextc', 'vexig', 'vexra', 'vexcu'];
  const r1 = (v) => Math.round(v * 10) / 10;

  function calculeaza(a, s) {
    const el = s.map((e) => ({ ...e }));
    el.forEach((e) => { if (T(e.spf) === '') e.spf = AS2007.rnd(N(a.spr) * N(e.prp) / 10, 2); });
    const intrat = el.map((e) => Object.fromEntries(CALC.map((k) => [k, T(e[k])])));
    let r = AS2007F.calcUA(a, el);
    el.forEach((e, i) => { if (intrat[i].vol === '' && r[i].vol !== null && r[i].vol !== undefined) e.vol = r[i].vol; });
    r = AS2007F.calcUA(a, el);
    const diferente = [];
    el.forEach((e, i) => CALC.forEach((k) => {
      const c = r[i][k]; if (c === null || c === undefined) return;
      if (intrat[i][k] === '') { if (k !== 'vol') e[k] = c; return; }
      if (r1(N(intrat[i][k])) !== r1(c)) diferente.push({ elm: T(e.elm), idx: i, camp: k, introdus: N(intrat[i][k]), calculat: c });
    }));
    return { s: el, diferente };
  }
  return { CALC, calculeaza };
});
