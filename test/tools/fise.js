// Construieste fise in formatul telefonului ({data}) din os5004a/s.xls, pentru teste si comparatii.
const path = require('path'), XLSX = require('xlsx');
const DATE = path.join(__dirname, '..', 'date', '5004');
const rd = (f) => { const w = XLSX.readFile(path.join(DATE, f)); return XLSX.utils.sheet_to_json(w.Sheets[w.SheetNames[0]], { defval: '' }); };
const CAMPURI = ['adm','up','ua1','dec1','dec2','dec3','sup','ff','spr','fls','gf','fct1','fct2','fct3','rlf','cnf','exp','inc','alt1','alt2','sol','erz','flr','ts','inv','tp','crti','pol1','pol2','pol3','lit','drm','dst','str','cns','clp','ta','reg','te','ex','urg','prm','nin','nid','lx1','lx2','lp1','lp2','lp3','dc1','dc2','dc3','dc4','sba','so','mr','ds','vs','soc','rs'];
const EM = { elm: 'elm', mrg: 'mrg', prov: 'prov', prp: 'prp', spf: 'spf', vrt: 'vrt', ams: 'ams', elg: 'elg', vi: 'vit', tel: 'tel', cal: 'cal', px1: 'pex1', px2: 'pex2', px3: 'pex3', dm: 'dm', hm: 'hm', m: 'm', hsi: 'hsi', cp: 'cp', crs: 'crs' };
function fise(filtru) {
  const A = rd('os5004a.xls'), S = rd('os5004s.xls');
  const elsOf = (u) => S.filter((e) => +e.up === +u.up && +e.ua1 === +u.ua1 && String(e.ua2) === String(u.ua2));
  return A.filter(filtru).map((ua) => {
    const els = elsOf(ua), data = {};
    CAMPURI.forEach((k) => { data[k] = ua[k] === undefined ? '' : String(ua[k]); });
    data.ua2 = String(ua.ua2).trim();
    els.slice().sort((a, b) => b.prp - a.prp).forEach((e, i) => { data['csp' + (i + 1)] = e.elm; data['cpr' + (i + 1)] = String(e.prp); });
    els.forEach((e, i) => Object.entries(EM).forEach(([k, src]) => { data['e-' + k + (i + 1)] = e[src] === undefined ? '' : String(e[src]); }));
    return { data, nElem: els.length };
  });
}
module.exports = { fise };
