const { ipcRenderer } = require('electron');
const fs = require('fs');
const path = require('path');

const surahTitle = document.getElementById('surahTitle');
const surahNameInput = document.getElementById('surahName');
const reflectionDate = document.getElementById('reflectionDate');
const noteInput = document.getElementById('reflectionNote');
const saveReflectionBtn = document.getElementById('saveReflection');
const ayahsContainer = document.getElementById('ayahsContainer');
const playFullSurahBtn = document.getElementById('playFullSurah');

let currentSurahNumber;
let fullSurahAudioURL = "";
const filePath = path.join(__dirname, '../data/journal.json');
const fsPromises = fs.promises;
let journal = [];

// folder data
const dataDir = path.join(__dirname, '../data');
if (!fs.existsSync(dataDir)) fs.mkdirSync(dataDir);

// Load existing journal
(async () => {
    try {
        if (fs.existsSync(filePath)) {
            const fileData = await fsPromises.readFile(filePath, 'utf-8');
            journal = JSON.parse(fileData);
        }
    } catch (err) {
        console.error('Error loading journal:', err);
        journal = [];
    }
})();

// ===== Navigation =====
document.getElementById('navDashboard').addEventListener('click', () => ipcRenderer.send('navigate', 'dashboard'));
document.getElementById('navSurahList').addEventListener('click', () => ipcRenderer.send('navigate', 'surah-list'));
document.getElementById('navMyJournal').addEventListener('click', () => ipcRenderer.send('navigate', 'my-journal'));
document.getElementById('navAbout').addEventListener('click', () => ipcRenderer.send('navigate', 'about'));
document.getElementById('navSurahList').classList.add('active');

// ===== Receive surah number =====
ipcRenderer.on('open-surah-detail', async (event, surahNumber) => {
    currentSurahNumber = surahNumber;
    await loadSurah(surahNumber);
});

// ===== Load surah and ayahs =====
async function loadSurah(surahNumber) {
    try {
        const res = await fetch(`http://api.alquran.cloud/v1/surah/${surahNumber}`);
        const data = await res.json();
        if (data.code !== 200) throw new Error('Failed to load surah');

        const surah = data.data;
        surahTitle.textContent = `Surah ${surah.englishName} (${surah.name})`;
        surahNameInput.value = surah.englishName;

        // ===== Full surah audio =====
        let fullSurahAudioURL = `https://cdn.islamic.network/quran/audio-surah/128/ar.alafasy/${surahNumber}.mp3`;

        async function testAudioURL(url) {
            try {
                const res = await fetch(url, { method: 'HEAD' });
                return res.ok;
            } catch {
                return false;
            }
        }

        // Audio by ayah
        if (!(await testAudioURL(fullSurahAudioURL))) {
            const firstAyahNumber = surah.ayahs[0].number;
            fullSurahAudioURL = `https://cdn.islamic.network/quran/audio/128/ar.alafasy/${firstAyahNumber}.mp3`;
        }

        // ===== Create / update audio player =====
        let audioWrapper = document.getElementById('fullSurahWrapper');
        if (!audioWrapper) {
            audioWrapper = document.createElement('div');
            audioWrapper.id = 'fullSurahWrapper';
            audioWrapper.style.marginTop = '15px';
            audioWrapper.style.textAlign = 'center';

            // Label 🎧
            const label = document.createElement('div');
            label.textContent = '🎧 Full Surah Audio';
            label.style.fontWeight = 'bold';
            label.style.marginBottom = '5px';
            label.style.color = '#2b2b2b';

            // Audio player
            const fullAudio = document.createElement('audio');
            fullAudio.id = 'fullSurahAudio';
            fullAudio.controls = true;
            fullAudio.style.width = '80%';
            fullAudio.style.borderRadius = '8px';
            fullAudio.style.boxShadow = '0 2px 6px rgba(0,0,0,0.2)';

            // Combine
            audioWrapper.appendChild(label);
            audioWrapper.appendChild(fullAudio);
            playFullSurahBtn.insertAdjacentElement('afterend', audioWrapper);
        }

        // Update audio source 
        const fullAudio = document.getElementById('fullSurahAudio');
        fullAudio.src = fullSurahAudioURL;

        // Play when click play button
        playFullSurahBtn.onclick = () => {
            fullAudio.currentTime = 0;
            fullAudio.play();
        };

        // ===== Translation ayahs =====
        ayahsContainer.innerHTML = '';
        for (const ayah of surah.ayahs) {
            let translationText = "Translation not available";
            try {
                const translationRes = await fetch(`https://api.alquran.cloud/v1/ayah/${ayah.number}/en.asad`);
                const translationData = await translationRes.json();
                if (translationData.code === 200 && translationData.data?.text) {
                    translationText = translationData.data.text;
                }
            } catch (err) {
                console.error('Error fetching translation:', err);
            }

            const ayahDiv = document.createElement('div');
            ayahDiv.classList.add('ayah');
            ayahDiv.innerHTML = `
                <div class="ayah-number">Ayah ${ayah.numberInSurah}</div>
                <div class="ayah-text">${ayah.text}</div>
                <div class="ayah-translation">${translationText}</div>
                <audio controls src="https://cdn.islamic.network/quran/audio/128/ar.alafasy/${ayah.number}.mp3"></audio>
            `;
            ayahsContainer.appendChild(ayahDiv);
        }
    } catch (error) {
        ayahsContainer.innerHTML = `<p style="color:red;">Error loading surah details.</p>`;
        console.error(error);
    }
}

// ===== Save reflection async =====
async function saveReflection(entry) {
    journal.push(entry);
    try {
        await fsPromises.writeFile(filePath, JSON.stringify(journal, null, 2));
        ipcRenderer.send('new-reflection', entry); // live update MyJournal
    } catch (err) {
        console.error('Error saving reflection:', err);
        alert('Failed to save reflection.');
    }
}

// ===== Button click =====
saveReflectionBtn.addEventListener('click', async () => {
    const date = reflectionDate.value.trim();
    const surahName = surahNameInput.value.trim();
    const note = noteInput.value.trim();

    if (!date) return alert('Please fill in the date.');

    const entry = { date, surahName, note };

    // Save reflection
    await saveReflection(entry);

    // Clear input untuk next entry
    reflectionDate.value = '';
    noteInput.value = '';

    // Optional: fokus ke date untuk terus add lagi
    reflectionDate.focus();

    // ===== Friendly popup after saving reflection =====
    const popup = document.createElement('div');
    popup.textContent = '🌸 Your reflection has been saved successfully! You can find it in My Journal 💖';
    popup.style.position = 'fixed';
    popup.style.bottom = '30px';
    popup.style.left = '50%';
    popup.style.transform = 'translateX(-50%)';
    popup.style.background = '#f0fff4';
    popup.style.color = '#2f855a';
    popup.style.padding = '12px 20px';
    popup.style.borderRadius = '10px';
    popup.style.boxShadow = '0 4px 10px rgba(0,0,0,0.15)';
    popup.style.fontWeight = 'bold';
    popup.style.fontSize = '15px';
    popup.style.zIndex = '9999';
    popup.style.transition = 'opacity 0.5s ease';
    document.body.appendChild(popup);

    // Fade out & remove after few seconds
    setTimeout(() => {
        popup.style.opacity = '0';
        setTimeout(() => popup.remove(), 500);
    }, 3000);
});
