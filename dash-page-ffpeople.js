import { currentManagerProfiles } from "./shared-manager-roster.js?v=6.210";
// ===== Field Force: Employees / Managers (سجلات بيانات فقط) =====
import { errText, denyAct, createRep, attachManagerLogin, authErrText, state, resetPin, prepareRepLogin, setManagerLoginBlocked, managerAccount, managerAccounts, retireManagerProfile, loginPasswords, nextManagerCode, nextEmployeeCode, managerUidByCode, removeRepAccount, deleteSupervisor, markTempPassword } from "./dash-data.js?v=6.210";
import { $, modal, toast, confirmBox, pageHead, skeleton, blockedMsg } from "./dash-ui.js?v=6.210";
// v2.88: زر الفريق على صفوف Field Force → Managers — نفس نافذة اختيار المناديب القديمة
import { teamModal } from "./dash-page-managers.js?v=6.210";
import { bulkBar, bulkCell, wireBulk } from "./shared-bulk.js?v=6.210";
import { esc, normCode, repEmail, displayCode } from "./shared-utils.js?v=6.210";
import { exportParts } from "./shared-reportkit.js?v=6.210";
import { LOGIN_HEADERS, employeeRows, managerRows, employeeLogin, loginSummary, stripMeta, PW_COL, NOTE_COL, EMAIL_COL, setSessionPw, sessionPw } from "./shared-logins.js?v=6.210";
import { setTempPassword, authWarnText } from "./shared-auth-admin.js?v=6.210";
// v2.74: الباسورد الافتراضي = أول 3 حروف من الاسم + 5 أرقام، وفحص إن الباسورد القديم لسه شغال
import { defaultPassword, passwordWorks, PASSWORD_MIN } from "./shared-password.js?v=6.210";
import {
  ff, onFF, startFF, ffReady, ffError, TITLES, nextCode, saveEmployee, saveManagerLogin, setManagerLoginFlag, deleteEmployee, managerUsers,
  comboHtml, dateHtml, wireFF, val, clearManagerLoginPw,
  ffUpsert, ffRemove, ffRemoveMany, ffRevert, newRecordId
} from "./shared-ff.js?v=6.210";
import { openTeamForm } from "./dash-page-ffteams.js?v=6.210";
// v2.79: الحسابات اللي ملهاش سجل موظف بتتشال أوتوماتيك (dash-data.js → autoSweep) — مفيش زرار هنا

const norm = (v) => String(v || "").toLowerCase().replace(/\s+/g, " ").trim();
// v2.74: الباسورد الافتراضي بسيط ومبني على الاسم: أول 3 حروف + 5 أرقام (you48213).
// بيتسلّم مرة واحدة، والتطبيق بيطلب من صاحبه يغيّره أول دخول.
const BLOCKED = new Set(["inactive", "stopped", "suspended", "disabled", "blocked", "paused", "off", "deleted"]);
const isStopped = (u) => {
  if (!u) return false;
  if (u.active === false) return true;
  const st = String(u.status == null ? "" : u.status).trim().toLowerCase();
  return !!st && BLOCKED.has(st);
};
// بيانات الدخول اللي المدير بيسلّمها للموظف/المدير بعد الإضافة
// v2.72: المدير — النافذة بتفتح بعد ما الحساب يتظبط فعلاً (ready)، من غير سبينر ولا رسالة خطأ.
// v2.76: اللي بيظهر هو كود السجل العادي (M-0001) والباسورد بس. مفيش لاحقة ومفيش بريد دخول في الواجهة.
function credsBox(name, code, isMgr, pw, opts = {}) {
  const ready = !!opts.ready;
  // v4.4: نفس شكل نافذة الباسورد المؤقت — الباسورد ظاهر مرة واحدة مع زرار Copy (مفيش Show مستتر)
  modal("Login ready", `<div class="alert alert-success py-2 mb-3"><b>${esc(name)}</b></div>
    <div class="row g-2"><div class="col-12 col-sm-6"><label class="form-label">Code</label><input class="form-control" readonly value="${esc(code)}"></div>
    <div class="col-12 col-sm-6"><label class="form-label">Temporary password</label><div class="d-flex gap-2"><input class="form-control flex-grow-1" readonly id="pt-creds-pw" value="${esc(pw || "")}" style="font-family:ui-monospace,monospace"><button type="button" class="btn btn-soft flex-shrink-0" id="pt-creds-copy"><i class="bi bi-clipboard ms-1"></i> Copy</button></div></div></div>
    <div class="small text-secondary mt-3">Shown once — the app does not save it. Send it to ${esc(name)} on WhatsApp. ${isMgr ? "He signs in to the dashboard" : "He signs in to the rep app"} with this code and password, and must change it the first time he signs in.</div>
    <div id="pt-creds-status" class="small mt-2" style="color:${ready ? "var(--ok)" : "var(--gold-ink)"}">${ready ? "Login created." : "Creating the login…"}</div>`,
    { footer: `<button class="btn btn-gold px-4" data-bs-dismiss="modal">Done</button>` });
  const copyBtn = document.getElementById("pt-creds-copy");
  if (copyBtn) copyBtn.onclick = async () => {
    try { await navigator.clipboard.writeText(pw || ""); }
    catch (e) { const i = document.getElementById("pt-creds-pw"); if (i) { i.select(); try { document.execCommand("copy"); } catch (x) {} } }
    copyBtn.innerHTML = `<i class="bi bi-check2 ms-1"></i> Copied`;
  };
}
// تحديث سطر الحالة في نافذة بيانات الدخول بعد ما السيرفر يرد (من غير ما النافذة تستنى)
// مفيش رسالة خطأ حمرا ولا زرار إعادة محاولة: لو الحساب مااتعملش، بيتجهّز من زرار New password في صف الموظف.
function credsStatus(ok) {
  const el = document.getElementById("pt-creds-status");
  if (!el) return;
  if (ok) { el.style.color = "var(--ok)"; el.textContent = "Login created."; return; }
  el.style.color = "var(--mut2)"; el.textContent = "Login not created yet. Open New password on the row to create it.";
}

// v2.77: صندوق بيانات الدخول — الكود والباسورد الحالي في الخانة على طول (مش مخفي ورا Show)،
// وزرار Copy جنبه. لو التطبيق ميعرفش الباسورد (صاحبه غيّره) الخانة بتختفي والملاحظة بتقول السبب.
function loginBox(code, pw) {
  return `<div class="row g-2">
      <div class="col-12 col-sm-6"><label class="form-label">Code</label><input class="form-control" readonly value="${esc(code)}"></div>
      ${pw ? `<div class="col-12 col-sm-6"><label class="form-label">Password</label><div class="d-flex gap-2"><input class="form-control flex-grow-1" readonly id="ld-pw" value="${esc(pw)}"><button type="button" class="btn btn-soft flex-shrink-0" id="ld-copy">Copy</button></div></div>` : ""}
    </div>`;
}
function wireLoginBox(w) {
  const b = w.querySelector("#ld-copy");
  if (!b) return;
  b.onclick = async () => {
    const i = w.querySelector("#ld-pw");
    if (!i) return;
    try { await navigator.clipboard.writeText(i.value); b.textContent = "Copied"; }
    catch (e) { i.select(); b.textContent = "Select and copy"; }
  };
}
const stateBadge = (s) => s === "Active" ? '<span class="badge text-bg-success">Active</span>' : s === "Stopped" ? '<span class="badge text-bg-danger">Stopped</span>' : '<span class="badge text-bg-secondary">No login</span>';

// بيانات دخول المدير: بتفتح بس من زرار المفتاح جنب اسمه — عمرها ما بتظهر لوحدها.
// v2.77: الباسورد الحالي بيظهر على طول من غير Reset: بروفايل المدير بيقول إذا كان لسه على الافتراضي
// وإيه هو؛ ولو صاحبه غيّره بنفسه بنقولها صريحة (وساعتها بنمسح النسخة القديمة من سجله).
async function mgrCredsModal(r, refresh) {
  // v2.76: الكود اللي بيتعرض هو كود السجل العادي (M-0001). البريد الحقيقي داخلي ومش بيتعرض.
  const code = r.code;
  const email = r.loginEmail || repEmail(code);
  const uid = String(r.loginUid || "");
  const acc = uid ? await managerAccount(uid) : null;
  // v4.1: مفيش باسورد مخزّن — الصندوق بيعرض الحالة بس
  let pw = "", changed = false, caveat = "";
  if (acc) changed = acc.pwDefault === false;
  const stopped = acc ? acc.blocked === true : r.loginBlocked === true;
  const note = stopped
    ? "This account is stopped: it cannot sign in to the dashboard until you activate it again."
    : pw
      ? (caveat || "Signs in to the dashboard with this code and password. He can change it from Settings whenever he wants.")
      : changed
        ? "The password was changed by its owner, so the app does not know it. Use Reset password to give him a new one."
        : r.loginState === "existing"
          ? "This code already had a login with a password set earlier and it is not saved here. Use Reset password to give this manager a new password."
          : "No login is saved for this code yet. Use Reset password to create one.";
  modal("Login details", `${loginBox(code, pw)}<div class="small text-secondary mt-3">${esc(note)}</div>
    <div class="small mt-2">${stateBadge(stopped ? "Stopped" : pw || changed || r.loginState === "existing" ? "Active" : "No login")}</div>`,
    { footer: `<button class="btn btn-soft px-3" id="mc-temp"><i class="bi bi-shuffle ms-1"></i> New temp password</button><button class="btn btn-soft px-3" id="mc-reset">Reset password</button><button class="btn btn-soft px-3" id="mc-stop">${stopped ? "Activate account" : "Stop account"}</button><button class="btn btn-gold px-4" data-bs-dismiss="modal">Done</button>`,
      onMount: (w, api) => {
        wireLoginBox(w);
        const rb = w.querySelector("#mc-reset"), sb = w.querySelector("#mc-stop"), tb = w.querySelector("#mc-temp");
        if (tb) tb.onclick = () => tempPwFlow(String(r.loginUid || ""), r.name, refresh, tb);
        if (rb) rb.onclick = async () => {
          rb.disabled = true; if (sb) sb.disabled = true;
          const out = await managerResetLogin(r, refresh);
          if (!out) { rb.disabled = false; if (sb) sb.disabled = false; return; }   // ساكت: السجل زي ما هو
          api.close();
          toast(`New login for ${r.name}: ${out.loginCode}`, "ok", 9000);
          mgrCredsModal({ ...r, ...out }, refresh);
        };
        if (sb) sb.onclick = async () => {
          sb.disabled = true; if (rb) rb.disabled = true;
          const ok = await managerSetStopped(r, !stopped, refresh);
          if (!ok) { sb.disabled = false; if (rb) rb.disabled = false; return; }
          api.close();
          toast(stopped ? "Account activated" : "Account stopped", "ok");
          mgrCredsModal({ ...r, loginBlocked: !stopped }, refresh);
        };
      } });
}

// v2.77: نفس النافذة للموظف — زرار المفتاح في صف الموظف بيوري الكود والباسورد الحالي على طول،
// ومش بيطلب Reset عشان تعرف الباسورد اللي التطبيق نفسه معاه.
// v2.96: نفس ربط الصف بحساب الدخول، متاح للنوافذ اللي بره draw()
const repForRow = (r) => {
  if (!r) return null;
  const c = normCode(r.code), lc = normCode(r.loginCode || "");
  const all = [...state.reps.values()];
  return (lc && all.find((u) => normCode(u.loginCode || "") === lc)) || all.find((u) => normCode(u.code) === c) || null;
};
// v2.96: زرار واحد «Login» في صف الموظف بيفتح كل حاجة عن الحساب في نافذة واحدة:
// الكود والباسورد الحالي، تعيين باسورد جديد، وإيقاف/تفعيل الدخول. المفتاح والدرع وزر الإيقاف اتشالوا من الصف.
// v4.3: باسورد مؤقت جديد — الـWorker بيولّده ويحطه في Firebase، وبيتعرض مرة واحدة هنا
// (مع زرار نسخ)، وبيتحفظ في الذاكرة بس عشان يطلع في التصدير، ومش بيتكتب في أي مكان.
function showTempPw(name, pw) {
  modal("Temporary password", `<div class="alert alert-warning py-2 mb-3">Shown once. Copy it now — the app does not save it anywhere.</div>
    <label class="form-label">Account</label><input class="form-control mb-2" readonly value="${esc(name || "")}">
    <label class="form-label">Temporary password</label>
    <div class="d-flex gap-2"><input class="form-control flex-grow-1" readonly id="tpw-val" value="${esc(pw)}" style="font-family:ui-monospace,monospace"><button type="button" class="btn btn-gold flex-shrink-0" id="tpw-copy"><i class="bi bi-clipboard ms-1"></i> Copy</button></div>
    <div class="small text-secondary mt-2">Send it to ${esc(name || "this account")} on WhatsApp. He must change it the first time he signs in.</div>`,
    { footer: `<button class="btn btn-soft px-4" data-bs-dismiss="modal">Done</button>` });
  const btn = document.getElementById("tpw-copy");
  if (btn) btn.onclick = async () => {
    try { await navigator.clipboard.writeText(pw); }
    catch (e) { const i = document.getElementById("tpw-val"); if (i) { i.select(); try { document.execCommand("copy"); } catch (x) {} } }
    btn.innerHTML = `<i class="bi bi-check2 ms-1"></i> Copied`;
  };
}

async function tempPwFlow(uid, name, refresh, btn) {
  const id = String(uid || "");
  if (!id) { toast("This record has no login account yet.", "err"); return; }
  if (btn) btn.classList.add("is-busy");
  const out = await setTempPassword(id);
  if (btn) btn.classList.remove("is-busy");
  if (out.status === "not-configured") return blockedMsg("Deletion service is not set up", "The address of the service is empty in this build. Do the one-time setup steps, then upload <b>shared-firebase-config.js</b> with the address filled in.");
  if (out.status === "not-manager") return blockedMsg("Service refused", "The service did not accept this session as the general manager. Check that your profile role is <b>manager</b>.");
  if (out.status === "unauthorized") return blockedMsg("Service refused the session", "Sign out and sign in again, then try once more.");
  if (out.status !== "ok") { toast("Could not set a new password. Try again.", "err"); return; }
  setSessionPw(id, out.password);
  try { await markTempPassword(id); } catch (e) {}
  showTempPw(name, out.password);
  if (refresh) refresh();
}

async function empCredsModal(row, u, refresh) {
  const login = employeeLogin(row, [...state.reps.values()], await loginPasswords().catch(() => new Map()));
  modal("Login", `${loginBox(row.code, login.password)}<div class="small text-secondary mt-3">${esc(login.note)}</div>
    <div class="small mt-2">${stateBadge(login.state)}</div>`,
    // v2.96: النافذة فيها الكود والباسورد و«Reset password» بس — إيقاف/تفعيل الدخول اتشال
    { footer: `<button class="btn btn-soft px-3" id="ld-temp"><i class="bi bi-shuffle ms-1"></i> New temp password</button><button class="btn btn-soft px-3" id="ld-newpw">${login.password ? "Reset password" : "Create the login"}</button>
        <button class="btn btn-gold px-4" data-bs-dismiss="modal">Done</button>`,
      onMount: (w, api) => {
        wireLoginBox(w);
        const b = w.querySelector("#ld-newpw");
        if (b) b.onclick = () => { api.close(); passwordModal(row, u, refresh); };
        const tb = w.querySelector("#ld-temp");
        if (tb) tb.onclick = () => tempPwFlow(String((u && (u.authUid || u.id)) || row.id || ""), row.name, refresh, tb);
      } });
}

// v2.74: إعادة تعيين باسورد المدير = باسورد افتراضي جديد (الحساب القديم بيتقفل).
// v2.76: الكود بيفضل كود السجل العادي (M-0001) — اللاحقة داخلية ومش بتظهر ولا بتتكتب في السجل.
// لو أي خطوة فشلت بنرجّع null من غير أي رسالة، والسجل بيفضل زي ما هو.
async function managerResetLogin(rec, refresh) {
  const name = String(rec.name || "").trim();
  const code = String(rec.code || "").trim();
  const pw = defaultPassword(name);
  const res = await attachManagerLogin({ name, code, password: pw }).catch(() => ({ state: "error" }));
  if (res.state !== "created" && res.state !== "reused") return null;
  const oldUid = String(rec.loginUid || "");
  const saved = await saveManagerLogin(rec.id, { email: res.email || "", loginCode: code, ...res }).then(() => true).catch(() => false);
  if (!saved) return null;
  // v2.82: الفريق بيتنقل للحساب الجديد والبروفايل القديم بيتشال — مايفضلش مديرين بكود واحد
  if (oldUid && oldUid !== res.uid) await retireManagerProfile(oldUid, res.uid);
  if (refresh) refresh();
  return { loginCode: code, loginEmail: res.email || "", loginState: res.state, loginUid: String(res.uid || ""), loginError: "", loginBlocked: false };
}

// إيقاف/تفعيل دخول المدير: بيتكتب على profile (الداشبورد بيقراه عند الدخول) وعلى سجله
async function managerSetStopped(rec, stopped, refresh) {
  const uid = String(rec.loginUid || "");
  if (!uid) return false;
  const ok = await setManagerLoginBlocked(uid, stopped).then(() => true).catch(() => false);
  if (!ok) return false;
  await setManagerLoginFlag(rec.id, stopped).catch(() => {});
  if (refresh) refresh();
  return true;
}

// v2.74: باسورد جديد لمندوب من صف Employees — أو إنشاء حساب الدخول لو لسه مفيش حساب
function passwordModal(row, rep, refresh) {
  const pw = defaultPassword(row.name);
  const isNew = !rep;
  modal(isNew ? "Create the login" : "Reset password", `<p class="small text-secondary mb-2">${isNew
      ? `A login account is created for <b>${esc(row.name)}</b> with this password.`
      : `A new password for <b>${esc(row.name)}</b>. The old one stops working immediately.`}</p>
    <label class="form-label">Code</label><input class="form-control mb-2" readonly value="${esc(row.code)}">
    <label class="form-label">Password</label><input id="np-pw" class="form-control" value="${esc(pw)}">
    <div class="small text-secondary mt-2">Give them this code and password. They can change it from their own screen whenever they want.</div>
    <div id="np-msg" class="mt-2"></div>`, {
    footer: `<button class="btn btn-soft px-3" data-bs-dismiss="modal">Cancel</button><button class="btn btn-gold px-4" id="np-ok">${isNew ? "Create" : "Reset"}</button>`,
    onMount: (w, api) => {
      const ok = w.querySelector("#np-ok");
      ok.onclick = async () => {
        const val = String(w.querySelector("#np-pw").value || "").trim();
        const m = w.querySelector("#np-msg");
        if (val.length < PASSWORD_MIN) { m.innerHTML = `<div class="alert alert-danger py-2 mb-0">The password must be at least ${PASSWORD_MIN} characters.</div>`; return; }
        ok.disabled = true;
        try {
          if (rep) await resetPin(rep, val);
          else await prepareRepLogin({ code: row.code, name: row.name, area: row.area, employeeId: row.id, pin: val });
          // v2.96: الباسورد الجديد بيفضل معروض في نفس النافذة بزرار Copy — المدير بيسلّمه للمندوب على طول
          const body = w.querySelector(".modal-body");
          if (body) body.innerHTML = `<div class="alert alert-success py-2 mb-3">${isNew ? "The login is created." : "The new password is set. The old one stopped working now."}</div>${loginBox(row.code, val)}<div class="small text-secondary mt-3">Hand this to ${esc(row.name)}. They can change it from their own screen whenever they want.</div>`;
          try { wireLoginBox(w); } catch (e) {}
          const f = w.querySelector(".modal-footer");
          if (f) f.innerHTML = `<button class="btn btn-gold px-4" data-bs-dismiss="modal">Done</button>`;
          toast(`${isNew ? "Login created" : "New password"} for ${row.code}: ${val}`, "ok", 9000);
          refresh();
        } catch (e) {
          m.innerHTML = `<div class="alert alert-danger py-2 mb-0">${esc(errText(e))}</div>`;
          ok.disabled = false;
        }
      };
    } });
}

// حساب دخول المدير في الخلفية: بيتعمل بكود السجل العادي (M-0001)، والسجل بيتحفظ في كل الحالات
async function managerLogin(rec, f, refresh) {
  const pw = f.pw || defaultPassword(f.name);
  const code = String(rec.code || f.code || "").trim();
  const res = await attachManagerLogin({ name: f.name, code, password: pw }).catch(() => ({ state: "error" }));
  await saveManagerLogin(rec.id, { email: res.email || "", loginCode: code, ...res }).catch(() => {});
  if (refresh) refresh();
  return { ...res, loginCode: code, email: res.email || "", pw };
}

// v2.88: عدد المناديب اللي تحت المدير — الحسابات لو له حساب، وإلا سجلات الموظفين
function repsUnderManager(r, uidArg) {
  const uid = String(uidArg || (r && r.loginUid) || "");
  if (uid) return [...state.reps.values()].filter((x) => String(x.managerId || "") === uid).length;
  const nm = String((r && r.name) || "").trim();
  return (ff.employees || []).filter((e) => String(e.manager || "").trim() === nm).length;
}
// v4.0: كاش لكود المدير → uid حسابه. قبل كده كان بيتقرا من Firestore صف ورا صف
// في كل رسم للشاشة، فكان الجدول بياخد وقت كبير على كل حفظ.
const uidCache = new Map();
async function uidOf(code) {
  const k = String(code || "");
  if (!k) return "";
  if (uidCache.has(k)) return uidCache.get(k);
  let u = "";
  try { u = await managerUidByCode(k); } catch (e) { u = ""; }
  if (u) uidCache.set(k, u);
  return u;
}

export function ffPeoplePage(kind) {
  const isMgr = kind === "managers";
  const label = isMgr ? "Managers" : "Employees";
  const one = isMgr ? "manager" : "employee";
  const titles = TITLES[kind];

  return {
    title: label,
    render(host) {
      startFF();
      const draw = async () => {
        if (!ffReady(kind)) { host.innerHTML = pageHead(label, "") + skeleton(3); return; }
        const err = ffError(kind);
        const rows = ff[kind] || [];
        // v2.88: uid حساب المدير لكل سجل — من السجل، وإلا من البروفايل بنفس الكود
        const mgrUid = new Map();
        if (kind === "managers") {
          for (const r of rows) {
            let u = String(r.loginUid || "");
            if (!u) { try { u = await uidOf(r.code); } catch (e) { u = ""; } }
            mgrUid.set(r.id, u);
          }
        }
        const teams = ff.teams.map((t) => t.name).filter(Boolean);
        const mgrs = currentManagerProfiles(ff.managers.map(m => ({ ...m, uid: m.id, role: "manager" }))).map(m => m.name);
        // v2.74: ربط سجل الموظف بحساب دخوله (users) — عشان كود الدخول والحالة وأزرار الحساب تظهر في نفس الصف
        const repOf = (r) => {
          const c = normCode(r.code), lc = normCode(r.loginCode || "");
          const all = [...state.reps.values()];
          return (lc && all.find((u) => normCode(u.loginCode || "") === lc)) || all.find((u) => normCode(u.code) === c) || null;
        };
        const isAdmin = state.me?.role !== "supervisor";
        host.innerHTML = pageHead(
          label,
          isMgr ? "Saving a manager record creates his sign-in account automatically; his team is set from the Team button on his row." : "",
          `${isAdmin ? `<button class="btn btn-soft px-3" id="ff-export" title="Every login the admin created (no passwords are stored in the app)"><i class="bi bi-file-earmark-excel ms-1"></i> Export logins</button>` : ""}<button class="btn btn-gold px-3" id="ff-add"><i class="bi bi-plus-lg ms-1"></i> Add ${one}</button>`
        ) + (err ? `<div class="alert alert-danger">${esc(errText(err))}</div>` : "")
          + `<div class="card-x">
              <div class="d-flex flex-wrap gap-2 align-items-center mb-3">
                <input class="form-control ff-q" type="search" placeholder="Search any part of a name, code, team or area" style="max-width:420px">
                <span class="text-secondary small ms-auto">${rows.length} record${rows.length === 1 ? "" : "s"}</span>
              </div>
              ${bulkBar()}
              <div class="table-responsive"><table class="table align-middle ff-tbl mb-0"><thead><tr>
                <th class="bulk-td"></th><th>Full name</th><th>Code</th><th>Job title</th><th>Team</th>${isMgr ? "" : "<th>Manager</th>"}<th>Area</th><th>Hiring date</th><th></th>
              </tr></thead><tbody>${rows.length ? rows.map((r) => {
                const u = isMgr ? null : repOf(r);
                const off = !isMgr && isStopped(u);
                // v2.88: عدد المناديب اللي تحت المدير
                const teamN = isMgr ? repsUnderManager(r, mgrUid.get(r.id) || "") : 0;
                return `<tr data-q="${esc([r.name, r.code, r.title, r.team, r.manager, r.area, r.hiredAt].join(" "))}">
                ${bulkCell(esc(r.id))}
                <td><b>${esc(r.name)}</b>${isMgr ? ` <span class="badge-soft b-gold" title="Reps reporting to this manager">${teamN} rep${teamN === 1 ? "" : "s"}</span>` : ""}${off ? ' <span class="badge text-bg-danger">Stopped</span>' : ""}</td>
                <td><span class="ff-code">${esc(displayCode(r.code))}</span></td>
                <td><span class="ff-tag">${esc(r.title)}</span></td>
                <td>${esc(r.team || "—")}</td>${isMgr ? "" : `
                <td>${esc(r.manager || "—")}</td>`}
                <td>${esc(r.area || "—")}</td>
                <td>${esc(r.hiredAt || "—")}</td>
                <td class="text-nowrap text-end">${isMgr ? `<button class="btn btn-team btn-sm" data-team="${esc(mgrUid.get(r.id) || "")}" data-mid="${esc(r.id)}" title="Team: pick the reps who report to this manager (${teamN})"><i class="bi bi-people-fill"></i><span class="tm-n">${teamN}</span></button><button class="btn btn-soft btn-sm" data-creds="${esc(r.id)}" title="Login details"><i class="bi bi-key"></i></button>` : `<button class="btn btn-soft btn-sm" data-creds-emp="${esc(r.id)}" title="Login details, password and stop"><i class="bi bi-key"></i> Login</button>`}<button class="btn btn-soft btn-sm" data-edit="${esc(r.id)}" title="Edit"><i class="bi bi-pencil"></i></button>
                  <button class="btn btn-soft btn-sm text-danger" data-del="${esc(r.id)}" title="Delete"><i class="bi bi-trash"></i></button></td>
              </tr>`; }).join("") : `<tr><td colspan="9"><div class="empty"><i class="bi bi-people"></i>No ${one} records yet.</div></td></tr>`}</tbody></table></div>
            </div>`;

        const q = host.querySelector(".ff-q");
        if (q) q.oninput = () => {
          const v = norm(q.value);
          host.querySelectorAll("tbody tr[data-q]").forEach((tr) => { tr.style.display = norm(tr.getAttribute("data-q")).indexOf(v) >= 0 ? "" : "none"; });
        };
        const add = host.querySelector("#ff-add");
        if (add) add.onclick = () => { if (denyAct(kind === "managers" ? "ff-managers" : "ff-employees", "add")) return; form(null, teams, mgrs, draw); };
        // v2.77: تصدير كل حسابات الدخول اللي المدير العام أنشأها — شيت واحد للمدرين والموظفين
        const exp = host.querySelector("#ff-export");
        if (exp) exp.onclick = async () => {
          if (denyAct(kind === "managers" ? "ff-managers" : "ff-employees", "export")) return;
          exp.disabled = true;
          try {
            const users = [...state.reps.values()];
            const pwMap = await loginPasswords();
            const empRows = employeeRows(ff.employees || [], users, pwMap);
            const accounts = await managerAccounts();
            const mgrRows = managerRows(ff.managers || [], accounts, pwMap);
            const emp = loginSummary(empRows), mgr = loginSummary(mgrRows);
            // v4.3: مفيش تحقق بتسجيل دخول — الباسوردات في الشيت هي اللي اتولّدت في الفتحة دي بس
            const empOut = empRows, mgrOut = mgrRows;
            const emp2 = loginSummary(empOut), mgr2 = loginSummary(mgrOut);
            const written = await exportParts({
              dir: "ltr",
              filename: `SernovaTrack-logins-${new Date().toLocaleDateString("en-CA")}.xlsx`,
              parts: [{ name: "Employees", headers: LOGIN_HEADERS, rows: stripMeta(empOut) }, { name: "Managers", headers: LOGIN_HEADERS, rows: stripMeta(mgrOut) }],
            });
            const tempCount = [...sessionPw.values()].filter(Boolean).length;
            toast(`Logins exported: ${emp2.total + mgr2.total} records · ${tempCount ? `${tempCount} temporary password${tempCount === 1 ? "" : "s"} in the “باسورد مؤقت” column` : "no temporary passwords in this session (press New temp password on a row first)"}${written === "csv" ? " · CSV (the Excel library did not load)" : ""}`, "ok", 12000);
          } catch (e) { toast(errText(e) || "Could not export the logins", "err", 8000); }
          finally { exp.disabled = false; }
        };
        // بيانات الدخول للموظف: زرار المفتاح بيوري الباسورد الحالي على طول
        host.querySelectorAll("[data-creds-emp]").forEach((b) => {
          b.onclick = async () => { const r = rows.find((x) => x.id === b.getAttribute("data-creds-emp")); if (r) await empCredsModal(r, repOf(r), draw); };
        });
        // بيانات الدخول: بتفتح بس لما يدوس المفتاح جنب اسم المدير، وعمرها ما بتظهر لوحدها
        host.querySelectorAll("[data-team]").forEach((b) => {
          b.onclick = () => {
            const uid = b.getAttribute("data-team");
            const r = rows.find((x) => x.id === b.getAttribute("data-mid"));
            if (!uid) { toast("This manager has no login yet. Open Login details and create one first.", "err"); return; }
            teamModal(uid, (r && r.name) || "", draw);
          };
        });
        host.querySelectorAll("[data-creds]").forEach((b) => {
          b.onclick = () => { const r = rows.find((x) => x.id === b.getAttribute("data-creds")); if (r) mgrCredsModal(r, draw); };
        });
        // v2.74: حساب المندوب من نفس الصف — باسورد جديد (أو إنشاء الحساب) وإيقاف/تفعيل الدخول
        host.querySelectorAll("[data-edit]").forEach((b) => { b.onclick = () => { if (denyAct(kind === "managers" ? "ff-managers" : "ff-employees", "edit")) return; form(rows.find((r) => r.id === b.getAttribute("data-edit")), teams, mgrs, draw); }; });
        wireBulk(host, async (ids) => {
          if (denyAct(kind === "managers" ? "ff-managers" : "ff-employees", "del")) return;
          if (!(await confirmBox(`Delete ${ids.length} selected record${ids.length === 1 ? "" : "s"}?<br><span class="small">Records still referenced by others are skipped.</span>`, "Delete", true))) { draw(); return; }
          let done = 0, skipped = 0;
          const beforeBulk = ffRemoveMany(kind, ids);
          draw();
          for (const id of ids) { try { await deleteEmployee(kind, id); done += 1; } catch (e) { skipped += 1; } }
          if (skipped) { ffRevert(kind, beforeBulk); }
          toast(`Deleted ${done}${skipped ? `, skipped ${skipped}` : ""}`, skipped ? "inf" : "ok");
          draw();
        });
        host.querySelectorAll("[data-del]").forEach((b) => {
          b.onclick = async () => {
            if (denyAct(kind === "managers" ? "ff-managers" : "ff-employees", "del")) return;
            const r = rows.find((x) => x.id === b.getAttribute("data-del"));
            if (!r) return;
            if (kind === "managers") {
              if (!ffReady("employees")) return blockedMsg("Cannot check references", "Employee records are still loading. Try again in a moment.");
              const used = managerUsers(r.name);
              if (used.length) return blockedMsg("Cannot delete manager", `<b>${esc(r.name)}</b> is named by ${used.length} employee record${used.length === 1 ? "" : "s"}. Update them first.`);
            }
            // v2.94: تأكيد واحد بس، وبيقول كل اللي هيتشال. مفيش سؤال تاني عن حساب الدخول.
            const acc = isMgr ? null : repOf(r);
            const removes = isMgr
              ? "his manager record, his team and his login account"
              : acc
                ? "his employee record, his visits, his plans and his login account"
                : "his employee record";
            if (!(await confirmBox(`Delete ${one} <b>${esc(r.name)}</b> (${esc(r.code)})?<br><span class="small">This removes ${removes}. It cannot be undone.</span>`, "Delete", true))) return;
            b.disabled = true;
            // v4.0: الصف بيتشال من الجدول فورًا، ولو الحذف فشل بيرجع تاني
            const beforeDel = ffRemove(kind, r.id);
            draw();
            try {
              // حساب الدخول الأول — لو رفض، السجل بيفضل زي ما هو
              let res = null;
              if (isMgr) {
                const uid = String(mgrUid.get(r.id) || "");
                if (uid) res = await deleteSupervisor(uid);
              } else if (acc) {
                res = await removeRepAccount(acc, { withData: true });
              }
              await deleteEmployee(kind, r.id);
              // v4.9: لو خدمة الحذف مش بترد، بنقول السبب وقت الحذف — مش بنسكت
              const warn = authWarnText(res && res.auth);
              if (warn) toast(`${isMgr ? "Manager" : "Employee"} deleted — but ${warn}`, "inf", 14000);
              else toast(`${isMgr ? "Manager" : "Employee"} deleted with the login account`, "ok");
              draw();
            } catch (e) {
              b.disabled = false;
              ffRevert(kind, beforeDel);
              draw();
              const m = e.message || errText(e);
              if (/^Cannot|still loading|still has reps/.test(m)) blockedMsg("Cannot delete", esc(m));
              else toast(m, "err");
            }
          };
        });
      };
      draw();
      const off = onFF(draw);
      this._off = off;
    },
    destroy() { if (this._off) this._off(); }
  };

  async function form(row, teams, mgrs, refresh) {
    const isEdit = !!row;
    let code = row ? row.code : nextCode(kind);
    // v2.84: كود المدير بيتحسب من البروفايلات + سجلات Field Force (موزّع واحد لكل مساحة أكواد)
    if (!row && kind === "managers") { try { code = await nextManagerCode(); } catch (e) {} }
    // كود الموظف لازم مايتعارضش مع كود مندوب موجود بالفعل (حساب دخول قديم بنفس الكود)
    // v2.86: مخصص واحد لكود المندوب في dash-data (سجلات + موظفين + أكواد اتصدرت)
    if (!row && kind === "employees") { try { code = await nextEmployeeCode(); } catch (e) { console.warn("employee code", e); } }
    const body = `<div class="ff-gap"></div>
      <div class="row g-3">
        <div class="col-12 col-md-6"><label class="form-label">Full name</label><input class="form-control" id="ff-name" placeholder="e.g. Ahmed Abdallah" value="${esc(row ? row.name : "")}"></div>
        <div class="col-12 col-md-6"><label class="form-label">Code (auto)</label><input class="form-control" id="ff-code" readonly value="${esc(code)}"></div>
        <div class="col-12"><label class="form-label">Job title</label>${comboHtml(titles, "Search job title", "")}</div>
      </div>
      <div class="ff-gap"></div>
      <div class="row g-3">
        <div class="col-12 col-md-6"><label class="form-label">Team</label>${comboHtml(teams, "Search team", "", { text: "No teams yet", btn: "Add team", act: "team" })}</div>
        ${isMgr ? "" : `<div class="col-12 col-md-6"><label class="form-label">Manager</label>${comboHtml(mgrs, "Search manager", "", { text: "No managers yet", btn: "Add manager", act: "manager" })}</div>`}
        <div class="col-12 col-md-6"><label class="form-label">Area</label><input class="form-control" id="ff-area" placeholder="e.g. Dahar" value="${esc(row ? row.area : "")}"></div>
        <div class="col-12 col-md-6"><label class="form-label">Hiring date</label>${dateHtml()}</div>
      </div>
`;

    modal(`${isEdit ? "Edit" : "Add"} ${one}`, body, {
      size: "modal-lg",
      footer: `<button class="btn btn-soft px-3" data-bs-dismiss="modal">Cancel</button><button class="btn btn-gold px-4" id="ff-save">Save</button>`,
      onMount: (w, api) => {
        // ليستة الفرق والمدراء بتتحدّث لايف، ولو فاضية بيظهر زرار يفتح فورم الإضافة
        const combosLive = w.querySelectorAll(".ff-combo");
        const teamBox = combosLive[1];
        const mgrBox = isMgr ? null : combosLive[2];
        const refreshLists = () => {
          if (teamBox && teamBox._ffSetItems) { teamBox._ffSetItems((ff.teams || []).map((t) => t.name)); teamBox._ffRepaint(); }
          if (mgrBox && mgrBox._ffSetItems) { mgrBox._ffSetItems(currentManagerProfiles(ff.managers.map(m => ({ ...m, uid: m.id, role: "manager" }))).map(m => m.name)); mgrBox._ffRepaint(); }
        };
        w.addEventListener("ff:empty-action", (ev) => {
          if (ev.detail === "team") openTeamForm(refreshLists);
          else if (ev.detail === "manager") { location.hash = "#/managers"; }
        });
        const offLists = onFF(refreshLists);
        w.addEventListener("hidden.bs.modal", offLists);
        if (row) {
          const combos = w.querySelectorAll(".ff-combo");
          const setC = (el, v) => { if (!el) return; el.querySelector(".ff-in").value = v || ""; el.dataset.value = v || ""; };
          setC(combos[0], row.title);
          setC(combos[1], row.team);
          if (!isMgr) setC(combos[2], row.manager);
          const d = w.querySelector(".ff-din"); if (d) { d.value = row.hiredAt || ""; w.querySelector(".ff-date").dataset.value = row.hiredAt || ""; }
        }
        wireFF(w);
        $("#ff-save", w).onclick = async () => {
          const b = $("#ff-save", w); b.disabled = true;
          const combos = w.querySelectorAll(".ff-combo");
          const f = {
            name: val(w, "#ff-name"), code: val(w, "#ff-code"),
            title: combos[0] ? (combos[0].dataset.value || combos[0].querySelector(".ff-in").value) : "",
            team: combos[1] ? (combos[1].dataset.value || combos[1].querySelector(".ff-in").value) : "",
            manager: (!isMgr && combos[2]) ? (combos[2].dataset.value || combos[2].querySelector(".ff-in").value) : "",
            area: val(w, "#ff-area"), hiredAt: w.querySelector(".ff-date").dataset.value || val(w, ".ff-din")
          };
          // فحص محلي سريع قبل ما نقفل النافذة (من غير شبكة)
          if (!f.name) { toast("Full name is required", "err"); b.disabled = false; return; }
          if (!f.title) { toast("Job title is required", "err"); b.disabled = false; return; }
          if (!f.hiredAt) { toast("Hiring date is required", "err"); b.disabled = false; return; }
          // باسورد عشوائي وكود دخول مميز لكل حساب جديد (v2.73): الموظف بيشوفهم في نافذة بيانات الدخول،
          // والمدير بيفضلوا في زرار بيانات الدخول على السجل.
          if (!isEdit) { f.pw = defaultPassword(f.name); }
          api.close();
          // الموظف: نافذة بيانات الدخول زي ما هي. المدير: مفيش أي شاشة ولا رسالة — السجل بيتحفظ والحساب يتظبط في الخلفية.
          const makeLogin = () => createRep({ name: f.name, code: f.code, pin: f.pw || defaultPassword(f.name), area: f.area, phone: "" });
          if (isEdit) toast("Saved", "ok");
          else if (!isMgr) credsBox(f.name, f.code, isMgr, f.pw);
          // v4.0: الصف بيتضاف/يتعدل في الجدول في نفس اللحظة، والكتابة بتحصل في الخلفية
          const recId = row ? row.id : newRecordId(kind);
          const before = ffUpsert(kind, { id: recId, ...f });
          refresh();
          saveEmployee(kind, f, row ? row.id : null, { id: recId })
            .then((rec) => {
              if (isEdit) return null;
              // كل سجل جديد بياخد حساب دخول، وصاحبه يغيّرها بعد كده
              if (isMgr) return managerLogin(rec, f, refresh).then((r) => {
                // v2.72: النافذة بتطلع لوحدها بعد الحفظ بس لو الباسورد معروف؛ غير كده مفيش أي حاجة بتظهر
                if (r.state === "created" || r.state === "reused") credsBox(f.name, f.code, true, r.pw, { ready: true });
              });
              return makeLogin().then(() => credsStatus(true)).catch(() => credsStatus(false));
            })
            .catch((e) => { ffRevert(kind, before); refresh(); toast(errText(e) || e.message, "err", 8000); });
        };
      }
    });
  }
}

export default ffPeoplePage("employees");
