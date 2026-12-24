export async function nextManagerCode() {
  // v2.97: نفس القاعدة للمديرين — أصغر رقم فاضي في سجلات Field Force → Managers الحالية
  const used = new Set((ff.managers || []).map((m) => String(m.code || "").toUpperCase().match(/^M-(\d+)$/)).filter(Boolean).map((m) => parseInt(m[1], 10)));
  let n = 1; while (used.has(n)) n += 1;
  return "M-" + String(n).padStart(4, "0");
}
import { app, auth, db, firebaseConfig } from "./shared-firebase-config.js?v=6.211";
import { MANAGER_DIRECTORY, currentManagerProfiles, directoryRecord, readManagerDirectory } from "./shared-manager-roster.js?v=6.211";
import { loadBranding, writeBranding } from "./shared-branding.js?v=6.211";
import {
  collection, doc, getDoc, getDocFromServer, getDocs, getDocsFromServer, setDoc, updateDoc, deleteDoc, query, where, onSnapshot, writeBatch, runTransaction, serverTimestamp, deleteField, Timestamp,
  signInWithEmailAndPassword, signOut, onAuthStateChanged, createUserWithEmailAndPassword, getAuth, initializeApp, deleteApp
} from "./shared-fb.js?v=6.211";
import { drName, stripDr, drDays, normCode, repEmail, loginSuffix, doctorId, dayKeyOf, addDays, chunk, planItems, S, validDayKey, serverDayKey, employeeFor, sweepPlan, serverIso, refDistanceM, locStatusOf } from "./shared-utils.js?v=6.211";
// v2.76: الدخول بالكود العادي — خريطة الكود → بريد الحساب في settings/branding
import { emailsForCode, writeLoginMapping, replaceLoginMap, readLoginMap, removeLoginMapping } from "./shared-login-map.js?v=6.211";
import { PIN_LENGTH, MATCH_RADIUS_M } from "./shared-constants.js?v=6.211";
// v2.74: الباسورد الافتراضي البسيط (أول 3 حروف من الاسم + 5 أرقام) وتغييره إجباري أول دخول
import { PASSWORD_MIN, defaultPassword, passwordProblem, isDefaultPassword, changeOwnPassword } from "./shared-password.js?v=6.211";
import { guardAction } from "./shared-updater.js?v=6.211";
import { ff, startFF, onFF } from "./shared-ff.js?v=6.211";
// v2.78: حذف/إيقاف حساب الدخول نفسه في Firebase Authentication (REST، من غير ما المدير يتطرد)
import { setSessionPw } from "./shared-logins.js?v=6.211";
import { primeDeletionService } from "./shared-auth-admin.js?v=6.211";
import { deleteAuthAccount, disableAuthAccount } from "./shared-auth-admin.js?v=6.211";
import { can as canPerm, areaOk as areaOkPerm, areaList as areaListPerm, canAct as canActPerm, mergePerms } from "./shared-perms.js?v=6.211";

export const state = { uid: null, me: null, perms: null, ownPerms: null, rolePerms: null, live: { reps: false }, branding: { name: 'PharmaTrack', logo: '' }, reps: new Map(), doctors: new Map(), plans: new Map(), visits: [], products: new Map(), managers: [], managerDirectoryReady: false, ready: {}, cacheFrom: null, unsubs: [], errors: {} };

// توحيد الوثائق القديمة/الناقصة حتى لا يكسر حقل مفقود العرض
const normRep = (id, x) => ({ id, ...x, name: S(x.name), code: S(x.code).toUpperCase(), area: S(x.area), phone: S(x.phone), email: S(x.email), status: S(x.status), allowBrowserVisits: x.allowBrowserVisits === true });
const normDoc = (id, x) => ({ id, ...x, name: drName(S(x.name)), area: S(x.area), specialty: S(x.specialty), phone: S(x.phone), address: S(x.address), repId: S(x.repId) });
const normPlan = (id, x) => ({ id, ...x, repId: S(x.repId), repName: S(x.repName), weekStart: validDayKey(x.weekStart) ? x.weekStart : "", status: S(x.status), days: drDays(x.days) });
// v3.2: المسافة والحالة بتتحسب من النقطة المرجعية للعيادة + الإحداثيات، مش من حقول كتبها العميل.
const applyRef = (v) => {
  const ref = (state.doctors.get(v.doctorId) || {}).refLocation || null;
  v.refDistance = refDistanceM(v, ref);
  v.locationStatus = locStatusOf(v, ref, MATCH_RADIUS_M);
  return v;
};
// v3.2: وقت الزيارة اللي بيتعرض = وقت السيرفر، واليوم كمان من وقت السيرفر.
const normVisit = (id, x) => applyRef({ id, ...x, repId: S(x.repId), repName: S(x.repName), doctorName: drName(S(x.doctorName)), doctorId: S(x.doctorId), area: S(x.area), dayKey: serverDayKey(x) || S(x.dayKey), deviceTime: serverIso(x) || S(x.deviceTime), planDate: S(x.planDate), locationStatus: S(x.locationStatus), kind: S(x.kind), notes: S(x.notes), visitType: S(x.visitType) || "single", withManager: S(x.withManager) });
const subs = new Set();
export function subscribe(fn) { subs.add(fn); return () => subs.delete(fn); }
// كتابة سريعة: الواجهة تتحدّث فورًا من الذاكرة المحلية، والأخطاء الحقيقية (صلاحيات) ما زالت تظهر
// كل كتابة بتستنى السيرفر فعليًا: مفيش "queued" ولا نجاح وهمي — أي فشل بيطلع للمستخدم
const fast = (p) => p;
const notify = () => { qCache.clear(); subs.forEach(f => f()); };

export function errText(e) {
  const c = e.code || "";
  if (c.includes("invalid-credential") || c.includes("wrong-password") || c.includes("user-not-found") || c.includes("invalid-email")) return "Incorrect email or password";
  if (c.includes("too-many-requests")) return "Too many attempts. Wait a bit";
  if (c.includes("email-already-in-use")) return "This code is already used by a sign-in account";
  if (c.includes("permission-denied")) return "No permission (check Firestore rules are published and the manager profile in profiles)";
  if (c.includes("network")) return "No internet connection";
  return e.message || "Unexpected error";
}

/* ---------- الصلاحيات ---------- */
export const can = (g, k) => canPerm(state.perms, g, k);
// فحص حركة على شاشة: canAct("doctors","add")
export const canAct = (page, a) => canActPerm(state.perms, page, a);
// حماية الحركات: بترجع true لو الحركة مقفولة (وبتطلع رسالة للمستخدم)، وfalse لو مسموحة.
export function denyAct(page, act) {
  if (canAct(page, act)) return false;
  try { window.dispatchEvent(new CustomEvent("pt-denied", { detail: { page: String(page), act: String(act) } })); } catch (e) {}
  return true;
}
export const actBlocked = (page, act) => denyAct(page, act);
export const areaAllowed = (a) => areaOkPerm(state.perms, a);
export const areasAllowed = () => areaListPerm(state.perms);

/* ---------- الدخول ---------- */
// الدخول: الأدمن بالبريد، وأي حد تاني بكوده (المدير بكود المدير، والمندوب من تطبيق المندوب)
// v2.74: بنحتفظ بالباسورد اللي المستخدم كتبه عشان نعرف إذا كان لسه على الافتراضي (تغيير إجباري أول دخول)
let typedPw = "";
export const clearTypedPassword = () => { typedPw = ""; };
// v2.76: المدير/المشرف بيكتب كوده العادي (M-0001) والباسورد. الكود بيتحوّل للبريد الحقيقي
// (من خريطة الدخول العامة، وبعدها البريد العادي، وبعدها اللواحق القديمة) قبل تسجيل الدخول.
// الأدمن لسه بيدخل ببريده زي ما هو.
export const login = async (idOrEmail, pass) => {
  const v = String(idOrEmail || "").trim();
  typedPw = String(pass == null ? "" : pass);
  if (!v) throw new Error("Enter your code");
  if (v.includes("@")) return signInWithEmailAndPassword(auth, v, pass);
  const emails = await emailsForCode(v).catch(() => [repEmail(v)]);
  let last = null;
  for (const em of emails) {
    try { return await signInWithEmailAndPassword(auth, em, pass); }
    catch (e) {
      const c = String((e && e.code) || "");
      if (/invalid-credential|user-not-found|wrong-password|invalid-email/.test(c)) { last = e; continue; }
      throw e;
    }
  }
  const err = new Error("Incorrect code or password");
  err.code = "auth/wrong-code";
  throw err;
};
// هل الحساب الحالي لسه داخل بالباسورد الافتراضي؟ (باسورد السجل معروف للمستخدم نفسه من profiles)
// علامة على الجهاز كمان: لو المستخدم عمل ريفريش قبل ما يغيّره، الشاشة تفضل تطلب التغيير.
const DUE_KEY = (uid) => "pt-pw-due-" + uid;
const dueMark = (uid, on) => { try { on ? localStorage.setItem(DUE_KEY(uid), "1") : localStorage.removeItem(DUE_KEY(uid)); } catch (e) {} };
// v2.93: التغيير الإجباري اتشال — الدخول بالباسورد الافتراضي بيفتح الداشبورد على طول.
// الباسورد بيتغيّر من Settings → My password وقت ما يحب.
export function needsOwnPasswordChange() { return false; }
// بعد ما الباسورد يتغيّر: بنمسح علامة الافتراضي من السجل. لو القواعد منعت الكتابة، العلامة المحلية
// على الجهاز هي اللي بتمنع الطلب تاني، والسجل بيتقرأ بالباسورد الحقيقي مش بالعلامة.
export async function markOwnPasswordChanged(newPw = "") {
  const uid = state.uid;
  const pw = String(newPw == null ? "" : newPw);
  if (state.me) state.me = { ...state.me, pwDefault: false };
  if (uid) dueMark(uid, false);
  if (!uid) return false;
  try {
    // v2.80: الباسورد الجديد بيتكتب على السجل عشان تصدير الحسابات يوري أحدث باسورد دايمًا
    await updateDoc(doc(db, "profiles", uid), { pwDefault: false, pwChangedAt: serverTimestamp(), pwChangedBy: "owner" });
    return { ok: true, error: null };
  } catch (e) {
    // v2.92: العلامة المحلية بتمنع القفل، والخطأ بيترجع عشان الشاشة تقوله بدل ما يختفي
    try { localStorage.setItem("pt-pw-ok-" + uid, "1"); } catch (err) { /* مش مشكلة */ }
    return { ok: false, error: e };
  }
}
export { changeOwnPassword, passwordProblem };
export function logout() { stop(); typedPw = ""; return signOut(auth).then((r) => { import("./shared-cache.js").then((m) => m.wipeCache()).catch(() => {}); return r; }); }
// رسالة توضيحية تظهر مرة واحدة على شاشة الدخول (جلسة قديمة/دور غير مناسب) بدل خطأ أحمر
let pendingNotice = "";
export const peekNotice = () => pendingNotice;
export const clearNotice = () => { pendingNotice = ""; };
export function watchAuth(onUser, onNone, onError) {
  return onAuthStateChanged(auth, async u => {
    if (!u) { stop(); return onNone(); }
    try {
      const p = await getDoc(doc(db, "profiles", u.uid));
      const role = p.exists() ? String(p.data().role ?? "").trim().toLowerCase() : "";
      // v2.74: حساب موقوف من الإدارة ما بيدخلش خالص (الحالة مكتوبة على profile)
      if (p.exists() && p.data().loginBlocked === true) {
        pendingNotice = "This account was stopped by the administration. Contact the general manager to activate it again.";
        await signOut(auth); stop();
        return onNone();
      }
      if (!p.exists() || (role !== "manager" && role !== "supervisor")) {
        // جلسة قديمة على نفس الجهاز (غالبًا من تطبيق المندوب): نخرج منها بهدوء ونرجّع شاشة الدخول
        // برسالة توضيحية، مش خطأ أحمر قبل ما المستخدم يكتب أي حاجة.
        const isRep = p.exists() && role === "rep";
        pendingNotice = isRep
          ? "A rep account is signed in on this device, and the dashboard opens with a manager account. Sign in with the manager code and password."
          : p.exists()
            ? `This account has role "${p.data().role ?? "empty"}" — dashboard sign-in needs a manager account.`
            : "This account is not linked to a manager account. Sign in with the manager code and password.";
        await signOut(auth); stop();
        return onNone();
      }
      pendingNotice = "";
      // v2.74: علامة الباسورد الافتراضي محفوظة على سجل المدير (profiles) — هو بس اللي يقدر يقراها
      state.uid = u.uid;
      state.me = {
        email: u.email, code: S(p.data().code), name: p.data().name || (role === "supervisor" ? "Supervisor" : "Manager"), role,
        pwDefault: p.data().pwDefault === true
      };
      // دخل بالباسورد الافتراضي؟ بنسجّل علامة على الجهاز عشان الريفريش ما يهرّبش من شاشة التغيير
      if (state.me.pwDefault) dueMark(u.uid, true);
      start(); onUser(state.me);

    } catch (e) { stop(); onError(e); }
  });
}

/* ---------- v2.76: خريطة الدخول العامة ---------- */
let syncOnce = false;      // خريطة الدخول بتتصلّح مرة واحدة في الجلسة بعد وصول سجلات المناديب
// الكود العادي (M-0001 / R-0001) → البريد الحقيقي للحساب في Firebase. بتتكتب على settings/branding
// بتتصلّح من الداشبورد عند فتحه، فسجلات 2.73–2.75 (اللي بريدها عليه لاحقة) تدخل بالكود العادي.
export async function syncLoginMap() {
  if (String((state.me && state.me.role) || "") !== "manager") return { skipped: true };
  const want = {};
  const add = (code, email) => {
    const k = normCode(code), em = String(email || "").trim().toLowerCase();
    if (k && em && em.indexOf("@") > 0 && em !== repEmail(k)) want[k] = em;
  };
  for (const r of state.reps.values()) add(r.code, r.loginEmail);
  const mgrs = await getDocsFromServer(collection(db, "managers")).catch(() => null);
  if (mgrs) mgrs.docs.forEach((d) => { const m = d.data() || {}; add(m.code, m.loginEmail); });
  const cur = await readLoginMap(true).catch(() => ({}));
  const sig = (o) => Object.keys(o).sort().map((k) => k + "=" + o[k]).join("|");
  if (sig(cur) === sig(want)) return { changed: false, count: Object.keys(want).length };
  await replaceLoginMap(want);
  log("sync_login_map", { count: Object.keys(want).length });
  return { changed: true, count: Object.keys(want).length };
}

/* ---------- الاستماع للبيانات ---------- */
function start() {
  stop();
  const today = dayKeyOf(); state.cacheFrom = addDays(today, -62);
  const mark = k => { state.ready[k] = true; delete state.errors[k]; notify(); };
  const err = k => e => { console.error(k, e); state.errors[k] = e.code || e.message || "error"; state.ready[k] = true; notify(); };
  const opt = { includeMetadataChanges: false };
  const sup = state.me?.role === "supervisor", myUid = state.uid;
  state.unsubs.push(onSnapshot(sup ? query(collection(db, "users"), where("managerId", "==", myUid)) : collection(db, "users"), s => { state.reps = new Map(s.docs.map(d => [d.id, normRep(d.id, d.data())])); mark("reps");
    if (!s.metadata.fromCache) state.live.reps = true;
    // v2.76: أول ما سجلات المناديب توصل، بنصلّح خريطة الدخول مرة واحدة في الجلسة
    if (!syncOnce && state.me?.role === "manager") { syncOnce = true; syncLoginMap().catch(() => {}); }
  }, err("users")));
  // v2.79: التنظيف التلقائي بيتشغل كمان لما سجلات الموظفين توصل من السيرفر
  startFF();
  setTimeout(() => { autoSweep().catch(() => {}); primeDeletionService(); }, 2000);
  state.unsubs.push(onSnapshot(sup ? query(collection(db, "doctors"), where("managerId", "==", myUid)) : collection(db, "doctors"), s => {
    state.doctors = new Map(s.docs.map(d => [d.id, normDoc(d.id, d.data())]));
    state.visits.forEach(applyRef);   // النقطة المرجعية وصلت متأخرة: نعيد حساب المسافة
    mark("doctors");
  }, err("doctors")));
  state.unsubs.push(onSnapshot(sup ? query(collection(db, "plans"), where("managerId", "==", myUid)) : query(collection(db, "plans"), where("weekStart", ">=", addDays(today, -70))), s => { state.plans = new Map(s.docs.map(d => [d.id, normPlan(d.id, d.data())])); mark("plans"); }, err("plans")));
  // products: مش محتاج live — بيتقرا مرة واحدة، وبيتحدث محليًا مع الحفظ، وبيتعاد تحميله بعد أي تعديل
  const loadProducts = () => getDocs(collection(db, "products"))
    .then((s) => { state.products = new Map(s.docs.map((d) => [d.id, { id: d.id, ...d.data() }])); mark("products"); notify(); })
    .catch(err("products"));
  loadProducts();
  state.unsubs.push(() => {});
  state.unsubs.push(onSnapshot(collection(db, MANAGER_DIRECTORY), { includeMetadataChanges: true }, s => {
    const directory = readManagerDirectory(s);
    state.managers = directory || []; state.managerDirectoryReady = directory !== null; notify();
  }, () => { state.managers = []; state.managerDirectoryReady = false; notify(); }));
  // profiles: مش محتاج live — بيتقرا مرة واحدة بعد الدخول لمطابقة دليل المديرين، وبيتعاد عند الحاجة من شاشة الحسابات
  if (!sup) setTimeout(() => { reconcileManagerDirectory().catch((e) => console.warn("manager directory", e)); }, 4000);
  // الصلاحيات على مستويين: صلاحيات الدور (perms/role-manager · perms/role-rep) ثم استثناءات المستخدم فوقها
  const myRole = state.me?.role === "rep" ? "rep" : "manager";
  state.unsubs.push(onSnapshot(doc(db, "perms", "role-" + myRole), s => {
    state.rolePerms = s.exists() ? s.data() : null;
    state.perms = mergePerms(state.rolePerms, state.ownPerms);
    try { window.dispatchEvent(new CustomEvent("pt-perms")); } catch (e) {}
    notify();
  }, e => { console.warn("role perms", e); state.rolePerms = null; state.perms = mergePerms(null, state.ownPerms); }));
  // صلاحيات المستخدم الحالي: تتحدث لحظيًا من غير إعادة تسجيل دخول
  state.unsubs.push(onSnapshot(doc(db, "perms", myUid), s => {
    state.ownPerms = s.exists() ? s.data() : null;
    state.perms = mergePerms(state.rolePerms, state.ownPerms);
    try { window.dispatchEvent(new CustomEvent("pt-perms")); } catch (e) {}
    notify();
  }, e => { console.warn("perms", e); state.ownPerms = null; state.perms = mergePerms(state.rolePerms, null); }));
  state.unsubs.push(onSnapshot(sup ? query(collection(db, "visits"), where("managerId", "==", myUid)) : query(collection(db, "visits"), where("serverTime", ">=", Timestamp.fromDate(new Date(state.cacheFrom + "T00:00:00")))), s => {
    state.visits = s.docs.map(d => normVisit(d.id, d.data())).sort((a, b) => (b.deviceTime || "").localeCompare(a.deviceTime || "")); mark("visits");
  }, err("visits")));
}
function stop() { state.unsubs.forEach(u => u()); state.unsubs = []; state.perms = null; state.ownPerms = null; state.rolePerms = null; state.ready = {}; state.errors = {}; state.reps = new Map(); state.doctors = new Map(); state.plans = new Map(); state.visits = []; state.products = new Map(); state.managers = []; state.managerDirectoryReady = false; syncOnce = false; }

// زيارات فترة أقدم من الكاش
export async function visitsRange(from, to) {
  if (state.me?.role === "supervisor") return state.visits.filter(v => v.dayKey >= from && v.dayKey <= to);
  if (from >= state.cacheFrom) return state.visits.filter(v => v.dayKey >= from && v.dayKey <= to);
  const key = "v|" + from + "|" + to;
  const hit = qCache.get(key);
  if (hit) return hit.v;
  const s = await getDocs(query(collection(db, "visits"),
    where("serverTime", ">=", Timestamp.fromDate(new Date(from + "T00:00:00"))),
    where("serverTime", "<=", Timestamp.fromDate(new Date(to + "T23:59:59.999")))));
  const out = s.docs.map(d => normVisit(d.id, d.data())).sort((a, b) => (b.deviceTime || "").localeCompare(a.deviceTime || ""));
  qCache.set(key, { t: Date.now(), v: out });
  return out;
}
export async function plansRange(from, to) {
  if (state.me?.role === "supervisor") { const lo = addDays(from, -6); return new Map([...state.plans.entries()].filter(([, p]) => p.weekStart >= lo && p.weekStart <= to)); }
  const s = await getDocs(query(collection(db, "plans"), where("weekStart", ">=", addDays(from, -6)), where("weekStart", "<=", to)));
  return new Map(s.docs.map(d => [d.id, normPlan(d.id, d.data())]));
}

// سجل العمليات متوقف: لا يُخزَّن شيء في Firestore حتى لا يستهلك مساحة
export function log(action, details = {}) {}

/* ---------- حسابات المناديب (بدون تسجيل خروج المدير) ---------- */
// رسائل أخطاء Firebase Auth اللي بتظهر للمدير بدل الكود الإنجليزي الغامض
export function authErrText(e) {
  const c = String((e && (e.code || e.message)) || "");
  if (c.includes("email-already-in-use")) return "This code already has a login account.";
  if (c.includes("unauthorized-domain")) return "This site address is not allowed to create logins in Firebase (Authorized domains).";
  if (c.includes("operation-not-allowed")) return "Email/Password sign-in is turned off in Firebase Authentication.";
  if (c.includes("invalid-api-key") || c.includes("api-key-not-valid")) return "The Firebase API key in the app config is wrong.";
  if (c.includes("weak-password")) return "The password is too weak for Firebase.";
  if (c.includes("invalid-email")) return "The generated login email is not valid.";
  if (c.includes("too-many-requests") || c.includes("TOO_MANY_ATTEMPTS")) return "Too many attempts. Wait a minute and try again.";
  if (c.includes("network")) return "No connection to Firebase. Check the internet and try again.";
  return (e && (e.code || e.message)) || "Unknown error";
}
// إنشاء حساب الدخول من Firebase REST مباشرة:
//  • نفس مشروع التطبيق ونفس مفتاح الـAPI
//  • من غير أي SDK على الجهاز، فجلسة المدير اللي فاتح بيها الداشبورد ما تتغيّرش ولا تتحوّل لحساب المندوب
async function restAuth(path, body) {
  const r = await fetch("https://identitytoolkit.googleapis.com/v1/accounts:" + path + "?key=" + encodeURIComponent(firebaseConfig.apiKey), {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify(Object.assign({ returnSecureToken: true }, body))
  });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) {
    const m = (j && j.error && j.error.message) || ("HTTP " + r.status);
    const e = new Error(m);
    // توحيد أسماء الأخطاء مع أسماء الـSDK عشان بقية الكود يفهمها
    e.code = m === "EMAIL_EXISTS" ? "auth/email-already-in-use"
      : m === "WEAK_PASSWORD : Password should be at least 6 characters" ? "auth/weak-password"
      : m === "INVALID_EMAIL" ? "auth/invalid-email"
      : m === "OPERATION_NOT_ALLOWED" ? "auth/operation-not-allowed"
      : m === "TOO_MANY_ATTEMPTS_TRY_LATER" ? "auth/too-many-requests"
      : "auth/" + String(m).toLowerCase().replace(/[^a-z0-9]+/g, "-");
    throw e;
  }
  return j;
}
async function createAuthUser(email, pin, meta = {}) {
  const j = await restAuth("signUp", { email, password: pin });
  // نتأكد إن الحساب بيدخل فعلاً بنفس البيانات قبل ما نقول إنه جاهز (نفس الطريقة، برضه من غير جلسة)
  try { await restAuth("signInWithPassword", { email, password: pin }); }
  catch (v) { throw new Error("Login was created but cannot sign in: " + authErrText(v)); }
  // v2.80: السجل ده بيحتفظ بمعرّفات مش أسرار: uid + البريد الداخلي + الكود + الدور.
  // مفيش أي باسورد ولا توكن ولا حاجة تصلح كبيانات دخول (التوكن القديم اتشال من هنا).
  // v3.2: مفيش أي باسورد بيتخزن. السجل ده فيه معرّفات وحالة بس.
  try { await setDoc(doc(db, "accounts", j.localId), { email, code: String((meta && meta.code) || "").toUpperCase(), role: String((meta && meta.role) || "rep"), pwState: "default", createdAt: serverTimestamp() }); } catch (e) {}
  return j.localId;
}

// حذف حساب الدخول نفسه — v4.1: بالـuid بس، من غير أي باسورد مخزّن ولا مكتوب.
// الخدمة (Worker) هي اللي بتحذف الحساب بمفتاحها هي، والتطبيق مش بيعرف أي باسورد.
async function removeAuthLogin({ uid, email }) {
  if (!uid) return "none";
  let st = await deleteAuthAccount(uid).catch(() => "failed");
  if (st === "no-access" || st === "not-configured") st = await disableAuthAccount(uid).catch(() => st);
  if (st === "deleted" || st === "disabled") await deleteDoc(doc(db, "accounts", uid)).catch(() => {});
  else if (uid) { try { await setDoc(doc(db, "accounts", uid), { email: S(email), pendingRemoval: true }, { merge: true }); } catch (e) {} }
  return st;
}
// v2.74: الحد الأدنى بقى 6 حروف زي Firebase (الباسورد الافتراضي أول 3 حروف من الاسم + 5 أرقام)
const pwOk = p => String(p == null ? "" : p).length >= PASSWORD_MIN;

// v2.78: إنشاء حساب دخول — لو البريد محجوز بحساب قديم بنفس الباسورد، بنشيل القديم ونستخدم البريد،
// بدل ما نولّد عنوان جديد بلاحقة كل مرة (ده كان بيكبّر حسابات Firebase من غير أي داعي).
async function createAuthUserReclaiming(email, pw, meta = {}) {
  // v4.1: مفيش استرجاع لعنوان محجوز بحذف حساب قديم — الحذف محتاج باسورد قديم ومفيش باسوردات مخزنة.
  // لو العنوان محجوز، createCodeLogin بيجرب اللاحقة الداخلية زي ما هو.
  return await createAuthUser(email, pw, meta);
}
// v2.76: إنشاء حساب دخول بكود السجل العادي. البريد العادي (r-0001@pharmatrack.local) هو الأساس،
// واللاحقة الداخلية بديل لما يكون العنوان محجوز بحساب قديم. اللي بتشوفه الواجهة: الكود العادي بس.
export async function createCodeLogin(code, pw, role = "rep") { if (denyAct("reps", "add")) return;
  const base = normCode(code);
  const plain = repEmail(base);
  const meta = { code: String(code || "").toUpperCase(), role };
  const tries = [plain];
  for (let i = 0; i < 4; i++) tries.push(repEmail(base + "-" + loginSuffix(4)));
  for (const em of tries) {
    try { return { uid: await createAuthUserReclaiming(em, pw, meta), email: em }; }
    catch (e) { if (!String(e.code || "").includes("email-already-in-use")) throw e; }
  }
  return null;
}

export async function createRep(f) { if (denyAct("reps", "add")) return;
  const code = normCode(f.code), name = f.name.trim();
  if (!name || !code) throw new Error("Name and code are required");
  const pw = String(f.pin == null ? "" : f.pin);
  if (!pwOk(pw)) throw new Error(`The initial password must be at least ${PASSWORD_MIN} characters`);
  // الكود مستخدم فقط لو فيه مندوب حالي بنفس الكود (فهرس قديم متبقي من مندوب محذوف لا يمنع)
  if ([...state.reps.values()].some(r => normCode(r.code) === code)) throw new Error("Rep code is already used");
  // v2.76: الحساب بيتعمل ببريد الكود العادي (r-0001@pharmatrack.local)، واللاحقة الداخلية
  // بتتستخدم بس لو العنوان ده محجوز بحساب قديم. مفيش لاحقة بتظهر في أي شاشة.
  const made = await createCodeLogin(code, pw);
  if (!made) throw new Error("Could not create a login for this code. Try again.");
  const { uid, email } = made;
  const b = writeBatch(db);
  // v2.74: الباسورد الافتراضي بيتحفظ على السجل مع علامة إنه لسه افتراضي — التطبيق بيطلب تغييره أول دخول
  b.set(doc(db, "users", uid), { name, code, loginEmail: email, phone: f.phone.trim(), area: f.area.trim(), email: (f.email || "").trim(), title: (f.title || "").trim(), status: "active", authUid: uid, pwDefault: true, createdAt: serverTimestamp() });
  b.set(doc(db, "profiles", uid), { role: "rep", repId: uid });
  await b.commit(); log("create_rep", { repId: uid, code });
  // الخريطة بتتربط بعد ما السجل يتسجل — لو فشلت الداشبورد بيصلّحها لوحده عند فتحه
  await writeLoginMapping(code, email).catch(() => "");
  setSessionPw(uid, pw);   // v4.4: الباسورد اللي اتولد دلوقتي بيتعرض مرة واحدة وبيطلع في التصدير
  return { uid, code: code.toUpperCase(), email, password: pw };
}
export async function updateRep(id, f) { if (denyAct("reps", "edit")) return;
  await updateDoc(doc(db, "users", id), { name: f.name.trim(), phone: f.phone.trim(), area: f.area.trim(), email: (f.email || "").trim(), title: (f.title || "").trim() });
  log("update_rep", { repId: id });
}
export async function setRepStatus(id, status) { if (denyAct("reps", "edit")) return; await updateDoc(doc(db, "users", id), { status }); log("rep_status", { repId: id, status }); }
// v4.3: بعد ما المدير العام يدّي باسورد مؤقت، بنعلّم السجل إنه مؤقت — التطبيق بيطلب تغييره أول دخول.
// العلامة دي بوليان بس، مفيش أي باسورد في المستند.
export async function markTempPassword(uid) { if (denyAct("reps", "edit")) return;
  const id = String(uid || "");
  if (!id) return false;
  let ok = false;
  try { await updateDoc(doc(db, "users", id), { pwDefault: true, pwSetAt: serverTimestamp() }); ok = true; } catch (e) {}
  try { await updateDoc(doc(db, "profiles", id), { pwDefault: true, pwChangedAt: deleteField(), pwChangedBy: deleteField() }); ok = true; } catch (e) {}
  log("temp_password", { uid: id });
  return ok;
}
// v3.3: استثناء الآيفون — المدير العام بس. الزيارة من المتصفح بتتحفظ «مصدر غير متحقق» وتدخل المراجعة.
export async function setBrowserVisits(id, on) { if (denyAct("reps", "edit")) return;
  if (String((state.me && state.me.role) || "") !== "manager") throw new Error("Only the general manager can change this");
  await updateDoc(doc(db, "users", id), { allowBrowserVisits: !!on });
  log("browser_visits", { repId: id, on: !!on });
}
// إعادة تعيين PIN: حساب دخول جديد لنفس المندوب، ويُلغى الحساب القديم
// v2.76: الحساب الجديد بياخد البريد العادي للكود لو فاضي (وبيرقّي حساب قديم عليه لاحقة)،
// والكود اللي المندوب بيكتبه في التطبيق هو كود السجل العادي.
export async function resetPin(rep, pin) { if (denyAct("reps", "edit")) return;
  const pw = String(pin == null ? "" : pin);
  if (!pwOk(pw)) throw new Error(`The new password must be at least ${PASSWORD_MIN} characters`);
  const code = normCode(rep.code);
  const made = await createCodeLogin(code, pw);
  if (!made) throw new Error("Could not create a new login for this code. Try again later.");
  const { uid, email } = made;
  const b = writeBatch(db);
  b.set(doc(db, "profiles", uid), { role: "rep", repId: rep.id });
  if (rep.authUid && rep.authUid !== uid) b.delete(doc(db, "profiles", rep.authUid));
  b.set(doc(db, "loginIndex", code), { email, repId: rep.id, uid, legacy: true });
  // v2.74: الباسورد اللي المدير حدده بيتحفظ كافتراضي — المندوب يغيّره أول دخول
  // v2.76: بنمسح كود الدخول القديم (اللي عليه لاحقة) من السجل عشان ما يفضلش أي أثر ليها
  b.update(doc(db, "users", rep.id), { authUid: uid, loginEmail: email, loginCode: deleteField(), pwDefault: true, pinResetAt: serverTimestamp() });
  await b.commit(); log("reset_pin", { repId: rep.id });
  await writeLoginMapping(code, email).catch(() => "");
  // v2.84: الحساب القديم بيتشال فعلاً من Firebase Authentication (بالباسورد المؤقت من accounts).
  // لو الباسورد مش معروف، الحساب بيتسجّل pendingRemoval في accounts ويظهر في شاشة الحسابات.
  const oldUid = String(rep.authUid || ""), oldEmail = S(rep.loginEmail) || repEmail(code);
  if (oldUid && oldUid !== uid) await removeAuthLogin({ uid: oldUid, email: oldEmail }).catch(() => "failed");
  setSessionPw(uid, pw);
  return { uid, email, password: pw };
}

/* ---------- v2.26: تجهيز حسابات الدخول من سجلات الموظفين (employees) ---------- */
// نفس الأسلوب اللي بيستخدمه resetPin/createRep: حساب الدخول بيتعمل من Firebase REST
// فجلسة المدير اللي فاتح الداشبورد ما تتغيّرش، وبعدها بنكتب profiles + users + loginIndex.
// v2.70 (أمني): مفيش PIN افتراضي في الكود. كل حساب جديد بياخد PIN عشوائي يظهر للمدير مرة واحدة.
export const randomPin = () => String(Math.floor(10000000 + Math.random() * 90000000));
export const randomPassword = (n = 10) => {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789";
  const a = new Uint32Array(n);
  try { (globalThis.crypto || {}).getRandomValues ? globalThis.crypto.getRandomValues(a) : a.forEach((_, i) => { a[i] = Math.floor(Math.random() * 1e9); }); }
  catch (e) { a.forEach((_, i) => { a[i] = Math.floor(Math.random() * 1e9); }); }
  let out = ""; for (let i = 0; i < n; i++) out += chars[a[i] % chars.length];
  return out;
};
const normName = (v) => String(v == null ? "" : v).trim().toLowerCase();
const readAll = async (c) => (await getDocs(collection(db, c))).docs.map((d) => ({ id: d.id, ...d.data() }));

// هل الكود ده له حساب شغّال؟ (users doc + profile بيرجّع لنفس السجل)
export function loginStateOf(code, users, profiles) {
  const c = normCode(code);
  const u = (users || []).find((x) => normCode(x.code) === c) || null;
  if (!u) return { user: null, working: false, why: "no user record" };
  const uid = String(u.authUid || "");
  const prof = uid ? (profiles || []).find((p) => p.id === uid) : null;
  const role = prof ? String(prof.role || "").trim().toLowerCase() : "";
  const rid = prof ? String(prof.repId || "") : "";
  const working = !!(uid && role === "rep" && (rid === u.id || rid === uid));
  return { user: u, working, why: working ? "ok" : uid ? "no role profile" : "no auth account" };
}

// تجهيز حساب كود واحد. لو فيه users doc قديم بنستخدمه (مش بنعمل سجل تاني) وبنسجّل عليه الحساب الجديد.
export async function prepareRepLogin(o) { if (denyAct("reps", "edit")) return;
  const code = normCode(o && o.code);
  if (!code) throw new Error("This employee record has no rep code.");
  const pin = String((o && o.pin) || defaultPassword(o && o.name));
  if (!pwOk(pin)) throw new Error(`The initial password must be at least ${PASSWORD_MIN} characters.`);
  const users = (o && o.users) || (await readAll("users"));
  const profiles = (o && o.profiles) || (await readAll("profiles"));
  const st = loginStateOf(code, users, profiles);
  if (st.working) return { status: "skipped", code, repId: st.user.id, uid: String(st.user.authUid || ""), email: "" };

  let email = "", uid = "";
  // v2.76: البريد العادي للكود الأول، واللاحقة الداخلية بس لو العنوان محجوز
  const made = await createCodeLogin(code, pin);
  if (!made) throw new Error("Every login address for this code is already taken. Use another code or delete the old account in Firebase.");
  uid = made.uid; email = made.email;
  await writeLoginMapping(code, email).catch(() => "");

  const old = st.user;
  const repId = old ? old.id : uid;
  const empName = String((o && o.name) || "").trim();
  const empArea = String((o && o.area) || "").trim();
  const b = writeBatch(db);
  b.set(doc(db, "profiles", uid), { role: "rep", repId });
  if (old && old.authUid && old.authUid !== uid) b.delete(doc(db, "profiles", old.authUid));
  const base = {
    code: code.toUpperCase(), status: "active", authUid: uid,
    // v2.74: الباسورد اللي الحساب اتعمل بيه + علامة إنه لسه افتراضي (التطبيق يطلبه يتغير أول دخول)
    pwDefault: true,
    ...(o && o.employeeId ? { employeeId: String(o.employeeId) } : {}),
    ...(o && o.managerId ? { managerId: String(o.managerId) } : {}),
    updatedAt: serverTimestamp()
  };
  if (old) {
    // سجل موجود: بنحافظ على الاسم والمنطقة اللي فيه، وبنكمّل الناقص من سجل الموظف
    // v2.76: بنمسح كود الدخول القديم اللي عليه لاحقة — الواجهة بقت بالكود العادي
    base.loginCode = deleteField();
    if (!String(old.name || "").trim() && empName) base.name = empName;
    if (!String(old.area || "").trim() && empArea) base.area = empArea;
    b.set(doc(db, "users", old.id), base, { merge: true });
  } else {
    b.set(doc(db, "users", uid), { ...base, name: empName || code.toUpperCase(), area: empArea, createdAt: serverTimestamp() });
  }
  b.set(doc(db, "loginIndex", code), { email, repId, uid });
  await b.commit();
  log("prepare_login", { repId, code });
  return { status: "prepared", code, uid, email, repId, pin };
}

// تجهيز كل الحسابات مرة واحدة: كل موظف عنده كود ومفيش له حساب شغّال.
// فشل واحد ما بيوقفش الباقي، وفي الآخر ملخّص: اتعمل / اتخطّى / فشل (بالكود والسبب).
export async function prepareAllLogins(o = {}) { if (denyAct("reps", "edit")) return;
  const fixedPin = o.pin ? String(o.pin) : "";
  if (fixedPin && !pwOk(fixedPin)) throw new Error(`The password must be at least ${PASSWORD_MIN} characters.`);
  const [users, profiles, emps] = await Promise.all([readAll("users"), readAll("profiles"), readAll("employees")]);
  // اسم المدير في سجل الموظف → uid المدير (من profiles + users) عشان managerId يتحفظ صح
  const mgrByName = new Map();
  profiles.forEach((p) => {
    const role = String(p.role || "").trim().toLowerCase();
    if (role !== "manager" && role !== "supervisor") return;
    const rid = String(p.repId || p.id);
    const u = users.find((x) => x.id === rid) || users.find((x) => x.id === p.id);
    const nm = normName((u && u.name) || p.name);
    if (nm && !mgrByName.has(nm)) mgrByName.set(nm, p.id);
  });
  const out = { prepared: [], skipped: [], failed: [], total: 0 };
  const list = emps.filter((e) => normCode(e.code));
  out.total = list.length;
  for (let i = 0; i < list.length; i++) {
    const e = list[i];
    const code = normCode(e.code);
    if (o.onProgress) { try { o.onProgress({ ...out, index: i + 1, code }); } catch (err) {} }
    if (loginStateOf(code, users, profiles).working) { out.skipped.push({ code, name: e.name }); continue; }
    try {
      const pin = fixedPin || defaultPassword(e.name);
      const r = await prepareRepLogin({ code, name: e.name, area: e.area, employeeId: e.id, managerId: mgrByName.get(normName(e.manager)) || "", pin, users, profiles });
      out.prepared.push({ code, name: e.name, email: r.email, uid: r.uid, repId: r.repId, pin: r.pin || pin });
      // بنحدّث الذاكرة المحلية عشان نفس الكود ما يتكررش في نفس التشغيل
      const ex = users.find((x) => x.id === r.repId);
      if (ex) { ex.authUid = r.uid; ex.code = code.toUpperCase(); ex.status = "active"; }
      else users.push({ id: r.repId, code: code.toUpperCase(), name: e.name, area: e.area || "", authUid: r.uid, status: "active", employeeId: e.id });
      profiles.push({ id: r.uid, role: "rep", repId: r.repId });
    } catch (err) {
      out.failed.push({ code, name: e.name, reason: String((err && (err.message || err.code)) || err) });
    }
  }
  if (o.onProgress) { try { o.onProgress({ ...out, index: list.length, code: "" }); } catch (err) {} }
  log("prepare_all_logins", { prepared: out.prepared.length, skipped: out.skipped.length, failed: out.failed.length });
  return out;
}

// ترحيل فهرس الدخول: الحساب اللي بريده = الكود@الدومين مش محتاج مستند فهرسة (التطبيق بيحسبه بنفسه)،
// فبنمسحه. أي مستند لبريده مختلف (حساب أُعيد تعيين رقمه السري) بنعلّمه legacy فيفضل شغال.
export async function migrateLoginIndex(onStep = () => {}) {
  const out = { removed: 0, kept: 0, skipped: 0, errors: 0 };
  const reps = [...state.reps.values()].filter(r => r.code);
  for (let i = 0; i < reps.length; i++) {
    const r = reps[i];
    onStep(`(${i + 1}/${reps.length}) ${r.code}`);
    try {
      const ref = doc(db, "loginIndex", r.code);
      const s = await getDoc(ref);
      if (!s.exists()) { out.skipped++; continue; }
      const email = S(s.data().email);
      if (email === repEmail(r.code)) { await deleteDoc(ref); out.removed++; }
      else { await setDoc(ref, { legacy: true }, { merge: true }); out.kept++; }
    } catch (e) { out.errors++; }
  }
  return out;
}

// v2.70 (أمني): ربط فهرس الدخول بحساب Firebase نفسه (uid).
// لازم يتشغّل قبل نشر القواعد الجديدة: بعد النشر، المندوب يقدر يقرأ سطر الفهرس بتاعه فقط،
// والقواعد بتسمح له يربط نفسه بالمندوب اللي الـuid بتاعه مكتوب في السطر.
export async function linkLoginIndexUids(onStep = () => {}) {
  const out = { linked: 0, created: 0, skipped: 0, errors: 0 };
  const [users, profiles, idx] = await Promise.all([readAll("users"), readAll("profiles"), readAll("loginIndex")]);
  const byCode = new Map(idx.map((d) => [normCode(d.id), d]));
  const reps = users.filter((u) => normCode(u.code));
  for (let i = 0; i < reps.length; i++) {
    const u = reps[i], code = normCode(u.code), uid = String(u.authUid || u.id || "");
    onStep(`(${i + 1}/${reps.length}) ${code}`);
    if (!uid) { out.skipped++; continue; }
    try {
      const ref = doc(db, "loginIndex", code), had = byCode.get(code);
      if (had) { await setDoc(ref, { uid, repId: u.id, email: S(had.email) || repEmail(code) }, { merge: true }); out.linked++; }
      else if (!profiles.some((p) => p.id === uid && String(p.role || "").trim().toLowerCase() === "rep")) {
        // حساب قديم محتاج فهرس عشان يقدر يربط نفسه: ننشئه ومكتوب فيه الـuid
        await setDoc(ref, { uid, repId: u.id, email: repEmail(code), legacy: true }, { merge: true }); out.created++;
      } else out.skipped++;
    } catch (e) { out.errors++; }
  }
  log("link_login_index", { linked: out.linked, created: out.created, skipped: out.skipped, errors: out.errors });
  return out;
}

/* ---------- المشرفون (حسابات مديري الفرق) ---------- */
// كل مشرف حساب دخول مستقل دوره supervisor، ويرى فقط مناديبه وسجلاتهم (managerId)
async function fetchManagerProfiles() {
  const s = await getDocsFromServer(collection(db, "profiles"));
  return s.docs.map(d => ({ ...d.data(), uid: d.id }));
}
export async function listSupervisors() {
  return currentManagerProfiles(await fetchManagerProfiles()).filter(p => String(p.role).trim().toLowerCase() === "supervisor");
}
const directoryRevision = () => doc(db, "settings", "managerDirectoryRevision");
let pendingDirectorySync = null, directoryRescan = false;
const roleKey = p => String(p?.role || "").trim().toLowerCase();
// v2.82: مفتاح الاسم لمقارنة المدراء (تجاهل المسافات وحالة الحروف)
const nameKey = (v) => String(v == null ? "" : v).trim().toLowerCase().replace(/\s+/g, " ");
async function directoryView(rev) {
  const before = (await getDocFromServer(rev)).data()?.revision || "";
  const [profiles, present] = await Promise.all([fetchManagerProfiles(), getDocsFromServer(collection(db, MANAGER_DIRECTORY))]);
  return { before, profiles, present };
}
async function directoryDiff(profiles, present) {
  const wanted = (await Promise.all(currentManagerProfiles(profiles).map(directoryRecord))).filter(Boolean);
  const byId = new Map(present.docs.map(d => [d.id, d.data()]));
  const expected = new Set(wanted.map(r => r.id));
  const changes = wanted.filter(r => { const old = byId.get(r.id); return !old || Object.keys(old).length !== 5 || Object.keys(r).some(k => r[k] !== old[k]); }).map(r => ({ id:r.id, record:r }));
  for (const id of byId.keys()) if (!expected.has(id)) changes.push({ id });
  if (changes.length > 450) throw new Error("Too many directory changes for one transaction.");
  return changes;
}
function applyDirectoryDiff(tx, changes) {
  for (const change of changes) {
    const ref = doc(db, MANAGER_DIRECTORY, change.id);
    if (change.record) tx.set(ref, change.record); else tx.delete(ref);
  }
}
function reconcileManagerDirectory() {
  if (pendingDirectorySync) { directoryRescan = true; return pendingDirectorySync; }
  const session = state.uid;
  const stillManager = () => session && state.uid === session && state.me?.role === "manager";
  pendingDirectorySync = (async () => {
    do {
      directoryRescan = false;
      if (!stillManager()) { if (state.uid && state.uid !== session && state.me?.role === "manager") setTimeout(() => reconcileManagerDirectory().catch(e => console.warn("manager directory", e)), 0); return; }
      const rev = directoryRevision(), { before, profiles, present } = await directoryView(rev);
      const changes = await directoryDiff(profiles, present);
      if (!changes.length || !stillManager()) continue;
      const committed = await runTransaction(db, async tx => {
        const current = (await tx.get(rev)).data()?.revision || "";
        if (current !== before || !stillManager()) return false;
        applyDirectoryDiff(tx, changes); tx.set(rev, { revision: crypto.randomUUID() });
        return true;
      });
      if (!committed && stillManager()) directoryRescan = true;
    } while (directoryRescan);
  })().finally(() => { pendingDirectorySync = null; });
  return pendingDirectorySync;
}
async function writeSupervisor(uid, mode, values = {}) {
  const session = state.uid;
  const stillManager = () => session && state.uid === session && state.me?.role === "manager";
  const source = doc(db, "profiles", uid), rev = directoryRevision();
  for (let attempt = 0; attempt < 4; attempt++) {
    if (!stillManager()) throw new Error("Only the general manager can manage supervisor accounts.");
    const { before, profiles, present } = await directoryView(rev);
    const old = profiles.find(p => p.uid === uid);
    if (mode === "create" ? old : roleKey(old) !== "supervisor") throw new Error("This supervisor account is no longer available or already exists.");
    const others = profiles.filter(p => p.uid !== uid);
    if (mode !== "delete") others.push({ ...old, ...values, uid, updatedAt: Date.now() });
    const changes = await directoryDiff(others, present);
    const done = await runTransaction(db, async tx => {
      const [p, r] = await Promise.all([tx.get(source), tx.get(rev)]);
      if ((r.data()?.revision || "") !== before || !stillManager()) return false;
      if (mode === "create" ? p.exists() : !p.exists() || roleKey(p.data()) !== "supervisor") return false;
      if (mode === "delete") tx.delete(source);
      else if (mode === "create") tx.set(source, { ...values, createdAt: serverTimestamp() });
      else tx.update(source, { ...values, updatedAt: serverTimestamp() });
      applyDirectoryDiff(tx, changes); tx.set(rev, { revision: crypto.randomUUID() });
      return true;
    });
    if (done) return;
  }
  throw new Error("Another manager changed the directory. Try again.");
}
// v2.74: إيقاف/تفعيل دخول مدير — الحالة بتتكتب على profiles (الداشبورد بيقراها عند كل دخول)
export async function setManagerLoginBlocked(uid, blocked) { if (denyAct("managers", "edit")) return;
  const id = String(uid || "").trim();
  if (!id) throw new Error("Manager account is missing");
  await writeSupervisor(id, "login", { loginBlocked: !!blocked });
  return true;
}
// الحالة الفعلية من profile (مصدر الحقيقة) — null معناها مش عارفين
export async function managerProfileBlocked(uid) {
  const id = String(uid || "").trim();
  if (!id) return null;
  try {
    const s = await getDoc(doc(db, "profiles", id));
    return s.exists() ? s.data().loginBlocked === true : null;
  } catch (e) { return null; }
}
// v2.77: حالة حساب المدير كاملة من بروفايله — موقوف؟ لسه على الباسورد الافتراضي؟ وإيه هو؟
// (الباسورد اللي المدير العام حدده بيتحفظ في defaultPw لحد ما صاحبه يغيّره، وساعتها بيتشال)
export async function managerAccount(uid) {
  const id = String(uid || "").trim();
  if (!id) return null;
  try {
    const s = await getDoc(doc(db, "profiles", id));
    if (!s.exists()) return null;
    const d = s.data() || {};
    // v4.1: مفيش أي باسورد مخزّن — الدالة بترجع الحالة بس
    return { hasLogin: true, blocked: d.loginBlocked === true, pwDefault: d.pwDefault !== false, tempPw: "", email: S(d.email) };
  } catch (e) { return null; }
}
// نفس الحاجة لكل المدرين مرة واحدة — للتصدير
export async function managerAccounts() {
  const out = new Map();
  const profiles = await fetchManagerProfiles().catch(() => []);
  // v4.1: مفيش باسوردات مخزّنة خلاص — بنرجّع الحالة بس
  const tempOf = () => "";
  for (const p of profiles) out.set(String(p.uid || ""), { hasLogin: true, blocked: p.loginBlocked === true, pwDefault: p.pwDefault !== false, tempPw: tempOf(String(p.uid || "")), email: S(p.email) });
  return out;
}
// v2.78: المدير بيتعمل بكود + اسم + باسورد بس. مفيش خانة إيميل في الواجهة؛
// التطبيق بيعمل عنوان داخلي من الكود (M-0001@pharmatrack.local) ومش بيعرضه في أي شاشة.
// v4.1: مفيش باسوردات مخزّنة — الخريطة دي بقت فاضية دايمًا، وسايبينها عشان باقي الشاشات تشتغل زي ما هي
export async function loginPasswords() {
  return new Map();
}
export async function createSupervisor({ name, code, password }) { if (denyAct("managers", "add")) return;
  const nm = (name || "").trim(), cd = normCode(code);
  if (!nm || nm.length > 120) throw new Error("Manager name required");
  if (!cd) throw new Error("Code required");
  if (!password || password.length < PASSWORD_MIN) throw new Error(`Password, at least ${PASSWORD_MIN} characters`);
  // v2.80: فحص تكرار الكود اتشال — الكود بيتولد تلقائي من أصغر رقم فاضي في البيانات الحالية،
  // والأدمن واحد، فالتكرار مش بيحصل في الاستخدام العادي. مفيش رفض للكود ولا رسالة تكرار.
  // v2.84: نفس الاسم مش ممنوع — بس بنحذّر ونطلب مُميّز في الاسم (شخصين ممكن يكونوا نفس الاسم)
  const same = (await fetchManagerProfiles().catch(() => []))
    .filter((p) => ["manager", "supervisor"].includes(roleKey(p)))
    .find((p) => nameKey(p.name) === nameKey(nm));
  if (same) console.warn("manager name already used:", nm, normCode(same.code));
  const made = await createCodeLogin(cd, password, "supervisor");
  if (!made) throw new Error("Could not create a login for this code. Try again.");
  await writeLoginMapping(cd, made.email).catch(() => "");
  // v2.74: الباسورد ده افتراضي — المدير يغيّره أول دخول للداشبورد
  try {
    await writeSupervisor(made.uid, "create", { role: "supervisor", name: nm, code: cd, email: made.email, status: "active", pwDefault: true });
  } catch (e) {
    // v2.82: لو الحساب اتعمل والبروفايل مااتكتبش، بنشيل الحساب الجديد — إعادة المحاولة ما تعملش حساب تاني
    await deleteAuthAccount(made.uid).catch(() => "failed");
    throw e;
  }
  log("create_supervisor", { uid: made.uid });
  setSessionPw(made.uid, String(password));
  return { uid: made.uid, code: cd, email: made.email };
}
// أول كود مدير فاضي (M-0001، M-0002 …) من البروفايلات الموجودة
// v2.88: uid حساب المدير من كوده — عشان زر الفريق يشتغل على السجلات القديمة اللي ملهاش loginUid
export async function managerUidByCode(code) {
  const c = normCode(code);
  if (!c) return "";
  const profs = await fetchManagerProfiles().catch(() => []);
  const hit = profs.find((p) => normCode(p.code) === c);
  return hit ? String(hit.uid || "") : "";
}
// v2.86: كل الأكواد اللي اتصدرت فعلًا — من loginIndex ومن accounts — عشان كود ماسكه حساب يتيم مايتصدرش تاني
export async function issuedCodes() {
  const [li, acc] = await Promise.all([
    getDocsFromServer(collection(db, "loginIndex")).catch(() => null),
    getDocsFromServer(collection(db, "accounts")).catch(() => null)
  ]);
  if (!li && !acc) throw new Error("Could not read the issued codes. Check the connection and try again.");
  const out = new Set();
  if (li) li.docs.forEach((d) => { const c = String(d.id || "").toUpperCase(); if (c) out.add(c); });
  if (acc) acc.docs.forEach((d) => { const c = String((d.data() || {}).code || "").toUpperCase(); if (c) out.add(c); });
  return out;
}
// v2.97: كود المندوب = أصغر رقم موجب مش مستخدم في أي موظف موجود دلوقتي (R-0001 لو مفيش).
// مفيش عدّاد متخزن ولا max+1: بنقرا سجلات الموظفين الحالية بس، فالرقم اللي اتحرر بيرجع فورًا.
export async function nextEmployeeCode() {
  const codes = (ff.employees || []).map((e) => e.code);
  const used = new Set(codes.map((c) => String(c || "").toUpperCase().match(/^R-(\d+)$/)).filter(Boolean).map((m) => parseInt(m[1], 10)));
  let n = 1; while (used.has(n)) n += 1;
  return "R-" + String(n).padStart(4, "0");
}
// v2.71: تجهيز حساب دخول المدير من غير أي شاشة ولا رسالة.
// بيرجع نتيجة دايمًا ومش بيرمي استثناء، فالسجل بيتحفظ في كل الحالات والشاشة بتفضل ساكتة:
//  created  = حساب جديد اتعمل
//  reused   = حساب قديم موجود ودخلنا بيه بنفس الباسورد اللي اتولد (اتربط بالسجل)
//  existing = حساب قديم بكلمة سر تانية مش بنعرفها (المتصفح مش قادر يغيّرها)
//  error    = سبب تقني (شبكة/صلاحيات) — بيتسجل على السجل ويظهر في زرار بيانات الدخول بس
// v2.76: حساب المدير بيتعمل ببريد الكود العادي (m-0001@pharmatrack.local)، واللاحقة داخلية بس
// (بتتستخدم لما العنوان العادي يبقى محجوز بحساب قديم، وبتتسجل في خريطة الدخول).
export async function attachManagerLogin({ name, code, password }) { if (denyAct("managers", "add")) return;
  const nm = String(name || "").trim(), cd = normCode(code), pw = String(password || "");
  if (!nm || !cd || pw.length < PASSWORD_MIN) return { state: "error", error: "Manager name, code or password is missing" };
  // v2.82: نفس الشخص موجود كمدير بالفعل (باسمه)؟ بنستخدم حسابه بدل ما نعمل حساب تاني بنفس الاسم
  const same = (await fetchManagerProfiles().catch(() => []))
    .filter((p) => roleKey(p) === "supervisor")
    .find((p) => nameKey(p.name) === nameKey(nm) && normCode(p.code) !== cd);
  // v2.84: ممنوع نرجّع حساب مدير تاني — بنرفض ونقول الكود الموجود
  if (same) return { state: "error", error: `A manager called "${nm}" already exists (${normCode(same.code) || "no code"}). Add a differentiator to the name.` };
  let uid = "", email = repEmail(cd), fresh = true;
  // حساب قديم على نفس البريد وبنفس الباسورد؟ بنستخدمه ونربطه بالسجل بدل ما نعمل واحد جديد
  try { uid = String((await restAuth("signInWithPassword", { email, password: pw })).localId || ""); } catch (e) { uid = ""; }
  if (uid) fresh = false;
  else {
    const made = await createCodeLogin(cd, pw, "supervisor");
    if (!made) return { state: "existing" };
    uid = made.uid; email = made.email;
  }
  await writeLoginMapping(cd, email).catch(() => "");
  try { await writeSupervisor(uid, "create", { role: "supervisor", name: nm, code: cd, email, status: "active", pwDefault: true }); }
  catch (e) {
    if (fresh) return { state: "error", uid, error: errText(e) };
    // حساب قديم: لو سجله بدور تاني مش بنربطه، وبنقول الحقيقة في زرار بيانات الدخول
    const prof = (await fetchManagerProfiles().catch(() => [])).find((p) => p.uid === uid);
    const role = prof ? roleKey(prof) : "";
    if (role && role !== "supervisor") return { state: "existing", error: "This code belongs to another kind of account" };
  }
  setSessionPw(uid, pw);
  return { state: fresh ? "created" : "reused", uid, email, password: pw };
}
// v2.82: تقاعد بروفايل مدير قديم بعد ما يتعمل له حساب جديد (إعادة تعيين باسورد):
// الفريق بيتنقل للمدير الجديد الأول، وبعدها البروفايل القديم بيتشال — عشان مايفضلش مديرين بكود واحد.
export async function retireManagerProfile(oldUid, newUid) { if (denyAct("managers", "del")) return;
  const o = String(oldUid || ""), n = String(newUid || "");
  if (!o || !n || o === n) return false;
  const reps = [...state.reps.values()].filter((r) => r.managerId === o).map((r) => r.id);
  if (reps.length) await assignTeam(n, reps).catch(() => {});
  const prof = await getDoc(doc(db, "profiles", o)).catch(() => null);
  const email = prof && prof.exists() ? S((prof.data() || {}).email) : "";
  await writeSupervisor(o, "delete").catch(() => false);
  // v2.84: حساب الدخول القديم بيتشال من Firebase كمان (الباسورد المؤقت من accounts)
  await removeAuthLogin({ uid: o, email }).catch(() => "failed");
  return true;
}
export async function renameSupervisor(uid, name) { if (denyAct("managers", "edit")) return;
  const nm = (name || "").trim();
  if (!nm || nm.length > 120) throw new Error("Manager name required");
  await writeSupervisor(uid, "rename", { name: nm });
  log("rename_supervisor", { uid });
}
export async function deleteSupervisor(uid, opts = {}) { if (denyAct("managers", "del")) return;
  if ([...state.reps.values()].some(r => r.managerId === uid)) throw new Error("This manager still has reps. Move them to another manager first from the Team button.");
  // v2.78: بريد الحساب وباسوره من البروفايل قبل الحذف — عشان نقدر نشيل حساب Firebase Authentication
  const prof = await getDoc(doc(db, "profiles", uid)).catch(() => null);
  const pd = prof && prof.exists() ? prof.data() || {} : {};
  await writeSupervisor(uid, "delete");
  const email = S(pd.email);
  const auth = await removeAuthLogin({ uid, email });
  // v2.94: الحذف بيشيل كل حاجة: سجل الحساب في accounts، ومدخل loginIndex، وخريطة الكود
  const code = normCode(pd.code);
  try { await deleteDoc(doc(db, "accounts", uid)); } catch (e) {}
  if (code) {
    try { await deleteDoc(doc(db, "loginIndex", code)); } catch (e) {}
    try { await removeLoginMapping(code); } catch (e) {}
  }
  log("delete_supervisor", { uid });
  return { auth, email };
}
// v2.80: المدير العام يدّي أي حساب مدير باسورد جديد من صف المدير نفسه (Reset password).
// نفس الطريقة المتبعة في التطبيق: حساب دخول جديد بنفس الكود والباسورد الجديد، والقديم بيتوقف،
// والباسورد الجديد بيتكتب على البروفايل فبيظهر في تصدير الحسابات على طول.
export async function resetManagerPassword({ uid, code, name, password }) { if (denyAct("managers", "edit")) return;
  const cd = normCode(code), nm = String(name || "").trim();
  if (!cd) throw new Error("This manager has no code");
  const pw = String(password == null ? "" : password) || defaultPassword(nm || cd);
  if (!pwOk(pw)) throw new Error(`The new password must be at least ${PASSWORD_MIN} characters`);
  const made = await createCodeLogin(cd, pw, "supervisor");
  if (!made) throw new Error("Could not create a new login for this code. Try again.");
  await writeLoginMapping(cd, made.email).catch(() => "");
  await writeSupervisor(made.uid, "create", { role: "supervisor", name: nm || cd, code: cd, email: made.email, status: "active", pwDefault: true });
  // v2.82: الفريق بيتنقل للحساب الجديد، والبروفايل القديم بيتشال — عشان مايبقاش فيه مديرين بكود واحد
  if (uid && uid !== made.uid) await retireManagerProfile(uid, made.uid);
  log("reset_manager_password", { uid: made.uid });
  setSessionPw(made.uid, pw);
  return { uid: made.uid, code: cd, password: pw, email: made.email };
}
// تعيين فريق المشرف: يحدّث managerId على المندوب وكل سجلاته (أطباء/خطط/زيارات/إشعارات)
export async function assignTeam(uid, repIds) { if (denyAct("managers", "edit")) return;
  const next = new Set(repIds);
  const cur = new Set([...state.reps.values()].filter(r => r.managerId === uid).map(r => r.id));
  for (const id of [...next].filter(id => !cur.has(id))) await setRepManager(id, uid);
  for (const id of [...cur].filter(id => !next.has(id))) await setRepManager(id, "");
  log("assign_team", { uid, count: next.size });
}
async function setRepManager(repId, mid) {
  await updateDoc(doc(db, "users", repId), { managerId: mid });
  for (const col of ["doctors", "plans", "visits", "notifs"]) {
    const sn = await getDocs(query(collection(db, col), where("repId", "==", repId)));
    for (const part of chunk(sn.docs, 400)) { const b = writeBatch(db); part.forEach(d => b.update(doc(db, col, d.id), { managerId: mid })); await b.commit(); }
  }
}

/* ---------- الأطباء ---------- */
export async function saveDoctor(f, existingId) { if (denyAct("doctors", existingId ? "edit" : "add")) return;
  const name = stripDr(f.name), area = f.area.trim();
  if (!name || !area) throw new Error("Doctor name and area are required");
  const key = doctorId(name, area);
  if ([...state.doctors.values()].some(d => d.id !== existingId && (d.key || d.id) === key)) throw new Error("Doctor already exists in this area");
  const rep = f.repId ? state.reps.get(f.repId) : null;
  const base = { name, area, key, specialty: f.specialty.trim(), address: f.address.trim(), phone: f.phone.trim(), repId: f.repId || null, repName: rep?.name || "", managerId: rep?.managerId || (state.me?.role === "supervisor" ? state.uid : "") };
  if (existingId) { await fast(updateDoc(doc(db, "doctors", existingId), base)); log("edit_doctor", { doctorId: existingId }); return existingId; }
  await fast(setDoc(doc(db, "doctors", key), { ...base, source: "Manager", refLocation: null, createdAt: serverTimestamp() }));
  log("add_doctor", { doctorId: key }); return key;
}
async function refsWhere(col, field, val) {
  const sn = await getDocs(query(collection(db, col), where(field, "==", val)));
  return sn.docs.map(d => d.ref || doc(db, col, d.id));
}
async function commitDeletes(refs) {
  for (const part of chunk(refs, 400)) { const b = writeBatch(db); part.forEach(r => b.delete(r)); await b.commit(); }
}
const hasItems = days => Object.values(days || {}).some(a => Array.isArray(a) && a.length);
// الحذف فوري على الشاشة: نمسح المستند الأساسي أولًا (يتحدّث العرض في نفس اللحظة)، وباقي السجلات تُمسح في الخلفية
const bg = (p, what) => p.catch(e => console.warn("cleanup " + what, e));
export async function deleteDoctor(id) { if (denyAct("doctors", "del")) return;
  const d = state.doctors.get(id);
  // v2.84: الزيارات ومدخلات الخطط بتتشال الأول، وبعدها الطبيب — ولو أي خطوة فشلت بنوقف
  // بدل ما نسيب خطة فيها doctorId مش موجود
  (async () => {
    const visits = await refsWhere("visits", "doctorId", id);
    let plans = [];
    if (d && d.repId) { const sn = await getDocs(query(collection(db, "plans"), where("repId", "==", d.repId))); plans = sn.docs.map(x => ({ id: x.id, ...x.data() })); }
    else plans = [...state.plans.values()];
    const dels = [...visits], ups = [];
    plans.forEach(p => {
      const days = {}; let hit = false;
      Object.entries(p.days || {}).forEach(([k, arr]) => { if (!Array.isArray(arr)) return; const keep = arr.filter(x => x && x.doctorId !== id); if (keep.length !== arr.length) hit = true; days[k] = keep; });
      if (!hit) return;
      if (hasItems(days)) ups.push([doc(db, "plans", p.id), days]); else dels.push(doc(db, "plans", p.id));
    });
    await commitDeletes(dels);
    for (const [r, days] of ups) await updateDoc(r, { days });
    await deleteDoc(doc(db, "doctors", id));
    log("delete_doctor", { doctorId: id });
  })();
}
export async function resetRefLocation(id) { if (denyAct("doctors", "edit")) return; await updateDoc(doc(db, "doctors", id), { refLocation: null, refSetAt: null, refVisitId: null }); log("reset_ref", { doctorId: id }); }
// مطابقة اسم المندوب: نتجاهل التشكيل والهمزات والمسافات وحالة الحروف
export const repNameKey = v => String(v || "").replace(/[\u064B-\u0652]/g, "").replace(/[أإآٱ]/g, "ا").replace(/ى/g, "ي").replace(/ة/g, "ه").replace(/\s+/g, " ").trim().toLowerCase();
export function findRepByName(v) {
  const k = repNameKey(v);
  if (!k) return null;
  const list = [...state.reps.values()];
  return list.find(r => repNameKey(r.name) === k) || list.find(r => normCode(r.code) === normCode(v)) || null;
}
/* ---------- مراجع سجل الطبيب: زيارات وخطط ---------- */
export function doctorRefs(id) {
  const visits = (state.visits || []).filter((v) => v.doctorId === id).length;
  let plans = 0;
  (state.plans ? [...state.plans.values()] : []).forEach((p) => Object.values(p.days || {}).forEach((a) => (a || []).forEach((it) => { if (it && it.doctorId === id) plans += 1; })));
  return { visits, plans, total: visits + plans, ready: !!(state.ready.visits && state.ready.plans) };
}
// نفس الفحص لكن من السيرفر لحظة العملية — أي فشل في الفحص = العملية بتترفض
export async function freshDoctorRefs(id) {
  const vs = await getDocs(query(collection(db, "visits"), where("doctorId", "==", id)));
  let lastVisit = "";
  vs.docs.forEach((d) => { const k = S(d.data().dayKey) || ""; if (k > lastVisit) lastVisit = k; });
  const ps = await getDocs(collection(db, "plans"));
  let plans = 0; const weeks = [];
  ps.docs.forEach((d) => {
    const days = d.data().days || {}; let hit = false;
    Object.values(days).forEach((a) => (a || []).forEach((it) => { if (it && it.doctorId === id) { plans += 1; hit = true; } }));
    if (hit) weeks.push(S(d.data().weekStart) || d.id);
  });
  return { visits: vs.size, plans, total: vs.size + plans, lastVisit, weeks };
}
// حذف مجموعة في دفعة واحدة: فحص الارتباط من البيانات الحالية (بدون طلبات لكل سجل)،
// وبعدها حذف على دفعات 400 بالتوازي — الصفوف بتختفي مرة واحدة.
export async function bulkDeleteDoctors(ids) { if (denyAct("doctors", "del")) return;
  const list = [...new Set(ids)];
  const visitRef = new Set((state.visits || []).map((v) => v.doctorId));
  const planRef = new Set();
  state.plans.forEach((p) => planItems(p).forEach((it) => { if (it && it.doctorId) planRef.add(it.doctorId); }));
  const free = []; const skipped = []; const why = { visits: 0, plans: 0, other: 0 };
  const suspect = [];
  list.forEach((id) => { if (visitRef.has(id) || planRef.has(id)) suspect.push(id); else free.push(id); });
  // اللي البيانات المحلية شايفاه مربوط: نتأكد من السيرفر قبل ما نرفض حذفه
  if (suspect.length) {
    const checked = await Promise.all(suspect.map((id) => freshDoctorRefs(id).then((r) => ({ id, r })).catch(() => ({ id, r: null }))));
    checked.forEach(({ id, r }) => {
      if (!r) { skipped.push({ id, why: "error" }); why.other += 1; return; }
      if (r.visits) { skipped.push({ id, why: "visits", n: r.visits, last: r.lastVisit }); why.visits += 1; return; }
      if (r.plans) { skipped.push({ id, why: "plans", n: r.plans, week: (r.weeks || [])[0] || "" }); why.plans += 1; return; }
      free.push(id);   // مفيش ارتباط حقيقي: يتحذف عادي
    });
  }
  const parts = chunk(free, 400);
  const results = await Promise.all(parts.map(async (part) => {
    try { const b = writeBatch(db); part.forEach((id) => b.delete(doc(db, "doctors", id))); await b.commit(); return { part, ok: true }; }
    catch (e) { return { part, ok: false, why: e }; }
  }));
  let done = 0; let firstErr = null;
  results.forEach((r) => { if (r.ok) done += r.part.length; else { firstErr = firstErr || r.why; r.part.forEach((id) => { skipped.push({ id, why: "error", err: (r.why && (r.why.code || r.why.message)) || String(r.why) }); why.other += 1; }); } });
  log("bulk_delete_doctors", { asked: list.length, done, skipped: skipped.length });
  return { done, skipped, why, firstErr };
}
// حذف السجل نفسه فقط: ممنوع لو مرتبط بزيارات أو خطط، وممنوع لو الفحص نفسه فشل
export async function deleteDoctorOnly(id) { if (denyAct("doctors", "del")) return;
  const r = await freshDoctorRefs(id);
  if (r.total) throw new Error(`Cannot delete: this record is linked to ${r.visits} visit(s) and ${r.plans} plan entr${r.plans === 1 ? "y" : "ies"}. Remove those first.`);
  await fast(deleteDoc(doc(db, "doctors", id)));
  log("delete_doctor_only", { doctorId: id });
}

/* ---------- Customers: نفس مجموعة doctors بزيادة حقول النوع/المحافظة/البرِك/التكرار ---------- */
const custFields = (f) => {
  const out = {
    type: String(f.type || "").trim(), governorate: String(f.governorate || "").trim(),
    brick: String(f.brick || "").trim(), frequency: String(f.frequency || "").trim()
  };
  if (Array.isArray(f.specialties)) { out.specialties = f.specialties.filter(Boolean); out.specialty = out.specialties.join(" · "); }
  if (f.employeeId !== undefined) {
    out.employeeId = f.employeeId || ""; out.employeeName = f.employeeName || ""; out.employeeCode = f.employeeCode || "";
  }
  return out;
};
export async function saveCustomer(f, existingId) { if (denyAct("doctors", existingId ? "edit" : "add")) return;
  const name = stripDr(f.name), area = String(f.area || "").trim();
  if (!name || !area) throw new Error("Name and Area are required");
  const key = doctorId(name, area);
  if ([...state.doctors.values()].some(d => d.id !== existingId && (d.key || d.id) === key)) throw new Error("A record with the same name already exists in this area");
  // الشاشة دي بتعدّل حقول الورقة بس. الهاتف والمندوب وتبعية المشرف مش بنلمسهم لو مش موجودين في النموذج
  const patch = {
    name, area, key, specialty: String(f.specialty || "").trim(), address: String(f.address || "").trim(), ...custFields(f)
  };
  const rep = f.repId ? state.reps.get(f.repId) : null;
  if (f.repId !== undefined) { patch.repId = f.repId || null; patch.repName = rep?.name || ""; patch.repCode = rep?.code || ""; }
  if (rep?.managerId) patch.managerId = rep.managerId;
  if (existingId) {
    // الاسم والمنطقة هما مفتاح السجل — تغييرهم بيكسر ربط الزيارات والخطط
    const cur = state.doctors.get(existingId);
    const sameName = cur ? stripDr(cur.name || "") === name : false;
    const sameArea = cur ? String(cur.area || "").trim() === area : false;
    if (cur && (!sameName || !sameArea)) {
      const r = await freshDoctorRefs(existingId);
      if (r.total) throw new Error(`Cannot change the name or area: this record is linked to ${r.visits} visit(s) and ${r.plans} plan entr${r.plans === 1 ? "y" : "ies"}.`);
    }
    // تعديل حقل تاني ما بيغيّرش شكل الاسم أو المنطقة المحفوظين
    if (cur && sameName) patch.name = cur.name;
    if (cur && sameArea) patch.area = cur.area;
    await fast(updateDoc(doc(db, "doctors", existingId), patch)); log("edit_customer", { doctorId: existingId }); return existingId;
  }
  await fast(setDoc(doc(db, "doctors", key), {
    ...patch, phone: String(f.phone || "").trim(), repId: patch.repId || null, repName: patch.repName || "",
    managerId: patch.managerId || (state.me?.role === "supervisor" ? state.uid : ""),
    source: "Customers", refLocation: null, createdAt: serverTimestamp()
  }));
  log("add_customer", { doctorId: key }); return key;
}
export async function importCustomers(items, defaultRepId, onProgress = () => {}, emp = null) { if (denyAct("doctors", "add")) return;
  const ok = items.filter(i => i.state === "ok");
  // سجل الموظف (employees) مش حساب الدخول (users) — بنوصل الاتنين بالكود
  // حساب الدخول المطابق للموظف: لازم يطابق الكود *والاسم* — الكود لوحده ممكن يكون مكرر على حساب قديم
  const empRep = emp ? ([...state.reps.values()].find((r) => normCode(r.code) === normCode(emp.code) && repNameKey(r.name) === repNameKey(emp.name)) || null) : null;
  let n = 0;
  for (const part of chunk(ok, 400)) {
    const b = writeBatch(db);
    part.forEach(i => {
      const rep = (i.repName ? findRepByName(i.repName) : null) || (defaultRepId ? state.reps.get(defaultRepId) : null) || empRep;
      const repNameFinal = emp ? (emp.name || "") : (rep?.name || "");
      // v2.84: الاستيراد بيدمج ومش بيكتب فوق سجل موجود، وعمره ما بيلمس refLocation
      // (النقطة المرجعية بتتحدد من أول زيارة، والاستيراد مايصفرّهاش)
      b.set(doc(db, "doctors", i.id), {
        name: i.name, area: i.area, key: i.id, specialty: i.specialty || "", specialties: String(i.specialty || "").split(" · ").filter(Boolean),
        address: i.address || "", phone: i.phone || "",
        type: i.type || "", governorate: i.governorate || "", brick: i.brick || "", frequency: i.frequency || "",
        employeeId: emp ? emp.id : "", employeeName: emp ? emp.name : "", employeeCode: emp ? emp.code : "",
        repId: rep?.id || null, repName: repNameFinal, repCode: emp ? String(emp.code || "").toUpperCase() : String(rep?.code || "").toUpperCase(),
        managerId: rep?.managerId || (state.me?.role === "supervisor" ? state.uid : ""),
        source: "Excel import", updatedAt: serverTimestamp()
      }, { merge: true });
    });
    await b.commit(); n += part.length; onProgress(n, ok.length);
  }
  log("import_customers", { count: n }); return n;
}

/* ---------- إشعارات الهاتف (Web Push) ---------- */
// رمز الجهاز يُحفظ في devices، وصندوق الإرسال outbox يقرأه العامل على Cloudflare بمفتاح الخدمة
const tokenKey = tk => {
  let h = 0; const s = String(tk || "");
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0;
  return `${state.uid}_${h.toString(36)}`;
};
export async function saveDeviceToken(token) {
  if (!token || !state.uid) return;
  const ua = String(navigator.userAgent || "").slice(0, 180);
  await setDoc(doc(db, "devices", tokenKey(token)), {
    uid: state.uid, token, role: state.me?.role || "", repId: state.me?.role === "rep" ? (state.me?.repId || state.uid) : "",
    ua, updatedAt: serverTimestamp()
  }, { merge: true });
  // v5.1: تنظيف الرمز القديم في الخلفية (من غير تأخير الواجهة)
  try {
    const mine = tokenKey(token), uid = state.uid;
    (async () => {
      try {
        const snap = await getDocs(query(collection(db, "devices"), where("uid", "==", uid)));
        const stale = snap.docs.filter((d) => d.id !== mine && String((d.data() || {}).ua || "") === ua);
        if (stale.length) { const b = writeBatch(db); stale.forEach((d) => b.delete(d.ref)); await b.commit(); }
      } catch (e) {}
    })();
  } catch (e) {}
}
async function pushOut(repId, title, body, kind = "note", link = "") {
  if (!repId || !body) return;
  await setDoc(doc(collection(db, "outbox")), {
    toRepId: repId, title, body: String(body).slice(0, 400), kind, link,
    status: "pending", createdBy: state.uid, createdAt: serverTimestamp()
  });
}

/* ---------- الخطط ---------- */
export async function notifyRep(repId, text, kind = "note", target = null) {
  await setDoc(doc(collection(db, "notifs")), { repId, managerId: state.me?.role === "supervisor" ? state.uid : "", text, kind, read: false, serverTime: serverTimestamp(), ...(target ? { target } : {}) });
  await pushOut(repId, kind === "plan" ? "Weekly plan" : "Message from manager", text, kind);
}
// تنظيف إشعارات بقت بتشاور على حاجة اتحذفت (خطة أو زيارات) — بنمسحها من المصدر
export async function dropNotifsFor({ planId = "", visitIds = [] } = {}) {
  try {
    const snaps = [];
    if (planId) snaps.push(await getDocs(query(collection(db, "notifs"), where("target.planId", "==", planId))));
    for (const vid of visitIds.slice(0, 10)) {
      snaps.push(await getDocs(query(collection(db, "notifs"), where("target.visits", "array-contains", String(vid)))));
    }
    const seen = new Set();
    for (const snap of snaps) {
      for (const d of snap.docs) {
        if (seen.has(d.id)) continue;
        seen.add(d.id);
        await deleteDoc(doc(db, "notifs", d.id)).catch(() => {});
      }
    }
  } catch (e) { /* الحذف الأساسي ميكملش يتوقف لو التنظيف فشل */ }
}

export async function approvePlan(id) { if (denyAct("plans", "approve")) return;
  await guardAction();
  const p = state.plans.get(id);
  await updateDoc(doc(db, "plans", id), { status: "approved", approvedAt: serverTimestamp(), approvedBy: state.uid });
  log("approve_plan", { planId: id });
  if (p) await notifyRep(p.repId, `The manager approved your plan for week ${id.split("_")[1] || ""}. You can start it now.`, "plan", { planId: id });
}
// اعتماد جزء من الخطة: أيام كاملة و/أو زيارات محددة. الحالة الكلية بتتحسب أوتوماتيك.
export async function approvePlanSelection(id, { days = [], visits = [] } = {}) { if (denyAct("plans", "approve")) return;
  await guardAction();
  const p = state.plans.get(id);
  if (!p) throw new Error("This plan is no longer available.");
  const daySet = new Set([...(p.approvedDays || []), ...days]);
  const visitSet = new Set([...(p.approvedVisitIds || []), ...visits]);
  const keys = Object.keys(p.days || {});
  let total = 0, approved = 0;
  for (const dk of keys) {
    const list = p.days[dk] || [];
    total += list.length;
    if (daySet.has(dk)) approved += list.length;
    else approved += list.filter(x => visitSet.has(`${dk}|${x.doctorId}`)).length;
  }
  if (!total) throw new Error("This plan has no visits to approve.");
  const all = approved >= total;
  await updateDoc(doc(db, "plans", id), {
    approvedDays: [...daySet],
    approvedVisitIds: [...visitSet],
    status: all ? "approved" : "submitted",
    partiallyApproved: !all && approved > 0,
    approvedCount: approved,
    approvedAt: serverTimestamp(),
    approvedBy: state.uid
  });
  log("approve_plan_parts", { planId: id, days: days.length, visits: visits.length, approved, total });
  if (p) await notifyRep(p.repId, all
    ? `The manager approved your whole plan for week ${id.split("_")[1] || ""}.`
    : `The manager approved ${approved} of ${total} visits in your plan for week ${id.split("_")[1] || ""}.`, "plan", { planId: id, days, visits });
  return { approved, total, all };
}

// رفض جزء من الخطة: اليوم أو زيارات معينة ترجع للمندوب للتعديل، والموافقات التانية بتفضل زي ما هي
export async function rejectPlanSelection(id, { days = [], visits = [] } = {}) { if (denyAct("plans", "approve")) return;
  await guardAction();
  const p = state.plans.get(id);
  if (!p) throw new Error("This plan is no longer available.");
  const rejDays = new Set([...(p.rejectedDays || []), ...days]);
  const rejVisits = new Set([...(p.rejectedVisitIds || []), ...visits]);
  const apprDays = new Set((p.approvedDays || []).filter(d => !rejDays.has(d)));
  const apprVisits = new Set((p.approvedVisitIds || []).filter(k => !rejVisits.has(k)));
  let total = 0, approved = 0;
  for (const dk of Object.keys(p.days || {})) {
    const list = p.days[dk] || [];
    total += list.length;
    if (apprDays.has(dk)) approved += list.length;
    else approved += list.filter(x => apprVisits.has(`${dk}|${x.doctorId}`)).length;
  }
  await updateDoc(doc(db, "plans", id), {
    rejectedDays: [...rejDays], rejectedVisitIds: [...rejVisits],
    approvedDays: [...apprDays], approvedVisitIds: [...apprVisits],
    status: "draft", partiallyApproved: approved > 0, approvedCount: approved,
    reopenedAt: serverTimestamp(), reopenedBy: state.uid
  });
  log("reject_plan_parts", { planId: id, days: days.length, visits: visits.length });
  const NAMES = { sat: "Saturday", sun: "Sunday", mon: "Monday", tue: "Tuesday", wed: "Wednesday", thu: "Thursday" };
  const what = days.length ? days.map(d => NAMES[d] || d).join(", ") : `${visits.length} visit${visits.length === 1 ? "" : "s"}`;
  if (p) await notifyRep(p.repId, `The manager returned ${what} in your plan for week ${id.split("_")[1] || ""} for editing. Fix it and resend.`, "plan", { planId: id, days, visits });
  return { approved, total };
}

export async function reopenPlan(id) { if (denyAct("plans", "approve")) return;
  await guardAction();
  const p = state.plans.get(id);
  await updateDoc(doc(db, "plans", id), { status: "draft", approvedVisits: null, reopenedAt: serverTimestamp(), reopenedBy: state.uid });
  log("reopen_plan", { planId: id });
  if (p) await notifyRep(p.repId, "The manager reopened your plan for editing. Review and resend it.", "plan", { planId: id });
}
export async function deletePlan(id) { if (denyAct("plans", "del")) return;
  await fast(deleteDoc(doc(db, "plans", id)));
  await dropNotifsFor({ planId: id });
  log("delete_plan", { planId: id });
}

/* ---------- الزيارات ---------- */
// مراجعة زيارة مشكوك في موقعها: تأكيد الموقع أو اعتماد الزيارة (حقل review إضافي فقط)
export async function reviewVisit(id, status, note = "") { if (denyAct("visits", "approve")) return;
  const st = ["confirmed", "approved", "rejected"].includes(status) ? status : "confirmed";
  await fast(updateDoc(doc(db, "visits", id), {
    review: { status: st, by: state.uid || "", byName: (state.me && state.me.name) || "", note: String(note || "").slice(0, 300), at: serverTimestamp() }
  }));
  log("review_visit", { visitId: id, status: st });
}

export async function deleteVisit(id) { if (denyAct("visits", "del")) return;
  await fast(deleteDoc(doc(db, "visits", id)));
  await dropNotifsFor({ visitIds: [id] });
  log("delete_visit", { visitId: id });
}

/* ---------- إشعارات المندوب ---------- */
export async function sendNote(repId, text) { if (denyAct("reps", "edit")) return;
  const t = (text || "").trim();
  if (!t) throw new Error("Write the note text");
  await setDoc(doc(collection(db, "notifs")), { repId, managerId: state.me?.role === "supervisor" ? state.uid : "", text: t, kind: "note", read: false, serverTime: serverTimestamp() });
  await pushOut(repId, "Message from manager", t, "note");
  log("send_note", { repId });
}

/* ---------- الصلاحيات (شاشة الأدمن) ---------- */
export async function listPerms() {
  const s = await getDocs(collection(db, "perms"));
  return new Map(s.docs.map((d) => [d.id, d.data()]));
}
// صلاحيات الدور: perms/role-manager · perms/role-rep (كل المستخدمين بيقروها)
export async function saveRolePerms(roleKey, data) {
  const k = roleKey === "rep" ? "rep" : "manager";
  await setDoc(doc(db, "perms", "role-" + k), { ...data, role: k, isRole: true, updatedAt: serverTimestamp(), updatedBy: state.uid }, { merge: true });
  log("save_role_perms", { role: k });
}
export async function savePerms(uid, data) {
  if (!uid) throw new Error("Select a user first");
  await setDoc(doc(db, "perms", uid), { ...data, updatedAt: serverTimestamp(), updatedBy: state.uid }, { merge: true });
  log("save_perms", { uid });
}
export async function clearPerms(uid) {
  if (!uid) throw new Error("Select a user first");
  await deleteDoc(doc(db, "perms", uid));
  log("clear_perms", { uid });
}

/* ---------- المنتجات ---------- */
export async function reloadProducts() {
  try { const s = await getDocs(collection(db, "products")); state.products = new Map(s.docs.map((d) => [d.id, { id: d.id, ...d.data() }])); notify(); } catch (e) {}
}
export async function saveProduct(name, id, opts = {}) { if (denyAct("ff-products", id ? "edit" : "add")) return;
  const n = (name || "").trim();
  if (!n || n.length > 80) throw new Error("Product name required (up to 80 chars)");
  if (id) { await fast(updateDoc(doc(db, "products", id), { name: n, updatedAt: serverTimestamp() })); }
  else {
    const ref = opts.id ? doc(db, "products", opts.id) : doc(collection(db, "products"));
    await fast(setDoc(ref, { name: n, createdAt: serverTimestamp() }));
    return ref.id;
  }
  log("save_product", { name: n });
}
export async function deleteProduct(id) { if (denyAct("ff-products", "del")) return; await fast(deleteDoc(doc(db, "products", id))); log("delete_product", { id }); }

/* ---------- v4.0: المنتج بيتحدّث في الشاشة فورًا ---------- */
export const newProductId = () => doc(collection(db, "products")).id;
export function productUpsert(rec) { if (denyAct("ff-products", "edit")) return;
  const before = state.products.get(rec.id) || null;
  state.products.set(rec.id, { ...(before || {}), ...rec });
  notify();
  return before;
}
export function productRestore(id, before) { if (denyAct("ff-products", "edit")) return;
  if (before) state.products.set(id, before); else state.products.delete(id);
  notify();
}

/* ---------- حذف مندوب ---------- */
// v2.86: ترتيب آمن — بنقرأ كل حاجة الأول، وبعدين حساب الدخول، وبعدين المستندات.
// لو أي خطوة فشلت، مفيش حاجة اتمسحت (أو الحساب اللي فشل بيتسجل في accounts وما بيتسيبش نص حذف)
export async function deleteRep(rep) { if (denyAct("reps", "del")) return;
  if (!rep || !rep.id) throw new Error("Rep not found");
  const uid = S(rep.authUid) || S(rep.id);
  const code = S(rep.code);
  const authEmail = S(rep.loginEmail) || repEmail(code || "");
  // 1) قراءة كل السجلات المربوطة، قبل أي حذف
  const [v, p, n, pf] = await Promise.all([
    refsWhere("visits", "repId", rep.id),
    refsWhere("plans", "repId", rep.id),
    refsWhere("notifs", "repId", rep.id),
    refsWhere("profiles", "repId", rep.id)
  ]);
  const seen = new Set();
  const all = [...v, ...p, ...n, ...pf, doc(db, "users", rep.id)];
  if (rep.authUid) all.push(doc(db, "profiles", rep.authUid));
  if (code) all.push(doc(db, "loginIndex", code));
  const docs = all.filter((r) => { const k = r.path; if (seen.has(k)) return false; seen.add(k); return true; });
  // 2) حساب الدخول الأول: لو الخدمة رجعت فشل بنوقف قبل ما نمسح أي مستند
  const auth = await removeAuthLogin({ uid, email: authEmail });
  if (auth === "failed") throw new Error("Could not remove this login account (the deletion service refused it). Nothing was deleted. Try again, or delete the account from Firebase Console → Authentication.");
  // 3) بعد كده المستندات كلها — أي فشل بيترجع كخطأ صريح
  try { await commitDeletes(docs); } catch (e) {
    throw new Error("The login was handled but some records could not be deleted: " + ((e && e.message) || e));
  }
  log("delete_rep", { repId: rep.id, code, auth });
  return { auth, loginEmail: authEmail };
}
// حذف بيانات تجريبية (زيارات/خطط) بمعرّفاتها — دفعات 400، من غير أي لمس للأطباء أو الموظفين
export async function deleteTestDocs(visitIds = [], planIds = []) {
  const jobs = [];
  const batchDel = (col, ids) => {
    const b = writeBatch(db);
    ids.forEach((id) => b.delete(doc(db, col, id)));
    return b.commit();
  };
  for (let i = 0; i < visitIds.length; i += 400) jobs.push(batchDel("visits", visitIds.slice(i, i + 400)));
  for (let i = 0; i < planIds.length; i += 400) jobs.push(batchDel("plans", planIds.slice(i, i + 400)));
  await Promise.all(jobs);
  log("delete_test_docs", { visits: visitIds.length, plans: planIds.length });
  return { visits: visitIds.length, plans: planIds.length };
}
// قائمة الزيارات والخطط الأقدم من تاريخ معيّن (من السيرفر، مش من الذاكرة)
export async function testDocsBefore(dayKey) {
  const [vs, ps] = await Promise.all([
    getDocs(query(collection(db, "visits"), where("dayKey", "<", dayKey))),
    getDocs(query(collection(db, "plans"), where("weekStart", "<", dayKey)))
  ]);
  // فلتر إضافي محليًا بنفس الشرط (حماية من أي اختلاف في المقارنة)
  return {
    visits: vs.docs.map((d) => ({ id: d.id, dayKey: S(d.data().dayKey), doctorName: S(d.data().doctorName), repName: S(d.data().repName) }))
      .filter((v) => v.dayKey && v.dayKey < dayKey),
    plans: ps.docs.map((d) => ({ id: d.id, weekStart: S(d.data().weekStart), repName: S(d.data().repName), status: S(d.data().status) }))
      .filter((p) => p.weekStart && p.weekStart < dayKey)
  };
}
// حذف حساب دخول يتيم (مالوش سجل موظف): بعد التأكد إنه مش مربوط بأي دكتور أو زيارة أو خطة.
// بيحذف مستند users + profiles بس. حساب الدخول نفسه في Firebase Authentication بيتشال من الكونسول.
export async function removeOrphanRep(rep) { if (denyAct("reps", "del")) return;
  const prof = await getDoc(doc(db, "profiles", rep.authUid || rep.id)).catch(() => null);
  const role = prof && prof.exists() ? String(prof.data().role || "") : "";
  if (role === "manager" || role === "supervisor") throw new Error("This is a manager account, not a rep account");
  const [d, v, p] = await Promise.all([
    getDocs(query(collection(db, "doctors"), where("repId", "==", rep.id))),
    getDocs(query(collection(db, "visits"), where("repId", "==", rep.id))),
    getDocs(query(collection(db, "plans"), where("repId", "==", rep.id)))
  ]);
  const linked = d.size + v.size + p.size;
  if (linked) throw new Error(`Still linked: ${d.size} doctor(s), ${v.size} visit(s), ${p.size} plan(s)`);
  const b = writeBatch(db);
  b.delete(doc(db, "users", rep.id));
  if (rep.authUid && rep.authUid !== rep.id) b.delete(doc(db, "profiles", rep.authUid));
  b.delete(doc(db, "profiles", rep.id));
  await b.commit();
  log("remove_orphan_rep", { repId: rep.id, code: rep.code });
  return true;
}

/* ---------- v2.78: حسابات الدخول اللي ملهاش سجل موظف (داتا قديمة/تجريبية) ---------- */
// الأرقام الحقيقية من السيرفر قبل الحذف: أطباء/زيارات/خطط/إشعارات مربوطة بالحساب
// (شاشة «تعيين فريق المشرف» بتقرا حسابات الدخول، فحساب مالوش سجل موظف كان بيظهر كأنه مندوب)
export async function repLinksOf(repId) {
  if (!repId) return { doctors: 0, visits: 0, plans: 0, notifs: 0, total: 0 };
  const one = async (col) => { try { const s = await getDocs(query(collection(db, col), where("repId", "==", repId))); return s.size; } catch (e) { return 0; } };
  const [doctors, visits, plans, notifs, reqs] = await Promise.all([one("doctors"), one("visits"), one("plans"), one("notifs"), one("employeeRequests")]);
  // v2.95: الطلبات بتحمل كود المندوب، فبتتحسب بيانات وبتمسح معاه
  return { doctors, visits, plans, notifs, requests: reqs, total: doctors + visits + plans + notifs + reqs };
}
// حذف حساب مندوب مالوش سجل موظف: users + profiles + loginIndex + خريطة الدخول، عشان مفيش كود يفضل شغال.
// لو الحساب عليه سجلات، لازم opts.withData = true (الشاشة بتوري الأرقام وتأخد موافقة صريحة الأول).
// الأطباء بيفضلوا في شاشة الأطباء، بيتشال منهم اسم المندوب بس عشان يظهروا «بدون مندوب».
export async function removeRepAccount(rep, opts = {}) { if (denyAct("reps", "del")) return;
  if (!rep || !rep.id) throw new Error("Rep account not found");
  const prof = await getDoc(doc(db, "profiles", rep.authUid || rep.id)).catch(() => null);
  const role = prof && prof.exists() ? String(prof.data().role || "").trim().toLowerCase() : "";
  if (role === "manager" || role === "supervisor") throw new Error("This is a manager account, not a rep account");
  const links = await repLinksOf(rep.id);
  if (links.total && !opts.withData) { const e = new Error("This account still has records"); e.links = links; throw e; }
  const first = writeBatch(db);
  first.delete(doc(db, "users", rep.id));
  if (rep.code) first.delete(doc(db, "loginIndex", rep.code));
  first.delete(doc(db, "profiles", rep.id));
  if (rep.authUid && rep.authUid !== rep.id) first.delete(doc(db, "profiles", rep.authUid));
  await first.commit();
  await removeLoginMapping(rep.code).catch(() => false);
  // v2.78: حساب الدخول نفسه في Firebase Authentication — من غيره البريد يفضل محجوز
  // فالحساب الجديد بنفس الكود بياخد عنوان بلاحقة، وعدد الحسابات بيكبر من غير داعي.
  const loginEmail = S(rep.loginEmail) || repEmail(rep.code || "");
  const authUid = S(rep.authUid) || rep.id;
  let auth = await removeAuthLogin({ uid: authUid, email: loginEmail });
  if (auth === "no-access") auth = await disableAuthAccount(authUid).catch(() => "failed");
  if (links.total) {
    const [v, p, n, rq] = await Promise.all([refsWhere("visits", "repId", rep.id), refsWhere("plans", "repId", rep.id), refsWhere("notifs", "repId", rep.id), refsWhere("employeeRequests", "repId", rep.id)]);
    await commitDeletes([...v, ...p, ...n, ...rq]);
    const docs = await getDocs(query(collection(db, "doctors"), where("repId", "==", rep.id))).catch(() => null);
    if (docs && docs.size) for (const part of chunk(docs.docs, 400)) {
      const b = writeBatch(db);
      part.forEach((d) => b.update(doc(db, "doctors", d.id), { repId: null, repName: "", repCode: "", empId: "", managerId: "" }));
      await b.commit();
    }
  }
  log("remove_rep_account", { repId: rep.id, code: rep.code || "", links: links.total });
  return { ...links, auth, loginEmail };
}
/* ---------- v2.81: ابدأ من جديد — مسح كل بيانات البرنامج ---------- */
// كل حاجة البرنامج بيكتبها. settings و devices مستندات مفردة، والباقي مجموعات.
export const RESET_COLLECTIONS = [
  "employees", "managers", "teams", "products", "doctors", "visits", "plans", "visitPlans",
  "notifs", "outbox", "employeeRequests", "logs", "loginIndex", "accounts", "perms",
  "managerDirectory", "profiles", "users", "devices", "settings"
];
// حساب المدير العام اللي فاتح دلوقتي بيفضل موجود — من غيره مايقدرش يدخل تاني
const resetKeep = () => String(state.uid || "");

// v2.81: كود تأكيد «ابدأ من جديد» — رقم، الافتراضي 8520، والمدير العام بيغيّره من الإعدادات.
// محفوظ في settings/reset، وقراءته للمدير العام بس (القواعد). الكود مايتعرضش في شاشة المسح.
export const DEFAULT_RESET_CODE = "8520";
export async function loadResetCode() {
  const s = await getDocFromServer(doc(db, "settings", "reset"));
  const v = s.exists() ? S((s.data() || {}).code) : "";
  return /^\d{4,8}$/.test(v) ? v : DEFAULT_RESET_CODE;
}
export async function saveResetCode(code) { if (denyAct("settings", "edit")) return;
  if (state.me?.role !== "manager") throw new Error("Only the general manager can change this code");
  const v = String(code == null ? "" : code).trim();
  if (!/^\d{4,8}$/.test(v)) throw new Error("The code must be 4 to 8 digits");
  await setDoc(doc(db, "settings", "reset"), { code: v, updatedAt: serverTimestamp() }, { merge: true });
  return v;
}

// قراءة كل حاجة من السيرفر الأول من غير أي حذف. أي قراءة تفشل = استثناء، ومفيش أي حذف خالص.
export async function resetPreview() {
  if (state.me?.role !== "manager") throw new Error("Only the general manager can reset the data");
  const out = [];
  for (const col of RESET_COLLECTIONS) {
    const snap = await getDocsFromServer(collection(db, col));
    out.push({ col, docs: snap.docs.map((d) => ({ id: d.id, ...d.data() })) });
  }
  return out;
}
// الأرقام اللي هتظهر في التحذير: كل مستند هيتشال فعلاً
export function resetCounts(plan) {
  const keep = resetKeep();
  return (plan || []).map(({ col, docs }) => ({
    col,
    count: (docs || []).filter((d) => !(keep && d.id === keep && (col === "users" || col === "profiles" || col === "accounts"))).length
  }));
}
// حسابات الدخول اللي البرنامج عمله: بنجمع بريدها وباسوردها قبل الحذف عشان نقدر نشيلها من Firebase
function resetAuthTargets(plan) {
  const keep = resetKeep(), out = [];
  const docsOf = (c) => ((plan || []).find((p) => p.col === c) || { docs: [] }).docs || [];
  for (const u of docsOf("users")) {
    if (u.id === keep) continue;
    const email = S(u.loginEmail) || repEmail(S(u.code));
    if (email) out.push({ uid: u.id, email, code: S(u.code) });
  }
  for (const p of docsOf("profiles")) {
    if (p.id === keep) continue;
    if (String(p.role || "").trim().toLowerCase() === "rep") continue; // اتاخد من users
    const email = S(p.email);
    if (email) out.push({ uid: p.id, email, code: S(p.code) });
  }
  return out;
}

// التنفيذ: دفعات 400 مستند، تقدّم بيتحدّث بعد كل دفعة، وبعد الفايرستور بنشيل حسابات الدخول اللي نقدر عليها
export async function resetAllData(plan, onStep = () => {}) { if (denyAct("settings", "edit")) return;
  if (state.me?.role !== "manager") throw new Error("Only the general manager can reset the data");
  const keep = resetKeep();
  const targets = resetAuthTargets(plan);
  const total = resetCounts(plan).reduce((n, x) => n + x.count, 0);
  let done = 0;
  const removed = [];
  for (const { col, docs } of plan || []) {
    const ids = (docs || []).map((d) => d.id)
      .filter((id) => !(keep && id === keep && (col === "users" || col === "profiles" || col === "accounts")));
    if (!ids.length) { removed.push({ col, count: 0 }); continue; }
    for (const part of chunk(ids, 400)) {
      const b = writeBatch(db);
      part.forEach((id) => b.delete(doc(db, col, id)));
      await b.commit();
      done += part.length;
      onStep({ col, done, total });
    }
    removed.push({ col, count: ids.length });
  }
  // حسابات Firebase Authentication: الباسورد المعروف بس. اللي مايتشالش بيتقال صريح في الملخص.
  const authFailed = [];
  for (const t of targets) {
    let st = "no-access";
    try { st = await removeAuthLogin({ uid: t.uid, email: t.email }); } catch (e) { st = "failed"; }
    if (st !== "deleted") authFailed.push({ code: t.code });
  }
  return { removed, total, authFailed };
}

/* ---------- v2.78: صورة كاملة لكل مستندات الحسابات (شاشة إدارة الحسابات) ---------- */
// بترجع كل المندوبين (users) وكل حسابات المديرين (profiles) وسجلات الموظفين والفرق،
// عشان الشاشة تعرض الحقيقة كلها وتسمح بحذف فعلي لأي حساب — ومن غير ما نمسح كل حاجة.
export async function accountInventory() {
  const read = async (col) => { try { return (await getDocs(collection(db, col))).docs.map((d) => ({ id: d.id, ...d.data() })); } catch (e) { return []; } };
  const [users, profiles, employees, teams] = await Promise.all([read("users"), read("profiles"), read("employees"), read("teams")]);
  const profOf = (uid) => profiles.find((p) => p.id === uid) || null;
  const reps = users.map((u) => {
    const p = profOf(S(u.authUid) || u.id) || profOf(u.id);
    return { ...u, id: u.id, role: p ? String(p.role || "rep").trim().toLowerCase() : "rep", hasProfile: !!p, loginEmail: S(u.loginEmail) || repEmail(S(u.code)) };
  });
  const managers = profiles
    .filter((p) => ["manager", "supervisor"].includes(String(p.role || "").trim().toLowerCase()))
    .map((p) => ({ uid: p.id, name: S(p.name), code: S(p.code).toUpperCase(), email: S(p.email), role: String(p.role || "").trim().toLowerCase(), pwDefault: p.pwDefault !== false, blocked: p.loginBlocked === true }));
  return { reps, managers, employees, teams };
}
/* ---------- v4.5: بقايا سجلات الحسابات (مستندات مالهاش حساب حقيقي) ---------- */
// accounts/{uid} بيتكتب لكل حساب دخول اتولد. الحسابات اللي اتشالت قبل الـWorker كانت بتسيب مستندها،
// فبقى فيه مستندات يتيمه. الدالتين دول بيعدّوها وبيشيلوها (والزرار بيختفي لوحده لما العدد يبقى صفر).
export async function accountLeftovers() {
  const [acc, users, profiles] = await Promise.all([
    getDocsFromServer(collection(db, "accounts")),
    getDocsFromServer(collection(db, "users")),
    getDocsFromServer(collection(db, "profiles"))
  ]);
  const live = new Set([...users.docs.map((d) => d.id), ...profiles.docs.map((d) => d.id)]);
  const all = acc.docs.map((d) => ({ id: d.id, code: S((d.data() || {}).code).toUpperCase() }));
  const leftovers = all.filter((a) => !live.has(a.id));
  return { total: all.length, leftovers };
}
// بيحذف حساب الدخول من Firebase الأول، وبعدين مستنده — بس لو الحذف نجح أو الحساب مش موجود.
export async function purgeAccountLeftovers(onStep) { if (denyAct("settings", "edit")) return;
  const { leftovers } = await accountLeftovers();
  let removed = 0, kept = 0, stopped = "";
  for (const a of leftovers) {
    const st = await deleteAuthAccount(a.id).catch(() => "failed");
    if (st === "not-configured") { stopped = "not-configured"; break; }
    if (st === "deleted" || st === "disabled") {
      try { await deleteDoc(doc(db, "accounts", a.id)); removed += 1; }
      catch (e) { kept += 1; }
    } else kept += 1;
    if (onStep) { try { onStep(removed + kept, leftovers.length); } catch (e) {} }
  }
  log("purge_account_leftovers", { removed, kept });
  return { removed, kept, stopped, total: leftovers.length };
}

/* ---------- v5.0: تنظيف المخلفات (devices / loginIndex / notifs / outbox / logs) ---------- */
// بيعدّ بس ومش بيمسح حاجة. المسح بيحصل بعد تأكيد من المدير العام، ومحدود بالفئات دي بس.
export const DB_WINDOWS = { notifs: 90, outbox: 30, logs: 180 };
const tsOf = (v) => {
  try {
    if (!v) return 0;
    if (typeof v.toDate === "function") return v.toDate().getTime();
    if (typeof v.seconds === "number") return v.seconds * 1000;
    if (typeof v === "number") return v;
    const t = new Date(v).getTime();
    return isNaN(t) ? 0 : t;
  } catch (e) { return 0; }
};
const olderThan = (days) => Timestamp.fromDate(new Date(Date.now() - days * 86400000));

export async function dbJunkScan() {
  const [devSnap, idxSnap, usersSnap, profSnap, notifsSnap, outboxSnap, logsSnap] = await Promise.all([
    getDocs(collection(db, "devices")).catch(() => null),
    getDocs(collection(db, "loginIndex")).catch(() => null),
    getDocs(collection(db, "users")).catch(() => null),
    getDocs(collection(db, "profiles")).catch(() => null),
    getDocs(query(collection(db, "notifs"), where("serverTime", "<", olderThan(DB_WINDOWS.notifs)))).catch(() => null),
    getDocs(query(collection(db, "outbox"), where("createdAt", "<", olderThan(DB_WINDOWS.outbox)))).catch(() => null),
    getDocs(query(collection(db, "logs"), where("serverTime", "<", olderThan(DB_WINDOWS.logs)))).catch(() => null)
  ]);

  // devices: بنحتفظ بأحدث رمز لكل (مستخدم + متصفح/جهاز)، والباقي رموز قديمة اتبدلت
  const live = new Set([...(usersSnap ? usersSnap.docs : []).map((d) => d.id), ...(profSnap ? profSnap.docs : []).map((d) => d.id)]);
  const groups = new Map();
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
    arr.forEach((x) => {
      const dead = !live.has(x.uid);            // جهاز لحساب اتحذف خلاص
      if (dead || x.id !== keep.id) devices.push(x.id);
    });
  });

  // loginIndex: التوأم بحروف صغيرة اللي ليه نسخة بحروف كبيرة
  const ids = new Set((idxSnap ? idxSnap.docs : []).map((d) => d.id));
  const loginIndex = [];
  (idxSnap ? idxSnap.docs : []).forEach((d) => {
    const up = d.id.toUpperCase();
    if (d.id !== up && ids.has(up)) loginIndex.push(d.id);
  });

  const pick = (snap) => (snap ? snap.docs.map((d) => d.id) : []);
  const notifs = pick(notifsSnap), outbox = pick(outboxSnap), logs = pick(logsSnap);
  return { devices, loginIndex, notifs, outbox, logs, total: devices.length + loginIndex.length + notifs.length + outbox.length + logs.length };
}

export async function dbJunkRun(plan, onStep) { if (denyAct("settings", "edit")) return;
  const groups = [
    ["devices", plan.devices], ["loginIndex", plan.loginIndex],
    ["notifs", plan.notifs], ["outbox", plan.outbox], ["logs", plan.logs]
  ];
  const out = { devices: 0, loginIndex: 0, notifs: 0, outbox: 0, logs: 0 };
  let done = 0;
  const total = plan.total || 0;
  for (const [col, list] of groups) {
    for (const part of chunk(list || [], 400)) {
      const b = writeBatch(db);
      part.forEach((id) => b.delete(doc(db, col, id)));
      await b.commit();
      out[col] += part.length;
      done += part.length;
      if (onStep) { try { onStep(done, total); } catch (e) {} }
    }
  }
  log("cleanup_junk", out);
  return out;
}

/* ---------- v2.80: تنظيف تلقائي آمن من غير أي زرار ---------- */
// أول ما المدير العام يفتح البرنامج. القواعد اللي بيمشي عليها:
//  1) مايحذفش غير حساب البرنامج هو اللي عمله (عنده سجل في accounts، أو بريد دخوله الداخلي)
//     وبقى مالهوش سجل موظف. أي حساب تاني مايتلمسش أوتوماتيك؛ بيبقى مش ظاهر كمندوب وبس.
//  2) كل قراءة من السيرفر (مش كاش). أي فشل في أي قراءة = مفيش حذف خالص في الجلسة دي.
//  3) لو سجلات الموظفين رجعت فاضية وفيه حسابات دخول = مفيش حذف (قراءة ناقصة مش دليل).
//  4) الحذف بيتحدد بالـ uid (معرّف ثابت) مش بالكود، فإعادة استخدام كود مش بتربط سجل قديم بموظف جديد.
let sweepDone = false, sweepBusy = false;
// كاش قصير لنتائج الاستعلامات (٦٠ ثانية) — بيتفضى مع أي تغيير بيانات، فالأرقام ما بتتأثرش
const qCache = new Map();
const SWEEP_KEY = "pt-sweep-day";
export function lastSweepDay() { try { return localStorage.getItem(SWEEP_KEY) || ""; } catch (e) { return ""; } }
// autoSweep: قراءة ٨ كوليكشنات كاملة — عشان كده بقت مرة واحدة في اليوم، أو من زرار في الإعدادات
export async function autoSweep(opts = {}) {
  const force = !!(opts && opts.force);
  if (sweepBusy || sweepDone) return null;
  if (!state.uid || state.me?.role !== "manager") return null;
  if (!force && lastSweepDay() === dayKeyOf()) return null;
  sweepBusy = true;
  try {
    let emps, users, profiles, registry, mgrs, busy = [];
    try {
      const [e, u, p, a, m, v, pl, nf] = await Promise.all([
        getDocsFromServer(collection(db, "employees")),
        getDocsFromServer(collection(db, "users")),
        getDocsFromServer(collection(db, "profiles")),
        getDocsFromServer(collection(db, "accounts")),
        getDocsFromServer(collection(db, "managers")),
        getDocsFromServer(collection(db, "visits")),
        getDocsFromServer(collection(db, "plans")),
        getDocsFromServer(collection(db, "notifs"))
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
    // سجلات دخول موجودة وسجل accounts فاضي = قراءة مش كاملة، منعملش أي حاجة
    // موظفين فاضيين وحسابات موجودة = غالبًا قراءة ناقصة، منعملش أي حاجة
    const plan = sweepPlan({ employees: emps, users, profiles, registry, managers: mgrs, selfUid: state.uid, busy });
    if (plan.skip) { console.warn("auto sweep skipped:", plan.skip); return null; }
    let removed = 0, failed = 0;
    for (const t of plan.targets) {
      try {
        if (t.kind === "rep") await removeRepAccount(normRep(t.doc.id, t.doc));
        else {
          // v2.88: لو المدير اليتيم عليه مناديب، بننقلهم للحساب الحقيقي الأول — ولو النقل فشل ما بنحذفوش
          if (t.reassignTo) {
            const mine = users.filter((u) => String(u.managerId || "") === String(t.doc.id || ""));
            for (const u of mine) await setRepManager(u.id, t.reassignTo);
          }
          await removeManagerAccount(t.doc);
        }
        removed += 1;
      } catch (e) { failed += 1; console.warn("auto sweep", t.doc.code || t.doc.name, e); }
    }
    // v2.84: أي باسورد قديم مكتوب على السجلات (defaultPw / pwCurrent / pwSource / loginPw) بيتشال.
    // التطبيق بقى بيحتفظ بالباسورد المؤقت في accounts بس (قراءة المدير العام وحده).
    const legacy = [];
    const hasLegacy = (d) => d && ("defaultPw" in d || "pwCurrent" in d || "pwSource" in d || "loginPw" in d);
    for (const u of users) if (hasLegacy(u)) legacy.push(doc(db, "users", u.id));
    for (const p of profiles) if (hasLegacy(p)) legacy.push(doc(db, "profiles", p.id));
    for (const m of mgrs) if (hasLegacy(m)) legacy.push(doc(db, "managers", m.id));
    // v3.2: مفيش أي باسورد بيتخزن في القاعدة خلاص. الباسوردات القديمة اللي كانت مكتوبة
    // (على السجلات أو في accounts/tempPw) بتتشال كلها أول ما الداشبورد يتفتح.
    for (const part of chunk(legacy, 400)) {
      const lb = writeBatch(db);
      part.forEach((ref) => lb.update(ref, { defaultPw: deleteField(), pwCurrent: deleteField(), pwSource: deleteField(), loginPw: deleteField() }));
      try { await lb.commit(); } catch (e) { console.warn("password field cleanup", e); }
    }
    for (const t of registry) {
      if (!("tempPw" in (t.data() || {}))) continue;
      try { await updateDoc(doc(db, "accounts", t.id), { tempPw: deleteField() }); } catch (e) { /* القواعد/الشبكة */ }
    }
    sweepDone = true;
    try { localStorage.setItem(SWEEP_KEY, dayKeyOf()); } catch (e) {}
    // v2.85: الحسابات المؤهلة اللي عليها بيانات بتتعرض في سطر واحد بدل ما تتشال
    const kept = (plan.kept || []).map((k) => S(k.code)).filter(Boolean);
    if (removed || failed || kept.length) {
      notify();
      try { window.dispatchEvent(new CustomEvent("pt-swept", { detail: { removed, failed, kept } })); } catch (e) {}
    }
    return { removed, failed };
  } finally { sweepBusy = false; }
}

// v2.82: حذف حساب مدير (بروفايل) مالهوش سجل في Field Force → Managers:
// البروفايل + الدليل + حساب Firebase Authentication (بالباسورد المعروف) + سجل accounts
async function removeManagerAccount(profile) {
  const uid = String(profile.id || "");
  const email = S(profile.email);
  await writeSupervisor(uid, "delete");
  const auth = await removeAuthLogin({ uid, email });
  log("remove_orphan_manager", { uid, auth });
  return { auth };
}

/* ---------- v2.80: سجل واحد لكل حساب البرنامج عمله ---------- */
// accounts/{uid} = معرّف غير سري بس (uid + البريد الداخلي + الكود + الدور).
// v4.1: مفيش باسورد ولا توكن في أي مستند. الحذف بيمشي على خدمة الحذف بالـuid،
// والحساب اللي الخدمة ما قدرتش تشيله بيتسجل pendingRemoval عشان يبان في شاشة الحسابات.
export async function staleAccounts() {
  const read = async (c) => { try { return (await getDocsFromServer(collection(db, c))).docs.map((d) => ({ id: d.id, ...d.data() })); } catch (e) { return null; } };
  const [reg, users, profiles] = await Promise.all([read("accounts"), read("users"), read("profiles")]);
  if (!reg || !users || !profiles) return [];
  const live = new Set();
  users.forEach((u) => { live.add(u.id); if (S(u.authUid)) live.add(S(u.authUid)); });
  profiles.forEach((p) => live.add(p.id));
  return reg.filter((t) => !live.has(t.id)).map((t) => ({ uid: t.id, email: S(t.email), code: S(t.code) }));
}
// تنظيف البيانات اليتيمة: كل ما لا ينتمي لمندوب أو طبيب موجود الآن
export async function cleanupData(onStep = () => {}) {
  const ids = async col => new Set((await getDocs(collection(db, col))).docs.map(d => d.id));
  onStep("Reading reps and doctors...");
  const reps = await ids("users"), docs = await ids("doctors");
  const counts = { plans: 0, plansFixed: 0, visits: 0, notifs: 0, logs: 0 };
  onStep("Plans...");
  const dels = [], ups = [];
  (await getDocs(collection(db, "plans"))).docs.forEach(x => {
    const p = x.data();
    if (!reps.has(p.repId)) { dels.push(doc(db, "plans", x.id)); counts.plans++; return; }
    const days = {}; let hit = false;
    Object.entries(p.days && typeof p.days === "object" ? p.days : {}).forEach(([k, arr]) => { if (!Array.isArray(arr)) { hit = true; return; } const keep = arr.filter(i => i && docs.has(i.doctorId)); if (keep.length !== arr.length) hit = true; days[k] = keep; });
    if (!hit) return;
    if (hasItems(days)) { ups.push([doc(db, "plans", x.id), days]); counts.plansFixed++; } else { dels.push(doc(db, "plans", x.id)); counts.plans++; }
  });
  onStep("Visits...");
  (await getDocs(collection(db, "visits"))).docs.forEach(x => { const v = x.data(); if (!reps.has(v.repId) || !docs.has(v.doctorId)) { dels.push(doc(db, "visits", x.id)); counts.visits++; } });
  onStep("Notifications and log...");
  (await getDocs(collection(db, "notifs"))).docs.forEach(x => { if (!reps.has(x.data().repId)) { dels.push(doc(db, "notifs", x.id)); counts.notifs++; } });
  (await getDocs(collection(db, "logs"))).docs.forEach(x => { dels.push(doc(db, "logs", x.id)); counts.logs++; });
  onStep("Cleaning...");
  await commitDeletes(dels);
  for (const [r, days] of ups) await updateDoc(r, { days });
  return counts;
}

export async function recentLogs(n = 60) {
  const { orderBy, limit } = await import("./shared-fb.js");
  const s = await getDocs(query(collection(db, "logs"), orderBy("serverTime", "desc"), limit(n)));
  return s.docs.map(d => ({ id: d.id, ...d.data() }));
}

// هوية الشركة
export async function initBranding() { try { state.branding = await loadBranding(); } catch (e) {} }
// قائمة أسماء المديرين التي يختار منها المندوب في الزيارة المزدوجة
export async function updateBranding(data) { if (denyAct("settings", "edit")) return; state.branding = await writeBranding(data); log("save_branding", { name: state.branding.name }); return state.branding; }
