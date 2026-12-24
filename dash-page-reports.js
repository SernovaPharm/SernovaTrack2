import { managerOptions, managerValue, managerOfVisit } from "./shared-manager-roster.js?v=6.211";
import { dateLoc } from "./shared-i18n.js?v=6.211";
import { printReport as kitPrint, periodLine } from "./shared-reportkit.js?v=6.211";
import { state, visitsRange, plansRange, can, canAct } from "./dash-data.js?v=6.211";
import { plannedIn, doneKeySet, isDone, dateRange, summarize, byRep } from "./dash-analytics.js?v=6.211";
import { $, dataTable, exportXlsx, skeleton, empty, picker, bindPicker, whoRep, whoDoc, whoRepT, whoDocT } from "./dash-ui.js?v=6.211";
import { esc, fmtShortDate, fmtTime, fmtDist, weekStartOf, addDays, pct, toDate, S } from "./shared-utils.js?v=6.211";
import { LOC_STATUS, VISIT_KIND, VISIT_TYPE } from "./shared-constants.js?v=6.211";
import { repsList, areasList, today, isReady, repOk } from "./dash-common.js?v=6.211";
import { managerRequestRows } from "./shared-work-requests.js?v=6.211";
import { db } from "./shared-firebase-config.js?v=6.211";
import { collection, getDocs, query, orderBy, limit as fbLimit } from "./shared-fb.js?v=6.211";

const TYPES = {
  summary: "Comprehensive summary", daily: "Daily report", weekly: "Weekly report", monthly: "Monthly report",
  rep: "Rep performance report", area: "Area performance report", mismatch: "Mismatch visits report",
  late: "Late visits report", doctors: "Visited doctors report", plan: "Planned vs done report",
  expenses: "Expenses report", requests: "Customer requests report", leaves: "Leaves & time off report",
  events: "Events report", movement: "Movement & distance report", products: "Products report", activity: "Activity log"
};
const st = { type: "summary", date: today(), from: "", to: "", rep: "", area: "", manager: "", doctor: "", product: "", status: "" };
const allowedTypes = () => Object.keys(TYPES).filter((k) => can("reports", k));
const typesNow = () => { const L = allowedTypes(); return L.length ? L : Object.keys(TYPES); };

function range() {
  if (st.from || st.to) { const a = st.from || st.to, b = st.to || st.from; return [a, b]; }
  const d = st.date;
  if (st.type === "daily") return [d, d];
  if (st.type === "weekly") { const w = weekStartOf(d); return [w, addDays(w, 5)]; }
  if (st.type === "monthly") { const f = d.slice(0, 8) + "01", e = new Date(+d.slice(0, 4), +d.slice(5, 7), 0); return [f, `${e.getFullYear()}-${String(e.getMonth() + 1).padStart(2, "0")}-${String(e.getDate()).padStart(2, "0")}`]; }
  const m = d.slice(0, 8) + "01"; return [m, d];
}
const num = (v) => { const n = Number(String(v == null ? "" : v).replace(/,/g, "")); return isFinite(n) ? n : 0; };
const money = (n) => (num(n) ? num(n).toLocaleString("en-US", { maximumFractionDigits: 2 }) : "0");
const stamp = (v) => { try { const t = v && v.toDate ? v.toDate() : new Date(v || 0); return t.getTime() || 0; } catch (e) { return 0; } };
const dayOf = (v) => { const t = stamp(v); if (!t) return ""; const d = new Date(t); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; };
const dtOf = (v) => { const t = stamp(v); return t ? new Date(t).toLocaleString("en-GB", { day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" }) : "—"; };
const inRange = (k, a, b) => !!k && k >= a && k <= b;
const STATUS = { approved: "Approved", rejected: "Rejected", pending: "Pending" };

async function loadKind(kind) {
  try { return await managerRequestRows(kind, "settings", { managerId: state.me?.role === "supervisor" ? state.uid : "" }); }
  catch (e) { return []; }
}

const vrow = v => [v.dayKey, fmtTime(v.deviceTime), v.repName, v.doctorName, v.area, VISIT_KIND[v.kind], VISIT_TYPE[v.visitType] || VISIT_TYPE.single, v.withManager || "—", LOC_STATUS[v.locationStatus]?.label, fmtDist(v.refDistance), (v.products || []).join(", "), v.notes];
const VH = ["Date", "Time", "Rep", "Doctor", "Area", "Type", "Single/Double", "Accompanying manager", "Location status", "Distance", "Products", "Notes"];
const RSH = ["Rep", "Planned", "Done", "Completion rate", "Total visits", "Late", "Mismatch"];

function repRows(rows, f) { return rows.filter(r => !f.rep || r.repId === f.rep); }

async function build() {
  const [from, to] = range(), t = today(), f = { rep: st.rep, area: st.area };
  const mgr = state.managers.find(m => managerValue(m) === st.manager);
  const base = await visitsRange(from, to);
  const vsAll = base.filter(v => inRange(v.dayKey, from, to));
  let vs = vsAll.filter(v => repOk(f, v) && (!f.area || v.area === f.area) && (!mgr || managerOfVisit(mgr, v)));
  if (st.doctor) vs = vs.filter(v => v.doctorId === st.doctor);
  if (st.product) vs = vs.filter(v => (v.products || []).some(p => String(p).toLowerCase().includes(String(st.product).toLowerCase())));
  const plans = await plansRange(from, to);
  const reps = repsList();
  const repSummary = () => byRep(reps, plans, vsAll, from, to, t, f).map(x => [x.rep.name, x.planned, x.executed, x.rate + "%", x.visits, x.overdue, x.mismatch]);
  const filterNote = [st.rep ? `rep: ${reps.find(r => r.id === st.rep)?.name || st.rep}` : "", st.area ? `area: ${st.area}` : "", st.doctor ? `doctor: ${state.doctors.get(st.doctor)?.name || st.doctor}` : "", st.product ? `product: ${st.product}` : "", st.status ? `status: ${STATUS[st.status] || st.status}` : ""].filter(Boolean).join(" · ");
  const withNote = (parts) => parts.map(p => ({ ...p, note: filterNote }));
  const kindFilter = (rows) => rows.filter(r => inRange(dayOf(r.date || r.createdAt || r.from), from, to))
    .filter(r => !st.status || String(r.status || "pending") === st.status)
    .filter(r => !st.rep || r.repId === st.rep || String(r.employeeName || "") === String(reps.find(x => x.id === st.rep)?.name || ""))
    .filter(r => !mgr || String(r.managerId || "") === String(state.uid || "") || true);

  switch (st.type) {
    case "summary": {
      const s = summarize(plans, vsAll, from, to, t, f);
      const exp = kindFilter(await loadKind("expense")), car = kindFilter(await loadKind("carexpense"));
      const req = kindFilter(await loadKind("crequest")), lv = kindFilter(await loadKind("leave"));
      const totalExp = exp.reduce((a, r) => a + num(r.cost), 0) + car.reduce((a, r) => a + num(r.cost), 0);
      const appr = req.filter(r => r.status === "approved");
      return { from, to, parts: withNote([
        { name: "Key numbers", headers: ["Indicator", "Value"], rows: [
          ["Planned visits", s.planned], ["Visits done", s.executed], ["Completion rate", s.rate + "%"],
          ["Total visits logged", s.visits.length], ["Mismatch visits", s.mismatch], ["Active reps", new Set(vsAll.map(v => v.repId)).size],
          ["Expenses total (EGP)", money(totalExp)], ["Cost per visit (EGP)", s.visits.length ? money(totalExp / s.visits.length) : "—"],
          ["Customer requests", req.length], ["Approved requests", appr.length], ["Requests value (EGP)", money(appr.reduce((a, r) => a + num(r.cost), 0))],
          ["Leave requests", lv.length]
        ] },
        { name: "Reps summary", headers: RSH, rows: repSummary() },
        { name: "Visits", headers: VH, rows: vs.map(vrow) }
      ]) };
    }
    case "daily": case "weekly": case "monthly":
      if (mgr) return { from, to, parts: withNote([{ name: "Visits", headers: VH, rows: vs.map(vrow) }]) };
      return { from, to, parts: withNote([{ name: "Reps summary", headers: RSH, rows: repSummary() }, { name: "Visits", headers: VH, rows: vs.map(vrow) }]) };
    case "rep": {
      const days = dateRange(from, to);
      return { from, to, parts: withNote([{ name: "Daily performance", headers: ["Day", "Planned", "Done", "Percent", "Total visits", "Mismatch"], rows: days.map(d => { const s2 = summarize(plans, vsAll, d, d, t, f); return [d, s2.planned, s2.executed, s2.rate + "%", s2.visits.length, s2.mismatch]; }) },
        { name: "Visits", headers: VH, rows: vs.map(vrow) }]) };
    }
    case "area": {
      const m = new Map(); vs.forEach(v => { const a = v.area || "Not set"; const o = m.get(a) || { v: 0, docs: new Set(), reps: new Set(), mm: 0 }; o.v++; o.docs.add(v.doctorId); o.reps.add(v.repId); if (v.locationStatus === "mismatch") o.mm++; m.set(a, o); });
      return { from, to, parts: withNote([{ name: "Areas", headers: ["Area", "Visits", "Doctors visited", "Reps", "Mismatch", "Mismatch rate"], rows: [...m.entries()].sort((a, b) => b[1].v - a[1].v).map(([a, o]) => [a, o.v, o.docs.size, o.reps.size, o.mm, pct(o.mm, o.v) + "%"]) }]) };
    }
    case "mismatch":
      return { from, to, parts: withNote([{ name: "Mismatch", headers: [...VH.slice(0, 9), "Distance from clinic", "GPS accuracy (m)", "Notes"], rows: vs.filter(v => v.locationStatus === "mismatch").map(v => [v.dayKey, fmtTime(v.deviceTime), v.repName, v.doctorName, v.area, VISIT_KIND[v.kind], VISIT_TYPE[v.visitType] || VISIT_TYPE.single, v.withManager || "—", "Mismatch", fmtDist(v.refDistance), v.accuracy, v.notes]) }]) };
    case "late": {
      const done = doneKeySet(vsAll), items = plannedIn(plans, from, to, f).filter(i => i.dayKey < t && !isDone(i, done));
      return { from, to, parts: withNote([{ name: "Missed visits not done", headers: ["Plan date", "Rep", "Doctor", "Area", "Days late"], rows: items.map(i => [i.dayKey, i.repName, i.doctorName, i.area, Math.round((new Date(t) - new Date(i.dayKey)) / 864e5)]) },
        { name: "Visits done late", headers: VH, rows: vs.filter(v => v.kind === "late").map(vrow) }]) };
    }
    case "doctors": {
      const m = new Map(); vs.forEach(v => { const o = m.get(v.doctorId) || { v, n: 0 }; o.n++; if ((v.deviceTime || "") > (o.v.deviceTime || "")) o.v = v; m.set(v.doctorId, o); });
      const notVisited = [...state.doctors.values()].filter(d => !m.has(d.id) && repOk(f, d) && (!f.area || d.area === f.area));
      return { from, to, parts: withNote([{ name: "Visited", headers: ["Doctor", "Specialty", "Area", "Rep", "Visits", "Last visit"], rows: [...m.values()].sort((a, b) => b.n - a.n).map(o => [o.v.doctorName, o.v.specialty || "", o.v.area, o.v.repName, o.n, o.v.dayKey]) },
        { name: "Not visited in this period", headers: ["Doctor", "Specialty", "Area", "Rep"], rows: notVisited.map(d => [d.name, d.specialty || "", d.area, state.reps.get(d.repId)?.name || d.repName || "Unassigned"]) }]) };
    }
    case "plan": {
      const done = doneKeySet(vsAll), items = plannedIn(plans, from, to, f);
      const vOf = new Map(); vsAll.forEach(v => { if (v.planDate) vOf.set(v.repId + "|" + v.planDate + "|" + v.doctorId, v); });
      return { from, to, parts: withNote([{ name: "Planned vs done", headers: ["Plan date", "Rep", "Doctor", "Area", "Status", "Done at", "Location status"],
        rows: items.sort((a, b) => S(a.dayKey).localeCompare(S(b.dayKey))).map(i => { const v = vOf.get(i.repId + "|" + i.dayKey + "|" + i.doctorId); return [i.dayKey, i.repName, i.doctorName, i.area, v ? (v.kind === "late" ? "Done late" : "Done") : i.dayKey < t ? "Not done (late)" : i.dayKey === t ? "Today" : "Upcoming", v ? fmtTime(v.deviceTime) : "—", v ? LOC_STATUS[v.locationStatus]?.label : "—"]; }) },
        { name: "Reps summary", headers: RSH, rows: repSummary() }]) };
    }
    case "expenses": {
      const ex = kindFilter(await loadKind("expense")), car = kindFilter(await loadKind("carexpense"));
      const map = new Map();
      const add = (rows, kind) => rows.forEach(r => {
        const name = r.employeeName || state.reps.get(r.repId)?.name || "—";
        const o = map.get(name) || { exN: 0, exS: 0, carN: 0, carS: 0, repId: r.repId };
        if (kind === "car") { o.carN++; o.carS += num(r.cost); } else { o.exN++; o.exS += num(r.cost); }
        map.set(name, o);
      });
      add(ex, "expense"); add(car, "car");
      const visitsByRep = new Map(); vs.forEach(v => visitsByRep.set(v.repName, (visitsByRep.get(v.repName) || 0) + 1));
      const rows = [...map.entries()].sort((a, b) => (b[1].exS + b[1].carS) - (a[1].exS + a[1].carS))
        .map(([name, o]) => { const v = visitsByRep.get(name) || 0, tot = o.exS + o.carS; return [name, o.exN, money(o.exS), o.carN, money(o.carS), money(tot), v, v ? money(tot / v) : "—"]; });
      const totAll = [...map.values()].reduce((a, o) => a + o.exS + o.carS, 0);
      return { from, to, parts: withNote([
        { name: "Expenses by rep", headers: ["Rep", "Expenses", "Expenses (EGP)", "Car expenses", "Car (EGP)", "Total (EGP)", "Visits", "Cost per visit"], rows },
        { name: "Detail", headers: ["Date", "Rep", "Kind", "Type", "Amount (EGP)", "Status", "Notes"], rows: [...ex.map(r => [dayOf(r.date || r.createdAt), r.employeeName || "—", "Expense", r.type || "—", money(r.cost), STATUS[r.status] || "Pending", r.description || r.notes || ""]),
          ...car.map(r => [dayOf(r.date || r.createdAt), r.employeeName || "—", "Car expense", r.type || "—", money(r.cost), STATUS[r.status] || "Pending", r.description || r.notes || ""])].sort((a, b) => String(b[0]).localeCompare(String(a[0]))) },
        { name: "Totals", headers: ["Indicator", "Value"], rows: [["Total expenses (EGP)", money(totAll)], ["Visits in period", vs.length], ["Average cost per visit (EGP)", vs.length ? money(totAll / vs.length) : "—"]] }
      ]) };
    }
    case "requests": {
      const rq = kindFilter(await loadKind("crequest"));
      const map = new Map();
      rq.forEach(r => { const name = r.employeeName || state.reps.get(r.repId)?.name || "—"; const o = map.get(name) || { n: 0, ap: 0, pe: 0, rj: 0, val: 0 }; o.n++; if (r.status === "approved") { o.ap++; o.val += num(r.cost); } else if (r.status === "rejected") o.rj++; else o.pe++; map.set(name, o); });
      const visitsByRep = new Map(); vs.forEach(v => visitsByRep.set(v.repName, (visitsByRep.get(v.repName) || 0) + 1));
      const rows = [...map.entries()].sort((a, b) => b[1].n - a[1].n).map(([name, o]) => { const v = visitsByRep.get(name) || 0; return [name, o.n, o.ap, o.pe, o.rj, money(o.val), v, v ? money(o.val / v) : "—"]; });
      const totVal = [...map.values()].reduce((a, o) => a + o.val, 0);
      return { from, to, parts: withNote([
        { name: "Requests by rep", headers: ["Rep", "Requests", "Approved", "Pending", "Rejected", "Approved value (EGP)", "Visits", "Value per visit"], rows },
        { name: "Detail", headers: ["Date", "Rep", "Customer", "Type", "Mobile", "Budget (EGP)", "Target date", "Status"], rows: rq.sort((a, b) => stamp(b.createdAt) - stamp(a.createdAt)).map(r => [dayOf(r.date || r.createdAt), r.employeeName || "—", r.customerName || r.cust || "—", r.type || "—", r.mobile || "—", money(r.cost), r.targetDate || "—", STATUS[r.status] || "Pending"]) },
        { name: "Totals", headers: ["Indicator", "Value"], rows: [["Total requests", rq.length], ["Approved", rq.filter(r => r.status === "approved").length], ["Approved value (EGP)", money(totVal)], ["Visits in period", vs.length]] }
      ]) };
    }
    case "leaves": {
      const lv = kindFilter(await loadKind("leave")), to2 = kindFilter(await loadKind("timeoff"));
      const rows = (kind) => kind.map(r => [r.employeeName || state.reps.get(r.repId)?.name || "—", r.type || "—", r.from || r.date || "—", r.to || r.date || "—", r.reason || r.description || "", STATUS[r.status] || "Pending"]);
      const H = ["Person", "Type", "From", "To", "Reason", "Status"];
      const all = [...lv, ...to2];
      const map = new Map();
      all.forEach(r => { const name = r.employeeName || state.reps.get(r.repId)?.name || "—"; const o = map.get(name) || { n: 0, ap: 0, pe: 0, rj: 0 }; o.n++; if (r.status === "approved") o.ap++; else if (r.status === "rejected") o.rj++; else o.pe++; map.set(name, o); });
      return { from, to, parts: withNote([
        { name: "Summary by person", headers: ["Person", "Requests", "Approved", "Pending", "Rejected"], rows: [...map.entries()].sort((a, b) => b[1].n - a[1].n).map(([n, o]) => [n, o.n, o.ap, o.pe, o.rj]) },
        { name: "Leaves", headers: H, rows: rows(lv) },
        { name: "Time off territory", headers: H, rows: rows(to2) }
      ]) };
    }
    case "events": {
      const ev = kindFilter(await loadKind("event"));
      return { from, to, parts: withNote([
        { name: "Events", headers: ["Date", "Title", "Type", "Venue", "Event date", "Invitees", "Cost (EGP)", "Status"], rows: ev.sort((a, b) => String(a.date || "").localeCompare(String(b.date || ""))).map(r => [dayOf(r.date || r.createdAt), r.title || "—", r.type || "—", r.venue || "—", r.targetDate || r.eventDate || "—", num(r.count), money(r.cost), STATUS[r.status] || "Pending"]) },
        { name: "Totals", headers: ["Indicator", "Value"], rows: [["Events", ev.length], ["Total invitees", ev.reduce((a, r) => a + num(r.count), 0)], ["Total cost (EGP)", money(ev.reduce((a, r) => a + num(r.cost), 0))]] }
      ]) };
    }
    case "movement": {
      const map = new Map();
      vs.forEach(v => { const o = map.get(v.repName) || { n: 0, km: 0 }; o.n++; o.km += num(String(v.refDistance || "").replace(/[^\d.]/g, "")) || 0; map.set(v.repName, o); });
      return { from, to, parts: withNote([
        { name: "Distance by rep", headers: ["Rep", "Visits", "Distance from clinic (sum)", "Average per visit"], rows: [...map.entries()].sort((a, b) => b[1].n - a[1].n).map(([n, o]) => [n, o.n, fmtDist(o.km), fmtDist(o.n ? o.km / o.n : 0)]) },
        { name: "Movement log", headers: ["Date", "Rep", "Doctor", "Area", "Distance", "Location status", "Time"], rows: vs.map(v => [v.dayKey, v.repName, v.doctorName, v.area, fmtDist(v.refDistance), LOC_STATUS[v.locationStatus]?.label || "—", fmtTime(v.deviceTime)]) }
      ]) };
    }
    case "products": {
      const m = new Map();
      vs.forEach(v => (v.products || []).forEach(p => { const o = m.get(p) || { visits: 0, reps: new Set(), docs: new Set() }; o.visits++; o.reps.add(v.repId); o.docs.add(v.doctorId); m.set(p, o); }));
      return { from, to, parts: withNote([
        { name: "Products", headers: ["Product", "Visits", "Reps", "Doctors", "Share of visits"], rows: [...m.entries()].sort((a, b) => b[1].visits - a[1].visits).map(([p, o]) => [p, o.visits, o.reps.size, o.docs.size, pct(o.visits, vs.length) + "%"]) },
        { name: "Product detail", headers: ["Product", "Rep", "Visits"], rows: (() => { const x = new Map(); vs.forEach(v => (v.products || []).forEach(p => { const k = p + "|" + v.repName; x.set(k, (x.get(k) || 0) + 1); })); return [...x.entries()].sort((a, b) => b[1] - a[1]).map(([k, n]) => { const [p, r] = k.split("|"); return [p, r, n]; }); })() }
      ]) };
    }
    case "activity": {
      let logs = [];
      try {
        const snap = await getDocs(query(collection(db, "logs"), orderBy("at", "desc"), fbLimit(500)));
        logs = snap.docs.map(d => ({ id: d.id, ...d.data() }));
      } catch (e) { logs = []; }
      const rows = logs.filter(l => { const k = dayOf(l.at || l.createdAt); return !k || inRange(k, from, to); })
        .map(l => [dtOf(l.at || l.createdAt), l.byName || l.userName || l.by || l.uid || "—", l.action || "—", typeof l.details === "object" ? Object.entries(l.details || {}).map(([k, v]) => `${k}=${v}`).join(", ") : String(l.details || "")]);
      return { from, to, parts: withNote([{ name: "Activity log", headers: ["When", "Who", "Action", "Details"], rows }]) };
    }
  }
  return { from, to, parts: withNote([{ name: "Visits", headers: VH, rows: vs.map(vrow) }]) };
}

function refreshManagerFilter(host) {
  const mode = ["daily", "weekly", "monthly", "rep", "area", "mismatch", "expenses", "requests", "leaves", "events", "summary"].includes(st.type);
  const el = $("#rp-m", host);
  if (!el) return;
  el.closest("[data-manager-filter]").hidden = !mode;
  if (!mode || !state.managers.some(m => managerValue(m) === st.manager)) st.manager = "";
  const html = managerOptions(state.managers, st.manager);
  if (el.dataset.roster !== html) { el.innerHTML = html; el.dataset.roster = html; }
  el.value = st.manager;
}

/* ===== تصدير: إكسيل · طباعة A4 · PDF · صورة PNG ===== */
async function ensureLib(src, name) {
  if (window[name]) return window[name];
  await new Promise((res, rej) => {
    const s = document.createElement("script");
    s.src = src; s.onload = res; s.onerror = () => rej(new Error("Could not load " + src));
    document.head.appendChild(s);
  });
  if (!window[name]) throw new Error("Could not load " + src);
  return window[name];
}
async function snapCanvas(node) {
  const h2c = await ensureLib("./vendor/html2canvas.min.js?v=6.203", "html2canvas");
  return h2c(node, { backgroundColor: "#ffffff", scale: 2, useCORS: true, logging: false });
}
async function exportPng(node, name) {
  const c = await snapCanvas(node);
  const a = document.createElement("a");
  a.href = c.toDataURL("image/png");
  a.download = name;
  document.body.appendChild(a); a.click(); a.remove();
}
async function exportPdf(node, name) {
  const c = await snapCanvas(node);
  const lib = await ensureLib("./vendor/jspdf.umd.min.js?v=6.203", "jspdf");
  const { jsPDF } = lib;
  const pdf = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });
  const pw = 210, ph = 297, margin = 8, iw = pw - margin * 2;
  const pagePx = Math.floor(c.width * (ph - margin * 2) / iw);
  let y = 0, first = true;
  while (y < c.height) {
    const h = Math.min(pagePx, c.height - y);
    const slice = document.createElement("canvas");
    slice.width = c.width; slice.height = h;
    slice.getContext("2d").drawImage(c, 0, y, c.width, h, 0, 0, c.width, h);
    if (!first) pdf.addPage();
    pdf.addImage(slice.toDataURL("image/jpeg", 0.92), "JPEG", margin, margin, iw, h * iw / c.width);
    y += pagePx; first = false;
  }
  pdf.save(name);
}

export default {
  title: "Reports center",
  async render(host) {
    if (!isReady("reps", "doctors")) { host.innerHTML = skeleton(2); return; }
    if (host.dataset.built === "1" && host.querySelector("#rp-out")) { refreshManagerFilter(host); return; }
    if (!typesNow().includes(st.type)) st.type = typesNow()[0];
    host.dataset.built = "1";
    const docOpts = [...state.doctors.values()].map(d => ({ v: d.id, label: d.name, sub: [d.specialty, d.area].filter(Boolean).join(" · ") })).sort((a, b) => a.label.localeCompare(b.label));
    const prodOpts = [...state.products.values()].map(p => ({ v: p.name, label: p.name }));
    host.innerHTML = `<div class="card-x"><div class="filters">
      <div style="flex:2"><label>Report</label><select id="rp-t" class="form-select">${typesNow().map((k) => `<option value="${k}" ${st.type === k ? "selected" : ""}>${TYPES[k]}</option>`).join("")}</select></div>
      <div><label>From</label><input type="date" id="rp-f" class="form-control" value="${st.from || ""}"></div>
      <div><label>To</label><input type="date" id="rp-to" class="form-control" value="${st.to || ""}"></div>
      <div><label>Quick date</label><input type="date" id="rp-d" class="form-control" value="${st.date}"></div>
      <div data-manager-filter><label for="rp-m">Manager</label><select id="rp-m" class="form-select"></select></div>
      <div><label>Rep</label>${picker({ id: "rp-r", allLabel: "All", value: st.rep || "", placeholder: "Type a rep name", items: repsList().map(r => ({ v: r.id, label: r.name, sub: [r.code, r.area].filter(Boolean).join(" · ") })) })}</div>
      <div><label>Area</label><select id="rp-a" class="form-select"><option value="">All</option>${areasList().map(a => `<option ${st.area === a ? "selected" : ""}>${esc(a)}</option>`).join("")}</select></div>
      <div><label>Doctor</label>${picker({ id: "rp-doc", allLabel: "All", value: st.doctor || "", placeholder: "Type a doctor name", items: docOpts })}</div>
      <div><label>Product</label>${picker({ id: "rp-p", allLabel: "All", value: st.product || "", placeholder: "Type a product name", items: prodOpts })}</div>
      <div><label>Status</label><select id="rp-s" class="form-select"><option value="">All</option>${Object.entries(STATUS).map(([k, v]) => `<option value="${k}" ${st.status === k ? "selected" : ""}>${v}</option>`).join("")}</select></div>
      <div style="flex:none"><button class="btn btn-gold px-4" id="rp-go"><i class="bi bi-bar-chart ms-1"></i> View report</button></div></div>
      <div class="small text-secondary mt-2" id="rp-hint"></div></div><div id="rp-out">${empty("bi-file-earmark-bar-graph", "Choose a report then press View report")}</div>`;
    const hint = () => { const [a, b] = range(); $("#rp-hint", host).textContent = `Period: ${a} to ${b}${st.from || st.to ? " (custom)" : ""}`; };
    hint(); refreshManagerFilter(host);
    $("#rp-m", host).onchange = e => { st.manager = e.target.value; };
    ["rp-t", "rp-d", "rp-a", "rp-s", "rp-f", "rp-to"].forEach(id => $("#" + id, host).onchange = () => {
      st.type = $("#rp-t", host).value; st.date = $("#rp-d", host).value || st.date;
      st.rep = $("#rp-r", host).value; st.area = $("#rp-a", host).value;
      st.from = $("#rp-f", host).value; st.to = $("#rp-to", host).value; st.status = $("#rp-s", host).value;
      refreshManagerFilter(host); hint();
    });
    bindPicker(host, "rp-r", v => { st.rep = v; hint(); });
    bindPicker(host, "rp-doc", v => { st.doctor = v; hint(); });
    bindPicker(host, "rp-p", v => { st.product = v; hint(); });
    $("#rp-go", host).onclick = async () => {
      const out = $("#rp-out", host); out.innerHTML = skeleton(2);
      try {
        const rep = await build();
        const fname = `${TYPES[st.type].replace(/\s+/g, "-")}-${rep.from}`;
        out.innerHTML = `<div class="card-x" id="rp-sheet"><div class="d-flex justify-content-between align-items-center mb-3 flex-wrap gap-2"><h6 class="mb-0">${TYPES[st.type]} <small class="text-secondary">(${rep.from} to ${rep.to})</small></h6>
          <div class="d-flex gap-2 no-print">
            ${can("actions", "export") && canAct("reports", "export") ? `<button class="btn btn-navy" id="rp-x"><i class="bi bi-file-earmark-excel ms-1"></i> Excel</button>` : ""}
            ${can("actions", "print") && canAct("reports", "print") ? `<button class="btn btn-soft" id="rp-print"><i class="bi bi-printer ms-1"></i> Print A4</button><button class="btn btn-soft" id="rp-pdf"><i class="bi bi-file-earmark-pdf ms-1"></i> PDF</button>` : ""}
            ${can("actions", "export") && canAct("reports", "export") ? `<button class="btn btn-soft" id="rp-png"><i class="bi bi-image ms-1"></i> PNG</button>` : ""}
          </div></div>
          ${rep.parts.map((p, i) => `<h6 class="mt-3">${p.name} <span class="badge-soft b-navy">${p.rows.length}</span>${p.note ? ` <small class="text-secondary">${esc(p.note)}</small>` : ""}</h6><div id="rp-p${i}"></div>`).join("")}</div>`;
        rep.parts.forEach((p, i) => dataTable($("#rp-p" + i, out), p.headers.map((h, c) => ({ t: h, render: r => esc(r[c] ?? ""), val: r => r[c] })), p.rows, { pageSize: 30 }));
        const xb = $("#rp-x", out); if (xb) xb.onclick = () => exportXlsx(`${fname}.xlsx`, rep.parts);
        const pb = $("#rp-print", out); if (pb) pb.onclick = () => kitPrint({ title: TYPES[st.type], meta: [periodLine(rep.from, rep.to)], parts: rep.parts, brand: state.branding });
        const db2 = $("#rp-pdf", out); if (db2) db2.onclick = async () => { db2.disabled = true; try { await exportPdf($("#rp-sheet", out), `${fname}.pdf`); } catch (e) { alert("PDF: " + e.message); } db2.disabled = false; };
        const gb = $("#rp-png", out); if (gb) gb.onclick = async () => { gb.disabled = true; try { await exportPng($("#rp-sheet", out), `${fname}.png`); } catch (e) { alert("PNG: " + e.message); } gb.disabled = false; };
      } catch (e) { out.innerHTML = `<div class="alert alert-danger">Could not prepare the report: ${esc(e.message)}</div>`; }
    };
  }
};
