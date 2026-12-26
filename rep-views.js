import { managerValue, managerNameKey, productNameKey } from "./shared-manager-roster.js?v=6.339";
import { sectionEnabled } from "./shared-sections.js?v=6.339";
import { openWorkRequest } from "./rep-work-requests.js?v=6.339";
import { state, subscribe, getPlan, savePlan, markPlanOpened, saveDoctor, removeDoctor, importMyDoctors, saveVisit, overdueItems, todayItems, visitedSet, changePassword, logout, authErrorText, savePhoto, can, areaAllowed, refreshRepData } from "./rep-data.js?v=6.339";
import { themeSegHtml, bindThemeSeg } from "./shared-theme.js?v=6.339";
import { getInstallEvent, clearInstallEvent } from "./rep-install.js?v=6.339";
import { getValidPosition } from "./rep-gps.js?v=6.339";

// نص واضح لكل mرحلة from mراحل تحديد Location
const locPhaseTxt = (i, n, ph) => ph === "net"
  ? "Locating from the network (faster, less accurate)..."
  : ph === "wait" ? "Getting the best possible location reading..."
  : `attempt ${i} from ${n} — Looking for a GPS signal. Stay in an open area if you can..`;
// في تطبيق أندرويد: نطلب إذن Location تاني قبل Try again
const askLocPerm = () => { try { if (window.AndroidNative && window.AndroidNative.askPermission) window.AndroidNative.askPermission(); } catch (e) {} };
import { $, $$, toast, openSheet, confirmBox, skeleton, empty, locBadge, chipInput, searchList } from "./rep-ui.js?v=6.339";
import { stripDr, parseDoctorRows, haversine, esc, dayKeyOf, weekStartOf, addDays, planDayKey, fmtDate, fmtShortDate, fmtTime, fmtDist, pct, normText, mapsLink, dayIndexInWeek, S } from "./shared-utils.js?v=6.339";
import { DAYS, VISIT_KIND, VISIT_TYPE, MATCH_RADIUS_M, LOC_STATUS, APP_ANDROID_OPEN, APP_ONLY_TITLE, APP_ONLY_MSG, APP_ONLY_EN, APP_BROWSER_MSG } from "./shared-constants.js?v=6.339";
import { hybridNative } from "./shared-native.js?v=6.339";
import { PASSWORD_MIN } from "./shared-password.js?v=6.339";
import { printReport, exportParts } from "./shared-reportkit.js?v=6.339";

// صورة Rep or الأحرف الorلى from اسmه
export function avatarHtml(rep, size = 40) {
  const st = `width:${size}px;height:${size}px;border-radius:50%;object-fit:cover;flex:none`;
  if (rep?.photo) return `<img src="${rep.photo}" alt="" style="${st}">`;
  const init = (rep?.name || "?").trim().split(/\s+/).slice(0, 2).map(w => w[0]).join("");
  return `<span class="avatar-fb" data-nt style="${st};display:inline-flex;align-items:center;justify-content:center;font-weight:800;font-size:${Math.round(size * .38)}px">${esc(init)}</span>`;
}
// يضغط الصورة ويصغّرها to mربع صغير بصيغة JPEG
function compressImage(file, size = 160) {
  return new Promise((res, rej) => {
    const img = new Image();
    img.onload = () => {
      const c = document.createElement("canvas"); c.width = c.height = size;
      const x = c.getContext("2d");
      const m = Math.min(img.width, img.height), sx = (img.width - m) / 2, sy = (img.height - m) / 2;
      x.drawImage(img, sx, sy, m, m, 0, 0, size, size);
      URL.revokeObjectURL(img.src);
      res(c.toDataURL("image/jpeg", .72));
    };
    img.onerror = () => rej(new Error("Could not read the image"));
    img.src = URL.createObjectURL(file);
  });
}



/* ===================== Today ===================== */
// v5.1: لو البيانات مش واصلة، بنقول السبب بدل سكلتون مالوش آخر
let diagTimer = null;
function diagHtml() {
  const src = state.sources || {}, err = state.errors || {};
  const rows = [["doctors", "d"], ["plans", "p"], ["visits", "v"]]
    .map(([n, k]) => `<div class="d-flex justify-content-between small"><span>${n}</span><b>${esc(src[k] || "no answer")}${err[k] ? " · " + esc(err[k]) : ""}</b></div>`).join("");
  return `<h6 class="text-danger mb-2">Data is not arriving</h6>
    <div class="small text-secondary mb-2">The app asked Firebase for the data and nothing came back. This is not your password and not your code — it is either the connection or the account link.</div>
    ${rows}
    <div class="small mt-2" style="opacity:.75">code ${esc(String(state.rep?.code || "-"))} · repId ${esc(String(state.repId || "-"))} · uid ${esc(String(state.uid || "-"))}</div>
    <button class="btn btn-soft btn-sm w-100 mt-2" id="today-retry"><i class="bi bi-arrow-clockwise ms-1"></i> Try again</button>`;
}
function mountDiag(el) {
  clearTimeout(diagTimer);
  diagTimer = setTimeout(() => {
    const box = el.querySelector("#today-diag");
    if (!box || (state.ready.p && state.ready.v && state.ready.d)) return;
    box.style.display = "block";
    box.innerHTML = diagHtml();
    const b = box.querySelector("#today-retry");
    if (b) b.onclick = () => { b.disabled = true; b.textContent = "Trying…"; refreshRepData().catch(() => {}).then(() => { try { b.disabled = false; b.textContent = "Try again"; } catch (e) {} }); };
  }, 6000);
}
export function viewToday(el) {
  const today = dayKeyOf();
  if (!state.ready.p || !state.ready.v || !state.ready.d) {
    el.innerHTML = skeleton(5) + `<div id="today-diag" class="pcard" style="display:none"></div>`;
    mountDiag(el);
    return;
  }
  const items = todayItems(today), done = visitedSet(), late = overdueItems(today);
  const doneToday = items.filter(i => done.has(i.dayKey + "|" + i.doctorId)).length;
  const unplannedToday = state.visits.filter(v => v.dayKey === today && v.kind === "unplanned");
  const lateToday = state.visits.filter(v => v.dayKey === today && v.kind === "late");
  const totalDone = doneToday + unplannedToday.length + lateToday.length;
  const p = pct(doneToday, items.length);
  const wk = weekStartOf(today), cur = getPlan(wk);
  const planNote = !cur ? "No plan for this week yet."
    : cur.status === "draft" ? "This week's plan is a draft and was not sent to the manager yet."
    : cur.status === "submitted" ? "Your plan was sent and is waiting for the manager's approval." : "";
  el.innerHTML = `
    <div class="pcard">
      <div class="d-flex justify-content-between align-items-center mb-2">
        <div><div class="fw-bold" style="color:var(--title)">${esc(fmtDate(today))}</div><small class="text-secondary">${esc(state.rep.name)}</small></div>
        <span class="badge-soft b-navy">${p}% achievement</span>
      </div>
      ${(can("actions", "print") || can("actions", "export")) ? `<div class="rep-tools no-print">
        ${can("actions", "print") ? `<button class="btn btn-soft btn-sm" id="t-print"><i class="bi bi-printer ms-1"></i> Print / PDF</button>` : ""}
        ${can("actions", "export") ? `<button class="btn btn-soft btn-sm" id="t-xls"><i class="bi bi-file-earmark-excel ms-1"></i> Excel</button>` : ""}
      </div>` : ""}
      <div class="progress mb-3"><div class="progress-bar" style="width:${p}%"></div></div>
      <div class="stat">
        <div><b>${items.length}</b><span>Planned</span></div>
        <div><b>${doneToday}</b><span>done</span></div>
        <div><b>${late.length}</b><span>Overdue</span></div>
      </div>
      ${planNote ? `<div class="warn-dup mt-3 d-block text-center p-2">${planNote} <a href="#plan" class="fw-bold">Open planning</a></div>` : ""}
    </div>
    ${can("actions", "unplanned") ? `<button class="btn btn-gold w-100 mb-3" id="btn-unplanned"><i class="bi bi-plus-circle ms-1"></i> Log an unplanned visit</button>` : ""}
    ${late.length ? `<div class="pcard late-box"><h6><i class="bi bi-exclamation-octagon text-danger me-1"></i>Overdue visits (${late.length})</h6>
      ${late.map(it => itemRow(it, false, true)).join("")}</div>` : ""}
    <div class="pcard"><h6>Today's visits</h6>
      ${items.length ? items.map(it => itemRow(it, done.has(it.dayKey + "|" + it.doctorId))).join("") : empty("bi-calendar2-x", "No planned visits today")}
    </div>
    ${(unplannedToday.length + lateToday.length) ? `<div class="pcard"><h6>Other visits you logged today (${unplannedToday.length + lateToday.length})</h6>
      ${[...unplannedToday, ...lateToday].map(v => `<div class="vitem done"><div class="av"><i class="bi bi-check2-circle"></i></div><div class="t"><b>${esc(v.doctorName)}</b><small>${esc(v.area)} · ${VISIT_KIND[v.kind]}${v.visitType === "double" ? " · double with " + esc(v.withManager) : ""} · ${fmtTime(v.deviceTime)}</small></div>${locBadge(v)}</div>`).join("")}</div>` : ""}`;
  const ub = $("#btn-unplanned", el); if (ub) ub.onclick = () => pickDoctorSheet(d => openVisitSheet(d, "unplanned", null));
  // Print / تصدير يوm Rep
  const todayParts = () => {
    const rec = state.visits.filter(v => v.dayKey === today).sort((a, b) => (a.deviceTime || "").localeCompare(b.deviceTime || ""));
    return [
      { name: "Visits you logged today", headers: ["Time", "Doctor", "Area", "Visit type", "Location status"],
        rows: rec.map(v => [fmtTime(v.deviceTime), v.doctorName, v.area || "", VISIT_KIND[v.kind] || "", LOC_STATUS[v.locationStatus]?.label || ""]) },
      { name: "Today's plan", headers: ["Doctor", "Specialty", "Area", "Status"],
        rows: items.map(it => [it.doctorName, it.specialty || "", it.area || "", done.has(it.dayKey + "|" + it.doctorId) ? "done" : "Not done"]) }
    ];
  };
  const tpb = $("#t-print", el); if (tpb) tpb.onclick = () => printReport({ title: "Rep day", sub: `${state.rep.name} · ${fmtDate(today)}`, meta: [`${totalDone} visits logged`, `Plan achievement ${p}%`], parts: todayParts(), brand: state.branding });
  const txb = $("#t-xls", el); if (txb) txb.onclick = () => exportParts({ filename: `day-${today}.xlsx`, parts: todayParts() });
  el.onclick = e => {
    const b = e.target.closest("[data-visit]"); if (!b) return;
    const doc = state.doctors.get(b.dataset.doc);
    if (!doc) return toast("This doctor is not in your list", "err");
    openVisitSheet(doc, b.dataset.kind, b.dataset.date);
  };
}
function itemRow(it, isDone, late) {
  const v = state.visits.find(x => x.planDate === it.dayKey && x.doctorId === it.doctorId);
  return `<button class="vitem ${isDone ? "done" : ""}" ${isDone ? "" : `data-visit="1" data-doc="${esc(it.doctorId)}" data-date="${it.dayKey}" data-kind="${late ? "late" : "planned"}"`}>
    <div class="av"><i class="bi ${isDone ? "bi-check2-circle" : "bi-person-badge"}"></i></div>
    <div class="t"><b>${esc(it.doctorName)}</b><small>${esc(it.specialty || "")} ${it.specialty ? "·" : ""} ${esc(it.area || "")}${late ? " · " + esc(fmtShortDate(it.dayKey)) : ""}</small></div>
    ${isDone && v ? locBadge(v) : `<span class="badge-soft ${late ? "b-danger" : "b-secondary"}">${late ? "Overdue" : "Not done"}</span>`}</button>`;
}

/* ============ Pick a doctor (for an unplanned visit / plan) ============ */
function pickDoctorSheet(onPick, { title = "Pick a doctor", exclude = new Set(), marks = {} } = {}) {
  const areas = [...new Set([...state.doctors.values()].map(d => S(d.area)).filter(Boolean))].filter(a => areaAllowed(a)).sort();
  openSheet(`<h5 class="fw-bold mb-3" style="color:var(--title)">${title}</h5>
    <div class="row g-2 mb-2"><div class="col-8"><input id="pk-q" class="form-control" placeholder="Search by name..."></div>
    <div class="col-4"><select id="pk-a" class="form-select"><option value="">All areas</option>${areas.map(a => `<option>${esc(a)}</option>`).join("")}</select></div></div>
    <div id="pk-list"></div>`, (sh, close) => {
    const draw = () => {
      const q = normText($("#pk-q", sh).value), a = $("#pk-a", sh).value;
      const list = [...state.doctors.values()].filter(d => (!a || d.area === a) && (!q || normText(d.name).includes(q)) && !exclude.has(d.id))
        .sort((x, y) => S(x.name).localeCompare(S(y.name), "ar")).slice(0, 80);
      $("#pk-list", sh).innerHTML = list.length ? list.map(d => `<button class="vitem" data-id="${esc(d.id)}"><div class="av"><i class="bi bi-person"></i></div>
        <div class="t"><b>${esc(d.name)}</b><small>${esc(d.specialty || "")} ${d.specialty ? "·" : ""} ${esc(d.area)}</small></div>${marks[d.id] ? `<span class="warn-dup">${marks[d.id]}</span>` : ""}</button>`).join("")
        : empty("bi-search", state.doctors.size ? "No results" : "Add doctors from the Doctors tab first.");
    };
    sh.addEventListener("input", draw); draw();
    $("#pk-list", sh).addEventListener("click", e => {
      const b = e.target.closest("[data-id]"); if (!b) return;
      close(); onPick(state.doctors.get(b.dataset.id));
    });
  });
}

/* ===================== Log a visit ===================== */
export function openVisitSheet(doctor, kind, planDate) {
  openSheet(`
    <div class="d-flex align-items-center gap-3 mb-3"><div class="av vitem" style="width:48px;height:48px;padding:0;justify-content:center;border:0"><i class="bi bi-person-badge"></i></div>
      <div><div class="fw-bold fs-5" style="color:var(--title)">${esc(doctor.name)}</div>
      <small class="text-secondary">${esc(doctor.specialty || "")}</small></div>
      <span class="badge-soft b-navy ms-auto me-0" style="margin-right:auto">${VISIT_KIND[kind]}</span></div>
    <div class="mb-2 small"><i class="bi bi-geo-alt text-warning"></i> ${esc(doctor.area)}${doctor.address ? " - " + esc(doctor.address) : ""}</div>
    ${doctor.refLocation ? "" : `<div class="small text-secondary mb-2"><i class="bi bi-info-circle"></i> This is the first logged visit: your current location becomes the clinic reference location.</div>`}
    ${hybridNative ? "" : (state.rep && state.rep.allowBrowserVisits
      ? `<div class="alert alert-warning py-2 small" dir="rtl" style="text-align:right"><b>مصدر غير متحقق</b><br>${esc(APP_BROWSER_MSG)}</div>`
      : `<div class="alert alert-warning py-2 small" dir="rtl" style="text-align:right"><b>${esc(APP_ONLY_TITLE)}</b><br>${esc(APP_ONLY_MSG)}<div class="mt-1"><a class="fw-bold" href="${APP_ANDROID_OPEN}">افتح التطبيق</a></div></div>`)}
    <div class="loc-card mt-2" id="f-loc"><div class="loc-ic"><i class="bi bi-geo-alt"></i></div>
      <div class="loc-t"><b id="loc-h">Your current location</b><small id="loc-s">Tap the button to capture your location. It is captured only at that moment.</small></div>
      <button type="button" class="btn btn-navy btn-sm" id="loc-go"><i class="bi bi-crosshair ms-1"></i> Locate me</button></div>
    <label class="form-label fw-bold mt-3">Visit type</label>
    <div class="seg" id="f-type"><button type="button" data-t="single" class="active">Single</button><button type="button" data-t="double">Double (with a manager)</button></div>
    <div id="f-mgr-wrap" style="display:none">
      <label class="form-label fw-bold">The manager who was with you <span class="text-danger">*</span></label>
      <input id="f-mgr" class="form-control" autocomplete="off" placeholder="Search and select a manager">
      <div id="f-mgr-status" class="small text-secondary mt-1" role="status"></div>
    </div>
    <label class="form-label fw-bold mt-3">Products presented</label><div id="f-prod"></div><div id="f-product-status" class="small text-secondary mt-1" role="status"></div>
    <label class="form-label fw-bold mt-3">Samples given</label><div id="f-samp"></div>
    <label class="form-label fw-bold mt-3">Visit notes <span class="text-danger">*</span></label>
    <textarea id="f-notes" class="form-control" rows="3" maxlength="2000" placeholder="Write a visit summary (required)"></textarea>
    <div id="f-msg" class="mt-3"></div>
    <button class="btn btn-gold w-100 mt-3" id="f-save"><i class="bi bi-check2-circle ms-1"></i> Visit done</button>
    <div class="small text-secondary text-center mt-2">Your location is captured only when you tap Locate or save the visit. You are not tracked afterwards. A saved visit cannot be edited.</div>`,
    (sh, close) => {
      const prod = chipInput($("#f-prod", sh), { placeholder: "Search current products", extra: () => state.products, catalogOnly: true, productKey: productNameKey });
      const samp = chipInput($("#f-samp", sh), { placeholder: "Sample and quantity, e.g. Amoxicillin × 3", suggestionsKey: "pt_samples" });
      const btn = $("#f-save", sh), msg = $("#f-msg", sh);
      let vType = "single";
      const mgrWrap = $("#f-mgr-wrap", sh), mgrSel = $("#f-mgr", sh);
      let managerKey = "";
      mgrSel.addEventListener("input", () => { managerKey = ""; mgrSel.classList.remove("pl-ok"); });
      const managerList = searchList(mgrSel, () => state.managers.map(m => m.name), n => {
        const picked = state.managers.find(m => m.name === n);
        if (picked) { managerKey = managerValue(picked); mgrSel.value = picked.name; mgrSel.classList.add("pl-ok"); }
      }, { max: 100, emptyText: "No matching active managers", normalize: managerNameKey });
      const updateLists = () => {
        if (!sh.isConnected) { unlisten(); return; }
        const active = state.managers.find(m => managerValue(m) === managerKey);
        if (managerKey && !active) { managerKey = ""; mgrSel.value = ""; mgrSel.classList.remove("pl-ok"); }
        if (active) mgrSel.value = active.name;
        $("#f-mgr-status", sh).textContent = state.managerDirectoryReady ? (state.managers.length ? "" : "No active managers or supervisors are available.") : "Current manager list is unavailable. Check your connection.";
        $("#f-product-status", sh).textContent = state.productsReady ? (state.products.length ? "" : "No active products are available.") : "Current product list is unavailable.";
        if (document.activeElement === mgrSel) managerList.refresh();
        prod.refresh();
      };
      const unlisten = subscribe(updateLists); updateLists();
      $$("#f-type button", sh).forEach(b => b.onclick = () => {
        vType = b.dataset.t;
        $$("#f-type button", sh).forEach(x => x.classList.toggle("active", x === b));
        mgrWrap.style.display = vType === "double" ? "" : "none";
      });
      let fix = null, fixAt = 0;
      const saveAttempt = {};
      const card = $("#f-loc", sh), lh = $("#loc-h", sh), ls = $("#loc-s", sh), lgo = $("#loc-go", sh);
      lgo.onclick = async () => {
        lgo.disabled = true; card.className = "loc-card mt-2 busy"; lh.textContent = "Locating..."; ls.style.display = "";
        askLocPerm(); await new Promise(r => setTimeout(r, window.AndroidNative ? 900 : 0));
        try {
          const p = await getValidPosition((i, n, ph) => { ls.style.display = ""; ls.textContent = locPhaseTxt(i, n, ph); });
          fix = p; fixAt = Date.now();
          // للfromدوب: Confirm فقط. الدقة والmسافة لا تظهر,  والmطابقة تُحسب وتُSave داخليًا عند الSave
          // v2.99: موقع متزيّف = تحذير مش منع، والزيارة تتسجل وتتعلم للمراجعة
          const mockWarn = !!(p.mockWarn || p.nativeFacts?.mock || p.nativeFacts?.selected);
          card.className = mockWarn ? "loc-card warn" : "loc-card ok";
          lh.textContent = mockWarn ? "Location captured (mock location is on)" : "Location captured";
          ls.textContent = mockWarn ? "Mock location is switched on. Turn it off for an accurate location. You can still save this visit; it is saved and flagged for review." : p.lowAccuracy ? "Location accuracy is weak; the manager will see an alert." : "";
          ls.style.display = (mockWarn || p.lowAccuracy) ? "" : "none";
          lgo.innerHTML = '<i class="bi bi-arrow-repeat ms-1"></i> Refresh';
        } catch (e) { fix = null; card.className = "loc-card bad"; lh.textContent = "Could not get the location"; ls.style.display = ""; ls.textContent = authErrorText(e); lgo.innerHTML = '<i class="bi bi-crosshair ms-1"></i> Locate again'; }
        lgo.disabled = false;
      };
      btn.onclick = async () => {
        const notes = $("#f-notes", sh).value.trim();
        if (!notes) { msg.innerHTML = `<div class="alert alert-danger py-2 mb-0">Visit notes are required</div>`; $("#f-notes", sh).focus(); return; }
        const manager = vType === "double" && (state.managers.find(m => managerValue(m) === managerKey) || state.managers.find(m => managerNameKey(m.name) === managerNameKey(mgrSel.value)));
        if (vType === "double" && !manager) { msg.innerHTML = `<div class="alert alert-danger py-2 mb-0">Pick a manager from the current list.</div>`; mgrSel.focus(); return; }
        btn.disabled = true; msg.innerHTML = "";
        try {
          const pos = (fix && Date.now() - fixAt < 120000) ? fix : await getValidPosition((i, n, ph) => { btn.innerHTML = `<span class="spinner-border spinner-border-sm ms-1"></span> ${locPhaseTxt(i, n, ph)}`; });
          btn.innerHTML = `<span class="spinner-border spinner-border-sm ms-1"></span> Saving...`;
          const products = prod.get(), samples = samp.get();
          const r = await saveVisit({ doctor, kind, planDate, products, samples, notes, pos, visitType: vType, withManagerKey: manager ? managerValue(manager) : "", saveAttempt });
          samp.remember();
          close();
          const txt = r.mock ? "Visit saved. Mock location was on, so the visit is flagged for review." : r.lowAccuracy ? "Visit saved. Accuracy is weak and the manager will see it." :
            r.locationStatus === "reference" ? "Visit saved and the clinic reference location was recorded." :
            r.locationStatus === "matched" ? "Visit saved. Location matches." : "Visit saved. Location does not match.";
          toast(r.queued ? "Visit not yet confirmed. Keep the app open until it syncs." : txt, (r.mock || r.locationStatus === "mismatch") ? "err" : "ok", 5000);
        } catch (e) {
          if (e && e.code === "visit-app-only") {
            msg.innerHTML = `<div class="alert alert-danger py-3 mb-0" dir="rtl" style="text-align:right">
              <b>${esc(APP_ONLY_TITLE)}</b><br>${esc(APP_ONLY_MSG)}
              <div class="mt-2" dir="ltr" style="font-size:.85em;opacity:.85;text-align:left">${esc(APP_ONLY_EN)}</div>
              <a class="btn btn-navy btn-sm mt-2" href="${APP_ANDROID_OPEN}">افتح تطبيق Sernova Track</a></div>`;
          } else {
            msg.innerHTML = `<div class="alert alert-danger py-2 mb-0">${esc(authErrorText(e))}</div>`;
          }
          btn.disabled = false; btn.innerHTML = `<i class="bi bi-arrow-repeat ms-1"></i> Try again`;
        }
      };
    });
}

/* ===================== Weekly planning ===================== */
const pv = { week: "cur", day: "sat", days: null, key: null, dirty: false, shifts: {} };
export function viewPlan(el) {
  if (!state.ready.p || !state.ready.d) { el.innerHTML = skeleton(5); return; }
  const today = dayKeyOf(), cur = weekStartOf(today), ws = pv.week === "cur" ? cur : addDays(cur, 7);
  const saved = getPlan(ws), locked = saved && saved.status !== "draft";
  const removed = pv.hadSaved && !saved && state.sources.p === "server";
  if (pv.repId !== state.repId || pv.key !== ws || removed || !pv.dirty || locked) {
    pv.repId = state.repId;
    pv.key = ws; pv.dirty = false;
    pv.days = {}; pv.shifts = {};
    DAYS.forEach(({ key }) => {
      const visits = saved?.days?.[key];
      pv.days[key] = Array.isArray(visits) ? visits.map(x => ({ ...x })) : [];
      pv.shifts[key] = {};
      for (const shift of ["AM", "PM"]) pv.shifts[key][shift] = { ...(saved?.shifts?.[key]?.[shift] || {}) };
    });
  }
  pv.hadSaved = !!saved || (pv.hadSaved && state.sources.p !== "server");
  const dayDoctorCount = {}; // لتحذير التكرار
  DAYS.forEach(d => pv.days[d.key].forEach(x => dayDoctorCount[x.doctorId] = (dayDoctorCount[x.doctorId] || 0) + 1));
  const total = DAYS.reduce((s, d) => s + pv.days[d.key].length, 0);
  const list = pv.days[pv.day];
  const shiftFields = [["startTime", "Start time", "time"], ["startPoint", "Start point", "text"]];
  el.innerHTML = `
    <div class="pcard">
      <div class="seg"><button data-w="cur" class="${pv.week === "cur" ? "active" : ""}">This week</button><button data-w="next" class="${pv.week === "next" ? "active" : ""}">Next week</button></div>
      <div class="rep-tools no-print">
        <button class="btn btn-soft btn-sm" id="pl-print"><i class="bi bi-printer ms-1"></i> Print plan</button>
        <button class="btn btn-soft btn-sm" id="pl-xls"><i class="bi bi-file-earmark-excel ms-1"></i> Excel</button>
      </div>
      <div class="d-flex justify-content-between align-items-center mb-2">
        <div class="small text-secondary">from ${esc(fmtShortDate(ws))} to ${esc(fmtShortDate(addDays(ws, 5)))} (Friday off)</div>
        ${saved ? (saved.status === "approved" ? `<span class="badge-soft b-success">Approved by the manager</span>` : saved.partiallyApproved ? `<span class="badge-soft b-gold">Partially approved${saved.approvedCount ? ` (${saved.approvedCount})` : ""}</span>` : saved.status === "submitted" ? `<span class="badge-soft b-gold">Waiting for manager approval</span>` : `<span class="badge-soft b-secondary">Draft</span>`) : `<span class="badge-soft b-secondary">Not saved</span>`}
      </div>
      ${saved && ((saved.rejectedDays || []).length || (saved.rejectedVisitIds || []).length) ? `<div class="warn-dup d-block mb-2">Returned for editing: ${esc((saved.rejectedDays || []).map(k => (DAYS.find(d => d.key === k)?.name || k)).join(", ") || "some visits")}. Fix it and submit again.</div>` : ""}
      <div class="d-flex flex-wrap gap-2 align-items-center mb-2">
        <span class="badge-soft b-navy">Opened at ${esc(saved && saved.openedAt ? fmtTime(saved.openedAt) : "—")}</span>
        <span class="badge-soft b-navy">Closed / submitted at ${esc(saved && (saved.closedAt || saved.submittedAt) ? fmtTime(saved.closedAt || saved.submittedAt) : "—")}</span>
        ${!locked ? `<button class="btn btn-soft btn-sm" id="pl-open"><i class="bi bi-folder2-open ms-1"></i> Open plan</button>` : ""}
      </div>
      ${locked ? (saved.status === "approved"
        ? `<div class="alert alert-success py-2 small"><i class="bi bi-check-circle-fill ms-1"></i> Your manager approved this plan. Ask them to reopen it if you need to make changes.</div>`
        : `<div class="alert alert-warning py-2 small"><span>The plan is locked after sending. Editing is available after the manager reviews it.</span></div>`) : ""}
      <div class="daytabs">${DAYS.map((d, i) => `<button class="daytab ${pv.day === d.key ? "active" : ""}" data-d="${d.key}">${d.name}<small>${esc(fmtShortDate(planDayKey(ws, i)))} <span class="cnt">${pv.days[d.key].length}</span></small></button>`).join("")}</div>
      <div class="row g-2 my-2">${["AM", "PM"].map(shift => `<fieldset class="col-12 col-sm-6"><div class="plan-shift"><legend>${shift} <small>${list.filter(x => x.shift === shift).length} visits</small></legend><div class="row g-2">${shiftFields.map(([key, label, type]) => `<div class="col-6"><label class="form-label small mb-1" for="pl-${shift}-${key}">${label}</label><input class="form-control form-control-sm" id="pl-${shift}-${key}" data-shift-field="${shift}:${key}" type="${type}" ${type === "text" ? 'maxlength="160"' : ''} value="${esc(pv.shifts[pv.day][shift][key] || "")}" ${locked ? "readonly" : ""}></div>`).join("")}</div></div></fieldset>`).join("")}</div>
      <div class="d-flex justify-content-between align-items-center mb-2"><b style="color:var(--title)">Visits ${DAYS.find(d => d.key === pv.day).name}</b><span class="badge-soft b-navy">${list.length} visits</span></div>
      <div id="pl-list">${list.length ? list.map((x, i) => `<div class="vitem plan-item"><div class="av">${i + 1}</div>
        <div class="t"><b>${esc(x.doctorName)}</b><small>${esc(x.specialty || "")} ${x.specialty ? "·" : ""} ${esc(x.area || "")}</small>${dayDoctorCount[x.doctorId] > 1 ? `<br><span class="warn-dup">repeated this week (${dayDoctorCount[x.doctorId]} times)</span>` : ""}</div>
        ${locked ? `<span class="small">${esc(x.shift || "—")}${saved?.status === "approved" && saved.approvedVisits && !saved.approvedVisits[pv.day]?.includes(x.doctorId) ? " · Not approved" : ""}${(saved && ((saved.approvedDays || []).includes(pv.day) || (saved.approvedVisitIds || []).includes(pv.day + "|" + x.doctorId))) ? ' <span class="badge-soft b-success">Approved ✓</span>' : ""}</span>` : `<div class="plan-ctrls"><select class="form-select form-select-sm plan-shift-sel" data-visit-shift="${i}" aria-label="Shift"><option value="" ${!x.shift ? "selected" : ""}>Shift</option><option ${x.shift === "AM" ? "selected" : ""}>AM</option><option ${x.shift === "PM" ? "selected" : ""}>PM</option></select><button class="btn btn-soft btn-sm" data-up="${i}" title="Move up" aria-label="Move up" ${i === 0 ? "disabled" : ""}><i class="bi bi-arrow-up"></i></button>
        <button class="btn btn-soft btn-sm" data-dn="${i}" title="Move down" aria-label="Move down" ${i === list.length - 1 ? "disabled" : ""}><i class="bi bi-arrow-down"></i></button>
        <button class="btn btn-soft btn-sm text-danger" data-rm="${i}" title="Remove" aria-label="Remove"><i class="bi bi-trash"></i></button></div>`}</div>`).join("") : empty("bi-calendar-plus", "No visits on this day")}</div>
      ${locked ? "" : `<button class="btn btn-navy w-100 mt-2" id="pl-add"><i class="bi bi-plus-lg ms-1"></i> Add a doctor to this day</button>`}
      ${(() => {
        // نفس الشاشة فيها الزيارات المسجّلة فعلًا في اليوم ده والمسافة من الزيارة اللي قبلها
        const dk = planDayKey(ws, DAYS.findIndex(d => d.key === pv.day));
        const logged = (state.visits || []).filter(v => v.dayKey === dk).sort((a, b) => String(a.deviceTime || "").localeCompare(String(b.deviceTime || "")));
        return `<div class="plan-logged"><b style="color:var(--title)">Visits logged on this day</b>
          ${logged.length ? logged.map((v, i) => {
            const prev = i > 0 ? logged[i - 1] : null;
            const km = prev && Number.isFinite(v.lat) && Number.isFinite(prev.lat) ? haversine(prev.lat, prev.lng, v.lat, v.lng) : null;
            return `<div class="vitem done"><div class="av"><i class="bi bi-check2"></i></div>
              <div class="t"><b>${esc(v.doctorName)}</b><small>${esc(v.area || "")} · ${fmtTime(v.deviceTime)}${v.visitType === "double" ? " · double" : ""}${km != null && Number.isFinite(km) ? ` · ${(km / 1000).toFixed(1)} km from the previous visit` : ""}</small></div></div>`;
          }).join("") : `<div class="small text-secondary">No visits logged on this day yet.</div>`}</div>`;
      })()}
    </div>
    ${locked ? "" : `<div class="d-flex gap-2"><button class="btn btn-soft flex-fill py-3" id="pl-draft">Save as draft</button>
      <button class="btn btn-gold flex-fill py-3" id="pl-submit"><i class="bi bi-send ms-1"></i> Submit plan (${total})</button></div>`}`;
  const redraw = () => viewPlan(el);
  const planPart = () => ({ name: "Weekly plan", headers: ["Today", "Date", "Visits", "Doctors"],
    rows: DAYS.map((d, i) => [d.name, planDayKey(ws, i), pv.days[d.key].length, pv.days[d.key].map((x, n) => `${n + 1}. ${x.doctorName}${x.area ? " - " + x.area : ""}`).join(" | ") || "—"]) });
  $("#pl-print", el).onclick = () => printReport({ title: "Weekly plan", sub: `${state.rep.name} · from ${fmtShortDate(ws)} to ${fmtShortDate(addDays(ws, 5))}`, meta: [`${total} visits`, saved ? (saved.status === "approved" ? "Approved" : saved.status === "submitted" ? "Waiting for approval" : "Draft") : "Not saved"], parts: [planPart()], brand: state.branding });
  $("#pl-xls", el).onclick = () => exportParts({ filename: `plan-${ws}.xlsx`, parts: [planPart()] });
  $$(".seg button", el).forEach(b => b.onclick = () => { if (pv.dirty && !confirm("You have unsaved changes. Discard them?")) return; pv.week = b.dataset.w; pv.days = null; pv.dirty = false; redraw(); });
  const openBtn = $("#pl-open", el);
  if (openBtn) openBtn.onclick = async () => {
    if (!saved) return toast("Add your visits and save a draft first, then the plan file opens.", "inf");
    openBtn.disabled = true;
    try { await markPlanOpened(ws, pv.day); toast("Plan opened. The open time is recorded.", "ok"); pv.days = null; redraw(); }
    catch (e) { toast(authErrorText(e), "err"); openBtn.disabled = false; }
  };
  $$(".daytab", el).forEach(b => b.onclick = () => {
    pv.day = b.dataset.d; redraw();
    if (saved && saved.status === "draft") markPlanOpened(ws, b.dataset.d).catch(() => {});
  });
  if (locked) return;
  $$("[data-shift-field]", el).forEach(input => input.oninput = () => {
    const [shift, key] = input.dataset.shiftField.split(":"); pv.shifts[pv.day][shift][key] = input.value; pv.dirty = true;
  });
  $$("[data-visit-shift]", el).forEach(input => input.onchange = () => {
    list[Number(input.dataset.visitShift)].shift = input.value; pv.dirty = true; redraw();
  });
  $("#pl-add", el).onclick = () => {
    const inDay = new Set(list.map(x => x.doctorId));
    const marks = {}; Object.keys(dayDoctorCount).forEach(k => marks[k] = "added this week");
    pickDoctorSheet(async d => {
      if (dayDoctorCount[d.id] && !(await confirmBox(`Doctor "${esc(d.name)}" already added this week. Add it again?`, "Add"))) return;
      pv.days[pv.day].push({ doctorId: d.id, doctorName: d.name, area: d.area, specialty: d.specialty || "" }); pv.dirty = true; redraw();
    }, { title: "Add a doctor to the plan", exclude: inDay, marks });
  };
  $("#pl-list", el).addEventListener("click", e => {
    const b = e.target.closest("button"); if (!b) return; const L = pv.days[pv.day];
    if (b.dataset.rm !== undefined) L.splice(+b.dataset.rm, 1);
    else if (b.dataset.up !== undefined) { const i = +b.dataset.up; [L[i - 1], L[i]] = [L[i], L[i - 1]]; }
    else if (b.dataset.dn !== undefined) { const i = +b.dataset.dn; [L[i + 1], L[i]] = [L[i], L[i + 1]]; }
    else return;
    pv.dirty = true; redraw();
  });
  const doSave = async submit => {
    if (submit) {
      if (!total) return toast("Add at least one visit before sending.", "err");
      if (!(await confirmBox("Send the plan to the manager? You cannot change or recall it. Only the manager can return it for editing.", "Send for approval"))) return;
    }
    try { await savePlan(ws, pv.days, submit, pv.shifts); pv.dirty = false; pv.days = null; toast(submit ? "The plan was sent to the manager for approval" : "Draft saved", "ok"); }
    catch (e) { toast(authErrorText(e), "err"); }
  };
  $("#pl-draft", el).onclick = () => doSave(false);
  $("#pl-submit", el).onclick = () => doSave(true);
}

/* ===================== Doctors ===================== */
const dv = { q: "" };
export function viewDoctors(el) {
  if (!state.ready.d) { el.innerHTML = skeleton(5); return; }
  el.innerHTML = `<div class="pcard"><div class="d-flex gap-2 mb-3"><input id="dq" class="form-control" placeholder="Search by name or area..." value="${esc(dv.q)}">
    ${"" /* Adding and importing doctors was removed: doctors come from the admin screen only. */}
    ${can("actions", "print") ? `<button class="btn btn-soft no-print" id="d-print" style="white-space:nowrap" title="Print / PDF"><i class="bi bi-printer"></i></button>` : ""}
    ${can("actions", "export") ? `<button class="btn btn-soft no-print" id="d-xls" style="white-space:nowrap" title="Export Excel"><i class="bi bi-file-earmark-excel"></i></button>` : ""}</div><div id="dlist"></div></div>`;
  const draw = () => {
    const q = normText(dv.q);
    const L = [...state.doctors.values()].filter(d => !q || normText(d.name).includes(q) || normText(d.area).includes(q)).sort((a, b) => S(a.name).localeCompare(S(b.name), "ar"));
    el._L = L;
    $("#dlist", el).innerHTML = (L.length ? `<div class="small text-secondary mb-2">${L.length} Doctor${L.length === 1 ? "" : "s"}</div>` : "") + (L.length ? L.map(d => `<button class="vitem" data-id="${esc(d.id)}"><div class="av"><i class="bi bi-person-badge"></i></div>
      <div class="t"><b>${esc(d.name)}</b><small>${esc(d.specialty || "")} ${d.specialty ? "·" : ""} ${esc(d.area)}</small></div>
      ${d.refLocation ? '<span class="badge-soft b-gold"><i class="bi bi-pin-map"></i> Reference</span>' : ""}</button>`).join("") : empty("bi-people", "No doctors. Doctors are assigned by the manager."));
  };
  draw();
  $("#dq", el).oninput = e => { dv.q = e.target.value; draw(); };
  // mفيش Add or استيراد from Rep app
  const dPart = () => ({ name: "My doctors", headers: ["Doctor", "Specialty", "Area", "Phone", "Address", "Reference location"],
    rows: (el._L || []).map(d => [d.name, d.specialty || "", d.area || "", d.phone || "", d.address || "", d.refLocation ? "Recorded" : "Not recorded"]) });
  const dpb = $("#d-print", el); if (dpb) dpb.onclick = () => printReport({ title: "My doctors", sub: `${state.rep.name} · ${(el._L || []).length} Doctor`, meta: [dv.q ? `Search: ${dv.q}` : "All doctors"], parts: [dPart()], brand: state.branding });
  const dxb = $("#d-xls", el); if (dxb) dxb.onclick = () => exportParts({ filename: `my-doctors-${dayKeyOf()}.xlsx`, parts: [dPart()] });
  $("#dlist", el).addEventListener("click", e => { const b = e.target.closest("[data-id]"); if (b) doctorForm(state.doctors.get(b.dataset.id)); });
}
function loadSheetJS() {
  if (window.XLSX) return Promise.resolve();
  return new Promise((res, rej) => { const s = document.createElement("script"); s.src = "https://cdn.sheetjs.com/xlsx-0.20.3/package/dist/xlsx.full.min.js"; s.onload = res; s.onerror = () => rej(new Error("An internet connection is needed to read the Excel file.")); document.head.appendChild(s); });
}
function importForm() {
  let parsed = null;
  openSheet(`<h5 class="fw-bold mb-2" style="color:var(--title)">Upload my doctors from Excel</h5>
    <p class="small text-secondary">A file with columns: Doctor name and Area (required), Specialty, Address, Phone. All doctors are saved under your name only.</p>
    <input type="file" id="im-file" class="form-control mb-2" accept=".xlsx,.xls,.csv"><div id="im-prev"></div>
    <button class="btn btn-gold w-100 mt-2" id="im-ok" disabled>Save</button>`,
    (sh, close) => {
      $("#im-file", sh).onchange = async e => {
        const f = e.target.files[0]; if (!f) return;
        try {
          await loadSheetJS();
          const wb = /\.csv$/i.test(f.name) ? XLSX.read(await f.text(), { type: "string" }) : XLSX.read(await f.arrayBuffer(), { type: "array" });
          const rows = XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]], { header: 1, defval: "", raw: false });
          parsed = parseDoctorRows(rows, new Set([...state.doctors.values()].map(d => d.key || d.id)));
        } catch (x) { $("#im-prev", sh).innerHTML = `<div class="alert alert-danger py-2">${esc(x.message || "Could not read the file")}</div>`; return; }
        if (parsed.error) { $("#im-prev", sh).innerHTML = `<div class="alert alert-danger py-2">${esc(parsed.error)}</div>`; return; }
        const c = s => parsed.items.filter(i => i.state === s).length, ok = c("ok");
        $("#im-prev", sh).innerHTML = `<div class="small">Ready <b>${ok}</b> · Missing <b>${c("incomplete")}</b> · Repeated <b>${c("dupfile") + c("dupdb")}</b></div>`;
        $("#im-ok", sh).disabled = !ok; $("#im-ok", sh).textContent = `Save ${ok} Doctor`;
      };
      $("#im-ok", sh).onclick = async () => {
        const b = $("#im-ok", sh); b.disabled = true;
        try { const r = await importMyDoctors(parsed.items, (d, t) => b.textContent = `Saving ${d}/${t}`); close(); toast(`Saved ${r.saved} Doctor` + (r.skipped ? ` (Skipped ${r.skipped})` : ""), "ok"); }
        catch (e) { toast(authErrorText(e), "err"); b.disabled = false; }
      };
    });
}
// v3.2: المندوب مبقاش يضيف أو يعدّل أطباء (القواعد بترفض). الشاشة دي عرض للقراءة بس.
function doctorForm(d) {
  if (!d) return;
  openSheet(`<h5 class="fw-bold mb-3" style="color:var(--title)">${esc(d.name)}</h5>
    <div class="small text-secondary mb-1">${esc(d.specialty || "")}${d.specialty ? " · " : ""}${esc(d.area || "")}</div>
    ${d.address ? `<div class="small mb-1"><i class="bi bi-geo-alt"></i> ${esc(d.address)}</div>` : ""}
    ${d.phone ? `<div class="small mb-1"><i class="bi bi-telephone"></i> ${esc(d.phone)}</div>` : ""}
    <div class="small text-secondary mt-2"><i class="bi bi-lock"></i> Doctor details are managed by the manager.</div>
    ${d.refLocation ? '<div class="small text-secondary mt-2"><i class="bi bi-pin-map"></i> The clinic reference location is recorded and only the manager can change it.</div>' : ""}
    <div class="d-flex gap-2 mt-3"><button class="btn btn-soft flex-fill" data-close>Close</button><button class="btn btn-soft text-danger" id="df-del" title="Remove from my list"><i class="bi bi-trash"></i></button></div>`,
    (sh, close) => {
      const del = $("#df-del", sh);
      if (del) del.onclick = async () => { if (await confirmBox("Remove this doctor from your list? Their visit history is kept.", "Delete", true)) { try { await removeDoctor(d.id); close(); toast("Deleted", "ok"); } catch (e) { toast(authErrorText(e), "err"); } } };
    });
}

/* ===================== History ===================== */
const hv = { range: "week" };
export function viewHistory(el) {
  if (!state.ready.v) { el.innerHTML = skeleton(5); return; }
  const today = dayKeyOf(), from = { today, week: weekStartOf(today), month: today.slice(0, 8) + "01", all: "0000" }[hv.range];
  const L = state.visits.filter(v => v.dayKey >= from);
  el.innerHTML = `<div class="pcard"><div class="seg">${[["today", "Today"], ["week", "Week"], ["month", "Month"], ["all", "All"]].map(([k, t]) => `<button data-r="${k}" class="${hv.range === k ? "active" : ""}">${t}</button>`).join("")}</div>
    <div class="rep-tools no-print">
      <button class="btn btn-soft btn-sm" id="h-print"><i class="bi bi-printer ms-1"></i> Print / PDF</button>
      <button class="btn btn-soft btn-sm" id="h-xls"><i class="bi bi-file-earmark-excel ms-1"></i> Excel</button>
    </div>
    <div class="small text-secondary mb-2">${L.length} visits</div>
    ${L.length ? L.map(v => `<button class="vitem" data-id="${v.id}"><div class="av"><i class="bi bi-clipboard2-check"></i></div>
      <div class="t"><b>${esc(v.doctorName)}</b><small>${esc(fmtShortDate(v.dayKey))} · ${fmtTime(v.deviceTime)} · ${VISIT_KIND[v.kind]}${v.visitType === "double" ? " · double with " + esc(v.withManager) : ""}</small></div>${locBadge(v)}</button>`).join("") : empty("bi-clock-history", "No visits in this period")}</div>`;
  $$(".seg button", el).forEach(b => b.onclick = () => { hv.range = b.dataset.r; viewHistory(el); });
  const hPart = () => ({ name: "My visits", headers: ["Date", "Time", "Doctor", "Area", "Visit type", "Location status", "GPS accuracy (m)", "Distance (m)", "Notes"],
    rows: L.map(v => [v.dayKey, fmtTime(v.deviceTime), v.doctorName, v.area || "", VISIT_KIND[v.kind] || "", LOC_STATUS[v.locationStatus]?.label || "", v.accuracy ?? "", v.refDistance != null ? Math.round(v.refDistance) : "", v.notes || ""]) });
  $("#h-print", el).onclick = () => printReport({ title: "My visit log", sub: `${state.rep.name} · from ${fmtShortDate(from === "0000" ? L[L.length - 1]?.dayKey || today : from)} to ${fmtShortDate(today)}`, meta: [`${L.length} visits`], parts: [hPart()], brand: state.branding });
  $("#h-xls", el).onclick = () => exportParts({ filename: `my-visits-${today}.xlsx`, parts: [hPart()] });
  $$(".vitem", el).forEach(b => b.onclick = () => {
    const v = state.visits.find(x => x.id === b.dataset.id); if (!v) return;
    openSheet(`<h5 class="fw-bold" style="color:var(--title)">${esc(v.doctorName)}</h5>
      <div class="mb-2">${locBadge(v)} <span class="badge-soft b-navy">${VISIT_KIND[v.kind]}</span> <span class="badge-soft b-gold">${VISIT_TYPE[v.visitType] || VISIT_TYPE.single}${v.visitType === "double" && v.withManager ? " with " + esc(v.withManager) : ""}</span></div>
      <table class="table table-sm"><tbody>
      <tr><th>Area</th><td>${esc(v.area)}</td></tr><tr><th>Time</th><td>${esc(fmtShortDate(v.dayKey))} ${fmtTime(v.deviceTime)}</td></tr>
      <tr><th>Distance from the clinic</th><td>${fmtDist(v.refDistance)}</td></tr><tr><th>GPS accuracy</th><td>${v.accuracy} m</td></tr>
      <tr><th>Products</th><td>${esc((v.products || []).join(",  ") || "—")}</td></tr><tr><th>Samples</th><td>${esc((v.samples || []).join(",  ") || "—")}</td></tr>
      <tr><th>Notes</th><td>${esc(v.notes)}</td></tr></tbody></table>
      <a class="btn btn-navy w-100" target="_blank" rel="noopener" href="${mapsLink(v.lat, v.lng)}"><i class="bi bi-geo-alt ms-1"></i> Open the location on the map</a>
      <div class="d-flex gap-2 mt-2 no-print"><button class="btn btn-soft flex-fill" id="vs-print"><i class="bi bi-printer ms-1"></i> Print / PDF</button>
      <button class="btn btn-soft flex-fill" id="vs-xls"><i class="bi bi-file-earmark-excel ms-1"></i> Excel</button></div>`,
      (sh) => {
        const part = { name: "Visit", headers: ["Item", "Value"], rows: [
          ["Doctor", v.doctorName], ["Area", v.area || ""], ["Date and time", `${fmtShortDate(v.dayKey)} ${fmtTime(v.deviceTime)}`],
          ["Visit type", VISIT_KIND[v.kind] || ""], ["Single/Double", (VISIT_TYPE[v.visitType] || VISIT_TYPE.single) + (v.withManager ? " with " + v.withManager : "")],
          ...(LOC_STATUS[v.locationStatus]?.label ? [["Location status", LOC_STATUS[v.locationStatus].label]] : []), ["GPS accuracy (m)", v.accuracy ?? ""],
          ["Distance from clinic (m)", v.refDistance != null ? Math.round(v.refDistance) : ""],
          ["Products", (v.products || []).join(",  ") || "—"], ["Samples", (v.samples || []).join(",  ") || "—"], ["Notes", v.notes || ""]
        ] };
        $("#vs-print", sh).onclick = () => printReport({ title: "Visit details", sub: `${v.doctorName} · ${fmtShortDate(v.dayKey)} ${fmtTime(v.deviceTime)}`, meta: [`Rep: ${state.rep.name}`], parts: [part], brand: state.branding });
        $("#vs-xls", sh).onclick = () => exportParts({ filename: `visit-${v.dayKey}.xlsx`, parts: [part] });
      });
  });
}

/* ===================== Menu ===================== */
const MORE_GROUPS = [
  ["Planning", [["leave", "Leaves", "bi-calendar-x"], ["timeoff", "Time Off Territory", "bi-geo-alt"]]],
  ["Expenses", [["expense", "Expenses", "bi-receipt"], ["carexpense", "Car Expenses", "bi-car-front"]]],
  ["Marketing", [["crequest", "Customer Request", "bi-inbox"], ["event", "Events", "bi-calendar-event"]]],
];
const MORE_SECTIONS = { leave: "b-leaves", timeoff: "b-timeoff", expense: "b-expenses", carexpense: "b-car", crequest: "b-requests", event: "b-events" };
const enabledMoreGroups = () => MORE_GROUPS.map(([title, entries]) => [title, entries.filter(([key]) => sectionEnabled(MORE_SECTIONS[key]))]).filter(([, entries]) => entries.length);
export const moreAvailable = () => enabledMoreGroups().length > 0;
export function viewMore(el) {
  el.innerHTML = `<div class="pcard rep-more"><h1>More</h1>${enabledMoreGroups().map(([group, links]) => `<section><h2>${group}</h2><div class="rep-more-list">${links.map(([key, title, icon]) => `<button type="button" data-work-form="${key}"><span class="rep-more-icon" aria-hidden="true"><i class="bi ${icon}"></i></span><span class="rep-more-name">${title}</span><i class="bi bi-chevron-right" aria-hidden="true"></i></button>`).join("")}</div></section>`).join("")}</div>`;
  $$("[data-work-form]", el).forEach(b => b.onclick = () => { if (sectionEnabled(MORE_SECTIONS[b.dataset.workForm])) openWorkRequest(b.dataset.workForm, () => sectionEnabled(MORE_SECTIONS[b.dataset.workForm])); });
}

/* ===================== أوامر الحساب من الشريط العلوي ===================== */
// v2.99: مفيش شيت حساب. تغيير الباسورد وصورة الحساب بقوا أيقونتين في الشريط نفسه.
export function openPasswordSheet() {
  openSheet(`<h5 class="fw-bold mb-3"><i class="bi bi-key ms-1"></i> Change password</h5>
    <input id="p-old" type="password" maxlength="128" autocomplete="current-password" class="form-control mb-2" placeholder="Current password">
    <input id="p-new" type="password" maxlength="128" autocomplete="new-password" class="form-control mb-2" placeholder="New password (at least ${PASSWORD_MIN} characters)">
    <div id="p-msg"></div><button class="btn btn-gold w-100" id="p-ok">Save</button>`, (s2, c2) => {
    $("#p-ok", s2).onclick = async () => {
      const o = $("#p-old", s2).value, n = $("#p-new", s2).value;
      if (String(n).length < PASSWORD_MIN) { $("#p-msg", s2).innerHTML = `<div class="alert alert-danger py-2">The new password must be at least ${PASSWORD_MIN} characters</div>`; return; }
      try { await changePassword(n, o); c2(); toast("Password changed", "ok"); } catch (e) { $("#p-msg", s2).innerHTML = `<div class="alert alert-danger py-2">${esc(e.message || authErrorText(e))}</div>`; }
    };
  });
}

// صورة الحساب: الضغط على الصورة في الشريط بيفتح اختيار الصورة على طول
export function openPhotoPicker(onDone) {
  const inp = document.createElement("input");
  inp.type = "file"; inp.accept = "image/*"; inp.style.display = "none";
  document.body.appendChild(inp);
  const done = () => { try { inp.remove(); } catch (e) {} };
  inp.onchange = async () => {
    const f = inp.files && inp.files[0];
    if (!f) { done(); return; }
    try {
      const url = await compressImage(f);
      await savePhoto(url);
      state.rep.photo = url;
      toast("Photo saved", "ok");
      if (typeof onDone === "function") onDone();
    } catch (e) { toast(authErrorText(e) || e.message, "err"); }
    finally { done(); }
  };
  inp.click();
}
