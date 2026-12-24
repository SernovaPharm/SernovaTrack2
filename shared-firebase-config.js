// إعدادات Firebase + تهيئة الخدمات (مشروع sernovamandop)
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import { getAuth } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import {
  initializeFirestore, getFirestore, memoryLocalCache, persistentLocalCache, persistentMultipleTabManager
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

export const firebaseConfig = {
  apiKey: "AIzaSyC-yteBa9HM-W8_nExCNQgnGi4530QXo5Q",
  authDomain: "sernovamandop.firebaseapp.com",
  projectId: "sernovamandop",
  storageBucket: "sernovamandop.firebasestorage.app",
  messagingSenderId: "319320270890",
  appId: "1:319320270890:web:0a7c4e5e7b34f55d287b53"
};

export const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
// v6.211: كاش دائم على الجهاز (IndexedDB) — الشاشة بترسم فورًا من الكاش، وبعدها المزامنة
// بتكمل من آخر نقطة (Firestore بيبعت اللي اتغير بس). لو المتصفح رافض (تصفح خاص/قديم) بنرجع للكاش في الذاكرة.
function pickCache() {
  try { return persistentLocalCache({ tabManager: persistentMultipleTabManager() }); }
  catch (e) { console.warn("persistent cache not available", e); return memoryLocalCache(); }
}
let _db;
try { _db = initializeFirestore(app, { localCache: pickCache() }); }
catch (e) {
  try { _db = initializeFirestore(app, { localCache: memoryLocalCache() }); }
  catch (e2) { _db = getFirestore(app); }
}
export const db = _db;

// v4.1: عنوان الخدمة اللي بتحذف حسابات الدخول من Firebase Authentication
// (Cloudflare Worker، خطوات الإعداد في ملف «خطوات-حذف-الحسابات.txt»).
// سايبه فاضي = الخدمة مش متظبطة، والتطبيق هيقول كده بوضوح بدل ما يفشل في السكوت.
// الصق رابط الـWorker هنا بين العلامتين وبعدين ارفع الملف ده لوحده.
export const AUTH_ADMIN_URL = "https://sernova-auth-admin.mama-vet2028.workers.dev";
