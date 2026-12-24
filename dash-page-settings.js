import { SECTION_FLAGS, sectionEnabled, saveSections } from "./shared-sections.js?v=6.211";
import { state, denyAct, autoSweep, lastSweepDay, saveProduct, deleteProduct, subscribe as stateSub, errText, updateBranding, logout, changeOwnPassword, passwordProblem, markOwnPasswordChanged, accountLeftovers, purgeAccountLeftovers, dbJunkScan, dbJunkRun, DB_WINDOWS } from "./dash-data.js?v=6.211";
import { $, $$, toast, confirmBox, dataTable, skeleton, modal } from "./dash-ui.js?v=6.211";
import { esc, toDate } from "./shared-utils.js?v=6.211";
import { compressLogo } from "./shared-branding.js?v=6.211";
import { PASSWORD_MIN } from "./shared-password.js?v=6.211";

const ACTIONS = { create_rep: "Create rep", update_rep: "Edit rep", rep_status: "Change rep status", reset_pin: "Reset PIN", add_doctor: "Add doctor", edit_doctor: "Edit doctor", delete_doctor: "Delete doctor", import_doctors: "Import doctors", reset_ref: "Reset reference location", reopen_plan: "Reopen plan", approve_plan: "Approve plan", delete_plan: "Delete plan", delete_visit: "Delete visit", delete_rep: "Delete rep", send_note: "Send note", save_product: "Save product", save_branding: "Save company identity", delete_product: "Delete product", visit: "Log visit", submit_plan: "Approve plan", save_draft: "Save draft", add_doctor_rep: "Add doctor", change_pin: "Change PIN" };
export default {
  title: "Settings",
  async render(host) {
    if (host.dataset.built === "1" && host.querySelector("#br-name")) return;
    host.dataset.built = "1";
    // v5.4: كارت «Start fresh» وكود التأكيد اتشالوا من الإعدادات بطلب صاحب البناء
    host.innerHTML = `<div class="row g-3">
      <div class="col-12 col-lg-6"><div class="card-x h-100">
        <h6 class="mb-1">Company identity</h6>
        <p class="small text-secondary mb-3">Shown on the login screens, the top of the app and printed reports.</p>
        <label class="form-label" for="br-name">Company / app name</label>
        <input id="br-name" class="form-control" maxlength="60" value="${esc(state.branding.name)}" placeholder="Example: Sernova Pharma">
        <label class="form-label mt-2" for="br-file">Logo (PNG or JPG, compressed automatically)</label>
        <input type="file" id="br-file" accept="image/*" class="form-control">
        <div class="d-flex align-items-center justify-content-between gap-3 mt-3">
          <span id="br-prev">${state.branding.logo ? `<img src="${state.branding.logo}" alt="" style="max-height:52px;max-width:104px;object-fit:contain;border:1px solid var(--line);border-radius:8px;padding:4px">` : '<span class="text-secondary small">No saved logo</span>'}</span>
          <button class="btn btn-gold" id="br-save"><i class="bi bi-check2 ms-1"></i> Save identity</button>
        </div>
        <small class="text-secondary d-block mt-2">An empty file field keeps the current logo. <a href="#" id="br-clear">Remove logo</a></small>
      </div></div>
      <div class="col-12 col-lg-6"><div class="card-x h-100">
        <h6 class="mb-1">Enabled sections</h6>
        <p class="small text-secondary mb-2">Applies to the dashboard and the matching sections in the rep app. Turning one off does not delete records.</p>
        <div class="row g-2">${SECTION_FLAGS.map(([key, label]) => `<div class="col-12"><label class="form-check mb-0"><input class="form-check-input" type="checkbox" data-section-key="${key}" ${sectionEnabled(key) ? "checked" : ""}> <span class="form-check-label">${label}</span></label></div>`).join("")}</div>
        <button class="btn btn-gold mt-3" type="button" id="sections-save">Save enabled sections</button>
      </div></div>
      <div class="col-12"><div class="card-x">
        <div class="d-flex align-items-center justify-content-between gap-3 flex-wrap">
          <div><h6 class="mb-1">My password</h6><p class="small text-secondary mb-0">Change the password you sign in with. It is never mandatory, and nothing else depends on it.</p></div>
          <button class="btn btn-soft" id="my-pw"><i class="bi bi-key ms-1"></i> Change my password</button>
        </div>
      </div></div>
      <div class="card-x mt-3" id="sweep-card">
        <h6 class="mb-1">Account cleanup</h6>
        <p class="small text-secondary mb-2">Removes orphan sign-in accounts that have no record behind them. It reads the whole account data, so it runs by itself once a day — press here to run it now.</p>
        <button class="btn btn-soft" id="sweep-now"><i class="bi bi-arrow-repeat ms-1"></i> Run cleanup now</button>
        <button class="btn btn-soft ms-2" id="cache-reset"><i class="bi bi-cloud-arrow-down ms-1"></i> Full refresh from the server</button>
        <div class="small text-secondary mt-1">Clears the copy saved on this device and downloads everything again. Use it if numbers ever look out of date.</div>
        <div class="small text-secondary mt-2" id="sweep-msg">Last run: ${lastSweepDay() || "never"}</div>
      </div>
      <div id="acct-leftovers"></div>
      <div id="db-junk"></div>
    </div>`;

    const pwBtn = $("#my-pw", host);
    if (pwBtn) pwBtn.onclick = () => modal("Change my password", `<div class="row g-2">
        <div class="col-12"><label class="form-label">New password (at least ${PASSWORD_MIN} characters)</label><input id="mpw1" type="password" maxlength="128" autocomplete="new-password" class="form-control"></div>
        <div class="col-12"><label class="form-label">Confirm new password</label><input id="mpw2" type="password" maxlength="128" autocomplete="new-password" class="form-control"></div>
        <div id="mpw-msg" class="small text-danger" role="alert"></div></div>`,
      { footer: `<button class="btn btn-gold px-4" id="mpw-ok">Save</button>`,
        onMount: (w, api) => {
          const msg = (t) => { const m = $("#mpw-msg", w); if (m) m.textContent = t || ""; };
          $("#mpw-ok", w).onclick = async () => {
            const b = $("#mpw-ok", w);
            const n = $("#mpw1", w).value || "", n2 = $("#mpw2", w).value || "";
            const problem = passwordProblem(n);
            if (problem) return msg(problem);
            if (n !== n2) return msg("The two passwords do not match");
            b.disabled = true; msg("");
            try {
              await changeOwnPassword(n);
              const mark = await markOwnPasswordChanged(n);
              api.close();
              toast(mark && mark.ok === false ? "Password changed, but your profile could not be updated (" + ((mark.error && (mark.error.code || mark.error.message)) || "unknown") + ")" : "Password changed", mark && mark.ok === false ? "err" : "ok", 9000);
            } catch (e) { b.disabled = false; msg(errText(e) || "Could not change the password"); }
          };
        } });
    const sw = $("#sweep-now", host);
    if (sw) sw.onclick = async () => {
      if (denyAct("settings", "edit")) return;
      const msg = $("#sweep-msg", host);
      sw.disabled = true; if (msg) msg.textContent = "Running…";
      try { await autoSweep({ force: true }); if (msg) msg.textContent = "Last run: " + (lastSweepDay() || "never"); toast("Cleanup checked", "ok"); }
      catch (x) { if (msg) msg.textContent = "Could not run the cleanup"; toast(x.message || String(x), "err"); }
      finally { sw.disabled = false; }
    };
    const cr = $("#cache-reset", host);
    if (cr) cr.onclick = async () => {
      if (denyAct("settings", "edit")) return;
      cr.disabled = true;
      try { const m = await import("./shared-cache.js"); await m.wipeCache(); toast("Cache cleared — reloading", "ok"); setTimeout(() => location.reload(), 700); }
      catch (x) { cr.disabled = false; toast(x.message || String(x), "err"); }
    };
    $("#sections-save", host).onclick = async e => {
      if (denyAct("settings", "edit")) return;
      const button = e.currentTarget; button.disabled = true;
      try { await saveSections(Object.fromEntries($$("[data-section-key]", host).map(input => [input.dataset.sectionKey, input.checked]))); toast("Section settings saved", "ok"); }
      catch (err) { toast(errText(err), "err"); }
      finally { button.disabled = false; }
    };
    // v5.4: إدارة المنتجات بقت في صفحة Products بس
    let brLogo = state.branding.logo;
    $("#br-file", host).onchange = async e => {
      const f = e.target.files && e.target.files[0]; if (!f) return;
      try { brLogo = await compressLogo(f); $("#br-prev", host).innerHTML = `<img src="${brLogo}" alt="" style="max-height:56px;max-width:110px;object-fit:contain;border:1px solid var(--line);border-radius:8px;padding:4px">`; }
      catch (x) { toast("Could not read image", "err"); }
    };
    $("#br-clear", host).onclick = e => { e.preventDefault(); brLogo = ""; $("#br-prev", host).innerHTML = '<span class="text-secondary small">The logo will be removed on save</span>'; };
    // v4.5: بقايا سجلات الحسابات — الكارت بيظهر بس لو فيه بقايا، وبيختفي لوحده لما العدد يبقى صفر
    const leftHost = $("#acct-leftovers", host);
    if (leftHost) {
      const paintLeftovers = async () => {
        let info = null;
        try { info = await accountLeftovers(); } catch (e) { info = null; }
        if (!info || !info.leftovers.length) { leftHost.innerHTML = ""; return; }
        leftHost.innerHTML = `<div class="card-x"><h6>Leftover account records</h6>
          <p class="small text-secondary mb-2">The database holds <b>${info.total}</b> account records, and <b>${info.leftovers.length}</b> of them belong to sign-in accounts that no longer exist. They are leftovers from deletions made before the automatic deletion service existed. Removing them deletes the old sign-in account from Firebase Authentication first, then the record.</p>
          <button class="btn btn-soft text-danger" id="acct-purge"><i class="bi bi-eraser ms-1"></i> Clean up ${info.leftovers.length} leftover record${info.leftovers.length === 1 ? "" : "s"}</button>
          <div id="acct-purge-msg" class="small mt-2"></div></div>`;
        const btn = $("#acct-purge", leftHost);
        if (btn) btn.onclick = async () => {
          const msg = $("#acct-purge-msg", leftHost);
          if (!(await confirmBox(`Remove <b>${info.leftovers.length}</b> leftover account record${info.leftovers.length === 1 ? "" : "s"}?<br><span class="small">Their sign-in accounts are deleted from Firebase Authentication first. Records that still belong to a live account are not touched.</span>`, "Clean up", true))) return;
          btn.disabled = true;
          if (msg) msg.textContent = "Working…";
          const out = await purgeAccountLeftovers((n, total) => { if (msg) msg.textContent = `Working… ${n}/${total}`; });
          if (out.stopped === "not-configured") { if (msg) msg.innerHTML = `<span class="text-danger">The deletion service is not set up yet, so nothing was removed. Do the setup steps first.</span>`; btn.disabled = false; return; }
          toast(`Cleaned up ${out.removed} account record${out.removed === 1 ? "" : "s"}${out.kept ? ` · ${out.kept} kept` : ""}`, out.kept ? "inf" : "ok", 9000);
          await paintLeftovers();
        };
      };
      paintLeftovers();
    }
    // v5.0: كارت «تنضيف المخلفات» — بيعدّ الأول، والمسح بعد تأكيد، وبيختفي لو مفيش حاجة
    const junkHost = $("#db-junk", host);
    if (junkHost) {
      const paintJunk = async () => {
        let plan = null;
        try { plan = await dbJunkScan(); } catch (e) { plan = null; }
        if (!plan || !plan.total) { junkHost.innerHTML = ""; return; }
        const rows = [
          ["devices", "Old device records (the same browser's previous notification tokens, newest one kept)", plan.devices.length],
          ["loginIndex", "Login index entries duplicated in lower case", plan.loginIndex.length],
          ["notifs", `Notifications older than ${DB_WINDOWS.notifs} days`, plan.notifs.length],
          ["outbox", `Outbox rows older than ${DB_WINDOWS.outbox} days`, plan.outbox.length],
          ["logs", `Operation log rows older than ${DB_WINDOWS.logs} days`, plan.logs.length]
        ].filter((r) => r[2] > 0);
        junkHost.innerHTML = `<div class="card-x"><h6>Database cleanup</h6>
          <p class="small text-secondary mb-2">These records are leftovers, not live data. Nothing else is touched: employees, managers, doctors, visits, plans, products, login accounts and settings are never deleted here.</p>
          <ul class="small mb-2">${rows.map((r) => `<li>${esc(r[1])}: <b>${r[2]}</b></li>`).join("")}</ul>
          <button class="btn btn-soft text-danger" id="db-clean"><i class="bi bi-eraser ms-1"></i> Clean up ${plan.total} record${plan.total === 1 ? "" : "s"}</button>
          <div id="db-clean-msg" class="small mt-2"></div></div>`;
        const btn = $("#db-clean", junkHost);
        if (btn) btn.onclick = async () => {
          const msg = $("#db-clean-msg", junkHost);
          const list = rows.map((r) => `${r[2]} × ${esc(r[1])}`).join("<br>");
          if (!(await confirmBox(`Delete these records?<br><span class="small">${list}</span><br><span class="small text-secondary">Retention: notifications ${DB_WINDOWS.notifs} days, outbox ${DB_WINDOWS.outbox} days, logs ${DB_WINDOWS.logs} days. This cannot be undone.</span>`, "Clean up", true))) return;
          btn.disabled = true;
          if (msg) msg.textContent = "Working…";
          try {
            const out = await dbJunkRun(plan, (n, t) => { if (msg) msg.textContent = `Working… ${n}/${t}`; });
            const total = out.devices + out.loginIndex + out.notifs + out.outbox + out.logs;
            toast(`Cleaned up ${total} record${total === 1 ? "" : "s"}`, "ok", 8000);
          } catch (e) {
            toast(errText(e), "err");
          }
          await paintJunk();
        };
      };
      paintJunk();
    }
    // v4.9: فحص خدمة الحذف بقى صامت في الخلفية (dash-data → primeDeletionService)
    // v5.4: كارت «Start fresh» وكود التأكيد وكارت «Managers (for Double visits)» اتشالوا من الإعدادات
    $("#br-save", host).onclick = async () => {
      if (denyAct("settings", "edit")) return;
      const b = $("#br-save", host); b.disabled = true;
      try {
        await updateBranding({ name: $("#br-name", host).value, logo: brLogo });
        document.title = state.branding.name + " | Dashboard";
        window.dispatchEvent(new Event("pt-brand"));
        toast("Company identity saved", "ok");
      } catch (x) { toast(errText(x), "err"); }
      b.disabled = false;
    };
  }
};
