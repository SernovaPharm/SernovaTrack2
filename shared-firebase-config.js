// إعدادات Firebase + تهيئة الخدمات (مشروع sernovamandop)
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import { getAuth } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import {
  initializeFirestore, memoryLocalCache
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
// Keep query data only in memory. Persistent snapshots from older builds are not opened.
export const db = initializeFirestore(app, { localCache: memoryLocalCache() });

// v4.1: عنوان الخدمة اللي بتحذف حسابات الدخول من Firebase Authentication
// (Cloudflare Worker، خطوات الإعداد في ملف «خطوات-حذف-الحسابات.txt»).
// سايبه فاضي = الخدمة مش متظبطة، والتطبيق هيقول كده بوضوح بدل ما يفشل في السكوت.
// الصق رابط الـWorker هنا بين العلامتين وبعدين ارفع الملف ده لوحده.
export const AUTH_ADMIN_URL = "https://sernova-auth-admin.mano-mano-vet200000.workers.dev";
