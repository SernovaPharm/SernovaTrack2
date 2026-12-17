// v2.77: بيانات الدخول اللي المدير العام أنشأها — صفوف تصدير Excel وحالة كل حساب.
// الملف ده من غير أي استيراد (منطق نقي) عشان يتحسب ويتفحص لوحده، وبيستخدمه:
//  • زرار Export logins في شاشتي Employees و Managers
//  • نافذة المفتاح (Login details) عشان تعرف الباسورد الحالي من غير Reset
// v2.80: الباسورد اللي بيتغيّر جوه التطبيق بيتحفظ على السجل (pwCurrent)، فالتصدير بيوري أحدث
// باسورد لكل حساب. اللي بيتغيّر من برّه التطبيق (إيميل إعادة تعيين من Firebase) بيتعلّم
// «مش معروف» — مفيش قيمة قديمة بتتعرض على إنها الصح.
const S = (v) => (v == null ? "" : String(v).trim());
export const normCode = (v) => S(v).toUpperCase();

// الأعمدة في الشيت — نفس اللي طلبه صاحب الشركة + الدور
export const LOGIN_HEADERS = ["Code", "Full name", "Role", "Job title", "Team", "Manager", "Password", "Login state", "Note"];
// خلية زيادة في آخر كل صف (مش بتتكتب في الشيت): البريد الداخلي، بيتستخدم بس للتأكد إن الباسورد شغال
export const EMAIL_COL = LOGIN_HEADERS.length;
export const PW_COL = 6, STATE_COL = 7, NOTE_COL = 8;

const STOPPED = new Set(["inactive", "stopped", "suspended", "disabled", "blocked", "paused", "off", "deleted"]);
export function isStoppedUser(u) {
  if (!u) return false;
  if (u.active === false) return true;
  const st = S(u.status).toLowerCase();
  return !!st && STOPPED.has(st);
}

// مستند users اللي بيخص كود الموظف (نفس الربط اللي في شاشة Employees)
export function userForEmployee(employee, users) {
  const c = normCode(employee && employee.code);
  if (!c) return null;
  return (users || []).find((u) => normCode(u.code) === c) || null;
}

// v2.80: الباسورد اللي التطبيق عارفه لسجل الحساب (users للمندوب، profiles للمدير).
//   pwSource = "admin"   المدير العام حدده
//   pwSource = "owner"   صاحبه غيّره جوه التطبيق (2.80 بتكتبه على السجل)
//   pwSource = "unknown" اتغيّر من برّه التطبيق (أو قبل 2.80) — بنقولها صريحة مش بنعرض قيمة قديمة
export const UNKNOWN_NOTE = "Not stored. The app keeps no passwords: set a new one from this row (Reset password) if the rep needs it.";
// v2.84: مفيش باسورد على السجلات. اللي التطبيق يعرفه هو الباسورد المؤقت اللي المدير العام حدده،
// ومحفوظ في accounts/{uid} (قراءة المدير العام بس) وبيتشال أول ما صاحبه يغيّره (pwDefault = false).
export function knownPassword(rec) {
  const r = rec || {};
  const temp = S(r.tempPw);
  if (!temp) return { password: "", source: "unknown", note: UNKNOWN_NOTE };
  if (r.pwDefault === false) return { password: "", source: "unknown", note: UNKNOWN_NOTE };
  return { password: temp, source: "admin", note: "Set by the general manager, not changed yet." };
}

// حساب الموظف: الباسورد معروف للتطبيق طول ما هو محفوظ على السجل (افتراضي أو متغيّر جوه التطبيق)
export function employeeLogin(employee, users, pwMap) {
  const u = userForEmployee(employee, users);
  if (!u) return { password: "", state: "No login yet", note: "No login yet. Use New password.", email: "" };
  const stopped = isStoppedUser(u);
  const uid = S(u.authUid) || S(u.id);
  const k = knownPassword({ pwDefault: u.pwDefault, tempPw: pwMap && pwMap.get ? pwMap.get(uid) : "" });
  return { password: k.password, state: stopped ? "Stopped" : "Active", note: (stopped ? "Account stopped. " : "") + k.note, email: S(u.loginEmail) || S(u.email) };
}

// حساب المدير: بروفايل المدير هو المصدر (pwCurrent / pwSource / pwDefault / defaultPw / loginBlocked)،
// وسجل المدير فيه loginPw كنسخة احتياطية لو البروفايل مااتقريش.
export function managerLogin(manager, account, pwMap) {
  const m = manager || {}, a = account || null;
  const stopped = a && a.blocked != null ? a.blocked === true : m.loginBlocked === true;
  const hasLogin = !!(S(m.loginUid) || S(m.loginEmail) || (a && a.hasLogin));
  if (!hasLogin) return { password: "", state: "No login yet", note: "No login yet. Use Reset password.", email: "" };
  const k = knownPassword({ pwDefault: a ? a.pwDefault : m.pwDefault, tempPw: pwMap && pwMap.get ? pwMap.get(S(m.loginUid)) : "" });
  return { password: k.password, state: stopped ? "Stopped" : "Active", note: (stopped ? "Account stopped. " : "") + k.note, email: S(m.loginEmail) || S(a && a.email) || "" };
}

// صف واحد بالشكل اللي بيتصدّر (+ البريد الداخلي في الآخر للفحص)
// v2.82: لو حقل الكود فيه بريد داخلي قديم، بنصدّر الكود نفسه (M-0002) — مفيش بريد في أي عمود
const cleanCode = (v) => {
  const s = S(v);
  if (!s) return "";
  if (s.indexOf("@") < 0) return s.toUpperCase();
  const m = s.split("@")[0].match(/^([rm])-(\d+)/i);
  return m ? m[1].toUpperCase() + "-" + m[2] : s.split("@")[0].toUpperCase();
};
const row = (code, name, role, title, team, manager, login) => [cleanCode(code), S(name), S(role), S(title), S(team), S(manager), login.password, login.state, login.note, S(login.email)];

// كل حسابات الموظفين: سجلات employees الأول، وبعدها أي حساب users مالوش سجل (اتعمل من شاشة تانية)
export function employeeRows(employees, users, pwMap) {
  const list = employees || [];
  const seen = new Set();
  const rows = list.map((e) => { const u = userForEmployee(e, users); if (u) seen.add(u.id || normCode(u.code)); return row(e.code, e.name, "Rep", e.title, e.team, e.manager, employeeLogin(e, users, pwMap)); });
  for (const u of users || []) {
    const id = u.id || normCode(u.code);
    if (seen.has(id)) continue;
    rows.push(row(u.code, u.name, "Rep", u.title, u.team, u.manager, employeeLogin({ code: u.code }, users, pwMap)));
  }
  return rows;
}

// accounts: خريطة uid → { blocked, pwDefault, defaultPw, pwCurrent, pwSource, email }
export function managerRows(managers, accounts, pwMap) {
  const map = accounts instanceof Map ? accounts : new Map(Object.entries(accounts || {}));
  return (managers || []).map((m) => row(m.code, m.name, m.role === "manager" ? "General manager" : "Supervisor", m.title, m.team, m.manager, managerLogin(m, map.get(S(m.loginUid)) || null, pwMap)));
}

// الصفوف زي ما بتتكتب في الشيت (من غير خلية البريد)
export const stripMeta = (rows) => (rows || []).map((r) => r.slice(0, LOGIN_HEADERS.length));

// ملخص صغير تحت الزرار: كام حساب باسورده معروف وكام مش
export function loginSummary(rows) {
  const all = rows || [];
  const known = all.filter((r) => S(r[PW_COL]) !== "").length;
  return { total: all.length, known, unknown: all.length - known };
}
