// Mở được khi mất mạng. Chỉ đụng tới kho của chính trang này.
const KHOAM = 'vleague-am', CACHE = 'vleague-37d914e9', TEP = ['./', './e0dba2b6d1.bin', './manifest.webmanifest', './icon-180.png', './icon-192.png', './icon-512.png', './icon-maskable-512.png'];
self.addEventListener('install', (e) => e.waitUntil(caches.open(CACHE).then(async (c) => { for (const f of TEP) { const co = f.endsWith('.bin') && await caches.match(new URL(f, location.href).href); const r = co || await fetch(new Request(f, { cache: f === './' ? 'reload' : 'default' })); if (!r.ok) throw new Error(f); await c.put(f, r); } }).then(() => self.skipWaiting())));
self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith('vleague-') && k !== CACHE && k !== KHOAM).map((k) => caches.delete(k)))).then(() => self.clients.claim())));
// Tiếng thật trong am/, giữ lại qua các bản cập nhật; danh sách co.json hỏi mạng trước (giống sw.js của phiên game).
async function tieng(req, rest) {
  const c = await caches.open(KHOAM);
  if (rest === 'am/co.json') { try { const r = await fetch(req, { cache: 'no-cache' }); if (!r.ok) throw 0; const con = new Set(((await r.clone().json()).tep ?? []).map((t) => `${t.tep}?v=${t.v}`)); await c.put('./am/co.json', r.clone()); for (const k of await c.keys()) { const u = k.url.split('/am/')[1]; if (u !== 'co.json' && !con.has(u)) await c.delete(k); } return r; } catch { return (await c.match('./am/co.json')) ?? new Response('{"tep":[]}', { headers: { 'content-type': 'application/json' } }); } }
  const co = await c.match(req); if (co) return co; const r = await fetch(req); if (r.ok && r.status === 200) await c.put(req, r.clone()); return r;
}
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url), g = new URL('./', location.href); if (e.request.method !== 'GET' || !u.href.startsWith(g.href)) return; const p = u.pathname.slice(g.pathname.length);
  if (p === '' || p === 'index.html') { e.respondWith((async () => { const co = await caches.match(g.href, { ignoreSearch: true }), m = fetch(e.request, { cache: 'no-cache' }); if (!co) return m; m.catch(() => {}); return Promise.race([m.then((r) => (r.ok ? r : co)).catch(() => co), new Promise((x) => setTimeout(() => x(co), 3000))]); })()); return; }
  if (p.startsWith('am/')) { e.respondWith(tieng(e.request, p)); return; }
  if (TEP.includes('./' + p)) e.respondWith(caches.match(g.href + p).then((r) => r || fetch(e.request)));
});
