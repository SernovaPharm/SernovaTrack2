/* ===== 6.427: كل شاشات المدير جوه التطبيق — نفس صفحات الويب، بحجم الموبايل ===== */
var MGR_SUB = "";
var MGR_RANGE = "week";
var MGR_RANGES = [["today", "Today"], ["week", "This week"], ["month", "This month"]];
var MGR_SCREENS = [
  { k: "customers", l: "Customers", i: "bi-people", s: "Every doctor in your team, his rep and his last visit", p: "customers" },
  { k: "plans", l: "Weekly plans", i: "bi-calendar-week", s: "The week each rep sent, day by day", p: "b-plans" },
  { k: "visits", l: "Visits log", i: "bi-geo-alt", s: "Every visit in the range with its location status", p: "visits" },
  { k: "movement", l: "Movement log", i: "bi-signpost-split", s: "The day in order: time, doctor, place", p: "b-movement" },
  { k: "calendar", l: "Calendar", i: "bi-calendar3", s: "This week: plans and leaves at a glance", p: "calendar" },
  { k: "leaves", l: "Leaves", i: "bi-suitcase", s: "Leave requests and their status", p: "b-leaves" },
  { k: "timeoff", l: "Time off", i: "bi-clock-history", s: "Time off requests", p: "b-timeoff" },
  { k: "expenses", l: "Expenses", i: "bi-receipt", s: "Expense claims from your team", p: "b-expenses" },
  { k: "car", l: "Car expenses", i: "bi-car-front", s: "Car claims with the distance and the amount", p: "b-car" },
  { k: "requests", l: "Customer requests", i: "bi-megaphone", s: "What the reps asked for customers", p: "b-requests" },
  { k: "events", l: "Events", i: "bi-calendar-event", s: "Marketing events for your team", p: "b-events" },
  { k: "phones", l: "Phones (app log)", i: "bi-phone", s: "Each rep's device and last activity", p: "app-log" },
  { k: "products", l: "Products", i: "bi-box-seam", s: "The product list the reps see", p: "ff-products" },
  { k: "team", l: "Team", i: "bi-people-fill", s: "Your reps and today's activity", p: "reps" },
  { k: "approvals", l: "Approvals", i: "bi-check2-square", s: "Requests waiting for your decision", p: "b-approvals" },
  { k: "reports", l: "Reports center", i: "bi-bar-chart", s: "Every report, scoped to your team", p: "reports" }
];
function mgrScreenAllowed(x) {
  try {
    return can(state.perms, "pages", x.p);
  } catch (e) {
    return true;
  }
}
function mgrRangeWin() {
  const t = today();
  if (MGR_RANGE === "today") return [t, t];
  if (MGR_RANGE === "month") return [t.slice(0, 8) + "01", t];
  const ws = weekStartOf(t);
  return [ws, addDays(ws, 6)];
}
function mgrRangeLabel() {
  const f = MGR_RANGES.find((x) => x[0] === MGR_RANGE);
  return f ? f[1] : "";
}
function mgrAllVisits() {
  const m = mgr();
  const a = m.allVisits || [];
  return a.length ? a : m.visits || [];
}
function mgrWinVisits() {
  const [f, t] = mgrRangeWin();
  return mgrAllVisits().filter((v) => {
    const k = S(v.dayKey);
    return !!k && k >= f && k <= t;
  });
}
function mgrReqDay(r) {
  const c = r.createdAt;
  const ck = c && c.seconds ? new Date(c.seconds * 1e3).toISOString().slice(0, 10) : "";
  return S(r.dayKey) || S(r.from) || S(r.date) || S(r.eventDate) || ck;
}
function mgrReqs(kind) {
  const m = mgr();
  return (m.requests || []).filter((r) => S(r.kind) === kind).sort((a, b) => String(mgrReqDay(b)).localeCompare(String(mgrReqDay(a))));
}
function mgrStatusChip(status) {
  const s = String(status || "pending").toLowerCase();
  if (s === "approved") return `<span class="badge-soft" style="background:rgba(30,142,90,.14);color:#1E8E5A">Approved</span>`;
  if (s === "rejected") return `<span class="badge-soft" style="background:rgba(198,47,62,.16);color:#C62F3E">Rejected</span>`;
  return `<span class="badge-soft" style="background:rgba(201,162,75,.2);color:#9a7420">Waiting</span>`;
}
function mgrChips(el) {
  $$("[data-mgrrange]", el).forEach((b) => b.onclick = () => {
    MGR_RANGE = b.dataset.mgrrange;
    renderView();
  });
}
function mgrRangeChips() {
  return `<div class="pcard" style="display:flex;gap:6px;overflow:auto;padding:8px">${MGR_RANGES.map(([k, l]) => `<button class="btn btn-soft btn-sm" data-mgrrange="${esc(k)}" style="${MGR_RANGE === k ? "background:#0B1F3A;color:#fff" : ""}">${esc(l)}</button>`).join("")}</div>`;
}
function mgrSearchBox(id, ph) {
  return `<input id="${id}" class="form-control" type="search" autocomplete="off" placeholder="${esc(ph)}">`;
}
function mgrWireSearch(box, id) {
  const q = $("#" + id, box);
  if (!q) return;
  q.oninput = () => {
    const t2 = String(q.value || "").trim().toLowerCase();
    $$("[data-s]", box).forEach((r) => {
      r.style.display = !t2 || String(r.dataset.s || "").includes(t2) ? "" : "none";
    });
  };
}
function mgrScrCustomers(box) {
  const docs = (mgr().doctors || []).slice().sort((a, b) => String(a.name || "").localeCompare(String(b.name || "")));
  const vs = mgrAllVisits();
  const lastOf = (id) => vs.find((v) => S(v.doctorId) === S(id)) || null;
  const cntOf = (id) => vs.filter((v) => S(v.doctorId) === S(id)).length;
  box.innerHTML = `<div class="pcard">${mgrSearchBox("mgr-q", "Search by name, area or specialty")}
      <div class="small text-secondary mt-2">${docs.length} doctor${docs.length === 1 ? "" : "s"} in your team</div></div>
    ${docs.length ? docs.map((d) => {
    const last = lastOf(d.id);
    return `<button class="witem w-100 text-start" data-doc="${esc(d.id)}" data-s="${esc((S(d.name) + " " + S(d.area) + " " + S(d.specialty) + " " + S(d.code)).toLowerCase())}">
        <div class="d-flex justify-content-between align-items-center"><b>${esc(d.name || "")}</b><span class="badge-soft" style="background:rgba(120,130,150,.16);color:inherit">${cntOf(d.id)} visits</span></div>
        <small class="text-secondary">${esc([d.specialty, d.area, d.code].filter(Boolean).join(" \xB7 "))}</small>
        ${last ? `<small class="text-secondary d-block">Last visit ${esc(fmtDate(last.dayKey))}${last.repName ? " \xB7 " + esc(last.repName) : ""}</small>` : `<small class="text-secondary d-block">Not visited yet</small>`}</button>`;
  }).join("") : `<div class="pcard text-secondary small">No doctors for your team yet.</div>`}`;
  mgrWireSearch(box, "mgr-q");
  $$("[data-doc]", box).forEach((b) => b.onclick = () => {
    const d = docs.find((x) => x.id === b.dataset.doc);
    if (!d) return;
    const mine = vs.filter((v) => S(v.doctorId) === S(d.id));
    openSheet(`<h5 class="fw-bold mb-1">${esc(d.name || "")}</h5>
      <div class="small text-secondary mb-2">${esc([d.specialty, d.area, d.code].filter(Boolean).join(" \xB7 "))}</div>
      <div class="pcard"><div class="d-flex justify-content-between"><span>Visits</span><b>${mine.length}</b></div>
        <div class="d-flex justify-content-between mt-1"><span>Last visit</span><b>${mine[0] ? esc(fmtDate(mine[0].dayKey)) : "\u2014"}</b></div>
        <div class="d-flex justify-content-between mt-1"><span>Rep</span><b>${esc((mine[0] && mine[0].repName) || d.repName || "\u2014")}</b></div>
        ${d.phone ? `<div class="d-flex justify-content-between mt-1"><span>Phone</span><b>${esc(d.phone)}</b></div>` : ""}
        ${d.address ? `<div class="small text-secondary mt-2">${esc(d.address)}</div>` : ""}</div>
      ${mine.length ? `<div class="pcard"><h6>Last visits</h6>${mine.slice(0, 8).map((v) => `<div class="d-flex justify-content-between py-1"><span class="small">${esc(fmtDate(v.dayKey))} \xB7 ${esc(v.repName || "")}</span>${riskBadge(v)}</div>`).join("")}</div>` : ""}`);
  });
}
function mgrScrPlans(box) {
  const m = mgr();
  const plans = (m.plans || []).slice().sort((a, b) => String(b.weekStart || "").localeCompare(String(a.weekStart || "")));
  const [f, t2] = mgrRangeWin();
  const inWin = plans.filter((p) => {
    const ws = S(p.weekStart);
    return MGR_RANGE === "today" ? ws === weekStartOf(today()) : MGR_RANGE === "month" ? ws >= f.slice(0, 8) + "01" : ws === f;
  });
  const list = MGR_RANGE === "today" ? inWin : inWin;
  box.innerHTML = `${mgrRangeChips()}
    <div class="pcard"><div class="d-flex justify-content-between"><b>${list.length} plan${list.length === 1 ? "" : "s"}</b><span class="small text-secondary">${esc(mgrRangeLabel())}</span></div></div>
    ${list.length ? list.map((p) => {
    const items = planItems(p);
    const rep = repById(p.repId);
    return `<button class="witem w-100 text-start" data-plan="${esc(p.id)}" data-s="${esc((S(rep && rep.name) + " " + S(p.repName) + " " + S(p.weekStart)).toLowerCase())}">
        <div class="d-flex justify-content-between align-items-center"><b>${esc((rep && rep.name) || p.repName || "Rep")}</b>${mgrStatusChip(p.status)}</div>
        <small class="text-secondary">Week ${esc(S(p.weekStart))} \xB7 ${items.length} visit${items.length === 1 ? "" : "s"}</small></button>`;
  }).join("") : `<div class="pcard text-secondary small">No plans in this range.</div>`}`;
  mgrChips(box);
  $$("[data-plan]", box).forEach((b) => b.onclick = () => {
    const p = plans.find((x) => x.id === b.dataset.plan);
    if (!p) return;
    const items = planItems(p);
    openSheet(`<h5 class="fw-bold mb-1">${esc((repById(p.repId) || {}).name || p.repName || "Plan")}</h5>
      <div class="small text-secondary mb-2">Week ${esc(S(p.weekStart))} \xB7 ${mgrStatusChip(p.status)}</div>
      ${DAYS.map((d, i) => {
      const dk = planDayKey(p.weekStart, i);
      const day = items.filter((x) => x.dayKey === dk);
      return `<div class="pcard mb-2"><div class="d-flex justify-content-between"><b>${esc(d.name)}</b><span class="small text-secondary">${esc(fmtShortDate(dk))} \xB7 ${day.length}</span></div>
          ${day.length ? day.map((x) => `<div class="small py-1">\xB7 ${esc(x.name || (mgr().doctors.find((z) => z.id === x.doctorId) || {}).name || "Doctor")}${x.area ? ` <span class="text-secondary">\xB7 ${esc(x.area)}</span>` : ""}</div>`).join("") : `<div class="small text-secondary">Nothing planned</div>`}</div>`;
    }).join("")}`);
  });
}
function mgrVisitRow(v) {
  return `<button class="witem w-100 text-start" data-visit="${esc(v.id)}" data-s="${esc((S(v.doctorName) + " " + S(v.repName) + " " + S(v.area) + " " + S(v.dayKey)).toLowerCase())}">
      <div class="d-flex justify-content-between align-items-center"><b>${esc(v.doctorName || "")}</b>${riskBadge(v)}</div>
      <small class="text-secondary">${esc(v.repName || "")} \xB7 ${esc(v.area || "")} \xB7 ${esc(fmtDate(v.dayKey))} ${esc(fmtTime(v.deviceTime))}</small>
      ${S(v.kind) === "late" ? `<small class="text-secondary d-block">Late visit</small>` : ""}
      ${S(v.kind) === "unplanned" ? `<small class="text-secondary d-block">Unplanned visit</small>` : ""}</button>`;
}
function mgrWireVisits(box) {
  $$("[data-visit]", box).forEach((b) => b.onclick = () => openReviewSheet(b.dataset.visit));
}
function mgrScrVisits(box) {
  const reps = mgr().reps || [];
  const all = mgrWinVisits().slice().sort((a, b) => String(b.dayKey || "").localeCompare(String(a.dayKey || "")) || String(b.deviceTime || "").localeCompare(String(a.deviceTime || "")));
  const shown = all.slice(0, 300);
  box.innerHTML = `${mgrRangeChips()}
    <div class="pcard"><div class="d-flex justify-content-between align-items-center mb-2"><b>${all.length} visit${all.length === 1 ? "" : "s"}</b><span class="small text-secondary">${esc(mgrRangeLabel())}</span></div>
      ${mgrSearchBox("mgr-q", "Search doctor, rep or area")}
      <div class="d-flex gap-1 mt-2" style="overflow:auto">${["all"].concat(reps.map((r) => r.id)).map((id) => `<button class="btn btn-soft btn-sm" data-repf="${esc(id)}">${esc(id === "all" ? "All reps" : (reps.find((r) => r.id === id) || {}).name || "Rep")}</button>`).join("")}</div>
    </div>
    <div id="mgr-vlist">${shown.length ? shown.map(mgrVisitRow).join("") : `<div class="pcard text-secondary small">No visits in this range.</div>`}</div>`;
  mgrChips(box);
  mgrWireSearch(box, "mgr-q");
  mgrWireVisits(box);
  $$("[data-repf]", box).forEach((b) => b.onclick = () => {
    const id = b.dataset.repf;
    $$("[data-repf]", box).forEach((x) => x.style.background = "");
    b.style.background = "#0B1F3A";
    b.style.color = "#fff";
    $$("[data-visit]", box).forEach((row) => {
      const v = shown.find((x) => x.id === row.dataset.visit);
      row.style.display = id === "all" || (v && S(v.repId) === id) ? "" : "none";
    });
  });
}
function mgrScrMovement(box) {
  const all = mgrWinVisits().slice().sort((a, b) => String(b.dayKey || "").localeCompare(String(a.dayKey || "")) || String(a.deviceTime || "").localeCompare(String(b.deviceTime || "")));
  box.innerHTML = `${mgrRangeChips()}
    <div class="pcard"><b>${all.length} movement${all.length === 1 ? "" : "s"}</b><div class="small text-secondary">In order of time, with where it was logged.</div></div>
    ${all.length ? all.slice(0, 300).map((v) => `<div class="pcard mb-2"><div class="d-flex justify-content-between"><b>${esc(fmtTime(v.deviceTime))} \xB7 ${esc(v.doctorName || "")}</b>${riskBadge(v)}</div>
      <small class="text-secondary">${esc(fmtDate(v.dayKey))} \xB7 ${esc(v.repName || "")} \xB7 ${esc(v.area || "")}</small>
      ${v.distanceM || v.distance ? `<small class="text-secondary d-block">${Math.round(Number(v.distanceM || v.distance))} m from the clinic</small>` : ""}</div>`).join("") : `<div class="pcard text-secondary small">Nothing in this range.</div>`}`;
  mgrChips(box);
}
function mgrScrCalendar(box) {
  const t2 = today(), ws = weekStartOf(t2);
  const vs = mgrAllVisits();
  const reqs = (mgr().requests || []);
  box.innerHTML = `${DAYS.map((d, i) => {
    const dk = addDays(ws, i);
    const dayVisits = vs.filter((v) => S(v.dayKey) === dk);
    const dayPlans = (mgr().plans || []).filter((p) => S(p.weekStart) === ws).reduce((n, p) => n + planItems(p).filter((x) => x.dayKey === dk).length, 0);
    const dayLeaves = reqs.filter((r) => (S(r.kind) === "leave" || S(r.kind) === "timeoff") && S(r.from) <= dk && (S(r.to) || S(r.from)) >= dk && String(r.status || "pending").toLowerCase() === "approved");
    return `<div class="pcard mb-2"><div class="d-flex justify-content-between align-items-center"><b>${esc(d.name)}</b><span class="small text-secondary">${esc(fmtShortDate(dk))}${dk === t2 ? " \xB7 today" : ""}</span></div>
        <div class="stat" style="margin-top:6px"><div><b>${dayVisits.length}</b><span>visits</span></div><div><b>${dayPlans}</b><span>planned</span></div><div><b>${dayLeaves.length}</b><span>on leave</span></div></div>
        ${dayLeaves.length ? `<div class="small text-secondary mt-1">${dayLeaves.map((r) => esc(S(r.employeeName) || S(r.code) || "Rep")).join(" \xB7 ")}</div>` : ""}</div>`;
  }).join("")}`;
}
function mgrScrReqs(box, kind) {
  const rows = mgrReqs(kind);
  const [f, t2] = mgrRangeWin();
  const inWin = MGR_RANGE === "month" || MGR_RANGE === "week" ? rows.filter((r) => {
    const d = mgrReqDay(r);
    return !d || d >= f && d <= t2;
  }) : rows;
  box.innerHTML = `${mgrRangeChips()}
    <div class="pcard">${mgrSearchBox("mgr-q", "Search by rep or type")}<div class="small text-secondary mt-2">${inWin.length} request${inWin.length === 1 ? "" : "s"} \xB7 ${esc(mgrRangeLabel())}</div></div>
    ${inWin.length ? inWin.slice(0, 300).map((r) => `<button class="witem w-100 text-start" data-req="${esc(r.id)}" data-s="${esc((S(r.employeeName) + " " + S(r.code) + " " + mgrReqTitle(r)).toLowerCase())}">
        <div class="d-flex justify-content-between align-items-center"><b>${esc(S(r.employeeName) || S(r.code) || "Rep")}</b>${mgrStatusChip(r.status)}</div>
        <small class="text-secondary">${esc(mgrReqTitle(r))}</small>
        ${mgrReqDay(r) ? `<small class="text-secondary d-block">${esc(fmtDate(mgrReqDay(r)))}</small>` : ""}</button>`).join("") : `<div class="pcard text-secondary small">Nothing in this range.</div>`}`;
  mgrChips(box);
  mgrWireSearch(box, "mgr-q");
  $$("[data-req]", box).forEach((b) => b.onclick = () => {
    const r = inWin.find((x) => x.id === b.dataset.req);
    if (!r) return;
    const lines = Object.keys(r).filter((k) => !["id", "kind", "createdAt", "status", "decidedAt", "decidedBy", "decidedByName", "rejectReason"].includes(k) && r[k] !== "" && r[k] != null && typeof r[k] !== "object").map((k) => `<div class="d-flex justify-content-between py-1"><span class="small text-secondary">${esc(k)}</span><b class="small">${esc(String(r[k]))}</b></div>`).join("");
    openSheet(`<h5 class="fw-bold mb-1">${esc(S(r.employeeName) || S(r.code) || "Request")}</h5>
      <div class="small text-secondary mb-2">${esc(mgrKindLabel(S(r.kind)))} \xB7 ${esc(mgrReqTitle(r))}</div>
      <div class="mb-2">${mgrStatusChip(r.status)}</div>
      <div class="pcard">${lines || `<div class="small text-secondary">No more details.</div>`}</div>
      ${r.rejectReason ? `<div class="pcard"><b class="small">Reject reason</b><div class="small text-secondary">${esc(r.rejectReason)}</div></div>` : ""}
      ${String(r.status || "pending").toLowerCase() === "pending" && S(r.kind) === "leave" ? `<div class="d-flex gap-2"><button class="btn btn-soft flex-fill" id="req-no">Reject</button><button class="btn btn-gold flex-fill" id="req-ok">Approve</button></div>` : ""}`, (sheet, close) => {
      const ok = $("#req-ok", sheet), no = $("#req-no", sheet);
      if (ok) ok.onclick = async () => {
        close();
        await mgrDecide(r, true);
      };
      if (no) no.onclick = async () => {
        close();
        await mgrDecide(r, false);
      };
    });
  });
}
function mgrScrPhones(box) {
  const reps = mgr().reps || [];
  const vs = mgrAllVisits();
  box.innerHTML = `<div class="pcard">${mgrSearchBox("mgr-q", "Search a rep")}<div class="small text-secondary mt-2">The phone each rep uses and when he was last active.</div></div>
    ${reps.length ? reps.map((r) => {
    const dev = lastDevice(vs, r.id);
    const mine = vs.filter((v) => S(v.repId) === S(r.id));
    const last = mine[0];
    return `<div class="witem w-100" data-s="${esc((S(r.name) + " " + S(r.code)).toLowerCase())}">
        <div class="d-flex justify-content-between align-items-center"><b>${esc(r.name || "")}</b><span class="badge-soft" style="background:rgba(120,130,150,.16);color:inherit">${mine.length} visits</span></div>
        <small class="text-secondary">${esc([r.code, r.area].filter(Boolean).join(" \xB7 "))}</small>
        <div class="dev-line"><span class="dev-cell"><i class="bi bi-phone"></i> ${esc(dev ? deviceText(dev) : "No device recorded")}</span>${dev && dev.changed ? `<span class="badge-soft b-danger dev-changed">Changed</span>` : ""}</div>
        ${last ? `<small class="text-secondary d-block">Last activity ${esc(fmtDate(last.dayKey))} ${esc(fmtTime(last.deviceTime))}</small>` : ""}</div>`;
  }).join("") : `<div class="pcard text-secondary small">No reps in your team.</div>`}`;
  mgrWireSearch(box, "mgr-q");
}
function mgrScrProducts(box) {
  const rows = (mgr().products || []).slice();
  box.innerHTML = `<div class="pcard">${mgrSearchBox("mgr-q", "Search a product")}<div class="small text-secondary mt-2">${rows.length} product${rows.length === 1 ? "" : "s"}</div></div>
    ${rows.length ? rows.map((p) => `<div class="witem w-100" data-s="${esc((S(p.name) + " " + S(p.code) + " " + S(p.company)).toLowerCase())}">
        <div class="d-flex justify-content-between align-items-center"><b>${esc(p.name || "")}</b>${p.price || p.priceEgp ? `<span class="badge-soft" style="background:rgba(120,130,150,.16);color:inherit">EGP ${esc(String(p.price || p.priceEgp))}</span>` : ""}</div>
        <small class="text-secondary">${esc([p.company, p.code, p.category].filter(Boolean).join(" \xB7 "))}</small></div>`).join("") : `<div class="pcard text-secondary small">No products loaded.</div>`}`;
  mgrWireSearch(box, "mgr-q");
}
function mgrPlannedInRange() {
  const [f, t2] = mgrRangeWin();
  const out = [];
  (mgr().plans || []).forEach((p) => {
    planItems(p).forEach((x) => {
      if (x.dayKey >= f && x.dayKey <= t2) out.push(x);
    });
  });
  return out;
}
function mgrRepReport(kind) {
  const vs = mgrWinVisits();
  const reps = mgr().reps || [];
  const planned = mgrPlannedInRange();
  const mism = vs.filter((v) => S(v.locationStatus) === "mismatch");
  const late = vs.filter((v) => S(v.kind) === "late");
  const uniq = (arr, key) => {
    const s = /* @__PURE__ */ new Set();
    arr.forEach((x) => s.add(S(x[key])));
    return s;
  };
  const stat3 = (a, b, c, la, lb, lc) => `<div class="stat"><div><b>${a}</b><span>${la}</span></div><div><b>${b}</b><span>${lb}</span></div><div><b>${c}</b><span>${lc}</span></div></div>`;
  if (kind === "daily") {
    const d = today();
    const dayVs = mgrAllVisits().filter((v) => S(v.dayKey) === d);
    const dayPlanned = (mgr().plans || []).reduce((n, p) => n + planItems(p).filter((x) => x.dayKey === d).length, 0);
    return `<div class="pcard"><h6>Daily report \xB7 ${esc(fmtDate(d))}</h6>${stat3(dayVs.length, new Set(dayVs.map((v) => S(v.repId))).size, dayPlanned, "visits", "active reps", "planned")}
      <div class="small text-secondary mt-2">${dayVs.filter((v) => S(v.locationStatus) === "mismatch").length} outside the clinic \xB7 ${dayVs.filter((v) => S(v.kind) === "unplanned").length} unplanned</div></div>
      ${dayVs.length ? dayVs.map(mgrVisitRow).join("") : `<div class="pcard text-secondary small">No visits today.</div>`}`;
  }
  if (kind === "weekly" || kind === "monthly") {
    const [f, t2] = kind === "weekly" ? (() => {
      const ws = weekStartOf(today());
      return [ws, addDays(ws, 6)];
    })() : [today().slice(0, 8) + "01", today()];
    const days = [];
    for (let k = f; k <= t2; k = addDays(k, 1)) days.push(k);
    const rows = days.map((d) => {
      const n = mgrAllVisits().filter((v) => S(v.dayKey) === d).length;
      const p = (mgr().plans || []).reduce((x, pl) => x + planItems(pl).filter((i) => i.dayKey === d).length, 0);
      return `<div class="d-flex justify-content-between py-1"><span class="small">${esc(fmtDate(d))}</span><span class="small">${n} visits \xB7 ${p} planned</span></div>`;
    }).join("");
    const total = mgrAllVisits().filter((v) => S(v.dayKey) >= f && S(v.dayKey) <= t2).length;
    return `<div class="pcard"><h6>${kind === "weekly" ? "Weekly" : "Monthly"} report</h6>${stat3(total, new Set(mgrAllVisits().filter((v) => S(v.dayKey) >= f && S(v.dayKey) <= t2).map((v) => S(v.repId))).size, days.length, "visits", "active reps", "days")}</div>
      <div class="pcard"><h6>Day by day</h6>${rows}</div>`;
  }
  if (kind === "rep") {
    return `<div class="pcard"><h6>Rep performance</h6><div class="small text-secondary">${esc(mgrRangeLabel())}</div></div>
      ${reps.length ? reps.map((r) => {
      const mine = vs.filter((v) => S(v.repId) === S(r.id));
      const days2 = new Set(mine.map((v) => S(v.dayKey))).size;
      const pl = planned.filter((x) => S(x.doctorId) && mine.some((v) => S(v.doctorId) === S(x.doctorId)));
      const cov = pl.length ? Math.round(mine.filter((v) => pl.some((x) => S(x.doctorId) === S(v.doctorId))).length / pl.length * 100) : 0;
      return `<div class="pcard mb-2"><div class="d-flex justify-content-between"><b>${esc(r.name || "")}</b><span class="small">${mine.length} visits</span></div>
          <small class="text-secondary">${days2} active day${days2 === 1 ? "" : "s"} \xB7 ${pl.length} planned \xB7 ${cov}% coverage</small></div>`;
    }).join("") : `<div class="pcard text-secondary small">No reps.</div>`}`;
  }
  if (kind === "area") {
    const map2 = /* @__PURE__ */ new Map();
    vs.forEach((v) => {
      const a = S(v.area) || "No area";
      const cur = map2.get(a) || { n: 0, reps: /* @__PURE__ */ new Set(), docs: /* @__PURE__ */ new Set() };
      cur.n++;
      cur.reps.add(S(v.repId));
      cur.docs.add(S(v.doctorId));
      map2.set(a, cur);
    });
    const rows = [...map2.entries()].sort((a, b) => b[1].n - a[1].n);
    return `<div class="pcard"><h6>Area performance</h6><div class="small text-secondary">${esc(mgrRangeLabel())} \xB7 ${rows.length} area${rows.length === 1 ? "" : "s"}</div></div>
      ${rows.length ? rows.map(([a, x]) => `<div class="pcard mb-2"><div class="d-flex justify-content-between"><b>${esc(a)}</b><span class="small">${x.n} visits</span></div>
        <small class="text-secondary">${x.reps.size} rep${x.reps.size === 1 ? "" : "s"} \xB7 ${x.docs.size} doctor${x.docs.size === 1 ? "" : "s"}</small></div>`).join("") : `<div class="pcard text-secondary small">No visits in this range.</div>`}`;
  }
  if (kind === "mismatch") {
    return `<div class="pcard"><h6>Mismatched visits</h6><div class="small text-secondary">${mism.length} visit${mism.length === 1 ? "" : "s"} logged away from the clinic \xB7 ${esc(mgrRangeLabel())}</div></div>
      ${mism.length ? mism.map(mgrVisitRow).join("") : `<div class="pcard text-secondary small">Every visit was at the clinic.</div>`}`;
  }
  if (kind === "late") {
    return `<div class="pcard"><h6>Late visits</h6><div class="small text-secondary">${late.length} late visit${late.length === 1 ? "" : "s"} \xB7 ${esc(mgrRangeLabel())}</div></div>
      ${late.length ? late.map(mgrVisitRow).join("") : `<div class="pcard text-secondary small">No late visits.</div>`}`;
  }
  if (kind === "doctors") {
    const map2 = /* @__PURE__ */ new Map();
    vs.forEach((v) => {
      const k = S(v.doctorId) || S(v.doctorName);
      const cur = map2.get(k) || { name: S(v.doctorName), n: 0, last: "" };
      cur.n++;
      if (S(v.dayKey) > cur.last) cur.last = S(v.dayKey);
      map2.set(k, cur);
    });
    const rows = [...map2.values()].sort((a, b) => b.n - a.n);
    return `<div class="pcard"><h6>Doctors who were visited</h6><div class="small text-secondary">${rows.length} doctor${rows.length === 1 ? "" : "s"} \xB7 ${esc(mgrRangeLabel())}</div></div>
      ${rows.length ? rows.map((x) => `<div class="pcard mb-2"><div class="d-flex justify-content-between"><b>${esc(x.name)}</b><span class="small">${x.n} visit${x.n === 1 ? "" : "s"}</span></div><small class="text-secondary">Last ${esc(fmtDate(x.last))}</small></div>`).join("") : `<div class="pcard text-secondary small">No visits in this range.</div>`}`;
  }
  if (kind === "plan") {
    const done = new Set(vs.map((v) => S(v.doctorId) + "|" + S(v.dayKey)));
    const rows = planned.map((x) => ({ ...x, done: done.has(S(x.doctorId) + "|" + S(x.dayKey)) }));
    const okN = rows.filter((r) => r.done).length;
    return `<div class="pcard"><h6>Planned vs done</h6>${stat3(rows.length, okN, rows.length - okN, "planned", "done", "not done")}
      <div class="small text-secondary mt-2">${rows.length ? Math.round(okN / rows.length * 100) : 0}% of the plan was covered \xB7 ${esc(mgrRangeLabel())}</div></div>
      ${rows.length ? rows.slice(0, 200).map((r) => `<div class="pcard mb-2"><div class="d-flex justify-content-between"><b>${esc(r.name || (mgr().doctors.find((d) => d.id === r.doctorId) || {}).name || "Doctor")}</b><span class="badge-soft" style="${r.done ? "background:rgba(30,142,90,.14);color:#1E8E5A" : "background:rgba(198,47,62,.16);color:#C62F3E"}">${r.done ? "Done" : "Not done"}</span></div>
        <small class="text-secondary">${esc(fmtDate(r.dayKey))}</small></div>`).join("") : `<div class="pcard text-secondary small">No plans in this range.</div>`}`;
  }
  return `<div class="pcard text-secondary small">Report not available.</div>`;
}
var MGR_REPORTS = [["daily", "Daily report"], ["weekly", "Weekly report"], ["monthly", "Monthly report"], ["rep", "Rep performance"], ["area", "Area performance"], ["mismatch", "Mismatched visits"], ["late", "Late visits"], ["doctors", "Doctors who were visited"], ["plan", "Planned vs done"]];
function mgrViewReportsFull(el) {
  const vs = mgrWinVisits();
  const reps = mgr().reps || [];
  const planned = mgrPlannedInRange();
  el.innerHTML = `${mgrRangeChips()}
    <div class="pcard"><div class="d-flex justify-content-between align-items-center mb-2"><div><div class="fw-bold">Reports</div><small class="text-secondary">Your team only \xB7 ${esc(mgrRangeLabel())}</small></div><span class="badge-soft" style="background:rgba(120,130,150,.16);color:inherit">${reps.length} reps</span></div>
      <div class="stat"><div><b>${vs.length}</b><span>visits</span></div><div><b>${planned.length}</b><span>planned</span></div><div><b>${planned.length ? Math.round(vs.length / planned.length * 100) : 0}%</b><span>coverage</span></div></div>
    </div>
    <div class="pcard"><h6>Reports</h6>
      ${MGR_REPORTS.filter(([k]) => can(state.perms, "reports", k)).map(([k, l]) => `<button class="witem w-100 text-start" data-mgrreport="${esc(k)}"><div class="d-flex justify-content-between align-items-center"><b>${esc(l)}</b><i class="bi bi-chevron-left small text-secondary"></i></div><small class="text-secondary">${esc(mgrRangeLabel())} \xB7 your team</small></button>`).join("")}
    </div>`;
  mgrChips(el);
  $$("[data-mgrreport]", el).forEach((b) => b.onclick = () => {
    const k = b.dataset.mgrreport;
    openSheet(`<h5 class="fw-bold mb-2">${esc((MGR_REPORTS.find((x) => x[0] === k) || [])[1] || "Report")}</h5><div id="mgr-rep-body">${mgrRepReport(k)}</div>`, (sheet) => {
      const body = $("#mgr-rep-body", sheet);
      if (body) {
        $$("[data-visit]", body).forEach((x) => x.onclick = () => {
          openReviewSheet(x.dataset.visit);
        });
      }
    });
  });
}
function mgrSubView(el) {
  const meta = MGR_SCREENS.find((x) => x.k === MGR_SUB) || null;
  el.innerHTML = `<div class="d-flex align-items-center gap-2 mb-2"><button class="btn btn-soft btn-sm" id="mgr-back" aria-label="Back"><i class="bi bi-arrow-right"></i></button>
      <div><b style="font-size:15px">${esc(meta ? meta.l : "")}</b><div class="small text-secondary">${esc(meta ? meta.s : "")}</div></div></div>
    <div id="mgr-body"></div>`;
  const back = $("#mgr-back", el);
  if (back) back.onclick = () => {
    MGR_SUB = "";
    renderView();
  };
  const box = $("#mgr-body", el);
  if (!box) return;
  const m = mgr();
  if (!m.ready && !m.error) {
    box.innerHTML = `<div class="pcard"><div class="spinner-border spinner-border-sm text-warning"></div> Loading your team\u2026</div>`;
    if (!MGR_SUB_LOADING) {
      MGR_SUB_LOADING = true;
      startManager().then(() => {
        MGR_SUB_LOADING = false;
      });
    }
    return;
  }
  if (m.error) {
    box.innerHTML = `<div class="pcard"><h6 class="text-danger">Could not load the data</h6><div class="small text-secondary">${esc(m.error)}</div><button class="btn btn-soft btn-sm mt-2" id="mgr-retry">Try again</button></div>`;
    const b = $("#mgr-retry", box);
    if (b) b.onclick = () => startManager();
    return;
  }
  const k = MGR_SUB;
  if (k === "customers") mgrScrCustomers(box);
  else if (k === "plans") mgrScrPlans(box);
  else if (k === "visits") mgrScrVisits(box);
  else if (k === "movement") mgrScrMovement(box);
  else if (k === "calendar") mgrScrCalendar(box);
  else if (k === "leaves") mgrScrReqs(box, "leave");
  else if (k === "timeoff") mgrScrReqs(box, "timeoff");
  else if (k === "expenses") mgrScrReqs(box, "expense");
  else if (k === "car") mgrScrReqs(box, "carexpense");
  else if (k === "requests") mgrScrReqs(box, "crequest");
  else if (k === "events") mgrScrReqs(box, "event");
  else if (k === "phones") mgrScrPhones(box);
  else if (k === "products") mgrScrProducts(box);
  else if (k === "team") mgrViewTeam(box);
  else if (k === "approvals") mgrViewApprovals(box);
  else if (k === "reports") mgrViewReportsFull(box);
  else box.innerHTML = `<div class="pcard text-secondary small">This screen is not available for your account.</div>`;
}
var MGR_SUB_LOADING = false;
function mgrViewMore(el) {
  const me = state.me || {};
  const avail = MGR_SCREENS.filter(mgrScreenAllowed);
  el.innerHTML = `<div class="pcard"><h6>Every screen</h6>
      <div class="small text-secondary mb-2">All the screens your permissions give you, sized for the phone.</div>
      ${avail.map((x) => `<button class="witem w-100 text-start" data-mgrgo="${esc(x.k)}">
        <div class="d-flex justify-content-between align-items-center"><b><i class="bi ${esc(x.i)} ms-1"></i> ${esc(x.l)}</b><i class="bi bi-chevron-left small text-secondary"></i></div>
        <small class="text-secondary">${esc(x.s)}</small></button>`).join("")}</div>
    <div class="pcard"><h6>Account</h6>
      <div class="d-flex justify-content-between"><span>Name</span><b>${esc(me.name || "")}</b></div>
      <div class="d-flex justify-content-between mt-1"><span>Role</span><b>${isFull() ? "General manager" : "Team manager"}</b></div>
      <div class="d-flex justify-content-between mt-1"><span>Code</span><b>${esc(state.rep?.code || "")}</b></div></div>
    <div class="pcard"><button class="btn btn-soft w-100 mb-2" id="m-pw"><i class="bi bi-key ms-1"></i> Change password</button>
      <button class="btn btn-soft w-100 text-danger" id="m-out"><i class="bi bi-box-arrow-right ms-1"></i> Sign out</button></div>
    <div class="pcard small text-secondary">Every time you sign in to the app it is recorded with the time and the device, and the general manager can see it.</div>`;
  $$("[data-mgrgo]", el).forEach((b) => b.onclick = () => {
    MGR_SUB = b.dataset.mgrgo;
    window.scrollTo(0, 0);
    renderView();
  });
  $("#m-pw", el).onclick = () => openPasswordSheet();
  $("#m-out", el).onclick = () => logout();
}
