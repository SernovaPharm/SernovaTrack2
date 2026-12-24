var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __esm = (fn, res) => function __init() {
  return fn && (res = (0, fn[__getOwnPropNames(fn)[0]])(fn = 0)), res;
};
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __reExport = (target, mod, secondTarget) => (__copyProps(target, mod, "default"), secondTarget && __copyProps(secondTarget, mod, "default"));

// shared-firebase-config.js
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import { getAuth } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import {
  initializeFirestore,
  getFirestore,
  memoryLocalCache,
  persistentLocalCache,
  persistentMultipleTabManager
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
function pickCache() {
  try {
    return persistentLocalCache({ tabManager: persistentMultipleTabManager() });
  } catch (e) {
    console.warn("persistent cache not available", e);
    return memoryLocalCache();
  }
}
var firebaseConfig, app, auth, _db, db, AUTH_ADMIN_URL;
var init_shared_firebase_config = __esm({
  "shared-firebase-config.js"() {
    firebaseConfig = {
      apiKey: "AIzaSyC-yteBa9HM-W8_nExCNQgnGi4530QXo5Q",
      authDomain: "sernovamandop.firebaseapp.com",
      projectId: "sernovamandop",
      storageBucket: "sernovamandop.firebasestorage.app",
      messagingSenderId: "319320270890",
      appId: "1:319320270890:web:0a7c4e5e7b34f55d287b53"
    };
    app = initializeApp(firebaseConfig);
    auth = getAuth(app);
    try {
      _db = initializeFirestore(app, { localCache: pickCache() });
    } catch (e) {
      try {
        _db = initializeFirestore(app, { localCache: memoryLocalCache() });
      } catch (e2) {
        _db = getFirestore(app);
      }
    }
    db = _db;
    AUTH_ADMIN_URL = "https://sernova-auth-admin.mama-vet2028.workers.dev";
  }
});

// shared-fb.js
var shared_fb_exports = {};
__export(shared_fb_exports, {
  deleteApp: () => deleteApp,
  initializeApp: () => initializeApp2
});
import * as firebase_firestore_star from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
import * as firebase_auth_star from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import { initializeApp as initializeApp2, deleteApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
var init_shared_fb = __esm({
  "shared-fb.js"() {
    __reExport(shared_fb_exports, firebase_firestore_star);
    __reExport(shared_fb_exports, firebase_auth_star);
  }
});

// shared-cache.js
var shared_cache_exports = {};
__export(shared_cache_exports, {
  CACHE_SCHEMA: () => CACHE_SCHEMA,
  initCache: () => initCache,
  wipeCache: () => wipeCache
});
async function initCache() {
  try {
    if (localStorage.getItem(KEY2) === CACHE_SCHEMA) return;
    await (0, shared_fb_exports.clearIndexedDbPersistence)(db);
  } catch (e) {
  }
  try {
    localStorage.setItem(KEY2, CACHE_SCHEMA);
  } catch (e) {
  }
}
async function wipeCache() {
  try {
    await (0, shared_fb_exports.clearIndexedDbPersistence)(db);
  } catch (e) {
  }
  try {
    localStorage.removeItem(KEY2);
  } catch (e) {
  }
}
var CACHE_SCHEMA, KEY2;
var init_shared_cache = __esm({
  "shared-cache.js"() {
    init_shared_firebase_config();
    init_shared_fb();
    CACHE_SCHEMA = "6.211";
    KEY2 = "pt-cache-schema";
  }
});

// shared-sections.js
init_shared_firebase_config();
init_shared_fb();
var SECTION_FLAGS = [
  ["b-visits", "Visits Log / Today & History"],
  ["b-plans", "Visits Plans"],
  ["doctors", "Doctors"],
  ["b-leaves", "Leaves"],
  ["b-timeoff", "Time Off Territory"],
  ["b-expenses", "Expenses"],
  ["b-car", "Car Expenses"],
  ["b-requests", "Customer Request"],
  ["b-events", "Events"]
];
var keys = new Set(SECTION_FLAGS.map(([key]) => key));
var clean = (source) => Object.fromEntries(SECTION_FLAGS.map(([key]) => [key, source?.[key] !== false]));
var flags = clean(null);
var started = false;
var subscribers = /* @__PURE__ */ new Set();
function sectionEnabled(key) {
  return !keys.has(key) || flags[key] !== false;
}
function watchSections(fn) {
  subscribers.add(fn);
  if (!started) {
    started = true;
    (0, shared_fb_exports.onSnapshot)((0, shared_fb_exports.doc)(db, "settings", "branding"), (snapshot) => {
      const next = clean(snapshot.data()?.enabledSections);
      if (JSON.stringify(flags) === JSON.stringify(next)) return;
      flags = next;
      for (const update of subscribers) update();
    }, (e) => console.warn("Section settings could not be refreshed", e));
  }
  return () => subscribers.delete(fn);
}
async function saveSections(source) {
  await (0, shared_fb_exports.setDoc)((0, shared_fb_exports.doc)(db, "settings", "branding"), { enabledSections: clean(source) }, { merge: true });
}

// shared-build.js
var APP_BUILD = "6.211";

// shared-updater.js
var VURL = "version.json";
var EVERY = 40 * 1e3;
var SW_EVERY = 3 * 60 * 1e3;
var GAP = 10 * 1e3;
var MAX_TRY = 1;
var DEFER_MAX = 90 * 1e3;
var CORE = ["./shared-sections.js", "./rep-work-requests.js", "./shared-work-requests.js", "./dash-analytics.js", "./dash-app.js", "./dash-common.js", "./dash-data.js", "./dash-kpidetail.js", "./dash-mobile.js", "./dash-page-bplans.js", "./dash-page-customers.js", "./dash-page-ffpeople.js", "./dash-page-ffproducts.js", "./dash-page-ffteams.js", "./dash-page-managers.js", "./dash-page-map.js", "./dash-page-overview.js", "./dash-page-perms.js", "./dash-page-plans.js", "./dash-page-requests.js", "./dash-page-ops.js", "./dash-page-rep.js", "./dash-page-repnew.js", "./dash-page-reports.js", "./dash-page-reps.js", "./dash-page-settings.js", "./dash-page-visits.js", "./dash-pushui.js", "./dash-ui.js", "./dash-visitdetail.js", "./dash.css", "./dashboard.html", "./index.html", "./push-sw.js", "./rep-app.js", "./rep-data.js", "./rep-gps.js", "./rep-install.js", "./rep-ui.js", "./rep-views.js", "./rep.css", "./rep.html", "./shared-branding.js", "./shared-bulk.js", "./shared-constants.js", "./shared-fb.js", "./shared-ff.js", "./shared-firebase-config.js", "./shared-i18n-data.js", "./shared-build.js", "./shared-title.js", "./shared-i18n.js", "./shared-libs.js", "./shared-login-map.js", "./shared-logins.js", "./shared-password.js", "./shared-perms.js", "./shared-push-config.js", "./shared-push.js", "./shared-reportkit.js", "./shared-risk.js", "./shared-theme.css", "./shared-theme.js", "./shared-updater.js", "./shared-utils.js"];
var DONE = "pt-upd-done";
var TRY = "pt-upd-try";
var GIVEUP = "pt-upd-giveup";
var last = 0;
var busy = false;
var started2 = false;
var lastSw = 0;
var deferFrom = 0;
var deferTimer = null;
var inApk = () => {
  try {
    if (window.SernovaTransport || window.AndroidNative) return true;
    const ua = String(navigator.userAgent || "");
    return /SernovaTrack\//i.test(ua) || /;\s*wv\)/i.test(ua) || /Android/i.test(ua) && /Version\/[\d.]+.*Chrome\//i.test(ua);
  } catch (e) {
    return false;
  }
};
var readSS = (k) => {
  try {
    return sessionStorage.getItem(k) || "";
  } catch (e) {
    return "";
  }
};
var writeSS = (k, v) => {
  try {
    sessionStorage.setItem(k, v);
  } catch (e) {
  }
};
var nums = (s) => String(s || "").split(/[^0-9]+/).filter(Boolean).map((x2) => parseInt(x2, 10) || 0);
function isNewer(a, b) {
  const x2 = nums(a), y = nums(b), n = Math.max(x2.length, y.length);
  if (!n) return false;
  for (let i = 0; i < n; i++) {
    const p = x2[i] || 0, q2 = y[i] || 0;
    if (p !== q2) return p > q2;
  }
  return false;
}
async function warm() {
  try {
    await Promise.all(CORE.map((f4) => fetch(f4, { cache: "reload" }).catch(() => {
    })));
  } catch (e) {
  }
}
function uiBusy() {
  try {
    if (document.querySelector(".modal.show") || document.querySelector(".cf-bg")) return true;
    const ae = document.activeElement;
    if (ae && ["INPUT", "TEXTAREA", "SELECT"].includes(ae.tagName) && String(ae.value || "").trim()) return true;
  } catch (e) {
  }
  return false;
}
async function pokeSw(force) {
  if (!("serviceWorker" in navigator)) return;
  const t2 = Date.now();
  if (!force && t2 - lastSw < SW_EVERY) return;
  lastSw = t2;
  try {
    const regs = await navigator.serviceWorker.getRegistrations();
    for (const r of regs) {
      if (String(r.scope || "").indexOf("push-scope") >= 0) continue;
      try {
        await r.update();
      } catch (e) {
      }
      try {
        if (r.waiting) r.waiting.postMessage({ type: "SKIP_WAITING" });
      } catch (e) {
      }
    }
  } catch (e) {
  }
}
var triesFor = (b) => {
  const v = readSS(TRY);
  const p = v.split("|");
  return p[0] === b ? +p[1] || 0 : 0;
};
var BUILD_SEEN = "";
function begin(build2) {
  busy = true;
  BUILD_SEEN = build2;
  writeSS(DONE, build2);
  const n = triesFor(build2) + 1;
  writeSS(TRY, build2 + "|" + n);
  if (n > MAX_TRY) {
    writeSS(GIVEUP, build2);
    busy = false;
    return;
  }
  setTimeout(() => silentUpdate(build2), 300);
}
async function silentUpdate(build2) {
  try {
    await pokeSw(true);
  } catch (e) {
  }
  try {
    const ks = await caches.keys();
    await Promise.all(ks.filter((k) => /^pt-sernova-v/.test(k) && k !== `pt-sernova-v${build2}`).map((k) => caches.delete(k)));
  } catch (e) {
  }
  try {
    await Promise.race([warm(), new Promise((r) => setTimeout(r, 8e3))]);
  } catch (e) {
  }
  const u = new URL(location.href);
  u.searchParams.set("_v", build2 || APP_BUILD);
  u.searchParams.set("_t", String(Date.now()));
  location.replace(u.href);
}
async function checkNow(force) {
  if (inApk()) return false;
  if (busy) return true;
  const t2 = Date.now();
  if (!force && t2 - last < GAP) return false;
  last = t2;
  let b = "";
  try {
    const ac = new AbortController();
    const to = setTimeout(() => {
      try {
        ac.abort();
      } catch (e) {
      }
    }, 4e3);
    let r;
    try {
      r = await fetch(VURL + "?t=" + t2, { cache: "no-store", signal: ac.signal });
    } finally {
      clearTimeout(to);
    }
    if (!r.ok) return false;
    const j = await r.json();
    b = String(j && (j.build || j.v) || "");
  } catch (e) {
    return false;
  }
  if (!b) return false;
  if (readSS(GIVEUP) === b) return false;
  pokeSw(force);
  if (!isNewer(b, APP_BUILD)) {
    if (readSS(DONE) === b) writeSS(DONE, "");
    return false;
  }
  if (triesFor(b) >= MAX_TRY || new URL(location.href).searchParams.get("_v") === b) {
    writeSS(GIVEUP, b);
    return false;
  }
  if (uiBusy() && Date.now() - deferFrom < DEFER_MAX) {
    if (!deferFrom) deferFrom = Date.now();
    if (!deferTimer) deferTimer = setTimeout(() => {
      deferTimer = null;
      checkNow(true);
    }, 5e3);
    return true;
  }
  deferFrom = 0;
  begin(b);
  return true;
}
async function guardAction() {
  if (busy) throw new Error("App is updating\u2026 one moment");
  if (Date.now() - last > 45 * 1e3) {
    const has = await checkNow(true);
    if (has || busy) throw new Error("App is updating\u2026 one moment");
  }
}
function initUpdate() {
  if (started2) return;
  if (inApk()) {
    started2 = true;
    return;
  }
  started2 = true;
  checkNow(true);
  setInterval(() => checkNow(), EVERY);
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden) checkNow();
  });
  window.addEventListener("focus", () => checkNow());
  window.addEventListener("online", () => checkNow(true));
  window.__ptUpdater = { checkNow, APP_BUILD, isNewer };
}

// shared-theme.js
var KEY = "pt-theme";
function getPref() {
  try {
    return localStorage.getItem(KEY) || "dark";
  } catch (e) {
    return "dark";
  }
}
function effective() {
  const p = getPref();
  return p === "auto" ? window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light" : p;
}
function applyTheme() {
  const t2 = effective(), h = document.documentElement;
  h.setAttribute("data-theme", t2);
  h.setAttribute("data-bs-theme", t2);
  const m = document.querySelector('meta[name="theme-color"]');
  if (m) m.setAttribute("content", t2 === "dark" ? "#0A1424" : "#0B1F3A");
  window.dispatchEvent(new Event("pt-theme"));
}
function setPref(p) {
  try {
    localStorage.setItem(KEY, p);
  } catch (e) {
  }
  applyTheme();
}
applyTheme();
if (window.matchMedia) window.matchMedia("(prefers-color-scheme: dark)").addEventListener?.("change", () => {
  if (getPref() === "auto") applyTheme();
});

// shared-i18n.js
var getLang = () => "en";
var isEn = () => true;
var dateLoc = () => "en-GB";
function t(s) {
  return s;
}
var tExact = t;
function applyDir() {
  const root = document.documentElement;
  root.setAttribute("dir", "ltr");
  root.setAttribute("lang", "en");
  const link = [...document.querySelectorAll('link[href*="bootstrap"]')].find((x2) => /bootstrap(\.rtl)?\.min\.css/.test(x2.href));
  if (link && !link.href.endsWith("bootstrap.min.css")) link.href = link.href.replace(/bootstrap(\.rtl)?\.min\.css/, "bootstrap.min.css");
}
function translateTree() {
}
function registerNames() {
}

// shared-title.js
var APP_TITLE = "Sernova Track Dashboard";
function initTitleAnim() {
  const reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  document.title = APP_TITLE;
  if (reduce) return;
  const text = APP_TITLE + "   ";
  let i = 0, timer2 = null;
  const step = () => {
    document.title = text.slice(i) + text.slice(0, i);
    i = (i + 1) % text.length;
  };
  const start2 = () => {
    if (timer2) return;
    step();
    timer2 = setInterval(step, 420);
  };
  const stop2 = () => {
    if (timer2) {
      clearInterval(timer2);
      timer2 = null;
    }
    document.title = APP_TITLE;
  };
  document.addEventListener("visibilitychange", () => document.hidden ? stop2() : start2());
  window.addEventListener("focus", start2);
  window.addEventListener("blur", stop2);
  start2();
}

// dash-data.js
init_shared_firebase_config();

// shared-constants.js
var MATCH_RADIUS_M = 150;
var LOGIN_DOMAIN = "pharmatrack.local";
var APP_ANDROID_OPEN = "intent:#Intent;package=com.sernova.track;action=android.intent.action.MAIN;category=android.intent.category.LAUNCHER;S.browser_fallback_url=" + encodeURIComponent("https://github.com/SernovaPharm/SernovaTrack2/releases/latest") + ";end";
var DAYS = [
  { key: "sat", name: "Saturday" },
  { key: "sun", name: "Sunday" },
  { key: "mon", name: "Monday" },
  { key: "tue", name: "Tuesday" },
  { key: "wed", name: "Wednesday" },
  { key: "thu", name: "Thursday" }
];
var LOC_STATUS = {
  matched: { label: "", cls: "success" },
  // بطلب من البشمهندس (10 ديسمبر): الشيب الأخضر «جوّه الحدود» ميتعرضش في الواجهة
  mismatch: { label: "Outside zone", cls: "danger" },
  reference: { label: "Reference location", cls: "gold" },
  pending: { label: "Pending sync", cls: "secondary" },
  missing: { label: "No location data", cls: "secondary" }
};
var REVIEW_STATUS = {
  pending: "Under review",
  confirmed: "Location confirmed",
  approved: "Visit approved",
  rejected: "Rejected"
};
var VISIT_KIND = { planned: "Planned", late: "Late", unplanned: "Unplanned" };
var VISIT_TYPE = { single: "Single", double: "Double" };
var COLORS = {
  navy: "#0F1B33",
  navy2: "#1B2C52",
  gold: "#C9962B",
  gold2: "#E8D5A3",
  bg: "#F6F7FB",
  success: "#1E8E5A",
  danger: "#C62F3E"
};

// shared-utils.js
var AR_DIGITS = "\u0660\u0661\u0662\u0663\u0664\u0665\u0666\u0667\u0668\u0669";
var FA_DIGITS = "\u06F0\u06F1\u06F2\u06F3\u06F4\u06F5\u06F6\u06F7\u06F8\u06F9";
function latinDigits(s) {
  return String(s ?? "").replace(/[٠-٩۰-۹]/g, (ch) => {
    const i = AR_DIGITS.indexOf(ch);
    return String(i >= 0 ? i : FA_DIGITS.indexOf(ch));
  });
}
function normText(s) {
  return latinDigits(s).toLowerCase().replace(/[\u064B-\u065F\u0670\u0640]/g, "").replace(/[أإآٱ]/g, "\u0627").replace(/ى/g, "\u064A").replace(/ة/g, "\u0647").replace(/^(د\.?|dr\.?|دكتور|الدكتور)\s+/i, "").replace(/\s+/g, " ").trim();
}
function esc(s) {
  return String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
}
function normCode(s) {
  return latinDigits(s).toLowerCase().replace(/[^a-z0-9_-]/g, "");
}
function repEmail(code, suffix = "") {
  return `${normCode(code)}${suffix ? "." + suffix : ""}@${LOGIN_DOMAIN}`;
}
var LOGIN_SUFFIX_CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
function loginSuffix(n = 4) {
  const a = new Uint32Array(n);
  try {
    globalThis.crypto.getRandomValues(a);
  } catch (e) {
    for (let i = 0; i < n; i++) a[i] = Math.floor(Math.random() * 1e9);
  }
  let out = "";
  for (let i = 0; i < n; i++) out += LOGIN_SUFFIX_CHARS[a[i] % LOGIN_SUFFIX_CHARS.length];
  return out;
}
function cyrb53(str, seed = 0) {
  let h1 = 3735928559 ^ seed, h2 = 1103547991 ^ seed;
  for (let i = 0; i < str.length; i++) {
    const ch = str.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  h1 = Math.imul(h1 ^ h1 >>> 16, 2246822507) ^ Math.imul(h2 ^ h2 >>> 13, 3266489909);
  h2 = Math.imul(h2 ^ h2 >>> 16, 2246822507) ^ Math.imul(h1 ^ h1 >>> 13, 3266489909);
  return (h2 >>> 0).toString(16).padStart(8, "0") + (h1 >>> 0).toString(16).padStart(8, "0");
}
function doctorId(name, area) {
  return "d_" + cyrb53(normText(name) + "|" + normText(area));
}
function haversine(lat1, lon1, lat2, lon2) {
  const R = 6371e3, rad = (x2) => x2 * Math.PI / 180;
  const dLat = rad(lat2 - lat1), dLon = rad(lon2 - lon1);
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(rad(lat1)) * Math.cos(rad(lat2)) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(a));
}
function refDistanceM(v, ref) {
  if (!v || !ref || typeof ref.lat !== "number" || typeof ref.lng !== "number") return null;
  const lat = Number(v.lat), lng = Number(v.lng);
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;
  return Math.round(haversine(lat, lng, ref.lat, ref.lng));
}
function locStatusOf(v, ref, radius) {
  const d = refDistanceM(v, ref);
  if (d == null) return "reference";
  return d <= (radius || MATCH_RADIUS_M) ? "matched" : "mismatch";
}
function serverIso(x2) {
  const t2 = x2 && x2.serverTime;
  if (!t2) return "";
  try {
    const d = typeof t2.toDate === "function" ? t2.toDate() : t2 instanceof Date ? t2 : typeof t2.seconds === "number" ? new Date(t2.seconds * 1e3) : null;
    return d && !isNaN(d.getTime()) ? d.toISOString() : "";
  } catch (e) {
    return "";
  }
}
var p2 = (n) => String(n).padStart(2, "0");
function dayKeyOf(d = /* @__PURE__ */ new Date()) {
  return `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`;
}
var S = (v) => typeof v === "string" ? v : v == null ? "" : String(v);
var DAYKEY_RE = /^\d{4}-\d{2}-\d{2}$/;
var validDayKey = (k) => typeof k === "string" && DAYKEY_RE.test(k);
function serverDayKey(x2) {
  const t2 = x2 && x2.serverTime;
  if (!t2) return "";
  try {
    const d = typeof t2.toDate === "function" ? t2.toDate() : t2 instanceof Date ? t2 : typeof t2.seconds === "number" ? new Date(t2.seconds * 1e3) : null;
    return d && !isNaN(d.getTime()) ? dayKeyOf(d) : "";
  } catch (e) {
    return "";
  }
}
function parseDayKey(k) {
  const [y, m, d] = k.split("-").map(Number);
  return new Date(y, m - 1, d, 12);
}
function addDays(k, n) {
  const d = parseDayKey(k);
  d.setDate(d.getDate() + n);
  return dayKeyOf(d);
}
function weekStartOf(k = dayKeyOf()) {
  const d = parseDayKey(k);
  return addDays(k, -((d.getDay() + 1) % 7));
}
function planDayKey(weekStart, i) {
  return addDays(weekStart, i);
}
function fmtShortDate(k) {
  if (!validDayKey(k)) return "\u2014";
  return parseDayKey(k).toLocaleDateString(dateLoc(), { day: "numeric", month: "short" });
}
function fmtTime(ts) {
  const d = toDate(ts);
  return d ? d.toLocaleTimeString(dateLoc(), { hour: "2-digit", minute: "2-digit" }) : "\u2014";
}
function toDate(ts) {
  if (!ts) return null;
  if (ts.toDate) return ts.toDate();
  const d = new Date(ts);
  return isNaN(d) ? null : d;
}
function fmtDist(m) {
  return m == null ? "\u2014" : m >= 1e3 ? (m / 1e3).toFixed(1) + (isEn() ? " km" : " km") : Math.round(m) + (isEn() ? " m" : " m");
}
function pct(a, b) {
  return b > 0 ? Math.round(a * 100 / b) : 0;
}
function chunk(arr, n) {
  const o = [];
  for (let i = 0; i < arr.length; i += n) o.push(arr.slice(i, i + n));
  return o;
}
function mapsLink(lat, lng) {
  if (!Number.isFinite(lat) || !Number.isFinite(lng) || Math.abs(lat) > 90 || Math.abs(lng) > 180) return "";
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${lat},${lng}`)}`;
}
function planItems(plan) {
  if (!plan || !plan.days || !validDayKey(plan.weekStart)) return [];
  const out = [];
  DAYS.forEach((d, i) => {
    (Array.isArray(plan.days[d.key]) ? plan.days[d.key] : []).forEach((it, order) => {
      if (plan.status === "approved" && plan.approvedVisits && !plan.approvedVisits[d.key]?.includes(it.doctorId)) return;
      out.push({ ...it, dayKey: planDayKey(plan.weekStart, i), order, planId: plan.id });
    });
  });
  return out;
}
var DR_RE = /^(الدكتور|دكتور|د\.|د\/|د\s|dr[.\s])/i;
function drName(n) {
  const s = (typeof n === "string" ? n : n == null ? "" : String(n)).trim();
  return !s || DR_RE.test(s) ? s : "Dr. " + s;
}
function stripDr(n) {
  const s = (typeof n === "string" ? n : n == null ? "" : String(n)).trim();
  return s.replace(/^(الدكتور|دكتور|د\.|د\/|د\s|dr[.\s])\s*/i, "");
}
function drDays(days) {
  const o = {};
  Object.entries(days && typeof days === "object" ? days : {}).forEach(([k, a]) => {
    o[k] = Array.isArray(a) ? a.map((it) => it && typeof it === "object" ? { ...it, doctorName: drName(it.doctorName) } : it) : a;
  });
  return o;
}
var _nm = (v) => String(v == null ? "" : v).trim().toLowerCase();
function employeeFor(employees, rep) {
  if (!rep) return null;
  const c = normCode(rep.code);
  const list3 = employees || [];
  return c && list3.find((e) => normCode(e.code) === c) || list3.find((e) => _nm(e.name) === _nm(rep.name)) || null;
}
function displayCode(v) {
  const s = String(v == null ? "" : v).trim();
  if (!s) return "";
  if (s.indexOf("@") >= 0) {
    const local = s.split("@")[0];
    const m = local.match(/^([rm])-(\d+)/i);
    return m ? m[1].toUpperCase() + "-" + m[2] : local.toUpperCase();
  }
  return s.toUpperCase();
}
var INTERNAL_LOGIN_DOMAIN = "@pharmatrack.local";
function appCreatedAccount(rep, registry) {
  if (!rep) return false;
  const uid = String(rep.authUid || rep.id || "");
  if (uid && registry && typeof registry.has === "function" && registry.has(uid)) return true;
  const email = String(rep.loginEmail || rep.email || "").trim().toLowerCase();
  return !!email && email.slice(-INTERNAL_LOGIN_DOMAIN.length) === INTERNAL_LOGIN_DOMAIN;
}
function sweepEligible(rep, registry, employees) {
  if (!rep) return false;
  if (employeeFor(employees || [], rep)) return false;
  return appCreatedAccount(rep, registry);
}
function managerRecordFor(managers, profile) {
  const list3 = managers || [];
  if (!profile) return null;
  const c = normCode(profile.code);
  if (c) {
    const byCode = list3.find((m) => normCode(m.code) === c);
    if (byCode) return byCode;
  }
  const n = String(profile.name == null ? "" : profile.name).trim().toLowerCase();
  return n && list3.find((m) => String(m.name == null ? "" : m.name).trim().toLowerCase() === n) || null;
}
var sweepNameKey = (v) => String(v == null ? "" : v).trim().toLowerCase().replace(/\s+/g, " ");
var sweepRoleKey = (p) => String(p && p.role || "").trim().toLowerCase();
function sweepPlan({ employees, users, profiles, registry, managers, selfUid, busy: busy3 } = {}) {
  const emps = employees || [], us = users || [], pr = profiles || [], reg = registry || [], mgrs = managers || [];
  if ((us.length || pr.length) && !reg.length) return { skip: "registry-empty", targets: [], kept: [] };
  if (!emps.length && (us.length || pr.length)) return { skip: "employees-empty", targets: [], kept: [] };
  const map2 = new Map(reg.map((t2) => [t2.id, t2]));
  const busyIds = new Set(busy3 || []);
  const targets = [];
  const kept = [];
  for (const u of us) {
    if (!sweepEligible({ id: u.id, ...u }, map2, emps)) continue;
    if (busyIds.has(String(u.id))) {
      kept.push({ kind: "rep", code: S(u.code) });
      continue;
    }
    targets.push({ kind: "rep", doc: u });
  }
  const self = String(selfUid || "");
  const realManagers = pr.filter((q2) => sweepRoleKey(q2) === "supervisor" && managerRecordFor(mgrs, q2));
  for (const p of pr) {
    const id = String(p.id || "");
    if (!id || id === self) continue;
    if (sweepRoleKey(p) !== "supervisor") continue;
    if (managerRecordFor(mgrs, p)) continue;
    if (!appCreatedAccount({ id, loginEmail: p.email, email: p.email }, map2)) continue;
    const myReps = us.filter((u) => String(u.managerId || "") === id);
    if (busyIds.has(id)) {
      kept.push({ kind: "manager", code: S(p.code) });
      continue;
    }
    if (myReps.length) {
      const cands = realManagers.filter((q2) => String(q2.id || "") !== id);
      const to = cands.find((q2) => sweepNameKey(q2.name) === sweepNameKey(p.name)) || (cands.length === 1 ? cands[0] : null);
      if (!to) {
        kept.push({ kind: "manager", code: S(p.code), why: "reps" });
        continue;
      }
      targets.push({ kind: "manager", doc: p, reassignTo: String(to.id || ""), reassignName: S(to.name), reassignCode: S(to.code) });
      continue;
    }
    targets.push({ kind: "manager", doc: p });
  }
  return { skip: null, targets, kept };
}

// shared-manager-roster.js
var MANAGER_DIRECTORY = "managerDirectory";
var roleOf = (p) => String(p.role || "").trim().toLowerCase();
var cleanName = (v) => typeof v === "string" ? v.normalize("NFKC").trim().replace(/\s+/g, " ") : "";
var managerNameKey = (v) => cleanName(v).toLowerCase().replace(/[\s\-‐‑‒–]+/g, "");
var activeLabels = /* @__PURE__ */ new Set(["active", "enabled", "current"]);
function isCurrentManager(p) {
  if (!p || !["manager", "supervisor"].includes(roleOf(p))) return false;
  if ([p.active, p.isActive, p.enabled, p.isEnabled].includes(false) || [p.disabled, p.isDisabled, p.deleted, p.isDeleted, p.archived, p.demo, p.isDemo, p.test, p.isTest].includes(true) || p.deletedAt || p.archivedAt || p.disabledAt || p.suspendedAt) return false;
  const status = String(p.status ?? "").trim().toLowerCase();
  return !status || activeLabels.has(status);
}
var ms = (value) => (value?.toMillis?.() ?? (typeof value === "number" ? value : Date.parse(value || ""))) || 0;
function currentManagerProfiles(profiles) {
  const aliases = (p) => [p.uid && `uid:${p.uid}`, p.personId && `person:${p.personId}`, typeof p.email === "string" && p.email.trim() && `email:${p.email.trim().toLowerCase()}`, `name:${managerNameKey(p.name)}`].filter(Boolean);
  const candidates = profiles.filter(isCurrentManager).map((p) => ({ ...p, name: cleanName(p.name) })).filter((p) => p.uid && p.name.length > 0 && p.name.length <= 120);
  const explicit = (p) => activeLabels.has(String(p.status ?? "").trim().toLowerCase()) || p.active === true || p.enabled === true;
  candidates.sort((a, b) => Number(explicit(b)) - Number(explicit(a)) || Math.max(ms(b.updatedAt), ms(b.createdAt)) - Math.max(ms(a.updatedAt), ms(a.createdAt)) || a.uid.localeCompare(b.uid));
  const groups = [];
  for (const row2 of candidates) {
    const keys2 = aliases(row2), matching = groups.filter((g) => keys2.some((k) => g.keys.has(k)));
    if (!matching.length) {
      groups.push({ row: row2, keys: new Set(keys2) });
      continue;
    }
    const keep = matching[0];
    keys2.forEach((k) => keep.keys.add(k));
    for (const g of matching.slice(1)) {
      g.keys.forEach((k) => keep.keys.add(k));
      groups.splice(groups.indexOf(g), 1);
    }
  }
  return groups.map((g) => g.row).sort((a, b) => a.name.localeCompare(b.name));
}
async function managerDirectoryId(uid) {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(`sernova-manager:${uid}`));
  return Array.from(new Uint8Array(digest).slice(0, 16), (byte) => byte.toString(16).padStart(2, "0")).join("");
}
async function directoryRecord(profile) {
  const name = cleanName(profile?.name);
  if (!isCurrentManager(profile) || !profile.uid || !name || name.length > 120) return null;
  const id = await managerDirectoryId(profile.uid);
  return { id, name, role: roleOf(profile), area: cleanName(profile.area).slice(0, 120), active: true };
}
function readManagerDirectory(snapshot) {
  if (snapshot.metadata.fromCache || snapshot.metadata.hasPendingWrites) return null;
  const names = /* @__PURE__ */ new Set();
  return snapshot.docs.map((d) => d.data()).filter((r) => r.active === true && typeof r.name === "string" && !!managerNameKey(r.name)).sort((a, b) => a.name.localeCompare(b.name) || a.id.localeCompare(b.id)).filter((r) => {
    const key = managerNameKey(r.name);
    if (names.has(key)) return false;
    names.add(key);
    return true;
  });
}
var managerValue = (row2) => row2.id || managerNameKey(row2.name);
var managerOfVisit = (row2, visit) => {
  if (!row2 || !visit) return false;
  if (row2.id && visit.withManagerId) return row2.id === visit.withManagerId;
  return managerNameKey(row2.name) === managerNameKey(visit.withManager);
};
function managerOptions(roster, current2 = "") {
  return `<option value="">All accompanying managers</option>${roster.map((m) => {
    const value = managerValue(m);
    return `<option value="${esc(value)}" ${value === current2 ? "selected" : ""}>${esc(m.name)}</option>`;
  }).join("")}`;
}

// shared-branding.js
init_shared_firebase_config();
init_shared_fb();
var DEFAULT_BRAND = { name: "PharmaTrack", logo: "" };
var BK = "pt-brand";
function brandCache(b) {
  try {
    localStorage.setItem(BK, JSON.stringify({ name: b && b.name || "", logo: b && b.logo || "" }));
  } catch (e) {
  }
}
async function loadBranding() {
  try {
    const s = await (0, shared_fb_exports.getDoc)((0, shared_fb_exports.doc)(db, "settings", "branding"));
    const d = s.exists() ? s.data() || {} : {};
    const out = {
      name: typeof d.name === "string" && d.name.trim() ? d.name.trim().slice(0, 60) : DEFAULT_BRAND.name,
      logo: typeof d.logo === "string" && d.logo.startsWith("data:image/") ? d.logo : ""
    };
    brandCache(out);
    return out;
  } catch (e) {
    return { ...DEFAULT_BRAND };
  }
}
async function writeBranding(data) {
  const name = (data.name || "").trim().slice(0, 60) || DEFAULT_BRAND.name;
  const logo = typeof data.logo === "string" && data.logo.startsWith("data:image/") ? data.logo : "";
  if (logo.length > 4e5) throw new Error("Logo still too large after compression, try a smaller image");
  await (0, shared_fb_exports.setDoc)((0, shared_fb_exports.doc)(db, "settings", "branding"), { name, logo }, { merge: true });
  return { name, logo };
}
function compressLogo(file, size = 180) {
  return new Promise((res, rej) => {
    const img = new Image();
    img.onload = () => {
      const c = document.createElement("canvas");
      c.width = size;
      c.height = size;
      const x2 = c.getContext("2d");
      const s = Math.min(size / img.width, size / img.height), wd = img.width * s, hd2 = img.height * s;
      x2.drawImage(img, (size - wd) / 2, (size - hd2) / 2, wd, hd2);
      URL.revokeObjectURL(img.src);
      res(c.toDataURL("image/png"));
    };
    img.onerror = () => rej(new Error("Could not read image"));
    img.src = URL.createObjectURL(file);
  });
}
var BRAND_ICON = "./icon-192-v2.png";
function brandMark(br, cls = "logo") {
  const src = br && br.logo ? br.logo : BRAND_ICON;
  const k = cls.includes("brand-img") ? cls : cls + " brand-img";
  return `<img src="${src}" alt="" class="${k}">`;
}

// dash-data.js
init_shared_fb();

// shared-login-map.js
init_shared_firebase_config();
init_shared_fb();
var brandingDoc = () => (0, shared_fb_exports.doc)(db, "settings", "loginMap");
var TTL = 2e4;
var cache = null;
function normMap(m) {
  const out = {};
  if (!m || typeof m !== "object") return out;
  for (const k of Object.keys(m)) {
    const key = normCode(k);
    const v = typeof m[k] === "string" ? m[k].trim().toLowerCase() : "";
    if (key && v.indexOf("@") > 0) out[key] = v;
  }
  return out;
}
async function readLoginMap(force = false) {
  if (!force && cache && Date.now() - cache.at < TTL) return cache.map;
  let map2 = cache ? cache.map : {};
  try {
    const s = await (0, shared_fb_exports.getDoc)(brandingDoc());
    const d = s && s.exists() ? s.data() || {} : {};
    map2 = normMap(d.logins);
  } catch (e) {
  }
  if (!Object.keys(map2).length) {
    try {
      const s2 = await (0, shared_fb_exports.getDoc)((0, shared_fb_exports.doc)(db, "settings", "branding"));
      const d2 = s2 && s2.exists() ? s2.data() || {} : {};
      map2 = normMap(d2.logins);
    } catch (e) {
    }
  }
  cache = { map: map2, at: Date.now() };
  return map2;
}
function mappedEmail(map2, code) {
  const k = normCode(code);
  const v = map2 && typeof map2[k] === "string" ? map2[k] : "";
  return v && v.indexOf("@") > 0 ? v : "";
}
function codeVariants(c) {
  const out = [c];
  const noSep = String(c || "").replace(/[-_\s]/g, "");
  if (noSep && !out.includes(noSep)) out.push(noSep);
  const m = noSep.match(/^([a-z]+)(\d+)$/);
  if (m) {
    const d = m[1] + "-" + m[2];
    if (!out.includes(d)) out.push(d);
  }
  return out;
}
async function emailsForCode(code, opts = {}) {
  const c = normCode(code);
  if (!c) return [];
  const map2 = await readLoginMap();
  const out = [];
  const push = (e) => {
    const v = String(e || "").trim().toLowerCase();
    if (v && out.indexOf(v) < 0) out.push(v);
  };
  const vs = codeVariants(c);
  const record = String(c).match(/^([a-z]{1,3}-\d{1,6})-[a-z0-9]{4}$/);
  if (record) push(mappedEmail(map2, record[1]));
  for (const v of vs) push(mappedEmail(map2, v));
  for (const v of vs) push(repEmail(v));
  if (opts.legacy !== false) for (let i = 2; i <= 6; i++) push(repEmail(c, String(i)));
  return out;
}
async function writeLoginMapping(code, email) {
  const k = normCode(code);
  const em = String(email || "").trim().toLowerCase();
  if (!k) return "";
  if (!em || em === repEmail(k)) {
    await removeLoginMapping(k);
    return "";
  }
  await (0, shared_fb_exports.setDoc)(brandingDoc(), { logins: { [k]: em } }, { merge: true });
  if (cache) cache = { map: { ...cache.map, [k]: em }, at: Date.now() };
  return em;
}
async function removeLoginMapping(code) {
  const k = normCode(code);
  if (!k) return false;
  if (cache && !(k in cache.map)) return false;
  try {
    await (0, shared_fb_exports.setDoc)(brandingDoc(), { logins: { [k]: (0, shared_fb_exports.deleteField)() } }, { merge: true });
  } catch (e) {
    return false;
  }
  if (cache) {
    const m = { ...cache.map };
    delete m[k];
    cache = { map: m, at: Date.now() };
  }
  return true;
}
async function replaceLoginMap(want) {
  const next = normMap(want);
  try {
    await (0, shared_fb_exports.updateDoc)(brandingDoc(), { logins: next });
  } catch (e) {
    await (0, shared_fb_exports.setDoc)(brandingDoc(), { logins: next }, { merge: true });
  }
  cache = { map: next, at: Date.now() };
  return next;
}

// shared-password.js
init_shared_firebase_config();
var LATIN = /[A-Za-z]/;
var LETTER = /\p{L}/u;
var PASSWORD_MIN = 6;
function namePrefix(name) {
  let out = "";
  for (const ch of String(name == null ? "" : name).normalize("NFC")) {
    if (!LETTER.test(ch)) continue;
    out += LATIN.test(ch) ? ch.toLowerCase() : ch;
    if (out.length >= 3) break;
  }
  return out;
}
var eightDigits = () => {
  const b = new Uint32Array(1);
  if (globalThis.crypto && globalThis.crypto.getRandomValues) globalThis.crypto.getRandomValues(b);
  else b[0] = Math.floor(Math.random() * 4294967296);
  return String(1e7 + b[0] % 9e7);
};
function defaultPassword(name) {
  return (namePrefix(name) || "usr") + eightDigits();
}
function passwordProblem(pw, opts = {}) {
  const p = String(pw == null ? "" : pw);
  if (p.length < PASSWORD_MIN) return `The password must be at least ${PASSWORD_MIN} characters`;
  if (p.length > 128) return "The password is too long";
  if (opts.defaultPw && p === String(opts.defaultPw)) return "Choose a password different from the default one";
  const lc = String(opts.loginCode || "").trim().toLowerCase();
  if (lc && p.toLowerCase() === lc) return "Choose a password different from your code";
  return "";
}
async function restAuth(path, body) {
  const r = await fetch("https://identitytoolkit.googleapis.com/v1/accounts:" + path + "?key=" + encodeURIComponent(firebaseConfig.apiKey), {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body)
  });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) {
    const m = String(j && j.error && j.error.message || "HTTP " + r.status);
    const e = new Error(m);
    e.code = "auth/" + m.toLowerCase().replace(/[^a-z0-9]+/g, "-");
    throw e;
  }
  return j;
}
async function changeOwnPassword(newPw) {
  const u = auth.currentUser;
  if (!u) throw new Error("Sign in again to change the password");
  const token2 = await u.getIdToken().catch(() => "");
  if (!token2) throw new Error("Sign in again to change the password");
  await restAuth("update", { idToken: token2, password: String(newPw == null ? "" : newPw), returnSecureToken: true });
  try {
    await u.getIdToken(true);
  } catch (e) {
  }
  return true;
}

// shared-ff.js
init_shared_firebase_config();
init_shared_fb();
var SPECIALTIES = [
  "Allergy & Immunology",
  "Anesthesiology",
  "Andrology",
  "Cardiology",
  "Cardiothoracic Surgery",
  "Chest / Pulmonology",
  "Clinical Pathology",
  "Clinical Pharmacy",
  "Community Medicine",
  "Critical Care",
  "Dentistry",
  "Dermatology",
  "Diabetes & Endocrinology",
  "Emergency Medicine",
  "ENT",
  "Family Medicine",
  "Gastroenterology & Hepatology",
  "General Practice",
  "General Surgery",
  "Geriatrics",
  "Gynaecology & Obstetrics",
  "Haematology",
  "Internal Medicine",
  "Nephrology",
  "Neurology",
  "Neurosurgery",
  "Nuclear Medicine",
  "Nursing",
  "Nutrition & Dietetics",
  "Occupational Medicine",
  "Oncology",
  "Ophthalmology",
  "Orthopaedics",
  "Paediatric Surgery",
  "Paediatrics",
  "Pain Management",
  "Pharmacy",
  "Physical Therapy & Rehabilitation",
  "Plastic Surgery",
  "Psychiatry",
  "Radiology",
  "Rheumatology",
  "Sports Medicine",
  "Urology",
  "Vascular Surgery",
  "Other"
];
var JOB_TITLES = [
  "Medical Representative",
  "Senior Medical Representative",
  "Area Manager",
  "District Manager",
  "Sales Manager",
  "Sales Director",
  "Product Manager",
  "Product Specialist",
  "Brand Manager",
  "Marketing Manager",
  "Marketing Director",
  "Business Unit Manager",
  "Key Account Manager",
  "Medical Science Liaison",
  "Training Manager",
  "Regulatory Affairs",
  "Pharmacovigilance",
  "Supply Chain",
  "Logistics",
  "Finance",
  "HR",
  "Administration",
  "General Manager",
  "Other"
];
var SPECS = SPECIALTIES;
var TITLES = { employees: JOB_TITLES, managers: JOB_TITLES };
var ff = { employees: [], managers: [], teams: [], ready: {}, err: {}, live: {} };
var subs = /* @__PURE__ */ new Set();
var onFF = (fn) => {
  subs.add(fn);
  return () => subs.delete(fn);
};
var notify = () => subs.forEach((f4) => {
  try {
    f4();
  } catch (e) {
    console.warn(e);
  }
});
var S2 = (v) => v == null ? "" : String(v);
var sortBy = (a, b, k) => S2(a[k]).localeCompare(S2(b[k]), "en");
var norm = (list3, k) => list3.sort((a, b) => sortBy(a, b, k));
var started3 = false;
function startFF() {
  if (started3) return;
  started3 = true;
  const w = (name, key, field) => (0, shared_fb_exports.onSnapshot)((0, shared_fb_exports.collection)(db, name), (s) => {
    ff[key] = s.docs.map((d) => {
      const v = { id: d.id, ...d.data() };
      if (v.code) v.code = String(v.code).toUpperCase();
      return v;
    });
    try {
      window.__ptFF = ff;
    } catch (e) {
    }
    norm(ff[key], field);
    ff.ready[key] = true;
    if (!s.metadata.fromCache) ff.live[key] = true;
    notify();
  }, (e) => {
    ff.err[key] = e;
    ff.ready[key] = true;
    notify();
  });
  w("employees", "employees", "name");
  w("managers", "managers", "name");
  const loadTeams = () => (0, shared_fb_exports.getDocs)((0, shared_fb_exports.collection)(db, "teams")).then((s) => {
    ff.teams = s.docs.map((d) => {
      const v = { id: d.id, ...d.data() };
      if (v.code) v.code = String(v.code).toUpperCase();
      return v;
    });
    norm(ff.teams, "name");
    ff.ready.teams = true;
    ff.live.teams = true;
    notify();
  }).catch(() => {
    ff.ready.teams = true;
    notify();
  });
  loadTeams();
  if (typeof window !== "undefined") window.__ptReloadTeams = loadTeams;
}
var ffReady = (k) => !!ff.ready[k];
var ffError = (k) => ff.err[k] || null;
var teamUsers = (name) => (ff.employees || []).filter((e) => String(e.team || "").trim() === String(name || "").trim());
var managerUsers = (name) => (ff.employees || []).filter((e) => String(e.manager || "").trim() === String(name || "").trim());
var plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;
async function freshTeamUsers(name) {
  const s = await (0, shared_fb_exports.getDocs)((0, shared_fb_exports.query)((0, shared_fb_exports.collection)(db, "employees"), (0, shared_fb_exports.where)("team", "==", String(name || "").trim())));
  return s.size;
}
async function freshManagerUsers(name) {
  const s = await (0, shared_fb_exports.getDocs)((0, shared_fb_exports.query)((0, shared_fb_exports.collection)(db, "employees"), (0, shared_fb_exports.where)("manager", "==", String(name || "").trim())));
  return s.size;
}
async function freshProductRefs(name) {
  const ts = await (0, shared_fb_exports.getDocs)((0, shared_fb_exports.collection)(db, "teams"));
  const teams = ts.docs.map((d) => d.data()).filter((t2) => (t2.products || []).indexOf(name) !== -1).map((t2) => String(t2.name || "")).filter(Boolean);
  const vs = await (0, shared_fb_exports.getDocs)((0, shared_fb_exports.query)((0, shared_fb_exports.collection)(db, "visits"), (0, shared_fb_exports.where)("products", "array-contains", name)));
  return { teams, visits: vs.size };
}
var newRecordId = (col) => (0, shared_fb_exports.doc)((0, shared_fb_exports.collection)(db, col)).id;
var SORT_KEY = { employees: "name", managers: "name", teams: "name" };
var apply = (key, list3) => {
  const k = SORT_KEY[key];
  if (k) norm(list3, k);
  ff[key] = list3;
  notify();
};
function ffUpsert(key, rec) {
  const before = ff[key];
  const list3 = (ff[key] || []).slice();
  const i = list3.findIndex((x2) => x2.id === rec.id);
  if (i >= 0) list3[i] = { ...list3[i], ...rec };
  else list3.push(rec);
  apply(key, list3);
  return before;
}
function ffRemove(key, id) {
  const before = ff[key];
  apply(key, (ff[key] || []).filter((x2) => x2.id !== id));
  return before;
}
function ffRemoveMany(key, ids) {
  const before = ff[key];
  const set = new Set(ids || []);
  apply(key, (ff[key] || []).filter((x2) => !set.has(x2.id)));
  return before;
}
function ffRevert(key, before) {
  if (before) {
    ff[key] = before;
    notify();
  }
}
var usedNums = (list3, re) => new Set((list3 || []).map((x2) => {
  const v = S2(x2.code).toUpperCase().match(re);
  return v ? parseInt(v[1], 10) : 0;
}).filter((n) => n > 0));
var freeNum = (used) => {
  let n = 1;
  while (used.has(n)) n += 1;
  return n;
};
var nextCode = (kind) => {
  const pad2 = (n) => String(n).padStart(4, "0");
  if (kind === "employees") return "R-" + pad2(freeNum(usedNums(ff.employees, /^R-(\d+)$/)));
  if (kind === "managers") return "M-" + pad2(freeNum(usedNums(ff.managers, /^M-(\d+)$/)));
  return "T-" + String(freeNum(usedNums(ff.teams, /^T-(\d+)$/))).padStart(2, "0");
};
var clean2 = (o) => {
  const out = {};
  for (const k in o) out[k] = typeof o[k] === "string" ? o[k].trim() : o[k];
  return out;
};
async function saveEmployee(kind, f4, id, opts = {}) {
  if (denyAct(kind === "managers" ? "ff-managers" : "ff-employees", id ? "edit" : "add")) return;
  const col = kind === "employees" ? "employees" : "managers";
  const data = clean2({
    name: f4.name,
    code: f4.code,
    title: f4.title,
    team: f4.team,
    manager: f4.manager,
    area: f4.area,
    hiredAt: f4.hiredAt
  });
  if (!data.name) throw new Error("Full name is required");
  if (!data.title) throw new Error("Job title is required");
  if (!data.hiredAt) throw new Error("Hiring date is required");
  const curEmp = id ? ((kind === "managers" ? ff.managers : ff.employees) || []).find((x2) => x2.id === id) : null;
  if (data.team && String(curEmp ? curEmp.team || "" : "").trim() !== data.team && !(ff.teams || []).some((t2) => String(t2.name || "").trim() === data.team))
    throw new Error(`Team "${data.team}" does not exist. Pick it from the list.`);
  if (data.manager && String(curEmp ? curEmp.manager || "" : "").trim() !== data.manager && !(ff.managers || []).some((m) => String(m.name || "").trim() === data.manager))
    throw new Error(`Manager "${data.manager}" does not exist. Pick it from the list.`);
  if (kind === "managers" && id) {
    const cur2 = (ff.managers || []).find((x2) => x2.id === id);
    if (cur2 && String(cur2.name || "").trim() !== data.name) {
      const n = await freshManagerUsers(cur2.name);
      if (n) throw new Error(`Cannot rename: ${plural(n, "employee record still names", "employee records still name")} this manager. Update them first.`);
    }
  }
  if (id) {
    await (0, shared_fb_exports.updateDoc)((0, shared_fb_exports.doc)(db, col, id), { ...data, updatedAt: (0, shared_fb_exports.serverTimestamp)() });
    return { ...data, id };
  }
  const ref = opts.id ? (0, shared_fb_exports.doc)(db, col, opts.id) : (0, shared_fb_exports.doc)((0, shared_fb_exports.collection)(db, col));
  await (0, shared_fb_exports.setDoc)(ref, { ...data, createdAt: (0, shared_fb_exports.serverTimestamp)() });
  return { ...data, id: ref.id };
}
async function saveManagerLogin(id, info = {}) {
  if (denyAct("ff-managers", "edit")) return;
  const patch = { loginEmail: S2(info.email), loginState: S2(info.state || "error"), loginAt: (0, shared_fb_exports.serverTimestamp)(), loginError: S2(info.error || "") };
  if (info.loginCode) patch.loginCode = S2(info.loginCode);
  if (info.uid) patch.loginUid = S2(info.uid);
  await (0, shared_fb_exports.updateDoc)((0, shared_fb_exports.doc)(db, "managers", id), patch);
  return patch;
}
async function setManagerLoginFlag(id, blocked) {
  if (denyAct("ff-managers", "edit")) return;
  const patch = { loginBlocked: !!blocked, loginStateAt: (0, shared_fb_exports.serverTimestamp)() };
  await (0, shared_fb_exports.updateDoc)((0, shared_fb_exports.doc)(db, "managers", id), patch);
  return patch;
}
async function deleteEmployee(kind, id) {
  if (denyAct(kind === "managers" ? "ff-managers" : "ff-employees", "del")) return;
  if (kind === "managers") {
    const cur2 = (ff.managers || []).find((x2) => x2.id === id);
    if (cur2) {
      const n = await freshManagerUsers(cur2.name);
      if (n) throw new Error(`Cannot delete: ${plural(n, "employee record still names", "employee records still name")} this manager.`);
    }
  }
  await (0, shared_fb_exports.deleteDoc)((0, shared_fb_exports.doc)(db, kind === "employees" ? "employees" : "managers", id));
}
async function saveTeam(f4, id, opts = {}) {
  if (denyAct("ff-teams", id ? "edit" : "add")) return;
  const specs = Array.isArray(f4.specialties) ? f4.specialties.filter(Boolean) : f4.specialty ? [f4.specialty] : [];
  const data = clean2({ name: f4.name, code: f4.code, products: f4.products || [], specialties: specs, specialty: specs.join(" \xB7 ") });
  if (!data.name) throw new Error("Team name is required");
  if (!data.specialty) throw new Error("Specialty is required");
  if (id) {
    const cur2 = (ff.teams || []).find((x2) => x2.id === id);
    if (cur2 && String(cur2.name || "").trim() !== data.name) {
      const n = await freshTeamUsers(cur2.name);
      if (n) throw new Error(`Cannot rename: ${plural(n, "employee record still uses", "employee records still use")} this team. Update them first.`);
    }
  }
  if (id) await (0, shared_fb_exports.updateDoc)((0, shared_fb_exports.doc)(db, "teams", id), { ...data, updatedAt: (0, shared_fb_exports.serverTimestamp)() });
  else {
    const ref = opts.id ? (0, shared_fb_exports.doc)(db, "teams", opts.id) : (0, shared_fb_exports.doc)((0, shared_fb_exports.collection)(db, "teams"));
    await (0, shared_fb_exports.setDoc)(ref, { ...data, createdAt: (0, shared_fb_exports.serverTimestamp)() });
    return { ...data, id: ref.id };
  }
  return data;
}
async function deleteTeam(id) {
  if (denyAct("ff-teams", "del")) return;
  const cur2 = (ff.teams || []).find((x2) => x2.id === id);
  if (!cur2) throw new Error("Team not found");
  const n = await freshTeamUsers(cur2.name);
  if (n) throw new Error(`Cannot delete: ${plural(n, "employee record still uses", "employee records still use")} this team.`);
  await (0, shared_fb_exports.deleteDoc)((0, shared_fb_exports.doc)(db, "teams", id));
}
var emptyAttrs = (empty2) => empty2 ? ` data-empty="${esc(empty2.text || "No match")}"${empty2.btn ? ` data-empty-act="${esc(empty2.act || "")}" data-empty-btn="${esc(empty2.btn)}"` : ""}` : "";
var comboHtml = (list3, ph, hint, empty2) => `<div class="ff-combo"${emptyAttrs(empty2)}><div class="ff-inwrap"><input class="form-control ff-in" type="text" placeholder="${esc(ph)}" autocomplete="off" data-list="${esc(list3.join("|"))}"><i class="bi bi-chevron-down ff-caret"></i></div><div class="ff-list d-none"></div>${hint ? `<div class="ff-hint">${esc(hint)}</div>` : ""}</div>`;
var multiHtml = (list3, ph, hint, extraCls, empty2) => `<div class="ff-combo ff-multi ${extraCls || ""}"${emptyAttrs(empty2)}><div class="ff-chips"></div><div class="ff-inwrap"><input class="form-control ff-in" type="text" placeholder="${esc(ph)}" autocomplete="off" data-list="${esc(list3.join("|"))}"><i class="bi bi-chevron-down ff-caret"></i></div><div class="ff-list d-none"></div>${hint ? `<div class="ff-hint">${esc(hint)}</div>` : ""}</div>`;
var dateHtml = (ph) => `<div class="ff-date"><input class="form-control ff-din" type="text" readonly placeholder="${esc(ph || "Pick a date")}" autocomplete="off"><i class="bi bi-calendar3 ff-dic"></i><div class="ff-cal d-none"></div></div>`;
var MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
var pad = (n) => (n < 10 ? "0" : "") + n;
function placePop(pop, anchor, gap, maxH) {
  const r = anchor.getBoundingClientRect(), vh = window.innerHeight, vw = window.innerWidth;
  pop.style.position = "fixed";
  pop.style.maxHeight = "none";
  pop.style.overflow = "visible";
  const host = pop.closest(".modal-content") || pop.closest(".sheet");
  const hr = host ? host.getBoundingClientRect() : null;
  const top0 = hr ? Math.max(8, hr.top + 6) : 8;
  const bot0 = hr ? Math.min(vh - 8, hr.bottom - 6) : vh - 8;
  const maxW = (hr ? Math.min(hr.width, vw) : vw) - 16;
  const w = Math.min(pop.dataset.w ? parseInt(pop.dataset.w, 10) : 300, Math.max(200, maxW));
  pop.style.width = w + "px";
  const full = pop.offsetHeight || 200;
  const cap = Math.min(full, maxH || 320);
  const below = bot0 - r.bottom - gap, above = r.top - gap - top0;
  const limit2 = Math.min(cap, Math.max(below, above));
  if (full > limit2) {
    pop.style.maxHeight = Math.max(110, limit2) + "px";
    pop.style.overflow = "auto";
  }
  const ph = Math.min(full, limit2);
  const side = below >= ph ? below : above;
  const h = ph;
  let wantTop = side === above ? r.top - gap - h : r.bottom + gap;
  wantTop = Math.max(top0, Math.min(wantTop, bot0 - h));
  pop.style.top = "0px";
  pop.style.left = "0px";
  const pr = pop.getBoundingClientRect();
  const left0 = hr ? hr.left + 8 : 8, right0 = hr ? hr.right - 8 : vw - 8;
  const wantLeft = Math.max(left0, Math.min(r.left, right0 - w));
  pop.style.left = wantLeft + "px";
  pop.style.top = wantTop - pr.top + "px";
  const pr2 = pop.getBoundingClientRect();
  pop.style.left = wantLeft + (wantLeft - pr2.left) + "px";
}
function wireFF(root) {
  root.querySelectorAll(".ff-combo").forEach((box) => {
    const inp = box.querySelector(".ff-in"), list3 = box.querySelector(".ff-list");
    const items = () => (inp.getAttribute("data-list") || "").split("|").filter(Boolean);
    const multi = box.classList.contains("ff-multi");
    const chips = box.querySelector(".ff-chips");
    let chosen = [];
    if (multi) {
      try {
        chosen = JSON.parse(box.dataset.values || "[]");
      } catch (e) {
        chosen = [];
      }
    }
    const setVal = (v) => {
      box.dataset.value = v || "";
    };
    const setVals = (a) => {
      chosen = a;
      box.dataset.values = JSON.stringify(a);
      paintChips();
    };
    function paintChips() {
      if (!chips) return;
      chips.innerHTML = chosen.map((v) => `<span class="ff-chip">${esc(v)}<b data-x="${esc(v)}">&times;</b></span>`).join("");
      chips.querySelectorAll("[data-x]").forEach((b) => {
        b.onclick = () => setVals(chosen.filter((x2) => x2 !== b.getAttribute("data-x")));
      });
    }
    function paint2() {
      const q2 = inp.value.trim().toLowerCase();
      const all = items();
      const hits = all.filter((x2) => (multi ? chosen.indexOf(x2) === -1 : true) && (q2 === "" || x2.toLowerCase().indexOf(q2) !== -1));
      if (!all.length) {
        const btn = box.dataset.emptyBtn || "";
        list3.innerHTML = `<div class="ff-none">${esc(box.dataset.empty || "Nothing to pick yet")}</div>` + (btn ? `<button type="button" class="ff-empty-act"><i class="bi bi-plus-lg ms-1"></i> ${esc(btn)}</button>` : "");
        return;
      }
      list3.innerHTML = hits.length ? hits.map((x2) => {
        const i = q2 ? x2.toLowerCase().indexOf(q2) : -1;
        const lab = i < 0 ? esc(x2) : esc(x2.slice(0, i)) + "<mark>" + esc(x2.slice(i, i + q2.length)) + "</mark>" + esc(x2.slice(i + q2.length));
        return `<button type="button" class="ff-opt" data-v="${esc(x2)}">${lab}</button>`;
      }).join("") : `<div class="ff-none">No match</div>`;
    }
    function show2() {
      paint2();
      list3.dataset.w = String(Math.max(240, Math.round(inp.getBoundingClientRect().width)));
      list3.classList.remove("d-none");
      placePop(list3, inp, 5);
    }
    function hide() {
      list3.classList.add("d-none");
    }
    inp.addEventListener("focus", show2);
    inp.addEventListener("input", show2);
    list3.addEventListener("mousedown", (ev) => {
      const act = ev.target.closest(".ff-empty-act");
      if (act) {
        ev.preventDefault();
        hide();
        box.dispatchEvent(new CustomEvent("ff:empty-action", { bubbles: true, detail: box.dataset.emptyAct || "" }));
        return;
      }
      const b = ev.target.closest(".ff-opt");
      if (!b) return;
      ev.preventDefault();
      const v = b.getAttribute("data-v");
      if (multi) {
        if (chosen.indexOf(v) === -1) setVals(chosen.concat([v]));
        inp.value = "";
        paint2();
        list3.classList.remove("d-none");
        placePop(list3, inp, 5);
      } else {
        inp.value = v;
        setVal(v);
        hide();
      }
    });
    inp.addEventListener("blur", () => setTimeout(hide, 140));
    inp.addEventListener("keydown", (e) => {
      if (e.key === "Escape") {
        hide();
        inp.blur();
      }
    });
    document.addEventListener("scroll", () => {
      if (!list3.classList.contains("d-none")) placePop(list3, inp, 5);
    }, true);
    window.addEventListener("resize", () => {
      if (!list3.classList.contains("d-none")) placePop(list3, inp, 5);
    });
    box._ffSetItems = (arr) => {
      inp.setAttribute("data-list", (arr || []).filter(Boolean).join("|"));
    };
    box._ffRepaint = paint2;
    if (multi) paintChips();
  });
  root.querySelectorAll(".ff-date").forEach((box) => {
    const inp = box.querySelector(".ff-din"), pop = box.querySelector(".ff-cal");
    const view = /* @__PURE__ */ new Date();
    view.setDate(1);
    let sel = null;
    const today2 = /* @__PURE__ */ new Date();
    function paint2() {
      const y = view.getFullYear(), m = view.getMonth();
      const startDow = (new Date(y, m, 1).getDay() + 6) % 7;
      const days = new Date(y, m + 1, 0).getDate();
      let html = `<div class="ff-cal-h"><button type="button" data-nav="-12" title="Previous year">&laquo;</button><button type="button" data-nav="-1" title="Previous month">&lsaquo;</button><b>${MONTHS[m]} ${y}</b><button type="button" data-nav="1" title="Next month">&rsaquo;</button><button type="button" data-nav="12" title="Next year">&raquo;</button></div><div class="ff-cal-w">${["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"].map((d) => `<span>${d}</span>`).join("")}</div><div class="ff-cal-g">`;
      for (let i = 0; i < startDow; i++) html += "<span></span>";
      for (let d = 1; d <= days; d++) {
        let cls = "ff-cal-d";
        if (sel && sel.getFullYear() === y && sel.getMonth() === m && sel.getDate() === d) cls += " on";
        if (today2.getFullYear() === y && today2.getMonth() === m && today2.getDate() === d) cls += " today";
        html += `<button type="button" class="${cls}" data-d="${d}">${d}</button>`;
      }
      pop.innerHTML = html + "</div>";
      pop.querySelectorAll("[data-nav]").forEach((b) => {
        b.onclick = () => {
          view.setMonth(view.getMonth() + parseInt(b.getAttribute("data-nav"), 10));
          paint2();
          placePop(pop, inp, 6);
        };
      });
      pop.querySelectorAll(".ff-cal-d").forEach((b) => {
        b.onclick = () => {
          sel = new Date(y, m, parseInt(b.getAttribute("data-d"), 10));
          inp.value = sel.getFullYear() + "-" + pad(sel.getMonth() + 1) + "-" + pad(sel.getDate());
          box.dataset.value = inp.value;
          pop.classList.add("d-none");
        };
      });
    }
    function open() {
      paint2();
      pop.classList.remove("d-none");
      placePop(pop, inp, 6);
    }
    inp.addEventListener("focus", open);
    inp.addEventListener("click", open);
    inp.addEventListener("blur", () => setTimeout(() => pop.classList.add("d-none"), 160));
    pop.addEventListener("mousedown", (ev) => ev.preventDefault());
    document.addEventListener("scroll", () => {
      if (!pop.classList.contains("d-none")) placePop(pop, inp, 6);
    }, true);
    window.addEventListener("resize", () => {
      if (!pop.classList.contains("d-none")) placePop(pop, inp, 6);
    });
  });
}
var val = (w, sel) => {
  const e = w.querySelector(sel);
  return e ? (e.value || "").trim() : "";
};
var pickVals = (w, sel) => {
  const e = w.querySelector(sel);
  if (!e) return [];
  try {
    return JSON.parse(e.dataset.values || "[]");
  } catch (x2) {
    return [];
  }
};

// shared-logins.js
var S3 = (v) => v == null ? "" : String(v).trim();
var normCode2 = (v) => S3(v).toUpperCase();
var LOGIN_HEADERS = ["Code", "Full name", "Role", "Job title", "Team", "Manager", "\u0628\u0627\u0633\u0648\u0631\u062F \u0645\u0624\u0642\u062A", "Login state", "Note"];
var EMAIL_COL = LOGIN_HEADERS.length;
var PW_COL = 6;
var STOPPED = /* @__PURE__ */ new Set(["inactive", "stopped", "suspended", "disabled", "blocked", "paused", "off", "deleted"]);
function isStoppedUser(u) {
  if (!u) return false;
  if (u.active === false) return true;
  const st4 = S3(u.status).toLowerCase();
  return !!st4 && STOPPED.has(st4);
}
function userForEmployee(employee, users) {
  const c = normCode2(employee && employee.code);
  if (!c) return null;
  return (users || []).find((u) => normCode2(u.code) === c) || null;
}
var UNKNOWN_NOTE = "Not stored. The app keeps no passwords: set a new one from this row (Reset password) if the rep needs it.";
function knownPassword() {
  return { password: "", source: "unknown", note: UNKNOWN_NOTE };
}
var sessionPw = /* @__PURE__ */ new Map();
var setSessionPw = (uid, pw) => {
  const k = S3(uid);
  if (k) sessionPw.set(k, String(pw || ""));
};
var getSessionPw = (uid) => sessionPw.get(S3(uid)) || "";
function employeeLogin(employee, users, pwMap) {
  const u = userForEmployee(employee, users);
  if (!u) return { password: "", state: "No login yet", note: "No login yet. Use New password.", email: "" };
  const stopped = isStoppedUser(u);
  const uid = S3(u.authUid) || S3(u.id);
  const k = knownPassword({ pwDefault: u.pwDefault, tempPw: "" });
  return { uid, password: k.password, state: stopped ? "Stopped" : "Active", note: (stopped ? "Account stopped. " : "") + k.note, email: S3(u.loginEmail) || S3(u.email) };
}
function managerLogin(manager, account, pwMap) {
  const m = manager || {}, a = account || null;
  const stopped = a && a.blocked != null ? a.blocked === true : m.loginBlocked === true;
  const hasLogin = !!(S3(m.loginUid) || S3(m.loginEmail) || a && a.hasLogin);
  if (!hasLogin) return { password: "", state: "No login yet", note: "No login yet. Use Reset password.", email: "" };
  const k = knownPassword({ pwDefault: a ? a.pwDefault : m.pwDefault, tempPw: "" });
  return { uid: S3(m.loginUid), password: k.password, state: stopped ? "Stopped" : "Active", note: (stopped ? "Account stopped. " : "") + k.note, email: S3(m.loginEmail) || S3(a && a.email) || "" };
}
var cleanCode = (v) => {
  const s = S3(v);
  if (!s) return "";
  if (s.indexOf("@") < 0) return s.toUpperCase();
  const m = s.split("@")[0].match(/^([rm])-(\d+)/i);
  return m ? m[1].toUpperCase() + "-" + m[2] : s.split("@")[0].toUpperCase();
};
var row = (code, name, role, title, team, manager, login2) => [cleanCode(code), S3(name), S3(role), S3(title), S3(team), S3(manager), getSessionPw(login2.uid) || "", login2.state, login2.note, S3(login2.email)];
function employeeRows(employees, users, pwMap) {
  const list3 = employees || [];
  const seen = /* @__PURE__ */ new Set();
  const rows2 = list3.map((e) => {
    const u = userForEmployee(e, users);
    if (u) seen.add(u.id || normCode2(u.code));
    return row(e.code, e.name, "Rep", e.title, e.team, e.manager, employeeLogin(e, users, pwMap));
  });
  for (const u of users || []) {
    const id = u.id || normCode2(u.code);
    if (seen.has(id)) continue;
    rows2.push(row(u.code, u.name, "Rep", u.title, u.team, u.manager, employeeLogin({ code: u.code }, users, pwMap)));
  }
  return rows2;
}
function managerRows(managers, accounts, pwMap) {
  const map2 = accounts instanceof Map ? accounts : new Map(Object.entries(accounts || {}));
  return (managers || []).map((m) => row(m.code, m.name, m.role === "manager" ? "General manager" : "Supervisor", m.title, m.team, m.manager, managerLogin(m, map2.get(S3(m.loginUid)) || null, pwMap)));
}
var stripMeta = (rows2) => (rows2 || []).map((r) => r.slice(0, LOGIN_HEADERS.length));
function loginSummary(rows2) {
  const all = rows2 || [];
  const known = all.filter((r) => S3(r[PW_COL]) !== "").length;
  return { total: all.length, known, unknown: all.length - known };
}

// shared-auth-admin.js
init_shared_firebase_config();
var authAdminReady = () => !!String(AUTH_ADMIN_URL || "").trim();
var lastReason = "";
var svcState = null;
var primeP = null;
function primeDeletionService() {
  if (!primeP) {
    primeP = checkDeletionService().then((r) => {
      svcState = r;
      return r;
    }).catch(() => {
      svcState = { status: "failed", reason: "network", detail: "" };
      return svcState;
    });
  }
  return primeP;
}
async function callWorker(action, uid) {
  const id = String(uid || "").trim();
  if (!id) return "none";
  if (!authAdminReady()) {
    lastReason = "empty-address";
    return "not-configured";
  }
  const user = auth.currentUser;
  if (!user) {
    lastReason = "no-session";
    return "no-access";
  }
  let token2 = "";
  try {
    token2 = await user.getIdToken();
  } catch (e) {
    lastReason = "token-error";
    return "no-access";
  }
  try {
    const r = await fetch(AUTH_ADMIN_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: "Bearer " + token2 },
      body: JSON.stringify({ action, uid: id })
    });
    const j = await r.json().catch(() => ({}));
    lastReason = j && (j.reason || j.detail) ? [j.reason, j.detail].filter(Boolean).join(": ") : j && j.error || "http-" + r.status;
    if (!r.ok) return j && j.result === "disabled" ? "disabled" : "failed";
    if (j && j.result === "deleted") {
      lastReason = "";
      return "deleted";
    }
    if (j && j.result === "disabled") {
      lastReason = "";
      return "disabled";
    }
    return "failed";
  } catch (e) {
    lastReason = "network: " + String(e && e.message || e);
    return "failed";
  }
}
var deleteAuthAccount = (uid) => callWorker("delete", uid);
var disableAuthAccount = (uid) => callWorker("disable", uid);
async function setTempPassword(uid) {
  const id = String(uid || "").trim();
  if (!id) return { status: "failed" };
  if (!authAdminReady()) return { status: "not-configured" };
  const user = auth.currentUser;
  if (!user) return { status: "unauthorized" };
  let token2 = "";
  try {
    token2 = await user.getIdToken();
  } catch (e) {
    return { status: "unauthorized" };
  }
  try {
    const r = await fetch(AUTH_ADMIN_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: "Bearer " + token2 },
      body: JSON.stringify({ action: "password", uid: id })
    });
    const j = await r.json().catch(() => ({}));
    if (r.ok && j && j.password) {
      lastReason = "";
      return { status: "ok", password: String(j.password) };
    }
    lastReason = j && (j.reason || j.detail) ? [j.reason, j.detail].filter(Boolean).join(": ") : j && j.error || "http-" + r.status;
    if (r.status === 403) return { status: "not-manager" };
    if (r.status === 401) return { status: "unauthorized" };
    return { status: "failed" };
  } catch (e) {
    lastReason = "network: " + String(e && e.message || e);
    return { status: "failed" };
  }
}
async function checkDeletionService() {
  if (!authAdminReady()) return { status: "not-configured", reason: "empty-address", detail: "AUTH_ADMIN_URL is empty in shared-firebase-config.js" };
  const user = auth.currentUser;
  if (!user) return { status: "unauthorized", reason: "no-session", detail: "not signed in" };
  let token2 = "";
  try {
    token2 = await user.getIdToken();
  } catch (e) {
    return { status: "unauthorized", reason: "token-error", detail: String(e && e.message || e) };
  }
  try {
    const r = await fetch(AUTH_ADMIN_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: "Bearer " + token2 },
      body: JSON.stringify({ action: "ping" })
    });
    const j = await r.json().catch(() => ({}));
    if (r.ok && j && j.ok) return { status: "ready", reason: "", detail: "project=" + String(j.project || "") };
    if (r.status === 403) return { status: "not-manager", reason: String(j.reason || "role-check"), detail: String(j.detail || "") };
    if (r.status === 401) return { status: "unauthorized", reason: String(j.reason || "bad-token"), detail: String(j.detail || "") };
    return { status: "failed", reason: String(j.error || "http-" + r.status), detail: String(j.detail || "") };
  } catch (e) {
    return { status: "failed", reason: "network", detail: String(e && e.message || e) };
  }
}
var authWarnText = (auth2) => {
  if (!auth2 || auth2 === "deleted" || auth2 === "disabled" || auth2 === "none") return "";
  const why = lastReason ? ` (${lastReason})` : "";
  if (auth2 === "not-configured") return `the deletion service address is empty${why}`;
  if (auth2 === "no-access") return `the deletion service did not accept the session${why}`;
  return `the deletion service did not remove the sign-in account${why}`;
};

// shared-perms.js
var GROUPS = [
  {
    g: "tabs",
    l: "Rep app tabs",
    who: "rep",
    items: [
      { k: "today", l: "Today tab" },
      { k: "plan", l: "Plan tab" },
      { k: "doctors", l: "Doctors tab" },
      { k: "history", l: "History tab" }
    ]
  },
  {
    g: "pages",
    l: "Dashboard pages",
    who: "mgr",
    items: [
      { k: "overview", l: "Overview" },
      { k: "ff-employees", l: "Employees (Field Force)" },
      { k: "ff-managers", l: "Field Force managers" },
      { k: "ff-teams", l: "Teams" },
      { k: "ff-products", l: "Products" },
      { k: "customers", l: "Customers" },
      { k: "reps", l: "Reps" },
      { k: "managers", l: "Managers" },
      { k: "doctors", l: "Doctors" },
      { k: "plans", l: "Weekly plans" },
      { k: "visits", l: "Visits log" },
      { k: "map", l: "Tracking map" },
      { k: "reports", l: "Reports center" },
      { k: "settings", l: "Settings" }
    ]
  },
  {
    g: "reports",
    l: "Reports",
    who: "any",
    items: [
      { k: "daily", l: "Daily report" },
      { k: "weekly", l: "Weekly report" },
      { k: "monthly", l: "Monthly report" },
      { k: "rep", l: "Rep performance report" },
      { k: "area", l: "Area performance report" },
      { k: "mismatch", l: "Mismatched visits" },
      { k: "late", l: "Late visits" },
      { k: "doctors", l: "Doctors who were visited" },
      { k: "plan", l: "Planned vs done comparison" },
      { k: "summary", l: "Comprehensive summary" },
      { k: "expenses", l: "Expenses report" },
      { k: "requests", l: "Customer requests report" },
      { k: "leaves", l: "Leaves & time off report" },
      { k: "events", l: "Events report" },
      { k: "movement", l: "Movement & distance report" },
      { k: "products", l: "Products report" },
      { k: "activity", l: "Activity log" }
    ]
  },
  {
    g: "actions",
    l: "Buttons and actions",
    who: "any",
    items: [
      { k: "print", l: "Print / PDF" },
      { k: "export", l: "Export Excel" },
      { k: "addDoctor", l: "Add doctor (in the rep app)" },
      { k: "unplanned", l: "Log an unplanned visit" }
    ]
  }
];
function todayKey(d) {
  const x2 = d || /* @__PURE__ */ new Date();
  return x2.getFullYear() + "-" + String(x2.getMonth() + 1).padStart(2, "0") + "-" + String(x2.getDate()).padStart(2, "0");
}
var DK = /^\d{4}-\d{2}-\d{2}$/;
function rangeOf(perms, g, k) {
  const r = perms && perms.ranges && perms.ranges[g] && perms.ranges[g][k];
  if (!r || typeof r !== "object") return { from: "", to: "" };
  return { from: DK.test(r.from || "") ? r.from : "", to: DK.test(r.to || "") ? r.to : "" };
}
function rangeState(perms, g, k, today2) {
  const r = rangeOf(perms, g, k), t2 = today2 || todayKey();
  if (!r.from && !r.to) return "none";
  if (r.from && t2 < r.from) return "before";
  if (r.to && t2 > r.to) return "expired";
  return "active";
}
function can(perms, g, k, today2) {
  if (!perms || !perms[g] || typeof perms[g] !== "object") return true;
  if (perms[g][k] === false) return false;
  const st4 = rangeState(perms, g, k, today2);
  return st4 === "none" || st4 === "active";
}
function effSig(perms, today2) {
  const t2 = today2 || todayKey();
  const o = [];
  GROUPS.forEach((gr) => gr.items.forEach((it) => {
    if (!can(perms, gr.g, it.k, t2)) o.push(gr.g + "." + it.k);
  }));
  return o.join(",") + "|" + (areaList(perms) || []).join(",");
}
function areaList(perms) {
  const a = perms && perms.areas;
  return Array.isArray(a) && a.length ? a.map((x2) => String(x2)) : null;
}
function areaOk(perms, area) {
  const L2 = areaList(perms);
  if (!L2) return true;
  return L2.indexOf(String(area || "")) >= 0;
}
function restrictedCount(perms) {
  if (!perms) return 0;
  let n = 0;
  GROUPS.forEach((gr) => gr.items.forEach((it) => {
    if (can(perms, gr.g, it.k) === false) n++;
  }));
  if (areaList(perms)) n++;
  return n;
}
var SCREEN_ACTS = [
  { a: "view", l: "View" },
  { a: "add", l: "Add" },
  { a: "edit", l: "Edit" },
  { a: "del", l: "Delete" },
  { a: "approve", l: "Approve" },
  { a: "export", l: "Export" },
  { a: "print", l: "Print" }
];
var SCREEN_PAGES = [
  { p: "overview", l: "Overview", na: ["add", "edit", "del", "approve"] },
  { p: "ff-employees", l: "Employees (Field Force)", na: ["approve", "print"] },
  { p: "ff-managers", l: "Field Force managers", na: ["approve", "print"] },
  { p: "ff-teams", l: "Teams", na: ["approve", "export", "print"] },
  { p: "ff-products", l: "Products", na: ["approve", "export", "print"] },
  { p: "doctors", l: "Customers / Doctors", na: ["approve"] },
  { p: "reps", l: "Reps", na: ["approve"] },
  { p: "managers", l: "Managers", na: ["approve", "export", "print"] },
  { p: "plans", l: "Visits plans", na: ["add"] },
  { p: "visits", l: "Visits log", na: ["add", "edit"] },
  { p: "map", l: "Tracking & movement map", na: ["add", "edit", "del", "approve", "export", "print"] },
  { p: "reports", l: "Reports center", na: ["add", "edit", "del", "approve"] },
  { p: "settings", l: "Settings", na: ["add", "del", "approve", "export", "print"] },
  { p: "app-log", l: "App sign-ins", na: ["add", "edit", "del", "approve", "export", "print"] },
  { p: "expenses", l: "Expenses", na: ["export", "print"] },
  { p: "car", l: "Car expenses", na: ["export", "print"] },
  { p: "leaves", l: "Leaves", na: ["export", "print"] },
  { p: "timeoff", l: "Time off territory", na: ["export", "print"] },
  { p: "requests", l: "Customer requests", na: ["export", "print"] },
  { p: "events", l: "Events", na: ["export", "print"] }
];
var SCREEN_OF = {
  overview: "overview",
  "ff-employees": "ff-employees",
  "ff-managers": "ff-managers",
  "ff-teams": "ff-teams",
  "ff-products": "ff-products",
  doctors: "doctors",
  customers: "doctors",
  reps: "reps",
  rep: "reps",
  "rep-new": "reps",
  managers: "managers",
  plans: "plans",
  "b-plans": "plans",
  visits: "visits",
  "b-visits": "visits",
  map: "map",
  "b-movement": "map",
  reports: "reports",
  "b-reports": "reports",
  settings: "settings",
  "app-log": "app-log",
  "b-expenses": "expenses",
  "b-car": "car",
  "b-leaves": "leaves",
  "b-timeoff": "timeoff",
  "b-requests": "requests",
  "b-events": "events"
};
var screenOf = (key) => SCREEN_OF[String(key || "")] || String(key || "");
function actApplies(page, a) {
  const pg = SCREEN_PAGES.find((x2) => x2.p === screenOf(page));
  if (!pg) return false;
  return (pg.na || []).indexOf(a) === -1;
}
function screenActs(page) {
  return SCREEN_ACTS.map((x2) => x2.a).filter((a) => actApplies(page, a));
}
GROUPS.push({
  g: "screen",
  l: "Screen actions (per screen)",
  who: "any",
  matrix: true,
  items: SCREEN_PAGES.flatMap((pg) => screenActs(pg.p).map((a) => ({ k: pg.p + "." + a, l: pg.l + " \u2014 " + (SCREEN_ACTS.find((x2) => x2.a === a) || {}).l, page: pg.p, act: a })))
});
function mergePerms(role, user) {
  if (!role && !user) return null;
  const out = {};
  GROUPS.forEach((g) => {
    const R = role && role[g.g] || {}, U = user && user[g.g] || {};
    const o = {};
    Object.keys(R).forEach((k) => {
      o[k] = R[k];
    });
    Object.keys(U).forEach((k) => {
      o[k] = U[k];
    });
    if (Object.keys(o).length) out[g.g] = o;
  });
  const rr = role && role.ranges || {}, ur = user && user.ranges || {};
  const ranges = {};
  GROUPS.forEach((g) => {
    ranges[g.g] = Object.assign({}, rr[g.g] || {}, ur[g.g] || {});
  });
  out.ranges = ranges;
  const ua = Array.isArray(user && user.areas) ? user.areas : null;
  const ra = Array.isArray(role && role.areas) ? role.areas : null;
  out.areas = ua && ua.length ? ua : ra || [];
  return out;
}
function diffPerms(role, user) {
  const out = { ranges: {} };
  GROUPS.forEach((g) => {
    const R = role && role[g.g] || {}, U = user && user[g.g] || {};
    const o = {};
    Object.keys(U).forEach((k) => {
      const rv = k in R ? R[k] : true;
      if (U[k] !== rv) o[k] = U[k];
    });
    if (Object.keys(o).length) out[g.g] = o;
    out.ranges[g.g] = {};
    const UR = user && user.ranges && user.ranges[g.g] || {}, RR = role && role.ranges && role.ranges[g.g] || {};
    Object.keys(UR).forEach((k) => {
      const a = UR[k] || {}, b = RR[k] || {};
      if ((a.from || "") !== (b.from || "") || (a.to || "") !== (b.to || "")) out.ranges[g.g][k] = a;
    });
  });
  const ua = Array.isArray(user && user.areas) ? user.areas : [];
  const ra = Array.isArray(role && role.areas) ? role.areas : [];
  if (ua.join("|") !== ra.join("|")) out.areas = ua;
  return out;
}
function countOverrides(role, user) {
  if (!user) return 0;
  let n = 0;
  GROUPS.forEach((g) => {
    const R = role && role[g.g] || {}, U = user[g.g] || {};
    Object.keys(U).forEach((k) => {
      const rv = k in R ? R[k] : true;
      if (U[k] !== rv) n += 1;
    });
  });
  const rr = role && role.ranges || {}, ur = user && user.ranges || {};
  GROUPS.forEach((g) => {
    Object.keys(ur[g.g] || {}).forEach((k) => {
      const a = (ur[g.g] || {})[k] || {}, b = (rr[g.g] || {})[k] || {};
      if ((a.from || "") !== (b.from || "") || (a.to || "") !== (b.to || "")) n += 1;
    });
  });
  const ua = Array.isArray(user.areas) ? user.areas : null, ra = Array.isArray(role && role.areas) ? role.areas : [];
  if (ua && ua.join("|") !== ra.join("|")) n += 1;
  return n;
}
function canAct(perms, page, a, today2) {
  const pg = screenOf(page);
  if (!actApplies(pg, a)) return true;
  return can(perms, "screen", pg + "." + a, today2);
}

// dash-data.js
async function nextManagerCode() {
  const used = new Set((ff.managers || []).map((m) => String(m.code || "").toUpperCase().match(/^M-(\d+)$/)).filter(Boolean).map((m) => parseInt(m[1], 10)));
  let n = 1;
  while (used.has(n)) n += 1;
  return "M-" + String(n).padStart(4, "0");
}
var state = { uid: null, me: null, perms: null, ownPerms: null, rolePerms: null, live: { reps: false }, branding: { name: "PharmaTrack", logo: "" }, reps: /* @__PURE__ */ new Map(), doctors: /* @__PURE__ */ new Map(), plans: /* @__PURE__ */ new Map(), visits: [], products: /* @__PURE__ */ new Map(), managers: [], managerDirectoryReady: false, ready: {}, cacheFrom: null, unsubs: [], errors: {} };
var normRep = (id, x2) => ({ id, ...x2, name: S(x2.name), code: S(x2.code).toUpperCase(), area: S(x2.area), phone: S(x2.phone), email: S(x2.email), status: S(x2.status), allowBrowserVisits: x2.allowBrowserVisits === true });
var normDoc = (id, x2) => ({ id, ...x2, name: drName(S(x2.name)), area: S(x2.area), specialty: S(x2.specialty), phone: S(x2.phone), address: S(x2.address), repId: S(x2.repId) });
var normPlan = (id, x2) => ({ id, ...x2, repId: S(x2.repId), repName: S(x2.repName), weekStart: validDayKey(x2.weekStart) ? x2.weekStart : "", status: S(x2.status), days: drDays(x2.days) });
var applyRef = (v) => {
  const ref = (state.doctors.get(v.doctorId) || {}).refLocation || null;
  v.refDistance = refDistanceM(v, ref);
  v.locationStatus = locStatusOf(v, ref, MATCH_RADIUS_M);
  return v;
};
var normVisit = (id, x2) => applyRef({ id, ...x2, repId: S(x2.repId), repName: S(x2.repName), doctorName: drName(S(x2.doctorName)), doctorId: S(x2.doctorId), area: S(x2.area), dayKey: serverDayKey(x2) || S(x2.dayKey), deviceTime: serverIso(x2) || S(x2.deviceTime), planDate: S(x2.planDate), locationStatus: S(x2.locationStatus), kind: S(x2.kind), notes: S(x2.notes), visitType: S(x2.visitType) || "single", withManager: S(x2.withManager) });
var subs2 = /* @__PURE__ */ new Set();
function subscribe(fn) {
  subs2.add(fn);
  return () => subs2.delete(fn);
}
var fast = (p) => p;
var notify2 = () => {
  qCache.clear();
  subs2.forEach((f4) => f4());
};
function errText(e) {
  const c = e.code || "";
  if (c.includes("invalid-credential") || c.includes("wrong-password") || c.includes("user-not-found") || c.includes("invalid-email")) return "Incorrect email or password";
  if (c.includes("too-many-requests")) return "Too many attempts. Wait a bit";
  if (c.includes("email-already-in-use")) return "This code is already used by a sign-in account";
  if (c.includes("permission-denied")) return "No permission (check Firestore rules are published and the manager profile in profiles)";
  if (c.includes("network")) return "No internet connection";
  return e.message || "Unexpected error";
}
var can2 = (g, k) => can(state.perms, g, k);
var canAct2 = (page, a) => canAct(state.perms, page, a);
function denyAct(page, act) {
  if (canAct2(page, act)) return false;
  try {
    window.dispatchEvent(new CustomEvent("pt-denied", { detail: { page: String(page), act: String(act) } }));
  } catch (e) {
  }
  return true;
}
var areaAllowed = (a) => areaOk(state.perms, a);
var typedPw = "";
var login = async (idOrEmail, pass) => {
  const v = String(idOrEmail || "").trim();
  typedPw = String(pass == null ? "" : pass);
  if (!v) throw new Error("Enter your code");
  if (v.includes("@")) return (0, shared_fb_exports.signInWithEmailAndPassword)(auth, v, pass);
  const emails = await emailsForCode(v).catch(() => [repEmail(v)]);
  let last2 = null;
  for (const em of emails) {
    try {
      return await (0, shared_fb_exports.signInWithEmailAndPassword)(auth, em, pass);
    } catch (e) {
      const c = String(e && e.code || "");
      if (/invalid-credential|user-not-found|wrong-password|invalid-email/.test(c)) {
        last2 = e;
        continue;
      }
      throw e;
    }
  }
  const err = new Error("Incorrect code or password");
  err.code = "auth/wrong-code";
  throw err;
};
var DUE_KEY = (uid) => "pt-pw-due-" + uid;
var dueMark = (uid, on) => {
  try {
    on ? localStorage.setItem(DUE_KEY(uid), "1") : localStorage.removeItem(DUE_KEY(uid));
  } catch (e) {
  }
};
async function markOwnPasswordChanged(newPw = "") {
  const uid = state.uid;
  const pw = String(newPw == null ? "" : newPw);
  if (state.me) state.me = { ...state.me, pwDefault: false };
  if (uid) dueMark(uid, false);
  if (!uid) return false;
  try {
    await (0, shared_fb_exports.updateDoc)((0, shared_fb_exports.doc)(db, "profiles", uid), { pwDefault: false, pwChangedAt: (0, shared_fb_exports.serverTimestamp)(), pwChangedBy: "owner" });
    return { ok: true, error: null };
  } catch (e) {
    try {
      localStorage.setItem("pt-pw-ok-" + uid, "1");
    } catch (err) {
    }
    return { ok: false, error: e };
  }
}
function logout() {
  stop();
  typedPw = "";
  return (0, shared_fb_exports.signOut)(auth).then((r) => {
    Promise.resolve().then(() => (init_shared_cache(), shared_cache_exports)).then((m) => m.wipeCache()).catch(() => {
    });
    return r;
  });
}
var pendingNotice = "";
var peekNotice = () => pendingNotice;
function watchAuth(onUser, onNone, onError) {
  return (0, shared_fb_exports.onAuthStateChanged)(auth, async (u) => {
    if (!u) {
      stop();
      return onNone();
    }
    try {
      const p = await (0, shared_fb_exports.getDoc)((0, shared_fb_exports.doc)(db, "profiles", u.uid));
      const role = p.exists() ? String(p.data().role ?? "").trim().toLowerCase() : "";
      if (p.exists() && p.data().loginBlocked === true) {
        pendingNotice = "This account was stopped by the administration. Contact the general manager to activate it again.";
        await (0, shared_fb_exports.signOut)(auth);
        stop();
        return onNone();
      }
      if (!p.exists() || role !== "manager" && role !== "supervisor") {
        const isRep = p.exists() && role === "rep";
        pendingNotice = isRep ? "A rep account is signed in on this device, and the dashboard opens with a manager account. Sign in with the manager code and password." : p.exists() ? `This account has role "${p.data().role ?? "empty"}" \u2014 dashboard sign-in needs a manager account.` : "This account is not linked to a manager account. Sign in with the manager code and password.";
        await (0, shared_fb_exports.signOut)(auth);
        stop();
        return onNone();
      }
      pendingNotice = "";
      state.uid = u.uid;
      state.me = {
        email: u.email,
        code: S(p.data().code),
        name: p.data().name || (role === "supervisor" ? "Supervisor" : "Manager"),
        role,
        pwDefault: p.data().pwDefault === true
      };
      if (state.me.pwDefault) dueMark(u.uid, true);
      start();
      onUser(state.me);
    } catch (e) {
      stop();
      onError(e);
    }
  });
}
var syncOnce = false;
async function syncLoginMap() {
  if (String(state.me && state.me.role || "") !== "manager") return { skipped: true };
  const want = {};
  const add = (code, email) => {
    const k = normCode(code), em = String(email || "").trim().toLowerCase();
    if (k && em && em.indexOf("@") > 0 && em !== repEmail(k)) want[k] = em;
  };
  for (const r of state.reps.values()) add(r.code, r.loginEmail);
  const mgrs = await (0, shared_fb_exports.getDocsFromServer)((0, shared_fb_exports.collection)(db, "managers")).catch(() => null);
  if (mgrs) mgrs.docs.forEach((d) => {
    const m = d.data() || {};
    add(m.code, m.loginEmail);
  });
  const cur2 = await readLoginMap(true).catch(() => ({}));
  const sig = (o) => Object.keys(o).sort().map((k) => k + "=" + o[k]).join("|");
  if (sig(cur2) === sig(want)) return { changed: false, count: Object.keys(want).length };
  await replaceLoginMap(want);
  log("sync_login_map", { count: Object.keys(want).length });
  return { changed: true, count: Object.keys(want).length };
}
function start() {
  stop();
  const today2 = dayKeyOf();
  state.cacheFrom = addDays(today2, -62);
  const mark = (k) => {
    state.ready[k] = true;
    delete state.errors[k];
    notify2();
  };
  const err = (k) => (e) => {
    console.error(k, e);
    state.errors[k] = e.code || e.message || "error";
    state.ready[k] = true;
    notify2();
  };
  const opt = { includeMetadataChanges: false };
  const sup = state.me?.role === "supervisor", myUid = state.uid;
  state.unsubs.push((0, shared_fb_exports.onSnapshot)(sup ? (0, shared_fb_exports.query)((0, shared_fb_exports.collection)(db, "users"), (0, shared_fb_exports.where)("managerId", "==", myUid)) : (0, shared_fb_exports.collection)(db, "users"), (s) => {
    state.reps = new Map(s.docs.map((d) => [d.id, normRep(d.id, d.data())]));
    mark("reps");
    if (!s.metadata.fromCache) state.live.reps = true;
    if (!syncOnce && state.me?.role === "manager") {
      syncOnce = true;
      syncLoginMap().catch(() => {
      });
    }
  }, err("users")));
  startFF();
  setTimeout(() => {
    autoSweep().catch(() => {
    });
    primeDeletionService();
  }, 2e3);
  state.unsubs.push((0, shared_fb_exports.onSnapshot)(sup ? (0, shared_fb_exports.query)((0, shared_fb_exports.collection)(db, "doctors"), (0, shared_fb_exports.where)("managerId", "==", myUid)) : (0, shared_fb_exports.collection)(db, "doctors"), (s) => {
    state.doctors = new Map(s.docs.map((d) => [d.id, normDoc(d.id, d.data())]));
    state.visits.forEach(applyRef);
    mark("doctors");
  }, err("doctors")));
  state.unsubs.push((0, shared_fb_exports.onSnapshot)(sup ? (0, shared_fb_exports.query)((0, shared_fb_exports.collection)(db, "plans"), (0, shared_fb_exports.where)("managerId", "==", myUid)) : (0, shared_fb_exports.query)((0, shared_fb_exports.collection)(db, "plans"), (0, shared_fb_exports.where)("weekStart", ">=", addDays(today2, -70))), (s) => {
    state.plans = new Map(s.docs.map((d) => [d.id, normPlan(d.id, d.data())]));
    mark("plans");
  }, err("plans")));
  const loadProducts = () => (0, shared_fb_exports.getDocs)((0, shared_fb_exports.collection)(db, "products")).then((s) => {
    state.products = new Map(s.docs.map((d) => [d.id, { id: d.id, ...d.data() }]));
    mark("products");
    notify2();
  }).catch(err("products"));
  loadProducts();
  state.unsubs.push(() => {
  });
  state.unsubs.push((0, shared_fb_exports.onSnapshot)((0, shared_fb_exports.collection)(db, MANAGER_DIRECTORY), { includeMetadataChanges: true }, (s) => {
    const directory = readManagerDirectory(s);
    state.managers = directory || [];
    state.managerDirectoryReady = directory !== null;
    notify2();
  }, () => {
    state.managers = [];
    state.managerDirectoryReady = false;
    notify2();
  }));
  if (!sup) setTimeout(() => {
    reconcileManagerDirectory().catch((e) => console.warn("manager directory", e));
  }, 4e3);
  const myRole = state.me?.role === "rep" ? "rep" : "manager";
  state.unsubs.push((0, shared_fb_exports.onSnapshot)((0, shared_fb_exports.doc)(db, "perms", "role-" + myRole), (s) => {
    state.rolePerms = s.exists() ? s.data() : null;
    state.perms = mergePerms(state.rolePerms, state.ownPerms);
    try {
      window.dispatchEvent(new CustomEvent("pt-perms"));
    } catch (e) {
    }
    notify2();
  }, (e) => {
    console.warn("role perms", e);
    state.rolePerms = null;
    state.perms = mergePerms(null, state.ownPerms);
  }));
  state.unsubs.push((0, shared_fb_exports.onSnapshot)((0, shared_fb_exports.doc)(db, "perms", myUid), (s) => {
    state.ownPerms = s.exists() ? s.data() : null;
    state.perms = mergePerms(state.rolePerms, state.ownPerms);
    try {
      window.dispatchEvent(new CustomEvent("pt-perms"));
    } catch (e) {
    }
    notify2();
  }, (e) => {
    console.warn("perms", e);
    state.ownPerms = null;
    state.perms = mergePerms(state.rolePerms, null);
  }));
  state.unsubs.push((0, shared_fb_exports.onSnapshot)(sup ? (0, shared_fb_exports.query)((0, shared_fb_exports.collection)(db, "visits"), (0, shared_fb_exports.where)("managerId", "==", myUid)) : (0, shared_fb_exports.query)((0, shared_fb_exports.collection)(db, "visits"), (0, shared_fb_exports.where)("serverTime", ">=", shared_fb_exports.Timestamp.fromDate(/* @__PURE__ */ new Date(state.cacheFrom + "T00:00:00")))), (s) => {
    state.visits = s.docs.map((d) => normVisit(d.id, d.data())).sort((a, b) => (b.deviceTime || "").localeCompare(a.deviceTime || ""));
    mark("visits");
  }, err("visits")));
}
function stop() {
  state.unsubs.forEach((u) => u());
  state.unsubs = [];
  state.perms = null;
  state.ownPerms = null;
  state.rolePerms = null;
  state.ready = {};
  state.errors = {};
  state.reps = /* @__PURE__ */ new Map();
  state.doctors = /* @__PURE__ */ new Map();
  state.plans = /* @__PURE__ */ new Map();
  state.visits = [];
  state.products = /* @__PURE__ */ new Map();
  state.managers = [];
  state.managerDirectoryReady = false;
  syncOnce = false;
}
async function visitsRange(from, to) {
  if (state.me?.role === "supervisor") return state.visits.filter((v) => v.dayKey >= from && v.dayKey <= to);
  if (from >= state.cacheFrom) return state.visits.filter((v) => v.dayKey >= from && v.dayKey <= to);
  const key = "v|" + from + "|" + to;
  const hit2 = qCache.get(key);
  if (hit2) return hit2.v;
  const s = await (0, shared_fb_exports.getDocs)((0, shared_fb_exports.query)(
    (0, shared_fb_exports.collection)(db, "visits"),
    (0, shared_fb_exports.where)("serverTime", ">=", shared_fb_exports.Timestamp.fromDate(/* @__PURE__ */ new Date(from + "T00:00:00"))),
    (0, shared_fb_exports.where)("serverTime", "<=", shared_fb_exports.Timestamp.fromDate(/* @__PURE__ */ new Date(to + "T23:59:59.999")))
  ));
  const out = s.docs.map((d) => normVisit(d.id, d.data())).sort((a, b) => (b.deviceTime || "").localeCompare(a.deviceTime || ""));
  qCache.set(key, { t: Date.now(), v: out });
  return out;
}
async function plansRange(from, to) {
  if (state.me?.role === "supervisor") {
    const lo = addDays(from, -6);
    return new Map([...state.plans.entries()].filter(([, p]) => p.weekStart >= lo && p.weekStart <= to));
  }
  const s = await (0, shared_fb_exports.getDocs)((0, shared_fb_exports.query)((0, shared_fb_exports.collection)(db, "plans"), (0, shared_fb_exports.where)("weekStart", ">=", addDays(from, -6)), (0, shared_fb_exports.where)("weekStart", "<=", to)));
  return new Map(s.docs.map((d) => [d.id, normPlan(d.id, d.data())]));
}
function log(action, details = {}) {
}
function authErrText(e) {
  const c = String(e && (e.code || e.message) || "");
  if (c.includes("email-already-in-use")) return "This code already has a login account.";
  if (c.includes("unauthorized-domain")) return "This site address is not allowed to create logins in Firebase (Authorized domains).";
  if (c.includes("operation-not-allowed")) return "Email/Password sign-in is turned off in Firebase Authentication.";
  if (c.includes("invalid-api-key") || c.includes("api-key-not-valid")) return "The Firebase API key in the app config is wrong.";
  if (c.includes("weak-password")) return "The password is too weak for Firebase.";
  if (c.includes("invalid-email")) return "The generated login email is not valid.";
  if (c.includes("too-many-requests") || c.includes("TOO_MANY_ATTEMPTS")) return "Too many attempts. Wait a minute and try again.";
  if (c.includes("network")) return "No connection to Firebase. Check the internet and try again.";
  return e && (e.code || e.message) || "Unknown error";
}
async function restAuth2(path, body) {
  const r = await fetch("https://identitytoolkit.googleapis.com/v1/accounts:" + path + "?key=" + encodeURIComponent(firebaseConfig.apiKey), {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(Object.assign({ returnSecureToken: true }, body))
  });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) {
    const m = j && j.error && j.error.message || "HTTP " + r.status;
    const e = new Error(m);
    e.code = m === "EMAIL_EXISTS" ? "auth/email-already-in-use" : m === "WEAK_PASSWORD : Password should be at least 6 characters" ? "auth/weak-password" : m === "INVALID_EMAIL" ? "auth/invalid-email" : m === "OPERATION_NOT_ALLOWED" ? "auth/operation-not-allowed" : m === "TOO_MANY_ATTEMPTS_TRY_LATER" ? "auth/too-many-requests" : "auth/" + String(m).toLowerCase().replace(/[^a-z0-9]+/g, "-");
    throw e;
  }
  return j;
}
async function createAuthUser(email, pin, meta = {}) {
  const j = await restAuth2("signUp", { email, password: pin });
  try {
    await restAuth2("signInWithPassword", { email, password: pin });
  } catch (v) {
    throw new Error("Login was created but cannot sign in: " + authErrText(v));
  }
  try {
    await (0, shared_fb_exports.setDoc)((0, shared_fb_exports.doc)(db, "accounts", j.localId), { email, code: String(meta && meta.code || "").toUpperCase(), role: String(meta && meta.role || "rep"), pwState: "default", createdAt: (0, shared_fb_exports.serverTimestamp)() });
  } catch (e) {
  }
  return j.localId;
}
async function removeAuthLogin({ uid, email }) {
  if (!uid) return "none";
  let st4 = await deleteAuthAccount(uid).catch(() => "failed");
  if (st4 === "no-access" || st4 === "not-configured") st4 = await disableAuthAccount(uid).catch(() => st4);
  if (st4 === "deleted" || st4 === "disabled") await (0, shared_fb_exports.deleteDoc)((0, shared_fb_exports.doc)(db, "accounts", uid)).catch(() => {
  });
  else if (uid) {
    try {
      await (0, shared_fb_exports.setDoc)((0, shared_fb_exports.doc)(db, "accounts", uid), { email: S(email), pendingRemoval: true }, { merge: true });
    } catch (e) {
    }
  }
  return st4;
}
var pwOk = (p) => String(p == null ? "" : p).length >= PASSWORD_MIN;
async function createAuthUserReclaiming(email, pw, meta = {}) {
  return await createAuthUser(email, pw, meta);
}
async function createCodeLogin(code, pw, role = "rep") {
  if (denyAct("reps", "add")) return;
  const base = normCode(code);
  const plain = repEmail(base);
  const meta = { code: String(code || "").toUpperCase(), role };
  const tries = [plain];
  for (let i = 0; i < 4; i++) tries.push(repEmail(base + "-" + loginSuffix(4)));
  for (const em of tries) {
    try {
      return { uid: await createAuthUserReclaiming(em, pw, meta), email: em };
    } catch (e) {
      if (!String(e.code || "").includes("email-already-in-use")) throw e;
    }
  }
  return null;
}
async function createRep(f4) {
  if (denyAct("reps", "add")) return;
  const code = normCode(f4.code), name = f4.name.trim();
  if (!name || !code) throw new Error("Name and code are required");
  const pw = String(f4.pin == null ? "" : f4.pin);
  if (!pwOk(pw)) throw new Error(`The initial password must be at least ${PASSWORD_MIN} characters`);
  if ([...state.reps.values()].some((r) => normCode(r.code) === code)) throw new Error("Rep code is already used");
  const made = await createCodeLogin(code, pw);
  if (!made) throw new Error("Could not create a login for this code. Try again.");
  const { uid, email } = made;
  const b = (0, shared_fb_exports.writeBatch)(db);
  b.set((0, shared_fb_exports.doc)(db, "users", uid), { name, code, loginEmail: email, phone: f4.phone.trim(), area: f4.area.trim(), email: (f4.email || "").trim(), title: (f4.title || "").trim(), status: "active", authUid: uid, pwDefault: true, createdAt: (0, shared_fb_exports.serverTimestamp)() });
  b.set((0, shared_fb_exports.doc)(db, "profiles", uid), { role: "rep", repId: uid });
  await b.commit();
  log("create_rep", { repId: uid, code });
  await writeLoginMapping(code, email).catch(() => "");
  setSessionPw(uid, pw);
  return { uid, code: code.toUpperCase(), email, password: pw };
}
async function updateRep(id, f4) {
  if (denyAct("reps", "edit")) return;
  await (0, shared_fb_exports.updateDoc)((0, shared_fb_exports.doc)(db, "users", id), { name: f4.name.trim(), phone: f4.phone.trim(), area: f4.area.trim(), email: (f4.email || "").trim(), title: (f4.title || "").trim() });
  log("update_rep", { repId: id });
}
async function setRepStatus(id, status) {
  if (denyAct("reps", "edit")) return;
  await (0, shared_fb_exports.updateDoc)((0, shared_fb_exports.doc)(db, "users", id), { status });
  log("rep_status", { repId: id, status });
}
async function markTempPassword(uid) {
  if (denyAct("reps", "edit")) return;
  const id = String(uid || "");
  if (!id) return false;
  let ok = false;
  try {
    await (0, shared_fb_exports.updateDoc)((0, shared_fb_exports.doc)(db, "users", id), { pwDefault: true, pwSetAt: (0, shared_fb_exports.serverTimestamp)() });
    ok = true;
  } catch (e) {
  }
  try {
    await (0, shared_fb_exports.updateDoc)((0, shared_fb_exports.doc)(db, "profiles", id), { pwDefault: true, pwChangedAt: (0, shared_fb_exports.deleteField)(), pwChangedBy: (0, shared_fb_exports.deleteField)() });
    ok = true;
  } catch (e) {
  }
  log("temp_password", { uid: id });
  return ok;
}
async function setBrowserVisits(id, on) {
  if (denyAct("reps", "edit")) return;
  if (String(state.me && state.me.role || "") !== "manager") throw new Error("Only the general manager can change this");
  await (0, shared_fb_exports.updateDoc)((0, shared_fb_exports.doc)(db, "users", id), { allowBrowserVisits: !!on });
  log("browser_visits", { repId: id, on: !!on });
}
async function resetPin(rep, pin) {
  if (denyAct("reps", "edit")) return;
  const pw = String(pin == null ? "" : pin);
  if (!pwOk(pw)) throw new Error(`The new password must be at least ${PASSWORD_MIN} characters`);
  const code = normCode(rep.code);
  const made = await createCodeLogin(code, pw);
  if (!made) throw new Error("Could not create a new login for this code. Try again later.");
  const { uid, email } = made;
  const b = (0, shared_fb_exports.writeBatch)(db);
  b.set((0, shared_fb_exports.doc)(db, "profiles", uid), { role: "rep", repId: rep.id });
  if (rep.authUid && rep.authUid !== uid) b.delete((0, shared_fb_exports.doc)(db, "profiles", rep.authUid));
  b.set((0, shared_fb_exports.doc)(db, "loginIndex", code), { email, repId: rep.id, uid, legacy: true });
  b.update((0, shared_fb_exports.doc)(db, "users", rep.id), { authUid: uid, loginEmail: email, loginCode: (0, shared_fb_exports.deleteField)(), pwDefault: true, pinResetAt: (0, shared_fb_exports.serverTimestamp)() });
  await b.commit();
  log("reset_pin", { repId: rep.id });
  await writeLoginMapping(code, email).catch(() => "");
  const oldUid = String(rep.authUid || ""), oldEmail = S(rep.loginEmail) || repEmail(code);
  if (oldUid && oldUid !== uid) await removeAuthLogin({ uid: oldUid, email: oldEmail }).catch(() => "failed");
  setSessionPw(uid, pw);
  return { uid, email, password: pw };
}
var readAll = async (c) => (await (0, shared_fb_exports.getDocs)((0, shared_fb_exports.collection)(db, c))).docs.map((d) => ({ id: d.id, ...d.data() }));
function loginStateOf(code, users, profiles) {
  const c = normCode(code);
  const u = (users || []).find((x2) => normCode(x2.code) === c) || null;
  if (!u) return { user: null, working: false, why: "no user record" };
  const uid = String(u.authUid || "");
  const prof = uid ? (profiles || []).find((p) => p.id === uid) : null;
  const role = prof ? String(prof.role || "").trim().toLowerCase() : "";
  const rid = prof ? String(prof.repId || "") : "";
  const working = !!(uid && role === "rep" && (rid === u.id || rid === uid));
  return { user: u, working, why: working ? "ok" : uid ? "no role profile" : "no auth account" };
}
async function prepareRepLogin(o) {
  if (denyAct("reps", "edit")) return;
  const code = normCode(o && o.code);
  if (!code) throw new Error("This employee record has no rep code.");
  const pin = String(o && o.pin || defaultPassword(o && o.name));
  if (!pwOk(pin)) throw new Error(`The initial password must be at least ${PASSWORD_MIN} characters.`);
  const users = o && o.users || await readAll("users");
  const profiles = o && o.profiles || await readAll("profiles");
  const st4 = loginStateOf(code, users, profiles);
  if (st4.working) return { status: "skipped", code, repId: st4.user.id, uid: String(st4.user.authUid || ""), email: "" };
  let email = "", uid = "";
  const made = await createCodeLogin(code, pin);
  if (!made) throw new Error("Every login address for this code is already taken. Use another code or delete the old account in Firebase.");
  uid = made.uid;
  email = made.email;
  await writeLoginMapping(code, email).catch(() => "");
  const old = st4.user;
  const repId = old ? old.id : uid;
  const empName = String(o && o.name || "").trim();
  const empArea = String(o && o.area || "").trim();
  const b = (0, shared_fb_exports.writeBatch)(db);
  b.set((0, shared_fb_exports.doc)(db, "profiles", uid), { role: "rep", repId });
  if (old && old.authUid && old.authUid !== uid) b.delete((0, shared_fb_exports.doc)(db, "profiles", old.authUid));
  const base = {
    code: code.toUpperCase(),
    status: "active",
    authUid: uid,
    // v2.74: الباسورد اللي الحساب اتعمل بيه + علامة إنه لسه افتراضي (التطبيق يطلبه يتغير أول دخول)
    pwDefault: true,
    ...o && o.employeeId ? { employeeId: String(o.employeeId) } : {},
    ...o && o.managerId ? { managerId: String(o.managerId) } : {},
    updatedAt: (0, shared_fb_exports.serverTimestamp)()
  };
  if (old) {
    base.loginCode = (0, shared_fb_exports.deleteField)();
    if (!String(old.name || "").trim() && empName) base.name = empName;
    if (!String(old.area || "").trim() && empArea) base.area = empArea;
    b.set((0, shared_fb_exports.doc)(db, "users", old.id), base, { merge: true });
  } else {
    b.set((0, shared_fb_exports.doc)(db, "users", uid), { ...base, name: empName || code.toUpperCase(), area: empArea, createdAt: (0, shared_fb_exports.serverTimestamp)() });
  }
  b.set((0, shared_fb_exports.doc)(db, "loginIndex", code), { email, repId, uid });
  await b.commit();
  log("prepare_login", { repId, code });
  return { status: "prepared", code, uid, email, repId, pin };
}
async function fetchManagerProfiles() {
  const s = await (0, shared_fb_exports.getDocsFromServer)((0, shared_fb_exports.collection)(db, "profiles"));
  return s.docs.map((d) => ({ ...d.data(), uid: d.id }));
}
async function listSupervisors() {
  return currentManagerProfiles(await fetchManagerProfiles()).filter((p) => String(p.role).trim().toLowerCase() === "supervisor");
}
var directoryRevision = () => (0, shared_fb_exports.doc)(db, "settings", "managerDirectoryRevision");
var pendingDirectorySync = null;
var directoryRescan = false;
var roleKey = (p) => String(p?.role || "").trim().toLowerCase();
var nameKey = (v) => String(v == null ? "" : v).trim().toLowerCase().replace(/\s+/g, " ");
async function directoryView(rev) {
  const before = (await (0, shared_fb_exports.getDocFromServer)(rev)).data()?.revision || "";
  const [profiles, present] = await Promise.all([fetchManagerProfiles(), (0, shared_fb_exports.getDocsFromServer)((0, shared_fb_exports.collection)(db, MANAGER_DIRECTORY))]);
  return { before, profiles, present };
}
async function directoryDiff(profiles, present) {
  const wanted = (await Promise.all(currentManagerProfiles(profiles).map(directoryRecord))).filter(Boolean);
  const byId = new Map(present.docs.map((d) => [d.id, d.data()]));
  const expected = new Set(wanted.map((r) => r.id));
  const changes = wanted.filter((r) => {
    const old = byId.get(r.id);
    return !old || Object.keys(old).length !== 5 || Object.keys(r).some((k) => r[k] !== old[k]);
  }).map((r) => ({ id: r.id, record: r }));
  for (const id of byId.keys()) if (!expected.has(id)) changes.push({ id });
  if (changes.length > 450) throw new Error("Too many directory changes for one transaction.");
  return changes;
}
function applyDirectoryDiff(tx, changes) {
  for (const change of changes) {
    const ref = (0, shared_fb_exports.doc)(db, MANAGER_DIRECTORY, change.id);
    if (change.record) tx.set(ref, change.record);
    else tx.delete(ref);
  }
}
function reconcileManagerDirectory() {
  if (pendingDirectorySync) {
    directoryRescan = true;
    return pendingDirectorySync;
  }
  const session = state.uid;
  const stillManager = () => session && state.uid === session && state.me?.role === "manager";
  pendingDirectorySync = (async () => {
    do {
      directoryRescan = false;
      if (!stillManager()) {
        if (state.uid && state.uid !== session && state.me?.role === "manager") setTimeout(() => reconcileManagerDirectory().catch((e) => console.warn("manager directory", e)), 0);
        return;
      }
      const rev = directoryRevision(), { before, profiles, present } = await directoryView(rev);
      const changes = await directoryDiff(profiles, present);
      if (!changes.length || !stillManager()) continue;
      const committed = await (0, shared_fb_exports.runTransaction)(db, async (tx) => {
        const current2 = (await tx.get(rev)).data()?.revision || "";
        if (current2 !== before || !stillManager()) return false;
        applyDirectoryDiff(tx, changes);
        tx.set(rev, { revision: crypto.randomUUID() });
        return true;
      });
      if (!committed && stillManager()) directoryRescan = true;
    } while (directoryRescan);
  })().finally(() => {
    pendingDirectorySync = null;
  });
  return pendingDirectorySync;
}
async function writeSupervisor(uid, mode, values = {}) {
  const session = state.uid;
  const stillManager = () => session && state.uid === session && state.me?.role === "manager";
  const source = (0, shared_fb_exports.doc)(db, "profiles", uid), rev = directoryRevision();
  for (let attempt = 0; attempt < 4; attempt++) {
    if (!stillManager()) throw new Error("Only the general manager can manage supervisor accounts.");
    const { before, profiles, present } = await directoryView(rev);
    const old = profiles.find((p) => p.uid === uid);
    if (mode === "create" ? old : roleKey(old) !== "supervisor") throw new Error("This supervisor account is no longer available or already exists.");
    const others = profiles.filter((p) => p.uid !== uid);
    if (mode !== "delete") others.push({ ...old, ...values, uid, updatedAt: Date.now() });
    const changes = await directoryDiff(others, present);
    const done = await (0, shared_fb_exports.runTransaction)(db, async (tx) => {
      const [p, r] = await Promise.all([tx.get(source), tx.get(rev)]);
      if ((r.data()?.revision || "") !== before || !stillManager()) return false;
      if (mode === "create" ? p.exists() : !p.exists() || roleKey(p.data()) !== "supervisor") return false;
      if (mode === "delete") tx.delete(source);
      else if (mode === "create") tx.set(source, { ...values, createdAt: (0, shared_fb_exports.serverTimestamp)() });
      else tx.update(source, { ...values, updatedAt: (0, shared_fb_exports.serverTimestamp)() });
      applyDirectoryDiff(tx, changes);
      tx.set(rev, { revision: crypto.randomUUID() });
      return true;
    });
    if (done) return;
  }
  throw new Error("Another manager changed the directory. Try again.");
}
async function setManagerLoginBlocked(uid, blocked) {
  if (denyAct("managers", "edit")) return;
  const id = String(uid || "").trim();
  if (!id) throw new Error("Manager account is missing");
  await writeSupervisor(id, "login", { loginBlocked: !!blocked });
  return true;
}
async function managerAccount(uid) {
  const id = String(uid || "").trim();
  if (!id) return null;
  try {
    const s = await (0, shared_fb_exports.getDoc)((0, shared_fb_exports.doc)(db, "profiles", id));
    if (!s.exists()) return null;
    const d = s.data() || {};
    return { hasLogin: true, blocked: d.loginBlocked === true, pwDefault: d.pwDefault !== false, tempPw: "", email: S(d.email) };
  } catch (e) {
    return null;
  }
}
async function managerAccounts() {
  const out = /* @__PURE__ */ new Map();
  const profiles = await fetchManagerProfiles().catch(() => []);
  const tempOf = () => "";
  for (const p of profiles) out.set(String(p.uid || ""), { hasLogin: true, blocked: p.loginBlocked === true, pwDefault: p.pwDefault !== false, tempPw: tempOf(String(p.uid || "")), email: S(p.email) });
  return out;
}
async function loginPasswords() {
  return /* @__PURE__ */ new Map();
}
async function managerUidByCode(code) {
  const c = normCode(code);
  if (!c) return "";
  const profs = await fetchManagerProfiles().catch(() => []);
  const hit2 = profs.find((p) => normCode(p.code) === c);
  return hit2 ? String(hit2.uid || "") : "";
}
async function nextEmployeeCode() {
  const codes = (ff.employees || []).map((e) => e.code);
  const used = new Set(codes.map((c) => String(c || "").toUpperCase().match(/^R-(\d+)$/)).filter(Boolean).map((m) => parseInt(m[1], 10)));
  let n = 1;
  while (used.has(n)) n += 1;
  return "R-" + String(n).padStart(4, "0");
}
async function attachManagerLogin({ name, code, password }) {
  if (denyAct("managers", "add")) return;
  const nm = String(name || "").trim(), cd = normCode(code), pw = String(password || "");
  if (!nm || !cd || pw.length < PASSWORD_MIN) return { state: "error", error: "Manager name, code or password is missing" };
  const same = (await fetchManagerProfiles().catch(() => [])).filter((p) => roleKey(p) === "supervisor").find((p) => nameKey(p.name) === nameKey(nm) && normCode(p.code) !== cd);
  if (same) return { state: "error", error: `A manager called "${nm}" already exists (${normCode(same.code) || "no code"}). Add a differentiator to the name.` };
  let uid = "", email = repEmail(cd), fresh = true;
  try {
    uid = String((await restAuth2("signInWithPassword", { email, password: pw })).localId || "");
  } catch (e) {
    uid = "";
  }
  if (uid) fresh = false;
  else {
    const made = await createCodeLogin(cd, pw, "supervisor");
    if (!made) return { state: "existing" };
    uid = made.uid;
    email = made.email;
  }
  await writeLoginMapping(cd, email).catch(() => "");
  try {
    await writeSupervisor(uid, "create", { role: "supervisor", name: nm, code: cd, email, status: "active", pwDefault: true });
  } catch (e) {
    if (fresh) return { state: "error", uid, error: errText(e) };
    const prof = (await fetchManagerProfiles().catch(() => [])).find((p) => p.uid === uid);
    const role = prof ? roleKey(prof) : "";
    if (role && role !== "supervisor") return { state: "existing", error: "This code belongs to another kind of account" };
  }
  setSessionPw(uid, pw);
  return { state: fresh ? "created" : "reused", uid, email, password: pw };
}
async function retireManagerProfile(oldUid, newUid) {
  if (denyAct("managers", "del")) return;
  const o = String(oldUid || ""), n = String(newUid || "");
  if (!o || !n || o === n) return false;
  const reps = [...state.reps.values()].filter((r) => r.managerId === o).map((r) => r.id);
  if (reps.length) await assignTeam(n, reps).catch(() => {
  });
  const prof = await (0, shared_fb_exports.getDoc)((0, shared_fb_exports.doc)(db, "profiles", o)).catch(() => null);
  const email = prof && prof.exists() ? S((prof.data() || {}).email) : "";
  await writeSupervisor(o, "delete").catch(() => false);
  await removeAuthLogin({ uid: o, email }).catch(() => "failed");
  return true;
}
async function renameSupervisor(uid, name) {
  if (denyAct("managers", "edit")) return;
  const nm = (name || "").trim();
  if (!nm || nm.length > 120) throw new Error("Manager name required");
  await writeSupervisor(uid, "rename", { name: nm });
  log("rename_supervisor", { uid });
}
async function deleteSupervisor(uid, opts = {}) {
  if (denyAct("managers", "del")) return;
  if ([...state.reps.values()].some((r) => r.managerId === uid)) throw new Error("This manager still has reps. Move them to another manager first from the Team button.");
  const prof = await (0, shared_fb_exports.getDoc)((0, shared_fb_exports.doc)(db, "profiles", uid)).catch(() => null);
  const pd = prof && prof.exists() ? prof.data() || {} : {};
  await writeSupervisor(uid, "delete");
  const email = S(pd.email);
  const auth2 = await removeAuthLogin({ uid, email });
  const code = normCode(pd.code);
  try {
    await (0, shared_fb_exports.deleteDoc)((0, shared_fb_exports.doc)(db, "accounts", uid));
  } catch (e) {
  }
  if (code) {
    try {
      await (0, shared_fb_exports.deleteDoc)((0, shared_fb_exports.doc)(db, "loginIndex", code));
    } catch (e) {
    }
    try {
      await removeLoginMapping(code);
    } catch (e) {
    }
  }
  log("delete_supervisor", { uid });
  return { auth: auth2, email };
}
async function assignTeam(uid, repIds) {
  if (denyAct("managers", "edit")) return;
  const next = new Set(repIds);
  const cur2 = new Set([...state.reps.values()].filter((r) => r.managerId === uid).map((r) => r.id));
  for (const id of [...next].filter((id2) => !cur2.has(id2))) await setRepManager(id, uid);
  for (const id of [...cur2].filter((id2) => !next.has(id2))) await setRepManager(id, "");
  log("assign_team", { uid, count: next.size });
}
async function setRepManager(repId, mid) {
  await (0, shared_fb_exports.updateDoc)((0, shared_fb_exports.doc)(db, "users", repId), { managerId: mid });
  for (const col of ["doctors", "plans", "visits", "notifs"]) {
    const sn = await (0, shared_fb_exports.getDocs)((0, shared_fb_exports.query)((0, shared_fb_exports.collection)(db, col), (0, shared_fb_exports.where)("repId", "==", repId)));
    for (const part of chunk(sn.docs, 400)) {
      const b = (0, shared_fb_exports.writeBatch)(db);
      part.forEach((d) => b.update((0, shared_fb_exports.doc)(db, col, d.id), { managerId: mid }));
      await b.commit();
    }
  }
}
async function refsWhere(col, field, val3) {
  const sn = await (0, shared_fb_exports.getDocs)((0, shared_fb_exports.query)((0, shared_fb_exports.collection)(db, col), (0, shared_fb_exports.where)(field, "==", val3)));
  return sn.docs.map((d) => d.ref || (0, shared_fb_exports.doc)(db, col, d.id));
}
async function commitDeletes(refs) {
  for (const part of chunk(refs, 400)) {
    const b = (0, shared_fb_exports.writeBatch)(db);
    part.forEach((r) => b.delete(r));
    await b.commit();
  }
}
var repNameKey = (v) => String(v || "").replace(/[\u064B-\u0652]/g, "").replace(/[أإآٱ]/g, "\u0627").replace(/ى/g, "\u064A").replace(/ة/g, "\u0647").replace(/\s+/g, " ").trim().toLowerCase();
function findRepByName(v) {
  const k = repNameKey(v);
  if (!k) return null;
  const list3 = [...state.reps.values()];
  return list3.find((r) => repNameKey(r.name) === k) || list3.find((r) => normCode(r.code) === normCode(v)) || null;
}
async function freshDoctorRefs(id) {
  const vs = await (0, shared_fb_exports.getDocs)((0, shared_fb_exports.query)((0, shared_fb_exports.collection)(db, "visits"), (0, shared_fb_exports.where)("doctorId", "==", id)));
  let lastVisit = "";
  vs.docs.forEach((d) => {
    const k = S(d.data().dayKey) || "";
    if (k > lastVisit) lastVisit = k;
  });
  const ps = await (0, shared_fb_exports.getDocs)((0, shared_fb_exports.collection)(db, "plans"));
  let plans2 = 0;
  const weeks = [];
  ps.docs.forEach((d) => {
    const days = d.data().days || {};
    let hit2 = false;
    Object.values(days).forEach((a) => (a || []).forEach((it) => {
      if (it && it.doctorId === id) {
        plans2 += 1;
        hit2 = true;
      }
    }));
    if (hit2) weeks.push(S(d.data().weekStart) || d.id);
  });
  return { visits: vs.size, plans: plans2, total: vs.size + plans2, lastVisit, weeks };
}
async function bulkDeleteDoctors(ids) {
  if (denyAct("doctors", "del")) return;
  const list3 = [...new Set(ids)];
  const visitRef = new Set((state.visits || []).map((v) => v.doctorId));
  const planRef = /* @__PURE__ */ new Set();
  state.plans.forEach((p) => planItems(p).forEach((it) => {
    if (it && it.doctorId) planRef.add(it.doctorId);
  }));
  const free = [];
  const skipped = [];
  const why = { visits: 0, plans: 0, other: 0 };
  const suspect = [];
  list3.forEach((id) => {
    if (visitRef.has(id) || planRef.has(id)) suspect.push(id);
    else free.push(id);
  });
  if (suspect.length) {
    const checked = await Promise.all(suspect.map((id) => freshDoctorRefs(id).then((r) => ({ id, r })).catch(() => ({ id, r: null }))));
    checked.forEach(({ id, r }) => {
      if (!r) {
        skipped.push({ id, why: "error" });
        why.other += 1;
        return;
      }
      if (r.visits) {
        skipped.push({ id, why: "visits", n: r.visits, last: r.lastVisit });
        why.visits += 1;
        return;
      }
      if (r.plans) {
        skipped.push({ id, why: "plans", n: r.plans, week: (r.weeks || [])[0] || "" });
        why.plans += 1;
        return;
      }
      free.push(id);
    });
  }
  const parts = chunk(free, 400);
  const results = await Promise.all(parts.map(async (part) => {
    try {
      const b = (0, shared_fb_exports.writeBatch)(db);
      part.forEach((id) => b.delete((0, shared_fb_exports.doc)(db, "doctors", id)));
      await b.commit();
      return { part, ok: true };
    } catch (e) {
      return { part, ok: false, why: e };
    }
  }));
  let done = 0;
  let firstErr = null;
  results.forEach((r) => {
    if (r.ok) done += r.part.length;
    else {
      firstErr = firstErr || r.why;
      r.part.forEach((id) => {
        skipped.push({ id, why: "error", err: r.why && (r.why.code || r.why.message) || String(r.why) });
        why.other += 1;
      });
    }
  });
  log("bulk_delete_doctors", { asked: list3.length, done, skipped: skipped.length });
  return { done, skipped, why, firstErr };
}
async function deleteDoctorOnly(id) {
  if (denyAct("doctors", "del")) return;
  const r = await freshDoctorRefs(id);
  if (r.total) throw new Error(`Cannot delete: this record is linked to ${r.visits} visit(s) and ${r.plans} plan entr${r.plans === 1 ? "y" : "ies"}. Remove those first.`);
  await fast((0, shared_fb_exports.deleteDoc)((0, shared_fb_exports.doc)(db, "doctors", id)));
  log("delete_doctor_only", { doctorId: id });
}
var custFields = (f4) => {
  const out = {
    type: String(f4.type || "").trim(),
    governorate: String(f4.governorate || "").trim(),
    brick: String(f4.brick || "").trim(),
    frequency: String(f4.frequency || "").trim()
  };
  if (Array.isArray(f4.specialties)) {
    out.specialties = f4.specialties.filter(Boolean);
    out.specialty = out.specialties.join(" \xB7 ");
  }
  if (f4.employeeId !== void 0) {
    out.employeeId = f4.employeeId || "";
    out.employeeName = f4.employeeName || "";
    out.employeeCode = f4.employeeCode || "";
  }
  return out;
};
async function saveCustomer(f4, existingId) {
  if (denyAct("doctors", existingId ? "edit" : "add")) return;
  const name = stripDr(f4.name), area = String(f4.area || "").trim();
  if (!name || !area) throw new Error("Name and Area are required");
  const key = doctorId(name, area);
  if ([...state.doctors.values()].some((d) => d.id !== existingId && (d.key || d.id) === key)) throw new Error("A record with the same name already exists in this area");
  const patch = {
    name,
    area,
    key,
    specialty: String(f4.specialty || "").trim(),
    address: String(f4.address || "").trim(),
    ...custFields(f4)
  };
  const rep = f4.repId ? state.reps.get(f4.repId) : null;
  if (f4.repId !== void 0) {
    patch.repId = f4.repId || null;
    patch.repName = rep?.name || "";
    patch.repCode = rep?.code || "";
  }
  if (rep?.managerId) patch.managerId = rep.managerId;
  if (existingId) {
    const cur2 = state.doctors.get(existingId);
    const sameName = cur2 ? stripDr(cur2.name || "") === name : false;
    const sameArea = cur2 ? String(cur2.area || "").trim() === area : false;
    if (cur2 && (!sameName || !sameArea)) {
      const r = await freshDoctorRefs(existingId);
      if (r.total) throw new Error(`Cannot change the name or area: this record is linked to ${r.visits} visit(s) and ${r.plans} plan entr${r.plans === 1 ? "y" : "ies"}.`);
    }
    if (cur2 && sameName) patch.name = cur2.name;
    if (cur2 && sameArea) patch.area = cur2.area;
    await fast((0, shared_fb_exports.updateDoc)((0, shared_fb_exports.doc)(db, "doctors", existingId), patch));
    log("edit_customer", { doctorId: existingId });
    return existingId;
  }
  await fast((0, shared_fb_exports.setDoc)((0, shared_fb_exports.doc)(db, "doctors", key), {
    ...patch,
    phone: String(f4.phone || "").trim(),
    repId: patch.repId || null,
    repName: patch.repName || "",
    managerId: patch.managerId || (state.me?.role === "supervisor" ? state.uid : ""),
    source: "Customers",
    refLocation: null,
    createdAt: (0, shared_fb_exports.serverTimestamp)()
  }));
  log("add_customer", { doctorId: key });
  return key;
}
async function importCustomers(items, defaultRepId, onProgress = () => {
}, emp = null) {
  if (denyAct("doctors", "add")) return;
  const ok = items.filter((i) => i.state === "ok");
  const empRep = emp ? [...state.reps.values()].find((r) => normCode(r.code) === normCode(emp.code) && repNameKey(r.name) === repNameKey(emp.name)) || null : null;
  let n = 0;
  for (const part of chunk(ok, 400)) {
    const b = (0, shared_fb_exports.writeBatch)(db);
    part.forEach((i) => {
      const rep = (i.repName ? findRepByName(i.repName) : null) || (defaultRepId ? state.reps.get(defaultRepId) : null) || empRep;
      const repNameFinal = emp ? emp.name || "" : rep?.name || "";
      b.set((0, shared_fb_exports.doc)(db, "doctors", i.id), {
        name: i.name,
        area: i.area,
        key: i.id,
        specialty: i.specialty || "",
        specialties: String(i.specialty || "").split(" \xB7 ").filter(Boolean),
        address: i.address || "",
        phone: i.phone || "",
        type: i.type || "",
        governorate: i.governorate || "",
        brick: i.brick || "",
        frequency: i.frequency || "",
        employeeId: emp ? emp.id : "",
        employeeName: emp ? emp.name : "",
        employeeCode: emp ? emp.code : "",
        repId: rep?.id || null,
        repName: repNameFinal,
        repCode: emp ? String(emp.code || "").toUpperCase() : String(rep?.code || "").toUpperCase(),
        managerId: rep?.managerId || (state.me?.role === "supervisor" ? state.uid : ""),
        source: "Excel import",
        updatedAt: (0, shared_fb_exports.serverTimestamp)()
      }, { merge: true });
    });
    await b.commit();
    n += part.length;
    onProgress(n, ok.length);
  }
  log("import_customers", { count: n });
  return n;
}
var tokenKey = (tk) => {
  let h = 0;
  const s = String(tk || "");
  for (let i = 0; i < s.length; i++) h = h * 31 + s.charCodeAt(i) >>> 0;
  return `${state.uid}_${h.toString(36)}`;
};
async function saveDeviceToken(token2) {
  if (!token2 || !state.uid) return;
  const ua = String(navigator.userAgent || "").slice(0, 180);
  await (0, shared_fb_exports.setDoc)((0, shared_fb_exports.doc)(db, "devices", tokenKey(token2)), {
    uid: state.uid,
    token: token2,
    role: state.me?.role || "",
    repId: state.me?.role === "rep" ? state.me?.repId || state.uid : "",
    ua,
    updatedAt: (0, shared_fb_exports.serverTimestamp)()
  }, { merge: true });
  try {
    const mine = tokenKey(token2), uid = state.uid;
    (async () => {
      try {
        const snap = await (0, shared_fb_exports.getDocs)((0, shared_fb_exports.query)((0, shared_fb_exports.collection)(db, "devices"), (0, shared_fb_exports.where)("uid", "==", uid)));
        const stale = snap.docs.filter((d) => d.id !== mine && String((d.data() || {}).ua || "") === ua);
        if (stale.length) {
          const b = (0, shared_fb_exports.writeBatch)(db);
          stale.forEach((d) => b.delete(d.ref));
          await b.commit();
        }
      } catch (e) {
      }
    })();
  } catch (e) {
  }
}
async function pushOut(repId, title, body, kind = "note", link = "") {
  if (!repId || !body) return;
  await (0, shared_fb_exports.setDoc)((0, shared_fb_exports.doc)((0, shared_fb_exports.collection)(db, "outbox")), {
    toRepId: repId,
    title,
    body: String(body).slice(0, 400),
    kind,
    link,
    status: "pending",
    createdBy: state.uid,
    createdAt: (0, shared_fb_exports.serverTimestamp)()
  });
}
async function notifyRep(repId, text, kind = "note", target = null) {
  await (0, shared_fb_exports.setDoc)((0, shared_fb_exports.doc)((0, shared_fb_exports.collection)(db, "notifs")), { repId, managerId: state.me?.role === "supervisor" ? state.uid : "", text, kind, read: false, serverTime: (0, shared_fb_exports.serverTimestamp)(), ...target ? { target } : {} });
  await pushOut(repId, kind === "plan" ? "Weekly plan" : "Message from manager", text, kind);
}
async function dropNotifsFor({ planId = "", visitIds = [] } = {}) {
  try {
    const snaps = [];
    if (planId) snaps.push(await (0, shared_fb_exports.getDocs)((0, shared_fb_exports.query)((0, shared_fb_exports.collection)(db, "notifs"), (0, shared_fb_exports.where)("target.planId", "==", planId))));
    for (const vid of visitIds.slice(0, 10)) {
      snaps.push(await (0, shared_fb_exports.getDocs)((0, shared_fb_exports.query)((0, shared_fb_exports.collection)(db, "notifs"), (0, shared_fb_exports.where)("target.visits", "array-contains", String(vid)))));
    }
    const seen = /* @__PURE__ */ new Set();
    for (const snap of snaps) {
      for (const d of snap.docs) {
        if (seen.has(d.id)) continue;
        seen.add(d.id);
        await (0, shared_fb_exports.deleteDoc)((0, shared_fb_exports.doc)(db, "notifs", d.id)).catch(() => {
        });
      }
    }
  } catch (e) {
  }
}
async function approvePlan(id) {
  if (denyAct("plans", "approve")) return;
  await guardAction();
  const p = state.plans.get(id);
  await (0, shared_fb_exports.updateDoc)((0, shared_fb_exports.doc)(db, "plans", id), { status: "approved", approvedAt: (0, shared_fb_exports.serverTimestamp)(), approvedBy: state.uid });
  log("approve_plan", { planId: id });
  if (p) await notifyRep(p.repId, `The manager approved your plan for week ${id.split("_")[1] || ""}. You can start it now.`, "plan", { planId: id });
}
async function approvePlanSelection(id, { days = [], visits = [] } = {}) {
  if (denyAct("plans", "approve")) return;
  await guardAction();
  const p = state.plans.get(id);
  if (!p) throw new Error("This plan is no longer available.");
  const daySet = /* @__PURE__ */ new Set([...p.approvedDays || [], ...days]);
  const visitSet = /* @__PURE__ */ new Set([...p.approvedVisitIds || [], ...visits]);
  const keys2 = Object.keys(p.days || {});
  let total = 0, approved = 0;
  for (const dk of keys2) {
    const list3 = p.days[dk] || [];
    total += list3.length;
    if (daySet.has(dk)) approved += list3.length;
    else approved += list3.filter((x2) => visitSet.has(`${dk}|${x2.doctorId}`)).length;
  }
  if (!total) throw new Error("This plan has no visits to approve.");
  const all = approved >= total;
  await (0, shared_fb_exports.updateDoc)((0, shared_fb_exports.doc)(db, "plans", id), {
    approvedDays: [...daySet],
    approvedVisitIds: [...visitSet],
    status: all ? "approved" : "submitted",
    partiallyApproved: !all && approved > 0,
    approvedCount: approved,
    approvedAt: (0, shared_fb_exports.serverTimestamp)(),
    approvedBy: state.uid
  });
  log("approve_plan_parts", { planId: id, days: days.length, visits: visits.length, approved, total });
  if (p) await notifyRep(p.repId, all ? `The manager approved your whole plan for week ${id.split("_")[1] || ""}.` : `The manager approved ${approved} of ${total} visits in your plan for week ${id.split("_")[1] || ""}.`, "plan", { planId: id, days, visits });
  return { approved, total, all };
}
async function rejectPlanSelection(id, { days = [], visits = [] } = {}) {
  if (denyAct("plans", "approve")) return;
  await guardAction();
  const p = state.plans.get(id);
  if (!p) throw new Error("This plan is no longer available.");
  const rejDays = /* @__PURE__ */ new Set([...p.rejectedDays || [], ...days]);
  const rejVisits = /* @__PURE__ */ new Set([...p.rejectedVisitIds || [], ...visits]);
  const apprDays = new Set((p.approvedDays || []).filter((d) => !rejDays.has(d)));
  const apprVisits = new Set((p.approvedVisitIds || []).filter((k) => !rejVisits.has(k)));
  let total = 0, approved = 0;
  for (const dk of Object.keys(p.days || {})) {
    const list3 = p.days[dk] || [];
    total += list3.length;
    if (apprDays.has(dk)) approved += list3.length;
    else approved += list3.filter((x2) => apprVisits.has(`${dk}|${x2.doctorId}`)).length;
  }
  await (0, shared_fb_exports.updateDoc)((0, shared_fb_exports.doc)(db, "plans", id), {
    rejectedDays: [...rejDays],
    rejectedVisitIds: [...rejVisits],
    approvedDays: [...apprDays],
    approvedVisitIds: [...apprVisits],
    status: "draft",
    partiallyApproved: approved > 0,
    approvedCount: approved,
    reopenedAt: (0, shared_fb_exports.serverTimestamp)(),
    reopenedBy: state.uid
  });
  log("reject_plan_parts", { planId: id, days: days.length, visits: visits.length });
  const NAMES = { sat: "Saturday", sun: "Sunday", mon: "Monday", tue: "Tuesday", wed: "Wednesday", thu: "Thursday" };
  const what = days.length ? days.map((d) => NAMES[d] || d).join(", ") : `${visits.length} visit${visits.length === 1 ? "" : "s"}`;
  if (p) await notifyRep(p.repId, `The manager returned ${what} in your plan for week ${id.split("_")[1] || ""} for editing. Fix it and resend.`, "plan", { planId: id, days, visits });
  return { approved, total };
}
async function reopenPlan(id) {
  if (denyAct("plans", "approve")) return;
  await guardAction();
  const p = state.plans.get(id);
  await (0, shared_fb_exports.updateDoc)((0, shared_fb_exports.doc)(db, "plans", id), { status: "draft", approvedVisits: null, reopenedAt: (0, shared_fb_exports.serverTimestamp)(), reopenedBy: state.uid });
  log("reopen_plan", { planId: id });
  if (p) await notifyRep(p.repId, "The manager reopened your plan for editing. Review and resend it.", "plan", { planId: id });
}
async function deletePlan(id) {
  if (denyAct("plans", "del")) return;
  await fast((0, shared_fb_exports.deleteDoc)((0, shared_fb_exports.doc)(db, "plans", id)));
  await dropNotifsFor({ planId: id });
  log("delete_plan", { planId: id });
}
async function reviewVisit(id, status, note = "") {
  if (denyAct("visits", "approve")) return;
  const st4 = ["confirmed", "approved", "rejected"].includes(status) ? status : "confirmed";
  await fast((0, shared_fb_exports.updateDoc)((0, shared_fb_exports.doc)(db, "visits", id), {
    review: { status: st4, by: state.uid || "", byName: state.me && state.me.name || "", note: String(note || "").slice(0, 300), at: (0, shared_fb_exports.serverTimestamp)() }
  }));
  log("review_visit", { visitId: id, status: st4 });
}
async function deleteVisit(id) {
  if (denyAct("visits", "del")) return;
  await fast((0, shared_fb_exports.deleteDoc)((0, shared_fb_exports.doc)(db, "visits", id)));
  await dropNotifsFor({ visitIds: [id] });
  log("delete_visit", { visitId: id });
}
async function sendNote(repId, text) {
  if (denyAct("reps", "edit")) return;
  const t2 = (text || "").trim();
  if (!t2) throw new Error("Write the note text");
  await (0, shared_fb_exports.setDoc)((0, shared_fb_exports.doc)((0, shared_fb_exports.collection)(db, "notifs")), { repId, managerId: state.me?.role === "supervisor" ? state.uid : "", text: t2, kind: "note", read: false, serverTime: (0, shared_fb_exports.serverTimestamp)() });
  await pushOut(repId, "Message from manager", t2, "note");
  log("send_note", { repId });
}
async function listPerms() {
  const s = await (0, shared_fb_exports.getDocs)((0, shared_fb_exports.collection)(db, "perms"));
  return new Map(s.docs.map((d) => [d.id, d.data()]));
}
async function saveRolePerms(roleKey2, data) {
  const k = roleKey2 === "rep" ? "rep" : "manager";
  await (0, shared_fb_exports.setDoc)((0, shared_fb_exports.doc)(db, "perms", "role-" + k), { ...data, role: k, isRole: true, updatedAt: (0, shared_fb_exports.serverTimestamp)(), updatedBy: state.uid }, { merge: true });
  log("save_role_perms", { role: k });
}
async function savePerms(uid, data) {
  if (!uid) throw new Error("Select a user first");
  await (0, shared_fb_exports.setDoc)((0, shared_fb_exports.doc)(db, "perms", uid), { ...data, updatedAt: (0, shared_fb_exports.serverTimestamp)(), updatedBy: state.uid }, { merge: true });
  log("save_perms", { uid });
}
async function clearPerms(uid) {
  if (!uid) throw new Error("Select a user first");
  await (0, shared_fb_exports.deleteDoc)((0, shared_fb_exports.doc)(db, "perms", uid));
  log("clear_perms", { uid });
}
async function saveProduct(name, id, opts = {}) {
  if (denyAct("ff-products", id ? "edit" : "add")) return;
  const n = (name || "").trim();
  if (!n || n.length > 80) throw new Error("Product name required (up to 80 chars)");
  if (id) {
    await fast((0, shared_fb_exports.updateDoc)((0, shared_fb_exports.doc)(db, "products", id), { name: n, updatedAt: (0, shared_fb_exports.serverTimestamp)() }));
  } else {
    const ref = opts.id ? (0, shared_fb_exports.doc)(db, "products", opts.id) : (0, shared_fb_exports.doc)((0, shared_fb_exports.collection)(db, "products"));
    await fast((0, shared_fb_exports.setDoc)(ref, { name: n, createdAt: (0, shared_fb_exports.serverTimestamp)() }));
    return ref.id;
  }
  log("save_product", { name: n });
}
async function deleteProduct(id) {
  if (denyAct("ff-products", "del")) return;
  await fast((0, shared_fb_exports.deleteDoc)((0, shared_fb_exports.doc)(db, "products", id)));
  log("delete_product", { id });
}
var newProductId = () => (0, shared_fb_exports.doc)((0, shared_fb_exports.collection)(db, "products")).id;
function productUpsert(rec) {
  if (denyAct("ff-products", "edit")) return;
  const before = state.products.get(rec.id) || null;
  state.products.set(rec.id, { ...before || {}, ...rec });
  notify2();
  return before;
}
function productRestore(id, before) {
  if (denyAct("ff-products", "edit")) return;
  if (before) state.products.set(id, before);
  else state.products.delete(id);
  notify2();
}
async function deleteRep(rep) {
  if (denyAct("reps", "del")) return;
  if (!rep || !rep.id) throw new Error("Rep not found");
  const uid = S(rep.authUid) || S(rep.id);
  const code = S(rep.code);
  const authEmail = S(rep.loginEmail) || repEmail(code || "");
  const [v, p, n, pf] = await Promise.all([
    refsWhere("visits", "repId", rep.id),
    refsWhere("plans", "repId", rep.id),
    refsWhere("notifs", "repId", rep.id),
    refsWhere("profiles", "repId", rep.id)
  ]);
  const seen = /* @__PURE__ */ new Set();
  const all = [...v, ...p, ...n, ...pf, (0, shared_fb_exports.doc)(db, "users", rep.id)];
  if (rep.authUid) all.push((0, shared_fb_exports.doc)(db, "profiles", rep.authUid));
  if (code) all.push((0, shared_fb_exports.doc)(db, "loginIndex", code));
  const docs = all.filter((r) => {
    const k = r.path;
    if (seen.has(k)) return false;
    seen.add(k);
    return true;
  });
  const auth2 = await removeAuthLogin({ uid, email: authEmail });
  if (auth2 === "failed") throw new Error("Could not remove this login account (the deletion service refused it). Nothing was deleted. Try again, or delete the account from Firebase Console \u2192 Authentication.");
  try {
    await commitDeletes(docs);
  } catch (e) {
    throw new Error("The login was handled but some records could not be deleted: " + (e && e.message || e));
  }
  log("delete_rep", { repId: rep.id, code, auth: auth2 });
  return { auth: auth2, loginEmail: authEmail };
}
async function repLinksOf(repId) {
  if (!repId) return { doctors: 0, visits: 0, plans: 0, notifs: 0, total: 0 };
  const one = async (col) => {
    try {
      const s = await (0, shared_fb_exports.getDocs)((0, shared_fb_exports.query)((0, shared_fb_exports.collection)(db, col), (0, shared_fb_exports.where)("repId", "==", repId)));
      return s.size;
    } catch (e) {
      return 0;
    }
  };
  const [doctors, visits, plans2, notifs, reqs] = await Promise.all([one("doctors"), one("visits"), one("plans"), one("notifs"), one("employeeRequests")]);
  return { doctors, visits, plans: plans2, notifs, requests: reqs, total: doctors + visits + plans2 + notifs + reqs };
}
async function removeRepAccount(rep, opts = {}) {
  if (denyAct("reps", "del")) return;
  if (!rep || !rep.id) throw new Error("Rep account not found");
  const prof = await (0, shared_fb_exports.getDoc)((0, shared_fb_exports.doc)(db, "profiles", rep.authUid || rep.id)).catch(() => null);
  const role = prof && prof.exists() ? String(prof.data().role || "").trim().toLowerCase() : "";
  if (role === "manager" || role === "supervisor") throw new Error("This is a manager account, not a rep account");
  const links = await repLinksOf(rep.id);
  if (links.total && !opts.withData) {
    const e = new Error("This account still has records");
    e.links = links;
    throw e;
  }
  const first = (0, shared_fb_exports.writeBatch)(db);
  first.delete((0, shared_fb_exports.doc)(db, "users", rep.id));
  if (rep.code) first.delete((0, shared_fb_exports.doc)(db, "loginIndex", rep.code));
  first.delete((0, shared_fb_exports.doc)(db, "profiles", rep.id));
  if (rep.authUid && rep.authUid !== rep.id) first.delete((0, shared_fb_exports.doc)(db, "profiles", rep.authUid));
  await first.commit();
  await removeLoginMapping(rep.code).catch(() => false);
  const loginEmail = S(rep.loginEmail) || repEmail(rep.code || "");
  const authUid = S(rep.authUid) || rep.id;
  let auth2 = await removeAuthLogin({ uid: authUid, email: loginEmail });
  if (auth2 === "no-access") auth2 = await disableAuthAccount(authUid).catch(() => "failed");
  if (links.total) {
    const [v, p, n, rq] = await Promise.all([refsWhere("visits", "repId", rep.id), refsWhere("plans", "repId", rep.id), refsWhere("notifs", "repId", rep.id), refsWhere("employeeRequests", "repId", rep.id)]);
    await commitDeletes([...v, ...p, ...n, ...rq]);
    const docs = await (0, shared_fb_exports.getDocs)((0, shared_fb_exports.query)((0, shared_fb_exports.collection)(db, "doctors"), (0, shared_fb_exports.where)("repId", "==", rep.id))).catch(() => null);
    if (docs && docs.size) for (const part of chunk(docs.docs, 400)) {
      const b = (0, shared_fb_exports.writeBatch)(db);
      part.forEach((d) => b.update((0, shared_fb_exports.doc)(db, "doctors", d.id), { repId: null, repName: "", repCode: "", empId: "", managerId: "" }));
      await b.commit();
    }
  }
  log("remove_rep_account", { repId: rep.id, code: rep.code || "", links: links.total });
  return { ...links, auth: auth2, loginEmail };
}
async function accountLeftovers() {
  const [acc, users, profiles] = await Promise.all([
    (0, shared_fb_exports.getDocsFromServer)((0, shared_fb_exports.collection)(db, "accounts")),
    (0, shared_fb_exports.getDocsFromServer)((0, shared_fb_exports.collection)(db, "users")),
    (0, shared_fb_exports.getDocsFromServer)((0, shared_fb_exports.collection)(db, "profiles"))
  ]);
  const live = /* @__PURE__ */ new Set([...users.docs.map((d) => d.id), ...profiles.docs.map((d) => d.id)]);
  const all = acc.docs.map((d) => ({ id: d.id, code: S((d.data() || {}).code).toUpperCase() }));
  const leftovers = all.filter((a) => !live.has(a.id));
  return { total: all.length, leftovers };
}
async function purgeAccountLeftovers(onStep) {
  if (denyAct("settings", "edit")) return;
  const { leftovers } = await accountLeftovers();
  let removed = 0, kept = 0, stopped = "";
  for (const a of leftovers) {
    const st4 = await deleteAuthAccount(a.id).catch(() => "failed");
    if (st4 === "not-configured") {
      stopped = "not-configured";
      break;
    }
    if (st4 === "deleted" || st4 === "disabled") {
      try {
        await (0, shared_fb_exports.deleteDoc)((0, shared_fb_exports.doc)(db, "accounts", a.id));
        removed += 1;
      } catch (e) {
        kept += 1;
      }
    } else kept += 1;
    if (onStep) {
      try {
        onStep(removed + kept, leftovers.length);
      } catch (e) {
      }
    }
  }
  log("purge_account_leftovers", { removed, kept });
  return { removed, kept, stopped, total: leftovers.length };
}
var DB_WINDOWS = { notifs: 90, outbox: 30, logs: 180 };
var tsOf = (v) => {
  try {
    if (!v) return 0;
    if (typeof v.toDate === "function") return v.toDate().getTime();
    if (typeof v.seconds === "number") return v.seconds * 1e3;
    if (typeof v === "number") return v;
    const t2 = new Date(v).getTime();
    return isNaN(t2) ? 0 : t2;
  } catch (e) {
    return 0;
  }
};
var olderThan = (days) => shared_fb_exports.Timestamp.fromDate(new Date(Date.now() - days * 864e5));
async function dbJunkScan() {
  const [devSnap, idxSnap, usersSnap, profSnap, notifsSnap, outboxSnap, logsSnap] = await Promise.all([
    (0, shared_fb_exports.getDocs)((0, shared_fb_exports.collection)(db, "devices")).catch(() => null),
    (0, shared_fb_exports.getDocs)((0, shared_fb_exports.collection)(db, "loginIndex")).catch(() => null),
    (0, shared_fb_exports.getDocs)((0, shared_fb_exports.collection)(db, "users")).catch(() => null),
    (0, shared_fb_exports.getDocs)((0, shared_fb_exports.collection)(db, "profiles")).catch(() => null),
    (0, shared_fb_exports.getDocs)((0, shared_fb_exports.query)((0, shared_fb_exports.collection)(db, "notifs"), (0, shared_fb_exports.where)("serverTime", "<", olderThan(DB_WINDOWS.notifs)))).catch(() => null),
    (0, shared_fb_exports.getDocs)((0, shared_fb_exports.query)((0, shared_fb_exports.collection)(db, "outbox"), (0, shared_fb_exports.where)("createdAt", "<", olderThan(DB_WINDOWS.outbox)))).catch(() => null),
    (0, shared_fb_exports.getDocs)((0, shared_fb_exports.query)((0, shared_fb_exports.collection)(db, "logs"), (0, shared_fb_exports.where)("serverTime", "<", olderThan(DB_WINDOWS.logs)))).catch(() => null)
  ]);
  const live = /* @__PURE__ */ new Set([...(usersSnap ? usersSnap.docs : []).map((d) => d.id), ...(profSnap ? profSnap.docs : []).map((d) => d.id)]);
  const groups = /* @__PURE__ */ new Map();
  (devSnap ? devSnap.docs : []).forEach((d) => {
    const v = d.data() || {};
    const uid = String(v.uid || "");
    if (!uid) return;
    const key = uid + "|" + String(v.ua || "");
    const arr = groups.get(key) || [];
    arr.push({ id: d.id, t: tsOf(v.updatedAt), uid });
    groups.set(key, arr);
  });
  const devices = [];
  groups.forEach((arr) => {
    arr.sort((a, b) => b.t - a.t);
    const keep = arr[0];
    arr.forEach((x2) => {
      const dead = !live.has(x2.uid);
      if (dead || x2.id !== keep.id) devices.push(x2.id);
    });
  });
  const ids = new Set((idxSnap ? idxSnap.docs : []).map((d) => d.id));
  const loginIndex = [];
  (idxSnap ? idxSnap.docs : []).forEach((d) => {
    const up = d.id.toUpperCase();
    if (d.id !== up && ids.has(up)) loginIndex.push(d.id);
  });
  const pick = (snap) => snap ? snap.docs.map((d) => d.id) : [];
  const notifs = pick(notifsSnap), outbox = pick(outboxSnap), logs = pick(logsSnap);
  return { devices, loginIndex, notifs, outbox, logs, total: devices.length + loginIndex.length + notifs.length + outbox.length + logs.length };
}
async function dbJunkRun(plan, onStep) {
  if (denyAct("settings", "edit")) return;
  const groups = [
    ["devices", plan.devices],
    ["loginIndex", plan.loginIndex],
    ["notifs", plan.notifs],
    ["outbox", plan.outbox],
    ["logs", plan.logs]
  ];
  const out = { devices: 0, loginIndex: 0, notifs: 0, outbox: 0, logs: 0 };
  let done = 0;
  const total = plan.total || 0;
  for (const [col, list3] of groups) {
    for (const part of chunk(list3 || [], 400)) {
      const b = (0, shared_fb_exports.writeBatch)(db);
      part.forEach((id) => b.delete((0, shared_fb_exports.doc)(db, col, id)));
      await b.commit();
      out[col] += part.length;
      done += part.length;
      if (onStep) {
        try {
          onStep(done, total);
        } catch (e) {
        }
      }
    }
  }
  log("cleanup_junk", out);
  return out;
}
var sweepDone = false;
var sweepBusy = false;
var qCache = /* @__PURE__ */ new Map();
var SWEEP_KEY = "pt-sweep-day";
function lastSweepDay() {
  try {
    return localStorage.getItem(SWEEP_KEY) || "";
  } catch (e) {
    return "";
  }
}
async function autoSweep(opts = {}) {
  const force = !!(opts && opts.force);
  if (sweepBusy || sweepDone) return null;
  if (!state.uid || state.me?.role !== "manager") return null;
  if (!force && lastSweepDay() === dayKeyOf()) return null;
  sweepBusy = true;
  try {
    let emps, users, profiles, registry, mgrs, busy3 = [];
    try {
      const [e, u, p, a, m, v, pl, nf] = await Promise.all([
        (0, shared_fb_exports.getDocsFromServer)((0, shared_fb_exports.collection)(db, "employees")),
        (0, shared_fb_exports.getDocsFromServer)((0, shared_fb_exports.collection)(db, "users")),
        (0, shared_fb_exports.getDocsFromServer)((0, shared_fb_exports.collection)(db, "profiles")),
        (0, shared_fb_exports.getDocsFromServer)((0, shared_fb_exports.collection)(db, "accounts")),
        (0, shared_fb_exports.getDocsFromServer)((0, shared_fb_exports.collection)(db, "managers")),
        (0, shared_fb_exports.getDocsFromServer)((0, shared_fb_exports.collection)(db, "visits")),
        (0, shared_fb_exports.getDocsFromServer)((0, shared_fb_exports.collection)(db, "plans")),
        (0, shared_fb_exports.getDocsFromServer)((0, shared_fb_exports.collection)(db, "notifs"))
      ]);
      busy3 = [...v.docs, ...pl.docs, ...nf.docs].map((d) => S((d.data() || {}).repId)).filter(Boolean);
      emps = e.docs.map((d) => ({ id: d.id, ...d.data() }));
      users = u.docs.map((d) => ({ id: d.id, ...d.data() }));
      profiles = p.docs.map((d) => ({ id: d.id, ...d.data() }));
      registry = a.docs.map((d) => ({ id: d.id, ...d.data() }));
      mgrs = m.docs.map((d) => ({ id: d.id, ...d.data() }));
    } catch (e) {
      console.warn("auto sweep skipped: a server read failed", e);
      return null;
    }
    const plan = sweepPlan({ employees: emps, users, profiles, registry, managers: mgrs, selfUid: state.uid, busy: busy3 });
    if (plan.skip) {
      console.warn("auto sweep skipped:", plan.skip);
      return null;
    }
    let removed = 0, failed = 0;
    for (const t2 of plan.targets) {
      try {
        if (t2.kind === "rep") await removeRepAccount(normRep(t2.doc.id, t2.doc));
        else {
          if (t2.reassignTo) {
            const mine = users.filter((u) => String(u.managerId || "") === String(t2.doc.id || ""));
            for (const u of mine) await setRepManager(u.id, t2.reassignTo);
          }
          await removeManagerAccount(t2.doc);
        }
        removed += 1;
      } catch (e) {
        failed += 1;
        console.warn("auto sweep", t2.doc.code || t2.doc.name, e);
      }
    }
    const legacy = [];
    const hasLegacy = (d) => d && ("defaultPw" in d || "pwCurrent" in d || "pwSource" in d || "loginPw" in d);
    for (const u of users) if (hasLegacy(u)) legacy.push((0, shared_fb_exports.doc)(db, "users", u.id));
    for (const p of profiles) if (hasLegacy(p)) legacy.push((0, shared_fb_exports.doc)(db, "profiles", p.id));
    for (const m of mgrs) if (hasLegacy(m)) legacy.push((0, shared_fb_exports.doc)(db, "managers", m.id));
    for (const part of chunk(legacy, 400)) {
      const lb = (0, shared_fb_exports.writeBatch)(db);
      part.forEach((ref) => lb.update(ref, { defaultPw: (0, shared_fb_exports.deleteField)(), pwCurrent: (0, shared_fb_exports.deleteField)(), pwSource: (0, shared_fb_exports.deleteField)(), loginPw: (0, shared_fb_exports.deleteField)() }));
      try {
        await lb.commit();
      } catch (e) {
        console.warn("password field cleanup", e);
      }
    }
    for (const t2 of registry) {
      if (!("tempPw" in (t2.data() || {}))) continue;
      try {
        await (0, shared_fb_exports.updateDoc)((0, shared_fb_exports.doc)(db, "accounts", t2.id), { tempPw: (0, shared_fb_exports.deleteField)() });
      } catch (e) {
      }
    }
    sweepDone = true;
    try {
      localStorage.setItem(SWEEP_KEY, dayKeyOf());
    } catch (e) {
    }
    const kept = (plan.kept || []).map((k) => S(k.code)).filter(Boolean);
    if (removed || failed || kept.length) {
      notify2();
      try {
        window.dispatchEvent(new CustomEvent("pt-swept", { detail: { removed, failed, kept } }));
      } catch (e) {
      }
    }
    return { removed, failed };
  } finally {
    sweepBusy = false;
  }
}
async function removeManagerAccount(profile) {
  const uid = String(profile.id || "");
  const email = S(profile.email);
  await writeSupervisor(uid, "delete");
  const auth2 = await removeAuthLogin({ uid, email });
  log("remove_orphan_manager", { uid, auth: auth2 });
  return { auth: auth2 };
}
async function initBranding() {
  try {
    state.branding = await loadBranding();
  } catch (e) {
  }
}
async function updateBranding(data) {
  if (denyAct("settings", "edit")) return;
  state.branding = await writeBranding(data);
  log("save_branding", { name: state.branding.name });
  return state.branding;
}

// shared-libs.js
var LOCAL = {
  xlsx: "./vendor/xlsx.full.min.js",
  leaflet: "./vendor/leaflet.js",
  leafletCss: "./vendor/leaflet.css"
};
var CDN = {
  xlsx: "https://cdn.sheetjs.com/xlsx-0.20.3/package/dist/xlsx.full.min.js",
  leaflet: "https://cdn.jsdelivr.net/npm/leaflet@1.9.4/dist/leaflet.js",
  leafletCss: "https://cdn.jsdelivr.net/npm/leaflet@1.9.4/dist/leaflet.css"
};
var pending = {};
var script = (src) => new Promise((res, rej) => {
  const s = document.createElement("script");
  s.src = src;
  s.async = true;
  s.onload = () => res(true);
  s.onerror = () => rej(new Error("Could not load " + src));
  document.head.appendChild(s);
});
var css = (href) => {
  if (document.querySelector(`link[data-lib="${href}"]`)) return;
  const l = document.createElement("link");
  l.rel = "stylesheet";
  l.href = href;
  l.dataset.lib = href;
  document.head.appendChild(l);
};
var once = (key, fn) => {
  if (!pending[key]) pending[key] = fn().catch(() => false);
  return pending[key];
};
var ensureXlsx = () => window.XLSX ? Promise.resolve(true) : once("xlsx", () => script(LOCAL.xlsx).catch(() => script(CDN.xlsx)));
var ensureLeaflet = () => {
  if (window.L) return Promise.resolve(true);
  css(LOCAL.leafletCss);
  return once("leaflet", () => script(LOCAL.leaflet).catch(() => script(CDN.leaflet)));
};

// shared-toast.js
var ICON = { ok: "bi-check-circle-fill", err: "bi-exclamation-triangle-fill", inf: "bi-info-circle-fill", note: "bi-envelope-paper-heart-fill" };
var COLOR = { ok: "#3ECF8E", err: "#FF7A7A", inf: "#C9A24B", note: "#C9A24B" };
function toast(msg, type = "inf", ms2) {
  try {
    const text = String(msg == null ? "" : msg).replace(/\s+/g, " ").trim();
    if (!text) return;
    const kind = ICON[type] ? type : "inf";
    let wrap = document.getElementById("pt-toasts");
    if (!wrap) {
      wrap = document.createElement("div");
      wrap.id = "pt-toasts";
      wrap.className = "pt-toasts";
      document.body.appendChild(wrap);
    }
    try {
      wrap.classList.toggle("above-inst", !!(document.getElementById("inst-bar") || document.getElementById("inst-bar-pill")));
    } catch (e) {
    }
    const el = document.createElement("div");
    el.className = "pt-toast t-" + kind;
    el.setAttribute("role", "status");
    el.innerHTML = `<i class="bi ${ICON[kind]}" style="color:${COLOR[kind]}"></i><span></span>`;
    el.querySelector("span").textContent = text;
    wrap.appendChild(el);
    try {
      translateTree(el);
    } catch (e) {
    }
    const life = Math.min(3e3, Math.max(2e3, Number(ms2) || (kind === "err" ? 2800 : 2300)));
    requestAnimationFrame(() => el.classList.add("in"));
    setTimeout(() => {
      el.classList.remove("in");
      setTimeout(() => el.remove(), 240);
    }, life);
    while (wrap.children.length > 3) wrap.firstElementChild.remove();
  } catch (e) {
  }
}

// dash-ui.js
var $ = (s, r = document) => r.querySelector(s);
var $$ = (s, r = document) => [...r.querySelectorAll(s)];
function toast2(msg, type = "inf", ms2) {
  toast(msg, type, ms2);
}
function modal(title, body, { size = "", footer = "", onMount } = {}) {
  const wrap = document.createElement("div");
  wrap.className = "modal fade";
  wrap.tabIndex = -1;
  wrap.innerHTML = `<div class="modal-dialog modal-dialog-centered modal-dialog-scrollable ${size}"><div class="modal-content">
    <button type="button" class="m-x" data-bs-dismiss="modal" aria-label="Close" title="Close"><i class="bi bi-x-lg"></i></button>
    <div class="modal-header"><h5 class="modal-title">${title}</h5></div>
    <div class="modal-body">${body}</div>${footer ? `<div class="modal-footer border-0">${footer}</div>` : ""}</div></div>`;
  $("#modal-root").appendChild(wrap);
  const m = new bootstrap.Modal(wrap);
  wrap.addEventListener("hidden.bs.modal", () => {
    m.dispose();
    wrap.remove();
  });
  const api = { el: wrap, close: () => m.hide() };
  translateTree(wrap);
  onMount && onMount(wrap, api);
  m.show();
  return api;
}
function blockedMsg(title, msg) {
  return modal(title, `<div class="alert alert-warning py-2 mb-0">${msg}</div>`, { footer: `<button class="btn btn-soft px-3" data-bs-dismiss="modal">Close</button>` });
}
function confirmBox(msg, okText = "Confirm", danger = false) {
  return new Promise((res) => {
    const bg = document.createElement("div");
    bg.className = "cf-bg";
    bg.innerHTML = `<div class="cf-card" role="dialog" aria-modal="true" aria-labelledby="cf-t">
      <div class="cf-ic ${danger ? "cf-bad" : "cf-ok"}"><i class="bi ${danger ? "bi-exclamation-triangle-fill" : "bi-question-lg"}"></i></div>
      <h5 class="cf-t" id="cf-t">Confirm</h5>
      <p class="cf-m">${msg}</p>
      <div class="cf-b"><button type="button" class="cf-y ${danger ? "cf-danger" : ""}">${okText}</button><button type="button" class="cf-n">Cancel</button></div>
    </div>`;
    document.body.appendChild(bg);
    translateTree(bg);
    let fin = false;
    const end = (v) => {
      if (fin) return;
      fin = true;
      bg.classList.remove("in");
      setTimeout(() => {
        bg.remove();
        res(v);
      }, 170);
    };
    bg.querySelector(".cf-y").onclick = () => end(true);
    bg.querySelector(".cf-n").onclick = () => end(false);
    bg.onclick = (e) => {
      if (e.target === bg) end(false);
    };
    const key = (e) => {
      if (e.key === "Escape") {
        document.removeEventListener("keydown", key);
        end(false);
      }
    };
    document.addEventListener("keydown", key);
    requestAnimationFrame(() => bg.classList.add("in"));
    setTimeout(() => {
      try {
        bg.querySelector(".cf-y").focus();
      } catch (e) {
      }
    }, 80);
  });
}
var skeleton = (n = 4) => `<div class="row g-3">${Array.from({ length: n }, () => '<div class="col-6 col-lg-3"><div class="skel"></div></div>').join("")}</div>`;
var empty = (icon, t2) => `<div class="empty"><i class="bi ${icon}"></i>${t2}</div>`;
function locBadge(v) {
  const s = LOC_STATUS[v.locationStatus] || LOC_STATUS.matched;
  const chip3 = s.label ? `<span class="badge-soft b-${s.cls}">${s.label}</span>` : "";
  return chip3 + (v.lowAccuracy ? ` <span class="badge-soft b-gold" title="Weak GPS accuracy">${t("Low accuracy")}</span>` : "");
}
function kpi(icon, val3, label, cls = "", kind = "") {
  return `<div class="col-6 col-xl-3"><div class="kpi ${cls} ${kind ? "kpi-click" : ""}" ${kind ? `data-kpi="${kind}" title="${label}"` : ""}><div class="ic"><i class="bi ${icon}"></i></div><div><b>${val3}</b><span>${label}</span></div></div></div>`;
}
function dataTable(host, cols, rows2, { pageSize = 25, onRow, sortIdx = null, sortDir = 1, rowCls = null, bulk = null } = {}) {
  let sIdx = sortIdx, dir = sortDir, page = 0, mode = false;
  const idOf = bulk && bulk.idOf ? bulk.idOf : (r) => r && r.id != null ? r.id : "";
  const sel = /* @__PURE__ */ new Set();
  const noun = bulk && bulk.noun || "items";
  const cNoun = bulk && bulk.confirmNoun || noun;
  const one = bulk && bulk.one || "1 item";
  const en2 = getLang() === "en";
  const count = (n) => n === 1 ? t(one) : en2 ? `${n} ${t(cNoun)}` : `${n} of ${cNoun}`;
  const bar = () => {
    if (!bulk) return "";
    if (!mode) return `<div class="dt-bulk no-print"><button class="btn btn-soft btn-sm" data-bulk="on"><i class="bi bi-check2-square ms-1"></i> ${t("Select")}</button><span class="dt-hint">${t("Tick more than one row to delete them together")}</span></div>`;
    const n = sel.size;
    return `<div class="dt-bulk no-print">
      <button class="btn btn-soft btn-sm" data-bulk="all">${t("Select all")} (${rows2.length})</button>
      <button class="btn btn-soft btn-sm" data-bulk="none">${t("Clear selection")}</button>
      <button class="btn btn-danger btn-sm" data-bulk="del" ${n ? "" : "disabled"}><i class="bi bi-trash ms-1"></i> ${t("Delete")} (${n})</button>
      <button class="btn btn-soft btn-sm" data-bulk="off">${t("Exit select mode")}</button>
      <span class="dt-hint">${n ? `${count(n)} ${t("selected")}` : t("Tick what you want to delete")}</span>
    </div>`;
  };
  const draw3 = () => {
    let L2 = rows2;
    if (sIdx !== null && cols[sIdx].val) {
      const f4 = cols[sIdx].val;
      L2 = [...rows2].sort((a, b) => {
        const x2 = f4(a), y = f4(b);
        return (x2 > y ? 1 : x2 < y ? -1 : 0) * dir;
      });
    }
    const pages = Math.max(1, Math.ceil(L2.length / pageSize));
    page = Math.min(page, pages - 1);
    const slice = L2.slice(page * pageSize, (page + 1) * pageSize);
    const allOn = rows2.length > 0 && rows2.every((r) => sel.has(String(idOf(r))));
    const ck = mode ? `<th class="dt-ck"><input type="checkbox" id="dt-all" ${allOn ? "checked" : ""} title="Select all"></th>` : "";
    host.innerHTML = bar() + (rows2.length ? `<div class="tbl-wrap"><table class="dt"><thead><tr>${ck}${cols.map((c, i) => `<th data-i="${i}" class="${c.cls || ""}">${c.t}${sIdx === i ? dir > 0 ? " \u25B2" : " \u25BC" : ""}</th>`).join("")}</tr></thead>
      <tbody>${slice.map((r, ri) => {
      const id = String(idOf(r));
      const on = sel.has(id);
      return `<tr data-r="${page * pageSize + ri}" class="${[rowCls ? rowCls(r) : "", on ? "dt-sel" : ""].filter(Boolean).join(" ")}" ${onRow && !mode ? 'style="cursor:pointer"' : ""}>${mode ? `<td class="dt-ck"><input type="checkbox" class="form-check-input" data-sel="${esc(id)}" ${on ? "checked" : ""}></td>` : ""}${cols.map((c) => `<td class="${c.cls || ""}">${c.render(r)}</td>`).join("")}</tr>`;
    }).join("")}</tbody></table></div>
      <div class="d-flex justify-content-between align-items-center mt-2"><small class="text-secondary">${rows2.length} records</small>
      <div class="btn-group btn-group-sm"><button class="btn btn-soft" data-pg="-1" ${page === 0 ? "disabled" : ""}>Previous</button><span class="btn btn-soft disabled">${page + 1} / ${pages}</span><button class="btn btn-soft" data-pg="1" ${page >= pages - 1 ? "disabled" : ""}>Next</button></div></div>` : empty("bi-inbox", "No data"));
    host.querySelectorAll("th[data-i]").forEach((th) => th.onclick = () => {
      const i = +th.dataset.i;
      if (!cols[i].val) return;
      dir = sIdx === i ? -dir : 1;
      sIdx = i;
      draw3();
    });
    host.querySelectorAll("[data-pg]").forEach((b) => b.onclick = () => {
      page += +b.dataset.pg;
      draw3();
    });
    if (bulk) {
      const b = (k) => host.querySelector(`[data-bulk="${k}"]`);
      const on = b("on"), all = b("all"), none = b("none"), del = b("del"), off = b("off");
      if (on) on.onclick = () => {
        mode = true;
        sel.clear();
        draw3();
      };
      if (off) off.onclick = () => {
        mode = false;
        sel.clear();
        draw3();
      };
      if (none) none.onclick = () => {
        sel.clear();
        draw3();
      };
      if (all) all.onclick = () => {
        if (sel.size === rows2.length) sel.clear();
        else rows2.forEach((r) => sel.add(String(idOf(r))));
        draw3();
      };
      if (del) del.onclick = async () => {
        const picked = rows2.filter((r) => sel.has(String(idOf(r))));
        if (!picked.length) return;
        const ok = await confirmBox(`${t("Delete")} ${count(picked.length)} ${t("permanently?")}${bulk.warn ? " " + t(bulk.warn) : ""}`, t("Delete"), true);
        if (!ok) return;
        del.disabled = true;
        try {
          await bulk.onDelete(picked);
          toast2(`${t("Deleted")} ${count(picked.length)}`, "ok");
          sel.clear();
          mode = false;
          if (bulk.reload) bulk.reload();
          else draw3();
        } catch (e) {
          toast2(bulk.errText ? bulk.errText(e) : t("Could not delete. Try again."), "err");
          del.disabled = false;
        }
      };
      const head = host.querySelector("#dt-all");
      if (head) head.onchange = () => {
        if (head.checked) rows2.forEach((r) => sel.add(String(idOf(r))));
        else sel.clear();
        draw3();
      };
      host.querySelectorAll("[data-sel]").forEach((c) => c.onchange = () => {
        const id = c.dataset.sel;
        if (c.checked) sel.add(id);
        else sel.delete(id);
        draw3();
      });
    }
    if (onRow) host.querySelectorAll("tbody tr").forEach((tr) => tr.onclick = (e) => {
      if (e.target.closest("button,a,input")) return;
      const r = L2[+tr.dataset.r];
      if (mode) {
        const id = String(idOf(r));
        if (sel.has(id)) sel.delete(id);
        else sel.add(id);
        draw3();
        return;
      }
      onRow(r);
    });
  };
  draw3();
}
async function exportXlsx(filename, sheets) {
  if (!await ensureXlsx()) {
    toast2("Could not load the Excel reader. The file vendor/xlsx.full.min.js is missing from the app folder.", "err", 7e3);
    return;
  }
  const wb = XLSX.utils.book_new();
  sheets.forEach((s) => {
    const ws3 = XLSX.utils.aoa_to_sheet([s.headers.map((h) => tExact(h)), ...s.rows.map((r) => r.map((c) => tExact(c)))]);
    ws3["!cols"] = s.headers.map((h, i) => ({ wch: Math.min(40, Math.max(String(h).length + 4, ...s.rows.slice(0, 50).map((r) => String(r[i] ?? "").length + 2))) }));
    XLSX.utils.book_append_sheet(wb, ws3, tExact(s.name).slice(0, 31));
  });
  wb.Workbook = { Views: [{ RTL: getLang() === "ar" }] };
  XLSX.writeFile(wb, filename);
}
var charts = /* @__PURE__ */ new Map();
function chart(id, cfg) {
  const c = document.getElementById(id);
  if (!c) return;
  if (typeof window.Chart !== "function") return;
  if (charts.get(id)) charts.get(id).destroy();
  {
    const dk = document.documentElement.dataset.theme === "dark";
    if (Chart.defaults) {
      Chart.defaults.color = dk ? "#93A2B8" : "#6B7686";
      Chart.defaults.borderColor = dk ? "#22314A" : "#E9EDF3";
    }
  }
  if (Chart.defaults && Chart.defaults.font) {
    Chart.defaults.font.family = "Cairo";
    Chart.defaults.locale = dateLoc();
  }
  {
    const T = (x2) => typeof x2 === "string" ? t(x2) : x2;
    if (cfg.data) {
      if (cfg.data.labels) cfg.data = { ...cfg.data, labels: cfg.data.labels.map(T) };
      if (cfg.data.datasets) cfg.data = { ...cfg.data, datasets: cfg.data.datasets.map((ds) => ({ ...ds, label: T(ds.label) })) };
    }
  }
  charts.set(id, new Chart(c, { ...cfg, options: { responsive: true, maintainAspectRatio: false, ...cfg.options || {} } }));
}
function destroyCharts() {
  charts.forEach((c) => c.destroy());
  charts.clear();
}
function filterBar({ reps, areas, f: f4, presets = true, extra = "" }) {
  return `<div class="card-x"><div class="filters">
    <div><label>Rep</label>${picker({ id: "f-rep", allLabel: "All reps", placeholder: "Type a rep name", value: f4.rep || "", items: reps.map((r) => ({ v: r.id, label: r.name, sub: [r.code, r.area].filter(Boolean).join(" \xB7 ") })) })}</div>
    <div><label>Area</label><select class="form-select" id="f-area"><option value="">All areas</option>${areas.map((a) => `<option ${f4.area === a ? "selected" : ""}>${esc(a)}</option>`).join("")}</select></div>
    <div><label>From date</label><input type="date" class="form-control" id="f-from" value="${f4.from}"></div>
    <div><label>To date</label><input type="date" class="form-control" id="f-to" value="${f4.to}"></div>
    ${presets ? `<div style="flex:none"><label>Quick range</label><div class="btn-group"><button class="btn btn-soft" data-p="today">Today</button><button class="btn btn-soft" data-p="week">Week</button><button class="btn btn-soft" data-p="month">Month</button></div></div>` : ""}
    ${extra}</div></div>`;
}
function bindFilters(root, f4, onChange, today2, weekStartOf2) {
  const rd = () => {
    f4.rep = $("#f-rep", root).value;
    f4.area = $("#f-area", root).value;
    f4.from = $("#f-from", root).value || f4.from;
    f4.to = $("#f-to", root).value || f4.to;
    if (f4.from > f4.to) f4.to = f4.from;
  };
  $$("select,input[type=date]", $(".filters", root)).forEach((i) => i.onchange = () => {
    rd();
    onChange();
  });
  $$("[data-pk]", $(".filters", root)).forEach((box) => bindPicker(root, box.dataset.pk, () => {
    rd();
    onChange();
  }));
  $$("[data-p]", root).forEach((b) => b.onclick = () => {
    f4.to = today2;
    f4.from = b.dataset.p === "today" ? today2 : b.dataset.p === "week" ? weekStartOf2(today2) : today2.slice(0, 8) + "01";
    rd2();
    onChange();
    function rd2() {
      f4.rep = $("#f-rep", root).value;
      f4.area = $("#f-area", root).value;
    }
  });
}
var repAvatar = (r, size = 40) => r.photo ? `<img src="${esc(r.photo)}" alt="" class="d-inline-block rounded-circle" style="width:${size}px;height:${size}px;object-fit:cover;flex-shrink:0">` : `<span class="avatar-fb" data-nt style="width:${size}px;height:${size}px;font-size:${Math.round(size * 0.38)}px">${esc((r.name || "?").trim().split(/\s+/).slice(0, 2).map((w) => w[0]).join(""))}</span>`;
var pageHead = (title, sub = "", actions = "") => `<div class="ph"><div><h2>${title}</h2>${sub ? `<div class="ph-sub">${sub}</div>` : ""}</div><div class="ph-act">${actions}</div></div>`;
var ini = (n) => (n || "?").trim().split(/\s+/).slice(0, 2).map((w) => w[0]).join("");
var whoRepT = (name, sub = "") => `<span class="who who-rep"><span class="kd-av kd-av-rep" data-nt>${esc(ini(name))}</span><span class="who-t"><b>${esc(name)}</b>${sub ? `<small>${esc(sub)}</small>` : ""}</span></span>`;
var whoDocT = (name, sub = "") => `<span class="who who-doc"><span class="kd-av kd-av-doc" data-nt>${esc(ini(name))}</span><span class="who-t"><b>${esc(name)}</b>${sub ? `<small>${esc(sub)}</small>` : ""}</span></span>`;
function picker({ id, items, value = "", placeholder = "Type to search", allLabel = "", cls = "" }) {
  placeholder = t(placeholder);
  allLabel = allLabel ? t(allLabel) : "";
  const cur2 = items.find((x2) => x2.v === value);
  const label = cur2 ? cur2.label : !value ? allLabel : "";
  return `<div class="pk ${cls}" data-pk="${id}">
    <input type="hidden" id="${id}" value="${esc(value)}">
    <input type="text" class="form-control pk-in" autocomplete="off" placeholder="${esc(placeholder)}" value="${esc(label)}" aria-label="${esc(placeholder)}">
    <i class="bi bi-search pk-ic"></i>
    <div class="pk-list" hidden>
      ${allLabel ? `<button type="button" class="pk-i" data-v=""><span class="pk-t"><span class="pk-nm">${esc(allLabel)}</span></span></button>` : ""}
      ${items.map((x2) => `<button type="button" class="pk-i" data-v="${esc(x2.v)}"><span class="kd-av kd-av-rep" data-nt>${esc(ini(x2.label))}</span><span class="pk-t"><span class="pk-nm">${esc(x2.label)}</span>${x2.sub ? `<small>${esc(x2.sub)}</small>` : ""}</span></button>`).join("")}
    </div></div>`;
}
function bindPicker(root, id, onChange) {
  const box = root.querySelector(`[data-pk="${id}"]`);
  if (!box) return null;
  const hid = box.querySelector(`#${id}`), inp = box.querySelector(".pk-in"), list3 = box.querySelector(".pk-list");
  const items = [...list3.querySelectorAll(".pk-i")];
  const norm8 = (s) => String(s || "").toLowerCase().replace(/[\u064B-\u0652\u0640]/g, "").replace(/[أإآٱ]/g, "\u0627").replace(/ى/g, "\u064A").replace(/ة/g, "\u0647").replace(/\s+/g, " ").trim();
  let idx = -1;
  const place = (retry) => {
    let r = inp.getBoundingClientRect();
    const below = window.innerHeight - r.bottom - 16;
    if (below < 130 && !retry) {
      try {
        inp.scrollIntoView({ block: "center" });
      } catch (e) {
      }
      r = inp.getBoundingClientRect();
    }
    list3.style.position = "fixed";
    list3.style.insetInline = "auto";
    list3.style.bottom = "auto";
    list3.style.left = r.left + "px";
    list3.style.width = r.width + "px";
    list3.style.top = r.bottom + 4 + "px";
    list3.style.maxHeight = Math.min(240, Math.max(110, window.innerHeight - r.bottom - 16)) + "px";
  };
  const open = () => {
    place();
    list3.hidden = false;
    box.classList.add("on");
  };
  window.addEventListener("scroll", () => {
    if (!list3.hidden) place();
  }, true);
  window.addEventListener("resize", () => {
    if (!list3.hidden) place();
  });
  const close = () => {
    list3.hidden = true;
    box.classList.remove("on");
    idx = -1;
    items.forEach((x2) => x2.classList.remove("on"));
  };
  const labelOf = (v) => {
    const it = items.find((x2) => x2.dataset.v === v);
    return it ? it.querySelector(".pk-nm").textContent : "";
  };
  const setVal = (v) => {
    hid.value = v;
    inp.value = labelOf(v);
  };
  const filter = () => {
    const q2 = norm8(inp.value);
    let n = 0;
    items.forEach((it) => {
      const ok = !q2 || norm8(it.textContent).includes(q2) || norm8(t(it.textContent)).includes(q2);
      it.hidden = !ok;
      if (ok) n++;
    });
    let emp = list3.querySelector(".pk-emp");
    if (!n) {
      if (!emp) {
        emp = document.createElement("div");
        emp.className = "pk-emp";
        emp.textContent = "No results";
        list3.appendChild(emp);
      }
    } else if (emp) emp.remove();
    open();
  };
  const choose = (it) => {
    setVal(it.dataset.v);
    close();
    onChange && onChange(it.dataset.v);
  };
  inp.addEventListener("focus", () => {
    if (inp.value === labelOf(hid.value)) inp.value = "";
    filter();
  });
  inp.addEventListener("input", filter);
  inp.addEventListener("keydown", (e) => {
    const vis = items.filter((x2) => !x2.hidden);
    if (e.key === "Escape") {
      setVal(hid.value);
      close();
      return;
    }
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      if (list3.hidden) return open();
      idx = Math.max(0, Math.min(vis.length - 1, idx + (e.key === "ArrowDown" ? 1 : -1)));
      vis.forEach((x2, i) => x2.classList.toggle("on", i === idx));
      if (vis[idx]) vis[idx].scrollIntoView({ block: "nearest" });
      return;
    }
    if (e.key === "Enter") {
      e.preventDefault();
      const pick = vis[idx >= 0 ? idx : 0];
      if (pick) choose(pick);
    }
  });
  items.forEach((it) => it.addEventListener("mousedown", (e) => {
    e.preventDefault();
    choose(it);
  }));
  box.addEventListener("focusout", () => setTimeout(() => {
    if (!box.contains(document.activeElement)) {
      setVal(hid.value);
      close();
    }
  }, 150));
  setVal(hid.value);
  return { get value() {
    return hid.value;
  }, set value(v) {
    setVal(v);
  } };
}

// dash-common.js
var L = (ar, en2) => isEn() ? en2 : ar;
var today = () => dayKeyOf();
var repsList = () => {
  const norm8 = (v) => String(v || "").toLowerCase().replace(/[\u064B-\u0652\u0640]/g, "").replace(/[أإآٱ]/g, "\u0627").replace(/ى/g, "\u064A").replace(/ة/g, "\u0647").replace(/\s+/g, " ").trim();
  const accounts = [...state.reps.values()];
  const emps = typeof window !== "undefined" && window.__ptFF && window.__ptFF.employees || [];
  const list3 = (emps.length ? emps : accounts.map((r) => ({ id: r.id, name: r.name, code: r.code, area: r.area, __acct: r.id }))).map((e) => {
    const acc = e.__acct ? accounts.find((a) => a.id === e.__acct) : accounts.find((a) => norm8(a.code) === norm8(e.code) || norm8(a.name) === norm8(e.name));
    return {
      id: acc ? acc.id : "emp:" + e.id,
      accountId: acc ? acc.id : "",
      empId: e.id,
      name: S(e.name || acc && acc.name || ""),
      code: String(e.code || acc && acc.code || "").toUpperCase(),
      area: S(e.area || acc && acc.area || ""),
      team: S(e.team || ""),
      status: acc ? acc.status || "" : "no login",
      hasLogin: !!acc
    };
  });
  return list3.sort((a, b) => a.name.localeCompare(b.name, "ar"));
};
var repMatches = (sel, o) => {
  if (!sel) return true;
  if (sel.accountId && o.repId === sel.accountId) return true;
  const norm8 = (v) => String(v || "").toLowerCase().replace(/[\u064B-\u0652\u0640]/g, "").replace(/[أإآٱ]/g, "\u0627").replace(/ى/g, "\u064A").replace(/ة/g, "\u0647").replace(/\s+/g, " ").trim();
  if (sel.code && o.repCode && norm8(o.repCode) === norm8(sel.code)) return true;
  if (sel.name && o.repName && norm8(o.repName) === norm8(sel.name)) return true;
  return false;
};
var findRep = (id) => repsList().find((r) => r.id === id || r.accountId === id) || null;
var repOk = (f4, obj) => {
  if (!f4 || !f4.rep) return true;
  const sel = findRep(f4.rep);
  return sel ? repMatches(sel, obj || {}) : true;
};
var areasList = () => [...new Set([...state.doctors.values()].map((d) => S(d.area)).concat([...state.reps.values()].map((r) => S(r.area))).filter(Boolean))].filter((a) => areaAllowed(a)).sort((a, b) => a.localeCompare(b, "ar"));
function newFilters(preset = "today") {
  const t2 = today();
  return { rep: "", area: "", from: preset === "week" ? weekStartOf(t2) : preset === "month" ? t2.slice(0, 8) + "01" : t2, to: t2 };
}
var isReady = (...k) => k.every((x2) => state.ready[x2]);

// dash-analytics.js
function dateRange(from, to) {
  const o = [];
  for (let d = from; d <= to; d = addDays(d, 1)) o.push(d);
  return o;
}
function plannedIn(plans2, from, to, f4 = {}, withDrafts = false) {
  const out = [];
  const sel = f4.rep ? findRep(f4.rep) : null;
  plans2.forEach((pl) => {
    const okStatus = pl.status === "submitted" || pl.status === "approved" || withDrafts && pl.status === "draft";
    if (!okStatus) return;
    if (sel && !repMatches(sel, pl)) return;
    planItems(pl).forEach((it) => {
      if (it.dayKey < from || it.dayKey > to) return;
      if (f4.area && it.area !== f4.area) return;
      out.push({ ...it, repId: pl.repId, repName: pl.repName, repCode: pl.repCode || "", status: pl.status });
    });
  });
  return out;
}
function visitsIn(visits, from, to, f4 = {}) {
  const sel = f4.rep ? findRep(f4.rep) : null;
  return visits.filter((v) => v.dayKey >= from && v.dayKey <= to && (!sel || repMatches(sel, v)) && (!f4.area || v.area === f4.area));
}
function doneKeySet(visits) {
  const s = /* @__PURE__ */ new Set();
  visits.forEach((v) => {
    if (!v.doctorId) return;
    if (v.dayKey) s.add(v.repId + "|" + v.dayKey + "|" + v.doctorId);
    if (v.planDate) s.add(v.repId + "|" + v.planDate + "|" + v.doctorId);
  });
  return s;
}
function isDone(it, doneSet) {
  return doneSet.has(it.repId + "|" + it.dayKey + "|" + it.doctorId);
}
function summarize(plans2, visits, from, to, today2, f4 = {}) {
  const items = plannedIn(plans2, from, to, f4), vs = visitsIn(visits, from, to, f4);
  const drafts = plannedIn(plans2, from, to, f4, true).filter((i) => i.status === "draft");
  const done = doneKeySet(visits);
  const dueItems = items.filter((i) => i.dayKey <= today2);
  const executed = dueItems.filter((i) => isDone(i, done)).length;
  const overdue = items.filter((i) => i.dayKey < today2 && !isDone(i, done));
  return {
    items,
    visits: vs,
    planned: items.length,
    due: dueItems.length,
    executed,
    overdue,
    drafts: drafts.length,
    visitsCount: vs.length,
    plannedDone: executed,
    rate: pct(executed, dueItems.length),
    mismatch: vs.filter((v) => v.locationStatus === "mismatch").length,
    matched: vs.filter((v) => v.locationStatus === "matched").length,
    reference: vs.filter((v) => v.locationStatus === "reference").length,
    activeReps: (() => {
      const emps = repsList();
      const acct = new Map(emps.filter((e) => e.accountId).map((e) => [e.accountId, e.id]));
      const set = /* @__PURE__ */ new Set();
      vs.forEach((v) => {
        const e = acct.get(v.repId);
        if (e) set.add(e);
      });
      return set.size;
    })()
  };
}
function dailySeries(plans2, visits, days, today2, f4 = {}) {
  const done = doneKeySet(visits);
  return days.map((d) => {
    const items = plannedIn(plans2, d, d, f4), due = d <= today2 ? items : [];
    const ex = due.filter((i) => isDone(i, done)).length;
    return { day: d, planned: items.length, executed: ex, visits: visitsIn(visits, d, d, f4).length, rate: pct(ex, due.length) };
  });
}
function byRep(reps, plans2, visits, from, to, today2, f4 = {}) {
  return reps.filter((r) => !f4.rep || r.id === f4.rep).map((r) => {
    const s = summarize(plans2, visits, from, to, today2, { ...f4, rep: r.id });
    return { rep: r, planned: s.planned, due: s.due, executed: s.executed, visits: s.visits.length, rate: s.rate, mismatch: s.mismatch, overdue: s.overdue.length };
  });
}
function byArea(visits) {
  const m = /* @__PURE__ */ new Map();
  visits.forEach((v) => m.set(v.area || "Not set", (m.get(v.area || "Not set") || 0) + 1));
  return [...m.entries()].sort((a, b) => b[1] - a[1]);
}

// shared-map-config.js
var MAPTILER_PUBLIC_KEY = "";

// shared-map-style.js
var KEY3 = "sernova-map-appearance-v1";
var defaults = { base: "hd", rep: "circle", visit: "circle", color: "#1755af", line: true, names: true };
var normalize = (p) => ({ ...defaults, base: defaults.base });
var read = () => {
  try {
    return normalize(JSON.parse(localStorage.getItem(KEY3)));
  } catch {
    return { ...defaults };
  }
};
var mapAppearance = read();
var subs3 = /* @__PURE__ */ new Set();
var tell = () => subs3.forEach((fn) => fn());
window.addEventListener("storage", (e) => {
  if (e.key === KEY3 || e.key === null) {
    Object.assign(mapAppearance, read());
    tell();
  }
});
var mapLegend = () => `<div class="sernova-map-legend" aria-label="Map legend">
  <span><b style="--dot:#1e8e5a"></b> Within reference area</span><span><b style="--dot:#c62f3e"></b> Outside reference area</span>
  <span><b style="--dot:#d08821"></b> No clinic reference</span><span><b style="--dot:#ab3367"></b> \u26A0 Possible fake GPS</span></div>`;
var eox = "https://tiles.maps.eox.at/wmts/1.0.0/s2cloudless_3857/default/g/{z}/{y}/{x}.jpg";
var esri = "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}";
var hd = MAPTILER_PUBLIC_KEY ? `https://api.maptiler.com/tiles/satellite-v2/{z}/{x}/{y}.jpg?key=${encodeURIComponent(MAPTILER_PUBLIC_KEY)}` : esri;
var hdCredits = MAPTILER_PUBLIC_KEY ? '<a href="https://www.maptiler.com/copyright/">&copy; MapTiler</a>' : '<a href="https://www.arcgis.com/home/item.html?id=91def562c21442429343bc3b7c72566f">Esri World Imagery</a> &middot; Maxar, Earthstar Geographics, and the GIS User Community';
var street = "https://tile.openstreetmap.org/{z}/{x}/{y}.png";
var labels = "https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}";
var credits = '<a href="https://cloudless.eox.at/" target="_blank" rel="noopener">EOxCloudless</a> by EOX IT Services GmbH (Contains modified Copernicus Sentinel data 2016), <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener">CC BY 4.0</a>';
function setupMapStyle(L2, map2, host, { onError = () => {
}, onReady = () => {
}, draw: draw3 = () => {
} } = {}) {
  const container = map2.getContainer();
  container.classList.add("sernova-map-ui");
  const lockControl = L2.control({ position: "topright" });
  lockControl.onAdd = () => {
    const button = L2.DomUtil.create("button", "sernova-map-lock");
    button.type = "button";
    let locked = false;
    const paint2 = () => {
      button.textContent = locked ? "Unlock map" : "Lock map";
      button.setAttribute("aria-pressed", String(locked));
    };
    L2.DomEvent.disableClickPropagation(button);
    L2.DomEvent.disableScrollPropagation(button);
    button.onclick = () => {
      locked = !locked;
      for (const k of ["dragging", "touchZoom", "doubleClickZoom", "boxZoom", "keyboard"]) {
        if (locked) map2[k]?.disable();
        else map2[k]?.enable();
      }
      paint2();
    };
    paint2();
    return button;
  };
  lockControl.addTo(map2);
  const common = { maxZoom: 19, keepBuffer: 1, updateWhenIdle: true, updateWhenZooming: false };
  const layers = {
    street: L2.tileLayer(street, { ...common, attribution: '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap contributors</a>' }),
    hd: L2.tileLayer(hd, { ...common, maxNativeZoom: 19, attribution: hdCredits }),
    satellite: L2.tileLayer(eox, { ...common, maxNativeZoom: 14, attribution: credits })
  };
  const labelsLayer = L2.tileLayer(labels, { ...common, maxNativeZoom: 18, attribution: '&copy; <a href="https://www.esri.com/">Esri</a>' });
  let active2, fallback = false, styleKey = "", hadTile = false;
  let baseChoice = defaults.base;
  for (const [key, tile] of Object.entries(layers)) {
    tile.on("loading", () => {
      if (active2 === key) hadTile = false;
    });
    tile.on("tileload", () => {
      if (active2 === key) {
        hadTile = true;
        if (!fallback) onReady();
      }
    });
    tile.on("load", () => {
      if (active2 !== key || hadTile || container.querySelector(".leaflet-tile-loaded")) return;
      if (key === "hd" && !fallback) {
        fallback = true;
        active2 = "satellite";
        map2.removeLayer(layers.hd);
        layers.satellite.addTo(map2);
        onError("Satellite HD could not load. Showing Satellite basic.");
      } else onError();
    });
  }
  const sync = () => {
    const { rep, visit, color, line, names } = mapAppearance;
    const base = baseChoice;
    if (base !== active2 && !(fallback && base === "hd" && active2 === "satellite")) {
      fallback = false;
      if (active2) map2.removeLayer(layers[active2]);
      active2 = base;
      hadTile = false;
      layers[base].addTo(map2);
      onReady();
    }
    if (active2 === "hd" && !map2.hasLayer(labelsLayer)) labelsLayer.addTo(map2);
    if (active2 !== "hd" && map2.hasLayer(labelsLayer)) map2.removeLayer(labelsLayer);
    for (const b of layersMenu.getContainer().querySelectorAll("button")) b.setAttribute("aria-pressed", String(b.dataset.layer === active2));
    const key = `${rep}|${visit}|${color}|${line}|${names}`;
    if (key !== styleKey) {
      styleKey = key;
      draw3(mapAppearance);
    }
  };
  const layersMenu = L2.control({ position: "topleft" });
  layersMenu.onAdd = () => {
    const el = L2.DomUtil.create("details", "sernova-layer-control");
    el.innerHTML = '<summary aria-label="Base map layers" title="Base map layers"><svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true"><path d="M2 8 12 3l10 5-10 5zM3 12l9 5 9-5M3 16l9 5 9-5" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg></summary><div><button data-layer="street" type="button">Roadmap (street)</button><button data-layer="hd" type="button">Satellite HD</button><button data-layer="satellite" type="button">Satellite basic</button></div>';
    L2.DomEvent.disableClickPropagation(el);
    L2.DomEvent.disableScrollPropagation(el);
    for (const b of el.querySelectorAll("button")) b.onclick = () => {
      fallback = false;
      baseChoice = b.dataset.layer;
      sync();
      el.open = false;
    };
    return el;
  };
  layersMenu.addTo(map2);
  map2.on("click", () => {
    layersMenu.getContainer().open = false;
  });
  const dispose = () => subs3.delete(sync);
  map2.once("unload", dispose);
  subs3.add(sync);
  sync();
}
var viewKey = (id) => `sernova-session-map-${id}`;
function setTrackingViewport(map2, id, pins, lastPoint, fallback = [27.2579, 33.8116]) {
  try {
    const remembered = JSON.parse(sessionStorage.getItem(viewKey(id)));
    if (remembered && remembered.latLng?.length === 2 && Number.isFinite(remembered.zoom)) map2.setView(remembered.latLng, remembered.zoom);
  } catch {
  }
  if (!map2._loaded) {
    if (pins.length >= 2) map2.fitBounds(pins, { padding: [42, 75], maxZoom: 13 });
    else map2.setView(pins[0] || lastPoint || fallback, 13);
  }
  const write = () => {
    try {
      const c = map2.getCenter();
      sessionStorage.setItem(viewKey(id), JSON.stringify({ latLng: [c.lat, c.lng], zoom: map2.getZoom() }));
    } catch {
    }
  };
  map2.on("moveend", write);
}

// shared-visit-tracking.js
var hasGps = (v) => typeof v.lat === "number" && typeof v.lng === "number" && Math.abs(v.lat) <= 90 && Math.abs(v.lng) <= 180;
var when = (v) => v.serverTime?.toMillis?.() || Date.parse(v.deviceTime || "") || 0;
var pointGroups = (visits) => {
  const groups = /* @__PURE__ */ new Map();
  for (const v of visits.filter(hasGps)) {
    const id = `${v.repId}|${v.dayKey || ""}`;
    if (!groups.has(id)) groups.set(id, []);
    groups.get(id).push(v);
  }
  return [...groups.values()].map((list3) => list3.sort((a, b) => when(a) - when(b) || String(a.id).localeCompare(String(b.id))));
};
function visitSequence(rows2, visit) {
  const day = pointGroups(rows2).find((g) => g[0]?.repId === visit.repId && g[0]?.dayKey === visit.dayKey);
  const index = day?.findIndex((v) => v.id === visit.id) ?? -1;
  return index < 0 ? null : index + 1;
}
function namedRepMarker(L2, latLng, name, { shape = "circle", names = true, lifted = false, onClick } = {}) {
  name || (name = "Rep");
  const short = name.split(/\s+/).map((bit) => bit[0]).filter(Boolean).slice(0, 2).join("");
  const icon = L2.divIcon({ className: `tracking-rep-icon tracking-${shape}`, iconSize: [46, 48], iconAnchor: [23, lifted ? 72 : 23], html: `<span class="tracking-rep-initial" data-nt><b>${esc(short || "\u2022")}</b></span>${names ? `<strong class="tracking-rep-label" dir="auto" data-nt>${esc(name)}</strong>` : ""}` });
  const marker = L2.marker(latLng, { icon, title: name, alt: name, zIndexOffset: 900, keyboard: !!onClick, interactive: !!onClick });
  if (onClick) marker.on("click", () => onClick(marker.getElement()));
  return marker;
}
function drawTracking(L2, map2, visits, style, { layer, repName, onVisit } = {}) {
  if (layer) layer.clearLayers();
  else layer = L2.layerGroup().addTo(map2);
  const color = /^#[\da-f]{6}$/i.test(style.color) ? style.color : "#1755af";
  const groups = pointGroups(visits), last2 = /* @__PURE__ */ new Map(), pins = [];
  for (const group of groups) {
    const coordinates = group.map((v) => [v.lat, v.lng]);
    pins.push(...coordinates);
    if (style.line && coordinates.length > 1) {
      L2.polyline(coordinates, { className: "tracking-path-outline", color: "#fff", weight: 8, opacity: 0.88, interactive: false }).addTo(layer);
      L2.polyline(coordinates, { className: "tracking-path", color, weight: 4.5, opacity: 0.94, interactive: false }).addTo(layer);
    }
    const colocated = /* @__PURE__ */ new Map();
    group.forEach((v, i) => {
      const k = coordinates[i].join(",");
      if (!colocated.has(k)) colocated.set(k, []);
      colocated.get(k).push({ v, number: i + 1, coords: coordinates[i] });
      const existing = last2.get(v.repId);
      if (!existing || when(v) >= when(existing.v)) last2.set(v.repId, { v, number: i + 1 });
    });
    colocated.forEach((list3) => list3.forEach(({ v, number, coords }, i) => {
      const px = (i - (list3.length - 1) / 2) * 30;
      const title = `${number}. ${v.doctorName || "Visit"} \xB7 ${fmtTime(v.deviceTime || v.serverTime)}`;
      const where7 = v.locationStatus === "matched" ? "matched" : v.locationStatus === "mismatch" ? "mismatch" : "reference";
      const check = v._risk?.level === "suspect" || v.risk?.level === "suspect";
      const icon = L2.divIcon({ className: `tracking-visit-icon tracking-${style.visit} location-${where7}${check ? " location-risk" : ""}`, iconSize: [30, 30], iconAnchor: [15 - px, 15], html: `<span style="--tracking-color:${color}"><b>${number}</b></span>` });
      const popup = document.createElement("span");
      popup.textContent = `${title}${v.area ? ` \xB7 ${v.area}` : ""}`;
      const marker = L2.marker(coords, { icon, title, alt: title, riseOnHover: true }).addTo(layer).bindTooltip(esc(title));
      if (onVisit) marker.on("click", () => onVisit(v, number, marker.getElement()));
      else marker.bindPopup(popup);
    }));
  }
  for (const [id, { v, number }] of last2) {
    const name = repName?.(id) || v.repName || id;
    namedRepMarker(L2, [v.lat, v.lng], name, { shape: style.rep, names: style.names, lifted: true, onClick: onVisit ? (origin) => onVisit(v, number, origin) : null }).addTo(layer);
  }
  return { layer, pins };
}

// shared-risk.js
var RISK_CHECK = 30;
var RISK_SUSPECT = 60;
var RISK_LABEL = { ok: "OK", check: "Needs review", suspect: "Suspected", unknown: "No location data" };
var num = (v) => typeof v === "number" && isFinite(v) ? v : null;
function mockFlags(geo) {
  const m = geo && geo.mock;
  if (!m) return [];
  const out = [];
  if (m.flag) out.push({ code: "native_mock", label: "The rep's phone reported a mocked location", weight: 100 });
  if (m.mockKey) out.push({ code: "mock_key", label: "Mock location is enabled on the phone", weight: 35 });
  if (m.apps && m.apps.length) out.push({ code: "mock_apps", label: `${t("Location-changer apps installed")}: ${m.apps.slice(0, 3).join(", ")}`, weight: 40 });
  if (m.root) out.push({ code: "root_device", label: "The phone is rooted", weight: 15 });
  return out;
}
function computeRisk(geo, ctx = {}) {
  const fromApp = mockFlags(geo);
  if (!geo || num(geo.accuracy) == null && !fromApp.length) {
    return { score: 0, level: "unknown", flags: [], label: RISK_LABEL.unknown, v: 1 };
  }
  const flags2 = fromApp.slice();
  const add = (code, label, weight) => flags2.push({ code, label, weight });
  const acc = geo.accuracy;
  const hist = (ctx.history || []).filter((h) => h && h.geo && num(h.geo.accuracy) != null);
  if (num(acc) != null && acc <= 0) add("zero_accuracy", t("Impossible accuracy: 0 m"), 40);
  if (acc > 0 && acc % 5 === 0) {
    const same = hist.filter((h) => h.geo.accuracy === acc).length;
    if (same >= 2) add("round_accuracy", `Constant accuracy ${acc} m in ${same + 1} visits`, 15);
  }
  const sameCoord = hist.filter((h) => num(h.geo.lat) != null && Math.abs(h.geo.lat - geo.lat) < 1e-6 && Math.abs(h.geo.lon - geo.lon) < 1e-6).length;
  if (sameCoord >= 1) add("static_coords", sameCoord >= 3 ? `${t("Same coordinates across")} ${sameCoord + 1} ${t("visits")}` : t("Exactly the same coordinates as an earlier visit"), sameCoord >= 3 ? 35 : 25);
  if (ctx.ref && num(ctx.ref.lat) != null) {
    if (haversine(geo.lat, geo.lon, ctx.ref.lat, ctx.ref.lng) < 0.5) add("on_pin", "Location exactly on the clinic point (less than half a metre)", 20);
  }
  const withTime = hist.filter((h) => num(h.atMs) > 0).sort((a, b) => b.atMs - a.atMs);
  const last2 = withTime[0];
  if (last2 && num(geo.saveAt) > 0) {
    const dtH = Math.abs(geo.saveAt - last2.atMs) / 36e5;
    const km = haversine(last2.geo.lat, last2.geo.lon, geo.lat, geo.lon) / 1e3;
    if (dtH > 5e-4 && km > 0.5) {
      const sp = km / dtH;
      if (sp > 400) add("impossible_speed", `${t("Impossible speed:")} ${Math.round(sp)} ${t("km/h between two visits")}`, 40);
      else if (sp > 180) add("high_speed", `${t("Unrealistic speed:")} ${Math.round(sp)} ${t("km/h between two visits")}`, 30);
    }
  }
  if (acc > 0 && acc <= 30 && num(geo.altitude) == null && num(geo.altitudeAccuracy) == null && num(geo.speed) == null) {
    add("no_sensors", "Reading with no altitude and no speed despite its accuracy", 10);
  }
  if (num(geo.ts) > 0 && num(geo.saveAt) > 0 && geo.saveAt - geo.ts > 12e4) add("stale_reading", "Location reading time is more than two minutes older than the save time", 10);
  const score = Math.min(100, flags2.reduce((s, f4) => s + f4.weight, 0));
  const level = score >= RISK_SUSPECT ? "suspect" : score >= RISK_CHECK ? "check" : "ok";
  return { score, level, flags: flags2, label: RISK_LABEL[level], v: 1 };
}
function riskForVisit(v, all = [], ref = null) {
  if (!v || !v.geo) return { score: 0, level: "unknown", flags: [], label: RISK_LABEL.unknown, v: 1 };
  const atMs = num(v.geo.saveAt) || (v.deviceTime ? Date.parse(v.deviceTime) || 0 : 0);
  const history = (all || []).filter((o) => o && o.id !== v.id && o.geo).map((o) => ({
    geo: o.geo,
    atMs: num(o.geo.saveAt) || (o.deviceTime ? Date.parse(o.deviceTime) || 0 : 0)
  }));
  const base = computeRisk({ ...v.geo, saveAt: atMs }, { ref, history });
  if (v.verifiedSource === false) {
    const flags2 = [{ code: "unverified_source", label: "Unverified source: logged from the browser, not the app", weight: 60 }].concat(base.flags || []);
    const score = Math.min(100, flags2.reduce((s, f4) => s + f4.weight, 0));
    const level = score >= RISK_SUSPECT ? "suspect" : "check";
    return { ...base, score, level, flags: flags2, label: RISK_LABEL[level] };
  }
  return base;
}
function visitSource(v) {
  const g = v && v.geo, p = v && v.platform || {};
  if (g && (g.source === "android-native" || g.mock)) {
    const ver = g.mock && g.mock.appVer ? " \xB7 " + g.mock.appVer : "";
    return { app: true, type: "app", label: "Android app" + ver };
  }
  const ty = p.type || "";
  return { app: false, type: ty || "web", label: ty === "ios" ? "iPhone browser" : ty === "android" ? "Android browser" : "Browser" };
}
var MOCK_APP_NAMES = {
  "com.lexa.fakegps": "Lexa Fake GPS",
  "com.lexa.fakegps.pro": "Lexa Fake GPS Pro",
  "com.theappninjas.fake.gps": "Fake GPS Joystick & Routes",
  "com.theappninjas.fake.gps.pro": "Fake GPS Joystick & Routes Pro",
  "ru.gavrikov.mocklocations": "Mock Locations",
  "com.blogspot.newapphorizons.fakegps": "Fake GPS Location",
  "com.incorporateapps.fakegps.fre": "Fake GPS Free",
  "com.fakegps.mock": "Fake GPS",
  "com.android.fakegps": "Fake GPS"
};
function mockAppLabel(raw) {
  const s = String(raw || "").trim();
  if (!s) return "";
  const name = MOCK_APP_NAMES[s.toLowerCase()];
  return name ? `${name} (${s})` : s;
}
function fakeAppOf(v) {
  const m = v && v.geo && v.geo.mock;
  if (!m) return "";
  return mockAppLabel(m.selectedProvider || m.app || "");
}
function mockAppsOf(v) {
  const m = v && v.geo && v.geo.mock;
  if (!m || !Array.isArray(m.apps)) return [];
  return m.apps.filter(Boolean).map((x2) => mockAppLabel(String(x2))).slice(0, 6);
}
function mockDeviceOf(v) {
  const m = v && v.geo && v.geo.mock;
  if (!m) return "";
  const dev = [m.manufacturer, m.model].filter(Boolean).join(" ").trim();
  const os = m.androidVersion ? "Android " + m.androidVersion : "";
  return [dev, os].filter(Boolean).join(" \xB7 ");
}
function fakeProviderOf(v) {
  const m = v && v.geo && v.geo.mock;
  const p = m && m.provider ? String(m.provider) : "";
  return !p || /^(gps|network|passive|fused)$/i.test(p) ? "" : p;
}
function riskWhy(risk, v) {
  const m = v && v.geo && v.geo.mock;
  if (m && m.reason) return String(m.reason);
  const flags2 = risk && risk.flags || [];
  if (!flags2.length) return "";
  return flags2.slice().sort((a, b) => b.weight - a.weight).map((f4) => f4.label).slice(0, 2).join(" \xB7 ");
}
function riskShort(risk) {
  if (!risk || !risk.flags || !risk.flags.length) return risk && risk.level === "unknown" ? "No location data" : "";
  return risk.flags.slice().sort((a, b) => b.weight - a.weight)[0].label;
}

// shared-reportkit.js
var CSS = `
#print-root{display:none;font-family:"Cairo",sans-serif;color:#000;line-height:1.45;box-sizing:border-box}
#print-root *{box-sizing:border-box}
#print-root *{line-height:1.45}
@media print{
  body.printing #app,body.printing #toasts,body.printing #sheet-root,body.printing #modal-root,body.printing .modal,body.printing .modal-backdrop{display:none!important}
  body.printing #print-root{display:block!important}
  body.printing{background:#fff!important}
  body.printing .demo-pill,body.printing #inst-bar,body.printing .no-print{display:none!important}

}
#print-root .pr-head{display:flex;align-items:flex-start;gap:14px;border-bottom:2px solid #0F1B33;padding:0 3px 8px;margin-bottom:12px;overflow:hidden}
#print-root .pr-head img{flex:0 0 auto;max-height:60px;max-width:130px;object-fit:contain}
#print-root .pr-head .pr-id{flex:1 1 auto;min-width:0}
#print-root .pr-head .pr-meta{flex:0 0 auto;max-width:45%;text-align:end;padding-top:3px}
#print-root .pr-head h2,#print-root .pr-head h4,#print-root .pr-head .pr-sub{display:block;clear:none}
#print-root .pr-head h2{margin:0;color:#0F1B33;font-size:16pt;font-weight:800;padding-inline-end:2px}
#print-root .pr-head h4{margin:2px 0;color:#8a6410;font-size:12pt;font-weight:700}
#print-root .pr-sub{color:#444;font-size:9.5pt;white-space:nowrap}
#print-root h3{font-size:11pt;font-weight:800;color:#0F1B33;border-left:4px solid #C9962B;padding-left:8px;margin:14px 0 6px;break-after:avoid;page-break-after:avoid}
#print-root .pr-tbl{width:100%;border-collapse:collapse;font-size:9.5pt;border:1px solid #b9c1cd;table-layout:auto}
#print-root .pr-tbl thead{display:table-header-group}
#print-root .pr-tbl th{background:#e6ebf2;color:#0F1B33;font-weight:800;border:1px solid #b9c1cd;border-bottom:2px solid #0F1B33;padding:6px 8px;text-align:left;vertical-align:middle;white-space:nowrap}
#print-root .pr-tbl td{border:1px solid #cfd5df;padding:5px 8px;text-align:left;vertical-align:middle;overflow-wrap:break-word}
#print-root .pr-tbl td.nw{white-space:nowrap}
#print-root .pr-tbl td.n{text-align:right;white-space:nowrap;font-variant-numeric:tabular-nums}
#print-root .pr-tbl th.n{text-align:right}
#print-root .pr-tbl td.w{min-width:34mm}
#print-root .pr-tbl tr{break-inside:avoid;page-break-inside:avoid}
#print-root .pr-tbl tbody tr:nth-child(even) td{background:#f5f7fa}
#print-root .pr-tbl.pr-wide{font-size:8.3pt}
#print-root .pr-tbl.pr-wide th,#print-root .pr-tbl.pr-wide td{padding:4px 6px}
#print-root bdi{unicode-bidi:isolate}
#print-root .pr-foot{border-top:1px solid #333;color:#333;font-size:8.5pt;margin-top:14px;padding-top:5px;text-align:center}
#print-root .pr-kv td:first-child{width:34%;font-weight:700;background:#f4f4f4}
#print-root .pr-note{font-size:9pt;color:#333;margin:6px 0 0}
`;
var safety = null;
function endPrint() {
  document.body.classList.remove("printing");
  clearTimeout(safety);
}
function ensureRoot() {
  let root = document.getElementById("print-root");
  if (!root) {
    root = document.createElement("div");
    root.id = "print-root";
    document.body.appendChild(root);
  }
  root.setAttribute("dir", "ltr");
  if (!document.getElementById("pr-kit-css")) {
    const s = document.createElement("style");
    s.id = "pr-kit-css";
    s.textContent = CSS;
    document.head.appendChild(s);
  }
  return root;
}
var cell = (c) => esc(String(tExact(c == null ? "" : c)));
var bidi = (s2) => String(s2).replace(/\d{4}-\d{2}-\d{2}/g, (m) => "\u2066" + m + "\u2069");
var NUM = /^[+-]?[\d\u0660-\u0669.,]+\s?%?$/;
function periodLine(from, to) {
  return from === to || !to ? `Period: ${from}` : `Period: from ${from} to ${to}`;
}
function tableHtml(part, widths) {
  const nc4 = part.headers.length;
  const colgroup = widths && widths.length === nc4 ? `<colgroup>${widths.map((w) => `<col style="width:${w}%"></col>`).join("")}</colgroup>` : "";
  const kind = part.headers.map((h, i) => {
    const vals = part.rows.map((r) => String(r[i] == null ? "" : r[i]));
    if (vals.length && vals.every((v) => v === "" || v === "\u2014" || NUM.test(v.trim()))) return "n";
    const mx = Math.max(0, ...vals.map((v) => v.length));
    return mx <= 24 ? "nw" : "w";
  });
  const fmt2 = (c, k) => {
    const v = cell(c);
    return /\d/.test(v) && k !== "w" ? `<bdi>${v}</bdi>` : v;
  };
  const head = `<tr>${part.headers.map((h, i) => `<th${kind[i] === "n" ? ' class="n"' : ""}>${esc(tExact(h))}</th>`).join("")}</tr>`;
  const body = part.rows.length ? part.rows.map((rw) => `<tr>${rw.map((c, i) => `<td class="${kind[i]}">${fmt2(c, kind[i])}</td>`).join("")}</tr>`).join("") : `<tr><td colspan="${nc4}" style="text-align:center;color:#777">No data</td></tr>`;
  const cls = (nc4 >= 9 ? "pr-tbl pr-wide" : "pr-tbl") + (colgroup ? " pr-fixed" : "");
  return `<table class="${cls}">${colgroup}<thead>${head}</thead><tbody>${body}</tbody></table>`;
}
function printReport({ title, sub = "", meta = [], parts = [], brand = {}, note = "", landscape = false, page = "", dir = "", widths = null, lang = "" }) {
  const br = brand && brand.name ? brand : { name: "PharmaTrack", logo: "" };
  const root = ensureRoot();
  const wide = page ? page === "landscape" : landscape || parts.some((p) => p.headers && p.headers.length >= 9);
  let pageCss = document.getElementById("pr-page");
  if (!pageCss) {
    pageCss = document.createElement("style");
    pageCss.id = "pr-page";
    document.head.appendChild(pageCss);
  }
  let css3 = wide ? "@media print{@page{size:A4 landscape;margin:10mm}#print-root{width:277mm!important;margin:0 auto}body.printing #print-root.pr-fit{min-height:190mm;display:flex!important;flex-direction:column}#print-root.pr-fit .pr-foot{margin-top:auto}}" : "@media print{@page{size:A4 portrait;margin:12mm}#print-root{width:186mm!important;margin:0 auto}body.printing #print-root.pr-fit{min-height:273mm;display:flex!important;flex-direction:column}#print-root.pr-fit .pr-foot{margin-top:auto}}";
  const scoped = !!(page || dir || widths);
  if (scoped) css3 += "@media print{#print-root.pr-doc{width:" + (wide ? "275mm" : "184mm") + "!important}body.printing #print-root.pr-doc.pr-fit{min-height:" + (wide ? "186mm" : "269mm") + "}}";
  if (dir === "ltr") css3 += "@media print{#print-root.pr-ltr{direction:ltr}#print-root.pr-ltr .pr-head,#print-root.pr-ltr .pr-id,#print-root.pr-ltr .pr-meta{direction:ltr;text-align:left}#print-root.pr-ltr h3{border-right:0;border-left:4px solid #C9962B;padding-right:0;padding-left:8px;text-align:left}#print-root.pr-ltr .pr-tbl th,#print-root.pr-ltr .pr-tbl td{direction:ltr;text-align:left;unicode-bidi:plaintext}}";
  if (widths) css3 += "@media print{#print-root .pr-tbl.pr-fixed{table-layout:fixed;font-size:8.4pt}#print-root .pr-tbl.pr-fixed th,#print-root .pr-tbl.pr-fixed td{white-space:normal;overflow-wrap:anywhere;padding:4px 5px;vertical-align:top}}";
  pageCss.textContent = css3;
  const issued = (/* @__PURE__ */ new Date()).toLocaleString(lang === "en" ? "en-GB" : dateLoc());
  root.classList.toggle("pr-ltr", dir === "ltr");
  root.classList.toggle("pr-doc", !!(page || dir || widths));
  root.innerHTML = `
    <div class="pr-head">${br.logo ? `<img src="${esc(br.logo)}" alt="">` : ""}
      <div class="pr-id"><h2>${esc(br.name)}</h2><h4>${esc(tExact(title))}</h4></div>
      ${sub || meta.length ? `<div class="pr-meta">${sub ? `<div class="pr-sub">${esc(bidi(sub))}</div>` : ""}${meta.length ? `<div class="pr-sub">${esc(bidi(meta.join(" \xB7 ")))}</div>` : ""}</div>` : ""}
    </div>
    ${parts.map((p) => p.html ? `<h3>${esc(t(p.name))}</h3>${p.html}` : `<h3>${esc(t(p.name))} (${p.rows.length})</h3>${tableHtml(p, widths)}`).join("")}
    ${note ? `<div class="pr-note">${esc(t(note))}</div>` : ""}
    <div class="pr-foot">${esc(br.name)} \u2014 ${esc(lang === "en" ? "Rep tracking" : t("Rep visit tracking system"))} \xB7 ${esc(issued)}</div>`;
  root.classList.remove("pr-fit");
  root.style.width = page || dir || widths ? wide ? "275mm" : "184mm" : wide ? "277mm" : "186mm";
  if (root.scrollHeight <= (wide ? 700 : 1e3)) root.classList.add("pr-fit");
  document.body.classList.add("printing");
  window.onafterprint = endPrint;
  clearTimeout(safety);
  safety = setTimeout(endPrint, 4e3);
  setTimeout(() => {
    try {
      window.print();
    } catch (e) {
    }
  }, 80);
}
function kvPart(name, pairs) {
  return { name, headers: ["Item", "Value"], rows: pairs.filter((p) => p && p[1] !== void 0) };
}
function csvDownload(filename, headers, rows2) {
  const q2 = (v) => {
    const s = String(v == null ? "" : v);
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const csv = "\uFEFF" + [headers, ...rows2].map((r) => r.map(q2).join(",")).join("\r\n");
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
  a.download = filename.replace(/\.xlsx$/i, "") + ".csv";
  document.body.appendChild(a);
  a.click();
  setTimeout(() => {
    URL.revokeObjectURL(a.href);
    a.remove();
  }, 1500);
}
function loadXlsx() {
  return ensureXlsx();
}
async function exportParts({ filename, parts, dir = "" }) {
  const ok = await loadXlsx();
  if (!ok) {
    csvDownload(filename, parts[0].headers.map((h) => tExact(h)), parts[0].rows.map((r) => r.map((c) => tExact(c))));
    return "csv";
  }
  const wb = XLSX.utils.book_new();
  parts.forEach((p) => {
    const ws3 = XLSX.utils.aoa_to_sheet([p.headers.map((h) => tExact(h)), ...p.rows.map((r) => r.map((c) => tExact(c)))]);
    ws3["!cols"] = p.headers.map((h, i) => ({ wch: Math.min(40, Math.max(String(h).length + 4, ...p.rows.slice(0, 60).map((r) => String(r[i] ?? "").length + 2))) }));
    XLSX.utils.book_append_sheet(wb, ws3, tExact(p.name || "\u0648\u0631\u0642\u0629").slice(0, 31));
  });
  wb.Workbook = { Views: [{ RTL: dir === "ltr" ? false : !isEn() }] };
  XLSX.writeFile(wb, filename);
  return "xlsx";
}

// dash-visitdetail.js
var en = (english, arabic) => L(arabic, english);
var ini2 = (s) => (s || "?").trim().split(/\s+/).slice(0, 2).map((w) => w[0]).join("");
function visitDetail(v, onDone) {
  const doc9 = state.doctors.get(v.doctorId), ref = doc9?.refLocation;
  const risk = v._risk || riskForVisit(v, state.visits || [], ref);
  const flagged = risk.level === "suspect" || risk.level === "check";
  const rvNow = v.review && REVIEW_STATUS[v.review.status] ? `<span class="badge-soft ${v.review.status === "approved" ? "b-success" : v.review.status === "rejected" ? "b-danger" : "b-gold"}">${esc(REVIEW_STATUS[v.review.status])}${v.review.byName ? " \xB7 " + esc(v.review.byName) : ""}</span>` : "";
  const riskBanner = flagged ? `<div class="risk-banner${risk.level === "check" ? " warn" : ""}">
        <div class="rb-h"><i class="bi bi-exclamation-triangle-fill"></i> ${risk.level === "suspect" ? 'Visit location flagged for review <span dir="ltr">\xB7 Fake GPS visit</span>' : "Visit location needs review"}<span class="risk-score">Risk score ${risk.score} out of 100</span></div>
        ${mockBox}
        <ul>${(risk.flags || []).map((f4) => `<li>${esc(f4.label)}</li>`).join("")}</ul>
        ${riskWhy(risk, v) && !(risk.flags || []).some((f4) => f4.label === riskWhy(risk, v)) ? `<div class="risk-why">${esc(riskWhy(risk, v))}</div>` : ""}
        <div class="risk-note"><i class="bi bi-info-circle ms-1"></i> These signs are not proof. Check with the rep before deciding.</div>
        ${rvNow ? `<div class="risk-meta">${rvNow}${v.review.at ? `<span>${toDate(v.review.at).toLocaleString(dateLoc())}</span>` : ""}</div>` : ""}
      </div>` : risk.level === "unknown" ? `<div class="risk-banner info"><div class="rb-h"><i class="bi bi-info-circle"></i> No detailed location data for this visit</div><div class="risk-note">This visit predates the location checks. Altitude, speed and GPS fix time are unavailable. The distance from the clinic is shown below.</div></div>` : rvNow ? `<div class="mb-3">${rvNow}</div>` : "";
  const mockFacts = v.geo && v.geo.mock ? v.geo.mock : null;
  const mockDev = mockDeviceOf(v), mockApp = fakeAppOf(v), mockProv = fakeProviderOf(v), mockApps = mockAppsOf(v);
  const mockBox = mockFacts ? `<div class="risk-dev">
      <span><i class="bi bi-shield-exclamation"></i><em>OS mock location flag</em><b>${mockFacts.flag ? "Mocked fix reported" : "No mock flag reported"}</b></span>
      ${mockDev ? `<span><i class="bi bi-phone"></i><em>Device</em><b>${esc(mockDev)}</b></span>` : ""}
      ${mockApp ? `<span><i class="bi bi-app-indicator"></i><em>Selected mock app</em><b>${esc(mockApp)}</b></span>` : ""}
      ${mockProv ? `<span><i class="bi bi-broadcast"></i><em>Provider</em><b>${esc(mockProv)}</b></span>` : ""}
      ${mockApps.length ? `<span><i class="bi bi-collection"></i><em>Known location-changing apps</em><b>${esc(mockApps.join(", "))}</b></span>` : ""}
    </div>` : "";
  const attempts = v.attempts || 1;
  const gpsTxt = en(`${v.accuracy} m (${attempts} ${attempts === 1 ? "attempt" : "attempts"})`, `${v.accuracy} m${attempts} ${attempts >= 3 && attempts <= 10 ? "attempts" : "attempt"})`);
  const limit2 = en(`limit ${v.radius || 150} m`, `limit ${v.radius || 150} m`);
  const rows2 = [
    ["Rep", v.repName],
    ["Rep code", v.repCode || "\u2014"],
    ["Doctor", v.doctorName + (v.specialty ? " (" + v.specialty + ")" : "")],
    ["Area", v.area],
    ["Address", v.address || "\u2014"],
    ["Visit type", (VISIT_TYPE[v.visitType] || VISIT_TYPE.single) + (v.visitType === "double" ? v.withManager ? en(" \xB7 With manager: ", " \xB7 with manager: ") + v.withManager : "" : "")],
    ["Visit status", VISIT_KIND[v.kind] || ""],
    ["Date & time", `${fmtShortDate(v.dayKey)} ${fmtTime(v.deviceTime)}`],
    ["Server time", v.serverTime ? toDate(v.serverTime).toLocaleString(dateLoc()) : "\u2014"],
    ...LOC_STATUS[v.locationStatus]?.label ? [["Location status", LOC_STATUS[v.locationStatus].label]] : [],
    ["Location risk", risk.level === "unknown" ? "No location data" : `${risk.label}${risk.score ? ` \u2014 score ${risk.score} out of 100` : ""}`],
    ["Distance from clinic", `${fmtDist(v.refDistance)} (${limit2})`],
    ["Recorded by", visitSource(v).label + (v.geo && v.geo.mock && v.geo.mock.model ? ` \u2014 ${v.geo.mock.model}` : "")],
    ...v.geo?.mock ? [
      ["OS mock location flag", v.geo.mock.flag ? "Mocked fix reported" : "No mock flag reported"],
      ["Selected mock app", fakeAppOf(v) || "Not reported by Android"],
      ["Known location-changing apps installed", mockAppsOf(v).join(", ") || "None matched"],
      ["Device", [v.geo.mock.manufacturer, v.geo.mock.model, v.geo.mock.androidVersion ? "Android " + v.geo.mock.androidVersion : ""].filter(Boolean).join(" \xB7 ") || "Not reported"]
    ] : [],
    ["GPS accuracy", gpsTxt + (v.lowAccuracy ? en(" \xB7 Low accuracy", " \xB7 weak accuracy") : "")],
    ["Latitude / Longitude", `${v.lat}, ${v.lng}`],
    ["Products", (v.products || []).join(", ") || "\u2014"],
    ["Samples", (v.samples || []).join(", ") || "\u2014"],
    ["Notes", v.notes]
  ];
  modal(
    "Visit details",
    `
    ${riskBanner}
    <div class="kd-visit mb-3">
      <div class="kd-visit-line">
        <span class="kd-tag kd-tag-rep"><i class="bi bi-person-badge"></i>${esc(t("Rep"))}</span>
        <span class="kd-av kd-av-rep" data-nt>${esc(ini2(v.repName))}</span>
        <b class="kd-nm">${esc(v.repName)}</b>
        <span class="kd-when">${esc(fmtShortDate(v.dayKey))} \xB7 ${fmtTime(v.deviceTime)}</span>
      </div>
      <div class="kd-visit-line">
        <span class="kd-tag kd-tag-doc"><i class="bi bi-person-vcard"></i>${esc(t("Doctor"))}</span>
        <span class="kd-av kd-av-doc" data-nt>${esc(ini2(v.doctorName))}</span>
        <b class="kd-nm">${esc(v.doctorName)}</b>
        <span class="kd-sub2">${esc([v.specialty, v.area].filter(Boolean).join(" \xB7 "))}</span>
      </div>
      <div class="kd-visit-foot">
        ${locBadge(v)} <span class="badge-soft b-navy">${esc(VISIT_KIND[v.kind] || "")}</span>
        <span class="badge-soft b-gold">${VISIT_TYPE[v.visitType] || VISIT_TYPE.single}${v.visitType === "double" && v.withManager ? en(" with ", " with ") + esc(v.withManager) : ""}</span>
      </div>
    </div>
    <div class="row g-3"><div class="col-md-6"><table class="table table-sm"><tbody>
      <tr><th>Rep</th><td>${esc(v.repName)}</td></tr><tr><th>Doctor</th><td>${esc(v.doctorName)} ${v.specialty ? "(" + esc(v.specialty) + ")" : ""}</td></tr>
      <tr><th>Area</th><td>${esc(v.area)}</td></tr><tr><th>Visit type</th><td>${VISIT_TYPE[v.visitType] || VISIT_TYPE.single}${v.visitType === "double" ? v.withManager ? en(" \xB7 With manager: ", " \xB7 with manager: ") + esc(v.withManager) : "" : ""}</td></tr><tr><th>Date & time</th><td>${esc(fmtShortDate(v.dayKey))} ${fmtTime(v.deviceTime)}</td></tr>
      <tr><th>Server time</th><td>${v.serverTime ? toDate(v.serverTime).toLocaleString(dateLoc()) : "\u2014"}</td></tr>
      <tr><th>Distance from clinic</th><td>${fmtDist(v.refDistance)} (${limit2})</td></tr><tr><th>GPS accuracy</th><td>${esc(gpsTxt)}${v.lowAccuracy ? ' <span class="badge-soft b-gold">Low accuracy</span>' : ""}</td></tr>
      <tr><th>Products</th><td>${esc((v.products || []).join(", ") || "\u2014")}</td></tr><tr><th>Samples</th><td>${esc((v.samples || []).join(", ") || "\u2014")}</td></tr>
      <tr><th>Notes</th><td>${esc(v.notes)}</td></tr></tbody></table>
      ${mapsLink(v.lat, v.lng) ? `<button type="button" class="btn btn-navy w-100" data-vd-view-map><i class="bi bi-geo-alt" aria-hidden="true"></i> View on Sernova map</button>
      <a class="btn btn-link btn-sm" target="_blank" rel="noopener" href="${esc(mapsLink(v.lat, v.lng))}">Open in Google Maps</a>` : ""}</div>
      <div class="col-md-6"><div id="vd-map" tabindex="-1" aria-label="Recorded visit on the Sernova map" style="height:300px;border-radius:14px"></div></div></div>`,
    {
      size: "modal-xl",
      footer: `${flagged ? `<button class="btn btn-soft" id="vd-confirm"><i class="bi bi-geo-alt ms-1"></i> Confirm location</button>
               <button class="btn btn-gold" id="vd-approve"><i class="bi bi-check2-circle ms-1"></i> Approve visit</button>` : ""}
               <button class="btn btn-soft" id="vd-print"><i class="bi bi-printer ms-1"></i> ${esc(t("Print / PDF"))}</button>
               <button class="btn btn-navy" id="vd-xls"><i class="bi bi-file-earmark-excel ms-1"></i> ${esc(t("Export Excel"))}</button>`,
      onMount: (w) => {
        const doReview = async (st4) => {
          const b = w.querySelector(st4 === "approved" ? "#vd-approve" : "#vd-confirm");
          if (b) {
            b.disabled = true;
            b.innerHTML = '<span class="spinner-border spinner-border-sm"></span>';
          }
          try {
            await reviewVisit(v.id, st4);
            toast2(st4 === "approved" ? "Visit approved" : "Location confirmed", "ok");
            const inst = window.bootstrap?.Modal.getInstance(w);
            if (inst) inst.hide();
            if (onDone) onDone();
          } catch (e) {
            toast2(errText(e), "err");
            if (b) {
              b.disabled = false;
              b.innerHTML = st4 === "approved" ? "Approve visit" : "Confirm location";
            }
          }
        };
        const bc = w.querySelector("#vd-confirm"), ba = w.querySelector("#vd-approve");
        if (bc) bc.onclick = () => doReview("confirmed");
        if (ba) ba.onclick = () => doReview("approved");
        w.querySelector("[data-vd-view-map]")?.addEventListener("click", () => {
          const box = w.querySelector("#vd-map");
          box.scrollIntoView({ block: "nearest" });
          box.focus({ preventScroll: true });
        });
        const part = kvPart("Visit data", rows2);
        w.querySelector("#vd-print").onclick = () => printReport({ title: "Visit details", sub: `${v.doctorName} \xB7 ${fmtShortDate(v.dayKey)} ${fmtTime(v.deviceTime)}`, meta: [L(`Rep: ${v.repName}`, `Rep: ${v.repName}`), v.area || ""], parts: [part], brand: state.branding });
        w.querySelector("#vd-xls").onclick = () => exportOne(v, rows2);
        w.addEventListener("shown.bs.modal", async () => {
          const box = w.querySelector("#vd-map");
          if (!Number.isFinite(v.lat) || !Number.isFinite(v.lng)) {
            box.textContent = "No visit location was recorded.";
            return;
          }
          const ready = await ensureLeaflet();
          if (!box.isConnected || !w.classList.contains("show")) return;
          if (!ready || !window.L) {
            box.textContent = "The map could not load.";
            return;
          }
          const Leaflet2 = window.L;
          const m = Leaflet2.map(box).setView([v.lat, v.lng], 16);
          const col = v.locationStatus === "mismatch" ? "#C62F3E" : v.locationStatus === "reference" ? "#C9A24B" : "#1E8E5A";
          const pts = [[v.lat, v.lng]];
          let mark;
          setupMapStyle(Leaflet2, m, w, { draw: (style) => {
            mark?.remove();
            mark = namedRepMarker(Leaflet2, [v.lat, v.lng], v.repName || state.reps.get(v.repId)?.name || "Rep", { shape: style.rep, names: style.names }).addTo(m);
          } });
          Leaflet2.circle([v.lat, v.lng], { radius: Number.isFinite(v.accuracy) ? v.accuracy : 0, color: col, weight: 1, fillOpacity: 0.08 }).addTo(m);
          if (ref && v.locationStatus !== "reference") {
            pts.push([ref.lat, ref.lng]);
            Leaflet2.circleMarker([ref.lat, ref.lng], { radius: 9, color: "#fff", weight: 2, fillColor: "#C9A24B", fillOpacity: 1 }).addTo(m).bindPopup("Clinic reference location");
            Leaflet2.circle([ref.lat, ref.lng], { radius: v.radius || 150, color: "#C9A24B", dashArray: "5", fillOpacity: 0.05 }).addTo(m);
            Leaflet2.polyline(pts, { color: "#888", dashArray: "4" }).addTo(m);
          }
          if (pts.length > 1) m.fitBounds(pts, { padding: [40, 40] });
          m.invalidateSize();
          w.addEventListener("hidden.bs.modal", () => m.remove(), { once: true });
        });
      }
    }
  );
}
function exportOne(v, rows2) {
  return exportParts({ filename: `visit-${v.doctorName}-${v.dayKey}.xlsx`, parts: [{ name: "Visit", headers: ["Item", "Value"], rows: rows2 }] });
}

// dash-kpidetail.js
var ICONS = {
  reps: "bi-people",
  activeReps: "bi-person-check",
  doctors: "bi-person-vcard",
  planned: "bi-calendar-check",
  executed: "bi-check2-circle",
  overdue: "bi-alarm",
  rate: "bi-speedometer2",
  mismatch: "bi-geo-alt"
};
var TITLES2 = {
  reps: "Total reps",
  activeReps: "Active reps",
  doctors: "Total registered doctors",
  planned: "Planned visits",
  executed: "Completed visits",
  overdue: "Late visits",
  rate: "Plan completion rate",
  mismatch: "Location-mismatch visits"
};
var chip = (st4) => LOC_STATUS[st4]?.label ? `<span class="badge-soft b-${LOC_STATUS[st4].cls || "secondary"}">${esc(t(LOC_STATUS[st4].label))}</span>` : "";
var ini3 = (s) => (s || "?").trim().split(/\s+/).slice(0, 2).map((w) => w[0]).join("");
var emptyRow = (msg) => `<div class="empty"><i class="bi bi-inbox"></i>${esc(t(msg))}</div>`;
var REP_HUES = [212, 38, 152, 286, 8, 180, 330, 86];
function repColor(id) {
  let h = 0;
  const k = String(id || "?");
  for (let i = 0; i < k.length; i++) h = h * 31 + k.charCodeAt(i) >>> 0;
  return REP_HUES[h % REP_HUES.length];
}
function visitRow(v) {
  const kind = VISIT_KIND[v.kind] || "";
  const gps = v.accuracy != null ? `${v.accuracy} m` : "";
  return `<div class="kd-visit" style="--rc:${repColor(v.repId || v.repName)}">
    <div class="kd-visit-line">
      <span class="kd-tag kd-tag-rep"><i class="bi bi-person-badge"></i>${esc(t("Rep"))}</span>
      <span class="kd-av kd-av-rep" data-nt>${esc(ini3(v.repName))}</span>
      <b class="kd-nm">${esc(v.repName)}</b>
      <span class="kd-when">${esc(fmtShortDate(v.dayKey))} \xB7 ${fmtTime(v.deviceTime)}</span>
    </div>
    <div class="kd-visit-line">
      <span class="kd-tag kd-tag-doc"><i class="bi bi-person-vcard"></i>${esc(t("Doctor"))}</span>
      <span class="kd-av kd-av-doc" data-nt>${esc(ini3(v.doctorName))}</span>
      <b class="kd-nm">${esc(v.doctorName)}</b>
      <span class="kd-sub2">${esc([v.specialty, v.area].filter(Boolean).join(" \xB7 "))}</span>
    </div>
    <div class="kd-visit-foot">
      <span class="badge-soft b-navy">${esc(t(kind))}</span>
      ${chip(v.locationStatus)}
      ${v.lowAccuracy ? `<span class="badge-soft b-gold">${esc(t("Low accuracy"))}</span>` : ""}
    </div>
    <div class="kd-visit-meta">
      ${gps ? `<span class="kd-mini"><i class="bi bi-crosshair"></i> ${esc(t("GPS accuracy"))}: ${gps}</span>` : ""}
      ${v.refDistance != null ? `<span class="kd-mini"><i class="bi bi-geo"></i> ${esc(t("Distance"))}: ${fmtDist(v.refDistance)}</span>` : ""}
      <button class="btn btn-soft btn-sm ms-auto" data-vid="${v.id}">${esc(t("Visit details"))}</button>
    </div>
  </div>`;
}
function personRow({ name, sub, val: val3, icon = "bi-person", color = "navy", tag = "" }) {
  return `<div class="kd-row">
    <div class="kd-ic kd-${color}"><i class="bi ${icon}"></i></div>
    <div class="kd-main">
      ${tag ? `<span class="kd-tag kd-tag-${color}">${esc(t(tag))}</span>` : ""}
      <b>${esc(name)}</b>${sub ? `<div class="kd-sub">${sub}</div>` : ""}
    </div>
    ${val3 ? `<div class="kd-val">${val3}</div>` : ""}
  </div>`;
}
function openKpi(kind, ctx) {
  const { S: S7, f: f4, reps } = ctx;
  const inPeriod = `${esc(fmtShortDate(f4.from))} \u2014 ${esc(fmtShortDate(f4.to))}`;
  const scope = [f4.rep ? state.reps.get(f4.rep)?.name || f4.rep : t("All reps"), f4.area ? f4.area : t("All areas")].join(" \xB7 ");
  const doneSet = /* @__PURE__ */ new Set();
  S7.visits.forEach((v) => {
    if (v.planDate) doneSet.add(v.repId + "|" + v.planDate + "|" + v.doctorId);
  });
  let value = 0, html = "", sub = "", headers = [], rows2 = [];
  if (kind === "reps" || kind === "activeReps") {
    const list3 = reps.filter((r) => !f4.rep || r.id === f4.rep).map((r) => {
      const vs = S7.visits.filter((v) => v.repId === r.id);
      const last2 = vs.slice().sort((a, b) => (b.deviceTime || "").localeCompare(a.deviceTime || ""))[0];
      return { r, n: vs.length, last: last2 };
    }).filter((x2) => kind === "activeReps" ? x2.n > 0 : true).sort((a, b) => b.n - a.n);
    value = kind === "activeReps" ? S7.activeReps : list3.length;
    sub = kind === "activeReps" ? "Reps with at least one visit in this period" : "Reps registered in the system";
    headers = ["Rep", "Area", "Status", "Visits count", "Last visit"];
    rows2 = list3.map((x2) => [x2.r.name, x2.r.area || "\u2014", x2.r.status === "active" ? "Active" : "Suspended", x2.n, x2.last ? x2.last.dayKey : "\u2014"]);
    html = list3.length ? list3.map((x2) => personRow({
      name: x2.r.name,
      icon: "bi-person-badge",
      color: "navy",
      tag: "Rep",
      sub: `${esc(x2.r.area || "\u2014")} \xB7 ${esc(x2.r.status === "active" ? t("Active") : t("Suspended"))}${x2.last ? ` \xB7 ${esc(t("Last visit"))}: ${esc(fmtShortDate(x2.last.dayKey))}` : ""}`,
      val: `<b>${x2.n}</b><span>${esc(t("Visit"))}</span>`
    })).join("") : emptyRow("No data in this period");
  } else if (kind === "doctors") {
    const docs = [...state.doctors.values()].filter((d) => repOk(f4, d) && (!f4.area || d.area === f4.area)).sort((a, b) => (a.name || "").localeCompare(b.name || "", "ar"));
    value = docs.length;
    sub = "doctor matching the filter";
    headers = ["Doctor", "Specialty", "Area", "Rep", "Visits count"];
    rows2 = docs.map((d) => [d.name, d.specialty || "\u2014", d.area || "\u2014", state.reps.get(d.repId)?.name || "Unassigned", S7.visits.filter((v) => v.doctorId === d.id).length]);
    html = docs.length ? docs.map((d) => personRow({
      name: d.name,
      icon: "bi-person-vcard",
      color: "gold",
      tag: "Doctor",
      sub: `${esc(d.area || "\u2014")}${d.specialty ? ` \xB7 ${esc(d.specialty)}` : ""}${d.repId ? ` \xB7 ${esc(t("Rep"))}: ${esc(state.reps.get(d.repId)?.name || "")}` : ""}`,
      val: `<b>${S7.visits.filter((v) => v.doctorId === d.id).length}</b><span>${esc(t("Visit"))}</span>`
    })).join("") : emptyRow("No doctors");
  } else if (kind === "planned") {
    const items = S7.items.slice().sort((a, b) => (a.dayKey || "").localeCompare(b.dayKey || ""));
    value = S7.planned;
    sub = "Plan item inside the period (approved or submitted plans)";
    headers = ["Date", "Rep", "Doctor", "Area", "Status"];
    rows2 = items.map((it) => {
      const ok = doneSet.has(`${it.repId}|${it.dayKey}|${it.doctorId}`);
      const late = !ok && it.dayKey < ctx.t;
      return [it.dayKey, it.repName || "", it.doctorName, it.area || "", ok ? "Done" : late ? "Late" : "Upcoming"];
    });
    html = items.length ? items.map((it) => {
      const ok = doneSet.has(`${it.repId}|${it.dayKey}|${it.doctorId}`);
      const late = !ok && it.dayKey < ctx.t;
      return `<div class="kd-visit">
        <div class="kd-visit-line">
          <span class="kd-tag kd-tag-rep"><i class="bi bi-person-badge"></i>${esc(t("Rep"))}</span>
          <span class="kd-av kd-av-rep" data-nt>${esc(ini3(it.repName))}</span><b class="kd-nm">${esc(it.repName || "\u2014")}</b>
          <span class="kd-when">${esc(fmtShortDate(it.dayKey))}</span>
        </div>
        <div class="kd-visit-line">
          <span class="kd-tag kd-tag-doc"><i class="bi bi-person-vcard"></i>${esc(t("Doctor"))}</span>
          <span class="kd-av kd-av-doc" data-nt>${esc(ini3(it.doctorName))}</span><b class="kd-nm">${esc(it.doctorName)}</b>
          <span class="kd-sub2">${esc(it.area || "")}</span>
        </div>
        <div class="kd-visit-foot"><span class="badge-soft b-${ok ? "success" : late ? "danger" : "secondary"}">${esc(t(ok ? "Done" : late ? "Late" : "Upcoming"))}</span></div>
      </div>`;
    }).join("") : emptyRow("No planned visits in this period");
  } else if (kind === "executed") {
    const vs = S7.visits.slice().sort((a, b) => (b.deviceTime || "").localeCompare(a.deviceTime || ""));
    value = S7.visits.length;
    const fromPlan = S7.visits.filter((v) => v.planDate).length;
    sub = S7.due ? `${S7.visits.length} visits recorded in the period \xB7 of them ${fromPlan} of ${S7.due} due plan items \xB7 unplanned visits count here as completed visits` : `${S7.visits.length} visits recorded in the period \xB7 no plan items are due in this period (the plan rate is calculated from plans only)`;
    headers = ["Date", "Time", "Rep", "Doctor", "Area", "Visit type", "Location status", "GPS accuracy (m)", "Distance (m)"];
    rows2 = vs.map((v) => [v.dayKey, fmtTime(v.deviceTime), v.repName, v.doctorName, v.area || "", VISIT_KIND[v.kind] || "", LOC_STATUS[v.locationStatus]?.label || "", v.accuracy ?? "", v.refDistance != null ? Math.round(v.refDistance) : ""]);
    html = vs.length ? vs.map(visitRow).join("") : emptyRow("No executed visits in this period");
  } else if (kind === "overdue") {
    const items = S7.overdue.slice().sort((a, b) => (a.dayKey || "").localeCompare(b.dayKey || ""));
    value = items.length;
    sub = "plan item whose day passed with no visit recorded";
    headers = ["Plan date", "Rep", "Doctor", "Area", "Days late"];
    rows2 = items.map((it) => [it.dayKey, it.repName || "", it.doctorName, it.area || "", Math.round((new Date(ctx.t) - new Date(it.dayKey)) / 864e5)]);
    html = items.length ? items.map((it) => `<div class="kd-visit">
        <div class="kd-visit-line"><span class="kd-tag kd-tag-rep"><i class="bi bi-person-badge"></i>${esc(t("Rep"))}</span>
          <span class="kd-av kd-av-rep" data-nt>${esc(ini3(it.repName))}</span><b class="kd-nm">${esc(it.repName || "\u2014")}</b>
          <span class="kd-when">${esc(fmtShortDate(it.dayKey))}</span></div>
        <div class="kd-visit-line"><span class="kd-tag kd-tag-doc"><i class="bi bi-person-vcard"></i>${esc(t("Doctor"))}</span>
          <span class="kd-av kd-av-doc" data-nt>${esc(ini3(it.doctorName))}</span><b class="kd-nm">${esc(it.doctorName)}</b>
          <span class="kd-sub2">${esc(it.area || "")}</span></div>
        <div class="kd-visit-foot"><span class="badge-soft b-danger">${esc(t("Late"))}</span></div></div>`).join("") : emptyRow("No late visits");
  } else if (kind === "rate") {
    value = S7.rate + "%";
    sub = S7.due ? `${S7.executed} plan items done out of ${S7.due} due \u2014 the rate is calculated from plan items only, not from unplanned visits` : 'No plan items are due in this period, so the rate shows 0% \u2014 recorded visits appear in the "Completed visits" card';
    headers = ["Rep", "Planned", "Due", "Done", "Rate %"];
    const per = reps.filter((r) => !f4.rep || r.id === f4.rep).map((r) => {
      const planned = S7.items.filter((i) => i.repId === r.id);
      const due = planned.filter((i) => i.dayKey <= ctx.t);
      const ex = due.filter((i) => doneSet.has(`${i.repId}|${i.dayKey}|${i.doctorId}`)).length;
      return { r, planned: planned.length, due: due.length, ex, pct: due.length ? Math.round(ex / due.length * 100) : 0 };
    }).sort((a, b) => b.pct - a.pct);
    rows2 = per.map((x2) => [x2.r.name, x2.planned, x2.due, x2.ex, x2.pct + "%"]);
    html = per.length ? per.map((x2) => `<div class="kd-row">
        <div class="kd-ic kd-gold"><i class="bi bi-speedometer2"></i></div>
        <div class="kd-main"><span class="kd-tag kd-tag-gold">${esc(t("Rep"))}</span><b>${esc(x2.r.name)}</b>
          <div class="kd-sub">${x2.ex} / ${x2.due} ${esc(t("executed of due"))} \xB7 ${esc(t("Planned"))}: ${x2.planned}</div>
          <div class="kd-prog"><i style="width:${x2.pct}%"></i></div></div>
        <div class="kd-val"><b>${x2.pct}%</b></div>
      </div>`).join("") : emptyRow("No plans in this period");
  } else if (kind === "mismatch") {
    const vs = S7.visits.filter((v) => v.locationStatus === "mismatch").sort((a, b) => (b.deviceTime || "").localeCompare(a.deviceTime || ""));
    value = vs.length;
    sub = "visit recorded far from the clinic location";
    headers = ["Date", "Time", "Rep", "Doctor", "Area", "Distance (m)", "GPS accuracy (m)"];
    rows2 = vs.map((v) => [v.dayKey, fmtTime(v.deviceTime), v.repName, v.doctorName, v.area || "", v.refDistance != null ? Math.round(v.refDistance) : "", v.accuracy ?? ""]);
    html = vs.length ? vs.map(visitRow).join("") : emptyRow("No mismatched visits");
  }
  const title = t(TITLES2[kind]);
  const head = `<div class="pm-head">
      <div class="pm-av kd-av"><i class="bi ${ICONS[kind]}"></i></div>
      <div class="pm-id">${kind === "executed" || kind === "mismatch" ? "" : `<div class="pm-name"><b>${esc(title)}</b></div>`}
        ${kind === "executed" || !sub ? "" : `<div class="pm-sub">${esc(sub)}</div>`}</div>
      <div class="pm-cnt"><b>${esc(String(value))}</b><span>${esc(t(kind === "rate" ? "Percent" : "Total"))}</span></div>
    </div>`;
  const bar = `<div class="kd-bar no-print">
      <button class="btn btn-soft btn-sm" id="kd-print"><i class="bi bi-printer me-1"></i>${esc(t("Print / PDF"))}</button>
      <button class="btn btn-navy btn-sm" id="kd-xls"><i class="bi bi-file-earmark-excel me-1"></i>${esc(t("Export Excel"))}</button>
    </div>`;
  const api = modal(esc(title), head + bar + `<div class="pm-list">${html}</div>`, {
    size: "modal-lg",
    onMount: (wrap) => {
      wrap.querySelectorAll("[data-vid]").forEach((b) => {
        b.onclick = () => {
          const v = state.visits.find((x2) => x2.id === b.dataset.vid);
          if (v) {
            api.close();
            setTimeout(() => visitDetail(v), 250);
          }
        };
      });
      const part = { name: TITLES2[kind], headers, rows: rows2 };
      wrap.querySelector("#kd-print").onclick = () => printReport({ title: TITLES2[kind], sub: kind === "executed" ? "" : sub, meta: [periodLine(f4.from, f4.to), [f4.rep ? state.reps.get(f4.rep)?.name || f4.rep : "", f4.area || ""].filter(Boolean).join(" \xB7 ")].filter(Boolean), parts: [part], brand: state.branding });
      wrap.querySelector("#kd-xls").onclick = () => exportParts({ filename: `${TITLES2[kind]}-${f4.from}.xlsx`, parts: [part] });
    }
  });
}

// dash-page-overview.js
var f = newFilters("today");
var rangeKey = "";
var rangeVisits = null;
var rangePlans = null;
var rangeBusy = false;
var rangeErr = false;
var needDays = () => {
  const v = parseInt(localStorage.getItem("pt-need-days") || "14", 10);
  return v >= 1 && v <= 60 ? v : 14;
};
var dayDiff = (a, b) => Math.round((Date.UTC(+a.slice(0, 4), +a.slice(5, 7) - 1, +a.slice(8, 10)) - Date.UTC(+b.slice(0, 4), +b.slice(5, 7) - 1, +b.slice(8, 10))) / 864e5);
var ini4 = (n) => (n || "?").trim().split(/\s+/).slice(0, 2).map((w) => w[0]).join("");
var dayWord = (n) => isEn() ? n === 1 ? "1 day ago" : `${n} days ago` : n === 1 ? "1 day ago" : n === 2 ? "2 days ago" : n <= 10 ? `${n} days ago` : `${n} days ago`;
function drawNeed(host, t2, visitsSrc) {
  const N = needDays(), last2 = /* @__PURE__ */ new Map();
  (visitsSrc || state.visits).forEach((v) => {
    if (v.doctorId && (!last2.has(v.doctorId) || v.dayKey > last2.get(v.doctorId))) last2.set(v.doctorId, v.dayKey);
  });
  const list3 = [...state.doctors.values()].filter((d) => repOk(f, d) && (!f.area || d.area === f.area)).map((d) => {
    const lv = last2.get(d.id) || "", days = lv ? dayDiff(t2, lv) : null;
    return { d, lv, days };
  }).filter((x2) => x2.days === null || x2.days > N).sort((a, b) => (b.days === null ? 1e6 : b.days) - (a.days === null ? 1e6 : a.days));
  host.querySelector("#nd-cnt").textContent = list3.length;
  const box = host.querySelector("#nd-list");
  box.innerHTML = list3.length ? list3.map((x2) => {
    const rep = state.reps.get(x2.d.repId), nm = rep ? rep.name : "Unassigned";
    const sev = x2.days === null || x2.days >= N * 2 ? "bad" : "warn";
    const sub = [x2.d.specialty, x2.d.area].filter(Boolean).join(" \xB7 ");
    return `<div class="ow-row ow-${sev}"><span class="ow-av" data-nt>${esc(ini4(x2.d.name))}</span>
      <div class="ow-main"><b>${esc(x2.d.name)}</b><small>${esc(sub)}</small></div>
      <div class="ow-rep"><i class="bi bi-person-badge"></i>${esc(nm)}</div>
      <div class="ow-end"><span class="ow-pill ow-p-${sev}">${x2.days === null ? "Never visited" : dayWord(x2.days)}</span><small>${x2.lv ? esc(fmtShortDate(x2.lv)) : "No visit recorded"}</small></div></div>`;
  }).join("") : `<div class="empty"><i class="bi bi-check2-circle"></i>${isEn() ? `All doctors were visited in the last ${N} days` : `All doctors were visited in the last ${N} days`}</div>`;
}
function drawToday(host, t2, visitsSrc) {
  const rows2 = (visitsSrc || state.visits).filter((v) => v.dayKey >= f.from && v.dayKey <= f.to && repOk(f, v) && (!f.area || v.area === f.area)).sort((a, b) => (b.deviceTime || "").localeCompare(a.deviceTime || ""));
  host.querySelector("#ac-cnt").textContent = rows2.length;
  const box = host.querySelector("#ac-list");
  box.innerHTML = rows2.length ? rows2.map((v) => {
    const ls = LOC_STATUS[v.locationStatus] || LOC_STATUS.pending;
    const sev = v.locationStatus === "matched" ? "on" : v.locationStatus === "mismatch" ? "bad" : "none";
    const kind = VISIT_KIND[v.kind] || VISIT_KIND.planned;
    const kc = v.kind === "unplanned" ? "warn" : v.kind === "late" ? "bad" : "mute";
    const lc = ls.cls === "success" ? "ok" : ls.cls === "danger" ? "bad" : ls.cls === "gold" ? "warn" : "mute";
    return `<div class="ow-row ow-${sev}"><span class="ow-av ow-av-rep" data-nt>${esc(ini4(v.repName))}</span>
      <div class="ow-main"><b><span class="kd-tag kd-tag-doc kd-tag-xs"><i class="bi bi-person-vcard"></i>${esc(t("Doctor"))}</span>${esc(v.doctorName || "\u2014")}</b><small><span class="kd-tag kd-tag-rep kd-tag-xs"><i class="bi bi-person-badge"></i>${esc(t("Rep"))}</span>${esc(v.repName || "")} \xB7 ${esc(v.area || "")}</small></div>
      <div class="ow-time"><i class="bi bi-clock"></i>${esc(fmtTime(v.deviceTime))}</div>
      <div class="ow-chips"><span class="ow-pill ow-p-${kc} sm">${esc(kind)}</span>${ls.label ? `<span class="ow-pill ow-p-${lc} sm">${esc(ls.label)}</span>` : ""}</div></div>`;
  }).join("") : `<div class="empty"><i class="bi bi-calendar-check"></i>No visits recorded today</div>`;
}
var dash_page_overview_default = {
  title: "Overview",
  render(host) {
    const self = this;
    if (!isReady("reps", "doctors", "plans", "visits")) {
      host.innerHTML = skeleton(8);
      return;
    }
    const rk = f.from + "|" + f.to;
    if (f.from < state.cacheFrom && rangeKey !== rk) {
      host.innerHTML = pageHead("Performance summary", "") + `<div class="card-x"><div class="text-secondary">Loading history for ${esc(f.from)} to ${esc(f.to)}\u2026</div></div>`;
      if (!rangeBusy) {
        rangeBusy = true;
        Promise.all([visitsRange(f.from, f.to), plansRange(f.from, f.to)]).then(([vs, ps]) => {
          rangeVisits = vs || [];
          rangePlans = ps || [];
          rangeKey = rk;
          rangeErr = false;
        }).catch(() => {
          rangeErr = true;
          rangeKey = rk;
        }).then(() => {
          rangeBusy = false;
          try {
            self.render(host);
          } catch (e) {
          }
        });
      }
      return;
    }
    const visitsSrc = rangeKey === rk && rangeVisits ? rangeVisits : state.visits;
    const plansSrc = rangeKey === rk && rangePlans ? rangePlans : state.plans;
    const t2 = today(), single = f.from === f.to;
    const lbl = single && f.from === t2 ? "Today" : "In period";
    const ttl = single && f.from === t2 ? "Today" : "Period";
    const S7 = summarize(plansSrc, visitsSrc, f.from, f.to, t2, f);
    const reps = repsList();
    host.innerHTML = pageHead("Performance summary", "Overview of reps and visits \xB7 " + (single && f.from === t2 ? "Today" : "In selected period"), `<div class="d-flex gap-2 no-print"><button class="btn btn-soft px-3" id="ov-print"><i class="bi bi-printer me-1"></i> Print report</button><button class="btn btn-navy px-3" id="ov-xls"><i class="bi bi-file-earmark-excel me-1"></i> Export Excel</button></div>`) + filterBar({ reps, areas: areasList(), f }) + `
      <div class="row g-3 mb-3">
        ${kpi("bi-people", reps.filter((r) => !f.rep || r.id === f.rep).length, "Total reps", "", "reps")}
        ${kpi("bi-person-check", S7.activeReps, `Active reps \xB7 ${lbl}`, "ok", "activeReps")}
        ${kpi("bi-person-vcard", [...state.doctors.values()].filter((d) => repOk(f, d) && (!f.area || d.area === f.area)).length, "Total registered doctors", "", "doctors")}
        ${kpi("bi-calendar-check", S7.planned, `Planned visits \xB7 ${lbl}`, "", "planned")}
        ${kpi("bi-file-earmark-text", S7.drafts, "Draft plan items", "gd", "planned")}
        ${kpi("bi-check2-circle", S7.visitsCount, `Completed visits \xB7 ${lbl}`, "ok", "executed")}
        ${kpi("bi-alarm", S7.overdue.length, "Late visits", "bad", "overdue")}
        ${kpi("bi-speedometer2", S7.rate + "%", "Plan completion rate", "gd", "rate")}
        ${kpi("bi-geo-alt", S7.mismatch, "Location-mismatch visits", "bad", "mismatch")}
      </div>
      <div class="row g-3">
        <div class="col-lg-7"><div class="card-x"><h6>Daily visit completion rate</h6><div class="chartbox"><canvas id="c1"></canvas></div></div></div>
        <div class="col-lg-5"><div class="card-x"><h6>Visits by area</h6><div class="chartbox"><canvas id="c3"></canvas></div></div></div>
        <div class="col-lg-6"><div class="card-x ow"><div class="ow-h"><h6>Doctors needing a visit <span class="badge-soft b-gold" id="nd-cnt">0</span></h6>
          <div class="ow-ctl"><span>No visit for more than</span><input type="number" id="nd-n" min="1" max="60" value="${needDays()}" class="form-control"><span>days</span>
            <button type="button" class="ow-chip" data-d="7">7</button><button type="button" class="ow-chip" data-d="14">14</button><button type="button" class="ow-chip" data-d="30">30</button></div></div>
          <div id="nd-list" class="ow-list"></div></div></div>
        <div class="col-lg-6"><div class="card-x ow"><div class="ow-h"><h6>${ttl} visits for reps <span class="badge-soft b-gold" id="ac-cnt">0</span></h6><div class="ow-sum"><span class="ow-sort"><i class="bi bi-sort-down"></i>Newest first</span></div></div>
          <div id="ac-list" class="ow-list"></div></div></div>
      </div>`;
    bindFilters(host, f, () => this.render(host), t2, weekStartOf);
    host.querySelectorAll("[data-kpi]").forEach((el) => {
      el.onclick = () => openKpi(el.dataset.kpi, { S: S7, f, reps, t: t2 });
      el.onkeydown = (e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          openKpi(el.dataset.kpi, { S: S7, f, reps, t: t2 });
        }
      };
    });
    let days = single ? dateRange(addDays(f.to, -13), f.to) : dateRange(f.from, f.to);
    if (days.length > 62) days = days.slice(-62);
    const ds = dailySeries(plansSrc, visitsSrc, days, t2, f);
    const lab = days.map(fmtShortDate);
    chart("c1", {
      type: "line",
      data: { labels: lab, datasets: [
        { label: t("Completion %"), data: ds.map((x2) => x2.rate), borderColor: COLORS.gold, backgroundColor: "rgba(201,162,75,.18)", fill: true, tension: 0.35, yAxisID: "y" },
        { label: t("Done"), data: ds.map((x2) => x2.executed), type: "bar", backgroundColor: COLORS.navy2, yAxisID: "y1" },
        { label: t("Planned"), data: ds.map((x2) => x2.planned), type: "bar", backgroundColor: COLORS.gold2, yAxisID: "y1" }
      ] },
      options: { scales: { y: { min: 0, max: 100, position: "right" }, y1: { position: "left", grid: { display: false }, beginAtZero: true } } }
    });
    const R = byRep(reps, plansSrc, visitsSrc, f.from, f.to, t2, f);
    const A = byArea(S7.visits);
    chart("c3", { type: "bar", data: { labels: A.map((x2) => x2[0]), datasets: [{ label: "Visits count", data: A.map((x2) => x2[1]), backgroundColor: COLORS.gold }] } });
    const wk = weekStartOf(t2), mo = t2.slice(0, 8) + "01";
    const W = reps.filter((r) => !f.rep || r.id === f.rep).map((r) => ({ n: r.name, w: state.visits.filter((v) => repMatches(r, v) && v.dayKey >= wk).length, m: state.visits.filter((v) => repMatches(r, v) && v.dayKey >= mo).length }));
    drawNeed(host, t2, visitsSrc);
    drawToday(host, t2, visitsSrc);
    const ndIn = host.querySelector("#nd-n");
    const setN = (n) => {
      n = Math.max(1, Math.min(60, parseInt(n, 10) || 14));
      localStorage.setItem("pt-need-days", String(n));
      ndIn.value = n;
      drawNeed(host, t2);
    };
    ndIn.onchange = () => setN(ndIn.value);
    ndIn.oninput = () => {
      if (ndIn.value) setN(ndIn.value);
    };
    host.querySelectorAll(".ow-chip").forEach((b) => b.onclick = () => setN(b.dataset.d));
    const parts = () => [
      { name: "Card summary", headers: ["Item", "Value"], rows: [
        ["Total reps", reps.filter((r) => !f.rep || r.id === f.rep).length],
        ["Active reps", S7.activeReps],
        ["Total registered doctors", [...state.doctors.values()].filter((d) => (!f.rep || d.repId === f.rep) && (!f.area || d.area === f.area)).length],
        ["Planned visits", S7.planned],
        ["Draft plan items", S7.drafts],
        ["Completed visits", S7.visitsCount],
        ["of them from plan items", S7.plannedDone],
        ["Due items", S7.due],
        ["Late visits", S7.overdue.length],
        ["Plan completion rate", S7.rate + "%"],
        ["Location-mismatch visits", S7.mismatch]
      ] },
      { name: "Daily performance", headers: ["Today", "Planned", "Done", "Completion %", "Total visits"], rows: ds.map((x2) => [x2.day, x2.planned, x2.executed, x2.rate, x2.visits]) },
      { name: "Rep performance", headers: ["Rep", "Planned", "Due", "Done", "Completion %", "Total visits", "Late", "Mismatch"], rows: R.map((x2) => [x2.rep.name, x2.planned, x2.due, x2.executed, x2.rate, x2.visits, x2.overdue, x2.mismatch]) },
      { name: "Visits by area", headers: ["Area", "Visits count"], rows: A.map((a) => [a[0], a[1]]) }
    ];
    const meta = [periodLine(f.from, f.to), f.rep ? state.reps.get(f.rep)?.name || f.rep : "", f.area || ""].filter(Boolean);
    host.querySelector("#ov-print").onclick = () => {
      if (denyAct("overview", "print")) return;
      printReport({ title: "Performance summary", sub: L("Overview of reps and visits", "Overview of reps and visits"), meta, parts: parts(), brand: state.branding });
    };
    host.querySelector("#ov-xls").onclick = () => {
      if (denyAct("overview", "export")) return;
      exportParts({ filename: `${L("performance-summary", "performance-summary")}-${f.from}.xlsx`, parts: parts() });
    };
  },
  destroy: destroyCharts
};

// dash-page-reps.js
var dash_page_reps_default = {
  title: "Reps",
  render(host) {
    if (!isReady("reps", "plans", "visits")) {
      host.innerHTML = skeleton(4);
      return;
    }
    if (state.reps.size === 0) {
      const canAdd = state.me?.role === "manager";
      host.innerHTML = pageHead("Reps", "No reps yet", canAdd ? `<button class="btn btn-gold px-3" id="r-add0"><i class="bi bi-person-plus ms-1"></i> Add the first rep</button>` : "") + `<div class="card-x"><div class="empty"><i class="bi bi-people"></i>No data yet \u2014 add your first rep and their data will appear here</div></div>`;
      if ($("#r-add0", host)) $("#r-add0", host).onclick = () => {
        if (denyAct("reps", "add")) return;
        location.hash = "#/rep-new";
      };
      return;
    }
    const t2 = today(), mo = t2.slice(0, 8) + "01";
    host.innerHTML = pageHead("Reps", `<span>${state.reps.size} reps</span> \xB7 <span>Tap any rep to open his full profile</span>`, `<div class="d-flex gap-2 no-print"><button class="btn btn-soft px-3" id="r-print"><i class="bi bi-printer ms-1"></i> Print / PDF</button><button class="btn btn-navy px-3" id="r-xls"><i class="bi bi-file-earmark-excel ms-1"></i> Export Excel</button>${state.me?.role === "manager" ? `<button class="btn btn-gold px-3" id="r-add"><i class="bi bi-person-plus ms-1"></i> Add rep</button>` : ""}</div>`) + `<div class="card-x"><input id="r-q" class="form-control mb-3" type="search" autocomplete="off" placeholder="\u{1F50D} Search by any part of the name, code or phone" style="max-width:420px"><div id="r-tbl"></div></div>`;
    const rows2 = repsList().map((r) => {
      const s = summarize(state.plans, state.visits, mo, t2, t2, { rep: r.id });
      return { r, rate: s.rate, visits: s.visits.length };
    });
    const norm8 = (v) => String(v || "").toLowerCase().replace(/[\u064B-\u0652\u0640]/g, "").replace(/[أإآٱ]/g, "\u0627").replace(/ى/g, "\u064A").replace(/ة/g, "\u0647").replace(/\s+/g, " ").trim();
    const hay = (x2) => norm8([x2.r.name, x2.r.code, x2.r.phone, x2.r.email, x2.r.area, x2.r.title].join(" "));
    const draw3 = (q2) => {
      const w = norm8(q2).split(" ").filter(Boolean);
      const list3 = w.length ? rows2.filter((x2) => {
        const h = hay(x2);
        return w.every((k) => h.indexOf(k) >= 0);
      }) : rows2;
      drawTable(list3);
    };
    const drawTable = (list3) => dataTable($("#r-tbl", host), [
      { t: "Rep", render: (x2) => `<span class="d-flex align-items-center gap-2">${repAvatar(x2.r, 38)}<span class="rep-name"><b>${esc(x2.r.name)}</b><br><small class="text-secondary rep-sub"><span>${esc(x2.r.phone || "")}</span><span class="rep-m2"><span>${esc(x2.r.title ? x2.r.title + " \xB7 " + (x2.r.area || "\u2014") : x2.r.area || "\u2014")}</span> \xB7 ${x2.visits} Visit</span></small></span></span>`, val: (x2) => x2.r.name },
      { t: "Code", cls: "c-code", render: (x2) => `<code>${esc(x2.r.code)}</code>`, val: (x2) => x2.r.code },
      { t: "Area", cls: "c-area", render: (x2) => esc(x2.r.area || "\u2014"), val: (x2) => x2.r.area || "" },
      { t: "Status", cls: "c-st", render: (x2) => x2.r.status === "active" ? '<span class="badge-soft b-success">Active</span>' : '<span class="badge-soft b-danger">Suspended</span>', val: (x2) => x2.r.status },
      { t: "Visits this month", cls: "c-vis", render: (x2) => x2.visits, val: (x2) => x2.visits },
      { t: "Achievement (month)", cls: "c-rate", render: (x2) => `<div class="progress" style="height:8px;min-width:90px"><div class="progress-bar bg-warning" style="width:${x2.rate}%"></div></div><small>${x2.rate}%</small>`, val: (x2) => x2.rate },
      { t: "", cls: "c-chev", render: () => `<i class="bi bi-chevron-left text-secondary"></i>` }
    ], list3, { onRow: (x2) => {
      location.hash = "#/rep/" + x2.r.id;
    } });
    draw3("");
    $("#r-q", host).oninput = (e) => draw3(e.target.value);
    const rPart = () => ({
      name: "Reps",
      headers: ["Rep", "Code", "Area", "Phone", "Status", "Visits this month", "Completion rate %"],
      rows: rows2.map((x2) => [x2.r.name, x2.r.code, x2.r.area || "", x2.r.phone || "", x2.r.status === "active" ? "Active" : "Suspended", x2.visits, x2.rate])
    });
    $("#r-print", host).onclick = () => {
      if (denyAct("reps", "print")) return;
      printReport({ title: "Reps", sub: L(`${state.reps.size} reps`, `${state.reps.size} reps`), meta: [L(`Month to date ${t2}`, `Month to ${t2}`)], parts: [rPart()], brand: state.branding });
    };
    $("#r-xls", host).onclick = () => {
      if (denyAct("reps", "export")) return;
      exportParts({ filename: `${L("Reps", "reps")}-${t2}.xlsx`, parts: [rPart()] });
    };
    if ($("#r-add", host)) $("#r-add", host).onclick = () => {
      if (denyAct("reps", "add")) return;
      location.hash = "#/rep-new";
    };
  }
};

// dash-page-plans.js
var ws = null;
var STATUS = {
  draft: '<span class="badge-soft b-secondary">Draft with rep</span>',
  submitted: '<span class="badge-soft b-gold">Waiting your approval</span>',
  approved: '<span class="badge-soft b-success">Approved</span>'
};
var stHtml = (p) => p?.partiallyApproved && p.status !== "approved" ? '<span class="badge-soft b-gold">Partially approved</span>' : STATUS[p?.status] || STATUS.draft;
var dash_page_plans_default = {
  title: "Weekly plans",
  render(host) {
    if (!isReady("reps", "plans", "visits")) {
      host.innerHTML = skeleton(4);
      return;
    }
    const t2 = today();
    if (!ws) ws = weekStartOf(t2);
    const reps = repsList().filter((r) => r.status === "active");
    const rows2 = reps.map((r) => ({ r, p: state.plans.get(`${r.id}_${ws}`) || null }));
    const appr = rows2.filter((x2) => x2.p?.status === "approved").length;
    const pend = rows2.filter((x2) => x2.p?.status === "submitted").length;
    host.innerHTML = `<div class="card-x"><div class="d-flex flex-wrap align-items-center gap-2 mb-3">
      <button class="btn btn-soft" id="w-prev"><i class="bi bi-chevron-right"></i></button>
      <h6 class="mb-0 mx-2">Week ${esc(fmtShortDate(ws))} - ${esc(fmtShortDate(addDays(ws, 5)))}</h6>
      <button class="btn btn-soft" id="w-next"><i class="bi bi-chevron-left"></i></button>
      <button class="btn btn-soft me-2" id="w-now">This week</button><button class="btn btn-soft no-print" id="w-print"><i class="bi bi-printer ms-1"></i> Print / PDF</button><button class="btn btn-soft no-print" id="w-xls"><i class="bi bi-file-earmark-excel ms-1"></i> Excel</button>
      <button class="btn btn-gold no-print" id="w-approve-days" disabled title="Tick the days you approve, then press here">Approve selected days</button>
      <span class="badge-soft b-success me-auto">${appr} of ${rows2.length} Approved plan</span>
      ${pend ? `<span class="badge-soft b-gold">${pend} Pending approval</span>` : ""}</div><div id="p-tbl"></div></div>`;
    $("#w-prev", host).onclick = () => {
      ws = addDays(ws, -7);
      this.render(host);
    };
    $("#w-next", host).onclick = () => {
      ws = addDays(ws, 7);
      this.render(host);
    };
    $("#w-now", host).onclick = () => {
      ws = weekStartOf(t2);
      this.render(host);
    };
    const wkPart = () => ({
      name: "This week's plans",
      headers: ["Rep", "Status", "Visits count", "Submitted at"],
      rows: rows2.map((x2) => [
        x2.r.name,
        !x2.p ? "No plan sent" : x2.p.status === "approved" ? "Approved" : x2.p.status === "submitted" ? "Pending approval" : "Draft with rep",
        Object.values(x2.p?.days || {}).reduce((s2, a) => s2 + a.length, 0),
        x2.p?.submittedAt ? fmtTime(x2.p.submittedAt) : "\u2014"
      ])
    });
    $("#w-print", host).onclick = () => {
      if (denyAct("plans", "print")) return;
      printReport({ title: "Weekly plans", sub: L(`Week ${fmtShortDate(ws)} to ${fmtShortDate(addDays(ws, 5))}`, `Week ${fmtShortDate(ws)} to ${fmtShortDate(addDays(ws, 5))}`), meta: [L(`${appr} of ${rows2.length} Approved plan`, `${appr} of ${rows2.length} plans approved`)], parts: [wkPart()], brand: state.branding });
    };
    $("#w-xls", host).onclick = () => {
      if (denyAct("plans", "export")) return;
      exportParts({ filename: `${L("plans", "plans")}-${ws}.xlsx`, parts: [wkPart()] });
    };
    const count = (p) => p ? Object.values(p.days || {}).reduce((s, a) => s + a.length, 0) : 0;
    const stKey = (x2) => x2.p?.status || "none";
    const empOf2 = (r) => (ff.employees || []).find((e) => String(e.code || "").toUpperCase() === String(r.code || "").toUpperCase()) || (ff.employees || []).find((e) => String(e.name || "").trim().toLowerCase() === String(r.name || "").trim().toLowerCase()) || null;
    dataTable($("#p-tbl", host), [
      { t: "Employee", render: (x2) => `<b>${esc(x2.r.name)}</b><div class="small text-secondary">${esc(x2.r.code || "")}</div>`, val: (x2) => x2.r.name },
      { t: "Job title", render: (x2) => {
        const e = empOf2(x2.r);
        return e && e.title ? `<span class="ff-tag">${esc(e.title)}</span>` : "\u2014";
      }, val: (x2) => empOf2(x2.r)?.title || "" },
      { t: "Manager", render: (x2) => esc(empOf2(x2.r)?.manager || "\u2014"), val: (x2) => empOf2(x2.r)?.manager || "" },
      // عمود لكل يوم فيه تشيك بوكس: اعتماد أيام محددة من الجدول نفسه
      ...DAYS.map((d, i) => {
        const dk = planDayKey(ws, i);
        return {
          t: `${d.name.slice(0, 3)} <span class="hint">${esc(fmtShortDate(dk))}</span>`,
          cls: "plan-day-col",
          render: (x2) => {
            const list3 = x2.p?.days?.[d.key] || [];
            if (!x2.p || !list3.length) return '<span class="text-secondary">\u2014</span>';
            const apprDays = new Set(x2.p.approvedDays || []), apprVisits = new Set(x2.p.approvedVisitIds || []);
            const all = list3.every((v) => apprDays.has(dk) || apprVisits.has(`${dk}|${v.doctorId}`));
            const can3 = x2.p.status === "submitted" || x2.p.status === "approved";
            const back = (x2.p.rejectedDays || []).includes(d.key);
            const title = `${list3.length} visit${list3.length === 1 ? "" : "s"}${all ? " \xB7 approved" : ""}${back ? " \xB7 returned for editing" : ""}`;
            return `<input type="checkbox" class="plan-day-ck" data-plan="${esc(x2.p.id)}" data-day="${esc(d.key)}" ${all ? "checked" : ""} ${can3 ? "" : "disabled"} title="${esc(title)}" aria-label="Approve ${d.name}">`;
          }
        };
      }),
      { t: "Status", render: (x2) => !x2.p ? '<span class="badge-soft b-danger">Not submitted</span>' : stHtml(x2.p), val: stKey },
      { t: "Visits count", render: (x2) => count(x2.p), val: (x2) => count(x2.p) },
      { t: "Submitted at", render: (x2) => x2.p?.submittedAt ? fmtTime(x2.p.submittedAt) : "\u2014", val: (x2) => toDate(x2.p?.submittedAt)?.getTime() || 0 },
      { t: "", cls: "plan-actions", render: (x2) => {
        if (!x2.p) return "";
        const id = x2.p.id;
        let b = `<button class="btn btn-soft btn-sm" data-v="${id}" title="View the plan">View</button>`;
        if (x2.p.status === "submitted") b += `<button class="btn btn-gold btn-sm" data-a="${id}" title="Approve the plan"><i class="bi bi-check2"></i></button><button class="btn btn-soft btn-sm" data-o="${id}" title="Return for editing"><i class="bi bi-arrow-counterclockwise"></i></button>`;
        if (x2.p.status === "approved") b += `<button class="btn btn-soft btn-sm text-warning-emphasis" data-o="${id}" title="Reopen for editing"><i class="bi bi-arrow-counterclockwise"></i></button>`;
        if (state.me?.role !== "supervisor") b += `<button class="btn btn-soft btn-sm text-danger" data-d="${id}" data-n="${esc(x2.r.name)}"><i class="bi bi-trash"></i></button>`;
        return `<div class="rq-act plan-actions-row">${b}</div>`;
      } }
    ], rows2, { pageSize: 50 });
    const dayCks = () => [...host.querySelectorAll(".plan-day-ck")];
    const bulkBtn = $("#w-approve-days", host);
    const syncBulk = () => {
      if (!bulkBtn) return;
      const n = dayCks().filter((c) => c.checked).length;
      bulkBtn.disabled = !n;
      bulkBtn.textContent = n ? `Approve ${n} selected day${n === 1 ? "" : "s"}` : "Approve selected days";
    };
    $("#p-tbl", host).addEventListener("change", (e) => {
      if (e.target.closest(".plan-day-ck")) syncBulk();
    });
    if (bulkBtn) bulkBtn.onclick = async () => {
      if (denyAct("plans", "approve")) return;
      const picked = dayCks().filter((c) => c.checked);
      if (!picked.length) return;
      const byPlan = /* @__PURE__ */ new Map();
      picked.forEach((c) => {
        if (!byPlan.has(c.dataset.plan)) byPlan.set(c.dataset.plan, /* @__PURE__ */ new Set());
        byPlan.get(c.dataset.plan).add(c.dataset.day);
      });
      const label = `Approve ${picked.length} day${picked.length === 1 ? "" : "s"} in ${byPlan.size} plan${byPlan.size === 1 ? "" : "s"}`;
      if (!await confirmBox(`${label}? The reps get a notification with what was approved.`, "Approve selected days")) return;
      let done = 0;
      for (const [pid, set] of byPlan) {
        try {
          await approvePlanSelection(pid, { days: [...set] });
          done++;
        } catch (x2) {
          toast2(errText(x2), "err");
        }
      }
      if (done) toast2(`${done} plan${done === 1 ? "" : "s"} updated`, "ok");
      this.render(host);
    };
    $("#p-tbl", host).addEventListener("click", async (e) => {
      const v = e.target.closest("[data-v]"), a = e.target.closest("[data-a]"), o = e.target.closest("[data-o]"), d = e.target.closest("[data-d]");
      if (v) show(state.plans.get(v.dataset.v), () => this.render(host));
      if (a) {
        const p = state.plans.get(a.dataset.a);
        if (await confirmBox(`Approve plan ${esc(p.repName)}? They get an instant notification that the plan is approved.`, "Approve")) {
          try {
            await approvePlan(p.id);
            toast2("Plan approved and rep notified", "ok");
          } catch (x2) {
            toast2(errText(x2), "err");
          }
        }
      }
      if (o) {
        const p = state.plans.get(o.dataset.o);
        if (!p || !["submitted", "approved"].includes(p.status)) return;
        const action = p.status === "submitted" ? "Return" : "Reopen";
        if (await confirmBox(`${action} plan ${esc(p.repName)} for editing? It goes back to draft at the rep and they get a notification.`, action)) {
          try {
            await reopenPlan(p.id);
            toast2("The plan is open for editing at the rep", "ok");
          } catch (x2) {
            toast2(errText(x2), "err");
          }
        }
      }
      if (d) {
        if (await confirmBox(`Delete plan ${esc(d.dataset.n)} for good? This cannot be undone.`, "Delete", true)) {
          try {
            await deletePlan(d.dataset.d);
            toast2("Plan deleted", "ok");
          } catch (x2) {
            toast2(errText(x2), "err");
          }
        }
      }
    });
  }
};
function show(p, refresh) {
  const done = doneKeySet(state.visits), t2 = today();
  const timeOf = (v) => {
    const d = toDate(v);
    return d ? fmtTime(d) : "\u2014";
  };
  const opened = p.openedAt ? timeOf(p.openedAt) : "\u2014";
  const closed = p.closedAt ? timeOf(p.closedAt) : p.submittedAt ? timeOf(p.submittedAt) : "\u2014";
  const approvedDays = new Set(p.approvedDays || []);
  const approvedVisits = new Set(p.approvedVisitIds || []);
  const rejectedDays = new Set(p.rejectedDays || []);
  const rejectedVisits = new Set(p.rejectedVisitIds || []);
  const isVisitApproved = (wd, x2) => approvedDays.has(wd) || approvedVisits.has(`${wd}|${x2.doctorId}`);
  const canApprove = p.status === "submitted" || p.status === "approved";
  const shiftBox = (dk, shift) => {
    const f4 = p.shifts?.[dk]?.[shift] || {};
    return `<div class="small"><b>${shift}</b> start <b>${esc(f4.startTime || "\u2014")}</b>${f4.startPoint ? ` \xB7 from ${esc(f4.startPoint)}` : ""}</div>`;
  };
  const dayVisits2 = (dk) => (state.visits || []).filter((v) => v.repId === p.repId && v.dayKey === dk && Number.isFinite(v.lat) && Number.isFinite(v.lng)).sort((a, b) => String(a.deviceTime || "").localeCompare(String(b.deviceTime || "")));
  const totalVisits = Object.values(p.days || {}).reduce((n, a) => n + a.length, 0);
  const body = `<div class="mb-2 d-flex flex-wrap gap-2 align-items-center">${stHtml(p)}
      <span class="badge-soft b-navy">Opened at ${esc(opened)}</span>
      <span class="badge-soft b-navy">Closed / submitted at ${esc(closed)}</span>
      <span class="badge-soft b-gold">${totalVisits} visits</span></div>
    ${(() => {
    const state2 = (dk, list3) => {
      const apprN = list3.filter((x2) => approvedDays.has(dk) || approvedVisits.has(`${dk}|${x2.doctorId}`)).length;
      if (rejectedDays.has(dk)) return { t: "Returned for editing", c: "b-danger" };
      if (apprN === list3.length) return { t: "Approved", c: "b-success" };
      if (apprN > 0) return { t: `Partially approved (${apprN}/${list3.length})`, c: "b-gold" };
      if (p.status === "draft") return { t: "Draft with rep", c: "b-secondary" };
      return { t: "Waiting approval", c: "b-gold" };
    };
    const rows2 = DAYS.map((d, i) => {
      const dk = planDayKey(p.weekStart, i), list3 = p.days?.[d.key] || [];
      if (!list3.length) return "";
      const st22 = state2(dk, list3);
      return `<tr><td><b>${d.name}</b> <small class="text-secondary">${esc(fmtShortDate(dk))}</small></td>
          <td><span class="badge-soft ${st22.c}">${st22.t}</span></td>
          <td>${list3.length}</td>
          <td>${esc(p.submittedAt ? timeOf(p.submittedAt) : "\u2014")}</td>
          ${canApprove ? `<td class="text-end"><div class="plan-mini"><button class="btn btn-gold btn-sm" data-dayok="${esc(d.key)}"><i class="bi bi-check2"></i> Approve</button><button class="btn btn-soft btn-sm text-danger" data-dayno="${esc(d.key)}"><i class="bi bi-x"></i> Reject</button></div></td>` : ""}</tr>`;
    }).join("");
    return `<table class="table table-sm plan-days-tbl mb-3"><thead><tr><th>Day</th><th>Status</th><th>Visits count</th><th>Submitted at</th>${canApprove ? '<th class="text-end">Approve or reject</th>' : ""}</tr></thead><tbody>${rows2}</tbody></table>`;
  })()}
    <div class="row g-3 plan-week-grid">${DAYS.map((d, i) => {
    const dk = planDayKey(p.weekStart, i), L2 = p.days?.[d.key] || [];
    const actual = dayVisits2(dk);
    const distFor = (x2) => {
      const idx = actual.findIndex((v) => v.doctorId === x2.doctorId);
      if (idx <= 0) return "";
      const a = actual[idx - 1], b = actual[idx];
      const m = haversine(a.lat, a.lng, b.lat, b.lng);
      return Number.isFinite(m) ? `${(m / 1e3).toFixed(1)} km from the previous visit` : "";
    };
    const dayOpened = p.dayOpened && p.dayOpened[dk] ? timeOf(p.dayOpened[dk]) : opened;
    const dayAll = L2.length && L2.every((x2) => isVisitApproved(d.key, x2));
    return `<div class="col-md-6 col-xl-4"><div class="daycol" data-day-box="${esc(d.key)}">
        <div class="d-flex align-items-start justify-content-between gap-2">
          <div><b>${d.name}</b> <small class="text-secondary">${esc(fmtShortDate(dk))}</small>
            <div class="small text-secondary">Opened ${esc(dayOpened)} \xB7 Closed ${esc(closed)}</div></div>
          <div class="text-end">
            ${L2.length && canApprove ? `<label class="plan-pick"><input type="checkbox" data-day="${esc(d.key)}" ${dayAll ? "checked" : ""}><span>Select day</span></label>` : ""}
            ${dayAll ? '<span class="badge-soft b-success d-block mt-1">Approved \u2713</span>' : ""}
          </div>
        </div>
        ${shiftBox(dk, "AM")}${shiftBox(dk, "PM")}
        ${L2.length ? L2.map((x2, n) => {
      const isDone2 = done.has(`${p.repId}|${dk}|${x2.doctorId}`);
      const dist = distFor(x2);
      const appr = isVisitApproved(d.key, x2);
      return `<div class="small mt-1 d-flex gap-2 align-items-start">
            ${canApprove ? `<input type="checkbox" class="plan-visit-ck" data-visit="${esc(d.key)}|${esc(x2.doctorId)}" data-day-of="${esc(d.key)}" ${appr ? "checked" : ""} aria-label="Approve this visit">` : ""}
            <div class="flex-grow-1">${n + 1}. ${esc(x2.doctorName)}${x2.area ? ` \xB7 ${esc(x2.area)}` : ""}${x2.shift ? ` \xB7 ${esc(x2.shift)}` : ""}
              ${appr ? '<span class="badge-soft b-success">Approved \u2713</span>' : ""}
              ${rejectedVisits.has(`${d.key}|${x2.doctorId}`) ? '<span class="badge-soft b-danger">Returned</span>' : ""}
              ${p.status !== "draft" && dk <= t2 ? isDone2 ? '<span class="badge-soft b-success">Done</span>' : dk < t2 ? '<span class="badge-soft b-danger">Late</span>' : "" : ""}
              ${dist ? `<div class="text-secondary" style="font-size:.72rem">${esc(dist)}</div>` : ""}</div>
            ${canApprove ? `<div class="plan-mini"><button class="btn btn-soft btn-sm" data-vok="${esc(d.key)}|${esc(x2.doctorId)}" title="Approve this visit"><i class="bi bi-check2"></i></button><button class="btn btn-soft btn-sm text-danger" data-vno="${esc(d.key)}|${esc(x2.doctorId)}" title="Return this visit"><i class="bi bi-x"></i></button></div>` : ""}
          </div>`;
    }).join("") : '<div class="small text-secondary">\u2014</div>'}
      </div></div>`;
  }).join("")}</div>`;
  const footer = canApprove ? `<div class="d-flex flex-wrap gap-2 align-items-center w-100">
        <span class="small text-secondary me-auto" id="plan-pick-count">No day or visit selected</span>
        <button class="btn btn-soft btn-sm px-3" data-bs-dismiss="modal">Close</button>
        <button class="btn btn-soft btn-sm px-3" id="plan-return">Return for editing</button>
        <button class="btn btn-soft btn-sm px-3 text-danger" id="plan-reject">Reject selected</button>
        <button class="btn btn-soft btn-sm px-3" id="plan-all">Approve all days</button>
        <button class="btn btn-gold btn-sm px-3" id="plan-approve">Approve selected</button>
      </div>` : `<button class="btn btn-soft px-3" data-bs-dismiss="modal">Close</button>`;
  modal(`plan ${esc(p.repName)}`, body, {
    size: "modal-lg",
    footer,
    onMount: (w, api) => {
      const cnt = w.querySelector("#plan-pick-count");
      const boxes = () => [...w.querySelectorAll("[data-visit]")];
      const dayBoxes = () => [...w.querySelectorAll("[data-day]")];
      const update = () => {
        if (!cnt) return;
        const nd = dayBoxes().filter((b) => b.checked).length;
        const nv = boxes().filter((b) => b.checked && !w.querySelector(`[data-day="${b.dataset.dayOf}"]`)?.checked).length;
        cnt.textContent = !nd && !nv ? "No day or visit selected" : `${nd ? `${nd} day${nd === 1 ? "" : "s"}` : ""}${nd && nv ? " + " : ""}${nv ? `${nv} visit${nv === 1 ? "" : "s"}` : ""} selected`;
      };
      dayBoxes().forEach((b) => b.onchange = () => {
        w.querySelectorAll(`[data-visit][data-day-of="${b.dataset.day}"]`).forEach((v) => {
          v.checked = b.checked;
        });
        update();
      });
      boxes().forEach((b) => b.onchange = () => {
        const day = w.querySelector(`[data-day="${b.dataset.dayOf}"]`);
        if (day) {
          const all2 = w.querySelectorAll(`[data-visit][data-day-of="${b.dataset.dayOf}"]`);
          day.checked = [...all2].every((x2) => x2.checked);
        }
        update();
      });
      update();
      const act = async (days, visits, label) => {
        if (denyAct("plans", "approve")) return;
        if (!days.length && !visits.length) return toast2("Pick at least one day or visit first", "err");
        if (!await confirmBox(`${label}? The rep gets a notification with what was approved.`, label)) return;
        try {
          const res = await approvePlanSelection(p.id, { days, visits });
          api.close();
          toast2(res.all ? "Whole plan approved" : `${res.approved} of ${res.total} visits approved`, "ok");
          if (refresh) refresh();
        } catch (e) {
          toast2(e.message || errText(e), "err");
        }
      };
      const selDays = () => dayBoxes().filter((b) => b.checked).map((b) => b.dataset.day);
      const selVisits = () => boxes().filter((b) => b.checked && !w.querySelector(`[data-day="${b.dataset.dayOf}"]`)?.checked).map((b) => b.dataset.visit);
      const a = w.querySelector("#plan-approve");
      if (a) a.onclick = () => act(selDays(), selVisits(), "Approve selected");
      const all = w.querySelector("#plan-all");
      if (all) all.onclick = () => act(DAYS.filter((d) => (p.days?.[d.key] || []).length).map((d) => d.key), [], "Approve all days");
      const ret = w.querySelector("#plan-return");
      if (ret) ret.onclick = async () => {
        if (!await confirmBox("Return the plan to the rep for editing? It goes back to draft at the rep and they get a notification.", "Return for editing")) return;
        try {
          await reopenPlan(p.id);
          api.close();
          toast2("The plan is open for editing at the rep", "ok");
          if (refresh) refresh();
        } catch (e) {
          toast2(e.message || errText(e), "err");
        }
      };
      const rej = async (days, visits, label) => {
        if (denyAct("plans", "approve")) return;
        if (!days.length && !visits.length) return toast2("Pick at least one day or visit first", "err");
        if (!await confirmBox(`${label}? It goes back to the rep for editing and they get a notification.`, label, true)) return;
        try {
          await rejectPlanSelection(p.id, { days, visits });
          api.close();
          toast2("Returned to the rep for editing", "ok");
          if (refresh) refresh();
        } catch (e) {
          toast2(e.message || errText(e), "err");
        }
      };
      const rj = w.querySelector("#plan-reject");
      if (rj) rj.onclick = () => rej(selDays(), selVisits(), "Reject selected");
      w.querySelectorAll("[data-dayok]").forEach((b) => {
        b.onclick = () => act([b.dataset.dayok], [], "Approve this day");
      });
      w.querySelectorAll("[data-dayno]").forEach((b) => {
        b.onclick = () => rej([b.dataset.dayno], [], "Reject this day");
      });
      w.querySelectorAll("[data-vok]").forEach((b) => {
        b.onclick = () => act([], [b.dataset.vok], "Approve this visit");
      });
      w.querySelectorAll("[data-vno]").forEach((b) => {
        b.onclick = () => rej([], [b.dataset.vno], "Reject this visit");
      });
    }
  });
}

// dash-page-visits.js
var f2 = newFilters("week");
var x = { text: "", loc: "", kind: "", vt: "", risk: "", manager: "" };
var riskPill = (r) => r.level === "suspect" ? `<span class="risk-pill"><i class="bi bi-exclamation-triangle-fill"></i> <span dir="ltr">Fake GPS visit</span><span class="risk-score">${r.score}</span></span>` : r.level === "check" ? `<span class="risk-pill warn"><i class="bi bi-exclamation-circle-fill"></i> Needs review<span class="risk-score">${r.score}</span></span>` : "";
var riskCell = (v) => {
  const r = v._risk || {};
  if (r.level === "check") return `<span class="row-flag warn" title="${esc(riskShort(r))}"><i class="bi bi-exclamation-circle-fill"></i></span>`;
  if (r.level !== "suspect") return "";
  const app2 = fakeAppOf(v), dev = mockDeviceOf(v), prov = fakeProviderOf(v), why = riskWhy(r, v);
  return `<span class="row-flag" title="${esc(why || riskShort(r))}"><i class="bi bi-exclamation-triangle-fill"></i></span>` + (dev ? `<div class="risk-app"><i class="bi bi-phone"></i> ${esc(dev)}</div>` : "") + (app2 ? `<div class="risk-app"><i class="bi bi-app-indicator"></i> ${esc(app2)}</div>` : "") + (prov ? `<div class="risk-app">${esc(prov)}</div>` : "") + (why ? `<div class="risk-why">${esc(why)}</div>` : "");
};
var reviewChip = (v) => v.review && REVIEW_STATUS[v.review.status] ? `<span class="badge-soft ${v.review.status === "approved" ? "b-success" : v.review.status === "rejected" ? "b-danger" : "b-gold"}" title="${esc(v.review.byName || "")}">${esc(REVIEW_STATUS[v.review.status])}</span>` : v._risk && (v._risk.level === "suspect" || v._risk.level === "check") ? `<span class="badge-soft b-secondary">Under review</span>` : `<span style="color:var(--mut)">\u2014</span>`;
var dash_page_visits_default = {
  title: "Visits log",
  async render(host) {
    if (!isReady("reps", "visits")) {
      host.innerHTML = skeleton(4);
      return;
    }
    const t2 = today();
    if (!state.managers.some((m) => managerValue(m) === x.manager)) x.manager = "";
    const extra = `<div><label>Location status</label><select id="x-loc" class="form-select"><option value="">All</option>${["matched", "mismatch", "reference"].filter((k) => LOC_STATUS[k].label).map((k) => `<option value="${k}" ${x.loc === k ? "selected" : ""}>${LOC_STATUS[k].label}</option>`).join("")}</select></div>
      <div><label>Location risk</label><select id="x-risk" class="form-select" style="${x.risk ? "border-color:var(--bad);color:var(--bad);font-weight:700" : ""}"><option value="">All</option><option value="flagged" ${x.risk === "flagged" ? "selected" : ""}>Visits with a questioned location</option><option value="suspect" ${x.risk === "suspect" ? "selected" : ""}>Questioned only</option><option value="check" ${x.risk === "check" ? "selected" : ""}>Needs review</option></select></div>
      <div><label>Visit type</label><select id="x-kind" class="form-select"><option value="">All</option>${Object.entries(VISIT_KIND).map(([k, v]) => `<option value="${k}" ${x.kind === k ? "selected" : ""}>${v}</option>`).join("")}</select></div>
      <div><label>Single / Double</label><select id="x-vt" class="form-select"><option value="">All</option>${Object.entries(VISIT_TYPE).map(([k, v]) => `<option value="${k}" ${x.vt === k ? "selected" : ""}>${v}</option>`).join("")}</select></div>
      <div><label for="x-manager">Accompanying manager</label><select id="x-manager" class="form-select">${managerOptions(state.managers, x.manager)}</select></div>
      <div style="flex:2"><label>Search (doctor / notes / product)</label><input id="x-text" class="form-control" value="${esc(x.text)}"></div>`;
    host.innerHTML = filterBar({ reps: repsList(), areas: areasList(), f: f2, extra }) + `<div class="card-x"><div class="d-flex justify-content-between mb-2"><h6 id="v-h">Visits log</h6>
      <div class="d-flex gap-2 no-print">${state.me?.role !== "supervisor" && can2("pages", "map") ? `<a class="btn btn-soft" id="v-map" href="#/map"><i class="bi bi-map ms-1"></i> ${t("Tracking map")}</a>` : ""}<button class="btn btn-soft" id="v-print"><i class="bi bi-printer ms-1"></i> Print / PDF</button><button class="btn btn-soft" id="v-exp"><i class="bi bi-file-earmark-arrow-down ms-1"></i> Export Excel</button></div></div><div id="v-tbl">${skeleton(2)}</div></div>`;
    bindFilters(host, f2, () => this.render(host), t2, weekStartOf);
    $("#x-loc", host).onchange = (e) => {
      x.loc = e.target.value;
      draw3();
    };
    $("#x-risk", host).onchange = (e) => {
      x.risk = e.target.value;
      draw3();
    };
    $("#x-kind", host).onchange = (e) => {
      x.kind = e.target.value;
      draw3();
    };
    $("#x-vt", host).onchange = (e) => {
      x.vt = e.target.value;
      draw3();
    };
    $("#x-manager", host).onchange = (e) => {
      x.manager = e.target.value;
      draw3();
    };
    $("#x-text", host).oninput = (e) => {
      x.text = e.target.value;
      draw3();
    };
    const base = await visitsRange(f2.from, f2.to);
    let rows2 = [];
    const draw3 = () => {
      const q2 = normText(x.text), manager = state.managers.find((m) => managerValue(m) === x.manager);
      rows2 = visitsIn(base, f2.from, f2.to, f2).map((v) => ({ ...v, _risk: riskForVisit(v, base, state.doctors.get(v.doctorId)?.refLocation) })).filter((v) => (!manager || managerOfVisit(manager, v)) && (!x.loc || v.locationStatus === x.loc) && (!x.kind || v.kind === x.kind) && (!x.vt || (v.visitType || "single") === x.vt) && (!x.risk || (x.risk === "flagged" ? v._risk.level === "suspect" || v._risk.level === "check" : v._risk.level === x.risk)) && (!q2 || normText([v.doctorName, v.notes, (v.products || []).join(" "), v.repName].join(" ")).includes(q2)));
      dataTable($("#v-tbl", host), [
        {
          t: "Risk",
          render: (v) => riskCell(v),
          val: (v) => (v._risk.level === "suspect" ? 2 : v._risk.level === "check" ? 1 : 0) * 1e15 + (Date.parse(v.deviceTime || "") || 0)
        },
        { t: "Date", render: (v) => esc(fmtShortDate(v.dayKey)), val: (v) => v.dayKey + (v.deviceTime || "") },
        { t: "Time", render: (v) => fmtTime(v.deviceTime), val: (v) => v.deviceTime || "" },
        { t: "Rep", render: (v) => whoRepT(v.repName), val: (v) => v.repName },
        { t: "Doctor", render: (v) => whoDocT(v.doctorName, v.specialty || ""), val: (v) => v.doctorName },
        { t: "Area", render: (v) => esc(v.area), val: (v) => v.area },
        { t: "Status", render: (v) => `<span class="badge-soft b-navy">${VISIT_KIND[v.kind]}</span>`, val: (v) => v.kind },
        { t: "Single/Double", render: (v) => v.visitType === "double" ? `<span class="badge-soft b-gold">Double${v.withManager ? " \xB7 " + esc(v.withManager) : ""}</span>` : "Single", val: (v) => v.visitType || "single" },
        { t: "Location", render: (v) => locBadge(v) + (riskPill(v._risk) ? `<div class="mt-1">${riskPill(v._risk)}</div>` : "") + (riskShort(v._risk) && v._risk.level !== "unknown" ? `<span class="risk-why">${esc(riskShort(v._risk))}</span>` : "") + (v._risk.level === "unknown" ? `<span class="risk-why" style="color:var(--mut)">No location data</span>` : ""), val: (v) => v._risk.score },
        { t: "GPS accuracy", render: (v) => (v.accuracy ?? "\u2014") + " m", val: (v) => v.accuracy },
        { t: "Distance from clinic", render: (v) => fmtDist(v.refDistance), val: (v) => v.refDistance ?? -1 },
        { t: "Review", render: (v) => reviewChip(v), val: (v) => v.review && v.review.status || "" },
        { t: "Products", render: (v) => esc((v.products || []).join(", ")) || "\u2014" },
        { t: "Samples", render: (v) => esc((v.samples || []).join(", ")) || "\u2014" },
        { t: "Notes", render: (v) => `<span title="${esc(v.notes)}">${esc((v.notes || "").slice(0, 40))}${(v.notes || "").length > 40 ? "\u2026" : ""}</span>` },
        { t: "", render: (v) => `<a class="btn btn-soft btn-sm" target="_blank" rel="noopener" href="${mapsLink(v.lat, v.lng)}"><i class="bi bi-box-arrow-up-right"></i></a>${state.me?.role === "supervisor" ? "" : ` <button class="btn btn-soft btn-sm text-danger" data-del="${v.id}"><i class="bi bi-trash"></i></button>`}` }
      ], rows2, {
        onRow: (v) => visitDetail(v, () => this.render(host)),
        sortIdx: 0,
        sortDir: -1,
        rowCls: (v) => v._risk.level === "suspect" ? "risk-row" : v._risk.level === "check" ? "risk-row-check" : "",
        bulk: {
          noun: "visits",
          confirmNoun: "Visits",
          one: "one visit",
          idOf: (v) => v.id,
          warn: "The visit is deleted permanently and cannot be undone.",
          onDelete: async (picked) => {
            for (const v of picked) await deleteVisit(v.id);
          },
          reload: () => this.render(host),
          errText
        }
      });
      $("#v-tbl", host).onclick = async (e) => {
        const d = e.target.closest("[data-del]");
        if (!d) return;
        const v = rows2.find((x2) => x2.id === d.dataset.del);
        if (!v) return;
        if (await confirmBox(`Delete visit ${esc(v.doctorName)} dated ${esc(fmtShortDate(v.dayKey))} permanently?`, "Delete", true)) {
          try {
            await deleteVisit(v.id);
            rows2 = rows2.filter((x2) => x2.id !== v.id);
            draw3();
            toast2("Visit deleted", "ok");
          } catch (x2) {
            toast2(errText(x2), "err");
          }
        }
      };
      const flagged = rows2.filter((v) => v._risk.level === "suspect" || v._risk.level === "check").length;
      $("#v-h", host).innerHTML = `${t("Visits log")} (${rows2.length})${flagged ? ` \u2014 ${t("of which")} <span style="color:var(--bad)">${flagged} ${t("have a suspected location")}</span>` : ""}`;
    };
    draw3();
    const vPart = () => ({
      name: "Visits",
      headers: ["Date", "Time", "Rep", "Doctor", "Area", "Visit type", "Single/Double", "Accompanying manager", "Location status", "GPS accuracy (m)", "Distance from clinic (m)", "Location risk", "Risk score", "Reason for flag", "Review status", "Products", "Samples", "Notes", "Latitude", "Longitude"],
      rows: rows2.map((v) => [v.dayKey, fmtTime(v.deviceTime), v.repName, v.doctorName, v.area, VISIT_KIND[v.kind], VISIT_TYPE[v.visitType] || VISIT_TYPE.single, v.withManager || "", LOC_STATUS[v.locationStatus]?.label, v.accuracy, v.refDistance ?? "", v._risk.label, v._risk.score, (v._risk.flags || []).map((f4) => f4.label).join(" | "), v.review && REVIEW_STATUS[v.review.status] || "Under review", (v.products || []).join(", "), (v.samples || []).join(", "), v.notes, v.lat, v.lng])
    });
    $("#v-exp", host).onclick = () => {
      if (denyAct("visits", "export")) return;
      exportParts({ filename: `${L("visits-log", "visits-log")}-${f2.from}-${f2.to}.xlsx`, parts: [vPart()] });
    };
    const vPrintPart = () => ({
      name: "Visits",
      headers: ["Date", "Time", "Rep", "Doctor", "Area", "Visit type", "Location status", "GPS accuracy (m)", "Distance (m)", "Products", "Notes"],
      rows: rows2.map((v) => [v.dayKey, fmtTime(v.deviceTime), v.repName, v.doctorName, v.area, VISIT_KIND[v.kind], LOC_STATUS[v.locationStatus]?.label, v.accuracy, v.refDistance ?? "", (v.products || []).join(", "), v.notes])
    });
    $("#v-print", host).onclick = () => {
      if (denyAct("visits", "print")) return;
      printReport({
        title: "Visits log",
        meta: [periodLine(f2.from, f2.to), f2.rep ? state.reps.get(f2.rep)?.name || f2.rep : "", f2.area || "", `${rows2.length} Visit`].filter(Boolean),
        parts: [vPrintPart()],
        brand: state.branding
      });
    };
  }
};

// dash-map-visit-details.js
var kinds = { planned: "Planned", unplanned: "Unplanned", late: "Late planned visit" };
var locations = { matched: "Matches reference", mismatch: "Outside reference area", reference: "Reference point recorded", missing: "No location recorded" };
var val2 = (v) => v || "\u2014";
var timeFmt = new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit" });
var dateFmt = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "long", year: "numeric" });
var chip2 = (cls, icon, label) => `<span class="track-detail-chip ${cls}"><i class="bi ${icon}" aria-hidden="true"></i>${esc(label)}</span>`;
var item = ([label, value]) => `<div><dt>${esc(label)}</dt><dd dir="auto" data-nt>${esc(value)}</dd></div>`;
function openMapVisitDetails(visit, number, origin) {
  if (!visit || document.querySelector(".track-visit-detail-modal.show")) return;
  const doctor = state.doctors.get(visit.doctorId);
  const repName = val2(visit.repName || state.reps.get(visit.repId)?.name), doctorName = val2(stripDr(visit.doctorName || doctor?.name || ""));
  const address = [...new Set([visit.area || doctor?.area, visit.address || doctor?.address].filter(Boolean))].join(" \xB7 ");
  const double = visit.visitType === "double", companion = double ? visit.withManager : "";
  const date = validDayKey(visit.dayKey) ? dateFmt.format(/* @__PURE__ */ new Date(`${visit.dayKey}T12:00:00`)) : "\u2014";
  const timestamp = toDate(visit.deviceTime) || toDate(visit.serverTime);
  const time = timestamp ? timeFmt.format(timestamp) : "\u2014";
  const source = visitSource(visit), platform = visit.platform || {}, version = visit.geo?.mock?.appVer;
  const app2 = source.app ? ["Android app", version].filter(Boolean).join(" \xB7 ") : platform.type === "android" ? "Android browser" : platform.type === "ios" ? "iPhone browser" : platform.type || platform.desc ? "Web browser" : "\u2014";
  const products = Array.isArray(visit.products) ? visit.products.filter(Boolean) : [];
  const summary = [["Visit time", time], ["Location reference", locations[visit.locationStatus] || "\u2014"], ["Visit type", kinds[visit.kind] || "\u2014"]];
  const device = visit.geo?.mock?.model;
  const server = toDate(visit.serverTime), sec = new Intl.DateTimeFormat("en-GB", { day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit", second: "2-digit" });
  const distance = visit.refDistance;
  const limit2 = Number.isFinite(visit.radius) ? visit.radius : 150;
  const attempts = Number.isFinite(visit.attempts) && visit.attempts > 0 ? ` (${visit.attempts} ${visit.attempts === 1 ? "attempt" : "attempts"})` : "";
  const detailType = double ? `Double \xB7 With manager: ${val2(companion)}` : "Single";
  const fields = [["Area", val2(visit.area)], ["Visit type", detailType], ["Date", date], ["Server time", server ? sec.format(server) : "\u2014"], ["App / device", device ? `${app2} \xB7 ${device}` : app2], ["Distance from clinic", `${Number.isFinite(distance) ? Math.round(distance) + " m" : "\u2014"} (limit ${limit2} m)`], ["GPS accuracy", Number.isFinite(visit.accuracy) ? `${visit.accuracy} m${attempts}` : "\u2014"], ["Products", products.join(", ") || "\u2014"], ["Samples", Array.isArray(visit.samples) ? visit.samples.filter(Boolean).join(", ") || "\u2014" : "\u2014"], ["Notes", val2(visit.notes)]];
  const pairs = [["Visit number", Number.isFinite(number) ? String(number) : "\u2014"], ["Rep", repName], ["Doctor", doctorName], ["Area / street", val2(address)], ...summary, ...fields.map(([k, v]) => [k === "Visit type" ? "Single / double" : k, v])];
  const book = { name: "Visit details", headers: pairs.map(([label]) => label), rows: [pairs.map(([, value]) => value)] };
  const googleLink = mapsLink(visit.lat, visit.lng);
  const allowed = { print: can2("actions", "print"), export: can2("actions", "export") };
  const api = modal("Location details", `<article class="track-details" lang="en" dir="ltr">
    <div class="track-detail-hero"><span class="track-detail-num"><strong>${Number.isFinite(number) ? number : "\u2014"}</strong><small>Visit</small></span>
      <div class="track-detail-person">
        <div>${chip2("rep", "bi-person-badge", "Rep")} <strong dir="auto" data-nt>${esc(repName)}</strong>${double ? chip2("double", "bi-people", "Double visit") : ""}${companion ? `<span data-nt>${chip2("manager", "bi-person-check", companion)}</span>` : ""}</div>
        <div>${chip2("doctor", "bi-person-vcard", "Doctor")} <strong dir="auto" data-nt>${esc(doctorName)}</strong></div>
        ${address ? `<p dir="auto" data-nt><i class="bi bi-geo-alt" aria-hidden="true"></i> ${esc(address)}</p>` : ""}
      </div>
    </div>
    ${(() => {
    const risk = visit._risk || riskForVisit(visit, state.visits || [], doctor?.refLocation);
    if (!risk || !["suspect", "check"].includes(risk.level)) return "";
    const app3 = fakeAppOf(visit), prov = fakeProviderOf(visit), why = riskWhy(risk, visit);
    const dev = mockDeviceOf(visit), apps = mockAppsOf(visit), mk = visit.geo && visit.geo.mock;
    return `<div class="risk-banner${risk.level === "check" ? " warn" : ""}">
        <div class="rb-h"><i class="bi bi-exclamation-triangle-fill"></i> ${risk.level === "suspect" ? 'Visit location flagged for review <span dir="ltr">\xB7 Fake GPS visit</span>' : "Visit location needs review"}<span class="risk-score">Risk score ${risk.score} out of 100</span></div>
        ${mk ? `<div class="risk-dev">
          <span><i class="bi bi-shield-exclamation"></i><em>OS mock location flag</em><b>${mk.flag ? "Mocked fix reported" : "No mock flag reported"}</b></span>
          ${dev ? `<span><i class="bi bi-phone"></i><em>Device</em><b>${esc(dev)}</b></span>` : ""}
          ${app3 ? `<span><i class="bi bi-app-indicator"></i><em>Selected mock app</em><b>${esc(app3)}</b></span>` : ""}
          ${prov ? `<span><i class="bi bi-broadcast"></i><em>Provider</em><b>${esc(prov)}</b></span>` : ""}
          ${apps.length ? `<span><i class="bi bi-collection"></i><em>Known location-changing apps</em><b>${esc(apps.join(", "))}</b></span>` : ""}
        </div>` : ""}
        <ul>${(risk.flags || []).map((f4) => `<li>${esc(f4.label)}</li>`).join("")}</ul>
        ${why && !(risk.flags || []).some((f4) => f4.label === why) ? `<div class="risk-why">${esc(why)}</div>` : ""}
        <div class="risk-note"><i class="bi bi-info-circle ms-1"></i> These signs are not proof. Check with the rep before deciding.</div>
      </div>`;
  })()}
    <dl class="track-detail-summary">${summary.map(item).join("")}</dl>
    <div class="track-detail-columns"><div class="track-detail-record"><h6>Visit details</h6><dl>${fields.map(item).join("")}</dl></div>
    ${googleLink ? `<section class="track-detail-map mt-3" data-track-map><h6>Recorded visit location</h6><div class="track-mini-map" aria-label="Recorded visit on the Sernova map"></div><div class="small text-secondary mt-1" role="status" data-track-map-status></div></section>` : ""}
    </div>
    ${allowed.export || allowed.print || googleLink ? `<div class="track-detail-actions no-print">
      ${allowed.export ? '<button type="button" class="btn btn-navy" data-track-excel><i class="bi bi-file-earmark-spreadsheet" aria-hidden="true"></i> Export Excel</button>' : ""}
      ${allowed.print ? '<button type="button" class="btn btn-soft" data-track-print><i class="bi bi-printer" aria-hidden="true"></i> Print / PDF</button>' : ""}
      ${googleLink ? `<button type="button" class="btn btn-soft" data-track-open-map aria-expanded="false"><i class="bi bi-geo-alt" aria-hidden="true"></i> View on Sernova map</button><a class="btn btn-link btn-sm" href="${esc(googleLink)}" target="_blank" rel="noopener"><i class="bi bi-box-arrow-up-right" aria-hidden="true"></i> Open in Google Maps</a>` : ""}</div>` : ""}
    </article>`, {
    size: "track-visit-detail-dialog track-visit-detail-wide",
    onMount: (w) => {
      w.classList.add("track-visit-detail-modal");
      w.dir = "ltr";
      w.lang = "en";
      const label = `track-visit-title-${Math.random().toString(36).slice(2)}`;
      w.querySelector(".modal-title").id = label;
      w.setAttribute("aria-labelledby", label);
      const close = w.querySelector(".m-x");
      close.setAttribute("aria-label", "Close location details");
      close.title = "Close";
      w.addEventListener("hidden.bs.modal", () => {
        if ((origin?.element || origin)?.isConnected) (origin?.element || origin).focus({ preventScroll: true });
      });
      const openMap = w.querySelector("[data-track-open-map]"), mapSection = w.querySelector("[data-track-map]");
      let mini;
      const revealMap = async (scroll = true) => {
        if (!openMap) return;
        mapSection.hidden = false;
        openMap.setAttribute("aria-expanded", "true");
        if (mini) {
          mini.invalidateSize();
          if (scroll) mapSection.scrollIntoView({ block: "nearest" });
          return;
        }
        openMap.disabled = true;
        const status = w.querySelector("[data-track-map-status]"), box = mapSection.querySelector(".track-mini-map");
        status.textContent = "Loading map\u2026";
        const ready = await ensureLeaflet();
        if (!w.isConnected || !w.classList.contains("show")) return;
        openMap.disabled = false;
        if (!ready || !window.L) {
          status.textContent = "Could not load the map. Try again or open Google Maps.";
          return;
        }
        const L2 = window.L, coords = [visit.lat, visit.lng];
        mini = L2.map(box, { scrollWheelZoom: false }).setView(coords, 16);
        let repMark;
        setupMapStyle(L2, mini, mapSection, {
          draw: (style) => {
            repMark?.remove();
            repMark = namedRepMarker(L2, coords, repName, { shape: style.rep, names: style.names }).addTo(mini);
          },
          onError: () => {
            status.textContent = "Map tiles could not load.";
          },
          onReady: () => {
            status.textContent = "";
          }
        });
        if (scroll) mapSection.scrollIntoView({ block: "nearest" });
        mini.invalidateSize();
      };
      if (openMap) openMap.onclick = revealMap;
      w.addEventListener("hidden.bs.modal", () => mini?.remove(), { once: true });
      w.addEventListener("shown.bs.modal", () => revealMap(false), { once: true });
      const excel = w.querySelector("[data-track-excel]"), print = w.querySelector("[data-track-print]");
      if (excel) excel.onclick = async () => {
        excel.disabled = true;
        try {
          if (await exportParts({ filename: `visit-${visit.dayKey || "record"}-${number}.xlsx`, parts: [book], dir: "ltr" }) === "csv") toast2("Excel export unavailable. Downloaded CSV instead.", "inf");
        } catch (e) {
          toast2("Could not export this visit. Try again.", "err");
        } finally {
          excel.disabled = false;
        }
      };
      if (print) print.onclick = () => printReport({ title: "Location details", parts: [{ name: "Visit details", headers: ["Field", "Value"], rows: pairs }], brand: state.branding, page: "portrait", dir: "ltr", widths: [28, 72], lang: "en" });
    }
  });
  return api;
}

// shared-work-requests.js
init_shared_firebase_config();
init_shared_fb();
var REQUEST_COLLECTION = "employeeRequests";
var LEAVE_TYPES = ["Annual", "Emergency", "Sick", "Public", "Unpaid", "Instead of\u2026"];
var TIME_TYPES = ["AV action", "RTD", "Meeting", "Training", "Conference", "Travel", "Office work", "Health Day", "SAM", "Field work", "Other"];
var MAX_REQUEST_FILE = 225 * 1024;
var valid = (lat, lng) => Number.isFinite(lat) && Number.isFinite(lng) && Math.abs(lat) <= 90 && Math.abs(lng) <= 180;
function pointOf(value) {
  if (value == null) return null;
  if (typeof value === "object" && valid(Number(value.lat), Number(value.lng))) return { lat: Number(value.lat), lng: Number(value.lng) };
  const parts = String(value).split(",");
  if (parts.length !== 2) return null;
  const lat = Number(parts[0].trim()), lng = Number(parts[1].trim());
  return valid(lat, lng) ? { lat, lng } : null;
}
function carPoints(rec) {
  if (!rec) return { from: null, to: null };
  const from = valid(Number(rec.fromLat), Number(rec.fromLng)) ? { lat: Number(rec.fromLat), lng: Number(rec.fromLng) } : pointOf(rec.from);
  const to = valid(Number(rec.toLat), Number(rec.toLng)) ? { lat: Number(rec.toLat), lng: Number(rec.toLng) } : pointOf(rec.to);
  return { from, to };
}
async function managerRequestRows(kind, legacyCollection = "settings", opts = {}) {
  const filters = [(0, shared_fb_exports.where)("kind", "==", kind)];
  if (opts.managerId) filters.push((0, shared_fb_exports.where)("managerId", "==", opts.managerId));
  const read2 = async (source, required) => {
    try {
      const result = await (0, shared_fb_exports.getDocs)((0, shared_fb_exports.query)((0, shared_fb_exports.collection)(db, source), ...filters));
      return result.docs.map((d) => ({ ...d.data(), id: d.id, source, rowKey: `${source}/${d.id}` }));
    } catch (e) {
      if (required) throw e;
      console.warn("legacy request read skipped:", source, e && e.code || e);
      return [];
    }
  };
  return (await Promise.all([read2(legacyCollection, false), read2(REQUEST_COLLECTION, true)])).flat();
}
var liveUnsub = null;
var liveTimer = null;
var liveWarned = false;
var liveSubs = /* @__PURE__ */ new Set();
var fireLive = (error) => {
  clearTimeout(liveTimer);
  liveTimer = setTimeout(() => {
    liveSubs.forEach((fn) => {
      try {
        fn(error);
      } catch (e) {
      }
    });
  }, 250);
};
var liveFilter = "";
function watchRequests(fn, managerId = "") {
  liveSubs.add(fn);
  if (!liveUnsub) {
    liveFilter = managerId ? String(managerId) : "";
    const target = liveFilter ? (0, shared_fb_exports.query)((0, shared_fb_exports.collection)(db, REQUEST_COLLECTION), (0, shared_fb_exports.where)("managerId", "==", liveFilter)) : (0, shared_fb_exports.collection)(db, REQUEST_COLLECTION);
    liveUnsub = (0, shared_fb_exports.onSnapshot)(
      target,
      () => {
        liveWarned = false;
        fireLive(null);
      },
      // قواعد قديمة/صلاحيات: بنبلّغ مرة واحدة، والصفحة بتكمل بزرار Refresh
      (e) => {
        if (!liveWarned) {
          liveWarned = true;
          fireLive(e);
        }
      }
    );
  }
  return () => {
    liveSubs.delete(fn);
    if (!liveSubs.size && liveUnsub) {
      liveUnsub();
      liveUnsub = null;
      clearTimeout(liveTimer);
    }
  };
}

// dash-page-map.js
var Leaflet = () => window.L;
var f3 = newFilters("today");
var managerFilter = "";
var focusRep = "";
var map = null;
var token = 0;
var PALETTE = ["#0d47a1", "#6a1b9a", "#00695c", "#e65100", "#ad1457", "#283593", "#2e7d32", "#00838f", "#4e342e"];
var repColor2 = /* @__PURE__ */ new Map();
function colorOf(rid) {
  if (!repColor2.has(rid)) repColor2.set(rid, PALETTE[repColor2.size % PALETTE.length]);
  return repColor2.get(rid);
}
var dash_page_map_default = {
  title: "Tracking map",
  async render(host) {
    if (!isReady("reps", "doctors", "visits", "plans")) {
      host.innerHTML = skeleton(2);
      return;
    }
    if (!await ensureLeaflet()) {
      host.innerHTML = `<div class="alert alert-danger">Could not load the map library. Check your connection and try again.</div>`;
      return;
    }
    const t2 = today();
    const manager = state.managers.find((m) => managerValue(m) === managerFilter);
    if (!manager) managerFilter = "";
    const extra = `<div><label for="m-manager">Accompanying manager</label><select id="m-manager" class="form-select">${managerOptions(state.managers, managerFilter)}</select></div>`;
    host.innerHTML = filterBar({ reps: repsList(), areas: areasList(), f: f3, extra }) + `
      <div class="map-sum" id="m-sum"></div>
      <div class="rep-strip" id="m-reps"></div>
      <div class="card-x">
        <div class="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-2">
          <small class="text-secondary">Numbered visits are connected in order. This is not live tracking.</small>
        </div>
        <div class="sernova-map-layout"><div class="map-wrap">${mapLegend()}<div id="map"></div><small id="m-map-status" role="status"></small>

        </div></div></div>`;
    bindFilters(host, f3, () => this.render(host), t2, weekStartOf);
    $("#m-manager", host).onchange = (e) => {
      managerFilter = e.target.value;
      this.render(host);
    };
    let trips = [];
    try {
      const repCode = String((state.reps.get(f3.rep) || {}).code || "").toUpperCase();
      const rows2 = await managerRequestRows("carexpense", "settings", { managerId: state.me?.role === "supervisor" ? state.uid : "" });
      trips = rows2.filter((r) => !f3.rep || r.repId === f3.rep || r.employeeId === f3.rep || repCode && String(r.code || "").toUpperCase() === repCode).filter((r) => !r.date || (!f3.from || r.date >= f3.from) && (!f3.to || r.date <= f3.to)).map((r) => ({ r, ...carPoints(r) })).filter((t3) => t3.from || t3.to);
    } catch (e) {
      trips = [];
    }
    const my = ++token;
    if (map) {
      map.remove();
      map = null;
    }
    map = Leaflet().map("map", { scrollWheelZoom: false, minZoom: 10, maxZoom: 19 });
    const base = await visitsRange(f3.from, f3.to);
    if (my !== token || !map) return;
    const vs = visitsIn(base, f3.from, f3.to, f3).filter((v) => !manager || managerOfVisit(manager, v));
    if (f3.rep) focusRep = f3.rep;
    else if (!vs.some((v) => v.repId === focusRep)) focusRep = "";
    const shown = vs.filter((v) => !focusRep || v.repId === focusRep);
    const matched = shown.filter((v) => v.locationStatus === "matched").length;
    const activeReps = new Set(shown.map((v) => v.repId)).size;
    $("#m-sum", host).innerHTML = `
      <div class="ms"><b>${shown.length}</b><span>visits in period</span></div>
      <div class="ms"><b>${matched}</b><span>Inside zone</span></div>
      <div class="ms"><b>${shown.length - matched}</b><span>Needs review</span></div>
      <div class="ms"><b>${activeReps}</b><span>Active rep</span></div>
      ${trips.length ? `<div class="ms"><b>${trips.length}</b><span>Car trips</span></div>` : ""}`;
    const repIds = [...new Set(vs.map((v) => v.repId))];
    const repsInFilter = repsList().filter((r) => !f3.rep || r.id === f3.rep);
    $("#m-reps", host).innerHTML = repIds.length ? repIds.map((rid) => {
      const r = state.reps.get(rid);
      const cnt = vs.filter((v) => v.repId === rid).length;
      return `<button class="rep-chip ${focusRep === rid ? "on" : ""}" data-r="${rid}"><span class="dot" style="background:${colorOf(rid)}"></span>${esc(r?.name || rid)}<small>${cnt} Visit</small></button>`;
    }).join("") : `<small class="text-secondary">No visits in this period${repsInFilter.length ? "" : ""}.</small>`;
    $("#m-reps", host).onclick = (e) => {
      const c = e.target.closest("[data-r]");
      if (!c) return;
      focusRep = focusRep === c.dataset.r ? "" : c.dataset.r;
      this.render(host);
    };
    let tracking;
    const draw3 = (appearance) => {
      tracking = drawTracking(Leaflet(), map, shown, appearance, {
        layer: tracking?.layer,
        repName: (id) => state.reps.get(id)?.name,
        onVisit: openMapVisitDetails
      });
    };
    const points = shown.filter((v) => Number.isFinite(v.lat) && Number.isFinite(v.lng)).map((v) => [v.lat, v.lng]);
    const latest = (f3.rep || focusRep) && state.visits.find((v) => v.repId === (f3.rep || focusRep) && Number.isFinite(v.lat) && Number.isFinite(v.lng));
    setTrackingViewport(map, `dashboard:${f3.from}:${f3.to}:${f3.rep || focusRep || "all"}`, points, latest ? [latest.lat, latest.lng] : null);
    drawCarTrips(trips);
    setupMapStyle(Leaflet(), map, host, { draw: draw3, onError: (msg) => {
      $("#m-map-status", host).textContent = msg || "Map tiles could not load.";
    }, onReady: () => {
      $("#m-map-status", host).textContent = "";
    } });
    if (!points.length && !trips.length) $("#m-reps", host).insertAdjacentHTML("beforeend", `<small class="text-secondary">${latest ? "No points for this period. Centered on the rep's last recorded visit." : "No recorded GPS points for this filter."}</small>`);
    const legend = $(".sernova-map-legend", host);
    if (legend && trips.length) legend.insertAdjacentHTML("beforeend", `<span><b style="--dot:#7b3fa0"></b> Car expense trip</span>`);
    function drawCarTrips(list3) {
      const Lf = Leaflet();
      if (!Lf || !map) return;
      const layer = Lf.layerGroup().addTo(map);
      const pin = (label, color) => Lf.divIcon({ className: "car-trip-pin", iconSize: [26, 26], iconAnchor: [13, 13], html: `<span style="--pin:${color}">${label}</span>` });
      for (const t3 of list3) {
        const r = t3.r;
        const title = `${r.employeeName || "Rep"} \xB7 ${r.date || ""}${r.km ? ` \xB7 ${r.km} km` : ""}${r.amount ? ` \xB7 ${Math.round(Number(r.amount)).toLocaleString("en-US")} EGP` : ""}`;
        if (t3.from && t3.to) Lf.polyline([[t3.from.lat, t3.from.lng], [t3.to.lat, t3.to.lng]], { color: "#7b3fa0", weight: 3, opacity: 0.85, dashArray: "7 6", interactive: false }).addTo(layer);
        const add = (pt, label, color, place) => {
          if (!pt) return;
          const m = Lf.marker([pt.lat, pt.lng], { icon: pin(label, color), title: `${label} \xB7 ${title}`, alt: `${label} ${title}`, riseOnHover: true }).addTo(layer);
          m.bindPopup(`<b>${esc(label)}</b> \xB7 ${esc(title)}<br><span class="small">${esc(place || "")}</span>`);
        };
        add(t3.from, "A", "#7b3fa0", r.from);
        add(t3.to, "B", "#c62f3e", r.to);
      }
    }
  },
  destroy() {
    if (map) {
      map.remove();
      map = null;
    }
  }
};

// dash-page-reports.js
init_shared_firebase_config();
init_shared_fb();
var TYPES = {
  summary: "Comprehensive summary",
  daily: "Daily report",
  weekly: "Weekly report",
  monthly: "Monthly report",
  rep: "Rep performance report",
  area: "Area performance report",
  mismatch: "Mismatch visits report",
  late: "Late visits report",
  doctors: "Visited doctors report",
  plan: "Planned vs done report",
  expenses: "Expenses report",
  requests: "Customer requests report",
  leaves: "Leaves & time off report",
  events: "Events report",
  movement: "Movement & distance report",
  products: "Products report",
  activity: "Activity log"
};
var st = { type: "summary", date: today(), from: "", to: "", rep: "", area: "", manager: "", doctor: "", product: "", status: "" };
var allowedTypes = () => Object.keys(TYPES).filter((k) => can2("reports", k));
var typesNow = () => {
  const L2 = allowedTypes();
  return L2.length ? L2 : Object.keys(TYPES);
};
function range() {
  if (st.from || st.to) {
    const a = st.from || st.to, b = st.to || st.from;
    return [a, b];
  }
  const d = st.date;
  if (st.type === "daily") return [d, d];
  if (st.type === "weekly") {
    const w = weekStartOf(d);
    return [w, addDays(w, 5)];
  }
  if (st.type === "monthly") {
    const f4 = d.slice(0, 8) + "01", e = new Date(+d.slice(0, 4), +d.slice(5, 7), 0);
    return [f4, `${e.getFullYear()}-${String(e.getMonth() + 1).padStart(2, "0")}-${String(e.getDate()).padStart(2, "0")}`];
  }
  const m = d.slice(0, 8) + "01";
  return [m, d];
}
var num2 = (v) => {
  const n = Number(String(v == null ? "" : v).replace(/,/g, ""));
  return isFinite(n) ? n : 0;
};
var money = (n) => num2(n) ? num2(n).toLocaleString("en-US", { maximumFractionDigits: 2 }) : "0";
var stamp = (v) => {
  try {
    const t2 = v && v.toDate ? v.toDate() : new Date(v || 0);
    return t2.getTime() || 0;
  } catch (e) {
    return 0;
  }
};
var dayOf = (v) => {
  const t2 = stamp(v);
  if (!t2) return "";
  const d = new Date(t2);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};
var dtOf = (v) => {
  const t2 = stamp(v);
  return t2 ? new Date(t2).toLocaleString("en-GB", { day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" }) : "\u2014";
};
var inRange = (k, a, b) => !!k && k >= a && k <= b;
var STATUS2 = { approved: "Approved", rejected: "Rejected", pending: "Pending" };
async function loadKind(kind) {
  try {
    return await managerRequestRows(kind, "settings", { managerId: state.me?.role === "supervisor" ? state.uid : "" });
  } catch (e) {
    return [];
  }
}
var vrow = (v) => [v.dayKey, fmtTime(v.deviceTime), v.repName, v.doctorName, v.area, VISIT_KIND[v.kind], VISIT_TYPE[v.visitType] || VISIT_TYPE.single, v.withManager || "\u2014", LOC_STATUS[v.locationStatus]?.label, fmtDist(v.refDistance), (v.products || []).join(", "), v.notes];
var VH = ["Date", "Time", "Rep", "Doctor", "Area", "Type", "Single/Double", "Accompanying manager", "Location status", "Distance", "Products", "Notes"];
var RSH = ["Rep", "Planned", "Done", "Completion rate", "Total visits", "Late", "Mismatch"];
async function build() {
  const [from, to] = range(), t2 = today(), f4 = { rep: st.rep, area: st.area };
  const mgr = state.managers.find((m) => managerValue(m) === st.manager);
  const base = await visitsRange(from, to);
  const vsAll = base.filter((v) => inRange(v.dayKey, from, to));
  let vs = vsAll.filter((v) => repOk(f4, v) && (!f4.area || v.area === f4.area) && (!mgr || managerOfVisit(mgr, v)));
  if (st.doctor) vs = vs.filter((v) => v.doctorId === st.doctor);
  if (st.product) vs = vs.filter((v) => (v.products || []).some((p) => String(p).toLowerCase().includes(String(st.product).toLowerCase())));
  const plans2 = await plansRange(from, to);
  const reps = repsList();
  const repSummary = () => byRep(reps, plans2, vsAll, from, to, t2, f4).map((x2) => [x2.rep.name, x2.planned, x2.executed, x2.rate + "%", x2.visits, x2.overdue, x2.mismatch]);
  const filterNote = [st.rep ? `rep: ${reps.find((r) => r.id === st.rep)?.name || st.rep}` : "", st.area ? `area: ${st.area}` : "", st.doctor ? `doctor: ${state.doctors.get(st.doctor)?.name || st.doctor}` : "", st.product ? `product: ${st.product}` : "", st.status ? `status: ${STATUS2[st.status] || st.status}` : ""].filter(Boolean).join(" \xB7 ");
  const withNote = (parts) => parts.map((p) => ({ ...p, note: filterNote }));
  const kindFilter = (rows2) => rows2.filter((r) => inRange(dayOf(r.date || r.createdAt || r.from), from, to)).filter((r) => !st.status || String(r.status || "pending") === st.status).filter((r) => !st.rep || r.repId === st.rep || String(r.employeeName || "") === String(reps.find((x2) => x2.id === st.rep)?.name || "")).filter((r) => !mgr || String(r.managerId || "") === String(state.uid || "") || true);
  switch (st.type) {
    case "summary": {
      const s = summarize(plans2, vsAll, from, to, t2, f4);
      const exp = kindFilter(await loadKind("expense")), car = kindFilter(await loadKind("carexpense"));
      const req = kindFilter(await loadKind("crequest")), lv = kindFilter(await loadKind("leave"));
      const totalExp = exp.reduce((a, r) => a + num2(r.cost), 0) + car.reduce((a, r) => a + num2(r.cost), 0);
      const appr = req.filter((r) => r.status === "approved");
      return { from, to, parts: withNote([
        { name: "Key numbers", headers: ["Indicator", "Value"], rows: [
          ["Planned visits", s.planned],
          ["Visits done", s.executed],
          ["Completion rate", s.rate + "%"],
          ["Total visits logged", s.visits.length],
          ["Mismatch visits", s.mismatch],
          ["Active reps", new Set(vsAll.map((v) => v.repId)).size],
          ["Expenses total (EGP)", money(totalExp)],
          ["Cost per visit (EGP)", s.visits.length ? money(totalExp / s.visits.length) : "\u2014"],
          ["Customer requests", req.length],
          ["Approved requests", appr.length],
          ["Requests value (EGP)", money(appr.reduce((a, r) => a + num2(r.cost), 0))],
          ["Leave requests", lv.length]
        ] },
        { name: "Reps summary", headers: RSH, rows: repSummary() },
        { name: "Visits", headers: VH, rows: vs.map(vrow) }
      ]) };
    }
    case "daily":
    case "weekly":
    case "monthly":
      if (mgr) return { from, to, parts: withNote([{ name: "Visits", headers: VH, rows: vs.map(vrow) }]) };
      return { from, to, parts: withNote([{ name: "Reps summary", headers: RSH, rows: repSummary() }, { name: "Visits", headers: VH, rows: vs.map(vrow) }]) };
    case "rep": {
      const days = dateRange(from, to);
      return { from, to, parts: withNote([
        { name: "Daily performance", headers: ["Day", "Planned", "Done", "Percent", "Total visits", "Mismatch"], rows: days.map((d) => {
          const s2 = summarize(plans2, vsAll, d, d, t2, f4);
          return [d, s2.planned, s2.executed, s2.rate + "%", s2.visits.length, s2.mismatch];
        }) },
        { name: "Visits", headers: VH, rows: vs.map(vrow) }
      ]) };
    }
    case "area": {
      const m = /* @__PURE__ */ new Map();
      vs.forEach((v) => {
        const a = v.area || "Not set";
        const o = m.get(a) || { v: 0, docs: /* @__PURE__ */ new Set(), reps: /* @__PURE__ */ new Set(), mm: 0 };
        o.v++;
        o.docs.add(v.doctorId);
        o.reps.add(v.repId);
        if (v.locationStatus === "mismatch") o.mm++;
        m.set(a, o);
      });
      return { from, to, parts: withNote([{ name: "Areas", headers: ["Area", "Visits", "Doctors visited", "Reps", "Mismatch", "Mismatch rate"], rows: [...m.entries()].sort((a, b) => b[1].v - a[1].v).map(([a, o]) => [a, o.v, o.docs.size, o.reps.size, o.mm, pct(o.mm, o.v) + "%"]) }]) };
    }
    case "mismatch":
      return { from, to, parts: withNote([{ name: "Mismatch", headers: [...VH.slice(0, 9), "Distance from clinic", "GPS accuracy (m)", "Notes"], rows: vs.filter((v) => v.locationStatus === "mismatch").map((v) => [v.dayKey, fmtTime(v.deviceTime), v.repName, v.doctorName, v.area, VISIT_KIND[v.kind], VISIT_TYPE[v.visitType] || VISIT_TYPE.single, v.withManager || "\u2014", "Mismatch", fmtDist(v.refDistance), v.accuracy, v.notes]) }]) };
    case "late": {
      const done = doneKeySet(vsAll), items = plannedIn(plans2, from, to, f4).filter((i) => i.dayKey < t2 && !isDone(i, done));
      return { from, to, parts: withNote([
        { name: "Missed visits not done", headers: ["Plan date", "Rep", "Doctor", "Area", "Days late"], rows: items.map((i) => [i.dayKey, i.repName, i.doctorName, i.area, Math.round((new Date(t2) - new Date(i.dayKey)) / 864e5)]) },
        { name: "Visits done late", headers: VH, rows: vs.filter((v) => v.kind === "late").map(vrow) }
      ]) };
    }
    case "doctors": {
      const m = /* @__PURE__ */ new Map();
      vs.forEach((v) => {
        const o = m.get(v.doctorId) || { v, n: 0 };
        o.n++;
        if ((v.deviceTime || "") > (o.v.deviceTime || "")) o.v = v;
        m.set(v.doctorId, o);
      });
      const notVisited = [...state.doctors.values()].filter((d) => !m.has(d.id) && repOk(f4, d) && (!f4.area || d.area === f4.area));
      return { from, to, parts: withNote([
        { name: "Visited", headers: ["Doctor", "Specialty", "Area", "Rep", "Visits", "Last visit"], rows: [...m.values()].sort((a, b) => b.n - a.n).map((o) => [o.v.doctorName, o.v.specialty || "", o.v.area, o.v.repName, o.n, o.v.dayKey]) },
        { name: "Not visited in this period", headers: ["Doctor", "Specialty", "Area", "Rep"], rows: notVisited.map((d) => [d.name, d.specialty || "", d.area, state.reps.get(d.repId)?.name || d.repName || "Unassigned"]) }
      ]) };
    }
    case "plan": {
      const done = doneKeySet(vsAll), items = plannedIn(plans2, from, to, f4);
      const vOf = /* @__PURE__ */ new Map();
      vsAll.forEach((v) => {
        if (v.planDate) vOf.set(v.repId + "|" + v.planDate + "|" + v.doctorId, v);
      });
      return { from, to, parts: withNote([
        {
          name: "Planned vs done",
          headers: ["Plan date", "Rep", "Doctor", "Area", "Status", "Done at", "Location status"],
          rows: items.sort((a, b) => S(a.dayKey).localeCompare(S(b.dayKey))).map((i) => {
            const v = vOf.get(i.repId + "|" + i.dayKey + "|" + i.doctorId);
            return [i.dayKey, i.repName, i.doctorName, i.area, v ? v.kind === "late" ? "Done late" : "Done" : i.dayKey < t2 ? "Not done (late)" : i.dayKey === t2 ? "Today" : "Upcoming", v ? fmtTime(v.deviceTime) : "\u2014", v ? LOC_STATUS[v.locationStatus]?.label : "\u2014"];
          })
        },
        { name: "Reps summary", headers: RSH, rows: repSummary() }
      ]) };
    }
    case "expenses": {
      const ex = kindFilter(await loadKind("expense")), car = kindFilter(await loadKind("carexpense"));
      const map2 = /* @__PURE__ */ new Map();
      const add = (rows3, kind) => rows3.forEach((r) => {
        const name = r.employeeName || state.reps.get(r.repId)?.name || "\u2014";
        const o = map2.get(name) || { exN: 0, exS: 0, carN: 0, carS: 0, repId: r.repId };
        if (kind === "car") {
          o.carN++;
          o.carS += num2(r.cost);
        } else {
          o.exN++;
          o.exS += num2(r.cost);
        }
        map2.set(name, o);
      });
      add(ex, "expense");
      add(car, "car");
      const visitsByRep = /* @__PURE__ */ new Map();
      vs.forEach((v) => visitsByRep.set(v.repName, (visitsByRep.get(v.repName) || 0) + 1));
      const rows2 = [...map2.entries()].sort((a, b) => b[1].exS + b[1].carS - (a[1].exS + a[1].carS)).map(([name, o]) => {
        const v = visitsByRep.get(name) || 0, tot = o.exS + o.carS;
        return [name, o.exN, money(o.exS), o.carN, money(o.carS), money(tot), v, v ? money(tot / v) : "\u2014"];
      });
      const totAll = [...map2.values()].reduce((a, o) => a + o.exS + o.carS, 0);
      return { from, to, parts: withNote([
        { name: "Expenses by rep", headers: ["Rep", "Expenses", "Expenses (EGP)", "Car expenses", "Car (EGP)", "Total (EGP)", "Visits", "Cost per visit"], rows: rows2 },
        { name: "Detail", headers: ["Date", "Rep", "Kind", "Type", "Amount (EGP)", "Status", "Notes"], rows: [
          ...ex.map((r) => [dayOf(r.date || r.createdAt), r.employeeName || "\u2014", "Expense", r.type || "\u2014", money(r.cost), STATUS2[r.status] || "Pending", r.description || r.notes || ""]),
          ...car.map((r) => [dayOf(r.date || r.createdAt), r.employeeName || "\u2014", "Car expense", r.type || "\u2014", money(r.cost), STATUS2[r.status] || "Pending", r.description || r.notes || ""])
        ].sort((a, b) => String(b[0]).localeCompare(String(a[0]))) },
        { name: "Totals", headers: ["Indicator", "Value"], rows: [["Total expenses (EGP)", money(totAll)], ["Visits in period", vs.length], ["Average cost per visit (EGP)", vs.length ? money(totAll / vs.length) : "\u2014"]] }
      ]) };
    }
    case "requests": {
      const rq = kindFilter(await loadKind("crequest"));
      const map2 = /* @__PURE__ */ new Map();
      rq.forEach((r) => {
        const name = r.employeeName || state.reps.get(r.repId)?.name || "\u2014";
        const o = map2.get(name) || { n: 0, ap: 0, pe: 0, rj: 0, val: 0 };
        o.n++;
        if (r.status === "approved") {
          o.ap++;
          o.val += num2(r.cost);
        } else if (r.status === "rejected") o.rj++;
        else o.pe++;
        map2.set(name, o);
      });
      const visitsByRep = /* @__PURE__ */ new Map();
      vs.forEach((v) => visitsByRep.set(v.repName, (visitsByRep.get(v.repName) || 0) + 1));
      const rows2 = [...map2.entries()].sort((a, b) => b[1].n - a[1].n).map(([name, o]) => {
        const v = visitsByRep.get(name) || 0;
        return [name, o.n, o.ap, o.pe, o.rj, money(o.val), v, v ? money(o.val / v) : "\u2014"];
      });
      const totVal = [...map2.values()].reduce((a, o) => a + o.val, 0);
      return { from, to, parts: withNote([
        { name: "Requests by rep", headers: ["Rep", "Requests", "Approved", "Pending", "Rejected", "Approved value (EGP)", "Visits", "Value per visit"], rows: rows2 },
        { name: "Detail", headers: ["Date", "Rep", "Customer", "Type", "Mobile", "Budget (EGP)", "Target date", "Status"], rows: rq.sort((a, b) => stamp(b.createdAt) - stamp(a.createdAt)).map((r) => [dayOf(r.date || r.createdAt), r.employeeName || "\u2014", r.customerName || r.cust || "\u2014", r.type || "\u2014", r.mobile || "\u2014", money(r.cost), r.targetDate || "\u2014", STATUS2[r.status] || "Pending"]) },
        { name: "Totals", headers: ["Indicator", "Value"], rows: [["Total requests", rq.length], ["Approved", rq.filter((r) => r.status === "approved").length], ["Approved value (EGP)", money(totVal)], ["Visits in period", vs.length]] }
      ]) };
    }
    case "leaves": {
      const lv = kindFilter(await loadKind("leave")), to2 = kindFilter(await loadKind("timeoff"));
      const rows2 = (kind) => kind.map((r) => [r.employeeName || state.reps.get(r.repId)?.name || "\u2014", r.type || "\u2014", r.from || r.date || "\u2014", r.to || r.date || "\u2014", r.reason || r.description || "", STATUS2[r.status] || "Pending"]);
      const H = ["Person", "Type", "From", "To", "Reason", "Status"];
      const all = [...lv, ...to2];
      const map2 = /* @__PURE__ */ new Map();
      all.forEach((r) => {
        const name = r.employeeName || state.reps.get(r.repId)?.name || "\u2014";
        const o = map2.get(name) || { n: 0, ap: 0, pe: 0, rj: 0 };
        o.n++;
        if (r.status === "approved") o.ap++;
        else if (r.status === "rejected") o.rj++;
        else o.pe++;
        map2.set(name, o);
      });
      return { from, to, parts: withNote([
        { name: "Summary by person", headers: ["Person", "Requests", "Approved", "Pending", "Rejected"], rows: [...map2.entries()].sort((a, b) => b[1].n - a[1].n).map(([n, o]) => [n, o.n, o.ap, o.pe, o.rj]) },
        { name: "Leaves", headers: H, rows: rows2(lv) },
        { name: "Time off territory", headers: H, rows: rows2(to2) }
      ]) };
    }
    case "events": {
      const ev = kindFilter(await loadKind("event"));
      return { from, to, parts: withNote([
        { name: "Events", headers: ["Date", "Title", "Type", "Venue", "Event date", "Invitees", "Cost (EGP)", "Status"], rows: ev.sort((a, b) => String(a.date || "").localeCompare(String(b.date || ""))).map((r) => [dayOf(r.date || r.createdAt), r.title || "\u2014", r.type || "\u2014", r.venue || "\u2014", r.targetDate || r.eventDate || "\u2014", num2(r.count), money(r.cost), STATUS2[r.status] || "Pending"]) },
        { name: "Totals", headers: ["Indicator", "Value"], rows: [["Events", ev.length], ["Total invitees", ev.reduce((a, r) => a + num2(r.count), 0)], ["Total cost (EGP)", money(ev.reduce((a, r) => a + num2(r.cost), 0))]] }
      ]) };
    }
    case "movement": {
      const map2 = /* @__PURE__ */ new Map();
      vs.forEach((v) => {
        const o = map2.get(v.repName) || { n: 0, km: 0 };
        o.n++;
        o.km += num2(String(v.refDistance || "").replace(/[^\d.]/g, "")) || 0;
        map2.set(v.repName, o);
      });
      return { from, to, parts: withNote([
        { name: "Distance by rep", headers: ["Rep", "Visits", "Distance from clinic (sum)", "Average per visit"], rows: [...map2.entries()].sort((a, b) => b[1].n - a[1].n).map(([n, o]) => [n, o.n, fmtDist(o.km), fmtDist(o.n ? o.km / o.n : 0)]) },
        { name: "Movement log", headers: ["Date", "Rep", "Doctor", "Area", "Distance", "Location status", "Time"], rows: vs.map((v) => [v.dayKey, v.repName, v.doctorName, v.area, fmtDist(v.refDistance), LOC_STATUS[v.locationStatus]?.label || "\u2014", fmtTime(v.deviceTime)]) }
      ]) };
    }
    case "products": {
      const m = /* @__PURE__ */ new Map();
      vs.forEach((v) => (v.products || []).forEach((p) => {
        const o = m.get(p) || { visits: 0, reps: /* @__PURE__ */ new Set(), docs: /* @__PURE__ */ new Set() };
        o.visits++;
        o.reps.add(v.repId);
        o.docs.add(v.doctorId);
        m.set(p, o);
      }));
      return { from, to, parts: withNote([
        { name: "Products", headers: ["Product", "Visits", "Reps", "Doctors", "Share of visits"], rows: [...m.entries()].sort((a, b) => b[1].visits - a[1].visits).map(([p, o]) => [p, o.visits, o.reps.size, o.docs.size, pct(o.visits, vs.length) + "%"]) },
        { name: "Product detail", headers: ["Product", "Rep", "Visits"], rows: (() => {
          const x2 = /* @__PURE__ */ new Map();
          vs.forEach((v) => (v.products || []).forEach((p) => {
            const k = p + "|" + v.repName;
            x2.set(k, (x2.get(k) || 0) + 1);
          }));
          return [...x2.entries()].sort((a, b) => b[1] - a[1]).map(([k, n]) => {
            const [p, r] = k.split("|");
            return [p, r, n];
          });
        })() }
      ]) };
    }
    case "activity": {
      let logs = [];
      try {
        const snap = await (0, shared_fb_exports.getDocs)((0, shared_fb_exports.query)((0, shared_fb_exports.collection)(db, "logs"), (0, shared_fb_exports.orderBy)("at", "desc"), (0, shared_fb_exports.limit)(500)));
        logs = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      } catch (e) {
        logs = [];
      }
      const rows2 = logs.filter((l) => {
        const k = dayOf(l.at || l.createdAt);
        return !k || inRange(k, from, to);
      }).map((l) => [dtOf(l.at || l.createdAt), l.byName || l.userName || l.by || l.uid || "\u2014", l.action || "\u2014", typeof l.details === "object" ? Object.entries(l.details || {}).map(([k, v]) => `${k}=${v}`).join(", ") : String(l.details || "")]);
      return { from, to, parts: withNote([{ name: "Activity log", headers: ["When", "Who", "Action", "Details"], rows: rows2 }]) };
    }
  }
  return { from, to, parts: withNote([{ name: "Visits", headers: VH, rows: vs.map(vrow) }]) };
}
function refreshManagerFilter(host) {
  const mode = ["daily", "weekly", "monthly", "rep", "area", "mismatch", "expenses", "requests", "leaves", "events", "summary"].includes(st.type);
  const el = $("#rp-m", host);
  if (!el) return;
  el.closest("[data-manager-filter]").hidden = !mode;
  if (!mode || !state.managers.some((m) => managerValue(m) === st.manager)) st.manager = "";
  const html = managerOptions(state.managers, st.manager);
  if (el.dataset.roster !== html) {
    el.innerHTML = html;
    el.dataset.roster = html;
  }
  el.value = st.manager;
}
async function ensureLib(src, name) {
  if (window[name]) return window[name];
  await new Promise((res, rej) => {
    const s = document.createElement("script");
    s.src = src;
    s.onload = res;
    s.onerror = () => rej(new Error("Could not load " + src));
    document.head.appendChild(s);
  });
  if (!window[name]) throw new Error("Could not load " + src);
  return window[name];
}
async function snapCanvas(node) {
  const h2c = await ensureLib("./vendor/html2canvas.min.js?v=6.203", "html2canvas");
  return h2c(node, { backgroundColor: "#ffffff", scale: 2, useCORS: true, logging: false });
}
async function exportPng(node, name) {
  const c = await snapCanvas(node);
  const a = document.createElement("a");
  a.href = c.toDataURL("image/png");
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
}
async function exportPdf(node, name) {
  const c = await snapCanvas(node);
  const lib = await ensureLib("./vendor/jspdf.umd.min.js?v=6.203", "jspdf");
  const { jsPDF } = lib;
  const pdf = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });
  const pw = 210, ph = 297, margin = 8, iw = pw - margin * 2;
  const pagePx = Math.floor(c.width * (ph - margin * 2) / iw);
  let y = 0, first = true;
  while (y < c.height) {
    const h = Math.min(pagePx, c.height - y);
    const slice = document.createElement("canvas");
    slice.width = c.width;
    slice.height = h;
    slice.getContext("2d").drawImage(c, 0, y, c.width, h, 0, 0, c.width, h);
    if (!first) pdf.addPage();
    pdf.addImage(slice.toDataURL("image/jpeg", 0.92), "JPEG", margin, margin, iw, h * iw / c.width);
    y += pagePx;
    first = false;
  }
  pdf.save(name);
}
var dash_page_reports_default = {
  title: "Reports center",
  async render(host) {
    if (!isReady("reps", "doctors")) {
      host.innerHTML = skeleton(2);
      return;
    }
    if (host.dataset.built === "1" && host.querySelector("#rp-out")) {
      refreshManagerFilter(host);
      return;
    }
    if (!typesNow().includes(st.type)) st.type = typesNow()[0];
    host.dataset.built = "1";
    const docOpts = [...state.doctors.values()].map((d) => ({ v: d.id, label: d.name, sub: [d.specialty, d.area].filter(Boolean).join(" \xB7 ") })).sort((a, b) => a.label.localeCompare(b.label));
    const prodOpts = [...state.products.values()].map((p) => ({ v: p.name, label: p.name }));
    host.innerHTML = `<div class="card-x"><div class="filters">
      <div style="flex:2"><label>Report</label><select id="rp-t" class="form-select">${typesNow().map((k) => `<option value="${k}" ${st.type === k ? "selected" : ""}>${TYPES[k]}</option>`).join("")}</select></div>
      <div><label>From</label><input type="date" id="rp-f" class="form-control" value="${st.from || ""}"></div>
      <div><label>To</label><input type="date" id="rp-to" class="form-control" value="${st.to || ""}"></div>
      <div><label>Quick date</label><input type="date" id="rp-d" class="form-control" value="${st.date}"></div>
      <div data-manager-filter><label for="rp-m">Manager</label><select id="rp-m" class="form-select"></select></div>
      <div><label>Rep</label>${picker({ id: "rp-r", allLabel: "All", value: st.rep || "", placeholder: "Type a rep name", items: repsList().map((r) => ({ v: r.id, label: r.name, sub: [r.code, r.area].filter(Boolean).join(" \xB7 ") })) })}</div>
      <div><label>Area</label><select id="rp-a" class="form-select"><option value="">All</option>${areasList().map((a) => `<option ${st.area === a ? "selected" : ""}>${esc(a)}</option>`).join("")}</select></div>
      <div><label>Doctor</label>${picker({ id: "rp-doc", allLabel: "All", value: st.doctor || "", placeholder: "Type a doctor name", items: docOpts })}</div>
      <div><label>Product</label>${picker({ id: "rp-p", allLabel: "All", value: st.product || "", placeholder: "Type a product name", items: prodOpts })}</div>
      <div><label>Status</label><select id="rp-s" class="form-select"><option value="">All</option>${Object.entries(STATUS2).map(([k, v]) => `<option value="${k}" ${st.status === k ? "selected" : ""}>${v}</option>`).join("")}</select></div>
      <div style="flex:none"><button class="btn btn-gold px-4" id="rp-go"><i class="bi bi-bar-chart ms-1"></i> View report</button></div></div>
      <div class="small text-secondary mt-2" id="rp-hint"></div></div><div id="rp-out">${empty("bi-file-earmark-bar-graph", "Choose a report then press View report")}</div>`;
    const hint = () => {
      const [a, b] = range();
      $("#rp-hint", host).textContent = `Period: ${a} to ${b}${st.from || st.to ? " (custom)" : ""}`;
    };
    hint();
    refreshManagerFilter(host);
    $("#rp-m", host).onchange = (e) => {
      st.manager = e.target.value;
    };
    ["rp-t", "rp-d", "rp-a", "rp-s", "rp-f", "rp-to"].forEach((id) => $("#" + id, host).onchange = () => {
      st.type = $("#rp-t", host).value;
      st.date = $("#rp-d", host).value || st.date;
      st.rep = $("#rp-r", host).value;
      st.area = $("#rp-a", host).value;
      st.from = $("#rp-f", host).value;
      st.to = $("#rp-to", host).value;
      st.status = $("#rp-s", host).value;
      refreshManagerFilter(host);
      hint();
    });
    bindPicker(host, "rp-r", (v) => {
      st.rep = v;
      hint();
    });
    bindPicker(host, "rp-doc", (v) => {
      st.doctor = v;
      hint();
    });
    bindPicker(host, "rp-p", (v) => {
      st.product = v;
      hint();
    });
    $("#rp-go", host).onclick = async () => {
      const out = $("#rp-out", host);
      out.innerHTML = skeleton(2);
      try {
        const rep = await build();
        const fname = `${TYPES[st.type].replace(/\s+/g, "-")}-${rep.from}`;
        out.innerHTML = `<div class="card-x" id="rp-sheet"><div class="d-flex justify-content-between align-items-center mb-3 flex-wrap gap-2"><h6 class="mb-0">${TYPES[st.type]} <small class="text-secondary">(${rep.from} to ${rep.to})</small></h6>
          <div class="d-flex gap-2 no-print">
            ${can2("actions", "export") && canAct2("reports", "export") ? `<button class="btn btn-navy" id="rp-x"><i class="bi bi-file-earmark-excel ms-1"></i> Excel</button>` : ""}
            ${can2("actions", "print") && canAct2("reports", "print") ? `<button class="btn btn-soft" id="rp-print"><i class="bi bi-printer ms-1"></i> Print A4</button><button class="btn btn-soft" id="rp-pdf"><i class="bi bi-file-earmark-pdf ms-1"></i> PDF</button>` : ""}
            ${can2("actions", "export") && canAct2("reports", "export") ? `<button class="btn btn-soft" id="rp-png"><i class="bi bi-image ms-1"></i> PNG</button>` : ""}
          </div></div>
          ${rep.parts.map((p, i) => `<h6 class="mt-3">${p.name} <span class="badge-soft b-navy">${p.rows.length}</span>${p.note ? ` <small class="text-secondary">${esc(p.note)}</small>` : ""}</h6><div id="rp-p${i}"></div>`).join("")}</div>`;
        rep.parts.forEach((p, i) => dataTable($("#rp-p" + i, out), p.headers.map((h, c) => ({ t: h, render: (r) => esc(r[c] ?? ""), val: (r) => r[c] })), p.rows, { pageSize: 30 }));
        const xb = $("#rp-x", out);
        if (xb) xb.onclick = () => exportXlsx(`${fname}.xlsx`, rep.parts);
        const pb = $("#rp-print", out);
        if (pb) pb.onclick = () => printReport({ title: TYPES[st.type], meta: [periodLine(rep.from, rep.to)], parts: rep.parts, brand: state.branding });
        const db2 = $("#rp-pdf", out);
        if (db2) db2.onclick = async () => {
          db2.disabled = true;
          try {
            await exportPdf($("#rp-sheet", out), `${fname}.pdf`);
          } catch (e) {
            alert("PDF: " + e.message);
          }
          db2.disabled = false;
        };
        const gb = $("#rp-png", out);
        if (gb) gb.onclick = async () => {
          gb.disabled = true;
          try {
            await exportPng($("#rp-sheet", out), `${fname}.png`);
          } catch (e) {
            alert("PNG: " + e.message);
          }
          gb.disabled = false;
        };
      } catch (e) {
        out.innerHTML = `<div class="alert alert-danger">Could not prepare the report: ${esc(e.message)}</div>`;
      }
    };
  }
};

// dash-page-settings.js
var dash_page_settings_default = {
  title: "Settings",
  async render(host) {
    if (host.dataset.built === "1" && host.querySelector("#br-name")) return;
    host.dataset.built = "1";
    host.innerHTML = `<div class="row g-3">
      <div class="col-12 col-lg-6"><div class="card-x h-100">
        <h6 class="mb-1">Company identity</h6>
        <p class="small text-secondary mb-3">Shown on the login screens, the top of the app and printed reports.</p>
        <label class="form-label" for="br-name">Company / app name</label>
        <input id="br-name" class="form-control" maxlength="60" value="${esc(state.branding.name)}" placeholder="Example: Sernova Pharma">
        <label class="form-label mt-2" for="br-file">Logo (PNG or JPG, compressed automatically)</label>
        <input type="file" id="br-file" accept="image/*" class="form-control">
        <div class="d-flex align-items-center justify-content-between gap-3 mt-3">
          <span id="br-prev">${state.branding.logo ? `<img src="${state.branding.logo}" alt="" style="max-height:52px;max-width:104px;object-fit:contain;border:1px solid var(--line);border-radius:8px;padding:4px">` : '<span class="text-secondary small">No saved logo</span>'}</span>
          <button class="btn btn-gold" id="br-save"><i class="bi bi-check2 ms-1"></i> Save identity</button>
        </div>
        <small class="text-secondary d-block mt-2">An empty file field keeps the current logo. <a href="#" id="br-clear">Remove logo</a></small>
      </div></div>
      <div class="col-12 col-lg-6"><div class="card-x h-100">
        <h6 class="mb-1">Enabled sections</h6>
        <p class="small text-secondary mb-2">Applies to the dashboard and the matching sections in the rep app. Turning one off does not delete records.</p>
        <div class="row g-2">${SECTION_FLAGS.map(([key, label]) => `<div class="col-12"><label class="form-check mb-0"><input class="form-check-input" type="checkbox" data-section-key="${key}" ${sectionEnabled(key) ? "checked" : ""}> <span class="form-check-label">${label}</span></label></div>`).join("")}</div>
        <button class="btn btn-gold mt-3" type="button" id="sections-save">Save enabled sections</button>
      </div></div>
      <div class="col-12"><div class="card-x">
        <div class="d-flex align-items-center justify-content-between gap-3 flex-wrap">
          <div><h6 class="mb-1">My password</h6><p class="small text-secondary mb-0">Change the password you sign in with. It is never mandatory, and nothing else depends on it.</p></div>
          <button class="btn btn-soft" id="my-pw"><i class="bi bi-key ms-1"></i> Change my password</button>
        </div>
      </div></div>
      <div class="card-x mt-3" id="sweep-card">
        <h6 class="mb-1">Account cleanup</h6>
        <p class="small text-secondary mb-2">Removes orphan sign-in accounts that have no record behind them. It reads the whole account data, so it runs by itself once a day \u2014 press here to run it now.</p>
        <button class="btn btn-soft" id="sweep-now"><i class="bi bi-arrow-repeat ms-1"></i> Run cleanup now</button>
        <button class="btn btn-soft ms-2" id="cache-reset"><i class="bi bi-cloud-arrow-down ms-1"></i> Full refresh from the server</button>
        <div class="small text-secondary mt-1">Clears the copy saved on this device and downloads everything again. Use it if numbers ever look out of date.</div>
        <div class="small text-secondary mt-2" id="sweep-msg">Last run: ${lastSweepDay() || "never"}</div>
      </div>
      <div id="acct-leftovers"></div>
      <div id="db-junk"></div>
    </div>`;
    const pwBtn = $("#my-pw", host);
    if (pwBtn) pwBtn.onclick = () => modal(
      "Change my password",
      `<div class="row g-2">
        <div class="col-12"><label class="form-label">New password (at least ${PASSWORD_MIN} characters)</label><input id="mpw1" type="password" maxlength="128" autocomplete="new-password" class="form-control"></div>
        <div class="col-12"><label class="form-label">Confirm new password</label><input id="mpw2" type="password" maxlength="128" autocomplete="new-password" class="form-control"></div>
        <div id="mpw-msg" class="small text-danger" role="alert"></div></div>`,
      {
        footer: `<button class="btn btn-gold px-4" id="mpw-ok">Save</button>`,
        onMount: (w, api) => {
          const msg = (t2) => {
            const m = $("#mpw-msg", w);
            if (m) m.textContent = t2 || "";
          };
          $("#mpw-ok", w).onclick = async () => {
            const b = $("#mpw-ok", w);
            const n = $("#mpw1", w).value || "", n2 = $("#mpw2", w).value || "";
            const problem = passwordProblem(n);
            if (problem) return msg(problem);
            if (n !== n2) return msg("The two passwords do not match");
            b.disabled = true;
            msg("");
            try {
              await changeOwnPassword(n);
              const mark = await markOwnPasswordChanged(n);
              api.close();
              toast2(mark && mark.ok === false ? "Password changed, but your profile could not be updated (" + (mark.error && (mark.error.code || mark.error.message) || "unknown") + ")" : "Password changed", mark && mark.ok === false ? "err" : "ok", 9e3);
            } catch (e) {
              b.disabled = false;
              msg(errText(e) || "Could not change the password");
            }
          };
        }
      }
    );
    const sw = $("#sweep-now", host);
    if (sw) sw.onclick = async () => {
      if (denyAct("settings", "edit")) return;
      const msg = $("#sweep-msg", host);
      sw.disabled = true;
      if (msg) msg.textContent = "Running\u2026";
      try {
        await autoSweep({ force: true });
        if (msg) msg.textContent = "Last run: " + (lastSweepDay() || "never");
        toast2("Cleanup checked", "ok");
      } catch (x2) {
        if (msg) msg.textContent = "Could not run the cleanup";
        toast2(x2.message || String(x2), "err");
      } finally {
        sw.disabled = false;
      }
    };
    const cr = $("#cache-reset", host);
    if (cr) cr.onclick = async () => {
      if (denyAct("settings", "edit")) return;
      cr.disabled = true;
      try {
        const m = await Promise.resolve().then(() => (init_shared_cache(), shared_cache_exports));
        await m.wipeCache();
        toast2("Cache cleared \u2014 reloading", "ok");
        setTimeout(() => location.reload(), 700);
      } catch (x2) {
        cr.disabled = false;
        toast2(x2.message || String(x2), "err");
      }
    };
    $("#sections-save", host).onclick = async (e) => {
      if (denyAct("settings", "edit")) return;
      const button = e.currentTarget;
      button.disabled = true;
      try {
        await saveSections(Object.fromEntries($$("[data-section-key]", host).map((input) => [input.dataset.sectionKey, input.checked])));
        toast2("Section settings saved", "ok");
      } catch (err) {
        toast2(errText(err), "err");
      } finally {
        button.disabled = false;
      }
    };
    let brLogo = state.branding.logo;
    $("#br-file", host).onchange = async (e) => {
      const f4 = e.target.files && e.target.files[0];
      if (!f4) return;
      try {
        brLogo = await compressLogo(f4);
        $("#br-prev", host).innerHTML = `<img src="${brLogo}" alt="" style="max-height:56px;max-width:110px;object-fit:contain;border:1px solid var(--line);border-radius:8px;padding:4px">`;
      } catch (x2) {
        toast2("Could not read image", "err");
      }
    };
    $("#br-clear", host).onclick = (e) => {
      e.preventDefault();
      brLogo = "";
      $("#br-prev", host).innerHTML = '<span class="text-secondary small">The logo will be removed on save</span>';
    };
    const leftHost = $("#acct-leftovers", host);
    if (leftHost) {
      const paintLeftovers = async () => {
        let info = null;
        try {
          info = await accountLeftovers();
        } catch (e) {
          info = null;
        }
        if (!info || !info.leftovers.length) {
          leftHost.innerHTML = "";
          return;
        }
        leftHost.innerHTML = `<div class="card-x"><h6>Leftover account records</h6>
          <p class="small text-secondary mb-2">The database holds <b>${info.total}</b> account records, and <b>${info.leftovers.length}</b> of them belong to sign-in accounts that no longer exist. They are leftovers from deletions made before the automatic deletion service existed. Removing them deletes the old sign-in account from Firebase Authentication first, then the record.</p>
          <button class="btn btn-soft text-danger" id="acct-purge"><i class="bi bi-eraser ms-1"></i> Clean up ${info.leftovers.length} leftover record${info.leftovers.length === 1 ? "" : "s"}</button>
          <div id="acct-purge-msg" class="small mt-2"></div></div>`;
        const btn = $("#acct-purge", leftHost);
        if (btn) btn.onclick = async () => {
          const msg = $("#acct-purge-msg", leftHost);
          if (!await confirmBox(`Remove <b>${info.leftovers.length}</b> leftover account record${info.leftovers.length === 1 ? "" : "s"}?<br><span class="small">Their sign-in accounts are deleted from Firebase Authentication first. Records that still belong to a live account are not touched.</span>`, "Clean up", true)) return;
          btn.disabled = true;
          if (msg) msg.textContent = "Working\u2026";
          const out = await purgeAccountLeftovers((n, total) => {
            if (msg) msg.textContent = `Working\u2026 ${n}/${total}`;
          });
          if (out.stopped === "not-configured") {
            if (msg) msg.innerHTML = `<span class="text-danger">The deletion service is not set up yet, so nothing was removed. Do the setup steps first.</span>`;
            btn.disabled = false;
            return;
          }
          toast2(`Cleaned up ${out.removed} account record${out.removed === 1 ? "" : "s"}${out.kept ? ` \xB7 ${out.kept} kept` : ""}`, out.kept ? "inf" : "ok", 9e3);
          await paintLeftovers();
        };
      };
      paintLeftovers();
    }
    const junkHost = $("#db-junk", host);
    if (junkHost) {
      const paintJunk = async () => {
        let plan = null;
        try {
          plan = await dbJunkScan();
        } catch (e) {
          plan = null;
        }
        if (!plan || !plan.total) {
          junkHost.innerHTML = "";
          return;
        }
        const rows2 = [
          ["devices", "Old device records (the same browser's previous notification tokens, newest one kept)", plan.devices.length],
          ["loginIndex", "Login index entries duplicated in lower case", plan.loginIndex.length],
          ["notifs", `Notifications older than ${DB_WINDOWS.notifs} days`, plan.notifs.length],
          ["outbox", `Outbox rows older than ${DB_WINDOWS.outbox} days`, plan.outbox.length],
          ["logs", `Operation log rows older than ${DB_WINDOWS.logs} days`, plan.logs.length]
        ].filter((r) => r[2] > 0);
        junkHost.innerHTML = `<div class="card-x"><h6>Database cleanup</h6>
          <p class="small text-secondary mb-2">These records are leftovers, not live data. Nothing else is touched: employees, managers, doctors, visits, plans, products, login accounts and settings are never deleted here.</p>
          <ul class="small mb-2">${rows2.map((r) => `<li>${esc(r[1])}: <b>${r[2]}</b></li>`).join("")}</ul>
          <button class="btn btn-soft text-danger" id="db-clean"><i class="bi bi-eraser ms-1"></i> Clean up ${plan.total} record${plan.total === 1 ? "" : "s"}</button>
          <div id="db-clean-msg" class="small mt-2"></div></div>`;
        const btn = $("#db-clean", junkHost);
        if (btn) btn.onclick = async () => {
          const msg = $("#db-clean-msg", junkHost);
          const list3 = rows2.map((r) => `${r[2]} \xD7 ${esc(r[1])}`).join("<br>");
          if (!await confirmBox(`Delete these records?<br><span class="small">${list3}</span><br><span class="small text-secondary">Retention: notifications ${DB_WINDOWS.notifs} days, outbox ${DB_WINDOWS.outbox} days, logs ${DB_WINDOWS.logs} days. This cannot be undone.</span>`, "Clean up", true)) return;
          btn.disabled = true;
          if (msg) msg.textContent = "Working\u2026";
          try {
            const out = await dbJunkRun(plan, (n, t2) => {
              if (msg) msg.textContent = `Working\u2026 ${n}/${t2}`;
            });
            const total = out.devices + out.loginIndex + out.notifs + out.outbox + out.logs;
            toast2(`Cleaned up ${total} record${total === 1 ? "" : "s"}`, "ok", 8e3);
          } catch (e) {
            toast2(errText(e), "err");
          }
          await paintJunk();
        };
      };
      paintJunk();
    }
    $("#br-save", host).onclick = async () => {
      if (denyAct("settings", "edit")) return;
      const b = $("#br-save", host);
      b.disabled = true;
      try {
        await updateBranding({ name: $("#br-name", host).value, logo: brLogo });
        document.title = state.branding.name + " | Dashboard";
        window.dispatchEvent(new Event("pt-brand"));
        toast2("Company identity saved", "ok");
      } catch (x2) {
        toast2(errText(x2), "err");
      }
      b.disabled = false;
    };
  }
};

// dash-page-bplans.js
init_shared_firebase_config();
init_shared_fb();
var S4 = (v) => v == null ? "" : String(v);
var isAdmin = () => state.me?.role !== "supervisor";
var nc = (v) => S4(v).trim().toUpperCase();
var DAY_EN = { sat: "Saturday", sun: "Sunday", mon: "Monday", tue: "Tuesday", wed: "Wednesday", thu: "Thursday" };
var COL = "plans";
var STATUS3 = {
  approved: { t: "Approved", c: "b-success" },
  submitted: { t: "Awaiting approval", c: "b-gold" },
  draft: { t: "Draft at rep", c: "b-secondary" },
  none: { t: "Not submitted", c: "b-danger" }
};
var fmtDT = (ts) => {
  const d = toDate(ts);
  return d ? `${d.toLocaleDateString(dateLoc(), { day: "numeric", month: "short" })}, ${fmtTime(ts)}` : "\u2014";
};
var stOf = (p) => p && STATUS3[S4(p.status)] || STATUS3.none;
var badge = (p) => {
  const s = stOf(p);
  return `<span class="badge-soft ${s.c}">${s.t}</span>`;
};
var dayOf2 = (p, k) => p && p.days && p.days[k] || null;
var num3 = (v) => {
  const n = Number(v);
  return isFinite(n) && n > 0 ? n : 0;
};
var dayVisits = (d) => Array.isArray(d) ? d.length : d ? num3(d.amVisits) + num3(d.pmVisits) : 0;
var visitsOf = (p) => DAYS.reduce((n, d) => n + dayVisits(dayOf2(p, d.key)), 0);
var hasPlan = (p) => !!p && DAYS.some((d) => {
  const v = dayOf2(p, d.key);
  return Array.isArray(v) ? v.length > 0 : !!v;
});
var dayState = (d) => {
  if (!d) return "none";
  if (Array.isArray(d)) return d.length ? "ok" : "none";
  const amP = num3(d.amVisits) > 0 || S4(d.amStart) || S4(d.amEnd);
  const pmP = num3(d.pmVisits) > 0 || S4(d.pmStart) || S4(d.pmEnd);
  if (!amP && !pmP) return "none";
  const okAM = !amP || S4(d.amStart) && S4(d.amEnd);
  const okPM = !pmP || S4(d.pmStart) && S4(d.pmEnd);
  return okAM && okPM ? "ok" : "pend";
};
var confirmedDays = (p) => DAYS.filter((d) => dayState(dayOf2(p, d.key)) === "ok").length;
var pendingDays = (p) => DAYS.filter((d) => dayState(dayOf2(p, d.key)) === "pend").length;
var planVisitKeys = (plan) => DAYS.flatMap((d) => {
  const list3 = dayOf2(plan, d.key);
  return Array.isArray(list3) ? list3.map((x2) => ({ day: d.key, id: S4(x2.doctorId) })) : [];
});
function approvePatch(plan, { days = [], visits = [] } = {}) {
  const ad = /* @__PURE__ */ new Set([...plan.approvedDays || [], ...days]);
  const av = /* @__PURE__ */ new Set([...plan.approvedVisitIds || [], ...visits]);
  const map2 = { ...plan.approvedVisits || {} };
  let approved = 0;
  DAYS.forEach((d) => {
    const list3 = dayOf2(plan, d.key);
    if (!Array.isArray(list3) || !list3.length) return;
    const keep = list3.map((x2) => S4(x2.doctorId)).filter((id) => ad.has(d.key) || av.has(`${d.key}|${id}`));
    approved += keep.length;
    if (keep.length) map2[d.key] = keep;
    else delete map2[d.key];
  });
  const total = planVisitKeys(plan).length, all = total > 0 && approved >= total;
  return {
    patch: {
      approvedDays: [...ad],
      approvedVisitIds: [...av],
      approvedVisits: Object.keys(map2).length ? map2 : null,
      status: all ? "approved" : "submitted",
      partiallyApproved: !all && approved > 0,
      approvedCount: approved,
      approvedAt: (0, shared_fb_exports.serverTimestamp)(),
      approvedBy: state.uid || ""
    },
    approved,
    total,
    all
  };
}
function rejectPatch(plan, { days = [], visits = [] } = {}) {
  const rd = /* @__PURE__ */ new Set([...plan.rejectedDays || [], ...days]);
  const rv = /* @__PURE__ */ new Set([...plan.rejectedVisitIds || [], ...visits]);
  const ad = new Set((plan.approvedDays || []).filter((k) => !rd.has(k)));
  const av = new Set((plan.approvedVisitIds || []).filter((k) => !rv.has(k)));
  const map2 = { ...plan.approvedVisits || {} };
  rd.forEach((k) => {
    delete map2[k];
  });
  rv.forEach((k) => {
    const [d, id] = k.split("|");
    if (map2[d]) {
      map2[d] = map2[d].filter((x2) => x2 !== id);
      if (!map2[d].length) delete map2[d];
    }
  });
  let approved = 0;
  DAYS.forEach((d) => {
    const list3 = dayOf2(plan, d.key);
    if (!Array.isArray(list3)) return;
    approved += list3.filter((x2) => ad.has(d.key) || av.has(`${d.key}|${S4(x2.doctorId)}`)).length;
  });
  return {
    rejectedDays: [...rd],
    rejectedVisitIds: [...rv],
    approvedDays: [...ad],
    approvedVisitIds: [...av],
    approvedVisits: Object.keys(map2).length ? map2 : null,
    status: "draft",
    partiallyApproved: approved > 0,
    approvedCount: approved,
    reopenedAt: (0, shared_fb_exports.serverTimestamp)(),
    reopenedBy: state.uid || ""
  };
}
var ws2 = weekStartOf();
var plans = /* @__PURE__ */ new Map();
var loaded = false;
var loadErr = null;
var busy2 = false;
async function loadWeek(week) {
  const s = await (0, shared_fb_exports.getDocs)((0, shared_fb_exports.query)((0, shared_fb_exports.collection)(db, COL), (0, shared_fb_exports.where)("weekStart", "==", week)));
  const m = /* @__PURE__ */ new Map();
  s.docs.forEach((d) => {
    const v = { id: d.id, ...d.data() };
    m.set(S4(v.repId), v);
  });
  return m;
}
var rows = () => (ff.employees || []).map((e) => {
  const rep = [...state.reps.values()].find((r) => nc(r.code) && nc(r.code) === nc(e.code)) || null;
  return { e, rep, plan: rep ? plans.get(S4(rep.id)) || null : null };
});
var empById = (id) => (ff.employees || []).find((x2) => x2.id === id) || null;
function shellButtons() {
  return `<div class="d-flex align-items-center gap-2">
      <button class="btn btn-soft btn-sm" data-wk="-1" title="Previous week"><i class="bi bi-chevron-left"></i></button>
      <b class="plan-wk">${esc(fmtShortDate(ws2))} \u2013 ${esc(fmtShortDate(addDays(ws2, 5)))}</b>
      <button class="btn btn-soft btn-sm" data-wk="1" title="Next week"><i class="bi bi-chevron-right"></i></button>
      <button class="btn btn-soft btn-sm" data-wk="0">This week</button>
    </div>`;
}
function bindWeek(host) {
  $$("[data-wk]", host).forEach((b) => {
    b.onclick = async () => {
      const n = Number(b.dataset.wk);
      ws2 = n === 0 ? weekStartOf() : addDays(ws2, n * 7);
      await reload(host);
    };
  });
}
async function reload(host) {
  loaded = false;
  loadErr = null;
  draw(host);
  try {
    plans = await loadWeek(ws2);
  } catch (e) {
    loadErr = e;
    try {
      console.warn("plans load failed:", e && (e.code || e.message) || e);
    } catch (x2) {
    }
  }
  loaded = true;
  draw(host);
}
function drawList(host, arg) {
  if (!ffReady("employees")) {
    host.innerHTML = skeleton(4);
    return;
  }
  const list3 = rows();
  const withPlan = list3.filter((x2) => hasPlan(x2.plan));
  const approved = list3.filter((x2) => S4(x2.plan?.status) === "approved").length;
  const waiting = list3.filter((x2) => S4(x2.plan?.status) === "submitted").length;
  const missing = list3.length - withPlan.length;
  host.innerHTML = `
  ${loadErr ? `<div class="alert alert-warning py-2 small d-flex align-items-center justify-content-between gap-2"><span>This week's plans could not be loaded. Check the connection and try again.</span><button class="btn btn-soft btn-sm" id="bp-retry">Try again</button></div>` : ""}
  <div class="row g-3 mb-3">
    <div class="col-6 col-lg-3"><div class="kpi"><div class="ic"><i class="bi bi-calendar-week"></i></div><div><b>${withPlan.length}</b><span>Plans this week</span></div></div></div>
    <div class="col-6 col-lg-3"><div class="kpi ok"><div class="ic"><i class="bi bi-check2-circle"></i></div><div><b>${approved}</b><span>Approved</span></div></div></div>
    <div class="col-6 col-lg-3"><div class="kpi gd"><div class="ic"><i class="bi bi-hourglass-split"></i></div><div><b>${waiting}</b><span>Awaiting approval</span></div></div></div>
    <div class="col-6 col-lg-3"><div class="kpi bad"><div class="ic"><i class="bi bi-exclamation-circle"></i></div><div><b>${missing}</b><span>No plan yet</span></div></div></div>
  </div>
  <div class="card-x">
    <div class="d-flex align-items-center justify-content-between flex-wrap gap-2 mb-3">
      ${shellButtons()}
      <button class="btn btn-soft btn-sm" id="bp-approve-days" disabled title="Tick the days you approve, then press here"><i class="bi bi-check2-square ms-1"></i> Approve selected days</button>
      <span class="small text-secondary">${approved} of ${list3.length} plans approved</span>
    </div>
    <div id="bp-tbl"></div>
  </div>`;
  bindWeek(host);
  const rb = $("#bp-retry", host);
  if (rb) rb.onclick = async () => {
    rb.disabled = true;
    await reload(host);
  };
  if (!list3.length) {
    $("#bp-tbl", host).innerHTML = empty("bi-person-badge", "No employee records yet. Add them in Field Force \u2192 Employees.");
    return;
  }
  if (!loaded) {
    $("#bp-tbl", host).innerHTML = skeleton(2);
    return;
  }
  dataTable($("#bp-tbl", host), [
    { t: "Employee", render: (x2) => `<b>${esc(x2.e.name || "\u2014")}</b><div class="hint">${esc(x2.e.code || "")}</div>`, val: (x2) => S4(x2.e.name) },
    { t: "Job title", render: (x2) => esc(x2.e.title || "\u2014"), val: (x2) => S4(x2.e.title) },
    { t: "Manager", render: (x2) => esc(x2.e.manager || "\u2014"), val: (x2) => S4(x2.e.manager) },
    // عمود لكل يوم فيه تشيك بوكس: اعتماد أيام محددة من الجدول نفسه
    ...DAYS.map((d, i) => {
      const dk = planDayKey(ws2, i);
      return {
        t: `${(DAY_EN[d.key] || d.key).slice(0, 3)} <span class="hint">${esc(dk.slice(8))}</span>`,
        cls: "plan-day-col",
        render: (x2) => {
          const list22 = dayOf2(x2.plan, d.key);
          const n = Array.isArray(list22) ? list22.length : 0;
          if (!x2.plan || !n) return '<span class="text-secondary">\u2014</span>';
          const apprIds = x2.plan.approvedVisits?.[d.key] || [];
          const all = (x2.plan.approvedDays || []).includes(d.key) || apprIds.length >= n;
          const can3 = ["submitted", "approved"].includes(S4(x2.plan.status));
          const back = (x2.plan.rejectedDays || []).includes(d.key);
          const title = `${n} visit${n === 1 ? "" : "s"}${all ? " \xB7 approved" : ""}${back ? " \xB7 returned for editing" : ""}`;
          return `<input type="checkbox" class="plan-day-ck" data-plan="${esc(x2.plan.id)}" data-day="${esc(d.key)}" data-rep="${esc(x2.rep?.id || "")}" ${all ? "checked" : ""} ${can3 ? "" : "disabled"} title="${esc(title)}" aria-label="Approve ${esc(DAY_EN[d.key] || d.key)}">`;
        }
      };
    }),
    { t: "Status", render: (x2) => badge(x2.plan), val: (x2) => S4(x2.plan?.status || "none") },
    { t: "Visits count", render: (x2) => hasPlan(x2.plan) ? `<b>${visitsOf(x2.plan)}</b>` : "\u2014", val: (x2) => visitsOf(x2.plan) },
    { t: "Submitted at", render: (x2) => esc(fmtDT(x2.plan?.submittedAt)), val: (x2) => toDate(x2.plan?.submittedAt)?.getTime() || 0 },
    { t: "", cls: "text-end", render: (x2) => `<div class="rq-act"><button class="btn btn-soft btn-sm" data-view="${esc(x2.e.id)}"><i class="bi bi-eye"></i> View</button>${x2.plan && isAdmin() ? `<button class="btn btn-soft btn-sm rq-rej" data-delplan="${esc(x2.plan.id)}" title="Delete plan"><i class="bi bi-trash"></i></button>` : ""}</div>` }
  ], list3, { pageSize: 50 });
  const dayCks = () => $$(".plan-day-ck", host);
  const bulk = $("#bp-approve-days", host);
  const syncBulk = () => {
    if (!bulk) return;
    const n = dayCks().filter((c) => c.checked).length;
    bulk.disabled = !n;
    bulk.textContent = n ? `Approve ${n} selected day${n === 1 ? "" : "s"}` : "Approve selected days";
  };
  $("#bp-tbl", host).addEventListener("change", (e) => {
    if (e.target.closest(".plan-day-ck")) syncBulk();
  });
  if (bulk) bulk.onclick = async () => {
    if (denyAct("plans", "approve")) return;
    const picked = dayCks().filter((c) => c.checked);
    if (!picked.length) return;
    const byPlan = /* @__PURE__ */ new Map();
    picked.forEach((c) => {
      if (!byPlan.has(c.dataset.plan)) byPlan.set(c.dataset.plan, { days: /* @__PURE__ */ new Set(), rep: c.dataset.rep });
      byPlan.get(c.dataset.plan).days.add(c.dataset.day);
    });
    const label = `Approve ${picked.length} day${picked.length === 1 ? "" : "s"} in ${byPlan.size} plan${byPlan.size === 1 ? "" : "s"}`;
    if (!await confirmBox(`${label}? The reps get a notification with what was approved.`, "Approve selected days")) return;
    let done = 0;
    for (const [pid, info] of byPlan) {
      const row2 = list3.find((x2) => S4(x2.plan?.id) === S4(pid));
      if (!row2) continue;
      const res = approvePatch(row2.plan, { days: [...info.days] });
      try {
        await (0, shared_fb_exports.updateDoc)((0, shared_fb_exports.doc)(db, COL, pid), res.patch);
        if (info.rep) {
          const what = [...info.days].map((k) => DAY_EN[k] || k).join(", ");
          await notifyRep(info.rep, `The manager approved ${what} in your plan for week ${ws2}.`, "plan").catch(() => {
          });
        }
        done++;
      } catch (e) {
        toast2(e.message || String(e), "err");
      }
    }
    if (done) toast2(`${done} plan${done === 1 ? "" : "s"} updated`, "ok");
    await reload(host);
  };
  $$("[data-view]", host).forEach((b) => {
    b.onclick = () => {
      location.hash = `#/b-plans/${b.dataset.view}`;
    };
  });
  $$("[data-delplan]", host).forEach((b) => {
    if (!canAct2("plans", "del")) {
      b.remove();
      return;
    }
    b.onclick = async () => {
      if (denyAct("plans", "del")) return;
      if (!await confirmBox("Delete this week's plan? The rep will have to submit it again.", "Delete", true)) return;
      try {
        await (0, shared_fb_exports.deleteDoc)((0, shared_fb_exports.doc)(db, COL, b.dataset.delplan));
        await dropNotifsFor({ planId: b.dataset.delplan });
        toast2("Plan deleted", "ok");
        await reload(host);
      } catch (e) {
        toast2(e.message || String(e), "err");
      }
    };
  });
}
function arrSlotHtml(list3, dayKey) {
  const n = list3.length;
  const names = list3.slice(0, 5).map((x2) => S4(x2.doctorName || x2.name || "")).filter(Boolean);
  const st4 = n ? `<div class="ws-st ok"><i class="bi bi-check-circle-fill"></i> Planned</div>` : `<div class="ws-st none"><i class="bi bi-dash-circle"></i> No plan</div>`;
  return `<div class="wslot${n ? "" : " empty"}">
    <div class="ws-top"><span class="ws-p">DAY</span></div>
    ${n ? `<div class="ws-cnt">${n} <small>${n === 1 ? "visit" : "visits"}</small></div>` : ""}
    ${names.length ? `<div class="ws-se" style="flex-direction:column;gap:2px;align-items:flex-start">${list3.slice(0, 5).map((x2) => `<span class="plan-doc"><span style="font-size:.72rem;color:var(--title);font-weight:700">${esc(x2.doctorName || x2.name || "")}</span>${isAdmin() ? `<button type="button" class="btn btn-soft btn-sm plan-mini-x" data-rmdoc="${esc(dayKey)}|${esc(x2.doctorId)}" title="Remove this doctor from the plan"><i class="bi bi-x"></i></button>` : ""}</span>`).join("")}${n > 5 ? `<span>+${n - 5} more</span>` : ""}</div>` : ""}
    ${st4}</div>`;
}
var dayCell = (d, shifts, dayKey) => {
  const visits = Array.isArray(d) ? d : [];
  if (!visits.length && !Object.values(shifts || {}).some((f4) => f4 && (f4.startTime || f4.startPoint))) {
    return `<div class="wslot empty"><div class="ws-st none"><i class="bi bi-dash-circle"></i> No plan for this day</div></div>`;
  }
  const unassigned = visits.filter((x2) => x2.shift !== "AM" && x2.shift !== "PM");
  return ["AM", "PM"].map((label) => {
    const prefix = label.toLowerCase();
    const legacy = Array.isArray(d) ? {} : { startTime: d?.[prefix + "Start"], startPoint: d?.[prefix + "StartPoint"] };
    const fields = shifts?.[label] || legacy;
    const list3 = visits.filter((x2) => x2.shift === label);
    return slotHtml(label, fields, list3, num3(Array.isArray(d) ? 0 : d?.[prefix + "Visits"]), dayKey);
  }).join("") + (unassigned.length ? arrSlotHtml(unassigned, dayKey) : "");
};
function slotHtml(label, fields, visits, legacyCount, dayKey) {
  const n = visits.length || legacyCount;
  const planned = n || Object.values(fields).some(Boolean);
  return `<div class="wslot${planned ? "" : " empty"}">
    <div class="ws-top"><span class="ws-p">${label}</span><b>${n} <small>${n === 1 ? "visit" : "visits"}</small></b></div>
    <div class="ws-se" style="flex-direction:column;align-items:flex-start;gap:.28rem">
      ${[["Start time", "startTime"], ["Start point", "startPoint"]].map(([name, key]) => `<span>${name}: <b>${esc(fields[key] || "\u2014")}</b></span>`).join("")}
      ${visits.map((x2) => `<span class="plan-doc"><span>${esc(x2.doctorName || x2.name || "")}</span>${isAdmin() ? `<button type="button" class="btn btn-soft btn-sm plan-mini-x" data-rmdoc="${esc(dayKey)}|${esc(x2.doctorId)}" title="Remove this doctor from the plan"><i class="bi bi-x"></i></button>` : ""}</span>`).join("")}
    </div></div>`;
}
async function drawPlan(host, empId) {
  const e = empById(empId);
  if (!e) {
    location.hash = "#/b-plans";
    return;
  }
  const rep = [...state.reps.values()].find((r) => nc(r.code) && nc(r.code) === nc(e.code)) || null;
  const plan = rep ? plans.get(S4(rep.id)) || null : null;
  const ini5 = S4(e.name).trim().split(/\s+/).slice(0, 2).map((w) => w[0] || "").join("").toUpperCase();
  const rejectedDays = new Set(plan?.rejectedDays || []);
  const rejectedVisits = new Set(plan?.rejectedVisitIds || []);
  const dayStatus = (key) => {
    const list3 = dayOf2(plan, key);
    const arr = Array.isArray(list3) ? list3 : [];
    if (!arr.length) return null;
    const appr = arr.filter((x2) => (plan.approvedDays || []).includes(key) || (plan.approvedVisits?.[key] || []).includes(S4(x2.doctorId))).length;
    if (rejectedDays.has(key)) return { t: "Returned for editing", c: "b-danger" };
    if (appr === arr.length) return { t: "Approved", c: "b-success" };
    if (appr > 0) return { t: `Partially approved (${appr}/${arr.length})`, c: "b-gold" };
    if (S4(plan?.status) === "draft") return { t: "Draft at rep", c: "b-secondary" };
    return { t: "Awaiting approval", c: "b-gold" };
  };
  const canDecide = ["submitted", "approved"].includes(S4(plan?.status));
  const dayTbl = `<table class="table table-sm plan-days-tbl mb-3"><thead><tr><th>Day</th><th>Status</th><th>Visits count</th><th>Submitted at</th>${canDecide ? '<th class="text-end">Approve or reject</th>' : ""}</tr></thead><tbody>${DAYS.map((d, i) => {
    const st22 = dayStatus(d.key);
    if (!st22) return "";
    const n = (dayOf2(plan, d.key) || []).length;
    return `<tr><td><b>${esc(DAY_EN[d.key] || d.key)}</b> <small class="text-secondary">${esc(fmtShortDate(planDayKey(ws2, i)))}</small></td>
      <td><span class="badge-soft ${st22.c}">${st22.t}</span></td><td>${n}</td><td>${esc(fmtDT(plan?.submittedAt))}</td>
      ${canDecide ? `<td class="text-end"><div class="plan-mini"><button class="btn btn-gold btn-sm" data-dayok="${d.key}"><i class="bi bi-check2"></i> Approve</button><button class="btn btn-soft btn-sm text-danger" data-dayno="${d.key}"><i class="bi bi-x"></i> Reject</button></div></td>` : ""}</tr>`;
  }).join("")}</tbody></table>`;
  const confirmed = confirmedDays(plan);
  const pending2 = pendingDays(plan);
  const total = visitsOf(plan);
  const st4 = stOf(plan);
  const selecting = S4(plan?.status) === "submitted";
  const approvalFields = (key) => {
    const list3 = dayOf2(plan, key);
    if (!Array.isArray(list3) || !list3.length || !selecting && !plan?.approvedVisits) return "";
    return `<div class="plan-review" data-review-day="${key}">${selecting ? `<label><input type="checkbox" class="form-check-input" data-review-all> Select whole day</label>` : ""}${list3.map((x2) => `<div class="plan-review-row"><label><input type="checkbox" class="form-check-input" data-review-visit value="${esc(x2.doctorId)}" ${selecting ? "" : "disabled"} ${!selecting && plan.approvedVisits[key]?.includes(x2.doctorId) ? "checked" : ""}> ${esc(x2.doctorName)}</label>${selecting ? `<button type="button" class="btn btn-soft btn-sm plan-mini-x" data-vno="${esc(key)}|${esc(x2.doctorId)}" title="Reject this visit"><i class="bi bi-x"></i></button>` : ""}</div>`).join("")}</div>`;
  };
  host.innerHTML = `
  <a class="back-link" href="#/b-plans"><i class="bi bi-arrow-left"></i> Back to Visits Plans</a>
  <div class="rep-hero">
    <div class="rh-av"><div class="avatar-fb" style="width:66px;height:66px;font-size:1.3rem">${esc(ini5 || "?")}</div></div>
    <div class="rh-info">
      <div class="rh-name">${esc(e.name || "\u2014")} <span class="badge-soft ${st4.c}" style="font-size:.72rem">${st4.t}</span></div>
      <div class="rh-meta">
        <span><i class="bi bi-upc"></i>${esc(e.code || "\u2014")}</span>
        <span><i class="bi bi-person-badge"></i>${esc(e.title || "\u2014")}</span>
        <span><i class="bi bi-diagram-3"></i>Manager: ${esc(e.manager || "\u2014")}</span>
        <span><i class="bi bi-calendar-week"></i>${esc(fmtShortDate(ws2))} \u2013 ${esc(fmtShortDate(addDays(ws2, 5)))}</span>
      </div>
      <div class="rh-act">
        ${S4(plan?.status) === "submitted" ? `<button class="btn btn-gold btn-sm" data-approve="${esc(plan.id)}"><i class="bi bi-check2-circle"></i> Approve plan</button>` : ""}
        ${["submitted", "approved"].includes(S4(plan?.status)) ? `<button class="btn btn-soft btn-sm" data-reopen="${esc(plan.id)}"><i class="bi bi-arrow-counterclockwise"></i> ${plan.status === "submitted" ? "Return for editing" : "Reopen"}</button>` : ""}
        ${plan && isAdmin() ? `<button class="btn btn-soft btn-sm rq-rej" data-delplan2="${esc(plan.id)}"><i class="bi bi-trash"></i> Delete plan</button>` : ""}
        <button class="btn btn-soft btn-sm" data-back="1"><i class="bi bi-arrow-left"></i> All plans</button>
      </div>
    </div>
    <div class="rh-rate"><b>${total}</b><span>planned visits</span><small>${confirmed} of 6 days</small></div>
  </div>

  <div class="hero-kpis">
    <div class="mini"><span>Expected visits</span><b>${total}</b></div>
    <div class="mini"><span>Days confirmed</span><b style="color:var(--ok)">${confirmed}</b></div>
    <div class="mini"><span>Days pending</span><b style="color:var(--gold-ink)">${pendingDays(plan)}</b></div>
    <div class="mini"><span>Submitted at</span><b style="font-size:.95rem">${esc(fmtDT(plan?.submittedAt))}</b></div>
  </div>

  <div class="card-x">
    <div class="d-flex align-items-center justify-content-between flex-wrap gap-2 mb-3">
      <h6 class="mb-0">Week grid \xB7 Saturday to Thursday</h6>
      <div class="legend"><span><i class="bi bi-check-circle-fill" style="color:var(--ok)"></i>Planned</span><span><i class="bi bi-clock-history" style="color:var(--gold-ink)"></i>Pending</span><span><i class="bi bi-dash-circle" style="color:var(--mut2)"></i>Empty</span></div>
    </div>
    ${dayTbl}
    <div class="wk">
      ${DAYS.map((d, i) => `<div class="wday"><div class="wday-h"><b>${esc(DAY_EN[d.key] || d.key)}</b><span>${esc(fmtShortDate(planDayKey(ws2, i)))}</span>${plan && isAdmin() ? `<button type="button" class="btn btn-soft btn-sm plan-mini-x" data-editshift="${esc(d.key)}" title="Edit the AM/PM start time and start point"><i class="bi bi-pencil"></i></button>` : ""}</div>${dayCell(dayOf2(plan, d.key), plan?.shifts?.[planDayKey(ws2, i)], d.key)}${approvalFields(d.key)}</div>`).join("")}
    </div>
    <div class="d-flex justify-content-between align-items-center flex-wrap gap-2 mt-3 pt-3" style="border-top:1px solid var(--line)">
      <div class="stat-line"><span>Total <b>${total} visits</b></span><span>Confirmed days <b>${confirmed}</b></span><span>Pending days <b>${pendingDays(plan)}</b></span></div>
      <div class="hint">${plan?.approvedAt ? `Approved ${esc(fmtDT(plan.approvedAt))}` : hasPlan(plan) ? "Not approved yet" : "The rep has not submitted a plan for this week"}</div>
    </div>
  </div>`;
  $("[data-back]", host)?.addEventListener("click", () => {
    location.hash = "#/b-plans";
  });
  $$("[data-review-day]", host).forEach((box) => {
    const all = $("[data-review-all]", box), parts = $$("[data-review-visit]", box);
    if (!all) return;
    all.onchange = () => parts.forEach((p) => {
      p.checked = all.checked;
    });
    parts.forEach((p) => p.onchange = () => {
      all.checked = parts.every((x2) => x2.checked);
      all.indeterminate = !all.checked && parts.some((x2) => x2.checked);
    });
  });
  const doApprove = async (days = [], visits = [], label = "Approve") => {
    if (denyAct("plans", "approve")) return;
    if (!plan) return toast2("No plan to approve yet", "err");
    if (!days.length && !visits.length) return toast2("Select a day or at least one visit first", "err");
    if (!await confirmBox(`${label}? The rep gets a notification with what was approved.`, label)) return;
    const res = approvePatch(plan, { days, visits });
    busy2 = true;
    try {
      await (0, shared_fb_exports.updateDoc)((0, shared_fb_exports.doc)(db, COL, plan.id), res.patch);
      if (rep) await notifyRep(S4(rep.id), res.all ? `The manager approved your whole plan for week ${ws2}.` : `The manager approved ${res.approved} of ${res.total} visits in your plan for week ${ws2}.`, "plan").catch(() => {
      });
      toast2(res.all ? "Whole plan approved" : `${res.approved} of ${res.total} visits approved`, "ok");
    } catch (x2) {
      toast2(x2.message || String(x2), "err");
    }
    busy2 = false;
    await reload(host);
  };
  const doReject = async (days = [], visits = [], label = "Reject") => {
    if (denyAct("plans", "approve")) return;
    if (!plan) return;
    if (!days.length && !visits.length) return toast2("Select a day or at least one visit first", "err");
    if (!await confirmBox(`${label}? It goes back to the rep for editing and they get a notification.`, label, true)) return;
    busy2 = true;
    try {
      await (0, shared_fb_exports.updateDoc)((0, shared_fb_exports.doc)(db, COL, plan.id), rejectPatch(plan, { days, visits }));
      const what = days.length ? days.map((k) => DAY_EN[k] || k).join(", ") : `${visits.length} visit${visits.length === 1 ? "" : "s"}`;
      if (rep) await notifyRep(S4(rep.id), `The manager returned ${what} in your plan for week ${ws2} for editing. Fix it and resend.`, "plan").catch(() => {
      });
      toast2("Returned to the rep for editing", "ok");
    } catch (x2) {
      toast2(x2.message || String(x2), "err");
    }
    busy2 = false;
    await reload(host);
  };
  $("[data-approve]", host)?.addEventListener("click", async () => {
    if (busy2) return;
    const days = [], visits = [];
    $$("[data-review-day]", host).forEach((box) => {
      const parts = $$("[data-review-visit]", box);
      if (!parts.length) return;
      if ($("[data-review-all]", box)?.checked || parts.every((p) => p.checked)) days.push(box.dataset.reviewDay);
      else parts.filter((p) => p.checked).forEach((p) => visits.push(`${box.dataset.reviewDay}|${p.value}`));
    });
    if (!days.length && !visits.length) return toast2("Select a day or at least one visit to approve.", "err");
    await doApprove(days, visits, "Approve selected");
  });
  $$("[data-rmdoc]", host).forEach((b) => {
    b.onclick = async () => {
      if (denyAct("plans", "edit")) return;
      if (!plan) return;
      if (S4(plan.status) === "approved") return toast2("Reopen the plan before editing it.", "err");
      const [dk, docId] = String(b.dataset.rmdoc).split("|");
      const list3 = (dayOf2(plan, dk) || []).filter((x2) => S4(x2.doctorId) !== docId);
      if (!await confirmBox("Remove this doctor from the plan for that day?", "Remove", true)) return;
      try {
        await (0, shared_fb_exports.updateDoc)((0, shared_fb_exports.doc)(db, COL, plan.id), { days: { ...plan.days || {}, [dk]: list3 }, updatedAt: (0, shared_fb_exports.serverTimestamp)() });
        toast2("Removed from the plan", "ok");
        await reload(host);
      } catch (x2) {
        toast2(x2.message || String(x2), "err");
      }
    };
  });
  $$("[data-editshift]", host).forEach((b) => {
    b.onclick = () => {
      if (!plan) return;
      const dk = b.dataset.editshift;
      const dkDate = planDayKey(ws2, DAYS.findIndex((d) => d.key === dk));
      const cur2 = plan.shifts?.[dkDate] || {};
      const row2 = (sh) => `<div class="row g-2 mb-2"><div class="col-12"><div class="form-sec">${sh}</div></div>
        <div class="col-6"><label class="form-label small">Start time</label><input class="form-control" id="sh-${sh}-time" placeholder="09:00" maxlength="10" value="${esc(cur2?.[sh]?.startTime || "")}"></div>
        <div class="col-6"><label class="form-label small">Start point</label><input class="form-control" id="sh-${sh}-point" maxlength="160" value="${esc(cur2?.[sh]?.startPoint || "")}"></div></div>`;
      modal(`Edit ${esc(DAY_EN[dk] || dk)} start`, `${row2("AM")}${row2("PM")}`, {
        footer: `<button class="btn btn-soft px-3" data-bs-dismiss="modal">Cancel</button><button class="btn btn-gold px-3" id="sh-save">Save</button>`,
        onMount: (w, api) => {
          $("#sh-save", w).onclick = async () => {
            if (denyAct("plans", "edit")) return;
            const val3 = (sh, k) => ($(`#sh-${sh}-${k}`, w).value || "").trim();
            const shifts = { ...plan.shifts || {} };
            shifts[dkDate] = { AM: { startTime: val3("AM", "time"), startPoint: val3("AM", "point") }, PM: { startTime: val3("PM", "time"), startPoint: val3("PM", "point") } };
            const btn = $("#sh-save", w);
            btn.disabled = true;
            try {
              await (0, shared_fb_exports.updateDoc)((0, shared_fb_exports.doc)(db, COL, plan.id), { shifts, updatedAt: (0, shared_fb_exports.serverTimestamp)() });
              api.close();
              toast2("Start time saved", "ok");
              await reload(host);
            } catch (x2) {
              btn.disabled = false;
              toast2(x2.message || String(x2), "err");
            }
          };
        }
      });
    };
  });
  $$("[data-dayok]", host).forEach((b) => {
    b.onclick = () => doApprove([b.dataset.dayok], [], "Approve this day");
  });
  $$("[data-dayno]", host).forEach((b) => {
    b.onclick = () => doReject([b.dataset.dayno], [], "Reject this day");
  });
  $$("[data-vno]", host).forEach((b) => {
    b.onclick = () => doReject([], [b.dataset.vno], "Reject this visit");
  });
  $("[data-delplan2]", host)?.addEventListener("click", async () => {
    if (denyAct("plans", "del")) return;
    if (!await confirmBox("Delete this week's plan? The rep will have to submit it again.", "Delete", true)) return;
    try {
      await (0, shared_fb_exports.deleteDoc)((0, shared_fb_exports.doc)(db, COL, plan.id));
      await dropNotifsFor({ planId: plan.id });
      toast2("Plan deleted", "ok");
      location.hash = "#/b-plans";
    } catch (e2) {
      toast2(e2.message || String(e2), "err");
    }
  });
  $("[data-reopen]", host)?.addEventListener("click", async () => {
    if (denyAct("plans", "approve")) return;
    if (busy2) return;
    const action = plan.status === "submitted" ? "Return" : "Reopen";
    if (!await confirmBox(`${action} ${esc(e.name)}'s plan for editing? It goes back to the rep.`, action)) return;
    busy2 = true;
    try {
      await (0, shared_fb_exports.updateDoc)((0, shared_fb_exports.doc)(db, COL, plan.id), { status: "draft", approvedVisits: null, reopenedAt: (0, shared_fb_exports.serverTimestamp)(), reopenedBy: state.uid || "" });
      plans.set(S4(rep.id), { ...plan, status: "draft", approvedVisits: null });
      toast2(action === "Return" ? "Plan returned for editing" : "Plan reopened", "ok");
    } catch (x2) {
      toast2(x2.message || String(x2), "err");
    }
    busy2 = false;
    drawPlan(host, empId);
  });
}
var cur = { host: null, arg: void 0 };
function draw() {
  if (!cur.host?.isConnected) return;
  if (cur.arg) drawPlan(cur.host, cur.arg);
  else drawList(cur.host, cur.arg);
}
onFF(() => draw());
subscribe(() => {
  if (cur.host && !cur.arg) draw();
});
var dash_page_bplans_default = {
  title: "Visits Plans",
  destroy() {
    cur = { host: null, arg: void 0 };
  },
  render(host, arg) {
    if (arg && cur.host === host && cur.arg === arg && host.querySelector(".wk")) return;
    cur = { host, arg };
    if (!ws2) ws2 = weekStartOf();
    draw();
    if (!arg || !loaded) {
      loadWeek(ws2).then((m) => {
        plans = m;
        loaded = true;
        loadErr = null;
        draw();
      }).catch((e) => {
        loadErr = e;
        loaded = true;
        draw();
      });
    }
  }
};

// dash-page-requests.js
init_shared_firebase_config();
init_shared_fb();
var COL2 = "settings";
var ALLOWANCE = 21;
var MAX_FILES = 3;
var MAX_FILE = 350 * 1024;
var S5 = (v) => v == null ? "" : String(v);
var nc2 = (v) => S5(v).trim().toUpperCase();
var st2 = (r) => r.status === "approved" ? { t: "Approved", c: "b-success" } : r.status === "rejected" ? { t: "Rejected", c: "b-danger" } : { t: "Pending", c: "b-gold" };
var dayKeyOf2 = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
var fmtDay = (k) => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(S5(k))) return "\u2014";
  const d = /* @__PURE__ */ new Date(k + "T00:00:00");
  return d.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
};
var daysBetween = (a, b) => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(S5(a))) return 0;
  const x2 = /* @__PURE__ */ new Date(a + "T00:00:00"), y = /* @__PURE__ */ new Date((/^\d{4}-\d{2}-\d{2}$/.test(S5(b)) ? b : a) + "T00:00:00");
  const n = Math.round((y - x2) / 864e5) + 1;
  return n > 0 ? n : 0;
};
var yearOf = (k) => Number(S5(k).slice(0, 4)) || (/* @__PURE__ */ new Date()).getFullYear();
var scrOf = (k) => k === "timeoff" ? "timeoff" : "leaves";
var reqScope = () => state.me?.role === "supervisor" ? state.uid : "";
async function loadAll(kind) {
  return (await managerRequestRows(kind, COL2, { managerId: reqScope() })).sort((a, b) => {
    const ta = a.createdAt?.toDate ? a.createdAt.toDate().getTime() : new Date(a.createdAt || 0).getTime();
    const tb = b.createdAt?.toDate ? b.createdAt.toDate().getTime() : new Date(b.createdAt || 0).getTime();
    return tb - ta;
  });
}
var usedAnnual = (rows2, code, year) => rows2.filter((r) => r.kind === "leave" && r.status === "approved" && S5(r.type) === "Annual" && nc2(r.code) === nc2(code) && yearOf(r.from) === year).reduce((n, r) => n + daysBetween(r.from, r.to), 0);
var balanceOf = (rows2, row2) => {
  if (row2.kind !== "leave" || S5(row2.type) !== "Annual") return null;
  const y = yearOf(row2.from);
  return ALLOWANCE - usedAnnual(rows2.filter((r) => (r.rowKey || r.id) !== (row2.rowKey || row2.id)), row2.code, y);
};
var empOptions = (sel) => (ff.employees || []).map((e) => `<option value="${esc(e.id)}" ${e.id === sel ? "selected" : ""}>${esc(e.name)} \u2014 ${esc(e.code || "")}</option>`).join("");
function filesHtml() {
  return `<input class="form-control" type="file" id="rq-files" multiple accept="image/jpeg,image/png,image/webp,application/pdf">
    <div class="ff-hint">Up to ${MAX_FILES} files, ${Math.round(MAX_FILE / 1024)} KB each. They are stored inside the request.</div>
    <div id="rq-file-list" class="rq-files"></div>`;
}
function readFiles(input) {
  return new Promise((resolve) => {
    const files = [...input.files || []].slice(0, MAX_FILES);
    const out = [];
    let i = 0;
    const next = () => {
      if (i >= files.length) return resolve(out);
      const f4 = files[i++];
      if (f4.size > MAX_FILE) {
        out.push({ name: f4.name, size: f4.size, error: "too big" });
        return next();
      }
      const rd = new FileReader();
      rd.onload = () => {
        out.push({ name: f4.name, type: f4.type, size: f4.size, data: String(rd.result) });
        next();
      };
      rd.onerror = () => {
        out.push({ name: f4.name, size: f4.size, error: "unreadable" });
        next();
      };
      rd.readAsDataURL(f4);
    };
    next();
  });
}
async function decide(rows2, row2, status) {
  if (denyAct(scrOf(row2.kind), "approve")) return false;
  const ok = await confirmBox(`${status === "approved" ? "Approve" : "Reject"} ${esc(row2.employeeName)}'s ${esc(row2.type)} request?`, status === "approved" ? "Approve" : "Reject", status !== "approved");
  if (!ok) return false;
  await (0, shared_fb_exports.updateDoc)((0, shared_fb_exports.doc)(db, row2.source || COL2, row2.id), { status, decidedAt: (0, shared_fb_exports.serverTimestamp)(), decidedBy: state.uid || "", decidedByName: state.me?.name || "Manager" });
  toast2(status === "approved" ? "Request approved" : "Request rejected", status === "approved" ? "ok" : "err");
  return true;
}
function requestDetails(r) {
  modal(esc(r.type), `<dl class="row">
    <dt class="col-4">Employee</dt><dd class="col-8">${esc(r.employeeName)}</dd>
    <dt class="col-4">From</dt><dd class="col-8">${esc(fmtDay(r.from))} ${esc(r.startShift || r.startTime || "")}</dd>
    <dt class="col-4">To</dt><dd class="col-8">${esc(fmtDay(r.to || r.from))} ${esc(r.endShift || r.endTime || "")}</dd>
    <dt class="col-4">Description</dt><dd class="col-8 text-break">${esc(r.description || "\u2014")}</dd></dl>`, { footer: '<button class="btn btn-soft" data-bs-dismiss="modal">Close</button>' });
}
function attachmentsModal(row2) {
  const list3 = Array.isArray(row2.attachments) ? row2.attachments : [];
  modal("Attachments", list3.length ? `<div class="rq-atts">${list3.map((f4, i) => `<a class="rq-att" href="${esc(f4.data || "#")}" download="${esc(f4.name)}" target="_blank" rel="noopener"><i class="bi bi-paperclip"></i><span>${esc(f4.name)}</span><small>${Math.round((f4.size || 0) / 1024)} KB</small></a>`).join("")}</div>` : `<div class="text-secondary small">No attachments on this request.</div>`, { footer: `<button class="btn btn-soft px-3" data-bs-dismiss="modal">Close</button>` });
}
var LIVE = /* @__PURE__ */ new Set();
onFF(() => LIVE.forEach((f4) => {
  try {
    f4();
  } catch (e) {
  }
}));
function makePage(kind) {
  const isLeave = kind === "leave";
  const title = isLeave ? "Leaves" : "Time Off Territory";
  const types = isLeave ? LEAVE_TYPES : TIME_TYPES;
  let rows2 = [];
  let loaded2 = false;
  let err = null;
  let host = null;
  let unwatch = null;
  const reload2 = async () => {
    try {
      rows2 = await loadAll(kind);
      err = null;
    } catch (e) {
      err = e;
    }
    loaded2 = true;
    draw3();
  };
  function kpis() {
    const pend = rows2.filter((r) => r.status !== "approved" && r.status !== "rejected").length;
    const app2 = rows2.filter((r) => r.status === "approved").length;
    const rej = rows2.filter((r) => r.status === "rejected").length;
    const today2 = dayKeyOf2(/* @__PURE__ */ new Date());
    const onToday = rows2.filter((r) => r.status === "approved" && S5(r.from) <= today2 && S5(r.to || r.from) >= today2).length;
    return `<div class="row g-3 mb-3">
      <div class="col-6 col-lg-3"><div class="kpi gd"><div class="ic"><i class="bi bi-hourglass-split"></i></div><div><b>${pend}</b><span>Pending approval</span></div></div></div>
      <div class="col-6 col-lg-3"><div class="kpi ok"><div class="ic"><i class="bi bi-check2-circle"></i></div><div><b>${app2}</b><span>Approved</span></div></div></div>
      <div class="col-6 col-lg-3"><div class="kpi bad"><div class="ic"><i class="bi bi-x-circle"></i></div><div><b>${rej}</b><span>Rejected</span></div></div></div>
      <div class="col-6 col-lg-3"><div class="kpi"><div class="ic"><i class="bi bi-calendar-check"></i></div><div><b>${onToday}</b><span>${isLeave ? "On leave today" : "Out of territory today"}</span></div></div></div>
    </div>`;
  }
  function formModal(row2) {
    const body = `
      <div class="form-sec">Employee</div>
      <div class="row g-2 mb-2">
        <div class="col-12"><label class="form-label small">Employee *</label><select class="form-select" id="rq-emp">${empOptions("")}</select></div>
      </div>
      <div class="form-sec">Request</div>
      <div class="row g-2">
        <div class="col-12 col-md-6"><label class="form-label small">Type *</label><select class="form-select" id="rq-type">${types.map((t2) => `<option>${esc(t2)}</option>`).join("")}</select></div>
        ${isLeave ? `
          <div class="col-6 col-md-3"><label class="form-label small">Start date *</label><input class="form-control" type="date" id="rq-from"></div>
          <div class="col-6 col-md-3"><label class="form-label small">End date *</label><input class="form-control" type="date" id="rq-to"></div>
          <div class="col-6 col-md-3"><label class="form-label small">Start shift *</label><select class="form-select" id="rq-sshift"><option>AM</option><option>PM</option></select></div>
          <div class="col-6 col-md-3"><label class="form-label small">End shift *</label><select class="form-select" id="rq-eshift"><option>AM</option><option selected>PM</option></select></div>` : `
          <div class="col-6 col-md-3"><label class="form-label small">Date *</label><input class="form-control" type="date" id="rq-from"></div>
          <div class="col-6 col-md-3"><label class="form-label small">Start time</label><input class="form-control" type="time" id="rq-stime"></div>
          <div class="col-6 col-md-3"><label class="form-label small">End time</label><input class="form-control" type="time" id="rq-etime"></div>`}
        <div class="col-12"><label class="form-label small">Description</label><textarea class="form-control" id="rq-desc" rows="2" maxlength="600"></textarea></div>
        <div class="col-12"><label class="form-label small">Attachments</label>${filesHtml()}</div>
        <div class="col-12"><div class="rq-bal" id="rq-bal"></div></div>
      </div>`;
    modal(`${row2 ? "Edit" : "Add"} ${isLeave ? "leave" : "time off"} request`, body, {
      size: "modal-lg",
      footer: `<button class="btn btn-soft px-3" data-bs-dismiss="modal">Cancel</button><button class="btn btn-gold px-3" id="rq-save">Submit</button>`,
      onMount: (w, api) => {
        if (row2) {
          const set = (sel, v) => {
            const el = $(sel, w);
            if (el && v != null) el.value = v;
          };
          set("#rq-emp", row2.employeeId || "");
          set("#rq-type", row2.type || types[0]);
          set("#rq-from", row2.from || "");
          set("#rq-to", row2.to || row2.from || "");
          set("#rq-sshift", row2.startShift || "AM");
          set("#rq-eshift", row2.endShift || "PM");
          set("#rq-stime", row2.startTime || "");
          set("#rq-etime", row2.endTime || "");
          set("#rq-desc", row2.description || "");
        }
        const paintBal = () => {
          const e = (ff.employees || []).find((x2) => x2.id === $("#rq-emp", w).value);
          const type = $("#rq-type", w).value;
          const from = $("#rq-from", w).value, to = $("#rq-to", w)?.value || from;
          const box = $("#rq-bal", w);
          if (!e) {
            box.innerHTML = "";
            return;
          }
          if (!isLeave) {
            box.innerHTML = `<span class="hint">Date: ${esc(fmtDay(from))}${$("#rq-stime", w)?.value ? ` \xB7 ${esc($("#rq-stime", w).value)} \u2013 ${esc($("#rq-etime", w).value || "\u2014")}` : ""}</span>`;
            return;
          }
          const n = daysBetween(from, to);
          const bal = type === "Annual" ? ALLOWANCE - usedAnnual(rows2, e.code, yearOf(from)) : null;
          box.innerHTML = `<span class="hint">${n ? `${n} day${n === 1 ? "" : "s"}` : "Pick the dates"}${bal != null ? ` \xB7 annual balance before this request: <b>${bal}</b> day${bal === 1 ? "" : "s"}` : ""}</span>`;
        };
        if (!row2 && $("#rq-from", w)) $("#rq-from", w).value = dayKeyOf2(/* @__PURE__ */ new Date());
        ["#rq-emp", "#rq-type", "#rq-from", "#rq-to", "#rq-stime", "#rq-etime"].forEach((s) => {
          const el = $(s, w);
          if (el) el.addEventListener("input", paintBal);
        });
        paintBal();
        $("#rq-save", w).onclick = async () => {
          if (denyAct(scrOf(kind), row2 ? "edit" : "add")) return;
          const emp = (ff.employees || []).find((x2) => x2.id === $("#rq-emp", w).value);
          const type = $("#rq-type", w).value;
          const from = $("#rq-from", w).value;
          const to = isLeave ? $("#rq-to", w).value || from : from;
          const desc = ($("#rq-desc", w).value || "").trim();
          if (!emp) return toast2("Pick an employee", "err");
          if (!from) return toast2("Pick the date", "err");
          if (isLeave && to < from) return toast2("End date is before the start date", "err");
          const btn = $("#rq-save", w);
          btn.disabled = true;
          try {
            const files = await readFiles($("#rq-files", w));
            const atts = files.filter((f4) => f4.data);
            const bad = files.filter((f4) => f4.error);
            const rec = {
              kind,
              type,
              employeeId: emp.id,
              employeeName: emp.name,
              code: nc2(emp.code),
              managerName: emp.manager || "",
              team: emp.team || "",
              from,
              to,
              days: isLeave ? daysBetween(from, to) : 1,
              startShift: isLeave ? $("#rq-sshift", w).value : "",
              endShift: isLeave ? $("#rq-eshift", w).value : "",
              startTime: isLeave ? "" : $("#rq-stime", w)?.value || "",
              endTime: isLeave ? "" : $("#rq-etime", w)?.value || "",
              description: desc,
              attachments: atts,
              status: "pending",
              createdAt: (0, shared_fb_exports.serverTimestamp)(),
              createdBy: state.uid || ""
            };
            if (row2) {
              const { status, createdAt, createdBy, ...rest } = rec;
              await (0, shared_fb_exports.updateDoc)((0, shared_fb_exports.doc)(db, row2.source || COL2, row2.id), { ...rest, updatedAt: (0, shared_fb_exports.serverTimestamp)(), updatedBy: state.uid || "" });
            } else {
              await (0, shared_fb_exports.setDoc)((0, shared_fb_exports.doc)((0, shared_fb_exports.collection)(db, COL2)), rec);
            }
            api.close();
            toast2(bad.length ? `Request saved. ${bad.length} file(s) were too big and were skipped.` : row2 ? "Request updated" : "Request submitted", "ok");
            reload2();
          } catch (e) {
            btn.disabled = false;
            toast2(e.message || String(e), "err");
          }
        };
      }
    });
  }
  function draw3() {
    if (!host || !host.isConnected) return;
    if (!ffReady("employees")) {
      host.innerHTML = skeleton(4);
      return;
    }
    const empErr = ffError("employees");
    host.innerHTML = `
      ${empErr ? `<div class="alert alert-danger py-2 small">The employee list did not load (${esc(errText(empErr))}). Requests are hidden until it loads, so this is a Firestore rules or connection problem, not missing requests.</div>` : ""}
      ${err ? `<div class="alert alert-warning py-2 small">The requests did not load (${esc(errText(err))}). Use Refresh, and check that firestore.rules from this build is published.</div>` : ""}
      ${kpis()}
      <div class="card-x">
        <div class="d-flex align-items-center justify-content-between flex-wrap gap-2 mb-3">
          <h6 class="mb-0">${isLeave ? "Leave requests" : "Time off territory requests"}</h6>
          <div class="d-flex gap-2 align-items-center">
            <input class="form-control form-control-sm" id="rq-search" placeholder="Search employee or code" style="max-width:220px">
            <button class="btn btn-soft btn-sm text-nowrap" id="rq-refresh" title="Reload the requests"><i class="bi bi-arrow-clockwise ms-1"></i> Refresh</button>
          </div>
        </div>
        <div id="rq-tbl"></div>
      </div>`;
    const refreshBtn = $("#rq-refresh", host);
    if (refreshBtn) refreshBtn.onclick = () => {
      refreshBtn.disabled = true;
      reload2();
    };
    let q2 = "";
    const paint2 = () => {
      const list3 = rows2.filter((r) => !q2 || `${r.employeeName} ${r.code}`.toLowerCase().includes(q2));
      if (!loaded2) {
        $("#rq-tbl", host).innerHTML = skeleton(2);
        return;
      }
      if (!list3.length) {
        $("#rq-tbl", host).innerHTML = empty("bi-inbox", "No requests submitted yet.");
        return;
      }
      dataTable($("#rq-tbl", host), [
        { t: "Employee", render: (r) => `<b>${esc(r.employeeName || "\u2014")}</b>`, val: (r) => S5(r.employeeName) },
        { t: "Code", render: (r) => esc(r.code || "\u2014"), val: (r) => S5(r.code) },
        { t: "Type", render: (r) => esc(r.type || "\u2014"), val: (r) => S5(r.type) },
        { t: "From", render: (r) => `${esc(fmtDay(r.from))}${r.startShift ? ` ${esc(r.startShift)}` : r.startTime ? ` ${esc(r.startTime)}` : ""}`, val: (r) => S5(r.from) },
        { t: "To", render: (r) => `${esc(fmtDay(r.to || r.from))}${r.endShift ? ` ${esc(r.endShift)}` : r.endTime ? ` ${esc(r.endTime)}` : ""}`, val: (r) => S5(r.to || r.from) },
        { t: "Balance", render: (r) => {
          const b = balanceOf(rows2, r);
          return b == null ? isLeave ? "\u2014" : "\u2014" : `<b>${b}</b> <span class="hint">days</span>`;
        }, val: (r) => {
          const b = balanceOf(rows2, r);
          return b == null ? -1 : b;
        } },
        { t: "Status", render: (r) => {
          const s22 = st2(r);
          return `<span class="badge-soft ${s22.c}">${s22.t}</span>`;
        }, val: (r) => S5(r.status) },
        { t: "", cls: "text-end", render: (r) => {
          const atts = Array.isArray(r.attachments) && r.attachments.length ? `<button class="btn btn-soft btn-sm" data-att="${esc(r.rowKey || r.id)}" title="Attachments"><i class="bi bi-paperclip"></i> ${r.attachments.length}</button>` : "";
          const act = r.status === "pending" || !r.status ? `<button class="btn btn-gold btn-sm" data-ok="${esc(r.rowKey || r.id)}"><i class="bi bi-check2"></i> Approve</button><button class="btn btn-soft btn-sm rq-rej" data-no="${esc(r.rowKey || r.id)}"><i class="bi bi-x"></i> Reject</button>` : `<span class="hint">Decided</span>`;
          const admin = state.me?.role !== "supervisor";
          const tools = `${admin && r.source === COL2 ? `<button class="btn btn-soft btn-sm" data-edit="${esc(r.rowKey || r.id)}" title="Edit"><i class="bi bi-pencil"></i></button>` : ""}${admin ? `<button class="btn btn-soft btn-sm rq-rej" data-del="${esc(r.rowKey || r.id)}" title="Delete"><i class="bi bi-trash"></i></button>` : ""}`;
          return `<div class="rq-act">${atts}${act}${tools}</div>`;
        } }
      ], list3, { pageSize: 50, onRow: requestDetails });
      $("#rq-tbl", host).onclick = async (event) => {
        const b = event.target.closest("[data-ok],[data-no],[data-att]");
        if (!b || b.disabled) return;
        const row2 = rows2.find((r) => r.rowKey === (b.dataset.ok || b.dataset.no || b.dataset.att));
        if (!row2) return;
        if (b.dataset.att) return attachmentsModal(row2);
        b.disabled = true;
        try {
          if (await decide(rows2, row2, b.dataset.ok ? "approved" : "rejected")) reload2();
        } catch (e) {
          toast2(e.message || String(e), "err");
        } finally {
          b.disabled = false;
        }
      };
      $$("[data-edit]", host).forEach((b) => {
        b.onclick = () => {
          if (denyAct(scrOf(kind), "edit")) return;
          formModal(rows2.find((r) => (r.rowKey || r.id) === b.dataset.edit));
        };
      });
      $$("[data-del]", host).forEach((b) => {
        b.onclick = async () => {
          const r = rows2.find((x2) => (x2.rowKey || x2.id) === b.dataset.del);
          if (!await confirmBox(`Delete ${esc(r.employeeName)}'s ${esc(r.type)} request? This cannot be undone.`, "Delete", true)) return;
          if (denyAct(scrOf(r.kind), "del")) return;
          try {
            await (0, shared_fb_exports.deleteDoc)((0, shared_fb_exports.doc)(db, r.source || COL2, r.id));
            toast2("Deleted", "ok");
            reload2();
          } catch (e) {
            toast2(e.message || String(e), "err");
          }
        };
      });
    };
    const s2 = $("#rq-search", host);
    if (s2) s2.oninput = () => {
      q2 = s2.value.trim().toLowerCase();
      paint2();
    };
    paint2();
  }
  return {
    title,
    render(h) {
      host = h;
      LIVE.add(draw3);
      if (!unwatch) unwatch = watchRequests(() => {
        if (host && host.isConnected) reload2();
      }, reqScope());
      if (!$("#rq-tbl", host)) {
        draw3();
        reload2();
      }
    },
    destroy() {
      host = null;
      LIVE.delete(draw3);
      if (unwatch) {
        unwatch();
        unwatch = null;
      }
    }
  };
}
var leavesPage = makePage("leave");
var timeOffPage = makePage("timeoff");

// dash-page-ops.js
init_shared_firebase_config();
init_shared_fb();

// shared-doctor-picker.js
var doctorPickerHtml = (key, label = "Invitees") => `<fieldset class="doctor-picker" data-doctor-picker="${key}">
  <legend>${label}</legend>
  <label class="visually-hidden" for="${key}-search">Search doctors, pharmacies or areas</label>
  <input class="form-control" id="${key}-search" type="search" autocomplete="off" placeholder="Search name, pharmacy or area\u2026" data-doc-search>
  <div class="doctor-picker-results" data-doc-results></div>
  <div class="doctor-picker-count" role="status" data-doc-count></div>
  <div class="doctor-picker-selected" data-doc-selected></div>
</fieldset>`;
function mountDoctorPicker(host, doctors, { initialNames = [], limit: limit2 = 150, onChange = () => {
} } = {}) {
  const search = host.querySelector("[data-doc-search]"), result = host.querySelector("[data-doc-results]");
  const count = host.querySelector("[data-doc-count]"), selectedList = host.querySelector("[data-doc-selected]");
  const rows2 = Array.from(doctors).filter((d) => d.id && d.name).sort((a, b) => a.name.localeCompare(b.name)).map((d, key) => ({
    key,
    name: d.name,
    area: d.area,
    search: [d.name, d.area, d.pharmacy, d.facility, d.address].map(normText).join(" ")
  }));
  const selected = /* @__PURE__ */ new Map();
  for (const name of initialNames) {
    const matches2 = rows2.filter((r) => r.name === name);
    const row2 = matches2.length === 1 && !selected.has(matches2[0].key) ? matches2[0] : { name, key: `saved-${selected.size}` };
    selected.set(row2.key, row2);
  }
  const values = () => [...selected.values()];
  const renderSelection = () => {
    count.textContent = `${selected.size} selected${selected.size >= limit2 ? ` \xB7 limit ${limit2}` : ""}`;
    selectedList.innerHTML = values().map((r) => `<button type="button" data-doc-remove="${r.key}" class="doctor-picker-chip" aria-label="Remove ${esc(r.name)}${r.area ? `, ${esc(r.area)}` : ""}">${esc(r.name)}${r.area ? `<small>${esc(r.area)}</small>` : ""}<span aria-hidden="true">\xD7</span></button>`).join("");
    for (const check of result.querySelectorAll("[data-doc-key]")) {
      check.checked = selected.has(Number(check.dataset.docKey));
      check.disabled = !check.checked && selected.size >= limit2;
    }
    onChange(values());
  };
  const renderResults = () => {
    const q2 = normText(search.value), visible = rows2.filter((r) => !q2 || r.search.includes(q2));
    result.innerHTML = visible.map((r) => `<label class="doctor-picker-row"><input type="checkbox" data-doc-key="${r.key}"${selected.has(r.key) ? " checked" : selected.size >= limit2 ? " disabled" : ""}><span>${esc(r.name)}${r.area ? `<small>${esc(r.area)}</small>` : ""}</span></label>`).join("") || `<p class="doctor-picker-empty">${rows2.length ? "No matches" : "No doctors available"}</p>`;
    result.scrollTop = 0;
  };
  search.addEventListener("input", renderResults);
  search.addEventListener("keydown", (e) => {
    if (e.key === "Enter") e.preventDefault();
  });
  result.addEventListener("change", (e) => {
    const input = e.target.closest("[data-doc-key]");
    if (!input) return;
    const key = Number(input.dataset.docKey);
    if (input.checked && selected.size < limit2) selected.set(key, rows2[key]);
    else if (!input.checked) selected.delete(key);
    renderSelection();
  });
  selectedList.addEventListener("click", (e) => {
    const button = e.target.closest("[data-doc-remove]");
    if (!button) return;
    const key = button.dataset.docRemove;
    selected.delete(key.startsWith("saved-") ? key : Number(key));
    renderSelection();
    (selectedList.querySelector("button") || search).focus({ preventScroll: true });
  });
  renderResults();
  renderSelection();
  return { values };
}

// shared-point-picker.js
var num4 = (v) => v === "" || v == null ? NaN : Number(v);
var pointText = (p) => p && Number.isFinite(p.lat) && Number.isFinite(p.lng) ? `${p.lat.toFixed(6)}, ${p.lng.toFixed(6)}` : "";
function openPointPicker(title, current2, onPick) {
  const start2 = current2 && Number.isFinite(current2.lat) && Number.isFinite(current2.lng) ? current2 : null;
  const body = `<div id="pk-map" style="height:320px;border-radius:12px;overflow:hidden;background:#dfe8f2"></div>
    <div class="row g-2 mt-1">
      <div class="col-6"><label class="form-label small" for="pk-lat">Latitude</label><input class="form-control" id="pk-lat" inputmode="decimal" placeholder="27.257900" value="${start2 ? start2.lat.toFixed(6) : ""}"></div>
      <div class="col-6"><label class="form-label small" for="pk-lng">Longitude</label><input class="form-control" id="pk-lng" inputmode="decimal" placeholder="33.811600" value="${start2 ? start2.lng.toFixed(6) : ""}"></div>
    </div>
    <p class="small text-secondary mt-2 mb-0" id="pk-help">Tap the map or drag the pin. You can also type the coordinates.</p>`;
  modal(esc(title), body, {
    size: "modal-lg",
    footer: `<button class="btn btn-soft px-3" data-bs-dismiss="modal">Cancel</button><button class="btn btn-gold px-3" id="pk-use" ${start2 ? "" : "disabled"}>Use point</button>`,
    onMount: (w, api) => {
      const latEl = w.querySelector("#pk-lat"), lngEl = w.querySelector("#pk-lng"), help = w.querySelector("#pk-help"), use = w.querySelector("#pk-use");
      let map2 = null, pin = null, selected = start2;
      const paint2 = () => {
        const ok = selected && Number.isFinite(selected.lat) && Number.isFinite(selected.lng) && Math.abs(selected.lat) <= 90 && Math.abs(selected.lng) <= 180;
        use.disabled = !ok;
        if (!ok) return;
        latEl.value = selected.lat.toFixed(6);
        lngEl.value = selected.lng.toFixed(6);
        if (!map2) return;
        if (pin) {
          pin.setLatLng([selected.lat, selected.lng]);
          return;
        }
        pin = window.L.marker([selected.lat, selected.lng], { draggable: true, title: "Selected point", alt: "Selected point" }).addTo(map2);
        pin.on("dragend", () => {
          const p = pin.getLatLng().wrap();
          selected = { lat: p.lat, lng: p.lng };
          paint2();
        });
      };
      const fromInputs = () => {
        const lat = num4(latEl.value.trim()), lng = num4(lngEl.value.trim());
        if (!Number.isFinite(lat) || !Number.isFinite(lng) || Math.abs(lat) > 90 || Math.abs(lng) > 180) {
          selected = null;
          use.disabled = true;
          return;
        }
        selected = { lat, lng };
        paint2();
        if (map2) map2.setView([lat, lng], Math.max(map2.getZoom(), 15));
      };
      latEl.onchange = fromInputs;
      lngEl.onchange = fromInputs;
      use.onclick = () => {
        if (selected) {
          onPick({ lat: selected.lat, lng: selected.lng });
          api.close();
        }
      };
      ensureLeaflet().then((ready) => {
        if (!w.isConnected) return;
        const host = w.querySelector("#pk-map");
        if (!ready || !window.L) {
          help.textContent = "The map could not load. Type the coordinates above.";
          return;
        }
        map2 = window.L.map(host, { scrollWheelZoom: false, maxZoom: 19 }).setView(start2 ? [start2.lat, start2.lng] : [26.8, 30.8], start2 ? 16 : 6);
        setupMapStyle(window.L, map2, w, { draw: () => {
        }, onError: (m) => {
          help.textContent = m || "Map tiles could not load. Type the coordinates above.";
        } });
        map2.on("click", (e) => {
          const p = e.latlng.wrap();
          selected = { lat: p.lat, lng: p.lng };
          paint2();
        });
        paint2();
        const resize = () => {
          if (w.isConnected && map2) map2.invalidateSize({ pan: false });
        };
        requestAnimationFrame(resize);
        setTimeout(resize, 260);
        setTimeout(resize, 620);
      });
    }
  });
}

// dash-page-ops.js
var COL3 = "settings";
var S6 = (v) => v == null ? "" : String(v);
var nc3 = (v) => S6(v).trim().toUpperCase();
var num5 = (v) => {
  const n = Number(String(v).replace(/,/g, ""));
  return isFinite(n) ? n : 0;
};
var money2 = (n) => n || n === 0 ? `${num5(n).toLocaleString("en-US", { minimumFractionDigits: 0, maximumFractionDigits: 2 })} EGP` : "\u2014";
var MAX_FILES2 = 3;
var MAX_FILE2 = 350 * 1024;
var dayKeyOf3 = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
var todayKey2 = () => dayKeyOf3(/* @__PURE__ */ new Date());
var accessibleVisit = (v) => areaAllowed(v.area);
var isAdmin2 = () => state.me?.role !== "supervisor";
var fmtDay2 = (k) => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(S6(k))) return "\u2014";
  return (/* @__PURE__ */ new Date(k + "T00:00:00")).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
};
var stamp2 = (v) => {
  const t2 = v && v.toDate ? v.toDate() : new Date(v || 0);
  return t2.getTime() || 0;
};
var KIND_EN = { planned: "Planned", late: "Late", unplanned: "Unplanned" };
async function loadKind2(kind) {
  return (await managerRequestRows(kind, COL3, { managerId: state.me?.role === "supervisor" ? state.uid : "" })).sort((a, b) => stamp2(b.createdAt) - stamp2(a.createdAt));
}
var SCREEN_OF_KIND = { expense: "expenses", carexpense: "car", crequest: "requests", event: "events", leave: "leaves", timeoff: "timeoff" };
var scrOf2 = (k) => SCREEN_OF_KIND[k] || "expenses";
var saveReq = async (rec) => {
  if (denyAct(scrOf2(rec.kind), "add")) throw new Error("Not allowed for this account");
  await (0, shared_fb_exports.setDoc)((0, shared_fb_exports.doc)((0, shared_fb_exports.collection)(db, COL3)), { ...rec, status: rec.status || "pending", createdAt: (0, shared_fb_exports.serverTimestamp)(), createdBy: state.uid || "" });
};
async function decide2(row2, status) {
  if (denyAct(scrOf2(row2.kind), "approve")) return false;
  const ok = await confirmBox(`${status === "approved" ? "Approve" : "Reject"} this ${row2.kind === "carexpense" ? "car expense" : "expense"} for ${esc(row2.employeeName)}?`, status === "approved" ? "Approve" : "Reject", status !== "approved");
  if (!ok) return false;
  await (0, shared_fb_exports.updateDoc)((0, shared_fb_exports.doc)(db, row2.source || COL3, row2.id), { status, decidedAt: (0, shared_fb_exports.serverTimestamp)(), decidedBy: state.uid || "" });
  if (row2.repId) {
    const what = row2.kind === "carexpense" ? "car expense" : row2.kind === "expense" ? "expense" : row2.kind === "leave" ? "leave request" : row2.kind === "timeoff" ? "time off request" : "request";
    await notifyRep(row2.repId, `The manager ${status === "approved" ? "approved" : "rejected"} your ${what}${row2.type ? ` (${row2.type})` : ""}${row2.date ? ` for ${row2.date}` : row2.from ? ` from ${row2.from}` : ""}.`, "note", { requestId: row2.id }).catch(() => {
    });
  }
  toast2(status === "approved" ? "Approved" : "Rejected", status === "approved" ? "ok" : "err");
  return true;
}
var statusBadge = (r) => {
  const s = r.status === "approved" ? ["Approved", "b-success"] : r.status === "rejected" ? ["Rejected", "b-danger"] : ["Pending", "b-gold"];
  return `<span class="badge-soft ${s[1]}">${s[0]}</span>`;
};
var filesHtml2 = (label = "Attachments") => `<label class="form-label small">${label}</label>
  <input class="form-control" type="file" id="rq-files" multiple accept="image/jpeg,image/png,image/webp,application/pdf">
  <div class="ff-hint">Up to ${MAX_FILES2} files, ${Math.round(MAX_FILE2 / 1024)} KB each.</div>`;
function readFiles2(input) {
  return new Promise((resolve) => {
    const files = [...input?.files || []].slice(0, MAX_FILES2);
    const out = [];
    let i = 0;
    const next = () => {
      if (i >= files.length) return resolve(out);
      const f4 = files[i++];
      if (f4.size > MAX_FILE2) {
        out.push({ name: f4.name, size: f4.size, error: "too big" });
        return next();
      }
      const rd = new FileReader();
      rd.onload = () => {
        out.push({ name: f4.name, type: f4.type, size: f4.size, data: String(rd.result) });
        next();
      };
      rd.onerror = () => {
        out.push({ name: f4.name, size: f4.size, error: "unreadable" });
        next();
      };
      rd.readAsDataURL(f4);
    };
    next();
  });
}
function attsBtn(r) {
  const n = Array.isArray(r.attachments) ? r.attachments.length : 0;
  return n ? `<button class="btn btn-soft btn-sm" data-att="${esc(r.rowKey || r.id)}" title="Attachments"><i class="bi bi-paperclip"></i> ${n}</button>` : "";
}
function requestDetails2(r) {
  const fields = [
    ["Date", fmtDay2(r.date)],
    ["Type", r.type],
    ["Description", r.description],
    ...r.kind === "carexpense" ? [["From", r.from], ["To", r.to], ["Distance (km)", r.km], ["Total Cost", money2(r.amount)]] : [],
    ...r.kind === "expense" ? [["Amount", money2(r.amount)]] : [],
    ...r.kind === "crequest" ? [["Customer Name", r.customerName], ["Mobile", r.mobile], ["Target Date", fmtDay2(r.targetDate)], ["Budgetary Cost", money2(r.amount)]] : [],
    ...r.kind === "event" ? [["Title", r.title], ["Event Date", fmtDay2(r.eventDate || r.date)], ["Event Time", r.timeFrom], ["Venue", r.venue], ["Invitees", r.invitees?.join(", ")], ["Cost per Doctor", money2(r.costPerDoctor)], ["Total Cost", money2(r.amount)]] : []
  ];
  modal(esc(r.employeeName || "Employee"), `<dl class="row">${fields.filter(([, v]) => v != null && v !== "").map(([k, v]) => `<dt class="col-5">${k}</dt><dd class="col-7 text-break">${esc(v)}</dd>`).join("")}</dl>${r.attachments?.length ? `<div class="rq-atts">${r.attachments.filter((f4) => /^data:[^,]*;base64,/.test(f4.data || "")).map((f4) => `<a class="rq-att" href="${esc(f4.data)}" download="${esc(f4.name)}"><i class="bi bi-paperclip"></i>${esc(f4.name)}</a>`).join("")}</div>` : ""}`, { footer: '<button class="btn btn-soft" data-bs-dismiss="modal">Close</button>' });
}
function attsModal(rows2, id) {
  const row2 = rows2.find((r) => (r.rowKey || r.id) === id);
  const list3 = Array.isArray(row2?.attachments) ? row2.attachments : [];
  modal(
    "Attachments",
    `<div class="rq-atts">${list3.map((f4) => `<a class="rq-att" href="${esc(f4.data || "#")}" download="${esc(f4.name)}" target="_blank" rel="noopener"><i class="bi bi-paperclip"></i><span>${esc(f4.name)}</span><small>${Math.round((f4.size || 0) / 1024)} KB</small></a>`).join("")}</div>`,
    { footer: `<button class="btn btn-soft px-3" data-bs-dismiss="modal">Close</button>` }
  );
}
var empSelect = (id = "rq-emp", sel = "") => `<select class="form-select" id="${id}"><option value="">Pick an employee\u2026</option>${(ff.employees || []).map((e) => `<option value="${esc(e.id)}" ${e.id === sel ? "selected" : ""}>${esc(e.name)} \u2014 ${esc(e.code || "")}</option>`).join("")}</select>`;
var empOf = (id) => (ff.employees || []).find((e) => e.id === id) || null;
var empBlock = (sel = "") => `<div class="form-sec">Employee</div><div class="row g-2 mb-2"><div class="col-12">${empSelect("rq-emp", sel)}</div></div>`;
var gpsPoint = (v) => Number.isFinite(v.lat) && Number.isFinite(v.lng) && Math.abs(v.lat) <= 90 && Math.abs(v.lng) <= 180;
var visitTime = (v) => toDate(v.deviceTime) || toDate(v.serverTime);
var chronological = (a, b) => (visitTime(a)?.getTime() ?? Infinity) - (visitTime(b)?.getTime() ?? Infinity) || S6(a.id).localeCompare(S6(b.id));
var trackingPeople = (rows2) => {
  const byId = new Map([...state.reps].map(([id, r]) => [id, { id, name: r.name, code: r.code }]));
  for (const v of rows2) if (v.repId && !byId.has(v.repId)) byId.set(v.repId, { id: v.repId, name: v.repName, code: v.repCode });
  return [...byId.values()].sort((a, b) => S6(a.name).localeCompare(S6(b.name)) || a.id.localeCompare(b.id));
};
var visitsLogPage = (() => {
  let host = null, rows2 = [], from = weekStartOf(), to = addDays(weekStartOf(), 6), rep = "", managerFilter2 = "", q2 = "", loaded2 = false, tableError = false;
  let area = "", locFilter = "", riskFilter = "", typeFilter = "", quick = "week";
  let map2 = null, mapDay = todayKey2(), mapRep = "", mapGeneration = 0, tableGeneration = 0;
  let cachedMapDay = "", cachedMapRows = [], lastMapKey = "";
  async function load2() {
    const generation = ++tableGeneration;
    loaded2 = false;
    tableError = false;
    draw3();
    try {
      const data = quick === "all" ? await visitsRange("0001-01-01", todayKey2()) : from && to && from <= to ? await visitsRange(from, to) : [];
      if (generation !== tableGeneration) return;
      rows2 = data.filter(accessibleVisit);
    } catch (e) {
      if (generation !== tableGeneration) return;
      rows2 = [];
      tableError = true;
    }
    loaded2 = true;
    drawTable();
  }
  function updateRepSelect(select, people, current2, prompt) {
    select.replaceChildren(new Option(prompt, ""));
    people.forEach((e) => select.add(new Option(`${e.name || e.code || e.id}${e.name && e.code ? ` (${e.code})` : ""}`, e.id)));
    select.value = current2;
  }
  async function paintMap() {
    const generation = ++mapGeneration;
    const panel = host?.querySelector("#v-tracking");
    if (!panel) return;
    const el = $("#v-track-map", panel), status = $("#v-track-status", panel);
    const selector = $("#v-track-rep", panel);
    if (!map2) status.textContent = "Loading visit locations\u2026";
    try {
      const useCache = cachedMapDay === mapDay && state.cacheFrom && mapDay < state.cacheFrom;
      const daily = (useCache ? cachedMapRows : await visitsRange(mapDay, mapDay)).filter(accessibleVisit);
      if (generation !== mapGeneration || !panel.isConnected) return;
      if (state.cacheFrom && mapDay < state.cacheFrom) {
        cachedMapDay = mapDay;
        cachedMapRows = daily;
      }
      const people = trackingPeople(daily);
      if (!people.some((e) => e.id === mapRep)) mapRep = "";
      if (!mapRep) mapRep = daily.find((v) => gpsPoint(v) && v.repId)?.repId || people[0]?.id || "";
      updateRepSelect(selector, people, mapRep, "Select an employee");
      const points = daily.filter((v) => mapRep && v.repId === mapRep && gpsPoint(v)).sort(chronological);
      const key = JSON.stringify([mapDay, mapRep, points.map((v) => [v.id, v.lat, v.lng, v.locationStatus])]);
      if (map2 && lastMapKey === key && map2.getContainer() === el) return;
      if (map2) {
        map2.remove();
        map2 = null;
      }
      lastMapKey = key;
      const latest = mapRep && state.visits.find((v) => v.repId === mapRep && accessibleVisit(v) && gpsPoint(v));
      const ready = await ensureLeaflet();
      if (generation !== mapGeneration || !panel.isConnected) return;
      if (!ready || !window.L) {
        status.textContent = "The map could not be loaded. Reload the page to try again.";
        return;
      }
      const L2 = window.L;
      const coords = points.map((v) => [v.lat, v.lng]);
      el.hidden = false;
      map2 = L2.map(el, { scrollWheelZoom: false, minZoom: 10, maxZoom: 19 });
      setTrackingViewport(map2, `visits:${mapDay}:${mapRep || "all"}`, coords, latest ? [latest.lat, latest.lng] : null);
      const pointCount = points.length ? `${points.length} GPS ${points.length === 1 ? "point" : "points"} \xB7 Based on recorded visits` : latest ? "No visits in this view. Centered on the rep's last recorded visit." : "No recorded GPS points for this selection.";
      let track;
      setupMapStyle(L2, map2, panel, {
        draw: (appearance) => {
          track = drawTracking(L2, map2, points, appearance, { layer: track?.layer, repName: (id) => state.reps.get(id)?.name, onVisit: openMapVisitDetails });
        },
        onError: (message) => {
          status.textContent = `${pointCount} \xB7 ${message || "Map tiles could not load."}`;
        },
        onReady: () => {
          status.textContent = pointCount;
        }
      });
    } catch (e) {
      if (generation === mapGeneration && panel.isConnected) {
        if (map2) {
          map2.remove();
          map2 = null;
        }
        el.hidden = true;
        status.textContent = "Visit locations could not be loaded.";
      }
    }
  }
  function draw3() {
    if (!host) return;
    if ($("#v-tracking", host)) return;
    if (map2) {
      map2.remove();
      map2 = null;
    }
    host.innerHTML = `
      <div class="card-x">
        <div class="d-flex align-items-center justify-content-between flex-wrap gap-2 mb-3">
          <div class="d-flex align-items-end gap-2 flex-wrap">
            <div><label class="hint d-block">Rep</label><div id="v-picker"></div></div>
            <div><label class="hint d-block" for="v-area">Area</label><select class="form-select form-select-sm" id="v-area"></select></div>
            <div><label class="hint d-block" for="v-from">From date</label><input class="form-control form-control-sm" type="date" id="v-from" value="${esc(from)}"></div>
            <div><label class="hint d-block" for="v-to">To date</label><input class="form-control form-control-sm" type="date" id="v-to" value="${esc(to)}"></div>
            <div><label class="hint d-block" for="v-quick">Quick range</label><select class="form-select form-select-sm" id="v-quick">${[["", "Custom"], ["today", "Today"], ["week", "Week"], ["month", "Month"], ["all", "All"]].map(([v, l]) => `<option value="${v}" ${v === quick ? "selected" : ""}>${l}</option>`).join("")}</select></div>
            <div><label class="hint d-block" for="v-loc">Location status</label><select class="form-select form-select-sm" id="v-loc"><option value="">All</option><option value="reference">Reference location</option><option value="matched">Matches reference</option><option value="mismatch">Outside reference area</option><option value="missing">No location</option></select></div>
            <div><label class="hint d-block" for="v-risk">Location risk</label><select class="form-select form-select-sm" id="v-risk"><option value="">All</option><option value="flagged">Flagged only</option><option value="suspect">Suspected</option><option value="check">Needs review</option><option value="unknown">No detailed data</option></select></div>
            <div><label class="hint d-block" for="v-type">Visit type</label><select class="form-select form-select-sm" id="v-type"><option value="">All</option><option value="single">Single</option><option value="double">Double</option></select></div>
            <div><label class="hint d-block" for="v-manager">Accompanying manager</label><select class="form-select form-select-sm" id="v-manager"></select></div>
          </div>
        </div>
        <label class="hint d-block" for="v-q">Search (doctor / notes / product)</label><input class="form-control form-control-sm mb-3" id="v-q" value="${esc(q2)}">
        <div class="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-2"><h6 id="v-title" class="mb-0">Visits Log</h6><div class="d-flex gap-2">
          ${can2("actions", "print") ? '<button class="btn btn-soft btn-sm" id="v-print"><i class="bi bi-printer"></i> Print / PDF</button>' : ""}
          ${can2("actions", "export") ? '<button class="btn btn-navy btn-sm" id="v-export"><i class="bi bi-file-earmark-spreadsheet"></i> Export Excel</button>' : ""}</div></div>
        <div id="v-tbl"></div>
      </div>
      <section class="card-x v-tracking mt-3" id="v-tracking" aria-labelledby="v-track-title">
        <div class="v-track-head mb-3">
          <div><h6 class="mb-1" id="v-track-title"><i class="bi bi-signpost-split"></i> Visit tracking map</h6><div class="hint">Numbered recorded visits connected in time order. Lines do not show the roads taken.</div></div>
          <div class="v-track-filters">
            <div><label class="hint d-block" for="v-track-day">Date</label><input class="form-control form-control-sm" type="date" id="v-track-day" value="${esc(mapDay)}"></div>
            <div><label class="hint d-block" for="v-track-rep">Employee</label><select class="form-select form-select-sm" id="v-track-rep"><option value="">Select an employee</option></select></div>
          </div>
        </div>
        <div class="sernova-map-layout"><div>${mapLegend()}<div id="v-track-map" aria-label="Recorded visit locations" hidden></div></div></div>
        <div class="hint mt-2" id="v-track-status" role="status"></div>
      </section>`;
    function datesChanged() {
      quick = "";
      $("#v-quick", host).value = "";
      load2();
    }
    $("#v-from", host).onchange = (e) => {
      from = e.target.value;
      datesChanged();
    };
    $("#v-to", host).onchange = (e) => {
      to = e.target.value;
      datesChanged();
    };
    $("#v-quick", host).onchange = (e) => {
      quick = e.target.value;
      if (!quick) return;
      to = todayKey2();
      from = quick === "today" ? to : quick === "month" ? to.slice(0, 8) + "01" : quick === "all" ? "" : weekStartOf(to);
      $("#v-from", host).value = from;
      $("#v-to", host).value = to;
      load2();
    };
    repPickerKey = "";
    $("#v-area", host).onchange = (e) => {
      area = e.target.value;
      drawTable();
    };
    for (const [id, setter, current2] of [["v-loc", (v) => locFilter = v, locFilter], ["v-risk", (v) => riskFilter = v, riskFilter], ["v-type", (v) => typeFilter = v, typeFilter]]) {
      const el = $("#" + id, host);
      el.value = current2;
      el.onchange = (e) => {
        setter(e.target.value);
        drawTable();
      };
    }
    $("#v-manager", host).onchange = (e) => {
      managerFilter2 = e.target.value;
      drawTable();
    };
    $("#v-q", host).oninput = (e) => {
      q2 = e.target.value;
      drawTable();
    };
    const print = $("#v-print", host), excel = $("#v-export", host);
    if (print) print.onclick = () => {
      if (denyAct("visits", "print")) return;
      const part = visitExport(visibleRows);
      printReport({ title: "Visits Log", meta: [`${quick === "all" ? "All dates" : `${from} to ${to}`} \xB7 ${visibleRows.length} visits`], parts: [part], brand: state.branding, page: "landscape", dir: "ltr", lang: "en", widths: [5, 6, 4, 7, 8, 6, 6, 7, 10, 5, 5, 5, 7, 5, 14] });
    };
    if (excel) excel.onclick = async () => {
      if (denyAct("visits", "export")) return;
      try {
        await exportParts({ filename: `visits-${to}.xlsx`, parts: [visitExport(visibleRows)], dir: "ltr" });
      } catch (e) {
        toast2("Could not export visits. Try again.", "err");
      }
    };
    $("#v-track-day", host).onchange = (e) => {
      mapDay = e.target.value || todayKey2();
      e.target.value = mapDay;
      paintMap();
    };
    $("#v-track-rep", host).onchange = (e) => {
      mapRep = e.target.value;
      rep = mapRep;
      if (repPicker) repPicker.value = rep;
      drawTable();
      paintMap();
    };
    drawTable();
    paintMap();
  }
  const titles = ["Risk", "Date", "Time", "Rep", "Doctor", "Area", "Status", "Single / Double", "Location", "GPS accuracy", "Distance from clinic", "Review", "Products", "Samples", "Notes"];
  const visitLocation = (v) => ({ matched: "Matches reference", reference: "Reference location", mismatch: "Outside reference area" })[v.locationStatus] || "No location";
  const locationText = (v) => [visitLocation(v), v.address || state.doctors.get(v.doctorId)?.address].filter(Boolean).join(" \xB7 ");
  const riskText = (v) => ({ suspect: "Suspected", check: "Needs review", unknown: "No detailed data", ok: "No flag" })[v._risk?.level] || "No flag";
  const reviewText = (v) => ({ approved: "Approved", rejected: "Rejected", confirmed: "Confirmed" })[v.review?.status] || "\u2014";
  const visitValues = (v) => [riskText(v), fmtDay2(v.dayKey), fmtTime(visitTime(v)), v.repName, stripDr(v.doctorName), v.area, KIND_EN[v.kind], v.visitType === "double" ? ["Double", v.withManager].filter(Boolean).join(" \xB7 ") : "Single", locationText(v), Number.isFinite(v.accuracy) ? `${v.accuracy} m` : "\u2014", Number.isFinite(v.refDistance) ? `${Math.round(v.refDistance)} m` : "\u2014", reviewText(v), (v.products || []).join(", "), (v.samples || []).join(", "), v.notes || ""];
  const openRow = (v, target) => {
    if (v) openMapVisitDetails(v, visitSequence(rows2, v), target);
  };
  const visitExport = (list3) => ({ name: "Visits Log", headers: titles, rows: list3.map(visitValues) });
  let visibleRows = [], repPickerKey = "", repPicker;
  const remove = async (list3) => {
    if (denyAct("visits", "del")) return;
    const failed = /* @__PURE__ */ new Set(), successful = /* @__PURE__ */ new Set();
    for (let offset = 0; offset < list3.length; offset += 400) {
      const part = list3.slice(offset, offset + 400), batch = (0, shared_fb_exports.writeBatch)(db);
      for (const row2 of part) batch.delete((0, shared_fb_exports.doc)(db, "visits", row2.id));
      try {
        await batch.commit();
        part.forEach((v) => successful.add(v.id));
      } catch (e) {
        part.forEach((v) => failed.add(v.id));
      }
    }
    rows2 = rows2.filter((v) => !successful.has(v.id));
    cachedMapDay = "";
    if (failed.size) {
      drawTable();
      paintMap();
      throw Error(`Deleted ${successful.size}; ${failed.size} could not be deleted.`);
    }
    paintMap();
  };
  function drawTable() {
    if (!host) return;
    const tbl = $("#v-tbl", host);
    if (!tbl) return;
    const repList = trackingPeople([...rows2, ...state.visits]);
    const key = JSON.stringify(repList.map((p) => [p.id, p.name, p.code]));
    const pickerHost = $("#v-picker", host);
    if (pickerHost && key !== repPickerKey) {
      repPickerKey = key;
      pickerHost.innerHTML = picker({ id: "v-rep-search", value: rep, allLabel: "All reps", placeholder: "Search rep name or code", items: repList.map((e) => ({ v: e.id, label: e.name || e.code || e.id, sub: e.code || "" })) });
      repPicker = bindPicker(host, "v-rep-search", (value) => {
        rep = value;
        mapRep = value;
        paintMap();
        drawTable();
      });
    }
    const areaSelect = $("#v-area", host);
    const areas = [...new Set([...rows2.map((v) => v.area), ...[...state.reps.values()].map((r) => r.area)].filter(Boolean))].sort();
    areaSelect.innerHTML = `<option value="">All areas</option>${areas.map((a) => `<option value="${esc(a)}">${esc(a)}</option>`).join("")}`;
    if (area && !areas.includes(area)) areaSelect.add(new Option(area, area));
    areaSelect.value = area;
    const manager = state.managers.find((m) => managerValue(m) === managerFilter2);
    if (!manager) managerFilter2 = "";
    $("#v-manager", host).innerHTML = managerOptions(state.managers, managerFilter2);
    const needle = normText(q2);
    const list3 = rows2.filter((v) => (!manager || managerOfVisit(manager, v)) && (!rep || v.repId === rep) && (!area || v.area === area) && (!locFilter || (v.locationStatus || "missing") === locFilter) && (!typeFilter || (v.visitType || "single") === typeFilter) && (!needle || normText([v.doctorName, v.notes, ...v.products || []].join(" ")).includes(needle))).map((v) => ({ ...v, _risk: riskForVisit(v, rows2, state.doctors.get(v.doctorId)?.refLocation) })).filter((v) => !riskFilter || (riskFilter === "flagged" ? ["suspect", "check"].includes(v._risk.level) : v._risk.level === riskFilter));
    visibleRows = loaded2 && !tableError && !state.errors.visits ? list3 : [];
    for (const selector of ["#v-print", "#v-export"]) {
      const btn = $(selector, host);
      if (btn) btn.disabled = !visibleRows.length;
    }
    $("#v-title", host).textContent = `Visits Log (${visibleRows.length})`;
    if (!loaded2) {
      tbl.innerHTML = skeleton(2);
      return;
    }
    if (tableError || state.errors.visits) {
      tbl.innerHTML = empty("bi-exclamation-triangle", "Visits could not be loaded.");
      return;
    }
    const allowDelete = state.me?.role === "manager";
    const cols = titles.map((t2, i) => ({ t: t2, render: (v) => {
      const value = visitValues(v)[i];
      if (i === 0 && ["suspect", "check"].includes(v._risk.level)) {
        const app2 = fakeAppOf(v), prov = fakeProviderOf(v), why = riskWhy(v._risk, v);
        return `<span class="badge-soft ${v._risk.level === "suspect" ? "b-danger" : "b-gold"}">${esc(value)}</span>${app2 ? `<div class="risk-app"><i class="bi bi-phone"></i> ${esc(app2)}</div>` : ""}${prov ? `<div class="risk-app">${esc(prov)}</div>` : ""}${why ? `<div class="risk-why">${esc(why)}</div>` : ""}`;
      }
      return `<span title="${esc(value)}">${esc(value || "\u2014")}</span>`;
    }, val: (v) => i === 0 ? (v._risk.score || 0) * 1e13 + (visitTime(v)?.getTime() || 0) : i === 1 ? v.dayKey : i === 2 ? visitTime(v) : visitValues(v)[i] }));
    cols.push({ t: "Actions", render: (v) => `<div class="rq-act"><button type="button" class="btn btn-soft btn-sm" title="View visit" aria-label="View visit" data-viewv="${esc(v.id)}"><i class="bi bi-eye"></i></button>${allowDelete ? `<button type="button" class="btn btn-soft btn-sm" title="Delete visit" aria-label="Delete visit" data-delv="${esc(v.id)}"><i class="bi bi-trash"></i></button>` : ""}</div>` });
    dataTable(tbl, cols, list3, { pageSize: 30, sortIdx: 0, sortDir: -1, onRow: (v) => openRow(v), bulk: allowDelete ? { noun: "visits", confirmNoun: "visits", one: "one visit", warn: "This cannot be undone.", onDelete: remove, reload: drawTable, errText: (e) => e.message } : null });
    tbl.onclick = (e) => {
      const view = e.target.closest("[data-viewv]");
      if (view) {
        openRow(list3.find((v) => v.id === view.dataset.viewv), view);
        return;
      }
      const b = e.target.closest("[data-delv]");
      if (b) deleteOne(b);
    };
    const deleteOne = async (b) => {
      const v = list3.find((r) => r.id === b.dataset.delv);
      if (!v || !await confirmBox(`Delete this visit to ${esc(v.doctorName || "the doctor")}? This cannot be undone.`, "Delete", true)) return;
      b.disabled = true;
      try {
        await remove([v]);
        drawTable();
        toast2("Visit deleted", "ok");
      } catch (e) {
        toast2(e.message, "err");
        b.disabled = false;
      }
    };
  }
  return {
    title: "Visits Log",
    render(h) {
      host = h;
      const existing = $("#v-tracking", host);
      if (!existing) {
        loaded2 = false;
        draw3();
      } else paintMap();
      load2();
    },
    destroy() {
      ++mapGeneration;
      ++tableGeneration;
      if (map2) map2.remove();
      map2 = null;
      host = null;
      rows2 = [];
      mapRep = "";
      rep = "";
      q2 = "";
      mapDay = todayKey2();
      cachedMapDay = "";
      cachedMapRows = [];
    }
  };
})();
var movementPage = (() => {
  let host = null, map2 = null, rows2 = [], rep = "", day = todayKey2(), loaded2 = false;
  const COLORS2 = ["#1755af"];
  async function load2() {
    loaded2 = false;
    draw3();
    try {
      rows2 = (await visitsRange(day, day)).filter(accessibleVisit).map((v) => ({ ...v, _risk: v._risk || riskForVisit(v, state.visits || [], state.doctors.get(v.doctorId)?.refLocation) }));
    } catch (e) {
      rows2 = [];
    }
    loaded2 = true;
    draw3();
  }
  const groups = () => {
    const m = /* @__PURE__ */ new Map();
    rows2.filter((v) => gpsPoint(v) && (!rep || v.repId === rep)).forEach((v) => {
      const k = S6(v.repId) || S6(v.repName);
      if (!m.has(k)) m.set(k, { name: S6(v.repName) || "\u2014", pts: [] });
      m.get(k).pts.push(v);
    });
    return [...m.values()].map((g) => ({ ...g, pts: g.pts.sort(chronological) }));
  };
  const dist = (pts) => pts.length > 1 ? pts.reduce((n, v, i) => i ? n + haversine(pts[i - 1].lat, pts[i - 1].lng, v.lat, v.lng) / 1e3 : 0, 0) : 0;
  function draw3() {
    if (!host) return;
    const gs = loaded2 ? groups() : [];
    const all = gs.flatMap((g) => g.pts).sort(chronological);
    host.innerHTML = `
      <div class="card-x">
        <div class="d-flex align-items-center justify-content-between flex-wrap gap-2 mb-3">
          <div class="d-flex align-items-end gap-2 flex-wrap">
            <div><label class="hint d-block">Date</label><input class="form-control form-control-sm" type="date" id="m-day" value="${esc(day)}"></div>
            <div><label class="hint d-block">Employee</label><select class="form-select form-select-sm" id="m-rep" style="min-width:190px"><option value="">All employees</option>${trackingPeople(rows2).map((e) => `<option value="${esc(e.id)}" ${e.id === rep ? "selected" : ""}>${esc(e.name || e.code || e.id)}</option>`).join("")}</select></div>
          </div>
          <div class="stat-line"><span>Points <b>${all.length}</b></span><span>First <b>${all.length ? esc(fmtTime(all[0].deviceTime)) : "\u2014"}</b></span><span>Last <b>${all.length ? esc(fmtTime(all[all.length - 1].deviceTime)) : "\u2014"}</b></span><span>Distance <b>${gs.length ? gs.reduce((n, g) => n + dist(g.pts), 0).toFixed(1) + " km" : "\u2014"}</b></span></div>
        </div>
        <div class="row g-3">
          <div class="col-12 col-lg-8"><div class="sernova-map-layout"><div>${mapLegend()}<div id="m-map" style="height:58vh;border-radius:6px;border:1px solid var(--line);z-index:1"></div></div></div></div>
          <div class="col-12 col-lg-4"><div class="mv-list">${!loaded2 ? skeleton(2) : !gs.length ? empty("bi-signpost-split", "No points for this day.") : gs.map((g, gi) => `
            <div class="mv-rep"><span class="mv-dot" style="background:${COLORS2[gi % COLORS2.length]}"></span><b>${esc(g.name)}</b><small>${g.pts.length} points \xB7 ${dist(g.pts).toFixed(1)} km</small></div>
            ${g.pts.map((v, i) => {
      const prev = i ? g.pts[i - 1] : null;
      const leg = prev && visitTime(v) && visitTime(prev) ? Math.round((visitTime(v) - visitTime(prev)) / 6e4) : null;
      const vApp = fakeAppOf(v), vProv = fakeProviderOf(v), vWhy = riskWhy(v._risk, v);
      return `<div class="mv-item"><span class="mv-n" style="background:${COLORS2[gi % COLORS2.length]}">${i + 1}</span><div class="mv-t"><b>${esc(fmtTime(visitTime(v)))}</b><small>${esc(stripDr(v.doctorName) || "\u2014")} \xB7 ${esc(v.area || "\u2014")}</small>${v._risk?.level === "suspect" ? `<small class="mv-risk"><i class="bi bi-exclamation-triangle-fill"></i> Flagged${vApp ? ` \xB7 App: ${esc(vApp)}` : ""}${vProv ? ` \xB7 ${esc(vProv)}` : ""}${vWhy ? `<span class="mv-why">${esc(vWhy)}</span>` : ""}</small>` : ""}</div><span class="hint">${leg != null ? `+${leg} min` : "start"}</span>${isAdmin2() ? `<span class="mv-act"><button class="btn btn-soft btn-sm text-danger" data-mvdel="${esc(v.id)}" title="Delete this point"><i class="bi bi-trash"></i></button></span>` : ""}</div>`;
    }).join("")}`).join("")}</div></div>
        </div>
      </div>`;
    $("#m-day", host).onchange = (e) => {
      day = e.target.value;
      load2();
    };
    $("#m-rep", host).onchange = (e) => {
      rep = e.target.value;
      draw3();
    };
    $$("[data-mvdel]", host).forEach((b) => {
      b.onclick = async (ev) => {
        ev.stopPropagation();
        const v = rows2.find((x2) => x2.id === b.dataset.mvdel);
        if (!v) return;
        if (!await confirmBox(`Delete the point at ${esc(fmtTime(visitTime(v)))} (${esc(stripDr(v.doctorName) || "\u2014")})? The visit itself is deleted.`, "Delete", true)) return;
        try {
          await deleteVisit(v.id);
          toast2("Point deleted", "ok");
          load2();
        } catch (x2) {
          toast2(x2.message || String(x2), "err");
        }
      };
    });
    if (map2) {
      map2.remove();
      map2 = null;
    }
    if (!loaded2) return;
    drawMap(gs, $("#m-map", host));
  }
  async function drawMap(gs, el) {
    try {
      await ensureLeaflet();
    } catch (e) {
      return;
    }
    const L2 = window.L;
    if (!L2) return;
    if (!el?.isConnected || el !== host?.querySelector("#m-map")) return;
    if (map2) {
      map2.remove();
      map2 = null;
    }
    const all = gs.flatMap((g) => g.pts);
    map2 = L2.map(el, { scrollWheelZoom: false, minZoom: 10, maxZoom: 19 });
    const latest = rep && state.visits.find((v) => v.repId === rep && accessibleVisit(v) && gpsPoint(v));
    setTrackingViewport(map2, `movement:${day}:${rep || "all"}`, all.map((v) => [v.lat, v.lng]), latest ? [latest.lat, latest.lng] : null);
    let track;
    setupMapStyle(L2, map2, host, { draw: (appearance) => {
      track = drawTracking(L2, map2, all, appearance, { layer: track?.layer, repName: (id) => gs.find((g) => g.pts[0]?.repId === id)?.name, onVisit: openMapVisitDetails });
    } });
  }
  return {
    title: "Movement Log",
    render(h) {
      host = h;
      load2();
    },
    destroy() {
      if (map2) map2.remove();
      map2 = null;
      host = null;
    }
  };
})();
function expensesPage(kind, title, addLabel, cols, form4, totals) {
  let host = null, rows2 = [], loaded2 = false, err = null, q2 = "", unwatch = null;
  const reload2 = async () => {
    try {
      rows2 = await loadKind2(kind);
      err = null;
    } catch (e) {
      err = e;
    }
    loaded2 = true;
    draw3();
  };
  function draw3() {
    if (!host || !host.isConnected) return;
    const isCar = kind === "carexpense";
    const total = rows2.filter((r) => r.status === "approved").reduce((n, r) => n + num5(r.amount), 0);
    const pend = rows2.filter((r) => !r.status || r.status === "pending").length;
    host.innerHTML = `
      ${err ? `<div class="alert alert-warning py-2 small">The records did not load (${esc(errText(err))}). Use Refresh, and check that firestore.rules from this build is published.</div>` : ""}
      ${isCar ? "" : `<div class="row g-3 mb-3">
        <div class="col-6 col-lg-3"><div class="kpi gd"><div class="ic"><i class="bi bi-hourglass-split"></i></div><div><b>${pend}</b><span>Pending approval</span></div></div></div>
        <div class="col-6 col-lg-3"><div class="kpi ok"><div class="ic"><i class="bi bi-check2-circle"></i></div><div><b>${rows2.filter((r) => r.status === "approved").length}</b><span>Approved</span></div></div></div>
        <div class="col-6 col-lg-3"><div class="kpi bad"><div class="ic"><i class="bi bi-x-circle"></i></div><div><b>${rows2.filter((r) => r.status === "rejected").length}</b><span>Rejected</span></div></div></div>
        <div class="col-6 col-lg-3"><div class="kpi"><div class="ic"><i class="bi bi-cash-coin"></i></div><div><b>${Math.round(total).toLocaleString("en-US")}</b><span>${totals || "Approved total (EGP)"}</span></div></div></div>
      </div>`}
      <div class="card-x">
        <div class="d-flex align-items-center justify-content-between flex-wrap gap-2 mb-3">
          <h6 class="mb-0">${title}</h6>
          <div class="d-flex gap-2 align-items-center">
            <input class="form-control form-control-sm" id="e-q" value="${esc(q2)}" placeholder="Search employee or type" style="max-width:220px">
            <button class="btn btn-soft btn-sm text-nowrap" id="e-refresh" title="Reload the records"><i class="bi bi-arrow-clockwise ms-1"></i> Refresh</button>
            <button class="btn btn-gold btn-sm text-nowrap" id="e-add"><i class="bi bi-plus-lg ms-1"></i> ${esc(addLabel)}</button>
          </div>
        </div>
        <div id="e-tbl"></div>
      </div>`;
    const bindRowTools = () => {
      $$("[data-edit]", host).forEach((b) => {
        b.onclick = () => {
          if (denyAct(scrOf2(kind), "edit")) return;
          form4(() => reload2(), rows2.find((r) => (r.rowKey || r.id) === b.dataset.edit));
        };
      });
      $$("[data-del]", host).forEach((b) => {
        b.onclick = async () => {
          const r = rows2.find((x2) => (x2.rowKey || x2.id) === b.dataset.del);
          if (!await confirmBox(`Delete this ${kind === "carexpense" ? "car expense" : "expense"} for ${esc(r.employeeName)}? This cannot be undone.`, "Delete", true)) return;
          if (denyAct(scrOf2(r.kind), "del")) return;
          try {
            await (0, shared_fb_exports.deleteDoc)((0, shared_fb_exports.doc)(db, r.source || COL3, r.id));
            toast2("Deleted", "ok");
            reload2();
          } catch (e) {
            toast2(e.message || String(e), "err");
          }
        };
      });
    };
    bindRowTools();
    const addBtn = $("#e-add", host);
    if (addBtn) addBtn.onclick = () => {
      if (denyAct(scrOf2(kind), "add")) return;
      form4(() => reload2(), null);
    };
    const refreshBtn = $("#e-refresh", host);
    if (refreshBtn) refreshBtn.onclick = () => {
      refreshBtn.disabled = true;
      reload2();
    };
    const s = $("#e-q", host);
    if (s) s.oninput = () => {
      q2 = s.value.trim().toLowerCase();
      paint2();
    };
    const paint2 = () => {
      const list3 = rows2.filter((r) => !q2 || `${r.employeeName} ${r.code} ${r.type}`.toLowerCase().includes(q2));
      if (!loaded2) {
        $("#e-tbl", host).innerHTML = skeleton(2);
        return;
      }
      if (!list3.length) {
        $("#e-tbl", host).innerHTML = empty("bi-wallet2", "No records submitted yet.");
        return;
      }
      dataTable($("#e-tbl", host), cols(rows2), list3, { pageSize: 50, onRow: requestDetails2 });
      $$("[data-att]", host).forEach((b) => {
        b.onclick = () => attsModal(rows2, b.dataset.att);
      });
      $("#e-tbl", host).onclick = async (event) => {
        const b = event.target.closest("[data-ok],[data-no]");
        if (!b || b.disabled) return;
        const row2 = rows2.find((r) => r.rowKey === (b.dataset.ok || b.dataset.no));
        if (!row2) return;
        b.disabled = true;
        try {
          if (await decide2(row2, b.dataset.ok ? "approved" : "rejected")) reload2();
        } catch (e) {
          toast2(e.message || String(e), "err");
        } finally {
          b.disabled = false;
        }
      };
      bindRowTools();
    };
    paint2();
  }
  onFF(() => {
    if (host?.isConnected && !host.contains(document.activeElement)) draw3();
  });
  return { title, render(h) {
    host = h;
    if (!unwatch) unwatch = watchRequests(() => {
      if (host && host.isConnected) reload2();
    }, state.me?.role === "supervisor" ? state.uid : "");
    if (!$("h6", host)) {
      draw3();
      reload2();
    }
  }, destroy() {
    host = null;
    if (unwatch) {
      unwatch();
      unwatch = null;
    }
  } };
}
var decisionCol = {
  t: "",
  cls: "text-end",
  render: (r) => {
    const act = !r.status || r.status === "pending" ? `<button class="btn btn-gold btn-sm" data-ok="${esc(r.rowKey || r.id)}"><i class="bi bi-check2"></i> Approve</button><button class="btn btn-soft btn-sm rq-rej" data-no="${esc(r.rowKey || r.id)}"><i class="bi bi-x"></i> Reject</button>` : statusBadge(r);
    return `<div class="rq-act">${attsBtn(r)}${act}</div>`;
  }
};
var toolsCol = {
  t: "",
  cls: "text-end",
  render: (r) => `<div class="rq-act">${isAdmin2() && r.source === COL3 ? `<button class="btn btn-soft btn-sm" data-edit="${esc(r.rowKey || r.id)}" title="Edit"><i class="bi bi-pencil"></i></button>` : ""}${isAdmin2() ? `<button class="btn btn-soft btn-sm rq-rej" data-del="${esc(r.rowKey || r.id)}" title="Delete"><i class="bi bi-trash"></i></button>` : ""}</div>`
};
function expenseForm(kind, onDone, row2) {
  const isCar = kind === "carexpense";
  const body = `
    ${empBlock()}
    <div class="form-sec">${isCar ? "Trip" : "Expense"}</div>
    <div class="row g-2">
      <div class="col-6 col-md-3"><label class="form-label small">Date *</label><input class="form-control" type="date" id="x-date" value="${todayKey2()}"></div>
      ${isCar ? `
        <div class="col-6 col-md-3"><label class="form-label small">Distance (km) *</label><input class="form-control" type="number" min="0" step="0.1" id="x-km"></div>
        <div class="col-6 col-md-3"><label class="form-label small">Total cost (EGP) *</label><input class="form-control" type="number" min="0" step="0.01" id="x-amount"></div>
        <div class="col-12 col-md-6"><label class="form-label small">From</label><div class="input-group"><input class="form-control" id="x-from" placeholder="Hurghada office"><button class="btn btn-soft" type="button" id="x-from-pick"><i class="bi bi-geo-alt ms-1"></i> Pick on map</button></div><div class="ff-hint" id="x-from-pt">No point picked yet</div></div>
        <div class="col-12 col-md-6"><label class="form-label small">To</label><div class="input-group"><input class="form-control" id="x-to" placeholder="Safaga clinic"><button class="btn btn-soft" type="button" id="x-to-pick"><i class="bi bi-geo-alt ms-1"></i> Pick on map</button></div><div class="ff-hint" id="x-to-pt">No point picked yet</div></div>` : `
        <div class="col-6 col-md-3"><label class="form-label small">Type *</label><select class="form-select" id="x-type"><option>Meal</option><option>Public transport</option><option>Misc.</option></select></div>
        <div class="col-6 col-md-3"><label class="form-label small">Amount (EGP) *</label><input class="form-control" type="number" min="0" step="0.01" id="x-amount"></div>`}
      <div class="col-12"><label class="form-label small">Description</label><textarea class="form-control" id="x-desc" rows="2" maxlength="600"></textarea></div>
      <div class="col-12">${filesHtml2("Attachment")}</div>
    </div>`;
  modal(`${row2 ? "Edit" : "Add"} ${isCar ? "car expense" : "expense"}`, body, {
    size: "modal-lg",
    footer: `<button class="btn btn-soft px-3" data-bs-dismiss="modal">Cancel</button><button class="btn btn-gold px-3" id="x-save">Submit</button>`,
    onMount: (w, api) => {
      let fromPt = null, toPt = null;
      const showPt = (which) => {
        const pt = which === "from" ? fromPt : toPt;
        const el = $(which === "from" ? "#x-from-pt" : "#x-to-pt", w);
        if (el) el.textContent = pt ? `Point: ${pointText(pt)}` : "No point picked yet";
      };
      if (row2) {
        const set = (sel, v) => {
          const el = $(sel, w);
          if (el && v != null) el.value = v;
        };
        set("#rq-emp", row2.employeeId || "");
        set("#x-date", row2.date || "");
        set("#x-amount", row2.amount != null ? row2.amount : "");
        set("#x-desc", row2.description || "");
        if (isCar) {
          set("#x-km", row2.km != null ? row2.km : "");
          set("#x-from", row2.from || "");
          set("#x-to", row2.to || "");
          const pts = carPoints(row2);
          fromPt = pts.from;
          toPt = pts.to;
          showPt("from");
          showPt("to");
        } else set("#x-type", row2.type || "Meal");
      }
      if (isCar) {
        const pick = (which) => () => {
          const cur2 = which === "from" ? fromPt : toPt;
          openPointPicker(which === "from" ? "Pick the trip start" : "Pick the trip end", cur2, (p) => {
            if (which === "from") fromPt = p;
            else toPt = p;
            showPt(which);
            const textEl = $(which === "from" ? "#x-from" : "#x-to", w);
            if (textEl && !textEl.value.trim()) textEl.value = pointText(p);
          });
        };
        $("#x-from-pick", w).onclick = pick("from");
        $("#x-to-pick", w).onclick = pick("to");
        const readText = (which) => {
          const el = $(which === "from" ? "#x-from" : "#x-to", w);
          const p = pointOf(el ? el.value : "");
          if (!p) return;
          if (which === "from") fromPt = p;
          else toPt = p;
          showPt(which);
        };
        $("#x-from", w).onchange = () => readText("from");
        $("#x-to", w).onchange = () => readText("to");
      }
      $("#x-save", w).onclick = async () => {
        const emp = empOf($("#rq-emp", w).value);
        const date = $("#x-date", w).value;
        const amount = num5($("#x-amount", w).value);
        if (!emp) return toast2("Pick an employee", "err");
        if (!date) return toast2("Pick the date", "err");
        if (!amount) return toast2("Enter the amount", "err");
        const btn = $("#x-save", w);
        btn.disabled = true;
        try {
          const files = await readFiles2($("#rq-files", w));
          const data = {
            kind,
            employeeId: emp.id,
            employeeName: emp.name,
            code: nc3(emp.code),
            team: emp.team || "",
            date,
            type: isCar ? "Car" : $("#x-type", w).value,
            description: ($("#x-desc", w).value || "").trim(),
            amount,
            km: isCar ? num5($("#x-km", w).value) : 0,
            from: isCar ? ($("#x-from", w).value || "").trim() : "",
            to: isCar ? ($("#x-to", w).value || "").trim() : "",
            fromLat: isCar && fromPt ? fromPt.lat : null,
            fromLng: isCar && fromPt ? fromPt.lng : null,
            toLat: isCar && toPt ? toPt.lat : null,
            toLng: isCar && toPt ? toPt.lng : null,
            attachments: files.filter((f4) => f4.data)
          };
          if (row2) {
            if (denyAct(scrOf2(row2.kind || data.kind), "edit")) return;
            await (0, shared_fb_exports.updateDoc)((0, shared_fb_exports.doc)(db, row2.source || COL3, row2.id), { ...data, updatedAt: (0, shared_fb_exports.serverTimestamp)() });
          } else await saveReq(data);
          api.close();
          toast2(row2 ? "Updated" : "Saved", "ok");
          onDone();
        } catch (e) {
          btn.disabled = false;
          toast2(e.message || String(e), "err");
        }
      };
    }
  });
}
var expensesPageObj = expensesPage("expense", "Expenses", "Add expense", () => [
  { t: "Employee", render: (r) => `<b>${esc(r.employeeName || "\u2014")}</b>`, val: (r) => S6(r.employeeName) },
  { t: "Code", render: (r) => esc(r.code || "\u2014"), val: (r) => S6(r.code) },
  { t: "Date", render: (r) => esc(fmtDay2(r.date)), val: (r) => S6(r.date) },
  { t: "Type", render: (r) => esc(r.type || "\u2014"), val: (r) => S6(r.type) },
  { t: "Amount (EGP)", cls: "text-end", render: (r) => `<b>${esc(money2(r.amount))}</b>`, val: (r) => num5(r.amount) },
  decisionCol,
  toolsCol
], (onDone, row2) => expenseForm("expense", onDone, row2), "Approved total (EGP)");
var carExpensesPageObj = expensesPage("carexpense", "Car Expenses", "Add car expense", () => [
  { t: "Employee", render: (r) => `<b>${esc(r.employeeName || "\u2014")}</b>`, val: (r) => S6(r.employeeName) },
  { t: "Code", render: (r) => esc(r.code || "\u2014"), val: (r) => S6(r.code) },
  { t: "Date", render: (r) => esc(fmtDay2(r.date)), val: (r) => S6(r.date) },
  { t: "From", render: (r) => esc(r.from || "\u2014"), val: (r) => S6(r.from) },
  { t: "To", render: (r) => esc(r.to || "\u2014"), val: (r) => S6(r.to) },
  { t: "Distance", cls: "text-end", render: (r) => `${num5(r.km).toLocaleString("en-US")} km`, val: (r) => num5(r.km) },
  { t: "Cost", cls: "text-end", render: (r) => `<b>${esc(money2(r.amount))}</b>`, val: (r) => num5(r.amount) },
  decisionCol,
  toolsCol
], (onDone, row2) => expenseForm("carexpense", onDone, row2), "Approved total (EGP)");
function marketingPage(kind, title, addLabel, cols, form4) {
  let host = null, rows2 = [], loaded2 = false, err = null, q2 = "", unwatch = null;
  const reload2 = async () => {
    try {
      rows2 = await loadKind2(kind);
      err = null;
    } catch (e) {
      err = e;
    }
    loaded2 = true;
    draw3();
  };
  function draw3() {
    if (!host || !host.isConnected) return;
    host.innerHTML = `
      ${err ? `<div class="alert alert-warning py-2 small">The records did not load (${esc(errText(err))}). Use Refresh, and check that firestore.rules from this build is published.</div>` : ""}
      <div class="card-x">
        <div class="d-flex align-items-center justify-content-between flex-wrap gap-2 mb-3">
          <h6 class="mb-0">${title}</h6>
          <div class="d-flex gap-2 align-items-center">
            <input class="form-control form-control-sm" id="k-q" value="${esc(q2)}" placeholder="Search" style="max-width:220px">
            <button class="btn btn-soft btn-sm text-nowrap" id="k-refresh" title="Reload the records"><i class="bi bi-arrow-clockwise ms-1"></i> Refresh</button>
          </div>
        </div>
        <div id="k-tbl"></div>
      </div>`;
    const refreshBtn = $("#k-refresh", host);
    if (refreshBtn) refreshBtn.onclick = () => {
      refreshBtn.disabled = true;
      reload2();
    };
    const bindTools = () => {
      $$("[data-edit]", host).forEach((b) => {
        b.onclick = () => form4(() => reload2(), rows2.find((r) => (r.rowKey || r.id) === b.dataset.edit));
      });
      $$("[data-del]", host).forEach((b) => {
        b.onclick = async () => {
          const r = rows2.find((x2) => (x2.rowKey || x2.id) === b.dataset.del);
          if (!await confirmBox("Delete this record? This cannot be undone.", "Delete", true)) return;
          if (denyAct(scrOf2(r.kind), "del")) return;
          try {
            await (0, shared_fb_exports.deleteDoc)((0, shared_fb_exports.doc)(db, r.source || COL3, r.id));
            toast2("Deleted", "ok");
            reload2();
          } catch (e) {
            toast2(e.message || String(e), "err");
          }
        };
      });
    };
    const s = $("#k-q", host);
    if (s) s.oninput = () => {
      q2 = s.value.trim().toLowerCase();
      paint2();
    };
    const paint2 = () => {
      const list3 = rows2.filter((r) => !q2 || `${r.customerName} ${r.title} ${r.employeeName} ${r.type}`.toLowerCase().includes(q2));
      if (!loaded2) {
        $("#k-tbl", host).innerHTML = skeleton(2);
        return;
      }
      if (!list3.length) {
        $("#k-tbl", host).innerHTML = empty("bi-megaphone", "No records submitted yet.");
        return;
      }
      dataTable($("#k-tbl", host), cols(rows2), list3, { pageSize: 50, onRow: requestDetails2 });
      $$("[data-att]", host).forEach((b) => {
        b.onclick = () => attsModal(rows2, b.dataset.att);
      });
      bindTools();
    };
    paint2();
  }
  onFF(() => {
    if (host?.isConnected && !host.contains(document.activeElement)) draw3();
  });
  return { title, render(h) {
    host = h;
    if (!unwatch) unwatch = watchRequests(() => {
      if (host && host.isConnected) reload2();
    }, state.me?.role === "supervisor" ? state.uid : "");
    if (!$("h6", host)) {
      draw3();
      reload2();
    }
  }, destroy() {
    host = null;
    if (unwatch) {
      unwatch();
      unwatch = null;
    }
  } };
}
var REQ_TYPES = ["AV action", "Conference", "Participation", "SAM", "Engagement", "ROI activity"];
var EVENT_TYPES = ["RTD", "SAM", "International", "SA"];
function requestForm(onDone, row2) {
  const body = `
    ${empBlock()}
    <div class="form-sec">Customer request</div>
    <div class="row g-2">
      <div class="col-12 col-md-6"><label class="form-label small">Customer name *</label><input class="form-control" id="x-cust"></div>
      <div class="col-6 col-md-3"><label class="form-label small">Mobile</label><input class="form-control" id="x-mobile" inputmode="tel"></div>
      <div class="col-6 col-md-3"><label class="form-label small">Date *</label><input class="form-control" type="date" id="x-date" value="${todayKey2()}"></div>
      <div class="col-6 col-md-4"><label class="form-label small">Type *</label><select class="form-select" id="x-type">${REQ_TYPES.map((t2) => `<option>${esc(t2)}</option>`).join("")}</select></div>
      <div class="col-6 col-md-4"><label class="form-label small">Target date</label><input class="form-control" type="date" id="x-target"></div>
      <div class="col-12 col-md-4"><label class="form-label small">Budgetary cost (EGP)</label><input class="form-control" type="number" min="0" step="0.01" id="x-cost"></div>
      <div class="col-12"><label class="form-label small">Description</label><textarea class="form-control" id="x-desc" rows="2" maxlength="800"></textarea></div>
      <div class="col-12">${filesHtml2()}</div>
    </div>`;
  modal(`${row2 ? "Edit" : "Add"} customer request`, body, {
    size: "modal-lg",
    footer: `<button class="btn btn-soft px-3" data-bs-dismiss="modal">Cancel</button><button class="btn btn-gold px-3" id="x-save">Submit</button>`,
    onMount: (w, api) => {
      if (row2) {
        const set = (sel, v) => {
          const el = $(sel, w);
          if (el && v != null) el.value = v;
        };
        set("#rq-emp", row2.employeeId || "");
        set("#x-cust", row2.customerName || "");
        set("#x-mobile", row2.mobile || "");
        set("#x-date", row2.date || "");
        set("#x-type", row2.type || REQ_TYPES[0]);
        set("#x-target", row2.targetDate || "");
        set("#x-cost", row2.amount != null ? row2.amount : "");
        set("#x-desc", row2.description || "");
      }
      $("#x-save", w).onclick = async () => {
        const emp = empOf($("#rq-emp", w).value);
        const cust = ($("#x-cust", w).value || "").trim();
        if (!emp) return toast2("Pick an employee", "err");
        if (!cust) return toast2("Customer name is required", "err");
        const btn = $("#x-save", w);
        btn.disabled = true;
        try {
          const files = await readFiles2($("#rq-files", w));
          const data = {
            kind: "crequest",
            employeeId: emp.id,
            employeeName: emp.name,
            code: nc3(emp.code),
            team: emp.team || "",
            customerName: cust,
            mobile: ($("#x-mobile", w).value || "").trim(),
            date: $("#x-date", w).value,
            type: $("#x-type", w).value,
            targetDate: $("#x-target", w).value || "",
            amount: num5($("#x-cost", w).value),
            description: ($("#x-desc", w).value || "").trim(),
            attachments: files.filter((f4) => f4.data)
          };
          if (row2) {
            if (denyAct(scrOf2(row2.kind || data.kind), "edit")) return;
            await (0, shared_fb_exports.updateDoc)((0, shared_fb_exports.doc)(db, row2.source || COL3, row2.id), { ...data, updatedAt: (0, shared_fb_exports.serverTimestamp)() });
          } else await saveReq(data);
          api.close();
          toast2(row2 ? "Updated" : "Saved", "ok");
          onDone();
        } catch (e) {
          btn.disabled = false;
          toast2(e.message || String(e), "err");
        }
      };
    }
  });
}
function eventForm(onDone, row2) {
  const body = `
    ${empBlock()}
    <div class="form-sec">Event</div>
    <div class="row g-2">
      <div class="col-12 col-md-6"><label class="form-label small">Title *</label><input class="form-control" id="x-title"></div>
      <div class="col-6 col-md-3"><label class="form-label small">Event date *</label><input class="form-control" type="date" id="x-date" value="${todayKey2()}"></div>
      <div class="col-6 col-md-3"><label class="form-label small">Type *</label><select class="form-select" id="x-type">${EVENT_TYPES.map((t2) => `<option>${esc(t2)}</option>`).join("")}</select></div>
      <div class="col-6 col-md-3"><label class="form-label small">Target date</label><input class="form-control" type="date" id="x-target"></div>
      <div class="col-6 col-md-2"><label class="form-label small">From</label><input class="form-control" type="time" id="x-from"></div>
      <div class="col-6 col-md-2"><label class="form-label small">To</label><input class="form-control" type="time" id="x-to"></div>
      <div class="col-12 col-md-5"><label class="form-label small">Venue</label><input class="form-control" id="x-venue" placeholder="Hurghada \u2014 Sernova hall"></div>
      <div class="col-6 col-md-4"><label class="form-label small">Cost per doctor (EGP)</label><input class="form-control" type="number" min="0" step="0.01" id="x-cpd"></div>
      <div class="col-6 col-md-4"><label class="form-label small">Total cost (EGP)</label><input class="form-control" type="number" min="0" step="0.01" id="x-total" readonly></div>
      <div class="col-12 col-md-4"><label class="form-label small"># invitees</label><input class="form-control" id="x-count" readonly value="0"></div>
      <div class="col-12">${doctorPickerHtml("x-inv")}</div>
      <div class="col-12"><label class="form-label small">Description</label><textarea class="form-control" id="x-desc" rows="2" maxlength="800"></textarea></div>
      <div class="col-12">${filesHtml2()}</div>
    </div>`;
  modal(`${row2 ? "Edit" : "Add"} event`, body, {
    size: "modal-lg",
    footer: `<button class="btn btn-soft px-3" data-bs-dismiss="modal">Cancel</button><button class="btn btn-gold px-3" id="x-save">Submit</button>`,
    onMount: (w, api) => {
      if (row2) {
        const set = (sel, v) => {
          const el = $(sel, w);
          if (el && v != null) el.value = v;
        };
        set("#rq-emp", row2.employeeId || "");
        set("#x-title", row2.title || "");
        set("#x-date", row2.date || "");
        set("#x-type", row2.type || EVENT_TYPES[0]);
        set("#x-target", row2.targetDate || "");
        set("#x-from", row2.timeFrom || "");
        set("#x-to", row2.timeTo || "");
        set("#x-venue", row2.venue || "");
        set("#x-cpd", row2.costPerDoctor != null ? row2.costPerDoctor : "");
        set("#x-desc", row2.description || "");
      }
      const calc = (rows2) => {
        $("#x-count", w).value = rows2.length;
        $("#x-total", w).value = (rows2.length * num5($("#x-cpd", w).value)).toFixed(2);
      };
      const picker2 = mountDoctorPicker($("[data-doctor-picker]", w), [...state.doctors.values()].filter((d) => areaAllowed(d.area)), {
        initialNames: Array.isArray(row2?.invitees) ? row2.invitees : [],
        onChange: calc
      });
      const inv = () => picker2.values().map((d) => d.name);
      $("#x-cpd", w).oninput = () => calc(picker2.values());
      $("#x-save", w).onclick = async () => {
        const emp = empOf($("#rq-emp", w).value);
        const title = ($("#x-title", w).value || "").trim();
        if (!emp) return toast2("Pick an employee", "err");
        if (!title) return toast2("Title is required", "err");
        const per = $("#x-cpd", w);
        if (!per.checkValidity() || inv().length > 150 || num5($("#x-total", w).value) > 99999999) return toast2("Check the invitee count and event costs.", "err");
        const btn = $("#x-save", w);
        btn.disabled = true;
        try {
          const files = await readFiles2($("#rq-files", w));
          const data = {
            kind: "event",
            employeeId: emp.id,
            employeeName: emp.name,
            code: nc3(emp.code),
            team: emp.team || "",
            title,
            date: $("#x-date", w).value,
            type: $("#x-type", w).value,
            targetDate: $("#x-target", w).value || "",
            timeFrom: $("#x-from", w).value || "",
            timeTo: $("#x-to", w).value || "",
            venue: ($("#x-venue", w).value || "").trim(),
            invitees: inv(),
            inviteeCount: inv().length,
            costPerDoctor: num5($("#x-cpd", w).value),
            amount: num5($("#x-total", w).value),
            description: ($("#x-desc", w).value || "").trim(),
            attachments: files.filter((f4) => f4.data)
          };
          if (row2) {
            if (denyAct(scrOf2(row2.kind || data.kind), "edit")) return;
            await (0, shared_fb_exports.updateDoc)((0, shared_fb_exports.doc)(db, row2.source || COL3, row2.id), { ...data, updatedAt: (0, shared_fb_exports.serverTimestamp)() });
          } else await saveReq(data);
          api.close();
          toast2(row2 ? "Updated" : "Saved", "ok");
          onDone();
        } catch (e) {
          btn.disabled = false;
          toast2(e.message || String(e), "err");
        }
      };
    }
  });
}
var requestsPageObj = marketingPage("crequest", "Customer Requests", "Add request", () => [
  { t: "Customer", render: (r) => `<b>${esc(r.customerName || "\u2014")}</b>${r.mobile ? `<div class="hint">${esc(r.mobile)}</div>` : ""}`, val: (r) => S6(r.customerName) },
  { t: "Employee", render: (r) => esc(r.employeeName || "\u2014"), val: (r) => S6(r.employeeName) },
  { t: "Date", render: (r) => esc(fmtDay2(r.date)), val: (r) => S6(r.date) },
  { t: "Target date", render: (r) => esc(fmtDay2(r.targetDate)), val: (r) => S6(r.targetDate) },
  { t: "Cost", cls: "text-end", render: (r) => `<b>${esc(money2(r.amount))}</b>`, val: (r) => num5(r.amount) },
  { t: "", cls: "text-end", render: (r) => `<div class="rq-act">${attsBtn(r)}${isAdmin2() && r.source === COL3 ? `<button class="btn btn-soft btn-sm" data-edit="${esc(r.rowKey || r.id)}" title="Edit"><i class="bi bi-pencil"></i></button>` : ""}${isAdmin2() ? `<button class="btn btn-soft btn-sm rq-rej" data-del="${esc(r.rowKey || r.id)}" title="Delete"><i class="bi bi-trash"></i></button>` : ""}</div>` }
], (onDone, row2) => requestForm(onDone, row2));
var teamOf = (r) => r.team || ff.employees.find((e) => nc3(e.code) === nc3(r.code))?.team || "";
var eventsPageObj = marketingPage("event", "Events", "Add event", () => [
  { t: "Title", render: (r) => `<b>${esc(r.title || "\u2014")}</b>${r.venue ? `<div class="hint">${esc(r.venue)}</div>` : ""}`, val: (r) => S6(r.title) },
  { t: "Type", render: (r) => `<span class="badge-soft b-secondary">${esc(r.type || "\u2014")}</span>`, val: (r) => S6(r.type) },
  { t: "Event date", render: (r) => esc(fmtDay2(r.eventDate || r.date)), val: (r) => S6(r.eventDate || r.date) },
  { t: "Employee", render: (r) => esc(r.employeeName || "\u2014"), val: (r) => S6(r.employeeName) },
  { t: "Team", render: (r) => esc(teamOf(r) || "\u2014"), val: (r) => S6(teamOf(r)) },
  { t: "Invitees", cls: "text-end", render: (r) => `<b>${num5(r.inviteeCount)}</b>`, val: (r) => num5(r.inviteeCount) },
  { t: "Cost/Doctor", cls: "text-end", render: (r) => esc(money2(r.costPerDoctor)), val: (r) => num5(r.costPerDoctor) },
  { t: "Total cost", cls: "text-end", render: (r) => `<b>${esc(money2(r.amount))}</b>`, val: (r) => num5(r.amount) },
  { t: "", cls: "text-end", render: (r) => `<div class="rq-act">${attsBtn(r)}${isAdmin2() && r.source === COL3 ? `<button class="btn btn-soft btn-sm" data-edit="${esc(r.rowKey || r.id)}" title="Edit"><i class="bi bi-pencil"></i></button>` : ""}${isAdmin2() ? `<button class="btn btn-soft btn-sm rq-rej" data-del="${esc(r.rowKey || r.id)}" title="Delete"><i class="bi bi-trash"></i></button>` : ""}</div>` }
], (onDone, row2) => eventForm(onDone, row2));
onFF(() => {
});

// dash-page-rep.js
var tab = "visits";
var lastId = "";
var statusBadge2 = (r) => r.status === "active" ? '<span class="badge-soft b-success">Active</span>' : '<span class="badge-soft b-danger">Suspended</span>';
var dash_page_rep_default = {
  title: "Rep profile",
  render(host, id) {
    if (id !== lastId) {
      tab = "visits";
      lastId = id;
    }
    if (!isReady("reps", "plans", "visits")) {
      host.innerHTML = skeleton(4);
      return;
    }
    const r = state.reps.get(id);
    if (!r) {
      host.innerHTML = `<a href="#/reps" class="back-link"><i class="bi bi-arrow-right"></i> Reps</a><div class="card-x"><div class="empty"><i class="bi bi-person-x"></i>This rep was not found. They may have been deleted.</div></div>`;
      return;
    }
    const t2 = today(), cur2 = weekStartOf(t2), nxt = addDays(cur2, 7), mo = t2.slice(0, 8) + "01";
    const s = summarize(state.plans, state.visits, mo, t2, t2, { rep: id }), sLate = summarize(state.plans, state.visits, addDays(t2, -35), t2, t2, { rep: id });
    const vs = state.visits.filter((v) => v.repId === id);
    const myDocs = [...state.doctors.values()].filter((d) => d.repId === id);
    const planHtml = (ws3, label) => {
      const p = state.plans.get(`${id}_${ws3}`);
      const st4 = !p ? "" : p.status === "approved" ? '<span class="badge-soft b-success">Approved</span>' : p.status === "submitted" ? '<span class="badge-soft b-gold">Pending approval</span>' : '<span class="badge-soft b-secondary">Draft</span>';
      const days = p ? DAYS.map((d) => (p.days?.[d.key] || []).length ? `<div class="plan-day"><b>${d.name}</b><span>${p.days[d.key].map((x2) => esc(x2.doctorName)).join(", ")}</span></div>` : "").join("") : "";
      return `<div class="card-x"><div class="d-flex justify-content-between align-items-center mb-2"><h6 class="mb-0">${label}</h6>${st4}</div>${p ? days || '<div class="text-secondary small">The plan is empty</div>' : '<div class="text-secondary small">No plan</div>'}</div>`;
    };
    host.innerHTML = `<a href="#/reps" class="back-link"><i class="bi bi-arrow-right"></i> All reps</a>
      <div class="rep-hero"><div class="rh-av">${repAvatar(r, 84)}</div>
        <div class="rh-info"><div class="rh-name">${esc(r.name)} ${statusBadge2(r)}</div>
          <div class="rh-meta"><span><i class="bi bi-hash"></i>Code ${esc(r.code)}</span><span><i class="bi bi-telephone"></i>${esc(r.phone || "No phone")}</span><span><i class="bi bi-geo-alt"></i>${esc(r.area || "\u2014")}</span></div>
          <div class="rh-act no-print"><button class="btn btn-gold btn-sm" id="d-edit"><i class="bi bi-pencil ms-1"></i> Edit details</button><button class="btn btn-light btn-sm" id="d-note"><i class="bi bi-bell ms-1"></i> Send note</button></div></div>
        <div class="rh-rate"><b>${s.rate}%</b><span>This month's achievement</span><small>${s.executed} of ${s.due}</small></div></div>
      <div class="row g-3 mb-3">
        <div class="col-6 col-lg-3"><div class="kpi"><div><b>${s.visits.length}</b><span>Visits this month</span></div></div></div>
        <div class="col-6 col-lg-3"><div class="kpi ok"><div><b>${s.executed}</b><span>Plans done</span></div></div></div>
        <div class="col-6 col-lg-3"><div class="kpi bad"><div><b>${sLate.overdue.length}</b><span>Missed visits (5 weeks)</span></div></div></div>
        <div class="col-6 col-lg-3"><div class="kpi gd"><div><b>${myDocs.length}</b><span>Their registered doctors</span></div></div></div></div>
      ${sLate.overdue.length ? `<div class="alert alert-danger py-2 px-3 mb-3 small"><i class="bi bi-exclamation-octagon ms-1"></i><b>Missed visits not done (${sLate.overdue.length}):</b> ${sLate.overdue.slice(0, 10).map((o) => esc(o.doctorName) + " (" + esc(fmtShortDate(o.dayKey)) + ")").join(", ")}${sLate.overdue.length > 10 ? " \u2026" : ""}</div>` : ""}
      <div class="tabs-x no-print"><button data-t="visits" class="${tab === "visits" ? "on" : ""}">Visits log <span>${vs.length}</span></button><button data-t="plan" class="${tab === "plan" ? "on" : ""}">Plan</button><button data-t="docs" class="${tab === "docs" ? "on" : ""}">Doctors <span>${myDocs.length}</span></button><button data-t="acct" class="${tab === "acct" ? "on" : ""}">Account</button></div>
      <div id="tab-body"></div>`;
    const body = $("#tab-body", host);
    if (tab === "visits") {
      body.innerHTML = `<div class="card-x"><div id="rv-tbl"></div></div>`;
      dataTable($("#rv-tbl", body), [
        { t: "Date", render: (v) => `${esc(fmtShortDate(v.dayKey))} ${fmtTime(v.deviceTime)}`, val: (v) => v.dayKey },
        { t: "Doctor", render: (v) => whoDocT(v.doctorName, v.specialty || ""), val: (v) => v.doctorName },
        { t: "Area", render: (v) => esc(v.area || "\u2014") },
        { t: "Type", render: (v) => (VISIT_KIND[v.kind] || "") + (v.visitType === "double" ? ` \xB7 <span class="badge-soft b-gold">Double${v.withManager ? " " + esc(v.withManager) : ""}</span>` : "") },
        { t: "Location", render: (v) => locBadge(v) }
      ], vs, { onRow: visitDetail, sortIdx: 0, sortDir: -1, pageSize: 15 });
    } else if (tab === "plan") {
      body.innerHTML = `<div class="row g-3"><div class="col-md-6">${planHtml(cur2, "This week's plan")}</div><div class="col-md-6">${planHtml(nxt, "Next week's plan")}</div></div>`;
    } else if (tab === "docs") {
      body.innerHTML = `<div class="card-x">${myDocs.length ? `<table class="dt"><thead><tr><th>Doctor</th><th>Specialty</th><th>Area</th><th>Reference location</th></tr></thead><tbody>${myDocs.slice(0, 200).map((d) => `<tr><td><b>${esc(d.name)}</b></td><td>${esc(d.specialty || "\u2014")}</td><td>${esc(d.area || "\u2014")}</td><td>${d.refLocation ? '<span class="badge-soft b-gold">Saved</span>' : '<span class="badge-soft b-secondary">Not set</span>'}</td></tr>`).join("")}</tbody></table>` : '<div class="empty"><i class="bi bi-person-vcard"></i>No doctors assigned to this rep</div>'}</div>`;
    } else {
      body.innerHTML = `<div class="card-x"><h6>Account</h6><div class="acct-list">
        <div class="acct-row"><div><b>PIN</b><small>Creating a new PIN stops the old one immediately</small></div><button class="btn btn-soft" id="d-pin"><i class="bi bi-key ms-1"></i> Reset</button></div>
        <div class="acct-row"><div><b>\u062A\u0633\u062C\u064A\u0644 \u0627\u0644\u0632\u064A\u0627\u0631\u0627\u062A \u0645\u0646 \u0627\u0644\u0645\u062A\u0635\u0641\u062D (\u0622\u064A\u0641\u0648\u0646)</b><small dir="rtl" style="text-align:right;display:block">\u0645\u0641\u0639\u0651\u0644: \u0627\u0644\u0645\u0646\u062F\u0648\u0628 \u064A\u0642\u062F\u0631 \u064A\u0633\u062C\u0644 \u0632\u064A\u0627\u0631\u0629 \u0645\u0646 \u0645\u062A\u0635\u0641\u062D \u0627\u0644\u0622\u064A\u0641\u0648\u0646\u060C \u0648\u0643\u0644 \u0632\u064A\u0627\u0631\u0629 \u0645\u0646 \u0627\u0644\u0645\u062A\u0635\u0641\u062D \u0628\u062A\u062A\u062D\u0641\u0638 \u0628\u0639\u0644\u0627\u0645\u0629 \xAB\u0645\u0635\u062F\u0631 \u063A\u064A\u0631 \u0645\u062A\u062D\u0642\u0642\xBB \u0648\u0628\u062A\u062F\u062E\u0644 \u0627\u0644\u0645\u0631\u0627\u062C\u0639\u0629. \u0645\u0642\u0641\u0648\u0644: \u0627\u0644\u0632\u064A\u0627\u0631\u0629 \u0645\u0646 \u0627\u0644\u0645\u062A\u0635\u0641\u062D \u0645\u0631\u0641\u0648\u0636\u0629.</small><small>Browser visits for this rep: every browser visit is stored as unverified and goes to review.</small></div><button class="btn ${r.allowBrowserVisits ? "btn-soft text-danger" : "btn-navy"}" id="d-browser">${r.allowBrowserVisits ? "\u0625\u0642\u0641\u0627\u0644" : "\u062A\u0641\u0639\u064A\u0644"}</button></div>
        <div class="acct-row"><div><b>Account status</b><small>${r.status === "active" ? "The account is active. Suspending it stops the rep from using the app" : "The account is suspended now"}</small></div><button class="btn ${r.status === "active" ? "btn-soft text-danger" : "btn-navy"}" id="d-stat">${r.status === "active" ? "Suspend account" : "Activate account"}</button></div>
        <div class="acct-row"><div><b>Delete rep</b><small>Removes the rep, his visits, his plans and his notifications, and his sign-in account too when the app still knows his password. This cannot be undone</small></div><button class="btn btn-soft text-danger" id="d-del"><i class="bi bi-trash ms-1"></i> Permanent delete</button></div></div></div>`;
    }
    $$("[data-t]", host).forEach((b) => b.onclick = () => {
      tab = b.dataset.t;
      this.render(host, id);
    });
    $("#d-edit", host).onclick = () => {
      location.hash = "#/rep-new/" + id;
    };
    $("#d-note", host).onclick = () => modal(
      `Send a note to ${esc(r.name)}`,
      `
        <p class="small text-secondary">The note arrives as an instant notification inside the rep app.</p>
        <textarea id="nt-t" class="form-control" rows="3" maxlength="500" placeholder="Write the note..."></textarea><div id="nt-msg" class="mt-2"></div>`,
      {
        footer: `<button class="btn btn-soft" data-bs-dismiss="modal">Cancel</button><button class="btn btn-gold px-4" id="nt-ok"><i class="bi bi-send ms-1"></i> Send</button>`,
        onMount: (w3, a3) => $("#nt-ok", w3).onclick = async () => {
          const b = $("#nt-ok", w3);
          b.disabled = true;
          try {
            await sendNote(r.id, $("#nt-t", w3).value);
            a3.close();
            toast2("Note sent to rep", "ok");
          } catch (e) {
            $("#nt-msg", w3).innerHTML = `<div class="alert alert-danger py-2 mb-0">${esc(errText(e))}</div>`;
            b.disabled = false;
          }
        }
      }
    );
    if ($("#d-browser", host)) $("#d-browser", host).onclick = async () => {
      const on = !r.allowBrowserVisits;
      const q2 = on ? "\u0627\u0644\u0633\u0645\u0627\u062D \u0644\u0644\u0645\u0646\u062F\u0648\u0628 \u0628\u062A\u0633\u062C\u064A\u0644 \u0632\u064A\u0627\u0631\u0627\u062A \u0645\u0646 \u0627\u0644\u0645\u062A\u0635\u0641\u062D\u061F \u0643\u0644 \u0632\u064A\u0627\u0631\u0629 \u0645\u0646 \u0627\u0644\u0645\u062A\u0635\u0641\u062D \u0628\u062A\u062A\u062D\u0641\u0638 \xAB\u0645\u0635\u062F\u0631 \u063A\u064A\u0631 \u0645\u062A\u062D\u0642\u0642\xBB \u0648\u0628\u062A\u062F\u062E\u0644 \u0627\u0644\u0645\u0631\u0627\u062C\u0639\u0629." : "\u0625\u0642\u0641\u0627\u0644 \u062A\u0633\u062C\u064A\u0644 \u0627\u0644\u0632\u064A\u0627\u0631\u0627\u062A \u0645\u0646 \u0627\u0644\u0645\u062A\u0635\u0641\u062D \u0644\u0647\u0630\u0627 \u0627\u0644\u0645\u0646\u062F\u0648\u0628\u061F";
      if (!await confirmBox(q2, on ? "\u062A\u0641\u0639\u064A\u0644" : "\u0625\u0642\u0641\u0627\u0644")) return;
      try {
        await setBrowserVisits(id, on);
        toast2(on ? "\u062A\u0645 \u0627\u0644\u062A\u0641\u0639\u064A\u0644" : "\u062A\u0645 \u0627\u0644\u0625\u0642\u0641\u0627\u0644", "ok");
      } catch (e) {
        toast2(errText(e), "err");
      }
    };
    if ($("#d-stat", host)) $("#d-stat", host).onclick = async () => {
      const to = r.status === "active" ? "suspended" : "active";
      if (await confirmBox(to === "suspended" ? "Suspend this account? The rep won't be able to use the app." : "Activate the account?")) {
        try {
          await setRepStatus(id, to);
          toast2("Status updated", "ok");
        } catch (e) {
          toast2(errText(e), "err");
        }
      }
    };
    if ($("#d-del", host)) $("#d-del", host).onclick = async () => {
      if (!await confirmBox(`Delete rep ${esc(r.name)} for good? This removes the rep, his visits, his plans and his notifications, and his sign-in account too when the app still knows his password. This cannot be undone.`, "Permanent delete", true)) return;
      try {
        await deleteRep(r);
        toast2("Rep deleted", "ok");
        location.hash = "#/reps";
      } catch (e) {
        toast2(errText(e), "err");
      }
    };
    if ($("#d-pin", host)) $("#d-pin", host).onclick = () => modal(
      "Reset password",
      `<p class="small text-secondary">A new password is created and the old one stops immediately. The rep sets his own password at the next sign-in.</p>
        <input id="np" class="form-control" maxlength="128" value="${esc(defaultPassword(r.name))}" placeholder="New password (at least ${PASSWORD_MIN} characters)"><div id="np-msg" class="mt-2"></div>`,
      { footer: `<button class="btn btn-gold" id="np-ok">Assign</button>`, onMount: (w2, a2) => $("#np-ok", w2).onclick = async () => {
        const pw = String($("#np", w2).value || "").trim();
        if (pw.length < PASSWORD_MIN) {
          $("#np-msg", w2).innerHTML = `<div class="alert alert-danger py-2">The password must be at least ${PASSWORD_MIN} characters</div>`;
          return;
        }
        try {
          await resetPin(r, pw);
          a2.close();
          toast2(`New password for ${r.name}: ${pw}`, "ok", 12e3);
        } catch (e) {
          $("#np-msg", w2).innerHTML = `<div class="alert alert-danger py-2">${esc(errText(e))}</div>`;
        }
      } }
    );
  }
};

// dash-page-repnew.js
var dash_page_repnew_default = {
  title: "Reps",
  noLive: true,
  render(host, id) {
    if (!isReady("reps")) {
      host.innerHTML = skeleton(2);
      return;
    }
    const r = id ? state.reps.get(id) : null;
    if (id && !r) {
      host.innerHTML = `<a href="#/reps" class="back-link"><i class="bi bi-arrow-right"></i> All reps</a><div class="card-x"><div class="empty"><i class="bi bi-person-x"></i>This rep was not found</div></div>`;
      return;
    }
    const back = r ? "#/rep/" + r.id : "#/reps";
    host.innerHTML = `<a href="${back}" class="back-link"><i class="bi bi-arrow-right"></i> ${r ? "Back to the rep profile" : "All reps"}</a>
      <div class="ph"><div><h2>${r ? "Edit rep details" : "Add a new rep"}</h2><div class="ph-sub">${r ? "Edit the details then press save" : "Fill in the basic details; the rep will log in with the code and password"}</div></div></div>
      <div class="row g-3"><div class="col-lg-8"><div class="card-x"><div class="row g-3">
        <div class="col-md-6"><label class="form-label">Full name *</label><input id="rf-name" class="form-control" value="${esc(r?.name || "")}"></div>
        <div class="col-md-6"><label class="form-label">Rep code * ${r ? "(cannot change)" : ""}</label><input id="rf-code" class="form-control" ${r ? "disabled" : ""} value="${esc(r?.code || "")}" placeholder="Example: R001"></div>
        <div class="col-md-6"><label class="form-label">Phone</label><input id="rf-phone" type="tel" class="form-control" value="${esc(r?.phone || "")}"></div>
        <div class="col-md-6"><label class="form-label">Area responsible for</label><input id="rf-area" class="form-control" value="${esc(r?.area || "")}"></div>
        <div class="col-md-6"><label class="form-label">Job title</label><div id="rf-title">${comboHtml(JOB_TITLES, "Search job title", "")}</div></div>
        <div class="col-md-6"></div></div>
        ${r ? "" : `<div class="ff-gap"></div><div class="small text-secondary">The login password is made from the name: the first three letters plus eight digits (example: you48213719). It is shown once after saving and is not stored anywhere. The rep must choose his own password the first time he signs in.</div>`}
        <div id="rf-msg" class="mt-3"></div>
        <div class="d-flex gap-2 mt-4"><button class="btn btn-gold px-4" id="rf-ok"><i class="bi bi-check2 ms-1"></i> ${r ? "Save changes" : "Save and create account"}</button><a class="btn btn-soft" href="${back}">Cancel</a></div></div></div>
      <div class="col-lg-4"><div class="card-x text-center">${r ? repAvatar(r, 84) : '<span class="avatar-fb" style="width:84px;height:84px;font-size:2rem"><i class="bi bi-person-plus"></i></span>'}
        <div class="fw-bold mt-3" style="color:var(--title)">${r ? esc(r.name) : "New rep"}</div>
        <p class="small text-secondary mt-2 mb-0">${r ? "The rep adds their photo from their menu inside the app." : "After saving, give the rep the code and PIN. He can add his own photo from the app."}</p></div></div></div>`;
    wireFF(host);
    const titleBox = $("#rf-title .ff-combo", host);
    if (r && r.title && titleBox) {
      titleBox.querySelector(".ff-in").value = r.title;
      titleBox.dataset.value = r.title;
    }
    $("#rf-ok", host).onclick = async () => {
      const b = $("#rf-ok", host), v = (k) => $("#" + k, host)?.value || "";
      b.disabled = true;
      try {
        const titleV = titleBox ? (titleBox.dataset.value || titleBox.querySelector(".ff-in").value || "").trim() : "";
        const form4 = { name: v("rf-name"), code: v("rf-code"), phone: v("rf-phone"), area: v("rf-area"), pin: defaultPassword(v("rf-name")), title: titleV };
        if (r) {
          await updateRep(r.id, form4);
          toast2("Rep updated", "ok");
          location.hash = "#/rep/" + r.id;
        } else {
          const res = await createRep(form4);
          toast2(`Rep created. Code ${res.code} \u2014 password ${form4.pin}`, "ok", 12e3);
          location.hash = "#/reps";
        }
      } catch (e) {
        $("#rf-msg", host).innerHTML = `<div class="alert alert-danger py-2 mb-0">${esc(errText(e))}</div>`;
        b.disabled = false;
      }
    };
  }
};

// dash-page-managers.js
var norm2 = (v) => String(v || "").toLowerCase().replace(/[\u064B-\u0652\u0640]/g, "").replace(/[أإآٱ]/g, "\u0627").replace(/ى/g, "\u064A").replace(/ة/g, "\u0647").replace(/\s+/g, " ").trim();
var hit = (hay, q2) => {
  const w = norm2(q2).split(" ").filter(Boolean);
  const h = norm2(hay);
  return w.every((k) => h.indexOf(k) >= 0);
};
var SEARCH = `<input class="form-control tm-q" type="search" autocomplete="off" placeholder="\u{1F50D} Search by any part of the name or code" style="max-width:420px">`;
var dash_page_managers_default = {
  title: "Managers",
  render(host) {
    if (!isReady("reps")) {
      host.innerHTML = skeleton(3);
      return;
    }
    startFF();
    host.innerHTML = pageHead("Managers", "A manager is a Field Force record; saving it creates his sign-in account and he sees only his team", `<a class="btn btn-gold px-3" href="#/ff-managers"><i class="bi bi-person-plus ms-1"></i> Add manager</a>`) + `<div class="card-x" id="m-body"><div class="text-secondary small">Loading...</div></div>`;
    if (this._off) this._off();
    this._off = onFF(() => {
      const b = $("#m-body", host);
      if (b && b.isConnected) draw2(b, () => this.render(host));
    });
    draw2($("#m-body", host), () => this.render(host));
  },
  destroy() {
    if (this._off) {
      this._off();
      this._off = null;
    }
  }
};
async function draw2(host, refresh) {
  let sups;
  try {
    sups = await listSupervisors();
  } catch (e) {
    host.innerHTML = `<div class="alert alert-danger">${esc(errText(e))}</div>`;
    return;
  }
  if (!ffReady("managers")) {
    host.innerHTML = `<div class="text-secondary small">Loading manager records\u2026</div>`;
    return;
  }
  sups = sups.filter((s) => managerRecordFor(ff.managers || [], s));
  if (!sups.length) {
    host.innerHTML = `<div class="empty"><i class="bi bi-diagram-3"></i>No managers yet. Add the first one from the button above.</div>`;
    return;
  }
  const teamOf2 = (uid) => [...state.reps.values()].filter((r) => r.managerId === uid && (!ffReady("employees") || employeeFor(ff.employees || [], r)));
  host.innerHTML = `<div class="mb-3">${SEARCH}</div><div class="row g-3" id="m-cards">${sups.map((s) => {
    const team = teamOf2(s.uid);
    return `<div class="col-md-6 col-xl-4 m-card" data-q="${esc([s.name, s.code, ...team.map((r) => r.name + " " + r.code)].join(" "))}"><div class="card-x h-100">
      <div class="d-flex align-items-center gap-2 mb-2"><span class="avatar-fb" style="width:44px;height:44px"><i class="bi bi-person-badge"></i></span>
        <div><b>${esc(s.name || "No name")}</b><br><small class="text-secondary">${esc(displayCode(s.code) || "\u2014")}</small></div></div>
      <div class="small mb-3"><i class="bi bi-people ms-1"></i> ${team.length ? team.map((r) => esc(r.name)).join(", ") : '<span class="text-secondary">No reps yet</span>'}</div>
      <div class="d-flex gap-2">
        <button class="btn btn-gold btn-sm" data-team="${s.uid}" data-n="${esc(s.name)}"><i class="bi bi-people ms-1"></i> Team</button>
        <button class="btn btn-soft btn-sm" data-ren="${s.uid}" data-n="${esc(s.name)}"><i class="bi bi-pencil"></i></button>
        <button class="btn btn-soft btn-sm text-danger me-auto" data-del="${s.uid}" data-n="${esc(s.name)}"><i class="bi bi-trash"></i></button>
      </div></div></div>`;
  }).join("")}</div>`;
  host.querySelector(".tm-q").oninput = (e) => {
    const q2 = e.target.value;
    host.querySelectorAll(".m-card").forEach((c) => {
      c.style.display = hit(c.dataset.q, q2) ? "" : "none";
    });
  };
  host.onclick = async (e) => {
    const t2 = e.target.closest("[data-team],[data-ren],[data-del]");
    if (!t2) return;
    const uid = t2.dataset.team || t2.dataset.ren || t2.dataset.del, name = t2.dataset.n || "";
    if (denyAct("managers", t2.dataset.del ? "del" : "edit")) return;
    if (t2.dataset.team) teamModal(uid, name, refresh);
    if (t2.dataset.ren) {
      modal("Edit manager name", `<label class="form-label">Name</label><input id="rn-name" class="form-control" value="${esc(name)}">`, {
        footer: `<button class="btn btn-gold px-4" id="rn-ok">Save</button>`,
        onMount: (w, api) => {
          $("#rn-ok", w).onclick = async () => {
            if (denyAct("managers", "edit")) return;
            try {
              await renameSupervisor(uid, $("#rn-name", w).value);
              api.close();
              toast2("Name saved", "ok");
              refresh();
            } catch (x2) {
              toast2(errText(x2), "err");
            }
          };
        }
      });
    }
    if (t2.dataset.del) {
      if (await confirmBox(`Delete supervisor account ${esc(name)}? They will not be able to sign in to the dashboard any more. (A supervisor who still has reps cannot be deleted)`, "Delete", true)) {
        try {
          const res = await deleteSupervisor(uid);
          const warn = authWarnText(res && res.auth);
          toast2(warn ? `Manager deleted \u2014 but ${warn}` : "Manager and sign-in account deleted", warn ? "inf" : "ok", warn ? 14e3 : 9e3);
          refresh();
        } catch (x2) {
          toast2(errText(x2), "err");
        }
      }
    }
  };
}
function teamModal(uid, name, refresh) {
  startFF();
  const all = [...state.reps.values()];
  const emps = ff.employees || [];
  const ready = ffReady("employees");
  const reps = (ready ? all.filter((r) => employeeFor(emps, r)) : all).sort((a, b) => a.name.localeCompare(b.name, "ar"));
  modal(`Supervisor team: ${esc(name)}`, `<div class="small text-secondary mb-2">Pick the reps who report to this supervisor. A rep who already belongs to another manager moves here when selected.</div>
    <div class="mb-2">${SEARCH}</div><div style="max-height:320px;overflow:auto" id="tm-list">${reps.map((r) => {
    const owner = r.managerId || "", mine = owner === uid;
    return `<label class="d-flex align-items-center gap-2 py-1 tm-row" data-q="${esc([r.name, r.code, r.phone, r.area].join(" "))}"><input type="checkbox" class="form-check-input tm-cb" value="${r.id}" ${mine ? "checked" : ""}>
        <span>${esc(r.name)} <small class="text-secondary">${esc(displayCode(r.code))}</small></span>
        ${owner && !mine ? '<small class="badge-soft b-gold">Belongs to another manager</small>' : ""}</label>`;
  }).join("") || `<div class="empty"><i class="bi bi-people"></i>${ready ? "No reps yet" : "Employee records are still loading"}</div>`}</div>
    <div id="tm-msg" class="mt-2"></div>`, {
    footer: `<button class="btn btn-gold px-4" id="tm-ok">Save team</button>`,
    onMount: (w, api) => {
      w.querySelector(".tm-q").oninput = (e) => {
        const q2 = e.target.value;
        w.querySelectorAll(".tm-row").forEach((r) => {
          r.style.display = hit(r.dataset.q, q2) ? "" : "none";
        });
      };
      $("#tm-ok", w).onclick = async () => {
        if (denyAct("managers", "edit")) return;
        const b = $("#tm-ok", w);
        b.disabled = true;
        b.textContent = "Saving...";
        try {
          const ids = [...w.querySelectorAll(".tm-cb:checked")].map((c) => c.value);
          await assignTeam(uid, ids);
          api.close();
          toast2("Team saved", "ok");
          refresh();
        } catch (x2) {
          $("#tm-msg", w).innerHTML = `<div class="alert alert-danger py-2 mb-0">${esc(errText(x2))}</div>`;
          b.disabled = false;
          b.textContent = "Save team";
        }
      };
    }
  });
}

// shared-bulk.js
var bulkBar = () => `<div class="bulk-bar">
  <label class="bulk-all-w"><input type="checkbox" class="bulk-all"><span>Select all</span></label>
  <button type="button" class="btn btn-soft btn-sm text-danger bulk-del" disabled><i class="bi bi-trash ms-1"></i> Delete selected</button>
  <span class="small text-secondary bulk-n"></span></div>`;
var bulkCell = (id) => `<td class="bulk-td"><input type="checkbox" class="bulk-row" value="${id}"></td>`;
function wireBulk(host, onDelete) {
  const all = host.querySelector(".bulk-all");
  const del = host.querySelector(".bulk-del");
  const nEl = host.querySelector(".bulk-n");
  const boxes = () => [...host.querySelectorAll("tbody input.bulk-row")];
  const shown = (b) => {
    const tr = b.closest("tr");
    return tr && tr.style.display !== "none";
  };
  const sync = () => {
    const picked = boxes().filter((b) => b.checked);
    const vis = boxes().filter(shown);
    if (del) {
      del.disabled = !picked.length;
      del.innerHTML = `<i class="bi bi-trash ms-1"></i> Delete selected${picked.length ? ` (${picked.length})` : ""}`;
    }
    if (all) all.checked = vis.length > 0 && vis.every((b) => b.checked);
    if (nEl) nEl.textContent = picked.length ? `${picked.length} selected` : "";
  };
  if (all) all.onchange = () => {
    boxes().forEach((b) => {
      if (shown(b)) b.checked = all.checked;
    });
    sync();
  };
  boxes().forEach((b) => {
    b.onchange = sync;
  });
  if (del) del.onclick = async () => {
    const picked = boxes().filter((b) => b.checked).map((b) => b.value);
    if (!picked.length) return;
    del.disabled = true;
    await onDelete(picked);
  };
  sync();
  return sync;
}

// dash-page-ffproducts.js
var norm3 = (v) => String(v || "").toLowerCase().replace(/\s+/g, " ").trim();
var list = () => [...state.products.values()].map((p) => ({ id: p.id, name: p.name || "" })).sort((a, b) => a.name.localeCompare(b.name, "en"));
var dash_page_ffproducts_default = {
  title: "Products",
  render(host) {
    startFF();
    const draw3 = () => {
      if (!state.ready.reps && !state.products.size) {
        host.innerHTML = pageHead("Products", "") + skeleton(2);
        return;
      }
      const rows2 = list();
      host.innerHTML = pageHead(
        "Products",
        "",
        `<button class="btn btn-gold px-3" id="ff-add"><i class="bi bi-plus-lg ms-1"></i> Add product</button>`
      ) + `<div class="card-x">
            <div class="d-flex flex-wrap gap-2 align-items-center mb-3">
              <input class="form-control ff-q" type="search" placeholder="Search any part of a product name" style="max-width:420px">
              <span class="text-secondary small ms-auto">${rows2.length} product${rows2.length === 1 ? "" : "s"}</span>
            </div>
            ${bulkBar()}
            <div class="table-responsive"><table class="table align-middle ff-tbl mb-0"><thead><tr><th class="bulk-td"></th><th>Name</th><th></th></tr></thead>
              <tbody>${rows2.length ? rows2.map((r) => `<tr data-q="${esc(r.name)}">${bulkCell(esc(r.id))}<td><b>${esc(r.name)}</b></td><td class="text-nowrap text-end"><button class="btn btn-soft btn-sm" data-edit="${esc(r.id)}" title="Edit"><i class="bi bi-pencil"></i></button><button class="btn btn-soft btn-sm text-danger" data-del="${esc(r.id)}" title="Delete"><i class="bi bi-trash"></i></button></td></tr>`).join("") : `<tr><td colspan="3"><div class="empty"><i class="bi bi-box-seam"></i>No products yet.</div></td></tr>`}</tbody></table></div>
          </div>`;
      const q2 = host.querySelector(".ff-q");
      if (q2) q2.oninput = () => {
        const v = norm3(q2.value);
        host.querySelectorAll("tbody tr[data-q]").forEach((tr) => {
          tr.style.display = norm3(tr.getAttribute("data-q")).indexOf(v) >= 0 ? "" : "none";
        });
      };
      host.querySelector("#ff-add").onclick = () => {
        if (denyAct("ff-products", "add")) return;
        form(draw3);
      };
      host.querySelectorAll("[data-edit]").forEach((b) => {
        b.onclick = () => {
          if (denyAct("ff-products", "edit")) return;
          form(draw3, rows2.find((r) => r.id === b.getAttribute("data-edit")));
        };
      });
      wireBulk(host, async (ids) => {
        if (!await confirmBox(`Delete ${ids.length} selected product${ids.length === 1 ? "" : "s"}?<br><span class="small">Products still used by a team are skipped.</span>`, "Delete", true)) {
          draw3();
          return;
        }
        let done = 0, skipped = 0;
        for (const id of ids) {
          const p = rows2.find((x2) => x2.id === id);
          try {
            const refs = await freshProductRefs(p.name);
            if (refs.teams.length) throw new Error("used");
            await deleteProduct(id);
            done += 1;
          } catch (e) {
            skipped += 1;
          }
        }
        toast2(`Deleted ${done}${skipped ? `, skipped ${skipped} (still used)` : ""}`, skipped ? "inf" : "ok");
        draw3();
      });
      host.querySelectorAll("[data-del]").forEach((b) => {
        b.onclick = async () => {
          const r = rows2.find((x2) => x2.id === b.getAttribute("data-del"));
          if (!r) return;
          let refs;
          try {
            refs = await freshProductRefs(r.name);
          } catch (e) {
            return blockedMsg("Cannot check references", "Could not read the records that use this product, so it was not deleted.");
          }
          if (refs.teams.length) return blockedMsg("Cannot delete product", `<b>${esc(r.name)}</b> is used by ${refs.teams.length} team${refs.teams.length === 1 ? "" : "s"}: ${refs.teams.map((t2) => esc(t2)).join(", ")}. Remove it from those teams first.`);
          const hist = refs.visits ? `<br><span class="small">Recorded visits keep the product name as history and are not changed.</span>` : "";
          if (!await confirmBox(`Delete product <b>${esc(r.name)}</b>?<br><span class="small">This removes the record only. Nothing else is changed.</span>${hist}`, "Delete", true)) return;
          const beforeDel = state.products.get(r.id) || null;
          productRestore(r.id, null);
          try {
            await deleteProduct(r.id);
            toast2("Deleted", "ok");
          } catch (e) {
            productRestore(r.id, beforeDel);
            toast2(e.message || errText(e), "err");
          }
        };
      });
    };
    draw3();
    this._un = subscribe(draw3);
  },
  destroy() {
    if (this._un) this._un();
  }
};
function openProductForm(refresh, row2) {
  return form(refresh, row2);
}
function form(refresh, row2) {
  const body = `<div class="ff-gap"></div>
    <div class="row g-3"><div class="col-12"><label class="form-label">Name</label><input class="form-control" id="ff-name" placeholder="e.g. Cardio Plus" value="${esc(row2 ? row2.name : "")}"></div></div>
`;
  modal(`${row2 ? "Edit" : "Add"} product`, body, {
    footer: `<button class="btn btn-soft px-3" data-bs-dismiss="modal">Cancel</button><button class="btn btn-gold px-4" id="ff-save">Save</button>`,
    onMount: (w, api) => {
      $("#ff-save", w).onclick = async () => {
        const b = $("#ff-save", w);
        b.disabled = true;
        try {
          const nm = $("#ff-name", w).value.trim();
          if (row2 && nm !== String(row2.name || "").trim()) {
            let refs;
            try {
              refs = await freshProductRefs(row2.name);
            } catch (e) {
              b.disabled = false;
              return blockedMsg("Cannot check references", "Could not read the records that use this product, so the name was not changed.");
            }
            if (refs.teams.length) {
              b.disabled = false;
              return blockedMsg("Cannot rename product", `<b>${esc(row2.name)}</b> is used by ${refs.teams.length} team${refs.teams.length === 1 ? "" : "s"}: ${refs.teams.map((t2) => esc(t2)).join(", ")}. Remove it from those teams first.`);
            }
          }
          if (!nm) {
            toast2("Product name is required", "err");
            b.disabled = false;
            return;
          }
          const pid = row2 ? row2.id : newProductId();
          const before = productUpsert({ id: pid, name: nm });
          api.close();
          toast2(row2 ? "Saved" : "Added", "ok");
          refresh();
          saveProduct(nm, row2 ? row2.id : null, { id: pid }).catch((e) => {
            productRestore(pid, before);
            refresh();
            toast2(e.message || errText(e), "err", 8e3);
          });
        } catch (e) {
          toast2(e.message || errText(e), "err");
          b.disabled = false;
        }
      };
    }
  });
}

// dash-page-ffteams.js
var norm4 = (v) => String(v || "").toLowerCase().replace(/\s+/g, " ").trim();
var prodNames = () => [...state.products.values()].map((p) => p.name).filter(Boolean).sort((a, b) => a.localeCompare(b, "en"));
var dash_page_ffteams_default = {
  title: "Team",
  render(host) {
    startFF();
    const draw3 = () => {
      if (!ffReady("teams")) {
        host.innerHTML = pageHead("Team", "") + skeleton(3);
        return;
      }
      const err = ffError("teams");
      const rows2 = ff.teams || [];
      host.innerHTML = pageHead(
        "Team",
        "",
        `<button class="btn btn-gold px-3" id="ff-add"><i class="bi bi-plus-lg ms-1"></i> Add team</button>`
      ) + (err ? `<div class="alert alert-danger">${esc(errText(err))}</div>` : "") + `<div class="card-x">
            <div class="d-flex flex-wrap gap-2 align-items-center mb-3">
              <input class="form-control ff-q" type="search" placeholder="Search any part of a team name, product or specialty" style="max-width:420px">
              <span class="text-secondary small ms-auto">${rows2.length} team${rows2.length === 1 ? "" : "s"}</span>
            </div>
            ${bulkBar()}
            <div class="table-responsive"><table class="table align-middle ff-tbl mb-0"><thead><tr>
              <th class="bulk-td"></th><th>Name</th><th>Code</th><th>Products</th><th>Specialty</th><th></th>
            </tr></thead><tbody>${rows2.length ? rows2.map((r) => `<tr data-q="${esc([r.name, r.code, (r.products || []).join(" "), (r.specialties || []).join(" "), r.specialty].join(" "))}">
              ${bulkCell(esc(r.id))}
              <td><b>${esc(r.name)}</b></td>
              <td><span class="ff-code">${esc(r.code)}</span></td>
              <td>${(r.products || []).length ? (r.products || []).map((p) => `<span class="ff-tag">${esc(p)}</span>`).join(" ") : '<span class="text-secondary">\u2014</span>'}</td>
              <td>${(r.specialties && r.specialties.length ? r.specialties : r.specialty ? [r.specialty] : []).map((x2) => `<span class="ff-tag">${esc(x2)}</span>`).join(" ") || '<span class="text-secondary">\u2014</span>'}</td>
              <td class="text-nowrap text-end"><button class="btn btn-soft btn-sm" data-edit="${esc(r.id)}" title="Edit"><i class="bi bi-pencil"></i></button>
                <button class="btn btn-soft btn-sm text-danger" data-del="${esc(r.id)}" title="Delete"><i class="bi bi-trash"></i></button></td>
            </tr>`).join("") : `<tr><td colspan="6"><div class="empty"><i class="bi bi-people-fill"></i>No teams yet.</div></td></tr>`}</tbody></table></div>
          </div>`;
      const q2 = host.querySelector(".ff-q");
      if (q2) q2.oninput = () => {
        const v = norm4(q2.value);
        host.querySelectorAll("tbody tr[data-q]").forEach((tr) => {
          tr.style.display = norm4(tr.getAttribute("data-q")).indexOf(v) >= 0 ? "" : "none";
        });
      };
      host.querySelector("#ff-add").onclick = () => {
        if (denyAct("ff-teams", "add")) return;
        form2(null, draw3);
      };
      host.querySelectorAll("[data-edit]").forEach((b) => {
        b.onclick = () => {
          if (denyAct("ff-teams", "edit")) return;
          form2(rows2.find((r) => r.id === b.getAttribute("data-edit")), draw3);
        };
      });
      wireBulk(host, async (ids) => {
        if (!await confirmBox(`Delete ${ids.length} selected team${ids.length === 1 ? "" : "s"}?<br><span class="small">Teams still used by employees are skipped.</span>`, "Delete", true)) {
          draw3();
          return;
        }
        let done = 0, skipped = 0;
        for (const id of ids) {
          try {
            await deleteTeam(id);
            done += 1;
          } catch (e) {
            skipped += 1;
          }
        }
        toast2(`Deleted ${done}${skipped ? `, skipped ${skipped} (still used)` : ""}`, skipped ? "inf" : "ok");
        draw3();
      });
      host.querySelectorAll("[data-del]").forEach((b) => {
        b.onclick = async () => {
          const r = rows2.find((x2) => x2.id === b.getAttribute("data-del"));
          if (!r) return;
          if (!ffReady("employees")) return blockedMsg("Cannot check references", "Employee records are still loading. Try again in a moment.");
          const used = teamUsers(r.name);
          if (used.length) return blockedMsg("Cannot delete team", `<b>${esc(r.name)}</b> is used by ${used.length} employee record${used.length === 1 ? "" : "s"}. Update them first.`);
          if (!await confirmBox(`Delete team <b>${esc(r.name)}</b> (${esc(r.code)})?<br><span class="small">This removes the record only. Nothing else is changed.</span>`, "Delete", true)) return;
          const beforeDel = ffRemove("teams", r.id);
          draw3();
          try {
            await deleteTeam(r.id);
            toast2("Deleted", "ok");
          } catch (e) {
            ffRevert("teams", beforeDel);
            draw3();
            const m = e.message || errText(e);
            if (/^Cannot|still loading/.test(m)) blockedMsg("Cannot delete team", esc(m));
            else toast2(m, "err");
          }
        };
      });
    };
    draw3();
    this._off = onFF(draw3);
  },
  destroy() {
    if (this._off) this._off();
  }
};
function openTeamForm(refresh, row2) {
  return form2(row2, refresh);
}
function form2(row2, refresh) {
  const isEdit = !!row2;
  const body = `<div class="ff-gap"></div>
    <div class="row g-3">
      <div class="col-12 col-md-6"><label class="form-label">Name</label><input class="form-control" id="ff-name" placeholder="e.g. Gamma" value="${esc(row2 ? row2.name : "")}"></div>
      <div class="col-12 col-md-6"><label class="form-label">Code (auto)</label><input class="form-control" id="ff-code" readonly value="${esc(row2 ? row2.code : nextCode("teams"))}"></div>
    </div>
    <div class="ff-gap"></div>
    <div class="row g-3">
      <div class="col-12"><label class="form-label">Products</label>${multiHtml(prodNames(), "Search product", "", "", { text: "No products yet", btn: "Add product", act: "product" })}</div>
      <div class="col-12"><label class="form-label">Specialty</label>${multiHtml(SPECS, "Pick specialties", "", "ff-multi-sp", { text: "No specialties" })}</div>
    </div>
`;
  modal(`${isEdit ? "Edit" : "Add"} team`, body, {
    size: "modal-lg",
    footer: `<button class="btn btn-soft px-3" data-bs-dismiss="modal">Cancel</button><button class="btn btn-gold px-4" id="ff-save">Save</button>`,
    onMount: (w, api) => {
      const prodBox = w.querySelector(".ff-multi:not(.ff-multi-sp)");
      const refreshProds = () => {
        if (!prodBox) return;
        if (prodBox._ffSetItems) prodBox._ffSetItems(prodNames());
        if (prodBox._ffRepaint) prodBox._ffRepaint();
      };
      w.addEventListener("ff:empty-action", (ev) => {
        if (ev.detail === "product") openProductForm(refreshProds);
      });
      const offProds = subscribe(refreshProds);
      w.addEventListener("hidden.bs.modal", offProds);
      if (row2) {
        const multi = w.querySelector(".ff-multi");
        if (multi) multi.dataset.values = JSON.stringify(row2.products || []);
        const sp = w.querySelector(".ff-multi-sp");
        if (sp) sp.dataset.values = JSON.stringify(row2.specialties || (row2.specialty ? String(row2.specialty).split(" \xB7 ") : []));
      }
      wireFF(w);
      $("#ff-save", w).onclick = async () => {
        const b = $("#ff-save", w);
        b.disabled = true;
        try {
          const f4 = {
            name: val(w, "#ff-name"),
            code: val(w, "#ff-code"),
            products: pickVals(w, ".ff-multi:not(.ff-multi-sp)"),
            specialties: pickVals(w, ".ff-multi-sp")
          };
          if (!f4.name) {
            toast2("Team name is required", "err");
            b.disabled = false;
            return;
          }
          if (!f4.specialties || !f4.specialties.length) {
            toast2("Specialty is required", "err");
            b.disabled = false;
            return;
          }
          const recId = row2 ? row2.id : newRecordId("teams");
          const specs = (f4.specialties || []).filter(Boolean);
          const before = ffUpsert("teams", { id: recId, name: f4.name, code: f4.code, products: f4.products || [], specialties: specs, specialty: specs.join(" \xB7 ") });
          api.close();
          toast2(isEdit ? "Saved" : "Added", "ok");
          refresh();
          saveTeam(f4, row2 ? row2.id : null, { id: recId }).catch((e) => {
            ffRevert("teams", before);
            refresh();
            toast2(e.message || errText(e), "err", 8e3);
          });
        } catch (e) {
          const m = e.message || errText(e);
          if (/^Cannot|still loading/.test(m)) {
            b.disabled = false;
            blockedMsg("Cannot save team", esc(m));
          } else {
            toast2(m, "err");
            b.disabled = false;
          }
        }
      };
    }
  });
}

// dash-page-ffpeople.js
var norm5 = (v) => String(v || "").toLowerCase().replace(/\s+/g, " ").trim();
var BLOCKED = /* @__PURE__ */ new Set(["inactive", "stopped", "suspended", "disabled", "blocked", "paused", "off", "deleted"]);
var isStopped = (u) => {
  if (!u) return false;
  if (u.active === false) return true;
  const st4 = String(u.status == null ? "" : u.status).trim().toLowerCase();
  return !!st4 && BLOCKED.has(st4);
};
function credsBox(name, code, isMgr, pw, opts = {}) {
  const ready = !!opts.ready;
  modal(
    "Login ready",
    `<div class="alert alert-success py-2 mb-3"><b>${esc(name)}</b></div>
    <div class="row g-2"><div class="col-12 col-sm-6"><label class="form-label">Code</label><input class="form-control" readonly value="${esc(code)}"></div>
    <div class="col-12 col-sm-6"><label class="form-label">Temporary password</label><div class="d-flex gap-2"><input class="form-control flex-grow-1" readonly id="pt-creds-pw" value="${esc(pw || "")}" style="font-family:ui-monospace,monospace"><button type="button" class="btn btn-soft flex-shrink-0" id="pt-creds-copy"><i class="bi bi-clipboard ms-1"></i> Copy</button></div></div></div>
    <div class="small text-secondary mt-3">Shown once \u2014 the app does not save it. Send it to ${esc(name)} on WhatsApp. ${isMgr ? "He signs in to the dashboard" : "He signs in to the rep app"} with this code and password, and must change it the first time he signs in.</div>
    <div id="pt-creds-status" class="small mt-2" style="color:${ready ? "var(--ok)" : "var(--gold-ink)"}">${ready ? "Login created." : "Creating the login\u2026"}</div>`,
    { footer: `<button class="btn btn-gold px-4" data-bs-dismiss="modal">Done</button>` }
  );
  const copyBtn = document.getElementById("pt-creds-copy");
  if (copyBtn) copyBtn.onclick = async () => {
    try {
      await navigator.clipboard.writeText(pw || "");
    } catch (e) {
      const i = document.getElementById("pt-creds-pw");
      if (i) {
        i.select();
        try {
          document.execCommand("copy");
        } catch (x2) {
        }
      }
    }
    copyBtn.innerHTML = `<i class="bi bi-check2 ms-1"></i> Copied`;
  };
}
function credsStatus(ok) {
  const el = document.getElementById("pt-creds-status");
  if (!el) return;
  if (ok) {
    el.style.color = "var(--ok)";
    el.textContent = "Login created.";
    return;
  }
  el.style.color = "var(--mut2)";
  el.textContent = "Login not created yet. Open New password on the row to create it.";
}
function loginBox(code, pw) {
  return `<div class="row g-2">
      <div class="col-12 col-sm-6"><label class="form-label">Code</label><input class="form-control" readonly value="${esc(code)}"></div>
      ${pw ? `<div class="col-12 col-sm-6"><label class="form-label">Password</label><div class="d-flex gap-2"><input class="form-control flex-grow-1" readonly id="ld-pw" value="${esc(pw)}"><button type="button" class="btn btn-soft flex-shrink-0" id="ld-copy">Copy</button></div></div>` : ""}
    </div>`;
}
function wireLoginBox(w) {
  const b = w.querySelector("#ld-copy");
  if (!b) return;
  b.onclick = async () => {
    const i = w.querySelector("#ld-pw");
    if (!i) return;
    try {
      await navigator.clipboard.writeText(i.value);
      b.textContent = "Copied";
    } catch (e) {
      i.select();
      b.textContent = "Select and copy";
    }
  };
}
var stateBadge = (s) => s === "Active" ? '<span class="badge text-bg-success">Active</span>' : s === "Stopped" ? '<span class="badge text-bg-danger">Stopped</span>' : '<span class="badge text-bg-secondary">No login</span>';
async function mgrCredsModal(r, refresh) {
  const code = r.code;
  const email = r.loginEmail || repEmail(code);
  const uid = String(r.loginUid || "");
  const acc = uid ? await managerAccount(uid) : null;
  let pw = "", changed = false, caveat = "";
  if (acc) changed = acc.pwDefault === false;
  const stopped = acc ? acc.blocked === true : r.loginBlocked === true;
  const note = stopped ? "This account is stopped: it cannot sign in to the dashboard until you activate it again." : pw ? caveat || "Signs in to the dashboard with this code and password. He can change it from Settings whenever he wants." : changed ? "The password was changed by its owner, so the app does not know it. Use Reset password to give him a new one." : r.loginState === "existing" ? "This code already had a login with a password set earlier and it is not saved here. Use Reset password to give this manager a new password." : "No login is saved for this code yet. Use Reset password to create one.";
  modal(
    "Login details",
    `${loginBox(code, pw)}<div class="small text-secondary mt-3">${esc(note)}</div>
    <div class="small mt-2">${stateBadge(stopped ? "Stopped" : pw || changed || r.loginState === "existing" ? "Active" : "No login")}</div>`,
    {
      footer: `<button class="btn btn-soft px-3" id="mc-temp"><i class="bi bi-shuffle ms-1"></i> New temp password</button><button class="btn btn-soft px-3" id="mc-reset">Reset password</button><button class="btn btn-soft px-3" id="mc-stop">${stopped ? "Activate account" : "Stop account"}</button><button class="btn btn-gold px-4" data-bs-dismiss="modal">Done</button>`,
      onMount: (w, api) => {
        wireLoginBox(w);
        const rb = w.querySelector("#mc-reset"), sb = w.querySelector("#mc-stop"), tb = w.querySelector("#mc-temp");
        if (tb) tb.onclick = () => tempPwFlow(String(r.loginUid || ""), r.name, refresh, tb);
        if (rb) rb.onclick = async () => {
          rb.disabled = true;
          if (sb) sb.disabled = true;
          const out = await managerResetLogin(r, refresh);
          if (!out) {
            rb.disabled = false;
            if (sb) sb.disabled = false;
            return;
          }
          api.close();
          toast2(`New login for ${r.name}: ${out.loginCode}`, "ok", 9e3);
          mgrCredsModal({ ...r, ...out }, refresh);
        };
        if (sb) sb.onclick = async () => {
          sb.disabled = true;
          if (rb) rb.disabled = true;
          const ok = await managerSetStopped(r, !stopped, refresh);
          if (!ok) {
            sb.disabled = false;
            if (rb) rb.disabled = false;
            return;
          }
          api.close();
          toast2(stopped ? "Account activated" : "Account stopped", "ok");
          mgrCredsModal({ ...r, loginBlocked: !stopped }, refresh);
        };
      }
    }
  );
}
function showTempPw(name, pw) {
  modal(
    "Temporary password",
    `<div class="alert alert-warning py-2 mb-3">Shown once. Copy it now \u2014 the app does not save it anywhere.</div>
    <label class="form-label">Account</label><input class="form-control mb-2" readonly value="${esc(name || "")}">
    <label class="form-label">Temporary password</label>
    <div class="d-flex gap-2"><input class="form-control flex-grow-1" readonly id="tpw-val" value="${esc(pw)}" style="font-family:ui-monospace,monospace"><button type="button" class="btn btn-gold flex-shrink-0" id="tpw-copy"><i class="bi bi-clipboard ms-1"></i> Copy</button></div>
    <div class="small text-secondary mt-2">Send it to ${esc(name || "this account")} on WhatsApp. He must change it the first time he signs in.</div>`,
    { footer: `<button class="btn btn-soft px-4" data-bs-dismiss="modal">Done</button>` }
  );
  const btn = document.getElementById("tpw-copy");
  if (btn) btn.onclick = async () => {
    try {
      await navigator.clipboard.writeText(pw);
    } catch (e) {
      const i = document.getElementById("tpw-val");
      if (i) {
        i.select();
        try {
          document.execCommand("copy");
        } catch (x2) {
        }
      }
    }
    btn.innerHTML = `<i class="bi bi-check2 ms-1"></i> Copied`;
  };
}
async function tempPwFlow(uid, name, refresh, btn) {
  const id = String(uid || "");
  if (!id) {
    toast2("This record has no login account yet.", "err");
    return;
  }
  if (btn) btn.classList.add("is-busy");
  const out = await setTempPassword(id);
  if (btn) btn.classList.remove("is-busy");
  if (out.status === "not-configured") return blockedMsg("Deletion service is not set up", "The address of the service is empty in this build. Do the one-time setup steps, then upload <b>shared-firebase-config.js</b> with the address filled in.");
  if (out.status === "not-manager") return blockedMsg("Service refused", "The service did not accept this session as the general manager. Check that your profile role is <b>manager</b>.");
  if (out.status === "unauthorized") return blockedMsg("Service refused the session", "Sign out and sign in again, then try once more.");
  if (out.status !== "ok") {
    toast2("Could not set a new password. Try again.", "err");
    return;
  }
  setSessionPw(id, out.password);
  try {
    await markTempPassword(id);
  } catch (e) {
  }
  showTempPw(name, out.password);
  if (refresh) refresh();
}
async function empCredsModal(row2, u, refresh) {
  const login2 = employeeLogin(row2, [...state.reps.values()], await loginPasswords().catch(() => /* @__PURE__ */ new Map()));
  modal(
    "Login",
    `${loginBox(row2.code, login2.password)}<div class="small text-secondary mt-3">${esc(login2.note)}</div>
    <div class="small mt-2">${stateBadge(login2.state)}</div>`,
    // v2.96: النافذة فيها الكود والباسورد و«Reset password» بس — إيقاف/تفعيل الدخول اتشال
    {
      footer: `<button class="btn btn-soft px-3" id="ld-temp"><i class="bi bi-shuffle ms-1"></i> New temp password</button><button class="btn btn-soft px-3" id="ld-newpw">${login2.password ? "Reset password" : "Create the login"}</button>
        <button class="btn btn-gold px-4" data-bs-dismiss="modal">Done</button>`,
      onMount: (w, api) => {
        wireLoginBox(w);
        const b = w.querySelector("#ld-newpw");
        if (b) b.onclick = () => {
          api.close();
          passwordModal(row2, u, refresh);
        };
        const tb = w.querySelector("#ld-temp");
        if (tb) tb.onclick = () => tempPwFlow(String(u && (u.authUid || u.id) || row2.id || ""), row2.name, refresh, tb);
      }
    }
  );
}
async function managerResetLogin(rec, refresh) {
  const name = String(rec.name || "").trim();
  const code = String(rec.code || "").trim();
  const pw = defaultPassword(name);
  const res = await attachManagerLogin({ name, code, password: pw }).catch(() => ({ state: "error" }));
  if (res.state !== "created" && res.state !== "reused") return null;
  const oldUid = String(rec.loginUid || "");
  const saved = await saveManagerLogin(rec.id, { email: res.email || "", loginCode: code, ...res }).then(() => true).catch(() => false);
  if (!saved) return null;
  if (oldUid && oldUid !== res.uid) await retireManagerProfile(oldUid, res.uid);
  if (refresh) refresh();
  return { loginCode: code, loginEmail: res.email || "", loginState: res.state, loginUid: String(res.uid || ""), loginError: "", loginBlocked: false };
}
async function managerSetStopped(rec, stopped, refresh) {
  const uid = String(rec.loginUid || "");
  if (!uid) return false;
  const ok = await setManagerLoginBlocked(uid, stopped).then(() => true).catch(() => false);
  if (!ok) return false;
  await setManagerLoginFlag(rec.id, stopped).catch(() => {
  });
  if (refresh) refresh();
  return true;
}
function passwordModal(row2, rep, refresh) {
  const pw = defaultPassword(row2.name);
  const isNew = !rep;
  modal(isNew ? "Create the login" : "Reset password", `<p class="small text-secondary mb-2">${isNew ? `A login account is created for <b>${esc(row2.name)}</b> with this password.` : `A new password for <b>${esc(row2.name)}</b>. The old one stops working immediately.`}</p>
    <label class="form-label">Code</label><input class="form-control mb-2" readonly value="${esc(row2.code)}">
    <label class="form-label">Password</label><input id="np-pw" class="form-control" value="${esc(pw)}">
    <div class="small text-secondary mt-2">Give them this code and password. They can change it from their own screen whenever they want.</div>
    <div id="np-msg" class="mt-2"></div>`, {
    footer: `<button class="btn btn-soft px-3" data-bs-dismiss="modal">Cancel</button><button class="btn btn-gold px-4" id="np-ok">${isNew ? "Create" : "Reset"}</button>`,
    onMount: (w, api) => {
      const ok = w.querySelector("#np-ok");
      ok.onclick = async () => {
        const val3 = String(w.querySelector("#np-pw").value || "").trim();
        const m = w.querySelector("#np-msg");
        if (val3.length < PASSWORD_MIN) {
          m.innerHTML = `<div class="alert alert-danger py-2 mb-0">The password must be at least ${PASSWORD_MIN} characters.</div>`;
          return;
        }
        ok.disabled = true;
        try {
          if (rep) await resetPin(rep, val3);
          else await prepareRepLogin({ code: row2.code, name: row2.name, area: row2.area, employeeId: row2.id, pin: val3 });
          const body = w.querySelector(".modal-body");
          if (body) body.innerHTML = `<div class="alert alert-success py-2 mb-3">${isNew ? "The login is created." : "The new password is set. The old one stopped working now."}</div>${loginBox(row2.code, val3)}<div class="small text-secondary mt-3">Hand this to ${esc(row2.name)}. They can change it from their own screen whenever they want.</div>`;
          try {
            wireLoginBox(w);
          } catch (e) {
          }
          const f4 = w.querySelector(".modal-footer");
          if (f4) f4.innerHTML = `<button class="btn btn-gold px-4" data-bs-dismiss="modal">Done</button>`;
          toast2(`${isNew ? "Login created" : "New password"} for ${row2.code}: ${val3}`, "ok", 9e3);
          refresh();
        } catch (e) {
          m.innerHTML = `<div class="alert alert-danger py-2 mb-0">${esc(errText(e))}</div>`;
          ok.disabled = false;
        }
      };
    }
  });
}
async function managerLogin2(rec, f4, refresh) {
  const pw = f4.pw || defaultPassword(f4.name);
  const code = String(rec.code || f4.code || "").trim();
  const res = await attachManagerLogin({ name: f4.name, code, password: pw }).catch(() => ({ state: "error" }));
  await saveManagerLogin(rec.id, { email: res.email || "", loginCode: code, ...res }).catch(() => {
  });
  if (refresh) refresh();
  return { ...res, loginCode: code, email: res.email || "", pw };
}
function repsUnderManager(r, uidArg) {
  const uid = String(uidArg || r && r.loginUid || "");
  if (uid) return [...state.reps.values()].filter((x2) => String(x2.managerId || "") === uid).length;
  const nm = String(r && r.name || "").trim();
  return (ff.employees || []).filter((e) => String(e.manager || "").trim() === nm).length;
}
var uidCache = /* @__PURE__ */ new Map();
async function uidOf(code) {
  const k = String(code || "");
  if (!k) return "";
  if (uidCache.has(k)) return uidCache.get(k);
  let u = "";
  try {
    u = await managerUidByCode(k);
  } catch (e) {
    u = "";
  }
  if (u) uidCache.set(k, u);
  return u;
}
function ffPeoplePage(kind) {
  const isMgr = kind === "managers";
  const label = isMgr ? "Managers" : "Employees";
  const one = isMgr ? "manager" : "employee";
  const titles = TITLES[kind];
  return {
    title: label,
    render(host) {
      startFF();
      const draw3 = async () => {
        if (!ffReady(kind)) {
          host.innerHTML = pageHead(label, "") + skeleton(3);
          return;
        }
        const err = ffError(kind);
        const rows2 = ff[kind] || [];
        const mgrUid = /* @__PURE__ */ new Map();
        if (kind === "managers") {
          for (const r of rows2) {
            let u = String(r.loginUid || "");
            if (!u) {
              try {
                u = await uidOf(r.code);
              } catch (e) {
                u = "";
              }
            }
            mgrUid.set(r.id, u);
          }
        }
        const teams = ff.teams.map((t2) => t2.name).filter(Boolean);
        const mgrs = currentManagerProfiles(ff.managers.map((m) => ({ ...m, uid: m.id, role: "manager" }))).map((m) => m.name);
        const repOf = (r) => {
          const c = normCode(r.code), lc = normCode(r.loginCode || "");
          const all = [...state.reps.values()];
          return lc && all.find((u) => normCode(u.loginCode || "") === lc) || all.find((u) => normCode(u.code) === c) || null;
        };
        const isAdmin3 = state.me?.role !== "supervisor";
        host.innerHTML = pageHead(
          label,
          isMgr ? "Saving a manager record creates his sign-in account automatically; his team is set from the Team button on his row." : "",
          `${isAdmin3 ? `<button class="btn btn-soft px-3" id="ff-export" title="Every login the admin created (no passwords are stored in the app)"><i class="bi bi-file-earmark-excel ms-1"></i> Export logins</button>` : ""}<button class="btn btn-gold px-3" id="ff-add"><i class="bi bi-plus-lg ms-1"></i> Add ${one}</button>`
        ) + (err ? `<div class="alert alert-danger">${esc(errText(err))}</div>` : "") + `<div class="card-x">
              <div class="d-flex flex-wrap gap-2 align-items-center mb-3">
                <input class="form-control ff-q" type="search" placeholder="Search any part of a name, code, team or area" style="max-width:420px">
                <span class="text-secondary small ms-auto">${rows2.length} record${rows2.length === 1 ? "" : "s"}</span>
              </div>
              ${bulkBar()}
              <div class="table-responsive"><table class="table align-middle ff-tbl mb-0"><thead><tr>
                <th class="bulk-td"></th><th>Full name</th><th>Code</th><th>Job title</th><th>Team</th>${isMgr ? "" : "<th>Manager</th>"}<th>Area</th><th>Hiring date</th><th></th>
              </tr></thead><tbody>${rows2.length ? rows2.map((r) => {
          const u = isMgr ? null : repOf(r);
          const off2 = !isMgr && isStopped(u);
          const teamN = isMgr ? repsUnderManager(r, mgrUid.get(r.id) || "") : 0;
          return `<tr data-q="${esc([r.name, r.code, r.title, r.team, r.manager, r.area, r.hiredAt].join(" "))}">
                ${bulkCell(esc(r.id))}
                <td><b>${esc(r.name)}</b>${isMgr ? ` <span class="badge-soft b-gold" title="Reps reporting to this manager">${teamN} rep${teamN === 1 ? "" : "s"}</span>` : ""}${off2 ? ' <span class="badge text-bg-danger">Stopped</span>' : ""}</td>
                <td><span class="ff-code">${esc(displayCode(r.code))}</span></td>
                <td><span class="ff-tag">${esc(r.title)}</span></td>
                <td>${esc(r.team || "\u2014")}</td>${isMgr ? "" : `
                <td>${esc(r.manager || "\u2014")}</td>`}
                <td>${esc(r.area || "\u2014")}</td>
                <td>${esc(r.hiredAt || "\u2014")}</td>
                <td class="text-nowrap text-end">${isMgr ? `<button class="btn btn-team btn-sm" data-team="${esc(mgrUid.get(r.id) || "")}" data-mid="${esc(r.id)}" title="Team: pick the reps who report to this manager (${teamN})"><i class="bi bi-people-fill"></i><span class="tm-n">${teamN}</span></button><button class="btn btn-soft btn-sm" data-creds="${esc(r.id)}" title="Login details"><i class="bi bi-key"></i></button>` : `<button class="btn btn-soft btn-sm" data-creds-emp="${esc(r.id)}" title="Login details, password and stop"><i class="bi bi-key"></i> Login</button>`}<button class="btn btn-soft btn-sm" data-edit="${esc(r.id)}" title="Edit"><i class="bi bi-pencil"></i></button>
                  <button class="btn btn-soft btn-sm text-danger" data-del="${esc(r.id)}" title="Delete"><i class="bi bi-trash"></i></button></td>
              </tr>`;
        }).join("") : `<tr><td colspan="9"><div class="empty"><i class="bi bi-people"></i>No ${one} records yet.</div></td></tr>`}</tbody></table></div>
            </div>`;
        const q2 = host.querySelector(".ff-q");
        if (q2) q2.oninput = () => {
          const v = norm5(q2.value);
          host.querySelectorAll("tbody tr[data-q]").forEach((tr) => {
            tr.style.display = norm5(tr.getAttribute("data-q")).indexOf(v) >= 0 ? "" : "none";
          });
        };
        const add = host.querySelector("#ff-add");
        if (add) add.onclick = () => {
          if (denyAct(kind === "managers" ? "ff-managers" : "ff-employees", "add")) return;
          form4(null, teams, mgrs, draw3);
        };
        const exp = host.querySelector("#ff-export");
        if (exp) exp.onclick = async () => {
          if (denyAct(kind === "managers" ? "ff-managers" : "ff-employees", "export")) return;
          exp.disabled = true;
          try {
            const users = [...state.reps.values()];
            const pwMap = await loginPasswords();
            const empRows = employeeRows(ff.employees || [], users, pwMap);
            const accounts = await managerAccounts();
            const mgrRows = managerRows(ff.managers || [], accounts, pwMap);
            const emp = loginSummary(empRows), mgr = loginSummary(mgrRows);
            const empOut = empRows, mgrOut = mgrRows;
            const emp2 = loginSummary(empOut), mgr2 = loginSummary(mgrOut);
            const written = await exportParts({
              dir: "ltr",
              filename: `SernovaTrack-logins-${(/* @__PURE__ */ new Date()).toLocaleDateString("en-CA")}.xlsx`,
              parts: [{ name: "Employees", headers: LOGIN_HEADERS, rows: stripMeta(empOut) }, { name: "Managers", headers: LOGIN_HEADERS, rows: stripMeta(mgrOut) }]
            });
            const tempCount = [...sessionPw.values()].filter(Boolean).length;
            toast2(`Logins exported: ${emp2.total + mgr2.total} records \xB7 ${tempCount ? `${tempCount} temporary password${tempCount === 1 ? "" : "s"} in the \u201C\u0628\u0627\u0633\u0648\u0631\u062F \u0645\u0624\u0642\u062A\u201D column` : "no temporary passwords in this session (press New temp password on a row first)"}${written === "csv" ? " \xB7 CSV (the Excel library did not load)" : ""}`, "ok", 12e3);
          } catch (e) {
            toast2(errText(e) || "Could not export the logins", "err", 8e3);
          } finally {
            exp.disabled = false;
          }
        };
        host.querySelectorAll("[data-creds-emp]").forEach((b) => {
          b.onclick = async () => {
            const r = rows2.find((x2) => x2.id === b.getAttribute("data-creds-emp"));
            if (r) await empCredsModal(r, repOf(r), draw3);
          };
        });
        host.querySelectorAll("[data-team]").forEach((b) => {
          b.onclick = () => {
            const uid = b.getAttribute("data-team");
            const r = rows2.find((x2) => x2.id === b.getAttribute("data-mid"));
            if (!uid) {
              toast2("This manager has no login yet. Open Login details and create one first.", "err");
              return;
            }
            teamModal(uid, r && r.name || "", draw3);
          };
        });
        host.querySelectorAll("[data-creds]").forEach((b) => {
          b.onclick = () => {
            const r = rows2.find((x2) => x2.id === b.getAttribute("data-creds"));
            if (r) mgrCredsModal(r, draw3);
          };
        });
        host.querySelectorAll("[data-edit]").forEach((b) => {
          b.onclick = () => {
            if (denyAct(kind === "managers" ? "ff-managers" : "ff-employees", "edit")) return;
            form4(rows2.find((r) => r.id === b.getAttribute("data-edit")), teams, mgrs, draw3);
          };
        });
        wireBulk(host, async (ids) => {
          if (denyAct(kind === "managers" ? "ff-managers" : "ff-employees", "del")) return;
          if (!await confirmBox(`Delete ${ids.length} selected record${ids.length === 1 ? "" : "s"}?<br><span class="small">Records still referenced by others are skipped.</span>`, "Delete", true)) {
            draw3();
            return;
          }
          let done = 0, skipped = 0;
          const beforeBulk = ffRemoveMany(kind, ids);
          draw3();
          for (const id of ids) {
            try {
              await deleteEmployee(kind, id);
              done += 1;
            } catch (e) {
              skipped += 1;
            }
          }
          if (skipped) {
            ffRevert(kind, beforeBulk);
          }
          toast2(`Deleted ${done}${skipped ? `, skipped ${skipped}` : ""}`, skipped ? "inf" : "ok");
          draw3();
        });
        host.querySelectorAll("[data-del]").forEach((b) => {
          b.onclick = async () => {
            if (denyAct(kind === "managers" ? "ff-managers" : "ff-employees", "del")) return;
            const r = rows2.find((x2) => x2.id === b.getAttribute("data-del"));
            if (!r) return;
            if (kind === "managers") {
              if (!ffReady("employees")) return blockedMsg("Cannot check references", "Employee records are still loading. Try again in a moment.");
              const used = managerUsers(r.name);
              if (used.length) return blockedMsg("Cannot delete manager", `<b>${esc(r.name)}</b> is named by ${used.length} employee record${used.length === 1 ? "" : "s"}. Update them first.`);
            }
            const acc = isMgr ? null : repOf(r);
            const removes = isMgr ? "his manager record, his team and his login account" : acc ? "his employee record, his visits, his plans and his login account" : "his employee record";
            if (!await confirmBox(`Delete ${one} <b>${esc(r.name)}</b> (${esc(r.code)})?<br><span class="small">This removes ${removes}. It cannot be undone.</span>`, "Delete", true)) return;
            b.disabled = true;
            const beforeDel = ffRemove(kind, r.id);
            draw3();
            try {
              let res = null;
              if (isMgr) {
                const uid = String(mgrUid.get(r.id) || "");
                if (uid) res = await deleteSupervisor(uid);
              } else if (acc) {
                res = await removeRepAccount(acc, { withData: true });
              }
              await deleteEmployee(kind, r.id);
              const warn = authWarnText(res && res.auth);
              if (warn) toast2(`${isMgr ? "Manager" : "Employee"} deleted \u2014 but ${warn}`, "inf", 14e3);
              else toast2(`${isMgr ? "Manager" : "Employee"} deleted with the login account`, "ok");
              draw3();
            } catch (e) {
              b.disabled = false;
              ffRevert(kind, beforeDel);
              draw3();
              const m = e.message || errText(e);
              if (/^Cannot|still loading|still has reps/.test(m)) blockedMsg("Cannot delete", esc(m));
              else toast2(m, "err");
            }
          };
        });
      };
      draw3();
      const off = onFF(draw3);
      this._off = off;
    },
    destroy() {
      if (this._off) this._off();
    }
  };
  async function form4(row2, teams, mgrs, refresh) {
    const isEdit = !!row2;
    let code = row2 ? row2.code : nextCode(kind);
    if (!row2 && kind === "managers") {
      try {
        code = await nextManagerCode();
      } catch (e) {
      }
    }
    if (!row2 && kind === "employees") {
      try {
        code = await nextEmployeeCode();
      } catch (e) {
        console.warn("employee code", e);
      }
    }
    const body = `<div class="ff-gap"></div>
      <div class="row g-3">
        <div class="col-12 col-md-6"><label class="form-label">Full name</label><input class="form-control" id="ff-name" placeholder="e.g. Ahmed Abdallah" value="${esc(row2 ? row2.name : "")}"></div>
        <div class="col-12 col-md-6"><label class="form-label">Code (auto)</label><input class="form-control" id="ff-code" readonly value="${esc(code)}"></div>
        <div class="col-12"><label class="form-label">Job title</label>${comboHtml(titles, "Search job title", "")}</div>
      </div>
      <div class="ff-gap"></div>
      <div class="row g-3">
        <div class="col-12 col-md-6"><label class="form-label">Team</label>${comboHtml(teams, "Search team", "", { text: "No teams yet", btn: "Add team", act: "team" })}</div>
        ${isMgr ? "" : `<div class="col-12 col-md-6"><label class="form-label">Manager</label>${comboHtml(mgrs, "Search manager", "", { text: "No managers yet", btn: "Add manager", act: "manager" })}</div>`}
        <div class="col-12 col-md-6"><label class="form-label">Area</label><input class="form-control" id="ff-area" placeholder="e.g. Dahar" value="${esc(row2 ? row2.area : "")}"></div>
        <div class="col-12 col-md-6"><label class="form-label">Hiring date</label>${dateHtml()}</div>
      </div>
`;
    modal(`${isEdit ? "Edit" : "Add"} ${one}`, body, {
      size: "modal-lg",
      footer: `<button class="btn btn-soft px-3" data-bs-dismiss="modal">Cancel</button><button class="btn btn-gold px-4" id="ff-save">Save</button>`,
      onMount: (w, api) => {
        const combosLive = w.querySelectorAll(".ff-combo");
        const teamBox = combosLive[1];
        const mgrBox = isMgr ? null : combosLive[2];
        const refreshLists = () => {
          if (teamBox && teamBox._ffSetItems) {
            teamBox._ffSetItems((ff.teams || []).map((t2) => t2.name));
            teamBox._ffRepaint();
          }
          if (mgrBox && mgrBox._ffSetItems) {
            mgrBox._ffSetItems(currentManagerProfiles(ff.managers.map((m) => ({ ...m, uid: m.id, role: "manager" }))).map((m) => m.name));
            mgrBox._ffRepaint();
          }
        };
        w.addEventListener("ff:empty-action", (ev) => {
          if (ev.detail === "team") openTeamForm(refreshLists);
          else if (ev.detail === "manager") {
            location.hash = "#/managers";
          }
        });
        const offLists = onFF(refreshLists);
        w.addEventListener("hidden.bs.modal", offLists);
        if (row2) {
          const combos = w.querySelectorAll(".ff-combo");
          const setC = (el, v) => {
            if (!el) return;
            el.querySelector(".ff-in").value = v || "";
            el.dataset.value = v || "";
          };
          setC(combos[0], row2.title);
          setC(combos[1], row2.team);
          if (!isMgr) setC(combos[2], row2.manager);
          const d = w.querySelector(".ff-din");
          if (d) {
            d.value = row2.hiredAt || "";
            w.querySelector(".ff-date").dataset.value = row2.hiredAt || "";
          }
        }
        wireFF(w);
        $("#ff-save", w).onclick = async () => {
          const b = $("#ff-save", w);
          b.disabled = true;
          const combos = w.querySelectorAll(".ff-combo");
          const f4 = {
            name: val(w, "#ff-name"),
            code: val(w, "#ff-code"),
            title: combos[0] ? combos[0].dataset.value || combos[0].querySelector(".ff-in").value : "",
            team: combos[1] ? combos[1].dataset.value || combos[1].querySelector(".ff-in").value : "",
            manager: !isMgr && combos[2] ? combos[2].dataset.value || combos[2].querySelector(".ff-in").value : "",
            area: val(w, "#ff-area"),
            hiredAt: w.querySelector(".ff-date").dataset.value || val(w, ".ff-din")
          };
          if (!f4.name) {
            toast2("Full name is required", "err");
            b.disabled = false;
            return;
          }
          if (!f4.title) {
            toast2("Job title is required", "err");
            b.disabled = false;
            return;
          }
          if (!f4.hiredAt) {
            toast2("Hiring date is required", "err");
            b.disabled = false;
            return;
          }
          if (!isEdit) {
            f4.pw = defaultPassword(f4.name);
          }
          api.close();
          const makeLogin = () => createRep({ name: f4.name, code: f4.code, pin: f4.pw || defaultPassword(f4.name), area: f4.area, phone: "" });
          if (isEdit) toast2("Saved", "ok");
          else if (!isMgr) credsBox(f4.name, f4.code, isMgr, f4.pw);
          const recId = row2 ? row2.id : newRecordId(kind);
          const before = ffUpsert(kind, { id: recId, ...f4 });
          refresh();
          saveEmployee(kind, f4, row2 ? row2.id : null, { id: recId }).then((rec) => {
            if (isEdit) return null;
            if (isMgr) return managerLogin2(rec, f4, refresh).then((r) => {
              if (r.state === "created" || r.state === "reused") credsBox(f4.name, f4.code, true, r.pw, { ready: true });
            });
            return makeLogin().then(() => credsStatus(true)).catch(() => credsStatus(false));
          }).catch((e) => {
            ffRevert(kind, before);
            refresh();
            toast2(errText(e) || e.message, "err", 8e3);
          });
        };
      }
    });
  }
}
var dash_page_ffpeople_default = ffPeoplePage("employees");

// dash-page-applog.js
init_shared_firebase_config();
init_shared_fb();
var LIM = 100;
var ROLE = { manager: "General manager", supervisor: "Team manager", rep: "Rep" };
var fmt = (t2) => {
  try {
    const d = t2 && typeof t2.toDate === "function" ? t2.toDate() : t2 ? new Date(t2.seconds ? t2.seconds * 1e3 : t2) : null;
    return d && !isNaN(d) ? d.toLocaleString("en-GB", { day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" }) : "";
  } catch (e) {
    return "";
  }
};
var dash_page_applog_default = {
  title: "App sign-ins",
  async render(host) {
    if (host.dataset.built === "1") return;
    host.dataset.built = "1";
    host.innerHTML = skeleton(3);
    let rows2 = [];
    let err = "";
    try {
      const s = await (0, shared_fb_exports.getDocsFromServer)((0, shared_fb_exports.query)((0, shared_fb_exports.collection)(db, "appSessions"), (0, shared_fb_exports.orderBy)("at", "desc"), (0, shared_fb_exports.limit)(LIM)));
      rows2 = s.docs.map((d) => ({ id: d.id, ...d.data() || {} }));
    } catch (e) {
      err = String(e && (e.code || e.message) || e);
    }
    if (err) {
      host.innerHTML = `<div class="card-x"><h6 class="text-danger">Could not load the sign-ins</h6><div class="small text-secondary">${esc(err)}</div></div>`;
      return;
    }
    const managers = rows2.filter((r) => String(r.role || "") !== "rep").length;
    host.innerHTML = `<div class="card-x"><div class="d-flex justify-content-between align-items-center flex-wrap gap-2">
        <div><h6 class="mb-1">App sign-ins</h6><p class="small text-secondary mb-0">Every time someone signs in to the mobile app it is recorded here: who, which role, when and from what device. Last ${LIM} sign-ins.</p></div>
        <span class="badge-soft b-gold">${rows2.length} total \xB7 ${managers} by managers</span></div></div>
      <div class="card-x mt-3">${rows2.length ? `<div class="table-responsive"><table class="table table-sm align-middle mb-0">
        <thead><tr><th>Name</th><th>Role</th><th>Code</th><th>When</th><th>Device</th></tr></thead>
        <tbody>${rows2.map((r) => `<tr>
          <td>${esc(r.name || "")}</td>
          <td>${esc(ROLE[String(r.role || "")] || String(r.role || ""))}</td>
          <td class="text-secondary">${esc(r.code || "")}</td>
          <td>${esc(fmt(r.at))}</td>
          <td class="text-secondary small">${esc(r.platform || "")}${r.appVer ? " \xB7 " + esc(r.appVer) : ""}</td></tr>`).join("")}</tbody>
      </table></div>${LIM < 300 ? `<div class="mt-3 text-center"><button class="btn btn-soft btn-sm" id="al-more"><i class="bi bi-arrow-down-circle ms-1"></i> Load more</button></div>` : ""}` : `<div class="text-secondary small">No sign-ins recorded yet. The record starts from the next sign-in after this build is uploaded.</div>`}</div>`;
    const more = host.querySelector("#al-more");
    if (more) more.onclick = () => {
      LIM = 300;
      host.dataset.built = "";
      this.render(host);
    };
  }
};

// dash-page-customers.js
var COLS = ["Name", "Type", "Specialty", "Area", "Governorate", "Brick", "Address", "Frequency", "Assigned to"];
var norm6 = (v) => String(v || "").toLowerCase().replace(/\s+/g, " ").trim();
var list2 = () => [...state.doctors.values()].map((d) => {
  const emps = ff.employees || [];
  const acc = d.repId ? state.reps.get(d.repId) : null;
  const emp = d.employeeId && emps.find((e) => e.id === d.employeeId) || acc && emps.find((e) => normCode(e.code) === normCode(acc.code) && normCode(e.name) === normCode(acc.name)) || d.employeeCode && emps.find((e) => normCode(e.code) === normCode(d.employeeCode)) || null;
  const repName = emp ? emp.name || "" : "";
  const repCode = emp ? String(emp.code || "").toUpperCase() : "";
  const empId = emp ? emp.id : d.employeeId || "";
  return {
    id: d.id,
    key: d.key || d.id,
    name: d.name || "",
    type: d.type || "",
    specialty: d.specialty || "",
    specialties: Array.isArray(d.specialties) ? d.specialties : d.specialty ? String(d.specialty).split(" \xB7 ") : [],
    employeeName: d.employeeName || "",
    employeeCode: d.employeeCode || "",
    repId: d.repId || "",
    repName,
    repCode,
    empId,
    repKey: empId ? "emp:" + empId : "",
    area: d.area || "",
    governorate: d.governorate || "",
    brick: d.brick || "",
    address: d.address || "",
    frequency: d.frequency || ""
  };
}).sort((a, b) => a.name.localeCompare(b.name, "en"));
var q = { text: "", type: "", area: "", rep: "" };
var rowVals = (r) => [r.name, r.type, r.specialty, r.area, r.governorate, r.brick, r.address, r.frequency, r.repName || ""];
var exportVals = (r) => [r.name, r.type, r.specialty, r.area, r.governorate, r.brick, r.address, r.frequency, (r.repName || "") + (r.repCode ? ` (${r.repCode})` : "")];
var dash_page_customers_default = {
  title: "Doctors",
  render(host) {
    let shown = [];
    const draw3 = () => {
      if (!state.ready.doctors && !state.doctors.size) {
        host.innerHTML = pageHead("Doctors", "") + skeleton(2);
        return;
      }
      const all = list2();
      const types = [...new Set(all.map((r) => r.type).filter(Boolean))].sort();
      const areas = [...new Set(all.map((r) => r.area).filter(Boolean))].sort();
      const norm8 = (v) => String(v || "").toLowerCase().replace(/[\u064B-\u0652\u0640]/g, "").replace(/[أإآٱ]/g, "\u0627").replace(/ى/g, "\u064A").replace(/ة/g, "\u0647").replace(/\s+/g, " ").trim();
      const emps = repsList();
      const empOf2 = (r) => r.empId && emps.find((e) => e.id === r.empId) || null;
      const counts = /* @__PURE__ */ new Map();
      let oldCount = 0;
      let noneCount = 0;
      all.forEach((r) => {
        if (!r.repKey) {
          noneCount += 1;
          return;
        }
        const e = empOf2(r);
        if (e) counts.set(e.id, (counts.get(e.id) || 0) + 1);
        else oldCount += 1;
      });
      const repItems = emps.filter((e) => counts.get(e.id)).map((e) => ({
        v: "emp:" + e.id,
        label: e.name,
        sub: [e.code, `${counts.get(e.id)} doctor${counts.get(e.id) === 1 ? "" : "s"}`].filter(Boolean).join(" \xB7 ")
      }));
      if (oldCount) repItems.push({ v: "__old", label: "Not linked to an employee", sub: `${oldCount} doctor${oldCount === 1 ? "" : "s"}` });
      if (noneCount) repItems.push({ v: "__none", label: "Unassigned", sub: `${noneCount} doctor${noneCount === 1 ? "" : "s"}` });
      if (q.rep && !repItems.some((i) => i.v === q.rep)) q.rep = "";
      const repLabel = q.rep ? (repItems.find((i) => i.v === q.rep) || {}).label || "" : "All reps";
      const matchRep = (r) => {
        if (!q.rep) return true;
        if (q.rep === "__none") return !r.repKey;
        if (q.rep === "__old") return !!r.repKey && !empOf2(r);
        const id = q.rep.slice(4);
        const e = emps.find((x2) => x2.id === id);
        return !!(e && empOf2(r) && empOf2(r).id === e.id);
      };
      shown = all.filter((r) => (!q.type || r.type === q.type) && (!q.area || r.area === q.area) && matchRep(r));
      const cap = shown.slice(0, 400);
      host.innerHTML = pageHead(
        "Doctors",
        "",
        `<button class="btn btn-navy" id="cu-imp"><i class="bi bi-file-earmark-arrow-down ms-1"></i> Import Excel</button>
         <button class="btn btn-soft" id="cu-exp"><i class="bi bi-file-earmark-arrow-up ms-1"></i> Export Excel</button>
         <button class="btn btn-soft" id="cu-tpl"><i class="bi bi-download ms-1"></i> Ready Excel template</button>
         <button class="btn btn-soft" id="cu-print"><i class="bi bi-printer ms-1"></i> Print / PDF</button>`
      ) + `<div class="card-x">
            <div class="d-flex flex-wrap gap-2 align-items-center mb-3">
              <input class="form-control ff-q" id="cu-q" type="search" placeholder="Search name, type, specialty, area, governorate, brick, address" style="max-width:430px" value="${esc(q.text)}">
              <select class="form-select" id="cu-type" style="max-width:190px"><option value="">All types</option>${types.map((t2) => `<option ${q.type === t2 ? "selected" : ""}>${esc(t2)}</option>`).join("")}</select>
              <select class="form-select" id="cu-area" style="max-width:190px"><option value="">All areas</option>${areas.map((a) => `<option ${q.area === a ? "selected" : ""}>${esc(a)}</option>`).join("")}</select>
              ${picker({ id: "cu-rep", cls: "cu-rep-pk", items: repItems, value: q.rep, allLabel: "All reps", placeholder: "Search rep name or code" })}
              <span class="text-secondary small ms-auto" id="cu-count"></span>
            </div>
            ${bulkBar()}
            <div class="table-responsive"><table class="table align-middle ff-tbl mb-0"><thead><tr>
              <th class="bulk-td"></th><th>Name</th><th>Type</th><th>Specialty</th><th>Area</th><th>Governorate</th><th>Brick</th><th>Address</th><th>Frequency</th><th>Assigned to</th><th></th>
            </tr></thead><tbody>${cap.length ? cap.map((r) => `<tr data-q="${esc(rowVals(r).join(" "))}">
              ${bulkCell(esc(r.id))}
              <td><b>${esc(r.name)}</b></td>
              <td>${r.type ? `<span class="ff-tag">${esc(r.type)}</span>` : '<span class="text-secondary">\u2014</span>'}</td>
              <td>${(r.specialties && r.specialties.length ? r.specialties : r.specialty ? [r.specialty] : []).map((x2) => `<span class="ff-tag">${esc(x2)}</span>`).join(" ") || '<span class="text-secondary">\u2014</span>'}</td>
              <td>${esc(r.area)}</td>
              <td>${esc(r.governorate || "\u2014")}</td>
              <td>${esc(r.brick || "\u2014")}</td>
              <td>${esc(r.address || "\u2014")}</td>
              <td>${esc(r.frequency || "\u2014")}</td>
              <td>${r.repName ? `${esc(r.repName)} <span class="ff-code">${esc(r.repCode)}</span>` : '<span class="text-secondary">Unassigned</span>'}</td>
              <td class="text-nowrap text-end"><button class="btn btn-soft btn-sm" data-edit="${esc(r.id)}" title="Edit"><i class="bi bi-pencil"></i></button>
                <button class="btn btn-soft btn-sm text-danger" data-del="${esc(r.id)}" title="Delete"><i class="bi bi-trash"></i></button></td>
            </tr>`).join("") : `<tr><td colspan="11"><div class="empty"><i class="bi bi-person-vcard"></i>No records yet.</div></td></tr>`}</tbody></table></div>
            ${shown.length > cap.length ? `<div class="text-secondary small mt-2">Showing first ${cap.length} of ${shown.length}. Use search or the filters to narrow the list.</div>` : ""}
          </div>`;
      const inp = $("#cu-q", host);
      const apply2 = () => {
        q.text = inp.value;
        const v = norm8(q.text);
        let n = 0;
        host.querySelectorAll("tbody tr[data-q]").forEach((tr) => {
          const on = v === "" || norm8(tr.getAttribute("data-q")).indexOf(v) >= 0;
          tr.style.display = on ? "" : "none";
          if (on) n += 1;
        });
        const c = $("#cu-count", host);
        if (c) c.textContent = `${n} record${n === 1 ? "" : "s"}`;
      };
      inp.oninput = apply2;
      apply2();
      $("#cu-type", host).onchange = (e) => {
        q.type = e.target.value;
        draw3();
      };
      $("#cu-area", host).onchange = (e) => {
        q.area = e.target.value;
        draw3();
      };
      bindPicker(host, "cu-rep", (v) => {
        q.rep = v || "";
        draw3();
      });
      host.querySelectorAll("[data-edit]").forEach((b) => {
        b.onclick = () => {
          if (denyAct("doctors", "edit")) return;
          form3(draw3, shown.find((r) => r.id === b.getAttribute("data-edit")));
        };
      });
      host.querySelectorAll("[data-del]").forEach((b) => {
        b.onclick = async () => {
          const r = shown.find((x2) => x2.id === b.getAttribute("data-del"));
          if (!r) return;
          if (denyAct("doctors", "del")) return;
          if (!await confirmBox(`Delete <b>${esc(r.name)}</b>${r.area ? ` <span class="text-secondary">(${esc(r.area)})</span>` : ""}?<br><span class="small">Only this record is removed. It cannot be deleted while visits or plans still use it.</span>`, "Delete", true)) return;
          try {
            await deleteDoctorOnly(r.id);
            toast2("Deleted", "ok");
          } catch (e) {
            const m = e.message || errText(e);
            if (/^Cannot/.test(m)) blockedMsg("Cannot delete", esc(m));
            else toast2(m, "err");
          }
        };
      });
      $("#cu-imp", host).onclick = () => {
        if (denyAct("doctors", "add")) return;
        importModal();
      };
      $("#cu-tpl", host).onclick = () => exportXlsx("Doctors-template.xlsx", [{ name: "Doctors", headers: COLS, rows: [
        ["Ahmed Ali", "Doctor", "IM", "Hurghada", "Red Sea", "Hurghada 1", "El Nasr St.", "2 per month"],
        ["Nour Pharmacy", "Pharmacy", "", "Hurghada", "Red Sea", "Hurghada 2", "Sheraton Rd.", "4 per month"]
      ] }]);
      const dataRows = () => {
        const v = norm8(q.text);
        return shown.filter((r) => v === "" || norm8(rowVals(r).join(" ")).indexOf(v) >= 0).map(exportVals);
      };
      $("#cu-exp", host).onclick = () => {
        if (denyAct("doctors", "export")) return;
        exportParts({ filename: `Doctors-${dayKeyOf()}.xlsx`, parts: [{ name: "Doctors", headers: COLS, rows: dataRows() }] });
      };
      wireBulk(host, async (ids) => {
        const ok = await confirmBox(`Delete ${ids.length} selected record${ids.length === 1 ? "" : "s"}?<br><span class="small">Only records with no visits or plans are removed; the rest are skipped.</span>`, "Delete", true);
        if (!ok) {
          draw3();
          return;
        }
        toast2("Deleting\u2026", "inf", 3e3);
        const r = await bulkDeleteDoctors(ids);
        const bits = [];
        if (r.why && r.why.visits) {
          const last2 = (r.skipped || []).filter((x2) => x2.why === "visits" && x2.last).map((x2) => x2.last).sort().pop();
          bits.push(`${r.why.visits} with visits${last2 ? ` (latest ${last2})` : ""}`);
        }
        if (r.why && r.why.plans) {
          const wk = (r.skipped || []).filter((x2) => x2.why === "plans" && x2.week).map((x2) => x2.week).sort().pop();
          bits.push(`${r.why.plans} in weekly plans${wk ? ` (week of ${wk})` : ""}`);
        }
        if (r.why && r.why.other) bits.push(`${r.why.other} failed${r.firstErr ? ` (${errText(r.firstErr)})` : ""}`);
        let hint = "";
        if (r.why && r.why.visits) {
          const first = (r.skipped || []).filter((x2) => x2.why === "visits" && x2.last).map((x2) => x2.last).sort()[0];
          if (first) hint = ` Open Visits and set From date to ${first} to see them.`;
        } else if (r.why && r.why.plans) {
          const wk = (r.skipped || []).filter((x2) => x2.why === "plans" && x2.week).map((x2) => x2.week).sort()[0];
          if (wk) hint = ` Open Plans and set From date to ${wk} to see them.`;
        }
        toast2(`Deleted ${r.done}${bits.length ? `, skipped ${r.skipped.length}: ${bits.join(", ")}` : ""}${hint}`, bits.length ? "inf" : "ok", bits.length ? 8e3 : 1900);
        draw3();
      });
      $("#cu-print", host).onclick = () => {
        if (denyAct("doctors", "print")) return;
        const rows2 = dataRows();
        printReport({ title: "Doctors", sub: `${rows2.length} record${rows2.length === 1 ? "" : "s"}`, meta: [q.type || "All types", q.area || "All areas", repLabel], parts: [{ name: "Doctors", headers: COLS, rows: rows2 }], brand: state.branding, page: "portrait", dir: "ltr", widths: [14, 7, 12, 10, 10, 7, 20, 8, 12] });
      };
    };
    draw3();
    this._un = subscribe(draw3);
  },
  destroy() {
    if (this._un) this._un();
  }
};
function form3(refresh, row2) {
  const body = `<div class="ff-gap"></div>
    <div class="row g-3">
      <div class="col-md-6"><label class="form-label">Name *</label><input class="form-control" id="cu-name" value="${esc(row2 ? row2.name : "")}"></div>
      <div class="col-md-6"><label class="form-label">Type</label><input class="form-control" id="cu-ftype" placeholder="Doctor, Pharmacy, Hospital" value="${esc(row2 ? row2.type : "")}"></div>
      <div class="col-md-6"><label class="form-label">Specialty</label>${multiHtml(SPECS, "Pick specialties")}</div>
      <div class="col-md-6"><label class="form-label">Area *</label><input class="form-control" id="cu-area2" value="${esc(row2 ? row2.area : "")}"></div>
      <div class="col-md-6"><label class="form-label">Governorate</label><input class="form-control" id="cu-gov" value="${esc(row2 ? row2.governorate : "")}"></div>
      <div class="col-md-6"><label class="form-label">Brick</label><input class="form-control" id="cu-brick" value="${esc(row2 ? row2.brick : "")}"></div>
      <div class="col-md-8"><label class="form-label">Address</label><input class="form-control" id="cu-addr" value="${esc(row2 ? row2.address : "")}"></div>
      <div class="col-md-4"><label class="form-label">Frequency</label><input class="form-control" id="cu-freq" placeholder="e.g. 2 per month" value="${esc(row2 ? row2.frequency : "")}"></div>
      <div class="col-md-6"><label class="form-label">Assigned to</label>${picker({ id: "cu-rep", allLabel: "Unassigned", placeholder: "Search employee name or code", items: repsList().map((e) => ({ v: "emp:" + e.id, label: e.name || "", sub: [e.code, e.area].filter(Boolean).join(" \xB7 ") })), value: row2 && row2.empId ? "emp:" + row2.empId : "" })}</div>
    </div>`;
  modal(row2 ? "Edit doctor" : "Add doctor", body, {
    footer: `<button class="btn btn-soft px-3" data-bs-dismiss="modal">Cancel</button><button class="btn btn-gold px-4" id="cu-save">Save</button>`,
    onMount: (w, api) => {
      wireFF(w);
      bindPicker(w, "cu-rep");
      if (row2 && (row2.specialties || []).length) {
        const m = w.querySelector(".ff-multi");
        if (m) m.dataset.values = JSON.stringify(row2.specialties);
      }
      $("#cu-save", w).onclick = async () => {
        if (denyAct("doctors", row2 ? "edit" : "add")) return;
        const b = $("#cu-save", w);
        b.disabled = true;
        const pickV = ($("#cu-rep", w) || {}).value || "";
        const empSel = pickV.startsWith("emp:") ? repsList().find((e) => e.id === pickV.slice(4)) || null : null;
        try {
          await saveCustomer({
            name: val(w, "#cu-name"),
            type: val(w, "#cu-ftype"),
            specialties: pickVals(w, ".ff-multi"),
            area: val(w, "#cu-area2"),
            governorate: val(w, "#cu-gov"),
            brick: val(w, "#cu-brick"),
            address: val(w, "#cu-addr"),
            frequency: val(w, "#cu-freq"),
            employeeId: empSel ? empSel.id : "",
            employeeName: empSel ? empSel.name : "",
            employeeCode: empSel ? empSel.code : "",
            repId: empSel ? state.reps.get(empSel.accountId) ? empSel.accountId : "" : ""
          }, row2 ? row2.id : null);
          api.close();
          toast2(row2 ? "Saved" : "Added", "ok");
          refresh();
        } catch (e) {
          const m = e.message || errText(e);
          if (/^Cannot/.test(m)) {
            b.disabled = false;
            blockedMsg("Cannot save", esc(m));
          } else {
            toast2(m, "err");
            b.disabled = false;
          }
        }
      };
    }
  });
}
var HEAD = {
  name: ["name", "customer", "customer name", "\u0627\u0633\u0645", "\u0627\u0644\u0627\u0633\u0645", "\u0627\u0633\u0645 \u0627\u0644\u0639\u0645\u064A\u0644", "\u0627\u0633\u0645 \u0627\u0644\u0637\u0628\u064A\u0628"],
  type: ["type", "\u0627\u0644\u0646\u0648\u0639", "\u0646\u0648\u0639"],
  specialty: ["specialty", "speciality", "\u0627\u0644\u062A\u062E\u0635\u0635", "\u062A\u062E\u0635\u0635"],
  area: ["area", "\u0627\u0644\u0645\u0646\u0637\u0642\u0629", "\u0645\u0646\u0637\u0642\u0629"],
  governorate: ["governorate", "\u0627\u0644\u0645\u062D\u0627\u0641\u0638\u0629", "\u0645\u062D\u0627\u0641\u0638\u0629"],
  brick: ["brick", "\u0627\u0644\u0628\u0631\u0643", "\u0627\u0644\u0628\u0631\u064A\u0643", "\u0628\u0631\u0643"],
  address: ["address", "\u0627\u0644\u0639\u0646\u0648\u0627\u0646", "\u0639\u0646\u0648\u0627\u0646"],
  frequency: ["frequency", "\u0627\u0644\u062A\u0643\u0631\u0627\u0631", "\u0645\u0639\u062F\u0644 \u0627\u0644\u062A\u0643\u0631\u0627\u0631", "\u0627\u0644\u0632\u064A\u0627\u0631\u0627\u062A", "\u0645\u0639\u062F\u0644 \u0627\u0644\u0632\u064A\u0627\u0631\u0629"]
};
function headerIndex(cells) {
  const idx = {};
  (cells || []).forEach((c, i) => {
    const v = norm6(c).replace(/[.:*]/g, "").trim();
    for (const k in HEAD) {
      if (idx[k] == null && HEAD[k].some((h) => norm6(h) === v)) idx[k] = i;
    }
  });
  return idx;
}
function parseCustomerRows(rows2, existingKeys = /* @__PURE__ */ new Set()) {
  const hIdx = rows2.findIndex((r) => Object.keys(headerIndex(r)).length >= 2);
  if (hIdx < 0) return { error: "No header row found. Download the ready template and fill it." };
  const idx = headerIndex(rows2[hIdx]);
  if (idx.name == null || idx.area == null) return { error: "The file must have a Name column and an Area column." };
  const items = [], seen = /* @__PURE__ */ new Set();
  for (let i = hIdx + 1; i < rows2.length; i++) {
    const r = rows2[i] || [];
    if (!r.length || r.every((c) => String(c == null ? "" : c).trim() === "")) continue;
    const g = (k) => idx[k] == null ? "" : String(r[idx[k]] == null ? "" : r[idx[k]]).trim();
    const it = {
      line: i + 1,
      name: stripDr(g("name")),
      area: g("area"),
      type: g("type"),
      specialty: g("specialty"),
      governorate: g("governorate"),
      brick: g("brick"),
      address: g("address"),
      frequency: g("frequency"),
      id: "",
      state: "ok",
      reason: ""
    };
    if (!it.name || !it.area) {
      it.state = "incomplete";
      it.reason = "Name and Area are required";
    } else {
      it.id = doctorId(it.name, it.area);
      if (seen.has(it.id)) {
        it.state = "dupfile";
        it.reason = "repeated row in the file";
      } else if (existingKeys.has(it.id)) {
        it.state = "dupdb";
        it.reason = "already exists, not changed";
      }
      seen.add(it.id);
    }
    items.push(it);
  }
  return { items };
}
var ST = { ok: ["Ready", "success"], incomplete: ["Missing data", "danger"], dupfile: ["Repeated in file", "secondary"], dupdb: ["Already exists", "secondary"] };
function importModal() {
  let parsed = null;
  startFF();
  const empItems = () => (ff.employees || []).map((e) => ({ v: e.id, label: e.name || "", sub: [e.code, e.area].filter(Boolean).join(" \xB7 ") }));
  const emps = empItems();
  modal(
    "Import from Excel",
    `<input type="file" id="cu-file" class="form-control mb-3" accept=".xlsx,.xls,.csv"><div class="mb-3"><label class="form-label">Assign to employee</label>${picker({ id: "cu-emp", allLabel: "No employee", placeholder: "Search employee name or code", items: emps })}</div><div id="cu-prev"></div>`,
    {
      size: "modal-xl",
      footer: `<button class="btn btn-soft px-3" data-bs-dismiss="modal">Cancel</button><button class="btn btn-gold px-4" id="cu-ok" disabled>Save</button>`,
      onMount: (w, api) => {
        bindPicker(w, "cu-emp");
        ensureXlsx().catch(() => {
        });
        if (!ffReady("employees")) {
          const off = onFF(() => {
            if (!ffReady("employees")) return;
            off();
            const box = w.querySelector('[data-pk="cu-emp"]');
            if (!box) return;
            const list3 = box.querySelector(".pk-list");
            if (!list3) return;
            const allLabel = "No employee";
            list3.innerHTML = `<button type="button" class="pk-i" data-v=""><span class="pk-t"><span class="pk-nm">${esc(allLabel)}</span></span></button>` + empItems().map((x2) => `<button type="button" class="pk-i" data-v="${esc(x2.v)}"><span class="kd-av kd-av-rep" data-nt>${esc(ini(x2.label))}</span><span class="pk-t"><span class="pk-nm">${esc(x2.label)}</span>${x2.sub ? `<small>${esc(x2.sub)}</small>` : ""}</span></button>`).join("");
            bindPicker(w, "cu-emp");
          });
        }
        $("#cu-file", w).onchange = async (e) => {
          const file = e.target.files[0];
          if (!file) return;
          $("#cu-prev", w).innerHTML = `<div class="alert alert-secondary py-2">${window.XLSX ? "Reading the file\u2026" : "Opening the Excel reader\u2026"}</div>`;
          if (!await ensureXlsx()) {
            $("#cu-prev", w).innerHTML = `<div class="alert alert-danger">Could not load the Excel reader. The file vendor/xlsx.full.min.js is missing from the app folder.</div>`;
            return;
          }
          $("#cu-prev", w).innerHTML = `<div class="alert alert-secondary py-2">Reading the file\u2026</div>`;
          try {
            const wb = /\.csv$/i.test(file.name) ? XLSX.read(await file.text(), { type: "string" }) : XLSX.read(await file.arrayBuffer(), { type: "array" });
            const rows2 = XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]], { header: 1, defval: "", raw: false });
            parsed = parseCustomerRows(rows2, new Set([...state.doctors.values()].map((d) => d.key || d.id)));
          } catch (x2) {
            $("#cu-prev", w).innerHTML = `<div class="alert alert-danger">Could not read the file.</div>`;
            $("#cu-ok", w).disabled = true;
            return;
          }
          if (parsed.error) {
            $("#cu-prev", w).innerHTML = `<div class="alert alert-danger">${esc(parsed.error)}</div>`;
            $("#cu-ok", w).disabled = true;
            return;
          }
          const c = (s) => parsed.items.filter((i) => i.state === s).length;
          const rowHtml = (i) => `<tr><td>${i.line}</td><td>${esc(i.name)}</td><td>${esc(i.type)}</td><td>${esc(i.specialty)}</td><td>${esc(i.area)}</td><td>${esc(i.governorate)}</td><td>${esc(i.brick)}</td><td>${esc(i.address)}</td><td>${esc(i.frequency)}</td><td><span class="badge-soft b-${ST[i.state][1]}">${ST[i.state][0]}${i.reason ? " - " + i.reason : ""}</span></td></tr>`;
          const shown = parsed.items.slice(0, 300);
          $("#cu-prev", w).innerHTML = `<div class="d-flex flex-wrap gap-2 mb-2">
              <span class="badge-soft b-success">Ready ${c("ok")}</span>
              <span class="badge-soft b-danger">Missing data ${c("incomplete")}</span>
              <span class="badge-soft b-secondary">Already exists ${c("dupdb")}</span>
              <span class="badge-soft b-secondary">Repeated ${c("dupfile")}</span></div>
            <div class="tbl-wrap" style="max-height:340px"><table class="dt"><thead><tr><th>Line</th><th>Name</th><th>Type</th><th>Specialty</th><th>Area</th><th>Governorate</th><th>Brick</th><th>Address</th><th>Frequency</th><th>Status</th></tr></thead><tbody id="cu-rows">
            ${shown.slice(0, 40).map(rowHtml).join("")}</tbody></table></div>
            <div id="cu-more" class="small text-secondary"></div>
            ${parsed.items.length > 300 ? `<small class="text-secondary">Preview shows the first 300 rows of ${parsed.items.length}</small>` : ""}
            ${c("dupdb") ? `<div class="alert alert-warning py-2 mt-3 mb-0 small">Rows that already exist are skipped and left exactly as they are. Nothing is overwritten.</div>` : ""}`;
          let at = 40;
          const more = () => {
            if (!document.body.contains(w)) return;
            const tb = $("#cu-rows", w), note = $("#cu-more", w);
            if (!tb) return;
            if (at >= shown.length) {
              if (note) note.textContent = "";
              return;
            }
            const next = shown.slice(at, at + 60);
            tb.insertAdjacentHTML("beforeend", next.map(rowHtml).join(""));
            at += 60;
            if (note) note.textContent = at < shown.length ? `Showing ${Math.min(at, shown.length)} of ${shown.length} rows\u2026` : "";
            setTimeout(more, 0);
          };
          if (shown.length > 40) setTimeout(more, 0);
          const ok = c("ok");
          $("#cu-ok", w).disabled = !ok;
          $("#cu-ok", w).textContent = `Save ${ok} record${ok === 1 ? "" : "s"}`;
        };
        $("#cu-ok", w).onclick = async () => {
          if (denyAct("doctors", "add")) return;
          const b = $("#cu-ok", w);
          b.disabled = true;
          try {
            const empId = $("#cu-emp", w).value;
            const emp = empId ? (ff.employees || []).find((x2) => x2.id === empId) : null;
            const n = await importCustomers(parsed.items, "", (d, t2) => {
              b.textContent = `Saving ${d}/${t2}`;
            }, emp ? { id: emp.id, name: emp.name || "", code: emp.code || "" } : null);
            api.close();
            toast2(`Imported ${n} record${n === 1 ? "" : "s"}`, "ok");
          } catch (e) {
            toast2(errText(e), "err");
            b.disabled = false;
          }
        };
      }
    }
  );
}

// dash-page-perms.js
var st3 = { mode: "roles", role: "manager", uid: "", users: [], all: /* @__PURE__ */ new Map(), ready: false, areas: [], q: "" };
var ROLE_LABEL = { manager: "Manager", rep: "Rep" };
var norm7 = (t2) => String(t2 || "").toLowerCase().replace(/[\u064B-\u0652\u0640]/g, "").replace(/[أإآٱ]/g, "\u0627").replace(/ى/g, "\u064A").replace(/ة/g, "\u0647").replace(/\s+/g, " ").trim();
var matches = (u, q2) => {
  const n = norm7(q2);
  if (!n) return true;
  return n.split(" ").every((w) => u.q.indexOf(w) >= 0);
};
var roleOf2 = (u) => u && u.role === "rep" ? "rep" : "manager";
function css2() {
  if (document.getElementById("pm-css")) return;
  const s = document.createElement("style");
  s.id = "pm-css";
  s.textContent = `
.pm-top{display:flex;flex-wrap:wrap;gap:10px;align-items:flex-end}
.pm-top>div{flex:1;min-width:240px}
.pm-top>div.pm-fit{flex:none;min-width:0}
.pm-cb{position:relative}
.pm-btn{text-align:start;cursor:pointer;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.pm-panel{position:absolute;z-index:50;inset-inline:0;top:100%;margin-top:4px;background:var(--card,#101c33);border:1px solid var(--gold,#C9A24B);border-radius:12px;padding:10px;box-shadow:0 12px 32px rgba(0,0,0,.45)}
.pm-panel[hidden]{display:none}
.pm-cnt{font-size:.78rem;color:var(--muted,#9aa7bd);min-height:16px;margin:4px 2px}
.pm-list{max-height:260px;overflow:auto}
.pm-item{padding:8px 10px;border-radius:8px;cursor:pointer;display:flex;flex-direction:column}
.pm-item small{color:var(--muted,#9aa7bd)}
.pm-item:hover,.pm-item.cur{background:rgba(201,162,75,.16)}
.pm-note{font-size:.82rem;color:var(--muted,#9aa7bd);margin:6px 0 0}
.pm-state{font-size:.85rem;margin-top:10px;padding:8px 12px;border-radius:10px;background:var(--soft,rgba(255,255,255,.04));border:1px solid var(--line,rgba(255,255,255,.08))}
.pm-sec{margin:0;padding:11px 0;border-top:1px solid var(--line,rgba(255,255,255,.08))}
.pm-sec:first-of-type{border-top:0;padding-top:0}
.pm-sec h6{display:flex;align-items:center;gap:8px;margin:0 0 6px;font-size:.92rem}
.pm-sec h6 .badge-soft{font-weight:700}
.pm-rows{display:flex;flex-direction:column;gap:4px}
.pm-row{display:grid;grid-template-columns:20px minmax(0,1fr) auto;grid-template-areas:"cb name range";align-items:center;gap:10px;background:var(--soft,rgba(255,255,255,.04));border:1px solid var(--line,rgba(255,255,255,.08));border-radius:9px;padding:5px 10px;margin:0;cursor:pointer}
.pm-row.off{opacity:.5}
.pm-row>input[type=checkbox]{grid-area:cb;width:18px;height:18px;margin:0;cursor:pointer}
.pm-name{grid-area:name;font-size:.9rem;display:flex;align-items:center;gap:6px;min-width:0}
.pm-name>span:first-child{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.pm-rng{grid-area:range;display:flex;gap:6px;align-items:center;font-size:.74rem;color:var(--muted,#9aa7bd);white-space:nowrap}
.pm-rng input[type=date]{width:120px;padding:1px 6px;font-size:.75rem;height:26px}
.pm-tag{font-size:.68rem;border-radius:999px;padding:1px 7px;white-space:nowrap}
.pm-tag.act{background:rgba(201,162,75,.18);color:var(--gold,#C9A24B)}
.pm-tag.exp{background:rgba(220,80,80,.18);color:#e07a7a}
.pm-tag.bef{background:rgba(120,150,220,.18);color:#8fb0ee}
.pm-mx{display:flex;flex-direction:column;gap:4px;overflow-x:auto}
.pm-mx-h,.pm-mx-r{display:grid;grid-template-columns:minmax(150px,1.4fr) repeat(7,64px);align-items:center;gap:4px;min-width:640px}
.pm-mx-h span{font-size:.72rem;font-weight:800;color:var(--muted,#9aa7bd);text-align:center;text-transform:uppercase;letter-spacing:.02em}
.pm-mx-h span:first-child{text-align:start}
.pm-mx-r{background:var(--soft,rgba(255,255,255,.04));border:1px solid var(--line,rgba(255,255,255,.08));border-radius:9px;padding:4px 10px}
.pm-mx-n{font-size:.86rem;font-weight:600;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.pm-mx-c{display:flex;align-items:center;justify-content:center;margin:0;cursor:pointer}
.pm-mx-c input{width:17px;height:17px;margin:0;cursor:pointer}
.pm-mx-na{color:var(--muted,#9aa7bd);opacity:.55;font-weight:700}
.pm-areas{display:flex;flex-wrap:wrap;gap:8px}
.pm-chip{display:inline-flex;align-items:center;gap:6px;border:1px solid var(--line,rgba(255,255,255,.12));border-radius:999px;padding:6px 12px;cursor:pointer;font-size:.86rem;margin:0}
.pm-chip input{width:16px;height:16px;margin:0}
.pm-tabs{display:flex;gap:8px;flex-wrap:wrap;margin-bottom:12px}
.pm-tab{border:1px solid var(--line,rgba(255,255,255,.14));background:transparent;color:inherit;border-radius:999px;padding:7px 16px;font-size:.9rem;font-weight:700;cursor:pointer}
.pm-tab.on{background:rgba(201,162,75,.18);border-color:var(--gold,#C9A24B);color:var(--gold,#C9A24B)}
.pm-role{display:inline-flex;align-items:center;gap:6px;font-size:.85rem;color:var(--muted,#9aa7bd);margin-inline-start:auto;padding-inline-start:12px;border-inline-start:1px solid var(--line,rgba(255,255,255,.12))}
.pm-role-l{font-size:.72rem;font-weight:800;text-transform:uppercase;letter-spacing:.04em;opacity:.8}
@media (max-width:900px){
  .pm-row{grid-template-columns:22px minmax(0,1fr);grid-template-areas:"cb name" "range range"}
  .pm-rng{justify-content:flex-start}
  .pm-rng input[type=date]{width:calc(50% - 34px);min-width:110px}
}`;
  document.head.appendChild(s);
}
async function load() {
  const [sups, all] = await Promise.all([listSupervisors().catch(() => []), listPerms().catch(() => /* @__PURE__ */ new Map())]);
  st3.all = all;
  const reps = [...state.reps.values()].map((r) => ({ uid: r.id, alt: r.authUid && r.authUid !== r.id ? r.authUid : "", name: r.name, role: "rep", sub: `rep \xB7 ${r.code || ""}${r.area ? " \xB7 " + r.area : ""}`, extra: `${r.code || ""} ${r.phone || ""} ${r.area || ""}` }));
  const mgrs = [{ uid: state.uid, name: (state.me?.name || "Manager") + " (you)", role: "manager", sub: "General manager" }].concat(sups.map((s) => ({ uid: s.uid, name: s.name || s.code || "Supervisor", role: "supervisor", sub: "Team manager \xB7 " + (s.code || "") })));
  st3.users = mgrs.concat(reps);
  st3.users.forEach((u) => {
    u.q = norm7([u.name, u.sub, u.extra || "", u.role === "rep" ? "rep" : "manager"].join(" "));
  });
  st3.areas = [...new Set([...state.doctors.values()].map((d) => S(d.area)).concat([...state.reps.values()].map((r) => S(r.area))).filter(Boolean))].sort((a, b) => a.localeCompare(b, "ar"));
  if (!st3.uid || !st3.users.some((u) => u.uid === st3.uid)) st3.uid = reps[0]?.uid || st3.users[0].uid;
  st3.ready = true;
}
var userOf = () => st3.users.find((u) => u.uid === st3.uid) || st3.users[0] || { role: "rep", name: "" };
var rawOf = (uid) => {
  const u = st3.users.find((x2) => x2.uid === uid);
  return st3.all.get(uid) || u && u.alt && st3.all.get(u.alt) || null;
};
var roleDoc = (r) => st3.all.get("role-" + r) || null;
var effOf = (uid) => mergePerms(roleDoc(roleOf2(userOf())), rawOf(uid));
var membersOf = (r) => st3.users.filter((u) => roleOf2(u) === r);
function bodyHtml(p) {
  const role = st3.mode === "roles" ? st3.role : roleOf2(userOf());
  const groups = GROUPS.filter((g) => !g.matrix && (g.who === "any" || g.who === (role === "rep" ? "rep" : "mgr")));
  const areasSel = areaList(p) || [];
  const secs = groups.map((g) => {
    const off = g.items.filter((it) => !can(p, g.g, it.k)).length;
    return `<div class="pm-sec"><h6>${esc(g.l)}<span class="badge-soft b-${off ? "danger" : "success"}">${off ? off + " blocked" : "All allowed"}</span></h6>
      <div class="pm-rows">${g.items.map((it) => {
      const on = p && p[g.g] && p[g.g][it.k] === false ? false : true;
      const rg = rangeOf(p, g.g, it.k), rs = rangeState(p, g.g, it.k);
      const tag = rs === "active" ? `<span class="pm-tag act">Timed</span>` : rs === "expired" ? `<span class="pm-tag exp">Expired</span>` : rs === "before" ? `<span class="pm-tag bef">Not started</span>` : "";
      return `<label class="pm-row ${can(p, g.g, it.k) ? "" : "off"}"><input type="checkbox" class="form-check-input" data-g="${g.g}" data-k="${it.k}" ${on ? "checked" : ""}>
          <span class="pm-name"><span>${esc(it.l)}</span>${tag}</span>
          <span class="pm-rng"><span>From</span><input type="date" class="form-control" data-rg="from" data-g="${g.g}" data-k="${it.k}" value="${rg.from}"><span>To</span><input type="date" class="form-control" data-rg="to" data-g="${g.g}" data-k="${it.k}" value="${rg.to}"></span></label>`;
    }).join("")}</div></div>`;
  }).join("");
  const note = `<div class="pm-note">The \u201Cfrom / to\u201D fields are optional: if you set them, the permission (while enabled) applies only inside the range and locks itself outside it without changing back. Leave them empty for no date limit.</div>`;
  const mxTotal = SCREEN_PAGES.reduce((n, pg) => n + screenActs(pg.p).length, 0);
  const mxOff = SCREEN_PAGES.reduce((n, pg) => n + screenActs(pg.p).filter((a) => p && p.screen && p.screen[pg.p + "." + a] === false).length, 0);
  const matrixSec = `<div class="pm-sec"><h6>Screen actions \u2014 every screen, every action<span class="badge-soft b-${mxOff ? "danger" : "success"}">${mxOff ? mxOff + " of " + mxTotal + " blocked" : "All allowed (" + mxTotal + " actions)"}</span></h6>
    <div class="pm-mx"><div class="pm-mx-h"><span>Screen</span>${SCREEN_ACTS.map((ac) => `<span>${ac.l}</span>`).join("")}</div>
    ${SCREEN_PAGES.map((pg) => `<div class="pm-mx-r"><span class="pm-mx-n">${esc(pg.l)}</span>${SCREEN_ACTS.map((ac) => {
    if (!actApplies(pg.p, ac.a)) return `<span class="pm-mx-c" title="${esc(pg.l)} \u2014 ${ac.l}: not used in this screen"><span class="pm-mx-na">\u2014</span></span>`;
    const on = !(p && p.screen && p.screen[pg.p + "." + ac.a] === false);
    return `<label class="pm-mx-c" title="${esc(pg.l)} \u2014 ${ac.l}"><input type="checkbox" class="form-check-input" data-g="screen" data-k="${pg.p}.${ac.a}" ${on ? "checked" : ""}></label>`;
  }).join("")}</div>`).join("")}
    </div>
    <div class="pm-note">Unchecking an action blocks it inside the screen itself (the button disappears and the code refuses the action), not just in the menu. "View" unchecked hides the whole screen. The "\u2014" cells are actions that screen does not have.</div></div>`;
  const areaSec = `<div class="pm-sec"><h6>Allowed areas<span class="badge-soft b-${areasSel.length ? "gold" : "success"}">${areasSel.length ? areasSel.length + " areas" : "All areas"}</span></h6>
    <div class="pm-areas">${st3.areas.length ? st3.areas.map((a) => `<label class="pm-chip"><input type="checkbox" class="form-check-input" data-area="${esc(a)}" ${areasSel.includes(a) ? "checked" : ""}>${esc(a)}</label>`).join("") : `<span class="pm-note">No areas registered yet (they are added with doctors and reps).</span>`}</div>
    <div class="pm-note">If you pick no area, all areas are allowed and the filter lists show everything.</div></div>`;
  return note + secs + matrixSec + areaSec;
}
function readForm(host) {
  const data = {};
  data.ranges = {};
  GROUPS.forEach((g) => {
    data[g.g] = {};
    data.ranges[g.g] = {};
    g.items.forEach((it) => {
      data.ranges[g.g][it.k] = { from: "", to: "" };
    });
  });
  host.querySelectorAll("input[type=checkbox][data-g]").forEach((cb) => {
    data[cb.dataset.g][cb.dataset.k] = !!cb.checked;
  });
  Object.keys(data.screen || {}).forEach((k) => {
    const [pg, a] = k.split(".");
    if (!actApplies(pg, a)) delete data.screen[k];
  });
  host.querySelectorAll("input[data-rg]").forEach((i) => {
    if (data.ranges[i.dataset.g] && data.ranges[i.dataset.g][i.dataset.k]) data.ranges[i.dataset.g][i.dataset.k][i.dataset.rg] = i.value || "";
  });
  for (const g of GROUPS) for (const it of g.items) {
    const r = data.ranges[g.g][it.k];
    if (r.from && r.to && r.from > r.to) throw new Error('In permission "' + it.l + '": the start date is after the end date');
  }
  data.areas = [...host.querySelectorAll("input[data-area]")].filter((c) => c.checked).map((c) => c.dataset.area);
  return data;
}
var tabHtml = () => `<div class="pm-tabs">
  <button type="button" class="pm-tab ${st3.mode === "roles" ? "on" : ""}" data-mode="roles"><i class="bi bi-people-fill ms-1"></i> Roles</button>
  <button type="button" class="pm-tab ${st3.mode === "people" ? "on" : ""}" data-mode="people"><i class="bi bi-person-lines-fill ms-1"></i> People</button>
  ${st3.mode === "roles" ? `<span class="pm-role"><span class="pm-role-l">Role</span>${["manager", "rep"].map((r) => `<button type="button" class="pm-tab ${st3.role === r ? "on" : ""}" data-role="${r}">${ROLE_LABEL[r]}</button>`).join("")}</span>` : ""}
</div>`;
function paint(host) {
  const roles = st3.mode === "roles";
  const u = userOf();
  const p = roles ? roleDoc(st3.role) : effOf(st3.uid);
  const n = restrictedCount(p);
  const roleName = roles ? st3.role : roleOf2(u);
  const roleP = roleDoc(roleName);
  const ovr = roles ? 0 : countOverrides(roleP, rawOf(st3.uid));
  const head = roles ? `<div class="pm-top">
        <div><label class="form-label fw-bold">Role</label><div class="pm-btn" style="cursor:default">${ROLE_LABEL[st3.role]} \u2014 ${membersOf(st3.role).length} member${membersOf(st3.role).length === 1 ? "" : "s"}</div></div>
        <div class="pm-fit"><button class="btn btn-soft" id="pm-apply"><i class="bi bi-arrow-down-circle ms-1"></i> Apply this role to every member</button></div>
        <div class="pm-fit"><button class="btn btn-gold" id="pm-save"><i class="bi bi-check2-circle ms-1"></i> Save role permissions</button></div>
      </div>
      <div class="pm-state">These are the defaults for every ${ROLE_LABEL[st3.role].toLowerCase()}. Any member without his own exceptions follows them, and changes here reach everyone instantly. <b>${n ? n + " items blocked" : "Everything allowed"}</b>.</div>` : `<div class="pm-top">
        <div class="pm-cb"><label class="form-label fw-bold" for="pm-btn">User</label>
          <button type="button" id="pm-btn" class="form-select pm-btn">${esc(u.name)} \u2014 ${esc(u.sub)}</button>
          <div id="pm-panel" class="pm-panel" hidden>
            <input id="pm-q" class="form-control" type="search" autocomplete="off" placeholder="\u{1F50D} Search by any part of the name or code">
            <div class="pm-cnt" id="pm-cnt"></div>
            <div id="pm-list" class="pm-list"></div></div></div>
        <div class="pm-fit"><button class="btn btn-soft" id="pm-reset"><i class="bi bi-arrow-counterclockwise ms-1"></i> Back to role defaults</button></div>
        <div class="pm-fit"><button class="btn btn-gold" id="pm-save"><i class="bi bi-check2-circle ms-1"></i> Save his permissions</button></div>
      </div>
      <div class="pm-state">Role: <b>${ROLE_LABEL[roleName]}</b> \xB7 ${ovr ? `<b style="color:var(--gold,#C9A24B)">${ovr} exception${ovr === 1 ? "" : "s"} of his own</b> on top of the role` : "no exceptions \u2014 he follows the role exactly"} \xB7 effective now: ${n ? n + " items blocked" : "everything allowed"}.</div>`;
  host.innerHTML = `<div class="card-x">${tabHtml()}${head}</div>
    <div class="card-x mt-3" id="pm-body">${bodyHtml(p)}</div>
    <div class="pm-note" style="padding:0 4px">${roles ? "Saving a role stores it in <b>perms/role-" + st3.role + "</b>. Members who already have their own exceptions keep them; press \u201CApply this role to every member\u201D to overwrite everyone with these values." : "Only the differences from the role are saved for this person (in <b>perms/" + esc(st3.uid) + "</b>), so later changes to the role still reach him. \u201CBack to role defaults\u201D deletes his exceptions."}</div>`;
  host.querySelectorAll("[data-mode]").forEach((b) => b.onclick = () => {
    st3.mode = b.dataset.mode;
    paint(host);
  });
  host.querySelectorAll("[data-role]").forEach((b) => b.onclick = () => {
    st3.role = b.dataset.role;
    paint(host);
  });
  if (!roles) {
    const panel = $("#pm-panel", host), qi = $("#pm-q", host), list3 = $("#pm-list", host);
    const fill = () => {
      const shown = st3.users.filter((x2) => matches(x2, qi.value));
      $("#pm-cnt", host).textContent = qi.value ? shown.length ? shown.length + " results" : "No results" : "";
      list3.innerHTML = shown.map((x2) => `<div class="pm-item ${x2.uid === st3.uid ? "cur" : ""}" data-uid="${esc(x2.uid)}"><b>${esc(x2.name)}</b><small>${esc(x2.sub)}</small></div>`).join("");
      list3.querySelectorAll(".pm-item").forEach((el) => el.onclick = () => {
        st3.uid = el.dataset.uid;
        paint(host);
      });
    };
    $("#pm-btn", host).onclick = () => {
      panel.hidden = !panel.hidden;
      if (!panel.hidden) {
        qi.value = "";
        fill();
        qi.focus();
      }
    };
    qi.oninput = fill;
    qi.onkeydown = (e) => {
      if (e.key === "Escape") panel.hidden = true;
      if (e.key === "Enter") {
        e.preventDefault();
        const f4 = list3.querySelector(".pm-item");
        if (f4) f4.click();
      }
    };
    if (!window.__pmOut) {
      window.__pmOut = true;
      document.addEventListener("click", (e) => {
        const pn = document.getElementById("pm-panel");
        if (pn && !pn.hidden && !e.target.closest(".pm-cb")) pn.hidden = true;
      });
    }
  }
  host.querySelectorAll("input[type=checkbox][data-g]").forEach((cb) => cb.onchange = () => {
    cb.closest(".pm-row").classList.toggle("off", !cb.checked);
  });
  $("#pm-save", host).onclick = async (e) => {
    const b = e.currentTarget;
    b.disabled = true;
    try {
      const data = readForm(host);
      if (roles) {
        await saveRolePerms(st3.role, data);
        st3.all.set("role-" + st3.role, data);
        paint(host);
        toast2(`Role permissions saved \u2014 every ${ROLE_LABEL[st3.role].toLowerCase()} without exceptions follows them now`, "ok", 5e3);
      } else {
        const rp = roleDoc(roleOf2(userOf()));
        const diff = diffPerms(rp, data);
        if (countOverrides(rp, diff) === 0) {
          await clearPerms(st3.uid);
          st3.all.delete(st3.uid);
        } else {
          await savePerms(st3.uid, diff);
          st3.all.set(st3.uid, diff);
        }
        const alt = userOf().alt;
        if (alt) {
          st3.all.delete(alt);
          clearPerms(alt).catch(() => {
          });
        }
        paint(host);
        toast2("Saved \u2014 the person's exceptions are applied now, without signing in again", "ok");
      }
    } catch (x2) {
      toast2(x2.message || String(x2), "err", 5e3);
      b.disabled = false;
    }
  };
  const reset = $("#pm-reset", host);
  if (reset) reset.onclick = async (e) => {
    const b = e.currentTarget;
    b.disabled = true;
    try {
      await clearPerms(st3.uid);
      st3.all.delete(st3.uid);
      const alt = userOf().alt;
      if (alt) {
        st3.all.delete(alt);
        clearPerms(alt).catch(() => {
        });
      }
      paint(host);
      toast2("His exceptions are gone \u2014 he follows the role again", "ok");
    } catch (x2) {
      toast2(x2.message || String(x2), "err", 5e3);
      b.disabled = false;
    }
  };
  const apply2 = $("#pm-apply", host);
  if (apply2) apply2.onclick = async (e) => {
    const data = readForm(host);
    const members = membersOf(st3.role);
    if (!members.length) return toast2("No members in this role yet", "err");
    const ok = await confirmRole(ROLE_LABEL[st3.role], members.length);
    if (!ok) return;
    const b = e.currentTarget;
    b.disabled = true;
    try {
      await saveRolePerms(st3.role, data);
      st3.all.set("role-" + st3.role, data);
      let done = 0, failed = 0;
      for (const m of members) {
        try {
          await savePerms(m.uid, data);
          st3.all.set(m.uid, data);
          done += 1;
        } catch (x2) {
          failed += 1;
        }
      }
      paint(host);
      toast2(`Applied to ${done} member${done === 1 ? "" : "s"}${failed ? `, ${failed} failed` : ""}`, failed ? "inf" : "ok", 6e3);
    } catch (x2) {
      toast2(x2.message || String(x2), "err", 5e3);
      b.disabled = false;
    }
  };
}
function confirmRole(label, count) {
  return new Promise((resolve) => {
    const w = document.createElement("div");
    w.className = "modal fade show";
    w.style.cssText = "display:block;background:rgba(0,0,0,.55);position:fixed;inset:0;z-index:1080;overflow:auto";
    w.innerHTML = `<div class="modal-dialog modal-dialog-centered"><div class="modal-content"><div class="modal-body">
      <h6 class="mb-2">Apply the ${esc(label)} role to all ${count} member${count === 1 ? "" : "s"}?</h6>
      <div class="small text-secondary">This writes the role's permissions into every member's own record, so it also reaches the rep app. Any personal exceptions they had will be replaced. You can still give someone his own exceptions afterwards.</div></div>
      <div class="modal-footer"><button class="btn btn-soft" data-no>Cancel</button><button class="btn btn-gold" data-yes>Apply to all</button></div></div></div>`;
    document.body.appendChild(w);
    w.querySelector("[data-no]").onclick = () => {
      w.remove();
      resolve(false);
    };
    w.querySelector("[data-yes]").onclick = () => {
      w.remove();
      resolve(true);
    };
  });
}
var dash_page_perms_default = {
  title: "Permissions",
  async render(host) {
    css2();
    if (!st3.ready) {
      host.innerHTML = skeleton(3);
      try {
        await load();
      } catch (e) {
        host.innerHTML = `<div class="alert alert-danger">Could not load permissions: ${esc(e.message)}</div>`;
        return;
      }
    }
    paint(host);
  }
};

// shared-gate.js
var BTN_ACTS = {
  overview: { "ov-print": "print", "ov-xls": "export" },
  "ff-employees": { "ff-add": "add", "ff-save": ["add", "edit"], "ff-export": "export" },
  "ff-managers": { "ff-add": "add", "ff-save": ["add", "edit"], "ff-export": "export" },
  "ff-teams": { "ff-add": "add", "ff-save": ["add", "edit"] },
  "ff-products": { "ff-add": "add", "ff-save": ["add", "edit"] },
  doctors: { "cu-imp": "add", "cu-ok": "add", "cu-save": ["add", "edit"], "cu-exp": "export", "cu-print": "print" },
  reps: { "r-add": "add", "r-add0": "add", "r-print": "print", "r-xls": "export" },
  managers: { "rn-ok": "edit", "tm-ok": "edit" },
  plans: {
    "w-print": "print",
    "w-xls": "export",
    "w-approve-days": "approve",
    "plan-approve": "approve",
    "plan-reject": "approve",
    "plan-all": "approve",
    "plan-return": "approve",
    "bp-approve-days": "approve",
    "sh-save": "edit"
  },
  visits: {
    "v-print": "print",
    "v-exp": "export",
    "v-export": "export",
    "vd-print": "print",
    "vd-xls": "export",
    "vd-approve": "approve",
    "vd-confirm": "approve"
  },
  reports: { "rp-print": "print", "rp-x": "export", "rp-png": "export" },
  settings: { "br-save": "edit", "br-clear": "edit", "sections-save": "edit", "acct-purge": "edit", "db-clean": "edit" },
  expenses: { "e-add": "add", "x-save": ["add", "edit"] },
  car: { "e-add": "add", "x-save": ["add", "edit"] },
  leaves: { "rq-save": ["add", "edit"] },
  timeoff: { "rq-save": ["add", "edit"] },
  requests: { "e-add": "add", "x-save": ["add", "edit"] },
  events: { "e-add": "add", "x-save": ["add", "edit"] }
};
var ROW_ACTS = {
  "ff-employees": { "[data-edit]": "edit", "[data-del]": "del", "[data-creds-emp]": "edit" },
  "ff-managers": { "[data-edit]": "edit", "[data-del]": "del", "[data-team]": "edit", "[data-creds]": "edit" },
  "ff-teams": { "[data-edit]": "edit", "[data-del]": "del" },
  "ff-products": { "[data-edit]": "edit", "[data-del]": "del" },
  doctors: { "[data-edit]": "edit", "[data-del]": "del" },
  managers: { "[data-ren]": "edit", "[data-team]": "edit", "[data-del]": "del" },
  plans: { "[data-dayok]": "approve", "[data-dayno]": "approve", "[data-vok]": "approve", "[data-vno]": "approve", "[data-delplan]": "del", "[data-delplan2]": "del", "[data-rmdoc]": "edit", "[data-reopen]": "approve" },
  expenses: { "[data-edit]": "edit", "[data-del]": "del", "[data-ok]": "approve", "[data-no]": "approve" },
  car: { "[data-edit]": "edit", "[data-del]": "del", "[data-ok]": "approve", "[data-no]": "approve" },
  requests: { "[data-edit]": "edit", "[data-del]": "del", "[data-ok]": "approve", "[data-no]": "approve" },
  events: { "[data-edit]": "edit", "[data-del]": "del", "[data-ok]": "approve", "[data-no]": "approve" },
  leaves: { "[data-edit]": "edit", "[data-del]": "del", "[data-ok]": "approve", "[data-no]": "approve" },
  timeoff: { "[data-edit]": "edit", "[data-del]": "del", "[data-ok]": "approve", "[data-no]": "approve" },
  visits: { "[data-del]": "del" },
  reps: { "[data-del]": "del" }
};
function actAllowed(perms, screen, acts) {
  const L2 = Array.isArray(acts) ? acts : [acts];
  return L2.some((a) => canAct(perms, screen, a));
}
function gateTree(root, screenKey, getPerms, onDeny) {
  if (!root || !root.querySelector) return 0;
  const screen = screenOf(screenKey);
  const map2 = BTN_ACTS[screen];
  if (!map2) return 0;
  let n = 0;
  const rows2 = ROW_ACTS[screen];
  if (rows2) Object.keys(rows2).forEach((sel) => {
    if (actAllowed(getPerms(), screen, rows2[sel])) return;
    root.querySelectorAll(sel).forEach((el) => {
      el.remove();
      n += 1;
    });
  });
  Object.keys(map2).forEach((id) => {
    const el = root.querySelector('[id="' + id + '"]');
    if (!el || el.dataset.gate === screen + "|" + id) return;
    const acts = map2[id];
    if (!actAllowed(getPerms(), screen, acts)) {
      el.remove();
      n += 1;
      return;
    }
    const prev = el.onclick;
    el.onclick = function(e) {
      if (!actAllowed(getPerms(), screen, acts)) {
        if (onDeny) onDeny(screen, Array.isArray(acts) ? acts[0] : acts);
        return;
      }
      return prev ? prev.call(this, e) : void 0;
    };
    el.dataset.gate = screen + "|" + id;
    n += 1;
  });
  return n;
}

// shared-native.js
var transport = window.SernovaTransport;
var inflight = /* @__PURE__ */ new Map();
var sequence = 0;
var notifications = false;
var hybridNative = !!(transport && typeof transport.postMessage === "function");
var post = (obj) => transport.postMessage(JSON.stringify(obj));
function call(type) {
  return new Promise((resolve, reject) => {
    const id = "n" + ++sequence;
    const timer2 = setTimeout(() => {
      inflight.delete(id);
      reject(new Error(type === "locate" ? "The phone did not return a location. Try again." : "The phone did not finish notification setup."));
    }, type === "locate" ? 39e3 : 18e3);
    inflight.set(id, { resolve, reject, timer: timer2 });
    try {
      post({ type, id });
    } catch (e) {
      clearTimeout(timer2);
      inflight.delete(id);
      reject(e);
    }
  });
}
var nativePushPermission = () => notifications ? "granted" : "default";
var nativePushToken = (prompt = false) => call(prompt ? "push" : "pushExisting");

// shared-push.js
init_shared_firebase_config();

// shared-push-config.js
var PUSH_VAPID = "BGalMKUg1PPPp0WOUIbxslo3y2r0qKXSicS7NBB4CmvvyLVdIoUEegfbaNg9QOas9dtHL4u6pDAhfmbM6QLAnHM";

// shared-push.js
var SW_URL = "push-sw.js";
var SW_SCOPE = "./push-scope/";
var MSG = "https://www.gstatic.com/firebasejs/10.12.2/firebase-messaging.js";
function pushSupported() {
  if (hybridNative) return true;
  try {
    return "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;
  } catch (e) {
    return false;
  }
}
function pushConfigured() {
  return hybridNative || !!PUSH_VAPID;
}
function pushPermission() {
  if (hybridNative) return nativePushPermission();
  try {
    return typeof Notification !== "undefined" ? Notification.permission : "default";
  } catch (e) {
    return "default";
  }
}
var regP = null;
function registration() {
  if (!regP) regP = navigator.serviceWorker.register(SW_URL, { scope: SW_SCOPE });
  return regP;
}
async function enablePush() {
  if (hybridNative) return nativePushToken(true);
  if (!pushConfigured()) throw new Error("Notifications are not enabled in this build yet (the notifications key has not been added)");
  if (!pushSupported()) throw new Error("This browser does not support phone notifications. Open the site in Chrome, not inside a WebView app");
  const perm = pushPermission() === "granted" ? "granted" : await Notification.requestPermission();
  if (perm !== "granted") throw new Error("Notifications were not allowed. Open the site settings in the browser, allow notifications, then try again");
  const reg = await registration();
  const mod = await import(MSG);
  const messaging = mod.getMessaging(app);
  const token2 = await mod.getToken(messaging, { vapidKey: PUSH_VAPID, serviceWorkerRegistration: reg });
  if (!token2) throw new Error("Could not get the device token from Google");
  return token2;
}
async function existingToken() {
  if (hybridNative) return nativePushToken().catch(() => "");
  if (!pushConfigured() || !pushSupported() || pushPermission() !== "granted") return "";
  try {
    const reg = await registration();
    const mod = await import(MSG);
    const messaging = mod.getMessaging(app);
    return await mod.getToken(messaging, { vapidKey: PUSH_VAPID, serviceWorkerRegistration: reg }) || "";
  } catch (e) {
    return "";
  }
}

// dash-pushui.js
var lastToken = "";
async function initPush() {
  try {
    const tk = await existingToken();
    if (tk) {
      lastToken = tk;
      await saveDeviceToken(tk);
    }
  } catch (e) {
  }
}
function openPushPanel() {
  const supported = pushSupported(), configured = pushConfigured(), perm = pushPermission();
  const on = supported && configured && perm === "granted" && !!lastToken;
  const status = !configured ? t("Notifications are not enabled in this build yet (the notifications key has not been added)") : !supported ? t("This browser does not support phone notifications. Open the site in Chrome, not inside a WebView app") : on ? t("Notifications are on for this device") : t("Allow notifications to get an alert when a message or a plan approval arrives");
  const body = `<div class="${on ? "" : "mb-3"}">${esc(status)}</div>
    ${on ? "" : `<button class="btn btn-gold w-100" id="pk-on" ${!supported || !configured ? "disabled" : ""}><i class="bi bi-bell ms-1"></i> ${t("Turn on phone notifications")}</button>`}`;
  const api = modal(t("Phone notifications"), body, {
    onMount: (wrap) => {
      const b = wrap.querySelector("#pk-on");
      if (b) b.onclick = async () => {
        b.disabled = true;
        try {
          const tk = await enablePush();
          lastToken = tk;
          try {
            await saveDeviceToken(tk);
          } catch (e) {
            console.warn("token save", e);
          }
          toast2(t("Notifications are on for this device"), "ok");
          api.close();
          setTimeout(openPushPanel, 350);
        } catch (e) {
          toast2(e.message || String(e), "err", 5e3);
          b.disabled = false;
        }
      };
    }
  });
}

// dash-mobile.js
var CARD_TABLES = "table.dt, table.ff-tbl";
var TITLE_COLS = [/doctor/i, /^(full\s*)?name$/i, /^name/i, /employee/i, /^rep$/i, /rep name/i, /manager/i, /product/i, /team/i, /customer/i];
var titleIndex = (heads) => {
  for (const re of TITLE_COLS) {
    const i = heads.findIndex((h) => re.test(h));
    if (i >= 0) return i;
  }
  return heads.findIndex((h) => h);
};
function labelRow(tr, heads, first) {
  [...tr.children].forEach((td, i) => {
    const label = heads[i] || "";
    if (label) td.setAttribute("data-l", label);
    const isBulk = td.classList.contains("dt-ck") || td.classList.contains("bulk-td");
    const field = td.querySelector("button, a.btn, input, select");
    const text = (td.textContent || "").replace(/\s+/g, " ").trim();
    if (isBulk) {
      td.classList.add("m-ck");
      return;
    }
    if (i === first && !field) {
      td.classList.add("m-first");
      return;
    }
    if (field && !text) td.classList.add("m-act");
  });
}
function labelTables(root = document) {
  root.querySelectorAll(CARD_TABLES).forEach((t2) => {
    if (t2.dataset.mtReady === "v1") return;
    const heads = [...t2.querySelectorAll("thead th")].map((th) => (th.innerText || "").trim());
    if (!heads.length) return;
    t2.dataset.mtReady = "v1";
    t2.classList.add("mt-card");
    const first = titleIndex(heads);
    t2.querySelectorAll("tbody tr").forEach((tr) => labelRow(tr, heads, first));
  });
}
function labelFilters(root = document) {
  root.querySelectorAll(".filters > div, .v-track-filters > div, .bulk-bar").forEach((d) => {
    if (d.classList.contains("f-wide") || d.classList.contains("f-half")) return;
    const sel = d.querySelector("select");
    const longSel = sel && sel.selectedOptions && sel.selectedOptions[0] && (sel.selectedOptions[0].textContent || "").length > 13;
    const wide = longSel || d.querySelector(".pk, input[type=text], input[type=search], input:not([type]), .btn-group, .dt-hint");
    d.classList.add(wide ? "f-wide" : "f-half");
  });
}
function applyMobile(root = document) {
  labelTables(root);
  labelFilters(root);
}
var queued = false;
function initMobile() {
  applyMobile();
  if (window.__ptMobileObs) return;
  window.__ptMobileObs = true;
  const obs = new MutationObserver(() => {
    if (queued) return;
    queued = true;
    requestAnimationFrame(() => {
      queued = false;
      applyMobile();
    });
  });
  obs.observe(document.body, { childList: true, subtree: true });
}

// dash-app.js
init_shared_cache();
applyDir();
initTitleAnim();
initCache();
var ffEmployees = ffPeoplePage("employees");
var ffManagersPage = ffPeoplePage("managers");
var PAGES = {
  overview: [dash_page_overview_default, "bi-speedometer2"],
  reps: [dash_page_reps_default, "bi-people"],
  managers: [dash_page_managers_default, "bi-diagram-3"],
  doctors: [dash_page_customers_default, "bi-person-vcard"],
  plans: [dash_page_plans_default, "bi-calendar-week"],
  visits: [dash_page_visits_default, "bi-clipboard2-check"],
  map: [dash_page_map_default, "bi-map"],
  reports: [dash_page_reports_default, "bi-file-earmark-bar-graph"],
  settings: [dash_page_settings_default, "bi-gear"],
  perms: [dash_page_perms_default, "bi-shield-lock"],
  "app-log": [dash_page_applog_default, "bi-phone"],
  "ff-employees": [ffEmployees, "bi-person-badge"],
  "ff-managers": [ffManagersPage, "bi-diagram-3"],
  "ff-teams": [dash_page_ffteams_default, "bi-people-fill"],
  "ff-products": [dash_page_ffproducts_default, "bi-box-seam"],
  "b-plans": [dash_page_bplans_default, "bi-calendar-week"],
  "b-leaves": [leavesPage, "bi-calendar-x"],
  "b-timeoff": [timeOffPage, "bi-geo-alt"],
  "b-visits": [visitsLogPage, "bi-clipboard2-check"],
  "b-movement": [movementPage, "bi-signpost-split"],
  "b-expenses": [expensesPageObj, "bi-wallet2"],
  "b-car": [carExpensesPageObj, "bi-car-front"],
  "b-reports": [dash_page_reports_default, "bi-file-earmark-bar-graph"],
  "b-requests": [requestsPageObj, "bi-inbox"],
  "b-events": [eventsPageObj, "bi-calendar-event"]
};
var ADMIN_ONLY = /* @__PURE__ */ new Set(["reps", "managers", "settings", "rep", "rep-new", "perms", "app-log", "ff-employees", "ff-managers", "ff-teams", "ff-products", "b-leaves", "b-timeoff", "b-visits", "b-movement", "b-expenses", "b-car", "b-requests", "b-events"]);
var isSup = () => state.me?.role === "supervisor";
var HIDDEN = { rep: [dash_page_rep_default, "reps"], "rep-new": [dash_page_repnew_default, "reps"] };
var ADMIN_NAV = [
  { type: "item", key: "overview", label: "Overview", icon: "bi-speedometer2" },
  { type: "group", id: "ff", label: "Field Force", icon: "bi-people", items: [
    { key: "ff-employees", label: "Employees", icon: "bi-person-badge" },
    { key: "ff-managers", label: "Managers", icon: "bi-diagram-3" },
    { key: "ff-teams", label: "Team", icon: "bi-people-fill" },
    { key: "ff-products", label: "Products", icon: "bi-box-seam" }
  ] },
  { type: "group", id: "cust", label: "Customers", icon: "bi-person-vcard", items: [
    { key: "doctors", label: "Doctors", icon: "bi-person-vcard" }
  ] },
  { type: "group", id: "plan", label: "Planning", icon: "bi-calendar-week", items: [
    { key: "b-plans", label: "Visits Plans", icon: "bi-calendar-week" },
    { key: "b-leaves", label: "Leaves", icon: "bi-calendar-x" },
    { key: "b-timeoff", label: "Time Off Territory", icon: "bi-geo-alt" }
  ] },
  { type: "group", id: "vis", label: "Visits", icon: "bi-clipboard2-check", items: [
    { key: "b-visits", label: "Visits Log", icon: "bi-clipboard2-check" },
    { key: "b-movement", label: "Movement Log", icon: "bi-signpost-split" }
  ] },
  { type: "group", id: "exp", label: "Expenses", icon: "bi-wallet2", items: [
    { key: "b-expenses", label: "Expenses", icon: "bi-wallet2" },
    { key: "b-car", label: "Car Expenses", icon: "bi-car-front" }
  ] },
  { type: "group", id: "mkt", label: "Marketing", icon: "bi-megaphone", items: [
    { key: "b-requests", label: "Customer Request", icon: "bi-inbox" },
    { key: "b-events", label: "Events", icon: "bi-calendar-event" }
  ] },
  { type: "group", id: "adm", label: "Administration", icon: "bi-sliders", items: [
    { key: "settings", label: "Settings", icon: "bi-gear" },
    { key: "perms", label: "Permissions", icon: "bi-shield-lock" },
    { key: "app-log", label: "App sign-ins", icon: "bi-phone" }
  ] },
  { type: "item", key: "b-reports", label: "Reports", icon: "bi-file-earmark-bar-graph" }
];
var ADMIN_LABELS = (() => {
  const m = {};
  ADMIN_NAV.forEach((n) => {
    if (n.items) n.items.forEach((i) => {
      m[i.key] = i.label;
    });
    else if (n.key) m[n.key] = n.label;
  });
  return m;
})();
var adminNavHtml = () => {
  const allowed = new Set(Object.keys(PAGES).filter(canPage));
  let i = 0;
  return ADMIN_NAV.map((n) => {
    if (n.type === "sep") return "";
    if (n.type === "item") {
      if (!allowed.has(n.key)) return "";
      i += 1;
      const ws3 = n.key === "overview" ? `<div class="nav-sec ws-sec"><span>Workspace</span></div>` : "";
      return ws3 + `<a class="nl" href="#/${n.key}" data-k="${n.key}" style="--i:${i}" title="${esc(n.label)}"><i class="bi ${n.icon}"></i><span class="nl-t">${esc(n.label)}</span>${n.soon ? `<span class="soon-tag">Soon</span>` : ""}</a>`;
    }
    const kids = n.items.filter((x2) => allowed.has(x2.key));
    if (!kids.length) return "";
    i += 1;
    return `<div class="ng" data-g="${n.id}"><button type="button" class="ng-h" data-g="${n.id}" aria-expanded="false" style="--i:${i}"><i class="bi ${n.icon}"></i><span class="ng-t">${esc(n.label)}</span><i class="bi bi-chevron-down ng-c"></i></button><div class="ng-kids"><div>${kids.map((x2) => `<a class="nl kid" href="#/${x2.key}" data-k="${x2.key}" title="${esc(x2.label)}"><span class="kd"></span><span class="nl-t">${esc(x2.label)}</span>${x2.soon ? `<span class="soon-tag">Soon</span>` : ""}</a>`).join("")}</div></div></div>`;
  }).join("");
};
var lastRaw = "";
var current = "overview";
var signedIn = false;
var timer = null;
var active = null;
var watch = null;
var lastPerms = "";
var MANAGER_ONLY = /* @__PURE__ */ new Set(["b-movement"]);
var canPage = (k) => sectionEnabled(k) && (!isSup() || !ADMIN_ONLY.has(k)) && can2("pages", k) && canAct2(k, "view") && (!MANAGER_ONLY.has(k) || state.me?.role === "manager");
watchSections(() => {
  if (signedIn) renderShell();
});
var LANDING = ["overview", "ff-employees", "ff-managers", "ff-teams", "ff-products", "doctors"];
var firstAllowed = () => LANDING.find((k) => PAGES[k] && canPage(k)) || Object.keys(PAGES).find((k) => canPage(k)) || "overview";
function renderLogin(err = "", notice = "") {
  applyDir();
  if (!notice) notice = peekNotice();
  const mark = brandMark(state.branding, "login-logo login-logo-img mx-auto mb-3") || `<div class="login-logo mx-auto mb-3">PT</div>`;
  const lamp = `<svg viewBox="0 0 240 420" class="lp-svg" aria-hidden="true"><defs><linearGradient id="lpS" x1="0" x2="1"><stop offset="0" stop-color="#6b4a2a"/><stop offset=".5" stop-color="#f2c98a"/><stop offset="1" stop-color="#6b4a2a"/></linearGradient></defs>
    <g stroke="#b98d55" stroke-width="3" stroke-linecap="round" fill="none"><path d="M120 150 L52 400"/><path d="M120 150 L188 400"/><path d="M120 150 L120 405"/></g>
    <ellipse cx="120" cy="408" rx="86" ry="7" fill="#000" opacity=".5"/>
    <path d="M70 40 L170 40 L196 140 L44 140 Z" fill="url(#lpS)" class="lp-shade"/>
    <g class="lp-ribs" stroke="rgba(60,30,0,.35)" stroke-width="2"><path d="M95 40 L82 140"/><path d="M120 40 L120 140"/><path d="M145 40 L158 140"/></g>
    <rect x="116" y="140" width="8" height="14" fill="#b98d55"/><circle cx="170" cy="150" r="5" fill="#d9a85f" class="lp-pull"/></svg>`;
  $("#app").innerHTML = `<div class="login-wrap lp-wrap" id="lpw"><div class="lp-bokeh"></div><div class="lp-cone"></div>
    <button type="button" class="lp-lamp" id="lp-lamp" title="\u{1F4A1}">${lamp}</button>
    <form class="login-card lp-card" id="lf"><span id="brand-mark">${mark}</span>
    <h4 class="fw-bold lp-h" id="brand-name">${esc(state.branding.name)}</h4><p class="lp-sub mb-4 app-name">Sernova Track Dashboard</p>
    <label class="form-label fw-bold" id="l-e-lb">Code or email</label><input id="l-e" type="text" class="form-control mb-3" autocomplete="username" autocapitalize="off" spellcheck="false" required>
    <label class="form-label fw-bold">Password</label><input id="l-p" type="password" class="form-control mb-3" autocomplete="current-password" required>
    <div id="l-err">${err ? `<div class="alert alert-danger py-2">${esc(err)}</div>` : ""}${notice ? `<div class="login-note py-2 small">${esc(notice)}</div>` : ""}</div>
    <button class="btn btn-gold w-100 py-2 lp-btn" id="l-b">Sign in</button></form></div>`;
  $("#lp-lamp").onclick = () => $("#lpw").classList.toggle("lp-on");
  translateTree($("#app"));
  $("#lf").onsubmit = async (e) => {
    e.preventDefault();
    const b = $("#l-b");
    b.disabled = true;
    try {
      await login($("#l-e").value, $("#l-p").value);
    } catch (x2) {
      $("#l-err").innerHTML = `<div class="alert alert-danger py-2">${esc(errText(x2))}</div>`;
      b.disabled = false;
    }
  };
  initBranding().then(() => {
    const m = $("#brand-mark"), n = $("#brand-name");
    if (!signedIn && m && n) {
      m.outerHTML = brandMark(state.branding, "login-logo login-logo-img mx-auto mb-3") || `<div class="login-logo mx-auto mb-3" id="brand-mark">PT</div>`;
      n.textContent = state.branding.name;
    }
  });
}
function renderShell() {
  const smark = brandMark(state.branding, "logo brand-img") || `<div class="logo">PT</div>`;
  const shownId = state.me && (state.me.name || state.me.code) || "Manager";
  const admin = !isSup();
  const NAV_GROUPS = [
    { label: "", keys: ["overview"] },
    { label: "Follow-up", keys: ["reps", "managers", "doctors", "plans", "visits", "map"] },
    { label: "Administration", keys: ["reports", "settings", "perms"] }
  ];
  const allowed = Object.keys(PAGES).filter(canPage);
  const used = /* @__PURE__ */ new Set();
  const groups = NAV_GROUPS.map((g) => {
    const keys2 = g.keys.filter((k) => allowed.includes(k));
    keys2.forEach((k) => used.add(k));
    return { label: g.label, keys: keys2 };
  });
  const rest = allowed.filter((k) => !used.has(k));
  if (rest.length) groups[groups.length - 1].keys.push(...rest);
  let idx = 0;
  const legacyNav = groups.filter((g) => g.keys.length).map(
    (g) => (g.label ? `<div class="nav-sec"><span>${esc(g.label)}</span></div>` : "") + g.keys.map((k) => `<a class="nl" href="#/${k}" data-k="${k}" style="--i:${idx += 1}" title="${esc(PAGES[k][0].title)}"><i class="bi ${PAGES[k][1]}"></i><span class="nl-t">${esc(PAGES[k][0].title)}</span></a>`).join("")
  ).join("");
  const navHtml = admin ? adminNavHtml() : legacyNav;
  const min = (() => {
    try {
      return localStorage.getItem("pt-side-min") === "1";
    } catch (e) {
      return false;
    }
  })();
  document.body.classList.toggle("side-min", min);
  $("#app").innerHTML = `<aside class="side" id="side"><button type="button" class="side-x" id="side-x" aria-label="Close menu" title="Close menu"><i class="bi bi-x-lg"></i></button><button type="button" class="side-tgl" id="side-tgl" aria-label="Collapse menu" title="Collapse menu"><i class="bi bi-chevron-double-left"></i></button>
    <div class="brand" id="side-brand">${smark}<span class="brand-t app-name">Sernova Track Dashboard</span></div>
    <nav>${navHtml}</nav>
    </aside>
    <div class="backdrop" id="bd"></div>
    <div class="main"><div class="tb"><button class="btn btn-soft d-lg-none" id="burger"><i class="bi bi-list"></i></button><h4 id="ttl"></h4><div class="tb-sp"></div>
      <div class="tb-tools">
        <button class="btn btn-soft" id="theme-btn" type="button" aria-pressed="false" title="Dark mode"><i class="bi bi-moon-stars"></i></button>
        <button class="btn btn-soft" id="bell" title="Phone notifications"><i class="bi bi-bell"></i></button>
        <div class="tb-acct"><span class="tb-mail" title="${esc(shownId)}">${esc(shownId)}</span><button class="btn btn-soft btn-sm" id="out" title="Sign out"><i class="bi bi-box-arrow-left"></i><span class="tb-out-t">Sign out</span></button></div>
        <span class="tb-date"><i class="bi bi-calendar3 me-1"></i>${esc((/* @__PURE__ */ new Date()).toLocaleDateString(dateLoc(), { weekday: "long", day: "numeric", month: "long" }))}</span>
      </div></div><div class="page" id="page"></div></div>`;
  $("#out").onclick = logout;
  const thBtn = $("#theme-btn");
  const paintTheme = () => {
    const t2 = effective(), toDark = t2 !== "dark";
    const ic = thBtn.querySelector("i");
    if (ic) ic.className = "bi " + (t2 === "dark" ? "bi-sun" : "bi-moon-stars");
    const lbl = toDark ? "Dark mode" : "Light mode";
    thBtn.setAttribute("title", lbl);
    thBtn.setAttribute("aria-label", lbl);
    thBtn.setAttribute("aria-pressed", String(t2 === "dark"));
  };
  const toggleTheme = () => {
    setPref(effective() === "dark" ? "light" : "dark");
    paintTheme();
  };
  thBtn.onclick = toggleTheme;
  thBtn.addEventListener("keydown", (e) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      toggleTheme();
    }
  });
  paintTheme();
  window.addEventListener("pt-theme", paintTheme);
  translateTree($("#app"));
  const tgl = $("#side-tgl");
  const paintTgl = () => {
    const on = document.body.classList.contains("side-min");
    tgl.setAttribute("aria-label", on ? "Expand menu" : "Collapse menu");
    tgl.setAttribute("title", on ? "Expand menu" : "Collapse menu");
    tgl.setAttribute("aria-expanded", String(!on));
  };
  paintTgl();
  tgl.onclick = () => {
    document.body.classList.toggle("side-min");
    try {
      localStorage.setItem("pt-side-min", document.body.classList.contains("side-min") ? "1" : "0");
    } catch (e) {
    }
    paintTgl();
  };
  if (!window.__ptSideKey) {
    window.__ptSideKey = true;
    document.addEventListener("keydown", (e) => {
      if (!(e.ctrlKey || e.metaKey) || String(e.key).toLowerCase() !== "b") return;
      if (!document.querySelector("#side-tgl")) return;
      e.preventDefault();
      document.querySelector("#side-tgl").click();
    });
  }
  $("#bell").onclick = openPushPanel;
  initPush();
  lastPerms = effSig(state.perms);
  $("#burger").onclick = () => {
    $("#side").classList.add("open");
    $("#bd").classList.add("show");
    document.body.classList.add("nav-open");
  };
  $("#bd").onclick = closeSide;
  const sideX = $("#side-x");
  if (sideX) sideX.onclick = closeSide;
  $$(".nl").forEach((a) => a.onclick = closeSide);
  if (admin) {
    $$(".ng-h").forEach((h) => h.addEventListener("click", () => {
      const g = h.parentElement;
      if (document.body.classList.contains("side-min")) {
        document.body.classList.remove("side-min");
        try {
          localStorage.setItem("pt-side-min", "0");
        } catch (e) {
        }
        paintTgl();
      }
      const on = !g.classList.contains("open");
      g.classList.toggle("open", on);
      h.setAttribute("aria-expanded", String(on));
    }));
    $$(".ng-h, .side a.nl").forEach((el) => el.addEventListener("pointerdown", (ev) => {
      const r = el.getBoundingClientRect();
      const s = document.createElement("span");
      s.className = "rip";
      s.style.left = (ev.clientX || r.left + r.width / 2) - r.left + "px";
      s.style.top = (ev.clientY || r.top + r.height / 2) - r.top + "px";
      el.appendChild(s);
      setTimeout(() => s.remove(), 800);
    }));
  }
  go();
}
function closeSide() {
  $("#side")?.classList.remove("open");
  $("#bd")?.classList.remove("show");
  document.body.classList.remove("nav-open");
}
var noMotion = () => {
  try {
    return matchMedia("(prefers-reduced-motion: reduce)").matches;
  } catch (e) {
    return false;
  }
};
function pageIn() {
  const pg = $("#page");
  if (!pg || noMotion()) return;
  pg.classList.remove("page-in");
  void pg.offsetWidth;
  pg.classList.add("page-in");
}
var ACT_NAMES = { view: "View", add: "Add", edit: "Edit", del: "Delete", approve: "Approve", export: "Export", print: "Print" };
function deniedToast(page, act) {
  toast2(`Not allowed: ${ACT_NAMES[act] || act} on this screen`, "err", 3500);
}
function gateNow() {
  try {
    const scr = screenOf(current || (location.hash || "").replace("#/", "").split("/")[0]);
    if (!scr || !state.perms) return;
    const P = () => state.perms;
    gateTree($("#page"), scr, P, deniedToast);
    $$(".modal.show").forEach((m) => gateTree(m, scr, P, deniedToast));
  } catch (e) {
  }
}
window.addEventListener("pt-denied", (ev) => {
  const d = ev && ev.detail || {};
  deniedToast(d.page, d.act);
});
function go() {
  if (!signedIn) return;
  let raw = location.hash.replace("#/", "") || firstAllowed();
  const k0h = raw.split("/")[0];
  const hiddenOk = !!HIDDEN[k0h] && canAct2(k0h, "view");
  if (!canPage(k0h) && !hiddenOk) {
    raw = firstAllowed();
    location.hash = "#/" + raw;
  }
  const [k0, arg] = raw.split("/");
  const entry = PAGES[k0] || HIDDEN[k0];
  const k = entry ? k0 : "overview";
  current = PAGES[k] ? k : HIDDEN[k] ? HIDDEN[k][1] : "overview";
  const [page] = entry || PAGES.overview;
  if (active && active !== page && active.destroy) active.destroy();
  if (active !== page || lastRaw !== raw) {
    const h = $("#page");
    if (h) {
      delete h.dataset.built;
      h.innerHTML = "";
    }
  }
  const routeChanged = lastRaw !== raw;
  lastRaw = raw;
  active = page;
  $$(".nl").forEach((a) => a.classList.toggle("active", a.dataset.k === current));
  if (!isSup()) $$(".ng").forEach((g) => {
    const has = !!g.querySelector(`.nl.kid[data-k="${current}"]`);
    g.classList.toggle("open", has);
    const h = g.querySelector(".ng-h");
    if (h) h.setAttribute("aria-expanded", String(has));
  });
  $("#ttl").textContent = !isSup() && ADMIN_LABELS[k] ? ADMIN_LABELS[k] : page.title;
  try {
    regNames();
    page.render($("#page"), arg ? decodeURIComponent(arg) : void 0);
    translateTree($("#page"));
    translateTree($(".tb"));
  } catch (e) {
    console.error(e);
    const pg = $("#page");
    if (pg) pg.innerHTML = `<div class="alert alert-danger"><b>This page could not be displayed.</b><br><small>${esc(e && e.message || String(e))}</small></div>`;
  }
  try {
    startFF();
  } catch (e) {
  }
  try {
    applyMobile($("#page"));
  } catch (e) {
  }
  if (routeChanged) pageIn();
  gateNow();
  closeSide();
  if (!page.blank) showHealth();
  clearTimeout(watch);
  watch = setTimeout(() => {
    const pg = $("#page");
    if (pg && pg.querySelector(".skel")) pg.insertAdjacentHTML("afterbegin", `<div class="alert alert-warning">The data has not arrived yet. Check your internet connection and that the Firestore rules are published. If it keeps happening, send a screenshot of this page.</div>`);
  }, 9e3);
}
function showHealth() {
  const pg = $("#page");
  if (!pg) return;
  const errs = Object.entries(state.errors || {});
  pg.querySelector("#health")?.remove();
  if (!errs.length) return;
  const hint = errs.some(([, c]) => String(c).includes("permission")) ? "Most likely the Firestore rules or the manager profile: make sure you published the full firestore.rules file, and that your profiles document exists with role set to exactly manager (lowercase, no spaces)." : "Check your internet connection, then reload the page.";
  pg.insertAdjacentHTML("afterbegin", `<div class="alert alert-danger" id="health"><b>Some data could not be loaded:</b> ${errs.map(([k, c]) => `${esc(k)} (${esc(String(c))})`).join(", ")}<br><small>${hint}</small></div>`);
}
window.addEventListener("pt-swept", (ev) => {
  const d = ev && ev.detail || {};
  const n = (d.removed || 0) + (d.authOnly || 0);
  if (n) toast2(`${n} login account${n === 1 ? "" : "s"} removed automatically`, "ok", 6e3);
  const kept = d.kept || [];
  if (kept.length) toast2(`${kept.length} account${kept.length === 1 ? "" : "s"} kept because ${kept.length === 1 ? "it has" : "they have"} data: ${kept.slice(0, 12).join(", ")}${kept.length > 12 ? " +" + (kept.length - 12) : ""} - delete them by hand from the rep or manager record`, "inf", 9e3);
});
window.addEventListener("pt-perms", () => {
  const j = effSig(state.perms);
  if (j === lastPerms || !signedIn) return;
  lastPerms = j;
  renderShell();
  toast2("Your permissions were updated", "inf", 3e3);
});
setInterval(() => {
  try {
    window.dispatchEvent(new CustomEvent("pt-perms"));
  } catch (e) {
  }
}, 6e4);
if (!window.__ptGateObs) {
  window.__ptGateObs = true;
  let gt = null;
  const obs = new MutationObserver(() => {
    clearTimeout(gt);
    gt = setTimeout(gateNow, 30);
  });
  if (document.body) obs.observe(document.body, { childList: true, subtree: true });
}
window.addEventListener("pt-theme", () => {
  try {
    if (typeof go === "function" && document.querySelector("#page")) go();
  } catch (e) {
  }
});
window.addEventListener("hashchange", () => {
  go();
  window.scrollTo(0, 0);
});
function regNames() {
  try {
    const L2 = [];
    (state.doctors ? [...state.doctors.values()] : []).forEach((x2) => L2.push(x2.name));
    (state.reps ? [...state.reps.values()] : []).forEach((x2) => L2.push(x2.name));
    (state.managers || []).forEach((x2) => L2.push(x2.name));
    (state.visits || []).forEach((v) => {
      L2.push(v.doctorName, v.repName);
    });
    (state.plans ? [...state.plans.values()] : []).forEach((p) => L2.push(p.repName));
    registerNames(L2.filter(Boolean));
  } catch (e) {
  }
}
subscribe(() => {
  regNames();
  clearTimeout(timer);
  timer = setTimeout(() => {
    if (!signedIn) return;
    const ae = document.activeElement;
    if (ae && ["INPUT", "TEXTAREA", "SELECT"].includes(ae.tagName) && $("#page")?.contains(ae)) return;
    if (document.querySelector(".modal.show")) return;
    if (active && active.noLive && $("#rf-ok")) return;
    go();
  }, 500);
});
try {
  initMobile();
} catch (e) {
}
watchAuth(async () => {
  await initBranding();
  signedIn = true;
  renderShell();
}, () => {
  signedIn = false;
  active?.destroy?.();
  active = null;
  renderLogin();
}, (e) => {
  signedIn = false;
  active?.destroy?.();
  active = null;
  renderLogin(errText(e));
});
window.addEventListener("pt-brand", () => {
  const b = $("#side-brand");
  if (b) b.innerHTML = (brandMark(state.branding, "logo brand-img") || `<div class="logo">PT</div>`) + esc(state.branding.name);
});
if ("serviceWorker" in navigator) navigator.serviceWorker.register("./sw.js", { updateViaCache: "none" }).catch(() => {
});
initUpdate();
