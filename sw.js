const CACHE_PREFIX = 'xuhetx-pwa-';
const CACHE_NAME = `${CACHE_PREFIX}v1`;
const PRECACHE_URLS = [
    './',
    './index.html',
    './manifest.webmanifest',
    './static/css/style.css?v=20261007-loading-1',
    './static/css/root.css',
    './static/css/page.css?v=20261206-mobile-search-fixed-1',
    './static/js/pinyin_main.js',
    './static/js/page.js?v=20261123-recent-dates-1',
    './static/js/script.js?v=20261007-progressive-1',
    './static/data/announcements.json',
    './static/data/recent-updates.json',
    './static/fonts/Pacifico-Regular.ttf',
    './static/img/apple-touch-icon.png',
    './static/img/favicon.ico',
    './static/img/备用链接.svg',
    './static/img/插件.svg',
    './static/img/广1.png',
    './static/img/小黑.png',
    './static/img/android.svg',
    './static/img/AndroidiOS.svg',
    './static/img/AndroidiOSWeb.png',
    './static/img/background.jpg',
    './static/img/clash.svg',
    './static/img/edge.svg',
    './static/img/feihsu.svg',
    './static/img/github.png',
    './static/img/lanzouyun.png',
    './static/img/ios.svg',
    './static/img/mac.svg',
    './static/img/MacIOS.svg',
    './static/img/win.svg',
    './static/img/WinAndroid.svg',
    './static/img/WinAndroidiOS.svg',
    './static/img/WinLinux.png',
    './static/img/WinMac.svg',
    './static/img/WinWeb.png',
];

self.addEventListener('install', (event) => {
    event.waitUntil((async () => {
        const cache = await caches.open(CACHE_NAME);
        await cache.addAll(PRECACHE_URLS.map((url) => new Request(url, { cache: 'reload' })));
        await self.skipWaiting();
    })());
});

self.addEventListener('activate', (event) => {
    event.waitUntil((async () => {
        const keys = await caches.keys();
        await Promise.all(keys
            .filter((key) => key.startsWith(CACHE_PREFIX) && key !== CACHE_NAME)
            .map((key) => caches.delete(key)));
        await self.clients.claim();
    })());
});

self.addEventListener('fetch', (event) => {
    const request = event.request;
    const url = new URL(request.url);
    if (request.method !== 'GET' || url.origin !== self.location.origin) return;

    if (request.mode === 'navigate') {
        event.respondWith((async () => {
            try {
                const response = await fetch(request);
                if (response.ok) {
                    const cache = await caches.open(CACHE_NAME);
                    await cache.put('./index.html', response.clone());
                }
                return response;
            } catch {
                return (await caches.match(request))
                    || (await caches.match('./index.html'))
                    || Response.error();
            }
        })());
        return;
    }

    event.respondWith((async () => {
        const cached = await caches.match(request);
        if (cached) return cached;
        try {
            const response = await fetch(request);
            if (response.ok) {
                const cache = await caches.open(CACHE_NAME);
                await cache.put(request, response.clone());
            }
            return response;
        } catch {
            return Response.error();
        }
    })());
});
