/* =============================================
   Habit Tracker
   ============================================= */
const Habits = (() => {
    let dateOffset = 0;
    let els = {};

    function init() {
        els = {
            nameInput: document.getElementById('habit-name'),
            freqSelect: document.getElementById('habit-freq'),
            addBtn: document.getElementById('habit-add-btn'),
            prevBtn: document.getElementById('habit-prev'),
            nextBtn: document.getElementById('habit-next'),
            dateLabel: document.getElementById('habit-date-label'),
            list: document.getElementById('habit-list'),
            streaks: document.getElementById('habit-streaks'),
        };

        els.addBtn.addEventListener('click', addHabit);
        els.nameInput.addEventListener('keydown', e => { if (e.key === 'Enter') addHabit(); });
        els.prevBtn.addEventListener('click', () => { dateOffset--; render(); });
        els.nextBtn.addEventListener('click', () => { dateOffset++; render(); });

        render();
    }

    function getCurrentDate() {
        const d = new Date();
        d.setDate(d.getDate() + dateOffset);
        return d;
    }

    function addHabit() {
        const name = els.nameInput.value.trim();
        if (!name) return;
        const freq = els.freqSelect.value;
        const habits = Storage.getHabits();
        habits.push({
            id: 'habit_' + Date.now(),
            name, freq,
            log: {}, // { 'YYYY-MM-DD': true }
        });
        Storage.saveHabits(habits);
        els.nameInput.value = '';
        render();
        showToast('習慣を追加しました');
    }

    function deleteHabit(id) {
        let habits = Storage.getHabits();
        habits = habits.filter(h => h.id !== id);
        Storage.saveHabits(habits);
        render();
    }

    function toggleHabit(id) {
        const habits = Storage.getHabits();
        const habit = habits.find(h => h.id === id);
        if (!habit) return;
        const dateStr = Storage.getDateString(getCurrentDate());
        habit.log[dateStr] = !habit.log[dateStr];
        if (!habit.log[dateStr]) delete habit.log[dateStr];
        Storage.saveHabits(habits);
        render();
    }

    function render() {
        const currentDate = getCurrentDate();
        const dateStr = Storage.getDateString(currentDate);
        const todayStr = Storage.getDateString(new Date());
        const habits = Storage.getHabits();
        const dayOfWeek = currentDate.getDay();

        // Date label
        if (dateStr === todayStr) {
            els.dateLabel.textContent = '今日';
        } else {
            els.dateLabel.textContent = `${currentDate.getMonth() + 1}月${currentDate.getDate()}日`;
        }

        // Filter habits for this day (weekday only filter)
        const dayHabits = habits.filter(h => {
            if (h.freq === 'weekday' && (dayOfWeek === 0 || dayOfWeek === 6)) return false;
            return true;
        });

        if (dayHabits.length === 0) {
            els.list.innerHTML = '<div class="todo-empty"><span class="todo-empty-icon">🔄</span>習慣を追加しよう！</div>';
        } else {
            els.list.innerHTML = dayHabits.map(h => {
                const done = h.log[dateStr];
                const freqLabel = h.freq === 'daily' ? '毎日' : '平日';
                return `<div class="habit-item ${done ? 'done' : ''}">
                    <div class="habit-check" onclick="Habits.toggleHabit('${h.id}')">${done ? '✓' : ''}</div>
                    <span class="habit-name">${esc(h.name)}</span>
                    <span class="habit-freq-badge">${freqLabel}</span>
                    <button class="habit-delete" onclick="Habits.deleteHabit('${h.id}')">✕</button>
                </div>`;
            }).join('');
        }

        // Streaks
        renderStreaks(habits);
    }

    function renderStreaks(habits) {
        if (habits.length === 0) {
            els.streaks.innerHTML = '<p class="text-muted">習慣を追加するとスコアが表示されます</p>';
            return;
        }

        els.streaks.innerHTML = habits.map(h => {
            // Count streak (consecutive days including today)
            let streak = 0;
            const check = new Date();
            while (true) {
                const ds = Storage.getDateString(check);
                if (h.log[ds]) { streak++; check.setDate(check.getDate() - 1); }
                else break;
            }

            // 7-day completion rate
            let completed7 = 0;
            for (let i = 0; i < 7; i++) {
                const d = new Date();
                d.setDate(d.getDate() - i);
                if (h.log[Storage.getDateString(d)]) completed7++;
            }
            const rate = Math.round((completed7 / 7) * 100);

            return `<div class="habit-streak-item">
                <span style="min-width:120px">${esc(h.name)}</span>
                <div class="habit-streak-bar"><div class="habit-streak-fill" style="width:${rate}%"></div></div>
                <span class="habit-streak-label">${streak}日</span>
            </div>`;
        }).join('');
    }

    function refresh() { render(); }
    function esc(s) { const d = document.createElement('div'); d.textContent = s; return d.innerHTML; }

    return { init, refresh, toggleHabit, deleteHabit };
})();
