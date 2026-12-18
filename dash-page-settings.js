import { SECTION_FLAGS, sectionEnabled, saveSections } from "./shared-sections.js";
import { state, saveProduct, deleteProduct, subscribe as stateSub, errText, updateBranding, resetPreview, resetCounts, resetAllData, logout, loadResetCode, saveResetCode, DEFAULT_RESET_CODE, changeOwnPassword, passwordProblem, markOwnPasswordChanged, accountLeftovers, purgeAccountLeftovers, dbJunkScan, dbJunkRun, DB_WINDOWS } from "./dash-data.js";
import { $, $$, toast, confirmBox, dataTable, skeleton, modal } from "./dash-ui.js";
import { esc, toDate } from "./shared-utils.js";
import { compressLogo } from "./shared-branding.js";
import { PASSWORD_MIN } from "./shared-password.js";

const ACTIONS = { create_rep: "Create rep", update_rep: "Edit rep", rep_status: "Change rep status", reset_pin: "Reset PIN", add_doctor: "Add doctor", edit_doctor: "Edit doctor", delete_doctor: "Delete doctor", import_doctors: "Import doctors", reset_ref: "Reset reference location", reopen_plan: "Reopen plan", approve_plan: "Approve plan", delete_plan: "Delete plan", delete_visit: "Delete visit", delete_rep: "Delete rep", send_note: "Send note", save_product: "Save product", save_branding: "Save company identity", delete_product: "Delete product", visit: "Log visit", submit_plan: "Approve plan", save_draft: "Save draft", add_doctor_rep: "Add doctor", change_pin: "Change PIN" };
export default {
  title: "Settings",
  async render(host) {
    if (host.dataset.built === "1" && host.querySelector("#pr-list")) return;
    host.dataset.built = "1";
    const card = `      <div class="card-x" id="rs-card"><h6 class="text-danger">Start fresh</h6>
        <p class="small text-secondary mb-2">Deletes every record this app stores — employees, managers, teams, products, doctors, visits, plans, notifications, requests, login accounts and settings — and then the app opens like a first install. Your own general manager account stays, so you can sign in again.</p>
        <div class="row g-2 align-items-end">
          <div class="col-12 col-md-4"><label class="form-label">Confirmation code (4–8 digits)</label><input id="rs-code-set" class="form-control" inputmode="numeric" autocomplete="off" maxlength="8" placeholder="${esc(DEFAULT_RESET_CODE)}"></div>
          <div class="col-12 col-md-3"><button class="btn btn-soft w-100" id="rs-code-save">Save code</button></div>
          <div class="col-12 col-md-5"><button class="btn btn-soft text-danger w-100" id="rs-open"><i class="bi bi-trash3 ms-1"></i> Start fresh</button></div>
        </div>
        <div class="small text-secondary mt-2">The code is asked for before anything is deleted. It is never shown on the Start fresh screen.</div></div>
      <div id="acct-leftovers"></div>
      <div id="db-junk"></div>
`;
    host.innerHTML = `<div class="row g-3"><div class="col-12"><div class="card-x"><h6>Company identity (shown on login screens, the top of the app and printed reports)</h6>
      <div class="row g-3 align-items-end">
        <div class="col-md-5"><label class="form-label">Company / app name</label><input id="br-name" class="form-control" maxlength="60" value="${esc(state.branding.name)}" placeholder="Example: Sernova Pharma"></div>
        <div class="col-md-4"><label class="form-label">Logo (PNG or JPG, compressed automatically)</label><input type="file" id="br-file" accept="image/*" class="form-control"></div>
        <div class="col-md-3"><button class="btn btn-gold w-100" id="br-save"><i class="bi bi-check2 ms-1"></i> Save identity</button></div></div>
      <div class="d-flex align-items-center gap-3 mt-3"><span id="br-prev">${state.branding.logo ? `<img src="${state.branding.logo}" alt="" style="max-height:56px;max-width:110px;object-fit:contain;border:1px solid var(--line);border-radius:8px;padding:4px">` : '<span class="text-secondary small">No saved logo</span>'}</span>
      <small class="text-secondary">To remove the logo: save with no image selected — an empty file field will not change the logo. To remove it press <a href="#" id="br-clear">Remove logo</a>.</small></div></div></div>
      </div>
      <div class="card-x"><h6>My password</h6>
      <p class="small text-secondary mb-2">Change the password you sign in with. It is never mandatory, and nothing else in the app depends on it.</p>
      <button class="btn btn-soft" id="my-pw"><i class="bi bi-key ms-1"></i> Change my password</button></div>
      <div class="card-x"><h6>Enabled sections</h6><p class="small text-secondary">These switches apply to the manager dashboard and corresponding sections in the rep app. Turning a section off does not delete records.</p><div class="row g-2">${SECTION_FLAGS.map(([key, label]) => `<div class="col-12 col-md-6"><label class="form-check"><input class="form-check-input" type="checkbox" data-section-key="${key}" ${sectionEnabled(key) ? "checked" : ""}> <span class="form-check-label">${label}</span></label></div>`).join("")}</div><button class="btn btn-gold mt-3" type="button" id="sections-save">Save enabled sections</button></div>
      <div class="card-x"><div class="d-flex justify-content-between align-items-center mb-2"><h6 class="mb-0">Products the reps present</h6>
      <button class="btn btn-gold btn-sm" id="pr-add"><i class="bi bi-plus-lg ms-1"></i> Add product</button></div>
      <p class="small text-secondary">These products appear to the rep as ready suggestions while logging a visit.</p><div id="pr-list"></div></div>
      <div class="card-x"><div class="d-flex justify-content-between align-items-center mb-2"><h6 class="mb-0">Managers (for Double visits)</h6>
      </div>
      <p class="small text-secondary">The list is built from current manager and supervisor accounts. It cannot be edited here.</p><div id="mg-list"><div class="text-secondary small">Loading...</div></div></div>` + card;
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
    $("#sections-save", host).onclick = async e => {
      const button = e.currentTarget; button.disabled = true;
      try { await saveSections(Object.fromEntries($$("[data-section-key]", host).map(input => [input.dataset.sectionKey, input.checked]))); toast("Section settings saved", "ok"); }
      catch (err) { toast(errText(err), "err"); }
      finally { button.disabled = false; }
    };
    const drawProducts = () => {
      if (!$("#pr-list", host)) { if (unsub) unsub(); return; } // غادرنا الصفحة: أوقف الاشتراك
      const L = [...state.products.values()].sort((a, b) => (a.name || "").localeCompare(b.name || "", "ar"));
      $("#pr-list", host).innerHTML = L.length ? `<div class="d-flex flex-wrap gap-2">${L.map(x => `<span class="chip-x"><i class="bi bi-box-seam me-1"></i>${esc(x.name)}<button class="chip-del" data-pd="${x.id}" title="Delete"><i class="bi bi-x-lg"></i></button></span>`).join("")}</div>` : '<div class="text-secondary small">No products yet. Add the first one.</div>';
      $$("[data-pd]", host).forEach(b => b.onclick = async () => { if (await confirmBox("Delete this product?", "Delete", true)) { try { await deleteProduct(b.dataset.pd); drawProducts(); toast("Product deleted", "ok"); } catch (e) { toast(errText(e), "err"); } } });
    };
    const unsub = stateSub(drawProducts);
    drawProducts();
    const box = $("#mg-list", host);
    const drawManagers = () => {
      if (!box.isConnected) { unsubscribeManagers(); return; }
      box.textContent = state.managerDirectoryReady ? (state.managers.map(m => m.name).join(" · ") || "No active managers.") : "Waiting for the current manager directory.";
    };
    const unsubscribeManagers = stateSub(drawManagers); drawManagers();
    $("#pr-add", host).onclick = () => modal("Add product", `<label class="form-label">Product name *</label><input id="pn" class="form-control" maxlength="80"><div id="pn-msg" class="mt-2"></div>`,
      { footer: `<button class="btn btn-soft" data-bs-dismiss="modal">Cancel</button><button class="btn btn-gold px-4" id="pn-ok">Save</button>`,
        onMount: (w, api) => $("#pn-ok", w).onclick = async () => {
          const b = $("#pn-ok", w); b.disabled = true;
          try { await saveProduct($("#pn", w).value); api.close(); drawProducts(); toast("Product saved", "ok"); }
          catch (e) { $("#pn-msg", w).innerHTML = `<div class="alert alert-danger py-2 mb-0">${esc(errText(e))}</div>`; b.disabled = false; }
        } });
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
    // v2.81: ابدأ من جديد + كود التأكيد
    const rsBtn = $("#rs-open", host);
    if (rsBtn) rsBtn.onclick = () => openResetFlow();
    // v4.3: فحص خدمة حذف حسابات الدخول (من غير ما يحذف أي حاجة)
    // v4.9: كارت فحص خدمة الحذف اتشال من الإعدادات — الفحص بقى صامت في الخلفية
    // (dash-data → primeDeletionService)، والتنبيه بيظهر بس وقت الحذف لو الخدمة مش بترد.
    const codeSet = $("#rs-code-set", host);
    if (codeSet) loadResetCode().then((c) => { codeSet.value = c; }).catch(() => {});
    if ($("#rs-code-save", host)) $("#rs-code-save", host).onclick = async (e) => {
      const b = e.currentTarget; b.disabled = true;
      try { await saveResetCode(codeSet ? codeSet.value : ""); toast("Confirmation code saved", "ok"); }
      catch (x) { toast(errText(x), "err"); }
      b.disabled = false;
    };
    $("#br-save", host).onclick = async () => {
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

// v2.81: ابدأ من جديد — كود تأكيد رقمي الأول (مايتعرضش في الشاشة)، وبعدها تحذير بالأرقام،
// وبعدها حذف بدفعات مع تقدّم وملخص. مفيش أي حذف قبل ما كل القراءات تنجح.
function openResetFlow() {
  modal("Start fresh", `<p class="small text-secondary mb-2">Enter the confirmation code to continue. Nothing is deleted until the code is right.</p>
    <label class="form-label" for="rs-code">Confirmation code</label>
    <input id="rs-code" class="form-control" inputmode="numeric" autocomplete="off" maxlength="8">
    <div id="rs-msg" class="mt-2"></div>`, {
    footer: `<button class="btn btn-soft px-3" data-bs-dismiss="modal">Cancel</button><button class="btn btn-gold px-4" id="rs-check">Continue</button>`,
    onMount: (w) => {
      const body = w.querySelector(".modal-body");
      const foot = w.querySelector(".modal-footer");
      const code = w.querySelector("#rs-code"), msg = w.querySelector("#rs-msg"), check = w.querySelector("#rs-check");
      code.focus();
      const fail = (t) => { msg.innerHTML = `<div class="alert alert-danger py-2 mb-0">${esc(t)}</div>`; };
      check.onclick = async () => {
        check.disabled = true; msg.innerHTML = "";
        let real = "";
        try { real = await loadResetCode(); }
        catch (e) { fail("Could not check the code: " + errText(e)); check.disabled = false; return; }
        if (String(code.value || "").trim() !== real) { fail("Wrong code. Nothing was deleted."); check.disabled = false; return; }
        let plan = null;
        try { plan = await resetPreview(); }
        catch (e) { fail("Nothing was deleted. The data could not be read (" + errText(e) + "). Check the connection and the published rules, then try again."); check.disabled = false; return; }
        const counts = resetCounts(plan).filter((c) => c.count > 0);
        const total = counts.reduce((n, c) => n + c.count, 0);
        body.innerHTML = `<div class="alert alert-danger py-2"><b>This deletes ${total} document${total === 1 ? "" : "s"} and cannot be undone.</b><br><span class="small">Employees, managers, teams, products, doctors, visits, plans, notifications, requests, login accounts and settings. Your own general manager account stays so you can sign in again.</span></div>
          <div class="table-responsive" style="max-height:220px;overflow:auto"><table class="table table-sm mb-0"><thead><tr><th>Collection</th><th class="text-end">Records</th></tr></thead><tbody>${counts.map((c) => `<tr><td>${esc(c.col)}</td><td class="text-end">${c.count}</td></tr>`).join("") || '<tr><td colspan="2">Nothing is stored.</td></tr>'}</tbody></table></div>`;
        foot.innerHTML = `<button class="btn btn-soft px-3" data-bs-dismiss="modal">Cancel</button><button class="btn btn-danger px-4" id="rs-go">Delete everything</button>`;
        foot.querySelector("#rs-go").onclick = async (ev) => {
          ev.currentTarget.disabled = true;
          body.innerHTML = `<div class="mb-2" id="rs-line">Starting…</div><div class="progress" style="height:10px"><div class="progress-bar bg-danger" id="rs-bar" style="width:0%"></div></div>`;
          const bar = body.querySelector("#rs-bar"), line = body.querySelector("#rs-line");
          try {
            const res = await resetAllData(plan, ({ col, done, total: tot }) => {
              if (bar) bar.style.width = (tot ? Math.round(done * 100 / tot) : 100) + "%";
              if (line) line.textContent = `${done} of ${tot} · ${col}`;
            });
            const lines = res.removed.filter((r) => r.count > 0).map((r) => `<tr><td>${esc(r.col)}</td><td class="text-end">${r.count}</td></tr>`).join("");
            body.innerHTML = `<div class="alert alert-success py-2 mb-2"><b>Done. ${res.total} document${res.total === 1 ? "" : "s"} deleted.</b></div>
              <div class="table-responsive" style="max-height:200px;overflow:auto"><table class="table table-sm mb-0"><tbody>${lines || '<tr><td>Nothing was stored.</td></tr>'}</tbody></table></div>
              ${res.authFailed.length ? `<div class="alert alert-warning py-2 mt-3 mb-0"><b>${res.authFailed.length} sign-in account${res.authFailed.length === 1 ? "" : "s"} could not be removed</b> — the app does not know ${res.authFailed.length === 1 ? "its" : "their"} password: ${esc(res.authFailed.map((a) => a.code || "one account").join(", "))}.<br><span class="small">They are gone from the app; remove them once in Firebase Console → Authentication if you want them out of Firebase too.</span></div>` : ""}
              <div class="small text-secondary mt-3">The app will open on the sign-in screen, and numbering starts again at R-0001 / M-0001. The confirmation code goes back to its default.</div>`;
            foot.innerHTML = `<button class="btn btn-gold px-4" id="rs-done">Done</button>`;
            w.querySelector("#rs-done").onclick = async () => { try { await logout(); } catch (e) {} location.reload(); };
          } catch (e) {
            body.innerHTML = `<div class="alert alert-danger py-2 mb-0">Stopped: ${esc(errText(e))}. What was already deleted stays deleted; nothing else was touched.</div>`;
            foot.innerHTML = `<button class="btn btn-soft px-3" data-bs-dismiss="modal">Close</button>`;
          }
        };
      };
    }
  });
}
