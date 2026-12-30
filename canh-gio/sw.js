// Chạy được khi mất mạng. Tệp của trang: ưu tiên bản mới trên mạng, quá 3 giây thì dùng bản đã cất. Phông chữ: dùng bản đã cất.
const KHO = 'canh-gio-1';
const TEP = ['./', 'kieu.css', 'app.js', 'doc-gio.js', 'chuong.js', 'app.webmanifest', 'icon-180.png', 'icon-192.png', 'icon-512.png'];
self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(caches.open(KHO).then(k => k.addAll(TEP))); });
self.addEventListener('activate', e => e.waitUntil((async () => {
  for (const t of await caches.keys()) if (t.startsWith('canh-gio-') && t !== KHO) await caches.delete(t);
  await clients.claim();
})()));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET') return;
  if (/^fonts\.(googleapis|gstatic)\.com$/.test(u.hostname)) e.respondWith(phong(e.request));
  else if (u.origin === location.origin && u.href.startsWith(registration.scope)) e.respondWith(trang(e.request));
});
async function phong(q) {
  const k = await caches.open(KHO), co = await k.match(q);
  if (co) return co;
  const r = await fetch(q); if (r.ok) k.put(q, r.clone()); return r;
}
async function trang(q) {
  const k = await caches.open(KHO), co = await k.match(q, { ignoreSearch: true });
  const mang = fetch(q, { cache: 'no-cache' }).then(r => { if (r.ok) k.put(q, r.clone()); return r; });
  if (!co) return mang;
  mang.catch(() => {});
  return Promise.race([mang.catch(() => co), new Promise(x => setTimeout(() => x(co), 3000))]);
}
self.addEventListener('notificationclick', e => {
  e.notification.close();
  e.waitUntil(clients.matchAll({ type: 'window' }).then(ds => ds[0] ? ds[0].focus() : clients.openWindow('./')));
});
