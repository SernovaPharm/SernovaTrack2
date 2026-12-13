import { openMapVisitDetails } from "./dash-map-visit-details.js";
import { trackingStyle, trackingControls, bindTrackingControls, drawTracking } from "./shared-visit-tracking.js";
import { managerOptions, managerValue, managerOfVisit } from "./shared-manager-roster.js";
import { state, visitsRange } from "./dash-data.js";
import { visitsIn } from "./dash-analytics.js";
import { ensureLeaflet } from "./shared-libs.js";
import { $, filterBar, bindFilters, skeleton } from "./dash-ui.js";
import { esc, weekStartOf } from "./shared-utils.js";
import { L, repsList, areasList, newFilters, today, isReady } from "./dash-common.js";
// v1.73 fix: L() من dash-common بيحجب L العام بتاع Leaflet، فالخريطة كانت بتضرب
const Leaflet = () => window.L;   // lazy: المكتبة بتتحمّل عند فتح الشاشة

const f = newFilters("today");
let managerFilter = "";
const appearance = trackingStyle();
let focusRep = ""; // المندوب المحدد للتركيز على مساره
let map = null, token = 0;
const PALETTE = ["#0d47a1", "#6a1b9a", "#00695c", "#e65100", "#ad1457", "#283593", "#2e7d32", "#00838f", "#4e342e"];
const repColor = new Map();
function colorOf(rid) { if (!repColor.has(rid)) repColor.set(rid, PALETTE[repColor.size % PALETTE.length]); return repColor.get(rid); }

export default {
  title: "خريطة المتابعة",
  async render(host) {
    if (!isReady("reps", "doctors", "visits", "plans")) { host.innerHTML = skeleton(2); return; }
    // الخريطة بتتحمّل أول مرة تفتح الشاشة بس
    if (!(await ensureLeaflet())) { host.innerHTML = `<div class="alert alert-danger">تعذر تحميل مكتبة الخريطة. تأكد من الإنترنت وأعد المحاولة.</div>`; return; }
    const t = today();
    const manager = state.managers.find(m => managerValue(m) === managerFilter);
    if (!manager) managerFilter = "";
    const extra = `<div><label for="m-manager">Accompanying manager</label><select id="m-manager" class="form-select">${managerOptions(state.managers, managerFilter)}</select></div>`;
    host.innerHTML = filterBar({ reps: repsList(), areas: areasList(), f, extra }) + `
      <div class="map-sum" id="m-sum"></div>
      <div class="rep-strip" id="m-reps"></div>
      <div class="card-x">
        <div class="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-2">
          <small class="text-secondary">نقاط مرقمة من الزيارات المسجلة. الخط يربط النقاط بالترتيب، وليس تتبعًا مباشرًا.</small>
        </div>
        <div class="tracking-layout">${trackingControls()}<div class="map-wrap"><div id="map"></div>

        </div></div></div>`;
    bindFilters(host, f, () => this.render(host), t, weekStartOf);
    $("#m-manager", host).onchange = e => { managerFilter = e.target.value; this.render(host); };
    const my = ++token;
    if (map) { map.remove(); map = null; }
    map = Leaflet().map("map", { scrollWheelZoom: false }).setView([27.2579, 33.8116], 6);
    const osm = Leaflet().tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", { maxZoom: 19, attribution: "© OpenStreetMap", className: "tl-osm" });
    const sat = Leaflet().tileLayer("https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}", { maxZoom: 19, attribution: "© Esri" });
    const satLabels = Leaflet().tileLayer("https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}", { maxZoom: 19 });
    const hybrid = Leaflet().layerGroup([sat, satLabels]);
    osm.addTo(map);
    Leaflet().control.layers({ "Street map": osm, "Satellite": sat, "Satellite with labels": hybrid }, null, { position: "topleft" }).addTo(map);

    const base = await visitsRange(f.from, f.to);
    if (my !== token || !map) return;
    const vs = visitsIn(base, f.from, f.to, f).filter(v => !manager || managerOfVisit(manager, v));
    if (f.rep) focusRep = f.rep;
    else if (!vs.some(v => v.repId === focusRep)) focusRep = "";
    const shown = vs.filter(v => !focusRep || v.repId === focusRep);

    // شريط ملخص يشرح الخريطة
    const matched = shown.filter(v => v.locationStatus === "matched").length;
    const activeReps = new Set(shown.map(v => v.repId)).size;
    $("#m-sum", host).innerHTML = `
      <div class="ms"><b>${shown.length}</b><span>زيارة في الفترة</span></div>
      <div class="ms"><b>${matched}</b><span>داخل المنطقة</span></div>
      <div class="ms"><b>${shown.length - matched}</b><span>تحتاج مراجعة</span></div>
      <div class="ms"><b>${activeReps}</b><span>مندوب نشط</span></div>`;

    // شريط المناديب للتركيز
    const repIds = [...new Set(vs.map(v => v.repId))];
    const repsInFilter = repsList().filter(r => !f.rep || r.id === f.rep);
    $("#m-reps", host).innerHTML = repIds.length
      ? repIds.map(rid => { const r = state.reps.get(rid); const cnt = vs.filter(v => v.repId === rid).length;
          return `<button class="rep-chip ${focusRep === rid ? "on" : ""}" data-r="${rid}"><span class="dot" style="background:${colorOf(rid)}"></span>${esc(r?.name || rid)}<small>${cnt} زيارة</small></button>`; }).join("")
      : `<small class="text-secondary">لا توجد زيارات في هذه الفترة${repsInFilter.length ? "" : ""}.</small>`;
    $("#m-reps", host).onclick = e => { const c = e.target.closest("[data-r]"); if (!c) return; focusRep = focusRep === c.dataset.r ? "" : c.dataset.r; this.render(host); };

    let tracking;
    const draw = () => { tracking = drawTracking(Leaflet(), map, shown, appearance, {
      layer: tracking?.layer, repName: id => state.reps.get(id)?.name,
      onVisit: openMapVisitDetails
    }); };
    bindTrackingControls(host, appearance, draw);
    draw();
    if (tracking.pins.length) map.fitBounds(tracking.pins, { padding: [68, 80], maxZoom: 16 });
    else $("#m-reps", host).insertAdjacentHTML("beforeend", '<small class="text-secondary"> No recorded GPS points for this filter.</small>');

  },
  destroy() { if (map) { map.remove(); map = null; } }
};
