import { docGio, noiGio, boDauThuong } from './doc-gio.js';
import * as chuong from './chuong.js';

const $ = s => document.querySelector(s);
const tao = (the, lop, chu) => { const e = document.createElement(the); if (lop) e.className = lop; if (chu != null) e.textContent = chu; return e; };
const hinh = ten => { const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'), u = document.createElementNS(s.namespaceURI, 'use'); u.setAttribute('href', '#i-' + ten); s.append(u); return s; };
const nut = (lop, ten, chay) => { const b = tao('button', lop); b.type = 'button'; b.setAttribute('aria-label', ten); b.onclick = e => { e.stopPropagation(); chay(e); }; return b; };

// ---------- dữ liệu ----------
const MAU = {                                          // [mặt canh, lòng tô]
  trung: ['#FFC62E', '#FFE896'], ngo: ['#5ECF7F', '#D6F5DC'], ca: ['#FF7B5A', '#FFDCD0'],
  bien: ['#58BEFF', '#D3EDFF'], mo: ['#B79AFF', '#E9E0FF'], tom: ['#FF8DB4', '#FFD9E6'],
};
const PHUT = [1, 3, 5, 10, 15, 20, 30, 45, 60];
const MON = [['Mì gói', 3, 'ca'], ['Trứng lòng đào', 7, 'trung'], ['Trứng chín', 10, 'trung'], ['Rau luộc', 4, 'ngo'], ['Cá hấp', 12, 'bien'],
  ['Nấu cơm', 25, 'mo'], ['Gà luộc', 35, 'tom'], ['Hầm xương', 90, 'ca']].map(([ten, p, mau]) => ({ ten, giay: p * 60, mau }));
const CHAM = matchMedia('(pointer: coarse)').matches && navigator.maxTouchPoints > 0;
const KEU_TOI_DA = 10 * 60e3;                          // sau 10 phút không ai tắt thì thôi kêu, chữ vẫn còn

const KHO = 'canh-gio';
const macDinh = () => ({ noi: [], mon: MON, cai: { chuong: 'mocCam', doc: true, khoa: true, hoiBao: true } });
function mo() {
  const g = macDinh();
  try { const x = JSON.parse(localStorage.getItem(KHO)); return { noi: x.noi || [], mon: x.mon || g.mon, cai: { ...g.cai, ...x.cai } }; } catch { return g; }
}
let s = mo();
const cat = () => { try { localStorage.setItem(KHO, JSON.stringify(s)); } catch { /* chế độ riêng tư: vẫn chạy, chỉ không nhớ */ } };
addEventListener('storage', e => { if (e.key === KHO) { s = mo(); veHet(); } });

const conLai = n => n.reo ? n.xong - Date.now() : n.het ? n.het - Date.now() : n.con;
const tenNoi = n => n.ten || noiGio(n.goc);
const chuSo = ms => {
  const am = ms <= -1000, x = am ? Math.floor(-ms / 1000) : Math.max(0, Math.ceil(ms / 1000));
  const h = Math.floor(x / 3600), p = Math.floor(x % 3600 / 60), g = String(x % 60).padStart(2, '0');
  return (am ? '+' : '') + (h ? `${h}:${String(p).padStart(2, '0')}:${g}` : `${p}:${g}`);
};
const mauMoi = thich => {
  const dung = s.noi.map(n => n.mau);
  if (thich && !dung.includes(thich)) return thich;
  const dem = Object.keys(MAU).map((m, i) => [dung.filter(x => x === m).length, i, m]).sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  return dem[0][2];
};

// ---------- việc làm với một món ----------
function hen(ten, giay, thich) {
  if (!(giay > 0)) return;
  const id = Math.random().toString(36).slice(2, 9);
  s.noi.push({ id, ten, goc: giay, tong: giay * 1000, het: Date.now() + giay * 1000, mau: mauMoi(thich) });
  dongMo(false); veHet(); xinBao();
  document.querySelector(`[data-id="${id}"]`)?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
}
function nhoMon(ten, giay, mau) {                      // món đã đặt tên thì lần sau có sẵn
  const k = boDauThuong(ten), i = s.mon.findIndex(m => boDauThuong(m.ten) === k);
  if (i >= 0) s.mon[i] = { ...s.mon[i], giay }; else s.mon = [{ ten, giay, mau }, ...s.mon].slice(0, 24);
}
const timMon = ten => ten && s.mon.find(m => boDauThuong(m.ten) === boDauThuong(ten));

function bo(n, tat) {
  const cu = structuredClone(n), con = conLai(n);
  s.noi = s.noi.filter(x => x.id !== n.id); veHet();
  if (tat) bao(`${tenNoi(cu)} đã xong.`, `Hẹn lại ${noiGio(cu.goc)}`, () => hen(cu.ten, cu.goc, cu.mau));
  else bao(`Đã bỏ ${tenNoi(cu)}.`, 'Lấy lại', () => {
    if (cu.het) cu.het = Date.now() + con; s.noi.push(cu); veHet();
  });
}
function dungChay(n) {
  if (n.reo) return;
  if (n.het) { n.con = Math.max(1000, conLai(n)); n.het = null; } else { n.het = Date.now() + n.con; n.con = null; }
  veHet();
}
function them(n, phut) {
  const con = Math.max(0, conLai(n)) + phut * 60e3;
  if (con < 1000) return;
  if (n.reo) { n.reo = false; n.xong = null; n.tong = con; n.het = Date.now() + con; }
  else { if (n.het) n.het = Date.now() + con; else n.con = con; n.tong = Math.max(n.tong, con); }
  veHet();
}
function datTen(n, ten) {
  ten = ten.trim().slice(0, 40); if (ten) ten = ten[0].toUpperCase() + ten.slice(1);
  if (ten && ten !== n.ten) { n.ten = ten; nhoMon(ten, n.goc, n.mau); }
  veHet();
}
const tatDangReo = () => { const n = s.noi.find(x => x.reo); if (n) bo(n, true); return !!n; };

// ---------- vẽ các món đang chạy ----------
const cau = $('#cau'), nutHen = $('#hen'), loi = $('#loi'), loiGoc = loi.innerHTML;
const bep = $('#bep'), o = new Map();
const SONG = 'M0 12 Q30 0 60 12 T120 12 T180 12 T240 12 T300 12 T360 12 T420 12 T480 12 V26 H0Z';

function dungO(n) {
  const e = tao('li', 'noi'); e.dataset.id = n.id;
  e.innerHTML = `<div class="nuoc"><svg viewBox="0 0 480 26" preserveAspectRatio="none" aria-hidden="true"><path d="${SONG}"/></svg></div>`;
  const id = n.id, day = () => s.noi.find(x => x.id === id);
  const v = { e, nuoc: e.firstChild, so: tao('div', 'so'), luc: tao('p', 'luc'), chu: '' };
  v.so.setAttribute('role', 'timer');
  v.ten = nut('ten', 'Đổi tên món', () => { const n = day(); if (n && !n.reo) suaTen(v, n); });
  v.bo = nut('tron bo', 'Bỏ hẹn giờ', () => bo(day())); v.bo.append(hinh('bo'));
  v.bot = nut('phim bot', 'Bớt 1 phút', () => them(day(), -1)); v.bot.append(hinh('tru'), '1');
  v.dung = nut('phim dung', 'Tạm dừng', () => dungChay(day()));
  v.cong = nut('phim cong', 'Thêm 1 phút', () => them(day(), 1)); v.cong.append(hinh('them'), '1', tao('span', 'dv', 'phút'));
  v.cong5 = nut('phim cong5', 'Thêm 5 phút', () => them(day(), 5)); v.cong5.append(hinh('them'), '5', tao('span', 'dv', 'phút'));
  v.tat = nut('phim tat', 'Tắt chuông', () => bo(day(), true)); v.tat.textContent = 'Tắt chuông';
  const tren = tao('div', 'tren'), tay = tao('div', 'tay');
  tren.append(v.ten, v.bo); tay.append(v.tat, v.bot, v.dung, v.cong, v.cong5);
  e.append(tren, v.so, v.luc, tay);
  e.onclick = () => { const n = day(); if (n?.reo && Date.now() - (v.lucReo || 0) > 700) bo(n, true); };   // chạm đâu cũng tắt được chuông
  return v;
}

function suaTen(v, n) {
  const i = tao('input', 'sua'); i.value = n.ten; i.maxLength = 40; i.placeholder = 'Tên món'; i.setAttribute('aria-label', 'Tên món'); i.enterKeyHint = 'done';
  let xong = false; const chot = lay => { if (xong) return; xong = true; i.replaceWith(v.ten); if (lay) datTen(n, i.value); };
  i.onkeydown = e => { if (e.key === 'Enter') chot(true); if (e.key === 'Escape') chot(false); e.stopPropagation(); };
  i.onblur = () => chot(true);
  v.ten.replaceWith(i); i.focus(); i.select();
}

function datSo(v, chu) {                               // mỗi chữ số một ô rộng bằng nhau để số không nhảy ngang
  if (chu === v.chu) return;
  if (chu.length !== v.chu.length) { v.so.replaceChildren(...[...chu].map(c => tao('span', c === ':' ? 'cham' : c === '+' ? 'dau' : 'cs', c))); v.so.style.setProperty('--n', chu.replace(/\D/g, '').length + (chu.split(':').length - 1) * .5 + (chu[0] === '+' ? .8 : 0)); }
  else [...chu].forEach((c, i) => { if (c !== v.chu[i]) v.so.children[i].textContent = c; });
  v.chu = chu; v.so.setAttribute('aria-label', chu);
}

// Mặt canh cạn dần: một chuyển động dài đúng bằng thời gian còn lại, trình duyệt tự chạy nên luôn mượt.
function datNuoc(v, n) {
  const con = Math.max(0, conLai(n)), khoa = n.reo ? 'reo' : `${n.het || 'dung' + n.con}/${n.tong}`;
  if (khoa === v.khoa) return;
  const moi = !v.khoa; v.khoa = khoa;
  const muc = n.reo ? 0 : 100 * (1 - con / n.tong), y = x => ({ transform: `translateY(${x}%)` });
  v.chay?.cancel(); v.nuoc.style.transform = `translateY(${muc}%)`;
  if (!n.het || n.reo) return;
  const can = () => { v.chay = v.nuoc.animate([y(100 * (1 - Math.max(0, conLai(n)) / n.tong)), y(100)], { duration: Math.max(1, conLai(n)), fill: 'forwards' }); };
  if (moi && con / n.tong > .97 && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    v.chay = v.nuoc.animate([y(100), y(muc)], { duration: 650, easing: 'cubic-bezier(.2,.8,.2,1)' });
    v.chay.onfinish = can;
  } else can();
}

const gio = t => new Date(t).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' });
function veO(v, n) {
  const [day, nhat] = MAU[n.mau] || MAU.trung, ten = tenNoi(n);
  v.e.style.setProperty('--day', day); v.e.style.setProperty('--nhat', nhat);
  if (n.reo && !v.e.classList.contains('reo')) { v.lucReo = Date.now(); bep.scrollTo(0, 0); }
  v.e.classList.toggle('reo', !!n.reo); v.e.classList.toggle('dung', !n.reo && !n.het);
  v.ten.textContent = n.reo ? (n.ten ? `${ten} xong rồi` : `Hết ${ten} rồi`) : ten;
  v.ten.setAttribute('aria-label', n.reo ? v.ten.textContent : `${ten}, bấm để đổi tên`);
  v.bo.setAttribute('aria-label', `Bỏ hẹn giờ ${ten}`);
  const kieu = n.het ? 'dung' : 'chay';
  if (v.kieu !== kieu) { v.kieu = kieu; v.dung.replaceChildren(hinh(kieu)); v.dung.setAttribute('aria-label', n.het ? 'Tạm dừng' : 'Chạy tiếp'); }
  v.bot.disabled = conLai(n) <= 61e3;
  v.luc.textContent = n.reo ? `Xong từ ${gio(n.xong)}` : n.het ? `Xong lúc ${gio(n.het)}` : 'Đang tạm dừng';
  datNuoc(v, n); datSo(v, chuSo(conLai(n)));
}

function veHet() {
  cat();
  for (const [id, v] of o) if (!s.noi.some(n => n.id === id)) { v.e.remove(); o.delete(id); }
  s.noi.forEach((n, i) => {
    let v = o.get(n.id); if (!v) o.set(n.id, v = dungO(n));
    if (bep.children[i] !== v.e) bep.insertBefore(v.e, bep.children[i] || null);
    veO(v, n);
  });
  const co = s.noi.length > 0;
  if (!co && !CHAM && (document.activeElement === document.body || !document.activeElement)) cau.focus({ preventScroll: true });   // máy tính: gõ được ngay
  document.body.classList.toggle('chay', co); document.body.classList.toggle('trong', !co);
  if (!co) document.body.classList.remove('mo');
  const [day, nhat] = MAU[mauMoi()];
  document.body.style.setProperty('--day', day); document.body.style.setProperty('--nhat', nhat);
  $('meta[name=theme-color]').content = co ? (MAU[s.noi[0].mau] || MAU.trung)[1] : nhat;
  veMon(); nhip(); giuSang(); veNho();
}

// ---------- nhịp chạy ----------
function nhip() {
  const nay = Date.now(); let doi = false;
  for (const n of s.noi) if (n.het && !n.reo && nay >= n.het) { n.reo = true; n.xong = n.het; n.het = null; doi = true; if (nay - n.xong < KEU_TOI_DA) reoLen(n); }
  if (doi) return veHet();
  for (const n of s.noi) { const v = o.get(n.id); if (v && (n.het || n.reo)) { datSo(v, chuSo(conLai(n))); if (n.het) v.bot.disabled = conLai(n) <= 61e3; } }
  const reo = s.noi.find(n => n.reo), keu = s.noi.some(n => n.reo && nay - n.xong < KEU_TOI_DA), chay = s.noi.some(n => n.het);
  chuong.datAm(keu ? 'reo' : chay && CHAM && s.cai.khoa ? 'giu' : 'tat', s.cai.chuong);
  const gan = s.noi.filter(n => n.het).sort((a, b) => a.het - b.het)[0];
  const tieuDe = reo ? `Xong! ${tenNoi(reo)}` : gan ? `${chuSo(conLai(gan))} ${tenNoi(gan)}` : 'Canh Giờ: hẹn giờ nấu ăn';
  if (document.title !== tieuDe) document.title = tieuDe;
  nhipNho(); manKhoa(reo || gan);
}
function reoLen(n) {
  const cau = n.ten ? `${n.ten} xong rồi` : `Hết ${noiGio(n.goc)} rồi`;
  if (s.cai.doc) chuong.doc(cau);
  if (navigator.userActivation?.hasBeenActive) navigator.vibrate?.([400, 200, 400, 200, 800]);
  if (window.Notification?.permission === 'granted' && !document.hasFocus()) {
    const y = { body: 'Bấm để mở Canh Giờ và tắt chuông.', icon: 'icon-192.png', tag: n.id, requireInteraction: true };
    navigator.serviceWorker?.ready.then(r => r.showNotification(cau, y)).catch(() => {});
  }
}
// Đồng hồ chạy trong worker để không bị trình duyệt hãm lại khi trang nằm dưới cửa sổ khác.
const tho = new Worker(URL.createObjectURL(new Blob(['setInterval(() => postMessage(0), 200)'], { type: 'text/javascript' })));
tho.onmessage = nhip;

let khoaSang = null, dangXin = false;
async function giuSang() {
  const can = s.noi.some(n => n.het || n.reo) && !document.hidden;
  if (can && !khoaSang && !dangXin && navigator.wakeLock) {
    dangXin = true;
    try { khoaSang = await navigator.wakeLock.request('screen'); khoaSang.onrelease = () => khoaSang = null; } catch { /* pin yếu: máy từ chối */ }
    dangXin = false;
  } else if (!can && khoaSang) khoaSang.release();
}
document.addEventListener('visibilitychange', () => { nhip(); giuSang(); });

// Giữ một khóa web khi còn hẹn giờ: Edge và Chrome không cho trang đang giữ khóa ngủ đông.
navigator.locks?.request('canh-gio', { mode: 'shared' }, () => new Promise(() => {})).catch(() => {});

let khoaMan = '';
function manKhoa(n) {                                  // tên món và thời gian trên màn hình khóa của điện thoại
  if (!CHAM || !navigator.mediaSession || !window.MediaMetadata) return;
  const k = n ? `${n.id}${n.het}${n.reo}${n.ten}` : ''; if (k === khoaMan) return; khoaMan = k;
  if (!n) { navigator.mediaSession.metadata = null; return; }
  navigator.mediaSession.metadata = new MediaMetadata({ title: n.reo ? `${tenNoi(n)} xong rồi` : `${tenNoi(n)}, xong lúc ${gio(n.het)}`, artist: 'Canh Giờ', artwork: [{ src: 'icon-512.png', sizes: '512x512', type: 'image/png' }] });
  for (const v of ['pause', 'stop']) try { navigator.mediaSession.setActionHandler(v, () => { if (!tatDangReo()) chuong.datAm('giu', s.cai.chuong); }); } catch { /* máy không có nút này */ }
}

// ---------- chọn giờ ----------
for (const p of PHUT) {
  const b = nut('ly', `Hẹn ${p} phút`, () => hen('', p * 60));
  b.style.setProperty('--ro', (.1 + .9 * (p / 60) ** .62).toFixed(3));
  b.append(tao('i'), tao('b', '', p), tao('span', '', 'phút')); $('#phut').append(b);
}
let dangSua = false;
function veMon() {
  $('#mon').replaceChildren(...s.mon.map(m => {
    const b = nut('mon', dangSua ? `Xóa ${m.ten}` : `Hẹn ${m.ten} ${noiGio(m.giay)}`, () => {
      if (!dangSua) return hen(m.ten, m.giay, m.mau);
      const cu = s.mon; s.mon = s.mon.filter(x => x !== m); veHet();
      bao(`Đã xóa ${m.ten}.`, 'Lấy lại', () => { s.mon = cu; veHet(); });
    });
    b.style.setProperty('--day', MAU[m.mau][0]); b.style.setProperty('--nhat', MAU[m.mau][1]);
    b.append(tao('b', '', m.ten), dangSua ? hinh('bo') : tao('span', '', noiGio(m.giay))); return b;
  }));
  if (!s.mon.length) $('#mon').append(tao('p', '', 'Gõ tên món và số phút ở trên, lần sau món đó nằm sẵn ở đây.'));
  $('#suaMon').textContent = dangSua ? 'Xong' : 'Sửa'; $('#suaMon').setAttribute('aria-pressed', dangSua);
}
$('#suaMon').onclick = () => { dangSua = !dangSua; veMon(); };

function docCau() {
  const r = docGio(cau.value), m = timMon(r.ten);
  if (!r.giay && m) r.giay = m.giay;
  if (m) { r.ten = m.ten; r.mau = m.mau; }
  return r;
}
cau.oninput = () => {
  const r = docCau();
  nutHen.disabled = !r.giay; nutHen.textContent = r.giay ? `Hẹn ${noiGio(r.giay)}` : 'Hẹn';
  if (cau.value.trim() && !r.giay) loi.textContent = `Thêm số phút nữa là chạy, ví dụ: ${cau.value.trim()} 10`; else loi.innerHTML = loiGoc;
};
$('#go').onsubmit = e => {
  e.preventDefault(); const r = docCau(); if (!r.giay) return;
  const mau = mauMoi(r.mau);
  if (r.ten) nhoMon(r.ten, r.giay, mau);
  cau.value = ''; cau.oninput(); cau.blur(); dangSua = false; hen(r.ten, r.giay, mau);
};

function dongMo(x) { document.body.classList.toggle('mo', x); if (x) $('#chon').scrollTop = 0; }
$('#moChon').onclick = () => dongMo(true);
$('#dongChon').onclick = () => dongMo(false);

// Nói để hẹn giờ
const Nghe = window.SpeechRecognition || window.webkitSpeechRecognition;
if (Nghe) {
  const mic = $('#mic'); mic.hidden = false; let may = null;
  mic.onclick = () => {
    if (may) { may.stop(); return; }
    may = new Nghe(); may.lang = 'vi-VN'; may.interimResults = true;
    const het = () => { may = null; mic.classList.remove('nghe'); cau.placeholder = 'Món gì, mấy phút?'; };
    may.onresult = e => { cau.value = [...e.results].map(r => r[0].transcript).join(' '); cau.oninput(); if (e.results[e.results.length - 1].isFinal && docCau().giay) { may.abort(); $('#go').requestSubmit(); } };
    may.onerror = e => { if (e.error === 'aborted') return; bao(e.error === 'not-allowed' ? 'Trình duyệt chưa được dùng micro. Bật quyền micro cho trang này rồi thử lại.' : e.error === 'no-speech' ? 'Chưa nghe thấy gì. Bấm micro rồi nói: trứng bảy phút.' : 'Máy này chưa nghe được giọng nói. Bạn gõ giúp nhé.'); };
    may.onend = het; mic.classList.add('nghe'); cau.value = ''; cau.placeholder = 'Nói đi: trứng bảy phút';
    try { may.start(); } catch { het(); }
  };
}

// ---------- bàn phím ----------
addEventListener('keydown', e => {
  if (e.ctrlKey || e.metaKey || e.altKey || $('#cai').open) return;
  const t = e.target, go = t.matches?.('input'), nutBam = t.matches?.('button');
  if (e.key === 'Escape' && document.body.classList.contains('mo')) { dongMo(false); return; }
  if (['Enter', ' ', 'Escape'].includes(e.key) && s.noi.some(n => n.reo) && !(go && cau.value) && !e.repeat) { e.preventDefault(); tatDangReo(); return; }
  if (go || nutBam && [' ', 'Enter'].includes(e.key)) return;
  if (e.key === ' ' && s.noi.length === 1) { e.preventDefault(); if (!e.repeat) dungChay(s.noi[0]); return; }
  if (/^[\p{L}\p{N}]$/u.test(e.key) && cau.offsetParent) cau.focus();     // gõ đâu cũng vào ô hẹn giờ
});
for (const x of ['click', 'keydown']) addEventListener(x, () => chuong.chamDau(), { capture: true });

// ---------- lời báo ----------
let hanBao = 0;
function bao(chu, viec, lam, giu) {
  const b = $('#bao'); clearTimeout(hanBao); b.replaceChildren(tao('span', '', chu));
  const tat = () => { clearTimeout(hanBao); b.replaceChildren(); };
  if (viec) { const k = nut('', viec, () => { tat(); lam(); }); k.textContent = viec; b.append(k); }
  if (giu) { const k = nut('phu', 'Thôi', () => { tat(); giu(); }); k.textContent = 'Thôi'; b.append(k); }
  if (!giu) hanBao = setTimeout(tat, viec ? 9000 : 5000);
}
function xinBao() {                                    // hỏi một lần, sau lần hẹn giờ đầu tiên
  if (!('Notification' in window) || Notification.permission !== 'default' || !s.cai.hoiBao) return;
  s.cai.hoiBao = false; cat();
  bao('Hiện thông báo khi xong, cả lúc bạn đang mở cửa sổ khác?', 'Bật thông báo', () => Notification.requestPermission().then(veCai), () => {});
}

// ---------- cài đặt ----------
let moiCai = null;
addEventListener('beforeinstallprompt', e => { e.preventDefault(); moiCai = e; veCai(); });
const hopCai = $('#cai');
for (const { ma, ten } of chuong.CAC_CHUONG) {
  const l = tao('label'), i = tao('input'); i.type = 'radio'; i.name = 'chuong'; i.value = ma;
  i.onclick = () => { s.cai.chuong = ma; cat(); chuong.ngheThu(ma); };
  l.append(i, tao('span', '', ten)); $('#chuong').append(l);
}
function veCai() {
  document.querySelectorAll('[name=chuong]').forEach(i => i.checked = i.value === s.cai.chuong);
  const g = chuong.coGiong(); $('#doc').checked = g && s.cai.doc; $('#doc').disabled = !g;
  $('#ghiDoc').textContent = g ? '' : 'Máy này chưa có giọng đọc tiếng Việt.';
  $('#hangKhoa').hidden = !CHAM; $('#khoa').checked = s.cai.khoa;
  const q = window.Notification?.permission;
  $('#hangBao').hidden = !q; $('#batBao').hidden = q !== 'default';
  $('#ghiBao').textContent = q === 'granted' ? 'Đang bật.' : q === 'denied' ? 'Đang bị chặn. Mở lại trong phần quyền của trang trên trình duyệt.' : 'Báo cả lúc bạn đang mở cửa sổ khác.';
  const daCai = matchMedia('(display-mode: standalone)').matches || navigator.standalone, ios = /iPhone|iPad/.test(navigator.userAgent);
  $('#hangApp').hidden = daCai || !(moiCai || ios); $('#caiApp').hidden = !moiCai;
  $('#ghiApp').textContent = moiCai ? 'Mở từ biểu tượng riêng như một app.' : 'Bấm nút Chia sẻ của Safari, rồi chọn Thêm vào MH chính.';
}
$('#moCai').onclick = () => { veCai(); hopCai.showModal(); };
$('#dongCai').onclick = () => hopCai.close();
hopCai.onclick = e => { if (e.target === hopCai) hopCai.close(); };
hopCai.onclose = () => chuong.thoiNghe();
$('#doc').onchange = e => { s.cai.doc = e.target.checked; cat(); if (s.cai.doc) chuong.doc('Trứng xong rồi'); };
$('#khoa').onchange = e => { s.cai.khoa = e.target.checked; cat(); };
$('#batBao').onclick = () => Notification.requestPermission().then(veCai);
$('#caiApp').onclick = async () => { await moiCai.prompt(); moiCai = null; veCai(); };
window.speechSynthesis?.addEventListener?.('voiceschanged', () => { if (hopCai.open) veCai(); });

chuong.ngheDoi(() => { $('#chan').hidden = !(chuong.biChan && s.noi.some(n => n.het || n.reo)); });

// ---------- cửa sổ nhỏ luôn nổi trên cùng (Chrome, Edge trên máy tính) ----------
let nho = null, oNho = new Map();
if ('documentPictureInPicture' in window) {
  $('#nho').hidden = false;
  $('#nho').onclick = async () => {
    if (nho) { nho.close(); return; }
    try { nho = await documentPictureInPicture.requestWindow({ width: 320, height: 90 + 76 * Math.max(1, s.noi.length) }); } catch { return; }
    for (const l of document.querySelectorAll('link[rel=stylesheet]')) nho.document.head.append(Object.assign(nho.document.createElement('link'), { rel: 'stylesheet', href: l.href }));
    nho.document.title = 'Canh Giờ'; nho.document.documentElement.lang = 'vi'; nho.document.body.className = 'nho';
    nho.addEventListener('pagehide', () => { nho = null; oNho.clear(); }); oNho.clear(); veNho();
  };
}
function veNho() {
  if (!nho) return;
  oNho.clear();
  nho.document.body.replaceChildren(...s.noi.map(n => {
    const h = tao('div', 'hangNho' + (n.reo ? ' reo' : '')), nuoc = tao('i'), so = tao('b'), k = nut('', '', () => { const x = s.noi.find(y => y.id === n.id); if (x) n.reo ? bo(x, true) : them(x, 1); });
    k.textContent = n.reo ? 'Tắt' : '+1'; k.setAttribute('aria-label', n.reo ? 'Tắt chuông' : 'Thêm 1 phút');
    h.style.setProperty('--day', MAU[n.mau][0]); h.style.setProperty('--nhat', MAU[n.mau][1]);
    h.append(nuoc, tao('span', '', tenNoi(n)), so, k); oNho.set(n.id, { nuoc, so }); return h;
  }));
  if (!s.noi.length) nho.document.body.append(tao('p', '', 'Chưa hẹn món nào.'));
  nhipNho();
}
function nhipNho() {
  if (nho) for (const n of s.noi) { const v = oNho.get(n.id); if (v) { v.so.textContent = chuSo(conLai(n)); v.nuoc.style.width = (n.reo ? 100 : 100 * conLai(n) / n.tong) + '%'; } }
}

// ---------- bắt đầu ----------
veHet(); veCai(); chuong.chuanBi(s.cai.chuong);
if (s.noi.some(n => n.het || n.reo)) chuong.doChan();
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
