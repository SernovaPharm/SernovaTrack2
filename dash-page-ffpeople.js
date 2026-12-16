import { currentManagerProfiles } from "./shared-manager-roster.js";
// ===== Field Force: Employees / Managers (سجلات بيانات فقط) =====
import { errText, createRep, attachManagerLogin, authErrText, state, setRepStatus, resetPin, prepareRepLogin, setManagerLoginBlocked, managerProfileBlocked } from "./dash-data.js";
import { $, modal, toast, confirmBox, pageHead, skeleton, blockedMsg } from "./dash-ui.js";
import { bulkBar, bulkCell, wireBulk } from "./shared-bulk.js";
import { esc, normCode, repEmail, newLoginCode } from "./shared-utils.js";
// v2.74: الباسورد الافتراضي = أول 3 حروف من الاسم + 5 أرقام، وفحص إن الباسورد القديم لسه شغال
import { defaultPassword, passwordWorks, PASSWORD_MIN } from "./shared-password.js";
import {
  ff, onFF, startFF, ffReady, ffError, TITLES, nextCode, saveEmployee, saveManagerLogin, setManagerLoginFlag, deleteEmployee, managerUsers,
  comboHtml, dateHtml, wireFF, val
} from "./shared-ff.js";
import { openTeamForm } from "./dash-page-ffteams.js";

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
// v2.73: الكود اللي بيظهر هو كود الدخول (M-0001-7F3A) اللي بيتسلّم، مش كود السجل.
function credsBox(name, code, isMgr, pw, opts = {}) {
  const ready = !!opts.ready, email = opts.email || "";
  modal("Login ready", `<div class="alert alert-success py-2 mb-3"><b>${esc(name)}</b></div>
    <div class="row g-2"><div class="col-6"><label class="form-label">Code</label><input class="form-control" readonly value="${esc(code)}"></div>
    <div class="col-6"><label class="form-label">Password</label><div class="d-flex gap-2"><input class="form-control" readonly id="pt-creds-pw" value=""><button type="button" class="btn btn-soft" id="pt-creds-show">Show</button></div></div></div>
    ${email ? `<div class="mt-2"><label class="form-label">Login email</label><input class="form-control" readonly value="${esc(email)}"></div>` : ""}
    <div class="small text-secondary mt-3">Hand these to ${esc(name)}. ${isMgr ? "They sign in to the dashboard with this code and password" : "They sign in to the rep app with this code and password"}. The app asks them to set their own password at the first sign-in.</div>
    <div id="pt-creds-status" class="small mt-2" style="color:${ready ? "#7ee0a2" : "#E8D5A3"}">${ready ? "Login created." : "Creating the login…"}</div>`,
    { footer: `<button class="btn btn-gold px-4" data-bs-dismiss="modal">Done</button>` });
  // الباسورد مش بيتكتب في الخانة: بيظهر بس لما المدير يدوس Show
  const showBtn = document.getElementById("pt-creds-show");
  if (showBtn) showBtn.onclick = () => {
    const i = document.getElementById("pt-creds-pw");
    if (i) i.value = pw || "";
    showBtn.remove();
  };
}
// تحديث سطر الحالة في نافذة بيانات الدخول بعد ما السيرفر يرد (من غير ما النافذة تستنى)
// مفيش رسالة خطأ حمرا ولا زرار إعادة محاولة: لو الحساب مااتعملش، بيتجهّز من Login accounts.
function credsStatus(ok) {
  const el = document.getElementById("pt-creds-status");
  if (!el) return;
  if (ok) { el.style.color = "#7ee0a2"; el.textContent = "Login created."; return; }
  el.style.color = "#9aa4b2"; el.textContent = "Login not created yet. Open New password on the row to create it.";
}

// بيانات دخول المدير: بتفتح بس من زرار المفتاح جنب اسمه — عمرها ما بتظهر لوحدها.
// v2.74: الباسورد اللي على السجل بيتأكد إنه لسه شغال قبل ما يظهر (ما نعرضش باسورد قديم بعد ما صاحبه يغيّره)،
// وفيه زرارين: Reset password (كود دخول جديد + باسورد افتراضي جديد) و Stop / Activate account.
async function mgrCredsModal(r, refresh) {
  const code = r.loginCode || r.code;
  const email = r.loginEmail || repEmail(code);
  const uid = String(r.loginUid || "");
  let pw = String(r.loginPw || ""), changed = false;
  if (pw) {
    const st = await passwordWorks(email, pw);
    if (st === "changed" || st === "gone") { pw = ""; changed = true; }
  }
  let stopped = r.loginBlocked === true;
  if (uid) { const bl = await managerProfileBlocked(uid); if (bl !== null) stopped = bl; }
  const note = stopped
    ? "This account is stopped: it cannot sign in to the dashboard until you activate it again."
    : pw
      ? "Signs in to the dashboard with this code and password. The app asks them to set their own password at the first sign-in."
      : changed
        ? "The password of this login was changed by its owner after the first sign-in, so it is not shown here. Use Reset password to give this manager a fresh code and password."
        : r.loginState === "existing"
          ? "This code already had a login with a password set earlier and it is not saved here. Use Reset password to give this manager a fresh code and password."
          : "No login is saved for this code yet. Use Reset password to create one.";
  modal("Login details", `<div class="row g-2">
      <div class="col-6"><label class="form-label">Code</label><input class="form-control" readonly value="${esc(code)}"></div>
      ${pw
        ? `<div class="col-6"><label class="form-label">Password</label><div class="d-flex gap-2"><input class="form-control" readonly id="pt-mcreds-pw" value=""><button type="button" class="btn btn-soft" id="pt-mcreds-show">Show</button></div></div>
      <div class="col-12"><label class="form-label">Login email</label><input class="form-control" readonly value="${esc(email)}"></div>`
        : `<div class="col-6"><label class="form-label">Login email</label><input class="form-control" readonly value="${esc(email)}"></div>`}
    </div><div class="small text-secondary mt-3">${note}</div>
    <div class="small mt-2">${stopped ? '<span class="badge text-bg-danger">Stopped</span>' : '<span class="badge text-bg-success">Active</span>'}</div>`,
    { footer: `<button class="btn btn-soft px-3" id="mc-reset">Reset password</button><button class="btn btn-soft px-3" id="mc-stop">${stopped ? "Activate account" : "Stop account"}</button><button class="btn btn-gold px-4" data-bs-dismiss="modal">Done</button>`,
      onMount: (w, api) => {
        const showBtn = w.querySelector("#pt-mcreds-show");
        if (showBtn && pw) showBtn.onclick = () => { const i = w.querySelector("#pt-mcreds-pw"); if (i) i.value = pw; showBtn.remove(); };
        const rb = w.querySelector("#mc-reset"), sb = w.querySelector("#mc-stop");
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

// v2.74: إعادة تعيين باسورد المدير = كود دخول جديد + باسورد افتراضي جديد (الحساب القديم بيتقفل).
// لو أي خطوة فشلت بنرجّع null من غير أي رسالة، والسجل بيفضل زي ما هو.
async function managerResetLogin(rec, refresh) {
  const name = String(rec.name || "").trim();
  const pw = defaultPassword(name);
  let loginCode = "", email = "", res = { state: "error" };
  for (let i = 0; i < 3; i++) {
    loginCode = newLoginCode(rec.code); email = repEmail(loginCode);
    res = await attachManagerLogin({ name, email, password: pw }).catch(() => ({ state: "error" }));
    if (res.state === "created" || res.state === "reused") break;
  }
  if (res.state !== "created" && res.state !== "reused") return null;
  const oldUid = String(rec.loginUid || "");
  const saved = await saveManagerLogin(rec.id, { email, loginCode, ...res }).then(() => true).catch(() => false);
  if (!saved) return null;
  // الحساب القديم بيتقفل فورًا (بيتشال من الدخول) — الحساب نفسه بيفضل في Firebase
  if (oldUid && oldUid !== res.uid) await setManagerLoginBlocked(oldUid, true).catch(() => false);
  if (refresh) refresh();
  return { loginCode, loginEmail: email, loginPw: pw, loginState: res.state, loginUid: String(res.uid || ""), loginError: "", loginBlocked: false };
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
  modal(isNew ? "Create the login" : "New password", `<p class="small text-secondary mb-2">${isNew
      ? `A login account is created for <b>${esc(row.name)}</b> with this password.`
      : `A new password for <b>${esc(row.name)}</b>. The old one stops working immediately.`}</p>
    <label class="form-label">Code</label><input class="form-control mb-2" readonly value="${esc(rep && rep.loginCode ? rep.loginCode : row.code)}">
    <label class="form-label">Password</label><input id="np-pw" class="form-control" value="${esc(pw)}">
    <div class="small text-secondary mt-2">Give them this code and password. The app asks them to set their own password at the first sign-in.</div>
    <div id="np-msg" class="mt-2"></div>`, {
    footer: `<button class="btn btn-soft px-3" data-bs-dismiss="modal">Cancel</button><button class="btn btn-gold px-4" id="np-ok">Save</button>`,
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
          api.close();
          toast(`${isNew ? "Login created" : "New password"} for ${row.code}: ${val}`, "ok", 9000);
          refresh();
        } catch (e) {
          m.innerHTML = `<div class="alert alert-danger py-2 mb-0">${esc(errText(e))}</div>`;
          ok.disabled = false;
        }
      };
    } });
}

// حساب دخول المدير في الخلفية: كود دخول مميز (M-0001-7F3A) بيتحفظ على السجل، والسجل بيتحفظ في كل الحالات
async function managerLogin(rec, f, refresh) {
  const pw = f.pw || defaultPassword(f.name);
  let loginCode = String(f.loginCode || "").trim().toUpperCase() || newLoginCode(f.code);
  let email = repEmail(loginCode);
  let res = await attachManagerLogin({ name: f.name, email, password: pw }).catch(() => ({ state: "error" }));
  // اللاحقة العشوائية اتصادفت إنها مستخدمة (احتمال ضئيل): بنجرّب لاحقة تانية بدل ما الباسورد يبقى مجهول
  for (let i = 0; i < 2 && res.state === "existing" && !res.uid; i++) {
    loginCode = newLoginCode(f.code); email = repEmail(loginCode);
    res = await attachManagerLogin({ name: f.name, email, password: pw }).catch(() => ({ state: "error" }));
  }
  await saveManagerLogin(rec.id, { email, loginCode, ...res }).catch(() => {});
  if (refresh) refresh();
  return { ...res, loginCode, email, pw };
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
      const draw = () => {
        if (!ffReady(kind)) { host.innerHTML = pageHead(label, "") + skeleton(3); return; }
        const err = ffError(kind);
        const rows = ff[kind] || [];
        const teams = ff.teams.map((t) => t.name).filter(Boolean);
        const mgrs = currentManagerProfiles(ff.managers.map(m => ({ ...m, uid: m.id, role: "manager" }))).map(m => m.name);
        // v2.74: ربط سجل الموظف بحساب دخوله (users) — عشان كود الدخول والحالة وأزرار الحساب تظهر في نفس الصف
        const repOf = (r) => {
          const c = normCode(r.code), lc = normCode(r.loginCode || "");
          const all = [...state.reps.values()];
          return (lc && all.find((u) => normCode(u.loginCode || "") === lc)) || all.find((u) => normCode(u.code) === c) || null;
        };
        host.innerHTML = pageHead(
          label,
          isMgr ? "These Field Force records do not change login accounts or the rep directory. Use Manager accounts to make those changes." : "",
          `<button class="btn btn-gold px-3" id="ff-add"><i class="bi bi-plus-lg ms-1"></i> Add ${one}</button>${isMgr ? ' <a class="btn btn-soft" href="#/managers">Manager accounts</a>' : ""}`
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
                const lc = u && u.loginCode && normCode(u.loginCode) !== normCode(r.code) ? String(u.loginCode) : "";
                const off = !isMgr && isStopped(u);
                return `<tr data-q="${esc([r.name, r.code, r.title, r.team, r.manager, r.area, r.hiredAt, lc].join(" "))}">
                ${bulkCell(esc(r.id))}
                <td><b>${esc(r.name)}</b>${off ? ' <span class="badge text-bg-danger">Stopped</span>' : ""}</td>
                <td><span class="ff-code">${esc(r.code)}</span>${lc ? `<div class="small text-secondary">${esc(lc)}</div>` : ""}</td>
                <td><span class="ff-tag">${esc(r.title)}</span></td>
                <td>${esc(r.team || "—")}</td>${isMgr ? "" : `
                <td>${esc(r.manager || "—")}</td>`}
                <td>${esc(r.area || "—")}</td>
                <td>${esc(r.hiredAt || "—")}</td>
                <td class="text-nowrap text-end">${isMgr ? `<button class="btn btn-soft btn-sm" data-creds="${esc(r.id)}" title="Login details"><i class="bi bi-key"></i></button>` : `<button class="btn btn-soft btn-sm" data-pw="${esc(r.id)}" title="${u ? "Set a new password" : "Create the login"}"><i class="bi bi-shield-lock"></i></button>
                  <button class="btn btn-soft btn-sm" data-stop="${esc(r.id)}" title="${off ? "Activate the login" : "Stop the login"}"><i class="bi ${off ? "bi-play-circle" : "bi-pause-circle"}"></i></button>`}<button class="btn btn-soft btn-sm" data-edit="${esc(r.id)}" title="Edit"><i class="bi bi-pencil"></i></button>
                  <button class="btn btn-soft btn-sm text-danger" data-del="${esc(r.id)}" title="Delete"><i class="bi bi-trash"></i></button></td>
              </tr>`; }).join("") : `<tr><td colspan="9"><div class="empty"><i class="bi bi-people"></i>No ${one} records yet.</div></td></tr>`}</tbody></table></div>
            </div>`;

        const q = host.querySelector(".ff-q");
        if (q) q.oninput = () => {
          const v = norm(q.value);
          host.querySelectorAll("tbody tr[data-q]").forEach((tr) => { tr.style.display = norm(tr.getAttribute("data-q")).indexOf(v) >= 0 ? "" : "none"; });
        };
        const add = host.querySelector("#ff-add");
        if (add) add.onclick = () => form(null, teams, mgrs, draw);
        // بيانات الدخول: بتفتح بس لما يدوس المفتاح جنب اسم المدير، وعمرها ما بتظهر لوحدها
        host.querySelectorAll("[data-creds]").forEach((b) => {
          b.onclick = () => { const r = rows.find((x) => x.id === b.getAttribute("data-creds")); if (r) mgrCredsModal(r, draw); };
        });
        // v2.74: حساب المندوب من نفس الصف — باسورد جديد (أو إنشاء الحساب) وإيقاف/تفعيل الدخول
        host.querySelectorAll("[data-pw]").forEach((b) => {
          b.onclick = () => {
            const r = rows.find((x) => x.id === b.getAttribute("data-pw"));
            if (r) passwordModal(r, repOf(r), draw);
          };
        });
        host.querySelectorAll("[data-stop]").forEach((b) => {
          b.onclick = async () => {
            const r = rows.find((x) => x.id === b.getAttribute("data-stop"));
            const u = r ? repOf(r) : null;
            if (!r) return;
            if (!u) return blockedMsg("No login yet", `<b>${esc(r.name)}</b> has no login account yet. Open New password on the row to create one.`);
            const off = isStopped(u);
            if (!off && !(await confirmBox(`Stop the login of <b>${esc(r.name)}</b>? They will not be able to sign in until you activate it again.`, "Stop login", true))) return;
            b.disabled = true;
            try { await setRepStatus(u.id, off ? "active" : "suspended"); toast(off ? "Login activated" : "Login stopped", "ok"); draw(); }
            catch (e) { toast(errText(e), "err"); b.disabled = false; }
          };
        });
        host.querySelectorAll("[data-edit]").forEach((b) => { b.onclick = () => form(rows.find((r) => r.id === b.getAttribute("data-edit")), teams, mgrs, draw); });
        wireBulk(host, async (ids) => {
          if (!(await confirmBox(`Delete ${ids.length} selected record${ids.length === 1 ? "" : "s"}?<br><span class="small">Records still referenced by others are skipped.</span>`, "Delete", true))) { draw(); return; }
          let done = 0, skipped = 0;
          for (const id of ids) { try { await deleteEmployee(kind, id); done += 1; } catch (e) { skipped += 1; } }
          toast(`Deleted ${done}${skipped ? `, skipped ${skipped}` : ""}`, skipped ? "inf" : "ok");
          draw();
        });
        host.querySelectorAll("[data-del]").forEach((b) => {
          b.onclick = async () => {
            const r = rows.find((x) => x.id === b.getAttribute("data-del"));
            if (!r) return;
            if (kind === "managers") {
              if (!ffReady("employees")) return blockedMsg("Cannot check references", "Employee records are still loading. Try again in a moment.");
              const used = managerUsers(r.name);
              if (used.length) return blockedMsg("Cannot delete manager", `<b>${esc(r.name)}</b> is named by ${used.length} employee record${used.length === 1 ? "" : "s"}. Update them first.`);
            }
            if (!(await confirmBox(`Delete ${one} <b>${esc(r.name)}</b> (${esc(r.code)})?<br><span class="small">${isMgr ? "This removes only the Field Force record; the login and rep directory do not change." : "This removes the record only."}</span>`, "Delete", true))) return;
            try { await deleteEmployee(kind, r.id); toast("Deleted", "ok"); } catch (e) { const m = e.message || errText(e); if (/^Cannot|still loading/.test(m)) blockedMsg("Cannot delete", esc(m)); else toast(m, "err"); }
          };
        });
      };
      draw();
      const off = onFF(draw);
      this._off = off;
    },
    destroy() { if (this._off) this._off(); }
  };

  function form(row, teams, mgrs, refresh) {
    const isEdit = !!row;
    let code = row ? row.code : nextCode(kind);
    // كود الموظف لازم مايتعارضش مع كود مندوب موجود بالفعل (حساب دخول قديم بنفس الكود)
    if (!row && kind === "employees") {
      const used = new Set([...state.reps.values()].map((r) => normCode(r.code)));
      let n = Number(String(code).replace(/^R-/, "")) || 1;
      while (used.has(normCode("R-" + String(n).padStart(4, "0")))) n += 1;
      code = "R-" + String(n).padStart(4, "0");
    }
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
          if (!isEdit) { f.pw = defaultPassword(f.name); f.loginCode = newLoginCode(f.code); }
          api.close();
          // الموظف: نافذة بيانات الدخول زي ما هي. المدير: مفيش أي شاشة ولا رسالة — السجل بيتحفظ والحساب يتظبط في الخلفية.
          const makeLogin = () => createRep({ name: f.name, code: f.code, loginCode: f.loginCode, pin: f.pw || defaultPassword(f.name), area: f.area, phone: "" });
          if (isEdit) toast("Saved", "ok");
          else if (!isMgr) credsBox(f.name, f.loginCode, isMgr, f.pw);
          refresh();
          saveEmployee(kind, f, row ? row.id : null)
            .then((rec) => {
              if (isEdit) return null;
              // كل سجل جديد بياخد حساب دخول، وصاحبه يغيّرها بعد كده
              if (isMgr) return managerLogin(rec, f, refresh).then((r) => {
                // v2.72: النافذة بتطلع لوحدها بعد الحفظ بس لو الباسورد معروف؛ غير كده مفيش أي حاجة بتظهر
                if (r.state === "created" || r.state === "reused") credsBox(f.name, r.loginCode, true, r.pw, { ready: true, email: r.email });
              });
              return makeLogin().then(() => credsStatus(true)).catch(() => credsStatus(false));
            })
            .catch((e) => toast(errText(e) || e.message, "err", 8000));
        };
      }
    });
  }
}

export default ffPeoplePage("employees");
