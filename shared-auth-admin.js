// v2.78: إدارة حسابات الدخول نفسها (Firebase Authentication) من المتصفح، من غير سيرفر مدفوع
// ومن غير ما المدير يتطرد من جلسته. الطريقة: REST بنفس مفتاح المشروع —
//   signInWithPassword بيدي توكن للحساب، وبعدها accounts:delete (حذف نهائي) أو
//   accounts:update مع disableUser (إيقاف). مفيش أي SDK على جهاز المدير.
// البريد المحلي بيبقى محجوز في Firebase طالما الحساب موجود، وده اللي كان بيخلي التطبيق
// يولّد عناوين بلاحقة (r-0002-7f3a@pharmatrack.local) كل مرة يتعمل حساب جديد بنفس الكود.
import { firebaseConfig } from "./shared-firebase-config.js";

const API = "https://identitytoolkit.googleapis.com/v1/accounts:";

async function post(path, body) {
  const r = await fetch(API + path + "?key=" + encodeURIComponent(firebaseConfig.apiKey), {
    method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body)
  });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) {
    const m = String((j && j.error && j.error.message) || ("HTTP " + r.status));
    const e = new Error(m);
    e.code = m.split(" ")[0];
    throw e;
  }
  return j;
}

export const authAdminReady = () => !!(firebaseConfig && firebaseConfig.apiKey);

// توكن الحساب من بريده وباسوره — "" معناها باسورد غلط أو الحساب مش موجود
export async function tokenFor(email, password) {
  if (!email || !password) return "";
  try { const j = await post("signInWithPassword", { email, password, returnSecureToken: true }); return j.idToken || ""; }
  catch (e) { return ""; }
}

// حذف حساب الدخول نهائيًا — البريد بيتفضى ويتستخدم تاني بنفس الكود من غير لاحقة
export async function deleteAuthAccount(email, password) {
  if (!email) return "none";
  const t = await tokenFor(email, password);
  if (!t) return "no-access";
  try { await post("delete", { idToken: t }); return "deleted"; }
  catch (e) { return "failed"; }
}

// توكن من refresh token محفوظ — بيفضل شغال بعد ما صاحب الحساب يغيّر الباسورد،
// فبيقدر التطبيق يشيل الحساب من غير ما يعرف الباسورد الحالي.
export async function tokenForRefresh(refreshToken) {
  if (!refreshToken) return "";
  try {
    const r = await fetch("https://securetoken.googleapis.com/v1/token?key=" + encodeURIComponent(firebaseConfig.apiKey), {
      method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: "grant_type=refresh_token&refresh_token=" + encodeURIComponent(refreshToken)
    });
    const j = await r.json().catch(() => ({}));
    return r.ok ? String(j.id_token || "") : "";
  } catch (e) { return ""; }
}
export async function deleteAuthAccountByToken(refreshToken) {
  const t = await tokenForRefresh(refreshToken);
  if (!t) return "no-access";
  try { await post("delete", { idToken: t }); return "deleted"; }
  catch (e) { return "failed"; }
}

// بديل لما الحذف مش ممكن: إيقاف الحساب (ما يقدرش يدخل، بس البريد يفضل محجوز)
export async function disableAuthAccount(email, password) {
  if (!email) return "none";
  const t = await tokenFor(email, password);
  if (!t) return "no-access";
  try { await post("update", { idToken: t, disableUser: true }); return "disabled"; }
  catch (e) { return "failed"; }
}

// نص واحد للنتيجة يظهر للمدير في أي شاشة
export const authResultText = (auth) => auth === "deleted" ? "sign-in account deleted"
  : auth === "disabled" ? "sign-in account disabled (it could not be deleted)"
  : auth === "no-access" ? "the sign-in account is still in Firebase Authentication (its password is not known here)"
  : auth === "none" ? "no sign-in account was linked"
  : "the sign-in account could not be removed";
