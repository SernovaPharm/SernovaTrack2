// باقي أقسام النظام: Visits (log + movement)، Expenses (expenses + car)، Marketing (customer request + events).
// التخزين: مجموعة settings الموجودة والمسموحة في القواعد المنشورة، بkind مختلف لكل نوع — مفيش مجموعات جديدة.
import { db } from "./shared-firebase-config.js";
import { collection, doc, getDocs, query, where, setDoc, updateDoc, deleteDoc, serverTimestamp } from "./shared-fb.js";
import { state, visitsRange } from "./dash-data.js";
import { ff, onFF, ffReady } from "./shared-ff.js";
import { ensureLeaflet } from "./shared-libs.js";
import { $, $$, toast, modal, confirmBox, skeleton, empty, dataTable } from "./dash-ui.js";
import { esc, fmtShortDate, fmtTime, haversine, weekStartOf, addDays, mapsLink } from "./shared-utils.js";

const COL = "settings";
const S = (v) => (v == null ? "" : String(v));
const nc = (v) => S(v).trim().toUpperCase();
const num = (v) => { const n = Number(String(v).replace(/,/g, "")); return isFinite(n) ? n : 0; };
const money = (n) => (n || n === 0 ? `${num(n).toLocaleString("en-US", { minimumFractionDigits: 0, maximumFractionDigits: 2 })} EGP` : "—");
const MAX_FILES = 3;
const MAX_FILE = 350 * 1024;
const dayKeyOf = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const todayKey = () => dayKeyOf(new Date());
const fmtDay = (k) => { if (!/^\d{4}-\d{2}-\d{2}$/.test(S(k))) return "—"; return new Date(k + "T00:00:00").toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" }); };
const stamp = (v) => { const t = v && v.toDate ? v.toDate() : new Date(v || 0); return t.getTime() || 0; };
const KIND_EN = { planned: "Planned", late: "Late", unplanned: "Unplanned" };
const LOC_EN = { mismatch: ["Outside", "b-danger"], reference: ["Reference point", "b-gold"], pending: ["Waiting to sync", "b-secondary"], missing: ["No location", "b-secondary"] };

/* ================= تخزين موحّد على settings ================= */
async function loadKind(kind) {
  const s = await getDocs(query(collection(db, COL), where("kind", "==", kind)));
  return s.docs.map((d) => ({ id: d.id, ...d.data() })).sort((a, b) => stamp(b.createdAt) - stamp(a.createdAt));
}
const saveReq = async (rec) => setDoc(doc(collection(db, COL)), { ...rec, status: rec.status || "pending", createdAt: serverTimestamp(), createdBy: state.uid || "" });
async function decide(row, status) {
  const ok = await confirmBox(`${status === "approved" ? "Approve" : "Reject"} this ${row.kind === "carexpense" ? "car expense" : "expense"} for ${row.employeeName}?`, status === "approved" ? "Approve" : "Reject", status !== "approved");
  if (!ok) return false;
  await updateDoc(doc(db, COL, row.id), { status, decidedAt: serverTimestamp(), decidedBy: state.uid || "" });
  toast(status === "approved" ? "Approved" : "Rejected", status === "approved" ? "ok" : "err");
  return true;
}
const statusBadge = (r) => {
  const s = r.status === "approved" ? ["Approved", "b-success"] : r.status === "rejected" ? ["Rejected", "b-danger"] : ["Pending", "b-gold"];
  return `<span class="badge-soft ${s[1]}">${s[0]}</span>`;
};

/* ================= ملفات ================= */
const filesHtml = (label = "Attachments") => `<label class="form-label small">${label}</label>
  <input class="form-control" type="file" id="rq-files" multiple accept="image/*,.pdf,.doc,.docx,.xls,.xlsx">
  <div class="ff-hint">Up to ${MAX_FILES} files, ${Math.round(MAX_FILE / 1024)} KB each.</div>`;
function readFiles(input) {
  return new Promise((resolve) => {
    const files = [...(input?.files || [])].slice(0, MAX_FILES);
    const out = [];
    let i = 0;
    const next = () => {
      if (i >= files.length) return resolve(out);
      const f = files[i++];
      if (f.size > MAX_FILE) { out.push({ name: f.name, size: f.size, error: "too big" }); return next(); }
      const rd = new FileReader();
      rd.onload = () => { out.push({ name: f.name, type: f.type, size: f.size, data: String(rd.result) }); next(); };
      rd.onerror = () => { out.push({ name: f.name, size: f.size, error: "unreadable" }); next(); };
      rd.readAsDataURL(f);
    };
    next();
  });
}
function attsBtn(r) {
  const n = Array.isArray(r.attachments) ? r.attachments.length : 0;
  return n ? `<button class="btn btn-soft btn-sm" data-att="${esc(r.id)}" title="Attachments"><i class="bi bi-paperclip"></i> ${n}</button>` : "";
}
function attsModal(rows, id) {
  const row = rows.find((r) => r.id === id); const list = Array.isArray(row?.attachments) ? row.attachments : [];
  modal("Attachments", `<div class="rq-atts">${list.map((f) => `<a class="rq-att" href="${esc(f.data || "#")}" download="${esc(f.name)}" target="_blank" rel="noopener"><i class="bi bi-paperclip"></i><span>${esc(f.name)}</span><small>${Math.round((f.size || 0) / 1024)} KB</small></a>`).join("")}</div>`,
    { footer: `<button class="btn btn-soft px-3" data-bs-dismiss="modal">Close</button>` });
}

/* ================= قوائم مشتركة ================= */
const empSelect = (id = "rq-emp", sel = "") => `<select class="form-select" id="${id}"><option value="">Pick an employee…</option>${(ff.employees || []).map((e) => `<option value="${esc(e.id)}" ${e.id === sel ? "selected" : ""}>${esc(e.name)} — ${esc(e.code || "")}</option>`).join("")}</select>`;
const empOf = (id) => (ff.employees || []).find((e) => e.id === id) || null;
const empBlock = (sel = "") => `<div class="form-sec">Employee</div><div class="row g-2 mb-2"><div class="col-12">${empSelect("rq-emp", sel)}</div></div>`;

/* ======================================================================
   1) Visits Log
   ====================================================================== */
export const visitsLogPage = (() => {
  let host = null, rows = [], from = weekStartOf(), to = addDays(weekStartOf(), 6), rep = "", q = "", loaded = false;
  async function load() {
    loaded = false; draw();
    try { rows = await visitsRange(from, to); } catch (e) { rows = []; }
    loaded = true; draw();
  }
  function draw() {
    if (!host) return;
    const list = rows.filter((v) => (!rep || v.repId === rep || nc(v.repName) === nc(rep)) && (!q || `${v.repName} ${v.doctorName} ${v.area}`.toLowerCase().includes(q)));
    host.innerHTML = `
      <div class="card-x">
        <div class="d-flex align-items-center justify-content-between flex-wrap gap-2 mb-3">
          <div class="d-flex align-items-end gap-2 flex-wrap">
            <div><label class="hint d-block">From</label><input class="form-control form-control-sm" type="date" id="v-from" value="${esc(from)}"></div>
            <div><label class="hint d-block">To</label><input class="form-control form-control-sm" type="date" id="v-to" value="${esc(to)}"></div>
            <div><label class="hint d-block">Employee</label><select class="form-select form-select-sm" id="v-rep" style="min-width:190px"><option value="">All employees</option>${(ff.employees || []).map((e) => `<option value="${esc(e.id)}" ${e.id === rep ? "selected" : ""}>${esc(e.name)}</option>`).join("")}</select></div>
          </div>
          <div class="d-flex gap-2 align-items-center">
            <input class="form-control form-control-sm" id="v-q" placeholder="Search doctor or area" style="max-width:220px" value="${esc(q)}">
            <button class="btn btn-soft btn-sm" id="v-print"><i class="bi bi-printer"></i> Print</button>
          </div>
        </div>
        <div id="v-tbl"></div>
      </div>`;
    $("#v-from", host).onchange = (e) => { from = e.target.value; load(); };
    $("#v-to", host).onchange = (e) => { to = e.target.value; load(); };
    $("#v-rep", host).onchange = (e) => { rep = e.target.value; draw(); };
    $("#v-q", host).oninput = (e) => { q = e.target.value.trim().toLowerCase(); draw(); };
    $("#v-print", host).onclick = () => window.print();
    if (!loaded) { $("#v-tbl", host).innerHTML = skeleton(2); return; }
    if (!list.length) { $("#v-tbl", host).innerHTML = empty("bi-clipboard2-check", "No visits in this range."); return; }
    dataTable($("#v-tbl", host), [
      { t: "Employee", render: (v) => `<b>${esc(v.repName || "—")}</b>`, val: (v) => S(v.repName) },
      { t: "Doctor", render: (v) => esc(v.doctorName || "—"), val: (v) => S(v.doctorName) },
      { t: "Area", render: (v) => esc(v.area || "—"), val: (v) => S(v.area) },
      { t: "Date", render: (v) => esc(fmtDay(v.dayKey)), val: (v) => S(v.dayKey) },
      { t: "Start", render: (v) => esc(fmtTime(v.deviceTime || v.serverTime)), val: (v) => S(v.deviceTime) },
      { t: "End", render: (v) => (v.endTime ? esc(fmtTime(v.endTime)) : "—"), val: (v) => S(v.endTime) },
      { t: "Status", render: (v) => `<span class="badge-soft ${v.kind === "unplanned" ? "b-gold" : v.kind === "late" ? "b-danger" : "b-secondary"}">${KIND_EN[v.kind] || "—"}</span>`, val: (v) => S(v.kind) },
      { t: "Location", cls: "text-end", render: (v) => {
        const lc = LOC_EN[v.locationStatus];
        const pin = (v.lat || v.lng) ? `<a class="btn btn-soft btn-sm" href="${esc(mapsLink(v.lat, v.lng))}" target="_blank" rel="noopener" title="Open the pin"><i class="bi bi-geo-alt"></i></a>` : "";
        return `<div class="rq-act">${lc ? `<span class="badge-soft ${lc[1]}">${lc[0]}</span>` : ""}${pin}<button class="btn btn-soft btn-sm rq-rej" data-delv="${esc(v.id)}" title="Delete visit"><i class="bi bi-trash"></i></button></div>`;
      } },
    ], list, { pageSize: 50 });
    $$("[data-delv]", host).forEach((b) => {
      b.onclick = async () => {
        const v = list.find((x) => x.id === b.dataset.delv);
        if (!(await confirmBox(`Delete the visit to ${v.doctorName || "this doctor"} on ${fmtDay(v.dayKey)}? This cannot be undone.`, "Delete", true))) return;
        try { await deleteDoc(doc(db, "visits", v.id)); toast("Visit deleted", "ok"); rows = rows.filter((x) => x.id !== v.id); draw(); }
        catch (e) { toast(e.message || String(e), "err"); }
      };
    });
  }
  return {
    title: "Visits Log",
    render(h) { host = h; load(); },
  };
})();

/* ======================================================================
   2) Movement Log — خط السير من بيانات الزيارات (مفيش تخزين جديد)
   ====================================================================== */
export const movementPage = (() => {
  let host = null, map = null, rows = [], rep = "", day = todayKey(), loaded = false;
  const COLORS = ["#C9962B", "#3CC58C", "#7EA6FF", "#F2707B", "#B98AFF", "#E8D5A3"];
  async function load() {
    loaded = false; draw();
    try { rows = await visitsRange(day, day); } catch (e) { rows = []; }
    loaded = true; draw();
  }
  // كل مندوب له خط سيره الخاص — بنجمّع النقاط بالمندوب
  const groups = () => {
    const m = new Map();
    rows.filter((v) => v.lat && v.lng && (!rep || v.repId === rep)).forEach((v) => {
      const k = S(v.repId) || S(v.repName);
      if (!m.has(k)) m.set(k, { name: S(v.repName) || "—", pts: [] });
      m.get(k).pts.push(v);
    });
    return [...m.values()].map((g) => ({ ...g, pts: g.pts.sort((a, b) => S(a.deviceTime).localeCompare(S(b.deviceTime))) }));
  };
  const dist = (pts) => (pts.length > 1 ? pts.reduce((n, v, i) => (i ? n + haversine(pts[i - 1].lat, pts[i - 1].lng, v.lat, v.lng) / 1000 : 0), 0) : 0);

  function draw() {
    if (!host) return;
    const gs = loaded ? groups() : [];
    const all = gs.flatMap((g) => g.pts).sort((a, b) => S(a.deviceTime).localeCompare(S(b.deviceTime)));
    host.innerHTML = `
      <div class="card-x">
        <div class="d-flex align-items-center justify-content-between flex-wrap gap-2 mb-3">
          <div class="d-flex align-items-end gap-2 flex-wrap">
            <div><label class="hint d-block">Date</label><input class="form-control form-control-sm" type="date" id="m-day" value="${esc(day)}"></div>
            <div><label class="hint d-block">Employee</label><select class="form-select form-select-sm" id="m-rep" style="min-width:190px"><option value="">All employees</option>${(ff.employees || []).map((e) => `<option value="${esc(e.id)}" ${e.id === rep ? "selected" : ""}>${esc(e.name)}</option>`).join("")}</select></div>
          </div>
          <div class="stat-line"><span>Points <b>${all.length}</b></span><span>First <b>${all.length ? esc(fmtTime(all[0].deviceTime)) : "—"}</b></span><span>Last <b>${all.length ? esc(fmtTime(all[all.length - 1].deviceTime)) : "—"}</b></span><span>Distance <b>${gs.length ? gs.reduce((n, g) => n + dist(g.pts), 0).toFixed(1) + " km" : "—"}</b></span></div>
        </div>
        <div class="row g-3">
          <div class="col-12 col-lg-7"><div id="m-map" style="height:58vh;border-radius:6px;border:1px solid var(--line);z-index:1"></div></div>
          <div class="col-12 col-lg-5"><div class="mv-list">${!loaded ? skeleton(2) : (!gs.length ? empty("bi-signpost-split", "No points for this day.") : gs.map((g, gi) => `
            <div class="mv-rep"><span class="mv-dot" style="background:${COLORS[gi % COLORS.length]}"></span><b>${esc(g.name)}</b><small>${g.pts.length} points · ${dist(g.pts).toFixed(1)} km</small></div>
            ${g.pts.map((v, i) => {
              const prev = i ? g.pts[i - 1] : null;
              const leg = prev ? Math.round((new Date(v.deviceTime) - new Date(prev.deviceTime)) / 60000) : null;
              return `<div class="mv-item"><span class="mv-n" style="background:${COLORS[gi % COLORS.length]}">${i + 1}</span><div class="mv-t"><b>${esc(fmtTime(v.deviceTime))}</b><small>${esc(v.doctorName || "—")} · ${esc(v.area || "—")}</small></div><span class="hint">${leg != null ? `+${leg} min` : "start"}</span></div>`;
            }).join("")}`).join(""))}</div></div>
        </div>
      </div>`;
    $("#m-day", host).onchange = (e) => { day = e.target.value; load(); };
    $("#m-rep", host).onchange = (e) => { rep = e.target.value; draw(); };
    if (!loaded || !all.length) return;
    drawMap(gs);
  }

  async function drawMap(gs) {
    try { await ensureLeaflet(); } catch (e) { return; }
    const L = window.L; if (!L) return;
    const el = $("#m-map", host); if (!el) return;
    if (map) { map.remove(); map = null; }
    const all = gs.flatMap((g) => g.pts);
    map = L.map(el, { scrollWheelZoom: false }).setView([all[0].lat, all[0].lng], 12);
    L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", { maxZoom: 19, attribution: "© OpenStreetMap", className: "tl-osm" }).addTo(map);
    const bounds = [];
    gs.forEach((g, gi) => {
      const color = COLORS[gi % COLORS.length];
      const line = L.polyline(g.pts.map((v) => [v.lat, v.lng]), { color, weight: 3, opacity: 0.9, dashArray: "6 6" }).addTo(map);
      g.pts.forEach((v, i) => {
        bounds.push([v.lat, v.lng]);
        L.marker([v.lat, v.lng], { icon: L.divIcon({ className: "", html: `<span class="mv-pin" style="background:${color}">${i + 1}</span>`, iconSize: [26, 26], iconAnchor: [13, 13] }) })
          .addTo(map).bindPopup(`<b>${esc(g.name)}</b><br>${esc(v.doctorName || "")} · ${esc(v.area || "")}<br>${esc(fmtTime(v.deviceTime))}`);
      });
      try { if (g.pts.length > 1) bounds.push(...line.getBounds().toBBoxString ? [] : []); } catch (e) {}
    });
    try { map.fitBounds(bounds, { padding: [26, 26] }); } catch (e) {}
  }

  return {
    title: "Movement Log",
    render(h) { host = h; load(); },
  };
})();

/* ======================================================================
   3+4) Expenses و Car Expenses — نفس الصفحة بإعدادات مختلفة
   ====================================================================== */
function expensesPage(kind, title, addLabel, cols, form, totals) {
  let host = null, rows = [], loaded = false, err = null, q = "";
  const reload = async () => { try { rows = await loadKind(kind); err = null; } catch (e) { err = e; } loaded = true; draw(); };
  function draw() {
    if (!host) return;
    const list = rows.filter((r) => !q || `${r.employeeName} ${r.code} ${r.type}`.toLowerCase().includes(q));
    const total = rows.filter((r) => r.status === "approved").reduce((n, r) => n + num(r.amount), 0);
    const pend = rows.filter((r) => !r.status || r.status === "pending").length;
    host.innerHTML = `
      ${err ? `<div class="alert alert-warning py-2 small">The records did not load. Check the connection and try again.</div>` : ""}
      <div class="row g-3 mb-3">
        <div class="col-6 col-lg-3"><div class="kpi gd"><div class="ic"><i class="bi bi-hourglass-split"></i></div><div><b>${pend}</b><span>Pending approval</span></div></div></div>
        <div class="col-6 col-lg-3"><div class="kpi ok"><div class="ic"><i class="bi bi-check2-circle"></i></div><div><b>${rows.filter((r) => r.status === "approved").length}</b><span>Approved</span></div></div></div>
        <div class="col-6 col-lg-3"><div class="kpi bad"><div class="ic"><i class="bi bi-x-circle"></i></div><div><b>${rows.filter((r) => r.status === "rejected").length}</b><span>Rejected</span></div></div></div>
        <div class="col-6 col-lg-3"><div class="kpi"><div class="ic"><i class="bi bi-cash-coin"></i></div><div><b>${Math.round(total).toLocaleString("en-US")}</b><span>${totals || "Approved total (EGP)"}</span></div></div></div>
      </div>
      <div class="card-x">
        <div class="d-flex align-items-center justify-content-between flex-wrap gap-2 mb-3">
          <h6 class="mb-0">${title}</h6>
          <div class="d-flex gap-2 align-items-center">
            <input class="form-control form-control-sm" id="e-q" placeholder="Search employee or type" style="max-width:220px">
            <button class="btn btn-gold btn-sm" id="e-add"><i class="bi bi-plus-lg"></i> ${addLabel}</button>
          </div>
        </div>
        <div id="e-tbl"></div>
      </div>`;
    const bindRowTools = () => {
      $$("[data-edit]", host).forEach((b) => { b.onclick = () => form(() => reload(), rows.find((r) => r.id === b.dataset.edit)); });
      $$("[data-del]", host).forEach((b) => {
        b.onclick = async () => {
          const r = rows.find((x) => x.id === b.dataset.del);
          if (!(await confirmBox(`Delete this ${kind === "carexpense" ? "car expense" : "expense"} for ${r.employeeName}? This cannot be undone.`, "Delete", true))) return;
          try { await deleteDoc(doc(db, COL, r.id)); toast("Deleted", "ok"); reload(); }
          catch (e) { toast(e.message || String(e), "err"); }
        };
      });
    };
    $("#e-add", host).onclick = () => form(() => { reload(); });
    bindRowTools();
    const s = $("#e-q", host); if (s) s.oninput = () => { q = s.value.trim().toLowerCase(); paint(); };
    const paint = () => {
      if (!loaded) { $("#e-tbl", host).innerHTML = skeleton(2); return; }
      if (!list.length) { $("#e-tbl", host).innerHTML = empty("bi-wallet2", "No records yet. Use Add to create one."); return; }
      dataTable($("#e-tbl", host), cols(rows), list, { pageSize: 50 });
      $$("[data-att]", host).forEach((b) => { b.onclick = () => attsModal(rows, b.dataset.att); });
      $$("[data-ok]", host).forEach((b) => { b.onclick = async () => { if (await decide(rows.find((r) => r.id === b.dataset.ok), "approved")) reload(); }; });
      $$("[data-no]", host).forEach((b) => { b.onclick = async () => { if (await decide(rows.find((r) => r.id === b.dataset.no), "rejected")) reload(); }; });
      bindRowTools();
    };
    paint();
  }
  return { title, render(h) { host = h; if (!loaded) { draw(); reload(); } else draw(); } };
}

const decisionCol = {
  t: "", cls: "text-end", render: (r) => {
    const act = !r.status || r.status === "pending"
      ? `<button class="btn btn-gold btn-sm" data-ok="${esc(r.id)}"><i class="bi bi-check2"></i> Approve</button><button class="btn btn-soft btn-sm rq-rej" data-no="${esc(r.id)}"><i class="bi bi-x"></i> Reject</button>`
      : `<span class="hint">Decided</span>`;
    return `<div class="rq-act">${attsBtn(r)}${act}</div>`;
  },
};

const toolsCol = {
  t: "", cls: "text-end", render: (r) => `<div class="rq-act"><button class="btn btn-soft btn-sm" data-edit="${esc(r.id)}" title="Edit"><i class="bi bi-pencil"></i></button><button class="btn btn-soft btn-sm rq-rej" data-del="${esc(r.id)}" title="Delete"><i class="bi bi-trash"></i></button></div>`,
};

function expenseForm(kind, onDone, row) {
  const isCar = kind === "carexpense";
  const body = `
    ${empBlock()}
    <div class="form-sec">${isCar ? "Trip" : "Expense"}</div>
    <div class="row g-2">
      <div class="col-6 col-md-3"><label class="form-label small">Date *</label><input class="form-control" type="date" id="x-date" value="${todayKey()}"></div>
      ${isCar ? `
        <div class="col-6 col-md-3"><label class="form-label small">Distance (km) *</label><input class="form-control" type="number" min="0" step="0.1" id="x-km"></div>
        <div class="col-6 col-md-3"><label class="form-label small">Total cost (EGP) *</label><input class="form-control" type="number" min="0" step="0.01" id="x-amount"></div>
        <div class="col-6 col-md-3"><label class="form-label small">From</label><input class="form-control" id="x-from" placeholder="Hurghada office"></div>
        <div class="col-6 col-md-3"><label class="form-label small">To</label><input class="form-control" id="x-to" placeholder="Safaga clinic"></div>` : `
        <div class="col-6 col-md-3"><label class="form-label small">Type *</label><select class="form-select" id="x-type"><option>Meal</option><option>Public transport</option><option>Misc.</option></select></div>
        <div class="col-6 col-md-3"><label class="form-label small">Amount (EGP) *</label><input class="form-control" type="number" min="0" step="0.01" id="x-amount"></div>`}
      <div class="col-12"><label class="form-label small">Description</label><textarea class="form-control" id="x-desc" rows="2" maxlength="600"></textarea></div>
      <div class="col-12">${filesHtml("Attachment")}</div>
    </div>`;
  modal(`${row ? "Edit" : "Add"} ${isCar ? "car expense" : "expense"}`, body, {
    size: "modal-lg",
    footer: `<button class="btn btn-soft px-3" data-bs-dismiss="modal">Cancel</button><button class="btn btn-gold px-3" id="x-save">Submit</button>`,
    onMount: (w, api) => {
      if (row) {
        const set = (sel, v) => { const el = $(sel, w); if (el && v != null) el.value = v; };
        set("#rq-emp", row.employeeId || "");
        set("#x-date", row.date || "");
        set("#x-amount", row.amount != null ? row.amount : "");
        set("#x-desc", row.description || "");
        if (isCar) { set("#x-km", row.km != null ? row.km : ""); set("#x-from", row.from || ""); set("#x-to", row.to || ""); }
        else set("#x-type", row.type || "Meal");
      }
      $("#x-save", w).onclick = async () => {
        const emp = empOf($("#rq-emp", w).value);
        const date = $("#x-date", w).value;
        const amount = num($("#x-amount", w).value);
        if (!emp) return toast("Pick an employee", "err");
        if (!date) return toast("Pick the date", "err");
        if (!amount) return toast("Enter the amount", "err");
        const btn = $("#x-save", w); btn.disabled = true;
        try {
          const files = await readFiles($("#rq-files", w));
          const data = {
            kind, employeeId: emp.id, employeeName: emp.name, code: nc(emp.code), team: emp.team || "",
            date, type: isCar ? "Car" : $("#x-type", w).value,
            description: ($("#x-desc", w).value || "").trim(),
            amount,
            km: isCar ? num($("#x-km", w).value) : 0,
            from: isCar ? ($("#x-from", w).value || "").trim() : "",
            to: isCar ? ($("#x-to", w).value || "").trim() : "",
            attachments: files.filter((f) => f.data),
          };
          if (row) await updateDoc(doc(db, COL, row.id), { ...data, updatedAt: serverTimestamp() });
          else await saveReq(data);
          api.close(); toast(row ? "Updated" : "Saved", "ok"); onDone();
        } catch (e) { btn.disabled = false; toast(e.message || String(e), "err"); }
      };
    },
  });
}

export const expensesPageObj = expensesPage("expense", "Expenses", "Add expense", () => [
  { t: "Employee", render: (r) => `<b>${esc(r.employeeName || "—")}</b>`, val: (r) => S(r.employeeName) },
  { t: "Code", render: (r) => esc(r.code || "—"), val: (r) => S(r.code) },
  { t: "Date", render: (r) => esc(fmtDay(r.date)), val: (r) => S(r.date) },
  { t: "Type", render: (r) => esc(r.type || "—"), val: (r) => S(r.type) },
  { t: "Amount", cls: "text-end", render: (r) => `<b>${esc(money(r.amount))}</b>`, val: (r) => num(r.amount) },
  { t: "Status", render: statusBadge, val: (r) => S(r.status) },
  decisionCol,
  toolsCol,
], (onDone, row) => expenseForm("expense", onDone, row), "Approved total (EGP)");

export const carExpensesPageObj = expensesPage("carexpense", "Car Expenses", "Add car expense", () => [
  { t: "Employee", render: (r) => `<b>${esc(r.employeeName || "—")}</b>`, val: (r) => S(r.employeeName) },
  { t: "Code", render: (r) => esc(r.code || "—"), val: (r) => S(r.code) },
  { t: "Date", render: (r) => esc(fmtDay(r.date)), val: (r) => S(r.date) },
  { t: "Distance", cls: "text-end", render: (r) => `${num(r.km).toLocaleString("en-US")} km`, val: (r) => num(r.km) },
  { t: "Cost", cls: "text-end", render: (r) => `<b>${esc(money(r.amount))}</b>`, val: (r) => num(r.amount) },
  { t: "Status", render: statusBadge, val: (r) => S(r.status) },
  decisionCol,
  toolsCol,
], (onDone, row) => expenseForm("carexpense", onDone, row), "Approved total (EGP)");

/* ======================================================================
   5+6) Marketing — Customer Request و Events
   ====================================================================== */
function marketingPage(kind, title, addLabel, cols, form) {
  let host = null, rows = [], loaded = false, err = null, q = "";
  const reload = async () => { try { rows = await loadKind(kind); err = null; } catch (e) { err = e; } loaded = true; draw(); };
  function draw() {
    if (!host) return;
    const list = rows.filter((r) => !q || `${r.customerName} ${r.title} ${r.employeeName} ${r.type}`.toLowerCase().includes(q));
    host.innerHTML = `
      ${err ? `<div class="alert alert-warning py-2 small">The records did not load. Check the connection and try again.</div>` : ""}
      <div class="card-x">
        <div class="d-flex align-items-center justify-content-between flex-wrap gap-2 mb-3">
          <h6 class="mb-0">${title}</h6>
          <div class="d-flex gap-2 align-items-center">
            <input class="form-control form-control-sm" id="k-q" placeholder="Search" style="max-width:220px">
            <button class="btn btn-gold btn-sm" id="k-add"><i class="bi bi-plus-lg"></i> ${addLabel}</button>
          </div>
        </div>
        <div id="k-tbl"></div>
      </div>`;
    const bindTools = () => {
      $$("[data-edit]", host).forEach((b) => { b.onclick = () => form(() => reload(), rows.find((r) => r.id === b.dataset.edit)); });
      $$("[data-del]", host).forEach((b) => {
        b.onclick = async () => {
          const r = rows.find((x) => x.id === b.dataset.del);
          if (!(await confirmBox("Delete this record? This cannot be undone.", "Delete", true))) return;
          try { await deleteDoc(doc(db, COL, r.id)); toast("Deleted", "ok"); reload(); }
          catch (e) { toast(e.message || String(e), "err"); }
        };
      });
    };
    $("#k-add", host).onclick = () => form(() => reload());
    const s = $("#k-q", host); if (s) s.oninput = () => { q = s.value.trim().toLowerCase(); paint(); };
    const paint = () => {
      if (!loaded) { $("#k-tbl", host).innerHTML = skeleton(2); return; }
      if (!list.length) { $("#k-tbl", host).innerHTML = empty("bi-megaphone", "No records yet. Use Add to create one."); return; }
      dataTable($("#k-tbl", host), cols(rows), list, { pageSize: 50 });
      $$("[data-att]", host).forEach((b) => { b.onclick = () => attsModal(rows, b.dataset.att); });
      bindTools();
    };
    paint();
  }
  return { title, render(h) { host = h; if (!loaded) { draw(); reload(); } else draw(); } };
}

const REQ_TYPES = ["AV action", "Conference", "Participation", "SAM", "Engagement", "ROI activity"];
const EVENT_TYPES = ["RTD", "SAM", "International", "SA"];

function requestForm(onDone, row) {
  const body = `
    ${empBlock()}
    <div class="form-sec">Customer request</div>
    <div class="row g-2">
      <div class="col-12 col-md-6"><label class="form-label small">Customer name *</label><input class="form-control" id="x-cust"></div>
      <div class="col-6 col-md-3"><label class="form-label small">Mobile</label><input class="form-control" id="x-mobile" inputmode="tel"></div>
      <div class="col-6 col-md-3"><label class="form-label small">Date *</label><input class="form-control" type="date" id="x-date" value="${todayKey()}"></div>
      <div class="col-6 col-md-4"><label class="form-label small">Type *</label><select class="form-select" id="x-type">${REQ_TYPES.map((t) => `<option>${esc(t)}</option>`).join("")}</select></div>
      <div class="col-6 col-md-4"><label class="form-label small">Target date</label><input class="form-control" type="date" id="x-target"></div>
      <div class="col-12 col-md-4"><label class="form-label small">Budgetary cost (EGP)</label><input class="form-control" type="number" min="0" step="0.01" id="x-cost"></div>
      <div class="col-12"><label class="form-label small">Description</label><textarea class="form-control" id="x-desc" rows="2" maxlength="800"></textarea></div>
      <div class="col-12">${filesHtml()}</div>
    </div>`;
  modal(`${row ? "Edit" : "Add"} customer request`, body, {
    size: "modal-lg",
    footer: `<button class="btn btn-soft px-3" data-bs-dismiss="modal">Cancel</button><button class="btn btn-gold px-3" id="x-save">Submit</button>`,
    onMount: (w, api) => {
      if (row) {
        const set = (sel, v) => { const el = $(sel, w); if (el && v != null) el.value = v; };
        set("#rq-emp", row.employeeId || ""); set("#x-cust", row.customerName || ""); set("#x-mobile", row.mobile || "");
        set("#x-date", row.date || ""); set("#x-type", row.type || REQ_TYPES[0]); set("#x-target", row.targetDate || "");
        set("#x-cost", row.amount != null ? row.amount : ""); set("#x-desc", row.description || "");
      }
      $("#x-save", w).onclick = async () => {
        const emp = empOf($("#rq-emp", w).value);
        const cust = ($("#x-cust", w).value || "").trim();
        if (!emp) return toast("Pick an employee", "err");
        if (!cust) return toast("Customer name is required", "err");
        const btn = $("#x-save", w); btn.disabled = true;
        try {
          const files = await readFiles($("#rq-files", w));
          const data = {
            kind: "crequest", employeeId: emp.id, employeeName: emp.name, code: nc(emp.code), team: emp.team || "",
            customerName: cust, mobile: ($("#x-mobile", w).value || "").trim(),
            date: $("#x-date", w).value, type: $("#x-type", w).value,
            targetDate: $("#x-target", w).value || "",
            amount: num($("#x-cost", w).value),
            description: ($("#x-desc", w).value || "").trim(),
            attachments: files.filter((f) => f.data),
          };
          if (row) await updateDoc(doc(db, COL, row.id), { ...data, updatedAt: serverTimestamp() });
          else await saveReq(data);
          api.close(); toast(row ? "Updated" : "Saved", "ok"); onDone();
        } catch (e) { btn.disabled = false; toast(e.message || String(e), "err"); }
      };
    },
  });
}

function eventForm(onDone, row) {
  const body = `
    ${empBlock()}
    <div class="form-sec">Event</div>
    <div class="row g-2">
      <div class="col-12 col-md-6"><label class="form-label small">Title *</label><input class="form-control" id="x-title"></div>
      <div class="col-6 col-md-3"><label class="form-label small">Event date *</label><input class="form-control" type="date" id="x-date" value="${todayKey()}"></div>
      <div class="col-6 col-md-3"><label class="form-label small">Type *</label><select class="form-select" id="x-type">${EVENT_TYPES.map((t) => `<option>${esc(t)}</option>`).join("")}</select></div>
      <div class="col-6 col-md-3"><label class="form-label small">Target date</label><input class="form-control" type="date" id="x-target"></div>
      <div class="col-6 col-md-2"><label class="form-label small">From</label><input class="form-control" type="time" id="x-from"></div>
      <div class="col-6 col-md-2"><label class="form-label small">To</label><input class="form-control" type="time" id="x-to"></div>
      <div class="col-12 col-md-5"><label class="form-label small">Venue</label><input class="form-control" id="x-venue" placeholder="Hurghada — Sernova hall"></div>
      <div class="col-6 col-md-4"><label class="form-label small">Cost per doctor (EGP)</label><input class="form-control" type="number" min="0" step="0.01" id="x-cpd"></div>
      <div class="col-6 col-md-4"><label class="form-label small">Total cost (EGP)</label><input class="form-control" type="number" min="0" step="0.01" id="x-total"></div>
      <div class="col-12 col-md-4"><label class="form-label small"># invitees</label><input class="form-control" id="x-count" readonly value="0"></div>
      <div class="col-12"><label class="form-label small">Invitees (one name per line)</label><textarea class="form-control" id="x-inv" rows="3" placeholder="Dr. Ahmed Sabry&#10;Dr. Mona Kamal"></textarea></div>
      <div class="col-12"><label class="form-label small">Description</label><textarea class="form-control" id="x-desc" rows="2" maxlength="800"></textarea></div>
      <div class="col-12">${filesHtml()}</div>
    </div>`;
  modal(`${row ? "Edit" : "Add"} event`, body, {
    size: "modal-lg",
    footer: `<button class="btn btn-soft px-3" data-bs-dismiss="modal">Cancel</button><button class="btn btn-gold px-3" id="x-save">Submit</button>`,
    onMount: (w, api) => {
      if (row) {
        const set = (sel, v) => { const el = $(sel, w); if (el && v != null) el.value = v; };
        set("#rq-emp", row.employeeId || ""); set("#x-title", row.title || ""); set("#x-date", row.date || "");
        set("#x-type", row.type || EVENT_TYPES[0]); set("#x-target", row.targetDate || "");
        set("#x-from", row.timeFrom || ""); set("#x-to", row.timeTo || ""); set("#x-venue", row.venue || "");
        set("#x-cpd", row.costPerDoctor != null ? row.costPerDoctor : ""); set("#x-total", row.amount != null ? row.amount : "");
        set("#x-inv", Array.isArray(row.invitees) ? row.invitees.join("\n") : ""); set("#x-desc", row.description || "");
      }
      const inv = () => ($("#x-inv", w).value || "").split("\n").map((s) => s.trim()).filter(Boolean);
      const calc = () => {
        const n = inv().length;
        $("#x-count", w).value = n;
        const cpd = num($("#x-cpd", w).value);
        if (cpd) $("#x-total", w).value = Math.round(n * cpd * 100) / 100;
      };
      $("#x-inv", w).oninput = calc;
      $("#x-cpd", w).oninput = calc;
      $("#x-save", w).onclick = async () => {
        const emp = empOf($("#rq-emp", w).value);
        const title = ($("#x-title", w).value || "").trim();
        if (!emp) return toast("Pick an employee", "err");
        if (!title) return toast("Title is required", "err");
        const btn = $("#x-save", w); btn.disabled = true;
        try {
          const files = await readFiles($("#rq-files", w));
          const data = {
            kind: "event", employeeId: emp.id, employeeName: emp.name, code: nc(emp.code), team: emp.team || "",
            title, date: $("#x-date", w).value, type: $("#x-type", w).value,
            targetDate: $("#x-target", w).value || "",
            timeFrom: $("#x-from", w).value || "", timeTo: $("#x-to", w).value || "",
            venue: ($("#x-venue", w).value || "").trim(),
            invitees: inv(), inviteeCount: inv().length,
            costPerDoctor: num($("#x-cpd", w).value), amount: num($("#x-total", w).value),
            description: ($("#x-desc", w).value || "").trim(),
            attachments: files.filter((f) => f.data),
          };
          if (row) await updateDoc(doc(db, COL, row.id), { ...data, updatedAt: serverTimestamp() });
          else await saveReq(data);
          api.close(); toast(row ? "Updated" : "Saved", "ok"); onDone();
        } catch (e) { btn.disabled = false; toast(e.message || String(e), "err"); }
      };
    },
  });
}

export const requestsPageObj = marketingPage("crequest", "Customer Requests", "Add request", () => [
  { t: "Customer", render: (r) => `<b>${esc(r.customerName || "—")}</b>${r.mobile ? `<div class="hint">${esc(r.mobile)}</div>` : ""}`, val: (r) => S(r.customerName) },
  { t: "Employee", render: (r) => esc(r.employeeName || "—"), val: (r) => S(r.employeeName) },
  { t: "Date", render: (r) => esc(fmtDay(r.date)), val: (r) => S(r.date) },
  { t: "Target date", render: (r) => esc(fmtDay(r.targetDate)), val: (r) => S(r.targetDate) },
  { t: "Cost", cls: "text-end", render: (r) => `<b>${esc(money(r.amount))}</b>`, val: (r) => num(r.amount) },
  { t: "", cls: "text-end", render: (r) => `<div class="rq-act">${attsBtn(r)}<button class="btn btn-soft btn-sm" data-edit="${esc(r.id)}" title="Edit"><i class="bi bi-pencil"></i></button><button class="btn btn-soft btn-sm rq-rej" data-del="${esc(r.id)}" title="Delete"><i class="bi bi-trash"></i></button></div>` },
], (onDone, row) => requestForm(onDone, row));

export const eventsPageObj = marketingPage("event", "Events", "Add event", () => [
  { t: "Title", render: (r) => `<b>${esc(r.title || "—")}</b>${r.venue ? `<div class="hint">${esc(r.venue)}</div>` : ""}`, val: (r) => S(r.title) },
  { t: "Type", render: (r) => `<span class="badge-soft b-secondary">${esc(r.type || "—")}</span>`, val: (r) => S(r.type) },
  { t: "Event date", render: (r) => esc(fmtDay(r.date)), val: (r) => S(r.date) },
  { t: "Employee", render: (r) => esc(r.employeeName || "—"), val: (r) => S(r.employeeName) },
  { t: "Team", render: (r) => esc(r.team || "—"), val: (r) => S(r.team) },
  { t: "Invitees", cls: "text-end", render: (r) => `<b>${num(r.inviteeCount)}</b>`, val: (r) => num(r.inviteeCount) },
  { t: "Cost/Doctor", cls: "text-end", render: (r) => esc(money(r.costPerDoctor)), val: (r) => num(r.costPerDoctor) },
  { t: "Total cost", cls: "text-end", render: (r) => `<b>${esc(money(r.amount))}</b>`, val: (r) => num(r.amount) },
  { t: "", cls: "text-end", render: (r) => `<div class="rq-act">${attsBtn(r)}<button class="btn btn-soft btn-sm" data-edit="${esc(r.id)}" title="Edit"><i class="bi bi-pencil"></i></button><button class="btn btn-soft btn-sm rq-rej" data-del="${esc(r.id)}" title="Delete"><i class="bi bi-trash"></i></button></div>` },
], (onDone, row) => eventForm(onDone, row));

// إعادة الرسم لما سجلات Field Force توصل
onFF(() => {});
