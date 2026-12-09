# Chegirma barabani: GitHub Pages + Firebase

Odam saytga kiradi, ismi va telefon raqamini yozadi, barabanni bir marta aylantiradi, chegirma oladi.

Sayt: https://kingdom-educational-center.github.io/chegirma-barabani/

- `frontend/`: sayt. `main` ga o‘zgarish tushsa, GitHub Pages’da o‘zi yangilanadi.
- `firebase/firestore.rules`: baza qoidalari. Firebase’ning bepul Spark tarifi yetadi.

## Ma’lumotlar

[Firestore](https://console.firebase.google.com/project/kingdom-random-wheele/firestore)’da:

- `spins`: natijalar. Har birida ism (`username`), raqam (`phone`), chegirma (`discountPercent`) va vaqt (`spunAt`).
- `users`: ro‘yxatdan o‘tganlar, hali aylantirmaganlar ham.
- `phones`: bitta raqam ikki marta o‘tmasligi uchun.

Mijozni topish uchun `spins` ni `phone` bo‘yicha (`+998901234567` ko‘rinishida) filtrlang.

## Chegirma qanday tanlanadi

| Chegirma | 100 tadan |
|---|---|
| 5% | 75 |
| 10% | 15 |
| 15% | 7 |
| 20% | 3 |

Barabandagi bo‘laklar teng, ehtimol esa shu jadvaldagidek.

Natija ro‘yxatdan o‘tgan vaqtning millisekundidan chiqadi. Bu vaqtni Firebase serveri yozadi. Natija saqlanayotganda qoidalar uni qayta hisoblaydi va noto‘g‘risini rad etadi.

Ehtimolni o‘zgartirish uchun `frontend/wheel.js` dagi `SEGMENTS` va `firestore.rules` dagi `prizeFor` birga o‘zgartiriladi. Keyin qoidalar Firebase Console’dagi **Firestore > Rules** bo‘limida e’lon qilinadi.

## Cheklov

Raqam SMS bilan tasdiqlanmaydi. Kimdir brauzer xotirasini tozalab, boshqa raqam yozsa, yana aylantira oladi. Shuning uchun chegirma berishda raqam haqiqatan o‘sha odamniki ekanini tekshiring.
