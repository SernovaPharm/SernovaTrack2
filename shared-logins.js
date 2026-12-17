// v2.77: بيانات الدخول اللي المدير العام أنشأها — صفوف تصدير Excel وحالة كل حساب.
// الملف ده من غير أي استيراد (منطق نقي) عشان يتحسب ويتفحص لوحده، وبيستخدمه:
//  • زرار Export logins في شاشتي Employees و Managers
//  • نافذة المفتاح (Login details) عشان تعرف الباسورد الحالي من غير Reset
const S = (v) => (v == null ? "" : String(v).trim());
export const normCode = (v) => S(v).toUpperCase();

// الأعمدة في الشيت — نفس اللي طلبه صاحب الشركة
export const LOGIN_HEADERS = ["Code", "Full name", "Job title", "Team", "Manager", "Password", "Login state", "Note"];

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

// حساب الموظف: الباسورد معروف للتطبيق بس لو لسه هو الافتراضي اللي المدير حدده.
// أول ما صاحبه يغيّره بيتشال من السجل (pwDefault = false و defaultPw = "")، فبنقول الحقيقة.
export function employeeLogin(employee, users) {
  const u = userForEmployee(employee, users);
  if (!u) return { password: "", state: "No login yet", note: "No login yet. Use New password." };
  const stopped = isStoppedUser(u);
  const pw = S(u.defaultPw);
  const known = !!pw && u.pwDefault !== false;
  if (known) return { password: pw, state: stopped ? "Stopped" : "Active", note: stopped ? "Default password; account stopped." : "Default password, not changed yet." };
  return { password: "", state: stopped ? "Stopped" : "Active", note: "Changed by owner; use New password." };
}

// حساب المدير: بروفايل المدير هو المصدر (pwDefault / defaultPw / loginBlocked)،
// وسجل المدير فيه loginPw كنسخة احتياطية لو البروفايل مااتقريش.
export function managerLogin(manager, account) {
  const m = manager || {}, a = account || null;
  const stopped = a && a.blocked != null ? a.blocked === true : m.loginBlocked === true;
  const hasLogin = !!(S(m.loginUid) || S(m.loginEmail) || S(m.loginPw) || (a && a.hasLogin));
  if (!hasLogin) return { password: "", state: "No login yet", note: "No login yet. Use Reset password." };
  if (a && a.pwDefault !== false && S(a.defaultPw)) return { password: S(a.defaultPw), state: stopped ? "Stopped" : "Active", note: stopped ? "Default password; account stopped." : "Default password, not changed yet." };
  const pw = S(m.loginPw);
  if (pw && !a) return { password: pw, state: stopped ? "Stopped" : "Active", note: "Saved on record; profile unreadable." };
  return { password: "", state: stopped ? "Stopped" : "Active", note: "Changed by owner; use Reset password." };
}

// صف واحد بالشكل اللي بيتصدّر
const row = (code, name, title, team, manager, login) => [S(code), S(name), S(title), S(team), S(manager), login.password, login.state, login.note];

// كل حسابات الموظفين: سجلات employees الأول، وبعدها أي حساب users مالوش سجل (اتعمل من شاشة تانية)
export function employeeRows(employees, users) {
  const list = employees || [];
  const seen = new Set();
  const rows = list.map((e) => { const u = userForEmployee(e, users); if (u) seen.add(u.id || normCode(u.code)); return row(e.code, e.name, e.title, e.team, e.manager, employeeLogin(e, users)); });
  for (const u of users || []) {
    const id = u.id || normCode(u.code);
    if (seen.has(id)) continue;
    rows.push(row(u.code, u.name, u.title, u.team, u.manager, employeeLogin({ code: u.code }, users)));
  }
  return rows;
}

// accounts: خريطة uid → { blocked, pwDefault, defaultPw }
export function managerRows(managers, accounts) {
  const map = accounts instanceof Map ? accounts : new Map(Object.entries(accounts || {}));
  return (managers || []).map((m) => row(m.code, m.name, m.title, m.team, m.manager, managerLogin(m, map.get(S(m.loginUid)) || null)));
}

// ملخص صغير تحت الزرار: كام حساب باسورده معروف وكام مش
export function loginSummary(rows) {
  const all = rows || [];
  const known = all.filter((r) => S(r[5]) !== "").length;
  return { total: all.length, known, unknown: all.length - known };
}
