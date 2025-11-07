const { ipcRenderer } = require('electron');
const fs = require('fs');
const path = require('path');

const journalContainer = document.getElementById('journalContainer');
const journalPath = path.join(__dirname, '../data/journal.json');

// Navigation
document.getElementById('navDashboard').addEventListener('click', () => ipcRenderer.send('navigate', 'dashboard'));
document.getElementById('navSurahList').addEventListener('click', () => ipcRenderer.send('navigate', 'surah-list'));
document.getElementById('navMyJournal').addEventListener('click', () => ipcRenderer.send('navigate', 'my-journal'));
document.getElementById('navAbout').addEventListener('click', () => ipcRenderer.send('navigate', 'about'));
document.getElementById('navMyJournal').classList.add('active');

let journal = [];

// ===== Load Journal =====
function loadJournal() {
    journalContainer.innerHTML = ''; // Clear current journal entries
    if (fs.existsSync(journalPath)) {
        journal = JSON.parse(fs.readFileSync(journalPath));
    }

    if (journal.length === 0) {
        journalContainer.innerHTML = '<p>No reflections yet.</p>';
        return;
    }

    journal.forEach((entry, index) => {
        const div = createJournalEntryDOM(entry, index);
        journalContainer.appendChild(div);
    });
}

// ===== Create Journal Entry DOM =====
function createJournalEntryDOM(entry, index) {
    const div = document.createElement('div');
    div.classList.add('journal-entry');
    div.dataset.index = index;
    div.innerHTML = `
        <p><strong>Date:</strong> ${entry.date}</p>
        <p><strong>Surah:</strong> ${entry.surahNumber || ''} - ${entry.surahName}</p>
        <p><strong>Note:</strong> <span class="note-text">${entry.note}</span></p>
        <button class="editBtn">✏ Edit</button>
        <button class="deleteBtn">🗑 Delete</button>
    `;

    // Attach listeners for live update
    div.querySelector('.deleteBtn').addEventListener('click', () => deleteReflection(index, div));
    div.querySelector('.editBtn').addEventListener('click', () => editReflection(index, div));

    return div;
}

// delete reflection
function deleteReflection(index, entryDiv) {
    // ===== Create friendly popup =====
    const overlay = document.createElement('div');
    overlay.style.position = 'fixed';
    overlay.style.top = '0';
    overlay.style.left = '0';
    overlay.style.width = '100%';
    overlay.style.height = '100%';
    overlay.style.background = 'rgba(0, 0, 0, 0.4)';
    overlay.style.display = 'flex';
    overlay.style.alignItems = 'center';
    overlay.style.justifyContent = 'center';
    overlay.style.zIndex = '10000';

    const popup = document.createElement('div');
    popup.style.background = '#fffafc';
    popup.style.padding = '25px 30px';
    popup.style.borderRadius = '15px';
    popup.style.boxShadow = '0 4px 12px rgba(0,0,0,0.2)';
    popup.style.textAlign = 'center';
    popup.style.maxWidth = '350px';
    popup.style.animation = 'fadeIn 0.3s ease';
    popup.innerHTML = `
        <p style="color:#5a3e85; font-weight:bold; font-size:16px; margin-bottom:15px;">
            🩵 Are you sure you want to delete this reflection?
        </p>
        <div style="display:flex; justify-content:center; gap:15px;">
            <button id="confirmDelete" style="
                background:#e53e3e; color:white; border:none; padding:8px 16px; border-radius:8px;
                cursor:pointer; font-weight:bold;">Yes, Delete</button>
            <button id="cancelDelete" style="
                background:#edf2f7; color:#2d3748; border:none; padding:8px 16px; border-radius:8px;
                cursor:pointer; font-weight:bold;">Cancel</button>
        </div>
    `;

    overlay.appendChild(popup);
    document.body.appendChild(overlay);

    // ===== Handle buttons =====
    const confirmBtn = popup.querySelector('#confirmDelete');
    const cancelBtn = popup.querySelector('#cancelDelete');

    cancelBtn.onclick = () => overlay.remove();

    confirmBtn.onclick = () => {
        journal.splice(index, 1);
        fs.writeFileSync(journalPath, JSON.stringify(journal, null, 2));
        loadJournal();
        overlay.remove();

        // Small popup after delete
        const toast = document.createElement('div');
        toast.textContent = '🧹 Reflection deleted successfully!';
        toast.style.position = 'fixed';
        toast.style.bottom = '30px';
        toast.style.left = '50%';
        toast.style.transform = 'translateX(-50%)';
        toast.style.background = '#fff5f5';
        toast.style.color = '#c53030';
        toast.style.padding = '12px 20px';
        toast.style.borderRadius = '10px';
        toast.style.boxShadow = '0 4px 10px rgba(0,0,0,0.15)';
        toast.style.fontWeight = 'bold';
        toast.style.fontSize = '15px';
        toast.style.zIndex = '9999';
        toast.style.transition = 'opacity 0.5s ease';
        document.body.appendChild(toast);

        setTimeout(() => {
            toast.style.opacity = '0';
            setTimeout(() => toast.remove(), 500);
        }, 2500);
    };
}

// ===== Edit Reflection =====
function editReflection(index, entryDiv) {
    const entry = journal[index];
    console.log('Editing entry:', entry); // Debugging: log the entry being edited

    // Convert the entry note to a text area for editing
    const noteSpan = entryDiv.querySelector('.note-text');
    const currentNote = noteSpan.textContent;

    // Create a text area for editing
    const textArea = document.createElement('textarea');
    textArea.value = currentNote;

    // Create a Save button to save changes
    const saveBtn = document.createElement('button');
    saveBtn.textContent = 'Save';

    // Replace the note span with the text area and save button
    noteSpan.replaceWith(textArea);
    entryDiv.querySelector('.editBtn').replaceWith(saveBtn);

    // Save the new note and update the journal
    saveBtn.addEventListener('click', () => {
        const newNote = textArea.value.trim();
        if (newNote === "") return;
        journal[index].note = newNote;
        fs.writeFileSync(journalPath, JSON.stringify(journal, null, 2));
        loadJournal(); // reload semua
    
        // Update the journal array with the new note
        journal[index].note = newNote;

        // Save the updated journal to the file
        fs.writeFileSync(journalPath, JSON.stringify(journal, null, 2));

        // Replace the text area with the updated note span
        const updatedSpan = document.createElement('span');
        updatedSpan.classList.add('note-text');
        updatedSpan.textContent = newNote;

        // Replace the text area with the updated note and re-enable the delete button
        textArea.replaceWith(updatedSpan);
        entryDiv.querySelector('.deleteBtn').style.display = 'inline-block'; // Show delete button again
        saveBtn.replaceWith(entryDiv.querySelector('.editBtn')); // Re-enable edit button

        // Reload the journal to reflect the changes
        loadJournal();
    });
}

loadJournal();
