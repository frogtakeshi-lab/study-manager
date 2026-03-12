/* =============================================
   Pomodoro Timer + Stopwatch
   - Auto-start next mode on completion
   - Chime sound at each transition
   ============================================= */

const Timer = (() => {
    let state = {
        mode: 'focus',    // 'focus' | 'break' | 'longbreak' | 'stopwatch'
        running: false,
        paused: false,
        totalSeconds: 25 * 60,
        remainingSeconds: 25 * 60,
        stopwatchSeconds: 0,
        sessionCount: 0,
        targetSessions: 0,   // 0 = unlimited
        intervalId: null,
        autoStartTimeoutId: null,
    };

    const CIRCUMFERENCE = 2 * Math.PI * 120;
    const AUTO_START_DELAY = 3; // seconds before auto-start
    let els = {};
    let audioCtx = null;

    // --- Web Audio chime ---
    function playChime() {
        try {
            if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
            const now = audioCtx.currentTime;

            // Two-tone chime (E5 → C6)
            [659.25, 1046.50].forEach((freq, i) => {
                const osc = audioCtx.createOscillator();
                const gain = audioCtx.createGain();
                osc.type = 'sine';
                osc.frequency.value = freq;
                gain.gain.setValueAtTime(0.3, now + i * 0.25);
                gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.25 + 0.8);
                osc.connect(gain);
                gain.connect(audioCtx.destination);
                osc.start(now + i * 0.25);
                osc.stop(now + i * 0.25 + 0.8);
            });
        } catch (e) { /* Audio not available */ }
    }

    function init() {
        els = {
            minutes: document.getElementById('timer-minutes'),
            seconds: document.getElementById('timer-seconds'),
            progress: document.getElementById('timer-progress'),
            startBtn: document.getElementById('timer-start'),
            pauseBtn: document.getElementById('timer-pause'),
            resetBtn: document.getElementById('timer-reset'),
            sessionCount: document.getElementById('session-count'),
            todayTotal: document.getElementById('today-total'),
            subjectSelect: document.getElementById('timer-subject'),
            card: document.querySelector('.timer-card'),
            quoteDisplay: document.getElementById('quote-display'),
            tabs: document.querySelectorAll('.timer-tab'),
        };

        // SVG gradient
        const svg = document.querySelector('.timer-ring');
        if (svg && !document.getElementById('timer-gradient')) {
            const defs = document.createElementNS('http://www.w3.org/2000/svg', 'defs');
            defs.innerHTML = `<linearGradient id="timer-gradient" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" style="stop-color:#6366f1" /><stop offset="100%" style="stop-color:#8b5cf6" />
            </linearGradient>`;
            svg.prepend(defs);
            els.progress.style.stroke = 'url(#timer-gradient)';
        }

        els.startBtn.addEventListener('click', start);
        els.pauseBtn.addEventListener('click', pause);
        els.resetBtn.addEventListener('click', reset);
        els.tabs.forEach(tab => {
            tab.addEventListener('click', () => { if (state.running) return; switchMode(tab.dataset.mode); });
        });

        loadSettings();
        updateDisplay();
        updateTodayTotal();
        showQuote();
    }

    function loadSettings() {
        const settings = Storage.getSettings();
        const durations = { focus: settings.focusMinutes * 60, break: settings.breakMinutes * 60, longbreak: settings.longBreakMinutes * 60 };
        state.targetSessions = settings.sessionsBeforeLongBreak || 4;
        if (state.mode !== 'stopwatch') {
            state.totalSeconds = durations[state.mode] || 25 * 60;
            state.remainingSeconds = state.totalSeconds;
        }
    }

    function switchMode(mode) {
        state.mode = mode;
        els.tabs.forEach(t => t.classList.toggle('active', t.dataset.mode === mode));
        if (mode === 'stopwatch') {
            state.stopwatchSeconds = 0;
            state.totalSeconds = 0;
            state.remainingSeconds = 0;
        } else {
            loadSettings();
        }
        updateDisplay();
        updateModeLabel();
    }

    function updateModeLabel() {
        const labels = { focus: '集中', break: '休憩', longbreak: '長休憩', stopwatch: 'ストップウォッチ' };
        const label = labels[state.mode] || '';
        const existing = document.getElementById('timer-mode-label');
        if (existing) {
            existing.textContent = label;
            existing.className = 'timer-mode-label mode-' + state.mode;
        }
    }

    function start() {
        if (state.running && !state.paused) return;
        // Cancel any pending auto-start
        if (state.autoStartTimeoutId) {
            clearTimeout(state.autoStartTimeoutId);
            state.autoStartTimeoutId = null;
        }
        state.running = true;
        state.paused = false;
        els.startBtn.style.display = 'none';
        els.pauseBtn.style.display = '';
        els.card.classList.add('running');

        if (state.mode === 'stopwatch') {
            state.intervalId = setInterval(() => {
                state.stopwatchSeconds++;
                updateDisplay();
            }, 1000);
        } else {
            state.intervalId = setInterval(() => {
                state.remainingSeconds--;
                updateDisplay();
                if (state.remainingSeconds <= 0) complete();
            }, 1000);
        }
    }

    function pause() {
        if (!state.running) return;
        state.paused = true;
        state.running = false;
        clearInterval(state.intervalId);
        els.startBtn.style.display = '';
        els.startBtn.innerHTML = '<span>▶</span> 再開';
        els.pauseBtn.style.display = 'none';
        els.card.classList.remove('running');
    }

    function reset() {
        state.running = false;
        state.paused = false;
        clearInterval(state.intervalId);
        if (state.autoStartTimeoutId) {
            clearTimeout(state.autoStartTimeoutId);
            state.autoStartTimeoutId = null;
        }

        if (state.mode === 'stopwatch') {
            if (state.stopwatchSeconds >= 60) {
                const mins = Math.round(state.stopwatchSeconds / 60);
                const subjectId = els.subjectSelect.value || 'general';
                Storage.addRecord({
                    date: Storage.getDateString(new Date()),
                    subjectId, minutes: mins,
                    timestamp: new Date().toISOString(),
                });
                updateTodayTotal();
                showToast(`${mins}分を記録しました`);
            }
            state.stopwatchSeconds = 0;
        } else {
            loadSettings();
        }

        updateDisplay();
        els.startBtn.style.display = '';
        els.startBtn.innerHTML = '<span>▶</span> スタート';
        els.pauseBtn.style.display = 'none';
        els.card.classList.remove('running');
    }

    function complete() {
        clearInterval(state.intervalId);
        state.running = false;
        els.card.classList.remove('running');

        const settings = Storage.getSettings();

        // Always play chime sound
        playChime();

        if (state.mode === 'focus') {
            // Record the session
            const subjectId = els.subjectSelect.value || 'general';
            Storage.addRecord({ date: Storage.getDateString(new Date()), subjectId, minutes: settings.focusMinutes, timestamp: new Date().toISOString() });
            state.sessionCount++;
            els.sessionCount.textContent = state.sessionCount;
            updateTodayTotal();

            // Notification
            if (settings.notifyTimer) {
                Notifier.send('集中タイム終了！', `${settings.focusMinutes}分の集中が完了しました。休憩に入ります。`);
            }

            // Determine next mode
            const sessionsForLong = settings.sessionsBeforeLongBreak || 4;
            const nextMode = (state.sessionCount % sessionsForLong === 0) ? 'longbreak' : 'break';
            switchMode(nextMode);
            showQuote();

            // Auto-start break after a short delay
            autoStartNext('休憩を開始します...');

        } else {
            // Break or Long Break completed
            if (settings.notifyTimer) {
                Notifier.send('休憩終了！', '集中タイムを開始します！');
            }

            switchMode('focus');

            // Auto-start focus after a short delay
            autoStartNext('集中タイムを開始します...');
        }
    }

    function autoStartNext(message) {
        // Show countdown message and auto-start
        showToast(message);
        els.startBtn.style.display = '';
        els.startBtn.innerHTML = `<span>⏳</span> ${AUTO_START_DELAY}秒後に開始...`;
        els.pauseBtn.style.display = 'none';

        let countdown = AUTO_START_DELAY;
        const countdownInterval = setInterval(() => {
            countdown--;
            if (countdown > 0) {
                els.startBtn.innerHTML = `<span>⏳</span> ${countdown}秒後に開始...`;
            } else {
                clearInterval(countdownInterval);
            }
        }, 1000);

        state.autoStartTimeoutId = setTimeout(() => {
            clearInterval(countdownInterval);
            state.autoStartTimeoutId = null;
            els.startBtn.innerHTML = '<span>▶</span> スタート';
            start();
        }, AUTO_START_DELAY * 1000);
    }

    function updateDisplay() {
        if (state.mode === 'stopwatch') {
            const mins = Math.floor(state.stopwatchSeconds / 60);
            const secs = state.stopwatchSeconds % 60;
            els.minutes.textContent = String(mins).padStart(2, '0');
            els.seconds.textContent = String(secs).padStart(2, '0');
            els.progress.style.strokeDasharray = CIRCUMFERENCE;
            els.progress.style.strokeDashoffset = 0;
        } else {
            const mins = Math.floor(state.remainingSeconds / 60);
            const secs = state.remainingSeconds % 60;
            els.minutes.textContent = String(mins).padStart(2, '0');
            els.seconds.textContent = String(secs).padStart(2, '0');
            const progress = state.totalSeconds > 0 ? (state.totalSeconds - state.remainingSeconds) / state.totalSeconds : 0;
            const offset = CIRCUMFERENCE * (1 - progress);
            els.progress.style.strokeDasharray = CIRCUMFERENCE;
            els.progress.style.strokeDashoffset = offset;
        }
    }

    function updateTodayTotal() {
        const totalMins = Storage.getTodayMinutes();
        els.todayTotal.textContent = Storage.formatMinutes(totalMins);
    }

    function showQuote() { els.quoteDisplay.textContent = Quotes.getRandom(); }

    function populateSubjects() {
        const subjects = Storage.getSubjects();
        els.subjectSelect.innerHTML = '';
        subjects.forEach(s => {
            const opt = document.createElement('option');
            opt.value = s.id; opt.textContent = s.name;
            els.subjectSelect.appendChild(opt);
        });
    }

    function refresh() {
        if (state.mode !== 'stopwatch') loadSettings();
        if (!state.running && !state.paused) updateDisplay();
        populateSubjects();
        updateTodayTotal();
    }

    return { init, refresh, populateSubjects };
})();

