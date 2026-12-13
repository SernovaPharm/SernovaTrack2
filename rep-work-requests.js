import { db } from "./shared-firebase-config.js";
import { collection, doc, setDoc, serverTimestamp } from "./shared-fb.js";
import { state, authErrorText } from "./rep-data.js";
import { $, openSheet, toast } from "./rep-ui.js";
import { dayKeyOf, esc } from "./shared-utils.js";
import { REQUEST_COLLECTION, LEAVE_TYPES, TIME_TYPES, EXPENSE_TYPES, REQUEST_TYPES, EVENT_TYPES, readRequestFiles } from "./shared-work-requests.js";
import { ensureLeaflet } from "./shared-libs.js";

export const WORK_FORMS = [["leave", "Leaves"], ["timeoff", "Time Off Territory"], ["expense", "Expenses"], ["carexpense", "Car Expenses"], ["crequest", "Customer Request"], ["event", "Events"]];
const pick = (id, label, opts, attrs = "") => control(id, label, `<select class="form-select" id="${id}" ${attrs}>${opts}</select>`);
const options = (values) => values.map(x => `<option>${esc(x)}</option>`).join("");
const control = (id, label, html) => `<div><label class="form-label mb-1" for="${id}">${label}</label>${html}</div>`;
const text = (id, label, opts = "") => control(id, label, `<input class="form-control" id="${id}" ${opts}>`);
const date = (id, label, def = "") => text(id, label, `type="date" value="${def}" required`);
const money = (id, label, req = "") => text(id, label, `type="number" min="0" max="99999999" step="0.01" ${req}`);
const point = (id, label) => control(id, label, `<div class="d-flex gap-2"><input class="form-control" id="${id}" required readonly><button type="button" class="btn btn-soft" data-map-point="${id}">Map</button></div>`);

export function openWorkRequest(kind, enabled = () => true) {
  const name = WORK_FORMS.find(([k]) => k === kind)?.[1];
  if (!name || !state.uid || !state.repId || !enabled()) return;
  const today = dayKeyOf();
  const doctors = [...state.doctors.values()].sort((a, b) => a.name.localeCompare(b.name));
  const doctorOptions = doctors.map(d => `<option value="${esc(d.id)}">${esc(d.name)}${d.area ? ` (${esc(d.area)})` : ""}</option>`).join("");
  const desc = control("wr-desc", "Description", '<textarea class="form-control" id="wr-desc" rows="2" maxlength="600"></textarea>');
  const files = control("wr-files", ["carexpense", "event"].includes(kind) ? "Attachment" : "Attachments", `<input class="form-control" type="file" id="wr-files" ${["carexpense", "event"].includes(kind) ? "" : "multiple"} accept="image/*,.pdf,.doc,.docx,.xls,.xlsx"><small class="text-secondary">${["carexpense", "event"].includes(kind) ? "Photos are resized and compressed to 225 KiB. Other files: up to 225 KiB." : "Up to 3 files. Photos are resized and compressed to 225 KiB each. Other files: up to 225 KiB each."}</small><small class="d-block mt-1" id="wr-file-status" role="status"></small>`);
  const absence = kind === "leave" || kind === "timeoff";
  let fields;
  if (absence) fields = pick("wr-type", "Type *", options(kind === "leave" ? LEAVE_TYPES : TIME_TYPES)) + desc + `<div class="work-pair">${date("wr-start", "Start Date *", today)}${date("wr-end", "End Date *", today)}${pick("wr-ss", "Start shift", options(["AM", "PM"]))}${pick("wr-es", "End shift", options(["AM", "PM"]))}</div>`;
  if (kind === "expense") fields = date("wr-date", "Date *", today) + pick("wr-type", "Type *", options(EXPENSE_TYPES)) + desc + money("wr-cost", "Amount (EGP) *", "required");
  if (kind === "carexpense") fields = date("wr-date", "Date *", today) + desc + point("wr-from", "From *") + point("wr-to", "To *") + text("wr-km", "Distance (km) *", 'type="number" min="0" max="999999" step="0.01" required') + money("wr-cost", "Total Cost (EGP) *", "required");
  if (kind === "crequest") fields = pick("wr-doctor", "Customer Name *", '<option value="">Select a doctor</option>' + doctorOptions, "required") + date("wr-date", "Date *", today) + pick("wr-type", "Type", options(REQUEST_TYPES)) + text("wr-mobile", "Mobile", 'type="tel" maxlength="40"') + desc + text("wr-target", "Target Date", 'type="date"') + money("wr-cost", "Budgetary Cost (EGP)");
  if (kind === "event") fields = date("wr-date", "Date *", today) + text("wr-title", "Title *", 'required maxlength="160"') + pick("wr-type", "Type", options(EVENT_TYPES)) + date("wr-target", "Event Date *") + text("wr-time", "Event Time", 'type="time"') + desc + text("wr-venue", "Venue", 'maxlength="160"') + pick("wr-invitees", "Invitees", doctorOptions, 'multiple size="4"') + text("wr-count", "Number of invitees", 'value="0" readonly') + money("wr-per", "Cost per Doctor (EGP)") + money("wr-cost", "Total Cost (EGP)");
  openSheet(`<h5 class="mb-3">${name}</h5><form class="work-request-form">${fields}${files}<div class="d-flex gap-2"><button type="button" class="btn btn-soft flex-fill" data-close>Cancel</button><button class="btn btn-gold flex-fill" type="submit">Submit</button></div></form>`, (sheet, close) => {
    const form = $("form", sheet);
    const val = id => $(`#wr-${id}`, form)?.value.trim() || "";
    const selected = () => [...($("#wr-invitees", form)?.selectedOptions || [])].map(o => state.doctors.get(o.value)).filter(Boolean);
    const compute = () => { $("#wr-count", form).value = selected().length; if (val("per")) $("#wr-cost", form).value = (selected().length * Number(val("per"))).toFixed(2); };
    if (kind === "event") { $("#wr-invitees", form).onchange = compute; $("#wr-per", form).oninput = compute; }
    if (kind === "leave" || kind === "timeoff") $("#wr-es", form).value = "PM";
    if (kind === "crequest") $("#wr-doctor", form).onchange = () => { $("#wr-mobile", form).value = state.doctors.get(val("doctor"))?.phone || ""; };
    form.querySelectorAll("[data-map-point]").forEach(b => b.onclick = () => {
      const input = $(`#${b.dataset.mapPoint}`, form);
      openExpensePoint(input.value, value => { input.value = value; });
    });
    const fileInput = $("#wr-files", form), fileStatus = $("#wr-file-status", form);
    let preparation = Promise.resolve([]);
    fileInput.onchange = () => {
      fileStatus.textContent = fileInput.files.length ? "Preparing attachments…" : "";
      const ticket = readRequestFiles(fileInput); preparation = ticket;
      ticket.then(files => { if (ticket === preparation) fileStatus.textContent = files.map(f => `${f.name}: ${Math.ceil(f.size / 1024)} KiB ready`).join(" · "); }, e => { if (ticket === preparation) fileStatus.textContent = e.message; });
    };
    form.onsubmit = async event => {
      event.preventDefault();
      if (!enabled()) { close(); return toast("This section is no longer available.", "err"); }
      const submit = form.querySelector('[type="submit"]');
      if (!state.uid || !state.repId || !state.rep || !navigator.onLine || submit.disabled) return toast("Connect to the internet and sign in again if needed.", "err");
      if (absence && (val("start") > val("end") || (val("start") === val("end") && val("ss") === "PM" && val("es") === "AM"))) return toast("End must not be before start.", "err");
      if (kind === "carexpense" && (!val("from") || !val("to"))) return toast("Select both trip points on the map.", "err");
      const customer = state.doctors.get(val("doctor"));
      if (kind === "crequest" && !customer) return toast("Choose a doctor from your list.", "err");
      if (kind === "event" && !val("title")) return toast("Enter the title.", "err");
      if (kind === "event" && selected().length > 150) return toast("Select 150 invitees or fewer.", "err");
      const rep = state.rep, uid = state.uid, repId = state.repId;
      submit.disabled = true;
      try {
        let selection = preparation;
        let attachments = await selection;
        while (preparation !== selection) { selection = preparation; attachments = await selection; }
        if (!enabled()) throw new Error("This section is no longer available.");
        if (uid !== state.uid || repId !== state.repId) throw new Error("Sign in again before submitting.");
        const dateKey = val("date"), start = val("start"), end = val("end"), description = val("desc");
        const rec = { kind, repId, code: rep.code, employeeName: rep.name, createdBy: uid, createdAt: serverTimestamp(), description, attachments };
        if (["leave", "timeoff", "expense"].includes(kind)) rec.status = "pending";
        if (absence) Object.assign(rec, { type: val("type"), from: start, to: end, startShift: val("ss"), endShift: val("es") });
        if (kind === "expense") Object.assign(rec, { date: dateKey, type: val("type"), amount: Number(val("cost")) });
        if (kind === "carexpense") Object.assign(rec, { date: dateKey, from: val("from"), to: val("to"), km: Number(val("km")), amount: Number(val("cost")) });
        if (kind === "crequest") Object.assign(rec, { date: dateKey, type: val("type"), customerId: customer.id, customerName: customer.name, mobile: val("mobile"), targetDate: val("target"), amount: Number(val("cost")) });
        if (kind === "event") Object.assign(rec, { date: dateKey, title: val("title"), type: val("type"), eventDate: val("target"), timeFrom: val("time"), venue: val("venue"), invitees: selected().map(d => d.name), inviteeCount: selected().length, costPerDoctor: Number(val("per")), amount: Number(val("cost")) });
        await setDoc(doc(collection(db, REQUEST_COLLECTION)), rec);
        close(); toast(attachments.length ? `Submitted · ${attachments.map(f => `${Math.ceil(f.size / 1024)} KiB`).join(" + ")} attached` : "Submitted", "ok");
      } catch (e) { submit.disabled = false; toast(authErrorText(e), "err"); }
    };
  });
}

function openExpensePoint(previous, onPick) {
  openSheet(`<h5 class="mb-2">Choose a point</h5><div class="work-point-map" aria-label="Choose a map location"></div><p class="small my-2" data-point-help>Tap the map to select a point.</p><div class="d-flex gap-2"><button type="button" class="btn btn-soft flex-fill" data-close>Cancel</button><button type="button" class="btn btn-gold flex-fill" disabled data-use>Use point</button></div>`, async (sheet, close) => {
    const ready = await ensureLeaflet(), box = $(".work-point-map", sheet);
    if (!box.isConnected) return;
    if (!ready || !window.L) { $("[data-point-help]", sheet).textContent = "Map unavailable. Check your connection."; return; }
    const L = window.L, prev = previous ? previous.split(",").map(Number) : null;
    const map = L.map(box, { scrollWheelZoom: false }).setView(prev || [26.7, 30.3], prev ? 14 : 6);
    L.tileLayer("https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}", { maxZoom: 19, maxNativeZoom: 18, attribution: "Tiles &copy; Esri, HERE, Garmin, USGS" }).addTo(map);
    let marker, value;
    const select = ll => { if (marker) marker.setLatLng(ll); else marker = L.circleMarker(ll, { radius: 8 }).addTo(map); value = `${ll.lat.toFixed(6)}, ${ll.lng.toFixed(6)}`; $("[data-point-help]", sheet).textContent = value; $("[data-use]", sheet).disabled = false; };
    map.on("click", e => select(e.latlng));
    if (prev) select(L.latLng(prev));
    const cleanup = new MutationObserver(() => { if (!box.isConnected) { cleanup.disconnect(); map.remove(); } });
    cleanup.observe(sheet.parentElement.parentElement, { childList: true });
    $("[data-use]", sheet).onclick = () => { onPick(value); close(); };
  });
}
