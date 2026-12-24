// v2.74: الباسورد الافتراضي البسيط + تغييره إجباري أول دخول.
// القاعدة: أول 3 حروف من الاسم + 5 أرقام (you48213). الاسم العربي بيتاخد أول 3 حروفه زي ما هو.
import { auth, firebaseConfig } from "./shared-firebase-config.js?v=6.201";

const LATIN = /[A-Za-z]/;
const LETTER = /\p{L}/u;          // أي حرف (لاتيني/عربي/غيره)
export const PASSWORD_MIN = 6;    // أقل طول بيقبله Firebase

// أول 3 حروف من الاسم: اللاتيني بيتحوّل لحروف صغيرة، والعربي زي ما هو
export function namePrefix(name) {
  let out = "";
  for (const ch of String(name == null ? "" : name).normalize("NFC")) {
    if (!LETTER.test(ch)) continue;
    out += LATIN.test(ch) ? ch.toLowerCase() : ch;
    if (out.length >= 3) break;
  }
  return out;
}
// v3.2: الباسورد الافتراضي بقى 8 أرقام عشوائية بدل 5 (90 ألف احتمال كان قليل جدًا)،
// ومفيش أي علاقة بينه وبين تاريخ أو رقم موبايل. الباسورد اللي بيتسلّم مرة واحدة بس.
const eightDigits = () => {
  const b = new Uint32Array(1);
  if (globalThis.crypto && globalThis.crypto.getRandomValues) globalThis.crypto.getRandomValues(b);
  else b[0] = Math.floor(Math.random() * 4294967296);
  return String(10000000 + (b[0] % 90000000));
};
export function defaultPassword(name) {
  return (namePrefix(name) || "usr") + eightDigits();
}
// هل الباسورد اللي المستخدم كتبه هو نفسه الافتراضي اللي على السجل؟
export function isDefaultPassword(pw, rec) {
  const d = String((rec && rec.defaultPw) || "");
  return !!d && String(pw == null ? "" : pw) === d;
}
// فحص الباسورد الجديد قبل ما نبعته: الطول + إنه مش الافتراضي ومش كود الدخول
export function passwordProblem(pw, opts = {}) {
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
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body)
  });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) {
    const m = String((j && j.error && j.error.message) || ("HTTP " + r.status));
    const e = new Error(m);
    e.code = "auth/" + m.toLowerCase().replace(/[^a-z0-9]+/g, "-");
    throw e;
  }
  return j;
}

// تغيير باسورد المستخدم الحالي من مسار Firebase REST بتوكن جلسته هو (من غير أي SDK زيادة)
export async function changeOwnPassword(newPw) {
  const u = auth.currentUser;
  if (!u) throw new Error("Sign in again to change the password");
  const token = await u.getIdToken().catch(() => "");
  if (!token) throw new Error("Sign in again to change the password");
  await restAuth("update", { idToken: token, password: String(newPw == null ? "" : newPw), returnSecureToken: true });
  try { await u.getIdToken(true); } catch (e) { /* التوكن هيتجدد لوحده */ }
  return true;
}

// هل الباسورد ده لسه بيدخل فعلاً؟ بنستخدمه عشان ما نعرضش باسورد قديم بعد ما صاحبه يغيّره.
// ok = لسه شغال · changed = اتغيّر · gone = مفيش حساب بالبريد ده · unknown = مش عارفين (شبكة/حد محاولات)
export async function passwordWorks(email, pw) {
  const em = String(email || "").trim();
  if (!em || !pw) return "unknown";
  try {
    await restAuth("signInWithPassword", { email: em, password: String(pw), returnSecureToken: false });
    return "ok";
  } catch (e) {
    const c = String(e.code || "");
    if (/email-not-found/.test(c)) return "gone";
    if (/invalid-login-credentials|invalid-password|wrong-password|invalid-email/.test(c)) return "changed";
    return "unknown";
  }
}
