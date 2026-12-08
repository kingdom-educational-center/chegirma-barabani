# Chegirma barabani: GitHub Pages + Firebase

Odam saytga kiradi, ismi va telefon raqamini yozadi, barabanni bir marta aylantiradi, chegirma va promokod oladi. Sayt `frontend/` papkasida, baza qoidalari va `spinWheel` funksiyasi `firebase/` papkasida.

## 1. Firebase Console (brauzerda)

[console.firebase.google.com](https://console.firebase.google.com):

1. **Create a project**.
2. **Authentication > Sign-in method > Anonymous**: yoqing.
3. **Firestore Database > Create database**: joylashuv `europe-west1`, **production mode**.
4. **Blaze** tarifini yoqing (Cloud Functions uchun shart) va budjet ogohlantirishini qo‘ying.
5. **Project settings > Your apps > Web**: ilova qo‘shing va chiqqan `firebaseConfig` qiymatlarini `frontend/firebase-config.js` ga yozing.

## 2. Firebase’ga joylash

[Node.js](https://nodejs.org) 22 yoki yangirog‘i kerak. Windows terminalida, `firebase` papkasida:

```
npm.cmd install -g firebase-tools
npm.cmd --prefix functions install
firebase.cmd login
firebase.cmd use --add
firebase.cmd deploy
```

## 3. GitHub Pages

1. GitHub’da **Settings > Pages > Source: GitHub Actions** ni tanlang. Repo yopiq (private) bo‘lsa, pullik GitHub tarifi kerak yoki repo ochiq bo‘lishi kerak.
2. O‘zgarishlarni `main` ga yuboring. `frontend/` har o‘zgarganda sayt o‘zi yangilanadi.

Manzil GitHub’dagi **Settings > Pages** sahifasida ko‘rinadi. Odamlarga berishdan oldin bir marta o‘zingiz aylantirib ko‘ring: birinchi aylantirishda `config/wheel` bazada o‘zi yaratiladi.

## Chegirmalarni o‘zgartirish

Firestore’da `config/wheel` > `segments`. `weight` butun son: katta bo‘lsa, ko‘proq chiqadi, 0 bo‘lsa, chiqmaydi. Boshlang‘ich ro‘yxat `functions/segments.json` da, u faqat `config/wheel` hali yo‘q paytda ishlatiladi.

## Promokodni tekshirish

Firestore’da `spins` ni `promoCode` bo‘yicha filtrlang. Topilgan hujjat ID si bilan `users` dan ism va raqamni ko‘ring.

## Cheklov

Raqam SMS bilan tasdiqlanmaydi. Kimdir brauzer xotirasini tozalab, boshqa raqam yozsa, yana aylantira oladi. Shuning uchun chegirma berishda raqam haqiqatan o‘sha odamniki ekanini tekshiring.

## Kompyuterda sinash

Java 21 ham kerak. `firebase` papkasida:

```
firebase.cmd emulators:exec --only firestore --project demo-baraban "npm --prefix functions test"
```

Saytni ko‘rish uchun ikkita terminalda:

```
firebase.cmd emulators:start --project demo-baraban
npx.cmd http-server ../frontend -p 3000
```

Keyin `http://localhost:3000` ni oching. `localhost` da sayt haqiqiy bazaga emas, emulatorga ulanadi.
