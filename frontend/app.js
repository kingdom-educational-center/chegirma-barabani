import { initializeApp } from 'https://www.gstatic.com/firebasejs/13.4.0/firebase-app.js';
import { getAuth, signInAnonymously, connectAuthEmulator } from 'https://www.gstatic.com/firebasejs/13.4.0/firebase-auth.js';
import { getFirestore, doc, getDoc, writeBatch, serverTimestamp, connectFirestoreEmulator } from 'https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore-lite.js';

import { firebaseConfig } from './firebase-config.js';
import { SEGMENTS, segmentIndex, targetRotation, localPhone, formatPhone, drawWheel } from './wheel.js';

const $ = (id) => document.getElementById(id);
const canvas = $('wheel');
// Kompyuterda (localhost) haqiqiy baza emas, Firebase emulatori ishlatiladi.
const local = ['localhost', '127.0.0.1'].includes(location.hostname);

const app = initializeApp(local ? { apiKey: 'demo', projectId: 'demo-baraban' } : firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);
if (local) {
  connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true });
  connectFirestoreEmulator(db, '127.0.0.1', 8080);
}

let uid;
let phone; // +998901234567
const draw = () => drawWheel(canvas, SEGMENTS);

function view(id) {
  for (const name of ['status', 'register', 'play', 'result']) $(name).hidden = name !== id;
  scrollTo(0, 0);
}

function showStatus(title, text = '', retry = false) {
  $('status-title').textContent = title;
  $('status-text').textContent = text;
  $('retry').hidden = !retry;
  view('status');
}

function showPlay() {
  view('play');
  $('hello').focus();
}

function showResult({ prizeLabel, promoCode }, already) {
  $('result-title').textContent = already ? 'Siz yutgan chegirma' : 'Tabriklaymiz! Chegirmangiz';
  $('prize').textContent = prizeLabel;
  $('code').textContent = promoCode;
  $('result-phone').textContent = `+998 ${formatPhone(localPhone(phone))}`;
  view('result');
  $('prize').focus();
}

// Yangi odamga ro'yxat, ro'yxatdan o'tganga baraban, aylantirganga natija ochiladi.
async function start() {
  showStatus('Yuklanmoqda…');
  try {
    uid = (await signInAnonymously(auth)).user.uid;
    const [user, spin] = await Promise.all([
      getDoc(doc(db, 'users', uid)),
      getDoc(doc(db, 'spins', uid)),
    ]);
    phone = user.data()?.phone;
    if (user.exists() && spin.exists()) showResult(spin.data(), true);
    else if (user.exists()) showPlay();
    else view('register');
  } catch (error) {
    console.error(error);
    showStatus('Ochilmadi', 'Internetni tekshirib, qayta urinib ko‘ring.', true);
  }
}
$('retry').addEventListener('click', start);

// Ro'yxatdan o'tish
const username = () => $('username').value.normalize('NFC').replace(/\s+/g, ' ').trim();
const nameOk = () => username().length >= 3;
const phoneOk = () => /^[2-9]\d{8}$/.test(localPhone($('phone').value));

// Xato bo'lsa maydon ostida ko'rsatadi. To'g'ri bo'lsa true qaytaradi.
function check(id, ok, text) {
  $(id).setAttribute('aria-invalid', String(!ok));
  $(`${id}-error`).textContent = ok ? '' : text;
  return ok;
}

// Raqam yozilayotganda bo'shliqlar o'zi qo'yiladi, kursor joyida qoladi.
let lastDigits = '';
$('phone').addEventListener('input', (e) => {
  const input = e.target;
  const raw = input.value.replace(/\D/g, '');
  let before = input.value.slice(0, input.selectionStart).replace(/\D/g, '').length;
  let digits = localPhone(input.value);
  before = Math.max(0, before - (raw.length - digits.length));
  if (digits === lastDigits && e.inputType === 'deleteContentBackward' && before) {
    digits = digits.slice(0, before - 1) + digits.slice(before); // faqat bo'shliq o'chgan bo'lsa, oldidagi raqam o'chadi
    before--;
  }
  // Ortiqcha bosilgan raqam yozilmaydi. Boshqa davlat raqami joylansa, kesilmaydi va xato ko'rsatiladi.
  if (digits.length === 10 && lastDigits.length === 9 && e.inputType === 'insertText') {
    digits = lastDigits;
    before = Math.min(before - 1, 9);
  }
  lastDigits = digits;
  input.value = formatPhone(digits);
  let caret = 0;
  for (let seen = 0; seen < before && caret < input.value.length; caret++) if (input.value[caret] !== ' ') seen++;
  input.setSelectionRange(caret, caret);
  check('phone', true);
});
$('phone').parentElement.addEventListener('click', () => $('phone').focus());
$('username').addEventListener('input', () => { if (nameOk()) check('username', true); });
// Klaviaturadagi "Keyingi" tugmasi raqam maydoniga o'tkazadi.
$('username').addEventListener('keydown', (e) => {
  if (e.key !== 'Enter' || e.isComposing || phoneOk()) return;
  e.preventDefault();
  $('phone').focus();
});

$('form').addEventListener('submit', async (e) => {
  e.preventDefault();
  const first = check('username', nameOk(), 'Ism kamida 3 ta harf bo‘lsin.');
  const second = check('phone', phoneOk(), 'Raqamni to‘liq yozing: 90 123 45 67.');
  if (!first || !second) return $(first ? 'phone' : 'username').focus();
  $('submit').disabled = true;
  phone = `+998${localPhone($('phone').value)}`;
  const userRef = doc(db, 'users', uid);
  try {
    // Ikkalasi birga yoziladi yoki hech biri yozilmaydi. Raqam band bo'lsa, qoidalar rad etadi.
    const batch = writeBatch(db);
    batch.set(doc(db, 'phones', phone), { uid });
    batch.set(userRef, { phone, username: username(), createdAt: serverTimestamp(), hasSpun: false });
    await batch.commit();
    showPlay();
  } catch (error) {
    // Oldingi urinish yozilib, javobi yetib kelmagan bo'lishi mumkin.
    const saved = await getDoc(userRef).catch(() => null);
    if (saved?.exists()) {
      phone = saved.data().phone;
      showPlay();
    } else {
      const taken = saved && error.code === 'permission-denied';
      if (!taken) console.error(error);
      check('phone', false, taken ? 'Bu raqam allaqachon ro‘yxatdan o‘tgan.' : 'Saqlanmadi. Internetni tekshirib, qayta urinib ko‘ring.');
    }
  }
  $('submit').disabled = false;
});

// Chegirma ro'yxatdan o'tgan vaqtdan chiqadi (bu vaqtni server yozgan). Qoidalar natijani qayta hisoblab tekshiradi.
async function saveSpin() {
  const userRef = doc(db, 'users', uid);
  const spinRef = doc(db, 'spins', uid);
  const user = (await getDoc(userRef)).data();
  const index = segmentIndex(user.createdAt.toMillis());
  const { label, discountPercent } = SEGMENTS[index];
  const result = { username: user.username, phone: user.phone, prizeLabel: label, discountPercent, promoCode: `SPIN-${uid.slice(0, 6).toUpperCase()}` };
  try {
    const batch = writeBatch(db);
    batch.set(spinRef, { ...result, spunAt: serverTimestamp() });
    batch.update(userRef, { hasSpun: true });
    await batch.commit();
  } catch (error) {
    // Oldingi urinish yozilib, javobi yetib kelmagan bo'lishi mumkin.
    if (!(await getDoc(spinRef)).exists()) throw error;
  }
  return { index, result };
}

// Baraban avval natijani saqlaydi, keyin o'sha bo'lakda to'xtaydi.
$('spin').addEventListener('click', async () => {
  $('spin').disabled = true;
  $('spin').textContent = 'Aylanmoqda…';
  $('message').textContent = '';
  try {
    const { index, result } = await saveSpin();
    const end = targetRotation(index, SEGMENTS.map((s) => s.weight), 0.15 + Math.random() * 0.7, 7);
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    await canvas.animate(
      [{ transform: 'rotate(0rad)' }, { transform: `rotate(${end}rad)` }],
      { duration: calm ? 0 : 5000, easing: 'cubic-bezier(0.12, 0.7, 0.1, 1)', fill: 'forwards' },
    ).finished;
    await new Promise((r) => setTimeout(r, 1200)); // qayerda to'xtagani ko'rinsin
    showResult(result, false);
  } catch (error) {
    console.error(error);
    $('message').textContent = 'Aylanmadi. Internetni tekshirib, qayta urinib ko‘ring.';
    $('spin').textContent = 'Aylantirish';
    $('spin').disabled = false;
  }
});

new ResizeObserver(draw).observe(canvas);
document.fonts.load('700 20px "Plus Jakarta Sans"').then(draw, () => {});
start();
