// Incarcare comuna a modulelor si a datelor de test (ocolul 5004 din test/date, ignorat de git).
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..');
const AS = require(path.join(ROOT, 'as2007.js')); AS.init(require(path.join(ROOT, 'as2007_data.json')));
const DATE = path.join(ROOT, 'test/date/5004');
const areDate = () => fs.existsSync(path.join(DATE, 'os5004a.xls'));
const fis = (f) => path.join(DATE, f);
module.exports = { ROOT, AS, DATE, areDate, fis, req: (m) => require(path.join(ROOT, m)) };
