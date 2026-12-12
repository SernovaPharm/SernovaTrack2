// ===== Field Force: Team =====
import { state, errText } from "./dash-data.js";
import { $, modal, toast, pageHead, skeleton } from "./dash-ui.js";
import { esc } from "./shared-utils.js";
import {
  ff, onFF, startFF, ffReady, ffError, SPECS, nextCode, saveTeam,
  comboHtml, multiHtml, wireFF, val, pickVals
} from "./shared-ff.js";

const norm = (v) => String(v || "").toLowerCase().replace(/\s+/g, " ").trim();
const prodNames = () => [...state.products.values()].map((p) => p.name).filter(Boolean).sort((a, b) => a.localeCompare(b, "en"));

export default {
  title: "Team",
  render(host) {
    startFF();
    const draw = () => {
      if (!ffReady("teams")) { host.innerHTML = pageHead("Team", "") + skeleton(3); return; }
      const err = ffError("teams");
      const rows = ff.teams || [];
      host.innerHTML = pageHead("Team", "Teams: name, auto code, the products the team carries and its specialty.",
        `<button class="btn btn-gold px-3" id="ff-add"><i class="bi bi-plus-lg ms-1"></i> Add team</button>`)
        + (err ? `<div class="alert alert-danger">${esc(errText(err))}</div>` : "")
        + `<div class="card-x">
            <div class="d-flex flex-wrap gap-2 align-items-center mb-3">
              <input class="form-control ff-q" type="search" placeholder="Search any part of a team name, product or specialty" style="max-width:420px">
              <span class="text-secondary small ms-auto">${rows.length} team${rows.length === 1 ? "" : "s"} · saved in Firestore</span>
            </div>
            <div class="table-responsive"><table class="table align-middle ff-tbl mb-0"><thead><tr>
              <th>Name</th><th>Code</th><th>Products</th><th>Specialty</th><th></th>
            </tr></thead><tbody>${rows.length ? rows.map((r) => `<tr data-q="${esc([r.name, r.code, (r.products || []).join(" "), r.specialty].join(" "))}">
              <td><b>${esc(r.name)}</b></td>
              <td><span class="ff-code">${esc(r.code)}</span></td>
              <td>${(r.products || []).length ? (r.products || []).map((p) => `<span class="ff-tag">${esc(p)}</span>`).join(" ") : '<span class="text-secondary">—</span>'}</td>
              <td>${r.specialty ? `<span class="ff-tag">${esc(r.specialty)}</span>` : '<span class="text-secondary">—</span>'}</td>
              <td></td>
            </tr>`).join("") : `<tr><td colspan="5"><div class="empty"><i class="bi bi-people-fill"></i>No teams yet. Use Add team.</div></td></tr>`}</tbody></table></div>
            <div class="ff-hint mt-3">Products come from the Products screen and a team can carry more than one. Specialty is one value, chosen from the same searchable list as Job title.</div>
          </div>`;
      const q = host.querySelector(".ff-q");
      if (q) q.oninput = () => {
        const v = norm(q.value);
        host.querySelectorAll("tbody tr[data-q]").forEach((tr) => { tr.style.display = norm(tr.getAttribute("data-q")).indexOf(v) >= 0 ? "" : "none"; });
      };
      host.querySelector("#ff-add").onclick = () => form(null, draw);
    };
    draw();
    this._off = onFF(draw);
  },
  destroy() { if (this._off) this._off(); }
};

function form(row, refresh) {
  const isEdit = !!row;
  const body = `<div class="ff-sec">Details</div>
    <div class="row g-3">
      <div class="col-12 col-md-6"><label class="form-label">Name</label><input class="form-control" id="ff-name" placeholder="e.g. Gamma" value="${esc(row ? row.name : "")}"></div>
      <div class="col-12 col-md-6"><label class="form-label">Code (auto)</label><input class="form-control" id="ff-code" readonly value="${esc(row ? row.code : nextCode("teams"))}"></div>
    </div>
    <div class="ff-sec">Coverage</div>
    <div class="row g-3">
      <div class="col-12"><label class="form-label">Products</label>${multiHtml(prodNames(), "Search product", "List comes from Products. Pick as many as the team carries.")}</div>
      <div class="col-12"><label class="form-label">Specialty</label>${comboHtml(SPECS, "Search specialty", "One specialty per team.")}</div>
    </div>
    <div class="ff-hint mt-2">Data entry only.</div>`;

  modal(`${isEdit ? "Edit" : "Add"} team`, body, {
    size: "modal-lg",
    footer: `<button class="btn btn-soft px-3" data-bs-dismiss="modal">Cancel</button><button class="btn btn-gold px-4" id="ff-save">Save</button>`,
    onMount: (w, api) => {
      // القيم الحالية تتكتب قبل ربط المكوّنات عشان الشيبس تترسم بالمعالجات الصح
      if (row) {
        const multi = w.querySelector(".ff-multi");
        if (multi) multi.dataset.values = JSON.stringify(row.products || []);
        const sp = w.querySelectorAll(".ff-combo")[1];
        if (sp) { sp.querySelector(".ff-in").value = row.specialty || ""; sp.dataset.value = row.specialty || ""; }
      }
      wireFF(w);
      $("#ff-save", w).onclick = async () => {
        const b = $("#ff-save", w); b.disabled = true;
        try {
          const sp = w.querySelectorAll(".ff-combo")[1];
          const f = {
            name: val(w, "#ff-name"), code: val(w, "#ff-code"),
            products: pickVals(w, ".ff-multi"),
            specialty: sp ? (sp.dataset.value || sp.querySelector(".ff-in").value) : ""
          };
          await saveTeam(f, row ? row.id : null);
          api.close(); toast(isEdit ? "Saved" : "Added", "ok"); refresh();
        } catch (e) { toast(e.message || errText(e), "err"); b.disabled = false; }
      };
    }
  });
}
