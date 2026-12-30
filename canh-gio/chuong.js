// Chuông: mọi âm thanh đi qua một thẻ <audio> duy nhất. Trên iPhone thẻ này kêu cả khi gạt nút im lặng,
// và khi nó đang phát (kể cả phát im lặng) thì trang vẫn chạy lúc màn hình khóa.

const HZ = 22050;
const NOT = { mocCam: { ten: 'Mộc cầm' }, chuongAm: { ten: 'Chuông ấm' }, bipNhe: { ten: 'Bíp bíp' } };
export const CAC_CHUONG = Object.entries(NOT).map(([ma, x]) => ({ ma, ten: x.ten }));

function got(ra, luc, f, dai, to, hoa) {              // một tiếng gõ: các hòa âm tắt dần
  const dau = Math.floor(luc * HZ), n = Math.min(Math.floor(dai * HZ), ra.length - dau);
  for (const [boi, muc, tat] of hoa) {
    const w = 2 * Math.PI * f * boi / HZ;
    for (let i = 0; i < n; i++) ra[dau + i] += to * muc * Math.sin(w * i) * Math.exp(-i / HZ * tat) * Math.min(1, i / 90);
  }
}

function soan(ma) {
  const NHIP = { mocCam: 2.4, chuongAm: 3.2, bipNhe: 1.6 }[ma], lan = Math.round(24 / NHIP);
  const ra = new Float32Array(Math.ceil(NHIP * lan * HZ));
  for (let k = 0; k < lan; k++) {
    const t = k * NHIP, to = Math.min(1, .3 + k * NHIP / 5);        // to dần trong khoảng 4 giây đầu
    if (ma === 'mocCam') [[0, 523.25], [.18, 659.25], [.36, 783.99], [.54, 1046.5], [.9, 783.99], [1.08, 1046.5]].forEach(([d, f]) =>
      got(ra, t + d, f, 1.1, to, [[1, 1, 5], [2, .35, 7], [3.93, .16, 16]]));
    if (ma === 'chuongAm') [[0, 587.33], [.55, 440], [1.1, 587.33]].forEach(([d, f]) =>
      got(ra, t + d, f, 2.1, to, [[1, 1, 2], [2, .5, 2.8], [2.99, .22, 4.5], [4.1, .08, 8]]));
    if (ma === 'bipNhe') [0, .22, .44].forEach(d => {
      const dau = Math.floor((t + d) * HZ), n = Math.floor(.14 * HZ);
      for (let i = 0; i < n; i++) ra[dau + i] += to * Math.sin(2 * Math.PI * 880 * i / HZ) * Math.min(1, i / 200, (n - i) / 400) * (1 + .3 * Math.sin(2 * Math.PI * 1760 * i / HZ));
    });
  }
  let dinh = 0; for (const x of ra) dinh = Math.max(dinh, Math.abs(x));
  return ra.map(x => Math.tanh(x / dinh * 1.8) / Math.tanh(1.8) * .95);
}

function wav(mau) {
  const b = new DataView(new ArrayBuffer(44 + mau.length * 2)), chu = (o, s) => [...s].forEach((c, i) => b.setUint8(o + i, c.charCodeAt(0)));
  chu(0, 'RIFF'); b.setUint32(4, 36 + mau.length * 2, true); chu(8, 'WAVEfmt '); b.setUint32(16, 16, true); b.setUint16(20, 1, true); b.setUint16(22, 1, true);
  b.setUint32(24, HZ, true); b.setUint32(28, HZ * 2, true); b.setUint16(32, 2, true); b.setUint16(34, 16, true); chu(36, 'data'); b.setUint32(40, mau.length * 2, true);
  mau.forEach((x, i) => b.setInt16(44 + i * 2, x * 32767, true));
  return URL.createObjectURL(new Blob([b], { type: 'audio/wav' }));
}

const am = new Audio(); am.loop = true; am.preload = 'auto';
const kho = {};
const lay = ma => kho[ma] ||= wav(ma === 'im' ? new Float32Array(HZ * 4) : soan(ma));
let dangLa = 'tat', moKhoa = false, choNghe = 0;
export let biChan = false;                            // trình duyệt chưa cho phát tiếng vì chưa ai chạm vào trang
let khiDoi = () => {};
export const ngheDoi = f => khiDoi = f;
const datChan = x => { if (x !== biChan) { biChan = x; khiDoi(); } };

async function phat(ma) {
  const url = lay(ma);
  if (am.src !== url) am.src = url;
  try { await am.play(); moKhoa = true; datChan(false); return true; }
  catch (e) { if (e.name === 'NotAllowedError') datChan(true); return false; }
}

// che: 'reo' (chuông), 'giu' (phát im lặng để trang không ngủ), 'tat'
let cheMuon = 'tat', chuongMuon = 'mocCam';
export function datAm(che, chuong) {
  cheMuon = che; chuongMuon = chuong;
  if (choNghe && che !== 'reo') return;               // đang nghe thử trong phần cài đặt
  const khoa = che === 'reo' ? chuong : che === 'giu' ? 'im' : 'tat';
  if (khoa === dangLa && (khoa === 'tat' || !am.paused || biChan)) return;
  clearTimeout(choNghe); choNghe = 0;
  dangLa = khoa;
  if (khoa === 'tat') am.pause(); else phat(khoa);
}

export function ngheThu(ma) {
  clearTimeout(choNghe);
  phat(ma); am.currentTime = 0; dangLa = 'thu';
  choNghe = setTimeout(() => { choNghe = 0; datAm(cheMuon, chuongMuon); }, 3600);
}
export function thoiNghe() { if (choNghe) { clearTimeout(choNghe); choNghe = 0; datAm(cheMuon, chuongMuon); } }

// Lần chạm đầu tiên mở khóa tiếng cho cả phiên.
export async function chamDau() {
  if (moKhoa && !biChan) return;
  if (dangLa !== 'tat') { phat(dangLa); return; }
  if (await phat('im') && dangLa === 'tat') am.pause();
}

export async function doChan() {                      // mở lại trang khi còn hẹn giờ: thử xem có được phát tiếng không
  if (!moKhoa && dangLa === 'tat' && await phat('im') && dangLa === 'tat') am.pause();
}

export const chuanBi = ma => setTimeout(() => lay(ma), 300);

// Giọng đọc tiếng Việt, chỉ dùng khi máy có sẵn.
const giong = () => window.speechSynthesis?.getVoices().find(v => /^vi/i.test(v.lang));
export const coGiong = () => !!giong();
export function doc(cau) {
  const v = giong(); if (!v) return;
  const u = new SpeechSynthesisUtterance(cau); u.voice = v; u.lang = v.lang; u.rate = .95;
  speechSynthesis.cancel(); speechSynthesis.speak(u);
}
