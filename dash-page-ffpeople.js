// ===== Field Force: Employees / Managers (سجلات بيانات فقط) =====
import { errText, createRep, createSupervisor } from "./dash-data.js";
import { $, modal, toast, confirmBox, pageHead, skeleton, blockedMsg } from "./dash-ui.js";
import { bulkBar, bulkCell, wireBulk } from "./shared-bulk.js";
import { esc } from "./shared-utils.js";
import {
  ff, onFF, startFF, ffReady, ffError, TITLES, nextCode, saveEmployee, deleteEmployee, managerUsers,
  comboHtml, dateHtml, wireFF, val
} from "./shared-ff.js";

const norm = (v) => String(v || "").toLowerCase().replace(/\s+/g, " ").trim();
const DEFAULT_PW = "123456";            // حساب المدير (لوحة التحكم)
const DEFAULT_PIN = "12345678";         // كود المندوب 8 أرقام حسب قاعدة التطبيق
// بيانات الدخول اللي المدير بيسلّمها للموظف/المدير بعد الإضافة
function credsBox(name, code, isMgr) {
  modal("Login ready", `<div class="alert alert-success py-2 mb-3"><b>${esc(name)}</b></div>
    <div class="row g-2"><div class="col-6"><label class="form-label">${isMgr ? "Login email" : "Code"}</label><input class="form-control" readonly value="${esc(isMgr ? String(code || "").toLowerCase() + "@pharmatrack.local" : code)}"></div>
    <div class="col-6"><label class="form-label">Password</label><input class="form-control" readonly value="${isMgr ? DEFAULT_PW : DEFAULT_PIN}"></div></div>
    <div class="small text-secondary mt-3">Hand these to ${esc(name)}. They change the password after the first sign-in.</div>`,
    { footer: `<button class="btn btn-gold px-4" data-bs-dismiss="modal">Done</button>` });
}

export function ffPeoplePage(kind) {
  const isMgr = kind === "managers";
  const label = isMgr ? "Managers" : "Employees";
  const one = isMgr ? "manager" : "employee";
  const titles = TITLES[kind];

  return {
    title: label,
    render(host) {
      startFF();
      const draw = () => {
        if (!ffReady(kind)) { host.innerHTML = pageHead(label, "") + skeleton(3); return; }
        const err = ffError(kind);
        const rows = ff[kind] || [];
        const teams = ff.teams.map((t) => t.name).filter(Boolean);
        const mgrs = ff.managers.map((m) => m.name).filter(Boolean);
        host.innerHTML = pageHead(
          label,
          "",
          `<button class="btn btn-gold px-3" id="ff-add"><i class="bi bi-plus-lg ms-1"></i> Add ${one}</button>`
        ) + (err ? `<div class="alert alert-danger">${esc(errText(err))}</div>` : "")
          + `<div class="card-x">
              <div class="d-flex flex-wrap gap-2 align-items-center mb-3">
                <input class="form-control ff-q" type="search" placeholder="Search any part of a name, code, team or area" style="max-width:420px">
                <span class="text-secondary small ms-auto">${rows.length} record${rows.length === 1 ? "" : "s"}</span>
              </div>
              ${bulkBar()}
              <div class="table-responsive"><table class="table align-middle ff-tbl mb-0"><thead><tr>
                <th class="bulk-td"></th><th>Full name</th><th>Code</th><th>Job title</th><th>Team</th>${isMgr ? "" : "<th>Manager</th>"}<th>Area</th><th>Hiring date</th><th></th>
              </tr></thead><tbody>${rows.length ? rows.map((r) => `<tr data-q="${esc([r.name, r.code, r.title, r.team, r.manager, r.area, r.hiredAt].join(" "))}">
                ${bulkCell(esc(r.id))}
                <td><b>${esc(r.name)}</b></td>
                <td><span class="ff-code">${esc(r.code)}</span></td>
                <td><span class="ff-tag">${esc(r.title)}</span></td>
                <td>${esc(r.team || "—")}</td>${isMgr ? "" : `
                <td>${esc(r.manager || "—")}</td>`}
                <td>${esc(r.area || "—")}</td>
                <td>${esc(r.hiredAt || "—")}</td>
                <td class="text-nowrap text-end"><button class="btn btn-soft btn-sm" data-edit="${esc(r.id)}" title="Edit"><i class="bi bi-pencil"></i></button>
                  <button class="btn btn-soft btn-sm text-danger" data-del="${esc(r.id)}" title="Delete"><i class="bi bi-trash"></i></button></td>
              </tr>`).join("") : `<tr><td colspan="9"><div class="empty"><i class="bi bi-people"></i>No ${one} records yet.</div></td></tr>`}</tbody></table></div>
            </div>`;

        const q = host.querySelector(".ff-q");
        if (q) q.oninput = () => {
          const v = norm(q.value);
          host.querySelectorAll("tbody tr[data-q]").forEach((tr) => { tr.style.display = norm(tr.getAttribute("data-q")).indexOf(v) >= 0 ? "" : "none"; });
        };
        const add = host.querySelector("#ff-add");
        if (add) add.onclick = () => form(null, teams, mgrs, draw);
        host.querySelectorAll("[data-edit]").forEach((b) => { b.onclick = () => form(rows.find((r) => r.id === b.getAttribute("data-edit")), teams, mgrs, draw); });
        wireBulk(host, async (ids) => {
          if (!(await confirmBox(`Delete ${ids.length} selected record${ids.length === 1 ? "" : "s"}?<br><span class="small">Records still referenced by others are skipped.</span>`, "Delete", true))) { draw(); return; }
          let done = 0, skipped = 0;
          for (const id of ids) { try { await deleteEmployee(kind, id); done += 1; } catch (e) { skipped += 1; } }
          toast(`Deleted ${done}${skipped ? `, skipped ${skipped}` : ""}`, skipped ? "inf" : "ok");
          draw();
        });
        host.querySelectorAll("[data-del]").forEach((b) => {
          b.onclick = async () => {
            const r = rows.find((x) => x.id === b.getAttribute("data-del"));
            if (!r) return;
            if (kind === "managers") {
              if (!ffReady("employees")) return blockedMsg("Cannot check references", "Employee records are still loading. Try again in a moment.");
              const used = managerUsers(r.name);
              if (used.length) return blockedMsg("Cannot delete manager", `<b>${esc(r.name)}</b> is named by ${used.length} employee record${used.length === 1 ? "" : "s"}. Update them first.`);
            }
            if (!(await confirmBox(`Delete ${one} <b>${esc(r.name)}</b> (${esc(r.code)})?<br><span class="small">This removes the record only. Nothing else is changed.</span>`, "Delete", true))) return;
            try { await deleteEmployee(kind, r.id); toast("Deleted", "ok"); } catch (e) { const m = e.message || errText(e); if (/^Cannot|still loading/.test(m)) blockedMsg("Cannot delete", esc(m)); else toast(m, "err"); }
          };
        });
      };
      draw();
      const off = onFF(draw);
      this._off = off;
    },
    destroy() { if (this._off) this._off(); }
  };

  function form(row, teams, mgrs, refresh) {
    const isEdit = !!row;
    const code = row ? row.code : nextCode(kind);
    const body = `<div class="ff-sec">Identity</div>
      <div class="row g-3">
        <div class="col-12 col-md-6"><label class="form-label">Full name</label><input class="form-control" id="ff-name" placeholder="e.g. Ahmed Abdallah" value="${esc(row ? row.name : "")}"></div>
        <div class="col-12 col-md-6"><label class="form-label">Code (auto)</label><input class="form-control" id="ff-code" readonly value="${esc(code)}"></div>
        <div class="col-12"><label class="form-label">Job title</label>${comboHtml(titles, "Search job title", "")}</div>
      </div>
      <div class="ff-sec">Assignment</div>
      <div class="row g-3">
        <div class="col-12 col-md-6"><label class="form-label">Team</label>${comboHtml(teams, "Search team", "")}</div>
        ${isMgr ? "" : `<div class="col-12 col-md-6"><label class="form-label">Manager</label>${comboHtml(mgrs, "Search manager", "")}</div>`}
        <div class="col-12 col-md-6"><label class="form-label">Area</label><input class="form-control" id="ff-area" placeholder="e.g. Dahar" value="${esc(row ? row.area : "")}"></div>
        <div class="col-12 col-md-6"><label class="form-label">Hiring date</label>${dateHtml()}</div>
      </div>
`;

    modal(`${isEdit ? "Edit" : "Add"} ${one}`, body, {
      size: "modal-lg",
      footer: `<button class="btn btn-soft px-3" data-bs-dismiss="modal">Cancel</button><button class="btn btn-gold px-4" id="ff-save">Save</button>`,
      onMount: (w, api) => {
        if (row) {
          const combos = w.querySelectorAll(".ff-combo");
          const setC = (el, v) => { if (!el) return; el.querySelector(".ff-in").value = v || ""; el.dataset.value = v || ""; };
          setC(combos[0], row.title);
          setC(combos[1], row.team);
          if (!isMgr) setC(combos[2], row.manager);
          const d = w.querySelector(".ff-din"); if (d) { d.value = row.hiredAt || ""; w.querySelector(".ff-date").dataset.value = row.hiredAt || ""; }
        }
        wireFF(w);
        $("#ff-save", w).onclick = async () => {
          const b = $("#ff-save", w); b.disabled = true;
          try {
            const combos = w.querySelectorAll(".ff-combo");
            const f = {
              name: val(w, "#ff-name"), code: val(w, "#ff-code"),
              title: combos[0] ? (combos[0].dataset.value || combos[0].querySelector(".ff-in").value) : "",
              team: combos[1] ? (combos[1].dataset.value || combos[1].querySelector(".ff-in").value) : "",
              manager: (!isMgr && combos[2]) ? (combos[2].dataset.value || combos[2].querySelector(".ff-in").value) : "",
              area: val(w, "#ff-area"), hiredAt: w.querySelector(".ff-date").dataset.value || val(w, ".ff-din")
            };
            await saveEmployee(kind, f, row ? row.id : null);
            api.close();
            if (!isEdit) {
              // كل سجل جديد بياخد حساب دخول بكلمة سر افتراضية 123456، وصاحبه يغيّرها بعد كده
              try {
                if (isMgr) await createSupervisor({ name: f.name, email: String(f.code || "").toLowerCase() + "@pharmatrack.local", password: DEFAULT_PW });
                else await createRep({ name: f.name, code: f.code, pin: DEFAULT_PIN, area: f.area, phone: "" });
                credsBox(f.name, f.code, isMgr);
              } catch (e) { toast("Record saved, but the login was not created: " + (e.message || errText(e)), "err", 7000); }
              toast("Added", "ok");
            } else toast("Saved", "ok");
            refresh();
          } catch (e) { const m = errText(e) || e.message; if (/^Cannot|still loading/.test(m)) { b.disabled = false; blockedMsg("Cannot save", esc(m)); } else { toast(m, "err"); b.disabled = false; } }
        };
      }
    });
  }
}

export default ffPeoplePage("employees");
