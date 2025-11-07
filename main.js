const { app, BrowserWindow, ipcMain } = require('electron');
const path = require('path');

let mainWindow;

function createMainWindow() {
    mainWindow = new BrowserWindow({
        width: 1000,
        height: 700,
        webPreferences: {
            nodeIntegration: true,
            contextIsolation: false
        }
    });

    mainWindow.loadFile('renderer/dashboard.html');
    mainWindow.webContents.openDevTools(); //debugging
}

// ===== Navigation =====
ipcMain.on('navigate', (event, page) => {
    switch(page) {
        case 'dashboard':
            mainWindow.loadFile('renderer/dashboard.html');
            break;
        case 'surah-list':
            mainWindow.loadFile('renderer/surah-list.html');
            break;
        case 'my-journal':
            mainWindow.loadFile('renderer/my-journal.html');
            break;
        case 'about':
            mainWindow.loadFile('renderer/about.html');
            break;
    }
});

// ===== Open Surah Detail =====
ipcMain.on('open-surah-detail', (event, surahNumber) => {
    mainWindow.loadFile('renderer/surah-detail.html').then(() => {
        mainWindow.webContents.send('open-surah-detail', surahNumber);
    });
});

app.whenReady().then(createMainWindow);

// Quit when all windows are closed.
app.on('window-all-closed', () => {
    if (process.platform !== 'darwin') app.quit();
});

app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createMainWindow();
});
