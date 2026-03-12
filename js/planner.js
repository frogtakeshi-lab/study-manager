/* =============================================
   Study Planner - Weekly Calendar
   ============================================= */
const Planner = (() => {
    let weekOffset = 0;
    let els = {};

    function init() {
        els = {
            date: document.getElementById('plan-date'),
            subject: document.getElementById('plan-subject'),
            duration: document.getElementById('plan-duration'),
            memo: document.getElementById('plan-memo'),
            addBtn: document.getElementById('plan-add-btn'),
            prevWeek: document.getElementById('plan-prev-week'),
            nextWeek: document.getElementById('plan-next-week'),
            weekLabel: document.getElementById('plan-week-label'),
            week: document.getElementById('planner-week'),
        };

        // Set default date to today
        els.date.value = Storage.getDateString(new Date());

        els.addBtn.addEventListener('click', addPlan);
        els.memo.addEventListener('keydown', e => { if (e.key === 'Enter') addPlan(); });
        els.prevWeek.addEventListener('click', () => { weekOffset--; renderWeek(); });
        els.nextWeek.addEventListener('click', () => { weekOffset++; renderWeek(); });

        renderWeek();
    }

    function addPlan() {
        const date = els.date.value;
        const subjectId = els.subject.value;
        const duration = parseInt(els.duration.value) || 60;
        const memo = els.memo.value.trim();
        if (!date) return;

        const plans = Storage.getPlans();
        plans.push({
            id: 'plan_' + Date.now(),
            date, subjectId, duration, memo,
        });
        Storage.savePlans(plans);
        els.memo.value = '';
        renderWeek();
        showToast('予定を追加しました');
    }

    function deletePlan(id) {
        let plans = Storage.getPlans();
        plans = plans.filter(p => p.id !== id);
        Storage.savePlans(plans);
        renderWeek();
    }

    function renderWeek() {
        const today = new Date();
        const todayStr = Storage.getDateString(today);
        const monday = new Date(today);
        monday.setDate(today.getDate() - today.getDay() + 1 + weekOffset * 7);

        const subjects = Storage.getSubjects();
        const plans = Storage.getPlans();
        const dayLabels = ['月', '火', '水', '木', '金', '土', '日'];

        // Week label
        const endOfWeek = new Date(monday);
        endOfWeek.setDate(monday.getDate() + 6);
        const fmt = d => `${d.getMonth() + 1}/${d.getDate()}`;
        els.weekLabel.textContent = `${fmt(monday)} ～ ${fmt(endOfWeek)}`;

        let html = '';
        for (let i = 0; i < 7; i++) {
            const d = new Date(monday);
            d.setDate(monday.getDate() + i);
            const ds = Storage.getDateString(d);
            const isToday = ds === todayStr;
            const dayPlans = plans.filter(p => p.date === ds);

            html += `<div class="planner-day ${isToday ? 'today' : ''}">`;
            html += `<div class="planner-day-header"><span>${dayLabels[i]}</span><span class="planner-day-date">${d.getDate()}</span></div>`;

            dayPlans.forEach(p => {
                const subj = subjects.find(s => s.id === p.subjectId) || { name: '一般', color: '#6366f1' };
                html += `<div class="planner-event" style="background:${subj.color}" title="${esc(p.memo || subj.name)} (${p.duration}分)">
                    <span>${esc(p.memo || subj.name)} ${p.duration}分</span>
                    <button class="planner-event-delete" onclick="Planner.deletePlan('${p.id}')">✕</button>
                </div>`;
            });

            html += '</div>';
        }
        els.week.innerHTML = html;
    }

    function populateSubjects() {
        const subjects = Storage.getSubjects();
        els.subject.innerHTML = subjects.map(s =>
            `<option value="${s.id}">${s.name}</option>`
        ).join('');
    }

    function refresh() { populateSubjects(); renderWeek(); }

    function esc(s) { const d = document.createElement('div'); d.textContent = s; return d.innerHTML; }

    return { init, refresh, deletePlan };
})();
