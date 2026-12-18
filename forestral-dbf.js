/*
 * forestral-dbf.js - citirea fisierelor DBF (FoxPro / Visual FoxPro) si structura ocolului din tot<ocol>.dbf.
 * Browser: window.ForestralDBF. Node: require('./forestral-dbf.js').
 *
 * tot<ocol>.dbf (decodificat pe ocolul 5004):
 *   TIP=9 (cate unul pe UP): ANJ, ANJV, NRUA, SPRT, STARE, PERIOD; perechile ELMi/SPRi = SUP-urile UP-ului cu suprafata.
 *   TIP=1 / TIP=2 (pe UP si SUP): compozitia pe specii; CIC (ciclul) sta pe randul TIP=2 al SUP-ului.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.ForestralDBF = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  // cp1250, octetii 0x80-0xFF
  const CP1250 = '€\u0081‚\u0083„…†‡\u0088‰Š‹ŚŤŽŹ\u0090‘’“”•–—\u0098™š›śťžź ˇ˘Ł¤Ą¦§¨©Ş«¬­®Ż°±˛ł´µ¶·¸ąş»Ľ˝ľżŔÁÂĂÄĹĆÇČÉĘËĚÍÎĎĐŃŇÓÔŐÖ×ŘŮÚŰÜÝŢßŕáâăäĺćçčéęëěíîďđńňóôőö÷řůúűüýţ˙';
  function text(u8, o, l) {
    let s = '';
    for (let i = o; i < o + l; i++) { const c = u8[i]; s += c < 0x80 ? String.fromCharCode(c) : CP1250[c - 0x80]; }
    return s;
  }

  function citesteDbf(buf) {
    const u8 = buf instanceof Uint8Array ? buf : new Uint8Array(buf);
    const dv = new DataView(u8.buffer, u8.byteOffset, u8.byteLength);
    const n = dv.getUint32(4, true), hl = dv.getUint16(8, true), rl = dv.getUint16(10, true);
    const campuri = []; const offs = []; let off = 1;
    for (let o = 32; o < hl && u8[o] !== 0x0d; o += 32) {
      const nume = text(u8, o, 11).replace(/\0.*$/, '').trim();
      const c = { nume, tip: String.fromCharCode(u8[o + 11]), lung: u8[o + 16], zec: u8[o + 17] };
      campuri.push(c); offs.push(off); off += c.lung;
    }
    const randuri = [];
    for (let i = 0; i < n; i++) {
      const p = hl + i * rl; if (p + rl > u8.length) break;
      const r = { _sters: u8[p] === 0x2a };
      campuri.forEach((c, j) => {
        const o = p + offs[j];
        if (c.tip === 'N' || c.tip === 'F') { const s = text(u8, o, c.lung).trim(); const x = parseFloat(s); r[c.nume] = isNaN(x) ? 0 : x; }
        else if (c.tip === 'L') r[c.nume] = /[TtYy]/.test(text(u8, o, 1));
        else if (c.tip === 'M' || c.tip === 'G' || c.tip === 'I') r[c.nume] = c.lung === 4 ? dv.getInt32(o, true) : parseInt(text(u8, o, c.lung), 10) || 0;
        else if (c.tip === 'D') r[c.nume] = text(u8, o, c.lung).trim();
        else r[c.nume] = text(u8, o, c.lung).trim();
      });
      randuri.push(r);
    }
    return { campuri, randuri };
  }

  function structuraDinTot(randuri) {
    const vii = randuri.filter((r) => !r._sters);
    const ups = vii.filter((r) => r.TIP === 9 && r.UP > 0).map((r) => {
      const sups = [];
      for (let i = 1; i <= 81; i++) {
        const sup = r['ELM' + i];
        if (sup === undefined || sup === '') continue;
        const t2 = vii.find((x) => x.TIP === 2 && x.UP === r.UP && x.SUP === sup);
        sups.push({ sup, spr: r['SPR' + i], cic: t2 ? t2.CIC : 0 });
      }
      return { up: r.UP, anj: r.ANJ, anjv: r.ANJV, nrua: r.NRUA, sprt: r.SPRT, stare: r.STARE, period: r.PERIOD, sups };
    });
    return { ups };
  }

  return { citesteDbf, structuraDinTot };
});
