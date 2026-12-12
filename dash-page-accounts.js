// Login accounts — كل حسابات الدخول، مع تفعيل/إيقاف وتصفير PIN وإصلاح أي حساب مش مربوط.
import { state, subscribe as stateSub, setRepStatus, resetPin, errText } from "./dash-data.js";
import { db } from "./shared-firebase-config.js";
import { collection, getDocs } from "./shared-fb.js";
import { $, $$, toast, confirmBox, modal } from "./dash-ui.js";
import { esc, normCode } from "./shared-utils.js";
import { ff } from "./shared-ff.js";
import { PIN_LENGTH } from "./shared-constants.js";

const DEF_PIN = "12345678";
const nm = (v) => String(v == null ? "" : v).trim().toLowerCase();
const BLOCKED = new Set(["inactive", "stopped", "suspended", "disabled", "blocked", "paused", "off", "deleted"]);
const isBlocked = (d) => { if (!d) return false; if (d.active === false) return true; const st = nm(d.status); return !!st && BLOCKED.has(st); };
const empOf = (r) => (ff.employees || []).find((e) => normCode(e.code) && normCode(e.code) === normCode(r.code) && nm(e.name) === nm(r.name)) || null;

export default {
  title: "Login accounts",
  async render(host) {
    if (host.dataset.built === "1" && host.querySelector("#ac-tb")) return;
    host.dataset.built = "1";
    host.innerHTML = `<div class="card-x">
      <div class="d-flex justify-content-between align-items-center mb-2 flex-wrap gap-2">
        <div><h6 class="mb-1">Login accounts</h6><p class="small text-secondary mb-0">Every account that can sign in to the rep app. Activate or stop it, set a new PIN, or fix an account whose login is not linked yet.</p></div>
        <div class="d-flex gap-2"><button class="btn btn-soft btn-sm" id="ac-refresh"><i class="bi bi-arrow-clockwise ms-1"></i>Refresh</button><button class="btn btn-gold btn-sm" id="ac-fixall" hidden><i class="bi bi-wrench-adjustable ms-1"></i>Fix all broken</button></div>
      </div>
      <div id="ac-tb"></div>
    </div>`;

    let profs = [];
    const loadProfs = async () => {
      try { profs = (await getDocs(collection(db, "profiles"))).docs.map((d) => ({ id: d.id, ...d.data() })); }
      catch (e) { profs = []; }
    };
    // الحساب مربوط لو فيه profile بيرجّع لنفس users doc، أو profile بنفس uid الحساب
    const isLinked = (u) => profs.some((p) => p.repId === u.id) || (u.authUid && profs.some((p) => p.id === u.authUid));

    const badge = (r) => isBlocked(r)
      ? '<span class="badge text-bg-danger">Stopped</span>'
      : (nm(r.status) === "active" ? '<span class="badge text-bg-success">Active</span>' : '<span class="badge text-bg-secondary">No status (works)</span>');
    const linkBadge = (r) => isLinked(r)
      ? '<span class="badge text-bg-success">Login OK</span>'
      : '<span class="badge text-bg-warning">Needs fix</span>';

    const draw = () => {
      const box = $("#ac-tb", host);
      if (!box) { if (unsub) unsub(); return; }
      const list = [...state.reps.values()].sort((a, b) => String(a.code || "").localeCompare(String(b.code || "")));
      const broken = list.filter((r) => !isLinked(r));
      const fa = $("#ac-fixall", host);
      if (fa) { fa.hidden = !broken.length; fa.innerHTML = `<i class="bi bi-wrench-adjustable ms-1"></i>Fix all broken (${broken.length})`; }
      if (!list.length) { box.innerHTML = '<div class="text-secondary small">No login accounts yet.</div>'; return; }
      box.innerHTML = `<div class="table-responsive"><table class="table table-sm align-middle mb-0"><thead><tr>
        <th>Code</th><th>Account name</th><th>Employee record</th><th>Status</th><th>Login link</th><th class="text-end">Actions</th></tr></thead><tbody>
        ${list.map((r) => `<tr data-id="${esc(r.id)}">
          <td><b>${esc(r.code || "—")}</b></td>
          <td>${esc(r.name || "—")}</td>
          <td>${empOf(r) ? esc(empOf(r).name) + " " + esc(empOf(r).code || "") : '<span class="text-secondary">Not linked to an employee</span>'}</td>
          <td>${badge(r)}</td>
          <td>${linkBadge(r)}</td>
          <td class="text-end">
            ${isLinked(r) ? "" : `<button class="btn btn-sm btn-gold" data-fix="1">Fix login</button>`}
            <button class="btn btn-sm ${isBlocked(r) ? "btn-gold" : "btn-soft"}" data-act="${isBlocked(r) ? "on" : "off"}">${isBlocked(r) ? "Activate" : "Stop"}</button>
            <button class="btn btn-sm btn-soft" data-pin="1">Reset PIN</button>
          </td></tr>`).join("")}
      </tbody></table></div>
      <p class="small text-secondary mt-2 mb-0">"Needs fix" = the account can sign in to Firebase but is not linked to a rep record, so the rep app cannot open. Press <b>Fix login</b> and give the rep the PIN.</p>`;

      $$("[data-act]", box).forEach((b) => b.onclick = async () => {
        const tr = b.closest("tr"), id = tr.dataset.id, r = state.reps.get(id);
        const on = b.dataset.act === "on";
        if (!on && !(await confirmBox(`Stop ${r.code || r.name}? The rep will not be able to sign in until you activate it again.`, "Stop account", true))) return;
        b.disabled = true;
        try { await setRepStatus(id, on ? "active" : "suspended"); toast(on ? "Account activated" : "Account stopped", "ok"); draw(); }
        catch (e) { toast(errText(e), "err"); b.disabled = false; }
      });

      $$("[data-fix]", box).forEach((b) => b.onclick = () => {
        const tr = b.closest("tr"), r = state.reps.get(tr.dataset.id);
        pinModal(r, `Fix the login for <b>${esc(r.name || "")} ${esc(r.code || "")}</b>. This creates a fresh login for the code and links it to the rep record.`, async (pin) => {
          await resetPin(r, pin);
          await loadProfs();
          draw();
          toast(`Login fixed for ${r.code || r.name} — PIN ${pin}`, "ok");
        });
      });

      $$("[data-pin]", box).forEach((b) => b.onclick = () => {
        const tr = b.closest("tr"), r = state.reps.get(tr.dataset.id);
        pinModal(r, `New PIN for <b>${esc(r.name || "")} ${esc(r.code || "")}</b>. The old PIN stops working.`, async (pin) => {
          await resetPin(r, pin);
          await loadProfs();
          draw();
          toast(`New PIN for ${r.code || r.name}: ${pin}`, "ok");
        });
      });
    };

    const pinModal = (r, intro, run) => {
      modal("PIN", `<p class="small mb-2">${intro}</p>
        <label class="form-label">PIN (${PIN_LENGTH} digits)</label><input id="ac-pin" class="form-control" inputmode="numeric" autocomplete="off" maxlength="${PIN_LENGTH}" value="${DEF_PIN}">
        <div id="ac-pin-msg" class="mt-2"></div>`,
        {
          footer: `<button class="btn btn-soft px-3" data-bs-dismiss="modal">Cancel</button><button class="btn btn-gold px-4" id="ac-pin-ok">Save</button>`,
          onMount: (w, api) => {
            const ok = $("#ac-pin-ok", w);
            ok.onclick = async () => {
              const pin = String($("#ac-pin", w).value || "").replace(/\D/g, "");
              if (pin.length !== PIN_LENGTH) { $("#ac-pin-msg", w).innerHTML = `<div class="alert alert-danger py-2 mb-0">The PIN must be exactly ${PIN_LENGTH} digits.</div>`; return; }
              ok.disabled = true;
              try { await run(pin); api.close(); }
              catch (e) { $("#ac-pin-msg", w).innerHTML = `<div class="alert alert-danger py-2 mb-0">${esc(errText(e))}</div>`; ok.disabled = false; }
            };
          }
        });
    };

    const unsub = stateSub(draw);
    await loadProfs();
    draw();
    $("#ac-refresh", host).onclick = async () => { await loadProfs(); draw(); toast("Refreshed", "ok"); };
    $("#ac-fixall", host).onclick = async () => {
      const list = [...state.reps.values()].filter((r) => !isLinked(r));
      if (!list.length) return;
      if (!(await confirmBox(`Fix ${list.length} login(s)? Each one gets a new login with PIN ${DEF_PIN}.`, "Fix all", false))) return;
      let n = 0, bad = 0;
      for (const r of list) {
        try { await resetPin(r, DEF_PIN); n += 1; } catch (e) { bad += 1; }
      }
      await loadProfs();
      draw();
      toast(`Fixed ${n} login(s)${bad ? ", " + bad + " failed" : ""} — PIN ${DEF_PIN}`, n ? "ok" : "err");
    };
  }
};
