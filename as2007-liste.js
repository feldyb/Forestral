/*
 * as2007-liste.js - listele AS2007 calculate din fisele UA (OSxxxxA) si elementele lor (OSxxxxS).
 * Fiecare lista intoarce un tabel (array de randuri) in structura fisierelor l<ocol><up>_<cod>.XLS din AS2007.
 *
 *   const L = AS2007L.init(AS2007);                 // motorul de calcul (as2007.js), deja initializat cu tabelele
 *   const ctx = L.context(randuriA, randuriS, {ocol:'5004', os:'4', up:4, cic:{A:100}});
 *   const tabel = L.lista('023', ctx);              // [[antet...], [ocol...], ['O.S.4 UP: 4', ...], ...]
 *   L.coduri                                        // listele disponibile
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.AS2007L = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  let AS = null;
  const rnd = (v, n) => AS.rnd(v, n || 0);
  const N = (v) => { const x = parseFloat(v); return isNaN(x) ? 0 : x; };
  const S = (v) => (v === undefined || v === null ? '' : String(v));
  const T = (v) => S(v).trim();
  const r2 = (v) => rnd(v, 2);
  const pad = (s, n) => { s = S(s); return s.length >= n ? s : ' '.repeat(n - s.length) + s; };
  const padR = (s, n) => { s = S(s); return s.length >= n ? s : s + ' '.repeat(n - s.length); };

  // ---------- context: UA-urile si elementele unui UP ----------
  function context(rowsA, rowsS, p) {
    p = p || {};
    const up = N(p.up);
    const key = (r) => N(r.up) + '|' + N(r.ua1) + '|' + T(r.ua2);
    const uas = rowsA.filter((r) => N(r.up) === up).map((r) => Object.assign({}, r, { ua2: S(r.ua2), _k: key(r), els: [] }));
    const idx = {}; uas.forEach((u) => { idx[u._k] = u; });
    rowsS.filter((r) => N(r.up) === up).forEach((r) => {
      const u = idx[key(r)]; if (!u) return;
      u.els.push(Object.assign({}, r, { elm: T(r.elm), ua: u }));
    });
    const els = []; uas.forEach((u) => u.els.forEach((e) => els.push(e)));
    // cel mult 10 specii in liste: speciile in plus (cele mai mici) trec la DM (foioase moi) sau DT (restul foioaselor)
    const m = {}; els.forEach((e) => { if (N(e.spf)) add02(m[e.elm] = m[e.elm] || acc02(), e); });
    let ord = ordine(m); const map = {};
    while (ord.length > 10) {
      const k = ord.slice().reverse().find((x) => x !== 'DM' && x !== 'DT' && !RASINOASE.has(x)); if (!k) break;
      const g = MOI.has(k) ? 'DM' : 'DT'; map[k] = g; Object.keys(map).forEach((z) => { if (map[z] === k) map[z] = g; });
      const a = m[g] || acc02(); const b = m[k];
      b.spr.forEach((v, i) => { a.spr[i] += v; }); b.cns.forEach((v, i) => { a.cns[i] += v; });
      ['sprt', 'cnst', 'vol', 'crs', 'vrt', 'clp'].forEach((f) => { a[f] += b[f]; }); m[g] = a; delete m[k]; ord = ordine(m);
    }
    els.forEach((e) => { e.elm0 = e.elm; if (map[e.elm]) e.elm = map[e.elm]; });
    uas.forEach((u) => { u.sup = T(u.sup); u.cv = Math.min(Math.max(Math.ceil(N(u.ta) / 20), 1), 7);
      u.clexp = Math.min(Math.max(Math.floor((N(u.te) - N(u.ta)) / 10) + 1, 1), 7); });
    const ordDe = (lista) => { const mm = {}; lista.forEach((e) => { if (N(e.spf)) add02(mm[e.elm] = mm[e.elm] || acc02(), e); }); return ordine(mm); };
    const ord1De = (lista) => { const mm = {}; lista.forEach((e) => { if (N(e.spf)) mm[e.elm0] = (mm[e.elm0] || 0) + N(e.spf); }); return Object.keys(mm).sort((x, y) => mm[y] - mm[x]); };
    const sups = [...new Set(uas.map((u) => u.sup))].filter((x) => x).sort();
    const ordSup = {}; sups.forEach((k) => { ordSup[k] = ordDe(els.filter((e) => e.ua.sup === k)); });
    return {
      ocol: S(p.ocol), os: S(p.os), up, cic: p.cic || {}, uas, els, sups, ordUP: ordDe(els), ordSup, ord1UP: ord1De(els),
      titlu: 'O.S.' + S(p.os) + ' UP: ' + up
    };
  }
  const DEN_SPECII = {"ALT": "ALUN T.", "AN": "ANIN ALB", "ANN": "ANIN N.", "AR": "ARTAR", "ARA": "ARTAR AM.", "BR": "BRAD", "CA": "CARPEN", "CAP": "CASTAN P.", "CAS": "CASTAN C.", "CD": "CORCODUS", "CE": "CER", "CI": "CIRES", "CLA": "CELTISA", "CLO": "CELTISO", "CR": "CARPINITA", "CS": "CENUSAR", "CT": "CATALPA", "DD": "DUD", "DM": "DIV.MOI", "DR": "DIV.RAS.", "DT": "DIV.TARI", "DU": "DUGLAS", "EX": "DIV.EXOT.", "FA": "FAG", "FR": "FRASIN C.", "FRA": "FRASIN A.", "FRB": "FRASIN B.", "FRP": "FRASIN P.", "GI": "GIRNITA", "GL": "GLADITA", "GO": "GORUN", "JE": "JUNIPER", "JU": "JUGASTRU", "KL": "KOELRAT", "LA": "LARICE", "MA": "MAR", "ME": "MESTEACAN", "MJ": "MOJDREAN", "ML": "MALIN", "MLA": "MALIN AMERICAN", "MO": "MOLID", "NU": "NUC C.", "NUA": "NUC A.", "OT": "OTETAR", "PA": "PALTIN C.", "PAM": "PALTIN M.", "PI": "PIN SILV.", "PIC": "PIN CEMB.", "PIN": "PIN NEGRU", "PIS": "PIN STROB", "PLA": "PLOP ALB", "PLC": "PLOP C.", "PLN": "PLOP N.", "PLT": "PLOP TR.", "PLX": "PLOPI EA.", "PLY": "PLOPI EA.", "PLZ": "PLOPI EA.", "PR": "PAR", "PRN": "PRUN", "PTL": "PLATAN", "SA": "SALCIE A.", "SAC": "SALCIE C.", "SAP": "PLESNITOARE", "SB": "SORB", "SC": "SALCIM", "SCJ": "SALCIM J.", "SL": "SALCIOARA", "SR": "SCORUS", "ST": "STEJAR PD", "STB": "STEJAR BR.", "STP": "STEJAR PF.", "STR": "STEJAR R.", "TA": "TAXODIUM", "TE": "TEI ARG.", "TEM": "TEI M.", "TEP": "TEI P.", "TI": "TISA", "TU": "TUIA", "ULC": "ULM CIMP", "ULM": "ULM MUNTE", "ULV": "VELNIS", "VIT": "VISIN T."};
  const DEN_TP = {"01": ["CARPINETE", ""], "02": ["TEISURI", ""], "03": ["PALTINISURI", ""], "04": ["FRASINETE", "STEPA"], "05": ["ULMETE", ""], "11": ["MOLIDISURI", "PURE"], "12": ["MOLIDETO-", "BRADETE"], "13": ["AMESTECURI", "MOLID-BRAD-FAG"], "14": ["MOLIDETO-", "FAGETE"], "15": ["MOLIDETO-", "LARICETE"], "16": ["AMESTECURI", "MOLID-ZIMBRU"], "17": ["AMESTECURI", "RASIN.-GORUN"], "21": ["BRADETE", "PURE"], "22": ["BRADETO-", "FAGETE"], "23": ["BRADETE SI", "FAGETE AMESTEC"], "31": ["PINETE PURE", "PIN SILVESTRU"], "32": ["PINETE PURE", "DE PIN NEGRU"], "34": ["LARICETE", "PURE"], "35": ["LARICETO-", "CEMBRETE"], "36": ["CEMBRETE", ""], "41": ["FAGETE PURE", "MONTANE"], "42": ["FAGETE PURE", "DE DEALURI"], "43": ["FAGETE", "AMESTECATE"], "51": ["GORUNETE", "PURE"], "52": ["GORUNETO-", "FAGETE"], "53": ["SLEAURI DE", "DEAL CU GORUN"], "54": ["GORUNETO-", "STEJARETE"], "55": ["SLEAURI DE", "DEAL CU GO,ST"], "61": ["STEJARETE", "PURE DE STEJAR"], "62": ["SLEAU DEAL", "CIMPIE DE ST"], "63": ["SLEAURI", "DE LUNCA"], "71": ["CERETE", "PURE"], "72": ["GIRNITETE", "PURE"], "73": ["CERETO-", "GIRNITETE"], "74": ["AMES.CI CE", "CU STEJ.MEZOF"], "75": ["CERO-SLEAU", "GIRNITETO-SL."], "81": ["STEJARETE", "PURE DE STB"], "82": ["STEJARETE", "PURE DE STP"], "83": ["AMESTECURI", "DE STB SI STP"], "84": ["AMESTECURI", "DE STEJ.CE,GI"], "85": ["SL. SILVOS", "CU STB SI STP"], "91": ["PLOPISURI", "PURE DE PLA"], "92": ["PLOPISURI", "PURE DE PLN"], "93": ["PLOPIS AMES", "DE PLA SI PLN"], "94": ["PLOPISURI", "DE PLT"], "95": ["SALCETE", "PURE"], "96": ["AMESTECURI", "DE PLOP-SALCIE"], "97": ["ANINISURI", "DE ANIN NEGRU"], "98": ["ANINISURI", "DE ANIN ALB"], "99": ["AMESTECURI", "DE ANN SI AN"]};
  const ETAJ = ['', 'F SA', 'FM3', 'FM2', 'FM1+FD4', 'FD3', 'FD2', 'FD1', 'FC', 'SS'];
  const COD_SPECIE = {"ALT": 22, "AN": 58, "ANN": 59, "AR": 23, "ARA": 24, "BR": 1, "CA": 25, "CAP": 26, "CAS": 27, "CD": 28, "CE": 15, "CI": 29, "CLA": 77, "CLO": 78, "CR": 30, "CS": 60, "CT": 76, "DD": 31, "DM": 74, "DR": 13, "DT": 57, "DU": 2, "EX": 12, "FA": 14, "FR": 32, "FRA": 33, "FRB": 34, "FRP": 35, "GI": 16, "GL": 36, "GO": 17, "JE": 75, "JU": 37, "KL": 79, "LA": 3, "MA": 38, "ME": 39, "MJ": 40, "ML": 80, "MLA": 81, "MO": 4, "NU": 41, "NUA": 42, "OT": 43, "PA": 44, "PAM": 45, "PI": 5, "PIC": 6, "PIN": 7, "PIS": 8, "PLA": 61, "PLC": 62, "PLN": 63, "PLT": 64, "PLX": 65, "PLY": 66, "PLZ": 67, "PR": 46, "PRN": 47, "PTL": 48, "SA": 68, "SAC": 69, "SAP": 70, "SB": 49, "SC": 50, "SCJ": 82, "SL": 51, "SR": 52, "ST": 18, "STB": 19, "STP": 20, "STR": 21, "TA": 9, "TE": 71, "TEM": 72, "TEP": 73, "TI": 10, "TU": 11, "ULC": 53, "ULM": 54, "ULV": 55, "VIT": 56};   // codul de ordine din nomenclator: 1-13 rasinoase, 14 fag, 15-21 stejari, 22-57 diverse tari, 58-74 diverse moi
  const codSp = (k) => COD_SPECIE[k] || 0;
  const NOM = {"3": {"40": ["DEGAJARI,COMPLETARI", ""], "41": ["DEGAJARI", ""], "42": ["DEGAJARI INTIRZIATE", ""], "44": ["EMONDAJ", ""], "45": ["ELAGAJ ARTIFICIAL", ""], "46": ["T.IGIENA", ""], "47": ["CURATIRI", ""], "48": ["RARITURI", ""], "51": ["AJUTORAREA REG NATURALE", ""], "52": ["IMPADURIRI(dupa T. de reg)", ""], "53": ["IMPADURIRI(fara T de reg)", ""], "54": ["COMPLETARI", ""], "55": ["IMPADURIRI(poieni si goluri)", ""], "56": ["INGRIJIREA CULTURILOR", ""], "57": ["INGRIJIREA CULTURILOR,COMPL", ""], "58": ["INGRIJIREA SEMINTISULUI", ""], "59": ["INGRIJIREA SEMINTISULUI,IMP", ""], "AC": ["T.PROPUSE ACCIDENTALE", ""], "CG": ["CRING GRADINARIT", ""], "CJ": ["CRING-TAIERE DE JOS", ""], "CS": ["CRING-TAIERE SCAUN", ""], "CZ": ["CRING-TAIERE CAZANIRE", ""], "G5": ["T.GRADINARITE,IMPADURIRI", ""], "GD": ["T.GRADINARITE", ""], "J0": ["T.IGIENA(T.cvasigrad dec II)", ""], "J5": ["T.CVASIGRADINARITE(jard),IMP", ""], "JD": ["T.CVASIGRADINARITE(jard)", ""], "P0": ["T.IGIENA(T.progresive decII)", ""], "P1": ["T.PROGRESIVE(insamintare)", ""], "P2": ["T.PROGRESIVE(punere lumina)", ""], "P3": ["T.PROGRESIVE(insam,p lum)", ""], "P4": ["T.PROGRESIVE(margine de masiv)", ""], "P5": ["T.PROGRESIVE(racordare)IMPAD", ""], "P6": ["T.PROGRESIVE(ins,lun,rac)IMP", ""], "P7": ["T.PROGRESIVE(p lum.,rac)IMPAD", ""], "P8": ["T.PROGRESIVE IMPAD SUB MASIV", ""], "P9": ["T.PROGRESIVE(racordare)", ""], "R0": ["T.IGIENA(T.rase,benzi decII)", ""], "R1": ["T.RASE,IMPADURIRI", ""], "R2": ["T.RASE BENZI ALATURATE", ""], "R3": ["T.RASE BENZI ALTERNE", ""], "R4": ["T.RASE BENZI ALATURATE,IMPAD", ""], "R5": ["T.RASE BENZI ALTERNE,IMPAD", ""], "R9": ["T.RASE(neurmate de impad)", ""], "S0": ["T.IGIENA(T.succesive dec.II)", ""], "S1": ["T.SUCCESIVE(insamintare)", ""], "S2": ["T.SUCCESIVE(dezvoltare)", ""], "S3": ["T.SUCCESIVE(insam,dezv.)", ""], "S4": ["T.SUCCESIVE MARGINE MASIV", ""], "S5": ["T.SUCCESIVE(def) IMPAD", ""], "S6": ["T.SUCCESIVE(insam.def),IMPAD", ""], "S7": ["T.SUCCESIVE(dezv,def),IMPAD", ""], "S8": ["T.SUCCESIVE IMPAD SUB MASIV", ""], "S9": ["T.SUCCESIVE(definitiva)", ""], "T5": ["T.TRASF GRADINARIT,IMPAD", ""], "TC": ["TAIERI DE CONSERVARE", ""], "TG": ["T.TRANSFORMARI GRADINARIT", ""], "Z0": ["T.IGIENA(T.cring dec II)", ""], "Z5": ["T.CRING,IMPADURIRI", ""]}, "5": {"10": ["Terenuri de reimpadurit", ""], "20": ["Poieni si goluri de impadurit", ""], "31": ["Linii parcelare principale", ""], "32": ["Linii de vinatoare", ""], "33": ["Instalatii de transport", ""], "34": ["Cladiri,curti si depozite permanente", ""], "35": ["Pepiniere,plantatii semincere", ""], "36": ["Culturi de arbusti fructiferi", ""], "37": ["Terenuri cultivate pentru adm.", ""], "38": ["Terenuri cu fazanerii,pastravarii,etc.", ""], "39": ["Ape care fac parte din FF", ""], "40": ["Linii de inalta tensiune cultivate", ""], "41": ["Linii de inalta tensiune necultivate", ""], "45": ["Terenuri neproductive", ""], "51": ["Terenuri scoase temporar din FF", ""], "52": ["Ocupatii si litigii", ""], "99": ["Terenuri din gr. 1 functionala", ""]}, "6": {"0101": ["distric", ""], "0102": ["eutric", ""], "0103": ["rendzinic", ""], "0104": ["scheletic", ""], "0105": ["subscheletic", ""], "0106": ["histic", ""], "0201": ["distric", ""], "0202": ["eutric", ""], "0203": ["calcaric", ""], "0204": ["molic", ""], "0205": ["umbric", ""], "0206": ["pelic", ""], "0207": ["scheletic", ""], "0208": ["subscheletic", ""], "0209": ["litic", ""], "0210": ["stagnic", ""], "0211": ["salinic", ""], "0301": ["distric", ""], "0302": ["eutric", ""], "0303": ["molic", ""], "0304": ["umbric", ""], "0305": ["calcaric", ""], "0306": ["gleic", ""], "0307": ["sodic", ""], "0308": ["salinic", ""], "0309": ["fragipan slab dezvoltat", ""], "0310": ["fragipan puternic dezvoltat", ""], "0401": ["distric", ""], "0402": ["eutric", ""], "0403": ["molic", ""], "0404": ["umbric", ""], "0405": ["calcaric", ""], "0406": ["vertic", ""], "0407": ["prundic", ""], "0408": ["subprundic", ""], "0409": ["psamic", ""], "0410": ["pelic", ""], "0411": ["coluvic", ""], "0412": ["coluvic molic", ""], "0413": ["cumulic", ""], "0414": ["gleic", ""], "0415": ["salinic", ""], "0416": ["sodic", ""], "0417": ["entic", ""], "0418": ["entic - litic", ""], "0419": ["entic - gleic", ""], "0420": ["entic - salinic", ""], "0421": ["molic - vertic", ""], "0422": ["molic - litic", ""], "0423": ["molic - gleic", ""], "0424": ["molic-salinic", ""], "0425": ["molic - alcalic", ""], "0426": ["vertic - gleic", ""], "0427": ["vertic- salinic", ""], "0428": ["vertic - sodic", ""], "0429": ["salinic - alcalic", ""], "0501": ["urbic", ""], "0502": ["rudic", ""], "0503": ["garbic", ""], "0504": ["spolic", ""], "0505": ["mixic", ""], "0506": ["reductic", ""], "0507": ["psamic", ""], "0508": ["pelic", ""], "0509": ["copertic", ""], "0510": ["litic", ""], "0511": ["litoplacic", ""], "1101": ["tipic", ""], "1102": ["maronic", ""], "1103": ["psamic", ""], "1104": ["gleic", ""], "1105": ["salinic", ""], "1106": ["sodic", ""], "1201": ["tipic", ""], "1202": ["psamic", ""], "1203": ["pelic", ""], "1204": ["vertic", ""], "1205": ["gleic", ""], "1206": ["aluvic", ""], "1207": ["calcaric", ""], "1208": ["kastanic", ""], "1209": ["maronic", ""], "1210": ["cambic", ""], "1211": ["argic", ""], "1212": ["greic", ""], "1213": ["salinic", ""], "1214": ["sodic", ""], "1215": ["litic", ""], "1216": ["cambic - gleic", ""], "1217": ["cambic - salinic", ""], "1218": ["cambic - sodic", ""], "1219": ["argic-salinic", ""], "1220": ["argic-sodic", ""], "1221": ["gleic-salinic", ""], "1222": ["gleic-sodic", ""], "1301": ["tipic", ""], "1302": ["greic", ""], "1303": ["psamic", ""], "1304": ["pelic", ""], "1305": ["vertic", ""], "1306": ["gleic", ""], "1307": ["stagnic", ""], "1308": ["clinogleic", ""], "1309": ["aluvic", ""], "1310": ["cambic", ""], "1311": ["argic", ""], "1312": ["calcaric", ""], "1313": ["marnic", ""], "1314": ["argic - vertic", ""], "1315": ["argic - gleic", ""], "1316": ["argic-stagnic", ""], "1317": ["greic-gleic", ""], "1318": ["greic-stagnic", ""], "1319": ["stagnic-vertic", ""], "1320": ["cambic-gleic", ""], "1321": ["cambic-greic", ""], "1401": ["calcarica", ""], "1402": ["eutrica", ""], "1403": ["cambica", ""], "1404": ["scheletica", ""], "1405": ["subscheletica", ""], "2101": ["tipic", ""], "2102": ["molic", ""], "2103": ["roscat", ""], "2104": ["rodic", ""], "2105": ["psamic", ""], "2106": ["pelic", ""], "2107": ["vertic", ""], "2108": ["stagnic", ""], "2109": ["gleic", ""], "2110": ["calcic", ""], "2111": ["litic", ""], "2112": ["scheletic", ""], "2113": ["subscheletic", ""], "2114": ["sodic", ""], "2115": ["molic-roscat", ""], "2116": ["roscat - vertic", ""], "2117": ["roscat - gleic", ""], "2118": ["molic - vertic", ""], "2119": ["molic - gleic", ""], "2120": ["vertic - gleic", ""], "2121": ["vertic - stagnic", ""], "2201": ["tipic", ""], "2202": ["umbric", ""], "2203": ["roscat", ""], "2204": ["rodic", ""], "2205": ["calcic", ""], "2206": ["rezicalcaric", ""], "2207": ["psamic", ""], "2208": ["vertic", ""], "2209": ["albic", ""], "2210": ["glosic", ""], "2211": ["planic", ""], "2212": ["stagnic", ""], "2213": ["gleic", ""], "2214": ["litic", ""], "2215": ["scheletic", ""], "2216": ["subscheletic", ""], "2217": ["sodic", ""], "2218": ["roscat-vertic", ""], "2219": ["roscat - planic", ""], "2220": ["roscat - gleic", ""], "2221": ["albic - vertic", ""], "2222": ["albic - rodic", ""], "2223": ["albic - litic", ""], "2224": ["albic - gleic", ""], "2225": ["albic-stagnic", ""], "2226": ["albic - solodic", ""], "2227": ["vertic - planic", ""], "2228": ["vertic - stagnic", ""], "2229": ["planic - stagnic", ""], "2230": ["rodic - litic", ""], "2231": ["rodic - stagnic", ""], "2232": ["gleic - stagnogleic", ""], "2301": ["tipic", ""], "2302": ["umbric", ""], "2303": ["preluvic", ""], "2304": ["albic", ""], "2305": ["stagnic", ""], "2306": ["litic", ""], "2307": ["scheletic", ""], "2308": ["subscheletic", ""], "2401": ["tipic", ""], "2402": ["albic", ""], "2403": ["vertic", ""], "2404": ["stagnic", ""], "2405": ["solodic", ""], "2406": ["vertic - stagnic", ""], "2407": ["albic - vertic", ""], "2408": ["albic - gleic", ""], "2409": ["albic - satgnic", ""], "3101": ["tipic", ""], "3102": ["molic", ""], "3103": ["psamic", ""], "3104": ["pelic", ""], "3105": ["vertic", ""], "3106": ["andic", ""], "3107": ["gleic", ""], "3108": ["stagnic", ""], "3109": ["aluvic", ""], "3110": ["litic", ""], "3111": ["scheletic", ""], "3112": ["subscheletic", ""], "3113": ["salinic", ""], "3114": ["alcalizat", ""], "3115": ["rodic", ""], "3116": ["rendzinic", ""], "3117": ["marnic", ""], "3118": ["rodic-litic", ""], "3119": ["gleic-salinic", ""], "3120": ["gleic-sodic", ""], "3121": ["molic-gleic", ""], "3122": ["marnic", ""], "3201": ["tipic", ""], "3202": ["umbric", ""], "3203": ["psamic", ""], "3204": ["andic", ""], "3205": ["prespodic", ""], "3206": ["litic", ""], "3207": ["scheletic", ""], "3208": ["subscheletic", ""], "3209": ["aluvic", ""], "3210": ["gleic", ""], "3211": ["gleic-umbric", ""], "4101": ["tipic", ""], "4102": ["umbric", ""], "4103": ["histic", ""], "4104": ["litic", ""], "4105": ["scheletic", ""], "4106": ["subscheletic", ""], "4201": ["tipic", ""], "4202": ["umbric", ""], "4203": ["feriluvic", ""], "4204": ["criostagnic", ""], "4205": ["histic", ""], "4206": ["litic", ""], "4207": ["scheletic", ""], "4208": ["subscheletic", ""], "4301": ["tipic", ""], "4302": ["histic", ""], "4303": ["litic", ""], "4304": ["scheletic", ""], "4305": ["subscheletic", ""], "5101": ["tipic", ""], "5102": ["litic", ""], "5103": ["scheletic", ""], "5104": ["subscheletic", ""], "5105": ["aluvic", ""], "5106": ["cambic", ""], "5201": ["tipic", ""], "5202": ["cambic", ""], "5203": ["litic", ""], "5204": ["scheletic", ""], "5205": ["subscheletic", ""], "6101": ["distric", ""], "6102": ["eutric", ""], "6103": ["umbric", ""], "6104": ["molic", ""], "6105": ["cambic", ""], "6106": ["litic", ""], "6107": ["scheletic", ""], "6108": ["subscheletic", ""], "6109": ["histic", ""], "7101": ["tipic", ""], "7102": ["luvic", ""], "7103": ["albic", ""], "7104": ["vertic", ""], "7105": ["gleic", ""], "7106": ["planic", ""], "7107": ["vertic-luvic", ""], "7108": ["vertic-albic", ""], "7109": ["gleic-luvic", ""], "7110": ["gleic-albic", ""], "7111": ["histic", ""], "7201": ["distric", ""], "7202": ["eutric", ""], "7203": ["calcaric", ""], "7204": ["molic", ""], "7205": ["cernic", ""], "7206": ["umbric", ""], "7207": ["cambic", ""], "7208": ["psamic", ""], "7209": ["pelic", ""], "7210": ["aluvic", ""], "7211": ["histic", ""], "7212": ["tionic", ""], "7301": ["distric", ""], "7302": ["eutric", ""], "7303": ["calcaric", ""], "7304": ["entic", ""], "7305": ["psamic", ""], "7306": ["pelic", ""], "7307": ["salinic", ""], "7308": ["histic", ""], "7309": ["tionic", ""], "8101": ["tipic", ""], "8102": ["cu soda", ""], "8103": ["calcaric", ""], "8104": ["molic", ""], "8105": ["sodic", ""], "8106": ["vertic", ""], "8107": ["gleic", ""], "8108": ["psamic", ""], "8109": ["pelic", ""], "8201": ["tipic", ""], "8202": ["calcaric", ""], "8203": ["molic", ""], "8204": ["luvic", ""], "8205": ["albic", ""], "8206": ["salinic", ""], "8207": ["stagnic", ""], "8208": ["gleic", ""], "8209": ["solodic", ""], "8211": ["entic", ""], "8212": ["psamic", ""], "8213": ["pelic", ""], "9101": ["tipic", ""], "9102": ["brunic", ""], "9103": ["argic", ""], "9104": ["gleic", ""], "9105": ["stagnic", ""], "9201": ["tipic", ""], "9202": ["brunic", ""], "9203": ["stagnic", ""], "9204": ["gleic", ""], "9205": ["nodulocalcaric", ""], "9206": ["salinic", ""], "9207": ["sodic", ""], "A101": ["hortic", ""], "A102": ["antracvic", ""], "A103": ["psamic", ""], "A104": ["pelic", ""], "A105": ["calcaric", ""], "A106": ["eutric", ""], "A107": ["distric", ""], "A201": ["tipic", ""], "A202": ["cambic", ""], "A203": ["argic", ""], "A204": ["andic", ""], "A205": ["spodic", ""], "A206": ["calcaric", ""], "A207": ["psamic", ""], "A208": ["pelic", ""], "A209": ["stagnic", ""], "A210": ["litic", ""], "A211": ["scheletic", ""], "A212": ["subscheletic", ""], "A213": ["eutric", ""], "B101": ["distric", ""], "B102": ["eutric", ""], "B103": ["salinic", ""], "B104": ["teric", ""], "B105": ["tionic", ""], "B201": ["distric", ""], "B202": ["eutric", ""], "B203": ["litic", ""], "0100": ["Litosol (LS)", ""], "0200": ["Regosol (RS)", ""], "0300": ["Psamosol (PS)", ""], "0400": ["Aluviosol (AS)", ""], "0500": ["Entiantrosol (ET)", ""], "1100": ["Kastanoziom (KZ)", ""], "1200": ["Cernoziom (CZ)", ""], "1300": ["Faeoziom (FZ)", ""], "1400": ["Rendzina (RZ)", ""], "2100": ["Preluvosol (EL)", ""], "2200": ["Luvosol (LV)", ""], "2300": ["Alosol (AL)", ""], "2400": ["Planosol (PL)", ""], "3100": ["Eutricambosol (EC)", ""], "3200": ["Districambosol (DC)", ""], "4100": ["Prepodzol (EP)", ""], "4200": ["Podzol (PD)", ""], "4300": ["Criptopodzol (CP)", ""], "5100": ["Nigrosol (NS)", ""], "5200": ["Humosiosol (HS)", ""], "6100": ["Andosol (AN)", ""], "7100": ["Stagnosol (SG)", ""], "7200": ["Gleiosol", ""], "7300": ["Limnosol (LM)", ""], "8100": ["Solonceac (SC)", ""], "8200": ["Solonet (SN)", ""], "9100": ["Pelosol (PE)", ""], "9200": ["Vertosol (VS)", ""], "A100": ["Antrosol (AT)", ""], "A200": ["Erodosol", ""], "B100": ["Histosol (TB)", ""], "B200": ["Foliosol (FB)", ""], "0000": ["Protisoluri  (PRO)", ""], "1000": ["Cernisoluri (CER)", ""], "2000": ["Luvisoluri (LUV)", ""], "3000": ["Cambisoluri (CAM)", ""], "4000": ["Spodisoluri (SPO)", ""], "5000": ["Umbrisoluri (UMB)", ""], "6000": ["Andisoluri (AND)", ""], "7000": ["Hidrisoluri (HID)", ""], "8000": ["Salsodisoluri (SAL)", ""], "9000": ["Pelisoluri (PEL)", ""], "A000": ["Antrisoluri (ANT)", ""], "B000": ["Histisoluri (HIS)", ""]}, "9": {"A1": ["Alunecare slaba", "slaba"], "A2": ["Alunecare mijlocie", "mijlocie"], "A3": ["Alunecare puternica", "puternica"], "A4": ["Alunecare f. puternica", "f. puternica"], "C1": ["Vatamare vinat slaba", "slaba"], "C2": ["Vatam. vinat moderata", "moderata"], "C3": ["Vatam. vinat puternica", "puternica"], "C4": ["Vatam vinat foarte put", "f. puternica"], "E1": ["Vatamare expl. slaba", "slaba"], "E2": ["Vatamare expl moderata", "moderata"], "E3": ["Vatam. expl. puternica", "puternica"], "E4": ["Vatam. expl f puternica", "f. puternica"], "I1": ["Atac slab de daunatori", "slab"], "I2": ["Atac mediu-daunatori", "mediu"], "I3": ["Atac puternic-daunat.", "puternic"], "K1": ["Arboret slab incendiat", "slab"], "K2": ["Arboret mijl-incendiat", "mijlociu"], "K3": ["Arboret put. incendiat", "puternic"], "M1": ["Inmlast.-scurta durata", "scurta durata"], "M2": ["Inmlastinare sezoniera", "sezoniera"], "M3": ["Inmlast. permanenta", "permanenta"], "R0": ["Roca la suprafata/1,0S", "/1,0S"], "R1": ["Roca la suprafata/0,1S", "/0,1S"], "R2": ["Roca la suprafata/0,2S", "/0,2S"], "R3": ["Roca la suprafata/0,3S", "/0,3S"], "R4": ["Roca la suprafata/0,4S", "/0,4S"], "R5": ["Roca la suprafata/0,5S", "/0,5S"], "R6": ["Roca la suprafata/0,6S", "/0,6S"], "R7": ["Roca la suprafata/0,7S", "/0,7S"], "R8": ["Roca la suprafata/0,8S", "/0,8S"], "R9": ["Roca la suprafata/0,9S", "/0,9S"], "SA": ["Alte date complement.", ""], "T0": ["100% tulpini nesanat.", "100%"], "T1": ["10% tulpini nesanat.", "10%"], "T2": ["20% tulpini nesanat.", "20%"], "T3": ["30% tulpini nesanat.", "30%"], "T4": ["40% tulpini nesanat.", "40%"], "T5": ["50% tulpini nesanat.", "50%"], "T6": ["60% tulpini nesanat.", "60%"], "T7": ["70% tulpini nesanat.", "70%"], "T8": ["80% tulpini nesanat.", "80%"], "T9": ["90% tulpini nesanat.", "90%"], "U1": ["Uscare slaba", "slaba"], "U2": ["Uscare mijlocie", "mijlocie"], "U3": ["Uscare puternica", "puternica"], "U4": ["Uscare f. puternica", "f. puternica"], "V1": ["Doborituri izolate", "izolate"], "V2": ["Dob. destul de frecv.", "destul de frecv."], "V3": ["Doborituri frecvente", "frecvente"], "V4": ["Doborituri f frecvente", "f. frecvente"], "Z1": ["Rupturi izolate", "izolate"], "Z2": ["Rupt. destul de frecv.", "destul de frecv."], "Z3": ["Rupturi frecvente", "frecvente"], "Z4": ["Rupturi f. frecvente", "f. frecvente"], "A": ["Alunecare", "Alunecare"], "E": ["Vatamare de exploatare", "Vatamare de exploatare"], "C": ["Vatamare vanat", "Vatamare vanat"], "M": ["Inmlastinare", "Inmlastinare"], "K": ["Arboret incendiat", "Arboret incendiat"], "I": ["Atac daunatori", "Atac daunatori"], "R": ["Roca la suprafata", "Roca la suprafata"], "T": ["Tulpini nesanatoase", "Tulpini nesanatoase"], "U": ["Uscare", "Uscare"], "Z": ["Rupturi", "Rupturi"], "V": ["Doboraturi", "Doboraturi"]}, "10": {"1": ["Natural fundamental prod. sup.", ""], "2": ["Natural fundamental prod. mij.", ""], "3": ["Natural fundamental prod. inf.", ""], "4": ["Natural fundamental subprod.", ""], "5": ["Partial derivat", ""], "6": ["Total derivat de prod. sup.", ""], "7": ["Total derivat de prod. mij.", ""], "8": ["Total derivat de prod. inf.", ""], "9": ["Artificial de prod. sup.", ""], "A": ["Artificial de prod. mij.", ""], "B": ["Artificial de prod. inf.", ""], "C": ["Tinar nedefinit", ""]}};   // 3 lucrari, 5 categorii FLS, 6 soluri, 9 vatamari, 10 caracterul tipului
  const DEN_SUP = {"A": ["Codru regulat,", "sortimente obisnuite"], "B": ["Codru regulat,", "sortimente superioare"], "J": ["Codru cvasigradinarit", ""], "G": ["Codru gradinarit", ""], "C": ["Conversiune", "obisnuite cu teluri de protectie"], "Q": ["Crang simplu - salcam", ""], "W": ["Culturi de plopi si salcii", "selectionate pt. furnire"], "Y": ["Crang cu taieri in scaun", ""], "X": ["Zavoaie de plop si salcii", ""], "M": ["Paduri supuse regimului", "de conservare deosebita"], "E": ["Rezervatii pentru ocrotirea", "integrala a naturii"], "K": ["Rezervatii de seminte", ""], "O": ["Terenuri ce urmeaza a fi", "scoase din fondul forestier"], "D": ["Codru regulat,", "sortimente"], "I": ["Codru regulat, sortimente", "superioare cu teluri de protectie"], "L": ["Codru cvasigradinarit", "cu teluri de protectie"], "Z": ["Culturi de plopi si salcii", "select. pt. celuloza si cherestea"], "V": ["Codru regulat - paduri cu", "functii de recreere prin vanatoare"], "U": ["Crang salcamete- paduri", "cu functii de recreere prin vanatoare"]};
  const RASINOASE = new Set(Object.keys(COD_SPECIE).filter((k) => codSp(k) <= 13));
  const MOI = new Set(Object.keys(COD_SPECIE).filter((k) => codSp(k) >= 58 && codSp(k) <= 74));
  const FF = [["0", "F O N D U L   F O R E S T I E R   -   T O T A L", "P"], ["100", "TERENURI ACOPERITE CU PADURE", "PD"], ["101", "RASINOASE", "PDR"], ["102", "FOIOASE", "PDF"], ["103", "RACHITARII (CULTIVATE SI NATURALE)", "PDS"], ["200", "TERENURI CARE SERVESC NEVOILOR DE CULTURA", "PC"], ["201", "PEPINIERE", "PCP"], ["202", "PLANTAJE", "PCJ"], ["203", "COLECTII DENDROLOGICE", "PCD"], ["300", "TERENURI CARE SERVESC NEVOILOR DE PRODUCTIE SILVIC", "PS"], ["301", "ARBUSTI FRUCTIFERI (CULTURI SPECIALIZATE)", "PSZ"], ["302", "TERENURI PENTRU HRANA VANATULUI", "PSV"], ["303", "APE CURGATOARE", "PSR"], ["304", "APE STATATOARE", "PSL"], ["305", "PASTRAVARII", "PSP"], ["306", "FAZANERII", "PSF"], ["307", "CRESCATORII ANIMALE CU BLANA FINA", "PSB"], ["308", "CENTRE FRUCTE DE PADURE", "PSD"], ["309", "PUNCTE ACHIZITIE FRUCTE, CIUPERCI", "PSU"], ["310", "ATELIERE DE IMPLETITURI", "PSI"], ["311", "SECTII SI PUNCTE APICOLE", "PSA"], ["312", "USCATORII SI DEPOZITE DE SEMINTE", "PSS"], ["313", "CIUPERCARII", "PSC"], ["400", "TERENURI CARE SERVESC NEVOILOR DE ADM. FORESTIERA", "PA"], ["401", "SPATII DE PRODUCTIE SILVICA SI CAZARE PERS. SILVIC", "PAS"], ["402", "CAI FERATE FORESTIERE", "PAF"], ["403", "DRUMUIR FORESTIERE", "PAD"], ["404", "LINII DE PAZA CONTRA INCENDIILOR", "PAP"], ["405", "DEPOZITE FORESTIERE", "PAZ"], ["406", "DIGURI", "PAG"], ["407", "CANALE", "PAC"], ["408", "ALTE TERENURI", "PAA"], ["500", "TERENURI AFECTATE DE IMPADURIRI", "PI"], ["501", "CLASA DE REGENERARE", "PIR"], ["502", "TERENURI INTRATE CU ACTE LEGALE IN F. FORESTIER", "PIF"], ["600", "TERENURI NEPRODUCTIVE", "PN"], ["601", "STANCARII, ABRUPTURI", "PNS"], ["602", "BOLOVANISURI, PIETRISURI", "PNP"], ["603", "NISIPURI (ZBURATOARE SI MARINE)", "PNN"], ["604", "RAPE - RAVENE", "PNR"], ["605", "SARATURI CU CRUSTA", "PNC"], ["606", "MOCIRLE - SMARCURI", "PNM"], ["607", "GROPI DE IMPRUMUT SI DEPUNERI STERILE", "PNG"], ["701", "FASIE FRONTIERA", "PF"], ["801", "TERENURI SCOASE TEMPORAR DIN F. FORESTIER SI NEREP", "PT"]];
  const uaLabel = (u) => (pad(N(u.ua1), 3) + S(u.ua2)).replace(/\s+$/, '');

  // procente rotunjite care insumeaza 100 (diferenta se adauga la valoarea maxima, ca in AS2007)
  function procente(vals, tot) {
    if (!tot) return vals.map(() => 0);
    const p = vals.map((v) => rnd(v * 100 / tot)); const s = p.reduce((a, b) => a + b, 0);
    if (s !== 100 && s !== 0) { let k = 0; p.forEach((v, i) => { if (v > p[k]) k = i; }); p[k] += 100 - s; }
    return p;
  }

  // ---------- agregarea pe specii (familia 021..028) ----------
  const COLS02 = ['spr1', 'spr2', 'spr3', 'spr4', 'spr5', 'sprt', 'prt', 'prk', 'vol', 'prvol', 'volha', 'crs', 'crsha', 'vrta', 'clpm', 'cns1', 'cns2', 'cns3'];
  function clsCns(c) { c = rnd(N(c), 1); return c < 0.4 ? 1 : c <= 0.6 ? 2 : 3; }   // clase 0.1-0.3 / 0.4-0.6 / 0.7-1.0 (0.4 in clasa 2: UP1 5004, UA 16F, 20C)
  function acc02() { return { spr: [0, 0, 0, 0, 0], sprt: 0, cnst: 0, vol: 0, crs: 0, vrt: 0, clp: 0, cns: [0, 0, 0] }; }
  function add02(a, e) {
    const u = e.ua, spf = N(e.spf), cp = Math.min(Math.max(Math.round(N(e.cp)), 1), 5);
    a.spr[cp - 1] += spf; a.sprt += spf; a.cnst += r2(N(u.cns) * spf);
    a.vol += rnd(N(e.vol) * N(u.spr)); a.crs += rnd((N(e.crs) > 0 ? N(e.crs) : N(e.crsc)) * N(u.spr));
    a.vrt += N(e.vrt) * spf; a.clp += N(e.cp) * spf; a.cns[clsCns(u.cns) - 1] += spf;
  }
  function linie02(a, totSpr, totVol) {
    const t = a.sprt;
    return [...a.spr.map(r2), r2(t), totSpr ? rnd(t * 100 / totSpr) : 0, t ? rnd(a.cnst * 100 / t) : 0,
      a.vol, totVol ? rnd(a.vol * 100 / totVol) : 0, t ? rnd(a.vol / t) : 0, a.crs, t ? rnd(a.crs / t, 1) : 0,
      t ? rnd(a.vrt / t) : 0, t ? rnd(a.clp / t, 1) : 0, ...a.cns.map(r2)];
  }
  // ordinea speciilor (dedusa din listele AS2007): INT(suprafata) desc, apoi cresterea desc, apoi volumul desc
  function ordine(m) {
    return Object.keys(m).sort((x, y) => (Math.floor(m[y].sprt + 1e-9) - Math.floor(m[x].sprt + 1e-9)) || (m[y].crs - m[x].crs) || (m[y].vol - m[x].vol));
  }
  function peSpecii(els) {
    const m = {}; els.forEach((e) => { if (!N(e.spf)) return; add02(m[e.elm] = m[e.elm] || acc02(), e); });
    return ordine(m).map((k) => [k, m[k]]);
  }
  function tabel02(els, prefix) {          // randuri pe specii + corectia procentelor la 100
    const sp = peSpecii(els), tot = acc02(); els.forEach((e) => { if (N(e.spf)) add02(tot, e); });
    const pr = procente(sp.map((x) => x[1].sprt), tot.sprt), pv = procente(sp.map((x) => x[1].vol), tot.vol);
    const rows = sp.map(([k, a], i) => { const l = linie02(a, tot.sprt, tot.vol); l[6] = pr[i]; l[9] = pv[i]; return [...prefix(i), k, ...l]; });
    return { rows, tot };
  }
  function totalSiProcent(tot, eticheta, etichetaP) {   // randul de total si randul cu procente pe clase
    const l = linie02(tot, tot.sprt, tot.vol); l[6] = tot.sprt ? 100 : 0; l[9] = tot.vol ? 100 : 0;
    const pc = procente(tot.spr, tot.sprt), pk = procente(tot.cns, tot.sprt);
    const p = [...pc, tot.sprt ? 100 : 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, ...pk];
    return [[...eticheta, ...l], [...etichetaP, ...p]];
  }

  // ---------- blocuri comune pentru listele 021..028 ----------
  const areSpf = (e) => N(e.spf) > 0;
  function agg(els) { const a = acc02(); els.forEach((e) => { if (areSpf(e)) add02(a, e); }); return a; }
  function rSpecii(els, ord, pre1, preN) {        // randuri pe specii in ordinea data; procentele in cadrul grupului
    const m = {}; els.forEach((e) => { if (areSpf(e)) add02(m[e.elm] = m[e.elm] || acc02(), e); });
    const ks = ord.filter((k) => m[k]), tot = agg(els);
    const pr = procente(ks.map((k) => m[k].sprt), tot.sprt), pv = procente(ks.map((k) => m[k].vol), tot.vol);
    return ks.map((k, i) => { const l = linie02(m[k], tot.sprt, tot.vol); l[6] = pr[i]; l[9] = pv[i]; return [...(i ? preN : pre1), k, ...l]; });
  }
  function rSume(els, pre, prt, prvol) { const l = linie02(agg(els), 0, 0); l[6] = prt; l[9] = prvol; return [...pre, ...l]; }
  function rProc(els, pre) {
    const a = agg(els); return [...pre, ...procente(a.spr, a.sprt), a.sprt ? 100 : 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, ...procente(a.cns, a.sprt)];
  }
  function grupe(list, keyf) {                     // grupare ordonata dupa cheie
    const g = {}; list.forEach((x) => { const k = keyf(x); (g[k] = g[k] || []).push(x); });
    return Object.keys(g).sort((a, b) => (isNaN(a) || isNaN(b) ? (a < b ? -1 : a > b ? 1 : 0) : a - b)).map((k) => [k, g[k]]);
  }
  function procGrupe(gr) {                          // procente pe grupe (suprafata si volum), insumate la 100
    const a = gr.map(([, els]) => agg(els));
    return { pr: procente(a.map((x) => x.sprt), a.reduce((s, x) => s + x.sprt, 0)), pv: procente(a.map((x) => x.vol), a.reduce((s, x) => s + x.vol, 0)) };
  }
  const antet02 = (cols, c, nlab) => [cols, ...[c.ocol, c.titlu].map((t, i) => { const r = cols.map((x, j) => (j < nlab ? '' : 0)); r[0] = t; return r; })];

  const L = {};
  L['023'] = (c) => {
    const out = [['elm', ...COLS02], [c.ocol, ...COLS02.map(() => 0)], [c.titlu, ...COLS02.map(() => 0)]];
    const t = tabel02(c.els, () => []); t.rows.forEach((r) => out.push(r));
    totalSiProcent(t.tot, ['Total'], ['%']).forEach((r) => out.push(r));
    return out;
  };

  // 022: pe grupe functionale si specii
  L['022'] = (c) => {
    const out = antet02(['gr', 'elm', ...COLS02], c, 2); out[1][0] = ''; out[1][1] = c.ocol; out[2][0] = ''; out[2][1] = c.titlu;
    const gr = grupe(c.els.filter(areSpf), (e) => N(e.ua.gf)); const pg = procGrupe(gr);
    gr.forEach(([g, els], i) => {
      rSpecii(els, c.ordUP, [String(g)], ['']).forEach((r) => out.push(r));
      out.push(rSume(els, ['Total', 'Sume'], pg.pr[i], pg.pv[i])); out.push(rProc(els, ['grupa', '%']));
    });
    out.push(rSume(c.els, ['TOTAL', 'Sume'], 0, 0)); out.push(rProc(c.els, ['', '%']));
    return out;
  };
  // 024: idem pentru subunitatea A (padurile cu productie), plus recapitularea pe specii; 025: celelalte subunitati
  L['024'] = (c) => {
    const out = antet02(['gr', 'elm', ...COLS02], c, 2); out[1][0] = ''; out[1][1] = c.ocol; out[2][0] = ''; out[2][1] = c.titlu;
    const els = c.els.filter((e) => areSpf(e) && e.ua.sup === 'A'); const ord = c.ordUP;
    const gr = grupe(els, (e) => N(e.ua.gf)); const pg = procGrupe(gr);
    gr.forEach(([g, ee], i) => {
      rSpecii(ee, ord, [String(g)], ['']).forEach((r) => out.push(r));
      out.push(rSume(ee, ['Total', 'Sume'], pg.pr[i], pg.pv[i])); out.push(rProc(ee, ['grupa', '%']));
    });
    rSpecii(els, ord, [''], ['']).forEach((r) => out.push(r));
    out.push(rSume(els, ['TOTAL', 'Sume'], els.length ? 100 : 0, els.length ? 100 : 0)); out.push(rProc(els, ['', '%']));
    return out;
  };
  L['025'] = (c) => {
    const out = antet02(['elm', ...COLS02], c, 1);
    const els = c.els.filter((e) => areSpf(e) && e.ua.sup !== 'A');
    rSpecii(els, c.ordUP, [], []).forEach((r) => out.push(r));
    const t = agg(els); totalSiProcent(t, ['Total'], ['%']).forEach((r) => out.push(r));
    return out;
  };
  // 021: pe grupe, subgrupe si categorii functionale (fct1)
  L['021'] = (c) => {
    const out = antet02(['gr', 'subgr', 'fct1', ...COLS02], c, 3); out[1][0] = '';
    const els = c.els.filter(areSpf); const gr = grupe(els, (e) => N(e.ua.gf)); const pg = procGrupe(gr);
    gr.forEach(([g, eg], i) => {
      const sg = grupe(eg, (e) => T(e.ua.fct1).charAt(0)); const ps = procGrupe(sg);
      sg.forEach(([k, es], j) => {
        const fc = grupe(es, (e) => T(e.ua.fct1)); const pf = procGrupe(fc);
        fc.forEach(([f, ef], q) => out.push(rSume(ef, [q === 0 ? String(g) : '', k, f], pf.pr[q], pf.pv[q])));
        out.push(rSume(es, ['', 'T.', 'Sume'], ps.pr[j], ps.pv[j])); out.push(rProc(es, ['', 'subgr.', '%']));
      });
      out.push(rSume(eg, ['T.', '', 'Sume'], pg.pr[i], pg.pv[i])); out.push(rProc(eg, ['grupa', '', '%']));
    });
    out.push(rSume(els, ['TOTAL', '', 'Sume'], 0, 0)); out.push(rProc(els, ['', '', '%']));
    return out;
  };
  // 026: pe subunitati, clase de varsta, grupe functionale si specii
  function bloc026(out, sup, els, ord, eticheta, totLab) {
    const cvs = grupe(els, (e) => e.ua.cv); const pc = procGrupe(cvs);
    cvs.forEach(([cv, ec], i) => {
      const gr = grupe(ec, (e) => N(e.ua.gf)); const pg = procGrupe(gr);
      gr.forEach(([g, eg], j) => {
        rSpecii(eg, ord, [sup, String(cv), String(g)], [sup, '', '']).forEach((r) => out.push(r));
        if (sup === 'A') { out.push(rSume(eg, [sup, '', 'Total', 'Sume'], pg.pr[j], pg.pv[j])); out.push(rProc(eg, [sup, '', 'grupa', '%'])); }
        else { out.push(rSume(eg, [sup, 'Total', '', 'Sume'], pg.pr[j], pg.pv[j])); out.push(rProc(eg, [sup, 'clv.', '', '%'])); }
      });
      rSpecii(ec, ord, [sup, String(cv), 'T'], [sup, '', '']).forEach((r) => out.push(r));
      out.push(rSume(ec, [sup, 'Total', '', 'Sume'], pc.pr[i], pc.pv[i])); out.push(rProc(ec, [sup, 'clv.', '', '%']));
    });
    const gr = grupe(els, (e) => N(e.ua.gf)); const pg = procGrupe(gr);
    gr.forEach(([g, eg], j) => {
      rSpecii(eg, ord, [sup, 'Tot.', String(g)], [sup, '', '']).forEach((r) => out.push(r));
      out.push(rSume(eg, [sup, 'TOTAL', '', 'Sume'], pg.pr[j], pg.pv[j])); out.push(rProc(eg, [sup, '', '', '%']));
    });
    rSpecii(els, ord, [sup, 'Tot.', 'T'], [sup, '', '']).forEach((r) => out.push(r));
    out.push(rSume(els, [sup, 'TOTAL', '', 'Sume'], els.length ? 100 : 0, els.length ? 100 : 0)); out.push(rProc(els, [sup, '', '', '%']));
  }
  L['026'] = (c) => {
    const out = antet02(['sup', 'cv', 'gr', 'elm', ...COLS02], c, 4);
    c.sups.forEach((sup) => bloc026(out, sup, c.els.filter((e) => areSpf(e) && e.ua.sup === sup), c.ordSup[sup]));
    return out;
  };
  // 028: pe clase de exploatabilitate (subunitatea A): intai pe UP, apoi pe SUP
  function bloc028(out, sup, els, ord, totLab) {
    const cl = grupe(els, (e) => e.ua.clexp); const pc = procGrupe(cl);
    cl.forEach(([k, ek], i) => {
      rSpecii(ek, ord, [sup, String(k)], [sup, '']).forEach((r) => out.push(r));
      out.push(rSume(ek, [sup, 'Total', 'Sume'], pc.pr[i], pc.pv[i])); out.push(rProc(ek, [sup, 'cl.exp', '%']));
    });
    out.push(rSume(els, [sup, 'TOTAL', 'Sume'], 0, 0)); out.push(rProc(els, [sup, totLab, '%']));
  }
  L['028'] = (c) => {
    const out = antet02(['sup', 'clexp', 'elm', ...COLS02], c, 3);
    const els = c.els.filter((e) => areSpf(e) && e.ua.sup === 'A');
    bloc028(out, '', els, c.ordUP, 'UP');
    c.sups.filter((x) => x === 'A').forEach((sup) => bloc028(out, sup, els, c.ordSup[sup], 'SUP'));
    return out;
  };

  // 030: indicatori pe specii (specii nemodificate, PLT separat)
  L['030'] = (c) => {
    const cols = ['elm', 'sprtot', 'prspr', 'spr1', 'prspr1', 'voltot', 'prvol', 'crstot', 'crsmed', 'vrtmed', 'clpmed', 'prsup', 'prmed', 'prinf', 'cnsmed', 'prcns1', 'prcns2', 'prcns3', 'prams1', 'prams2', 'prams3', 'prreg1', 'prreg2', 'prreg3', 'prvit1', 'prvit2', 'prvit3'];
    const out = antet02(cols, c, 1); const els = c.els.filter(areSpf);
    const totSpr = els.reduce((a, e) => a + N(e.spf), 0), totVol = els.reduce((a, e) => a + rnd(N(e.vol) * N(e.ua.spr)), 0);
    const cls3 = (d, f, cut) => { const w = [0, 0, 0]; d.forEach((e) => { const v = f(e); w[v >= cut[1] ? 2 : v >= cut[0] ? 1 : 0] += N(e.spf); }); return w; };
    const linie = (nm, d) => {
      const spr = d.reduce((a, e) => a + N(e.spf), 0), vol = d.reduce((a, e) => a + rnd(N(e.vol) * N(e.ua.spr)), 0);
      const crs = d.reduce((a, e) => a + rnd((N(e.crs) > 0 ? N(e.crs) : N(e.crsc)) * N(e.ua.spr)), 0);
      const s1 = d.filter((e) => N(e.ua.gf) === 1).reduce((a, e) => a + N(e.spf), 0);
      const pp = (w) => procente(w, spr);
      return [nm, r2(spr), rnd(spr * 100 / totSpr), r2(s1), spr ? rnd(s1 * 100 / spr) : 0, vol, totVol ? rnd(vol * 100 / totVol) : 0, crs, spr ? rnd(crs / spr, 1) : 0,
        spr ? rnd(d.reduce((a, e) => a + N(e.vrt) * N(e.spf), 0) / spr) : 0, spr ? rnd(d.reduce((a, e) => a + N(e.cp) * N(e.spf), 0) / spr, 1) : 0,
        ...pp(cls3(d, (e) => N(e.cp), [3, 4])), spr ? rnd(d.reduce((a, e) => a + r2(N(e.ua.cns) * N(e.spf)), 0) * 100 / spr) : 0,
        ...pp(cls3(d, (e) => clsCns(e.ua.cns), [2, 3])), ...pp(cls3(d, (e) => N(e.prp), [5, 8])), ...pp(cls3(d, (e) => N(e.mrg), [3, 6])), ...pp(cls3(d, (e) => N(e.vit), [3, 4]))];
    };
    const ks = c.ord1UP; const rows = ks.map((k) => linie(k, els.filter((e) => e.elm0 === k)));
    const ps = procente(rows.map((r) => N(r[1])), totSpr), pv = procente(rows.map((r) => r[5]), totVol);
    rows.forEach((r, i) => { r[2] = ps[i]; r[6] = pv[i]; out.push(r); });
    const t = linie('TOTAL', els); t[2] = 100; t[6] = 100; out.push(t);
    const z = (nm, v) => [nm, v, ...cols.slice(2).map(() => 0)];
    const supr = c.uas.reduce((a, u) => a + N(u.spr), 0), parc = new Set(c.uas.map((u) => N(u.ua1))).size;
    out.push(['', ...cols.slice(1).map(() => 0)]);
    out.push(z('Supr.totala', r2(supr))); out.push(z('Nr. parcele', parc)); out.push(z('Spf.med.parcela', parc ? r2(supr / parc) : 0));
    out.push(z('Nr. UA', c.uas.length)); out.push(z('Spf.medie UA', c.uas.length ? r2(supr / c.uas.length) : 0));
    return out;
  };
  // 080: suprafete pe specii, categorii de exploatabilitate si clase de proportie
  L['080'] = (c) => {
    const cols = ['elm', 'ex', 'spf1', 'spf2', 'spf3', 'spf4', 'spft']; const out = antet02(cols, c, 2);
    const cat = (e) => (e.ua.sup !== 'A' ? '' : e.ua.clexp <= 2 ? 'EX.' : e.ua.clexp <= 4 ? 'PREEX.' : 'NEEX.');
    const cp = (e) => { const p = N(e.prp); return p >= 8 ? 0 : p >= 5 ? 1 : p >= 3 ? 2 : 3; };
    const sume = (d) => { const w = [0, 0, 0, 0]; d.forEach((e) => { w[cp(e)] += N(e.spf); }); return w; };
    const rand = (a, b, w) => [a, b, ...w.map(r2), r2(w.reduce((x, y) => x + y, 0))];
    const els = c.els.filter(areSpf); const CAT = ['', 'EX.', 'PREEX.', 'NEEX.'];
    const bloc = (nume, d) => {
      let first = true;
      CAT.forEach((k) => { const dd = d.filter((e) => cat(e) === k); if (!dd.length) return; out.push(rand(first ? nume : '', k, sume(dd))); first = false; });
      out.push(rand('TOTAL', '', sume(d)));
    };
    c.ord1UP.forEach((k) => bloc(k, els.filter((e) => e.elm0 === k)));
    const tot = sume(els), st = tot.reduce((x, y) => x + y, 0);
    let first = true; CAT.forEach((k) => { const dd = els.filter((e) => cat(e) === k); if (!dd.length) return; out.push(rand(first ? 'UP' : '', k, sume(dd))); first = false; });
    out.push(rand('TOTAL', '', tot)); out.push(['%', '', ...procente(tot, st), 0]);
    return out;
  };
  // 090: indici de productivitate pe specii (subunitatea A)
  L['090'] = (c) => {
    const cols = ['sup', 'elm', 'spf', 'pr', 'clpmed', 'temed', 'cict', 'spf1', 'pr1', 'clpmed1', 'temed1', 'cic1']; const out = antet02(cols, c, 2);
    out[1][0] = c.ocol; out[2][0] = c.titlu;
    c.sups.filter((x) => x === 'A').forEach((sup) => {
      const els = c.els.filter((e) => areSpf(e) && e.ua.sup === sup), tot = els.reduce((a, e) => a + N(e.spf), 0);
      const ks = c.ordSup[sup].filter((k) => els.some((e) => e.elm === k));
      const vals = ks.map((k) => { const d = els.filter((e) => e.elm === k), s = d.reduce((a, e) => a + N(e.spf), 0);
        return [s, rnd(d.reduce((a, e) => a + N(e.cp) * N(e.spf), 0) / s, 1), rnd(d.reduce((a, e) => a + N(e.ua.te) * N(e.spf), 0) / s)]; });
      const pr = procente(vals.map((v) => v[0]), tot);
      ks.forEach((k, i) => { const v = vals[i]; out.push([sup, pad(i + 1, 2) + ' ' + k, r2(v[0]), pr[i], v[1], v[2], 0, r2(v[0]), pr[i], v[1], v[2], 0]); });
      const cl = tot ? rnd(els.reduce((a, e) => a + N(e.cp) * N(e.spf), 0) / tot, 1) : 0, te = tot ? rnd(els.reduce((a, e) => a + N(e.ua.te) * N(e.spf), 0) / tot) : 0;
      const cic = N(c.cic[sup]); out.push([sup, 'Total', r2(tot), 100, cl, te, cic, r2(tot), 100, cl, te, cic]);
    });
    return out;
  };

  // 070: suprafete, volume si cresteri pe urgente si accesibilitate (subunitatea A); primele 4 specii + alte specii
  const accesibil = (u) => (N(u.dst) <= 12 ? 'A' : 'N');
  L['070'] = (c) => {
    const cols = ['sup', 'urg', 'acc', 'sprt', 'volt', 'crst', 'spr1', 'vol1', 'crs1', 'spr2', 'vol2', 'crs2', 'spr3', 'vol3', 'crs3', 'spr4', 'vol4', 'crs4', 'spr5', 'vol5', 'crs5'];
    const out = antet02(cols, c, 3);
    c.sups.filter((x) => x === 'A').forEach((sup) => {
      const els = c.els.filter((e) => areSpf(e) && e.ua.sup === sup); const top = c.ordSup[sup].slice(0, 4);
      out.push([sup + ' Total,' + [0, 1, 2, 3].map((i) => (top[i] ? DEN_SPECII[top[i]] || top[i] : '')).join(',') + ',Alte specii', '', '', ...cols.slice(3).map(() => 0)]);
      const val = (d) => { const v = [[0, 0, 0], [0, 0, 0], [0, 0, 0], [0, 0, 0], [0, 0, 0]];
        d.forEach((e) => { const i = top.indexOf(e.elm); const k = i < 0 ? 4 : i; v[k][0] += N(e.spf); v[k][1] += rnd(N(e.vol) * N(e.ua.spr)); v[k][2] += rnd((N(e.crs) > 0 ? N(e.crs) : N(e.crsc)) * N(e.ua.spr)); });
        return v; };
      const rand = (l1, l2, d) => { const v = val(d); const t = [0, 1, 2].map((j) => v.reduce((a, x) => a + x[j], 0));
        return [sup, l1, l2, r2(t[0]), t[1], t[2], ...v.flatMap((x) => [r2(x[0]), x[1], x[2]])]; };
      const proc = (d) => { const v = val(d); const p = [0, 1, 2].map((j) => procente(v.map((x) => x[j]), v.reduce((a, x) => a + x[j], 0)));
        return [sup, '', '  %', 0, 0, 0, ...v.flatMap((x, i) => [p[0][i], p[1][i], p[2][i]])]; };
      const grup = (lab, d) => {
        const acc = ['A', 'N'].filter((k) => d.some((e) => accesibil(e.ua) === k));
        if (acc.length === 1) out.push(rand(lab, acc[0] + ' Sume', d));
        else { acc.forEach((k, i) => out.push(rand(i ? '' : lab, k, d.filter((e) => accesibil(e.ua) === k)))); out.push(rand('', 'T Sume', d)); }
        out.push(proc(d));
      };
      const urgs = [...new Set(els.map((e) => N(e.ua.urg)))].sort((a, b) => a - b);
      urgs.forEach((g, i) => {
        grup(pad(g, 2), els.filter((e) => N(e.ua.urg) === g));
        const dec = Math.floor(g / 10), next = urgs[i + 1];
        if (g >= 10 && (next === undefined || Math.floor(next / 10) !== dec)) grup(String(dec), els.filter((e) => N(e.ua.urg) >= 10 && Math.floor(N(e.ua.urg) / 10) === dec));
      });
      const urgente = els.filter((e) => N(e.ua.urg) > 0); if (urgente.length) grup('1+2+3', urgente);
      grup('SUP', els);
    });
    return out;
  };

  // ---------- liste de UA-uri (text) ----------
  const STR = (v, w, d) => pad(d ? N(v).toFixed(d) : String(Math.round(N(v))), w);
  const tokUA = (u) => pad(N(u.ua1), 3) + padR(S(u.ua2).replace(/\s+$/, '').replace(/^(\S)$/, '$1'), 2) + ' ';
  const sortUA = (l) => l.slice().sort((a, b) => N(a.ua1) - N(b.ua1) || (S(a.ua2) < S(b.ua2) ? -1 : S(a.ua2) > S(b.ua2) ? 1 : 0));
  function liniiUA(uas, prefix, perLinie) {         // UA-urile cate 15 pe linie, ca in AS2007
    const t = sortUA(uas).map(tokUA), out = []; perLinie = perLinie || 15;
    for (let i = 0; i < t.length; i += perLinie) out.push((' '.repeat(prefix) + t.slice(i, i + perLinie).join('')).replace(/\s+$/, ''));
    return out;
  }
  const sumSpr = (uas) => uas.reduce((a, u) => a + N(u.spr), 0);

  // 041: suprafete pe categorii de folosinta (FLS) si grupe functionale
  const TPL041 = [
    ['S', [' A - Paduri si terenuri destinate impaduririi sau reimpaduririi'], [11, 12, 13, 14, 15, 16, 17, 21, 22, 23, 24, 25]],
    ['S', ['  A1  - Paduri si terenuri destinate impaduririi pentru care se reglementeaza', '           recoltarea de produse principale'], [11, 12, 13, 14, 15, 16, 17]],
    ['F', ['    A11 - Paduri inclusiv plantatii cu reusita definitiva'], [11]],
    ['F', ['    A12 - Regenerari pe cale artificiala cu reusita partiala'], [12]],
    ['F', ['    A13 - Regenerari pe cale naturala cu reusita partiala'], [13]],
    ['F', ['    A14 - Terenuri de reimpadurit in urma taierilor rase, a doboriturilor de vint', '             sau a altor cauze'], [14]],
    ['F', ['    A15 - Poieni sau goluri destinate impaduririi'], [15]],
    ['F', ['    A16 - Terenuri degradate prevazute a se impadurii'], [16]],
    ['F', ['    A17 - Rachitarii naturale ori create prin culturi'], [17]],
    ['S', ['  A2  - Paduri si terenuri destinate impaduririi pentru care nu se reglementeaza', '           recoltarea de produse principale'], [21, 22, 23, 24, 25]],
    ['F', ['    A21 - Paduri inclusiv plantatii cu reusita definitiva'], [21]],
    ['F', ['    A22 - Terenuri impadurite pe cale naturala sau artificiala', '             cu reusita partiala'], [22]],
    ['F', ['    A23 - Terenuri de reimpadurit in urma doboriturilor de vint sau a altor cauze'], [23]],
    ['F', ['    A24 - Poieni sau goluri destinate impaduririi'], [24]],
    ['F', ['    A25 - Terenuri degradate destinate impaduririi'], [25]],
    ['S', [' B - Terenuri afectate gospodaririi silvice'], [31, 32, 33, 34, 35, 36, 37, 38, 39, 40, 41, 42]],
    ['F', ['  B1  - Linii parcelare principale'], [31]],
    ['F', ['  B2  - Linii de vinatoare si terenuri pentru hrana vinatului'], [32]],
    ['F', ['  B3  - Instalatii de transport forestier: drumuri, cai ferate', '           si funiculare permanente'], [33]],
    ['F', ['  B4  - Cladiri, curti si depozite permanente'], [34]],
    ['F', ['  B5  - Pepiniere si plantatii seminciere'], [35]],
    ['F', ['  B6  - Culturi de arbusti fructiferi, de plante medicinale si melifere, etc'], [36]],
    ['F', ['  B7  - Terenuri cultivate pentru nevoile administratiei'], [37]],
    ['F', ['  B8  - Terenuri cu fazanerii, pastravarii, centre de prelucrare a', '         fructelor de padure, uscatorii de seminte, etc.'], [38]],
    ['F', ['  B9  - Ape care fac parte din fondul forestier'], [39]],
    ['F', ['  B10 - Culoare pentru linii de inalta tensiune'], [40, 41]],
    ['F', ['  B11- Fasii de frontiera si instalatii aferente (G)'], [42]],
    ['F', [' C - Terenuri neproductive: stincarii, saraturi, mlastini, ravene, etc.'], [45]],
    ['S', [' D - Terenuri scoase temporar din fondul forestier'], [51, 52]],
    ['F', ['  D1  - Transmise prin acte normative in folosinta temporare a unor organizatii pt.', '           instalatii electrice,petroliere sau hidrotehnice,pentru cariere,depozite, etc.'], [51]],
    ['F', ['  D2  - Detinute de persoane fizice sau juridice fara aprobarile legale', '           necesare, ocupatii si litigii'], [52]]];
  L['041'] = (c) => {
    const out = [['catfls', 'grf1', 'grf2', 'total'], [c.ocol, 0, 0, 0], [c.titlu, 0, 0, 0]];
    const val = (uas) => { const a = uas.filter((u) => N(u.fls) < 30); return [r2(sumSpr(a.filter((u) => N(u.gf) === 1))), r2(sumSpr(a.filter((u) => N(u.gf) === 2))), r2(sumSpr(uas))]; };
    TPL041.forEach(([tip, txt, cods]) => {
      const uas = c.uas.filter((u) => cods.includes(N(u.fls)));
      txt.forEach((t, i) => out.push(i === 0 ? [t, ...val(uas)] : [t, 0, 0, 0]));
      if (tip === 'F') liniiUA(uas, 15).forEach((l) => out.push([l, 0, 0, 0]));
    });
    out.push(['', 0, 0, 0]); out.push(['                    TOTAL  : A + B + C + D', ...val(c.uas)]);
    return out;
  };
  // 042: UA-uri pe grupe si categorii functionale
  L['042'] = (c) => {
    const out = [['gf', 'fct1', 'fct', 'uauri'], [0, '', '', c.ocol], [0, '', '', c.titlu]];
    const fct = (u) => T(u.fct1) + T(u.fct2) + T(u.fct3);
    grupe(c.uas, (u) => N(u.gf)).forEach(([g, ug]) => {
      grupe(ug, (u) => T(u.fct1)).forEach(([f1, u1]) => {
        grupe(u1, fct).forEach(([f, uf]) => {
          liniiUA(uf, 5).forEach((l, i) => out.push(i === 0 ? [N(g), f1, f, l] : [0, '', '', l]));
          out.push([0, '', '', '          Total FCT:' + padR(f, 12) + STR(uf.length, 4) + ' UA' + STR(sumSpr(uf), 10, 2) + ' Ha']);
        });
        out.push([0, '', '', '          Total FCT1:' + padR(f1, 2) + STR(u1.length, 7) + ' UA' + STR(sumSpr(u1), 10, 2) + ' Ha']);
      });
      out.push([0, '', '', '          Total GF:' + g + STR(ug.length, 9) + ' UA' + STR(sumSpr(ug), 10, 2) + ' Ha']);
    });
    out.push([0, '', '', '          Total UP:' + STR(c.uas.length, 10) + ' UA' + STR(sumSpr(c.uas), 10, 2) + ' Ha']);
    return out;
  };

  // ---------- 051 / 052: pe tip de statiune / tip de padure si caracterul tipului (crti) ----------
  const COLCRT = { 1: 0, 2: 1, 3: 2, 4: 3, 5: 4, 6: 5, 7: 6, 8: 7, 9: 8, A: 8, B: 9, C: 10 };
  const ePadure = (u) => N(u.fls) < 30;
  function crt(uas) {                                  // [spr1..spr9, sprb, sprc, sprp, sprg, sprt]
    const v = new Array(14).fill(0);
    uas.forEach((u) => { const s_ = N(u.spr);
      if (ePadure(u)) { const k = COLCRT[T(u.crti).toUpperCase()]; if (k !== undefined) v[k] += s_; v[11] += s_; } else v[12] += s_; v[13] += s_; });
    return v.map(r2);
  }
  const pct = (a, b) => (b ? rnd(a * 100 / b) : 0);
  function procCrt(v, cota) { return [...procente(v.slice(0, 11), v[11]), pct(v[11], v[13]), pct(v[12], v[13]), cota]; }
  L['051'] = (c) => {
    const cols = ['ts', 'tp', 'spr1', 'spr2', 'spr3', 'spr4', 'spr5', 'spr6', 'spr7', 'spr8', 'spr9', 'sprb', 'sprc', 'sprp', 'sprg', 'sprt', 'prt'];
    const out = antet02(cols, c, 1); const tot = sumSpr(c.uas);
    const gts = grupe(c.uas, (u) => N(u.ts)); const cote = procente(gts.map(([, x]) => sumSpr(x)), tot);
    gts.forEach(([ts, ut], gi) => {
      const st = sumSpr(ut); const tps = grupe(ut, (u) => N(u.tp)); const pt = procente(tps.map(([, x]) => sumSpr(x)), st);
      tps.forEach(([tp, uu], i) => out.push([i === 0 ? pad(ts, 4) : '', N(tp), ...crt(uu), pt[i]]));
      out.push(['TOTAL', 0, ...crt(ut), cote[gi]]); out.push(['%', 0, ...procCrt(crt(ut), cote[gi]), 0]);
    });
    const v = crt(c.uas); out.push(['TOTAL UP', 0, ...v, tot ? 100 : 0]);
    out.push(['%', 0, ...procCrt(v, v[13] ? 100 : 0), 0]);
    return out;
  };
  L['052'] = (c) => {
    const cols = ['tp', 'spr1', 'spr2', 'spr3', 'spr4', 'spr5', 'spr6', 'spr7', 'spr8', 'spr9', 'sprb', 'sprc', 'sprp', 'sprg', 'sprt', 'prt'];
    const out = antet02(cols, c, 1); const tot = sumSpr(c.uas);
    const gtp = grupe(c.uas, (u) => pad(Math.floor(N(u.tp) / 100), 2).replace(/ /g, '0')); const cote = procente(gtp.map(([, x]) => sumSpr(x)), tot);
    gtp.forEach(([g, ug], gi) => {
      const den = DEN_TP[g] || ['', '']; const v = crt(ug);
      out.push([(g + ' ' + den[0]).replace(/\s+$/, ''), ...v, cote[gi]]);
      out.push([den[1] ? '  ' + den[1] : '', ...procCrt(v, cote[gi]), 0]);
    });
    const v = crt(c.uas); out.push(['TOTAL UP', ...v, tot ? 100 : 0]);
    out.push(['%', ...procCrt(v, v[13] ? 100 : 0), 0]);
    out.push(['', ...cols.slice(1).map(() => 0)]);
    const gr = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]; const pos = [1, 1, 1, 1, 4, 6, 6, 6, 9, 9, 10];
    v.slice(0, 11).forEach((x, i) => { gr[pos[i]] += x; });
    out.push(['', ...gr.map(r2), v[11], v[12], v[13], tot ? 100 : 0]);
    out.push(['%', ...procente(gr, v[11]), pct(v[11], v[13]), pct(v[12], v[13]), v[13] ? 100 : 0, 0]);
    return out;
  };
  // ---------- 061 / 062: inclinare x expozitie, pe tip de padure si altitudine / pe etaj ----------
  const EXPO = { '': 1, S: 1, SV: 1, SE: 2, E: 2, V: 2, NV: 2, N: 3, NE: 3 };   // dedus din listele 061/062 (NV intra la expozitia 2)
  const clInc = (u) => { const i = N(u.inc); return i <= 15 ? 0 : i <= 30 ? 1 : i <= 40 ? 2 : 3; };
  function incExp(uas) {                              // [spr11..spr43 (12), spre1..3, sprt]
    const v = new Array(16).fill(0);
    uas.forEach((u) => { const y = (EXPO[T(u.exp).toUpperCase()] || 1) - 1, x = clInc(u), s_ = N(u.spr); v[x * 3 + y] += s_; v[12 + y] += s_; v[15] += s_; });
    return v.map(r2);
  }
  function procIE(v) { const o = []; for (let x = 0; x < 4; x++) { const g = v.slice(x * 3, x * 3 + 3); o.push(...procente(g, g.reduce((a, b) => a + b, 0))); }
    return [...o, ...procente(v.slice(12, 15), v[15]), v[15] ? 100 : 0]; }
  const altMed = (u) => (N(u.alt2) > 0 ? (N(u.alt1) + N(u.alt2)) / 2 : N(u.alt1));
  const banda = (u) => { const k = Math.floor((altMed(u) - 1) / 200) * 2; return pad(k, 2).replace(/ /g, '0') + ' - ' + pad(k + 2, 2).replace(/ /g, '0'); };
  L['061'] = (c) => {
    const cols = ['tp', 'alt', 'spr11', 'spr12', 'spr13', 'spr21', 'spr22', 'spr23', 'spr31', 'spr32', 'spr33', 'spr41', 'spr42', 'spr43', 'spre1', 'spre2', 'spre3', 'sprt'];
    const out = antet02(cols, c, 2);
    grupe(c.uas, (u) => Math.floor(N(u.tp) / 100)).forEach(([g, ug]) => {
      grupe(ug, banda).forEach(([b, ub], i) => out.push([i === 0 && N(g) ? pad(g, 2).replace(/ /g, '0') : '', b, ...incExp(ub)]));
      const v = incExp(ug); out.push(['TOTAL', 'Sume', ...v]); out.push(['', '%', ...procIE(v)]);
    });
    grupe(c.uas, banda).forEach(([b, ub]) => out.push(['', b, ...incExp(ub)]));
    const v = incExp(c.uas); out.push(['TOTAL UP', 'Sume', ...v]); out.push(['', '%', ...procIE(v)]);
    const cl = [0, 1, 2, 3].map((x) => v[x * 3] + v[x * 3 + 1] + v[x * 3 + 2]); const pc = procente(cl, v[15]);
    const r = new Array(16).fill(0), q = new Array(16).fill(0); cl.forEach((x, i) => { r[i * 3 + 1] = r2(x); q[i * 3 + 1] = pc[i]; }); r[15] = v[15]; q[15] = v[15] ? 100 : 0;
    out.push(['TOTAL', 'Sume', ...r]); out.push(['CAT.INCL.', '%', ...q]);
    return out;
  };
  L['062'] = (c) => {
    const cols = ['den', 'spr11', 'spr12', 'spr13', 'spr21', 'spr22', 'spr23', 'spr31', 'spr32', 'spr33', 'spr41', 'spr42', 'spr43', 'spre1', 'spre2', 'spre3', 'sprt'];
    const out = antet02(cols, c, 1);
    grupe(c.uas, (u) => Math.floor(N(u.ts) / 1000)).forEach(([g, ug]) => {
      const v = incExp(ug); out.push([N(g) ? g + ' ' + (ETAJ[N(g)] || '') : '', ...v]); out.push(['%', ...procIE(v)]);
    });
    const v = incExp(c.uas); out.push([' TOTAL', ...v]); out.push(['%', ...procIE(v)]);
    return out;
  };

  // 170: eroziune x inclinare x consistenta
  const INC170 = [[' 0 - 15', 15], ['16 - 25', 25], ['26 - 30', 30], ['31 - 35', 35], ['   > 35', 1e9]];
  const GRADE = ['Slaba', 'Moderata', 'Puternica', 'F. puternica', 'Excesiva'];
  L['170'] = (c) => {
    const out = [['erz', 'inc', 'spr0', 'spr1', 'spr2', 'spr3', 'sprt'], [c.ocol, '', 0, 0, 0, 0, 0], [c.titlu, '', 0, 0, 0, 0, 0]];
    const cc = (u) => { const x = rnd(N(u.cns), 1); return x <= 0.4 ? 1 : x <= 0.7 ? 2 : 3; };
    const vals = (uas) => { const v = [0, 0, 0, 0]; uas.forEach((u) => { v[cc(u)] += N(u.spr); }); return [...v.map(r2), r2(v.reduce((a, b) => a + b, 0))]; };
    const bloc = (lab, uas) => INC170.forEach(([t, mx], i) => { const lo = i ? INC170[i - 1][1] : -1; out.push([i ? '' : lab, t, ...vals(uas.filter((u) => N(u.inc) > lo && N(u.inc) <= mx))]); });
    const erz = (u) => T(u.erz).toUpperCase();
    const fara = c.uas.filter((u) => !erz(u)); bloc('Fara eroziune', fara); out.push(['T o t a l', '', ...vals(fara)]);
    [['A', 'Er.in adincime'], ['S', 'Er.in suprafata']].forEach(([lit, nume]) => {
      const tip = c.uas.filter((u) => erz(u).charAt(0) === lit);
      bloc(nume, tip.filter((u) => !/[1-5]/.test(erz(u).charAt(1))));
      GRADE.forEach((g, i) => bloc(g, tip.filter((u) => erz(u).charAt(1) === String(i + 1))));
      out.push(['T o t a l', '', ...vals(tip)]);
    });
    bloc('T o t a l UP', c.uas); out.push(['', '', ...vals(c.uas)]);
    return out;
  };
  // 180: poluare (tip x intensitate)
  const POL = [[1, ['Compusi sulf si pulberi metal:', 'PB, ZN, CD, CU, FE', '']], [2, ['Compusi azot si gaze pulberi', 'industria lemnului si chimica', '']],
    [3, ['Pulberi si gaze emise', 'de la termoficare', '']], [4, ['Reziduuri lichide si solide', 'din industrie si zootehnie', '']], [5, ['Pulberi fabrice ciment', '']], [6, ['Diversi factori poluanti', '']]];
  L['180'] = (c) => {
    const out = [['pol', 'spr1', 'spr2', 'spr3', 'spr4', 'sprt'], [c.ocol, 0, 0, 0, 0, 0], [c.titlu, 0, 0, 0, 0, 0]];
    const vals = (uas) => { const v = [0, 0, 0, 0]; uas.forEach((u) => { const k = N(u.pol2); if (k >= 1 && k <= 4) v[k - 1] += N(u.spr); }); return [...v.map(r2), r2(sumSpr(uas))]; };
    POL.forEach(([k, txt]) => { const uas = c.uas.filter((u) => N(u.pol1) === k); txt.forEach((t, i) => out.push(i === 0 ? [t, ...vals(uas)] : [t, 0, 0, 0, 0, 0])); });
    const pol = c.uas.filter((u) => N(u.pol1) > 0), fara = c.uas.filter((u) => !(N(u.pol1) > 0));
    out.push(['Total poluare', ...vals(pol)]); out.push(['', 0, 0, 0, 0, 0]);
    out.push(['Fara poluare vizibila', 0, 0, 0, 0, r2(sumSpr(fara))]); out.push(['', 0, 0, 0, 0, 0]);
    out.push(['Total UP', ...vals(pol).slice(0, 4), r2(sumSpr(c.uas))]);
    return out;
  };
  // 190: fondul forestier pe categorii (padurea pe rasinoase/foioase dupa specii, restul dupa FF)
  L['190'] = (c) => {
    const out = [['ff', 'denff1', 'denff2', 'spr1', 'spr2', 'spr345'], ['', c.ocol, '', 0, 0, 0], ['', c.titlu, '', 0, 0, 0]];
    const pad_ = c.uas.filter(ePadure), alte = c.uas.filter((u) => !ePadure(u));
    const rs = c.els.filter((e) => ePadure(e.ua) && RASINOASE.has(e.elm0)).reduce((a, e) => a + N(e.spf), 0);
    const sprPad = sumSpr(pad_), rach = c.els.filter((e) => ePadure(e.ua) && N(e.ua.ff) === 103).reduce((a, e) => a + N(e.spf), 0);
    const val = (k) => {
      k = N(k); if (k === 0) return sumSpr(c.uas); if (k === 100) return sprPad; if (k === 101) return rs; if (k === 102) return sprPad - rs - rach; if (k === 103) return rach;
      if (k % 100 === 0) return sumSpr(alte.filter((u) => Math.floor(N(u.ff) / 100) === k / 100));
      return sumSpr(alte.filter((u) => N(u.ff) === k));
    };
    FF.forEach(([k, den, d2]) => { const v = r2(val(k)); const kk = N(k); out.push([kk === 0 ? '' : kk % 100 === 0 ? String(kk / 100) : String(kk), den, '(' + d2 + ')', v, v, 0]); });
    return out;
  };
  // 20_0: situatia suprafetelor pe specii si categorii
  L['20_0'] = (c) => {
    const out = [['rind', 'den', 'den2', 'spr1', 'spr234'], [0, c.ocol, '', 0, 0], [0, c.titlu, '', 0, 0]];
    const sp = {}; c.els.filter((e) => ePadure(e.ua)).forEach((e) => { sp[e.elm0] = (sp[e.elm0] || 0) + N(e.spf); });
    const sum = (f) => r2(Object.keys(sp).filter(f).reduce((a, k) => a + sp[k], 0));
    const inS = (l) => (k) => l.includes(k), rng = (a, b) => (k) => codSp(k) >= a && codSp(k) <= b;
    const alte = c.uas.filter((u) => !ePadure(u)), ff = (a) => r2(sumSpr(alte.filter((u) => Math.floor(N(u.ff) / 100) === a)));
    const R = [[1, 'F O N D U L   F O R E S T I E R   T O T A L', '(RIND 2+33)', r2(sumSpr(c.uas))],
      [2, '      S U P R A F A T A   P A D U R I L O R  TOTAL', '(RIND 3+10)', r2(sumSpr(c.uas.filter(ePadure)))],
      [3, '            R A S I N O A S E', '', sum(rng(1, 13))], [4, '                MOLID', '', sum(inS(['MO']))], [5, '                   - DIN CARE : IN AFARA AREALULUI', '', 0],
      [6, '                BRAD', '', sum(inS(['BR']))], [7, '                DUGLAS', '', sum(inS(['DU']))], [8, '                LARICE', '', sum(inS(['LA']))],
      [9, '                PINI', '', sum(inS(['PI', 'PIC', 'PIN', 'PIS']))], [10, '            F O I O A S E', '(RIND 11+12+15+21)', sum((k) => codSp(k) >= 14 || !codSp(k))],
      [11, '                FAG', '', sum(inS(['FA']))], [12, '                STEJARI', '', sum(rng(15, 21))], [13, '                   - PEDUNCULAT', '', sum(inS(['ST']))],
      [14, '                   - GORUN', '', sum(inS(['GO']))], [15, '                DIVERSE SPECII TARI', '', sum((k) => (codSp(k) >= 22 && codSp(k) <= 57) || codSp(k) >= 75 || !codSp(k))],
      [16, '                   - SALCAM', '', sum(inS(['SC', 'SCJ']))], [17, '                   - PALTIN', '', sum(inS(['PA', 'PAM']))], [18, '                   - FRASIN', '', sum(inS(['FR', 'FRA', 'FRB', 'FRP']))],
      [19, '                   - CIRES', '', sum(inS(['CI']))], [20, '                   - NUC', '', sum(inS(['NU', 'NUA']))], [21, '                DIVERSE SPECII MOI', '', sum(rng(58, 74))],
      [22, '                   - TEI', '', sum(inS(['TE', 'TEM', 'TEP']))], [23, '                   - PLOPI', '', sum(inS(['PLA', 'PLC', 'PLN', 'PLT', 'PLX', 'PLY', 'PLZ']))],
      [24, '                       - DIN CARE : PLOPI EURAMERICANI', '', sum(inS(['PLX', 'PLY', 'PLZ']))], [25, '                   - SALCII', '', sum(inS(['SA', 'SAC', 'SAP']))],
      [26, '                       - DIN CARE IN LUNCA SI DELTA DUNARII', '', 0], [33, '      A L T E   T E R E N U R I   TOTAL', '', r2(sumSpr(alte))],
      [34, '            TERENURI CARE SERVESC NEVOILOR DE CULTURA SILVICA', '', ff(2)], [35, '            TERENURI CARE SERVESC NEVOILOR DE PRODUCTIE SILVICA', '', ff(3)],
      [36, '            TERENURI CARE SERVESC NEVOILOR DE ADMINISTRATIE FORESTIERA', '', ff(4)], [37, '            TERENURI AFECTATE DE IMPADURIRI', '', ff(5)],
      [38, '                - DIN CARE : IN CLASA DE REGENERARE', '', r2(sumSpr(alte.filter((u) => N(u.ff) === 501)))], [39, '            TERENURI NEPRODUCTIVE', '', ff(6)],
      [40, '            FASIE FRONTIERA', '', ff(7)], [41, '            TERENURI SCOASE TEMPORAR DIN FONDUL FORESTIER', '', ff(8)]];
    R.forEach((r) => out.push([...r, r[3]]));
    return out;
  };
  // 20_1: factori destabilizatori (codurile DC1..DC4, eroziunea, poluarea) pe grade
  const F201 = [['Doboraturi de vant', '(V1 - 4)', 'V', '1234'], ['Uscare', '(U1 - 4)', 'U', '1234'], ['Atacuri de daunatori', '(I1 - 3)', 'I', '123'],
    ['Incendieri', '(K1 - 3)', 'K', '123'], ['Rupturi de zapada si vant', '(Z1 - 4)', 'Z', '1234'], ['Vatamari de exploatare', '(E1 - 4)', 'E', '1234'],
    ['Vatamari produse de vanat', '(C1 - 4)', 'C', '1234'], ['Poluare', '( 1 - 4)', 'POL', '1234'], ['Alunecari', '(A1 - 4)', 'A', '1234'], ['Inmlastinari', '(M1 - 3)', 'M', '123'],
    ['Eroziune in suprafata', '(S1 - 4)', 'ERZS', '1234'], ['Eroziune in adancime', '(A1 - 5)', 'ERZA', '12345'], ['Eroziune total', '( 1 - 5)', 'ERZ', '12345'],
    ['Roca la suprafata total', '(R1 - A)', 'R', '123456789A'], ['din care pe:0.1-0.2S', '(R1 - 2)', 'R', '12'], ['                  0.3-0.5S', '(R3 - 5)', 'R', '345'],
    ['                    >=0.6S', '(R6 - A)', 'R', '6789A'], ['Tulpini nesanatoase total', '(T1 - A)', 'T', '123456789A'], ['din care:   10-20%', '(T1 - 2)', 'T', '12'],
    ['                 30-50%', '(T3 - 5)', 'T', '345'], ['                 >=60%', '(T6 - A)', 'T', '6789A']];
  L['20_1'] = (c) => {
    const cols = ['den1', 'den2', 'prt', 'sprt', 'pr1_5', 'spr1', 'pr1', 'spr2', 'pr2', 'spr3', 'pr3', 'spr4', 'pr4', 'spr5', 'pr5'];
    const out = antet02(cols, c, 2); const pad_ = c.uas.filter(ePadure), sp = sumSpr(pad_);
    const grad = (u, lit) => {
      if (lit === 'POL') return N(u.pol1) > 0 ? String(N(u.pol2)) : '';
      const e = T(u.erz).toUpperCase();
      if (lit === 'ERZS') return e.charAt(0) === 'S' ? e.charAt(1) : ''; if (lit === 'ERZA') return e.charAt(0) === 'A' ? e.charAt(1) : ''; if (lit === 'ERZ') return e.charAt(1);
      for (const k of ['dc1', 'dc2', 'dc3', 'dc4']) { const d = T(u[k]).toUpperCase(); if (d.charAt(0) === lit && d.length === 2) return d.charAt(1); }
      return '';
    };
    F201.forEach(([t1, t2, lit, gr]) => {
      const v = [0, 0, 0, 0, 0]; let tot = 0;
      pad_.forEach((u) => { const g = grad(u, lit); if (!g || !gr.includes(g)) return; const k = Math.min('123456789A'.indexOf(g), 4); v[k] += N(u.spr); tot += N(u.spr); });
      const p = procente(v, tot); out.push([t1, t2, pct(tot, sp), r2(tot), tot ? 100 : 0, ...v.flatMap((x, i) => [r2(x), p[i]])]);
    });
    out.push(['Suprafata fondului forestier:', '', 0, r2(sp), 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]);
    return out;
  };

  // ================= listele de UA-uri (L160, L21x) =================
  const eti = (u) => (pad(N(u.ua1), 3) + S(u.ua2)).replace(/\s+$/, '');
  const ordSupUA = (uas) => grupe(uas, (u) => (T(u.sup) ? '1' + T(u.sup) : '0')).map(([k, l]) => [k.slice(1), l]);
  const totUA = (lab, uas, wn, ws) => lab + STR(uas.length, wn) + ' UA' + STR(sumSpr(uas), ws, 2) + ' HA';
  // 160: UA-uri pe subunitati
  L['160'] = (c) => {
    const out = [['sup', 'ua1', 'ua2', 'ua3', 'ua4', 'ua5', 'ua6', 'ua7', 'ua8', 'ua9'], [c.ocol, '', '', '', '', '', '', '', '', ''], [c.titlu, '', '', '', '', '', '', '', '', '']];
    const tot = (lab, uas) => [lab, 'Suprafata', STR(sumSpr(uas), 8, 2) + ' HA', 'Nr.UA-uri', STR(uas.length, 4), '', '', '', '', ''];
    ordSupUA(c.uas).forEach(([sup, uas]) => {
      const l = sortUA(uas).map(eti);
      for (let i = 0; i < l.length; i += 9) { const r = [i ? '' : sup, ...l.slice(i, i + 9)]; while (r.length < 10) r.push(''); out.push(r); }
      out.push(tot('Total', uas));
    });
    out.push(tot('Total UP', c.uas)); return out;
  };
  // 211: UA-uri pe tip de statiune si tip de padure (pe SUP si pe UP)
  function bloc211(out, uas, pre) {
    grupe(uas, (u) => N(u.ts)).forEach(([ts, ut]) => {
      grupe(ut, (u) => N(u.tp)).forEach(([tp, up_], j) => {   // TS doar pe primul rand al grupei TS
        liniiUA(up_, 0).forEach((l, i) => out.push([...pre, i === 0 && j === 0 ? N(ts) : 0, i === 0 ? N(tp) : 0, l]));
        out.push([...pre, 0, 0, totUA('TOTAL TP', up_, 9, 11)]);
      });
      out.push([...pre, 0, 0, totUA('TOTAL TS', ut, 9, 11)]);
    });
  }
  L['211_SUP'] = (c) => {
    const out = [['sup', 'ts', 'tp', 'uauri'], ['', 0, 0, c.ocol], ['', 0, 0, c.titlu]];
    ordSupUA(c.uas).forEach(([sup, uas]) => { bloc211(out, uas, [sup]); out.push([sup, 0, 0, totUA('TOTAL SUP', uas, 8, 11)]); });
    out.push(['', 0, 0, totUA('TOTAL UP', c.uas, 9, 11)]); return out;
  };
  L['211_UP'] = (c) => {
    const out = [['ts', 'tp', 'uauri'], [0, 0, c.ocol], [0, 0, c.titlu]];
    bloc211(out, c.uas, []); out.push([0, 0, totUA('TOTAL UP', c.uas, 9, 11)]); return out;
  };
  // 212: UA-uri exploatabile si preexploatabile (subunitatea A), cate 3 pe rand
  L['212'] = (c) => {
    const cols = ['sup', 'ex', 'ua1', 'spr1', 'cns1', 'ta1', 'vol1', 'crs1', 'ua2', 'spr2', 'cns2', 'ta2', 'vol2', 'crs2', 'ua3', 'spr3', 'cns3', 'ta3', 'vol3', 'crs3'];
    const out = [cols, [c.ocol, 0, '', 0, 0, 0, 0, 0, '', 0, 0, 0, 0, 0, '', 0, 0, 0, 0, 0], [c.titlu, 0, '', 0, 0, 0, 0, 0, '', 0, 0, 0, 0, 0, '', 0, 0, 0, 0, 0]];
    const vol = (u) => u.els.reduce((a, e) => a + rnd(N(e.vol) * N(u.spr)), 0), crs = (u) => u.els.reduce((a, e) => a + rnd((N(e.crs) > 0 ? N(e.crs) : N(e.crsc)) * N(u.spr)), 0);
    const cel = (u) => (u ? [eti(u), N(u.spr), N(u.cns), N(u.ta), vol(u), crs(u)] : ['', 0, 0, 0, 0, 0]);
    const tot = (txt, uas) => { const s_ = sumSpr(uas);
      return [txt, 0, '', 0, 0, 0, 0, 0, '', 0, 0, 0, 0, 0, '', r2(s_), s_ ? rnd(uas.reduce((a, u) => a + N(u.cns) * N(u.spr), 0) / s_, 1) : 0,
        s_ ? rnd(uas.reduce((a, u) => a + N(u.ta) * N(u.spr), 0) / s_) : 0, uas.reduce((a, u) => a + vol(u), 0), uas.reduce((a, u) => a + crs(u), 0)]; };
    const uaA = c.uas.filter((u) => u.sup === 'A');
    const ex = sortUA(uaA.filter((u) => u.clexp <= 2)), pre = sortUA(uaA.filter((u) => u.clexp >= 3 && u.clexp <= 4));
    [[1, ex, 'exploatabile'], [2, pre, 'preexploatabile']].forEach(([k, l, t]) => {
      for (let i = 0; i < l.length; i += 3) out.push([i ? '' : 'A', i ? 0 : k, ...cel(l[i]), ...cel(l[i + 1]), ...cel(l[i + 2])]);
      if (l.length) out.push(tot('Total SUP pentru unitati amenajistice ' + t, l));
    });
    if (ex.length || pre.length) out.push(tot('Total SUP pentru unitati amenajistice exploatabile si preexploatabile', ex.concat(pre)));
    out.push(tot('Total UP pentru unitati amenajistice exploatabile', ex)); out.push(tot('Total UP pentru unitati amenajistice preexploatabile', pre));
    out.push(tot('Total UP pentru unitati amenajistice exploatabile+preexploatabile', ex.concat(pre)));
    return out;
  };
  // 213: UA-uri pe drumuri
  L['213'] = (c) => {
    const out = [['cat', 'drm', 'uauri'], ['', '', c.ocol], ['', '', c.titlu]];
    grupe(c.uas, (u) => T(u.drm).slice(0, 2)).forEach(([cat, uc]) => {
      grupe(uc, (u) => T(u.drm)).forEach(([d, ud]) => {
        liniiUA(ud, 0).forEach((l, i) => out.push(['', i ? '' : d, l])); out.push(['', '', totUA('TOTAL DRUM', ud, 6, 11)]);
      });
      out.push([cat, '', totUA('TOTAL CAT', uc, 7, 11)]);
    });
    out.push(['', '', totUA('TOTAL UP', c.uas, 8, 11)]); return out;
  };
  // 214: varsta, consistenta si clasa de productie pe UA, cate 5 pe rand
  L['214'] = (c) => {
    const cols = []; for (let i = 1; i <= 5; i++) cols.push('ua' + i, 'ta' + i, 'cns' + i, 'clp' + i);
    const out = [cols, [c.ocol, 0, 0, 0, '', 0, 0, 0, '', 0, 0, 0, '', 0, 0, 0, '', 0, 0, 0], [c.titlu, 0, 0, 0, '', 0, 0, 0, '', 0, 0, 0, '', 0, 0, 0, '', 0, 0, 0]];
    const l = sortUA(c.uas);
    for (let i = 0; i < l.length; i += 5) { const r = []; for (let j = 0; j < 5; j++) { const u = l[i + j]; r.push(...(u ? [eti(u), N(u.ta), N(u.cns), N(u.clp)] : ['', 0, 0, 0])); } out.push(r); }
    out.push(['Nr.UA-uri', 0, 0, l.length, 'Suprafata', 0, 0, 0, STR(sumSpr(l), 7, 2) + ' HA', 0, 0, 0, '', 0, 0, 0, '', 0, 0, 0]);
    return out;
  };
  // 215: terenuri pe categorii FLS (fara padure) si terenurile din grupa I functionala
  L['215'] = (c) => {
    const out = [['uauri'], [c.ocol], [c.titlu]];
    const bloc = (titlu, uas) => { out.push([titlu]); liniiUA(uas, 20).forEach((l) => out.push([l])); out.push([totUA('Total categorie FLS:', uas, 7, 10)]); };
    grupe(c.uas.filter((u) => !ePadure(u)), (u) => N(u.fls)).forEach(([f, uf]) => bloc((NOM['5'][String(f)] || [''])[0], uf));
    const g1 = c.uas.filter((u) => ePadure(u) && N(u.gf) === 1); if (g1.length) bloc('terenuri din gr.I functionala', g1);
    return out;
  };
  // 216: UA-uri pe lucrari propuse (LP1), grupate pe categorii de lucrari
  const CAT_LP = [['Lucrari de regenerare si impaduriri', /^5\d$/], ['Taieri de ingrijire', /^(40|41|42|47|48)$/], ['Lucrari de ingrijire speciale', /^(44|45|46)$/],
    ['Taieri progresive', /^P\d$/], ['Taieri succesive', /^S\d$/], ['Taieri rase', /^R\d$/], ['Taieri gradinarite', /^(G5|GD)$/], ['Taieri cvasigradinarite', /^J/],
    ['Taieri de transformare spre gradinarit', /^(T5|TG)$/], ['Taieri in crang', /^(C[GJSZ]|Z\d)$/], ['Taieri de conservare', /^TC$/], ['Taieri accidentale', /^AC$/]];
  L['216'] = (c) => {
    const out = [['uauri'], [c.ocol], [c.titlu]]; const lp = (u) => T(u.lp1).toUpperCase();
    const totLP = (uas) => out.push(['                    Total categorie LP:' + STR(uas.length, 6) + ' UA' + STR(sumSpr(uas), 10, 2) + ' HA']);
    const fara = c.uas.filter((u) => !lp(u) || !CAT_LP.some(([, re]) => re.test(lp(u))));
    if (fara.length) { out.push(['']); out.push(['']); liniiUA(fara, 2).forEach((l) => out.push([l])); totLP(fara); }
    CAT_LP.forEach(([nume, re]) => {
      const uc = c.uas.filter((u) => re.test(lp(u))); if (!uc.length) return;
      out.push([nume]);
      grupe(uc, lp).forEach(([k, uk]) => { out.push(['                    ' + k + ' ' + ((NOM['3'][k] || [''])[0])]); liniiUA(uk, 2).forEach((l) => out.push([l])); });
      totLP(uc);
    });
    out.push(['                    Total UP:' + STR(c.uas.length, 15) + ' UA' + STR(sumSpr(c.uas), 10, 2) + ' HA']);
    return out;
  };
  // 217: UA-uri pe specia principala (pura / in amestec, dupa elemente) si clase de varsta
  function compozitie(u) {                         // [specia principala, '(SP p...)' pentru celelalte specii]
    const m = {}, ord = []; u.els.forEach((e) => { if (!(e.elm0 in m)) { m[e.elm0] = 0; ord.push(e.elm0); } m[e.elm0] += N(e.prp); });
    let p = ord[0] || ''; ord.forEach((k) => { if (m[k] > m[p]) p = k; });      // specia principala: PRP maxim (la egalitate, prima)
    return [p, ord.filter((k) => k !== p).map((k) => padR(k, 3) + String(m[k])).join('')];  // celelalte, in ordinea din fisa
  }
  L['217'] = (c) => {
    const out = [['elm', 'cv', 'elem'], [c.ocol, '', ''], [c.titlu, '', '']];
    const CLS = [' 1 - 40', '41 - 80', '   > 80'], cls = (u) => (N(u.ta) <= 40 ? 0 : N(u.ta) <= 80 ? 1 : 2);
    const uas = c.uas.filter((u) => u.els.length);
    let prevCv = null;
    grupe(uas, (u) => { const [p, r] = compozitie(u); return padR(p, 5) + (r ? '+' : ''); }).forEach(([sp, us]) => {
      const amest = sp.endsWith('+'); let first = true;
      grupe(us, cls).forEach(([ci, uc]) => {
        const cv = CLS[ci]; const t = sortUA(uc).map((u) => (amest ? pad(N(u.ua1), 3) + padR(S(u.ua2).replace(/\s+$/, ''), 2) + '(' + compozitie(u)[1] + ') ' : tokUA(u)));
        const linii = []; let cur = '';                 // randurile se rup la ~96 de caractere (95 acceptat, 99 rupt: 5004 UP2) (15 UA-uri simple)
        let nr = 0; t.forEach((x) => { if (cur && (amest ? cur.length + x.length > 96 : nr >= 15)) { linii.push(cur); cur = ''; nr = 0; } cur += x; nr++; }); if (cur) linii.push(cur);
        linii.forEach((l, i) => {
          const lab = i ? '' : (cv === prevCv ? '' : cv); if (!i) prevCv = cv;
          out.push([first ? sp.replace(/\s+$/, '') : '', lab, l.replace(/\s+$/, '')]); first = false;
        });
      });
    });
    return out;
  };
  const u0 = (l) => l[0];
  // 218: UA-uri pe tipuri si subtipuri de sol
  L['218'] = (c) => {
    const out = [['uauri'], [c.ocol], [c.titlu]]; const P = ' '.repeat(30);
    const st = (uas) => out.push([P + 'Total subtip sol:' + STR(uas.length, 6) + ' UA' + STR(sumSpr(uas), 10, 2) + ' HA']);
    const tt = (uas) => out.push([P + 'Total tip sol:' + STR(uas.length, 9) + ' UA' + STR(sumSpr(uas), 10, 2) + ' HA']);
    const fara = c.uas.filter((u) => !T(u.sol));
    if (fara.length) { out.push(['']); out.push(['']); liniiUA(fara, 30).forEach((l) => out.push([l])); st(fara); tt(fara); }
    grupe(c.uas.filter((u) => T(u.sol)), (u) => T(u.sol).slice(0, 2)).forEach(([t, ut]) => {
      out.push(['          ' + t + '    ' + ((NOM['6'][t + '00'] || [''])[0])]);
      grupe(ut, (u) => T(u.sol)).forEach(([s_, us]) => { out.push(['                    ' + s_ + ' ' + ((NOM['6'][s_] || [''])[0])]); liniiUA(us, 30).forEach((l) => out.push([l])); st(us); });
      tt(ut);
    });
    out.push([P + 'Total UP:' + STR(c.uas.length, 14) + ' UA' + STR(sumSpr(c.uas), 10, 2) + ' HA']);
    return out;
  };
  // 219: UA-uri pe tip de statiune
  L['219'] = (c) => {
    const out = [['ts', 'uauri'], ['', c.ocol], ['', c.titlu]];
    grupe(c.uas, (u) => N(u.ts)).forEach(([ts, ut]) => { liniiUA(ut, 0).forEach((l, i) => out.push([i ? '' : pad(ts, 4), l])); out.push(['', totUA('           TOTAL TS', ut, 4, 10)]); });
    out.push(['', totUA('           TOTAL UP', c.uas, 4, 10)]); return out;
  };
  // 21a / 21i: UA-uri pe factori destabilizatori (codurile DC1..DC4)
  const F21A = [['V', '1234', '(V1 - 4)', 'Doboraturi de vant'], ['U', '1234', '(U1 - 4)', 'Uscare'], ['I', '123', '(I1 - 3)', 'Atacuri de daunatori'], ['K', '123', '(K1 - 3)', 'Incendieri'],
    ['Z', '1234', '(Z1 - 4)', 'Rupturi de zapada si vant'], ['E', '1234', '(E1 - 4)', 'Vatamari de exploatare'], ['C', '1234', '(C1 - 4)', 'Vatamari produse de vanat'], ['A', '1234', '(A1 - 4)', 'Alunecari'],
    ['M', '123', '(M1 - 3)', 'Inmlastinari'], ['R', '12', '(R1 - 2)', 'Roca la suprafata pe 0.1-0.2S'], ['R', '345', '(R3 - 5)', 'Roca la suprafata pe 0.3-0.5S'], ['R', '6789A', '(R6 - A)', 'Roca la suprafata pe >=0.6S'],
    ['T', '12', '(T1 - 2)', 'Tulpini nesanatoase 10-20%'], ['T', '345', '(T3 - 5)', 'Tulpini nesanatoase 30-50%'], ['T', '6789A', '(T6 - A)', 'Tulpini nesanatoase >=60%']];
  const coduriDC = (u) => ['dc1', 'dc2', 'dc3', 'dc4'].map((k) => T(u[k]).toUpperCase()).filter((x) => x.length === 2);
  L['21a'] = (c) => {
    const out = [['den', 'lit2', 'uauri'], [c.ocol, '', ''], [c.titlu, '', '']]; const toate = new Set();
    F21A.forEach(([lit, gr, eticheta, nume]) => {
      const uf = []; let first = true;
      gr.split('').forEach((g) => {
        const cod = lit + g, ug = c.uas.filter((u) => coduriDC(u).includes(cod)); if (!ug.length) return;
        ug.forEach((u) => { if (!uf.includes(u)) uf.push(u); toate.add(u); });
        liniiUA(ug, 0).forEach((l, i) => { out.push([first ? eticheta : '', i ? '' : (NOM['9'][cod] || ['', ''])[1], l]); first = false; });
        out.push(['', '', 'TOTAL ' + cod + STR(ug.length, 5) + ' UA' + STR(sumSpr(ug), 10, 2) + ' HA']);
      });
      if (uf.length) out.push(['', 'Total', eticheta + ' ' + nume + STR(uf.length, 13) + ' UA' + STR(sumSpr(uf), 10, 2) + ' HA']);
    });
    const t = [...toate]; out.push(['', 'Total UP', STR(t.length, 43) + ' UA' + STR(sumSpr(t), 10, 2) + ' HA']);
    return out;
  };
  const totLP1 = (lp, uas) => (lp ? 'TOTAL LP1 ' + padR((NOM['3'][lp] || [''])[0], 66) + STR(uas.length, 7) : 'TOTAL LP1' + STR(uas.length, 15)) + ' UA' + STR(sumSpr(uas), 10, 2) + ' HA';
  // L21.I pentru PDF: raportul AS2007 grupează pe benzi (factor / grad / LP1), deci fiecare grad are grupul lui (U1, U2 separat;
  // verificat pe l21ips.pdf, ocolul 5004 UP 4). Tabelul .xls păstrează bucla AS2007 de mai jos.
  function l21iPeGrad(c) {
    const out = [['den', 'grad', 'lp1', 'uauri'], ['', '', '', c.ocol], ['', '', '', c.titlu]]; const toate = new Set(); const lp = (u) => T(u.lp1).toUpperCase();
    const tot = (uas) => STR(uas.length, 3) + ' UA' + STR(sumSpr(uas), 10, 2) + ' HA';
    F21A.forEach(([lit, gr, eticheta, nume]) => {
      const subgr = gr.split('').map((g) => [g]);   // un grup pe fiecare grad de manifestare (U1, U2 separat; verificat pe L21.I din 5004)
      const uf = []; let first = true;
      subgr.forEach((gs) => {
        const gradUA = new Map(); c.uas.forEach((u) => { const g = gs.find((x) => coduriDC(u).includes(lit + x)); if (g !== undefined) gradUA.set(u, g); });
        const ug = [...gradUA.keys()]; if (!ug.length) return;
        const cod = lit + gs.find((g) => ug.some((u) => gradUA.get(u) === g));
        ug.forEach((u) => { if (!uf.includes(u)) uf.push(u); toate.add(u); });
        let fg = true;
        grupe(ug, lp).forEach(([k, uk]) => {
          let i = 0;
          gs.forEach((g) => { const ud = uk.filter((u) => gradUA.get(u) === g); if (!ud.length) return;
            liniiUA(ud, 0).forEach((l) => { out.push([first ? eticheta : '', fg ? cod : '', i === 0 ? k : '', l]); first = false; fg = false; i++; }); });
          out.push(['', '', k ? 'TOTAL LP1 ' + (NOM['3'][k] || [''])[0] : 'TOTAL LP1', tot(uk)]);
        });
        out.push(['', 'TOTAL ' + cod, '', tot(ug)]);
      });
      if (uf.length) out.push(['Total', eticheta, nume, tot(uf)]);
    });
    const t = [...toate]; out.push(['Total UP', '', '', tot(t)]);
    return out;
  }
  L['21i'] = (c) => {
    const out = [['den', 'grad', 'lp1', 'uauri'], ['', '', '', c.ocol], ['', '', '', c.titlu]]; const toate = new Set(); const lp = (u) => T(u.lp1).toUpperCase();
    const tot = (uas) => STR(uas.length, 3) + ' UA' + STR(sumSpr(uas), 10, 2) + ' HA';
    // ca in AS2007: inregistrari (factor, grad, LP1) de cate max. 15 UA, sortate pe grad, LP1, UA; la listare bucla pe grad
    // contine bucla pe LP1, care nu verifica gradul: un grad nou cu acelasi LP1 continua grupa LP1 si gradul curent
    F21A.forEach(([lit, gr, eticheta, nume]) => {
      const rec = []; gr.split('').forEach((g) => { const ug = c.uas.filter((u) => coduriDC(u).includes(lit + g)); if (!ug.length) return;
        grupe(ug, lp).forEach(([k, uk]) => liniiUA(uk, 0).forEach((l, i) => rec.push({ g, k, l, uas: i === 0 ? uk : [] }))); });
      if (!rec.length) return;
      const uf = []; rec.forEach((r) => r.uas.forEach((u) => { if (!uf.includes(u)) uf.push(u); toate.add(u); }));
      let i = 0, first = true;
      while (i < rec.length) {
        const g = rec[i].g, ug = []; let fg = true;
        do {
          const k = rec[i].k, uk = []; let fk = true;
          while (i < rec.length && rec[i].k === k) { const r = rec[i]; r.uas.forEach((u) => { uk.push(u); ug.push(u); });
            out.push([first ? eticheta : '', fg ? lit + g : '', fk ? k : '', r.l]); first = false; fg = false; fk = false; i++; }
          out.push(['', '', k ? 'TOTAL LP1 ' + (NOM['3'][k] || [''])[0] : 'TOTAL LP1', tot(uk)]);
        } while (i < rec.length && rec[i].g === g);
        out.push(['', 'TOTAL ' + lit + g, '', tot(ug)]);
      }
      out.push(['Total', eticheta, nume, tot(uf)]);
    });
    const t = [...toate]; out.push(['Total UP', '', '', tot(t)]);
    out.pdf = l21iPeGrad(c);   // rândurile pentru PDF (vezi mai sus); XLSX ignoră proprietatea
    return out;
  };
  // 21b: UA-uri pe tip de statiune si sol
  L['21b'] = (c) => {
    const out = [['ts', 'sol', 'uauri'], ['', '', c.ocol], ['', '', c.titlu]];
    grupe(c.uas, (u) => N(u.ts)).forEach(([ts, ut]) => {
      let first = true;
      grupe(ut, (u) => T(u.sol)).forEach(([s_, us]) => {
        liniiUA(us, 0).forEach((l, i) => { out.push([first ? pad(ts, 4) : '', i ? '' : s_, l]); first = false; });
        out.push(['', '', totUA('          TOTAL SOL', us, 8, 11)]);
      });
      out.push(['', '', totUA('          TOTAL TS', ut, 9, 11)]);
    });
    out.push(['', '', totUA('          TOTAL UP', c.uas, 9, 11)]); return out;
  };
  // 21c / 21d: UA-uri pe caracterul tipului de padure (21d: doar productivitate inferioara)
  function lista21c(c, filtru) {
    const out = [['uauri'], [c.ocol], [c.titlu]]; const P = ' '.repeat(30); const uas = c.uas.filter(filtru);
    const ordin = (u) => '0123456789ABC'.indexOf(T(u.crti).toUpperCase());
    grupe(uas, (u) => pad(ordin(u) < 0 ? -1 : ordin(u), 2)).forEach(([k, uk]) => {
      const cr = T(uk[0].crti).toUpperCase(); out.push([cr ? (NOM['10'][cr] || [''])[0] : '']);
      liniiUA(uk, 30).forEach((l) => out.push([l])); out.push([P + '     TOTAL CRT' + STR(uk.length, 6) + ' UA' + STR(sumSpr(uk), 10, 2) + ' HA']);
    });
    out.push([P + '     TOTAL UP' + STR(uas.length, 7) + ' UA' + STR(sumSpr(uas), 10, 2) + ' HA']);
    return out;
  }
  const INFERIOR = new Set(['3', '4', '8', 'B']);
  L['21c'] = (c) => lista21c(c, () => true);
  L['21d'] = (c) => lista21c(c, (u) => INFERIOR.has(T(u.crti).toUpperCase()));
  // 21f: UA-uri pe clase de exploatabilitate si de varsta (subunitatea A)
  L['21f'] = (c) => {
    const out = [['sup', 'clex', 'clv', 'uauri'], ['', '', '', c.ocol], ['', '', '', c.titlu]]; const uas = c.uas.filter((u) => u.sup === 'A');
    let firstSup = true;
    grupe(uas, (u) => u.clexp).forEach(([ce, ue]) => {
      let firstCe = true;
      grupe(ue, (u) => u.cv).forEach(([cv, uv]) => {
        liniiUA(uv, 10).forEach((l, i) => { out.push([firstSup ? 'A' : '', firstCe ? String(ce) : '', i ? '' : String(cv), l]); firstSup = false; firstCe = false; });
        out.push(['', '', '', '               TOTAL CLV' + STR(uv.length, 6) + ' UA' + STR(sumSpr(uv), 10, 2) + ' HA']);
      });
      out.push(['', '', '', 'TOTAL CL.EX.' + STR(ue.length, 17) + ' UA' + STR(sumSpr(ue), 10, 2) + ' HA']);
    });
    const tl = (uas_) => STR(uas_.length, 37) + ' UA' + STR(sumSpr(uas_), 10, 2) + ' HA';
    out.push(['', 'Total SUP', '', tl(uas)]); out.push(['', 'Total UP', '', tl(uas)]);
    return out;
  };
  // 21g: UA-uri pe urgente (terenuri fara SUP si subunitatea A)
  L['21g'] = (c) => {
    const out = [['sup', 'urg', 'uauri'], ['', '', c.ocol], ['', '', c.titlu]]; const sel = c.uas.filter((u) => !u.sup || u.sup === 'A');
    ordSupUA(sel).forEach(([sup, us]) => {
      let first = true;
      grupe(us, (u) => N(u.urg)).forEach(([g, ug]) => {
        liniiUA(ug, 5).forEach((l, i) => { out.push([first ? sup : '', i ? '' : pad(g, 2), l]); first = false; });
        out.push(['', '', totUA('TOTAL URG.', ug, 8, 10)]);
      });
      out.push(['', 'Total SUP', STR(us.length, 25) + ' UA' + STR(sumSpr(us), 10, 2) + ' HA']);
    });
    out.push(['', 'Total  UP', STR(sel.length, 25) + ' UA' + STR(sumSpr(sel), 10, 2) + ' HA']);
    return out;
  };
  // 21h: UA-uri cu productivitate inferioara pe caracterul tipului si lucrarea propusa (LP1)
  L['21h'] = (c) => {
    const out = [['crti', 'lp1', 'uauri'], ['', '', c.ocol], ['', '', c.titlu]]; const lp = (u) => T(u.lp1).toUpperCase();
    const uas = c.uas.filter((u) => INFERIOR.has(T(u.crti).toUpperCase()));
    grupe(uas, (u) => '0123456789ABC'.indexOf(T(u.crti).toUpperCase())).forEach(([, uc]) => {
      const cr = T(uc[0].crti).toUpperCase(); let first = true;
      grupe(uc, lp).forEach(([k, uk]) => {
        liniiUA(uk, 0).forEach((l, i) => { out.push([first ? cr : '', i ? '' : k, l]); first = false; });
        out.push(['', '', totLP1(k, uk)]);
      });
      out.push(['', 'Total CRT', padR((NOM['10'][cr] || [''])[0], 76) + STR(uc.length, 7) + ' UA' + STR(sumSpr(uc), 10, 2) + ' HA']);
    });
    out.push(['', 'TOTAL UP', STR(uas.length, 53) + ' UA' + STR(sumSpr(uas), 10, 2) + ' HA']);
    return out;
  };

  // ================= posibilitatea (L101, L1011, L305, L102, L1021) =================
  function elemProc(c, sup) {                      // elementele subunitatii in forma ceruta de motor
    return c.els.filter((e) => e.ua.sup === sup).map((e) => ({ elm: e.elm0, elmL: e.elm, mrg: N(e.mrg), prp: N(e.prp), vol: N(e.vol), cns: N(e.ua.cns), cpc: N(e.cpc) || N(e.cp),
      spr: N(e.ua.spr), spf: N(e.spf), ta: N(e.ua.ta), te_ua: N(e.ua.te), prm: N(e.ua.prm), ex_ua: N(e.ua.ex), hm: N(e.hm), ua: e.ua }));
  }
  function claseVarsta(c, sup, swVar) {
    const cic = N(c.cic[sup]) || 120; const el = elemProc(c, sup); const r = AS.procedeuClaseVarsta(el, cic, swVar);
    const map = {}; el.forEach((e) => { map[e.elm === 'PLT' ? 'DM' : e.elm] = e.elmL; map[e.elm] = e.elmL; });   // cheile tabelului -> speciile din liste
    r.tab = r.tab.map((d) => { const o = {}; Object.keys(d).forEach((k) => { const g = map[k] || k; o[g] = (o[g] || 0) + d[k]; }); return o; });
    {                                                // DD din valorile V nerotunjite (asa da AS2007 pe ambele ocoale)
      const t = r.tab.map((d) => Object.values(d).reduce((a, b) => a + b, 0)), ci = t[1];
      const V = [10 * (t[2] / 10 + t[3] / 20 + t[4] / 30 + t[5] / 40), 20 * (t[6] / 20 + t[7] / 30 + t[8] / 40), 30 * (t[9] / 30 + t[10] / 40), t[11], t[12], t[13]];
      r.DD = [rnd(2 * V[0] - 20 * ci), rnd(V[1] - 20 * ci), rnd(V[2] - 30 * ci), rnd(V[3] - 40 * ci), rnd(V[4] - 50 * ci), rnd(V[5] - 60 * ci)];
      r.DM = swVar === 1 ? Math.min(r.DD[0], r.DD[1], r.DD[3], r.DD[5]) : Math.min(...r.DD);
      r.Q = Math.round((20 * ci + r.DM) / (20 * ci) * 100) / 100; r.A = AS.COEF_CICLU[cic]; r.M = Math.round((r.A + (1 - r.A) * r.Q) * 1000) / 1000; r.POSIB = rnd(r.M * ci);
    }
    if (r.Q < 1) {                                   // Q < 1: posibilitatea = minimul rapoartelor V/ani (ca in lista 305)
      const v = swVar === 1 ? [r.V1 / 10, r.V2 / 20, r.V4 / 40, r.V6 / 60] : [r.V1 / 10, r.V2 / 20, r.V3 / 30, r.V4 / 40, r.V5 / 50, r.V6 / 60];
      r.POSIB = rnd(Math.min(...v)); r.A = 0; r.M = 0;
    }
    return { r, cic, el };
  }
  const v11 = (k, v) => [...new Array(10).fill(0), v].map((x, i) => (i === 10 ? v : x));
  function randSp(tab, sp) {                        // valorile pe specii rotunjite; totalul = suma valorilor rotunjite (ca in AS2007)
    const v = Object.keys(tab).map((k) => rnd(tab[k])); return [...sp.map((k) => rnd(tab[k] || 0)), ...new Array(10 - sp.length).fill(0), v.reduce((a, b) => a + b, 0)]; }
  function capat101(c, sup, out, r, cic) {
    const z = () => new Array(11).fill(0); const ua = c.uas.filter((u) => u.sup === sup);
    out.push(['', '', ...z()]); out.push([sup, '  POSIB.', ...z().map((x, i) => (i === 10 ? r.POSIB : 0))]); out.push(['', '', ...z()]);
    out.push([sup, '  A:', ...z().map((x, i) => (i === 0 ? r.A || 0 : 0))]); out.push([sup, '  M:', ...z().map((x, i) => (i === 0 ? r.M || 0 : 0))]);
    out.push([sup, 'CICLUL', ...z().map((x, i) => (i === 0 ? cic : 0))]);
    out.push([sup, 'SUPRAFATA TOTALA', ...z().map((x, i) => (i === 0 ? r2(sumSpr(ua)) : 0))]);
    out.push([sup, 'SUPRAFATA IN GR.I FUNCTIONALA', ...z().map((x, i) => (i === 0 ? r2(sumSpr(ua.filter((u) => N(u.gf) === 1))) : 0))]);
    out.push([sup, 'SUPRAFATA IN GR.II FUNCTIONALA', ...z().map((x, i) => (i === 0 ? r2(sumSpr(ua.filter((u) => N(u.gf) === 2))) : 0))]);
    out.push(['', '', ...z()]); out.push([sup, 'Primele 10 specii pt. cap tabel', ...z()]);
    const sp = (c.ordSup[sup] || []).slice(0, 10); out.push([sup, Array.from({ length: 10 }, (_, i) => (sp[i] ? padR(sp[i], 3) : ' ')).join(',').replace(/\s+$/, ''), ...z()]);
  }
  const ANTET101 = (c) => [['sup', 'nume', 'vl1', 'vl2', 'vl3', 'vl4', 'vl5', 'vl6', 'vl7', 'vl8', 'vl9', 'vl10', 'vl11'], ['', c.ocol, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0], ['', c.titlu, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]];
  L['101'] = (c) => {
    const out = ANTET101(c);
    c.sups.filter((x) => x === 'A').forEach((sup) => {
      const { r, cic } = claseVarsta(c, sup, 2); const sp = (c.ordSup[sup] || []).slice(0, 10), t = r.tab, z = new Array(11).fill(0);
      const tot = (i) => Object.values(t[i]).reduce((a, b) => a + b, 0);
      const doar = (nm, v) => out.push([sup, nm, ...z.map((x, i) => (i === 10 ? v : 0))]);
      const sub = (nm, i) => out.push([sup, nm, ...(tot(i) ? randSp(t[i], sp) : z)]);
      out.push([sup, 'CI', ...randSp(t[1], sp)]);
      doar('V1', r.V1); sub(' V11', 2); sub(' V12', 3); sub(' V13', 4); sub(' V14', 5);
      doar('V2', r.V2); sub(' V21', 6); sub(' V22', 7); sub(' V23', 8);
      doar('V3', r.V3); sub(' V31', 9); sub(' V32', 10);
      out.push([sup, 'V4', ...randSp(t[11], sp)]); out.push([sup, 'V5', ...randSp(t[12], sp)]); out.push([sup, 'V6', ...randSp(t[13], sp)]);
      r.DD.forEach((d, i) => doar('   DD' + (i + 1), d)); doar('  DM', r.DM); doar('  Q', r.Q);
      [[r.V1, 10], [r.V2, 20], [r.V3, 30], [r.V4, 40], [r.V5, 50], [r.V6, 60]].forEach(([v, a], i) => doar('  V' + (i + 1) + '/' + a, rnd(v / a)));
      capat101(c, sup, out, r, cic);
    });
    return out;
  };
  L['1011'] = (c) => {
    const out = ANTET101(c);
    c.sups.filter((x) => x === 'A').forEach((sup) => {
      const { r, cic } = claseVarsta(c, sup, 1); const sp = (c.ordSup[sup] || []).slice(0, 10), t = r.tab, z = new Array(11).fill(0);
      const tot = (i) => Object.values(t[i]).reduce((a, b) => a + b, 0);
      const doar = (nm, v) => out.push([sup, nm, ...z.map((x, i) => (i === 10 ? v : 0))]);
      const sub = (nm, i) => out.push([sup, nm, ...(tot(i) ? randSp(t[i], sp) : z)]);
      out.push([sup, 'CI', ...randSp(t[1], sp)]);
      doar('VD', r.V1); sub('VD1', 2); sub('VD2', 3); sub('VD3', 4); sub('VD4', 5);
      doar('VE', r.V2); sub('VE1', 6); sub('VE2', 7); sub('VE3', 8);
      out.push([sup, 'VF', ...randSp(t[11], sp)]); out.push([sup, 'VG', ...randSp(t[13], sp)]);
      const dd = [r.DD[0], r.DD[1], r.DD[3], r.DD[5]]; dd.forEach((d, i) => doar('   DD' + (i + 1), d)); doar('  DM', r.DM); doar('  Q', r.Q);
      [[r.V1, 'VD', 10], [r.V2, 'VE', 20], [r.V4, 'VF', 40], [r.V6, 'VG', 60]].forEach(([v, n, a]) => doar('  ' + n + '/' + a, rnd(v / a)));
      capat101(c, sup, out, r, cic);
    });
    return out;
  };
  L['305'] = (c) => {
    const out = [['sup', 'nume', 'val0', 'nume10', 'val10', 'nume20', 'val20', 'nume30', 'val30'], ['', c.ocol, 0, '', 0, '', 0, '', 0], ['', c.titlu, 0, '', 0, '', 0, '', 0]];
    c.sups.filter((x) => x === 'A').forEach((sup) => {
      const { r, cic, el } = claseVarsta(c, sup, 2);
      const ev = AS.evolutieClaseVarsta(r, cic, AS.xxxEvolutie(el, r.CI, cic));
      const ap = (n) => ["", "'", "''", "'''"].map((q) => n + q);
      ['V1', 'V2', 'V3', 'V4', 'V5', 'V6'].forEach((n, i) => { const nm = ap(n); out.push([sup, nm[0], rnd(ev[0].V[i]), nm[1], rnd(ev[1].V[i]), nm[2], rnd(ev[2].V[i]), nm[3], rnd(ev[3].V[i])]); });
      [['Q', 'Q'], ['m', 'm'], ['P', 'P']].forEach(([n, k]) => { const nm = ap(n); out.push([sup, nm[0], ev[0][k], nm[1], ev[1][k], nm[2], ev[2][k], nm[3], ev[3][k]]); });
    });
    return out;
  };
  // 102 / 1021: procedeul suprafetei
  function suprafete(c, sup) {
    const cic = N(c.cic[sup]) || 120; const uas = c.uas.filter((u) => u.sup === sup && N(u.spr) > 0);
    const lp = (AS.PAR102 || null);
    const r = AS.procedeulSuprafetei(uas.map((u) => ({ ua: u, spr: N(u.spr), ta: N(u.ta), te: N(u.te), gf: N(u.gf), urg: N(u.urg), tp: u.tp, fct1: u.fct1 })),
      c.els.filter((e) => e.ua.sup === sup).map((e) => ({ lp1: e.ua.lp1, vol: N(e.vol), spr: N(e.ua.spr), pex1: N(e.pex1) })), cic);
    return { r, cic, uas };
  }
  function vg102(c, uas, sp1d) {                    // VG1..VG4 si PD (reconstruit din cod; ~0.06% fata de AS2007)
    const ord = uas.slice().sort((a, b) => (pad(N(a.urg), 2) + pad(N(a.ua1), 3) + S(a.ua2) < pad(N(b.urg), 2) + pad(N(b.ua1), 3) + S(b.ua2) ? -1 : 1));
    let ws = 0; const vg = [0, 0, 0, 0];
    for (const u of ord) {
      if (ws >= sp1d) break; const k = N(u.prm) <= 10 ? 0 : N(u.prm) <= 20 ? 1 : N(u.prm) <= 30 ? 2 : 3;
      u.els.forEach((e) => { const helm = AS.mapCol(AS.cheieSpecie(e.elm0, N(e.mrg)), 'ACLP'); const h2 = AS.calchm(helm, N(e.cpc) || N(e.cp), N(u.ta) + 10 * (k + 1));
        const w2 = h2 === null ? 0 : AS.volElement(e.elm0, N(e.mrg), h2, N(u.cns), N(e.prp)), w1 = AS.volElement(e.elm0, N(e.mrg), N(e.hm), N(u.cns), N(e.prp));
        vg[k] += rnd(N(e.vol) * N(u.spr)) + (rnd(w2 * N(u.spr)) - rnd(w1 * N(u.spr))) / 2; });
      ws += N(u.spr);
    }
    return { vg, pd: rnd(vg[0] / 10 + vg[1] / 20 + vg[2] / 30 + vg[3] / 40) };
  }
  L['102'] = (c) => {
    const e17 = () => new Array(17).fill(''); const out = [['sup', 'c1', 'c2', 'c3', 'c4', 'c5', 'c6', 'c7', 'c8', 'c9', 'c10', 'c11', 'c12', 'c13', 'c14', 'c15', 'c16', 'c17']];
    out.push(['', c.ocol, ...e17().slice(1)]); out.push(['', c.titlu, ...e17().slice(1)]);
    c.sups.filter((x) => x === 'A').forEach((sup) => {
      const { r, cic, uas } = suprafete(c, sup); const F = (v) => STR(v, 7, 2), I = (v) => STR(v, 7);
      const row = (...a) => { const x = [sup, ...a]; while (x.length < 18) x.push(''); return x; };
      out.push(row('Suprafata totala:', F(r.ST))); out.push(row('Cilclul:', I(cic)));
      out.push(row('SFM1:', F(r.SFM1), 'ST6:', F(r.ST6), 'SU1:', F(r.SU1), 'SU2:', F(r.SU2)));
      out.push(row('SP1P:', F(r.SP1P), 'SP1D:', F(r.SP1D))); out.push(row('M:', F(r.M), 'E:', F(r.E), 'Q:', F(r.Q)));
      const v = r.SP1D > 0 ? vg102(c, uas, r.SP1D) : { vg: [0, 0, 0, 0], pd: 0 }; const fv = (x) => (x ? STR(x, 7, 2) : '');   // STR(VG,7,2): FoxPro scade zecimalele cand nu incap (15204.0)
      out.push(row('VG1:', fv(v.vg[0]), 'VG2:', fv(v.vg[1]), 'VG3:', fv(v.vg[2]), 'VG4:', fv(v.vg[3])));
      out.push(row('NR:', 'LP1:', 'SP1:', 'LP2:', 'SP2:', 'LP3:', 'SP3:', 'LP4:', 'SP4:', 'LP5:', 'SP5:', 'LP6:', 'SP6:', 'LP7:', 'SP7:', 'LP8:', 'SP8:'));
      const lp = r.LP || []; const nr = [I(lp.length)]; lp.forEach((l, i) => nr.push(I(l), r.SP[i] ? F(r.SP[i]) : '')); out.push(row(...nr));
      out.push(row('PI:', I(r.PI), '', 'PD:', I(v.pd)));
    });
    return out;
  };
  L['1021'] = (c) => {
    const cols = ['sup', 'sp', 'ua', 'spr', 'ta', 'te', 'lpro', 'cns', 'urg', 'prm', 'volua', 'crsua', 'volt', 'vi', 'vk', 'vj'];
    const out = [cols, [c.ocol, '', '', 0, 0, 0, '', 0, 0, 0, 0, 0, 0, 0, 0, 0], [c.titlu, '', '', 0, 0, 0, '', 0, 0, 0, 0, 0, 0, 0, 0, 0]];
    c.sups.filter((x) => x === 'A').forEach((sup) => {
      const { r, cic, uas } = suprafete(c, sup); const lp = r.LP || [];
      const spOf = (u) => { let ws = 0; for (let i = 1; i < lp.length; i++) { ws += lp[i - 1]; if (N(u.ta) + ws > N(u.te)) return i; } return lp.length; };
      const crs = (e) => (N(e.crs) > 0 ? N(e.crs) : N(e.crsc));
      const linie = (u) => { const vol = u.els.reduce((a, e) => a + rnd(N(e.vol) * N(u.spr)), 0), cr = u.els.reduce((a, e) => a + rnd(crs(e) * N(u.spr)), 0);
        const vt = rnd(u.els.reduce((a, e) => a + (N(e.vol) + 5 * crs(e)) * N(u.spr), 0)); const l = T(u.lp1).toUpperCase(), s1 = spOf(u) === 1;
        const vi = s1 && /^[PRS][01]$/.test(l) ? vt : 0, vk = s1 && /^[PRS][23]$/.test(l) ? vt : 0, vj = s1 && /^[PRS][4-9]$/.test(l) ? vt : 0;
        return { u, sp: spOf(u), row: [N(u.spr), N(u.ta), N(u.te), T(u.lp1), N(u.cns), N(u.urg) || 99, N(u.prm), vol, cr, vt, vi, vk, vj] }; };
      const L_ = uas.map(linie); let i = 0; const T_ = [0, 0, 0, 0, 0];
      while (i < L_.length) {
        let j = i; while (j < L_.length && L_[j].sp === L_[i].sp) j++;
        const g = L_.slice(i, j); g.forEach((x, k) => out.push([sup, k ? '' : String(x.sp), eti(x.u), ...x.row]));
        const s_ = g.reduce((a, x) => a + x.row[0], 0), vt = g.reduce((a, x) => a + x.row[9], 0), vi = g.reduce((a, x) => a + x.row[10], 0), vk = g.reduce((a, x) => a + x.row[11], 0), vj = g.reduce((a, x) => a + x.row[12], 0);
        out.push([sup, 'Total SP', '', r2(s_), 0, 0, '', 0, 0, 0, 0, 0, vt, vi, vk, vj]); [s_, vt, vi, vk, vj].forEach((v, k) => { T_[k] += v; }); i = j;
      }
      out.push(['Total SUP', '', '', T_[0] >= 100 ? rnd(T_[0], 1) : r2(T_[0]), 0, 0, '', 0, 0, 0, 0, 0, T_[1], T_[2], T_[3], T_[4]]);
    });
    return out;
  };

  // ================= lucrari si extrageri =================
  const crsE = (e) => (N(e.crs) > 0 ? N(e.crs) : N(e.crsc));
  const denLP = (k) => (NOM['3'][T(k).toUpperCase()] || [''])[0];
  const lpUA = (u) => [u.lp1, u.lp2, u.lp3].map((x) => T(x).toUpperCase()).filter((x) => x);
  const vex = (e) => N(e.vexpr) + N(e.vextc) + N(e.vexra) + N(e.vexcu);
  const compTel = (u) => { const it = []; const s_ = S(u.cel); for (let i = 0; i + 4 <= s_.length; i += 4) { const g = s_.slice(i, i + 4); const k = g.slice(0, 3).trim(), v = g.slice(3).trim(); if (k && v && v !== '0') it.push(v + k); }
    return 'Compozitie tel ' + STR(N(u.cpr1), 2) + T(u.cel1) + (it.length ? ' ' + it.join(' ') : ''); };
  // 011: descrierea sumara pe UA si elemente
  L['011'] = (c) => {
    const cols = ['ua', 'zonare', 'sup', 'spr', 'ta', 'cns', 'elm', 'prp', 'vrt', 'hm', 'vol', 'volua', 'crs', 'crsua', 'denlp', 'volextr', 'prex'];
    const out = [cols, [c.ocol, '', '', 0, 0, 0, '', 0, 0, 0, 0, 0, 0, 0, '', 0, 0], [c.titlu, '', '', 0, 0, 0, '', 0, 0, 0, 0, 0, 0, 0, '', 0, 0]];
    sortUA(c.uas).forEach((u) => {
      const spr = N(u.spr); if (!u.els.length) { out.push([eti(u), '', '', spr, 0, 0, '', 0, 0, 0, 0, 0, 0, 0, '', 0, 0]); return; }
      const lp = lpUA(u); const vx = u.els.reduce((a, e) => a + vex(e), 0);
      const vt = u.els.reduce((a, e) => a + rnd(N(e.vol) * spr), 0) + 5 * u.els.reduce((a, e) => a + crsE(e) * spr, 0);
      u.els.forEach((e, i) => {
        const r = [i ? '' : eti(u), i ? '' : N(u.gf) + '-' + T(u.fct1), i ? '' : u.sup, i ? 0 : spr, i ? 0 : N(u.ta), i ? 0 : N(u.cns), e.elm0, N(e.prp), N(e.vrt), N(e.hm),
          N(e.vol), rnd(N(e.vol) * spr), crsE(e), rnd(crsE(e) * spr), denLP(lp[i] || ''), i ? 0 : vx, i ? 0 : (vt ? rnd(vx * 100 / vt) : 0)];
        out.push(r);
      });
      const n = u.els.length;
      if (n === 1) { for (let k = 1; k < lp.length; k++) out.push(['', '', '', 0, 0, 0, '', 0, 0, 0, 0, 0, 0, 0, denLP(lp[k]), 0, 0]); }
      else {
        out.push(['Total', '', '', 0, 0, 0, '', 0, 0, 0, u.els.reduce((a, e) => a + N(e.vol), 0), u.els.reduce((a, e) => a + rnd(N(e.vol) * spr), 0),
          rnd(u.els.reduce((a, e) => a + crsE(e), 0), 1), u.els.reduce((a, e) => a + rnd(crsE(e) * spr), 0), denLP(lp[n] || ''), 0, 0]);
        for (let k = n + 1; k < lp.length; k++) out.push(['', '', '', 0, 0, 0, '', 0, 0, 0, 0, 0, 0, 0, denLP(lp[k]), 0, 0]);
      }
    });
    return out;
  };
  // 140 / 110codru: UA-urile cu taieri de conservare (140) sau tratamente (110, subunitatea A)
  // randul de total al UA (L110, L140): tipul functional (functia dentip din lis110, listele SIR1..SIR6 din as2007.exe)
  const SIR_TF = [null, '3I*5C*5D*5F*5J*5O*6A*6B*6F*6G*6J*6M*6Q',
    '1A*2A*2B*2C*2D*2E*2F*2H*2I*2J*3A*3B*3C*3E*3F*3H*3J*3L*3M*4A*4C*4E*4G*4H*5A*5E*5G*5H*5I*5K*5L*5M*5P*5U*6C*6N',
    '1B*1E*1F*1G*1H*1I*2G*2K*3G*3K*3N*4B*4D*5B*5N*6D*6H*6K*6O*6R', '1C*1D*2L*3D*4F*4I*5G*5Q*5R*5S*5T*6E*6I*6L*6P', '1A*1B', '1C*1D'];
  function tipFunctional(u) {
    const gf = N(u.gf), f = T(u.fct1).toUpperCase(), are_ = (i) => f !== '' && SIR_TF[i].split('*').includes(f);
    if (gf === 1 && f === '5G') return T(u.sup) === 'M' ? 2 : 4;
    for (let i = 1; i <= 4; i++) if (gf === 1 && are_(i)) return i;
    for (let i = 5; i <= 6; i++) if (gf === 2 && are_(i)) return i;
    return 0;
  }
  const RS = ['', 'intim', 'buchete', 'grupe', 'palcuri mici', 'palcuri mari', 'fisii', 'mixt'];
  function semintis(u) {                           // 'Semintis natural  8FA 2BR        /10 ani 0.5S mixt' (5 locuri pentru speciile din MEL)
    const s_ = S(u.mel), sl = [];
    for (let i = 0; i < 5; i++) { const g = s_.slice(i * 4, i * 4 + 4); const k = g.slice(0, 3).trim(), v = g.slice(3).trim(); sl.push(k && v && v !== '0' ? v + k : ''); }
    return 'Semintis natural ' + STR(N(u.mpr1), 2) + T(u.mel1) + sl.map((x) => ' ' + (x || ' ')).join('') + '/' + STR(N(u.vs), 2) + ' ani 0.' + N(u.soc) + 'S ' + (RS[N(u.rs)] || '');
  }       // coloana de pe randul UA (sens neconfirmat; valori deduse din liste)
  function bloc140(c, out, sup, uas, opt) {
    let T_ = { spf: 0, vol: 0, v5: 0, vex: 0 };
    sortUA(uas).forEach((u) => {
      const spr = N(u.spr), dd = N(u.dec1) || 10, lp = lpUA(u); const fac = opt.dec ? dd / 10 : 1;
      let sv = 0, s5 = 0, sx = 0, sp = 0, sc = 0;
      const rows = u.els.map((e, i) => {
        const v0 = rnd(N(e.vol) * fac * spr), c0 = rnd(crsE(e) * fac * spr), x = opt.vex(e), sf = r2(N(e.spf) * fac);
        sv += v0; s5 += v0 + 5 * c0; sx += x; sp += sf; sc += 5 * c0;
        return opt.cols(e, i, sf, v0, c0, x, denLP(lp[i] || ''));
      });
      rows.forEach((r, i) => out.push([sup, ...(opt.lab(u, i)), ...r]));
      for (let k = u.els.length; k < lp.length; k++) out.push([sup, ...opt.lab(u, k), ...opt.cols(null, k, 0, 0, 0, 0, denLP(lp[k]))]);
      out.push(opt.sum(u, sup, sp, sv, sc, s5, sx));
      out.push([sup, ...opt.txt(compTel(u))]);
      if (opt.sem && T(u.mel1)) out.push([sup, ...opt.txt(opt.sem(u))]);
      T_.spf += opt.dec ? sp : spr; T_.vol += sv; T_.v5 += s5; T_.vex += sx;
    });
    return T_;
  }
  L['140'] = (c) => {
    const out = [['sup', 'ua', 'spf', 'cns', 'dst', 'elm', 'prp', 'vrt', 'clp', 'vol', 'volcrs5', 'denlp', 'volpr', 'prex', 'mc_ha'], ['', c.ocol, 0, 0, 0, '', 0, 0, 0, 0, 0, '', 0, 0, 0], ['', c.titlu, 0, 0, 0, '', 0, 0, 0, 0, 0, '', 0, 0, 0]];
    ordSupUA(c.uas.filter((u) => u.els.some((e) => N(e.vextc) > 0))).forEach(([sup, uas]) => {
      const t = bloc140(c, out, sup, uas, {
        vex: (e) => N(e.vextc), lab: (u, i) => [i ? '' : eti(u), 0, 0, 0],
        cols: (e, i, sf, v0, c0, x, den) => (e ? [e.elm0, N(e.prp), N(e.vrt), N(e.cp), v0, v0 + 5 * c0, den, x, 0, 0] : ['', 0, 0, 0, 0, 0, den, 0, 0, 0]),
        sum: (u, sup_, sp, sv, sc, s5, sx) => [sup_, String(tipFunctional(u)), N(u.spr), N(u.cns), N(u.dst), '', 0, N(u.ta), N(u.clp), sv, s5, '', sx, s5 ? rnd(sx * 100 / s5) : 0, 0],
        txt: (t_) => [t_, 0, 0, 0, '', 0, 0, 0, 0, 0, '', 0, 0, 0], sem: semintis });
      out.push([sup, 'Total', r2(t.spf), 0, 0, '', 0, 0, 0, t.vol, t.v5, '', t.vex, 0, t.spf ? rnd(t.vex / t.spf) : 0]);
    });
    return out;
  };
  L['140_1'] = (c) => {
    const out = [['elm', 'spr', 'vol', 'vol5', 'proc', 'vex'], [c.ocol, 0, 0, 0, 0, 0], [c.titlu, 0, 0, 0, 0, 0]];
    const els = c.els.filter((e) => e.ua.els.some((x) => N(x.vextc) > 0)); const m = {};
    els.forEach((e) => { const a = m[e.elm0] = m[e.elm0] || [0, 0, 0, 0]; const spr = N(e.ua.spr); a[0] += N(e.spf); a[1] += rnd(N(e.vol) * spr); a[2] += rnd(N(e.vol) * spr) + 5 * rnd(crsE(e) * spr); a[3] += N(e.vextc); });
    const ks = Object.keys(m).sort((x, y) => m[y][0] - m[x][0]); const t = [0, 0, 0, 0];
    ks.forEach((k) => { const a = m[k]; out.push([k, r2(a[0]), a[1], a[2], a[1] ? rnd(a[3] * 100 / a[2]) : 0, a[3]]); a.forEach((v, i) => { t[i] += v; }); });
    out.push(['TOTAL', r2(t[0]), t[1], t[2], t[2] ? rnd(t[3] * 100 / t[2]) : 0, t[3]]);
    return out;
  };
  L['110codru'] = (c) => {
    const out = [['sup', 'etapa', 'ua', 'cns', 'dst', 'elm', 'spf', 'vrt', 'clp', 'prarb', 'vol', 'crs5', 'volcrs5', 'denlp', 'volpr', 'prex', 'mc_ha'],
      ['', '', c.ocol, 0, 0, '', 0, 0, 0, 0, 0, 0, 0, '', 0, 0, 0], ['', '', c.titlu, 0, 0, '', 0, 0, 0, 0, 0, 0, 0, '', 0, 0, 0]];
    const uas = c.uas.filter((u) => u.sup === 'A' && u.els.some((e) => N(e.vexpr) > 0)); if (!uas.length) return out;
    const RS = { 7: 'mixt' };
    const t = bloc140(c, out, 'A', uas, {
      dec: true, vex: (e) => N(e.vexpr), lab: (u, i) => ['', i ? '' : eti(u) + (N(u.dec1) ? ' %' : ''), 0, 0],
      cols: (e, i, sf, v0, c0, x, den) => (e ? [e.elm0, sf, N(e.vrt), N(e.cp), N(e.cal), v0, 5 * c0, v0 + 5 * c0, den, x, 0, 0] : ['', 0, 0, 0, 0, 0, 0, 0, den, 0, 0, 0]),
      sum: (u, sup_, sp, sv, sc, s5, sx) => { const pr = u.els.reduce((a, e) => a + N(e.cal) * N(e.spf), 0) / (u.els.reduce((a, e) => a + N(e.spf), 0) || 1);
        return [sup_, '', String(tipFunctional(u)), N(u.cns), N(u.dst), '', r2(sp), N(u.ta), N(u.clp), rnd(pr), sv, sc, s5, '', sx, s5 ? rnd(sx * 100 / s5) : 0, 0]; },
      txt: (t_) => ['', t_, 0, 0, '', 0, 0, 0, 0, 0, 0, 0, '', 0, 0, 0],
      sem: semintis });
    out.push(['A', 'T', 'Total', 0, 0, '', r2(t.spf), 0, 0, 0, t.vol, 0, t.v5, '', t.vex, 0, t.spf ? rnd(t.vex / t.spf) : 0]);
    return out;
  };
  // 120: posibilitatea de produse principale pe specii, tratamente si grupe functionale
  const TRAT = [['Taieri rase', /^R/], ['Taieri succesive', /^S/], ['Taieri progresive', /^P/], ['Taieri gradinarite', /^[GJ]/], ['Taieri in crang', /^[CZ]/], ['Taieri de transformare', /^T[5G]/]];
  L['120'] = (c) => {
    const out = [['nivel', 'spec', 'spf', 'prspf', 'vol', 'cr5', 'v5cr', 'prvol', 'posspf', 'posvol', 'prpos'], ['', c.ocol, 0, 0, 0, 0, 0, 0, 0, 0, 0], ['', c.titlu, 0, 0, 0, 0, 0, 0, 0, 0, 0]];
    const els = c.els.filter((e) => N(e.vexpr) > 0); if (!els.length) return out;
    const val = (d) => { let a = [0, 0, 0, 0]; d.forEach((e) => { const dd = N(e.ua.dec1) || 10, spr = N(e.ua.spr); a[0] += N(e.spf) * dd / 10; a[1] += rnd(N(e.vol) * dd / 10 * spr); a[2] += 5 * rnd(crsE(e) * dd / 10 * spr); a[3] += N(e.vexpr); }); return a; };
    const rows = (gr, lab) => { const v = gr.map(([, d]) => val(d)), t = v.reduce((a, x) => a.map((y, i) => y + x[i]), [0, 0, 0, 0]);
      const ps = procente(v.map((x) => x[0]), t[0]), pv = procente(v.map((x) => x[1] + x[2]), t[1] + t[2]), pp = procente(v.map((x) => x[3]), t[3]);
      return gr.map(([k], i) => ['', lab(k), r2(v[i][0]), ps[i], v[i][1], v[i][2], v[i][1] + v[i][2], pv[i], r2(v[i][0]), v[i][3], pp[i]]); };
    const tot = (lab, d) => { const a = val(d); return ['', lab, r2(a[0]), 100, a[1], a[2], a[1] + a[2], 100, r2(a[0]), a[3], 100]; };
    const z = (a, b) => [a, b, 0, 0, 0, 0, 0, 0, 0, 0, 0];
    const sectiune = (niv, d) => {
      out.push(z('', '')); out.push(z(niv, 'A. Specii'));
      rows(grupe(d, (e) => e.elm), (k) => k).forEach((r) => out.push(r));
      out.push(z('', 'B. Tratamente'));
      TRAT.forEach(([nume, re]) => { const dt = d.filter((e) => re.test(T(e.ua.lp1).toUpperCase())); if (!dt.length) return; out.push(z('', nume)); rows(grupe(dt, (e) => e.elm), (k) => k).forEach((r) => out.push(r)); out.push(tot('Total', dt)); });
      out.push(z('', 'C. Gr. functionale')); rows(grupe(d, (e) => N(e.ua.gf)), (k) => 'Gr.  ' + k).forEach((r) => out.push(r)); out.push(tot('TOTAL', d));
    };
    sectiune('UP', els); sectiune('CODRU', els); c.sups.forEach((sup) => { const d = els.filter((e) => e.ua.sup === sup); if (d.length) sectiune(sup, d); });
    return out;
  };
  // 130_1 / 130_2: rarituri (48), curatiri (47), degajari (40-42), igiena
  const areLP = (u, re) => lpUA(u).some((x) => re.test(x));
  const RE_RA = /^48$/, RE_CU = /^47$/, RE_DG = /^4[012]$/, RE_IG = /^(46|[PRSJZ]0)$/;
  L['130_2'] = (c) => {
    const out = [['elm', 'rspr', 'rvol', 'cspr', 'cvol', 'dsprp', 'ispr', 'ivol', 'tvol'], [c.ocol, 0, 0, 0, 0, 0, 0, 0, 0], [c.titlu, 0, 0, 0, 0, 0, 0, 0, 0]];
    const bloc = (pre, preSp, uas, els) => {
      const r = uas.filter((u) => areLP(u, RE_RA)), cu = uas.filter((u) => areLP(u, RE_CU)), ig = uas.filter((u) => areLP(u, RE_IG));
      const dg = uas.filter((u) => areLP(u, RE_DG));
      const s = (f) => els.reduce((a, e) => a + N(e[f]), 0); const rv = s('vexra'), cv = s('vexcu'), iv = s('vexig');
      out.push([pre + 'Posibilitate decenala', r2(sumSpr(r)), rv, r2(sumSpr(cu)), cv, r2(sumSpr(dg)), r2(sumSpr(ig)), iv, rv + cv + iv]);
      [...new Set(els.map((e) => e.elm))].sort().forEach((k) => { const d = els.filter((e) => e.elm === k); const t = (f) => d.reduce((a, e) => a + N(e[f]), 0);
        out.push([preSp + k, 0, t('vexra'), 0, t('vexcu'), 0, 0, t('vexig'), 0]); });
      out.push([pre + 'Posibilitate anuala', r2(sumSpr(r) / 10), rnd(rv / 10), r2(sumSpr(cu) / 10), rnd(cv / 10), r2(sumSpr(dg) / 10), r2(sumSpr(ig)), rnd(iv / 10), rnd((rv + cv + iv) / 10)]);
    };
    bloc('  ', '      ', c.uas, c.els);
    c.sups.forEach((sup) => bloc(sup + ' ', sup + '     ', c.uas.filter((u) => u.sup === sup), c.els.filter((e) => e.ua.sup === sup)));
    return out;
  };
  L['130_1'] = (c) => {
    const cols = ['drm', 'rua', 'rspr', 'rvrt', 'rcns', 'rvol', 'rcrs', 'rin', 'rsprp', 'rvex', 'cua', 'cspr', 'cvrt', 'ccns', 'cvol', 'cin', 'csprp', 'cvex', 'dua', 'dsprp', 'dvrt', 'ispr', 'ivex', 'tvex'];
    const out = [cols, [c.ocol, '', 0, 0, 0, 0, 0, 0, 0, 0, '', 0, 0, 0, 0, 0, 0, 0, '', 0, 0, 0, 0, 0], [c.titlu, '', 0, 0, 0, 0, 0, 0, 0, 0, '', 0, 0, 0, 0, 0, 0, 0, '', 0, 0, 0, 0, 0]];
    const vol = (u) => u.els.reduce((a, e) => a + rnd(N(e.vol) * N(u.spr)), 0), crs = (u) => u.els.reduce((a, e) => a + rnd(crsE(e) * N(u.spr)), 0);
    const sx = (u, f) => u.els.reduce((a, e) => a + N(e[f]), 0);
    const cel = (u, f) => (u ? [eti(u), N(u.spr), N(u.ta), N(u.cns), vol(u), crs(u), 1, N(u.spr), sx(u, f)] : ['', 0, 0, 0, 0, 0, 0, 0, 0]);
    const totR = (l, f) => { const s_ = sumSpr(l); return ['', r2(s_), s_ ? rnd(l.reduce((a, u) => a + N(u.ta) * N(u.spr), 0) / s_) : 0, s_ ? rnd(l.reduce((a, u) => a + N(u.cns) * N(u.spr), 0) / s_, 1) : 0,
      l.reduce((a, u) => a + vol(u), 0), 0, 0, r2(s_), l.reduce((a, u) => a + sx(u, f), 0)]; };
    const bloc = (lab, uas) => {
      const r = sortUA(uas.filter((u) => areLP(u, RE_RA))), cu = sortUA(uas.filter((u) => areLP(u, RE_CU)));
      const dg = sortUA(uas.filter((u) => areLP(u, RE_DG)));
      const ig = uas.filter((u) => areLP(u, RE_IG)), iv = uas.reduce((a, u) => a + sx(u, 'vexig'), 0), n = Math.max(r.length, cu.length, dg.length, 1);
      return { r, cu, dg, ig, iv, n };
    };
    const sprDg = (u) => { let d = 0; [1, 2, 3].forEach((i) => { if (RE_DG.test(T(u['lp' + i]).toUpperCase())) d += N(u['dec' + i]) || 10; }); return r2(N(u.spr) * d * (N(c.perioada) || 1) / 10); };
    const totD = (l) => { const s_ = l.reduce((a, u) => a + sprDg(u), 0); return [r2(s_), s_ ? rnd(l.reduce((a, u) => a + N(u.ta) * sprDg(u), 0) / s_) : 0]; };
    const tot = (lab, uas) => { const b = bloc(lab, uas); const tr = totR(b.r, 'vexra'), tc = totR(b.cu, 'vexcu');
      return [lab, ...tr, ...tc.slice(0, 5), tc[6], tc[7], tc[8], '', ...totD(b.dg), r2(sumSpr(b.ig)), b.iv, tr[8] + tc[8] + b.iv]; };
    // grupa 1 = drumuri din categoriile DP, DE, CF, FE; grupa 2 = restul; in grupa: categoria (primele 2 litere) si drumul
    const grupaDrm = (u) => (['DP', 'DE', 'CF', 'FE'].includes(T(u.drm).slice(0, 2).toUpperCase()) ? 1 : 2);
    grupe(c.uas, grupaDrm).forEach(([, ug]) => {
      grupe(ug, (u) => T(u.drm).slice(0, 2)).forEach(([, uc]) => {
        grupe(uc, (u) => T(u.drm)).forEach(([d, ud]) => {
          const b = bloc(d, ud);
          for (let i = 0; i < b.n; i++) { const rr = cel(b.r[i], 'vexra'), cc = cel(b.cu[i], 'vexcu'); const iv = i === 0 ? b.iv : 0;
            const g = b.dg[i];
            out.push([i ? '' : d, ...rr, ...cc.slice(0, 2), cc[2], cc[3], cc[4], cc[6], cc[7], cc[8], g ? eti(g) : '', g ? sprDg(g) : 0, g ? N(g.ta) : 0, i ? 0 : r2(sumSpr(b.ig)), iv, rr[8] + cc[8] + iv]); }
          out.push(tot('Total drum', ud));
        });
        out.push(tot('Total cat. drum', uc));
      });
      out.push(tot('Total grupa', ug));
    });
    out.push(tot('Total general', c.uas));
    return out;
  };
  // 150_1 / 150_2: accesibilitate si volume de extras pe drumuri / clase de distanta
  const COLS150 = ['sprt', 'acmed', 'sprp', 'spre', 'vole', 'sprpre', 'sprne', 'vol1', 'vol2', 'vol3', 'vol4', 'vol5', 'volpr', 'voltc', 'volra', 'volcu', 'volsec', 'volig', 'volt'];
  function linie150(uas) {
    const s_ = sumSpr(uas), A = uas.filter((u) => u.sup === 'A' && ePadure(u)), ex = A.filter((u) => u.clexp <= 2), pre = A.filter((u) => u.clexp >= 3 && u.clexp <= 4);
    const els = []; uas.forEach((u) => u.els.forEach((e) => els.push(e))); const sx = (f, flt) => els.filter(flt || (() => true)).reduce((a, e) => a + N(e[f]), 0);
    const vol = (l) => l.reduce((a, u) => a + u.els.reduce((b, e) => b + rnd(N(e.vol) * N(u.spr)), 0), 0);
    const tr = (re) => sx('vexpr', (e) => re.test(T(e.ua.lp1).toUpperCase()));
    const pr = sx('vexpr'), tc = sx('vextc'), ra = sx('vexra'), cu = sx('vexcu'), ig = sx('vexig');
    return [r2(s_), s_ ? rnd(uas.reduce((a, u) => a + N(u.dst) * N(u.spr), 0) / s_ / 10, 2) : 0, r2(sumSpr(A)), r2(sumSpr(ex)), vol(ex), r2(sumSpr(pre)), r2(sumSpr(A) - sumSpr(ex) - sumSpr(pre)),
      tr(/^R/), tr(/^S/), tr(/^P/), tr(/^[GJ]/), tr(/^[CZT]/), pr, tc, ra, cu, ra + cu, ig, pr + tc + ra + cu + ig];
  }
  L['150_1'] = (c) => {
    const out = [['drm', ...COLS150], [c.ocol, ...COLS150.map(() => 0)], [c.titlu, ...COLS150.map(() => 0)]];
    grupe(c.uas, (u) => T(u.drm).slice(0, 2)).forEach(([cat, uc]) => { grupe(uc, (u) => T(u.drm)).forEach(([d, ud]) => out.push([d, ...linie150(ud)])); out.push(['T.' + cat, ...linie150(uc)]); });
    out.push(['TOTAL', ...linie150(c.uas)]); return out;
  };
  const CL150 = [['0.1 - 0.3', 3], ['0.4 - 0.6', 6], ['0.7 - 0.9', 9], ['1.0 - 1.2', 12], ['1.3 - 1.6', 16], ['    > 1.6', 1e9]];
  L['150_2'] = (c) => {
    const out = [['acc', ...COLS150], [c.ocol, ...COLS150.map(() => 0)], [c.titlu, ...COLS150.map(() => 0)]];
    CL150.forEach(([lab, mx], i) => { const lo = i ? CL150[i - 1][1] : -1; const uc = c.uas.filter((u) => N(u.dst) > lo && N(u.dst) <= mx); if (uc.length) out.push([lab, ...linie150(uc)]); });
    out.push(['TOTAL', ...linie150(c.uas)]); return out;
  };

  // ================= sinteze (L302, L303, L304, L304_1, L301) =================
  const grupSp = (k) => { const c_ = codSp(k); return c_ >= 1 && c_ <= 13 ? 'DR' : c_ === 14 ? 'FA' : c_ >= 15 && c_ <= 21 ? 'Qv' : MOI.has(k) ? 'DM' : 'DT'; };
  const ORD302 = ['Qv', 'DR', 'FA', 'DT', 'DM'];
  L['302'] = (c) => {
    const cols = ['sup', 'gr', 'tip', 'sprt', 'clv1', 'clv2', 'clv3', 'clv4', 'clv5', 'clv6', 'clv7', 'clp1', 'clp2', 'clp3', 'clp4', 'clp5'];
    const out = antet02(cols, c, 3);
    const val = (d) => { const v = new Array(13).fill(0); d.forEach((e) => { const s_ = N(e.spf); v[0] += s_; v[e.ua.cv] += s_; v[7 + Math.min(Math.max(Math.round(N(e.cp)), 1), 5)] += s_; }); return v.map(r2); };
    const bloc = (sup, gr, els) => { let first = true;
      ORD302.forEach((g) => { const d = els.filter((e) => grupSp(e.elm0) === g); if (!d.length) return; out.push([first ? sup : '', first ? gr : '', g, ...val(d)]); first = false; });
      out.push(['', '', 'Total', ...val(els)]); };
    const ROM = { 1: 'I', 2: 'II' };
    const sec = (lab, els) => { const gs = grupe(els, (e) => N(e.ua.gf)); gs.forEach(([g, d]) => bloc(lab, ROM[g] || String(g), d)); if (gs.length > 1) bloc(lab, 'I+II', els); };
    const pad_ = c.els.filter((e) => areSpf(e) && ePadure(e.ua));
    c.sups.forEach((sup) => sec(sup, pad_.filter((e) => e.ua.sup === sup))); sec('Total', pad_);
    return out;
  };
  L['303'] = (c) => {
    const out = [['cls', 'tip', 'densol', 'sol', 'succ', 'spr', 'proc'], [c.ocol, '', '', '', '', 0, 0], [c.titlu, '', '', '', '', 0, 0]];
    const uas = c.uas.filter((u) => T(u.sol)); const tot = sumSpr(uas);
    const sts = grupe(uas, (u) => T(u.sol)); const pc = procente(sts.map(([, l]) => sumSpr(l)), tot); const P = {}; sts.forEach(([k], i) => { P[k] = pc[i]; });
    grupe(uas, (u) => T(u.sol).charAt(0)).forEach(([cl, uc]) => {
      grupe(uc, (u) => T(u.sol).slice(0, 2)).forEach(([tp, ut]) => {
        grupe(ut, (u) => T(u.sol)).forEach(([k, us]) => out.push(['', '', (NOM['6'][k] || [''])[0], k, '', r2(sumSpr(us)), P[k]]));
        out.push(['', (NOM['6'][tp + '00'] || [''])[0], 'TOTAL', '', '', r2(sumSpr(ut)), grupe(ut, (u) => T(u.sol)).reduce((a, [k]) => a + P[k], 0)]);
      });
      out.push([(NOM['6'][cl + '000'] || [''])[0], 'TOTAL', '', '', '', r2(sumSpr(uc)), grupe(uc, (u) => T(u.sol)).reduce((a, [k]) => a + P[k], 0)]);
    });
    out.push(['TOTAL', '', '', '', '', r2(tot), tot ? 100 : 0]);
    return out;
  };
  function indicatori(els, sp) {                    // pentru fiecare specie din sp (+ total): [compozitie, clasa, consistenta, varsta, crestere, vol/ha, fond]
    const m = {}; els.forEach((e) => { if (areSpf(e)) add02(m[e.elm] = m[e.elm] || acc02(), e); });
    const tot = agg(els.filter(areSpf)); const pr = procente(sp.map((k) => (m[k] ? m[k].sprt : 0)), tot.sprt);
    const lin = (a, p) => (a && a.sprt ? [p, rnd(a.clp / a.sprt, 1), rnd(a.cnst / a.sprt, 2), rnd(a.vrt / a.sprt), rnd(a.crs / a.sprt, 1), rnd(a.vol / a.sprt), a.vol] : [p, 0, 0, 0, 0, 0, 0]);
    return { sp: sp.map((k, i) => lin(m[k], pr[i])), tot: lin(tot, tot.sprt ? 100 : 0), m, a: tot };
  }
  const F304 = [['Compozitia(%)', 0], ['Clasa de productie', 1], ['Consistenta', 2], ['Varsta medie (ani)', 0], ['Cresterea curenta (mc/an/ha)', 1], ['Volum mediu (mc/ha)', 0], ['Fond lemnos (mc)', 0]];
  function lista304(c, els) {
    const out = [['spec', 'val1', 'val2', 'val3', 'val4', 'val5', 'val6', 'val7', 'val8', 'val9', 'val10', 'valtot'], [c.ocol, ...new Array(11).fill('')], [c.titlu, ...new Array(11).fill('')]];
    const sp = c.ordUP.slice(0, 10); const r = indicatori(els, sp);
    out.push(['Specificari', ...sp, ...new Array(10 - sp.length).fill(''), 'UP']);
    F304.forEach(([nm, d], j) => { const f = (v) => STR(v, 11, d); out.push([nm, ...sp.map((k, i) => f(r.sp[i][j])), ...new Array(10 - sp.length).fill(f(0)), f(r.tot[j])]); });
    return out;
  }
  L['304'] = (c) => lista304(c, c.els);
  L['304_1'] = (c) => lista304(c, c.els.filter((e) => e.ua.sup === 'A'));

  // 301: fisa sinteza pe UP si pe subunitati
  L['301'] = (c) => {
    const E15 = () => new Array(15).fill(''); const out = [['sup', 'secv', 'den1', 'den2', 'valtot', 'val1', 'val2', 'val3', 'val4', 'val5', 'val6', 'val7', 'val8', 'val9', 'val10']];
    const row = (sup, secv, d1, d2, vals) => { const r = [sup, secv, d1, d2, ...vals]; while (r.length < 15) r.push(''); return r; };
    out.push(row('', 0, c.ocol, '', [])); out.push(row('', 0, c.titlu, '', [])); out.push(row('', 0, '', '', [])); out.push(row('', 0, '', '', []));
    const pad_ = c.els.filter((e) => areSpf(e) && ePadure(e.ua));
    const F = (d) => (v) => STR(v, 15, d);
    const serie = (els, sp, f) => { const m = {}; els.forEach((e) => { (m[e.elm] = m[e.elm] || []).push(e); }); return [f(els), ...sp.map((k) => (m[k] ? f(m[k]) : 0)), ...new Array(10 - sp.length).fill(0)]; };
    const sSpf = (l) => l.reduce((a, e) => a + N(e.spf), 0);
    const anual = (f) => (l) => rnd(l.reduce((a, e) => a + N(e[f]), 0) / 10);
    function bloc(sup, els, sp, hdr, regl) {
      const A1 = els.filter((e) => e.ua.sup === 'A'), up = !sup;
      const ar = (l) => r2(sSpf(l));
      out.push(row(sup, 1, 'Paduri pentru', 'Grupa', serie([], sp, () => 0).map(F(2))));
      out.push(row(sup, 1, regl ? 'care se' : 'care nu se', 'I', serie((up ? A1 : els).filter((e) => N(e.ua.gf) === 1), sp, ar).map(F(2))));
      out.push(row(sup, 0, 'reglementeaza', 'Grupa', serie([], sp, () => 0).map(F(2))));
      out.push(row(sup, 0, 'recoltarea de', 'II', serie((up ? A1 : els).filter((e) => N(e.ua.gf) === 2), sp, ar).map(F(2))));
      out.push(row(sup, 0, 'produse principale', 'Total', serie([], sp, () => 0).map(F(2))));
      out.push(row(sup, 0, '(ha)', 'A1', serie(up ? A1 : regl ? els : [], sp, ar).map(F(2))));
      out.push(row(sup, 0, 'Total UP', 'A1+A2', serie([], sp, () => 0).map(F(2))));
      out.push(row(sup, 0, '(ha)', '', serie(els, sp, ar).map(F(2))));
      const ind = (l) => indicatori(l, sp); const ia = up ? ind(A1) : null, iu = ind(els);
      const lin = (r, j) => [r.tot[j], ...r.sp.map((x) => x[j]), ...new Array(10 - sp.length).fill(0)];
      const z = () => new Array(11).fill(0);
      [[2, 'Proportia', 'speciilor (%)', 0, 0], [3, 'Clasa de productie', 'medie', 1, 1], [4, 'Consistenta', '', 2, 2], [5, 'Varsta medie', '(ani)', 3, 0],
        [6, 'Fond lemnos', 'total (mc)', 6, 0], [7, 'Volum mediu', 'la hectar (mc/ha)', 5, 0], [8, 'Indici de crestere', 'curenta (mc/an/ha)', 4, 1]].forEach(([sv, d1, d2, j, d]) => {
        out.push(row(sup, sv, d1, 'A1', (ia ? lin(ia, j) : z()).map(F(d)))); out.push(row(sup, sv, d2, 'UP', lin(iu, j).map(F(d))));
      });
      let sv = 9;
      if (sup === 'A') {                              // cresterea indicatoare pe specii (doar la subunitatea A)
        const { r } = claseVarsta(c, 'A', 2); const ci = r.tab[1]; const m = {}; els.forEach((e) => { m[e.elm] = (m[e.elm] || 0) + N(e.spf); });
        const tot = Object.values(ci).reduce((a, b) => a + b, 0), st = sSpf(els);
        out.push(row(sup, sv, 'Indici de crestere', '', z().map(F(1))));
        out.push(row(sup, sv, 'indic.(mc/an/ha)', '', [st ? rnd(tot / st, 1) : 0, ...sp.map((k) => (m[k] ? rnd(rnd(ci[k] || 0) / m[k], 1) : 0)), ...new Array(10 - sp.length).fill(0)].map(F(1)))); sv++;
      }
      const anualSp = (f) => {                       // pe specii: rotunjite, diferenta pana la totalul rotunjit trece la valoarea maxima
        const m = {}; els.forEach((e) => { m[e.elm] = (m[e.elm] || 0) + f(e); }); const tot = Object.values(m).reduce((a, b) => a + b, 0) / 10;
        const ks = Object.keys(m), r = ks.map((k) => rnd(m[k] / 10)); const d = rnd(tot) - r.reduce((a, b) => a + b, 0);
        if (d && r.length) { let k = 0; r.forEach((x, i) => { if (x > r[k]) k = i; }); r[k] += d; }
        const o = {}; ks.forEach((k, i) => { o[k] = r[i]; }); return [rnd(tot), ...sp.map((k) => o[k] || 0), ...new Array(10 - sp.length).fill(0)];
      };
      const pr = anualSp((e) => N(e.vexpr)), sec = anualSp((e) => N(e.vexra) + N(e.vexcu)), ra = anualSp((e) => N(e.vexra)), tc = anualSp((e) => N(e.vextc));
      const tt = pr.map((x, i) => x + sec[i] + tc[i]);
      [['Posibilitatea anuala de', 'de prod.princ.(mc/an)', pr], ['Posibilitatea anuala de', 'de prod.sec.(mc/an)', sec], ['din care: rarituri', '', ra], ['Volum de recoltare', 'prin TC (mc/an)', tc], ['Total posibilitate', '(mc/an)', tt]]
        .forEach(([a, b, v]) => { out.push(row(sup, sv, a, '', z().map(F(0)))); out.push(row(sup, sv, b, '', v.map(F(0)))); sv++; });
      out.push(row(sup, 0, '', '', []));
      const st = sSpf(els), ip = st ? rnd(pr[0] / st, 1) : 0, is = st ? rnd(sec[0] / st, 1) : 0, ic = st ? rnd(tc[0] / st, 1) : 0;
      out.push(row(sup, sv, 'Indici de recoltare', '', ['', 'Principale', '', '', 'Secundare', '', '', 'Conservare', '', '', 'Total']));
      out.push(row(sup, 0, '(mc/an/ha)', '', ['', F(1)(ip), '', '', F(1)(is), '', '', F(1)(ic), '', '', F(1)(rnd(ip + is + ic, 1))]));
      out.push(row(sup, 0, '', '', []));
    }
    const hdr = (sp) => ['Total', ...sp, ...new Array(10 - sp.length).fill('')];
    const spUP = c.ordUP.slice(0, 10);
    out.push(row('', 0, '', '', hdr(spUP))); bloc('', pad_, spUP, null, true);
    // lucrari de ingrijire si recoltare
    const ua = c.uas, sx = (f) => c.els.reduce((a, e) => a + N(e[f]), 0);
    const dg = sumSpr(ua.filter((u) => areLP(u, RE_DG))), cu = sumSpr(ua.filter((u) => areLP(u, RE_CU))), ra = sumSpr(ua.filter((u) => areLP(u, RE_RA))), ig = sumSpr(ua.filter((u) => areLP(u, RE_IG)));
    const tcA = sumSpr(ua.filter((u) => u.els.some((e) => N(e.vextc) > 0)));
    const v = [dg, cu, sx('vexcu'), ra, sx('vexra'), ig, sx('vexig'), tcA, sx('vextc')];
    out.push(row('', 0, 'Lucrari de', 'Lucrarea', ['Degajari', '', 'Curatiri', '', 'Rarituri', 'Igiena', '', 'Taieri cons.', '', '', '']));
    out.push(row('', 0, 'ingrijire si', '', ['ha', 'ha', 'mc', 'ha', 'mc', 'ha', 'mc', 'ha', 'mc', '', '']));
    const fmt = (x, i) => ([0, 1, 3, 5, 7].includes(i) ? STR(x, 15, 2) : STR(x, 15));
    out.push(row('', 0, 'recoltare', 'Total', [...v.map(fmt), '', '']));
    out.push(row('', 0, '', 'Anual', [...v.map((x, i) => ([0, 1, 3, 5, 7].includes(i) ? x / 10 : rnd(x / 10))).map(fmt), '', '']));
    // sectiunile pe subunitati (antetul cu speciile e decalat cu o subunitate, ca in AS2007)
    let hdrPrec = spUP;
    c.sups.forEach((sup) => {
      const els = pad_.filter((e) => e.ua.sup === sup); const sp = (c.ordSup[sup] || []).slice(0, 10); const den = DEN_SUP[sup] || ['', ''];
      out.push(row(sup, 0, '', '', [])); out.push(row(sup, 0, den[0], den[1] && /,$/.test(den[0]) ? ' ' + den[1] : den[1], []));
      out.push(row(sup, 0, sup === 'A' ? 'Indicatorul (Ciclu:' + (N(c.cic[sup]) || 120) + ')' : 'Indicatorul', '', hdr(hdrPrec))); hdrPrec = sp;
      bloc(sup, els, sp, null, sup === 'A');
      const cv = [1, 2, 3, 4, 5, 6, 7].map((k) => els.filter((e) => e.ua.cv === k)); const st = sSpf(els);
      const vol = (l) => l.reduce((a, e) => a + rnd(N(e.vol) * N(e.ua.spr)), 0), vt = vol(els);
      out.push(row(sup, 0, 'Clasa de varsta', 'Total', ['     I', '      II', '      III', '      IV', '      V', '      VI', '      VII', '', '', '', '']));
      out.push(row(sup, 0, 'Suprafata-ha', STR(st, 15, 2), [...cv.map((l) => STR(sSpf(l), 15, 2)), '', '', '', '']));
      out.push(row(sup, 0, '    %', STR(st ? 100 : 0, 15), [...procente(cv.map(sSpf), st).map((x) => STR(x, 15)), '', '', '', '']));
      out.push(row(sup, 0, 'Volum - mc', STR(vt, 15), [...cv.map((l) => STR(vol(l), 15)), '', '', '', '']));
      out.push(row(sup, 0, '     %', STR(vt ? 100 : 0, 15), [...procente(cv.map(vol), vt).map((x) => STR(x, 15)), '', '', '', '']));
    });
    return out;
  };

  function lista(cod, ctx) { const f = L[cod]; return f ? f(ctx) : null; }
  return { init(as) { AS = as; return this; }, context, lista, get coduri() { return Object.keys(L); }, _: { procente, uaLabel, pad, padR, rnd } };
});
