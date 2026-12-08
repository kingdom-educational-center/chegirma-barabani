const { randomInt } = require('node:crypto');
const { FieldValue } = require('firebase-admin/firestore');
const { HttpsError } = require('firebase-functions/v2/https');
const DEFAULT_SEGMENTS = require('./segments.json');

// Adashtiradigan belgilar yo'q: 0/O, 1/I/L.
const ALPHABET = '23456789ABCDEFGHJKMNPQRSTUVWXYZ';
const newCode = () => `SPIN-${Array.from({ length: 6 }, () => ALPHABET[randomInt(ALPHABET.length)]).join('')}`;

// weight katta bo'lsa, ehtimol ham katta. weight 0 hech qachon chiqmaydi.
function pickWeighted(weights) {
  let k = randomInt(weights.reduce((a, b) => a + b, 0));
  return weights.findIndex((w) => (k -= w) < 0);
}

// config/wheel qo'lda tahrirlanadi, shuning uchun har safar tekshiriladi.
function isValid(segments) {
  return Array.isArray(segments)
    && segments.every((s) => s && typeof s.label === 'string' && s.label
      && typeof s.discountPercent === 'number' && s.discountPercent >= 0 && s.discountPercent <= 100
      && Number.isInteger(s.weight) && s.weight >= 0 && s.weight <= 1_000_000)
    && segments.some((s) => s.weight > 0);
}

// Bitta foydalanuvchiga bitta natija. Qayta chaqirilsa, o'sha natija qaytadi.
function spin(db, uid) {
  const userRef = db.doc(`users/${uid}`);
  const spinRef = db.doc(`spins/${uid}`);
  const configRef = db.doc('config/wheel');
  return db.runTransaction(async (tx) => {
    const [user, old, config] = await tx.getAll(userRef, spinRef, configRef);
    if (!user.exists) throw new HttpsError('failed-precondition', 'Avval ro‘yxatdan o‘ting.');
    if (old.exists) {
      const { prizeLabel, discountPercent, promoCode } = old.data();
      return { already: true, prizeLabel, discountPercent, promoCode };
    }
    if (user.get('hasSpun') !== false) throw new HttpsError('failed-precondition', 'Siz barabanni aylantirgansiz.');
    const segments = config.exists ? config.get('segments') : DEFAULT_SEGMENTS;
    if (!isValid(segments)) {
      console.error('config/wheel noto‘g‘ri:', JSON.stringify(segments));
      throw new HttpsError('failed-precondition', 'Baraban sozlanmagan. Xodimga ayting.');
    }
    let promoCode;
    do promoCode = newCode();
    while (!(await tx.get(db.collection('spins').where('promoCode', '==', promoCode).limit(1))).empty);

    const index = pickWeighted(segments.map((s) => s.weight));
    const { label: prizeLabel, discountPercent } = segments[index];
    if (!config.exists) tx.create(configRef, { segments });
    tx.create(spinRef, { prizeLabel, discountPercent, promoCode, spunAt: FieldValue.serverTimestamp() });
    tx.update(userRef, { hasSpun: true });
    // segments ham qaytadi: sozlama hozirgina o'zgargan bo'lsa ham baraban to'g'ri bo'lakda to'xtaydi.
    return { already: false, index, segments, prizeLabel, discountPercent, promoCode };
  }, { maxAttempts: 10 });
}

module.exports = { spin, pickWeighted, isValid };
