// كاش الجهاز: نسخة المخطط + مسح الكاش عند الخروج أو تغيير المخطط أو «تحديث كامل»
import { db } from "./shared-firebase-config.js?v=6.211";
import { clearIndexedDbPersistence } from "./shared-fb.js?v=6.211";

export const CACHE_SCHEMA = "6.211";
const KEY = "pt-cache-schema";

export async function initCache() {
  try {
    if (localStorage.getItem(KEY) === CACHE_SCHEMA) return;
    await clearIndexedDbPersistence(db);
  } catch (e) { /* مفيش كاش قديم أو المتصفح رافض — عادي */ }
  try { localStorage.setItem(KEY, CACHE_SCHEMA); } catch (e) {}
}

export async function wipeCache() {
  try { await clearIndexedDbPersistence(db); } catch (e) {}
  try { localStorage.removeItem(KEY); } catch (e) {}
}
