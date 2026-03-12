/* =============================================
   Notes / Memo
   ============================================= */
const Notes = (() => {
    let currentNoteId = null;
    let saveTimer = null;
    let els = {};

    function init() {
        els = {
            titleInput: document.getElementById('note-title-input'),
            subjectSelect: document.getElementById('note-subject-select'),
            addBtn: document.getElementById('note-add-btn'),
            list: document.getElementById('notes-list'),
            editorHeader: document.getElementById('notes-editor-header'),
            editTitle: document.getElementById('note-edit-title'),
            content: document.getElementById('note-content'),
            savedIndicator: document.getElementById('note-saved-indicator'),
        };

        els.addBtn.addEventListener('click', addNote);
        els.titleInput.addEventListener('keydown', e => { if (e.key === 'Enter') addNote(); });

        // Auto-save on input
        els.content.addEventListener('input', () => {
            els.savedIndicator.textContent = '保存中...';
            clearTimeout(saveTimer);
            saveTimer = setTimeout(saveCurrentNote, 500);
        });
        els.editTitle.addEventListener('input', () => {
            clearTimeout(saveTimer);
            saveTimer = setTimeout(saveCurrentNote, 500);
        });

        renderList();
    }

    function addNote() {
        const title = els.titleInput.value.trim() || '無題のメモ';
        const subjectId = els.subjectSelect.value;
        const notes = Storage.getNotes();
        const note = {
            id: 'note_' + Date.now(),
            title, subjectId, content: '',
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
        };
        notes.unshift(note);
        Storage.saveNotes(notes);
        els.titleInput.value = '';
        renderList();
        selectNote(note.id);
        showToast('メモを作成しました');
    }

    function selectNote(id) {
        currentNoteId = id;
        const notes = Storage.getNotes();
        const note = notes.find(n => n.id === id);
        if (!note) return;

        els.editorHeader.style.display = '';
        els.editTitle.value = note.title;
        els.content.value = note.content;
        els.content.disabled = false;
        els.savedIndicator.textContent = '保存済み';
        renderList();
        els.content.focus();
    }

    function deleteNote(id) {
        let notes = Storage.getNotes();
        notes = notes.filter(n => n.id !== id);
        Storage.saveNotes(notes);
        if (currentNoteId === id) {
            currentNoteId = null;
            els.editorHeader.style.display = 'none';
            els.content.value = '';
            els.content.disabled = true;
        }
        renderList();
    }

    function saveCurrentNote() {
        if (!currentNoteId) return;
        const notes = Storage.getNotes();
        const note = notes.find(n => n.id === currentNoteId);
        if (!note) return;
        note.title = els.editTitle.value.trim() || '無題のメモ';
        note.content = els.content.value;
        note.updatedAt = new Date().toISOString();
        Storage.saveNotes(notes);
        els.savedIndicator.textContent = '✓ 保存済み';
        renderList();
    }

    function renderList() {
        const notes = Storage.getNotes();
        const subjects = Storage.getSubjects();

        if (notes.length === 0) {
            els.list.innerHTML = '<p class="text-muted" style="font-size:0.85rem;padding:0.5rem">メモがありません</p>';
            return;
        }

        els.list.innerHTML = notes.map(n => {
            const subj = subjects.find(s => s.id === n.subjectId) || { name: '一般', color: '#6366f1' };
            return `<div class="note-item ${n.id === currentNoteId ? 'active' : ''}" onclick="Notes.selectNote('${n.id}')">
                <span class="note-item-title">${esc(n.title)}</span>
                <span class="note-item-tag" style="background:${subj.color}">${subj.name}</span>
                <button class="note-item-delete" onclick="event.stopPropagation();Notes.deleteNote('${n.id}')">✕</button>
            </div>`;
        }).join('');
    }

    function populateSubjects() {
        const subjects = Storage.getSubjects();
        els.subjectSelect.innerHTML = subjects.map(s =>
            `<option value="${s.id}">${s.name}</option>`
        ).join('');
    }

    function refresh() { populateSubjects(); renderList(); }
    function esc(s) { const d = document.createElement('div'); d.textContent = s; return d.innerHTML; }

    return { init, refresh, selectNote, deleteNote };
})();
