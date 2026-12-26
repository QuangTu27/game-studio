// Thành Phố Bỏ Túi: chơi được khi mất mạng. Chỉ đụng tới kho của chính mình (tên bắt đầu bằng thanh-pho).
const VER = '6ec7404767', CACHE = 'thanh-pho-' + VER;
const FILES = ['./', './manifest.webmanifest', './icon-192.png', './icon-180.png', './icon-512.png', './icon-maskable-512.png'];
self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => Promise.all(FILES.map((f) => fetch(new Request(f, { cache: 'reload' })).then((r) => (r.ok ? c.put(f, r) : undefined))))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith('thanh-pho-') && k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
/** Trang chính: hỏi mạng trước, quá 3 giây hoặc lỗi thì lấy bản đã cất. */
async function page(req) {
  const cache = await caches.open(CACHE), kept = await cache.match('./');
  const net = fetch(req, { cache: 'no-cache' }).then((r) => { if (r.ok && !r.redirected) cache.put('./', r.clone()); return r; });
  if (!kept) return net;
  net.catch(() => {});
  return Promise.race([net.then((r) => (r.ok ? r : kept)).catch(() => kept), new Promise((ok) => setTimeout(() => ok(kept), 3000))]);
}
self.addEventListener('fetch', (e) => {
  const req = e.request, url = new URL(req.url), root = new URL('./', self.location.href);
  if (req.method !== 'GET' || url.origin !== root.origin || !url.pathname.startsWith(root.pathname)) return;
  const rest = url.pathname.slice(root.pathname.length);
  if (rest === '' || rest === 'index.html') { e.respondWith(page(req)); return; }
  if (!FILES.includes('./' + rest)) return;
  e.respondWith(caches.open(CACHE).then((c) => c.match('./' + rest).then((r) => r || fetch(req))));
});
