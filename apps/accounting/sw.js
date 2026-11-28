// Service Worker — Simulator Akuntansi
// Tujuan: modul ini bisa dibuka lagi tanpa koneksi setelah kunjungan pertama.
// Strategi: precache halaman utama, lalu cache-as-you-go untuk file lokal
// lain yang diminta (css/js/data) — jadi tidak perlu daftar file manual yang
// gampang basi tiap kali ada file baru ditambahkan.

const CACHE_NAME = 'sim-accounting-shell-v26-gamelan'; // bumped: shared Gamelan background music

const APP_SHELL_LOCAL = [
    './',
    './index.html',
    './css/styles.css',
    '../../vendor/fonts/fonts.css',
    '../../vendor/fonts/inter-latin-ext.woff2',
    '../../vendor/fonts/inter-latin.woff2',
    '../../vendor/fonts/jetbrains-mono-latin-ext.woff2',
    '../../vendor/fonts/jetbrains-mono-latin.woff2',
    '../../vendor/introjs/intro.min.js',
    '../../vendor/introjs/introjs.min.css',
    './js/main.js',
    './data/knowledge-accounting.js',
    '../../js/shared/bls-dialog.js',
    '../../js/shared/a11y-tables.js',
    '../../js/shared/theme.js',
    '../../js/shared/knowledge-button.js',
    '../../js/shared/sw-register.js',
    './js/presentation/cycle-stepper.js',
    './assets/bg-accounting.avif',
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

    // JS/CSS shared & lokal: SELALU network-first agar update style/script langsung aktif.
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
