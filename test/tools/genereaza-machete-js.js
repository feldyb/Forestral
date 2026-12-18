// Regenerează as2007_machete.js din as2007_machete.json (copia încărcată de aplicații ca <script>, merge și de pe disc).
// Rulare: node test/tools/genereaza-machete-js.js
const fs = require('fs'), path = require('path');
const R = path.join(__dirname, '..', '..');
const d = JSON.parse(fs.readFileSync(path.join(R, 'as2007_machete.json'), 'utf8'));
fs.writeFileSync(path.join(R, 'as2007_machete.js'), '/* generat din as2007_machete.json de test/tools/genereaza-machete-js.js - nu edita */\nwindow.AS2007_MACHETE = ' + JSON.stringify(d) + ';\n');
