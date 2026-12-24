// شاشة الصلاحيات (المدير العام فقط) — مستويين:
//   ١) صلاحيات الدور: Manager و Rep — مصفوفة كل شاشة × كل حركة على مستوى الدور، وأي مستخدم جديد بياخدها.
//   ٢) استثناءات الشخص: تدخل جوه الدور، تختار مدير أو مندوب بالاسم/الكود، وتديله صلاحيات خاصة تتجاوز الدور.
// الترتيب: استثناء الشخص (لو موجود للمفتاح) → صلاحيات الدور → مسموح.
// التخزين: perms/role-manager · perms/role-rep · perms/{uid} (بس الاختلافات عن الدور، عشان تغييرات الدور توصل للناس).
import { state, listPerms, savePerms, clearPerms, saveRolePerms, listSupervisors } from "./dash-data.js?v=6.210";
import { $, toast, skeleton } from "./dash-ui.js?v=6.210";
import { esc, S } from "./shared-utils.js?v=6.210";
import { GROUPS, can, areaList, restrictedCount, rangeOf, rangeState, SCREEN_ACTS, SCREEN_PAGES, canAct, actApplies, screenActs, mergePerms, diffPerms, countOverrides } from "./shared-perms.js?v=6.210";

const st = { mode: "roles", role: "manager", uid: "", users: [], all: new Map(), ready: false, areas: [], q: "" };
const ROLE_LABEL = { manager: "Manager", rep: "Rep" };

// توحيد النص للبحث: عربي/إنجليزي، تجاهل التشكيل والهمزات والتاء المربوطة والياء
const norm = (t) => String(t || "").toLowerCase().replace(/[\u064B-\u0652\u0640]/g, "").replace(/[أإآٱ]/g, "ا").replace(/ى/g, "ي").replace(/ة/g, "ه").replace(/\s+/g, " ").trim();
const matches = (u, q) => { const n = norm(q); if (!n) return true; return n.split(" ").every((w) => u.q.indexOf(w) >= 0); };
const roleOf = (u) => (u && u.role === "rep" ? "rep" : "manager");

function css() {
  if (document.getElementById("pm-css")) return;
  const s = document.createElement("style"); s.id = "pm-css";
  s.textContent = `
.pm-top{display:flex;flex-wrap:wrap;gap:10px;align-items:flex-end}
.pm-top>div{flex:1;min-width:240px}
.pm-top>div.pm-fit{flex:none;min-width:0}
.pm-cb{position:relative}
.pm-btn{text-align:start;cursor:pointer;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.pm-panel{position:absolute;z-index:50;inset-inline:0;top:100%;margin-top:4px;background:var(--card,#101c33);border:1px solid var(--gold,#C9A24B);border-radius:12px;padding:10px;box-shadow:0 12px 32px rgba(0,0,0,.45)}
.pm-panel[hidden]{display:none}
.pm-cnt{font-size:.78rem;color:var(--muted,#9aa7bd);min-height:16px;margin:4px 2px}
.pm-list{max-height:260px;overflow:auto}
.pm-item{padding:8px 10px;border-radius:8px;cursor:pointer;display:flex;flex-direction:column}
.pm-item small{color:var(--muted,#9aa7bd)}
.pm-item:hover,.pm-item.cur{background:rgba(201,162,75,.16)}
.pm-note{font-size:.82rem;color:var(--muted,#9aa7bd);margin:6px 0 0}
.pm-state{font-size:.85rem;margin-top:10px;padding:8px 12px;border-radius:10px;background:var(--soft,rgba(255,255,255,.04));border:1px solid var(--line,rgba(255,255,255,.08))}
.pm-sec{margin:0;padding:11px 0;border-top:1px solid var(--line,rgba(255,255,255,.08))}
.pm-sec:first-of-type{border-top:0;padding-top:0}
.pm-sec h6{display:flex;align-items:center;gap:8px;margin:0 0 6px;font-size:.92rem}
.pm-sec h6 .badge-soft{font-weight:700}
.pm-rows{display:flex;flex-direction:column;gap:4px}
.pm-row{display:grid;grid-template-columns:20px minmax(0,1fr) auto;grid-template-areas:"cb name range";align-items:center;gap:10px;background:var(--soft,rgba(255,255,255,.04));border:1px solid var(--line,rgba(255,255,255,.08));border-radius:9px;padding:5px 10px;margin:0;cursor:pointer}
.pm-row.off{opacity:.5}
.pm-row>input[type=checkbox]{grid-area:cb;width:18px;height:18px;margin:0;cursor:pointer}
.pm-name{grid-area:name;font-size:.9rem;display:flex;align-items:center;gap:6px;min-width:0}
.pm-name>span:first-child{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.pm-rng{grid-area:range;display:flex;gap:6px;align-items:center;font-size:.74rem;color:var(--muted,#9aa7bd);white-space:nowrap}
.pm-rng input[type=date]{width:120px;padding:1px 6px;font-size:.75rem;height:26px}
.pm-tag{font-size:.68rem;border-radius:999px;padding:1px 7px;white-space:nowrap}
.pm-tag.act{background:rgba(201,162,75,.18);color:var(--gold,#C9A24B)}
.pm-tag.exp{background:rgba(220,80,80,.18);color:#e07a7a}
.pm-tag.bef{background:rgba(120,150,220,.18);color:#8fb0ee}
.pm-mx{display:flex;flex-direction:column;gap:4px;overflow-x:auto}
.pm-mx-h,.pm-mx-r{display:grid;grid-template-columns:minmax(150px,1.4fr) repeat(7,64px);align-items:center;gap:4px;min-width:640px}
.pm-mx-h span{font-size:.72rem;font-weight:800;color:var(--muted,#9aa7bd);text-align:center;text-transform:uppercase;letter-spacing:.02em}
.pm-mx-h span:first-child{text-align:start}
.pm-mx-r{background:var(--soft,rgba(255,255,255,.04));border:1px solid var(--line,rgba(255,255,255,.08));border-radius:9px;padding:4px 10px}
.pm-mx-n{font-size:.86rem;font-weight:600;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.pm-mx-c{display:flex;align-items:center;justify-content:center;margin:0;cursor:pointer}
.pm-mx-c input{width:17px;height:17px;margin:0;cursor:pointer}
.pm-mx-na{color:var(--muted,#9aa7bd);opacity:.55;font-weight:700}
.pm-areas{display:flex;flex-wrap:wrap;gap:8px}
.pm-chip{display:inline-flex;align-items:center;gap:6px;border:1px solid var(--line,rgba(255,255,255,.12));border-radius:999px;padding:6px 12px;cursor:pointer;font-size:.86rem;margin:0}
.pm-chip input{width:16px;height:16px;margin:0}
.pm-tabs{display:flex;gap:8px;flex-wrap:wrap;margin-bottom:12px}
.pm-tab{border:1px solid var(--line,rgba(255,255,255,.14));background:transparent;color:inherit;border-radius:999px;padding:7px 16px;font-size:.9rem;font-weight:700;cursor:pointer}
.pm-tab.on{background:rgba(201,162,75,.18);border-color:var(--gold,#C9A24B);color:var(--gold,#C9A24B)}
.pm-role{display:inline-flex;align-items:center;gap:6px;font-size:.85rem;color:var(--muted,#9aa7bd);margin-inline-start:auto;padding-inline-start:12px;border-inline-start:1px solid var(--line,rgba(255,255,255,.12))}
.pm-role-l{font-size:.72rem;font-weight:800;text-transform:uppercase;letter-spacing:.04em;opacity:.8}
@media (max-width:900px){
  .pm-row{grid-template-columns:22px minmax(0,1fr);grid-template-areas:"cb name" "range range"}
  .pm-rng{justify-content:flex-start}
  .pm-rng input[type=date]{width:calc(50% - 34px);min-width:110px}
}`;
  document.head.appendChild(s);
}

async function load() {
  const [sups, all] = await Promise.all([listSupervisors().catch(() => []), listPerms().catch(() => new Map())]);
  st.all = all;
  const reps = [...state.reps.values()].map((r) => ({ uid: r.id, alt: r.authUid && r.authUid !== r.id ? r.authUid : "", name: r.name, role: "rep", sub: `rep · ${r.code || ""}${r.area ? " · " + r.area : ""}`, extra: `${r.code || ""} ${r.phone || ""} ${r.area || ""}` }));
  const mgrs = [{ uid: state.uid, name: (state.me?.name || "Manager") + " (you)", role: "manager", sub: "General manager" }]
    .concat(sups.map((s) => ({ uid: s.uid, name: s.name || s.code || "Supervisor", role: "supervisor", sub: "Team manager · " + (s.code || "") })));
  st.users = mgrs.concat(reps);
  st.users.forEach((u) => { u.q = norm([u.name, u.sub, u.extra || "", u.role === "rep" ? "rep" : "manager"].join(" ")); });
  st.areas = [...new Set([...state.doctors.values()].map((d) => S(d.area)).concat([...state.reps.values()].map((r) => S(r.area))).filter(Boolean))].sort((a, b) => a.localeCompare(b, "ar"));
  if (!st.uid || !st.users.some((u) => u.uid === st.uid)) st.uid = reps[0]?.uid || st.users[0].uid;
  st.ready = true;
}

const userOf = () => st.users.find((u) => u.uid === st.uid) || st.users[0] || { role: "rep", name: "" };
const rawOf = (uid) => { const u = st.users.find((x) => x.uid === uid); return st.all.get(uid) || (u && u.alt && st.all.get(u.alt)) || null; };
const roleDoc = (r) => st.all.get("role-" + r) || null;
// الصلاحيات السارية: استثناءات الشخص فوق صلاحيات الدور
const effOf = (uid) => mergePerms(roleDoc(roleOf(userOf())), rawOf(uid));
const membersOf = (r) => st.users.filter((u) => roleOf(u) === r);

function bodyHtml(p) {
  const role = st.mode === "roles" ? st.role : roleOf(userOf());
  const groups = GROUPS.filter((g) => !g.matrix && (g.who === "any" || g.who === (role === "rep" ? "rep" : "mgr")));
  const areasSel = areaList(p) || [];
  const secs = groups.map((g) => {
    const off = g.items.filter((it) => !can(p, g.g, it.k)).length;
    return `<div class="pm-sec"><h6>${esc(g.l)}<span class="badge-soft b-${off ? "danger" : "success"}">${off ? off + " blocked" : "All allowed"}</span></h6>
      <div class="pm-rows">${g.items.map((it) => {
        const on = p && p[g.g] && p[g.g][it.k] === false ? false : true;
        const rg = rangeOf(p, g.g, it.k), rs = rangeState(p, g.g, it.k);
        const tag = rs === "active" ? `<span class="pm-tag act">Timed</span>` : rs === "expired" ? `<span class="pm-tag exp">Expired</span>` : rs === "before" ? `<span class="pm-tag bef">Not started</span>` : "";
        return `<label class="pm-row ${can(p, g.g, it.k) ? "" : "off"}"><input type="checkbox" class="form-check-input" data-g="${g.g}" data-k="${it.k}" ${on ? "checked" : ""}>
          <span class="pm-name"><span>${esc(it.l)}</span>${tag}</span>
          <span class="pm-rng"><span>From</span><input type="date" class="form-control" data-rg="from" data-g="${g.g}" data-k="${it.k}" value="${rg.from}"><span>To</span><input type="date" class="form-control" data-rg="to" data-g="${g.g}" data-k="${it.k}" value="${rg.to}"></span></label>`;
      }).join("")}</div></div>`;
  }).join("");
  const note = `<div class="pm-note">The “from / to” fields are optional: if you set them, the permission (while enabled) applies only inside the range and locks itself outside it without changing back. Leave them empty for no date limit.</div>`;
  const mxTotal = SCREEN_PAGES.reduce((n, pg) => n + screenActs(pg.p).length, 0);
  const mxOff = SCREEN_PAGES.reduce((n, pg) => n + screenActs(pg.p).filter((a) => p && p.screen && p.screen[pg.p + "." + a] === false).length, 0);
  const matrixSec = `<div class="pm-sec"><h6>Screen actions — every screen, every action<span class="badge-soft b-${mxOff ? "danger" : "success"}">${mxOff ? mxOff + " of " + mxTotal + " blocked" : "All allowed (" + mxTotal + " actions)"}</span></h6>
    <div class="pm-mx"><div class="pm-mx-h"><span>Screen</span>${SCREEN_ACTS.map((ac) => `<span>${ac.l}</span>`).join("")}</div>
    ${SCREEN_PAGES.map((pg) => `<div class="pm-mx-r"><span class="pm-mx-n">${esc(pg.l)}</span>${SCREEN_ACTS.map((ac) => { if (!actApplies(pg.p, ac.a)) return `<span class="pm-mx-c" title="${esc(pg.l)} — ${ac.l}: not used in this screen"><span class="pm-mx-na">—</span></span>`; const on = !(p && p.screen && p.screen[pg.p + "." + ac.a] === false); return `<label class="pm-mx-c" title="${esc(pg.l)} — ${ac.l}"><input type="checkbox" class="form-check-input" data-g="screen" data-k="${pg.p}.${ac.a}" ${on ? "checked" : ""}></label>`; }).join("")}</div>`).join("")}
    </div>
    <div class="pm-note">Unchecking an action blocks it inside the screen itself (the button disappears and the code refuses the action), not just in the menu. "View" unchecked hides the whole screen. The "—" cells are actions that screen does not have.</div></div>`;
  const areaSec = `<div class="pm-sec"><h6>Allowed areas<span class="badge-soft b-${areasSel.length ? "gold" : "success"}">${areasSel.length ? areasSel.length + " areas" : "All areas"}</span></h6>
    <div class="pm-areas">${st.areas.length ? st.areas.map((a) => `<label class="pm-chip"><input type="checkbox" class="form-check-input" data-area="${esc(a)}" ${areasSel.includes(a) ? "checked" : ""}>${esc(a)}</label>`).join("") : `<span class="pm-note">No areas registered yet (they are added with doctors and reps).</span>`}</div>
    <div class="pm-note">If you pick no area, all areas are allowed and the filter lists show everything.</div></div>`;
  return note + secs + matrixSec + areaSec;
}

function readForm(host) {
  const data = {};
  data.ranges = {};
  GROUPS.forEach((g) => { data[g.g] = {}; data.ranges[g.g] = {}; g.items.forEach((it) => { data.ranges[g.g][it.k] = { from: "", to: "" }; }); });
  host.querySelectorAll("input[type=checkbox][data-g]").forEach((cb) => { data[cb.dataset.g][cb.dataset.k] = !!cb.checked; });
  Object.keys(data.screen || {}).forEach((k) => { const [pg, a] = k.split("."); if (!actApplies(pg, a)) delete data.screen[k]; });
  host.querySelectorAll("input[data-rg]").forEach((i) => { if (data.ranges[i.dataset.g] && data.ranges[i.dataset.g][i.dataset.k]) data.ranges[i.dataset.g][i.dataset.k][i.dataset.rg] = i.value || ""; });
  for (const g of GROUPS) for (const it of g.items) { const r = data.ranges[g.g][it.k]; if (r.from && r.to && r.from > r.to) throw new Error("In permission \"" + it.l + "\": the start date is after the end date"); }
  data.areas = [...host.querySelectorAll("input[data-area]")].filter((c) => c.checked).map((c) => c.dataset.area);
  return data;
}

const tabHtml = () => `<div class="pm-tabs">
  <button type="button" class="pm-tab ${st.mode === "roles" ? "on" : ""}" data-mode="roles"><i class="bi bi-people-fill ms-1"></i> Roles</button>
  <button type="button" class="pm-tab ${st.mode === "people" ? "on" : ""}" data-mode="people"><i class="bi bi-person-lines-fill ms-1"></i> People</button>
  ${st.mode === "roles" ? `<span class="pm-role"><span class="pm-role-l">Role</span>${["manager", "rep"].map((r) => `<button type="button" class="pm-tab ${st.role === r ? "on" : ""}" data-role="${r}">${ROLE_LABEL[r]}</button>`).join("")}</span>` : ""}
</div>`;

function paint(host) {
  const roles = st.mode === "roles";
  const u = userOf();
  const p = roles ? roleDoc(st.role) : effOf(st.uid);
  const n = restrictedCount(p);
  const roleName = roles ? st.role : roleOf(u);
  const roleP = roleDoc(roleName);
  const ovr = roles ? 0 : countOverrides(roleP, rawOf(st.uid));
  const head = roles
    ? `<div class="pm-top">
        <div><label class="form-label fw-bold">Role</label><div class="pm-btn" style="cursor:default">${ROLE_LABEL[st.role]} — ${membersOf(st.role).length} member${membersOf(st.role).length === 1 ? "" : "s"}</div></div>
        <div class="pm-fit"><button class="btn btn-soft" id="pm-apply"><i class="bi bi-arrow-down-circle ms-1"></i> Apply this role to every member</button></div>
        <div class="pm-fit"><button class="btn btn-gold" id="pm-save"><i class="bi bi-check2-circle ms-1"></i> Save role permissions</button></div>
      </div>
      <div class="pm-state">These are the defaults for every ${ROLE_LABEL[st.role].toLowerCase()}. Any member without his own exceptions follows them, and changes here reach everyone instantly. <b>${n ? n + " items blocked" : "Everything allowed"}</b>.</div>`
    : `<div class="pm-top">
        <div class="pm-cb"><label class="form-label fw-bold" for="pm-btn">User</label>
          <button type="button" id="pm-btn" class="form-select pm-btn">${esc(u.name)} — ${esc(u.sub)}</button>
          <div id="pm-panel" class="pm-panel" hidden>
            <input id="pm-q" class="form-control" type="search" autocomplete="off" placeholder="🔍 Search by any part of the name or code">
            <div class="pm-cnt" id="pm-cnt"></div>
            <div id="pm-list" class="pm-list"></div></div></div>
        <div class="pm-fit"><button class="btn btn-soft" id="pm-reset"><i class="bi bi-arrow-counterclockwise ms-1"></i> Back to role defaults</button></div>
        <div class="pm-fit"><button class="btn btn-gold" id="pm-save"><i class="bi bi-check2-circle ms-1"></i> Save his permissions</button></div>
      </div>
      <div class="pm-state">Role: <b>${ROLE_LABEL[roleName]}</b> · ${ovr ? `<b style="color:var(--gold,#C9A24B)">${ovr} exception${ovr === 1 ? "" : "s"} of his own</b> on top of the role` : "no exceptions — he follows the role exactly"} · effective now: ${n ? n + " items blocked" : "everything allowed"}.</div>`;

  host.innerHTML = `<div class="card-x">${tabHtml()}${head}</div>
    <div class="card-x mt-3" id="pm-body">${bodyHtml(p)}</div>
    <div class="pm-note" style="padding:0 4px">${roles ? "Saving a role stores it in <b>perms/role-" + st.role + "</b>. Members who already have their own exceptions keep them; press “Apply this role to every member” to overwrite everyone with these values." : "Only the differences from the role are saved for this person (in <b>perms/" + esc(st.uid) + "</b>), so later changes to the role still reach him. “Back to role defaults” deletes his exceptions."}</div>`;

  host.querySelectorAll("[data-mode]").forEach((b) => b.onclick = () => { st.mode = b.dataset.mode; paint(host); });
  host.querySelectorAll("[data-role]").forEach((b) => b.onclick = () => { st.role = b.dataset.role; paint(host); });

  if (!roles) {
    const panel = $("#pm-panel", host), qi = $("#pm-q", host), list = $("#pm-list", host);
    const fill = () => {
      const shown = st.users.filter((x) => matches(x, qi.value));
      $("#pm-cnt", host).textContent = qi.value ? (shown.length ? shown.length + " results" : "No results") : "";
      list.innerHTML = shown.map((x) => `<div class="pm-item ${x.uid === st.uid ? "cur" : ""}" data-uid="${esc(x.uid)}"><b>${esc(x.name)}</b><small>${esc(x.sub)}</small></div>`).join("");
      list.querySelectorAll(".pm-item").forEach((el) => el.onclick = () => { st.uid = el.dataset.uid; paint(host); });
    };
    $("#pm-btn", host).onclick = () => { panel.hidden = !panel.hidden; if (!panel.hidden) { qi.value = ""; fill(); qi.focus(); } };
    qi.oninput = fill;
    qi.onkeydown = (e) => {
      if (e.key === "Escape") panel.hidden = true;
      if (e.key === "Enter") { e.preventDefault(); const f = list.querySelector(".pm-item"); if (f) f.click(); }
    };
    if (!window.__pmOut) { window.__pmOut = true; document.addEventListener("click", (e) => { const pn = document.getElementById("pm-panel"); if (pn && !pn.hidden && !e.target.closest(".pm-cb")) pn.hidden = true; }); }
  }
  host.querySelectorAll("input[type=checkbox][data-g]").forEach((cb) => cb.onchange = () => { cb.closest(".pm-row").classList.toggle("off", !cb.checked); });

  $("#pm-save", host).onclick = async (e) => {
    const b = e.currentTarget; b.disabled = true;
    try {
      const data = readForm(host);
      if (roles) {
        await saveRolePerms(st.role, data);
        st.all.set("role-" + st.role, data);
        paint(host);
        toast(`Role permissions saved — every ${ROLE_LABEL[st.role].toLowerCase()} without exceptions follows them now`, "ok", 5000);
      } else {
        const rp = roleDoc(roleOf(userOf()));
        const diff = diffPerms(rp, data);
        if (countOverrides(rp, diff) === 0) { await clearPerms(st.uid); st.all.delete(st.uid); }
        else { await savePerms(st.uid, diff); st.all.set(st.uid, diff); }
        const alt = userOf().alt;
        if (alt) { st.all.delete(alt); clearPerms(alt).catch(() => {}); }
        paint(host);
        toast("Saved — the person's exceptions are applied now, without signing in again", "ok");
      }
    } catch (x) { toast(x.message || String(x), "err", 5000); b.disabled = false; }
  };

  const reset = $("#pm-reset", host);
  if (reset) reset.onclick = async (e) => {
    const b = e.currentTarget; b.disabled = true;
    try {
      await clearPerms(st.uid);
      st.all.delete(st.uid);
      const alt = userOf().alt;
      if (alt) { st.all.delete(alt); clearPerms(alt).catch(() => {}); }
      paint(host);
      toast("His exceptions are gone — he follows the role again", "ok");
    } catch (x) { toast(x.message || String(x), "err", 5000); b.disabled = false; }
  };

  const apply = $("#pm-apply", host);
  if (apply) apply.onclick = async (e) => {
    const data = readForm(host);
    const members = membersOf(st.role);
    if (!members.length) return toast("No members in this role yet", "err");
    const ok = await confirmRole(ROLE_LABEL[st.role], members.length);
    if (!ok) return;
    const b = e.currentTarget; b.disabled = true;
    try {
      await saveRolePerms(st.role, data);
      st.all.set("role-" + st.role, data);
      let done = 0, failed = 0;
      for (const m of members) {
        try { await savePerms(m.uid, data); st.all.set(m.uid, data); done += 1; } catch (x) { failed += 1; }
      }
      paint(host);
      toast(`Applied to ${done} member${done === 1 ? "" : "s"}${failed ? `, ${failed} failed` : ""}`, failed ? "inf" : "ok", 6000);
    } catch (x) { toast(x.message || String(x), "err", 5000); b.disabled = false; }
  };
}

function confirmRole(label, count) {
  return new Promise((resolve) => {
    const w = document.createElement("div");
    w.className = "modal fade show";
    w.style.cssText = "display:block;background:rgba(0,0,0,.55);position:fixed;inset:0;z-index:1080;overflow:auto";
    w.innerHTML = `<div class="modal-dialog modal-dialog-centered"><div class="modal-content"><div class="modal-body">
      <h6 class="mb-2">Apply the ${esc(label)} role to all ${count} member${count === 1 ? "" : "s"}?</h6>
      <div class="small text-secondary">This writes the role's permissions into every member's own record, so it also reaches the rep app. Any personal exceptions they had will be replaced. You can still give someone his own exceptions afterwards.</div></div>
      <div class="modal-footer"><button class="btn btn-soft" data-no>Cancel</button><button class="btn btn-gold" data-yes>Apply to all</button></div></div></div>`;
    document.body.appendChild(w);
    w.querySelector("[data-no]").onclick = () => { w.remove(); resolve(false); };
    w.querySelector("[data-yes]").onclick = () => { w.remove(); resolve(true); };
  });
}

export default {
  title: "Permissions",
  async render(host) {
    css();
    if (!st.ready) {
      host.innerHTML = skeleton(3);
      try { await load(); } catch (e) { host.innerHTML = `<div class="alert alert-danger">Could not load permissions: ${esc(e.message)}</div>`; return; }
    }
    paint(host);
  }
};
