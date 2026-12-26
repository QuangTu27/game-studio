/*
 * Bộ đếm lượt chơi ẩn danh của game-studio. Dùng chung cho trang chọn game và mọi game.
 * Gửi đi: tên game, ba mã ngẫu nhiên (lượt, lần ghé, trình duyệt), số giây chơi thật, loại máy, có mở từ màn hình chính không.
 * Không gửi tên, email, vị trí, tiến trình chơi hay thứ gì người chơi gõ vào. Không dùng cookie.
 * Hỏng ở đâu thì im lặng ở đó: game không bao giờ được hỏng vì bộ đếm.
 */
(function () {
  'use strict';
  try {
    var NOI = 'https://bxwpaauowtagqvlvagli.supabase.co/rest/v1/rpc/game_studio_ghi';
    var KHOA = 'sb_publishable_4YAC7IMTbwBOzLr5_K6X6Q_5xCvQ-pm'; // khoá công khai, chỉ ghi được chứ không đọc được
    var CHU = 'game-studio:', NGHI = 120, BAO = 60, GHE_LAI = 30 * 60, CU_NHAT = 13 * 86400;
    var kho = window.localStorage, doc = document, lo = location;

    if (/[?&]khongdem\b/.test(lo.search)) kho.setItem(CHU + 'tat', '1');
    if (/[?&]demlai\b/.test(lo.search)) kho.removeItem(CHU + 'tat');
    var that = lo.hostname === 'quangtu27.github.io', thu = kho.getItem(CHU + 'thu');
    if ((!that && !thu) || kho.getItem(CHU + 'tat') || (navigator.webdriver && !thu) || navigator.globalPrivacyControl) return;
    if (thu) NOI = thu;

    var khuc = lo.pathname.replace(/index\.html$/, '').split('/').filter(Boolean);
    var game = khuc.length > 1 ? khuc[khuc.length - 1] : 'trang-chu';
    if (!/^[a-z0-9-]{2,30}$/.test(game)) return;

    var ma = function () {
      if (window.crypto && crypto.randomUUID) return crypto.randomUUID();
      var b = crypto.getRandomValues(new Uint8Array(16)); b[6] = (b[6] & 15) | 64; b[8] = (b[8] & 63) | 128;
      var s = Array.prototype.map.call(b, function (x) { return (x + 256).toString(16).slice(1); }).join('');
      return s.slice(0, 8) + '-' + s.slice(8, 12) + '-' + s.slice(12, 16) + '-' + s.slice(16, 20) + '-' + s.slice(20);
    };
    var luc = function () { return Math.floor(Date.now() / 1000); };
    var doc_ = function (k) { try { return JSON.parse(kho.getItem(CHU + k)); } catch (e) { return null; } };
    var ghi_ = function (k, v) { try { kho.setItem(CHU + k, JSON.stringify(v)); } catch (e) { /* đầy hoặc bị chặn */ } };

    var may = doc_('may'); if (typeof may !== 'string' || may.length !== 36) ghi_('may', may = ma());
    var loai = function () {
      var u = navigator.userAgent, ngan = Math.min(screen.width, screen.height), cham = navigator.maxTouchPoints > 0 && matchMedia('(pointer: coarse)').matches;
      if (/iPad/.test(u) || (cham && ngan >= 600)) return 'may-tinh-bang';
      return cham || /iPhone|Android.*Mobile/.test(u) ? 'dien-thoai' : 'may-tinh';
    };
    var nha = matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;

    // Một lần ghé kéo dài qua nhiều trang, hết hạn sau 30 phút không động tới.
    var ghe = function () { var g = doc_('ghe'), n = luc(); if (!g || n - g[1] > GHE_LAI || n < g[1] - 60) g = [ma(), n]; g[1] = n; ghi_('ghe', g); return g[0]; };

    var L, dong = 0, lanBao = 0, nho = 0;
    var moi = function () { var n = luc(); L = { g: game, s: ma(), v: ghe(), a: n, z: n, t: 0, c: false, d: loai(), h: nha }; dong = 0; lanBao = 0; };

    var goi = function (x) {
      var n = luc();
      return fetch(NOI, { method: 'POST', keepalive: true, credentials: 'omit', cache: 'no-store', referrerPolicy: 'no-referrer',
        headers: { apikey: KHOA, 'Content-Type': 'application/json', Prefer: 'return=minimal' },
        body: JSON.stringify({ g: x.g, s: x.s, v: x.v, m: may, t: Math.round(x.t), c: x.c, d: x.d, o: Math.max(0, n - x.a), k: Math.max(0, n - x.z), h: x.h })
      }).then(function (r) { if (!r.ok && r.status >= 500) throw 0; });
    };
    // Lượt chưa báo được (mất mạng, trang bị đóng ngang) nằm trong sổ chờ, lần mở sau gửi tiếp.
    var cho = function () { var q = doc_('cho'); return q && typeof q === 'object' && !Array.isArray(q) ? q : {}; };
    var cat = function (x) { var q = cho(), k = Object.keys(q); if (k.length > 40) delete q[k[0]]; q[x.s] = x; ghi_('cho', q); };
    var bo = function (x) { var q = cho(); if (q[x.s] && q[x.s].t <= x.t) { delete q[x.s]; ghi_('cho', q); } };
    var bao = function () { var x = JSON.parse(JSON.stringify(L)); lanBao = L.t; cat(x); return goi(x).then(function () { bo(x); }, function () { }); };
    var donSo = function () {
      var q = cho(), n = luc(), ds = Object.keys(q).map(function (k) { return q[k]; }).filter(function (x) { return x && x.s && x.s !== L.s; });
      ds.reduce(function (p, x) {
        return p.then(function () {
          if (!(x.a > n - CU_NHAT)) { bo(x); return; }
          if (n - x.z < 90) return; // có thể đang mở ở thẻ khác
          return goi(x).then(function () { bo(x); });
        });
      }, Promise.resolve()).catch(function () { });
    };

    // Người chơi còn đó: chạm, gõ phím, lăn chuột hoặc bấm tay cầm trong vòng hai phút.
    var cham = function () { var n = luc(); if (dong && n - dong > GHE_LAI) { bao(); moi(); } dong = n; };
    ['pointerdown', 'touchstart', 'keydown', 'wheel'].forEach(function (t) { window.addEventListener(t, cham, { capture: true, passive: true }); });
    window.addEventListener('pointermove', function () { if (dong) dong = luc(); }, { capture: true, passive: true });
    var tayCam = function () { var ds = navigator.getGamepads ? navigator.getGamepads() : []; for (var i = 0; i < ds.length; i++) if (ds[i] && (ds[i].buttons.some(function (b) { return b.pressed; }) || ds[i].axes.some(function (v) { return Math.abs(v) > 0.4; }))) return cham(); };

    moi(); nho = Date.now();
    setInterval(function () {
      try {
        var n = Date.now(), d = Math.min((n - nho) / 1000, 2.5); nho = n;
        if (doc.visibilityState !== 'visible') return;
        tayCam();
        if (!dong || luc() - dong > NGHI) return;
        L.t += d; L.z = luc();
        if (game === 'trang-chu') return;
        if (!L.c && L.t >= 10) { L.c = true; bao(); } else if (L.c && L.t - lanBao >= BAO) { ghe(); bao(); }
      } catch (e) { /* bỏ qua */ }
    }, 1000);
    var roi = function () { try { if (L.t > lanBao) bao(); } catch (e) { /* bỏ qua */ } };
    doc.addEventListener('visibilitychange', function () { if (doc.visibilityState === 'hidden') roi(); });
    window.addEventListener('pagehide', roi);
    window.addEventListener('online', function () { try { bao(); donSo(); } catch (e) { /* bỏ qua */ } });

    var chay = function () { try { bao(); donSo(); } catch (e) { /* bỏ qua */ } };
    setTimeout(chay, 1200);
  } catch (e) { /* bỏ qua */ }
})();
