// ===== Data check: قراءة فقط — أرقام الربط بين الموظفين وحسابات الدخول والدكاترة. مفيش أي كتابة أو حذف =====
import { state, subscribe } from "./dash-data.js";
import { pageHead, skeleton } from "./dash-ui.js";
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
        <div class="small text-secondary mt-3">This screen only reads. No records are created, changed or deleted.</div>`;
    };
    draw();
    this._un = subscribe(draw);
    this._off = onFF(draw);
  },
  destroy() { if (this._un) this._un(); if (this._off) this._off(); }
};
