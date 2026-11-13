// Service Worker — Excel Formula Practice Generator dan kursus VBA interaktif
// Sama seperti apps/accounting/sw.js: precache halaman utama, lalu
// cache-as-you-go untuk file lokal (js/css/data/vendor — same-origin jadi otomatis tercakup).

const CACHE_NAME = 'sim-excel-shell-v30-ui-r151'; // bumped: use lazy ExcelJS loader while retaining offline cache

const APP_SHELL_LOCAL = [
    './',
    './index.html',
    './css/style.css',
    './css/responsive.css',
    '../../vendor/fonts/fonts.css',
    '../../vendor/fonts/inter-latin-ext.woff2',
    '../../vendor/fonts/inter-latin.woff2',
    '../../vendor/fonts/jetbrains-mono-latin-ext.woff2',
    '../../vendor/fonts/jetbrains-mono-latin.woff2',
    './vendor/exceljs/exceljs.min.js',
    './js/export/exercise-workbook-writer.js',
    './js/generator-ui.js',
    './data/knowledge-excel.js',
    '../../js/shared/bls-dialog.js',
    '../../js/shared/knowledge-button.js',
    '../../js/shared/sw-register.js',
    '../../js/shared/mobile-tabs.js',
    '../../js/shared/a11y-tables.js',
    './interactive/index.html',
    './interactive/js/app.js',
    './interactive/css/style.css'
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
