// Pregătește folderul web/ al aplicației Windows: fișierele Birou din rădăcina proiectului
// + bibliotecile (xlsx, jsPDF) locale în loc de CDN, ca să meargă fără internet.
// Rulare: node pregateste.js  (din folderul desktop)
const fs = require('fs'), path = require('path');
const R = path.join(__dirname, '..'), W = path.join(__dirname, 'web');
const FISIERE = ['birou.html', 'birou.css', 'birou.js', 'index.html', 'manifest.json', 'icon-192.png', 'icon-512.png',
  'as2007.js', 'as2007-forestral.js', 'as2007_data.json', 'as2007_data.js', 'as2007-liste.js', 'forestral-liste.js', 'forestral-as.js',
  'as2007-pdf.js', 'as2007-pdf-liste.js', 'as2007_machete.js', 'forestral-dbf.js', 'forestral-import.js', 'forestral-db.js',
  'forestral-validare.js', 'forestral-culegere.js'];
const VENDOR = {   // adresa CDN din pagini -> fișierul din node_modules (rădăcina proiectului)
  'https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js': 'xlsx/dist/xlsx.full.min.js',
  'https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js': 'jspdf/dist/jspdf.umd.min.js',
  'https://cdnjs.cloudflare.com/ajax/libs/jspdf-autotable/3.5.31/jspdf.plugin.autotable.min.js': 'jspdf-autotable/dist/jspdf.plugin.autotable.min.js'
};
fs.rmSync(W, { recursive: true, force: true }); fs.mkdirSync(path.join(W, 'vendor'), { recursive: true });
FISIERE.forEach((f) => fs.copyFileSync(path.join(R, f), path.join(W, f)));
Object.values(VENDOR).forEach((v) => {
  const s = path.join(R, 'node_modules', v);
  if (!fs.existsSync(s)) throw new Error('Lipsește ' + s + ' — rulează „npm install” în rădăcina proiectului');
  fs.copyFileSync(s, path.join(W, 'vendor', path.basename(v)));
});
['birou.html', 'index.html'].forEach((h) => {
  let t = fs.readFileSync(path.join(W, h), 'utf8');
  Object.entries(VENDOR).forEach(([url, v]) => { t = t.split(url).join('vendor/' + path.basename(v)); });
  const rest = t.match(/https:\/\/cdnjs[^"']+/g); if (rest) throw new Error(h + ': adrese CDN fără copie locală: ' + rest.join(', '));
  fs.writeFileSync(path.join(W, h), t);
});
console.log('web/ pregătit:', FISIERE.length, 'fișiere +', Object.keys(VENDOR).length, 'biblioteci locale');
