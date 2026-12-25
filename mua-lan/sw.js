// Offline play for Múa Lân only. Several games share this origin, so nothing outside this folder is touched.
const VERSION = 'a09d39c95f', PREFIX = 'mua-lan-', CACHE = PREFIX + VERSION;
const FILES = ['./index.html', './manifest.webmanifest', './icon-180.png', './icon-192.png', './icon-512.png', './icon-mask-512.png'];
const PAGE = new URL('./index.html', self.location).href;

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES.map((f) => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith(PREFIX) && k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});

// The page: newest from the network if it answers soon, else the copy kept here.
async function page(e) {
  const cache = await caches.open(CACHE);
  const net = fetch(PAGE, { cache: 'no-cache' }).then(async (r) => { if (r.ok) await cache.put(PAGE, r.clone()); return r; });
  e.waitUntil(net.catch(() => undefined));
  const late = new Promise((ok) => setTimeout(ok, 2500));
  const first = await Promise.race([net.catch(() => null), late]);
  if (first && first.ok) return first;
  return (await cache.match(PAGE)) ?? net;
}
self.addEventListener('fetch', (e) => {
  const q = e.request, u = new URL(q.url), root = new URL('./', self.location);
  if (q.method !== 'GET' || u.origin !== root.origin || !u.pathname.startsWith(root.pathname)) return;
  if (q.mode === 'navigate' || u.href.split(/[?#]/)[0] === PAGE) { e.respondWith(page(e)); return; }
  e.respondWith(caches.open(CACHE).then(async (c) => (await c.match(q, { ignoreSearch: true })) ?? fetch(q)));
});
