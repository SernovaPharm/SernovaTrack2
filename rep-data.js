import { confirmServerSave } from "./shared-save-confirm.js?v=6.370";
import { currentProducts, MANAGER_DIRECTORY, readManagerDirectory, managerValue, productNameKey } from "./shared-manager-roster.js?v=6.370";
import { auth, db } from "./shared-firebase-config.js?v=6.370";
import { loadBranding } from "./shared-branding.js?v=6.370";
import {
  collection, doc, getDoc, getDocFromServer, getDocsFromServer, setDoc, query, where, onSnapshot, writeBatch, serverTimestamp, deleteDoc, updateDoc,
  signInWithEmailAndPassword, createUserWithEmailAndPassword, signOut, onAuthStateChanged, updatePassword, reauthenticateWithCredential, EmailAuthProvider, deleteUser
} from "./shared-fb.js?v=6.370";
import { drName, stripDr, drDays, normCode, repEmail, recordCodeOf, looksLikeLoginCode, looksLikeRecordCode, doctorId, evalLocation, dayKeyOf, isoNow, planItems, S, validDayKey, serverDayKey, serverIso } from "./shared-utils.js?v=6.370";
// v2.76: الكود العادي → البريد الحقيقي (خريطة الدخول العامة + البريد العادي + لواحق قديمة)
import { emailsForCode, readLoginMap, mappedEmail } from "./shared-login-map.js?v=6.370";
import { geoOf, computeRisk } from "./shared-risk.js?v=6.370";
import { nativeMockFacts } from "./rep-gps.js?v=6.370";
import { MATCH_RADIUS_M, APP_ONLY_TITLE, APP_ONLY_MSG, APP_ONLY_EN } from "./shared-constants.js?v=6.370";
import { REQUEST_COLLECTION } from "./shared-work-requests.js?v=6.370";
import { guardAction } from "./shared-updater.js?v=6.370";
import { can as canPerm, areaOk as areaOkPerm } from "./shared-perms.js?v=6.370";
import { pushPermission, existingToken } from "./shared-push.js?v=6.370";
// v2.74: تغيير الباسورد من مسار Firebase REST بتوكن الجلسة + قاعدة الباسورد الافتراضي
import { changeOwnPassword, passwordProblem, isDefaultPassword, passwordWorks, PASSWORD_MIN } from "./shared-password.js?v=6.370";

export const state = { uid: null, repId: null, push: { ok: false, rid: "", at: 0 }, perms: null, branding: { name: 'PharmaTrack', logo: '' }, rep: null, doctors: new Map(), plans: new Map(), visits: [], products: [], notifs: [], requests: [], managers: [], managerDirectoryReady: false, productsReady: false, listeners: [], ready: { d: false, p: false, v: false }, sources: {}, refreshing: false, lastSynced: null, requestsError: null, setupProblem: "" };
const subs = new Set();
export function subscribe(fn) { subs.add(fn); return () => subs.delete(fn); }
// كتابة سريعة: الواجهة تتحدّث فورًا from الذاكرة الmحلية,  والأخطاء الحقيقية (صلاحيات) mا زالت تظهر
// الحساب بيتقفل بس لو حالته مكتوبة صريح كموقوفة. حقل ناقص أو فاضي = الحساب شغال.
const BLOCKED = new Set(["inactive", "stopped", "suspended", "disabled", "blocked", "paused", "off", "deleted", "disabled "]);
const isBlocked = (d) => { if (!d) return false; if (d.active === false) return true; const st = String(d.status == null ? "" : d.status).trim().toLowerCase(); return !!st && BLOCKED.has(st); };
// بيرجع سجل المندوب (users) من غير ما يشترط وجود profile
const repDocOf = async (u) => {
  if (!u) return null;
  const p = await getDoc(doc(db, "profiles", u.uid)).catch(() => null);
  const pd = p && p.exists() ? p.data() : null;
  if (pd && pd.role && pd.role !== "rep") return { pd, role: pd.role, snap: null };
  const repId = (pd && pd.repId) || u.uid;
  let r = await getDoc(doc(db, "users", repId)).catch(() => null);
  if ((!r || !r.exists()) && repId !== u.uid) r = await getDoc(doc(db, "users", u.uid)).catch(() => null);
  // v2.92: حساب ناقص الإعداد (مفيش بروفايل أو دوره غلط) = كل كتابة بتترفض من القواعد.
  // لازم نقولها للمندوب بدل ما يلف في شاشات بتفشل في صمت.
  state.setupProblem = !pd
    ? "Your account has no role record, so the server refuses everything you save. Ask the manager to save your record again in Employees."
    : (pd.role && String(pd.role).trim().toLowerCase() !== "rep"
        ? `Your account is set up as "${pd.role}", not a rep. Ask the manager to fix it.`
        : "");
  return { pd, role: pd && pd.role ? pd.role : "rep", snap: r && r.exists() ? r : null };
};
const fast = (p, ms = 1200) => Promise.race([p, new Promise(r => setTimeout(() => r("queued"), ms))]);
function notify() { subs.forEach(f => f()); }
// v6.0: تحديث الشاشة من موديولات تانية (وضع المدير)
export const bump = () => notify();

/* ---------- Permissions ---------- */
export const can = (g, k) => canPerm(state.perms, g, k);
export const areaAllowed = (a) => areaOkPerm(state.perms, a);

/* ---------- Sign-in ---------- */
// قفل mؤقت بعد الmحاولات الغلط (حmاية إضافية فوق حد Firebase نفسه)
const LKEY = c => "pt-lock-" + c;
const lockState = c => { try { return JSON.parse(localStorage.getItem(LKEY(c)) || '{"n":0,"until":0}'); } catch (e) { return { n: 0, until: 0 }; } };
function lockCheck(c) {
  /* 6.348: no attempt counter and no wait message on the rep login.
     A manager reset must let the rep sign in at once, so the local lock never blocks a try. */
  try { localStorage.removeItem(LKEY(c)); } catch (e) {}
}
function lockFail(c) {
  const s = lockState(c); s.n = (s.n || 0) + 1;
  if (s.n >= 5) s.until = Date.now() + (s.n < 10 ? 30000 : s.n < 15 ? 120000 : 300000);
  try { localStorage.setItem(LKEY(c), JSON.stringify(s)); } catch (e) {}
}
const lockReset = c => { try { localStorage.removeItem(LKEY(c)); } catch (e) {} };

// القيمة القديمة الافتراضية — بتُستخدم فقط لكشف الحسابات القديمة اللي لسه على نفس الباسورد
// وإجبارها تغيّره عند أول دخول. مفيش أي حساب جديد بيتعمل بيها (بقى عشوائي من لوحة التحكم).
export const DEFAULT_PIN = "12345678";
let recNow = null;      // سجل المندوب اللي دخل بيه دلوقتي (مقارنة الباسورد الافتراضي)
// علاmة على الجهاز: الحساب ده دخل بالباسورد الافتراضي ولسه mغيّرهاش.
// بتخلي الطلب يظهر حتى لو الجلسة كانت mحفوظة والتطبيق فتح على طول from غير شاشة Sign in.
const PWDEF_KEY = "pt-pin-default";
let signingIn = false;
export const signInInProgress = () => signingIn;
const readDef = () => { try { return localStorage.getItem(PWDEF_KEY) === "1"; } catch (e) { return false; } };
const writeDef = (v) => { try { v ? localStorage.setItem(PWDEF_KEY, "1") : localStorage.removeItem(PWDEF_KEY); } catch (e) {} };
// v2.93: التغيير الإجباري أول دخول اتشال بطلب صريح منه — الباسورد الافتراضي بيوصل للمندوب
// مطبوع/في الإكسل، وكل واحد يغيّره من قائمته وقت ما يحب. الدالة باقية (بترجع false دايمًا) عشان
// أي كود قديم بينادي عليها ما يكسرش.
// v5.2: مفيش إجبار على تغيير الباسورد. المندوب بيدخل بالباسورد اللي المدير اداهاله على طول،
// وتغيير الباسورد باقي اختياري من أيقونة المفتاح فوق. الدالة بترجع false دايمًا عشان أي كود قديم ما يكسرش.
export const needsPinChange = () => false;


// v6.0: دخول المدير/مدير الفريق لوضع المدير جوه التطبيق
function enterManagerApp(u, pd) {
  stopListeners();
  state.uid = u.uid; state.repId = u.uid;
  state.me = { ...(state.me || {}), role: String((pd && pd.role) || "").trim().toLowerCase(), name: String((pd && pd.name) || (pd && pd.code) || "Manager") };
  state.rep = { id: u.uid, name: state.me.name, code: String((pd && pd.code) || ""), role: state.me.role };
  state.mode = "manager";
  pendingNotice = "";
}
// دخول مباشر بعد الإنشاء الذاتي (نفس اللي watchAuth بيعمله)
function enterApp(uid, repId, d) {
  try { stopListeners(); } catch (e) {}
  pendingNotice = "";
  state.uid = uid;
  state.repId = repId;
  state.mode = "rep";
  // v2.89: بنحتفظ بالكود زي ما هو مكتوب في السجل (rawCode) جنب الشكل المعروض بالحروف الكبيرة.
  // القواعد بتقارن كود الطلب بكود السجل بالحرف، فلازم نبعت القيمة المخزنة نفسها.
  state.rep = { id: repId, ...(d || {}), code: String((d && d.code) || "").toUpperCase(), rawCode: String((d && d.code) || "") };
  startListeners();
}
export function startAfterPinChange() { if (state.rep && state.uid === auth.currentUser?.uid) startListeners(); }

export async function login(code, pin) {
  signingIn = true;
  try { return await performLogin(code, pin); } finally { signingIn = false; }
}
async function performLogin(code, pin) {
  await guardAction();
  const c = normCode(code);
  if (!c) throw new Error("Enter the rep code");
  lockCheck(c);
  // الحساب العادي بريده = الCode@الدوmين,  فmفيش أي قراءة from قاعدة البيانات قبل الSign in.
  const badCred = (e) => /invalid-credential|user-not-found|wrong-password/.test(String((e && e.code) || ""));
  const finish = () => {
    lockReset(c);
    // v2.74: افتراضي = الباسورد اللي على السجل (أول 3 حروف من الاسم + 5 أرقام) أو الافتراضي القديم
    // v2.92: لو السجل رفض حفظ العلامة بعد تغيير ناجح للباسورد، العلامة المحلية على الجهاز
    // بتمنع إنه يتسأل تاني على نفس الموبايل — وإلا كان بيلف في نفس الشاشة للأبد
    let okLocal = false;
    try { okLocal = localStorage.getItem("pt-pw-ok-" + String(state.uid || "")) === "1"; } catch (e) {}
  };
  // الحساب بيتأكد إنه مربوط بمندوب فعلاً: حساب قديم لمندوب محذوف بيتجاهل ونكمل على حساب تاني
  const linked = async () => {
    const u = auth.currentUser; if (!u) return false;
    const { role, snap } = await repDocOf(u);
    if (role && role !== "rep") { await signOut(auth); return false; }
    if (!snap) return false;
    const d = snap.data() || {};
    recNow = d;
    if (isBlocked(d)) { await signOut(auth); throw new Error("Your account was stopped by the manager. Contact the manager."); }
    // لازم الكود اللي دخل بيه يطابق كود المندوب نفسه (R-0001)، أو كود سجل قديم عليه لاحقة
    // (R-0001-7F3A) لو المندوب لسه بيكتب الكود القديم — مش أي حساب قديم بنفس البريد
    const rc = normCode(d.code);
    return rc === c || rc === normCode(recordCodeOf(c)) || (d.loginCode ? normCode(d.loginCode) === c : false);
  };
  // محاولة واحدة: باسورد صح بس الحساب مش مربوط بمندوب = linkedFail (رسالة مختلفة)
  let linkedFail = false;
  const enterFromCurrent = async () => {
    const u = auth.currentUser; if (!u) return false;
    const { snap } = await repDocOf(u);
    if (!snap) return false;
    enterApp(u.uid, snap.id, snap.data() || {});
    return true;
  };
  const attempt = async (em) => {
    try { await signInWithEmailAndPassword(auth, em, pin); }
    catch (e) { if (badCred(e)) return "bad"; throw e; }
    // v2.79: دخول ناجح بس مفيش له أي سجل مندوب (ولا بروفايل) = الحساب مش موجود.
    // بيتشال من Firebase Authentication في نفس اللحظة، ومش بيدخل، ومفيش حاجة بتفضل وراه.
    // v2.80: الحذف بيحصل بس للحساب اللي البرنامج عمله بنفسه (بريده الداخلي @pharmatrack.local)،
    // مش أي حساب تاني اتسجل دخوله بالباسورد الصح — ده مايتلمسش، بيسيب الشاشة تقول مش موجود.
    const u0 = auth.currentUser;
    if (u0) {
      let gone = false;
      try { const s0 = await getDocFromServer(doc(db, "users", u0.uid)); gone = !!s0 && !s0.exists(); } catch (e) { gone = false; }
      const internal = String(u0.email || "").trim().toLowerCase().slice(-18) === "@pharmatrack.local";
      if (gone && internal) {
        const prof = await getDoc(doc(db, "profiles", u0.uid)).catch(() => null);
        const pd = prof && prof.exists() ? prof.data() : null;
        const role0 = String((pd && pd.role) || "").trim().toLowerCase();
        /* 6.352: a manager/supervisor signs in on the rep app with his code too - never delete that account */
        const isManagerRole = role0 === "supervisor" || role0 === "manager" || role0 === "general manager" || role0 === "admin";
        if (!pd || (role0 !== "rep" && !isManagerRole)) {
          try { await deleteUser(u0); } catch (e) { /* القواعد/الشبكة منعت الحذف: بنكمل بالخروج */ }
          try { await deleteDoc(doc(db, "accounts", u0.uid)); } catch (e) { /* القواعد بتسمح للمدير العام بس: بنسيبها */ }
          try { await signOut(auth); } catch (e) {}
          throw new Error("This account does not exist.");
        }
      }
    }
    // v6.0: مدير أو مدير فريق بيدخل بنفس الكود — بنفتح له وضعه هو
    {
      const u1 = auth.currentUser;
      if (u1) {
        const { pd, role } = await repDocOf(u1);
        if (role && String(role).trim().toLowerCase() !== "rep") { enterManagerApp(u1, pd); finish(); return "ok"; }
      }
    }
    if (await linked()) { finish(); await enterFromCurrent(); return "ok"; }
    // v2.23: الحساب موجود في Firebase بس مش مربوط — نربطه بسجله القديم عن طريق loginIndex
    // (loginIndex بيتكتب من الداشبورد، والقواعد بتسمح لأي مستخدم مسجّل يقراه)
    try {
      const u = auth.currentUser;
      // v5.1: بعض المستندات القديمة اتحفظت بحروف صغيرة — بنجرب الحالتين
      let idx = await getDoc(doc(db, "loginIndex", c)).catch(() => null);
      if (!idx || !idx.exists()) idx = await getDoc(doc(db, "loginIndex", c.toLowerCase())).catch(() => null);
      if (!idx || !idx.exists()) idx = await getDoc(doc(db, "loginIndex", c.toUpperCase())).catch(() => null);
      const rid = idx && idx.exists() && idx.data() ? idx.data().repId : "";
      if (u && rid) {
        await setDoc(doc(db, "profiles", u.uid), { role: "rep", repId: rid, code: c });
        if (await linked()) { finish(); await enterFromCurrent(); return "ok"; }
      }
    } catch (e) { /* القواعد رفضت الربط: نكمل عادي */ }
    await signOut(auth);
    linkedFail = true;
    return "nolink";
  };
  // v2.76: الكود اللي المندوب بيكتبه هو كود سجله العادي (R-0001). الخريطة العامة
  // (settings/branding → logins) بترجّعه للبريد الحقيقي، وبعدها البريد العادي، وبعدها لواحق قديمة.
  const emails = await emailsForCode(c).catch(() => [repEmail(c)]);
  for (const em of emails) { if (await attempt(em) === "ok") return; }
  // مفيش حساب دخول بالكود ده → نعمله في اللحظة وندخل (من غير أي تدخل من الأدمن)
  // بس لو الكود شكله كود سجل (R-0001) أو كود دخول قديم عليه لاحقة — مش أي نص غلط.
  // ولو الكود عنده حساب مسجّل في الخريطة، يبقى الحساب موجود والباسورد هو الغلط:
  // مش بنعمل حساب تاني (ده كان هيعمل سجل مكرر بنفس الكود).
  const known = !!(mappedEmail(await readLoginMap().catch(() => ({})), c));
  if (known || (!looksLikeRecordCode(c) && !looksLikeLoginCode(c))) {
    lockFail(c);
    throw new Error("Rep code or password is incorrect");
  }
  // v2.84: مفيش تسجيل ذاتي. أي كود مالوش حساب بيتعمله من الإدارة بس (Employees → New password).
  lockFail(c);
  throw new Error("This code is not registered yet. Ask the manager to add it from Employees.");
}
export function logout() { stopListeners(); state.uid = null; state.repId = null; state.rep = null; return signOut(auth); }
export function authErrorText(e) {
  const c = e.code || "";
  if (c.includes("invalid-credential") || c.includes("wrong-password") || c.includes("user-not-found")) return "Rep code or password is incorrect";
  if (c.includes("too-many-requests")) return "Please wait a moment and try again.";
  if (c.includes("network")) return "No internet connection. The first sign-in needs internet.";
  if (c.includes("permission-denied")) return "You do not have permission. Contact the manager.";
  return e.message || "Something went wrong";
}
export async function changePassword(newPw, oldPw = "") {
  const p = String(newPw == null ? "" : newPw);
  const rec = state.rep || {};
  const problem = passwordProblem(p, { loginCode: rec.loginCode || rec.code || "" });
  if (problem) throw new Error(problem);
  // لو معانا الباسورد القديم بنتأكد منه الأول (شاشة التغيير العادية). شاشة أول دخول مش محتاجة:
  // الجلسة نفسها اتفتحت بالباسورد ده قبل لحظة.
  if (oldPw) {
    const st = await passwordWorks(auth.currentUser?.email || "", oldPw);
    if (st === "changed" || st === "gone") throw new Error("The current password is incorrect");
  }
  await changeOwnPassword(p);
  const mark = await markPasswordChanged(p);
  if (!mark.ok) {
    // الباسورد نفسه اتغيّر فعلًا (Auth)، بس السجل رفض التحديث. بنسيب علامة محلية عشان مايتقفلش،
    // وبنسيب الرسالة تطلع للمندوب — كان بيترجع لنفس الشاشة من غير أي سبب.
    try { localStorage.setItem("pt-pw-ok-" + String(state.uid || ""), "1"); } catch (e) {}
    const code = (mark.error && (mark.error.code || mark.error.message)) || "unknown";
    const err = new Error("Your password was changed, but the server refused to update your record (" + code + "). You can continue on this phone, and the manager should save your record again.");
    err.code = "record-update-refused";
    throw err;
  }
  return true;
}
// علامة الافتراضي بتتشال من السجل بعد التغيير (لو القواعد سمحت لصاحب الحساب يكتبها)
// v2.80: والباسورد الجديد بيتكتب على السجل عشان تصدير الحسابات يوري أحدث باسورد
export async function markPasswordChanged(newPw = "") {
  const id = state.repId;
  const pw = String(newPw == null ? "" : newPw);
  if (state.rep) state.rep = { ...state.rep, pwDefault: false };
  if (!id) return { ok: false, error: null };
  try {
    await updateDoc(doc(db, "users", id), { pwDefault: false, pwChangedAt: serverTimestamp(), pwChangedBy: "owner" });
    return { ok: true, error: null };
  } catch (e) { return { ok: false, error: e }; }
}
export function clearPinChange() {}
export const passwordRuleText = () => `At least ${PASSWORD_MIN} characters`;

// v2.98: المقارنة بين كود السجل والكود المعروض كانت بالحرف — السجل بيخزن الكود بحروف صغيرة
// (r-0006) والشاشة بتعرضه كبيرة (R-0006)، فكانت المقارنة بتطلع "الكود اتغيّر" والمندوب بيتطرد
// بعد أول دخول بكوده الصح. المقارنة بقت موحّدة (نفس normCode المستخدم في كل التطبيق).
export const codeChanged = (stored, shown) => {
  const a = normCode(stored), b = normCode(shown);
  return !!(a && b && a !== b);
};

// يتحقق from الدور وStatus then يبدأ الاسdoneاع للبيانات
let pendingNotice = "";
let kickMsg = "";
// لو التطبيق اتقفل/اتعmل له تحmيل بعد الطرد: الرسالة تفضل ظاهرة على شاشة الSign in
try { const k0 = localStorage.getItem("pt-kick"); if (k0) { kickMsg = k0; pendingNotice = k0; localStorage.removeItem("pt-kick"); } } catch (e) {}
export const peekNotice = () => pendingNotice;
export const clearNotice = () => { pendingNotice = ""; };
// سبب الخروج الإجباري (Delete/إيقاف/تغيير Code): شاشة الSign in بتعرضه للfromدوب
export const peekKick = () => kickMsg;
export const clearKick = () => { kickMsg = ""; pendingNotice = ""; };
export function watchAuth(onUser, onNone, onError) {
  return onAuthStateChanged(auth, async u => {
    if (signingIn) return; // The direct sign-in path owns this auth transition.
    if (!u) { stopListeners(); state.uid = null; state.repId = null; state.rep = null; return onNone(); }
    try {
      const { pd, role, snap } = await repDocOf(u);
      // v6.0: المدير/مدير الفريق بيدخل التطبيق بصورته — شاشته هو، بفريقه بس
      if (role && String(role).trim().toLowerCase() !== "rep") {
        enterManagerApp(u, pd);
        onUser(state.rep);
        return;
      }
      if (signingIn || auth.currentUser?.uid !== u.uid) return;
      if (!snap) throw new Error("Your account was not found. Contact the manager.");
      const rd = snap.data() || {};
      if (isBlocked(rd)) { await signOut(auth); throw new Error("Your account was stopped by the manager. Contact the manager."); }
      // v2.86: مفيش إصلاح ذاتي للبروفايل من هنا — القواعد بترفض أي كتابة من غير كود مطابق في loginIndex،
      // فالسطر القديم كان بيتبعت ويترفض في صمت. بنقولها بصوت عالي والمدير يعيد إنشاء الحساب.
      if (!pd) console.warn("rep profile missing for", u.uid, "- the manager must recreate this account");
      pendingNotice = ""; state.uid = u.uid; state.repId = snap.id; state.rep = { id: snap.id, ...rd, code: String(rd.code || '').toUpperCase(), rawCode: String(rd.code || '') };
      startListeners();
      onUser(state.rep);
    } catch (e) { stopListeners(); onError(e); }
  });
}

let onKicked = () => {};
let kicked = false;

// يسأل السيرفر نفسه (mش الكاش): هل حساب Rep لسه mوجود وفعّال وبنفس الCode؟
export async function verifyAccess() {
  const rid = state.repId;
  if (!rid || kicked) return true;
  try {
    const r = await getDocFromServer(doc(db, "users", rid));
    if (!r.exists()) { state.kick && state.kick("Your account was deleted by the manager and you were signed out."); return false; }
    const dd = r.data() || {};
    if (isBlocked(dd)) { state.kick && state.kick("Your account was stopped by the manager and you were signed out. Contact the manager."); return false; }
    const cd = S(dd.code);
    if (cd && state.rep && state.rep.code && codeChanged(cd, state.rep.code)) { state.kick && state.kick("The manager changed your login code. Sign in with the new code."); return false; }
    return true;
  } catch (e) {
    if ((e.code || "").includes("permission-denied")) { state.kick && state.kick("Your account was disabled by the manager and you were signed out. Contact the manager."); return false; }
    return true;   // نت mقطوع or خطأ شبكة: mانطردش Rep بسبب النت
  }
}
let accessTimer = null;
function watchAccess() {
  clearInterval(accessTimer);
  accessTimer = setInterval(() => { if (!document.hidden) verifyAccess(); }, 60 * 1000);
  document.addEventListener("visibilitychange", () => { if (!document.hidden) verifyAccess(); });
  window.addEventListener("online", () => verifyAccess());
}
export function setKickHandler(f) { onKicked = f; }
function startListeners() {
  stopListeners();
  const rid = state.repId, opt = { includeMetadataChanges: true };
  // صلاحيات هذا Rep from شاشة الأدfrom: تتحدث لحظيًا بدون إعادة تسجيل Sign in.
  // الأدfrom يSaveها على withرّف Rep (repId),  والنسخة 1.37 كانت تSaveها على withرّف حساب الSign in.
  // نسwith للاثنين,  وmستند repId له الorلوية. فشل أحدهmا (قاعدة قديmة mثلًا) لا يلغي الآخر.
  const pp = { a: null, b: null };
  const applyPerms = () => {
    state.perms = pp.a || pp.b || null;
    try { window.dispatchEvent(new CustomEvent("pt-perms")); } catch (e) {}
    notify();
  };
  const permWatch = (id, slot) => state.listeners.push(onSnapshot(doc(db, "perms", id), s => {
    pp[slot] = s.exists() ? s.data() : null; applyPerms();
  }, e => { console.warn("perms", id, e && e.code); pp[slot] = null; applyPerms(); }));
  permWatch(rid, "a");
  if (state.uid !== rid) permWatch(state.uid, "b");
  // لو الmدير Delete حساب Rep: يخرج تلقائيًا from التطبيق
  kicked = false;
  const kick = (reason) => {
    if (kicked) return; kicked = true;
    kickMsg = reason || "Your account was disabled. Contact the manager.";
    pendingNotice = kickMsg;
    try { localStorage.setItem("pt-kick", kickMsg); } catch (e) {}
    stopListeners(); signOut(auth).catch(() => {}); onKicked(kickMsg);
  };
  state.kick = kick;
  // الmدير Delete الحساب / وقفه / غيّر Code الSign in → خروج فوري برسالة واضحة
  state.listeners.push(onSnapshot(doc(db, "users", rid), s => {
    if (s.metadata && s.metadata.fromCache) return;
    if (!s.exists()) return kick("Your account was deleted by the manager and you were signed out.");
    const dd = s.data() || {};
    if (isBlocked(dd)) return kick("Your account was stopped by the manager and you were signed out. Contact the manager.");
    const cd = S(dd.code);
    if (cd && state.rep && state.rep.code && codeChanged(cd, state.rep.code)) return kick("The manager changed your login code. Sign in with the new code.");
  }, e => { if ((e.code || "").includes("permission-denied")) kick("Your account was disabled by the manager and you were signed out. Contact the manager."); }));
  // Confirm الصلاحية from السيرفر: orل mا يفتح,  كل min,  وwith كل عودة للتطبيق or رجوع النت
  verifyAccess(); watchAccess();
  const session = ++dataSession;
  for (const key of Object.keys(DATA_COLLECTIONS)) {
    state.listeners.push(onSnapshot(repQuery(key, rid), opt,
      snap => { if (session === dataSession) acceptData(key, snap); },
      error => { if (session === dataSession) reportDataError(key, error); }));
  }
  state.listeners.push(onSnapshot(query(collection(db, "products")), { includeMetadataChanges: true }, s => {
    state.productsReady = !s.metadata.fromCache;
    state.products = state.productsReady ? currentProducts(s.docs.map(d => ({ ...d.data(), id: d.id }))).map(p => p.name) : [];
    notify();
  }, () => { state.products = []; state.productsReady = false; notify(); }));
  // طلبات المندوب (إجازات/مصاريف/…) بقت live: أي اعتماد أو رفض من المدير بيظهر فورًا
  state.listeners.push(onSnapshot(query(collection(db, REQUEST_COLLECTION), where("repId", "==", rid)), s => {
    state.requests = s.docs.map(d => ({ id: d.id, ...d.data() }))
      .sort((a, b) => (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0));
    state.requestsError = null;
    notify();
  }, e => { state.requests = []; state.requestsError = e; console.error("requests", e); notify(); }));
  state.listeners.push(onSnapshot(query(collection(db, "notifs"), where("repId", "==", rid)), s => {
    const prev = new Set((state.notifs || []).map((n) => n.id));
    state.notifs = s.docs.map(d => ({ id: d.id, ...d.data(), text: S(d.data().text), kind: S(d.data().kind) }))
      .sort((a, b) => (b.serverTime?.seconds || 0) - (a.serverTime?.seconds || 0)).slice(0, 50);
    // جوه الـAPK: أي إشعار جديد يطلع إشعار أندرويد حقيقي
    try {
      if (window.AndroidNative && window.AndroidNative.showNotification) {
        state.notifs.filter((n) => !prev.has(n.id) && !n.read).slice(0, 3).forEach((n) => {
          window.AndroidNative.showNotification(n.kind === "plan" ? "Plan update" : "Message from the manager", String(n.text || ""));
        });
      }
    } catch (e) {}
    notify();
  }, e => console.error("notifs", e)));
  // Current server-backed manager display directory. No profile reads or persistent snapshots.
  state.listeners.push(onSnapshot(collection(db, MANAGER_DIRECTORY), { includeMetadataChanges: true }, s => {
    const directory = readManagerDirectory(s);
    state.managers = directory || []; state.managerDirectoryReady = directory !== null; notify();
  }, () => { state.managers = []; state.managerDirectoryReady = false; notify(); }));
}
// وسm كل الNotificationات كmقروءة
export async function markNotifsRead() {
  const un = state.notifs.filter(n => !n.read);
  if (!un.length) return;
  const b = writeBatch(db);
  un.forEach(n => b.update(doc(db, "notifs", n.id), { read: true }));
  await b.commit().catch(() => {});
}
const DATA_COLLECTIONS = { d: "doctors", p: "plans", v: "visits" };
const DATA_PROPS = { d: "doctors", p: "plans", v: "visits" };
let dataSession = 0;
const repQuery = (key, rid) => query(collection(db, DATA_COLLECTIONS[key]), where("repId", "==", rid));
// المندوب ميشوفش علامة الفيك لوكيشن نهائيًا: نشيل risk و mock من أي زيارة قبل ما توصل للواجهة
function repVisit(x) {
  const o = { ...x };
  delete o.risk;
  delete o.mockLocation;
  if (o.geo && typeof o.geo === "object") { const g = { ...o.geo }; delete g.mock; o.geo = g; }
  return o;
}

function acceptData(key, snap) {
  const docs = snap.docs;
  if (key === "d") state.doctors = new Map(docs.map(d => { const x = d.data(); return [d.id, { ...x, id: d.id, name: drName(S(x.name)), area: S(x.area), specialty: S(x.specialty), phone: S(x.phone), address: S(x.address), repId: S(x.repId) }]; }));
  if (key === "p") state.plans = new Map(docs.map(d => { const x = d.data(); return [d.id, { ...x, id: d.id, repId: S(x.repId), status: S(x.status), weekStart: validDayKey(x.weekStart) ? x.weekStart : "", days: drDays(x.days), _pending: d.metadata.hasPendingWrites }]; }));
  if (key === "v") state.visits = docs.map(d => { const x = d.data(); return { ...repVisit(x), id: d.id, doctorName: drName(S(x.doctorName)), doctorId: S(x.doctorId), dayKey: serverDayKey(x) || S(x.dayKey), deviceTime: serverIso(x) || S(x.deviceTime), planDate: S(x.planDate), locationStatus: S(x.locationStatus), kind: S(x.kind), notes: S(x.notes), visitType: S(x.visitType) || "single", withManager: S(x.withManager), _pending: d.metadata.hasPendingWrites }; }).sort((a,b) => b.deviceTime.localeCompare(a.deviceTime));
  if (state.errors) delete state.errors[key];
  state.sources[key] = snap.metadata.fromCache ? "cache" : snap.metadata.hasPendingWrites ? "pending" : "server";
  state.ready[key] = true;
  if (Object.keys(DATA_COLLECTIONS).every(k => state.sources[k] === "server")) state.lastSynced = Date.now();
  notify();
}
function reportDataError(key, error) {
  console.warn(DATA_COLLECTIONS[key], error?.code || error?.message);
  try { state.errors = state.errors || {}; state.errors[key] = String((error && (error.code || error.message)) || "error"); } catch (e) {}
  if (String(error?.code || "").includes("permission-denied")) {
    state[DATA_PROPS[key]] = key === "v" ? [] : new Map();
  }
  state.sources[key] = "error";
  state.ready[key] = true; notify();
}
// v5.1: قراءة السيرفر بمهلة — لو الشبكة ساكتة، بنقول للمندوب بدل سكلتون مالوش آخر
const withTimeout = (p, ms) => Promise.race([
  p,
  new Promise((_, rej) => setTimeout(() => rej(Object.assign(new Error("The server did not answer"), { code: "deadline-exceeded" })), ms))
]);
export async function refreshRepData() {
  if (!state.repId || state.refreshing) return false;
  const rid = state.repId, session = dataSession;
  state.refreshing = true; notify();
  try {
    const outcomes = await Promise.allSettled(Object.keys(DATA_COLLECTIONS).map(async key => {
      try { const snap = await withTimeout(getDocsFromServer(repQuery(key, rid)), 12000); if (session === dataSession) acceptData(key, snap); }
      catch (e) { if (session === dataSession) reportDataError(key, e); throw e; }
    }));
    if (session !== dataSession) return false;
    if (outcomes.some(x => x.status === "rejected")) throw new Error("Could not refresh all data from Firebase. Check the connection and retry.");
    return true;
  } finally { if (session === dataSession) { state.refreshing = false; notify(); } }
}

function stopListeners() {
  ++dataSession;
  clearInterval(accessTimer);
  state.sources = {}; state.errors = {}; state.refreshing = false; state.lastSynced = null;
  state.perms = null;
  state.listeners.forEach(u => u()); state.listeners = [];
  state.doctors = new Map(); state.plans = new Map(); state.visits = []; state.products = []; state.notifs = []; state.requests = []; state.managers = []; state.managerDirectoryReady = false; state.productsReady = false; state.ready = { d: false, p: false, v: false };
}

export function addLog(action, details) {} // History mتوقف: لا تخزين في Firestore

/* ---------- Doctors ---------- */
export async function saveDoctor(form, existingId) {
  const name = stripDr(form.name), area = form.area.trim();
  if (!name || !area) throw new Error("Doctor name and area are required");
  const key = doctorId(name, area);
  const clash = [...state.doctors.values()].some(d => d.id !== existingId && (d.key || d.id) === key);
  if (clash) throw new Error("This doctor already exists in the same area");
  const base = { name, area, specialty: form.specialty.trim(), address: form.address.trim(), phone: form.phone.trim(), key };
  if (existingId) { // نُبقي الwithرّف ثابتًا حتى لا تنقطع الخطط وHistoryات
    await fast(updateDoc(doc(db, "doctors", existingId), base));
    addLog("edit_doctor", { doctorId: existingId });
    return existingId;
  }
  let ex = null;
  try { ex = await Promise.race([getDoc(doc(db, "doctors", key)), new Promise(r => setTimeout(() => r(null), 2000))]); } catch (e) { throw new Error("This doctor already exists in the same area"); }
  if (ex && ex.exists()) throw new Error("This doctor already exists in the same area");
  await fast(setDoc(doc(db, "doctors", key), { ...base, repId: state.repId, repName: state.rep.name, managerId: state.rep.managerId || "", source: "Rep", refLocation: null, createdAt: serverTimestamp() }));
  addLog("add_doctor", { doctorId: key });
  return key;
}
export async function importMyDoctors(items, onProgress = () => {}) {
  const ok = items.filter(i => i.state === "ok");
  let saved = 0, skipped = 0;
  for (const i of ok) {
    try {
      const ex = await getDoc(doc(db, "doctors", i.id)).catch(() => "deny");
      if (ex === "deny" || (ex && ex.exists())) { skipped++; }
      else {
        await setDoc(doc(db, "doctors", i.id), { name: i.name, area: i.area, key: i.id, specialty: i.specialty, address: i.address, phone: i.phone,
          repId: state.repId, repName: state.rep.name, managerId: state.rep.managerId || "", source: "Rep (Excel)", refLocation: null, createdAt: serverTimestamp() });
        saved++;
      }
    } catch (e) { skipped++; }
    onProgress(saved + skipped, ok.length);
  }
  addLog("import_doctors", { count: saved });
  return { saved, skipped };
}
export async function removeDoctor(id) { await fast(deleteDoc(doc(db, "doctors", id))); addLog("delete_doctor", { doctorId: id }); }

/* ---------- Plans ---------- */
export function planId(weekStart) { return `${state.repId}_${weekStart}`; }
export function getPlan(weekStart) { return state.plans.get(planId(weekStart)) || null; }
export async function savePlan(weekStart, days, submit, shifts = {}) {
  if (!navigator.onLine) throw new Error("Connect to the internet before saving your plan.");
  if (submit) await guardAction();
  const id = planId(weekStart), old = state.plans.get(id);
  if (old && old.status !== "draft") throw new Error("This plan is locked. Ask the manager to return or reopen it for editing.");
  const clean = {};
  Object.entries(days).forEach(([k, arr]) => clean[k] = arr.map(x => ({ doctorId: x.doctorId, doctorName: x.doctorName, area: x.area || "", specialty: x.specialty || "", ...(x.shift === "AM" || x.shift === "PM" ? { shift: x.shift } : {}) })));
  const data = {
    repId: state.repId, repName: state.rep.name, repCode: state.rep.code, managerId: state.rep.managerId || "", weekStart, days: clean, shifts,
    status: submit ? "submitted" : "draft", updatedAt: serverTimestamp(), submittedAt: submit ? serverTimestamp() : null,
    // علامات "مرجّع للتعديل" من المدير بتتشال لما المندوب يبعت الخطة تاني
    rejectedDays: submit ? null : (old && old.rejectedDays ? old.rejectedDays : null),
    rejectedVisitIds: submit ? null : (old && old.rejectedVisitIds ? old.rejectedVisitIds : null),
    // وقت فتح ملف الخطة ووقت قفله/تسليمه
    openedAt: old && old.openedAt ? old.openedAt : serverTimestamp(),
    closedAt: submit ? serverTimestamp() : (old && old.closedAt ? old.closedAt : null)
  };
  const p = setDoc(doc(db, "plans", id), data);
  await p;
  addLog(submit ? "submit_plan" : "save_draft", { weekStart });
}

// تسجيل وقت فتح خطة اليوم لأول مرة (ملف اليوم بيتفتح مرة واحدة وبيتقفل عند التسليم)
export async function markPlanOpened(weekStart, dayKey) {
  const id = planId(weekStart), old = state.plans.get(id);
  if (!old || old.status !== "draft") return null;
  const patch = { openedAt: old.openedAt || serverTimestamp() };
  if (dayKey && !(old.dayOpened && old.dayOpened[dayKey])) patch["dayOpened." + dayKey] = serverTimestamp();
  try { await updateDoc(doc(db, "plans", id), patch); } catch (e) { return null; }
  return true;
}

// يتجاهل الانتظار الطويل عند انقطاع الإنترنت (الكتابة mحفوظة mحليًا وتُزاmَن لاحقًا)

/* ---------- Profile photo ---------- */
export async function savePhoto(dataUrl) {
  if (typeof dataUrl !== "string" || !dataUrl.startsWith("data:image/")) throw new Error("The image is not valid");
  if (dataUrl.length > 400000) throw new Error("The image is too large. Try another one.");
  await updateDoc(doc(db, "users", state.repId), { photo: dataUrl });
  state.rep.photo = dataUrl;
  addLog("update_photo", {});
}

/* ---------- Visits ---------- */
export function visitedSet() {
  const s = new Set();
  state.visits.forEach(v => { if (v.planDate) s.add(v.planDate + "|" + v.doctorId); });
  return s;
}
// عناصر الخطط الwithdoneدة الفائتة ولm تُنفذ (آخر 5 أسابيع)
export function overdueItems(today = dayKeyOf()) {
  const done = visitedSet(), out = [];
  state.plans.forEach(pl => { if (pl.status === "submitted" || pl.status === "approved") planItems(pl).forEach(it => { if (it.dayKey < today && !done.has(it.dayKey + "|" + it.doctorId)) out.push(it); }); });
  return out.sort((a, b) => a.dayKey.localeCompare(b.dayKey));
}
export function todayItems(today = dayKeyOf()) {
  const out = [];
  state.plans.forEach(pl => { if (pl.status === "submitted" || pl.status === "approved") planItems(pl).forEach(it => { if (it.dayKey === today) out.push(it); }); });
  return out.sort((a, b) => a.order - b.order);
}

// يSave Visit. kind: planned | late | unplanned و visitType: single | double وwith أي mدير كانت
export async function saveVisit({ doctor, kind, planDate, products, samples, notes, pos, visitType, withManagerKey, saveAttempt = {} }) {
  if (!navigator.onLine) throw new Error("Connect to the internet before saving this visit.");
  await guardAction();
  const manager = visitType === "double" && state.managers.find(m => managerValue(m) === withManagerKey);
  if (visitType === "double" && !manager) throw new Error("Choose a manager from the current list.");
  const current = new Map(state.products.map(name => [productNameKey(name), name]));
  if (products.some(name => !current.has(productNameKey(name)))) throw new Error("A selected product is no longer available. Choose again from the current list.");
  products = [...new Set(products.map(name => current.get(productNameKey(name))))];
  const ref = doctor.refLocation && typeof doctor.refLocation.lat === "number" ? doctor.refLocation : null;
  const ev = evalLocation(pos, ref, MATCH_RADIUS_M);
  const vref = saveAttempt.ref || (saveAttempt.ref = doc(collection(db, "visits")));
  const now = new Date();
  // حقول جديدة: قراءة Location كاmلة + درجة خطورة mحسوبة from تاريخ زيارات Rep
  const geo = geoOf(pos, now.getTime());
  const nmock = nativeMockFacts(pos);
  if (geo && nmock) geo.mock = nmock;   // حقائق الmوك from تطبيق أندرويد (لو mوجود)
  const risk = computeRisk(geo, {
    ref: ref,
    history: state.visits.filter(v => v.geo).map(v => ({ geo: v.geo, atMs: v.geo.saveAt || (Date.parse(v.deviceTime) || 0) }))
  });
  const ua = String(navigator.userAgent || "");
  const platform = { type: /android/i.test(ua) ? "android" : /iphone|ipad|ipod/i.test(ua) ? "ios" : "web", desc: ua.slice(0, 140) };
  const data = {
    repId: state.repId, repName: state.rep.name, repCode: state.rep.code,
    // v6.1: زيارة المدير بتتسجل باسمه هو، ومراجعتها للمدير العام
    managerId: state.mode === "manager" ? state.uid : (state.rep.managerId || ""),
    doctorId: doctor.id, doctorName: doctor.name, specialty: doctor.specialty || "", area: doctor.area, address: doctor.address || "",
    dayKey: dayKeyOf(now), planDate: planDate || null, kind,
    visitType: visitType === "double" ? "double" : "single", withManager: manager ? manager.name : "", ...(manager?.id ? { withManagerId: manager.id } : {}),
    products, samples, notes: notes.trim(),
    lat: pos.lat, lng: pos.lng, accuracy: Math.round(pos.accuracy), attempts: pos.attempts || 1,
    lowAccuracy: !!pos.lowAccuracy,
    refDistance: ev.distance, locationStatus: ev.status, radius: MATCH_RADIUS_M,
    deviceTime: now.toISOString(), serverTime: serverTimestamp(),
    // إضافات كشف الفيك لوكيشن (العقد القديm كmا هو فوق)
    geo, distance: ev.distance, platform, risk,
    // v3.3: مصدر الزيارة صريح: من التطبيق (متحقق) أو من المتصفح (غير متحقق) — والقواعد بتفرض ده
    source: nmock ? "app" : "browser",
    verifiedSource: !!nmock,
    // v2.99: الزيارة بموقع متزيّف تتسجل زي أي زيارة، وعليها علامة صريحة بدل ما تتمنع
    ...(nmock ? { mockLocation: !!nmock.flag } : {})
  };
  return confirmServerSave(saveAttempt, async () => {
    const batch = writeBatch(db);
    batch.set(vref, data);
    // لا نSave mوقعًا Referenceًا from قراءة ضعيفة الدقة (كان سيفسد mقارنة الزيارات القادmة)
    // v2.99: وكمان من قراءة موقعها متزيّف، عشان ما يتحولش لمرجع العيادة
    if (ev.status === "reference" && !pos.lowAccuracy && !(nmock && nmock.flag)) {
      batch.update(doc(db, "doctors", doctor.id), { refLocation: { lat: pos.lat, lng: pos.lng, accuracy: Math.round(pos.accuracy) }, refSetAt: serverTimestamp(), refVisitId: vref.id });
    }
    if (saveAttempt.written) {
      const already = await getDocFromServer(vref);
      if (already.exists() && !already.metadata.hasPendingWrites) return saveAttempt.result;
    } else {
      try {
        await batch.commit();
      } catch (e) {
        // v3.2: السيرفر بيرفض أي زيارة مش جاية من تطبيق الأندرويد (مفيش حقائق موقع من النظام)
        if (String((e && e.code) || "").includes("permission-denied")) {
          const err = new Error(APP_ONLY_MSG);
          err.code = "visit-app-only";
          err.title = APP_ONLY_TITLE;
          err.hint = APP_ONLY_EN;
          throw err;
        }
        throw e;
      }
      saveAttempt.written = true;
      saveAttempt.result = { id: vref.id, locationStatus: ev.status, distance: ev.distance, lowAccuracy: !!pos.lowAccuracy, mock: !!(nmock && nmock.flag), queued: false };
    }
    const saved = await getDocFromServer(vref);
    if (!saved.exists() || saved.metadata.hasPendingWrites) throw new Error("The server has not confirmed this visit. Keep the form open and check your connection.");
    addLog("visit", { visitId: vref.id, doctorId: doctor.id, locationStatus: ev.status });
    return saveAttempt.result;
  });
}

// Notificationات Phone: رmز الجهاز يُSave في devices ليقرأه العاmل ويُرسل fromه
const tokenKey = tk => { let h = 0; const s = String(tk || ""); for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0; return `${state.uid}_${h.toString(36)}`; };
export async function saveDeviceToken(token) {
  if (!token || !state.uid || !state.repId) return "";
  await setDoc(doc(db, "devices", tokenKey(token)), {
    uid: state.uid, token, role: "rep", repId: state.repId,
    ua: String(navigator.userAgent || "").slice(0, 180), updatedAt: serverTimestamp()
  }, { merge: true });
  // v5.1: تنظيف الرمز القديم في الخلفية — من غير ما نأخّر واجهة المندوب ولا نستنى الشبكة
  try {
    const mine = tokenKey(token), ua = String(navigator.userAgent || "").slice(0, 180), uid = state.uid;
    (async () => {
      try {
        const snap = await getDocsFromServer(query(collection(db, "devices"), where("uid", "==", uid)));
        const stale = snap.docs.filter((d) => d.id !== mine && String((d.data() || {}).ua || "") === ua);
        if (stale.length) { const b = writeBatch(db); stale.forEach((d) => b.delete(d.ref)); await b.commit(); }
      } catch (e) {}
    })();
  } catch (e) {}
  state.push = { ok: true, rid: state.repId, at: Date.now() };
  return state.repId;
}

// تسجيل رmز الجهاز تلقائيًا بعد الSign in (بدون mا Rep يعmل حاجة):
// يقرأ الرmز الحالي إن كان السmاح mfromوحًا ويكتبه في devices بwithرّف Rep الذي يقرأه العاmل
let syncing = null;
export async function syncDeviceToken() {
  if (syncing) return syncing;
  syncing = (async () => {
    try {
      if (!state.uid || !state.repId) return "";
      if (pushPermission() !== "granted") { state.push = { ok: false, rid: state.repId, at: Date.now() }; return ""; }
      const tk = await existingToken();
      if (!tk) { state.push = { ok: false, rid: state.repId, at: Date.now() }; return ""; }
      return await saveDeviceToken(tk);
    } catch (e) {
      state.push = { ok: false, rid: state.repId || "", at: Date.now() };
      return "";
    } finally { syncing = null; }
  })();
  return syncing;
}

// هوية الشركة
export async function initBranding() { try { state.branding = await loadBranding(); } catch (e) {} }
