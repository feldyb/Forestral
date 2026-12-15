/*
 * as2007-forestral.js - legatura dintre motorul as2007.js si fisa Forestral.
 * AS2007F.calcUA(ua, elems) -> pentru fiecare element: {cpc, hmc, dmc, vol, crsc, vexpr, vextc, vexig, vexra, vexcu}
 *   ua:    {spr, cns, ta, tp, sup, inv, lp1, lp2, lp3, dec1, dec2, dec3}
 *   elems: [{elm, mrg, vrt, prp, dm, hm, cp, crs, spf, pex1, pex2, pex3}]
 * Regula lucrarilor (dedusa din ocoalele 5004 si 5005):
 *   P/R/S + cifra 1..9 -> vexpr ; P0/R0/S0/46 -> vexig ; TC -> vextc ; 47/48 -> vexcu/vexra (modulul calcpos).
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./as2007.js'));
  else root.AS2007F = factory(root.AS2007);
})(typeof self !== 'undefined' ? self : this, function (AS) {
  'use strict';
  const N = (v) => { const x = parseFloat(v); return isNaN(x) ? 0 : x; };
  const S = (v) => (v === undefined || v === null ? '' : String(v)).trim().toUpperCase();

  function tipLucrare(lp) {
    lp = S(lp);
    if (!lp) return null;
    if (lp === 'TC') return 'tc';
    if (lp === '46' || /^[PRS]0$/.test(lp)) return 'ig';
    if (/^[PRS][1-9]$/.test(lp)) return 'pr';
    if (lp === '47' || lp === '48') return 'racu';
    return null;
  }

  function calcUA(ua, elems) {
    const u = {
      spr: N(ua.spr), cns: N(ua.cns), ta: N(ua.ta), tp: /^\d+(\.0*)?$/.test(S(ua.tp)) ? String(Math.trunc(N(ua.tp))).padStart(4, '0') : S(ua.tp), sup: S(ua.sup), inv: N(ua.inv),
      lp1: S(ua.lp1), lp2: S(ua.lp2), lp3: S(ua.lp3), dec1: N(ua.dec1), dec2: N(ua.dec2), dec3: N(ua.dec3)
    };
    const lps = [u.lp1, u.lp2, u.lp3];
    const tipuri = lps.map(tipLucrare);
    const out = elems.map((e) => {
      const elm = S(e.elm), mrg = N(e.mrg), vrt = N(e.vrt), prp = N(e.prp), dm = N(e.dm), hm = N(e.hm), cp = N(e.cp);
      const r = { cpc: null, hmc: null, dmc: null, vol: null, crsc: null, vexpr: 0, vextc: 0, vexig: 0, vexra: 0, vexcu: 0 };
      if (!elm || vrt <= 0 || prp <= 0) return r;
      if (hm > 0) {
        const ch = AS.cpcHmcAS(elm, mrg, vrt, hm, cp >= 1 && cp <= 5 ? cp : undefined);
        if (ch[0] !== null) { r.cpc = ch[0]; r.hmc = ch[1]; }
        // volumul se calculeaza doar la INV = 1 (estimare pe tabele); la INV 2/4/6 e masurat in teren (validat 3740/3740)
        if (u.cns > 0 && (u.inv === 1 || u.inv === 0)) r.vol = AS.rnd(AS.volElement(elm, mrg, hm, u.cns, prp));
      }
      if (cp >= 1 && cp <= 5) {
        if (dm > 0) r.dmc = AS.rnd(AS.dmc(elm, mrg, vrt, hm, dm, cp), 1);
        if (u.cns > 0) r.crsc = AS.crsc(elm, mrg, vrt, cp, u.cns, prp);
      }
      return r;
    });
    // extrageri pe element (produse principale, conservare, igiena)
    elems.forEach((e, i) => {
      const r = out[i]; if (r.vol === null && !N(e.vol)) return;
      const vol = N(e.vol) || r.vol || 0, crs = N(e.crs) > 0 ? N(e.crs) : (r.crsc || 0), pex = N(e.pex1);
      if (tipuri.includes('pr')) r.vexpr = AS.vexpr(vol, crs, u.spr, pex, u.dec1);
      if (tipuri.includes('tc')) r.vextc = AS.vextc(vol, crs, u.spr, pex, u.dec1);
      const spf = N(e.spf) > 0 ? N(e.spf) : AS.rnd(u.spr * N(e.prp) / 10, 2);   // SPF lipsa -> SPR*PRP/10
      if (tipuri.includes('ig')) r.vexig = AS.vexig(u.ta, u.cns, spf, u.dec1);
    });
    // rarituri / curatiri pe tot UA-ul (lp 48 / 47)
    if (tipuri.includes('racu')) {
      const el = elems.map((e, i) => ({
        elm: S(e.elm), mrg: N(e.mrg), prp: N(e.prp), vol: N(e.vol) || out[i].vol || 0,
        crs: N(e.crs), crsc: out[i].crsc || 0, pex1: N(e.pex1), pex2: N(e.pex2), pex3: N(e.pex3)
      }));
      const ex = AS.extrageriUa(el, u);
      ex.forEach((v, i) => { out[i].vexra = v[0]; out[i].vexcu = v[1]; });
    }
    return out;
  }
  return { calcUA, tipLucrare };
});
