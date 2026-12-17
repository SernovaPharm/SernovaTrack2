import { sectionEnabled, watchSections } from "./shared-sections.js";
import { initUpdate } from "./shared-updater.js";
import { effective, setPref } from "./shared-theme.js";
import { applyDir, translateTree, dateLoc, registerNames } from "./shared-i18n.js";
import { initTitleAnim } from "./shared-title.js";
applyDir();
initTitleAnim();
import { watchAuth, login, logout, errText, state, subscribe, initBranding, can, peekNotice, needsOwnPasswordChange, markOwnPasswordChanged, clearTypedPassword } from "./dash-data.js";
import { changeOwnPassword, passwordProblem, PASSWORD_MIN } from "./shared-password.js";
import { $, $$, toast } from "./dash-ui.js";
import { esc } from "./shared-utils.js";
import { brandMark } from "./shared-branding.js";
import overview from "./dash-page-overview.js";
import reps from "./dash-page-reps.js";
import plans from "./dash-page-plans.js";
import visits from "./dash-page-visits.js";
import map from "./dash-page-map.js";
import reports from "./dash-page-reports.js";
import settings from "./dash-page-settings.js";
import bplansPage from "./dash-page-bplans.js";
import { leavesPage, timeOffPage } from "./dash-page-requests.js";
import { visitsLogPage, movementPage, expensesPageObj, carExpensesPageObj, requestsPageObj, eventsPageObj } from "./dash-page-ops.js";
import repPage from "./dash-page-rep.js";
import repNew from "./dash-page-repnew.js";
import managers from "./dash-page-managers.js";
import { ffPeoplePage } from "./dash-page-ffpeople.js";
// v2.78: شاشة إدارة الحسابات — كل الحسابات الحقيقية + حذف فعلي
import accountsPage from "./dash-page-acct.js";
import ffTeams from "./dash-page-ffteams.js";
import ffProducts from "./dash-page-ffproducts.js";
import customersPage from "./dash-page-customers.js";
import permsPage from "./dash-page-perms.js";
import { effSig } from "./shared-perms.js";
import { openPushPanel, initPush } from "./dash-pushui.js";
import { startFF } from "./shared-ff.js";
import { initMobile, applyMobile } from "./dash-mobile.js";

const ffEmployees = ffPeoplePage("employees");
const ffManagersPage = ffPeoplePage("managers");
const PAGES = {
  overview: [overview, "bi-speedometer2"], reps: [reps, "bi-people"], managers: [managers, "bi-diagram-3"], doctors: [customersPage, "bi-person-vcard"], plans: [plans, "bi-calendar-week"],
  visits: [visits, "bi-clipboard2-check"], map: [map, "bi-map"], reports: [reports, "bi-file-earmark-bar-graph"], settings: [settings, "bi-gear"],
  perms: [permsPage, "bi-shield-lock"], accounts: [accountsPage, "bi-key"],
  "ff-employees": [ffEmployees, "bi-person-badge"], "ff-managers": [ffManagersPage, "bi-diagram-3"],
  "ff-teams": [ffTeams, "bi-people-fill"], "ff-products": [ffProducts, "bi-box-seam"],
  "b-plans": [bplansPage, "bi-calendar-week"],
  "b-leaves": [leavesPage, "bi-calendar-x"], "b-timeoff": [timeOffPage, "bi-geo-alt"],
  "b-visits": [visitsLogPage, "bi-clipboard2-check"], "b-movement": [movementPage, "bi-signpost-split"],
  "b-expenses": [expensesPageObj, "bi-wallet2"], "b-car": [carExpensesPageObj, "bi-car-front"],
  "b-reports": [reports, "bi-file-earmark-bar-graph"], "b-requests": [requestsPageObj, "bi-inbox"], "b-events": [eventsPageObj, "bi-calendar-event"],
};
// المشرف (مدير الفريق) لا يرى إدارة المناديب والمشرفين والإعدادات
const ADMIN_ONLY = new Set(["reps", "managers", "settings", "accounts", "rep", "rep-new", "perms", "ff-employees", "ff-managers", "ff-teams", "ff-products", "b-leaves", "b-timeoff", "b-visits", "b-movement", "b-expenses", "b-car", "b-requests", "b-events"]);
const isSup = () => state.me?.role === "supervisor";
const HIDDEN = { rep: [repPage, "reps"], "rep-new": [repNew, "reps"] };

// v1.72: قائمة الأدمن الجديدة (مجموعات بتتفتح في نفس المكان). باقي الأدوار زي ما هي.
const ADMIN_NAV = [
  { type: "item", key: "overview", label: "Overview", icon: "bi-speedometer2" },
  { type: "group", id: "ff", label: "Field Force", icon: "bi-people", items: [
    { key: "ff-employees", label: "Employees", icon: "bi-person-badge" },
    { key: "accounts", label: "Login accounts", icon: "bi-key" },
    { key: "ff-managers", label: "Managers", icon: "bi-diagram-3" },
    { key: "ff-teams", label: "Team", icon: "bi-people-fill" },
    { key: "ff-products", label: "Products", icon: "bi-box-seam" }
  ] },
  { type: "group", id: "cust", label: "Customers", icon: "bi-person-vcard", items: [
    { key: "doctors", label: "Doctors", icon: "bi-person-vcard" }
  ] },
  { type: "group", id: "plan", label: "Planning", icon: "bi-calendar-week", items: [
    { key: "b-plans", label: "Visits Plans", icon: "bi-calendar-week" },
    { key: "b-leaves", label: "Leaves", icon: "bi-calendar-x" },
    { key: "b-timeoff", label: "Time Off Territory", icon: "bi-geo-alt" }
  ] },
  { type: "group", id: "vis", label: "Visits", icon: "bi-clipboard2-check", items: [
    { key: "b-visits", label: "Visits Log", icon: "bi-clipboard2-check" },
    { key: "b-movement", label: "Movement Log", icon: "bi-signpost-split" }
  ] },
  { type: "group", id: "exp", label: "Expenses", icon: "bi-wallet2", items: [
    { key: "b-expenses", label: "Expenses", icon: "bi-wallet2" },
    { key: "b-car", label: "Car Expenses", icon: "bi-car-front" }
  ] },
  { type: "group", id: "mkt", label: "Marketing", icon: "bi-megaphone", items: [
    { key: "b-requests", label: "Customer Request", icon: "bi-inbox" },
    { key: "b-events", label: "Events", icon: "bi-calendar-event" }
  ] },
  { type: "group", id: "adm", label: "Administration", icon: "bi-sliders", items: [
    { key: "settings", label: "Settings", icon: "bi-gear" },
    { key: "perms", label: "Permissions", icon: "bi-shield-lock" }
  ] },
  { type: "item", key: "b-reports", label: "Reports", icon: "bi-file-earmark-bar-graph" }
];
const ADMIN_LABELS = (() => { const m = {}; ADMIN_NAV.forEach(n => { if (n.items) n.items.forEach(i => { m[i.key] = i.label; }); else if (n.key) m[n.key] = n.label; }); return m; })();
const adminNavHtml = () => {
  const allowed = new Set(Object.keys(PAGES).filter(canPage));
  let i = 0;
  return ADMIN_NAV.map(n => {
    if (n.type === "sep") return "";
    if (n.type === "item") {
      if (!allowed.has(n.key)) return "";
      i += 1;
      return `<a class="nl" href="#/${n.key}" data-k="${n.key}" style="--i:${i}" title="${esc(n.label)}"><i class="bi ${n.icon}"></i><span class="nl-t">${esc(n.label)}</span>${n.soon ? `<span class="soon-tag">Soon</span>` : ""}</a>`;
    }
    const kids = n.items.filter(x => allowed.has(x.key));
    if (!kids.length) return "";
    i += 1;
    return `<div class="ng" data-g="${n.id}"><button type="button" class="ng-h" data-g="${n.id}" aria-expanded="false" style="--i:${i}"><i class="bi ${n.icon}"></i><span class="ng-t">${esc(n.label)}</span><i class="bi bi-chevron-down ng-c"></i></button><div class="ng-kids"><div>${kids.map(x => `<a class="nl kid" href="#/${x.key}" data-k="${x.key}" title="${esc(x.label)}"><span class="kd"></span><span class="nl-t">${esc(x.label)}</span>${x.soon ? `<span class="soon-tag">Soon</span>` : ""}</a>`).join("")}</div></div></div>`;
  }).join("");
};
let lastRaw = "", current = "overview", signedIn = false, timer = null, active = null, watch = null, lastPerms = "";
// هل تظهر هذه الصفحة لهذا المستخدم؟ (المشرف لا يرى صفحات الإدارة العامة، والصلاحيات تحجب الباقي)
// Movement Log للمدير/الأدمن فقط: مش للمشرف ومش للمندوب، ومفيش أي نسخة منه في تطبيق المندوب
const MANAGER_ONLY = new Set(["b-movement"]);
const canPage = (k) => sectionEnabled(k) && (!isSup() || !ADMIN_ONLY.has(k)) && can("pages", k) && (!MANAGER_ONLY.has(k) || state.me?.role === "manager");
watchSections(() => { if (signedIn) renderShell(); });
// أول صفحة يفتح عليها الأدمن: شاشات Field Force الجديدة ثم Customers، وبعدها أول صفحة مسموحة
const LANDING = ["overview", "ff-employees", "ff-managers", "ff-teams", "ff-products", "doctors"];
const firstAllowed = () => LANDING.find((k) => PAGES[k] && canPage(k)) || Object.keys(PAGES).find((k) => canPage(k)) || "overview";

function renderLogin(err = "", notice = "") {
  applyDir();
    if (!notice) notice = peekNotice();
  const mark = brandMark(state.branding, "login-logo login-logo-img mx-auto mb-3") || `<div class="login-logo mx-auto mb-3">PT</div>`;
  const lamp = `<svg viewBox="0 0 240 420" class="lp-svg" aria-hidden="true"><defs><linearGradient id="lpS" x1="0" x2="1"><stop offset="0" stop-color="#6b4a2a"/><stop offset=".5" stop-color="#f2c98a"/><stop offset="1" stop-color="#6b4a2a"/></linearGradient></defs>
    <g stroke="#b98d55" stroke-width="3" stroke-linecap="round" fill="none"><path d="M120 150 L52 400"/><path d="M120 150 L188 400"/><path d="M120 150 L120 405"/></g>
    <ellipse cx="120" cy="408" rx="86" ry="7" fill="#000" opacity=".5"/>
    <path d="M70 40 L170 40 L196 140 L44 140 Z" fill="url(#lpS)" class="lp-shade"/>
    <g class="lp-ribs" stroke="rgba(60,30,0,.35)" stroke-width="2"><path d="M95 40 L82 140"/><path d="M120 40 L120 140"/><path d="M145 40 L158 140"/></g>
    <rect x="116" y="140" width="8" height="14" fill="#b98d55"/><circle cx="170" cy="150" r="5" fill="#d9a85f" class="lp-pull"/></svg>`;
  $("#app").innerHTML = `<div class="login-wrap lp-wrap" id="lpw"><div class="lp-bokeh"></div><div class="lp-cone"></div>
    <button type="button" class="lp-lamp" id="lp-lamp" title="💡">${lamp}</button>
    <form class="login-card lp-card" id="lf"><span id="brand-mark">${mark}</span>
    <h4 class="fw-bold lp-h" id="brand-name">${esc(state.branding.name)}</h4><p class="lp-sub mb-4 app-name">Sernova Track Dashboard</p>
    <label class="form-label fw-bold" id="l-e-lb">Code or email</label><input id="l-e" type="text" class="form-control mb-3" autocomplete="username" autocapitalize="off" spellcheck="false" required>
    <label class="form-label fw-bold">Password</label><input id="l-p" type="password" class="form-control mb-3" autocomplete="current-password" required>
    <div id="l-err">${err ? `<div class="alert alert-danger py-2">${esc(err)}</div>` : ""}${notice ? `<div class="login-note py-2 small">${esc(notice)}</div>` : ""}</div>
    <button class="btn btn-gold w-100 py-2 lp-btn" id="l-b">Sign in</button></form></div>`;
  $("#lp-lamp").onclick = () => $("#lpw").classList.toggle("lp-on");
  translateTree($("#app"));
  $("#lf").onsubmit = async e => {
    e.preventDefault(); const b = $("#l-b"); b.disabled = true;
    try { await login($("#l-e").value, $("#l-p").value); } catch (x) { $("#l-err").innerHTML = `<div class="alert alert-danger py-2">${esc(errText(x))}</div>`; b.disabled = false; }
  };
  initBranding().then(() => { const m = $("#brand-mark"), n = $("#brand-name"); if (!signedIn && m && n) { m.outerHTML = brandMark(state.branding, "login-logo login-logo-img mx-auto mb-3") || `<div class="login-logo mx-auto mb-3" id="brand-mark">PT</div>`; n.textContent = state.branding.name; } });
}
// v2.74: أول دخول بالباسورد الافتراضي — شاشة إجبارية لحد ما المدير يحدد باسورد بتاعه.
// الباسورد بيتغيّر من مسار Firebase REST بتوكن جلسته هو، والعلامة الافتراضية بتتشال من سجله.
function renderPasswordGate() {
  applyDir();
  const me = state.me || {};
  $("#app").innerHTML = `<div class="pw-gate" id="pw-gate"><form class="pw-gate-card" id="pwf">
    <div class="pw-gate-icon"><i class="bi bi-shield-lock"></i></div>
    <h1>Change your password</h1>
    <p>You signed in with the default password. Set your own password before opening the dashboard.</p>
    <label class="form-label" for="pw-new">New password (at least ${PASSWORD_MIN} characters)</label>
    <input id="pw-new" type="password" maxlength="128" autocomplete="new-password" class="form-control mb-2">
    <label class="form-label" for="pw-new2">Confirm new password</label>
    <input id="pw-new2" type="password" maxlength="128" autocomplete="new-password" class="form-control mb-2">
    <div id="pw-msg" class="small text-danger mb-2" role="alert"></div>
    <button type="submit" class="btn btn-gold w-100 py-2" id="pw-ok">Save and continue</button>
    <button type="button" class="btn btn-soft w-100 mt-2" id="pw-out">Sign out</button></form></div>`;
  translateTree($("#app"));
  const msg = (t) => { const m = $("#pw-msg"); if (m) m.textContent = t || ""; };
  $("#pw-out").onclick = async () => { try { await logout(); } catch (e) {} };
  $("#pwf").onsubmit = async (e) => {
    e.preventDefault();
    const b = $("#pw-ok");
    const n = $("#pw-new").value || "", n2 = $("#pw-new2").value || "";
    const problem = passwordProblem(n);
    if (problem) return msg(problem);
    if (n !== n2) return msg("The two passwords do not match");
    b.disabled = true; msg("");
    try {
      await changeOwnPassword(n);
      await markOwnPasswordChanged(n);
      clearTypedPassword();
      b.disabled = false;
      signedIn = true;
      renderShell();
      toast("Password changed", "ok");
    } catch (x) {
      b.disabled = false;
      msg(errText(x) || "Could not change the password");
    }
  };
}

function renderShell() {
  if (needsOwnPasswordChange()) { renderPasswordGate(); return; }
  const smark = brandMark(state.branding, "logo brand-img") || `<div class="logo">PT</div>`;
  // v1.72: شاشة الأدمن (المدير) بالإنجليزي فقط ومن غير مفتاح لغة. المشرف زي ما هو.
  // v2.78: العنوان الداخلي للحساب (كود@pharmatrack.local) عمره ما يظهر — بنعرض الاسم
  // v2.82: مفيش أي بريد بيتعرض — الاسم أو الكود بس
  const shownId = (state.me && (state.me.name || state.me.code)) || "Manager";
  const admin = !isSup();
    // مجموعات القائمة الجانبية (زي الريل): بند رئيسي، ثم المتابعة، ثم الإدارة
  const NAV_GROUPS = [
    { label: "", keys: ["overview"] },
    { label: "Follow-up", keys: ["reps", "managers", "doctors", "plans", "visits", "map"] },
    { label: "Administration", keys: ["reports", "settings", "perms"] }
  ];
  const allowed = Object.keys(PAGES).filter(canPage);
  const used = new Set();
  const groups = NAV_GROUPS.map(g => { const keys = g.keys.filter(k => allowed.includes(k)); keys.forEach(k => used.add(k)); return { label: g.label, keys }; });
  const rest = allowed.filter(k => !used.has(k)); // صفحات الأدمن الجديدة ما تظهرش لباقي الأدوار
  if (rest.length) groups[groups.length - 1].keys.push(...rest);
  let idx = 0;
  const legacyNav = groups.filter(g => g.keys.length).map(g =>
    (g.label ? `<div class="nav-sec"><span>${esc(g.label)}</span></div>` : "") +
    g.keys.map(k => `<a class="nl" href="#/${k}" data-k="${k}" style="--i:${(idx += 1)}" title="${esc(PAGES[k][0].title)}"><i class="bi ${PAGES[k][1]}"></i><span class="nl-t">${esc(PAGES[k][0].title)}</span></a>`).join("")
  ).join("");
  const navHtml = admin ? adminNavHtml() : legacyNav;
  const min = (() => { try { return localStorage.getItem("pt-side-min") === "1"; } catch (e) { return false; } })();
  document.body.classList.toggle("side-min", min);
  $("#app").innerHTML = `<aside class="side" id="side"><button type="button" class="side-x" id="side-x" aria-label="Close menu" title="Close menu"><i class="bi bi-x-lg"></i></button><button type="button" class="side-tgl" id="side-tgl" aria-label="Collapse menu" title="Collapse menu"><i class="bi bi-chevron-double-left"></i></button>
    <div class="brand" id="side-brand">${smark}<span class="brand-t app-name">Sernova Track Dashboard</span></div>
    <nav>${navHtml}</nav>
    </aside>
    <div class="backdrop" id="bd"></div>
    <div class="main"><div class="tb"><button class="btn btn-soft d-lg-none" id="burger"><i class="bi bi-list"></i></button><h4 id="ttl"></h4><div class="tb-sp"></div>
      <div class="tb-tools">
        <button class="btn btn-soft" id="theme-btn" type="button" aria-pressed="false" title="Dark mode"><i class="bi bi-moon-stars"></i></button>
        <button class="btn btn-soft" id="bell" title="Phone notifications"><i class="bi bi-bell"></i></button>
        <div class="tb-acct"><span class="tb-mail" title="${esc(shownId)}">${esc(shownId)}</span><button class="btn btn-soft btn-sm" id="out" title="Sign out"><i class="bi bi-box-arrow-left"></i><span class="tb-out-t">Sign out</span></button></div>
        <span class="tb-date"><i class="bi bi-calendar3 me-1"></i>${esc(new Date().toLocaleDateString(dateLoc(), { weekday: "long", day: "numeric", month: "long" }))}</span>
      </div></div><div class="page" id="page"></div></div>`;
  $("#out").onclick = logout;
  // زر واحد للمظهر: كل ضغطة بتبدّل بين الفاتح والداكن (مفيش قايمة ولا وضع تلقائي من هنا)
  const thBtn = $("#theme-btn");
  const paintTheme = () => {
    const t = effective(), toDark = t !== "dark";
    const ic = thBtn.querySelector("i");
    if (ic) ic.className = "bi " + (t === "dark" ? "bi-sun" : "bi-moon-stars");
    const lbl = toDark ? "Dark mode" : "Light mode";
    thBtn.setAttribute("title", lbl);
    thBtn.setAttribute("aria-label", lbl);
    thBtn.setAttribute("aria-pressed", String(t === "dark"));
  };
  const toggleTheme = () => { setPref(effective() === "dark" ? "light" : "dark"); paintTheme(); };
  thBtn.onclick = toggleTheme;
  // Enter/Space من الكيبورد: بنمنع التنفيذ الافتراضي عشان مايحصلش تبديل مرتين
  thBtn.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); toggleTheme(); } });
  paintTheme();
  window.addEventListener("pt-theme", paintTheme);
  translateTree($("#app"));
  // زر طي/فتح الشريط الجانبي (يتحفظ الاختيار)
  const tgl = $("#side-tgl");
  const paintTgl = () => {
    const on = document.body.classList.contains("side-min");
    tgl.setAttribute("aria-label", on ? "Expand menu" : "Collapse menu");
    tgl.setAttribute("title", on ? "Expand menu" : "Collapse menu");
    tgl.setAttribute("aria-expanded", String(!on));
  };
  paintTgl();
  tgl.onclick = () => {
    document.body.classList.toggle("side-min");
    try { localStorage.setItem("pt-side-min", document.body.classList.contains("side-min") ? "1" : "0"); } catch (e) {}
    paintTgl();
  };
  // اختصار Ctrl+B / Cmd+B لطي القائمة (زي محررات الكود)
  if (!window.__ptSideKey) {
    window.__ptSideKey = true;
    document.addEventListener("keydown", (e) => {
      if (!(e.ctrlKey || e.metaKey) || String(e.key).toLowerCase() !== "b") return;
      if (!document.querySelector("#side-tgl")) return;
      e.preventDefault();
      document.querySelector("#side-tgl").click();
    });
  }
  $("#bell").onclick = openPushPanel;
  initPush();
  lastPerms = effSig(state.perms);
  $("#burger").onclick = () => { $("#side").classList.add("open"); $("#bd").classList.add("show"); document.body.classList.add("nav-open"); };
  $("#bd").onclick = closeSide;
  const sideX = $("#side-x");
  if (sideX) sideX.onclick = closeSide;
  $$(".nl").forEach(a => a.onclick = closeSide);
  if (admin) {
    $$(".ng-h").forEach(h => h.addEventListener("click", () => {
      const g = h.parentElement;
      if (document.body.classList.contains("side-min")) { document.body.classList.remove("side-min"); try { localStorage.setItem("pt-side-min", "0"); } catch (e) {} paintTgl(); }
      const on = !g.classList.contains("open");
      g.classList.toggle("open", on);
      h.setAttribute("aria-expanded", String(on));
    }));
    $$(".ng-h, .side a.nl").forEach(el => el.addEventListener("pointerdown", (ev) => {
      const r = el.getBoundingClientRect();
      const s = document.createElement("span"); s.className = "rip";
      s.style.left = ((ev.clientX || r.left + r.width / 2) - r.left) + "px";
      s.style.top = ((ev.clientY || r.top + r.height / 2) - r.top) + "px";
      el.appendChild(s);
      setTimeout(() => s.remove(), 800);
    }));
  }
  go();
}
function closeSide() { $("#side")?.classList.remove("open"); $("#bd")?.classList.remove("show"); document.body.classList.remove("nav-open"); }
function go() {
  if (!signedIn) return;
  let raw = location.hash.replace("#/", "") || firstAllowed();
  // صفحة ممنوعة (بصلاحية أو بدور): نرجع لأول صفحة مسموحة — لا تُفتح حتى بالرابط
  if (!canPage(raw.split("/")[0]) && !HIDDEN[raw.split("/")[0]]) { raw = firstAllowed(); location.hash = "#/" + raw; }
  const [k0, arg] = raw.split("/");
  const entry = PAGES[k0] || HIDDEN[k0]; const k = entry ? k0 : "overview"; current = PAGES[k] ? k : (HIDDEN[k] ? HIDDEN[k][1] : "overview");
  const [page] = entry || PAGES.overview;
  if (active && active !== page && active.destroy) active.destroy();
  if (active !== page || lastRaw !== raw) { const h = $("#page"); if (h) { delete h.dataset.built; h.innerHTML = ""; } }
  lastRaw = raw; active = page;
  $$(".nl").forEach(a => a.classList.toggle("active", a.dataset.k === current));
  if (!isSup()) $$(".ng").forEach(g => { const has = !!g.querySelector(`.nl.kid[data-k="${current}"]`); g.classList.toggle("open", has); const h = g.querySelector(".ng-h"); if (h) h.setAttribute("aria-expanded", String(has)); });
  $("#ttl").textContent = (!isSup() && ADMIN_LABELS[k]) ? ADMIN_LABELS[k] : page.title;
  try { regNames();
    page.render($("#page"), arg ? decodeURIComponent(arg) : undefined); translateTree($("#page")); translateTree($(".tb")); } catch (e) {
    console.error(e);
    const pg = $("#page");
    if (pg) pg.innerHTML = `<div class="alert alert-danger"><b>This page could not be displayed.</b><br><small>${esc(e && e.message || String(e))}</small></div>`;
  }
  try { startFF(); } catch (e) {}
  try { applyMobile($("#page")); } catch (e) {}
  closeSide();
  if (!page.blank) showHealth();
  clearTimeout(watch);
  watch = setTimeout(() => { const pg = $("#page"); if (pg && pg.querySelector(".skel")) pg.insertAdjacentHTML("afterbegin", `<div class="alert alert-warning">The data has not arrived yet. Check your internet connection and that the Firestore rules are published. If it keeps happening, send a screenshot of this page.</div>`); }, 9000);
}
function showHealth() {
  const pg = $("#page"); if (!pg) return;
  const errs = Object.entries(state.errors || {});
  pg.querySelector("#health")?.remove();
  if (!errs.length) return;
  const hint = errs.some(([, c]) => String(c).includes("permission")) ? "Most likely the Firestore rules or the manager profile: make sure you published the full firestore.rules file, and that your profiles document exists with role set to exactly manager (lowercase, no spaces)." : "Check your internet connection, then reload the page.";
  pg.insertAdjacentHTML("afterbegin", `<div class="alert alert-danger" id="health"><b>Some data could not be loaded:</b> ${errs.map(([k, c]) => `${esc(k)} (${esc(String(c))})`).join(", ")}<br><small>${hint}</small></div>`);
}
// تغيّر الصلاحيات لحظيًا: نعيد بناء القائمة والصفحة بدون إعادة تسجيل دخول
// v2.79: التنظيف التلقائي بيحصل من غير أي زرار — بنقول بس إنه حصل (مفيش أي خطوة مطلوبة)
window.addEventListener("pt-swept", (ev) => {
  const d = (ev && ev.detail) || {};
  const n = (d.removed || 0) + (d.authOnly || 0);
  if (n) toast(`${n} login account${n === 1 ? "" : "s"} removed automatically`, "ok", 6000);
  // v2.85: الحسابات اللي عليها بيانات ما بتتحذفش أوتوماتيك — سطر واحد بالكودات، والحذف من شاشة الحسابات
  const kept = d.kept || [];
  if (kept.length) toast(`${kept.length} account${kept.length === 1 ? "" : "s"} kept because ${kept.length === 1 ? "it has" : "they have"} data: ${kept.slice(0, 12).join(", ")}${kept.length > 12 ? " +" + (kept.length - 12) : ""} - remove from Login accounts`, "inf", 9000);
});
window.addEventListener("pt-perms", () => {
  const j = effSig(state.perms);
  if (j === lastPerms || !signedIn) return;
  lastPerms = j;
  renderShell();
  toast("Your permissions were updated", "inf", 3000);
});
// مدى التواريخ: نفحص كل دقيقة لو صلاحية بدأت أو انتهت (تتشال لوحدها)
setInterval(() => { try { window.dispatchEvent(new CustomEvent("pt-perms")); } catch (e) {} }, 60000);
window.addEventListener("pt-theme", () => { try { if (typeof go === "function" && document.querySelector("#page")) go(); } catch (e) {} });
window.addEventListener("hashchange", () => {
  // v1.53: مفيش انتقال ولا تأثير بين التبويبات — الصفحة بتتغير فورًا
  go();
  window.scrollTo(0, 0);
});
// كل أسماء الأطباء والمناديب تتسجل عند الترجمة: تفضل عربي في الوضع الإنجليزي
function regNames() {
  try {
    const L = [];
    (state.doctors ? [...state.doctors.values()] : []).forEach((x) => L.push(x.name));
    (state.reps ? [...state.reps.values()] : []).forEach((x) => L.push(x.name));
    (state.managers || []).forEach((x) => L.push(x.name));
    (state.visits || []).forEach((v) => { L.push(v.doctorName, v.repName); });
    (state.plans ? [...state.plans.values()] : []).forEach((p) => L.push(p.repName));
    registerNames(L.filter(Boolean));
  } catch (e) {}
}

// تحديث حي للصفحة عند وصول بيانات جديدة (بدون إزعاج أثناء الكتابة)
subscribe(() => {
  regNames();
  clearTimeout(timer);
  timer = setTimeout(() => {
    if (!signedIn) return;
    const ae = document.activeElement;
    if (ae && ["INPUT", "TEXTAREA", "SELECT"].includes(ae.tagName) && $("#page")?.contains(ae)) return;
    if (document.querySelector(".modal.show")) return;
    if (active && active.noLive && $("#rf-ok")) return;
    go();
  }, 500);
});
try { initMobile(); } catch (e) {}
watchAuth(async () => { await initBranding(); signedIn = true; if (needsOwnPasswordChange()) { renderPasswordGate(); return; } renderShell(); }, () => { signedIn = false; active?.destroy?.(); active = null; renderLogin(); }, e => { signedIn = false; active?.destroy?.(); active = null; renderLogin(errText(e)); });
window.addEventListener("pt-brand", () => { const b = $("#side-brand"); if (b) b.innerHTML = (brandMark(state.branding, "logo brand-img") || `<div class="logo">PT</div>`) + esc(state.branding.name); });

// تحديث فوري للوحة المدير: نفس آلية التطبيق — تقرأ version.json وتعرض «تم تحديث التطبيق» ثم تحدّث
if ("serviceWorker" in navigator) navigator.serviceWorker.register("./sw.js", { updateViaCache: "none" }).catch(() => {});
initUpdate();
