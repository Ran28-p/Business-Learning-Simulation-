// Service Worker — SQL & Power Query Learning Simulator
// Sama seperti modul lain: precache halaman utama, lalu cache-as-you-go.
// Penting untuk modul ini: vendor/sql-js/sql-wasm.wasm (file WASM SQLite)
// ikut tercache otomatis begitu dipakai pertama kali, jadi kunjungan
// berikutnya tidak perlu network untuk mengaktifkan SQL engine-nya.

const CACHE_NAME = 'sim-sqlpq-shell-v23-gamelan'; // bumped: shared Gamelan background music

const APP_SHELL_LOCAL = [
    './',
    './index.html',
    './css/style.css',
    '../../vendor/fonts/fonts.css',
    '../../vendor/fonts/inter-latin-ext.woff2',
    '../../vendor/fonts/inter-latin.woff2',
    '../../vendor/fonts/jetbrains-mono-latin-ext.woff2',
    '../../vendor/fonts/jetbrains-mono-latin.woff2',
    './vendor/xlsx/xlsx.full.min.js',
    './data/knowledge-sqlpq.js',
    './js/dataset-generator.js',
    './js/relational-dataset.js',
    './js/sql-engine.js',
    './js/grading-engine.js',
    './js/question-bank.js',
    './js/sql-pembahasan.js',
    './js/curriculum-sql.js',
    './js/curriculum-pq.js',
    './js/powerquery-engine.js',
    './js/cheatsheet-data.js',
    './js/projects-data.js',
    './js/pq-practice-data.js',
    './js/progress-manager.js',
    './js/ui-helpers.js',
    './js/app.js',
    './js/app-dataset.js',
    './js/app-sql.js',
    './js/app-pq.js',
    './js/app-challenge.js',
    '../../js/shared/mobile-tabs.js',
    '../../js/shared/knowledge-button.js',
    '../../js/shared/sw-register.js',
    './assets/bg-sql.jpg',
    '../../assets/audio/backsound-gamelan.mp3',
    '../../js/shared/bg-music.js'
];

self.addEventListener('install', (event) => {
    self.skipWaiting();
    event.waitUntil(
        caches.open(CACHE_NAME).then((cache) => cache.addAll(APP_SHELL_LOCAL))
    );
});

self.addEventListener('activate', (event) => {
    event.waitUntil(
        caches.keys()
            .then((keys) =>
                Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
            )
            .then(() => self.clients.claim())
    );
});

self.addEventListener('fetch', (event) => {
    const url = new URL(event.request.url);

    const isOwnOrigin = url.origin === self.location.origin;
    if (event.request.method !== 'GET' || !isOwnOrigin) {
        return;
    }

    const isScriptOrStyle =
        url.pathname.endsWith('.js') ||
        url.pathname.endsWith('.css') ||
        url.pathname.includes('/js/') ||
        url.pathname.includes('/css/') ||
        event.request.mode === 'navigate' ||
        event.request.headers.get('accept')?.includes('text/html');

    if (isScriptOrStyle) {
        event.respondWith(
            fetch(event.request)
                .then((networkResponse) => {
                    if (networkResponse && networkResponse.status === 200) {
                        const clone = networkResponse.clone();
                        caches.open(CACHE_NAME).then((cache) => cache.put(event.request, clone));
                    }
                    return networkResponse;
                })
                .catch(() => caches.match(event.request))
        );
        return;
    }

    event.respondWith(
        caches.match(event.request).then((cached) => {
            const fetchPromise = fetch(event.request)
                .then((networkResponse) => {
                    if (networkResponse && networkResponse.status === 200) {
                        const clone = networkResponse.clone();
                        caches.open(CACHE_NAME).then((cache) => cache.put(event.request, clone));
                    }
                    return networkResponse;
                })
                .catch(() => cached);

            return cached || fetchPromise;
        })
    );
});
