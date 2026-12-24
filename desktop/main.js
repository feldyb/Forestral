// Forestral Birou — aplicația Windows (Electron): deschide birou.html din web/, fără browser și fără internet.
const { app, BrowserWindow, Menu, shell, dialog } = require('electron');
const path = require('path');

if (!app.requestSingleInstanceLock()) app.quit();   // o singură fereastră: a doua pornire o aduce în față

let fer = null;
function porneste() {
  fer = new BrowserWindow({
    width: 1400, height: 900, minWidth: 1000, minHeight: 650, show: false,
    title: 'Forestral Birou', icon: path.join(__dirname, 'web', 'icon-512.png'), backgroundColor: '#ffffff',
    webPreferences: { contextIsolation: true, nodeIntegration: false, sandbox: true, spellcheck: false }
  });
  fer.loadFile(path.join(__dirname, 'web', 'birou.html'));
  fer.once('ready-to-show', () => { fer.maximize(); fer.show(); });
  // linkurile externe (http/https) se deschid în browserul obișnuit
  fer.webContents.setWindowOpenHandler(({ url }) => { if (/^https?:/.test(url)) shell.openExternal(url); return { action: 'deny' }; });
  // ocolul are modificări fără copie în fișier (birou.js, beforeunload): Windows întreabă înainte de închidere
  fer.webContents.on('will-prevent-unload', (e) => {
    const r = process.env.FORESTRAL_TEST_INCHIDE === 'da' ? 0 : dialog.showMessageBoxSync(fer, { type: 'warning', buttons: ['Închide oricum', 'Rămân'], defaultId: 1, cancelId: 1,
      title: 'Forestral Birou', message: 'Ocolul are modificări fără copie în fișier.', detail: 'Datele rămân salvate pe acest calculator, dar nu ai o copie .json. Închizi oricum?' });
    if (r === 0) e.preventDefault();   // preventDefault aici = lasă fereastra să se închidă
  });
  // PDF / Excel / copii: Windows întreabă unde se salvează („Salvare ca”)
  fer.webContents.session.on('will-download', (e, item) => {
    const p = process.env.FORESTRAL_TEST_SALVARE ? path.join(process.env.FORESTRAL_TEST_SALVARE, item.getFilename())   // doar testele automate
      : dialog.showSaveDialogSync(fer, { defaultPath: path.join(app.getPath('documents'), item.getFilename()) });
    if (p) item.setSavePath(p); else item.cancel();
  });
}

const meniu = [
  { label: 'Fișier', submenu: [{ role: 'reload', label: 'Reîncarcă' }, { type: 'separator' }, { role: 'quit', label: 'Ieșire' }] },
  { label: 'Editare', submenu: [{ role: 'undo', label: 'Anulează' }, { role: 'redo', label: 'Refă' }, { type: 'separator' },
    { role: 'cut', label: 'Taie' }, { role: 'copy', label: 'Copiază' }, { role: 'paste', label: 'Lipește' }, { role: 'selectAll', label: 'Selectează tot' }] },
  { label: 'Vizualizare', submenu: [{ role: 'zoomIn', label: 'Mărește' }, { role: 'zoomOut', label: 'Micșorează' }, { role: 'resetZoom', label: 'Mărime normală' },
    { type: 'separator' }, { role: 'togglefullscreen', label: 'Ecran complet' }, { role: 'toggleDevTools', label: 'Instrumente dezvoltator' }] },
  { label: 'Ajutor', submenu: [{ label: 'Despre Forestral Birou', click: () => dialog.showMessageBox(fer, { title: 'Forestral Birou', message: 'Forestral Birou ' + app.getVersion(), detail: 'Datele se păstrează pe acest calculator, în ' + app.getPath('userData') }) },
    { label: 'Proiectul pe GitHub', click: () => shell.openExternal('https://github.com/feldyb/Forestral') }] }
];

app.whenReady().then(() => { Menu.setApplicationMenu(Menu.buildFromTemplate(meniu)); porneste(); });
app.on('second-instance', () => { if (fer) { if (fer.isMinimized()) fer.restore(); fer.focus(); } });
app.on('window-all-closed', () => app.quit());
