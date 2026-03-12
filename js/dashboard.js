/* =============================================
   Dashboard - Charts, Heatmap, Stats, Timeline, Reports
   ============================================= */

const Dashboard = (() => {
    let els = {};

    function init() {
        els = {
            statToday: document.getElementById('stat-today'),
            statWeek: document.getElementById('stat-week'),
            statStreak: document.getElementById('stat-streak'),
            statGoal: document.getElementById('stat-goal'),
            goalFill: document.getElementById('goal-progress-fill'),
            goalText: document.getElementById('goal-progress-text'),
            weeklyChart: document.getElementById('weekly-chart'),
            subjectChart: document.getElementById('subject-chart'),
            heatmapContainer: document.getElementById('heatmap-container'),
            // Dashboard tabs
            dashTabs: document.querySelectorAll('.dash-tab'),
            dashPanels: document.querySelectorAll('.dash-panel'),
            // Timeline
            timelineDate: document.getElementById('timeline-date'),
            timelineFilter: document.getElementById('timeline-subject-filter'),
            timelineList: document.getElementById('timeline-list'),
            // Reports
            reportContent: document.getElementById('report-content'),
            reportMonthBtn: document.getElementById('report-month'),
            reportYearBtn: document.getElementById('report-year'),
            reportMonthSelect: document.getElementById('report-month-select'),
        };

        // Dashboard tab switching
        els.dashTabs.forEach(tab => {
            tab.addEventListener('click', () => {
                els.dashTabs.forEach(t => t.classList.toggle('active', t === tab));
                els.dashPanels.forEach(p => p.classList.toggle('active', p.id === 'dpanel-' + tab.dataset.dtab));
                if (tab.dataset.dtab === 'timeline') renderTimeline();
                if (tab.dataset.dtab === 'reports') renderReport();
            });
        });

        // Timeline controls
        els.timelineDate.value = Storage.getDateString(new Date());
        els.timelineDate.addEventListener('change', renderTimeline);
        els.timelineFilter.addEventListener('change', renderTimeline);

        // Reports
        populateMonthSelect();
        els.reportMonthBtn.addEventListener('click', () => {
            els.reportMonthBtn.className = 'btn btn-sm btn-primary';
            els.reportYearBtn.className = 'btn btn-sm btn-ghost';
            els.reportMonthSelect.style.display = '';
            renderReport();
        });
        els.reportYearBtn.addEventListener('click', () => {
            els.reportYearBtn.className = 'btn btn-sm btn-primary';
            els.reportMonthBtn.className = 'btn btn-sm btn-ghost';
            els.reportMonthSelect.style.display = 'none';
            renderReport();
        });
        els.reportMonthSelect.addEventListener('change', renderReport);
    }

    function refresh() {
        updateSummary();
        drawWeeklyChart();
        drawSubjectChart();
        drawHeatmap();
        populateTimelineFilter();
    }

    // --- Summary Stats ---
    function updateSummary() {
        const today = new Date();
        const todayStr = Storage.getDateString(today);
        const settings = Storage.getSettings();
        const todayMins = Storage.getTodayMinutes();
        els.statToday.textContent = Storage.formatMinutes(todayMins);

        const goalPct = settings.dailyGoalMinutes > 0 ? Math.min(100, Math.round(todayMins / settings.dailyGoalMinutes * 100)) : 0;
        els.statGoal.textContent = goalPct + '%';
        els.goalFill.style.width = goalPct + '%';
        els.goalText.textContent = `${Math.round(todayMins)} / ${settings.dailyGoalMinutes} 分`;

        const weekStart = new Date(today); weekStart.setDate(today.getDate() - today.getDay());
        const weekRecords = Storage.getRecordsByDateRange(Storage.getDateString(weekStart), todayStr);
        els.statWeek.textContent = Storage.formatMinutes(weekRecords.reduce((s, r) => s + r.minutes, 0));

        let streak = 0;
        const checkDate = new Date(today);
        while (true) {
            const ds = Storage.getDateString(checkDate);
            if (Storage.getRecordsByDate(ds).length > 0) { streak++; checkDate.setDate(checkDate.getDate() - 1); } else break;
        }
        els.statStreak.textContent = streak + '日';
    }

    // --- Weekly Bar Chart ---
    function drawWeeklyChart() {
        const canvas = els.weeklyChart;
        const ctx = canvas.getContext('2d');
        const dpr = window.devicePixelRatio || 1;
        canvas.width = canvas.clientWidth * dpr; canvas.height = canvas.clientHeight * dpr;
        ctx.scale(dpr, dpr);
        const w = canvas.clientWidth, h = canvas.clientHeight;
        ctx.clearRect(0, 0, w, h);

        const today = new Date();
        const days = [];
        const dayLabels = ['日', '月', '火', '水', '木', '金', '土'];
        for (let i = 6; i >= 0; i--) {
            const d = new Date(today); d.setDate(today.getDate() - i);
            const dateStr = Storage.getDateString(d);
            const mins = Storage.getRecordsByDate(dateStr).reduce((s, r) => s + r.minutes, 0);
            days.push({ label: dayLabels[d.getDay()], minutes: mins });
        }

        const maxVal = Math.max(60, ...days.map(d => d.minutes));
        const pad = { top: 20, right: 20, bottom: 40, left: 50 };
        const chartW = w - pad.left - pad.right, chartH = h - pad.top - pad.bottom;
        const barW = chartW / days.length * 0.5, gap = chartW / days.length;
        const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
        const textClr = isDark ? '#94a3b8' : '#64748b';
        const gridClr = isDark ? 'rgba(148,163,184,0.1)' : 'rgba(100,116,139,0.1)';

        ctx.font = '12px Inter, Noto Sans JP, sans-serif';
        ctx.strokeStyle = gridClr; ctx.lineWidth = 1;
        for (let i = 0; i <= 4; i++) {
            const y = pad.top + chartH - (chartH / 4) * i;
            ctx.beginPath(); ctx.moveTo(pad.left, y); ctx.lineTo(w - pad.right, y); ctx.stroke();
            ctx.fillStyle = textClr; ctx.textAlign = 'right';
            ctx.fillText(Math.round(maxVal / 4 * i) + '分', pad.left - 8, y + 4);
        }

        days.forEach((day, i) => {
            const x = pad.left + gap * i + (gap - barW) / 2;
            const barH = (day.minutes / maxVal) * chartH;
            const y = pad.top + chartH - barH;
            const grad = ctx.createLinearGradient(x, y, x, pad.top + chartH);
            grad.addColorStop(0, '#6366f1'); grad.addColorStop(1, '#8b5cf6');
            ctx.fillStyle = grad;
            const r = Math.min(barW / 2, 6);
            ctx.beginPath(); ctx.moveTo(x, pad.top + chartH); ctx.lineTo(x, y + r);
            ctx.quadraticCurveTo(x, y, x + r, y); ctx.lineTo(x + barW - r, y);
            ctx.quadraticCurveTo(x + barW, y, x + barW, y + r); ctx.lineTo(x + barW, pad.top + chartH);
            ctx.closePath(); ctx.fill();
            ctx.fillStyle = textClr; ctx.textAlign = 'center';
            ctx.fillText(day.label, x + barW / 2, h - pad.bottom + 20);
            if (day.minutes > 0) {
                ctx.fillStyle = isDark ? '#e2e8f0' : '#1a1a2e';
                ctx.font = 'bold 11px Inter, sans-serif';
                ctx.fillText(day.minutes + '分', x + barW / 2, y - 6);
                ctx.font = '12px Inter, Noto Sans JP, sans-serif';
            }
        });
    }

    // --- Subject Donut Chart ---
    function drawSubjectChart() {
        const canvas = els.subjectChart;
        const ctx = canvas.getContext('2d');
        const dpr = window.devicePixelRatio || 1;
        canvas.width = canvas.clientWidth * dpr; canvas.height = canvas.clientHeight * dpr;
        ctx.scale(dpr, dpr);
        const w = canvas.clientWidth, h = canvas.clientHeight;
        ctx.clearRect(0, 0, w, h);

        const records = Storage.getRecords(), subjects = Storage.getSubjects();
        const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
        const textClr = isDark ? '#e2e8f0' : '#1a1a2e';
        const subMap = {};
        records.forEach(r => { subMap[r.subjectId] = (subMap[r.subjectId] || 0) + r.minutes; });
        const entries = Object.entries(subMap).map(([id, mins]) => {
            const s = subjects.find(s => s.id === id) || { name: id, color: '#6366f1' };
            return { name: s.name, color: s.color, minutes: mins };
        }).sort((a, b) => b.minutes - a.minutes);

        if (entries.length === 0) {
            ctx.fillStyle = isDark ? '#64748b' : '#94a3b8';
            ctx.font = '14px Inter, Noto Sans JP, sans-serif'; ctx.textAlign = 'center';
            ctx.fillText('まだ記録がありません', w / 2, h / 2); return;
        }

        const total = entries.reduce((s, e) => s + e.minutes, 0);
        const cx = w * 0.35, cy = h / 2;
        const outerR = Math.min(cx - 20, cy - 20), innerR = outerR * 0.6;
        let startAngle = -Math.PI / 2;
        entries.forEach(e => {
            const sl = (e.minutes / total) * Math.PI * 2;
            ctx.beginPath(); ctx.arc(cx, cy, outerR, startAngle, startAngle + sl);
            ctx.arc(cx, cy, innerR, startAngle + sl, startAngle, true);
            ctx.closePath(); ctx.fillStyle = e.color; ctx.fill();
            startAngle += sl;
        });
        ctx.fillStyle = textClr; ctx.font = 'bold 18px Inter'; ctx.textAlign = 'center';
        ctx.fillText(Storage.formatMinutes(total), cx, cy - 4);
        ctx.font = '12px Inter, Noto Sans JP'; ctx.fillStyle = isDark ? '#94a3b8' : '#64748b';
        ctx.fillText('合計', cx, cy + 16);

        let ly = 30;
        entries.forEach(e => {
            ctx.fillStyle = e.color; ctx.fillRect(w * 0.65, ly, 14, 14);
            ctx.fillStyle = textClr; ctx.font = '13px Inter, Noto Sans JP'; ctx.textAlign = 'left';
            ctx.fillText(`${e.name}  ${Storage.formatMinutes(e.minutes)}`, w * 0.65 + 22, ly + 12);
            ly += 28;
        });
    }

    // --- Heatmap ---
    function drawHeatmap() {
        const container = els.heatmapContainer; container.innerHTML = '';
        const today = new Date(), records = Storage.getRecords();
        const dateMap = {}; records.forEach(r => { dateMap[r.date] = (dateMap[r.date] || 0) + r.minutes; });
        const startDate = new Date(today); startDate.setDate(today.getDate() - 364);
        startDate.setDate(startDate.getDate() - startDate.getDay());
        const maxMins = Math.max(60, ...Object.values(dateMap));
        const current = new Date(startDate);
        while (current <= today) {
            const ds = Storage.getDateString(current);
            const mins = dateMap[ds] || 0;
            const cell = document.createElement('div');
            cell.className = 'heatmap-day'; cell.title = `${ds}: ${mins}分`;
            if (mins === 0) cell.style.background = 'var(--heatmap-0)';
            else if (mins < maxMins * 0.25) cell.style.background = 'var(--heatmap-1)';
            else if (mins < maxMins * 0.5) cell.style.background = 'var(--heatmap-2)';
            else if (mins < maxMins * 0.75) cell.style.background = 'var(--heatmap-3)';
            else cell.style.background = 'var(--heatmap-4)';
            container.appendChild(cell);
            current.setDate(current.getDate() + 1);
        }
    }

    // --- Timeline ---
    function populateTimelineFilter() {
        const subjects = Storage.getSubjects();
        els.timelineFilter.innerHTML = '<option value="all">すべて</option>' +
            subjects.map(s => `<option value="${s.id}">${s.name}</option>`).join('');
    }

    function renderTimeline() {
        const dateStr = els.timelineDate.value;
        const filterSubject = els.timelineFilter.value;
        let records = Storage.getRecordsByDate(dateStr);
        if (filterSubject !== 'all') records = records.filter(r => r.subjectId === filterSubject);
        const subjects = Storage.getSubjects();

        if (records.length === 0) {
            els.timelineList.innerHTML = '<div class="timeline-empty">📅 この日の記録はありません</div>';
            return;
        }

        // Sort by timestamp
        records.sort((a, b) => (a.timestamp || '').localeCompare(b.timestamp || ''));
        els.timelineList.innerHTML = records.map(r => {
            const subj = subjects.find(s => s.id === r.subjectId) || { name: '一般', color: '#6366f1' };
            const time = r.timestamp ? new Date(r.timestamp).toLocaleTimeString('ja-JP', { hour: '2-digit', minute: '2-digit' }) : '--:--';
            return `<div class="timeline-item">
                <span class="timeline-time">${time}</span>
                <div class="timeline-content">
                    <span class="timeline-subject" style="color:${subj.color}">${subj.name}</span>
                    <span class="timeline-duration">${r.minutes}分</span>
                </div>
            </div>`;
        }).join('');
    }

    // --- Reports ---
    function populateMonthSelect() {
        const now = new Date();
        let html = '';
        for (let i = 0; i < 12; i++) {
            const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
            const val = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
            const label = `${d.getFullYear()}年${d.getMonth() + 1}月`;
            html += `<option value="${val}">${label}</option>`;
        }
        els.reportMonthSelect.innerHTML = html;
    }

    function renderReport() {
        const isYear = els.reportYearBtn.className.includes('btn-primary');
        const records = Storage.getRecords();
        const subjects = Storage.getSubjects();
        let filtered;

        if (isYear) {
            const year = new Date().getFullYear();
            filtered = records.filter(r => r.date.startsWith(year));
        } else {
            const monthVal = els.reportMonthSelect.value;
            filtered = records.filter(r => r.date.startsWith(monthVal));
        }

        const totalMins = filtered.reduce((s, r) => s + r.minutes, 0);
        const uniqueDays = [...new Set(filtered.map(r => r.date))].length;
        const avgPerDay = uniqueDays > 0 ? Math.round(totalMins / uniqueDays) : 0;

        // Per subject
        const subMap = {};
        filtered.forEach(r => { subMap[r.subjectId] = (subMap[r.subjectId] || 0) + r.minutes; });
        const subEntries = Object.entries(subMap).map(([id, mins]) => {
            const s = subjects.find(s => s.id === id) || { name: id, color: '#6366f1' };
            return { name: s.name, color: s.color, minutes: mins };
        }).sort((a, b) => b.minutes - a.minutes);

        els.reportContent.innerHTML = `
            <div class="report-card">
                <h3>📊 ${isYear ? '年間' : '月間'}サマリー</h3>
                <div class="report-stat-grid">
                    <div class="report-stat"><span class="report-stat-value">${Storage.formatMinutes(totalMins)}</span><span class="report-stat-label">合計勉強時間</span></div>
                    <div class="report-stat"><span class="report-stat-value">${uniqueDays}日</span><span class="report-stat-label">勉強した日数</span></div>
                    <div class="report-stat"><span class="report-stat-value">${Storage.formatMinutes(avgPerDay)}</span><span class="report-stat-label">1日平均</span></div>
                    <div class="report-stat"><span class="report-stat-value">${filtered.length}</span><span class="report-stat-label">セッション数</span></div>
                </div>
            </div>
            <div class="report-card">
                <h3>📖 科目別内訳</h3>
                ${subEntries.length === 0 ? '<p class="text-muted">記録がありません</p>' :
                subEntries.map(e => `<div class="habit-streak-item">
                        <span style="min-width:100px;color:${e.color};font-weight:600">${e.name}</span>
                        <div class="habit-streak-bar"><div class="habit-streak-fill" style="width:${totalMins > 0 ? Math.round(e.minutes / totalMins * 100) : 0}%;background:${e.color}"></div></div>
                        <span class="habit-streak-label">${Storage.formatMinutes(e.minutes)}</span>
                    </div>`).join('')}
            </div>
        `;
    }

    return { init, refresh };
})();
