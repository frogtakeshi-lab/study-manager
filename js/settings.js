/* =============================================
   Settings
   ============================================= */

const Settings = (() => {
    let els = {};

    function init() {
        els = {
            focusInput: document.getElementById('setting-focus'),
            breakInput: document.getElementById('setting-break'),
            longBreakInput: document.getElementById('setting-longbreak'),
            sessionsInput: document.getElementById('setting-sessions'),
            dailyGoalInput: document.getElementById('setting-daily-goal'),
            saveTimerBtn: document.getElementById('save-timer-settings'),
            saveGoalBtn: document.getElementById('save-goal-settings'),
            notifyTimer: document.getElementById('setting-notify-timer'),
            notifyReminder: document.getElementById('setting-notify-reminder'),
            saveNotifyBtn: document.getElementById('save-notify-settings'),
            bgmType: document.getElementById('setting-bgm-type'),
            bgmVolume: document.getElementById('setting-bgm-volume'),
            subjectNameInput: document.getElementById('subject-name-input'),
            subjectColorInput: document.getElementById('subject-color-input'),
            subjectAddBtn: document.getElementById('subject-add-btn'),
            subjectList: document.getElementById('subject-list'),
            exportBtn: document.getElementById('export-data'),
            importInput: document.getElementById('import-data'),
            clearBtn: document.getElementById('clear-data'),
        };

        loadSettings();

        els.saveTimerBtn.addEventListener('click', saveTimerSettings);
        els.saveGoalBtn.addEventListener('click', saveGoalSettings);
        els.saveNotifyBtn.addEventListener('click', saveNotifySettings);
        els.subjectAddBtn.addEventListener('click', addSubject);
        els.subjectNameInput.addEventListener('keydown', e => { if (e.key === 'Enter') addSubject(); });
        els.exportBtn.addEventListener('click', () => { Storage.exportData(); showToast('データをエクスポートしました'); });
        els.importInput.addEventListener('change', handleImport);
        els.clearBtn.addEventListener('click', handleClear);

        // BGM controls
        els.bgmType.addEventListener('change', () => {
            const type = els.bgmType.value;
            const vol = parseInt(els.bgmVolume.value);
            Storage.saveSettings({ bgmType: type, bgmVolume: vol });
            if (type !== 'none' && BGM.isPlaying()) {
                BGM.play(type, vol);
            }
        });
        els.bgmVolume.addEventListener('input', () => {
            const vol = parseInt(els.bgmVolume.value);
            BGM.setVolume(vol);
            Storage.saveSettings({ bgmVolume: vol });
        });

        renderSubjects();
    }

    function loadSettings() {
        const s = Storage.getSettings();
        els.focusInput.value = s.focusMinutes;
        els.breakInput.value = s.breakMinutes;
        els.longBreakInput.value = s.longBreakMinutes;
        els.sessionsInput.value = s.sessionsBeforeLongBreak;
        els.dailyGoalInput.value = s.dailyGoalMinutes;
        els.notifyTimer.checked = s.notifyTimer;
        els.notifyReminder.checked = s.notifyReminder;
        els.bgmType.value = s.bgmType || 'none';
        els.bgmVolume.value = s.bgmVolume || 30;
    }

    function saveTimerSettings() {
        Storage.saveSettings({
            focusMinutes: parseInt(els.focusInput.value) || 25,
            breakMinutes: parseInt(els.breakInput.value) || 5,
            longBreakMinutes: parseInt(els.longBreakInput.value) || 15,
            sessionsBeforeLongBreak: parseInt(els.sessionsInput.value) || 4,
        });
        Timer.refresh();
        showToast('タイマー設定を保存しました');
    }

    function saveGoalSettings() {
        Storage.saveSettings({ dailyGoalMinutes: parseInt(els.dailyGoalInput.value) || 120 });
        Dashboard.refresh();
        showToast('目標設定を保存しました');
    }

    function saveNotifySettings() {
        Storage.saveSettings({
            notifyTimer: els.notifyTimer.checked,
            notifyReminder: els.notifyReminder.checked,
        });
        showToast('通知設定を保存しました');
    }

    function addSubject() {
        const name = els.subjectNameInput.value.trim();
        if (!name) return;
        Storage.addSubject(name, els.subjectColorInput.value);
        els.subjectNameInput.value = '';
        renderSubjects();
        refreshAll();
        showToast(`科目「${name}」を追加しました`);
    }

    function removeSubject(id) {
        if (id === 'general') { showToast('「一般」は削除できません'); return; }
        Storage.removeSubject(id);
        renderSubjects();
        refreshAll();
        showToast('科目を削除しました');
    }

    function renderSubjects() {
        const subjects = Storage.getSubjects();
        els.subjectList.innerHTML = subjects.map(s => `
            <div class="subject-item">
                <span class="subject-color-dot" style="background:${s.color}"></span>
                <span class="subject-name">${esc(s.name)}</span>
                ${s.id !== 'general' ? `<button class="subject-delete" onclick="Settings.removeSubject('${s.id}')">✕</button>` : ''}
            </div>
        `).join('');
    }

    function handleImport(e) {
        const file = e.target.files[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = ev => {
            if (Storage.importData(ev.target.result)) {
                showToast('データをインポートしました');
                loadSettings(); renderSubjects(); refreshAll();
            } else { showToast('インポートに失敗しました'); }
        };
        reader.readAsText(file);
        e.target.value = '';
    }

    function handleClear() {
        if (confirm('すべてのデータを削除しますか？この操作は元に戻せません。')) {
            Storage.clearAllData();
            showToast('データを削除しました');
            loadSettings(); renderSubjects(); refreshAll();
        }
    }

    function refreshAll() {
        Timer.populateSubjects();
        Todo.refresh();
        Dashboard.refresh();
        Flashcards.refresh();
        Planner.refresh();
        Notes.refresh();
    }

    function esc(s) { const d = document.createElement('div'); d.textContent = s; return d.innerHTML; }

    return { init, removeSubject };
})();

function showToast(message) {
    const existing = document.querySelector('.toast');
    if (existing) existing.remove();
    const toast = document.createElement('div');
    toast.className = 'toast';
    toast.textContent = message;
    document.body.appendChild(toast);
    setTimeout(() => toast.remove(), 3000);
}
