// Tò He, chơi được khi không có mạng.
const CACHE = 'to-he-30be18916fe3';
const FILES = ['./index.html', './icon-180.png', './icon-192.png', './icon-512.png', './icon-maskable-512.png', './manifest.webmanifest'];
self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES.map((f) => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  // Other games live on this origin: only our own old caches go.
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith('to-he-') && k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
async function page(req) {
  const cache = await caches.open(CACHE);
  // Pages are served with a cache time: ask the server itself, or an update would wait.
  const net = fetch(req.url, { cache: 'no-cache', credentials: 'same-origin' }).then((r) => {
    if (!r.ok) throw new Error('bad answer');
    return cache.put('./index.html', r.clone()).then(() => r);
  });
  net.catch(() => {});
  const late = new Promise((_, no) => setTimeout(() => no(new Error('slow')), 2500));
  try {
    return await Promise.race([net, late]);
  } catch {
    return (await cache.match('./index.html')) || net;
  }
}
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url);
  const home = new URL('./', self.location.href);
  if (e.request.method !== 'GET' || u.origin !== home.origin || !u.pathname.startsWith(home.pathname)) return;
  if (e.request.mode === 'navigate' || u.pathname === home.pathname || u.pathname.endsWith('/index.html')) e.respondWith(page(e.request));
  else e.respondWith(caches.open(CACHE).then((c) => c.match(e.request, { ignoreSearch: true })).then((r) => r || fetch(e.request)));
});
