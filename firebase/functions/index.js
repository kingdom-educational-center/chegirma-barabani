const { initializeApp } = require('firebase-admin/app');
const { getFirestore } = require('firebase-admin/firestore');
const { onCall, HttpsError } = require('firebase-functions/v2/https');
const { spin } = require('./spin.js');

initializeApp();
const db = getFirestore();

// region frontend/firebase-config.js dagi bilan bir xil bo'lishi kerak.
exports.spinWheel = onCall({ region: 'europe-west1', maxInstances: 5, invoker: 'public' }, (request) => {
  if (!request.auth) throw new HttpsError('unauthenticated', 'Sahifani yangilang.');
  return spin(db, request.auth.uid);
});
