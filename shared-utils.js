import { DAYS, LOGIN_DOMAIN, MATCH_RADIUS_M } from "./shared-constants.js?v=6.331";
import { dateLoc, isEn } from "./shared-i18n.js?v=6.331";

/* ---------- نصوص ---------- */
const AR_DIGITS = "٠١٢٣٤٥٦٧٨٩", FA_DIGITS = "۰۱۲۳۴۵۶۷۸۹";
export function latinDigits(s) {
  return String(s ?? "").replace(/[٠-٩۰-۹]/g, ch => {
    const i = AR_DIGITS.indexOf(ch); return String(i >= 0 ? i : FA_DIGITS.indexOf(ch));
  });
}
export function normText(s) {
  return latinDigits(s).toLowerCase()
    .replace(/[\u064B-\u065F\u0670\u0640]/g, "")
    .replace(/[أإآٱ]/g, "ا").replace(/ى/g, "ي").replace(/ة/g, "ه")
    .replace(/^(د\.?|dr\.?|دكتور|الدكتور)\s+/i, "")
    .replace(/\s+/g, " ").trim();
}
export function esc(s) {
  return String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}
export function normPhone(s) { return latinDigits(s).replace(/[^\d+]/g, ""); }
export function normCode(s) { return latinDigits(s).toLowerCase().replace(/[^a-z0-9_-]/g, ""); }
export function repEmail(code, suffix = "") {
  return `${normCode(code)}${suffix ? "." + suffix : ""}@${LOGIN_DOMAIN}`;
}

/* ---------- كود الدخول (v2.73، وv2.76: اللاحقة داخلية بس) ---------- */
// الحساب الحقيقي في Firebase بريده code@pharmatrack.local. لو العنوان ده محجوز بحساب قديم،
// الحساب الجديد بياخد لاحقة داخلية (M-0001-7F3A) مش بتظهر لأي حد، وبتتحفظ في خريطة الدخول
// (settings/branding → logins) عشان شاشة الدخول تلاقيها من الكود العادي.
const LOGIN_SUFFIX_CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";   // من غير I/O/0/1 عشان ما تتلخبطش في الكتابة
export function loginSuffix(n = 4) {
  const a = new Uint32Array(n);
  try { globalThis.crypto.getRandomValues(a); }
  catch (e) { for (let i = 0; i < n; i++) a[i] = Math.floor(Math.random() * 1e9); }
  let out = "";
  for (let i = 0; i < n; i++) out += LOGIN_SUFFIX_CHARS[a[i] % LOGIN_SUFFIX_CHARS.length];
  return out;
}
// كود السجل العادي زي R-0001 أو M-0001 (اللي المستخدم بيكتبه في شاشة الدخول)
export const looksLikeRecordCode = (v) => /^[A-Za-z]{1,3}-\d{1,6}$/.test(String(v ?? "").trim());
// هل النص شكله كود دخول عليه لاحقة؟ (R-0001-7F3A) — سجلات 2.73–2.75، بتفضل مقبولة
// لو مندوب لسه معاه الكود القديم بتاعه.
export const looksLikeLoginCode = (v) => /^.{3,}-[A-Za-z0-9]{4}$/.test(String(v ?? "").trim());
// كود السجل من كود دخول عليه لاحقة (R-0001-7F3A → R-0001). أي كود تاني بيرجع زي ما هو.
export function recordCodeOf(v) {
  const s = String(v ?? "").trim();
  const m = s.match(/^([A-Za-z]{1,3}-\d{1,6})-([A-Za-z0-9]{4})$/);
  return m ? m[1] : s;
}

/* ---------- معرّف الطبيب (يمنع التكرار في نفس المنطقة) ---------- */
function cyrb53(str, seed = 0) {
  let h1 = 0xdeadbeef ^ seed, h2 = 0x41c6ce57 ^ seed;
  for (let i = 0; i < str.length; i++) {
    const ch = str.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761); h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return (h2 >>> 0).toString(16).padStart(8, "0") + (h1 >>> 0).toString(16).padStart(8, "0");
}
export function doctorId(name, area) { return "d_" + cyrb53(normText(name) + "|" + normText(area)); }

/* ---------- المسافة (Haversine) ---------- */
export function haversine(lat1, lon1, lat2, lon2) {
  const R = 6371000, rad = x => x * Math.PI / 180;
  const dLat = rad(lat2 - lat1), dLon = rad(lon2 - lon1);
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(rad(lat1)) * Math.cos(rad(lat2)) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(a));
}
// يرجع { status, distance } — status: reference | matched | mismatch
// v3.2: المسافة والحالة بتتحسب من النقطة المرجعية للعيادة، مش من حقول العميل
export function refDistanceM(v, ref) {
  if (!v || !ref || typeof ref.lat !== 'number' || typeof ref.lng !== 'number') return null;
  const lat = Number(v.lat), lng = Number(v.lng);
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;
  return Math.round(haversine(lat, lng, ref.lat, ref.lng));
}
export function locStatusOf(v, ref, radius) {
  const d = refDistanceM(v, ref);
  if (d == null) return 'reference';
  return d <= (radius || MATCH_RADIUS_M) ? 'matched' : 'mismatch';
}
// وقت الزيارة اللي بيتعرض = وقت السيرفر (serverTime) مش وقت الجهاز
export function serverIso(x) {
  const t = x && x.serverTime;
  if (!t) return '';
  try {
    const d = typeof t.toDate === 'function' ? t.toDate() : (t instanceof Date ? t : (typeof t.seconds === 'number' ? new Date(t.seconds * 1000) : null));
    return d && !isNaN(d.getTime()) ? d.toISOString() : '';
  } catch (e) { return ''; }
}
export function evalLocation(pos, ref, radius) {
  if (!ref || typeof ref.lat !== "number" || typeof ref.lng !== "number") return { status: "reference", distance: null };
  const d = haversine(pos.lat, pos.lng, ref.lat, ref.lng);
  return { status: d <= radius ? "matched" : "mismatch", distance: Math.round(d) };
}

/* ---------- التواريخ (السبت أول الأسبوع) ---------- */
const p2 = n => String(n).padStart(2, "0");
export function dayKeyOf(d = new Date()) { return `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`; }
// قيمة نصية آمنة من أي نوع (لوثائق قديمة ناقصة الحقول)
export const S = v => (typeof v === "string" ? v : v == null ? "" : String(v));
const DAYKEY_RE = /^\d{4}-\d{2}-\d{2}$/;
export const validDayKey = k => typeof k === "string" && DAYKEY_RE.test(k);
// يوم الزيارة المعتمد: من وقت السيرفر (serverTime) لا من حقل dayKey القابل للتزوير.
// لو الوقت لسه ما وصلش (زيارة لسه في الطابور) نرجع "" ليستخدم المتطبيق التاريخ المحلي مؤقتًا.
export function serverDayKey(x) {
  const t = x && x.serverTime;
  if (!t) return "";
  try {
    const d = typeof t.toDate === "function" ? t.toDate() : (t instanceof Date ? t : (typeof t.seconds === "number" ? new Date(t.seconds * 1000) : null));
    return d && !isNaN(d.getTime()) ? dayKeyOf(d) : "";
  } catch (e) { return ""; }
}
export function parseDayKey(k) { const [y, m, d] = k.split("-").map(Number); return new Date(y, m - 1, d, 12); }
export function addDays(k, n) { const d = parseDayKey(k); d.setDate(d.getDate() + n); return dayKeyOf(d); }
export function weekStartOf(k = dayKeyOf()) {
  const d = parseDayKey(k); return addDays(k, -((d.getDay() + 1) % 7)); // السبت=6 → 0
}
export function dayIndexInWeek(k) { if (!validDayKey(k)) return 0; return (parseDayKey(k).getDay() + 1) % 7; } // 0..6 (6=الجمعة)
export function planDayKey(weekStart, i) { return addDays(weekStart, i); }
export function fmtDate(k) { if (!validDayKey(k)) return "—"; return parseDayKey(k).toLocaleDateString(dateLoc(), { weekday: "long", day: "numeric", month: "long" }); }
export function fmtShortDate(k) { if (!validDayKey(k)) return "—"; return parseDayKey(k).toLocaleDateString(dateLoc(), { day: "numeric", month: "short" }); }
export function fmtTime(ts) {
  const d = toDate(ts); return d ? d.toLocaleTimeString(dateLoc(), { hour: "2-digit", minute: "2-digit" }) : "—";
}
export function toDate(ts) {
  if (!ts) return null; if (ts.toDate) return ts.toDate(); const d = new Date(ts); return isNaN(d) ? null : d;
}
export function fmtDist(m) { return m == null ? "—" : m >= 1000 ? (m / 1000).toFixed(1) + (isEn() ? " km" : " km") : Math.round(m) + (isEn() ? " m" : " m"); }
export function pct(a, b) { return b > 0 ? Math.round(a * 100 / b) : 0; }
export function chunk(arr, n) { const o = []; for (let i = 0; i < arr.length; i += n) o.push(arr.slice(i, i + n)); return o; }
export function mapsLink(lat, lng) {
  if (!Number.isFinite(lat) || !Number.isFinite(lng) || Math.abs(lat) > 90 || Math.abs(lng) > 180) return "";
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${lat},${lng}`)}`;
}
export function isoNow() { return new Date().toISOString(); }

/* ---------- الخطط ---------- */
// يحوّل خطة إلى عناصر مسطّحة: [{dayKey, doctorId, doctorName, area, specialty, order}]
export function planItems(plan) {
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
export function visitKeyFor(item) { return item.dayKey + "|" + item.doctorId; }

/* ---------- استيراد Excel ---------- */
const COLS = {
  name: ["اسم الطبيب", "الاسم", "الطبيب", "اسم الدكتور", "الدكتور", "name", "doctor", "doctor name", "dr name", "dr"],
  specialty: ["التخصص", "تخصص", "specialty", "speciality", "specialization"],
  area: ["المنطقة", "منطقة", "المدينة", "area", "region", "city", "district"],
  address: ["العنوان", "عنوان", "address", "location"],
  phone: ["رقم الهاتف", "الهاتف", "التليفون", "تليفون", "الموبايل", "موبايل", "رقم الموبايل", "phone", "mobile", "tel", "phone number"],
  repName: ["اسم المندوب", "المندوب", "كود المندوب", "اسم المندوب المسؤول", "rep", "rep name", "rep code", "rep_code", "repcode", "medical rep"]
};
export function mapColumns(headers) {
  const map = {}, norm = headers.map(h => normText(h));
  for (const [field, names] of Object.entries(COLS)) {
    const set = names.map(normText);
    const idx = norm.findIndex(h => set.includes(h));
    if (idx >= 0) map[field] = idx;
  }
  return map;
}
// rows: مصفوفة صفوف (الصف الأول عناوين). existingIds: Set. يرجع صفوفًا مع الحالة
export function parseDoctorRows(rows, existingIds = new Set()) {
  if (!rows.length) return { map: {}, items: [], error: "The file is empty" };
  const map = mapColumns(rows[0].map(String));
  if (map.name === undefined) return { map, items: [], error: "No doctor name column found. Use the ready template." };
  const seen = new Set(), items = [];
  rows.slice(1).forEach((r, i) => {
    if (!r || r.every(c => String(c ?? "").trim() === "")) return;
    const g = f => map[f] === undefined ? "" : String(r[map[f]] ?? "").trim();
    const it = {
      line: i + 2, name: g("name"), specialty: g("specialty"), area: g("area"), address: g("address"),
      phone: normPhone(g("phone")), repName: g("repName").replace(/\s+/g, " ")
    };
    if (!it.name || !it.area) { it.state = "incomplete"; it.reason = !it.name ? "Name missing" : "Area missing"; }
    else {
      it.id = doctorId(it.name, it.area);
      if (seen.has(it.id)) { it.state = "dupfile"; it.reason = "Duplicate inside the file"; }
      else if (existingIds.has(it.id)) { it.state = "dupdb"; it.reason = "Already exists"; seen.add(it.id); }
      else { it.state = "ok"; seen.add(it.id); }
    }
    items.push(it);
  });
  return { map, items, error: null };
}
export const DOCTOR_TEMPLATE_HEADERS = ["Doctor name", "Specialty", "Area", "Address", "Phone", "Rep name"];

/* ---------- لقب الدكتور: يُعرض تلقائيًا قبل كل اسم طبيب ولا يتكرر ---------- */
const DR_RE = /^(الدكتور|دكتور|د\.|د\/|د\s|dr[.\s])/i;
export function drName(n) { const s = (typeof n === "string" ? n : n == null ? "" : String(n)).trim(); return !s || DR_RE.test(s) ? s : "Dr. " + s; }
export function stripDr(n) { const s = (typeof n === "string" ? n : n == null ? "" : String(n)).trim(); return s.replace(/^(الدكتور|دكتور|د\.|د\/|د\s|dr[.\s])\s*/i, ""); }
export function drDays(days) { const o = {}; Object.entries(days && typeof days === "object" ? days : {}).forEach(([k, a]) => { o[k] = Array.isArray(a) ? a.map(it => it && typeof it === "object" ? { ...it, doctorName: drName(it.doctorName) } : it) : a; }); return o; }

/* ---------- v2.79: مطابقة حساب الدخول بسجل الموظف (منطق نقي، بيتستخدم في الداشبورد والتنظيف التلقائي) ---------- */
const _nm = (v) => String(v == null ? "" : v).trim().toLowerCase();
export function employeeFor(employees, rep) {
  if (!rep) return null;
  const c = normCode(rep.code);
  const list = employees || [];
  return (c && list.find((e) => normCode(e.code) === c)) || list.find((e) => _nm(e.name) === _nm(rep.name)) || null;
}
export function orphanRepAccounts(employees, reps) {
  return (reps || []).filter((r) => !employeeFor(employees, r))
    .sort((a, b) => String(a.code || "").localeCompare(String(b.code || "")));
}

/* ---------- v2.82: الكود اللي بيتعرض للمستخدم ---------- */
// لو القيمة المخزنة في حقل الكود طلع منها بريد داخلي قديم (m-0002-1788@pharmatrack.local)
// بنعرض الكود نفسه (M-0002). مفيش أي بريد بيتعرض في أي شاشة.
export function displayCode(v) {
  const s = String(v == null ? "" : v).trim();
  if (!s) return "";
  if (s.indexOf("@") >= 0) {
    const local = s.split("@")[0];
    const m = local.match(/^([rm])-(\d+)/i);
    return m ? (m[1].toUpperCase() + "-" + m[2]) : local.toUpperCase();
  }
  return s.toUpperCase();
}

/* ---------- v2.80: هل الحساب ده البرنامج هو اللي عمله؟ (منطق نقي، بيستخدمه التنظيف التلقائي) ---------- */
// البريد الداخلي اللي البرنامج بيولّده لكل حساب بيعمله بنفسه (m-0001@pharmatrack.local)
export const INTERNAL_LOGIN_DOMAIN = "@pharmatrack.local";
// الحساب يتحسب من صنع البرنامج لو: عنده سجل في accounts، أو بريد دخوله الداخلي.
// أي حساب مش مثبت إنه من صنع البرنامج مايتحذفش أوتوماتيك أبدًا.
export function appCreatedAccount(rep, registry) {
  if (!rep) return false;
  const uid = String(rep.authUid || rep.id || "");
  if (uid && registry && typeof registry.has === "function" && registry.has(uid)) return true;
  const email = String(rep.loginEmail || rep.email || "").trim().toLowerCase();
  return !!email && email.slice(-INTERNAL_LOGIN_DOMAIN.length) === INTERNAL_LOGIN_DOMAIN;
}
// يستاهل التنظيف التلقائي؟ لازم الشرطين مع بعض: من صنع البرنامج + مالهوش سجل موظف
export function sweepEligible(rep, registry, employees) {
  if (!rep) return false;
  if (employeeFor(employees || [], rep)) return false;
  return appCreatedAccount(rep, registry);
}
// v2.82: سجل Field Force اللي بيخص حساب مدير (بالكود الأول، وبعدها بالاسم)
export function managerRecordFor(managers, profile) {
  const list = managers || [];
  if (!profile) return null;
  const c = normCode(profile.code);
  if (c) { const byCode = list.find((m) => normCode(m.code) === c); if (byCode) return byCode; }
  const n = String(profile.name == null ? "" : profile.name).trim().toLowerCase();
  return (n && list.find((m) => String(m.name == null ? "" : m.name).trim().toLowerCase() === n)) || null;
}
// v2.80: قرار التنظيف التلقائي كدالة نقية — بتتفحص لوحدها من غير أي اتصال بالسيرفر.
// بيرجع { skip: سبب التخطي أو null, targets: [{ kind: "rep"|"manager", doc }] }.
// v2.82: بقى بيغطي حسابات المدراء كمان: حساب مشرف مالهوش سجل في Field Force → Managers = يتيم.
// استثناءات دايمة: المدير العام اللي فاتح دلوقتي، وأي حساب بدور manager.
// قراءة ناقصة: registry فاضي والحسابات موجودة، أو موظفين فاضيين والحسابات موجودة = مفيش حذف.
// v2.88: مطابقة أسماء المديرين (تطبيع بسيط) — بتُستخدم في التنظيف التلقائي
const sweepNameKey = (v) => String(v == null ? "" : v).trim().toLowerCase().replace(/\s+/g, " ");
const sweepRoleKey = (p) => String((p && p.role) || "").trim().toLowerCase();
export function sweepPlan({ employees, users, profiles, registry, managers, selfUid, busy } = {}) {
  const emps = employees || [], us = users || [], pr = profiles || [], reg = registry || [], mgrs = managers || [];
  if ((us.length || pr.length) && !reg.length) return { skip: "registry-empty", targets: [], kept: [] };
  if (!emps.length && (us.length || pr.length)) return { skip: "employees-empty", targets: [], kept: [] };
  const map = new Map(reg.map((t) => [t.id, t]));
  // v2.84: أي حساب عليه بيانات (زيارات/خطط/إشعارات/مناديب) مايتحذفش أوتوماتيك أبدًا
  const busyIds = new Set(busy || []);
  const targets = [];
  // v2.85: أي حساب مؤهل للحذف بس عليه بيانات (زيارات/خطط/إشعارات/مناديب) بيتسجل في kept
  // ويتعرض في سطر واحد، والحذف يدوي من شاشة الحسابات
  const kept = [];
  for (const u of us) {
    if (!sweepEligible({ id: u.id, ...u }, map, emps)) continue;
    if (busyIds.has(String(u.id))) { kept.push({ kind: "rep", code: S(u.code) }); continue; }
    targets.push({ kind: "rep", doc: u });
  }
  const self = String(selfUid || "");
  // v2.88: المديرين اللي ليهم سجل Field Force — دول الحسابات الحقيقية
  const realManagers = pr.filter((q) => sweepRoleKey(q) === "supervisor" && managerRecordFor(mgrs, q));
  for (const p of pr) {
    const id = String(p.id || "");
    if (!id || id === self) continue;                                        // حساب المدير العام نفسه
    if (sweepRoleKey(p) !== "supervisor") continue;                          // manager مايتلمسش
    if (managerRecordFor(mgrs, p)) continue;                                 // له سجل في Field Force
    if (!appCreatedAccount({ id, loginEmail: p.email, email: p.email }, map)) continue;        // مش مثبت إن البرنامج عمله
    const myReps = us.filter((u) => String(u.managerId || "") === id);
    if (busyIds.has(id)) { kept.push({ kind: "manager", code: S(p.code) }); continue; }        // عليه بيانات
    if (myReps.length) {
      // v2.88: له مناديب — بننقلهم للحساب الحقيقي (نفس الاسم، أو لو فيه مدير حقيقي واحد بس) وبعدين بنحذفه
      const cands = realManagers.filter((q) => String(q.id || "") !== id);
      const to = cands.find((q) => sweepNameKey(q.name) === sweepNameKey(p.name)) || (cands.length === 1 ? cands[0] : null);
      if (!to) { kept.push({ kind: "manager", code: S(p.code), why: "reps" }); continue; }
      targets.push({ kind: "manager", doc: p, reassignTo: String(to.id || ""), reassignName: S(to.name), reassignCode: S(to.code) });
      continue;
    }
    targets.push({ kind: "manager", doc: p });
  }
  return { skip: null, targets, kept };
}
