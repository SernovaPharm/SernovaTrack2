import { esc, fmtTime } from "./shared-utils.js";

export const trackingStyle = () => ({ rep: "circle", visit: "circle", color: "#1755af", line: true, names: true });
export const trackingControls = () => `<details class="tracking-controls"><summary><i class="bi bi-sliders" aria-hidden="true"></i> Map appearance</summary>
  <div class="tracking-controls-body">
    <label>Rep marker<select class="form-select form-select-sm" data-track-style="rep"><option value="circle">Circle</option><option value="rounded">Rounded square</option></select></label>
    <label>Visit points<select class="form-select form-select-sm" data-track-style="visit"><option value="circle">Circle</option><option value="rounded">Rounded square</option><option value="diamond">Diamond</option></select></label>
    <label class="tracking-color">Route &amp; visit color<input aria-label="Route and visit color" type="color" value="#1755af" data-track-style="color"></label>
    <label><input type="checkbox" data-track-style="line" checked> Show route line</label>
    <label><input type="checkbox" data-track-style="names" checked> Show rep names</label>
  </div></details>`;
export function bindTrackingControls(host, style, redraw) {
  const details = host.querySelector(".tracking-controls");
  details.open = !window.matchMedia("(max-width:700px)").matches;
  for (const input of details.querySelectorAll("[data-track-style]")) {
    const key = input.dataset.trackStyle, check = input.type === "checkbox";
    if (check) input.checked = style[key]; else input.value = style[key];
    input.oninput = () => { style[key] = check ? input.checked : input.value; redraw(); };
  }
}
export const hasGps = v => typeof v.lat === "number" && typeof v.lng === "number" && Math.abs(v.lat) <= 90 && Math.abs(v.lng) <= 180;
const when = v => v.serverTime?.toMillis?.() || Date.parse(v.deviceTime || "") || 0;
const pointGroups = visits => {
  const groups = new Map();
  for (const v of visits.filter(hasGps)) {
    const id = `${v.repId}|${v.dayKey || ""}`;
    if (!groups.has(id)) groups.set(id, []);
    groups.get(id).push(v);
  }
  return [...groups.values()].map(list => list.sort((a, b) => when(a) - when(b) || String(a.id).localeCompare(String(b.id))));
};
export function namedRepMarker(L, latLng, name, { shape = "circle", names = true, lifted = false, onClick } = {}) {
  name ||= "Rep";
  const short = name.split(/\s+/).map(bit => bit[0]).filter(Boolean).slice(0, 2).join("");
  const icon = L.divIcon({ className:`tracking-rep-icon tracking-${shape}`, iconSize:[64, 62], iconAnchor:[32, lifted ? 77 : 31], html:`<span data-nt><b dir="auto">${esc(names ? name : short || "•")}</b></span>` });
  const marker = L.marker(latLng, { icon, title: name, alt: name, zIndexOffset: 900, keyboard: !!onClick, interactive: !!onClick });
  if (onClick) marker.on("click", () => onClick(marker.getElement()));
  return marker;
}
export function drawTracking(L, map, visits, style, { layer, repName, onVisit } = {}) {
  if (layer) layer.clearLayers(); else layer = L.layerGroup().addTo(map);
  const color = /^#[\da-f]{6}$/i.test(style.color) ? style.color : "#1755af";
  const groups = pointGroups(visits), last = new Map(), pins = [];
  for (const group of groups) {
    const coordinates = group.map(v => [v.lat, v.lng]); pins.push(...coordinates);
    if (style.line && coordinates.length > 1) {
      L.polyline(coordinates, { className: "tracking-path-outline", color: "#fff", weight: 8, opacity: .88, interactive: false }).addTo(layer);
      L.polyline(coordinates, { className: "tracking-path", color, weight: 4.5, opacity: .94, interactive: false }).addTo(layer);
    }
    const colocated = new Map();
    group.forEach((v, i) => {
      const k = coordinates[i].join(","); if (!colocated.has(k)) colocated.set(k, []); colocated.get(k).push({ v, number: i + 1, coords: coordinates[i] });
      const existing = last.get(v.repId); if (!existing || when(v) >= when(existing.v)) last.set(v.repId, { v, number: i + 1 });
    });
    colocated.forEach(list => list.forEach(({ v, number, coords }, i) => {
      const px = (i - (list.length - 1) / 2) * 30;
      const title = `${number}. ${v.doctorName || "Visit"} · ${fmtTime(v.deviceTime || v.serverTime)}`;
      const icon = L.divIcon({ className: `tracking-visit-icon tracking-${style.visit}`, iconSize: [30, 30], iconAnchor: [15 - px, 15], html: `<span style="--tracking-color:${color}"><b>${number}</b></span>` });
      const popup = document.createElement("span"); popup.textContent = `${title}${v.area ? ` · ${v.area}` : ""}`;
      const marker = L.marker(coords, { icon, title, alt: title, riseOnHover: true }).addTo(layer).bindTooltip(esc(title));
      if (onVisit) marker.on("click", () => onVisit(v, number, marker.getElement())); else marker.bindPopup(popup);
    }));
  }
  for (const [id, { v, number }] of last) {
    const name = repName?.(id) || v.repName || id;
    namedRepMarker(L, [v.lat, v.lng], name, { shape: style.rep, names: style.names, lifted: true, onClick: onVisit ? origin => onVisit(v, number, origin) : null }).addTo(layer);
  }
  return { layer, pins };
}
