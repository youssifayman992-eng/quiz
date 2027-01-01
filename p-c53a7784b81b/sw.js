const CACHE = 'quiz-shell-v2';
const SHELL = ['./', './index.html', './reader.html', './manifest.webmanifest', './icon-192.png', './icon-512.png', './icon-512-maskable.png'];

self.addEventListener('install', (event) => {
    event.waitUntil(
        caches.open(CACHE).then((cache) => cache.addAll(SHELL)).then(() => self.skipWaiting()),
    );
});

self.addEventListener('activate', (event) => {
    event.waitUntil(
        caches.keys()
            .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
            .then(() => self.clients.claim()),
    );
});

self.addEventListener('fetch', (event) => {
    const request = event.request;
    if (request.method !== 'GET') return;

    if (request.mode === 'navigate') {
        event.respondWith(
            fetch(request)
                .then((response) => {
                    const copy = response.clone();
                    caches.open(CACHE).then((cache) => cache.put(request, copy));
                    return response;
                })
                .catch(() =>
                    caches.match(request).then((hit) => {
                        if (hit) return hit;
                        // booklet reader falls back to the reader, anything else to the app
                        if (request.url.indexOf('reader.html') !== -1) return caches.match('./reader.html');
                        return caches.match('./index.html');
                    }),
                ),
        );
        return;
    }

    event.respondWith(
        caches.match(request, { ignoreSearch: true }).then(
            (hit) =>
                hit ||
                fetch(request)
                    .then((response) => {
                        if (response && response.ok) {
                            const copy = response.clone();
                            caches.open(CACHE).then((cache) => cache.put(request, copy));
                        }
                        return response;
                    })
                    .catch(() => caches.match('./index.html')),
        ),
    );
});
