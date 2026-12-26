// v2.76: شاشات الدخول بتشتغل بالكود العادي (M-0001 / R-0001) — اللاحقة بقت داخلية ومش بتظهر لحد.
// الحساب الحقيقي في Firebase بريده code@pharmatrack.local. لو العنوان ده محجوز بحساب قديم، الحساب
// الجديد بياخد لاحقة داخلية، والخريطة دي (settings/branding → logins) هي اللي بتوصّل الكود العادي
// بالبريد الحقيقي قبل تسجيل الدخول. المستند مقروء للجميع وبيتكتب من المدير العام، فمفيش قواعد جديدة.
import { db } from "./shared-firebase-config.js?v=6.338";
import { doc, getDoc, setDoc, updateDoc, deleteField } from "./shared-fb.js?v=6.338";
import { normCode, repEmail } from "./shared-utils.js?v=6.338";

// v3.2: خريطة الدخول بقت في مستند لوحدها (settings/loginMap) بدل ما تكون جوه البراندنج.
// لسه مقروءة من غير تسجيل دخول لأن شاشة الدخول بتقراها قبل ما المستخدم يدخل،
// بس مفيش فيها أي حاجة تانية غير الخريطة.
const brandingDoc = () => doc(db, "settings", "loginMap");
const TTL = 20000;              // الخريطة بتتقرأ مرة كل 20 ثانية على الأكثر
let cache = null;               // { map, at }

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

// loadBranding بيقرأ نفس المستند، فبنمرّر الخريطة من عنده بدل قراءة تانية
export function primeLoginMap(map) { cache = { map: normMap(map), at: Date.now() }; }
export function clearLoginMapCache() { cache = null; }

export async function readLoginMap(force = false) {
  if (!force && cache && Date.now() - cache.at < TTL) return cache.map;
  let map = cache ? cache.map : {};
  try {
    const s = await getDoc(brandingDoc());
    const d = s && s.exists() ? s.data() || {} : {};
    map = normMap(d.logins);
  } catch (e) { /* شبكة/صلاحيات: بنكمّل بالكاش أو بخريطة فاضية */ }
  // انتقال: الخريطة القديمة كانت جوه settings/branding لحد ما الداشبورد يعيد كتابتها
  if (!Object.keys(map).length) {
    try {
      const s2 = await getDoc(doc(db, "settings", "branding"));
      const d2 = s2 && s2.exists() ? s2.data() || {} : {};
      map = normMap(d2.logins);
    } catch (e) {}
  }
  cache = { map, at: Date.now() };
  return map;
}

// البريد المسجّل للكود في الخريطة (لو موجود)
export function mappedEmail(map, code) {
  const k = normCode(code);
  const v = map && typeof map[k] === "string" ? map[k] : "";
  return v && v.indexOf("@") > 0 ? v : "";
}

// الكود بأي شكل كتبه المستخدم: R-0001 / r0001 / R 0001 / r-0001
export function codeVariants(c) {
  const out = [c];
  const noSep = String(c || "").replace(/[-_\s]/g, "");
  if (noSep && !out.includes(noSep)) out.push(noSep);
  const m = noSep.match(/^([a-z]+)(\d+)$/);
  if (m) { const d = m[1] + "-" + m[2]; if (!out.includes(d)) out.push(d); }
  return out;
}

// كل عناوين البريد اللي ممكن يكون عليها حساب الكود، بالترتيب:
// 1) اللي في الخريطة (الحساب الحقيقي) 2) البريد العادي code@الدومين 3) لاحقات قديمة .2 … .6
export async function emailsForCode(code, opts = {}) {
  const c = normCode(code);
  if (!c) return [];
  const map = await readLoginMap();
  const out = [];
  const push = (e) => { const v = String(e || "").trim().toLowerCase(); if (v && out.indexOf(v) < 0) out.push(v); };
  const vs = codeVariants(c);
  // كود عليه لاحقة قديمة (R-0001-7F3A) بيتقري كمان بكود السجل بتاعه في الخريطة
  const record = String(c).match(/^([a-z]{1,3}-\d{1,6})-[a-z0-9]{4}$/);
  if (record) push(mappedEmail(map, record[1]));
  for (const v of vs) push(mappedEmail(map, v));
  for (const v of vs) push(repEmail(v));
  if (opts.legacy !== false) for (let i = 2; i <= 6; i++) push(repEmail(c, String(i)));
  return out;
}

// كتابة/مسح خريطة الكود → البريد (من حساب المدير العام بس؛ القواعد بتسمح له)
export async function writeLoginMapping(code, email) {
  const k = normCode(code);
  const em = String(email || "").trim().toLowerCase();
  if (!k) return "";
  if (!em || em === repEmail(k)) { await removeLoginMapping(k); return ""; }
  await setDoc(brandingDoc(), { logins: { [k]: em } }, { merge: true });
  if (cache) cache = { map: { ...cache.map, [k]: em }, at: Date.now() };
  return em;
}

export async function removeLoginMapping(code) {
  const k = normCode(code);
  if (!k) return false;
  if (cache && !(k in cache.map)) return false;
  try { await setDoc(brandingDoc(), { logins: { [k]: deleteField() } }, { merge: true }); }
  catch (e) { return false; }
  if (cache) { const m = { ...cache.map }; delete m[k]; cache = { map: m, at: Date.now() }; }
  return true;
}

// الخريطة كلها = الحسابات اللي بريدها مش البريد العادي. بتتكتب من الداشبورد عند فتحه
// (عشان الحسابات القديمة اللي عليها لاحقة تلاقي طريقها من غير ما صاحبها يكتب حاجة).
// updateDoc بيلغي الحقل كله ويحط الخريطة الجديدة من غير ما يمسح اسم الشركة والشعار.
export async function replaceLoginMap(want) {
  const next = normMap(want);
  try { await updateDoc(brandingDoc(), { logins: next }); }
  catch (e) { await setDoc(brandingDoc(), { logins: next }, { merge: true }); }
  cache = { map: next, at: Date.now() };
  return next;
}
