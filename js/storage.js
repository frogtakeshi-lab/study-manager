/* =============================================
   Storage Utility - localStorage CRUD & Export/Import
   ============================================= */

const Storage = (() => {
    const KEYS = {
        SUBJECTS: 'studyflow_subjects',
        RECORDS: 'studyflow_records',
        TODOS: 'studyflow_todos',
        SETTINGS: 'studyflow_settings',
        THEME: 'studyflow_theme',
        FLASH_DECKS: 'studyflow_flashdecks',
        PLANS: 'studyflow_plans',
        HABITS: 'studyflow_habits',
        NOTES: 'studyflow_notes',
    };

    const DEFAULT_SETTINGS = {
        focusMinutes: 25,
        breakMinutes: 5,
        longBreakMinutes: 15,
        sessionsBeforeLongBreak: 4,
        dailyGoalMinutes: 120,
        notifyTimer: true,
        notifyReminder: true,
        bgmType: 'none',
        bgmVolume: 30,
    };

    const DEFAULT_SUBJECTS = [
        { id: 'general', name: '一般', color: '#6366f1' },
    ];

    // --- Helpers ---
    function get(key, fallback) {
        try { const raw = localStorage.getItem(key); return raw ? JSON.parse(raw) : fallback; }
        catch { return fallback; }
    }
    function set(key, value) { localStorage.setItem(key, JSON.stringify(value)); }

    // --- Subjects ---
    function getSubjects() { return get(KEYS.SUBJECTS, DEFAULT_SUBJECTS); }
    function saveSubjects(subjects) { set(KEYS.SUBJECTS, subjects); }
    function addSubject(name, color) {
        const subjects = getSubjects();
        subjects.push({ id: 'subj_' + Date.now(), name, color });
        saveSubjects(subjects);
        return subjects;
    }
    function removeSubject(id) {
        let subjects = getSubjects();
        subjects = subjects.filter(s => s.id !== id);
        saveSubjects(subjects);
        return subjects;
    }

    // --- Study Records ---
    function getRecords() { return get(KEYS.RECORDS, []); }
    function addRecord(record) {
        const records = getRecords();
        records.push(record);
        set(KEYS.RECORDS, records);
        return records;
    }
    function getRecordsByDate(dateStr) { return getRecords().filter(r => r.date === dateStr); }
    function getRecordsByDateRange(startDate, endDate) { return getRecords().filter(r => r.date >= startDate && r.date <= endDate); }
    function getTodayMinutes() {
        const today = getDateString(new Date());
        return getRecordsByDate(today).reduce((sum, r) => sum + r.minutes, 0);
    }

    // --- Todos ---
    function getTodos() { return get(KEYS.TODOS, []); }
    function saveTodos(todos) { set(KEYS.TODOS, todos); }
    function addTodo(text, subjectId, priority) {
        const todos = getTodos();
        todos.unshift({ id: 'todo_' + Date.now(), text, subjectId: subjectId || 'general', priority: priority || 'medium', completed: false, createdAt: new Date().toISOString() });
        saveTodos(todos);
        return todos;
    }
    function toggleTodo(id) {
        const todos = getTodos();
        const todo = todos.find(t => t.id === id);
        if (todo) todo.completed = !todo.completed;
        saveTodos(todos);
        return todos;
    }
    function removeTodo(id) { let todos = getTodos(); todos = todos.filter(t => t.id !== id); saveTodos(todos); return todos; }
    function clearCompletedTodos() { let todos = getTodos(); todos = todos.filter(t => !t.completed); saveTodos(todos); return todos; }

    // --- Flash Decks ---
    function getFlashDecks() { return get(KEYS.FLASH_DECKS, []); }
    function saveFlashDecks(decks) { set(KEYS.FLASH_DECKS, decks); }

    // --- Plans ---
    function getPlans() { return get(KEYS.PLANS, []); }
    function savePlans(plans) { set(KEYS.PLANS, plans); }

    // --- Habits ---
    function getHabits() { return get(KEYS.HABITS, []); }
    function saveHabits(habits) { set(KEYS.HABITS, habits); }

    // --- Notes ---
    function getNotes() { return get(KEYS.NOTES, []); }
    function saveNotes(notes) { set(KEYS.NOTES, notes); }

    // --- Settings ---
    function getSettings() { return { ...DEFAULT_SETTINGS, ...get(KEYS.SETTINGS, {}) }; }
    function saveSettings(partial) {
        const current = getSettings();
        const updated = { ...current, ...partial };
        set(KEYS.SETTINGS, updated);
        return updated;
    }

    // --- Theme ---
    function getTheme() { return get(KEYS.THEME, 'dark'); }
    function setTheme(theme) { set(KEYS.THEME, theme); }

    // --- Export / Import ---
    function exportData() {
        const data = {
            subjects: getSubjects(), records: getRecords(), todos: getTodos(),
            settings: getSettings(), flashDecks: getFlashDecks(), plans: getPlans(),
            habits: getHabits(), notes: getNotes(),
            exportedAt: new Date().toISOString(),
        };
        const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `studyflow_backup_${getDateString(new Date())}.json`;
        a.click();
        URL.revokeObjectURL(url);
    }

    function importData(jsonString) {
        try {
            const data = JSON.parse(jsonString);
            if (data.subjects) saveSubjects(data.subjects);
            if (data.records) set(KEYS.RECORDS, data.records);
            if (data.todos) saveTodos(data.todos);
            if (data.settings) set(KEYS.SETTINGS, data.settings);
            if (data.flashDecks) saveFlashDecks(data.flashDecks);
            if (data.plans) savePlans(data.plans);
            if (data.habits) saveHabits(data.habits);
            if (data.notes) saveNotes(data.notes);
            return true;
        } catch { return false; }
    }

    function clearAllData() { Object.values(KEYS).forEach(key => localStorage.removeItem(key)); }

    // --- Utility ---
    function getDateString(date) {
        const y = date.getFullYear();
        const m = String(date.getMonth() + 1).padStart(2, '0');
        const d = String(date.getDate()).padStart(2, '0');
        return `${y}-${m}-${d}`;
    }
    function formatMinutes(totalMinutes) {
        const h = Math.floor(totalMinutes / 60);
        const m = Math.round(totalMinutes % 60);
        return `${h}:${String(m).padStart(2, '0')}`;
    }

    return {
        getSubjects, saveSubjects, addSubject, removeSubject,
        getRecords, addRecord, getRecordsByDate, getRecordsByDateRange, getTodayMinutes,
        getTodos, saveTodos, addTodo, toggleTodo, removeTodo, clearCompletedTodos,
        getFlashDecks, saveFlashDecks,
        getPlans, savePlans,
        getHabits, saveHabits,
        getNotes, saveNotes,
        getSettings, saveSettings,
        getTheme, setTheme,
        exportData, importData, clearAllData,
        getDateString, formatMinutes,
    };
})();
