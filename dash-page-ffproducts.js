// ===== Field Force: Products =====
import { state, subscribe, saveProduct, errText } from "./dash-data.js";
import { $, modal, toast, pageHead, skeleton } from "./dash-ui.js";
import { esc } from "./shared-utils.js";

const norm = (v) => String(v || "").toLowerCase().replace(/\s+/g, " ").trim();
const list = () => [...state.products.values()].map((p) => ({ id: p.id, name: p.name || "" })).sort((a, b) => a.name.localeCompare(b.name, "en"));

export default {
  title: "Products",
  render(host) {
    const draw = () => {
      if (!state.ready.reps && !state.products.size) { host.innerHTML = pageHead("Products", "") + skeleton(2); return; }
      const rows = list();
      host.innerHTML = pageHead("Products", "Product list: name only. These products feed the Products picker in Team.",
        `<button class="btn btn-gold px-3" id="ff-add"><i class="bi bi-plus-lg ms-1"></i> Add product</button>`)
        + `<div class="card-x">
            <div class="d-flex flex-wrap gap-2 align-items-center mb-3">
              <input class="form-control ff-q" type="search" placeholder="Search any part of a product name" style="max-width:420px">
              <span class="text-secondary small ms-auto">${rows.length} product${rows.length === 1 ? "" : "s"} · saved in Firestore</span>
            </div>
            <div class="table-responsive"><table class="table align-middle ff-tbl mb-0"><thead><tr><th>Name</th></tr></thead>
              <tbody>${rows.length ? rows.map((r) => `<tr data-q="${esc(r.name)}"><td><b>${esc(r.name)}</b></td></tr>`).join("")
                : `<tr><td><div class="empty"><i class="bi bi-box-seam"></i>No products yet. Use Add product.</div></td></tr>`}</tbody></table></div>
            <div class="ff-hint mt-3">Products are stored in the existing products collection, so plans and visits keep working with them.</div>
          </div>`;
      const q = host.querySelector(".ff-q");
      if (q) q.oninput = () => {
        const v = norm(q.value);
        host.querySelectorAll("tbody tr[data-q]").forEach((tr) => { tr.style.display = norm(tr.getAttribute("data-q")).indexOf(v) >= 0 ? "" : "none"; });
      };
      host.querySelector("#ff-add").onclick = () => form(draw);
    };
    draw();
    this._un = subscribe(draw);
  },
  destroy() { if (this._un) this._un(); }
};

function form(refresh) {
  
  const body = `<div class="ff-sec">Details</div>
    <div class="row g-3"><div class="col-12"><label class="form-label">Name</label><input class="form-control" id="ff-name" placeholder="e.g. Cardio Plus" value=""></div></div>
    <div class="ff-hint mt-2">Name only, as drawn on the sheet. Products entered here feed the Products picker in Team.</div>`;
  modal("Add product", body, {
    footer: `<button class="btn btn-soft px-3" data-bs-dismiss="modal">Cancel</button><button class="btn btn-gold px-4" id="ff-save">Save</button>`,
    onMount: (w, api) => {
      $("#ff-save", w).onclick = async () => {
        const b = $("#ff-save", w); b.disabled = true;
        try {
          await saveProduct($("#ff-name", w).value);
          api.close(); toast("Added", "ok"); refresh();
        } catch (e) { toast(e.message || errText(e), "err"); b.disabled = false; }
      };
    }
  });
}
