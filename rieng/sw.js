// Trang này đã chuyển đi: tự gỡ và dọn kho của mình.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith('rieng-')).map((k) => caches.delete(k)))).then(() => self.registration.unregister())));
