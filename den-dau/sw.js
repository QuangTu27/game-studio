// Đèn Dầu: chơi được khi mất mạng. Trang luôn hỏi mạng trước để bản mới tới được người chơi.
const KHO = 'den-dau-9168940fe3';
const TRANG = './index.html';
const TEP = [TRANG, './manifest.webmanifest', './icon-180.png', './icon-192.png', './icon-512.png', './icon-maskable-512.png'];

self.addEventListener('install', (e) => {
  e.waitUntil((async () => { const k = await caches.open(KHO); await k.add(new Request(TRANG, { cache: 'reload' })); await Promise.allSettled(TEP.slice(1).map((t) => k.add(t))); await self.skipWaiting(); })());
});
self.addEventListener('activate', (e) => {
  // tám trò chơi chung một địa chỉ gốc: chỉ dọn kho của chính mình
  e.waitUntil((async () => { for (const t of await caches.keys()) if (t.startsWith('den-dau-') && t !== KHO) await caches.delete(t); await self.clients.claim(); })());
});
async function trang(yc) {
  const k = await caches.open(KHO); const san = await k.match(TRANG);
  const mang = fetch(yc).then(async (r) => { if (r.ok && !r.redirected) await k.put(TRANG, r.clone()); return r; });
  if (!san) return mang;
  mang.catch(() => {});
  const cham = new Promise((r) => setTimeout(() => r(null), 2500));
  try { const r = await Promise.race([mang, cham]); return r && r.ok ? r : san; } catch { return san; }
}
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url); const goc = new URL(self.registration.scope);
  if (e.request.method !== 'GET' || u.origin !== goc.origin || !u.pathname.startsWith(goc.pathname)) return;
  const duoi = u.pathname.slice(goc.pathname.length);
  if (duoi === '' || duoi === 'index.html') { e.respondWith(trang(e.request)); return; }
  e.respondWith((async () => { const k = await caches.open(KHO); return (await k.match(e.request, { ignoreSearch: true })) ?? fetch(e.request); })());
});
