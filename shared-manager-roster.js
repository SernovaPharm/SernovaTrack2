import { esc } from "./shared-utils.js";

export const ROSTER_VERSION = 1;
const roleOf = p => String(p.role || "").trim().toLowerCase();
const cleanName = v => typeof v === "string" ? v.normalize("NFKC").trim().replace(/\s+/g, " ") : "";
export const managerNameKey = v => cleanName(v).toLowerCase().replace(/[\s\-‐‑‒–]+/g, "");
const activeLabels = new Set(["active", "enabled", "current"]);
export function isCurrentManager(p) {
  if (!p || !["manager", "supervisor"].includes(roleOf(p))) return false;
  if ([p.active, p.isActive, p.enabled, p.isEnabled].includes(false) || [p.disabled, p.isDisabled, p.deleted, p.isDeleted, p.archived, p.demo, p.isDemo, p.test, p.isTest].includes(true) || p.deletedAt || p.archivedAt || p.disabledAt || p.suspendedAt) return false;
  const status = String(p.status ?? "").trim().toLowerCase();
  // Older official profiles have no status field. An explicit non-active status always overrides.
  return !status || activeLabels.has(status);
}
const ms = value => (value?.toMillis?.() ?? (typeof value === "number" ? value : Date.parse(value || ""))) || 0;
export function currentManagerProfiles(profiles) {
  const aliases = p => [p.uid && `uid:${p.uid}`, p.personId && `person:${p.personId}`, typeof p.email === "string" && p.email.trim() && `email:${p.email.trim().toLowerCase()}`, `name:${managerNameKey(p.name)}`].filter(Boolean);
  const candidates = profiles.filter(isCurrentManager).map(p => ({ ...p, name: cleanName(p.name) })).filter(p => p.uid && p.name.length > 0 && p.name.length <= 120);
  const explicit = p => activeLabels.has(String(p.status ?? "").trim().toLowerCase()) || p.active === true || p.enabled === true;
  candidates.sort((a, b) => Number(explicit(b)) - Number(explicit(a)) || Math.max(ms(b.updatedAt), ms(b.createdAt)) - Math.max(ms(a.updatedAt), ms(a.createdAt)) || a.uid.localeCompare(b.uid));
  const groups = [];
  for (const row of candidates) {
    const keys = aliases(row), matching = groups.filter(g => keys.some(k => g.keys.has(k)));
    if (!matching.length) { groups.push({ row, keys: new Set(keys) }); continue; }
    const keep = matching[0]; keys.forEach(k => keep.keys.add(k));
    for (const g of matching.slice(1)) { g.keys.forEach(k => keep.keys.add(k)); groups.splice(groups.indexOf(g), 1); }
  }
  return groups.map(g => g.row).sort((a, b) => a.name.localeCompare(b.name));
}
export async function publicManagerRoster(profiles) {
  return Promise.all(currentManagerProfiles(profiles).map(async p => {
    const key = String(p.personId || p.uid);
    const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(`sernova-manager:${key}`));
    const id = Array.from(new Uint8Array(digest).slice(0, 16), byte => byte.toString(16).padStart(2, "0")).join("");
    return { id, name: p.name };
  }));
}
export function readManagerRoster(data) {
  if (data?.rosterVersion !== ROSTER_VERSION || !Array.isArray(data.roster)) return null;
  const ids = new Set(), names = new Set();
  return data.roster.flatMap(row => {
    const name = cleanName(row?.name), key = managerNameKey(name);
    const id = typeof row?.id === "string" && /^[a-f0-9]{32}$/.test(row.id) ? row.id : "";
    if (!key || name.length > 120 || (id && ids.has(id)) || names.has(key)) return [];
    if (id) ids.add(id); names.add(key);
    return [{ id, name }];
  });
}
export const managerValue = row => row.id || managerNameKey(row.name);
export const managerOfVisit = (row, visit) => {
  if (!row || !visit) return false;
  if (row.id && visit.withManagerId) return row.id === visit.withManagerId;
  return managerNameKey(row.name) === managerNameKey(visit.withManager);
};
export function managerOptions(roster, current = "") {
  return `<option value="">All accompanying managers</option>${roster.map(m => {
    const value = managerValue(m); return `<option value="${esc(value)}" ${value === current ? "selected" : ""}>${esc(m.name)}</option>`;
  }).join("")}`;
}

export const productNameKey = v => cleanName(v).toLowerCase().replace(/\s+/g, "");
export function currentProducts(rows) {
  const candidates = rows.filter(p => isCurrentManager({ ...p, role: "manager" })).map(p => ({ ...p, name: cleanName(p.name) })).filter(p => p.name && p.name.length <= 80);
  candidates.sort((a, b) => {
    const active = p => activeLabels.has(String(p.status ?? "").trim().toLowerCase()) || p.active === true || p.enabled === true;
    return Number(active(b)) - Number(active(a)) || Math.max(ms(b.updatedAt), ms(b.createdAt)) - Math.max(ms(a.updatedAt), ms(a.createdAt)) || String(a.id).localeCompare(String(b.id));
  });
  const seen = new Set();
  return candidates.filter(p => { const key = productNameKey(p.name); if (seen.has(key)) return false; seen.add(key); return true; }).sort((a, b) => a.name.localeCompare(b.name));
}
