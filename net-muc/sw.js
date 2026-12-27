// Chơi được khi mất mạng. Kho đệm mang tên riêng của trò này; các trò khác chung địa chỉ không bị đụng tới.
const TEN = 'net-muc-', KHO = TEN + '0899ab9756';
const FILES = ['./', './index.html', './manifest.webmanifest', './icon-180.png', './icon-192.png', './icon-512.png', './icon-maskable-512.png'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(KHO).then((c) => c.addAll(FILES.map((f) => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith(TEN) && k !== KHO).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});

/** Trang chính: thử mạng trước để nhận bản mới, quá 0,7 giây thì lấy trong kho; bản mới tới trễ vẫn được cất cho lần mở sau. */
async function page(e) {
  const c = await caches.open(KHO), saved = await c.match('./index.html');
  let cat = null; const net = fetch(e.request).then((r) => { if (r.ok) cat = c.put('./index.html', r.clone()); return r; });
  if (!saved) return net;
  e.waitUntil(net.then(() => cat).catch(() => {}));
  const wait = new Promise((ok) => setTimeout(() => ok(null), 700));
  try { const r = await Promise.race([net, wait]); return r && r.ok ? r : saved; } catch { return saved; }
}

self.addEventListener('fetch', (e) => {
  const req = e.request, url = new URL(req.url), root = new URL('./', self.location.href);
  if (req.method !== 'GET' || url.origin !== root.origin || !url.pathname.startsWith(root.pathname)) return;
  const rest = url.pathname.slice(root.pathname.length);
  if (rest === '' || rest === 'index.html') { e.respondWith(page(e)); return; }
  e.respondWith(caches.open(KHO).then(async (c) => (await c.match(req, { ignoreSearch: true })) ?? fetch(req)));
});
