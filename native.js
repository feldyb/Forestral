/* Forestral — adaptare pentru aplicatia Android (Capacitor).
 * In browser nu face nimic. In APK, WebView-ul nu stie sa "descarce" fisiere,
 * asa ca XLS/PDF/HTML generate se scriu in Documents/Forestral si se deschide meniul de partajare. */
(function () {
  const C = window.Capacitor;
  if (!C || !C.isNativePlatform || !C.isNativePlatform()) return;
  const P = C.Plugins || {};
  const toast = (m) => { try { (window.showToast || console.log)(m); } catch (e) { console.log(m); } };

  function blobLaBase64(blob) {
    return new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(String(r.result).split(',')[1] || ''); r.onerror = rej; r.readAsDataURL(blob); });
  }

  async function salveaza(nume, b64) {
    const FS = P.Filesystem, SH = P.Share;
    if (!FS) { toast('Plugin Filesystem lipsa'); return; }
    let salvat = '';
    try { await FS.writeFile({ path: 'Forestral/' + nume, data: b64, directory: 'DOCUMENTS', recursive: true }); salvat = 'Documents/Forestral/' + nume; } catch (e) { /* fara acces la Documents */ }
    try {
      const r = await FS.writeFile({ path: nume, data: b64, directory: 'CACHE' });
      if (SH) await SH.share({ title: nume, files: [r.uri], dialogTitle: 'Trimite / salvează ' + nume });
    } catch (e) { if (!/cancel/i.test(String(e && e.message))) console.warn(e); }
    if (salvat) toast('✓ Salvat în ' + salvat);
  }
  window.ForestralNative = { salveaza };

  // URL-urile blob create de aplicatie (ca sa le putem citi si dupa revokeObjectURL)
  const bloburi = new Map(); const create = URL.createObjectURL.bind(URL);
  URL.createObjectURL = function (o) { const u = create(o); if (o instanceof Blob) { bloburi.set(u, o); setTimeout(() => bloburi.delete(u), 60000); } return u; };
  const click = HTMLAnchorElement.prototype.click;
  HTMLAnchorElement.prototype.click = function () {
    const b = this.download && bloburi.get(this.href);
    if (b) { const nume = this.download; blobLaBase64(b).then((x) => salveaza(nume, x)); return; }
    return click.call(this);
  };

  // SheetJS
  if (window.XLSX && XLSX.writeFile) {
    XLSX.writeFile = function (wb, nume, opt) {
      const o = Object.assign({}, opt || {}); const ext = String(nume).split('.').pop().toLowerCase();
      if (!o.bookType) o.bookType = ext === 'xls' ? 'biff8' : ext === 'csv' ? 'csv' : 'xlsx';
      o.type = 'base64'; salveaza(nume, XLSX.write(wb, o));
    };
  }
  // jsPDF
  const J = window.jspdf && window.jspdf.jsPDF;
  if (J && J.API) {
    J.API.save = function (nume) { salveaza(nume || 'document.pdf', String(this.output('datauristring')).split(',')[1]); return this; };
  }
})();
