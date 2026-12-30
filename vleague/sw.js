// Mở được khi mất mạng. Chỉ đụng tới kho của chính trang này.
const CACHE = 'vleague-8b483e45', TEP = ['./', './426fb01eb0.bin', './manifest.webmanifest', './icon-180.png', './icon-192.png', './icon-512.png', './icon-maskable-512.png'];
self.addEventListener('install', (e) => e.waitUntil(caches.open(CACHE).then(async (c) => { for (const f of TEP) { const co = f.endsWith('.bin') && await caches.match(new URL(f, location.href).href); const r = co || await fetch(new Request(f, { cache: f === './' ? 'reload' : 'default' })); if (!r.ok) throw new Error(f); await c.put(f, r); } }).then(() => self.skipWaiting())));
self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith('vleague-') && k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url), g = new URL('./', location.href); if (e.request.method !== 'GET' || !u.href.startsWith(g.href)) return; const p = u.pathname.slice(g.pathname.length);
  if (p === '' || p === 'index.html') { e.respondWith((async () => { const co = await caches.match(g.href, { ignoreSearch: true }), m = fetch(e.request, { cache: 'no-cache' }); if (!co) return m; m.catch(() => {}); return Promise.race([m.then((r) => (r.ok ? r : co)).catch(() => co), new Promise((x) => setTimeout(() => x(co), 3000))]); })()); return; }
  if (TEP.includes('./' + p)) e.respondWith(caches.match(g.href + p).then((r) => r || fetch(e.request)));
});
