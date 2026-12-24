// v6.0: سجل دخول التطبيق — المدير العام بس بيشوف مين دخل تطبيق الموبايل وإمتى ومن أي جهاز.
// (المندوب أو المدير بيكتب سطره بنفسه عند الدخول، والقواعد بتفرض إنه يكتب عن نفسه بس.)
import { db } from "./shared-firebase-config.js?v=6.210";
import { collection, query, orderBy, limit, getDocsFromServer } from "./shared-fb.js?v=6.210";
import { esc } from "./shared-utils.js?v=6.210";
import { skeleton } from "./dash-ui.js?v=6.210";

let LIM = 100; // 100 instead of 300 — every row is a read
const ROLE = { manager: "General manager", supervisor: "Team manager", rep: "Rep" };
const fmt = (t) => {
  try {
    const d = t && typeof t.toDate === "function" ? t.toDate() : t ? new Date(t.seconds ? t.seconds * 1000 : t) : null;
    return d && !isNaN(d) ? d.toLocaleString("en-GB", { day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" }) : "";
  } catch (e) { return ""; }
};

export default {
  title: "App sign-ins",
  async render(host) {
    if (host.dataset.built === "1") return;
    host.dataset.built = "1";
    host.innerHTML = skeleton(3);
    let rows = [];
    let err = "";
    try {
      const s = await getDocsFromServer(query(collection(db, "appSessions"), orderBy("at", "desc"), limit(LIM)));
      rows = s.docs.map((d) => ({ id: d.id, ...(d.data() || {}) }));
    } catch (e) { err = String((e && (e.code || e.message)) || e); }
    if (err) {
      host.innerHTML = `<div class="card-x"><h6 class="text-danger">Could not load the sign-ins</h6><div class="small text-secondary">${esc(err)}</div></div>`;
      return;
    }
    const managers = rows.filter((r) => String(r.role || "") !== "rep").length;
    host.innerHTML = `<div class="card-x"><div class="d-flex justify-content-between align-items-center flex-wrap gap-2">
        <div><h6 class="mb-1">App sign-ins</h6><p class="small text-secondary mb-0">Every time someone signs in to the mobile app it is recorded here: who, which role, when and from what device. Last ${LIM} sign-ins.</p></div>
        <span class="badge-soft b-gold">${rows.length} total · ${managers} by managers</span></div></div>
      <div class="card-x mt-3">${rows.length ? `<div class="table-responsive"><table class="table table-sm align-middle mb-0">
        <thead><tr><th>Name</th><th>Role</th><th>Code</th><th>When</th><th>Device</th></tr></thead>
        <tbody>${rows.map((r) => `<tr>
          <td>${esc(r.name || "")}</td>
          <td>${esc(ROLE[String(r.role || "")] || String(r.role || ""))}</td>
          <td class="text-secondary">${esc(r.code || "")}</td>
          <td>${esc(fmt(r.at))}</td>
          <td class="text-secondary small">${esc(r.platform || "")}${r.appVer ? " · " + esc(r.appVer) : ""}</td></tr>`).join("")}</tbody>
      </table></div>${LIM < 300 ? `<div class="mt-3 text-center"><button class="btn btn-soft btn-sm" id="al-more"><i class="bi bi-arrow-down-circle ms-1"></i> Load more</button></div>` : ""}` : `<div class="text-secondary small">No sign-ins recorded yet. The record starts from the next sign-in after this build is uploaded.</div>`}</div>`;
    const more = host.querySelector("#al-more");
    if (more) more.onclick = () => { LIM = 300; host.dataset.built = ""; this.render(host); };
  }
};
