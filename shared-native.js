// AndroidX adds this origin-scoped transport in the hybrid app only.
const transport = window.SernovaTransport;
const handlers = new Set();
const inflight = new Map();
let sequence = 0, device = null, notifications = false, booted = false;
export const hybridNative = !!(transport && typeof transport.postMessage === "function");
const post = obj => transport.postMessage(JSON.stringify(obj));
function call(type) {
  return new Promise((resolve, reject) => {
    const id = "n" + (++sequence);
    const timer = setTimeout(() => {
      inflight.delete(id);
      reject(new Error(type === "locate" ? "The phone did not return a location. Try again." : "The phone did not finish notification setup."));
    }, type === "locate" ? 39000 : 18000);
    inflight.set(id, { resolve, reject, timer });
    try { post({ type, id }); } catch (e) { clearTimeout(timer); inflight.delete(id); reject(e); }
  });
}
export function startNative(version) {
  if (!hybridNative || booted) return;
  booted = true;
  transport.onmessage = ev => {
    let m;
    try { m = JSON.parse(ev.data); } catch (e) { return; }
    if (m.type === "state") {
      device = m.device || null;
      notifications = m.notificationsAllowed === true;
      for (const fn of handlers) { try { fn(device ? { ...device } : null); } catch (e) {} }
      return;
    }
    if (m.type !== "reply" || !inflight.has(m.id)) return;
    const pending = inflight.get(m.id); inflight.delete(m.id); clearTimeout(pending.timer);
    if (m.error) pending.reject(new Error(String(m.error))); else pending.resolve(m.data);
  };
  window.SernovaNative = Object.freeze({
    isMock: () => device?.mock ?? null,
    deviceInfo: () => device ? { ...device, apps: [...(device.apps || [])] } : null,
    subscribe(fn) {
      if (typeof fn !== "function") throw new TypeError("A callback is required");
      handlers.add(fn);
      fn(device ? { ...device, apps: [...(device.apps || [])] } : null);
      post({ type: "subscribe" });
      return () => handlers.delete(fn);
    },
    getLocation: () => call("locate")
  });
  post({ type: "ready", version });
}
export const getNativePosition = () => call("locate");
export const nativePushPermission = () => notifications ? "granted" : "default";
export const nativePushToken = (prompt = false) => call(prompt ? "push" : "pushExisting");
