/* =============================================
   ToDo List
   ============================================= */

const Todo = (() => {
    let currentFilter = 'all';
    let els = {};

    function init() {
        els = {
            input: document.getElementById('todo-input'),
            subjectSelect: document.getElementById('todo-subject-select'),
            prioritySelect: document.getElementById('todo-priority-select'),
            addBtn: document.getElementById('todo-add-btn'),
            list: document.getElementById('todo-list'),
            count: document.getElementById('todo-count'),
            clearBtn: document.getElementById('todo-clear-completed'),
            filterBtns: document.querySelectorAll('.filter-btn'),
        };

        // Events
        els.addBtn.addEventListener('click', addTodo);
        els.input.addEventListener('keydown', (e) => {
            if (e.key === 'Enter') addTodo();
        });
        els.clearBtn.addEventListener('click', () => {
            Storage.clearCompletedTodos();
            render();
        });

        els.filterBtns.forEach(btn => {
            btn.addEventListener('click', () => {
                currentFilter = btn.dataset.filter;
                els.filterBtns.forEach(b => b.classList.toggle('active', b === btn));
                render();
            });
        });

        render();
    }

    function addTodo() {
        const text = els.input.value.trim();
        if (!text) return;
        const subjectId = els.subjectSelect.value;
        const priority = els.prioritySelect.value;
        Storage.addTodo(text, subjectId, priority);
        els.input.value = '';
        render();
    }

    function render() {
        const todos = Storage.getTodos();
        const subjects = Storage.getSubjects();

        let filtered = todos;
        if (currentFilter === 'active') filtered = todos.filter(t => !t.completed);
        if (currentFilter === 'completed') filtered = todos.filter(t => t.completed);

        if (filtered.length === 0) {
            els.list.innerHTML = `
                <div class="todo-empty">
                    <span class="todo-empty-icon">📝</span>
                    ${currentFilter === 'all' ? 'タスクを追加しよう！' :
                    currentFilter === 'active' ? '未完了のタスクはありません' :
                        '完了済みのタスクはありません'}
                </div>
            `;
        } else {
            els.list.innerHTML = filtered.map(todo => {
                const subj = subjects.find(s => s.id === todo.subjectId) || { name: '一般', color: '#6366f1' };
                return `
                    <div class="todo-item ${todo.completed ? 'completed' : ''}" data-id="${todo.id}">
                        <div class="todo-checkbox" onclick="Todo.toggle('${todo.id}')">${todo.completed ? '✓' : ''}</div>
                        <span class="todo-text">${escapeHtml(todo.text)}</span>
                        <span class="todo-tag" style="background: ${subj.color}">${subj.name}</span>
                        <span class="todo-priority ${todo.priority}" title="${getPriorityLabel(todo.priority)}"></span>
                        <button class="todo-delete" onclick="Todo.remove('${todo.id}')" title="削除">✕</button>
                    </div>
                `;
            }).join('');
        }

        // Count
        const activeCount = todos.filter(t => !t.completed).length;
        els.count.textContent = `${activeCount} 個の未完了タスク`;
    }

    function toggle(id) {
        Storage.toggleTodo(id);
        render();
    }

    function remove(id) {
        Storage.removeTodo(id);
        render();
    }

    function populateSubjects() {
        const subjects = Storage.getSubjects();
        els.subjectSelect.innerHTML = '';
        subjects.forEach(s => {
            const opt = document.createElement('option');
            opt.value = s.id;
            opt.textContent = s.name;
            els.subjectSelect.appendChild(opt);
        });
    }

    function refresh() {
        populateSubjects();
        render();
    }

    function getPriorityLabel(p) {
        return { high: '高', medium: '中', low: '低' }[p] || '中';
    }

    function escapeHtml(str) {
        const div = document.createElement('div');
        div.textContent = str;
        return div.innerHTML;
    }

    return { init, refresh, toggle, remove };
})();
