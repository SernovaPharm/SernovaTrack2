// v4.1: إدارة حسابات الدخول (Firebase Authentication) من غير أي باسورد محفوظ ومن غير أي باسورد مكتوب.
// الطريقة: التطبيق بيبعت توكن جلسته للمدير العام لخدمة صغيرة (Cloudflare Worker، مجانية)،
// والخدمة هي اللي بتتحقق من التوكن ومن إن صاحبه مدير عام، وبعدها بتحذف/توقف الحساب بمفتاح خدمة
// محفوظ عندها هي بس. مفيش أي مفتاح ولا باسورد في التطبيق ولا في القاعدة.
//
// لو الخدمة مش متظبطة (AUTH_ADMIN_URL فاضي) أو رجعت خطأ: بنرجّع حالة واضحة،
// والتطبيق بيقول للمدير إن حساب الدخول لسه في Firebase Authentication بدل ما يفشل في السكوت.
import { auth, AUTH_ADMIN_URL } from "./shared-firebase-config.js?v=6.244";

export const authAdminReady = () => !!String(AUTH_ADMIN_URL || "").trim();

// v4.9: آخر سبب رفض من الخدمة — بيتعرض في التنبيه وقت الحذف بس
let lastReason = "";
export const authReason = () => lastReason;
let svcState = null, primeP = null;
// فحص صامت مرة واحدة عند فتح اللوحة (من غير أي كارت ولا رسالة)
export function primeDeletionService() {
  if (!primeP) {
    primeP = checkDeletionService()
      .then((r) => { svcState = r; return r; })
      .catch(() => { svcState = { status: "failed", reason: "network", detail: "" }; return svcState; });
  }
  return primeP;
}
export const serviceStatus = () => svcState;

async function callWorker(action, uid) {
  const id = String(uid || "").trim();
  if (!id) return "none";
  if (!authAdminReady()) { lastReason = "empty-address"; return "not-configured"; }
  const user = auth.currentUser;
  if (!user) { lastReason = "no-session"; return "no-access"; }
  let token = "";
  try { token = await user.getIdToken(); } catch (e) { lastReason = "token-error"; return "no-access"; }
  try {
    const r = await fetch(AUTH_ADMIN_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: "Bearer " + token },
      body: JSON.stringify({ action, uid: id })
    });
    const j = await r.json().catch(() => ({}));
    lastReason = j && (j.reason || j.detail) ? [j.reason, j.detail].filter(Boolean).join(": ") : (j && j.error) || ("http-" + r.status);
    if (!r.ok) return j && j.result === "disabled" ? "disabled" : "failed";
    if (j && j.result === "deleted") { lastReason = ""; return "deleted"; }
    if (j && j.result === "disabled") { lastReason = ""; return "disabled"; }
    return "failed";
  } catch (e) {
    lastReason = "network: " + String((e && e.message) || e);
    return "failed";
  }
}

// حذف حساب الدخول نهائيًا (البريد بيتفضى ويتستخدم تاني) — بالـuid بس، من غير أي باسورد
export const deleteAuthAccount = (uid) => callWorker("delete", uid);
// بديل لما الحذف مش ممكن: إيقاف الحساب (ما يقدرش يدخل، بس البريد يفضل محجوز)
export const disableAuthAccount = (uid) => callWorker("disable", uid);

// v4.3: باسورد مؤقت جديد للحساب — بيتولّد ويتحط في Firebase من الـWorker،
// وبيرجع للتطبيق يعرضه مرة واحدة. مفيش أي تخزين: لا Firestore ولا localStorage.
// بترجع { status: "ok", password } أو { status: "not-configured" | "not-manager" | "unauthorized" | "failed" }
export async function setTempPassword(uid) {
  const id = String(uid || "").trim();
  if (!id) return { status: "failed" };
  if (!authAdminReady()) return { status: "not-configured" };
  const user = auth.currentUser;
  if (!user) return { status: "unauthorized" };
  let token = "";
  try { token = await user.getIdToken(); } catch (e) { return { status: "unauthorized" }; }
  try {
    const r = await fetch(AUTH_ADMIN_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: "Bearer " + token },
      body: JSON.stringify({ action: "password", uid: id })
    });
    const j = await r.json().catch(() => ({}));
    if (r.ok && j && j.password) { lastReason = ""; return { status: "ok", password: String(j.password) }; }
    lastReason = j && (j.reason || j.detail) ? [j.reason, j.detail].filter(Boolean).join(": ") : (j && j.error) || ("http-" + r.status);
    if (r.status === 403) return { status: "not-manager" };
    if (r.status === 401) return { status: "unauthorized" };
    return { status: "failed" };
  } catch (e) { lastReason = "network: " + String((e && e.message) || e); return { status: "failed" }; }
}

// فحص إن الخدمة متظبطة وبتقبل جلسة المدير العام — من غير ما يحذف أي حاجة
// v4.8: بيرجّع { status, reason, detail } عشان الشاشة تقول سبب الرفض بالظبط
// status: ready | not-configured | not-manager | unauthorized | failed
export async function checkDeletionService() {
  if (!authAdminReady()) return { status: "not-configured", reason: "empty-address", detail: "AUTH_ADMIN_URL is empty in shared-firebase-config.js" };
  const user = auth.currentUser;
  if (!user) return { status: "unauthorized", reason: "no-session", detail: "not signed in" };
  let token = "";
  try { token = await user.getIdToken(); } catch (e) { return { status: "unauthorized", reason: "token-error", detail: String(e && e.message || e) }; }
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
    return { status: "failed", reason: String(j.error || ("http-" + r.status)), detail: String(j.detail || "") };
  } catch (e) {
    return { status: "failed", reason: "network", detail: String(e && e.message || e) };
  }
}

// نص واحد للنتيجة يظهر للمدير في أي شاشة
export const authResultText = (auth) => auth === "deleted" ? "sign-in account deleted"
  : auth === "disabled" ? "sign-in account disabled (it could not be deleted)"
  : auth === "not-configured" ? "sign-in account kept: the deletion service is not set up yet (see the setup steps file)"
  : auth === "no-access" ? "sign-in account kept: the deletion service did not accept this session"
  : auth === "none" ? "no sign-in account was linked"
  : "the sign-in account could not be removed";

// v4.9: تحذير قصير وقت الحذف — بيرجع فاضي لو كله تمام
// (ده اللي بيظهر للمدير بدل ما الحذف يفشل في السكوت)
export const authWarnText = (auth) => {
  if (!auth || auth === "deleted" || auth === "disabled" || auth === "none") return "";
  const why = lastReason ? ` (${lastReason})` : "";
  if (auth === "not-configured") return `the deletion service address is empty${why}`;
  if (auth === "no-access") return `the deletion service did not accept the session${why}`;
  return `the deletion service did not remove the sign-in account${why}`;
};
