// تحديث التطبيق: يقرأ رقم النسخة المنشورة من version.json ويقارنه برقم النسخة اللي شغالة في الكود.
// قواعد النسخة 1.71:
//  • 1.71: الوضع الإنجليزي: شريط التحديد ومودال الحذف وعنوان سجل الزيارات وأسباب الشك بقت إنجليزي سليم
//    بدل النقل الصوتي. أسماء الأطباء والمناديب عربي زي ما هي.
//  • قواعد النسخة 1.70:
//  • 1.70: حروف الأسماء الأولى (الأفاتار) تفضل عربي، وقاموس إنجليزي أوضح لعناوين وقيم الموقع
//    (Risk / Review / Outside zone / Needs review ...) بدل النقل الصوتي.
//  • قواعد النسخة 1.69:
//  • 1.69: في الوضع الإنجليزي أسماء الأطباء والمناديب تفضل عربي زي ما هي (مفيش ترجمة ولا نقل صوتي),
//    في الجداول والتفاصيل والخريطة والتقارير والطباعة. باقي الواجهة تتترجم عادي.
//  • قواعد النسخة 1.68:
//  • 1.68: (١) تحديث فوري: فحص version.json كل 45 ثانية + عند العودة للتطبيق، وتحديث السيرفس وركر.
//    (٢) المندوب المحذوف أو الموقوف أو اللي اتغيّر كوده بيتطرد فورًا برسالة عربي واضحة،
//    والتأكد من السيرفر مع كل فتح وكل مزامنة وكل دقيقة.
//  • قواعد النسخة 1.67:
//  • 1.67: شيلنا الشيب الأخضر «جوّه الحدود» من كل الواجهات (مدير + مندوب). باقي الحالات زي ما هي،
//    والحساب نفسه ما اتغيّرش. Fake GPS visit زي ما هو.
//  • قواعد النسخة 1.66:
//  • 1.66: مودال التأكيد مكوّن مستقل: أوفرلاي غامق + كارت في النص + زرارين كبار، ثابت في الداكن والفاتح.
//  • قواعد النسخة 1.65:
//  • 1.65: وضع «تحديد» في الجداول: تعليم أكثر من صف، «تحديد الكل»، «حذف (العدد)» بمودال تأكيد عربي
//    ورسالة نجاح. شغال في الأطباء وسجل الزيارات. الحذف الفردي القديم زي ما هو.
//  • قواعد النسخة 1.64:
//  • 1.64: تحديد الموقع ما يعلّقش أبدًا: مهلة كلية 40 ثانية، رسالة عربي واضحة + زرار «حدد موقعي تاني»،
//    محاولة شبكة كبديل لو GPS مش لاقط، وقراءة من نظام أندرويد طول الوقت لو التطبيق شغال.
//  • قواعد النسخة 1.63:
//  • 1.63: نص البادج الأحمر بقى «Fake GPS visit» زي النظام القديم (سجل الزيارات + بوب-أب الخريطة)،
//    وعنوان بانر تفاصيل الزيارة فيه الكلمتين جنب العربي.
//  • قواعد النسخة 1.62:
//  • 1.62: خريطة المتابعة: نافذة تفاصيل المكان بقت بتوري الشك في الموقع والمسافة عن العيادة
//    ومصدر التسجيل (تطبيق أندرويد / متصفح)، وتفاصيل الزيارة بقت بتوري مصدر التسجيل وتطبيقات تغيير الموقع.
//  • قواعد النسخة 1.61:
//  • 1.61: دعم تطبيق أندرويد: لو التطبيق مفتوح جوه الـAPK بياخد قراءة الموقع من النظام
//    ومعاها علم الموك (Location.isMock) وقائمة تطبيقات تغيير الموقع والروت، وتتخزن في geo.mock.
//  • قواعد النسخة 1.60:
//  • 1.60: كاشف الفيك لوكيشن: درجة خطورة وسبب واضح للمدير، المسافة من العيادة، حالات الموقع الأربعة،
//    وأزرار «تأكيد الموقع» و«اعتماد الزيارة» في تفاصيل الزيارة. المندوب مايشوفش دقة ولا مسافة.
//  • قواعد النسخة 1.59:
//  • مقارنة أرقام (1.52 > 1.51) مش مقارنة نص: لو version.json أقدم من الكود أو زيـه، مفيش تنبيه خالص.
//  • التنبيه بيفضل يرجع في كل مرة يفتح فيها المندوب التطبيق طول ما هو على نسخة قديمة،
//    لحد ما يحدّث فعلاً. علامة «اتنبه» بتتسجل في sessionStorage (بتتصفّر مع كل فتح) مش في localStorage،
//    عشان اللي يقفل التطبيق من غير ما يحدّث ما يفضلش على النسخة القديمة من غير ما حد يذكّره.
//  • محاولة إعادة تحميل تلقائية واحدة بس لكل فتحة (sessionStorage)، والباقي بالزر.
//    كده مفيش حلقة إعادة تحميل: بعد إعادة التحميل الكود الجديد شغال ورقم النسخة بقى زي المنشور.
//  • إعادة التحميل بتحدّث السيرفس وركر وتمسح الكاش وتجيب shared-updater.js من الشبكة مباشرة،
//    عشان كاش المتصفح (10 دقايق على GitHub Pages) ما يرجّعش نفس الملف القديم ويعيد التنبيه.
//  • لا يلمس سيرفس وركر الإشعارات (push-scope) ولا كاشه ولا اشتراك الإشعارات.

export const APP_BUILD = "2.20";   // لازم يفضل مطابق لـ version.json واسم كاش sw.js في كل نسخة

const VURL = "version.json";
const EVERY = 40 * 1000;       // v2.17: فحص كل 40 ثانية — التحديث بيحصل لوحده من غير أي ضغط
const SW_EVERY = 3 * 60 * 1000;  // كل 3 دقايق نطلب من السيرفس وركر يشوف نفسه
const GAP = 10 * 1000;         // أقل مدة بين فحصين تلقائيين
const MAX_TRY = 2;            // محاولتين reload لنفس النسخة وبعدها بنسكت خالص (حماية من حلقة التحديث)
const DEFER_MAX = 90 * 1000;  // أقصى تأجيل لو فيه نافذة/فورم مفتوح
const CORE = ["./dash-analytics.js","./dash-app.js","./dash-common.js","./dash-data.js","./dash-kpidetail.js","./dash-page-accounts.js","./dash-page-blank.js","./dash-page-bplans.js","./dash-page-customers.js","./dash-page-ffpeople.js","./dash-page-ffproducts.js","./dash-page-ffteams.js","./dash-page-managers.js","./dash-page-map.js","./dash-page-overview.js","./dash-page-perms.js","./dash-page-plans.js","./dash-page-requests.js","./dash-page-ops.js","./dash-page-rep.js","./dash-page-repnew.js","./dash-page-reports.js","./dash-page-reps.js","./dash-page-settings.js","./dash-page-soon.js","./dash-page-visits.js","./dash-pushui.js","./dash-ui.js","./dash-visitdetail.js","./dash.css","./dashboard.html","./index.html","./push-sw.js","./rep-app.js","./rep-data.js","./rep-gps.js","./rep-install.js","./rep-ui.js","./rep-views.js","./rep.css","./rep.html","./shared-branding.js","./shared-bulk.js","./shared-constants.js","./shared-fb.js","./shared-ff.js","./shared-firebase-config.js","./shared-i18n-data.js","./shared-i18n.js","./shared-libs.js","./shared-perms.js","./shared-push-config.js","./shared-push.js","./shared-reportkit.js","./shared-risk.js","./shared-theme.css","./shared-theme.js","./shared-updater.js","./shared-utils.js"];
const DONE = "pt-upd-done";    // آخر نسخة اتنبه عليها في الفتحة الحالية (sessionStorage)
const TRY = "pt-upd-try";      // محاولات إعادة التحميل التلقائي لنفس النسخة (sessionStorage)
const GIVEUP = "pt-upd-giveup";  // نسخة استسلمنا فيها: مفيش محاولة ولا مربع تاني لنفس النسخة

let last = 0, busy = false, started = false, lastSw = 0, deferFrom = 0, deferTimer = null;

const $ = (s) => document.querySelector(s);
const readLS = (k) => { try { return localStorage.getItem(k) || ""; } catch (e) { return ""; } };
const writeLS = (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} };
const readSS = (k) => { try { return sessionStorage.getItem(k) || ""; } catch (e) { return ""; } };
const writeSS = (k, v) => { try { sessionStorage.setItem(k, v); } catch (e) {} };

export function updateBusy() { return busy; }

/* ---------- مقارنة النسخ ---------- */
const nums = (s) => String(s || "").split(/[^0-9]+/).filter(Boolean).map((x) => parseInt(x, 10) || 0);
export function isNewer(a, b) {
  const x = nums(a), y = nums(b), n = Math.max(x.length, y.length);
  if (!n) return false;
  for (let i = 0; i < n; i++) { const p = x[i] || 0, q = y[i] || 0; if (p !== q) return p > q; }
  return false;
}

/* ---------- الرسالة ---------- */
function overlay(manual) {
  const exists = $("#pt-upd");
  if (exists) return makeUi(exists);
  const d = document.createElement("div");
  d.id = "pt-upd";
  d.setAttribute("dir", "ltr");
  d.style.cssText = "position:fixed;inset:0;z-index:99999;background:rgba(6,14,28,.72);-webkit-backdrop-filter:blur(3px);backdrop-filter:blur(3px);display:flex;align-items:center;justify-content:center;padding:24px;font-family:inherit";
  d.innerHTML = `<div style="width:100%;max-width:360px;background:#0B1F3A;color:#fff;border:1px solid rgba(201,162,75,.55);border-radius:20px;padding:26px 20px;text-align:center;box-shadow:0 24px 60px rgba(0,0,0,.45)">
    <div style="width:62px;height:62px;margin:0 auto 14px;border-radius:50%;background:linear-gradient(135deg,#C9A24B,#E8D5A3);display:flex;align-items:center;justify-content:center;color:#0B1F3A;font-size:30px;font-weight:800">↻</div>
    <div style="font-weight:800;font-size:1.12rem;margin-bottom:6px">App updated</div>
    <div style="color:#E8D5A3;font-size:.95rem;min-height:22px" id="pt-upd-sub">${manual ? "Tap the button to get the new version" : "Starting update…"}</div>
    <div style="margin-top:14px;height:6px;border-radius:6px;background:rgba(255,255,255,.15);overflow:hidden"><div id="pt-upd-bar" style="height:100%;width:${manual ? 0 : 6}%;background:#C9A24B;border-radius:6px;transition:width .35s ease"></div></div>
    <div style="margin-top:8px;font-size:.78rem;color:rgba(255,255,255,.55)" id="pt-upd-step">${manual ? "" : "0/4"}</div>
    <button id="pt-upd-btn" style="margin-top:18px;width:100%;border:0;border-radius:12px;padding:12px;font-weight:800;background:#C9A24B;color:#0B1F3A;font-family:inherit;font-size:1rem;${manual ? "" : "display:none"}">${manual ? "Update now" : "Reload now"}</button>
  </div>`;
  document.body.appendChild(d);
  const ui = makeUi(d);
  if (manual) $("#pt-upd-btn").onclick = () => { const b = $("#pt-upd-btn"); if (b) { b.disabled = true; b.style.opacity = ".6"; } ui.run(); };
  return ui;
}

// واجهة التقدم: 4 خطوات حقيقية + مهلة نهائية وزرار بدل ما الشاشة تعلّق
function makeUi(root) {
  const sub = root.querySelector("#pt-upd-sub"), bar = root.querySelector("#pt-upd-bar");
  const step = root.querySelector("#pt-upd-step"), btn = root.querySelector("#pt-upd-btn");
  let ended = false;
  const api = {
    set(i, text) { if (ended) return; if (sub) sub.textContent = text; if (bar) bar.style.width = Math.round((i / 4) * 100) + "%"; if (step) step.textContent = i + "/4"; },
    async step(i, text) { api.set(i, text); await new Promise((r) => setTimeout(r, 320)); },
    fail(text) {
      if (ended) return; ended = true;
      if (sub) sub.textContent = text || "The update is taking longer than expected. Tap to reload.";
      if (step) step.textContent = "";
      if (btn) { btn.style.display = ""; btn.disabled = false; btn.onclick = () => location.reload(); }
    },
    async run() {
      const t = setTimeout(() => api.fail(), 15000);
      try {
        await api.step(1, "Preparing the new version…");
        await pokeSw(true);
        await api.step(2, "Clearing old files…");
        try { const ks = await caches.keys(); await Promise.all(ks.filter((k) => !/push/i.test(k)).map((k) => caches.delete(k))); } catch (e) {}
        await api.step(3, "Getting the latest version…");
        await warm();
        await api.step(4, "Reloading…");
        const u = new URL(location.href);
        u.searchParams.set("_v", BUILD_SEEN || APP_BUILD);
        u.searchParams.set("_t", String(Date.now()));
        location.replace(u.href);
      } catch (e) { api.fail(); }
      finally { clearTimeout(t); }
    }
  };
  return api;
}

/* ---------- تحميل الملفات من الشبكة مباشرة (يتخطى كاش المتصفح) ---------- */
async function warm() {
  try { await Promise.all(CORE.map((f) => fetch(f, { cache: "reload" }).catch(() => {}))); } catch (e) {}
}

/* ---------- هل فيه حاجة المستخدم بيكتبها دلوقتي؟ ---------- */
function uiBusy() {
  try {
    if (document.querySelector(".modal.show") || document.querySelector(".cf-bg") || document.querySelector("#pt-upd")) return true;
    const ae = document.activeElement;
    if (ae && ["INPUT", "TEXTAREA", "SELECT"].includes(ae.tagName) && String(ae.value || "").trim()) return true;
  } catch (e) {}
  return false;
}

/* ---------- إعادة التحميل بقوة ---------- */
async function hardReload() {
  try {
    const regs = await navigator.serviceWorker.getRegistrations();
    for (const r of regs) {
      if (String(r.scope || "").indexOf("push-scope") >= 0) continue; // سيرفس وركر الإشعارات: لا نلمسه
      try { await r.update(); } catch (e) {}
      if (r.waiting) { try { r.waiting.postMessage({ type: "SKIP_WAITING" }); } catch (e) {} }
    }
  } catch (e) {}
  try {
    const ks = await caches.keys();
    await Promise.all(ks.filter((k) => !/push/i.test(k)).map((k) => caches.delete(k)));
  } catch (e) {}
  // الأهم: نجيب ملف النسخة من الشبكة قبل إعادة التحميل، فكاش المتصفح ما يرجّعش النسخة القديمة
  try { await fetch("./shared-updater.js", { cache: "reload" }); } catch (e) {}
  const u = new URL(location.href);
  u.searchParams.set("_v", APP_BUILD);
  location.replace(u.href);
}

// نطلب من السيرفس وركر يشيّك على نسخته (sw.js) عشان مايفضلش على كاش قديم
async function pokeSw(force) {
  if (!("serviceWorker" in navigator)) return;
  const t = Date.now();
  if (!force && t - lastSw < SW_EVERY) return;
  lastSw = t;
  try {
    const regs = await navigator.serviceWorker.getRegistrations();
    for (const r of regs) {
      if (String(r.scope || "").indexOf("push-scope") >= 0) continue;  // سيرفس وركر الإشعارات: لا نلمسه
      try { await r.update(); } catch (e) {}
    }
  } catch (e) {}
}

const triesFor = (b) => { const v = readSS(TRY); const p = v.split("|"); return p[0] === b ? (+p[1] || 0) : 0; };

let BUILD_SEEN = "";

function begin(build) {
  busy = true;
  BUILD_SEEN = build;
  writeSS(DONE, build);
  const n = triesFor(build) + 1;
  writeSS(TRY, build + "|" + n);
  // v2.20: محاولتين تحديث تلقائي وبعدها بنسكت تمامًا — مفيش reload تالت ومفيش مربع،
  // عشان لو الأرقام مش متطابقة في النسخة المنشورة التطبيق مايفضلش يلف في حلقة.
  if (n > MAX_TRY) { writeSS(GIVEUP, build); busy = false; return; }
  const ui = overlay(false);
  setTimeout(() => ui.run(), 400);
}

/* ---------- الفحص ---------- */
export async function checkNow(force) {
  if (busy) return true;
  const t = Date.now();
  if (!force && t - last < GAP) return false;
  last = t;
  let b = "";
  try {
    const ac = new AbortController();
    const to = setTimeout(() => { try { ac.abort(); } catch (e) {} }, 4000);   // الفحص ما يعلّقش التطبيق على شبكة بطيئة
    let r;
    try { r = await fetch(VURL + "?t=" + t, { cache: "no-store", signal: ac.signal }); }
    finally { clearTimeout(to); }
    if (!r.ok) return false;
    const j = await r.json();
    b = String((j && (j.build || j.v)) || "");
  } catch (e) { return false; }
  if (!b) return false;
  if (readSS(GIVEUP) === b) return false;   // استسلمنا للنسخة دي قبل كده في نفس الفتحة
  pokeSw(force);
  if (!isNewer(b, APP_BUILD)) {                            // نفس النسخة أو أقدم: مفيش تحديث
    if (readSS(DONE) === b) writeSS(DONE, "");
    return false;
  }
  // لو المستخدم بيكتب أو فيه نافذة مفتوحة: نستنى شوية (بحد أقصى 90 ثانية) وبعدين نحدّث برضه
  if (uiBusy() && Date.now() - deferFrom < DEFER_MAX) {
    if (!deferFrom) deferFrom = Date.now();
    if (!deferTimer) deferTimer = setTimeout(() => { deferTimer = null; checkNow(true); }, 5000);
    return true;
  }
  deferFrom = 0;
  begin(b);
  return true;
}

// قبل أي عملية مهمة: لو فيه نسخة جديدة، يوقف العملية ويبدأ التحديث
export async function guardAction() {
  if (busy) throw new Error("App is updating… one moment");
  // مش بنستنى الشبكة قبل كل عملية: الفحص التلقائي اللي شغال كل 45 ثانية كفاية،
  // وإلا كل حفظ أو حذف كان بيستنى round-trip كامل على الشبكة (وده كان بيحسّس التطبيق بالبطء)
  if (Date.now() - last > 45 * 1000) { const has = await checkNow(true); if (has || busy) throw new Error("App is updating… one moment"); }
}

export function initUpdate() {
  if (started) return;
  started = true;
  setTimeout(() => checkNow(true), 2500);
  setInterval(() => checkNow(), EVERY);
  document.addEventListener("visibilitychange", () => { if (!document.hidden) checkNow(); });
  window.addEventListener("focus", () => checkNow());
  window.addEventListener("online", () => checkNow(true));
  window.__ptUpdater = { checkNow, APP_BUILD, isNewer };
}
