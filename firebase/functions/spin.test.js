// Firestore emulatori kerak, buyrug'i README da.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { initializeTestEnvironment, assertFails, assertSucceeds } = require('@firebase/rules-unit-testing');
const { doc, getDoc, setDoc, updateDoc, deleteDoc, writeBatch, serverTimestamp } = require('firebase/firestore');
const { initializeApp } = require('firebase-admin/app');
const { getFirestore } = require('firebase-admin/firestore');
const { spin, pickWeighted, isValid } = require('./spin.js');
const segments = require('./segments.json');

if (!process.env.FIRESTORE_EMULATOR_HOST) throw new Error('Testni Firestore emulatori bilan ishga tushiring.');
const projectId = 'demo-baraban';
const admin = getFirestore(initializeApp({ projectId }));
const PHONE = '+998901234567';
let env;

test.before(async () => {
  env = await initializeTestEnvironment({ projectId, firestore: { rules: fs.readFileSync(path.join(__dirname, '../firestore.rules'), 'utf8') } });
});
test.beforeEach(() => env.clearFirestore());
test.after(async () => {
  await env.cleanup();
  await admin.terminate();
});

const as = (uid) => env.authenticatedContext(uid).firestore();
function register(uid, phone = PHONE, extra = {}) {
  const db = as(uid);
  const batch = writeBatch(db);
  batch.set(doc(db, 'phones', phone), { uid });
  batch.set(doc(db, 'users', uid), { phone, username: 'Alisher', createdAt: serverTimestamp(), hasSpun: false, ...extra });
  return batch.commit();
}

test('ehtimol weight ga mos, 0 chiqmaydi', () => {
  const hits = [0, 0, 0];
  for (let i = 0; i < 40000; i++) hits[pickWeighted([1, 0, 3])]++;
  assert.equal(hits[1], 0);
  assert.ok(Math.abs(hits[0] - 10000) < 600, String(hits));
  assert.ok(isValid(segments));
  for (const bad of [undefined, [], [{ label: '5%', discountPercent: 5, weight: 0 }], [{ label: '5%', discountPercent: 5, weight: '1' }]]) assert.equal(isValid(bad), false);
});

test('bitta raqam va bitta foydalanuvchi faqat bir marta ro‘yxatdan o‘tadi', async () => {
  await assertSucceeds(register('a'));
  assert.equal((await admin.doc('users/a').get()).get('phone'), PHONE);
  await assertFails(register('b'));
  await assertFails(register('a', '+998907654321'));
  await assertSucceeds(register('b', '+998907654321'));
});

test('noto‘g‘ri ma’lumot yozilmaydi', async () => {
  for (const phone of ['+79012345678', '+99890123456', '901234567']) await assertFails(register('a', phone));
  for (const extra of [{ hasSpun: true }, { username: 'Al' }, { username: 'a'.repeat(21) }, { username: '    ' }, { admin: true }, { createdAt: new Date(0) }]) await assertFails(register('a', PHONE, extra));
  await assertFails(setDoc(doc(as('a'), 'phones', PHONE), { uid: 'a' }));
  await assertFails(setDoc(doc(as('a'), 'users/a'), { phone: PHONE, username: 'Alisher', createdAt: serverTimestamp(), hasSpun: false }));
});

test('brauzer begona ma’lumotni o‘qiy olmaydi va natijani o‘zgartira olmaydi', async () => {
  await register('a');
  await spin(admin, 'a');
  const [a, b] = [as('a'), as('b')];
  await assertSucceeds(getDoc(doc(a, 'users/a')));
  await assertSucceeds(getDoc(doc(a, 'spins/a')));
  await assertSucceeds(getDoc(doc(env.unauthenticatedContext().firestore(), 'config/wheel')));
  for (const p of ['users/a', 'spins/a', `phones/${PHONE}`]) await assertFails(getDoc(doc(b, p)));
  await assertFails(updateDoc(doc(a, 'users/a'), { hasSpun: false }));
  await assertFails(deleteDoc(doc(a, 'users/a')));
  await assertFails(deleteDoc(doc(a, 'phones', PHONE)));
  await assertFails(updateDoc(doc(a, 'spins/a'), { discountPercent: 100 }));
  await assertFails(setDoc(doc(b, 'spins/b'), { discountPercent: 100 }));
  await assertFails(setDoc(doc(a, 'config/wheel'), { segments: [] }));
});

test('bir vaqtdagi 10 so‘rovdan bittasi aylantiradi, natija bitta', async () => {
  await assert.rejects(spin(admin, 'a'), { code: 'failed-precondition' });
  await register('a');
  const results = await Promise.all(Array.from({ length: 10 }, () => spin(admin, 'a')));
  const fresh = results.filter((r) => !r.already);
  assert.equal(fresh.length, 1);
  assert.equal(new Set(results.map((r) => r.promoCode)).size, 1);
  assert.equal(fresh[0].segments[fresh[0].index].label, fresh[0].prizeLabel);
  const saved = (await admin.doc('spins/a').get()).data();
  assert.match(saved.promoCode, /^SPIN-[2-9A-Z]{6}$/);
  assert.equal(saved.promoCode, fresh[0].promoCode);
  assert.ok(saved.spunAt);
  assert.equal((await admin.doc('users/a').get()).get('hasSpun'), true);
});
