import { state, reopenPlan, approvePlan, deletePlan, errText } from "./dash-data.js";
import { $, $$, modal, toast, confirmBox, dataTable, skeleton } from "./dash-ui.js";
import { esc, weekStartOf, addDays, fmtShortDate, planDayKey, toDate, fmtTime } from "./shared-utils.js";
import { DAYS } from "./shared-constants.js";
import { doneKeySet } from "./dash-analytics.js";
import { L, repsList, today, isReady } from "./dash-common.js";
import { printReport, exportParts } from "./shared-reportkit.js";

let ws = null;
const STATUS = {
  draft: '<span class="badge-soft b-secondary">Draft with rep</span>',
  submitted: '<span class="badge-soft b-gold">Waiting your approval</span>',
  approved: '<span class="badge-soft b-success">Approved</span>'
};
export default {
  title: "Weekly plans",
  render(host) {
    if (!isReady("reps", "plans", "visits")) { host.innerHTML = skeleton(4); return; }
    const t = today(); if (!ws) ws = weekStartOf(t);
    const reps = repsList().filter(r => r.status === "active");
    const rows = reps.map(r => ({ r, p: state.plans.get(`${r.id}_${ws}`) || null }));
    const appr = rows.filter(x => x.p?.status === "approved").length;
    const pend = rows.filter(x => x.p?.status === "submitted").length;
    host.innerHTML = `<div class="card-x"><div class="d-flex flex-wrap align-items-center gap-2 mb-3">
      <button class="btn btn-soft" id="w-prev"><i class="bi bi-chevron-right"></i></button>
      <h6 class="mb-0 mx-2">Week ${esc(fmtShortDate(ws))} - ${esc(fmtShortDate(addDays(ws, 5)))}</h6>
      <button class="btn btn-soft" id="w-next"><i class="bi bi-chevron-left"></i></button>
      <button class="btn btn-soft me-2" id="w-now">This week</button><button class="btn btn-soft no-print" id="w-print"><i class="bi bi-printer ms-1"></i> Print / PDF</button><button class="btn btn-soft no-print" id="w-xls"><i class="bi bi-file-earmark-excel ms-1"></i> Excel</button>
      <span class="badge-soft b-success me-auto">${appr} of ${rows.length} Approved plan</span>
      ${pend ? `<span class="badge-soft b-gold">${pend} Pending approval</span>` : ""}</div><div id="p-tbl"></div></div>`;
    $("#w-prev", host).onclick = () => { ws = addDays(ws, -7); this.render(host); };
    $("#w-next", host).onclick = () => { ws = addDays(ws, 7); this.render(host); };
    $("#w-now", host).onclick = () => { ws = weekStartOf(t); this.render(host); };
    const wkPart = () => ({ name: "This week's plans", headers: ["Rep", "Status", "Visits count", "Submitted at"],
      rows: rows.map(x => [x.r.name, !x.p ? "No plan sent" : x.p.status === "approved" ? "Approved" : x.p.status === "submitted" ? "Pending approval" : "Draft with rep",
        Object.values(x.p?.days || {}).reduce((s2, a) => s2 + a.length, 0), x.p?.submittedAt ? fmtTime(x.p.submittedAt) : "—"]) });
    $("#w-print", host).onclick = () => printReport({ title: "Weekly plans", sub: L(`Week ${fmtShortDate(ws)} to ${fmtShortDate(addDays(ws, 5))}`, `Week ${fmtShortDate(ws)} to ${fmtShortDate(addDays(ws, 5))}`), meta: [L(`${appr} of ${rows.length} Approved plan`, `${appr} of ${rows.length} plans approved`)], parts: [wkPart()], brand: state.branding });
    $("#w-xls", host).onclick = () => exportParts({ filename: `${L("plans","plans")}-${ws}.xlsx`, parts: [wkPart()] });
    const count = p => p ? Object.values(p.days || {}).reduce((s, a) => s + a.length, 0) : 0;
    const stKey = x => x.p?.status || "none";
    dataTable($("#p-tbl", host), [
      { t: "Rep", render: x => `<b>${esc(x.r.name)}</b>`, val: x => x.r.name },
      { t: "Status", render: x => !x.p ? '<span class="badge-soft b-danger">No plan sent</span>' : (STATUS[x.p.status] || STATUS.draft), val: stKey },
      { t: "Visits count", render: x => count(x.p), val: x => count(x.p) },
      { t: "Submitted at", render: x => x.p?.submittedAt ? fmtTime(x.p.submittedAt) : "—", val: x => toDate(x.p?.submittedAt)?.getTime() || 0 },
      { t: "", render: x => { if (!x.p) return ""; const id = x.p.id;
        let b = `<button class="btn btn-soft btn-sm" data-v="${id}">View</button> `;
        if (x.p.status === "submitted") b += `<button class="btn btn-gold btn-sm" data-a="${id}"><i class="bi bi-check2-circle me-1"></i>Approve</button> <button class="btn btn-soft btn-sm" data-o="${id}">Return for editing</button> `;
        if (x.p.status === "approved") b += `<button class="btn btn-soft btn-sm text-warning-emphasis" data-o="${id}">Reopen</button> `;
        if (state.me?.role !== "supervisor") b += `<button class="btn btn-soft btn-sm text-danger" data-d="${id}" data-n="${esc(x.r.name)}"><i class="bi bi-trash"></i></button>`;
        return b; } }
    ], rows, { pageSize: 50 });
    $("#p-tbl", host).addEventListener("click", async e => {
      const v = e.target.closest("[data-v]"), a = e.target.closest("[data-a]"), o = e.target.closest("[data-o]"), d = e.target.closest("[data-d]");
      if (v) show(state.plans.get(v.dataset.v));
      if (a) { const p = state.plans.get(a.dataset.a); if (await confirmBox(`Approve plan ${esc(p.repName)}? They get an instant notification that the plan is approved.`, "Approve")) { try { await approvePlan(p.id); toast("Plan approved and rep notified", "ok"); } catch (x) { toast(errText(x), "err"); } } }
      if (o) { const p = state.plans.get(o.dataset.o); if (!p || !["submitted", "approved"].includes(p.status)) return;
        const action = p.status === "submitted" ? "Return" : "Reopen";
        if (await confirmBox(`${action} plan ${esc(p.repName)} for editing? It goes back to draft at the rep and they get a notification.`, action)) { try { await reopenPlan(p.id); toast("The plan is open for editing at the rep", "ok"); } catch (x) { toast(errText(x), "err"); } } }
      if (d) { if (await confirmBox(`Delete plan ${esc(d.dataset.n)} for good? This cannot be undone.`, "Delete", true)) { try { await deletePlan(d.dataset.d); toast("Plan deleted", "ok"); } catch (x) { toast(errText(x), "err"); } } }
    });
  }
};
function show(p) {
  const done = doneKeySet(state.visits), t = today();
  modal(`plan ${esc(p.repName)}`, `<div class="mb-2">${STATUS[p.status] || STATUS.draft}</div><div class="row g-2">${DAYS.map((d, i) => { const dk = planDayKey(p.weekStart, i), L = p.days?.[d.key] || [];
    return `<div class="col-md-4"><div class="daycol"><b>${d.name}</b> <small class="text-secondary">${esc(fmtShortDate(dk))}</small>
      ${L.length ? L.map((x, n) => `<div class="small mt-1">${n + 1}. ${esc(x.doctorName)} ${p.status !== "draft" && dk <= t ? (done.has(`${p.repId}|${dk}|${x.doctorId}`) ? '<span class="badge-soft b-success">Done</span>' : dk < t ? '<span class="badge-soft b-danger">Late</span>' : "") : ""}</div>`).join("") : '<div class="small text-secondary">—</div>'}</div></div>`; }).join("")}</div>`, { size: "modal-lg" });
}
