// Đọc câu hẹn giờ: "10", "trứng 7", "1 tiếng rưỡi hầm xương", "mì 3p30", "mười lăm phút".
// Trả về { ten, giay }; giay = 0 khi câu không có thời gian.

const boDau = s => [...s].map(c => c === 'đ' ? 'd' : c === 'Đ' ? 'D' : c.normalize('NFD')[0]).join('');

const DON = { một: 1, hai: 2, ba: 3, bốn: 4, năm: 5, sáu: 6, bảy: 7, bẩy: 7, tám: 8, chín: 9 };
const LE = { ...DON, mốt: 1, tư: 4, lăm: 5, nhăm: 5 };
const don = Object.keys(DON).join('|'), le = Object.keys(LE).join('|');
const CHU = new RegExp(`(^|[^\\p{L}\\p{N}])(?:(${don}) mươi(?: (${le}))?|(mười)(?: (${le}))?|(${don}))(?=\\s+(?:phút|giây|giờ|tiếng))`, 'giu');

// Chữ số viết bằng chữ chỉ được đổi khi đứng trước đơn vị, nên "ba chỉ" hay "canh nấm" vẫn là tên món.
const doiChu = s => s
  .replace(/(^|\s)nửa (?:tiếng|giờ)(?=\s|$)/giu, '$130 phút')
  .replace(CHU, (_, dau, chuc, l1, muoi, l2, mot) => {
    const n = chuc ? DON[chuc.toLowerCase()] * 10 + (LE[l1?.toLowerCase()] || 0)
      : muoi ? 10 + (LE[l2?.toLowerCase()] || 0) : DON[mot.toLowerCase()];
    return dau + n;
  });

const so = x => parseFloat(String(x || 0).replace(',', '.'));
const MAU = [
  [/(\d{1,2}):(\d{2})(?::(\d{2}))?(?!\d)/, m => m[3] ? m[1] * 3600 + m[2] * 60 + +m[3] : m[1] * 60 + +m[2]],
  [/(\d+(?:[.,]\d+)?)\s*(?:h|gio|tieng)(?:\s*(ruoi)|\s*(\d{1,2})\s*(?:phut|ph|p)|(\d{1,2})|\s+(\d{1,2})(?=\s*$))?(?![a-z0-9])/,
    m => so(m[1]) * 3600 + (m[2] ? 1800 : so(m[3] || m[4] || m[5]) * 60)],
  [/(\d+(?:[.,]\d+)?)\s*(?:phut|ph|p|min|m|')(?:\s*(ruoi)|\s*(\d{1,2})\s*(?:giay|s)|(\d{1,2}))?(?![a-z0-9])/,
    m => so(m[1]) * 60 + (m[2] ? 30 : so(m[3] || m[4]))],
  [/(\d+)\s*(?:giay|s)(?![a-z0-9])/, m => +m[1]],
];

const TRUOC = /^(?:(?:hẹn giờ|hẹn|đặt giờ|đặt|bấm giờ|bấm|báo|nhắc|cho|sau|trong|là|để)(?=\s|$)\s*)+/iu;
const SAU = /(?:\s*(?:^|\s)(?:trong|sau|khoảng|hẹn|hết|nhé|nha|đi))+$/iu;

export function docGio(cau) {
  const t = doiChu(cau.normalize('NFC').replace(/\s+/g, ' ').trim());
  const k = boDau(t).toLowerCase();
  let giay = 0, dau = -1, dai = 0;
  for (const [re, tinh] of MAU) {
    const m = re.exec(k);
    if (m) { giay = tinh(m); dau = m.index; dai = m[0].length; break; }
  }
  if (dau < 0) {                                     // chỉ có số trơn: coi là phút, lấy số cuối cùng
    for (const m of k.matchAll(/(^|\s)(\d{1,3})(?=\s|$)/g)) { giay = m[2] * 60; dau = m.index + m[1].length; dai = m[2].length; }
  }
  let ten = dau < 0 ? t : t.slice(0, dau) + ' ' + t.slice(dau + dai);
  ten = ten.replace(/\s+/g, ' ').trim().replace(TRUOC, '').replace(SAU, '').replace(/^[\s,.;:-]+|[\s,.;:-]+$/g, '');
  ten = ten && ten[0].toUpperCase() + ten.slice(1);
  return { ten: ten.slice(0, 40), giay: Math.min(Math.round(giay), 86399) };
}

// 90 -> "1 phút 30 giây", 5400 -> "1 giờ 30 phút"
export function noiGio(giay) {
  const h = Math.floor(giay / 3600), p = Math.floor(giay % 3600 / 60), s = Math.round(giay % 60);
  return [h && `${h} giờ`, p && `${p} phút`, s && `${s} giây`].filter(Boolean).join(' ') || '0 giây';
}

export const boDauThuong = s => boDau(s.normalize('NFC')).toLowerCase().trim();
