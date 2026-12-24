import { state, listSupervisors, createSupervisor, renameSupervisor, deleteSupervisor, assignTeam, nextManagerCode, errText, denyAct } from "./dash-data.js?v=6.211";
import { authWarnText } from "./shared-auth-admin.js?v=6.211";
import { $, modal, toast, confirmBox, skeleton, pageHead } from "./dash-ui.js?v=6.211";
import { esc, displayCode, managerRecordFor } from "./shared-utils.js?v=6.211";
import { defaultPassword } from "./shared-password.js?v=6.211";
import { isReady } from "./dash-common.js?v=6.211";
import { ff, startFF, ffReady, onFF } from "./shared-ff.js?v=6.211";
// v2.79: قائمة الفريق من سجلات الموظفين بس؛ الحسابات اللي ملهاش سجل بتتشال أوتوماتيك
import { employeeFor } from "./shared-utils.js?v=6.211";

// توحيد النص للبحث: عربي/إنجليزي، تجاهل التشكيل والهمزات والتاء المربوطة والياء
const norm = v => String(v || "").toLowerCase().replace(/[\u064B-\u0652\u0640]/g, "").replace(/[أإآٱ]/g, "ا").replace(/ى/g, "ي").replace(/ة/g, "ه").replace(/\s+/g, " ").trim();
const hit = (hay, q) => { const w = norm(q).split(" ").filter(Boolean); const h = norm(hay); return w.every(k => h.indexOf(k) >= 0); };
const SEARCH = `<input class="form-control tm-q" type="search" autocomplete="off" placeholder="🔍 Search by any part of the name or code" style="max-width:420px">`;

// صفحة المديرين (المدير العام فقط): إنشاء حسابات المشرفين وتحديد فريق كل مشرف
export default {
  title: "Managers",
  render(host) {
    if (!isReady("reps")) { host.innerHTML = skeleton(3); return; }
    startFF();
    // v2.82: المدير بيبدأ من سجل في Field Force → Managers، والحساب بيتعمل معاه تلقائي.
    // الزرار هنا بيفتح نفس الشاشة، عشان مايتعملش حساب من غير سجل (ده كان بيعمل مدير مكرر).
    host.innerHTML = pageHead("Managers", "A manager is a Field Force record; saving it creates his sign-in account and he sees only his team", `<a class="btn btn-gold px-3" href="#/ff-managers"><i class="bi bi-person-plus ms-1"></i> Add manager</a>`) + `<div class="card-x" id="m-body"><div class="text-secondary small">Loading...</div></div>`;
    // سجلات Field Force بتوصل بعد فتح الصفحة — بنعيد الرسم لما توصل
    if (this._off) this._off();
    this._off = onFF(() => { const b = $("#m-body", host); if (b && b.isConnected) draw(b, () => this.render(host)); });
    draw($("#m-body", host), () => this.render(host));
  },
  destroy() { if (this._off) { this._off(); this._off = null; } }
};

async function draw(host, refresh) {
  let sups;
  try { sups = await listSupervisors(); } catch (e) { host.innerHTML = `<div class="alert alert-danger">${esc(errText(e))}</div>`; return; }
  // v2.82: بنعرض بس المدراء اللي لهم سجل في Field Force → Managers.
  // حساب دخول مالوش سجل مايظهرش هنا كمدير تاني — بيتشال أوتوماتيك (dash-data → autoSweep).
  if (!ffReady("managers")) { host.innerHTML = `<div class="text-secondary small">Loading manager records…</div>`; return; }
  sups = sups.filter((s) => managerRecordFor(ff.managers || [], s));
  if (!sups.length) { host.innerHTML = `<div class="empty"><i class="bi bi-diagram-3"></i>No managers yet. Add the first one from the button above.</div>`; return; }
  // v2.78: الفريق المعروض على الكارت من سجلات الموظفين بس (حساب بلا سجل موظف مش مندوب)
  const teamOf = uid => [...state.reps.values()].filter(r => r.managerId === uid && (!ffReady("employees") || employeeFor(ff.employees || [], r)));
  host.innerHTML = `<div class="mb-3">${SEARCH}</div><div class="row g-3" id="m-cards">${sups.map(s => { const team = teamOf(s.uid);
    return `<div class="col-md-6 col-xl-4 m-card" data-q="${esc([s.name, s.code, ...team.map(r => r.name + " " + r.code)].join(" "))}"><div class="card-x h-100">
      <div class="d-flex align-items-center gap-2 mb-2"><span class="avatar-fb" style="width:44px;height:44px"><i class="bi bi-person-badge"></i></span>
        <div><b>${esc(s.name || "No name")}</b><br><small class="text-secondary">${esc(displayCode(s.code) || "—")}</small></div></div>
      <div class="small mb-3"><i class="bi bi-people ms-1"></i> ${team.length ? team.map(r => esc(r.name)).join(", ") : '<span class="text-secondary">No reps yet</span>'}</div>
      <div class="d-flex gap-2">
        <button class="btn btn-gold btn-sm" data-team="${s.uid}" data-n="${esc(s.name)}"><i class="bi bi-people ms-1"></i> Team</button>
        <button class="btn btn-soft btn-sm" data-ren="${s.uid}" data-n="${esc(s.name)}"><i class="bi bi-pencil"></i></button>
        <button class="btn btn-soft btn-sm text-danger me-auto" data-del="${s.uid}" data-n="${esc(s.name)}"><i class="bi bi-trash"></i></button>
      </div></div></div>`; }).join("")}</div>`;
  host.querySelector(".tm-q").oninput = e => { const q = e.target.value; host.querySelectorAll(".m-card").forEach(c => { c.style.display = hit(c.dataset.q, q) ? "" : "none"; }); };
  host.onclick = async e => {
    const t = e.target.closest("[data-team],[data-ren],[data-del]"); if (!t) return;
    const uid = t.dataset.team || t.dataset.ren || t.dataset.del, name = t.dataset.n || "";
    if (denyAct("managers", t.dataset.del ? "del" : "edit")) return;
    if (t.dataset.team) teamModal(uid, name, refresh);
    if (t.dataset.ren) {
      modal("Edit manager name", `<label class="form-label">Name</label><input id="rn-name" class="form-control" value="${esc(name)}">`, {
        footer: `<button class="btn btn-gold px-4" id="rn-ok">Save</button>`,
        onMount: (w, api) => { $("#rn-ok", w).onclick = async () => {
          if (denyAct("managers", "edit")) return;
          try { await renameSupervisor(uid, $("#rn-name", w).value); api.close(); toast("Name saved", "ok"); refresh(); }
          catch (x) { toast(errText(x), "err"); }
        }; }
      });
    }
    if (t.dataset.del) {
      if (await confirmBox(`Delete supervisor account ${esc(name)}? They will not be able to sign in to the dashboard any more. (A supervisor who still has reps cannot be deleted)`, "Delete", true)) {
        try {
          const res = await deleteSupervisor(uid);
          // v4.9: نجاح = الحساب اتشال فعلًا؛ غير كده بنقول السبب وقت الحذف
          const warn = authWarnText(res && res.auth);
          toast(warn ? `Manager deleted — but ${warn}` : "Manager and sign-in account deleted", warn ? "inf" : "ok", warn ? 14000 : 9000);
          refresh();
        }
        catch (x) { toast(errText(x), "err"); }
      }
    }
  };
}

export function teamModal(uid, name, refresh) {
  startFF();
  // v2.78: الحساب بيبقى مندوب هنا بس لو له سجل في Field Force → Employees.
  // حسابات الدخول القديمة/التجريبية اللي ملهاش سجل موظف ما بتظهرش خلاص (كانت هي سبب أسماء مش موجودة).
  const all = [...state.reps.values()];
  const emps = ff.employees || [];
  const ready = ffReady("employees");
  const reps = (ready ? all.filter((r) => employeeFor(emps, r)) : all).sort((a, b) => a.name.localeCompare(b.name, "ar"));
  modal(`Supervisor team: ${esc(name)}`, `<div class="small text-secondary mb-2">Pick the reps who report to this supervisor. A rep who already belongs to another manager moves here when selected.</div>
    <div class="mb-2">${SEARCH}</div><div style="max-height:320px;overflow:auto" id="tm-list">${reps.map(r => {
      const owner = r.managerId || "", mine = owner === uid;
      return `<label class="d-flex align-items-center gap-2 py-1 tm-row" data-q="${esc([r.name, r.code, r.phone, r.area].join(" "))}"><input type="checkbox" class="form-check-input tm-cb" value="${r.id}" ${mine ? "checked" : ""}>
        <span>${esc(r.name)} <small class="text-secondary">${esc(displayCode(r.code))}</small></span>
        ${owner && !mine ? '<small class="badge-soft b-gold">Belongs to another manager</small>' : ""}</label>`; }).join("") || `<div class="empty"><i class="bi bi-people"></i>${ready ? "No reps yet" : "Employee records are still loading"}</div>`}</div>
    <div id="tm-msg" class="mt-2"></div>`, {
    footer: `<button class="btn btn-gold px-4" id="tm-ok">Save team</button>`,
    onMount: (w, api) => { w.querySelector(".tm-q").oninput = e => { const q = e.target.value; w.querySelectorAll(".tm-row").forEach(r => { r.style.display = hit(r.dataset.q, q) ? "" : "none"; }); };
      $("#tm-ok", w).onclick = async () => {
      if (denyAct("managers", "edit")) return;
      const b = $("#tm-ok", w); b.disabled = true; b.textContent = "Saving...";
      try {
        const ids = [...w.querySelectorAll(".tm-cb:checked")].map(c => c.value);
        await assignTeam(uid, ids);
        api.close(); toast("Team saved", "ok"); refresh();
      } catch (x) { $("#tm-msg", w).innerHTML = `<div class="alert alert-danger py-2 mb-0">${esc(errText(x))}</div>`; b.disabled = false; b.textContent = "Save team"; }
    }; }
  });
}
