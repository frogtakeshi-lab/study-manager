/* =============================================
   App - SPA Routing, Theme, BGM, PWA
   ============================================= */

const App = (() => {
    let els = {};

    function init() {
        els = {
            navItems: document.querySelectorAll('.nav-item'),
            pages: document.querySelectorAll('.page'),
            darkModeToggle: document.getElementById('dark-mode-toggle'),
            darkModeIcon: document.querySelector('#dark-mode-toggle .dark-mode-icon'),
            bgmToggle: document.getElementById('bgm-toggle'),
            bgmIcon: document.getElementById('bgm-icon'),
            hamburger: document.getElementById('hamburger-btn'),
            sidebar: document.getElementById('sidebar'),
            overlay: document.getElementById('sidebar-overlay'),
        };

        // Theme
        initTheme();

        // Request notification permission
        Notifier.requestPermission();

        // Initialize all modules
        Timer.init();
        Flashcards.init();
        Planner.init();
        Habits.init();
        Notes.init();
        Dashboard.init();
        Todo.init();
        Settings.init();

        // Populate subjects everywhere
        Timer.populateSubjects();
        Todo.refresh();
        Planner.refresh();
        Notes.refresh();

        // SPA navigation
        els.navItems.forEach(item => {
            item.addEventListener('click', () => {
                navigateTo(item.dataset.page);
                closeSidebar(); // Close on mobile
            });
        });

        // Dark mode
        els.darkModeToggle.addEventListener('click', toggleDarkMode);

        // BGM toggle
        els.bgmToggle.addEventListener('click', toggleBGM);

        // Mobile hamburger menu
        if (els.hamburger) {
            els.hamburger.addEventListener('click', toggleSidebar);
        }
        if (els.overlay) {
            els.overlay.addEventListener('click', closeSidebar);
        }

        // Register Service Worker (PWA)
        registerServiceWorker();
    }

    function navigateTo(pageId) {
        els.navItems.forEach(item => item.classList.toggle('active', item.dataset.page === pageId));
        els.pages.forEach(page => page.classList.toggle('active', page.id === 'page-' + pageId));

        // Refresh on navigate
        switch (pageId) {
            case 'dashboard': setTimeout(() => Dashboard.refresh(), 50); break;
            case 'timer': Timer.refresh(); break;
            case 'todo': Todo.refresh(); break;
            case 'flashcards': Flashcards.refresh(); break;
            case 'planner': Planner.refresh(); break;
            case 'habits': Habits.refresh(); break;
            case 'notes': Notes.refresh(); break;
        }
    }

    function initTheme() {
        const theme = Storage.getTheme();
        document.documentElement.setAttribute('data-theme', theme);
        updateThemeIcon(theme);
    }

    function toggleDarkMode() {
        const current = document.documentElement.getAttribute('data-theme');
        const next = current === 'dark' ? 'light' : 'dark';
        document.documentElement.setAttribute('data-theme', next);
        Storage.setTheme(next);
        updateThemeIcon(next);
        setTimeout(() => Dashboard.refresh(), 100);
    }

    function updateThemeIcon(theme) {
        els.darkModeIcon.textContent = theme === 'dark' ? '☀️' : '🌙';
    }

    function toggleBGM() {
        const settings = Storage.getSettings();
        const type = settings.bgmType || 'none';
        if (type === 'none') {
            showToast('設定からBGMの種類を選択してください');
            return;
        }
        const isNowPlaying = BGM.toggle(type, settings.bgmVolume);
        els.bgmToggle.classList.toggle('active', isNowPlaying);
        els.bgmIcon.textContent = isNowPlaying ? '🔊' : '🔇';
    }

    // --- Mobile sidebar ---
    function toggleSidebar() {
        els.sidebar.classList.toggle('open');
        els.overlay.classList.toggle('active');
        els.hamburger.classList.toggle('active');
    }

    function closeSidebar() {
        els.sidebar.classList.remove('open');
        els.overlay.classList.remove('active');
        els.hamburger.classList.remove('active');
    }

    // --- PWA Service Worker ---
    function registerServiceWorker() {
        if ('serviceWorker' in navigator) {
            navigator.serviceWorker.register('./sw.js').then((reg) => {
                console.log('SW registered:', reg.scope);
            }).catch((err) => {
                console.log('SW registration skipped:', err.message);
            });
        }
    }

    return { init };
})();

document.addEventListener('DOMContentLoaded', App.init);

