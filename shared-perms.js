// مصفوفة الصلاحيات: تُحفظ في Firestore في مجموعة perms/{uid}
// القاعدة الآمنة: أي صلاحية غير مكتوبة = مسموحة. الحجب فقط عند وجود false صريحة.
// يعني مستخدم بلا مستند صلاحيات يرى كل شيء كما هو الآن.

export const GROUPS = [
  {
    g: "tabs", l: "Rep app tabs", who: "rep", items: [
      { k: "today", l: "Today tab" },
      { k: "plan", l: "Plan tab" },
      { k: "doctors", l: "Doctors tab" },
      { k: "history", l: "History tab" }
    ]
  },
  {
    g: "pages", l: "Dashboard pages", who: "mgr", items: [
      { k: "overview", l: "Overview" },
      { k: "ff-employees", l: "Employees (Field Force)" },
      { k: "ff-managers", l: "Field Force managers" },
      { k: "ff-teams", l: "Teams" },
      { k: "ff-products", l: "Products" },
      { k: "customers", l: "Customers" },
      { k: "reps", l: "Reps" },
      { k: "managers", l: "Managers" },
      { k: "doctors", l: "Doctors" },
      { k: "plans", l: "Weekly plans" },
      { k: "visits", l: "Visits log" },
      { k: "map", l: "Tracking map" },
      { k: "reports", l: "Reports center" },
      { k: "settings", l: "Settings" }
    ]
  },
  {
    g: "reports", l: "Reports", who: "any", items: [
      { k: "daily", l: "Daily report" },
      { k: "weekly", l: "Weekly report" },
      { k: "monthly", l: "Monthly report" },
      { k: "rep", l: "Rep performance report" },
      { k: "area", l: "Area performance report" },
      { k: "mismatch", l: "Mismatched visits" },
      { k: "late", l: "Late visits" },
      { k: "doctors", l: "Doctors who were visited" },
      { k: "plan", l: "Planned vs done comparison" },
      { k: "summary", l: "Comprehensive summary" },
      { k: "expenses", l: "Expenses report" },
      { k: "requests", l: "Customer requests report" },
      { k: "leaves", l: "Leaves & time off report" },
      { k: "events", l: "Events report" },
      { k: "movement", l: "Movement & distance report" },
      { k: "products", l: "Products report" },
      { k: "activity", l: "Activity log" }
    ]
  },
  {
    g: "actions", l: "Buttons and actions", who: "any", items: [
      { k: "print", l: "Print / PDF" },
      { k: "export", l: "Export Excel" },
      { k: "addDoctor", l: "Add doctor (in the rep app)" },
      { k: "unplanned", l: "Log an unplanned visit" }
    ]
  }
];

export const group = (g) => GROUPS.find((x) => x.g === g);

// تاريخ اليوم بتوقيت الجهاز بصيغة YYYY-MM-DD
export function todayKey(d) {
  const x = d || new Date();
  return x.getFullYear() + "-" + String(x.getMonth() + 1).padStart(2, "0") + "-" + String(x.getDate()).padStart(2, "0");
}
const DK = /^\d{4}-\d{2}-\d{2}$/;
// مدى التاريخ لصلاحية واحدة: {from,to} (كلاهما اختياري). نص فاضي = بلا حد.
export function rangeOf(perms, g, k) {
  const r = perms && perms.ranges && perms.ranges[g] && perms.ranges[g][k];
  if (!r || typeof r !== "object") return { from: "", to: "" };
  return { from: DK.test(r.from || "") ? r.from : "", to: DK.test(r.to || "") ? r.to : "" };
}
// حالة المدى الآن: none (بلا مدى) | before (لسه ما بدأ) | active (ساري) | expired (انتهى)
export function rangeState(perms, g, k, today) {
  const r = rangeOf(perms, g, k), t = today || todayKey();
  if (!r.from && !r.to) return "none";
  if (r.from && t < r.from) return "before";
  if (r.to && t > r.to) return "expired";
  return "active";
}

// صلاحية واحدة: غير محددة = مسموحة. لو الخانة مفعّلة وليها مدى تاريخ، تسري داخل المدى فقط.
// الخانة الملغاة = محجوبة دائمًا (المدى لا يفتحها).
export function can(perms, g, k, today) {
  if (!perms || !perms[g] || typeof perms[g] !== "object") return true;
  if (perms[g][k] === false) return false;
  const st = rangeState(perms, g, k, today);
  return st === "none" || st === "active";
}

// بصمة الحالة الفعلية الآن (تتغير لما يمر تاريخ مدى حتى لو المستند ما اتغيرش)
export function effSig(perms, today) {
  const t = today || todayKey();
  const o = [];
  GROUPS.forEach((gr) => gr.items.forEach((it) => { if (!can(perms, gr.g, it.k, t)) o.push(gr.g + "." + it.k); }));
  return o.join(",") + "|" + (areaList(perms) || []).join(",");
}

// المناطق المسموحة: null أو مصفوفة فاضية = كل المناطق
export function areaList(perms) {
  const a = perms && perms.areas;
  return Array.isArray(a) && a.length ? a.map((x) => String(x)) : null;
}
export function areaOk(perms, area) {
  const L = areaList(perms);
  if (!L) return true;
  return L.indexOf(String(area || "")) >= 0;
}

// كل الصلاحيات مفتوحة (لإرجاع المستخدم للافتراضي)
export function allOn() {
  const o = {};
  GROUPS.forEach((gr) => { o[gr.g] = {}; gr.items.forEach((it) => { o[gr.g][it.k] = true; }); });
  o.areas = [];
  o.ranges = {};
  return o;
}

// عدد الصلاحيات المقيّدة (للعرض فقط)
export function restrictedCount(perms) {
  if (!perms) return 0;
  let n = 0;
  GROUPS.forEach((gr) => gr.items.forEach((it) => { if (can(perms, gr.g, it.k) === false) n++; }));
  if (areaList(perms)) n++;
  return n;
}

// ===== مصفوفة الحركات لكل شاشة (View · Add · Edit · Delete · Approve · Export · Print) =====
// المفتاح في مستند الصلاحيات: perms.screen["<page>.<act>"] === false = ممنوع. أي مفتاح غير مكتوب = مسموح.
export const SCREEN_ACTS = [
  { a: "view", l: "View" }, { a: "add", l: "Add" }, { a: "edit", l: "Edit" }, { a: "del", l: "Delete" },
  { a: "approve", l: "Approve" }, { a: "export", l: "Export" }, { a: "print", l: "Print" }
];
export const SCREEN_PAGES = [
  { p: "overview", l: "Overview", na: ["add", "edit", "del", "approve"] },
  { p: "ff-employees", l: "Employees (Field Force)", na: ["approve", "print"] },
  { p: "ff-managers", l: "Field Force managers", na: ["approve", "print"] },
  { p: "ff-teams", l: "Teams", na: ["approve", "export", "print"] },
  { p: "ff-products", l: "Products", na: ["approve", "export", "print"] },
  { p: "doctors", l: "Customers / Doctors", na: ["approve"] },
  { p: "reps", l: "Reps", na: ["approve"] },
  { p: "managers", l: "Managers", na: ["approve", "export", "print"] },
  { p: "plans", l: "Visits plans", na: ["add"] },
  { p: "visits", l: "Visits log", na: ["add", "edit"] },
  { p: "map", l: "Tracking & movement map", na: ["add", "edit", "del", "approve", "export", "print"] },
  { p: "reports", l: "Reports center", na: ["add", "edit", "del", "approve"] },
  { p: "settings", l: "Settings", na: ["add", "del", "approve", "export", "print"] },
  { p: "app-log", l: "App sign-ins", na: ["add", "edit", "del", "approve", "export", "print"] },
  { p: "expenses", l: "Expenses", na: ["export", "print"] },
  { p: "car", l: "Car expenses", na: ["export", "print"] },
  { p: "leaves", l: "Leaves", na: ["export", "print"] },
  { p: "timeoff", l: "Time off territory", na: ["export", "print"] },
  { p: "requests", l: "Customer requests", na: ["export", "print"] },
  { p: "events", l: "Events", na: ["export", "print"] }
];
// كل مفتاح صفحة/تاب في التطبيق ← الشاشة اللي بتحكمه في المصفوفة
// (b-visits و b-plans ... إلخ هي نفس الشاشات في القائمة الجانبية)
export const SCREEN_OF = {
  overview: "overview",
  "ff-employees": "ff-employees", "ff-managers": "ff-managers", "ff-teams": "ff-teams", "ff-products": "ff-products",
  doctors: "doctors", customers: "doctors",
  reps: "reps", rep: "reps", "rep-new": "reps",
  managers: "managers",
  plans: "plans", "b-plans": "plans",
  visits: "visits", "b-visits": "visits",
  map: "map", "b-movement": "map",
  reports: "reports", "b-reports": "reports",
  settings: "settings", "app-log": "app-log",
  "b-expenses": "expenses", "b-car": "car",
  "b-leaves": "leaves", "b-timeoff": "timeoff",
  "b-requests": "requests", "b-events": "events"
};
export const screenOf = (key) => SCREEN_OF[String(key || "")] || String(key || "");
// الحركة دي ليها وجود فعلي في الشاشة دي؟ (ولا مفيش لها زرار ولا كتابة = مش منطبقة)
export function actApplies(page, a) {
  const pg = SCREEN_PAGES.find((x) => x.p === screenOf(page));
  if (!pg) return false;
  return (pg.na || []).indexOf(a) === -1;
}
export function screenActs(page) { return SCREEN_ACTS.map((x) => x.a).filter((a) => actApplies(page, a)); }
GROUPS.push({
  g: "screen", l: "Screen actions (per screen)", who: "any", matrix: true,
  items: SCREEN_PAGES.flatMap((pg) => screenActs(pg.p).map((a) => ({ k: pg.p + "." + a, l: pg.l + " — " + (SCREEN_ACTS.find((x) => x.a === a) || {}).l, page: pg.p, act: a })))
});
// فحص حركة: canAct(perms, "doctors", "add") — أي مفتاح غير مكتوب = مسموح، والحركة غير المنطبقة مسموحة دايمًا
// ===== مستويين: صلاحيات الدور + استثناءات الشخص =====
// الدمج: مفتاح الشخص (لو مكتوب) بيكسب، وباقي المفاتيح بتيجي من الدور. لو مفيش دور: زي الأول.
export function mergePerms(role, user) {
  if (!role && !user) return null;
  const out = {};
  GROUPS.forEach((g) => {
    const R = (role && role[g.g]) || {}, U = (user && user[g.g]) || {};
    const o = {};
    Object.keys(R).forEach((k) => { o[k] = R[k]; });
    Object.keys(U).forEach((k) => { o[k] = U[k]; });
    if (Object.keys(o).length) out[g.g] = o;
  });
  const rr = (role && role.ranges) || {}, ur = (user && user.ranges) || {};
  const ranges = {};
  GROUPS.forEach((g) => { ranges[g.g] = Object.assign({}, rr[g.g] || {}, ur[g.g] || {}); });
  out.ranges = ranges;
  const ua = Array.isArray(user && user.areas) ? user.areas : null;
  const ra = Array.isArray(role && role.areas) ? role.areas : null;
  out.areas = ua && ua.length ? ua : (ra || []);
  return out;
}

// الفرق: المفاتيح اللي الشخص غيّرها عن دوره — دي اللي بتتحفظ في مستنده
export function diffPerms(role, user) {
  const out = { ranges: {} };
  GROUPS.forEach((g) => {
    const R = (role && role[g.g]) || {}, U = (user && user[g.g]) || {};
    const o = {};
    Object.keys(U).forEach((k) => { const rv = (k in R) ? R[k] : true; if (U[k] !== rv) o[k] = U[k]; });
    if (Object.keys(o).length) out[g.g] = o;
    out.ranges[g.g] = {};
    const UR = (user && user.ranges && user.ranges[g.g]) || {}, RR = (role && role.ranges && role.ranges[g.g]) || {};
    Object.keys(UR).forEach((k) => {
      const a = UR[k] || {}, b = RR[k] || {};
      if ((a.from || "") !== (b.from || "") || (a.to || "") !== (b.to || "")) out.ranges[g.g][k] = a;
    });
  });
  const ua = Array.isArray(user && user.areas) ? user.areas : [];
  const ra = Array.isArray(role && role.areas) ? role.areas : [];
  if (ua.join("|") !== ra.join("|")) out.areas = ua;
  return out;
}

// عدد الاستثناءات (للعرض)
export function countOverrides(role, user) {
  if (!user) return 0;
  let n = 0;
  GROUPS.forEach((g) => {
    const R = (role && role[g.g]) || {}, U = user[g.g] || {};
    Object.keys(U).forEach((k) => { const rv = (k in R) ? R[k] : true; if (U[k] !== rv) n += 1; });
  });
  const rr = (role && role.ranges) || {}, ur = (user && user.ranges) || {};
  GROUPS.forEach((g) => { Object.keys(ur[g.g] || {}).forEach((k) => { const a = (ur[g.g] || {})[k] || {}, b = (rr[g.g] || {})[k] || {}; if ((a.from || "") !== (b.from || "") || (a.to || "") !== (b.to || "")) n += 1; }); });
  const ua = Array.isArray(user.areas) ? user.areas : null, ra = Array.isArray(role && role.areas) ? role.areas : [];
  if (ua && ua.join("|") !== ra.join("|")) n += 1;
  return n;
}

export function canAct(perms, page, a, today) {
  const pg = screenOf(page);
  if (!actApplies(pg, a)) return true;
  return can(perms, "screen", pg + "." + a, today);
}
