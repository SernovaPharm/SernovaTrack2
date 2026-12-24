// ===== Login accounts (v2.79) =====
// كل حساب حقيقي في Firestore: مندوبين (users)، مديرين (profiles)، موظفين (employees)، فرق (teams).
// الحذف من هنا حذف فعلي: مستندات Firestore + حساب Firebase Authentication نفسه (لو الباسورد معروف)،
// فالبريد المحلي بيتفضى والكود مايحتاجش عنوان جديد في كل مرة.
import { state, subscribe as stateSub, accountInventory, removeRepAccount, deleteSupervisor, repLinksOf, errText, resetPin, resetManagerPassword, loginPasswords } from "./dash-data.js?v=6.189";
import { startFF, onFF, ff } from "./shared-ff.js?v=6.189";
import { pageHead, skeleton, toast, confirmBox, modal, blockedMsg } from "./dash-ui.js?v=6.189";
import { esc, normCode, employeeFor, displayCode, managerRecordFor } from "./shared-utils.js?v=6.189";
import { defaultPassword, PASSWORD_MIN } from "./shared-password.js?v=6.189";
import { knownPassword } from "./shared-logins.js?v=6.189";
import { authResultText } from "./shared-auth-admin.js?v=6.189";

const code = (v) => displayCode(v);
const roleLabel = (r) => r === "supervisor" ? "Supervisor" : r === "manager" ? "General manager" : "Rep";

export default {
  title: "Login accounts",
  render(host) {
    startFF();
    let inv = null, busy = false;

    const load = async () => {
      try {
        inv = await accountInventory();
        inv.pwMap = await loginPasswords().catch(() => new Map());
      } catch (e) { inv = { reps: [], managers: [], employees: [], teams: [], pwMap: new Map() }; }
      draw();
    };

    const draw = () => {
      if (!inv) { host.innerHTML = pageHead("Login accounts", "Every account in the database, with a real delete") + skeleton(3); return; }
      const emps = inv.employees || [];
      const reps = [...inv.reps].sort((a, b) => code(a.code).localeCompare(code(b.code)));
      const orphans = reps.filter((r) => !employeeFor(emps, r));
      const dupes = Object.entries(reps.reduce((m, r) => { const k = normCode(r.code); if (k) (m[k] = m[k] || []).push(r); return m; }, {})).filter(([, l]) => l.length > 1);
      const mgrs = inv.managers.slice().sort((a, b) => String(a.name).localeCompare(String(b.name)));

      host.innerHTML = pageHead("Login accounts", "Every account in the database, with a real delete", `<button class="btn btn-soft px-3" id="ac-refresh"><i class="bi bi-arrow-clockwise ms-1"></i> Refresh</button>`)
        + `<div class="row g-3 mb-3">
            ${stat("Rep login accounts", reps.length)}
            ${stat("Employee records", emps.length)}
            ${stat("Manager accounts", mgrs.length)}
            ${stat("Team records", (inv.teams || []).length)}
          </div>`
        + (orphans.length ? `<div class="alert alert-warning d-flex flex-wrap align-items-center gap-2">
            <i class="bi bi-exclamation-triangle-fill"></i>
            <span class="small flex-grow-1"><b>${orphans.length}</b> login account${orphans.length === 1 ? "" : "s"} ${orphans.length === 1 ? "has" : "have"} no employee record: ${esc(orphans.map((r) => `${r.name || "?"} ${code(r.code)}`.trim()).join(", "))}. ${orphans.length === 1 ? "It is" : "They are"} removed automatically when the dashboard opens.</span></div>` : "")
        + (dupes.length ? `<div class="alert alert-warning"><i class="bi bi-exclamation-triangle-fill ms-1"></i> <b>Same code used twice:</b> ${esc(dupes.map(([c, l]) => `${c} (${l.map((r) => r.name || r.id.slice(0, 6)).join(" / ")})`).join(" · "))}. Remove the one you do not need.</div>` : "")
        + `<div class="card-x"><div class="d-flex justify-content-between align-items-center mb-2 flex-wrap gap-2">
             <h6 class="mb-0">Rep login accounts</h6>
             <span class="small text-secondary">Deleting removes the account, its role profile, its code index and its Firebase sign-in account.</span></div>
           <div class="table-responsive"><table class="table align-middle ff-tbl mb-0"><thead><tr>
             <th>Name</th><th>Code</th><th>Employee record</th><th>Password known</th><th>Status</th><th></th>
           </tr></thead><tbody>${reps.length ? reps.map((r) => {
             const emp = employeeFor(emps, r);
             return `<tr>
               <td><b>${esc(r.name || "—")}</b></td>
               <td><span class="ff-code">${esc(code(r.code) || "—")}</span></td>
               <td>${emp ? `<span class="badge-soft b-success">${esc(emp.name)}</span>` : '<span class="badge-soft b-gold">no record</span>'}</td>
               <td class="small">${knownPassword({ pwDefault: r.pwDefault, tempPw: (inv.pwMap || new Map()).get(String(r.authUid || r.id)) }).password ? "yes" : "unknown"}</td>
               <td class="small">${esc(r.status || "—")}</td>
               <td class="text-nowrap text-end"><button class="btn btn-soft btn-sm" data-pwrep="${esc(r.id)}" title="Set a new password"><i class="bi bi-shield-lock"></i></button><button class="btn btn-soft btn-sm text-danger" data-rep="${esc(r.id)}" title="Remove this login"><i class="bi bi-trash"></i></button></td>
             </tr>`; }).join("") : '<tr><td colspan="7"><div class="empty"><i class="bi bi-key"></i>No rep login accounts.</div></td></tr>'}</tbody></table></div></div>`
        + `<div class="card-x"><div class="d-flex justify-content-between align-items-center mb-2 flex-wrap gap-2">
             <h6 class="mb-0">Manager accounts</h6>
             <span class="small text-secondary">Your own account and other general managers cannot be deleted from here.</span></div>
           <div class="table-responsive"><table class="table align-middle ff-tbl mb-0"><thead><tr>
             <th>Name</th><th>Code</th><th>Role</th><th>Password known</th><th>Login</th><th></th>
           </tr></thead><tbody>${mgrs.length ? mgrs.map((m) => {
             const own = m.uid === state.uid || m.role === "manager";
             return `<tr>
               <td><b>${esc(m.name || "—")}</b>${m.role === "supervisor" && !managerRecordFor(ff.managers || [], m) ? ' <span class="badge-soft b-gold">no record</span>' : ""}</td>
               <td><span class="ff-code">${esc(m.code || "—")}</span></td>
               <td class="small">${esc(roleLabel(m.role))}</td>
               <td class="small">${knownPassword({ pwDefault: m.pwDefault, tempPw: (inv.pwMap || new Map()).get(String(m.uid)) }).password ? "yes" : "unknown"}</td>
               <td class="small">${m.blocked ? '<span class="badge text-bg-danger">Stopped</span>' : '<span class="badge text-bg-success">Active</span>'}</td>
               <td class="text-nowrap text-end">${own ? '<span class="small text-secondary">protected</span>' : `<button class="btn btn-soft btn-sm" data-pwmgr="${esc(m.uid)}" title="Set a new password"><i class="bi bi-shield-lock"></i></button><button class="btn btn-soft btn-sm text-danger" data-mgr="${esc(m.uid)}" title="Remove this login"><i class="bi bi-trash"></i></button>`}</td>
             </tr>`; }).join("") : '<tr><td colspan="6"><div class="empty"><i class="bi bi-person-badge"></i>No manager accounts.</div></td></tr>'}</tbody></table></div></div>`
        + `<div class="card-x"><h6>Employee records and teams</h6>
           <p class="small text-secondary mb-2">These are deleted from their own screens, with the same rules: <a href="#/ff-employees">Field Force → Employees</a> (${emps.length} record${emps.length === 1 ? "" : "s"}) and <a href="#/ff-teams">Field Force → Team</a> (${(inv.teams || []).length} record${(inv.teams || []).length === 1 ? "" : "s"}). Deleting an employee there now also offers to remove their login.</p></div>`;

      host.querySelector("#ac-refresh").onclick = load;
      host.querySelectorAll("[data-rep]").forEach((b) => {
        b.onclick = () => repRemoveModal(reps.find((r) => r.id === b.getAttribute("data-rep")), load, inv.pwMap);
      });
      host.querySelectorAll("[data-pwrep]").forEach((b) => {
        b.onclick = () => repPasswordModal(reps.find((r) => r.id === b.getAttribute("data-pwrep")), load);
      });
      host.querySelectorAll("[data-pwmgr]").forEach((b) => {
        b.onclick = () => mgrPasswordModal(mgrs.find((m) => m.uid === b.getAttribute("data-pwmgr")), load);
      });
      host.querySelectorAll("[data-mgr]").forEach((b) => {
        b.onclick = () => mgrRemoveModal(mgrs.find((m) => m.uid === b.getAttribute("data-mgr")), load, inv.pwMap);
      });
    };

    draw();
    load();
    this._off = onFF(() => { if (!busy) draw(); });
    this._sub = stateSub(() => { if (!busy) draw(); });
  },
  destroy() { if (this._off) this._off(); if (this._sub) this._sub(); }
};

const stat = (label, n) => `<div class="col-6 col-lg-3"><div class="card-x py-3"><div class="small text-secondary">${esc(label)}</div><b style="font-size:22px">${n}</b></div></div>`;

// v2.80: باسورد جديد لأي حساب من هنا — الباسورد بيتكتب على السجل فبيظهر في تصدير الحسابات على طول
function repPasswordModal(rep, refresh) {
  if (!rep) return;
  const suggested = defaultPassword(rep.name || rep.code || "");
  modal(`New password: ${esc(rep.name || "")} ${esc(code(rep.code))}`, `<div class="small text-secondary mb-2">A new password for this login. The old one stops working immediately, and this one is saved in the login export.</div>
    <label class="form-label">Code</label><input class="form-control mb-2" readonly value="${esc(code(rep.code))}">
    <label class="form-label">New password</label><input id="apw" class="form-control" value="${esc(suggested)}" autocomplete="off">
    <div class="small text-secondary mt-1">At least ${PASSWORD_MIN} characters.</div>
    <div id="apw-msg" class="mt-2"></div>`, {
    footer: `<button class="btn btn-soft px-3" data-bs-dismiss="modal">Cancel</button><button class="btn btn-gold px-4" id="apw-ok">Save</button>`,
    onMount: (w, api) => {
      w.querySelector("#apw-ok").onclick = async (ev) => {
        const b = ev.currentTarget, val = String(w.querySelector("#apw").value || "").trim();
        if (val.length < PASSWORD_MIN) { w.querySelector("#apw-msg").innerHTML = `<div class="alert alert-danger py-2 mb-0">The password must be at least ${PASSWORD_MIN} characters.</div>`; return; }
        b.disabled = true;
        try {
          await resetPin(rep, val);
          api.close();
          toast(`New password for ${code(rep.code)}: ${val}`, "ok", 12000);
          refresh();
        } catch (e) { w.querySelector("#apw-msg").innerHTML = `<div class="alert alert-danger py-2 mb-0">${esc(errText(e))}</div>`; b.disabled = false; }
      };
    }
  });
}

function mgrPasswordModal(m, refresh) {
  if (!m) return;
  const suggested = defaultPassword(m.name || m.code || "");
  modal(`New password: ${esc(m.name || "")} ${esc(m.code || "")}`, `<div class="small text-secondary mb-2">A new password for this manager. The old sign-in stops working immediately, and this one is saved in the login export.</div>
    <label class="form-label">Code</label><input class="form-control mb-2" readonly value="${esc(m.code || "")}">
    <label class="form-label">New password</label><input id="mpw" class="form-control" value="${esc(suggested)}" autocomplete="off">
    <div class="small text-secondary mt-1">At least ${PASSWORD_MIN} characters.</div>
    <div id="mpw-msg" class="mt-2"></div>`, {
    footer: `<button class="btn btn-soft px-3" data-bs-dismiss="modal">Cancel</button><button class="btn btn-gold px-4" id="mpw-ok">Save</button>`,
    onMount: (w, api) => {
      w.querySelector("#mpw-ok").onclick = async (ev) => {
        const b = ev.currentTarget, val = String(w.querySelector("#mpw").value || "").trim();
        if (val.length < PASSWORD_MIN) { w.querySelector("#mpw-msg").innerHTML = `<div class="alert alert-danger py-2 mb-0">The password must be at least ${PASSWORD_MIN} characters.</div>`; return; }
        b.disabled = true;
        try {
          await resetManagerPassword({ uid: m.uid, code: m.code, name: m.name, password: val });
          api.close();
          toast(`New password for ${esc(m.code || "")}: ${val}`, "ok", 12000);
          refresh();
        } catch (e) { w.querySelector("#mpw-msg").innerHTML = `<div class="alert alert-danger py-2 mb-0">${esc(errText(e))}</div>`; b.disabled = false; }
      };
    }
  });
}

// نافذة حذف حساب مندوب: الباسورد مطلوب عشان نقدر نشيل حساب Firebase Authentication نفسه
function repRemoveModal(rep, refresh, pwMap) {
  if (!rep) return;
  const known = String(((pwMap || new Map()).get(String(rep.authUid || rep.id))) || "");
  const api = modal(`Remove login: ${esc(rep.name || "")} ${esc(code(rep.code))}`, `<div class="small text-secondary mb-2">This deletes the login account document, the role profile, the code index and the code in the login map — and the Firebase sign-in account itself, so the address is free again for this code.</div>
    <label class="form-label">Password of this account</label>
    <input id="rm-pw" class="form-control" value="${esc(known)}" autocomplete="off">
    <div class="small text-secondary mt-1">${known ? "The app knows this password and will use it to remove the sign-in account." : "The app does not know this password (the owner changed it). Type it to remove the sign-in account too."} Without it the sign-in account stays in Firebase Authentication and the address stays reserved.</div>
    <div id="rm-info" class="small mt-2 text-secondary">Checking records…</div><div id="rm-msg" class="mt-2"></div>`, {
    footer: `<button class="btn btn-soft px-3" data-bs-dismiss="modal">Cancel</button><button class="btn btn-gold px-4" id="rm-go">Remove</button>`,
    onMount: (w) => {
      let links = { total: 0 };
      repLinksOf(rep.id).then((l) => {
        links = l;
        const i = w.querySelector("#rm-info");
        if (i) i.innerHTML = l.total ? `<span class="badge-soft b-gold">${l.total} record${l.total === 1 ? "" : "s"}</span> ${l.visits} visits · ${l.plans} plans · ${l.doctors} doctors · ${l.notifs} notifications. You will be asked before they are deleted.` : "No records are linked to this account.";
      }).catch(() => {});
      w.querySelector("#rm-go").onclick = async (ev) => {
        const b = ev.currentTarget; b.disabled = true;
        const pw = w.querySelector("#rm-pw").value;
        try {
          if (links.total && !(await confirmBox(`This account still has ${links.visits} visits, ${links.plans} plans and ${links.doctors} doctors.<br><span class="small">Removing it deletes those visits, plans and notifications. Doctors stay in the Doctors screen without a rep.</span>`, "Remove everything", true))) { b.disabled = false; return; }
          const res = await removeRepAccount(rep, { password: pw, withData: !!links.total });
          api.close();
          toast(`Removed ${rep.name || rep.code} · ${authResultText(res.auth)}`, res.auth === "deleted" ? "ok" : "inf", 9000);
          if (res.auth !== "deleted") blockedMsg("The internal sign-in account is still there", `The login of <b>${esc(rep.name || code(rep.code))}</b> could not be removed from Firebase Authentication automatically.<br><span class="small">Everything else for this account is deleted and it holds no data. If you want it gone completely, open Firebase Console → Authentication and delete the account whose address starts with <b>${esc(String(code(rep.code)).toLowerCase())}</b>.</span>`);
          refresh();
        } catch (e) { w.querySelector("#rm-msg").innerHTML = `<div class="alert alert-danger py-2 mb-0">${esc(errText(e))}</div>`; b.disabled = false; }
      };
    }
  });
  return api;
}

function mgrRemoveModal(m, refresh, pwMap) {
  if (!m) return;
  const known = String(((pwMap || new Map()).get(String(m.uid))) || "");
  modal(`Remove manager login: ${esc(m.name || "")}`, `<div class="small text-secondary mb-2">This deletes the manager's role profile (they can no longer sign in to the dashboard) and the Firebase sign-in account itself.</div>
    <label class="form-label">Password of this account</label><input id="mm-pw" class="form-control" value="${esc(known)}" autocomplete="off">
    <div class="small text-secondary mt-1">${known ? "The app knows this password and will use it to remove the sign-in account." : "The app does not know this password (the owner changed it). Type it to remove the sign-in account too."} Without it the sign-in account stays in Firebase Authentication.</div>
    <div id="mm-msg" class="mt-2"></div>`, {
    footer: `<button class="btn btn-soft px-3" data-bs-dismiss="modal">Cancel</button><button class="btn btn-gold px-4" id="mm-go">Remove</button>`,
    onMount: (w, api) => {
      w.querySelector("#mm-go").onclick = async (ev) => {
        const b = ev.currentTarget; b.disabled = true;
        try {
          const res = await deleteSupervisor(m.uid, { password: w.querySelector("#mm-pw").value });
          api.close();
          toast(`Manager removed · ${authResultText(res.auth)}`, res.auth === "deleted" ? "ok" : "inf", 9000);
          if (res.auth !== "deleted") blockedMsg("The internal sign-in account is still there", `The login of <b>${esc(m.name || "")}</b> could not be removed from Firebase Authentication automatically.<br><span class="small">The manager can no longer open the dashboard. If you want the account gone completely, open Firebase Console → Authentication and delete the account whose address starts with <b>${esc(String(m.code || "").toLowerCase())}</b>.</span>`);
          refresh();
        } catch (e) { w.querySelector("#mm-msg").innerHTML = `<div class="alert alert-danger py-2 mb-0">${esc(errText(e))}</div>`; b.disabled = false; }
      };
    }
  });
}
