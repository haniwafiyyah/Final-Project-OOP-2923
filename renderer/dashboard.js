const { ipcRenderer } = require('electron');

// Navigation
document.getElementById('navDashboard').addEventListener('click', () => ipcRenderer.send('navigate', 'dashboard'));
document.getElementById('navSurahList').addEventListener('click', () => ipcRenderer.send('navigate', 'surah-list'));
document.getElementById('navMyJournal').addEventListener('click', () => ipcRenderer.send('navigate', 'my-journal'));
document.getElementById('navAbout').addEventListener('click', () => ipcRenderer.send('navigate', 'about'));
document.getElementById('navDashboard').classList.add('active');

// Shortcut buttons
document.getElementById('openSurahList').addEventListener('click', () => ipcRenderer.send('navigate', 'surah-list'));
document.getElementById('openJournal').addEventListener('click', () => ipcRenderer.send('navigate', 'my-journal'));
