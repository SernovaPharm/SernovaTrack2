// ===== Data check: قراءة فقط — أرقام الربط بين الموظفين وحسابات الدخول والدكاترة. مفيش أي كتابة أو حذف =====
import { state, subscribe, removeOrphanRep, errText } from "./dash-data.js";
import { pageHead, skeleton, toast, confirmBox } from "./dash-ui.js";
import { esc } from "./shared-utils.js";
import { ff, startFF, ffReady, onFF } from "./shared-ff.js";

const norm = (v) => String(v || "").toLowerCase().replace(/[\u064B-\u0652\u0640]/g, "").replace(/[أإآٱ]/g, "ا").replace(/ى/g, "ي").replace(/ة/g, "ه").replace(/\s+/g, " ").trim();
const up = (v) => String(v || "").toUpperCase();

export default {
  title: "Data check",
  render(host) {
    startFF();
    const draw = () => {
      const emps = ff.employees || [];
      if (!ffReady("employees")) { host.innerHTML = pageHead("Data check", "Read-only report") + skeleton(3); return; }

      const empByCode = new Map();
      const empByName = new Map();
      emps.forEach((e) => { if (e.code) empByCode.set(norm(e.code), e); if (e.name) empByName.set(norm(e.name), e); });

      const reps = [...state.reps.values()];
      const orphans = [];
      reps.forEach((r) => {
        const e = empByCode.get(norm(r.code)) || empByName.get(norm(r.name));
        if (!e) orphans.push(r);
      });
      const orphanIds = new Set(orphans.map((r) => r.id));

      const docs = [...state.doctors.values()];
      const docByRep = new Map();
      const docByRepName = new Map();
      let unassigned = 0;
      docs.forEach((d) => {
        if (d.repId) docByRep.set(d.repId, (docByRep.get(d.repId) || 0) + 1);
        if (d.repName) docByRepName.set(norm(d.repName), (docByRepName.get(norm(d.repName)) || 0) + 1);
        if (!d.repId && !d.repName && !d.employeeId && !d.employeeName) unassigned += 1;
      });

      const visitsByDoctor = new Map();
      (state.visits || []).forEach((v) => { if (v.doctorId) visitsByDoctor.set(v.doctorId, (visitsByDoctor.get(v.doctorId) || 0) + 1); });
      const plansDoctors = new Set();
      state.plans.forEach((p) => { Object.values(p.days || {}).forEach((arr) => (arr || []).forEach((it) => { if (it && it.doctorId) plansDoctors.add(it.doctorId); })); });

      const orphanDoctors = orphans.map((r) => ({
        rep: r,
        doctors: (docByRep.get(r.id) || 0) + (docByRepName.get(norm(r.name)) || 0)
      })).sort((a, b) => b.doctors - a.doctors);

      const totalOrphanDoctors = orphanDoctors.reduce((a, x) => a + x.doctors, 0);
      const linkedToEmployee = docs.filter((d) => d.employeeId || d.employeeName).length;

      const stat = (label, value, hint) => `<div class="col-md-4"><div class="card-x h-100">
        <div class="text-secondary small">${esc(label)}</div>
        <div style="font-size:1.6rem;font-weight:800">${esc(String(value))}</div>
        ${hint ? `<div class="small text-secondary">${esc(hint)}</div>` : ""}</div></div>`;

      host.innerHTML = pageHead("Data check", "Read-only report. Nothing is changed by this screen.") + `
        <div class="row g-3 mb-3">
          ${stat("Employee records", emps.length, "Field Force → Employees")}
          ${stat("Rep login accounts", reps.length, "users collection")}
          ${stat("Accounts with no employee record", orphans.length, "orphan / test accounts")}
          ${stat("Doctors total", docs.length)}
          ${stat("Doctors linked to an orphan account", totalOrphanDoctors)}
          ${stat("Doctors with no assignment at all", unassigned)}
          ${stat("Doctors linked to an employee record", linkedToEmployee)}
          ${stat("Visits", (state.visits || []).length, `${visitsByDoctor.size} doctors have visits`)}
          ${stat("Weekly plans", state.plans.size, `${plansDoctors.size} doctors appear in plans`)}
        </div>
        <div class="card-x">
          <h6 class="mb-3">Accounts with no employee record</h6>
          ${orphanDoctors.length ? `<div class="table-responsive"><table class="table align-middle ff-tbl mb-0"><thead><tr>
            <th>Name</th><th>Code</th><th>Status</th><th>Doctors linked</th></tr></thead><tbody>
            ${orphanDoctors.map((x) => `<tr>
              <td><b>${esc(x.rep.name || "—")}</b></td>
              <td><span class="ff-code">${esc(up(x.rep.code))}</span></td>
              <td>${esc(x.rep.status || "—")}</td>
              <td>${x.doctors}</td></tr>`).join("")}
          </tbody></table></div>` : `<div class="text-secondary">None. Every login account has an employee record.</div>`}
        </div>
        <div class="card-x mt-3">
          <h6 class="mb-2">Employee records</h6>
          <div class="table-responsive"><table class="table align-middle ff-tbl mb-0"><thead><tr>
            <th>Name</th><th>Code</th><th>Team</th><th>Has login account</th></tr></thead><tbody>
            ${emps.map((e) => {
              const has = reps.some((r) => norm(r.code) === norm(e.code) || norm(r.name) === norm(e.name));
              return `<tr><td><b>${esc(e.name || "—")}</b></td><td><span class="ff-code">${esc(up(e.code))}</span></td>
                <td>${esc(e.team || "—")}</td><td>${has ? "yes" : "<b>no</b>"}</td></tr>`;
            }).join("") || `<tr><td colspan="4" class="text-secondary">No employee records yet.</td></tr>`}
          </tbody></table></div>
        </div>
        ${orphanDoctors.length ? `<div class="card-x mt-3">
          <h6 class="mb-2">Remove accounts with no employee record</h6>
          <div class="small text-secondary mb-2">Each account is checked first: it is only removed when it has 0 doctors, 0 visits and 0 plans. Employee records, doctors, visits and plans are never touched. The login itself (email + password) still exists in Firebase Authentication and has to be deleted there.</div>
          <button class="btn btn-soft text-danger" id="audit-clean">Remove ${orphanDoctors.length} account${orphanDoctors.length === 1 ? "" : "s"}</button>
          <div class="small mt-2" id="audit-clean-msg"></div></div>` : ""}
        <div class="small text-secondary mt-3">This screen never changes employee records, doctors, visits or plans.</div>`;
      const cleanBtn = host.querySelector("#audit-clean");
      if (cleanBtn) cleanBtn.onclick = async () => {
        const ok = await confirmBox(`Remove ${orphanDoctors.length} login account${orphanDoctors.length === 1 ? "" : "s"} that have no employee record?<br><span class="small">Each one is checked first and skipped if it has any doctors, visits or plans.</span>`, "Remove", true);
        if (!ok) return;
        cleanBtn.disabled = true;
        const msg = host.querySelector("#audit-clean-msg");
        let done = 0; const skipped = [];
        for (const x of orphanDoctors) {
          try { await removeOrphanRep(x.rep); done += 1; }
          catch (e) { skipped.push(`${x.rep.name || x.rep.code}: ${errText(e)}`); }
        }
        toast(`Removed ${done}${skipped.length ? `, skipped ${skipped.length}` : ""}`, skipped.length ? "inf" : "ok", 6000);
        draw();
        const m2 = host.querySelector("#audit-clean-msg") || host.querySelector(".card-x:last-of-type");
        const html = `Removed ${done} account${done === 1 ? "" : "s"}.${skipped.length ? `<br><b>Skipped:</b><br>${skipped.map(esc).join("<br>")}` : ""}<br><span class="text-secondary">The logins (email + password) still exist in Firebase Authentication → Users. Delete them there to free the codes.</span>`;
        if (m2) m2.innerHTML = html;
        else host.insertAdjacentHTML("beforeend", `<div class="card-x mt-3"><div class="small">${html}</div></div>`);
      };
    };
    draw();
    this._un = subscribe(draw);
    this._off = onFF(draw);
  },
  destroy() { if (this._un) this._un(); if (this._off) this._off(); }
};
