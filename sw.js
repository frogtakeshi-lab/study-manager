// StudyFlow Service Worker - Cache-first for offline support
const CACHE_NAME = 'studyflow-v2';
const ASSETS = [
    './',
    './index.html',
    './manifest.json',
    './css/style.css',
    './css/timer.css',
    './css/dashboard.css',
    './css/todo.css',
    './css/settings.css',
    './css/flashcards.css',
    './css/planner.css',
    './css/habits.css',
    './css/notes.css',
    './css/mobile.css',
    './js/quotes.js',
    './js/storage.js',
    './js/notifications.js',
    './js/bgm.js',
    './js/timer.js',
    './js/flashcards.js',
    './js/planner.js',
    './js/habits.js',
    './js/notes.js',
    './js/dashboard.js',
    './js/todo.js',
    './js/settings.js',
    './js/app.js',
    './icons/icon-192.png',
    './icons/icon-512.png',
];

// Install: cache all assets
self.addEventListener('install', (e) => {
    e.waitUntil(
        caches.open(CACHE_NAME).then((cache) => cache.addAll(ASSETS))
    );
    self.skipWaiting();
});

// Activate: clean old caches
self.addEventListener('activate', (e) => {
    e.waitUntil(
        caches.keys().then((keys) =>
            Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
        )
    );
    self.clients.claim();
});

// Fetch: cache-first, fallback to network
self.addEventListener('fetch', (e) => {
    // Skip non-GET and cross-origin
    if (e.request.method !== 'GET') return;
    if (!e.request.url.startsWith(self.location.origin)) return;

    e.respondWith(
        caches.match(e.request).then((cached) => {
            if (cached) {
                // Return cache, update in background
                const fetchPromise = fetch(e.request).then((response) => {
                    if (response && response.status === 200) {
                        const clone = response.clone();
                        caches.open(CACHE_NAME).then((cache) => cache.put(e.request, clone));
                    }
                    return response;
                }).catch(() => { });
                return cached;
            }
            return fetch(e.request).then((response) => {
                if (response && response.status === 200) {
                    const clone = response.clone();
                    caches.open(CACHE_NAME).then((cache) => cache.put(e.request, clone));
                }
                return response;
            });
        })
    );
});
