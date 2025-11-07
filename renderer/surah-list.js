const { ipcRenderer } = require('electron');

const surahListContainer = document.getElementById('surahListContainer');
const searchInput = document.getElementById('searchSurah');

let allSurah = []; // Store all surah data

// ===== Navigation Buttons =====
document.getElementById('navDashboard').addEventListener('click', () => ipcRenderer.send('navigate', 'dashboard'));
document.getElementById('navSurahList').addEventListener('click', () => ipcRenderer.send('navigate', 'surah-list'));
document.getElementById('navMyJournal').addEventListener('click', () => ipcRenderer.send('navigate', 'my-journal'));
document.getElementById('navAbout').addEventListener('click', () => ipcRenderer.send('navigate', 'about'));

// Highlight current page
document.getElementById('navSurahList').classList.add('active');

// ===== Fetch Surah from API =====
async function fetchSurah() {
    try {
        const res = await fetch('http://api.alquran.cloud/v1/surah');
        const data = await res.json();

        if (data.code === 200 && data.data) {
            allSurah = data.data;
            renderSurahList(allSurah);
        } else {
            surahListContainer.innerHTML = '<p style="color:red;">Failed to load Surah list.</p>';
        }
    } catch (error) {
        surahListContainer.innerHTML = '<p style="color:red;">Error fetching Surah list.</p>';
        console.error(error);
    }
}

// ===== Render Surah List =====
function renderSurahList(surahArray) {
    surahListContainer.innerHTML = ''; // Clear previous content
    surahArray.forEach(surah => {
        const card = document.createElement('div');
        card.classList.add('surah-card');

        card.innerHTML = `
            <div class="surah-info">
                <h2>${surah.number}. ${surah.name} (${surah.englishName})</h2>
                <p><strong>Translation:</strong> ${surah.englishNameTranslation}</p>
                <p><strong>Ayahs:</strong> ${surah.numberOfAyahs} | <strong>Revelation:</strong> ${surah.revelationType}</p>
                </div>
                <button data-id="${surah.number}">View Detail</button>
        `;

        // open surah detail
        card.querySelector('button').addEventListener('click', () => {
            ipcRenderer.send('open-surah-detail', surah.number);
        });

        surahListContainer.appendChild(card);
    });
}

// ===== Search & Auto-complete =====
searchInput.addEventListener('input', (e) => {
    const searchTerm = e.target.value.toLowerCase();
    const filtered = allSurah.filter(surah => 
        surah.englishName.toLowerCase().includes(searchTerm) ||
        surah.name.toLowerCase().includes(searchTerm)
    );
    renderSurahList(filtered);
});

// ===== Initial Fetch =====
fetchSurah();


