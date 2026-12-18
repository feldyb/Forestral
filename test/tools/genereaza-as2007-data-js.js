// Regenerează as2007_data.js din as2007_data.json (copia folosită când pagina e deschisă direct de pe disc, file://).
// Rulare: node test/tools/genereaza-as2007-data-js.js
const fs = require('fs'), path = require('path');
const R = path.join(__dirname, '..', '..');
const d = JSON.parse(fs.readFileSync(path.join(R, 'as2007_data.json'), 'utf8'));
fs.writeFileSync(path.join(R, 'as2007_data.js'), '/* generat din as2007_data.json de test/tools/genereaza-as2007-data-js.js - nu edita */\nwindow.AS2007_DATA = ' + JSON.stringify(d) + ';\n');
