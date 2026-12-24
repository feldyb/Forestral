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
        else r[c.nume] = text(u8, o, c.lung).replace(/\s+$/, '');   // spațiul din față contează (UA2 ' A', EXP ' V')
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

  // structurile tabelelor AS2007 (șabloanele os0.dbf / osc0.dbf din as2007.exe): os<fil><os>.dbf = fișa UA cu cele 8 elemente,
  // osc<fil><os>.dbf = valorile calculate ale elementelor
  const camp = (s) => s.split(' ').map((x) => { const m = x.match(/^(\w+):([CN])(\d+)(?:\.(\d+))?$/); return { nume: m[1], tip: m[2], lung: +m[3], zec: +(m[4] || 0) }; });
  const STRUCTURA = {
    os: camp('ADM:N1 UP:N2 UA1:N3 UA2:C2 CRSNULL:N1 PROP:N2 DEC1:N1 DEC2:N1 DEC3:N1 SUP:C1 FF:N3 SPR:N5.2 FLS:N2 GF:N1 FCT1:C2 FCT2:C2 FCT3:C2 RLF:N2 CNF:C1 EXP:C2 INC:N2 ALT1:N6.1 ALT2:N4 SOL:C4 ERZ:C2 FLR:N2 TS:N4 INV:N1 TP:N4 CRTI:C1 POL1:N1 POL2:N1 POL3:C1 LIT:N1 DRM:C5 DST:N2 STR:N1 CNS:N3.1 CLP:N1 TA:N3 REG:N1 TE:N3 EX:N1 URG:N2 PRM:N2 NIN:N1 NID:N1 LX1:C3 LX2:C3 LP1:C2 LP2:C2 LP3:C2 DC1:C2 DC2:C2 DC3:C2 DC4:C2 SBA:C5 SO:N1 MR:N1 DS:N1 CEL1:C3 CPR1:N2 CEL:C20 VS:N2 SOC:N1 RS:N1 MEL1:C3 MPR1:N2 MEL:C20 NRS:N1 ELM1:C3 MRG1:N1 PROV1:C6 PRP1:N2 SPF1:N6.2 VRT1:N3 AMS1:N1 ELG1:N1 VIT1:N1 TEL1:N1 CAL1:N2 PEX11:N2 PEX12:N2 PEX13:N2 DM1:N2 HM1:N2 M1:N1 HSI1:N2 CP1:N1 VOL1:N4 CRS1:N4.1 CRSC1:N4.1 ELM2:C3 MRG2:N1 PROV2:C6 PRP2:N2 SPF2:N6.2 VRT2:N3 AMS2:N1 ELG2:N1 VIT2:N1 TEL2:N1 CAL2:N2 PEX21:N2 PEX22:N2 PEX23:N2 DM2:N2 HM2:N2 M2:N1 HSI2:N2 CP2:N1 VOL2:N4 CRS2:N4.1 CRSC2:N4.1 ELM3:C3 MRG3:N1 PROV3:C6 PRP3:N2 SPF3:N6.2 VRT3:N3 AMS3:N1 ELG3:N1 VIT3:N1 TEL3:N1 CAL3:N2 PEX31:N2 PEX32:N2 PEX33:N2 DM3:N2 HM3:N2 M3:N1 HSI3:N2 CP3:N1 VOL3:N4 CRS3:N4.1 CRSC3:N4.1 ELM4:C3 MRG4:N1 PROV4:C6 PRP4:N2 SPF4:N6.2 VRT4:N3 AMS4:N1 ELG4:N1 VIT4:N1 TEL4:N1 CAL4:N2 PEX41:N2 PEX42:N2 PEX43:N2 DM4:N2 HM4:N2 M4:N1 HSI4:N2 CP4:N1 VOL4:N4 CRS4:N4.1 CRSC4:N4.1 ELM5:C3 MRG5:N1 PROV5:C6 PRP5:N2 SPF5:N6.2 VRT5:N3 AMS5:N1 ELG5:N1 VIT5:N1 TEL5:N1 CAL5:N2 PEX51:N2 PEX52:N2 PEX53:N2 DM5:N2 HM5:N2 M5:N1 HSI5:N2 CP5:N1 VOL5:N4 CRS5:N4.1 CRSC5:N4.1 ELM6:C3 MRG6:N1 PROV6:C6 PRP6:N2 SPF6:N6.2 VRT6:N3 AMS6:N1 ELG6:N1 VIT6:N1 TEL6:N1 CAL6:N2 PEX61:N2 PEX62:N2 PEX63:N2 DM6:N2 HM6:N2 M6:N1 HSI6:N2 CP6:N1 VOL6:N4 CRS6:N4.1 CRSC6:N4.1 ELM7:C3 MRG7:N1 PROV7:C6 PRP7:N2 SPF7:N6.2 VRT7:N3 AMS7:N1 ELG7:N1 VIT7:N1 TEL7:N1 CAL7:N2 PEX71:N2 PEX72:N2 PEX73:N2 DM7:N2 HM7:N2 M7:N1 HSI7:N2 CP7:N1 VOL7:N4 CRS7:N4.1 CRSC7:N4.1 ELM8:C3 MRG8:N1 PROV8:C6 PRP8:N2 SPF8:N6.2 VRT8:N3 AMS8:N1 ELG8:N1 VIT8:N1 TEL8:N1 CAL8:N2 PEX81:N2 PEX82:N2 PEX83:N2 DM8:N2 HM8:N2 M8:N1 HSI8:N2 CP8:N1 VOL8:N4 CRS8:N4.1 CRSC8:N4.1 STA:C1'),
    osc: camp('ADM:N1 UP:N2 UA1:N3 UA2:C2 DMC1:N4.1 DMC2:N4.1 DMC3:N4.1 DMC4:N4.1 DMC5:N4.1 DMC6:N4.1 DMC7:N4.1 DMC8:N4.1 HMC1:N4.1 HMC2:N4.1 HMC3:N4.1 HMC4:N4.1 HMC5:N4.1 HMC6:N4.1 HMC7:N4.1 HMC8:N4.1 CPC1:N3.1 CPC2:N3.1 CPC3:N3.1 CPC4:N3.1 CPC5:N3.1 CPC6:N3.1 CPC7:N3.1 CPC8:N3.1 VEXRA1:N5 VEXRA2:N5 VEXRA3:N5 VEXRA4:N5 VEXRA5:N5 VEXRA6:N5 VEXRA7:N5 VEXRA8:N5 VEXCU1:N5 VEXCU2:N5 VEXCU3:N5 VEXCU4:N5 VEXCU5:N5 VEXCU6:N5 VEXCU7:N5 VEXCU8:N5 VEXIG1:N5 VEXIG2:N5 VEXIG3:N5 VEXIG4:N5 VEXIG5:N5 VEXIG6:N5 VEXIG7:N5 VEXIG8:N5 VEXPR1:N5 VEXPR2:N5 VEXPR3:N5 VEXPR4:N5 VEXPR5:N5 VEXPR6:N5 VEXPR7:N5 VEXPR8:N5 VEXTC1:N5 VEXTC2:N5 VEXTC3:N5 VEXTC4:N5 VEXTC5:N5 VEXTC6:N5 VEXTC7:N5 VEXTC8:N5')
  };
  const CP_INV = {}; for (let i = 0; i < CP1250.length; i++) CP_INV[CP1250[i]] = 0x80 + i;
  // scrie un tabel dBase III (0x03, ca os0.dbf al AS2007), fără index: AS2007 îl preia cu „Import UP selectat” (APPEND FROM)
  function scrieDbf({ campuri, randuri }) {
    const hl = 32 + campuri.length * 32 + 1, rl = 1 + campuri.reduce((s, c) => s + c.lung, 0);
    const u8 = new Uint8Array(hl + randuri.length * rl + 1).fill(0x20), dv = new DataView(u8.buffer);
    u8.fill(0, 0, hl); const d = new Date();
    u8[0] = 0x03; u8[1] = d.getFullYear() - 1900; u8[2] = d.getMonth() + 1; u8[3] = d.getDate();
    dv.setUint32(4, randuri.length, true); dv.setUint16(8, hl, true); dv.setUint16(10, rl, true); u8[29] = 0x03;   // cod pagină Windows ANSI, ca AS2007
    campuri.forEach((c, i) => {
      const o = 32 + i * 32;
      if (c.nume.length > 10 || !/^[CN]$/.test(c.tip)) throw new Error('Câmp DBF nesuportat: ' + c.nume);
      for (let k = 0; k < c.nume.length; k++) u8[o + k] = c.nume.charCodeAt(k);
      u8[o + 11] = c.tip.charCodeAt(0); u8[o + 16] = c.lung; u8[o + 17] = c.zec;
    });
    u8[hl - 1] = 0x0d;
    randuri.forEach((r, n) => {
      let p = hl + n * rl + 1;
      campuri.forEach((c) => {
        const v = r[c.nume];
        let s;
        if (c.tip === 'N') {
          const x = typeof v === 'number' ? v : parseFloat(v);
          s = (isNaN(x) ? 0 : x).toFixed(c.zec);
          if (s.length > c.lung) throw new Error(`${c.nume} = ${v}: nu încape în ${c.lung} caractere`);
          s = s.padStart(c.lung);
        } else s = (v === undefined || v === null ? '' : String(v)).slice(0, c.lung).padEnd(c.lung);
        for (let k = 0; k < c.lung; k++) { const ch = s[k], cc = ch.charCodeAt(0); u8[p + k] = cc < 0x80 ? cc : CP_INV[ch] || 0x3f; }
        p += c.lung;
      });
    });
    u8[u8.length - 1] = 0x1a;
    return u8;
  }

  return { citesteDbf, structuraDinTot, scrieDbf, STRUCTURA };
});
