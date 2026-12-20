var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __esm = (fn, res, err) => function __init() {
  if (err) throw err[0];
  try {
    return fn && (res = (0, fn[__getOwnPropNames(fn)[0]])(fn = 0)), res;
  } catch (e) {
    throw err = [e], e;
  }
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

// shared-firebase-config.js
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import { getAuth } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import {
  initializeFirestore,
  memoryLocalCache
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
var firebaseConfig = {
  apiKey: "AIzaSyC-yteBa9HM-W8_nExCNQgnGi4530QXo5Q",
  authDomain: "sernovamandop.firebaseapp.com",
  projectId: "sernovamandop",
  storageBucket: "sernovamandop.firebasestorage.app",
  messagingSenderId: "319320270890",
  appId: "1:319320270890:web:0a7c4e5e7b34f55d287b53"
};
var app = initializeApp(firebaseConfig);
var auth = getAuth(app);
var db = initializeFirestore(app, { localCache: memoryLocalCache() });
var AUTH_ADMIN_URL = "https://sernova-auth-admin.mama-vet2028.workers.dev";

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
  { key: "thu", name: "Thursday" },
  { key: "fri", name: "Friday" }
];

// shared-i18n.js
var dateLoc = () => "en-GB";

// shared-utils.js
var AR_DIGITS = "\u0660\u0661\u0662\u0663\u0664\u0665\u0666\u0667\u0668\u0669";
var FA_DIGITS = "\u06F0\u06F1\u06F2\u06F3\u06F4\u06F5\u06F6\u06F7\u06F8\u06F9";
function latinDigits(s) {
  return String(s ?? "").replace(/[٠-٩۰-۹]/g, (ch) => {
    const i = AR_DIGITS.indexOf(ch);
    return String(i >= 0 ? i : FA_DIGITS.indexOf(ch));
  });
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
function haversine(lat1, lon1, lat2, lon2) {
  const R = 6371e3, rad = (x) => x * Math.PI / 180;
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
function serverIso(x) {
  const t = x && x.serverTime;
  if (!t) return "";
  try {
    const d = typeof t.toDate === "function" ? t.toDate() : t instanceof Date ? t : typeof t.seconds === "number" ? new Date(t.seconds * 1e3) : null;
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
function serverDayKey(x) {
  const t = x && x.serverTime;
  if (!t) return "";
  try {
    const d = typeof t.toDate === "function" ? t.toDate() : t instanceof Date ? t : typeof t.seconds === "number" ? new Date(t.seconds * 1e3) : null;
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
function pct(a, b) {
  return b > 0 ? Math.round(a * 100 / b) : 0;
}
function chunk(arr, n) {
  const o = [];
  for (let i = 0; i < arr.length; i += n) o.push(arr.slice(i, i + n));
  return o;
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
  const list = employees || [];
  return c && list.find((e) => normCode(e.code) === c) || list.find((e) => _nm(e.name) === _nm(rep.name)) || null;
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
  const list = managers || [];
  if (!profile) return null;
  const c = normCode(profile.code);
  if (c) {
    const byCode = list.find((m) => normCode(m.code) === c);
    if (byCode) return byCode;
  }
  const n = String(profile.name == null ? "" : profile.name).trim().toLowerCase();
  return n && list.find((m) => String(m.name == null ? "" : m.name).trim().toLowerCase() === n) || null;
}
var sweepNameKey = (v) => String(v == null ? "" : v).trim().toLowerCase().replace(/\s+/g, " ");
var sweepRoleKey = (p) => String(p && p.role || "").trim().toLowerCase();
function sweepPlan({ employees, users, profiles, registry, managers, selfUid, busy } = {}) {
  const emps = employees || [], us = users || [], pr = profiles || [], reg = registry || [], mgrs = managers || [];
  if ((us.length || pr.length) && !reg.length) return { skip: "registry-empty", targets: [], kept: [] };
  if (!emps.length && (us.length || pr.length)) return { skip: "employees-empty", targets: [], kept: [] };
  const map = new Map(reg.map((t) => [t.id, t]));
  const busyIds = new Set(busy || []);
  const targets = [];
  const kept = [];
  for (const u of us) {
    if (!sweepEligible({ id: u.id, ...u }, map, emps)) continue;
    if (busyIds.has(String(u.id))) {
      kept.push({ kind: "rep", code: S(u.code) });
      continue;
    }
    targets.push({ kind: "rep", doc: u });
  }
  const self = String(selfUid || "");
  const realManagers = pr.filter((q) => sweepRoleKey(q) === "supervisor" && managerRecordFor(mgrs, q));
  for (const p of pr) {
    const id = String(p.id || "");
    if (!id || id === self) continue;
    if (sweepRoleKey(p) !== "supervisor") continue;
    if (managerRecordFor(mgrs, p)) continue;
    if (!appCreatedAccount({ id, loginEmail: p.email, email: p.email }, map)) continue;
    const myReps = us.filter((u) => String(u.managerId || "") === id);
    if (busyIds.has(id)) {
      kept.push({ kind: "manager", code: S(p.code) });
      continue;
    }
    if (myReps.length) {
      const cands = realManagers.filter((q) => String(q.id || "") !== id);
      const to = cands.find((q) => sweepNameKey(q.name) === sweepNameKey(p.name)) || (cands.length === 1 ? cands[0] : null);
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
  for (const row of candidates) {
    const keys = aliases(row), matching = groups.filter((g) => keys.some((k) => g.keys.has(k)));
    if (!matching.length) {
      groups.push({ row, keys: new Set(keys) });
      continue;
    }
    const keep = matching[0];
    keys.forEach((k) => keep.keys.add(k));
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
function readManagerDirectory(snapshot2) {
  if (snapshot2.metadata.fromCache || snapshot2.metadata.hasPendingWrites) return null;
  const names = /* @__PURE__ */ new Set();
  return snapshot2.docs.map((d) => d.data()).filter((r) => r.active === true && typeof r.name === "string" && !!managerNameKey(r.name)).sort((a, b) => a.name.localeCompare(b.name) || a.id.localeCompare(b.id)).filter((r) => {
    const key = managerNameKey(r.name);
    if (names.has(key)) return false;
    names.add(key);
    return true;
  });
}

// shared-branding.js
init_shared_fb();
var APP_DISPLAY_NAME = "\u0633\u064A\u0631\u0646\u0648\u0641\u0627";
var displayBrand = (b) => ({ ...b || {}, name: APP_DISPLAY_NAME, logo: "" });
var DEFAULT_BRAND = { name: APP_DISPLAY_NAME, logo: "" };
var BK = "pt-brand";
function brandCache(b) {
  try {
    localStorage.setItem(BK, JSON.stringify({ name: b && b.name || "", logo: b && b.logo || "" }));
  } catch (e) {
  }
}
function parseBranding(d) {
  const raw = d && typeof d === "object" ? d : {};
  const balances = {};
  if (raw.leaveBalances && typeof raw.leaveBalances === "object") {
    Object.entries(raw.leaveBalances).forEach(([k, v]) => {
      const n = Number(v);
      if (String(k).trim() && Number.isFinite(n) && n >= 0) balances[String(k).trim()] = n;
    });
  }
  const targets = {};
  if (raw.visitsTargets && typeof raw.visitsTargets === "object") {
    Object.entries(raw.visitsTargets).forEach(([k, v]) => {
      const n = Number(v);
      if (String(k).trim() && Number.isFinite(n) && n > 0) targets[String(k).trim()] = Math.round(n);
    });
  }
  Object.entries(raw).forEach(([k, v]) => {
    let m = /^leaveBalances\.(.+)$/.exec(k);
    if (m) {
      const n = Number(v);
      if (Number.isFinite(n) && n >= 0) balances[m[1].trim()] = n;
      return;
    }
    m = /^visitsTargets\.(.+)$/.exec(k);
    if (m) {
      const n = Number(v);
      if (Number.isFinite(n) && n > 0) targets[m[1].trim()] = Math.round(n);
    }
  });
  const types = [];
  if (Array.isArray(raw.leaveTypes)) {
    raw.leaveTypes.forEach((t) => {
      if (!t || typeof t !== "object") return;
      const nm = String(t.name || "").trim().slice(0, 40);
      const days = Number(t.days);
      const who = t.who === "rep" || t.who === "manager" ? t.who : "all";
      if (nm) types.push({ name: nm, days: Number.isFinite(days) && days > 0 ? Math.min(365, days) : 0, who });
    });
  }
  const roleNum = (v, max) => {
    const n = Number(v);
    return Number.isFinite(n) && n > 0 ? Math.min(max, n) : 0;
  };
  const rs = raw.roleSettings && typeof raw.roleSettings === "object" ? raw.roleSettings : {};
  const roleSettings = {
    rep: { leaveBalance: roleNum(rs.rep && rs.rep.leaveBalance, 365), visitsTarget: roleNum(rs.rep && rs.rep.visitsTarget, 9999) },
    manager: { leaveBalance: roleNum(rs.manager && rs.manager.leaveBalance, 365), visitsTarget: roleNum(rs.manager && rs.manager.visitsTarget, 9999) }
  };
  return {
    name: typeof raw.name === "string" && raw.name.trim() ? raw.name.trim().slice(0, 60) : DEFAULT_BRAND.name,
    logo: typeof raw.logo === "string" && raw.logo.startsWith("data:image/") ? raw.logo : "",
    kmRate: Number.isFinite(Number(raw.kmRate)) && Number(raw.kmRate) >= 0 ? Number(raw.kmRate) : 0,
    visitsTargets: targets,
    leaveBalances: balances,
    leaveTypes: types,
    roleSettings
  };
}
async function loadBranding() {
  try {
    const s = await (0, shared_fb_exports.getDoc)((0, shared_fb_exports.doc)(db, "settings", "branding"));
    const out = parseBranding(s.exists() ? s.data() || {} : {});
    brandCache(out);
    return out;
  } catch (e) {
    return { ...DEFAULT_BRAND, kmRate: 0, visitsTargets: {}, leaveBalances: {}, leaveTypes: [], roleSettings: { rep: { leaveBalance: 0, visitsTarget: 0 }, manager: { leaveBalance: 0, visitsTarget: 0 } } };
  }
}
function watchBranding(onData) {
  try {
    return (0, shared_fb_exports.onSnapshot)((0, shared_fb_exports.doc)(db, "settings", "branding"), (snap) => {
      try {
        onData(parseBranding(snap.exists() ? snap.data() || {} : {}));
      } catch (e) {
      }
    }, () => {
    });
  } catch (e) {
    return () => {
    };
  }
}

// dash-data.js
init_shared_fb();

// shared-login-map.js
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
  let map = cache ? cache.map : {};
  try {
    const s = await (0, shared_fb_exports.getDoc)(brandingDoc());
    const d = s && s.exists() ? s.data() || {} : {};
    map = normMap(d.logins);
  } catch (e) {
  }
  if (!Object.keys(map).length) {
    try {
      const s2 = await (0, shared_fb_exports.getDoc)((0, shared_fb_exports.doc)(db, "settings", "branding"));
      const d2 = s2 && s2.exists() ? s2.data() || {} : {};
      map = normMap(d2.logins);
    } catch (e) {
    }
  }
  cache = { map, at: Date.now() };
  return map;
}
function mappedEmail(map, code) {
  const k = normCode(code);
  const v = map && typeof map[k] === "string" ? map[k] : "";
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
  const map = await readLoginMap();
  const out = [];
  const push = (e) => {
    const v = String(e || "").trim().toLowerCase();
    if (v && out.indexOf(v) < 0) out.push(v);
  };
  const vs = codeVariants(c);
  const record = String(c).match(/^([a-z]{1,3}-\d{1,6})-[a-z0-9]{4}$/);
  if (record) push(mappedEmail(map, record[1]));
  for (const v of vs) push(mappedEmail(map, v));
  for (const v of vs) push(repEmail(v));
  if (opts.legacy !== false) for (let i = 2; i <= 6; i++) push(repEmail(c, String(i)));
  return out;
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

// shared-updater.js
var EVERY = 40 * 1e3;
var SW_EVERY = 3 * 60 * 1e3;
var GAP = 10 * 1e3;
var DEFER_MAX = 90 * 1e3;

// shared-ff.js
init_shared_fb();
var ff = { employees: [], managers: [], teams: [], ready: {}, err: {}, live: {} };
var subs = /* @__PURE__ */ new Set();
var onFF = (fn) => {
  subs.add(fn);
  return () => subs.delete(fn);
};
var notify = () => subs.forEach((f) => {
  try {
    f();
  } catch (e) {
    console.warn(e);
  }
});
var S2 = (v) => v == null ? "" : String(v);
var sortBy = (a, b, k) => S2(a[k]).localeCompare(S2(b[k]), "en");
var norm = (list, k) => list.sort((a, b) => sortBy(a, b, k));
var started = false;
function startFF() {
  if (started) return;
  started = true;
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
  w("teams", "teams", "name");
}

// shared-logins.js
var LOGIN_HEADERS = ["Code", "Full name", "Role", "Job title", "Team", "Manager", "\u0628\u0627\u0633\u0648\u0631\u062F \u0645\u0624\u0642\u062A", "Login state", "Note"];
var EMAIL_COL = LOGIN_HEADERS.length;

// shared-auth-admin.js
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
  let token = "";
  try {
    token = await user.getIdToken();
  } catch (e) {
    lastReason = "token-error";
    return "no-access";
  }
  try {
    const r = await fetch(AUTH_ADMIN_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: "Bearer " + token },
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
async function checkDeletionService() {
  if (!authAdminReady()) return { status: "not-configured", reason: "empty-address", detail: "AUTH_ADMIN_URL is empty in shared-firebase-config.js" };
  const user = auth.currentUser;
  if (!user) return { status: "unauthorized", reason: "no-session", detail: "not signed in" };
  let token = "";
  try {
    token = await user.getIdToken();
  } catch (e) {
    return { status: "unauthorized", reason: "token-error", detail: String(e && e.message || e) };
  }
  try {
    const r = await fetch(AUTH_ADMIN_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: "Bearer " + token },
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

// dash-data.js
var state = { uid: null, me: null, perms: null, live: { reps: false }, branding: { name: "\u0633\u064A\u0631\u0646\u0648\u0641\u0627", logo: "" }, reps: /* @__PURE__ */ new Map(), doctors: /* @__PURE__ */ new Map(), plans: /* @__PURE__ */ new Map(), visits: [], products: /* @__PURE__ */ new Map(), managers: [], managerDirectoryReady: false, ready: {}, cacheFrom: null, unsubs: [], errors: {} };
var normRep = (id, x) => ({ id, ...x, name: S(x.name), code: S(x.code).toUpperCase(), area: S(x.area), phone: S(x.phone), email: S(x.email), status: S(x.status), allowBrowserVisits: x.allowBrowserVisits === true });
var normDoc = (id, x) => ({ id, ...x, name: drName(S(x.name)), area: S(x.area), specialty: S(x.specialty), phone: S(x.phone), address: S(x.address), repId: S(x.repId) });
var normPlan = (id, x) => ({ id, ...x, repId: S(x.repId), repName: S(x.repName), weekStart: validDayKey(x.weekStart) ? x.weekStart : "", status: S(x.status), days: drDays(x.days) });
var applyRef = (v) => {
  const ref = (state.doctors.get(v.doctorId) || {}).refLocation || null;
  v.refDistance = refDistanceM(v, ref);
  v.locationStatus = locStatusOf(v, ref, MATCH_RADIUS_M);
  return v;
};
var normVisit = (id, x) => applyRef({
  id,
  ...x,
  repId: S(x.repId),
  repName: S(x.repName),
  doctorName: drName(S(x.doctorName)),
  doctorId: S(x.doctorId),
  area: S(x.area),
  dayKey: serverDayKey(x) || S(x.dayKey),
  deviceTime: serverIso(x) || S(x.deviceTime),
  planDate: S(x.planDate),
  locationStatus: S(x.locationStatus),
  kind: S(x.kind),
  notes: S(x.notes),
  visitType: S(x.visitType) || "single",
  withManager: S(x.withManager),
  deviceId: S(x.deviceId),
  deviceModel: S(x.deviceModel),
  deviceOs: S(x.deviceOs),
  deviceSdk: x.deviceSdk || null
});
var subs2 = /* @__PURE__ */ new Set();
function subscribe(fn) {
  subs2.add(fn);
  return () => subs2.delete(fn);
}
var notify2 = () => subs2.forEach((f) => f());
function errText(e) {
  const c = e.code || "";
  if (c.includes("invalid-credential") || c.includes("wrong-password") || c.includes("user-not-found") || c.includes("invalid-email")) return "Incorrect email or password";
  if (c.includes("too-many-requests")) return "Too many attempts. Wait a bit";
  if (c.includes("email-already-in-use")) return "This code is already used by a sign-in account";
  if (c.includes("permission-denied")) return "No permission (check that the server permissions are published and the manager profile exists)";
  if (c.includes("network")) return "No internet connection";
  return e.message || "Unexpected error";
}
var typedPw = "";
var login = async (idOrEmail, pass) => {
  const v = String(idOrEmail || "").trim();
  typedPw = String(pass == null ? "" : pass);
  if (!v) throw new Error("Enter your code");
  if (v.includes("@")) return (0, shared_fb_exports.signInWithEmailAndPassword)(auth, v, pass);
  const emails = await emailsForCode(v).catch(() => [repEmail(v)]);
  let last = null;
  for (const em of emails) {
    try {
      return await (0, shared_fb_exports.signInWithEmailAndPassword)(auth, em, pass);
    } catch (e) {
      const c = String(e && e.code || "");
      if (/invalid-credential|user-not-found|wrong-password|invalid-email/.test(c)) {
        last = e;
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
var pendingNotice = "";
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
  const cur = await readLoginMap(true).catch(() => ({}));
  const sig = (o) => Object.keys(o).sort().map((k) => k + "=" + o[k]).join("|");
  if (sig(cur) === sig(want)) return { changed: false, count: Object.keys(want).length };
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
    autoSweep().catch(() => {
    });
  }, err("users")));
  startFF();
  state.unsubs.push(onFF(() => {
    autoSweep().catch(() => {
    });
  }));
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
  state.unsubs.push((0, shared_fb_exports.onSnapshot)((0, shared_fb_exports.collection)(db, "products"), (s) => {
    state.products = new Map(s.docs.map((d) => [d.id, { id: d.id, ...d.data() }]));
    notify2();
  }, err("products")));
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
  let managerFingerprint;
  if (!sup) state.unsubs.push((0, shared_fb_exports.onSnapshot)((0, shared_fb_exports.collection)(db, "profiles"), { includeMetadataChanges: true }, (s) => {
    if (s.metadata.fromCache || s.metadata.hasPendingWrites || state.uid !== myUid) return;
    const fingerprint = JSON.stringify(s.docs.filter((d) => ["manager", "supervisor"].includes(roleKey(d.data()))).map((d) => [d.id, d.data()]));
    if (fingerprint === managerFingerprint) return;
    managerFingerprint = fingerprint;
    reconcileManagerDirectory().catch((e) => {
      managerFingerprint = void 0;
      console.warn("manager directory", e);
    });
  }, (e) => console.warn("manager profile sync", e)));
  state.unsubs.push((0, shared_fb_exports.onSnapshot)((0, shared_fb_exports.doc)(db, "perms", myUid), (s) => {
    state.perms = s.exists() ? s.data() : null;
    try {
      window.dispatchEvent(new CustomEvent("pt-perms"));
    } catch (e) {
    }
    notify2();
  }, (e) => {
    console.warn("perms", e);
    state.perms = null;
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
function log(action, details = {}) {
}
async function removeAuthLogin({ uid, email }) {
  if (!uid) return "none";
  let st = await deleteAuthAccount(uid).catch(() => "failed");
  if (st === "no-access" || st === "not-configured") st = await disableAuthAccount(uid).catch(() => st);
  if (st === "deleted" || st === "disabled") await (0, shared_fb_exports.deleteDoc)((0, shared_fb_exports.doc)(db, "accounts", uid)).catch(() => {
  });
  else if (uid) {
    try {
      await (0, shared_fb_exports.setDoc)((0, shared_fb_exports.doc)(db, "accounts", uid), { email: S(email), pendingRemoval: true }, { merge: true });
    } catch (e) {
    }
  }
  return st;
}
async function fetchManagerProfiles() {
  const s = await (0, shared_fb_exports.getDocsFromServer)((0, shared_fb_exports.collection)(db, "profiles"));
  return s.docs.map((d) => ({ ...d.data(), uid: d.id }));
}
var directoryRevision = () => (0, shared_fb_exports.doc)(db, "settings", "managerDirectoryRevision");
var pendingDirectorySync = null;
var directoryRescan = false;
var roleKey = (p) => String(p?.role || "").trim().toLowerCase();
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
        const current = (await tx.get(rev)).data()?.revision || "";
        if (current !== before || !stillManager()) return false;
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
async function refsWhere(col, field, val) {
  const sn = await (0, shared_fb_exports.getDocs)((0, shared_fb_exports.query)((0, shared_fb_exports.collection)(db, col), (0, shared_fb_exports.where)(field, "==", val)));
  return sn.docs.map((d) => d.ref || (0, shared_fb_exports.doc)(db, col, d.id));
}
async function commitDeletes(refs) {
  for (const part of chunk(refs, 400)) {
    const b = (0, shared_fb_exports.writeBatch)(db);
    part.forEach((r) => b.delete(r));
    await b.commit();
  }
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
  const [doctors, visits, plans, notifs, reqs] = await Promise.all([one("doctors"), one("visits"), one("plans"), one("notifs"), one("employeeRequests")]);
  return { doctors, visits, plans, notifs, requests: reqs, total: doctors + visits + plans + notifs + reqs };
}
async function removeRepAccount(rep, opts = {}) {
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
var sweepDone = false;
var sweepBusy = false;
async function autoSweep() {
  if (sweepBusy || sweepDone) return null;
  if (!state.uid || state.me?.role !== "manager") return null;
  sweepBusy = true;
  try {
    let emps, users, profiles, registry, mgrs, busy = [];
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
      busy = [...v.docs, ...pl.docs, ...nf.docs].map((d) => S((d.data() || {}).repId)).filter(Boolean);
      emps = e.docs.map((d) => ({ id: d.id, ...d.data() }));
      users = u.docs.map((d) => ({ id: d.id, ...d.data() }));
      profiles = p.docs.map((d) => ({ id: d.id, ...d.data() }));
      registry = a.docs.map((d) => ({ id: d.id, ...d.data() }));
      mgrs = m.docs.map((d) => ({ id: d.id, ...d.data() }));
    } catch (e) {
      console.warn("auto sweep skipped: a server read failed", e);
      return null;
    }
    const plan = sweepPlan({ employees: emps, users, profiles, registry, managers: mgrs, selfUid: state.uid, busy });
    if (plan.skip) {
      console.warn("auto sweep skipped:", plan.skip);
      return null;
    }
    let removed = 0, failed = 0;
    for (const t of plan.targets) {
      try {
        if (t.kind === "rep") await removeRepAccount(normRep(t.doc.id, t.doc));
        else {
          if (t.reassignTo) {
            const mine = users.filter((u) => String(u.managerId || "") === String(t.doc.id || ""));
            for (const u of mine) await setRepManager(u.id, t.reassignTo);
          }
          await removeManagerAccount(t.doc);
        }
        removed += 1;
      } catch (e) {
        failed += 1;
        console.warn("auto sweep", t.doc.code || t.doc.name, e);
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
    for (const t of registry) {
      if (!("tempPw" in (t.data() || {}))) continue;
      try {
        await (0, shared_fb_exports.updateDoc)((0, shared_fb_exports.doc)(db, "accounts", t.id), { tempPw: (0, shared_fb_exports.deleteField)() });
      } catch (e) {
      }
    }
    sweepDone = true;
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
var brandWatcher = null;
async function initBranding() {
  try {
    state.branding = displayBrand(await loadBranding());
  } catch (e) {
  }
  if (!brandWatcher) brandWatcher = watchBranding((b) => {
    state.branding = displayBrand({ ...state.branding, ...b });
    try {
      notify2();
    } catch (e) {
    }
  });
}

// dash-common.js
var today = () => dayKeyOf();
var repsList = () => {
  const norm2 = (v) => String(v || "").toLowerCase().replace(/[\u064B-\u0652\u0640]/g, "").replace(/[أإآٱ]/g, "\u0627").replace(/ى/g, "\u064A").replace(/ة/g, "\u0647").replace(/\s+/g, " ").trim();
  const accounts = [...state.reps.values()];
  const emps = typeof window !== "undefined" && window.__ptFF && window.__ptFF.employees || [];
  const list = (emps.length ? emps : accounts.map((r) => ({ id: r.id, name: r.name, code: r.code, area: r.area, __acct: r.id }))).map((e) => {
    const acc = e.__acct ? accounts.find((a) => a.id === e.__acct) : accounts.find((a) => norm2(a.code) === norm2(e.code) || norm2(a.name) === norm2(e.name));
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
  return list.sort((a, b) => a.name.localeCompare(b.name, "ar"));
};
var repMatches = (sel, o) => {
  if (!sel) return true;
  if (sel.accountId && o.repId === sel.accountId) return true;
  const norm2 = (v) => String(v || "").toLowerCase().replace(/[\u064B-\u0652\u0640]/g, "").replace(/[أإآٱ]/g, "\u0627").replace(/ى/g, "\u064A").replace(/ة/g, "\u0647").replace(/\s+/g, " ").trim();
  if (sel.code && o.repCode && norm2(o.repCode) === norm2(sel.code)) return true;
  if (sel.name && o.repName && norm2(o.repName) === norm2(sel.name)) return true;
  return false;
};
var findRep = (id) => repsList().find((r) => r.id === id || r.accountId === id) || null;
var isReady = (...k) => k.every((x) => state.ready[x]);

// dash-analytics.js
function dateRange(from, to) {
  const o = [];
  for (let d = from; d <= to; d = addDays(d, 1)) o.push(d);
  return o;
}
function plannedIn(plans, from, to, f = {}, withDrafts = false) {
  const out = [];
  const sel = f.rep ? findRep(f.rep) : null;
  plans.forEach((pl) => {
    const okStatus = pl.status === "submitted" || pl.status === "approved" || withDrafts && pl.status === "draft";
    if (!okStatus) return;
    if (sel && !repMatches(sel, pl)) return;
    planItems(pl).forEach((it) => {
      if (it.dayKey < from || it.dayKey > to) return;
      if (f.area && it.area !== f.area) return;
      out.push({ ...it, repId: pl.repId, repName: pl.repName, repCode: pl.repCode || "", status: pl.status });
    });
  });
  return out;
}
function visitsIn(visits, from, to, f = {}) {
  const sel = f.rep ? findRep(f.rep) : null;
  return visits.filter((v) => v.dayKey >= from && v.dayKey <= to && (!sel || repMatches(sel, v)) && (!f.area || v.area === f.area));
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
function summarize(plans, visits, from, to, today2, f = {}) {
  const items = plannedIn(plans, from, to, f), vs = visitsIn(visits, from, to, f);
  const drafts = plannedIn(plans, from, to, f, true).filter((i) => i.status === "draft");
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
function dailySeries(plans, visits, days, today2, f = {}) {
  const done = doneKeySet(visits);
  return days.map((d) => {
    const items = plannedIn(plans, d, d, f), due = d <= today2 ? items : [];
    const ex = due.filter((i) => isDone(i, done)).length;
    return { day: d, planned: items.length, executed: ex, visits: visitsIn(visits, d, d, f).length, rate: pct(ex, due.length) };
  });
}
function byRep(reps, plans, visits, from, to, today2, f = {}) {
  return reps.filter((r) => !f.rep || r.id === f.rep).map((r) => {
    const s = summarize(plans, visits, from, to, today2, { ...f, rep: r.id });
    return { rep: r, planned: s.planned, due: s.due, executed: s.executed, visits: s.visits.length, rate: s.rate, mismatch: s.mismatch, overdue: s.overdue.length };
  });
}
function byArea(visits) {
  const m = /* @__PURE__ */ new Map();
  visits.forEach((v) => m.set(v.area || "Not set", (m.get(v.area || "Not set") || 0) + 1));
  return [...m.entries()].sort((a, b) => b[1] - a[1]);
}

// admin-data.js
var shortDate = (iso) => {
  const t = String(iso || "");
  if (!t) return "";
  const d = new Date(t.length === 10 ? t + "T00:00:00" : t);
  return isNaN(d) ? t : d.toLocaleDateString("en-GB", { day: "2-digit", month: "short" });
};
var ready = () => isReady("reps", "visits", "plans", "doctors");
function snapshot() {
  const t = today(), ws = weekStartOf(t);
  const day = summarize(state.plans, state.visits, t, t, t, {});
  const week = summarize(state.plans, state.visits, ws, t, t, {});
  const reps = repsList();
  const perRep = byRep(reps, state.plans, state.visits, ws, t, t, {});
  const todayVisits = state.visits.filter((v) => v.dayKey === t);
  const lastVisit = /* @__PURE__ */ new Map();
  state.visits.forEach((v) => {
    if (v.doctorId && (!lastVisit.has(v.doctorId) || v.dayKey > lastVisit.get(v.doctorId))) lastVisit.set(v.doctorId, v.dayKey);
  });
  const doctors = [...state.doctors.values()];
  const neverVisited = doctors.filter((d) => !lastVisit.has(d.id));
  const approvals = [...state.plans.values()].filter((p) => p.status === "submitted").sort((a, b) => String(a.repName || "").localeCompare(String(b.repName || "")));
  const mockToday = todayVisits.filter((v) => v.geo && v.geo.mock && v.geo.mock.flag);
  const noPlan = reps.filter((r) => ![...state.plans.values()].some((p) => p.repId === r.accountId && p.weekStart === ws && (p.status === "submitted" || p.status === "approved")));
  const rows = todayVisits.slice().sort((a, b) => String(b.deviceTime || "").localeCompare(String(a.deviceTime || ""))).map((v) => ({
    rep: v.repName || "\u2014",
    doctor: v.doctorName || "\u2014",
    area: v.area || "\u2014",
    time: v.deviceTime ? fmtTime(v.deviceTime) : "\u2014",
    status: v.locationStatus === "mismatch" ? "mismatch" : v.kind === "late" ? "late" : v.kind === "unplanned" ? "unplanned" : "done",
    flag: !!(v.geo && v.geo.mock && v.geo.mock.flag)
  }));
  const days = dailySeries(state.plans, state.visits, dateRange(ws, t), t, {});
  const trail = dailySeries(state.plans, state.visits, dateRange(addDays(t, -6), t), t, {});
  const areas = byArea(week.visits);
  return {
    meName: state.me && state.me.name || "Manager",
    today: t,
    weekStart: ws,
    visitsToday: todayVisits.length,
    plannedToday: day.planned,
    plannedWeek: week.planned,
    completion: week.rate,
    late: week.overdue.length,
    doctors: doctors.length,
    neverVisited: neverVisited.length,
    activeReps: week.activeReps,
    reps: reps.length,
    mockToday: mockToday.length,
    mismatch: week.mismatch,
    approvals,
    noPlan,
    rows,
    days,
    trail,
    areas,
    perRep: perRep.map((r) => ({
      id: r.rep.id,
      name: r.rep.name,
      code: r.rep.code,
      area: r.rep.area || "\u2014",
      planned: r.planned,
      done: r.executed,
      visits: r.visits,
      late: r.overdue,
      rate: r.rate,
      accountId: r.rep.accountId || ""
    })),
    lastSync: (() => {
      const v = state.visits[0];
      return v && v.deviceTime ? fmtTime(v.deviceTime) : "\u2014";
    })()
  };
}

// admin-shell.js
var admState = state;
var render = null;
var root = null;
var scheduled = 0;
var lastPaint = 0;
var offline = false;
var GATE_CSS = `
.adm-gate{position:fixed;inset:0;display:grid;place-items:center;z-index:50;background:radial-gradient(120% 90% at 50% 0%,#23245C 0%,#12132F 45%,#08091B 100%);color:#F4F2FF;font:14px/1.5 Cairo,system-ui,sans-serif}
.adm-gate .card{width:380px;background:linear-gradient(157deg,rgba(120,128,214,.34),rgba(52,53,102,.52) 42%,rgba(28,28,62,.66));border:1px solid rgba(186,198,255,.34);border-radius:20px;padding:26px 24px;box-shadow:inset 0 1px 0 rgba(255,255,255,.28),0 24px 50px rgba(4,4,16,.55)}
.adm-gate .logo{width:56px;height:56px;border-radius:17px;background:linear-gradient(150deg,#E6F6FF,#B4C9FF 45%,#9184EC);display:grid;place-items:center;color:#151536;font-weight:900;font-size:22px;margin-bottom:14px;box-shadow:0 12px 26px rgba(4,4,16,.5),inset 0 1px 0 #fff}
.adm-gate h1{font-size:20px;margin:0 0 4px}
.adm-gate p{color:#BFC4EE;margin:0 0 18px;font-size:12.5px}
.adm-gate label{display:block;font-size:11px;letter-spacing:.12em;text-transform:uppercase;color:#9EA4D6;font-weight:800;margin:12px 0 6px}
.adm-gate input{width:100%;box-sizing:border-box;background:rgba(12,13,35,.72);border:1px solid rgba(150,164,255,.28);border-radius:11px;padding:11px 13px;color:#F4F2FF;font:inherit;outline:none}
.adm-gate input:focus{border-color:rgba(186,198,255,.6)}
.adm-gate button{width:100%;margin-top:18px;border:0;border-radius:12px;padding:12px;font:800 14px Cairo;color:#151536;background:linear-gradient(160deg,#E6F6FF,#B4C9FF 50%,#9184EC);cursor:pointer;box-shadow:0 10px 22px rgba(4,4,16,.45),inset 0 1px 0 #fff}
.adm-gate .err{color:#FF9BA8;font-size:12.5px;margin-top:12px;min-height:16px}
.adm-gate .note{color:#8F97C9;font-size:11.5px;margin-top:14px}
.adm-loading{position:fixed;inset:0;display:grid;place-items:center;background:#0A0B1E;color:#BFC4EE;font:14px Cairo,system-ui;z-index:40}
.adm-loading .bar{width:180px;height:3px;border-radius:3px;background:rgba(150,164,255,.2);overflow:hidden;margin-top:12px}
.adm-loading .bar i{display:block;width:40%;height:100%;background:linear-gradient(90deg,#8A84FF,#C9D6FF);animation:admL 1.1s ease-in-out infinite}
@keyframes admL{0%{transform:translateX(-100%)}100%{transform:translateX(260%)}}
`;
function style() {
  if (document.getElementById("adm-gate-css")) return;
  const s = document.createElement("style");
  s.id = "adm-gate-css";
  s.textContent = GATE_CSS;
  document.head.appendChild(s);
}
function clear() {
  const g = document.getElementById("adm-gate");
  if (g) g.remove();
  const l = document.getElementById("adm-loading");
  if (l) l.remove();
}
function showLoading() {
  if (offline || document.getElementById("adm-gate")) return;
  clear();
  const d = document.createElement("div");
  d.id = "adm-loading";
  d.className = "adm-loading";
  d.innerHTML = `<div style="text-align:center"><div style="font-weight:800;color:#EAF0FF">Loading the field data\u2026</div><div class="bar"><i></i></div></div>`;
  document.body.appendChild(d);
}
function showLogin(notice) {
  offline = false;
  clear();
  const d = document.createElement("div");
  d.id = "adm-gate";
  d.className = "adm-gate";
  d.innerHTML = `<form class="card" id="adm-form">
    <div class="logo">S</div>
    <h1>\u0633\u064A\u0631\u0646\u0648\u0641\u0627 \xB7 Admin</h1>
    <p>Sign in with your manager code and password.</p>
    ${notice ? `<div class="err" style="margin:-8px 0 8px">${esc(notice)}</div>` : ""}
    <label for="adm-code">Manager code</label>
    <input id="adm-code" autocomplete="username" placeholder="M-0001" />
    <label for="adm-pass">Password</label>
    <input id="adm-pass" type="password" autocomplete="current-password" placeholder="Your password" />
    <button type="submit">Sign in</button>
    <div class="err" id="adm-err"></div>
    <div class="note">Same account as the manager dashboard.</div>
  </form>`;
  document.body.appendChild(d);
  d.querySelector("#adm-code").focus();
  d.querySelector("#adm-form").addEventListener("submit", async (e) => {
    e.preventDefault();
    const btn = d.querySelector("button");
    btn.disabled = true;
    btn.textContent = "Signing in\u2026";
    try {
      await login(d.querySelector("#adm-code").value.trim(), d.querySelector("#adm-pass").value);
    } catch (err) {
      d.querySelector("#adm-err").textContent = errText(err);
      btn.disabled = false;
      btn.textContent = "Sign in";
    }
  });
}
function showOffline() {
  offline = true;
  clear();
  const d = document.createElement("div");
  d.id = "adm-gate";
  d.className = "adm-gate";
  d.innerHTML = `<div class="card">
    <div class="logo">S</div>
    <h1>Can\u2019t reach the server</h1>
    <p>The field data did not load. Check the connection, then try again.</p>
    <button id="adm-retry">Try again</button>
    <div class="note">Nothing was changed. Your data is safe on the server.</div>
  </div>`;
  document.body.appendChild(d);
  d.querySelector("#adm-retry").addEventListener("click", () => location.reload());
}
function paint(force) {
  if (!render || !root || offline) return;
  if (!ready()) {
    showLoading();
    return;
  }
  clear();
  const now = Date.now();
  if (!force && now - lastPaint < 250) return;
  lastPaint = now;
  try {
    render(root);
  } catch (e) {
    console.error(e);
    root.innerHTML = `<div style="padding:40px;color:#FF9BA8;font:14px Cairo">This screen failed to draw: ${esc(String(e && e.message || e))}</div>`;
  }
}
function schedule() {
  clearTimeout(scheduled);
  scheduled = setTimeout(() => paint(true), 300);
}
function bootAdmin(fn) {
  style();
  render = fn;
  root = document.getElementById("adm-root") || (() => {
    const d = document.createElement("div");
    d.id = "adm-root";
    document.body.appendChild(d);
    return d;
  })();
  initBranding().catch(() => {
  });
  subscribe(schedule);
  let settled = false;
  const settle = () => {
    settled = true;
  };
  watchAuth(
    () => {
      settle();
      paint(true);
    },
    () => {
      settle();
      showLogin("");
    },
    (e) => {
      settle();
      showLogin(errText(e));
    }
  );
  setTimeout(() => {
    if (!settled && !document.getElementById("adm-gate")) showOffline();
  }, 8e3);
  setInterval(() => {
    if (state.uid && ready() && !document.getElementById("adm-root").childElementCount) paint(true);
  }, 1500);
}
function liveSearch(input, rowSelector) {
  if (!input) return;
  const apply = () => {
    const q = input.value.trim().toLowerCase();
    document.querySelectorAll(rowSelector).forEach((r) => {
      r.style.display = !q || r.textContent.toLowerCase().includes(q) ? "" : "none";
    });
  };
  input.addEventListener("input", apply);
  apply();
}

// admin-a.src.js
var ICO = {
  home: `<path d="M3 12l9-9 9 9M5 10v10h14V10"/>`,
  team: `<circle cx="9" cy="8" r="3.2"/><path d="M3 20c0-3.3 2.7-6 6-6s6 2.7 6 6M17 11a3 3 0 100-6M18 20c0-2.4-.9-4.5-2.3-6"/>`,
  cust: `<path d="M4 20V8l8-4 8 4v12M9 20v-6h6v6"/>`,
  plan: `<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M3 10h18M8 3v4M16 3v4"/>`,
  visit: `<path d="M12 21s7-6.3 7-11a7 7 0 10-14 0c0 4.7 7 11 7 11z"/><circle cx="12" cy="10" r="2.6"/>`,
  exp: `<rect x="3" y="6" width="18" height="13" rx="3"/><path d="M3 11h18M7 15h4"/>`,
  mkt: `<path d="M4 13l14-6v10L4 13zM4 13v5h4"/>`,
  rep: `<path d="M5 20V10M12 20V4M19 20v-7"/>`,
  set: `<circle cx="12" cy="12" r="3"/><path d="M12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2.1 2.1M16.3 16.3l2.1 2.1M18.4 5.6l-2.1 2.1M7.7 16.3l-2.1 2.1"/>`
};
var svg = (k) => `<svg viewBox="0 0 24 24">${ICO[k]}</svg>`;
var tag = (cls, txt) => `<span class="tag ${cls}">${esc(txt)}</span>`;
var stTag = (s) => s === "mismatch" ? tag("t-late", "GPS") : s === "late" ? tag("t-late", "Late") : s === "unplanned" ? tag("t-wait", "Unplanned") : tag("t-ok", "Done");
function render2(root2) {
  const d = snapshot();
  const weekVisits = d.days.reduce((s, x) => s + x.visits, 0);
  const coverage = d.plannedWeek ? Math.min(999, Math.round(weekVisits / d.plannedWeek * 100)) : 0;
  root2.innerHTML = `
<div class="app">
  <nav class="rail">
    <div class="logo">S</div>
    <button class="on" title="Overview">${svg("home")}</button>
    <button title="Field Force">${svg("team")}</button>
    <button title="Customers">${svg("cust")}</button>
    <button title="Planning">${svg("plan")}</button>
    <button title="Visits">${svg("visit")}</button>
    <button title="Expenses">${svg("exp")}</button>
    <button title="Marketing">${svg("mkt")}</button>
    <button title="Reports">${svg("rep")}</button>
    <div class="sp"></div>
    <button title="Settings">${svg("set")}</button>
  </nav>
  <aside class="fly">
    <h2>Field Force</h2>
    <label class="search"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#8F97C9" stroke-width="2"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/></svg><input id="fly-q" placeholder="Search reps, areas\u2026"></label>
    <div class="group">
      <a class="on" href="#"><i></i>Team performance<span class="n">${d.reps}</span></a>
      <a href="#"><i style="background:#7FE3C0"></i>Active today<span class="n">${d.activeReps}</span></a>
      <a href="#"><i style="background:#FF9BA8"></i>Needs review<span class="n">${d.mismatch + d.mockToday}</span></a>
      <a href="#"><i style="background:#F0C87A"></i>No plan yet<span class="n">${d.noPlan.length}</span></a>
    </div>
    <h2 style="margin-top:4px">Customers</h2>
    <div class="group">
      <a href="#"><i></i>Doctors<span class="n">${d.doctors.toLocaleString()}</span></a>
      <a href="#"><i></i>Areas<span class="n">${d.areas.length}</span></a>
      <a href="#"><i></i>Never visited<span class="n">${d.neverVisited}</span></a>
    </div>
    <div class="foot"><div class="av">${esc((d.meName || "MS").slice(0, 2).toUpperCase())}</div><div><b style="font-size:12px">${esc(d.meName || "Manager")}</b><small>Signed in</small></div></div>
  </aside>
  <main class="main">
    <div class="bar">
      <div class="title">Overview<span class="sub">${esc(shortDate(d.today))} \xB7 week from ${esc(shortDate(d.weekStart))}</span></div>
      <div class="grow"></div>
      <div class="pill">This week</div>
      <label class="search"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#8F97C9" stroke-width="2"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/></svg><input id="q" placeholder="Search doctor, rep, area\u2026"><kbd>\u2318K</kbd></label>
    </div>
    <div class="grid">
      <section class="card hero">
        <div class="k">Visits today</div>
        <div class="row"><div class="big">${d.visitsToday}</div><div class="delta">${d.plannedToday} planned today</div></div>
        <div class="spark">${(() => {
    const ds = (d.trail && d.trail.length ? d.trail : d.days).slice(-7);
    const mx = Math.max(1, ...ds.map((x) => x.visits));
    return ds.map((x) => `<i class="${x.visits ? "" : "z"}" style="height:${x.visits ? Math.max(16, Math.round(x.visits / mx * 100)) : 5}%" title="${esc(x.day)} \xB7 ${x.visits}"></i>`).join("");
  })()}</div>
      </section>
      <div class="kpis">
        <div class="kpi"><div class="t"><span>Planned this week</span><div class="dot"></div></div><b>${d.plannedWeek}</b><span>${d.approvals.length} plans waiting</span></div>
        <div class="kpi"><div class="t"><span>Completion</span><div class="dot" style="background:#7FE3C0;box-shadow:0 0 10px #7FE3C0"></div></div><b>${d.completion}%</b><span>Plan vs done</span></div>
        <div class="kpi"><div class="t"><span>Late visits</span><div class="dot" style="background:#FF9BA8;box-shadow:0 0 10px #FF9BA8"></div></div><b>${d.late}</b><span>Past the plan day</span></div>
        <div class="kpi"><div class="t"><span>Doctors</span><div class="dot" style="background:#F0C87A;box-shadow:0 0 10px #F0C87A"></div></div><b>${d.doctors.toLocaleString()}</b><span>Never visited: ${d.neverVisited}</span></div>
      </div>
      <section class="card table">
        <h3>Today\u2019s visits <span class="count">${d.visitsToday}</span><span class="grow"></span><span style="color:var(--mut2);font-weight:700;font-size:11px">Live</span></h3>
        <label class="search" style="margin-bottom:8px"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#8F97C9" stroke-width="2"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/></svg><input id="q2" placeholder="Search rep, doctor, area\u2026"></label>
        <table><thead><tr><th>Rep</th><th>Doctor</th><th>Area</th><th>Time</th><th>Status</th></tr></thead>
        <tbody>${d.rows.length ? d.rows.slice(0, 9).map((r) => `<tr><td><b>${esc(r.rep)}</b></td><td>${esc(r.doctor)}</td><td>${esc(r.area)}</td><td>${esc(r.time)}</td><td>${stTag(r.status)}</td></tr>`).join("") : `<tr><td colspan="5" style="padding:18px;color:var(--mut2)">No visits recorded today yet.</td></tr>`}</tbody></table>
      </section>
      <section class="card side">
        <h3>Approvals <span class="count">${d.approvals.length}</span></h3>
        <div class="appr">
          ${d.approvals.slice(0, 3).map((p) => `<div class="ap"><div class="av">${esc((p.repName || "?").slice(0, 1))}</div><div class="who"><b>${esc(p.repName || "\u2014")} \xB7 ${esc(shortDate(p.weekStart))}</b><small>${Object.values(p.days || {}).reduce((s, x) => s + (Array.isArray(x) ? x.length : 0), 0)} visits</small></div><button class="btn">Approve</button></div>`).join("") || `<div style="color:var(--mut2);font-size:12px;padding:6px 2px">No plans waiting for approval.</div>`}
        </div>
        <h3 style="margin-top:4px">Team <span class="count">${d.reps}</span></h3>
        <label class="search"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#8F97C9" stroke-width="2"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/></svg><input id="q3" placeholder="Find a rep\u2026"></label>
        <table style="font-size:11.5px"><tbody>${d.perRep.slice(0, 5).map((r) => `<tr><td><b>${esc(r.name)}</b></td><td>${esc(r.area)}</td><td>${r.done >= r.planned && r.planned ? tag("t-ok", "On track") : r.done ? tag("t-wait", "Behind") : tag("t-plan", "No visits")}</td></tr>`).join("")}</tbody></table>
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-top:auto">
          <div style="background:rgba(12,13,35,.45);border:1px solid var(--line);border-radius:12px;padding:10px"><span style="font-size:10px;letter-spacing:.1em;text-transform:uppercase;color:var(--mut2);font-weight:800">Week visits</span><b style="display:block;font-size:20px;margin-top:2px">${weekVisits}</b></div>
          <div style="background:rgba(12,13,35,.45);border:1px solid var(--line);border-radius:12px;padding:10px"><span style="font-size:10px;letter-spacing:.1em;text-transform:uppercase;color:var(--mut2);font-weight:800">Coverage</span><b style="display:block;font-size:20px;margin-top:2px">${coverage}%</b></div>
        </div>
      </section>
      <section class="card map">
        <svg viewBox="0 0 300 132" preserveAspectRatio="none"><defs><radialGradient id="mg" cx=".5" cy=".5" r=".6"><stop offset="0" stop-color="#8A84FF" stop-opacity=".35"/><stop offset="1" stop-color="#8A84FF" stop-opacity="0"/></radialGradient></defs><rect width="300" height="132" fill="#10112B"/><g stroke="rgba(150,164,255,.14)" stroke-width="1"><path d="M0 40H300M0 88H300M60 0V132M150 0V132M240 0V132"/></g>
        ${d.areas.slice(0, 4).map((a, i) => {
    const x = 40 + i * 62, y = 96 - i % 3 * 26;
    return `<circle cx="${x}" cy="${y}" r="18" fill="url(#mg)"/><circle cx="${x}" cy="${y}" r="4" fill="#7FE3C0"/>`;
  }).join("")}
        <text x="12" y="20" fill="#8F97C9" font-size="9" font-family="Cairo">Live field map \xB7 ${esc(String(d.areas[0] ? d.areas[0][0] : ""))}</text></svg>
      </section>
      <section class="card alerts">
        <h3>Alerts <span class="count">${(d.mockToday ? 1 : 0) + (d.noPlan.length ? 1 : 0) + (d.mismatch ? 1 : 0)}</span></h3>
        ${d.mockToday ? `<div class="al"><i></i><span><b>Possible fake GPS</b> \xB7 ${d.mockToday} visit${d.mockToday > 1 ? "s" : ""} today</span></div>` : ""}
        ${d.mismatch ? `<div class="al"><i style="background:#FF9BA8;box-shadow:0 0 9px #FF9BA8"></i><span><b>Location mismatch</b> \xB7 ${d.mismatch} this week</span></div>` : ""}
        ${d.noPlan.length ? `<div class="al"><i style="background:#F0C87A;box-shadow:0 0 9px #F0C87A"></i><span><b>Plan not submitted</b> \xB7 ${d.noPlan.length} rep${d.noPlan.length > 1 ? "s" : ""}</span></div>` : ""}
        ${!d.mockToday && !d.mismatch && !d.noPlan.length ? `<div class="al"><i style="background:#7FE3C0;box-shadow:0 0 9px #7FE3C0"></i><span><b>All clear</b> \xB7 nothing flagged today</span></div>` : ""}
      </section>
    </div>
  </main>
</div>`;
  liveSearch(root2.querySelector("#q2"), ".table tbody tr");
  liveSearch(root2.querySelector("#q3"), ".side tbody tr");
}
if (!window.__ADM_TEST) bootAdmin(render2);
export {
  admState,
  render2 as render
};
