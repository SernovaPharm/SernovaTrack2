import { sectionEnabled, watchSections } from "./shared-sections.js?v=6.262";
import { watchAuth, login, authErrorText, state, subscribe, refreshRepData, markNotifsRead, overdueItems, initBranding, setKickHandler, saveDeviceToken, syncDeviceToken, can, peekNotice, clearKick, changePassword, logout, needsPinChange, startAfterPinChange, clearPinChange } from "./rep-data.js?v=6.262";
import { viewToday, viewPlan, viewDoctors, viewHistory, viewMore, moreAvailable, openPasswordSheet, openPhotoPicker, avatarHtml } from "./rep-views.js?v=6.262";
import { MGR_TABS, startManager, logAppSession } from "./rep-manager.js?v=6.262";
import { applyDir, forceLang, translateTree, dateLoc, t, registerNames } from "./shared-i18n.js?v=6.262";
import { initTitleAnim } from "./shared-title.js?v=6.262";
// الواجهة إنجليزي فقط في Rep app (بدون تغيير أي وظيفة or تصmيm)
applyDir();
initTitleAnim();
import { $, $$, toast, openSheet, noteBox } from "./rep-ui.js?v=6.262";
import { inApp } from "./rep-install.js?v=6.262";
import { setPref, effective } from "./shared-theme.js?v=6.262";
import { esc } from "./shared-utils.js?v=6.262";
import { brandMark, brandNow } from "./shared-branding.js?v=6.262";
import { PASSWORD_MIN } from "./shared-password.js?v=6.262";
import { pushSupported, pushConfigured, pushPermission, enablePush, existingToken } from "./shared-push.js?v=6.262";
import { APP_BUILD, initUpdate } from "./shared-updater.js?v=6.262";
import { hybridNative, startNative } from "./shared-native.js?v=6.262";
import { effSig } from "./shared-perms.js?v=6.262";

const TABS = [["today", "Today", "bi-house-door", viewToday], ["plan", "Plan", "bi-calendar-week", viewPlan], ["doctors", "Doctors", "bi-people", viewDoctors], ["history", "History", "bi-clock-history", viewHistory], ["more", "More", "bi-three-dots", viewMore]];
// التابات الmسmوحة لهذا Rep from شاشة الصلاحيات (تاب mحجوب لا يظهر ولا يُفتح حتى بالرابط)
const REP_TAB_SECTIONS = { today: "b-visits", history: "b-visits", plan: "b-plans", doctors: "doctors" };
const tabsNow = () => state.mode === "manager"
  ? MGR_TABS
  : TABS.filter(([key]) => can("tabs", key) && (key === "more" ? moreAvailable() : sectionEnabled(REP_TAB_SECTIONS[key])));
const firstTab = () => tabsNow()[0]?.[0];
function fixTab() {
  const want = (location.hash || "#" + firstTab()).slice(1);
  if (tabsNow().some(entry => entry[0] === want)) return want;
  const f = firstTab();
  if (f && location.hash !== "#" + f) history.replaceState(null, "", "#" + f);
  return f;
}
let tab = "today", signedIn = false, paintedTab = null;

// Refresh فوري: نسجّل الـ Service Worker (للتشغيل بدون إنترنت),  وupdater.js يفحص النسخة الfromشورة
// عند الفتح وعند الرجوع للتطبيق وكل 5 دقائق وقبل أي عmلية mهmة,  ويعرض «done Refresh التطبيق» then يحدّث.
if (!hybridNative && "serviceWorker" in navigator) navigator.serviceWorker.register("sw.js", { updateViaCache: "none" }).catch(() => {});
startNative(APP_BUILD);
// v2.99: فحص التحديث بيتأجل لما الشاشة تطلع — الفتح بقى أسرع ومفيش شبكة بتزاحم أول رسم
try { const go = () => { try { initUpdate(); } catch (e) {} }; (window.requestIdleCallback || ((f) => setTimeout(f, 1200)))(go); } catch (e) { initUpdate(); }
window.addEventListener("pt-error", e => toast(e.detail, "err", 6000));
// تغيّرت صلاحياتي from لوحة الmدير: نعيد بناء التابات فورًا بدون إعادة تسجيل Sign in
let lastPermsJ = "";
setInterval(() => { try { window.dispatchEvent(new CustomEvent("pt-perms")); } catch (e) {} }, 60000); // mدى التواريخ
window.addEventListener("pt-perms", () => {
  const j = effSig(state.perms);
  if (j === lastPermsJ) return;
  lastPermsJ = j;
  if (!signedIn) return;
  renderShell();
  toast("Your permissions were updated", "inf", 3000);
});

watchSections(() => { if (signedIn) renderShell(); });

function renderLogin(err = "", notice = "") {
  if (!notice) notice = peekNotice();
  const mark = brandMark(state.branding, "logo brand-img") || `<div class="logo">PT</div>`;
  $("#app").innerHTML = `<div class="login"><button class="iconbtn themebtn login-theme" data-themebtn title="Theme"><i class="bi bi-circle-half"></i></button><span id="brand-mark">${mark}</span><h1 id="brand-name">${esc(state.branding.name)}</h1><p>Rep app</p>
    <form class="box" id="lf" autocomplete="off">
      <label class="form-label fw-bold">Code</label><input id="l-code" class="form-control mb-3" autocapitalize="off" autocomplete="username" placeholder="Rep code R-0001 or manager code M-0001">
      <label class="form-label fw-bold">Password</label><input id="l-pin" type="password" maxlength="128" class="form-control pin mb-3" autocomplete="current-password" autocapitalize="off" spellcheck="false" placeholder="Your password">
      <div id="l-err"></div>
      <button class="btn btn-gold w-100 py-2" id="l-btn">Sign in</button></form></div>`;
  $("#lf").onsubmit = async e => {
    e.preventDefault(); const b = $("#l-btn"); b.disabled = true; b.innerHTML = '<span class="spinner-border spinner-border-sm"></span>';
    try { await login($("#l-code").value, $("#l-pin").value); if (state.rep) await openSignedIn(); }
    // v2.19: سطر واحد قصير في شريط الإشعارات الصغير تحت — مفيش بلوك أحمر ومفيش كلام كتير
    catch (x) { b.disabled = false; b.textContent = "Sign in"; try { toast(authErrorText(x), "err"); } catch (e) {} }
  };
  initBranding().then(() => { const m = $("#brand-mark"), n = $("#brand-name"); if (!signedIn && m && n) { m.outerHTML = brandMark(state.branding, "logo brand-img") || `<div class="logo" id="brand-mark">PT</div>`; n.textContent = state.branding.name; } });
}

function renderShell() {
  paintedTab = null;
  const tabs = tabsNow();
  const me = state.rep || {};
  const isMgr = state.mode === "manager";
  const codeLine = [me.code, me.area].filter(Boolean).map((x) => esc(x)).join(" · ");
  $("#app").innerHTML = `<div class="topbar">
    <div class="tb-row">
      ${brandMark(state.branding, "brand-logo-tb tb-logo") || ""}
      <button class="me-photo" id="tb-photo" type="button" title="${me.photo ? "Change profile photo" : "Add a profile photo"}" aria-label="Profile photo">${avatarHtml(me, 36)}<span class="me-cam" aria-hidden="true"><i class="bi bi-camera"></i></span></button>
      <div class="tb-name"><div class="me-name">${esc(me.name || "")}</div><div class="me-sub"><span id="net" class="netdot" title="Online" aria-label="Online"></span>${codeLine ? `<span class="mc">${codeLine}</span>` : ""}${isMgr ? `<span class="mc">${state.me?.role === "manager" ? "General manager" : "Team manager"}</span>` : ""}</div></div>
      <div class="tb-acts">
        <button class="iconbtn themebtn" type="button" data-themebtn title="Theme" aria-label="Theme"><i class="bi bi-circle-half" aria-hidden="true"></i></button>
        <button class="iconbtn bell" id="bell" type="button" title="Notifications" aria-label="Notifications"><i class="bi bi-bell" aria-hidden="true"></i><span class="nbadge" id="nbadge" hidden>0</span></button>
        <button class="iconbtn" id="tb-pw" type="button" title="Change password" aria-label="Change password"><i class="bi bi-key" aria-hidden="true"></i></button>
        <button class="iconbtn" id="tb-out" type="button" title="Sign out" aria-label="Sign out"><i class="bi bi-box-arrow-right" aria-hidden="true"></i></button>
      </div>
    </div>
  </div>
  <div class="content"><div class="rep-sync no-print"><button type="button" class="btn btn-soft btn-sm" id="rep-refresh"><i class="bi bi-arrow-clockwise" aria-hidden="true"></i> Refresh</button></div><div id="view"></div></div>
    ${tabs.length ? `<nav class="bnav" aria-label="Rep navigation"><div class="bnav-track" style="--tab-count:${tabs.length}"><span class="bnav-indicator" aria-hidden="true"></span>${tabs.map(t => `<button type="button" data-t="${t[0]}" aria-controls="view"><i aria-hidden="true" class="bi ${t[2]}"></i><span>${t[1]}</span></button>`).join("")}</div></nav>` : ""}`;
  // v2.99: كل أوامر الحساب في الشريط — صورة الحساب من الصورة نفسها، الباسورد والخروج أيقونتين
  $("#tb-pw").onclick = () => openPasswordSheet();
  $("#tb-out").onclick = () => { logout(); };
  $("#tb-photo").onclick = () => openPhotoPicker(() => { if (signedIn) renderShell(); });
  $("#rep-refresh").onclick = async () => {
    if (!navigator.onLine) return toast("Offline. Connect to the internet to refresh.", "err");
    try {
      if (state.mode === "manager") { await startManager(); renderView(); toast("Refreshed from Firebase", "ok"); return; }
      if (await refreshRepData()) { renderView(); toast("Refreshed from Firebase", "ok"); }
    }
    catch (e) { renderView(); toast(authErrorText(e), "err"); }
  };
  paintSyncStatus();
  $("#bell").onclick = openNotifs; updateBell();
  $$(".bnav button").forEach(b => b.onclick = () => { location.hash = b.dataset.t; });
  updateNet(); renderView();
  translateTree($("#app"));
}
function renderView({ navigate = false } = {}) {
  if (!signedIn) return;
  tab = fixTab();
  const entries = tabsNow();
  const nextIndex = entries.findIndex(entry => entry[0] === tab);
  const current = entries[nextIndex];
  const v = $("#view"); if (!v) return;
  if (!current) { v.innerHTML = '<div class="pcard">No screens are available for this account.</div>'; return; }
  const oldIndex = entries.findIndex(entry => entry[0] === paintedTab);
  const transition = navigate && oldIndex >= 0 && oldIndex !== nextIndex;
  const track = $(".bnav-track");
  track?.style.setProperty("--tab-index", nextIndex);
  $$(".bnav button").forEach(b => {
    const active = b.dataset.t === tab;
    b.classList.toggle("active", active);
    b.classList.toggle("bnav-pulse", transition && active);
    if (active) b.setAttribute("aria-current", "page"); else b.removeAttribute("aria-current");
  });
  try { const L = [state.rep && state.rep.name]; (state.doctors ? [...state.doctors.values()] : []).forEach((x) => L.push(x.name)); (state.visits || []).forEach((x) => L.push(x.doctorName, x.repName)); registerNames(L.filter(Boolean)); } catch (e) {}
  const y = transition ? 0 : window.scrollY;
  if (transition) { v.classList.remove("rep-tab-enter"); void v.offsetWidth; v.style.setProperty("--rep-enter-x", nextIndex > oldIndex ? "10px" : "-10px"); }
  current[3](v); translateTree(v); window.scrollTo(0, y);
  if (transition) v.classList.add("rep-tab-enter");
  paintedTab = tab;
}
// Refresh حي بدون رعشة: نؤجل إعادة الرسm قليلًا,  ونتخطاها أثناء فتح نافذة or الكتابة or إخفاء الشاشة
let rTimer = null, rDirty = false;
function scheduleRender() {
  clearTimeout(rTimer);
  rTimer = setTimeout(() => {
    if (!signedIn) return;
    if ($("#sheet-root")?.children.length) return; // نافذة mفتوحة
    const ae = document.activeElement;
    if (ae && ["INPUT", "TEXTAREA", "SELECT"].includes(ae.tagName) && $("#view")?.contains(ae)) return;
    if (document.hidden) { rDirty = true; return; }
    renderView();
  }, 400);
}
document.addEventListener("visibilitychange", () => { if (!document.hidden && rDirty) { rDirty = false; scheduleRender(); } });
setKickHandler((msg) => toast(msg || "Your account was disabled and you were signed out.", "err", 9000));
let lastNotifKey = null;
function updateBell() {
  const b = $("#nbadge"); if (!b) return;
  const un = liveNotifs().filter(n => !n.read).length;
  b.hidden = !un; b.textContent = un > 9 ? "9+" : un;
  const newest = liveNotifs()[0];
  const key = newest ? newest.id : "none";
  if (lastNotifKey === null) { lastNotifKey = key; return; }
  if (key !== lastNotifKey && newest && !newest.read) noteBox(newest.text || "", newest.kind === "plan" ? "Notification from the manager" : "Message from the manager");
  lastNotifKey = key;
}
// إشعار لسه بيشاور على حاجة موجودة؟ (خطة/يوم/زيارة) — اللي اتحذف بيتشال من القايمة
function notifTargetGone(n) {
  const t = n.target || {};
  if (t.planId) {
    const p = state.plans.get(String(t.planId));
    if (!p) return true;
    const keys = (t.visits || []).map(String);
    if (keys.length) {
      const have = new Set();
      Object.entries(p.days || {}).forEach(([dk, arr]) => (arr || []).forEach(x => have.add(`${dk}|${x.doctorId}`)));
      if (keys.every(k => !have.has(k))) return true;
    }
    const days = (t.days || []).map(String);
    if (days.length && !days.some(dk => (p.days?.[dk] || []).length)) return true;
    return false;
  }
  if (t.visitId) return !(state.visits || []).some(v => v.id === String(t.visitId));
  if (t.requestId) return !(state.requests || []).some(r => r.id === String(t.requestId));
  const m = String(n.text || "").match(/week (\d{4}-\d{2}-\d{2})/);
  if (m && n.kind === "plan") return !state.plans.get(`${state.repId}_${m[1]}`);
  return false;
}
const liveNotifs = () => (state.notifs || []).filter(n => !notifTargetGone(n));
function openNotifs() {
  const L = liveNotifs();
  openSheet(`<h5 class="mb-3"><i class="bi bi-bell-fill ms-2" style="color:var(--gold)"></i>Manager notifications</h5>
    ${L.length ? L.map(n => `<div class="nitem ${n.read ? "" : "unread"}">
      <i class="bi ${n.kind === "plan" ? "bi-calendar-check" : "bi-chat-left-text"}"></i>
      <div><div class="nt">${esc(n.text)}</div><small>${n.serverTime?.seconds ? new Date(n.serverTime.seconds * 1000).toLocaleString(dateLoc()) : ""}</small></div></div>`).join("")
    : `<div class="empty"><i class="bi bi-bell-slash"></i>No notifications yet</div>`}
    <div class="mt-3 pt-3" style="border-top:1px solid var(--line)">
      ${pushBlockHtml()}
    </div>
    <button class="btn btn-soft w-100 mt-3" data-close>Close</button>`);
  markNotifsRead();
}
function pushBlockHtml() {
  if (inApp() && !hybridNative) return `<small class="text-success d-block fw-bold"><i class="bi bi-check-circle-fill me-1"></i>Android notifications are on for this app</small>
    <small class="text-secondary d-block mt-1">They arrive as phone notifications while the app is open or in the background.</small>`;
  if (!pushConfigured()) return `<small class="text-secondary d-block">${esc(t("Notifications are not enabled in this version yet (no push key)."))}</small>`;
  if (!pushSupported()) {
    // v3.4: آيفون — الإشعارات بتشتغل بعد «إضافة إلى الشاشة الرئيسية» على iOS 16.4+
    const ios = /iphone|ipad|ipod/i.test(navigator.userAgent);
    return ios
      ? `<small class="text-secondary d-block">${esc(t("On iPhone, add the app to the Home Screen from Safari to get phone notifications."))}</small>`
      : `<small class="text-secondary d-block">${esc(t("This browser does not support phone notifications. Open the site in Chrome, not inside a WebView app."))}</small>`;
  }
  if (pushPermission() === "granted") {
    if (state.push && state.push.ok) return `<small class="text-success d-block fw-bold"><i class="bi bi-check-circle-fill me-1"></i>Notifications are connected to the server</small>
      <small class="text-secondary d-block mt-1">${esc(t("Notifications work on this device"))}</small>`;
    return `<small class="text-warning d-block fw-bold"><i class="bi bi-exclamation-circle-fill me-1"></i>Notifications are enabled on this device but not connected to the server.</small>
      <button class="btn btn-soft w-100 mt-2" data-pushsync><i class="bi bi-arrow-repeat ms-1"></i> Reconnect</button>`;
  }
  return `<button class="btn btn-gold w-100" data-push><i class="bi bi-bell ms-1"></i> ${esc(t("Enable phone notifications"))}</button>
    <small class="text-secondary d-block mt-2">${esc(t("Allow notifications to be alerted when a message arrives or a plan is approved."))}</small>`;
}
function paintSyncStatus() {
  // سطر "Synced with Firebase · last server sync" اتشال خلاص — بنحدّث حالة زرار Refresh بس
  const btn = $("#rep-refresh"); if (!btn) return;
  btn.disabled = !!state.refreshing;
}
function paintBrand() {
  try {
    const b = state.branding || {};
    const mark = brandMark(b, "brand-logo-tb");
    const logo = document.querySelector(".topbar .brand-logo-tb");
    if (mark && logo) logo.outerHTML = mark;
    const nm = document.querySelector(".topbar .app-name");
    if (nm && b.name) nm.textContent = b.name;
  } catch (e) {}
}
function updateNet() { const n = $("#net"); if (!n) return; const on = navigator.onLine; n.classList.toggle("off", !on); const lbl = on ? "Online" : "Offline"; n.setAttribute("title", lbl); n.setAttribute("aria-label", lbl); }
window.addEventListener("online", () => { updateNet(); paintSyncStatus(); if (signedIn) refreshRepData().catch(() => {});  });
window.addEventListener("offline", () => { updateNet(); paintSyncStatus();  });
window.addEventListener("hashchange", () => renderView({ navigate: true }));
let lastSync = 0;
document.addEventListener("visibilitychange", () => {
  if (document.visibilityState !== "visible" || !signedIn) return;
  if (Date.now() - lastSync < 60000) return;
  lastSync = Date.now();
  syncDeviceToken().then(() => { try { scheduleRender(); } catch (e) {} }).catch(() => {});
});
subscribe(scheduleRender);
subscribe(paintSyncStatus);
subscribe(updateBell);

tab = fixTab();

// v2.74: أول دخول بالباسورد الافتراضي (أول 3 حروف من الاسم + 5 أرقام): لازم يغيّره قبل ما يكمّل
// v3.2: أول دخول بالباسورد الافتراضي — لازم يختار باسورد بتاعه قبل أي شاشة
function renderPasswordGate() {
  const mark = brandMark(state.branding, "logo brand-img") || `<div class="logo">ST</div>`;
  $("#app").innerHTML = `<div class="login"><button class="iconbtn themebtn login-theme" data-themebtn title="Theme"><i class="bi bi-circle-half"></i></button>
    <span id="brand-mark">${mark}</span><h1 id="brand-name">${esc(state.branding.name)}</h1>
    <p style="font-size:.85rem;opacity:.85;margin:0 0 14px;text-align:center">Your manager gave you a temporary password.<br>Choose your own now.</p>
    <form class="box" id="pg" autocomplete="off">
      <label class="form-label fw-bold">New password</label>
      <input id="pg1" type="password" class="form-control mb-2" maxlength="128" autocomplete="new-password" placeholder="At least ${PASSWORD_MIN} characters">
      <label class="form-label fw-bold">Repeat the password</label>
      <input id="pg2" type="password" class="form-control mb-3" maxlength="128" autocomplete="new-password" placeholder="Same password again">
      <div id="pg-msg"></div>
      <button class="btn btn-gold w-100 py-2" id="pg-btn">Save and continue</button></form></div>`;
  const msg = $("#pg-msg");
  $("#pg").onsubmit = async e => {
    e.preventDefault();
    const a = $("#pg1").value, b = $("#pg2").value;
    if (String(a).length < PASSWORD_MIN) { msg.innerHTML = `<div class="alert alert-danger py-2">At least ${PASSWORD_MIN} characters</div>`; return; }
    if (a !== b) { msg.innerHTML = `<div class="alert alert-danger py-2">The two passwords are not the same</div>`; return; }
    const btn = $("#pg-btn"); btn.disabled = true; btn.textContent = "Saving...";
    try { await changePassword(a); }
    catch (x) {
      if (x && x.code === "record-update-refused") { try { toast(x.message, "err", 9000); } catch (e2) {} }
      else { msg.innerHTML = `<div class="alert alert-danger py-2">${esc(x.message || authErrorText(x))}</div>`; btn.disabled = false; btn.textContent = "Save and continue"; return; }
    }
    clearPinChange();
    try { startAfterPinChange(); } catch (e3) {}
    openSignedIn();
  };
  initBranding().then(() => { const m = $("#brand-mark"), n = $("#brand-name"); if (m && n && !$("#pg")?.dataset.done) { m.outerHTML = brandMark(state.branding, "logo brand-img") || `<div class="logo" id="brand-mark">ST</div>`; n.textContent = state.branding.name; } }).catch(() => {});
}
async function openSignedIn() {
  clearKick();
  const uid = state.uid;
  // v5.2: مفيش شاشة إجبار على تغيير الباسورد — الدخول مباشر، والتغيير اختياري من أيقونة المفتاح
  // v2.99: الشاشة بتطلع فورًا بالهوية المخزنة على الجهاز، وقراءة الهوية من السيرفر بتحدّثها بعدين
  state.branding = brandNow();
  signedIn = true; renderShell();
  initBranding().then(() => { if (signedIn && state.uid === uid) paintBrand(); }).catch(() => {});
  // v2.92: حساب ناقص الإعداد بيترفض كل حفظ منه — نقولها مرة عند الدخول
  if (state.setupProblem) setTimeout(() => { if (signedIn) toast(state.setupProblem, "err", 14000); }, 700);
  if (state.mode === "manager") {
    // v6.0: سجل دخول التطبيق + بيانات الفريق (بفريقه هو بس)
    logAppSession();
    startManager().catch(() => {});
  } else {
    syncDeviceToken().then(() => scheduleRender()).catch(() => {});
  }
  setTimeout(() => { if (signedIn && state.sources.p === "server" && state.sources.v === "server") { const n = overdueItems().length; if (n) toast("Alert: you have a missed visit", "err", 7000); } }, 2500);
}
watchAuth(
  openSignedIn,
  () => { signedIn = false; renderLogin(); },
  e => { signedIn = false; renderLogin(authErrorText(e)); }
);

// زر تبديل Theme (داكن/فاتح) في الشريط العلوي وشاشة الSign in
document.addEventListener("click", e => {
  const ps = e.target.closest("[data-pushsync]");
  if (ps) {
    ps.disabled = true;
    syncDeviceToken().then(rid => {
      if (rid) { toast("Notifications connected to the server", "ok"); openNotifs(); }
      else { toast("Not connected yet. Make sure notifications are allowed in the browser and try again.", "err", 5000); ps.disabled = false; }
    }).catch(() => { toast("Could not connect", "err"); ps.disabled = false; });
    return;
  }
  const pb = e.target.closest("[data-push]");
  if (pb) {
    pb.disabled = true;
    enablePush().then(tk => { if (!tk) throw new Error("Notifications were not allowed."); return saveDeviceToken(tk).then(() => tk); }).then(() => { toast(t("Notifications work on this device"), "ok"); openNotifs(); })
      .catch(err => { toast(err.message || String(err), "err", 5000); pb.disabled = false; });
    return;
  }
  const b = e.target.closest("[data-themebtn]"); if (!b) return;
  setPref(effective() === "dark" ? "light" : "dark");
});
