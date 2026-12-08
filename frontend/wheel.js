// Baraban hisobi, chizish va telefon formati.
const TAU = Math.PI * 2;
const sum = (a) => a.reduce((x, y) => x + y, 0);

// weight: 100 tadan nechtasida chiqishi. O'zgartirilsa, firebase/firestore.rules dagi prizeFor ham o'zgarsin.
export const SEGMENTS = [
  { label: '5%', discountPercent: 5, weight: 75 },
  { label: '10%', discountPercent: 10, weight: 15 },
  { label: '15%', discountPercent: 15, weight: 7 },
  { label: '20%', discountPercent: 20, weight: 3 },
];

// Ro'yxatdan o'tgan vaqtning oxirgi ikki raqami (0-99) qaysi bo'lakka tushishi.
export function segmentIndex(millis) {
  let n = millis % 100;
  return SEGMENTS.findIndex((s) => (n -= s.weight) < 0);
}

// Ko'rsatkich o'ng tomonda (0 radian). offset: bo'lak ichidagi to'xtash nuqtasi, 0 dan 1 gacha.
export function targetRotation(index, weights, offset, turns) {
  const at = sum(weights.slice(0, index)) + weights[index] * offset;
  return (turns - at / sum(weights)) * TAU;
}

// Yozilgan yoki joylangan matndan +998 dan keyingi raqamlarni ajratadi.
// "99 812 34 56" kabi raqam ham 998 bilan boshlanadi, shuning uchun kod faqat ortiqcha raqam bo'lsa olinadi.
export function localPhone(raw) {
  const digits = raw.replace(/\D/g, '');
  return digits.length > 9 && /^998[2-9]/.test(digits) ? digits.slice(3) : digits;
}

// 901234567 -> "90 123 45 67". Chala raqam ham yozilayotganda shunday bo'linadi.
export function formatPhone(digits) {
  return [digits.slice(0, 2), digits.slice(2, 5), digits.slice(5, 7), digits.slice(7)].filter(Boolean).join(' ');
}

const COLORS = [
  { fill: '#ffcc00', text: '#3d0052' },
  { fill: '#7d2193', text: '#ffffff' },
  { fill: '#f1e2f3', text: '#3d0052' },
];

// Bo'lak kengligi uning ehtimoliga (weight) mos.
export function drawWheel(canvas, segments) {
  const size = canvas.clientWidth;
  const dpr = window.devicePixelRatio || 1;
  canvas.width = canvas.height = Math.round(size * dpr);
  const ctx = canvas.getContext('2d');
  const r = size / 2;
  ctx.scale(dpr, dpr);
  ctx.translate(r, r);
  ctx.fillStyle = COLORS[1].fill;
  ctx.fillRect(-r, -r, size, size);
  ctx.textAlign = 'right';
  ctx.textBaseline = 'middle';
  const visible = segments.filter((s) => s.weight > 0);
  const total = sum(visible.map((s) => s.weight));
  let start = 0;
  visible.forEach(({ label, weight }, i) => {
    const step = (weight / total) * TAU;
    // Oxirgi va birinchi bo'lak ham yonma-yon: ranglari bir xil bo'lmasin.
    const clash = i > 0 && i === visible.length - 1 && i % COLORS.length === 0;
    const color = COLORS[clash ? 1 : i % COLORS.length];
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.arc(0, 0, r, start, start + step);
    ctx.fillStyle = color.fill;
    ctx.fill();
    ctx.save();
    ctx.rotate(start + step / 2);
    ctx.font = `700 ${Math.min(r * (label.length < 6 ? 0.17 : 0.1), step * r * 0.4)}px "Plus Jakarta Sans", system-ui, sans-serif`;
    ctx.fillStyle = color.text;
    ctx.fillText(label, r * 0.88, 0, r * 0.6);
    ctx.restore();
    start += step;
  });
}
