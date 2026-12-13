import { state, reopenPlan, approvePlan, approvePlanSelection, deletePlan, errText } from "./dash-data.js";
import { $, $$, modal, toast, confirmBox, dataTable, skeleton } from "./dash-ui.js";
import { esc, weekStartOf, addDays, fmtShortDate, planDayKey, toDate, fmtTime, haversine } from "./shared-utils.js";
import { ff } from "./shared-ff.js";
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
const stHtml = (p) => p?.partiallyApproved && p.status !== "approved"
  ? '<span class="badge-soft b-gold">Partially approved</span>'
  : (STATUS[p?.status] || STATUS.draft);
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
    // المسمى الوظيفي والمدير من سجل Field Force بنفس الكود (أو الاسم)
    const empOf = (r) => (ff.employees || []).find(e => String(e.code || "").toUpperCase() === String(r.code || "").toUpperCase())
      || (ff.employees || []).find(e => String(e.name || "").trim().toLowerCase() === String(r.name || "").trim().toLowerCase()) || null;
    dataTable($("#p-tbl", host), [
      { t: "Employee", render: x => `<b>${esc(x.r.name)}</b><div class="small text-secondary">${esc(x.r.code || "")}</div>`, val: x => x.r.name },
      { t: "Job title", render: x => { const e = empOf(x.r); return e && e.title ? `<span class="ff-tag">${esc(e.title)}</span>` : "—"; }, val: x => (empOf(x.r)?.title || "") },
      { t: "Manager", render: x => esc(empOf(x.r)?.manager || "—"), val: x => (empOf(x.r)?.manager || "") },
      { t: "Status", render: x => !x.p ? '<span class="badge-soft b-danger">Not submitted</span>' : stHtml(x.p), val: stKey },
      { t: "Visits count", render: x => count(x.p), val: x => count(x.p) },
      { t: "Submitted at", render: x => x.p?.submittedAt ? fmtTime(x.p.submittedAt) : "—", val: x => toDate(x.p?.submittedAt)?.getTime() || 0 },
      { t: "", cls: "plan-actions", render: x => { if (!x.p) return ""; const id = x.p.id;
        let b = `<button class="btn btn-soft btn-sm" data-v="${id}" title="View the plan">View</button>`;
        if (x.p.status === "submitted") b += `<button class="btn btn-gold btn-sm" data-a="${id}" title="Approve the plan"><i class="bi bi-check2"></i></button><button class="btn btn-soft btn-sm" data-o="${id}" title="Return for editing"><i class="bi bi-arrow-counterclockwise"></i></button>`;
        if (x.p.status === "approved") b += `<button class="btn btn-soft btn-sm text-warning-emphasis" data-o="${id}" title="Reopen for editing"><i class="bi bi-arrow-counterclockwise"></i></button>`;
        if (state.me?.role !== "supervisor") b += `<button class="btn btn-soft btn-sm text-danger" data-d="${id}" data-n="${esc(x.r.name)}"><i class="bi bi-trash"></i></button>`;
        // الأزرار في صف واحد أفقي جوه الخلية، ولو المساحة ضاقت بتلف في سطر تاني جوه الجدول نفسه
        return `<div class="rq-act plan-actions-row">${b}</div>`; } }
    ], rows, { pageSize: 50 });
    $("#p-tbl", host).addEventListener("click", async e => {
      const v = e.target.closest("[data-v]"), a = e.target.closest("[data-a]"), o = e.target.closest("[data-o]"), d = e.target.closest("[data-d]");
      if (v) show(state.plans.get(v.dataset.v), () => this.render(host));
      if (a) { const p = state.plans.get(a.dataset.a); if (await confirmBox(`Approve plan ${esc(p.repName)}? They get an instant notification that the plan is approved.`, "Approve")) { try { await approvePlan(p.id); toast("Plan approved and rep notified", "ok"); } catch (x) { toast(errText(x), "err"); } } }
      if (o) { const p = state.plans.get(o.dataset.o); if (!p || !["submitted", "approved"].includes(p.status)) return;
        const action = p.status === "submitted" ? "Return" : "Reopen";
        if (await confirmBox(`${action} plan ${esc(p.repName)} for editing? It goes back to draft at the rep and they get a notification.`, action)) { try { await reopenPlan(p.id); toast("The plan is open for editing at the rep", "ok"); } catch (x) { toast(errText(x), "err"); } } }
      if (d) { if (await confirmBox(`Delete plan ${esc(d.dataset.n)} for good? This cannot be undone.`, "Delete", true)) { try { await deletePlan(d.dataset.d); toast("Plan deleted", "ok"); } catch (x) { toast(errText(x), "err"); } } }
    });
  }
};
function show(p, refresh) {
  const done = doneKeySet(state.visits), t = today();
  const timeOf = (v) => { const d = toDate(v); return d ? fmtTime(d) : "—"; };
  const opened = p.openedAt ? timeOf(p.openedAt) : "—";
  const closed = p.closedAt ? timeOf(p.closedAt) : p.submittedAt ? timeOf(p.submittedAt) : "—";
  const approvedDays = new Set(p.approvedDays || []);
  const approvedVisits = new Set(p.approvedVisitIds || []);
  const isVisitApproved = (wd, x) => approvedDays.has(wd) || approvedVisits.has(`${wd}|${x.doctorId}`);
  const canApprove = p.status === "submitted" || p.status === "approved";
  const shiftBox = (dk, shift) => {
    const f = p.shifts?.[dk]?.[shift] || {};
    return `<div class="small"><b>${shift}</b> start <b>${esc(f.startTime || "—")}</b>${f.startPoint ? ` · from ${esc(f.startPoint)}` : ""}</div>`;
  };
  // المسافة بين كل زيارة واللي قبلها، محسوبة من إحداثيات الزيارات المسجّلة فعلًا في نفس اليوم
  const dayVisits = (dk) => (state.visits || []).filter(v => v.repId === p.repId && v.dayKey === dk && Number.isFinite(v.lat) && Number.isFinite(v.lng))
    .sort((a, b) => String(a.deviceTime || "").localeCompare(String(b.deviceTime || "")));
  const totalVisits = Object.values(p.days || {}).reduce((n, a) => n + a.length, 0);
  const body = `<div class="mb-2 d-flex flex-wrap gap-2 align-items-center">${stHtml(p)}
      <span class="badge-soft b-navy">Opened at ${esc(opened)}</span>
      <span class="badge-soft b-navy">Closed / submitted at ${esc(closed)}</span>
      <span class="badge-soft b-gold">${totalVisits} visits</span></div>
    <div class="row g-2">${DAYS.map((d, i) => {
      const dk = planDayKey(p.weekStart, i), L = p.days?.[d.key] || [];
      const actual = dayVisits(dk);
      const distFor = (x) => {
        const idx = actual.findIndex(v => v.doctorId === x.doctorId);
        if (idx <= 0) return "";
        const a = actual[idx - 1], b = actual[idx];
        const m = haversine(a.lat, a.lng, b.lat, b.lng);
        return Number.isFinite(m) ? `${(m / 1000).toFixed(1)} km from the previous visit` : "";
      };
      const dayOpened = p.dayOpened && p.dayOpened[dk] ? timeOf(p.dayOpened[dk]) : opened;
      const dayAll = L.length && L.every(x => isVisitApproved(d.key, x));
      return `<div class="col-md-6 col-xl-4"><div class="daycol" data-day-box="${esc(d.key)}">
        <div class="d-flex align-items-start justify-content-between gap-2">
          <div><b>${d.name}</b> <small class="text-secondary">${esc(fmtShortDate(dk))}</small>
            <div class="small text-secondary">Opened ${esc(dayOpened)} · Closed ${esc(closed)}</div></div>
          <div class="text-end">
            ${L.length && canApprove ? `<label class="plan-pick"><input type="checkbox" data-day="${esc(d.key)}" ${dayAll ? "checked" : ""}><span>Select day</span></label>` : ""}
            ${dayAll ? '<span class="badge-soft b-success d-block mt-1">Approved ✓</span>' : ""}
          </div>
        </div>
        ${shiftBox(dk, "AM")}${shiftBox(dk, "PM")}
        ${L.length ? L.map((x, n) => {
          const isDone = done.has(`${p.repId}|${dk}|${x.doctorId}`);
          const dist = distFor(x);
          const appr = isVisitApproved(d.key, x);
          return `<div class="small mt-1 d-flex gap-2 align-items-start">
            ${canApprove ? `<input type="checkbox" class="plan-visit-ck" data-visit="${esc(d.key)}|${esc(x.doctorId)}" data-day-of="${esc(d.key)}" ${appr ? "checked" : ""} aria-label="Approve this visit">` : ""}
            <div class="flex-grow-1">${n + 1}. ${esc(x.doctorName)}${x.area ? ` · ${esc(x.area)}` : ""}${x.shift ? ` · ${esc(x.shift)}` : ""}
              ${appr ? '<span class="badge-soft b-success">Approved ✓</span>' : ""}
              ${p.status !== "draft" && dk <= t ? (isDone ? '<span class="badge-soft b-success">Done</span>' : dk < t ? '<span class="badge-soft b-danger">Late</span>' : "") : ""}
              ${dist ? `<div class="text-secondary" style="font-size:.72rem">${esc(dist)}</div>` : ""}</div>
          </div>`;
        }).join("") : '<div class="small text-secondary">—</div>'}
      </div></div>`;
    }).join("")}</div>`;
  const footer = canApprove
    ? `<div class="d-flex flex-wrap gap-2 align-items-center w-100">
        <span class="small text-secondary me-auto" id="plan-pick-count">No day or visit selected</span>
        <button class="btn btn-soft btn-sm px-3" data-bs-dismiss="modal">Close</button>
        <button class="btn btn-soft btn-sm px-3" id="plan-return">Return for editing</button>
        <button class="btn btn-soft btn-sm px-3" id="plan-all">Approve all days</button>
        <button class="btn btn-gold btn-sm px-3" id="plan-approve">Approve selected</button>
      </div>`
    : `<button class="btn btn-soft px-3" data-bs-dismiss="modal">Close</button>`;
  modal(`plan ${esc(p.repName)}`, body, {
    size: "modal-lg",
    footer,
    onMount: (w, api) => {
      const cnt = w.querySelector("#plan-pick-count");
      const boxes = () => [...w.querySelectorAll("[data-visit]")];
      const dayBoxes = () => [...w.querySelectorAll("[data-day]")];
      const update = () => {
        if (!cnt) return;
        const nd = dayBoxes().filter(b => b.checked).length;
        const nv = boxes().filter(b => b.checked && !(w.querySelector(`[data-day="${b.dataset.dayOf}"]`)?.checked)).length;
        cnt.textContent = !nd && !nv ? "No day or visit selected" : `${nd ? `${nd} day${nd === 1 ? "" : "s"}` : ""}${nd && nv ? " + " : ""}${nv ? `${nv} visit${nv === 1 ? "" : "s"}` : ""} selected`;
      };
      // اختيار اليوم بيعلّم كل زياراته، والعكس لو اتشال
      dayBoxes().forEach(b => b.onchange = () => {
        w.querySelectorAll(`[data-visit][data-day-of="${b.dataset.day}"]`).forEach(v => { v.checked = b.checked; });
        update();
      });
      boxes().forEach(b => b.onchange = () => {
        const day = w.querySelector(`[data-day="${b.dataset.dayOf}"]`);
        if (day) {
          const all = w.querySelectorAll(`[data-visit][data-day-of="${b.dataset.dayOf}"]`);
          day.checked = [...all].every(x => x.checked);
        }
        update();
      });
      update();
      const act = async (days, visits, label) => {
        if (!days.length && !visits.length) return toast("Pick at least one day or visit first", "err");
        if (!(await confirmBox(`${label}? The rep gets a notification with what was approved.`, label))) return;
        try {
          const res = await approvePlanSelection(p.id, { days, visits });
          api.close();
          toast(res.all ? "Whole plan approved" : `${res.approved} of ${res.total} visits approved`, "ok");
          if (refresh) refresh();
        } catch (e) { toast(e.message || errText(e), "err"); }
      };
      const selDays = () => dayBoxes().filter(b => b.checked).map(b => b.dataset.day);
      const selVisits = () => boxes().filter(b => b.checked && !(w.querySelector(`[data-day="${b.dataset.dayOf}"]`)?.checked)).map(b => b.dataset.visit);
      const a = w.querySelector("#plan-approve");
      if (a) a.onclick = () => act(selDays(), selVisits(), "Approve selected");
      const all = w.querySelector("#plan-all");
      if (all) all.onclick = () => act(DAYS.filter(d => (p.days?.[d.key] || []).length).map(d => d.key), [], "Approve all days");
      const ret = w.querySelector("#plan-return");
      if (ret) ret.onclick = async () => {
        if (!(await confirmBox("Return the plan to the rep for editing? It goes back to draft at the rep and they get a notification.", "Return for editing"))) return;
        try { await reopenPlan(p.id); api.close(); toast("The plan is open for editing at the rep", "ok"); if (refresh) refresh(); }
        catch (e) { toast(e.message || errText(e), "err"); }
      };
    }
  });
}
