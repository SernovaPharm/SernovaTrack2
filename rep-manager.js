// v6.0: وضع المدير داخل تطبيق المندوب — مدير عام أو مدير فريق بيدخل بنفس الكود والباسورد،
// والتطبيق بيعرف دوره من profiles/{uid}.role ويفتح له شاشته هو.
// كل الزيارات هنا بتتقري بنفس القواعد اللي بتحمي المندوب: مدير الفريق بيشوف فريقه بس،
// والمدير العام بيشوف الكل. المراجعة بتتكتب في نفس حقل review اللي الداشبورد بيستخدمه.
import { db } from "./shared-firebase-config.js?v=6.345";
import { collection, doc, getDocsFromServer, query, where, updateDoc, serverTimestamp, setDoc } from "./shared-fb.js?v=6.345";
import { state, bump, logout, authErrorText } from "./rep-data.js?v=6.345";
import { esc, dayKeyOf, fmtTime, S } from "./shared-utils.js?v=6.345";
import { riskForVisit } from "./shared-risk.js?v=6.345";
import { $, $$, toast, confirmBox, openSheet } from "./rep-ui.js?v=6.345";
import { openPasswordSheet, openVisitSheet } from "./rep-views.js?v=6.345";

const today = () => dayKeyOf();
const mgr = () => (state.mgr = state.mgr || { reps: [], visits: [], doctors: [], ready: false, error: "", repId: "" });
const isFull = () => String(state.me?.role || "") === "manager";

// سجل دخول التطبيق — بيتكتب مرة عند كل دخول، والمدير العام بيشوفه في الداشبورد
export async function logAppSession() {
  try {
    const ua = String(navigator.userAgent || "");
    const platform = /android/i.test(ua) ? "Android" : /iphone|ipad|ipod/i.test(ua) ? "iPhone" : "Browser";
    await setDoc(doc(collection(db, "appSessions")), {
      uid: String(state.uid || ""),
      name: String(state.me?.name || state.rep?.name || "").slice(0, 120),
      role: String(state.me?.role || "rep"),
      code: String(state.rep?.code || state.me?.code || "").slice(0, 40),
      at: serverTimestamp(),
      platform,
      appVer: String(window.__APP_BUILD || "").slice(0, 20),
      agent: ua.slice(0, 180)
    });
  } catch (e) { /* القواعد/الشبكة: الدخول بيكمل عادي */ }
}

export async function startManager() {
  const m = mgr();
  m.ready = false; m.error = ""; m.visits = []; m.reps = []; m.doctors = []; m.repId = "";
  bump();
  const uid = state.uid, full = isFull(), d = today();
  try {
    const uq = full ? collection(db, "users") : query(collection(db, "users"), where("managerId", "==", uid));
    const vq = full ? query(collection(db, "visits"), where("dayKey", "==", d)) : query(collection(db, "visits"), where("managerId", "==", uid));
    const dq = full ? collection(db, "doctors") : query(collection(db, "doctors"), where("managerId", "==", uid));
    const pq = full ? collection(db, "plans") : query(collection(db, "plans"), where("managerId", "==", uid));
    // v6.2: الزيارة المزدوجة اللي المندوب اختار فيها المدير ده بتحسب عليه كمان (نفس السجل، مش نسخة تانية)
    const sq = full ? null : query(collection(db, "visits"), where("withManagerId", "==", uid));
    const [u, v, dd, pp, sv] = await Promise.all([
      getDocsFromServer(uq), getDocsFromServer(vq), getDocsFromServer(dq),
      getDocsFromServer(pq).catch(() => null), sq ? getDocsFromServer(sq).catch(() => null) : Promise.resolve(null)
    ]);
    m.reps = u.docs.map((x) => ({ id: x.id, ...(x.data() || {}) })).filter((r) => String(r.status || "").toLowerCase() !== "deleted");
    const byId = new Map();
    v.docs.forEach((x) => byId.set(x.id, { id: x.id, ...(x.data() || {}) }));
    if (sv) sv.docs.forEach((x) => { const d = { id: x.id, ...(x.data() || {}) }; if (!byId.has(d.id)) byId.set(d.id, { ...d, _shared: true }); });
    const all = [...byId.values()];
    m.visits = (full ? all : all.filter((x) => S(x.dayKey) === d)).sort((a, b) => String(b.deviceTime || "").localeCompare(String(a.deviceTime || ""))).slice(0, 400);
    m.doctors = dd.docs.map((x) => ({ id: x.id, ...(x.data() || {}) }));
    m.plans = pp ? pp.docs.map((x) => ({ id: x.id, ...(x.data() || {}) })).filter((x) => !isFull() || true).sort((a, b) => String(b.weekStart || "").localeCompare(String(a.weekStart || ""))).slice(0, 60) : [];
    m.ready = true;
  } catch (e) {
    m.error = String((e && (e.code || e.message)) || e);
  }
  bump();
}

const repById = (id) => (mgr().reps || []).find((r) => r.id === id) || null;
const visitsOf = (id) => (mgr().visits || []).filter((v) => S(v.repId) === S(id));
const riskBadge = (v) => {
  const r = riskForVisit(v, mgr().visits, null);
  if (!v.geo && !v.lat) return `<span class="badge-soft" style="background:rgba(120,130,150,.18);color:#6b7686">No location</span>`;
  if (r.level === "suspect") return `<span class="badge-soft" style="background:rgba(198,47,62,.16);color:#C62F3E">Suspected</span>`;
  if (r.level === "check") return `<span class="badge-soft" style="background:rgba(201,162,75,.2);color:#9a7420">Needs review</span>`;
  return `<span class="badge-soft" style="background:rgba(30,142,90,.14);color:#1E8E5A">OK</span>`;
};

export function mgrViewTeam(el) {
  const m = mgr();
  if (!m.ready && !m.error) { el.innerHTML = `<div class="pcard"><div class="spinner-border spinner-border-sm text-warning"></div> Loading your team…</div>`; return; }
  if (m.error) {
    el.innerHTML = `<div class="pcard"><h6 class="text-danger">Could not load the team</h6>
      <div class="small text-secondary">${esc(m.error)}</div>
      <button class="btn btn-soft btn-sm mt-2" id="mgr-retry">Try again</button></div>`;
    const b = $("#mgr-retry", el); if (b) b.onclick = () => startManager();
    return;
  }
  const d = today(), vs = m.visits;
  const late = vs.filter((v) => S(v.kind) === "late").length;
  const unplanned = vs.filter((v) => S(v.kind) === "unplanned").length;
  const active = new Set(vs.map((v) => S(v.repId))).size;
  el.innerHTML = `<div class="pcard">
      <div class="d-flex justify-content-between align-items-center mb-2">
        <div><div class="fw-bold">Today</div><small class="text-secondary">${esc(state.me?.name || "")} · ${isFull() ? "General manager" : "Team manager"}</small></div>
        <span class="badge-soft" style="background:rgba(201,162,75,.2);color:#9a7420">${m.reps.length} reps</span>
      </div>
      <div class="stat"><div><b>${vs.length}</b><span>visits</span></div><div><b>${active}</b><span>active</span></div><div><b>${late}</b><span>late</span></div></div>
      <div class="small text-secondary mt-2">${unplanned} unplanned visit${unplanned === 1 ? "" : "s"} logged today</div>
    </div>
    <div class="pcard"><h6>Plans</h6>
      ${(m.plans || []).length ? (m.plans || []).slice(0, 12).map((p) => `<div class="d-flex justify-content-between align-items-center py-1">
        <span class="small">${esc(repById(p.repId)?.name || p.repName || "")} · ${esc(String(p.weekStart || ""))}</span>
        <span class="badge-soft" style="background:rgba(120,130,150,.16);color:inherit">${esc(String(p.status || ""))}</span></div>`).join("")
      : `<div class="text-secondary small">No plans for your team yet.</div>`}
    </div>
    <div class="pcard"><h6>Reps</h6>
      ${(m.reps.length ? m.reps : [{ id: "", name: "No reps in your team", code: "" }]).map((r) => {
        const n = visitsOf(r.id).length;
        return `<button class="witem w-100 text-start" data-rep="${esc(r.id)}" ${r.id ? "" : "disabled"}>
          <div class="d-flex justify-content-between align-items-center"><b>${esc(r.name || "")}</b><span class="badge-soft" style="background:rgba(120,130,150,.16);color:inherit">${n} today</span></div>
          <small class="text-secondary">${esc([r.code, r.area].filter(Boolean).join(" · "))}</small></button>`;
      }).join("")}
    </div>`;
  $$("[data-rep]", el).forEach((b) => b.onclick = () => { mgr().repId = b.dataset.rep; openRepSheet(); });
}

function openRepSheet() {
  const r = repById(mgr().repId);
  if (!r) return;
  const vs = visitsOf(r.id);
  openSheet(`<h5 class="fw-bold mb-1">${esc(r.name || "")}</h5>
    <div class="small text-secondary mb-3">${esc([r.code, r.area].filter(Boolean).join(" · "))} · ${vs.length} visit${vs.length === 1 ? "" : "s"} today</div>
    ${vs.length ? vs.map((v) => `<div class="pcard mb-2"><div class="d-flex justify-content-between align-items-center"><b>${esc(v.doctorName || "")}</b>${riskBadge(v)}</div>
      <small class="text-secondary">${esc(v.area || "")} · ${fmtTime(v.deviceTime)} · ${esc(String(v.kind || ""))}</small></div>`).join("")
      : `<div class="text-secondary small">No visits logged today.</div>`}`);
}

export function mgrViewVisits(el) {
  const m = mgr();
  if (!m.ready && !m.error) { el.innerHTML = `<div class="pcard"><div class="spinner-border spinner-border-sm text-warning"></div> Loading visits…</div>`; return; }
  if (m.error) { el.innerHTML = `<div class="pcard"><h6 class="text-danger">Could not load visits</h6><div class="small text-secondary">${esc(m.error)}</div></div>`; return; }
  const vs = m.visits || [];
  const pending = vs.filter((v) => !v.review);
  el.innerHTML = `<div class="pcard">
      <button class="btn btn-gold w-100 mb-2" id="mgr-add-visit"><i class="bi bi-plus-circle ms-1"></i> Log my own visit</button>
      <div class="small text-secondary">Your own visits are saved under your name and reviewed by the general manager.</div></div>
    <div class="pcard"><div class="d-flex justify-content-between align-items-center">
      <h6 class="mb-0">Today's visits</h6><span class="badge-soft" style="background:rgba(201,162,75,.2);color:#9a7420">${pending.length} to review</span></div>
      <div class="small text-secondary mt-1">Tap a visit to review it. Every visit keeps its location data and its source (app or browser).</div></div>
    ${vs.length ? vs.map((v) => {
      const rep = repById(v.repId);
      const rv = v.review ? `<span class="badge-soft" style="background:rgba(30,142,90,.14);color:#1E8E5A">${esc(String(v.review.status || ""))}</span>` : riskBadge(v);
      return `<button class="pcard w-100 text-start mb-2" data-v="${esc(v.id)}">
        <div class="d-flex justify-content-between align-items-center"><b>${esc(v.doctorName || "")}</b>${rv}</div>
        <small class="text-secondary">${esc(rep?.name || v.repName || "")} · ${esc(v.area || "")} · ${fmtTime(v.deviceTime)}${v._shared || (v.withManagerId && v.withManagerId === state.uid) ? " · double with you" : ""}${v.verifiedSource === false ? " · browser (unverified)" : ""}</small></button>`;
    }).join("") : `<div class="pcard text-secondary small">No visits logged today.</div>`}`;
  const add = $("#mgr-add-visit", el);
  if (add) add.onclick = () => pickDoctorForManager();
  $$("[data-v]", el).forEach((b) => b.onclick = () => openReviewSheet(b.dataset.v));
}

// اختيار طبيب من أطباء الفريق وتسجيل زيارة باسم المدير (نفس شيت الزيارة ونفس قواعد الموقع)
function pickDoctorForManager() {
  const list = (mgr().doctors || []).slice(0, 400);
  openSheet(`<h5 class="fw-bold mb-2">Choose a doctor</h5>
    <input id="md-q" class="form-control mb-2" type="search" placeholder="Search by name or area" autocomplete="off">
    <div id="md-list" style="max-height:52vh;overflow:auto"></div>`, (sheet) => {
    const box = $("#md-list", sheet), q = $("#md-q", sheet);
    const draw = () => {
      const t = String(q.value || "").trim().toLowerCase();
      const rows = list.filter((d) => !t || (String(d.name || "") + " " + String(d.area || "")).toLowerCase().includes(t)).slice(0, 60);
      box.innerHTML = rows.length ? rows.map((d) => `<button class="witem w-100 text-start" data-doc="${esc(d.id)}">
        <b>${esc(d.name || "")}</b><div class="small text-secondary">${esc(d.area || "")}</div></button>`).join("")
        : `<div class="text-secondary small p-2">No doctors found.</div>`;
      $$("[data-doc]", box).forEach((b) => b.onclick = () => {
        const d = list.find((x) => x.id === b.dataset.doc);
        if (!d) return;
        openVisitSheet({ id: d.id, name: d.name, area: d.area, specialty: d.specialty, address: d.address, repId: d.repId, refLocation: d.refLocation || null }, "unplanned", null);
      });
    };
    q.oninput = draw; draw();
  });
}

function openReviewSheet(id) {
  const v = (mgr().visits || []).find((x) => x.id === id);
  if (!v) return;
  const r = riskForVisit(v, mgr().visits, null);
  const flags = (r.flags || []).map((f) => `<li>${esc(f.label)}${f.weight ? ` <span class="text-secondary">(${f.weight})</span>` : ""}</li>`).join("");
  openSheet(`<h5 class="fw-bold mb-1">${esc(v.doctorName || "")}</h5>
    <div class="small text-secondary mb-2">${esc(v.repName || "")} · ${esc(v.area || "")} · ${fmtTime(v.deviceTime)}</div>
    <div class="mb-2">${v.review ? `Reviewed: <b>${esc(String(v.review.status || ""))}</b>` : `Risk: <b>${esc(r.label)}</b>`}</div>
    ${flags ? `<ul class="small mb-3">${flags}</ul>` : `<div class="small text-secondary mb-3">No location flags.</div>`}
    <div class="small text-secondary mb-2">Source: ${v.verifiedSource === false ? "browser (unverified)" : "app"}</div>
    <div class="d-flex gap-2"><button class="btn btn-soft flex-fill" id="rv-rej">Reject</button>
    <button class="btn btn-gold flex-fill" id="rv-ok">Confirm</button></div>`,
  (sheet, close) => {
    const doReview = async (status) => {
      try {
        await updateDoc(doc(db, "visits", v.id), { review: { status, by: String(state.uid), byName: String(state.me?.name || "Manager").slice(0, 120), note: "" } });
        v.review = { status, by: state.uid, byName: state.me?.name || "" };
        bump(); close(); toast(status === "confirmed" ? "Visit confirmed" : "Visit rejected", "ok");
      } catch (e) { toast(authErrorText(e), "err"); }
    };
    $("#rv-ok", sheet).onclick = () => doReview("confirmed");
    $("#rv-rej", sheet).onclick = async () => { if (await confirmBox("Reject this visit?", "Reject", true)) doReview("rejected"); };
  });
}

export function mgrViewMore(el) {
  const me = state.me || {};
  el.innerHTML = `<div class="pcard"><h6>Account</h6>
      <div class="d-flex justify-content-between"><span>Name</span><b>${esc(me.name || "")}</b></div>
      <div class="d-flex justify-content-between mt-1"><span>Role</span><b>${isFull() ? "General manager" : "Team manager"}</b></div>
      <div class="d-flex justify-content-between mt-1"><span>Code</span><b>${esc(state.rep?.code || "")}</b></div></div>
    <div class="pcard"><button class="btn btn-soft w-100 mb-2" id="m-pw"><i class="bi bi-key ms-1"></i> Change password</button>
      <button class="btn btn-soft w-100 text-danger" id="m-out"><i class="bi bi-box-arrow-right ms-1"></i> Sign out</button></div>
    <div class="pcard small text-secondary">Every time you sign in to the app it is recorded with the time and the device, and the general manager can see it.</div>`;
  $("#m-pw", el).onclick = () => openPasswordSheet();
  $("#m-out", el).onclick = () => logout();
}

export const MGR_TABS = [["m-team", "Team", "bi-people", mgrViewTeam], ["m-visits", "Visits", "bi-geo-alt", mgrViewVisits], ["more", "More", "bi-three-dots", mgrViewMore]];
