var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __esm = (fn, res, err) => function __init() {
  if (err) throw err[0];
  try {
    return fn && (res = (0, fn[__getOwnPropNames(fn)[0]])(fn = 0)), res;
  } catch (e) {
    throw err = [e], e;
  }
};
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __reExport = (target, mod, secondTarget) => (__copyProps(target, mod, "default"), secondTarget && __copyProps(secondTarget, mod, "default"));

// shared-fb.js
var shared_fb_exports = {};
__export(shared_fb_exports, {
  deleteApp: () => deleteApp,
  initializeApp: () => initializeApp2
});
import * as firebase_firestore_star from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
import * as firebase_auth_star from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import { initializeApp as initializeApp2, deleteApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
var init_shared_fb = __esm({
  "shared-fb.js"() {
    __reExport(shared_fb_exports, firebase_firestore_star);
    __reExport(shared_fb_exports, firebase_auth_star);
  }
});

// shared-firebase-config.js
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import { getAuth } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
function idbTimeout(pr, ms2, fallback) {
  return Promise.race([
    Promise.resolve(pr).catch(() => fallback),
    new Promise((r) => setTimeout(() => r(fallback), ms2))
  ]);
}
var IDB_MS = 800;
var WQ_DB = "pt-wq";
var WQ_STORE = "q";
var wqPending = 0;
var wqMem = [];
function wqOpenRaw() {
  return new Promise((resolve, reject) => {
    try {
      const req = indexedDB.open(WQ_DB, 1);
      req.onupgradeneeded = () => {
        try {
          const st = req.result.createObjectStore(WQ_STORE, { keyPath: "id", autoIncrement: true });
          st.createIndex("ts", "ts");
        } catch (e) {
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    } catch (e) {
      reject(e);
    }
  });
}
function wqOpen() {
  return idbTimeout(wqOpenRaw(), IDB_MS, null).then((d) => {
    if (!d) throw new Error("queue storage unavailable");
    return d;
  });
}
function wqAll() {
  if (!wqDbOk()) return Promise.resolve(wqMem.slice().sort((a, b) => a.ts - b.ts || (a.id || 0) - (b.id || 0)));
  return wqOpen().then((d) => new Promise((resolve) => {
    try {
      const tx = d.transaction(WQ_STORE, "readonly");
      const g = tx.objectStore(WQ_STORE).getAll();
      g.onsuccess = () => {
        d.close();
        const rows = g.result || [];
        rows.sort((a, b) => a.ts - b.ts || a.id - b.id);
        resolve(rows);
      };
      g.onerror = () => {
        d.close();
        resolve([]);
      };
    } catch (e) {
      d.close();
      resolve([]);
    }
  })).catch(() => []);
}
var wqSeq = 1;
function wqDbOk() {
  try {
    return wqStorageOk !== false;
  } catch (e) {
    return false;
  }
}
var wqStorageOk = true;
function wqMemPut(row) {
  row.id = wqSeq++;
  wqMem.push(row);
  return Promise.resolve(true);
}
function wqPut(row) {
  if (!wqDbOk()) return wqMemPut(row);
  return wqOpen().then((d) => new Promise((resolve) => {
    try {
      const tx = d.transaction(WQ_STORE, "readwrite");
      tx.objectStore(WQ_STORE).put(row);
      tx.oncomplete = () => {
        d.close();
        resolve(true);
      };
      tx.onerror = () => {
        d.close();
        resolve(false);
      };
    } catch (e) {
      d.close();
      resolve(false);
    }
  })).catch(() => {
    wqStorageOk = false;
    return wqMemPut(row);
  });
}
function wqDel(id) {
  if (!wqDbOk()) {
    wqMem = wqMem.filter((r) => r.id !== id);
    return Promise.resolve(true);
  }
  return wqOpen().then((d) => new Promise((resolve) => {
    try {
      const tx = d.transaction(WQ_STORE, "readwrite");
      tx.objectStore(WQ_STORE).delete(id);
      tx.oncomplete = () => {
        d.close();
        resolve(true);
      };
      tx.onerror = () => {
        d.close();
        resolve(false);
      };
    } catch (e) {
      d.close();
      resolve(false);
    }
  })).catch(() => false);
}
function wqBump(id) {
  return wqAll().then((rows) => {
    const r = rows.find((x) => x.id === id);
    if (!r) return false;
    r.tries = (r.tries || 0) + 1;
    r.nextAt = Date.now() + Math.min(3e5, 5e3 * Math.pow(2, r.tries));
    return wqPut(r);
  }).catch(() => false);
}
function wqReplacer(k, v) {
  try {
    if (v && typeof v === "object") {
      if (typeof v._methodName === "string") {
        return { __fv: v._methodName, args: v._arguments || v._elements || [] };
      }
      if (typeof v.seconds === "number" && typeof v.nanoseconds === "number") {
        return { __ts: v.seconds * 1e3 + Math.floor(v.nanoseconds / 1e6) };
      }
    }
  } catch (e) {
  }
  return v;
}
function wqReviver(k, v) {
  try {
    if (v && typeof v === "object") {
      if (typeof v.__ts === "number") return shared_fb_exports.Timestamp.fromMillis(v.__ts);
      if (typeof v.__fv === "string") {
        const fn = shared_fb_exports[v.__fv];
        if (typeof fn === "function") return fn.apply(null, Array.isArray(v.args) ? v.args : []);
      }
    }
  } catch (e) {
  }
  return v;
}
function wqOffline() {
  try {
    return typeof navigator !== "undefined" && navigator.onLine === false;
  } catch (e) {
    return false;
  }
}
function wqPathOf(ref) {
  try {
    return ref && typeof ref.path === "string" ? ref.path : "";
  } catch (e) {
    return "";
  }
}
function wqEnqueue(op, ref, data, opts) {
  try {
    const path = wqPathOf(ref);
    if (!path) return;
    const row = { op, path, ts: Date.now(), tries: 0, nextAt: 0 };
    if (op !== "del") {
      row.data = JSON.stringify(data === void 0 ? null : data, wqReplacer);
      row.opts = opts ? JSON.stringify(opts, wqReplacer) : "";
    }
    wqPut(row).then(() => {
      wqPending++;
      wqPaint();
    });
  } catch (e) {
  }
}
function wqRefFor(path) {
  const parts = String(path).split("/").filter(Boolean);
  return shared_fb_exports.doc(db, ...parts);
}
var wqBusy = false;
async function wqFlush() {
  if (wqBusy || wqOffline()) return;
  wqBusy = true;
  try {
    const rows = await wqAll();
    wqPending = rows.length;
    wqPaint();
    for (const r of rows) {
      if (r.nextAt && Date.now() < r.nextAt) continue;
      try {
        const ref = wqRefFor(r.path);
        if (r.op === "set") {
          const data = r.data ? JSON.parse(r.data, wqReviver) : {};
          const opts = r.opts ? JSON.parse(r.opts, wqReviver) : void 0;
          await (opts ? shared_fb_exports.setDoc(ref, data, opts) : shared_fb_exports.setDoc(ref, data));
        } else if (r.op === "upd") {
          const data = r.data ? JSON.parse(r.data, wqReviver) : {};
          await shared_fb_exports.updateDoc(ref, data);
        } else if (r.op === "del") {
          await shared_fb_exports.deleteDoc(ref);
        }
        await wqDel(r.id);
        wqPending = Math.max(0, wqPending - 1);
      } catch (e) {
        const code = String(e && (e.code || e.message) || "");
        if (code.indexOf("permission-denied") >= 0 || code.indexOf("invalid-argument") >= 0 || code.indexOf("not-found") >= 0) {
          wqRejected++;
          await wqDel(r.id);
          wqPending = Math.max(0, wqPending - 1);
        } else {
          await wqBump(r.id);
        }
      }
      wqPaint();
    }
  } catch (e) {
  }
  wqBusy = false;
}
var wqRejected = 0;
var lampState = "ok";
function lampPaint() {
  try {
    var el = document.getElementById("net-lamp");
    if (!el) {
      el = document.createElement("div");
      el.id = "net-lamp";
      el.setAttribute("role", "status");
      el.style.cssText = "position:fixed;top:8px;left:8px;z-index:2147483000;min-width:10px;height:10px;line-height:10px;border-radius:6px;font:700 9px/10px Arial,sans-serif;color:#fff;text-align:center;padding:0 2px;box-sizing:content-box;box-shadow:0 0 0 2px rgba(255,255,255,.65),0 1px 3px rgba(0,0,0,.25);transition:background .25s";
      document.body.appendChild(el);
    }
    var st = "ok", title = "Synced";
    var off = false;
    try {
      off = typeof navigator !== "undefined" && navigator.onLine === false;
    } catch (e) {
      off = false;
    }
    if (wqRejected > 0) {
      st = "rejected";
      title = wqRejected + " change(s) were rejected";
    } else if (wqPending > 0) {
      st = "pending";
      title = wqPending + " change(s) waiting to upload";
    } else if (off) {
      st = "offline";
      title = "No connection";
    }
    el.style.background = st === "ok" ? "#2ecc71" : st === "pending" ? "#f39c12" : st === "offline" ? "#9aa4b2" : "#e74c3c";
    el.style.minWidth = st === "rejected" ? "16px" : "10px";
    el.textContent = st === "rejected" ? String(wqRejected) : "";
    el.title = title;
    el.setAttribute("aria-label", title);
    el.dataset.state = st;
    lampState = st;
    cacheWarnPaint();
  } catch (e) {
  }
}
function lampBoot() {
  try {
    lampPaint();
    window.addEventListener("online", lampPaint);
    window.addEventListener("offline", lampPaint);
  } catch (e) {
  }
}
function wqPaint() {
  lampPaint();
}
// 6.247: reps ask for a password reset from the login screen; the manager sees it here
var PWREQ = [];
function pwReqBadge() {
  try {
    var host = document.getElementById("bell");
    var b = document.getElementById("pwreq-btn");
    if (!b) {
      if (!host || !host.parentNode) return;
      b = document.createElement("button");
      b.className = host.className;
      b.id = "pwreq-btn";
      b.title = "Password requests";
      b.style.position = "relative";
      b.innerHTML = '<i class="bi bi-key"></i><span id="pwreq-n" style="position:absolute;top:-3px;right:-3px;background:#e74c3c;color:#fff;border-radius:9px;font:700 10px/15px Arial;min-width:15px;height:15px;padding:0 3px"></span>';
      b.onclick = pwReqModal;
      host.parentNode.insertBefore(b, host.nextSibling);
    }
    var n = document.getElementById("pwreq-n");
    if (n) {
      n.textContent = PWREQ.length ? String(PWREQ.length) : "";
      n.style.display = PWREQ.length ? "block" : "none";
    }
    b.style.display = PWREQ.length ? "" : "none";
  } catch (e) {
  }
}
async function pwReqRefresh() {
  try {
    if (!state.uid || !["manager", "supervisor"].includes(String(state.me?.role || ""))) return;
    const s = await srvDocs((0, shared_fb_exports.query)((0, shared_fb_exports.collection)(db, "passwordRequests"), (0, shared_fb_exports.where)("status", "==", "open")));
    PWREQ = s.docs.map((d2) => Object.assign({ id: d2.id }, d2.data() || {}));
    pwReqBadge();
  } catch (e) {
  }
}
function pwReqModal() {
  const rows = PWREQ.map((r) => `<tr><td><b>${esc(r.code || r.id)}</b></td><td class="small">${esc(r.at && r.at.toDate ? r.at.toDate().toLocaleString() : "")}</td><td><button class="btn btn-gold btn-sm" data-code="${esc(r.code || r.id)}">Reset to ${esc(DEFAULT_REP_PASSWORD)}</button></td></tr>`).join("");
  modal("Password requests", `<p class="small text-secondary">A rep asked for a new password. Resetting sets it to <b>${esc(DEFAULT_REP_PASSWORD)}</b> and closes the request.</p>
    <table class="table table-sm"><thead><tr><th>Code</th><th>Asked</th><th></th></tr></thead><tbody>${rows || '<tr><td colspan="3" class="text-secondary">No open requests.</td></tr>'}</tbody></table>`, {
    footer: `<button class="btn btn-soft" data-bs-dismiss="modal">Close</button>`,
    onMount: (w, api) => {
      w.querySelectorAll("[data-code]").forEach((btn) => btn.onclick = async () => {
        const code = btn.getAttribute("data-code");
        if (!await confirmBox(`Reset the password of <b>${esc(code)}</b> to <b>${esc(DEFAULT_REP_PASSWORD)}</b>?`, "Reset password", true)) return;
        btn.disabled = true;
        try {
          const rep2 = collValues(state.reps).find((r) => normCode(r.code) === normCode(code)) || null;
          if (rep2) {
            await resetPin(rep2, DEFAULT_REP_PASSWORD);
          } else {
            const mgr2 = collValues(state.managers || []).find((m) => normCode(m.code) === normCode(code)) || null;
            if (!mgr2) throw new Error("No rep or manager with this code");
            const res2 = await attachManagerLogin({ name: mgr2.name, code: String(mgr2.code || code), password: DEFAULT_REP_PASSWORD });
            if (!res2 || res2.state === "error") throw new Error("Could not reset this manager password. Try again.");
            await saveManagerLogin(mgr2.id, { email: res2.email || "", loginCode: String(mgr2.code || code), ...res2 }).catch(() => {
            });
          }
          await wqUpd((0, shared_fb_exports.doc)(db, "passwordRequests", String(code)), { status: "done", doneAt: (0, shared_fb_exports.serverTimestamp)(), doneBy: String(state.uid || "") });
          toast2(`Password for ${code} is now ${DEFAULT_REP_PASSWORD}`, "ok", 12e3);
          api.close();
          pwReqRefresh();
        } catch (e) {
          btn.disabled = false;
          toast2(errText(e), "err");
        }
      });
    }
  });
}
setTimeout(function() {
  pwReqRefresh();
}, 6000);
setInterval(function() {
  try {
    if (navigator.onLine) pwReqRefresh();
  } catch (e) {
  }
}, 6e4);
setTimeout(lampBoot, 1200);
setTimeout(function() {
  try {
    (0, shared_fb_exports.getDocsFromCache)((0, shared_fb_exports.collection)(db, "users")).then(function(s) {
      if (s && s.size > 0) console.log("[sernova] disk cache restored " + s.size + " user docs on this load");
      else console.log("[sernova] disk cache empty on this load (normal on a first visit or after clearing site data)");
    }, function(e) {
      console.log("[sernova] disk cache read failed", e && (e.code || e.message));
    });
  } catch (e) {
  }
}, 3500);
function wqSet(ref, data, opts) {
  kindMemoDrop(ref);
  if (wqOffline()) wqEnqueue("set", ref, data, opts);
  return opts ? shared_fb_exports.setDoc(ref, data, opts) : shared_fb_exports.setDoc(ref, data);
}
function wqUpd(ref, data) {
  kindMemoDrop(ref);
  if (wqOffline()) wqEnqueue("upd", ref, data);
  return shared_fb_exports.updateDoc(ref, data);
}
function wqDel2(ref) {
  kindMemoDrop(ref);
  if (wqOffline()) wqEnqueue("del", ref);
  return shared_fb_exports.deleteDoc(ref);
}
function wqBatch(dbArg) {
  const real = shared_fb_exports.writeBatch(dbArg);
  const ops = [];
  const wrap = {
    set(ref, data, opts) {
      ops.push({ op: "set", path: wqPathOf(ref), data, opts });
      real.set(ref, data, opts);
      return wrap;
    },
    update(ref, data) {
      ops.push({ op: "upd", path: wqPathOf(ref), data });
      real.update(ref, data);
      return wrap;
    },
    delete(ref) {
      ops.push({ op: "del", path: wqPathOf(ref) });
      real.delete(ref);
      return wrap;
    },
    commit() {
      if (wqOffline()) {
        ops.forEach((o) => wqEnqueue(o.op, { path: o.path }, o.data, o.opts));
        return Promise.resolve();
      }
      return real.commit();
    }
  };
  return wrap;
}


import {
  initializeFirestore,
  memoryLocalCache,
  persistentLocalCache,
  persistentMultipleTabManager
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
var firebaseConfig = {
  apiKey: "AIzaSyC-yteBa9HM-W8_nExCNQgnGi4530QXo5Q",
  authDomain: "sernovamandop.firebaseapp.com",
  projectId: "sernovamandop",
  storageBucket: "sernovamandop.firebasestorage.app",
  messagingSenderId: "319320270890",
  appId: "1:319320270890:web:0a7c4e5e7b34f55d287b53"
};
var app = initializeApp(firebaseConfig);
var auth = getAuth(app);
var CACHE_KIND = "none";
var CACHE_IDB_OK = true;
var db = (function() {
  try {
    var d = initializeFirestore(app, { localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() }) });
    CACHE_KIND = "persistent";
    return d;
  } catch (e) {
    try {
      var d2 = initializeFirestore(app, { localCache: memoryLocalCache() });
      CACHE_KIND = "memory";
      console.warn("[sernova] persistent cache unavailable - memory cache only:", e && (e.message || e));
      return d2;
    } catch (e2) {
      CACHE_KIND = "none";
      return initializeFirestore(app, {});
    }
  }
})();
function cacheBroken() {
  return CACHE_KIND !== "persistent" || !CACHE_IDB_OK;
}
function cacheWarnPaint() {
  try {
    var el = document.getElementById("cache-warn");
    if (!cacheBroken()) {
      if (el) el.remove();
      return;
    }
    if (!el) {
      el = document.createElement("div");
      el.id = "cache-warn";
      el.style.cssText = "position:fixed;top:5px;left:24px;z-index:2147483000;background:#bdc3c7;color:#2c3e50;font:700 9px/12px Arial,sans-serif;padding:1px 5px;border-radius:6px;box-shadow:0 1px 3px rgba(0,0,0,.2)";
      el.textContent = "no offline cache";
      if (document.body) document.body.appendChild(el);
    }
    el.title = CACHE_KIND !== "persistent" ? "This browser did not accept the offline cache, so nothing is saved for offline use" : "The browser is blocking storage, so nothing is saved for offline use";
  } catch (e) {
  }
}
function cacheIdbProbe() {
  try {
    if (typeof indexedDB === "undefined" || !indexedDB) {
      CACHE_IDB_OK = false;
      console.warn("[sernova] IndexedDB missing - nothing will be saved for offline use");
      cacheWarnPaint();
      return;
    }
    var req = indexedDB.open("sernova-cache-probe", 1);
    req.onupgradeneeded = function() {
      try { req.result.createObjectStore("t"); } catch (e) { }
    };
    req.onsuccess = function() {
      try {
        var d = req.result;
        var tx = d.transaction("t", "readwrite");
        tx.objectStore("t").put(Date.now(), "k");
        tx.oncomplete = function() {
          try { d.close(); } catch (e) { }
          console.log("[sernova] cache=" + CACHE_KIND + " idb=ok");
        };
        tx.onerror = function() {
          CACHE_IDB_OK = false;
          console.warn("[sernova] IndexedDB write blocked - nothing will be saved for offline use");
          cacheWarnPaint();
        };
      } catch (e) { }
    };
    req.onerror = function() {
      CACHE_IDB_OK = false;
      console.warn("[sernova] IndexedDB blocked - nothing will be saved for offline use");
      cacheWarnPaint();
    };
  } catch (e) { }
}
setTimeout(cacheIdbProbe, 900);
function emptyDocsSnap() {
  return { docs: [], size: 0, empty: true, metadata: { fromCache: true, hasPendingWrites: false }, forEach: function() { } };
}
function emptyDocSnap() {
  return { exists: function() { return false; }, data: function() { return void 0; }, metadata: { fromCache: true, hasPendingWrites: false } };
}
function srvDocs(q) {
  var p;
  try {
    p = shared_fb_exports["getDocsFromServer"](q);
  } catch (e) {
    p = Promise.reject(e);
  }
  return Promise.resolve(p).catch(function() {
    try {
      return Promise.resolve(shared_fb_exports["getDocsFromCache"](q)).catch(function() { return emptyDocsSnap(); });
    } catch (e2) {
      return emptyDocsSnap();
    }
  });
}
function srvDoc(r) {
  var p;
  try {
    p = shared_fb_exports["getDocFromServer"](r);
  } catch (e) {
    p = Promise.reject(e);
  }
  return Promise.resolve(p).catch(function() {
    try {
      return Promise.resolve(shared_fb_exports["getDocFromCache"](r)).catch(function() { return emptyDocSnap(); });
    } catch (e2) {
      return emptyDocSnap();
    }
  });
}
var AUTH_ADMIN_URL = "https://sernova-auth-admin.mama-vet2028.workers.dev";

// shared-sections.js
init_shared_fb();
var SECTION_FLAGS = [
  ["b-visits", "Visits Log / Today & History"],
  ["b-plans", "Visits Plans"],
  ["doctors", "Doctors"],
  ["b-leaves", "Leaves"],
  ["b-timeoff", "Time Off Territory"],
  ["b-expenses", "Expenses"],
  ["b-car", "Car Expenses"],
  ["b-requests", "Customer Request"],
  ["b-events", "Events"]
];
var keys = new Set(SECTION_FLAGS.map(([key]) => key));
var clean = (source) => Object.fromEntries(SECTION_FLAGS.map(([key]) => [key, source?.[key] !== false]));
var flags = clean(null);
var started = false;
var subscribers = /* @__PURE__ */ new Set();
function sectionEnabled(key) {
  return !keys.has(key) || flags[key] !== false;
}
function watchSections(fn) {
  subscribers.add(fn);
  if (!started) {
    started = true;
    (0, shared_fb_exports.onSnapshot)((0, shared_fb_exports.doc)(db, "settings", "branding"), (snapshot) => {
      const next = clean(snapshot.data()?.enabledSections);
      if (JSON.stringify(flags) === JSON.stringify(next)) return;
      flags = next;
      for (const update of subscribers) update();
    }, (e) => console.warn("Section settings could not be refreshed", e));
  }
  return () => subscribers.delete(fn);
}
async function saveSections(source) {
  await wqSet((0, shared_fb_exports.doc)(db, "settings", "branding"), { enabledSections: clean(source) }, { merge: true });
}

// shared-build.js
var APP_BUILD = "6.274";

// shared-updater.js
var VURL = "version.json";
var EVERY = 20 * 1e3;
var SW_EVERY = 3 * 60 * 1e3;
var GAP = 10 * 1e3;
var MAX_TRY = 1;
var DEFER_MAX = 90 * 1e3;
var CORE = ["./version.json", "./app-rep.js", "./app-dash.js", "./rep.css", "./dash.css", "./shared-theme.css", "./rep.html", "./dashboard.html", "./index.html", "./sw.js", "./rep.webmanifest", "./manager.webmanifest", "./vendor/leaflet.js", "./vendor/leaflet.css", "./vendor/xlsx.full.min.js"];
var DONE = "pt-upd-done";
var TRY = "pt-upd-try";
var GIVEUP = "pt-upd-giveup";
var last = 0;
var busy = false;
var started2 = false;
var lastSw = 0;
var deferFrom = 0;
var deferTimer = null;
var inApk = () => {
  try {
    if (window.SernovaTransport || window.AndroidNative) return true;
    const ua = String(navigator.userAgent || "");
    return /SernovaTrack\//i.test(ua) || /;\s*wv\)/i.test(ua) || /Android/i.test(ua) && /Version\/[\d.]+.*Chrome\//i.test(ua);
  } catch (e) {
    return false;
  }
};
var readLS = (k) => {
  try {
    return localStorage.getItem(k) || "";
  } catch (e) {
    return "";
  }
};
var writeLS = (k, v) => {
  try {
    localStorage.setItem(k, v);
  } catch (e) {
  }
};
var readSS = (k) => {
  try {
    return sessionStorage.getItem(k) || "";
  } catch (e) {
    return "";
  }
};
var writeSS = (k, v) => {
  try {
    sessionStorage.setItem(k, v);
  } catch (e) {
  }
};
var nums = (s) => String(s || "").split(/[^0-9]+/).filter(Boolean).map((x3) => parseInt(x3, 10) || 0);
function isNewer(a, b) {
  const x3 = nums(a), y = nums(b), n = Math.max(x3.length, y.length);
  if (!n) return false;
  for (let i = 0; i < n; i++) {
    const p = x3[i] || 0, q2 = y[i] || 0;
    if (p !== q2) return p > q2;
  }
  return false;
}
async function warm() {
  try {
    await Promise.all(CORE.map((f4) => fetch(f4, { cache: "reload" }).catch(() => {
    })));
  } catch (e) {
  }
}
function uiBusy() {
  try {
    if (document.querySelector(".modal.show") || document.querySelector(".cf-bg")) return true;
    const ae = document.activeElement;
    if (ae && ["INPUT", "TEXTAREA", "SELECT"].includes(ae.tagName) && String(ae.value || "").trim()) return true;
  } catch (e) {
  }
  return false;
}
async function pokeSw(force) {
  if (!("serviceWorker" in navigator)) return;
  const t3 = Date.now();
  if (!force && t3 - lastSw < SW_EVERY) return;
  lastSw = t3;
  try {
    const regs = await navigator.serviceWorker.getRegistrations();
    for (const r of regs) {
      if (String(r.scope || "").indexOf("push-scope") >= 0) continue;
      try {
        await r.update();
      } catch (e) {
      }
      try {
        if (r.waiting) r.waiting.postMessage({ type: "SKIP_WAITING" });
      } catch (e) {
      }
    }
  } catch (e) {
  }
}
var triesFor = (b) => {
  const v = readSS(TRY);
  const p = v.split("|");
  return p[0] === b ? +p[1] || 0 : 0;
};
var BUILD_SEEN = "";
function begin(build2) {
  busy = true;
  BUILD_SEEN = build2;
  writeSS(DONE, build2);
  const n = triesFor(build2) + 1;
  writeSS(TRY, build2 + "|" + n);
  if (n > MAX_TRY) {
    writeSS(GIVEUP, build2);
    busy = false;
    return;
  }
  setTimeout(() => silentUpdate(build2), 300);
}
async function silentUpdate(build2) {
  // 6.170: نسخة جديدة = امسح كل حاجة وابدأ نضيف. مفيش استرجاع ولا warm.
  try {
    const regs = await navigator.serviceWorker.getRegistrations();
    for (const r of regs) {
      try {
        await r.unregister();
      } catch (e) {
      }
    }
  } catch (e) {
  }
  try {
    const ks = await caches.keys();
    await Promise.all(ks.map((k) => caches.delete(k)));
  } catch (e) {
  }
  const u = new URL(location.href);
  u.searchParams.set("v", build2 || APP_BUILD);
  u.searchParams.set("t", String(Date.now()));
  location.replace(u.href);
}
// 6.163: زرار تحديث صغير بيظهر بس لما السيرفر عنده نسخة أحدث.
var UPD_PILL = "";
function showUpdatePill(v) {
  try {
    if (!v) return;
    var el = document.getElementById("pt-upd-pill");
    if (!el) {
      el = document.createElement("button");
      el.id = "pt-upd-pill";
      el.type = "button";
      el.className = "pt-upd-pill";
      el.innerHTML = '<i class="bi bi-arrow-repeat" aria-hidden="true"></i><span>Update</span>';
      el.title = "A newer version is available - tap to update now";
      el.onclick = function () {
        el.disabled = true;
        el.classList.add("on");
        try { forceRefresh(); } catch (e) {}
      };
      document.body.appendChild(el);
    }
    UPD_PILL = v;
    el.dataset.v = v;
    el.hidden = false;
  } catch (e) {}
}
function hideUpdatePill() {
  try {
    var el = document.getElementById("pt-upd-pill");
    if (el) el.hidden = true;
  } catch (e) {}
}
async function forceRefresh() {
  busy = true;
  try {
    const regs = await navigator.serviceWorker.getRegistrations();
    for (const r of regs) {
      if (String(r.scope || "").indexOf("push-scope") >= 0) continue;
      try {
        await r.unregister();
      } catch (e) {
      }
    }
  } catch (e) {
  }
  try {
    const ks = await caches.keys();
    await Promise.all(ks.map((k) => caches.delete(k)));
  } catch (e) {
  }
  try {
    [DONE, TRY, GIVEUP, "pt-apk-upd"].forEach((k) => {
      try {
        sessionStorage.removeItem(k);
      } catch (e) {
      }
    });
  } catch (e) {
  }
  try {
    await fetch("./version.json", { cache: "reload" });
  } catch (e) {
  }
  const u = new URL(location.href);
  u.searchParams.set("_t", String(Date.now()));
  location.replace(u.href);
}
var forceBound = false;
function bindForceRefresh() {
  if (forceBound) return;
  forceBound = true;
  const SEL = ".brand, #brand-mark, .login .logo, .sb-logo, .topbar .brand, .login .brand";
  let timer2 = null;
  const stop2 = () => {
    if (timer2) {
      clearTimeout(timer2);
      timer2 = null;
    }
  };
  document.addEventListener("pointerdown", (e) => {
    const el = e.target && e.target.closest ? e.target.closest(SEL) : null;
    if (!el) return;
    stop2();
    timer2 = setTimeout(() => {
      timer2 = null;
      try {
        if (navigator.vibrate) navigator.vibrate(30);
      } catch (er) {
      }
      forceRefresh().catch(() => {
      });
    }, 3e3);
  }, true);
  ["pointerup", "pointercancel", "pointerleave", "pointermove"].forEach((ev) => document.addEventListener(ev, (e) => {
    if (ev === "pointermove") {
      if (e.buttons) return;
    }
    stop2();
  }, true));
  document.addEventListener("blur", stop2, true);
}
var APK_TRY = "pt-apk-upd";
async function apkCheck() {
  if (busy) return false;
  let b = "";
  try {
    const ac = new AbortController();
    const to = setTimeout(() => {
      try {
        ac.abort();
      } catch (e) {
      }
    }, 4e3);
    let r;
    try {
      r = await fetch(VURL + "?t=" + Date.now(), { cache: "no-store", signal: ac.signal });
    } finally {
      clearTimeout(to);
    }
    if (!r.ok) return false;
    const j = await r.json();
    b = String(j && (j.build || j.v) || "");
  } catch (e) {
    return false;
  }
  if (!b) return false;
  if (isNewer(b, APP_BUILD)) showUpdatePill(b); else hideUpdatePill();
  if (!isNewer(b, APP_BUILD)) return false;
  if (readSS(APK_TRY) === b) return false;
  if (uiBusy() && Date.now() - deferFrom < DEFER_MAX) {
    if (!deferFrom) deferFrom = Date.now();
    if (!deferTimer) deferTimer = setTimeout(() => {
      deferTimer = null;
      apkCheck();
    }, 5e3);
    return true;
  }
  deferFrom = 0;
  writeSS(APK_TRY, b);
  busy = true;
  try {
    await silentUpdate(b);
  } catch (e) {
    busy = false;
  }
  return true;
}
async function checkNow(force) {
  if (inApk()) return false;
  if (busy) return true;
  const t3 = Date.now();
  if (!force && t3 - last < GAP) return false;
  last = t3;
  let b = "";
  try {
    const ac = new AbortController();
    const to = setTimeout(() => {
      try {
        ac.abort();
      } catch (e) {
      }
    }, 4e3);
    let r;
    try {
      r = await fetch(VURL + "?t=" + t3, { cache: "no-store", signal: ac.signal });
    } finally {
      clearTimeout(to);
    }
    if (!r.ok) return false;
    const j = await r.json();
    b = String(j && (j.build || j.v) || "");
  } catch (e) {
    return false;
  }
  if (!b) return false;
  if (isNewer(b, APP_BUILD)) showUpdatePill(b); else hideUpdatePill();
  if (readSS(GIVEUP) === b) return false;
  pokeSw(force);
  if (!isNewer(b, APP_BUILD)) {
    if (readSS(DONE) === b) writeSS(DONE, "");
    return false;
  }
  if (new URL(location.href).searchParams.get("_v") === b) {
    if (readSS("pt-rb") === b) {
      writeSS(GIVEUP, b);
      return false;
    }
    writeSS("pt-rb", b);
    try {
      await forceRefresh();
    } catch (e) {
      writeSS(GIVEUP, b);
    }
    return true;
  }
  if (triesFor(b) >= MAX_TRY) {
    writeSS(GIVEUP, b);
    return false;
  }
  if (uiBusy() && Date.now() - deferFrom < DEFER_MAX) {
    if (!deferFrom) deferFrom = Date.now();
    if (!deferTimer) deferTimer = setTimeout(() => {
      deferTimer = null;
      checkNow(true);
    }, 5e3);
    return true;
  }
  deferFrom = 0;
  begin(b);
  return true;
}
async function guardAction() {
  if (busy) throw new Error("App is updating\u2026 one moment");
  if (Date.now() - last > 45 * 1e3) {
    const has = await checkNow(true);
    if (has || busy) throw new Error("App is updating\u2026 one moment");
  }
}
var LASTB = "pt-last-build";
function staleGuard() {
  try {
    const prev = readLS(LASTB) || "";
    if (prev && isNewer(prev, APP_BUILD)) {
      if (readSS("pt-stale-fix") !== prev) {
        writeSS("pt-stale-fix", prev);
        forceRefresh().catch(() => {
        });
        return true;
      }
      return false;
    }
    writeLS(LASTB, APP_BUILD);
  } catch (e) {
  }
  return false;
}
function initUpdate() {
  if (started2) return;
  if (staleGuard()) return;
  if (inApk()) {
    started2 = true;
    setTimeout(() => {
      apkCheck().catch(() => {
      });
    }, 1200);
    document.addEventListener("visibilitychange", () => {
      if (!document.hidden) setTimeout(() => {
        apkCheck().catch(() => {
        });
      }, 800);
    });
    window.addEventListener("online", () => {
      setTimeout(() => {
        apkCheck().catch(() => {
        });
      }, 800);
    });
    window.addEventListener("focus", () => setTimeout(() => {
      apkCheck().catch(() => {
      });
    }, 600));
    window.addEventListener("pageshow", (e) => {
      if (e.persisted) setTimeout(() => {
        apkCheck().catch(() => {
        });
      }, 600);
    });
    setInterval(() => {
      if (!document.hidden) apkCheck().catch(() => {
      });
    }, 60 * 1e3);
    window.__ptApkCheck = apkCheck;
    window.__ptForceRefresh = forceRefresh;
    bindForceRefresh();
    return;
  }
  started2 = true;
  checkNow(true);
  setInterval(() => checkNow(), EVERY);
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden) checkNow();
  });
  window.addEventListener("focus", () => checkNow());
  window.addEventListener("pageshow", (e) => {
    if (e.persisted) checkNow(true);
  });
  window.addEventListener("online", () => checkNow(true));
  window.__ptUpdater = { checkNow, APP_BUILD, isNewer, forceRefresh };
  bindForceRefresh();
}

// shared-theme.js
var KEY = "pt-theme";
function getPref() {
  try {
    return localStorage.getItem(KEY) || "dark";
  } catch (e) {
    return "dark";
  }
}
function effective() {
  const p = getPref();
  return p === "auto" ? window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light" : p;
}
function applyTheme() {
  const t3 = effective(), h = document.documentElement;
  h.setAttribute("data-theme", t3);
  h.setAttribute("data-bs-theme", t3);
  const m = document.querySelector('meta[name="theme-color"]');
  if (m) m.setAttribute("content", t3 === "dark" ? "#0A1424" : "#0B1F3A");
  window.dispatchEvent(new Event("pt-theme"));
}
function setPref(p) {
  try {
    localStorage.setItem(KEY, p);
  } catch (e) {
  }
  applyTheme();
}
applyTheme();
if (window.matchMedia) window.matchMedia("(prefers-color-scheme: dark)").addEventListener?.("change", () => {
  if (getPref() === "auto") applyTheme();
});

// shared-i18n.js
var getLang = () => "en";
var isEn = () => true;
var dateLoc = () => "en-GB";
function t(s) {
  return s;
}
var tExact = t;
function applyDir() {
  const root = document.documentElement;
  root.setAttribute("dir", "ltr");
  root.setAttribute("lang", "en");
  const link = [...document.querySelectorAll('link[href*="bootstrap"]')].find((x3) => /bootstrap(\.rtl)?\.min\.css/.test(x3.href));
  if (link && !link.href.endsWith("bootstrap.min.css")) link.href = link.href.replace(/bootstrap(\.rtl)?\.min\.css/, "bootstrap.min.css");
}
function translateTree() {
}
function registerNames() {
}

// shared-title.js
var APP_TITLE = "Sernova Dashboard";
function initTitleAnim() {
  const reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  document.title = APP_TITLE;
  if (reduce) return;
  const text = APP_TITLE + "   ";
  let i = 0, timer2 = null;
  const step = () => {
    document.title = text.slice(i) + text.slice(0, i);
    i = (i + 1) % text.length;
  };
  const start2 = () => {
    if (timer2) return;
    step();
    timer2 = setInterval(step, 420);
  };
  const stop2 = () => {
    if (timer2) {
      clearInterval(timer2);
      timer2 = null;
    }
    document.title = APP_TITLE;
  };
  document.addEventListener("visibilitychange", () => document.hidden ? stop2() : start2());
  window.addEventListener("focus", start2);
  window.addEventListener("blur", stop2);
  start2();
}

// shared-constants.js
var MATCH_RADIUS_M = 150;
var LOGIN_DOMAIN = "pharmatrack.local";
var APP_ANDROID_OPEN = "intent:#Intent;package=com.sernova.track;action=android.intent.action.MAIN;category=android.intent.category.LAUNCHER;S.browser_fallback_url=" + encodeURIComponent("https://github.com/SernovaPharm/SernovaTrack2/releases/latest") + ";end";
var DAYS = [
  { key: "sat", name: "Saturday" },
  { key: "sun", name: "Sunday" },
  { key: "mon", name: "Monday" },
  { key: "tue", name: "Tuesday" },
  { key: "wed", name: "Wednesday" },
  { key: "thu", name: "Thursday" },
  { key: "fri", name: "Friday" }
];
var LOC_STATUS = {
  matched: { label: "", cls: "success" },
  // بطلب من البشمهندس (10 ديسمبر): الشيب الأخضر «جوّه الحدود» ميتعرضش في الواجهة
  mismatch: { label: "Outside zone", cls: "danger" },
  reference: { label: "Reference location", cls: "gold" },
  pending: { label: "Pending sync", cls: "secondary" },
  missing: { label: "No location data", cls: "secondary" }
};
var REVIEW_STATUS = {
  pending: "Under review",
  confirmed: "Location confirmed",
  approved: "Visit approved",
  rejected: "Rejected"
};
var VISIT_KIND = { planned: "Planned", late: "Late", unplanned: "Unplanned" };
var VISIT_TYPE = { single: "Single", double: "Double" };
var COLORS = {
  navy: "#0F1B33",
  navy2: "#1B2C52",
  gold: "#C9962B",
  gold2: "#E8D5A3",
  bg: "#F6F7FB",
  success: "#1E8E5A",
  danger: "#C62F3E"
};

// shared-utils.js
var AR_DIGITS = "\u0660\u0661\u0662\u0663\u0664\u0665\u0666\u0667\u0668\u0669";
var FA_DIGITS = "\u06F0\u06F1\u06F2\u06F3\u06F4\u06F5\u06F6\u06F7\u06F8\u06F9";
function latinDigits(s) {
  return String(s ?? "").replace(/[٠-٩۰-۹]/g, (ch) => {
    const i = AR_DIGITS.indexOf(ch);
    return String(i >= 0 ? i : FA_DIGITS.indexOf(ch));
  });
}
function normText(s) {
  return latinDigits(s).toLowerCase().replace(/[\u064B-\u065F\u0670\u0640]/g, "").replace(/[أإآٱ]/g, "\u0627").replace(/ى/g, "\u064A").replace(/ة/g, "\u0647").replace(/^(د\.?|dr\.?|دكتور|الدكتور)\s+/i, "").replace(/\s+/g, " ").trim();
}
function esc(s) {
  return String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
}
function normCode(s) {
  return latinDigits(s).toLowerCase().replace(/[^a-z0-9_-]/g, "");
}
function repEmail(code, suffix = "") {
  return `${normCode(code)}${suffix ? "." + suffix : ""}@${LOGIN_DOMAIN}`;
}
var LOGIN_SUFFIX_CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
function loginSuffix(n = 4) {
  const a = new Uint32Array(n);
  try {
    globalThis.crypto.getRandomValues(a);
  } catch (e) {
    for (let i = 0; i < n; i++) a[i] = Math.floor(Math.random() * 1e9);
  }
  let out = "";
  for (let i = 0; i < n; i++) out += LOGIN_SUFFIX_CHARS[a[i] % LOGIN_SUFFIX_CHARS.length];
  return out;
}
function cyrb53(str, seed = 0) {
  let h1 = 3735928559 ^ seed, h2 = 1103547991 ^ seed;
  for (let i = 0; i < str.length; i++) {
    const ch = str.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  h1 = Math.imul(h1 ^ h1 >>> 16, 2246822507) ^ Math.imul(h2 ^ h2 >>> 13, 3266489909);
  h2 = Math.imul(h2 ^ h2 >>> 16, 2246822507) ^ Math.imul(h1 ^ h1 >>> 13, 3266489909);
  return (h2 >>> 0).toString(16).padStart(8, "0") + (h1 >>> 0).toString(16).padStart(8, "0");
}
function doctorId(name, area) {
  return "d_" + cyrb53(normText(name) + "|" + normText(area));
}
function haversine(lat1, lon1, lat2, lon2) {
  const R = 6371e3, rad = (x3) => x3 * Math.PI / 180;
  const dLat = rad(lat2 - lat1), dLon = rad(lon2 - lon1);
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(rad(lat1)) * Math.cos(rad(lat2)) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(a));
}
function refDistanceM(v, ref) {
  if (!v || !ref || typeof ref.lat !== "number" || typeof ref.lng !== "number") return null;
  const lat = Number(v.lat), lng = Number(v.lng);
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;
  return Math.round(haversine(lat, lng, ref.lat, ref.lng));
}
function locStatusOf(v, ref, radius) {
  const d = refDistanceM(v, ref);
  if (d == null) return "reference";
  return d <= (radius || MATCH_RADIUS_M) ? "matched" : "mismatch";
}
function serverIso(x3) {
  const t3 = x3 && x3.serverTime;
  if (!t3) return "";
  try {
    const d = typeof t3.toDate === "function" ? t3.toDate() : t3 instanceof Date ? t3 : typeof t3.seconds === "number" ? new Date(t3.seconds * 1e3) : null;
    return d && !isNaN(d.getTime()) ? d.toISOString() : "";
  } catch (e) {
    return "";
  }
}
var p2 = (n) => String(n).padStart(2, "0");
function dayKeyOf(d = /* @__PURE__ */ new Date()) {
  return `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`;
}
var S = (v) => typeof v === "string" ? v : v == null ? "" : String(v);
var DAYKEY_RE = /^\d{4}-\d{2}-\d{2}$/;
var validDayKey = (k) => typeof k === "string" && DAYKEY_RE.test(k);
function serverDayKey(x3) {
  const t3 = x3 && x3.serverTime;
  if (!t3) return "";
  try {
    const d = typeof t3.toDate === "function" ? t3.toDate() : t3 instanceof Date ? t3 : typeof t3.seconds === "number" ? new Date(t3.seconds * 1e3) : null;
    return d && !isNaN(d.getTime()) ? dayKeyOf(d) : "";
  } catch (e) {
    return "";
  }
}
function parseDayKey(k) {
  const [y, m, d] = k.split("-").map(Number);
  return new Date(y, m - 1, d, 12);
}
function addDays(k, n) {
  const d = parseDayKey(k);
  d.setDate(d.getDate() + n);
  return dayKeyOf(d);
}
function weekStartOf(k = dayKeyOf()) {
  const d = parseDayKey(k);
  return addDays(k, -((d.getDay() + 1) % 7));
}
function planDayKey(weekStart, i) {
  return addDays(weekStart, i);
}
function fmtShortDate(k) {
  if (!validDayKey(k)) return "\u2014";
  return parseDayKey(k).toLocaleDateString(dateLoc(), { day: "numeric", month: "short" });
}
function fmtTime(ts) {
  const d = toDate(ts);
  return d ? d.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit", hour12: true }) : "\u2014";
}
function fmtClock(v) {
  const m = /^(\d{1,2}):(\d{2})/.exec(String(v == null ? "" : v).trim());
  if (!m) return "";
  let h = Number(m[1]);
  const ap = h >= 12 ? "PM" : "AM";
  h = h % 12;
  if (h === 0) h = 12;
  return h + ":" + m[2] + " " + ap;
}
function fmtDateTime(ts) {
  const d = toDate(ts);
  if (!d) return "\u2014";
  return d.toLocaleDateString("en-GB", { day: "2-digit", month: "2-digit", year: "numeric" }) + " " + fmtTime(d);
}
function toDate(ts) {
  if (!ts) return null;
  if (ts.toDate) return ts.toDate();
  const d = new Date(ts);
  return isNaN(d) ? null : d;
}
function fmtDist(m) {
  return m == null ? "\u2014" : m >= 1e3 ? (m / 1e3).toFixed(1) + (isEn() ? " km" : " km") : Math.round(m) + (isEn() ? " m" : " m");
}
function pct(a, b) {
  return b > 0 ? Math.round(a * 100 / b) : 0;
}
function chunk(arr, n) {
  const o = [];
  for (let i = 0; i < arr.length; i += n) o.push(arr.slice(i, i + n));
  return o;
}
function mapsLink(lat, lng) {
  if (!Number.isFinite(lat) || !Number.isFinite(lng) || Math.abs(lat) > 90 || Math.abs(lng) > 180) return "";
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${lat},${lng}`)}`;
}
function planItems(plan) {
  if (!plan || !plan.days || !validDayKey(plan.weekStart)) return [];
  const out = [];
  DAYS.forEach((d, i) => {
    (Array.isArray(plan.days[d.key]) ? plan.days[d.key] : []).forEach((it, order) => {
      if (plan.status === "approved" && plan.approvedVisits && !plan.approvedVisits[d.key]?.includes(it.doctorId)) return;
      out.push({ ...it, dayKey: planDayKey(plan.weekStart, i), order, planId: plan.id });
    });
  });
  return out;
}
function drName(n) {
  return (typeof n === "string" ? n : n == null ? "" : String(n)).trim();
}
function stripDr(n) {
  const s = (typeof n === "string" ? n : n == null ? "" : String(n)).trim();
  return s.replace(/^(الدكتور|دكتور|د\.|د\/|د\s|dr[.\s])\s*/i, "");
}
function drDays(days) {
  const o = {};
  Object.entries(days && typeof days === "object" ? days : {}).forEach(([k, a]) => {
    o[k] = Array.isArray(a) ? a.map((it) => it && typeof it === "object" ? { ...it, doctorName: drName(it.doctorName) } : it) : a;
  });
  return o;
}
var _nm = (v) => String(v == null ? "" : v).trim().toLowerCase();
function employeeFor(employees, rep) {
  if (!rep) return null;
  const c = normCode(rep.code);
  const list3 = employees || [];
  return c && list3.find((e) => normCode(e.code) === c) || list3.find((e) => _nm(e.name) === _nm(rep.name)) || null;
}
function displayCode(v) {
  const s = String(v == null ? "" : v).trim();
  if (!s) return "";
  if (s.indexOf("@") >= 0) {
    const local = s.split("@")[0];
    const m = local.match(/^([rm])-(\d+)/i);
    return m ? m[1].toUpperCase() + "-" + m[2] : local.toUpperCase();
  }
  return s.toUpperCase();
}
var INTERNAL_LOGIN_DOMAIN = "@pharmatrack.local";
function appCreatedAccount(rep, registry) {
  if (!rep) return false;
  const uid = String(rep.authUid || rep.id || "");
  if (uid && registry && typeof registry.has === "function" && registry.has(uid)) return true;
  const email = String(rep.loginEmail || rep.email || "").trim().toLowerCase();
  return !!email && email.slice(-INTERNAL_LOGIN_DOMAIN.length) === INTERNAL_LOGIN_DOMAIN;
}
function sweepEligible(rep, registry, employees) {
  if (!rep) return false;
  if (employeeFor(employees || [], rep)) return false;
  return appCreatedAccount(rep, registry);
}
function managerRecordFor(managers, profile) {
  const list3 = managers || [];
  if (!profile) return null;
  const c = normCode(profile.code);
  if (c) {
    const byCode = list3.find((m) => normCode(m.code) === c);
    if (byCode) return byCode;
  }
  const n = String(profile.name == null ? "" : profile.name).trim().toLowerCase();
  return n && list3.find((m) => String(m.name == null ? "" : m.name).trim().toLowerCase() === n) || null;
}
var sweepNameKey = (v) => String(v == null ? "" : v).trim().toLowerCase().replace(/\s+/g, " ");
var sweepRoleKey = (p) => String(p && p.role || "").trim().toLowerCase();
function sweepPlan({ employees, users, profiles, registry, managers, selfUid, busy: busy3 } = {}) {
  const emps = employees || [], us = users || [], pr = profiles || [], reg = registry || [], mgrs = managers || [];
  if ((us.length || pr.length) && !reg.length) return { skip: "registry-empty", targets: [], kept: [] };
  if (!emps.length && (us.length || pr.length)) return { skip: "employees-empty", targets: [], kept: [] };
  const map2 = new Map(reg.map((t3) => [t3.id, t3]));
  const busyIds = new Set(busy3 || []);
  const targets = [];
  const kept = [];
  for (const u of us) {
    if (!sweepEligible({ id: u.id, ...u }, map2, emps)) continue;
    if (busyIds.has(String(u.id))) {
      kept.push({ kind: "rep", code: S(u.code) });
      continue;
    }
    targets.push({ kind: "rep", doc: u });
  }
  const self = String(selfUid || "");
  const realManagers = pr.filter((q2) => sweepRoleKey(q2) === "supervisor" && managerRecordFor(mgrs, q2));
  for (const p of pr) {
    const id = String(p.id || "");
    if (!id || id === self) continue;
    if (sweepRoleKey(p) !== "supervisor") continue;
    if (managerRecordFor(mgrs, p)) continue;
    if (!appCreatedAccount({ id, loginEmail: p.email, email: p.email }, map2)) continue;
    const myReps = us.filter((u) => String(u.managerId || "") === id);
    if (busyIds.has(id)) {
      kept.push({ kind: "manager", code: S(p.code) });
      continue;
    }
    if (myReps.length) {
      const cands = realManagers.filter((q2) => String(q2.id || "") !== id);
      const to = cands.find((q2) => sweepNameKey(q2.name) === sweepNameKey(p.name)) || (cands.length === 1 ? cands[0] : null);
      if (!to) {
        kept.push({ kind: "manager", code: S(p.code), why: "reps" });
        continue;
      }
      targets.push({ kind: "manager", doc: p, reassignTo: String(to.id || ""), reassignName: S(to.name), reassignCode: S(to.code) });
      continue;
    }
    targets.push({ kind: "manager", doc: p });
  }
  return { skip: null, targets, kept };
}

// shared-manager-roster.js
var MANAGER_DIRECTORY = "managerDirectory";
var roleOf = (p) => String(p.role || "").trim().toLowerCase();
var cleanName = (v) => typeof v === "string" ? v.normalize("NFKC").trim().replace(/\s+/g, " ") : "";
var managerNameKey = (v) => cleanName(v).toLowerCase().replace(/[\s\-‐‑‒–]+/g, "");
var activeLabels = /* @__PURE__ */ new Set(["active", "enabled", "current"]);
function isCurrentManager(p) {
  if (!p || !["manager", "supervisor"].includes(roleOf(p))) return false;
  if ([p.active, p.isActive, p.enabled, p.isEnabled].includes(false) || [p.disabled, p.isDisabled, p.deleted, p.isDeleted, p.archived, p.demo, p.isDemo, p.test, p.isTest].includes(true) || p.deletedAt || p.archivedAt || p.disabledAt || p.suspendedAt) return false;
  const status = String(p.status ?? "").trim().toLowerCase();
  return !status || activeLabels.has(status);
}
var ms = (value) => (value?.toMillis?.() ?? (typeof value === "number" ? value : Date.parse(value || ""))) || 0;
function currentManagerProfiles(profiles) {
  const aliases = (p) => [p.uid && `uid:${p.uid}`, p.personId && `person:${p.personId}`, typeof p.email === "string" && p.email.trim() && `email:${p.email.trim().toLowerCase()}`, `name:${managerNameKey(p.name)}`].filter(Boolean);
  const candidates = profiles.filter(isCurrentManager).map((p) => ({ ...p, name: cleanName(p.name) })).filter((p) => p.uid && p.name.length > 0 && p.name.length <= 120);
  const explicit = (p) => activeLabels.has(String(p.status ?? "").trim().toLowerCase()) || p.active === true || p.enabled === true;
  candidates.sort((a, b) => Number(explicit(b)) - Number(explicit(a)) || Math.max(ms(b.updatedAt), ms(b.createdAt)) - Math.max(ms(a.updatedAt), ms(a.createdAt)) || a.uid.localeCompare(b.uid));
  const groups = [];
  for (const row2 of candidates) {
    const keys2 = aliases(row2), matching = groups.filter((g) => keys2.some((k) => g.keys.has(k)));
    if (!matching.length) {
      groups.push({ row: row2, keys: new Set(keys2) });
      continue;
    }
    const keep = matching[0];
    keys2.forEach((k) => keep.keys.add(k));
    for (const g of matching.slice(1)) {
      g.keys.forEach((k) => keep.keys.add(k));
      groups.splice(groups.indexOf(g), 1);
    }
  }
  return groups.map((g) => g.row).sort((a, b) => a.name.localeCompare(b.name));
}
async function managerDirectoryId(uid) {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(`sernova-manager:${uid}`));
  return Array.from(new Uint8Array(digest).slice(0, 16), (byte) => byte.toString(16).padStart(2, "0")).join("");
}
async function directoryRecord(profile) {
  const name = cleanName(profile?.name);
  if (!isCurrentManager(profile) || !profile.uid || !name || name.length > 120) return null;
  const id = await managerDirectoryId(profile.uid);
  return { id, name, role: roleOf(profile), area: cleanName(profile.area).slice(0, 120), active: true };
}
function readManagerDirectory(snapshot) {
  if (snapshot.metadata.fromCache || snapshot.metadata.hasPendingWrites) return null;
  const names = /* @__PURE__ */ new Set();
  return snapshot.docs.map((d) => d.data()).filter((r) => r.active === true && typeof r.name === "string" && !!managerNameKey(r.name)).sort((a, b) => a.name.localeCompare(b.name) || a.id.localeCompare(b.id)).filter((r) => {
    const key = managerNameKey(r.name);
    if (names.has(key)) return false;
    names.add(key);
    return true;
  });
}
var managerValue = (row2) => row2.id || managerNameKey(row2.name);
var managerOfVisit = (row2, visit) => {
  if (!row2 || !visit) return false;
  if (row2.id && visit.withManagerId) return row2.id === visit.withManagerId;
  return managerNameKey(row2.name) === managerNameKey(visit.withManager);
};
function managerOptions(roster, current2 = "") {
  return `<option value="">All accompanying managers</option>${roster.map((m) => {
    const value = managerValue(m);
    return `<option value="${esc(value)}" ${value === current2 ? "selected" : ""}>${esc(m.name)}</option>`;
  }).join("")}`;
}

// shared-branding.js
init_shared_fb();
var DEFAULT_BRAND = { name: "PharmaTrack", logo: "" };
var BK = "pt-brand";
function brandCache(b) {
  try {
    localStorage.setItem(BK, JSON.stringify({ name: b && b.name || "", logo: b && b.logo || "" }));
  } catch (e) {
  }
}
function parseBranding(d) {
  const raw = d && typeof d === "object" ? d : {};
  const balances = {};
  if (raw.leaveBalances && typeof raw.leaveBalances === "object") {
    Object.entries(raw.leaveBalances).forEach(([k, v]) => {
      const n = Number(v);
      if (String(k).trim() && Number.isFinite(n) && n >= 0) balances[String(k).trim()] = n;
    });
  }
  const targets = {};
  if (raw.visitsTargets && typeof raw.visitsTargets === "object") {
    Object.entries(raw.visitsTargets).forEach(([k, v]) => {
      const n = Number(v);
      if (String(k).trim() && Number.isFinite(n) && n > 0) targets[String(k).trim()] = Math.round(n);
    });
  }
  Object.entries(raw).forEach(([k, v]) => {
    let m = /^leaveBalances\.(.+)$/.exec(k);
    if (m) {
      const n = Number(v);
      if (Number.isFinite(n) && n >= 0) balances[m[1].trim()] = n;
      return;
    }
    m = /^visitsTargets\.(.+)$/.exec(k);
    if (m) {
      const n = Number(v);
      if (Number.isFinite(n) && n > 0) targets[m[1].trim()] = Math.round(n);
    }
  });
  const types = [];
  if (Array.isArray(raw.leaveTypes)) {
    raw.leaveTypes.forEach((t3) => {
      if (!t3 || typeof t3 !== "object") return;
      const nm = String(t3.name || "").trim().slice(0, 40);
      const days = Number(t3.days);
      const who = t3.who === "rep" || t3.who === "manager" ? t3.who : "all";
      if (nm) types.push({ name: nm, days: Number.isFinite(days) && days > 0 ? Math.min(365, days) : 0, who });
    });
  }
  const roleNum = (v, max) => {
    const n = Number(v);
    return Number.isFinite(n) && n > 0 ? Math.min(max, n) : 0;
  };
  const rs = raw.roleSettings && typeof raw.roleSettings === "object" ? raw.roleSettings : {};
  const roleSettings = {
    rep: { leaveBalance: roleNum(rs.rep && rs.rep.leaveBalance, 365), visitsTarget: roleNum(rs.rep && rs.rep.visitsTarget, 9999) },
    manager: { leaveBalance: roleNum(rs.manager && rs.manager.leaveBalance, 365), visitsTarget: roleNum(rs.manager && rs.manager.visitsTarget, 9999) }
  };
  return {
    name: typeof raw.name === "string" && raw.name.trim() ? raw.name.trim().slice(0, 60) : DEFAULT_BRAND.name,
    logo: typeof raw.logo === "string" && raw.logo.startsWith("data:image/") ? raw.logo : "",
    kmRate: Number.isFinite(Number(raw.kmRate)) && Number(raw.kmRate) >= 0 ? Number(raw.kmRate) : 0,
    visitsTargets: targets,
    leaveBalances: balances,
    leaveTypes: types,
    roleSettings
  };
}
async function loadBranding() {
  try {
    const s = await (0, shared_fb_exports.getDoc)((0, shared_fb_exports.doc)(db, "settings", "branding"));
    const out = parseBranding(s.exists() ? s.data() || {} : {});
    brandCache(out);
    return out;
  } catch (e) {
    return { ...DEFAULT_BRAND, kmRate: 0, visitsTargets: {}, leaveBalances: {}, leaveTypes: [], roleSettings: { rep: { leaveBalance: 0, visitsTarget: 0 }, manager: { leaveBalance: 0, visitsTarget: 0 } } };
  }
}
function watchBranding(onData) {
  try {
    return (0, shared_fb_exports.onSnapshot)((0, shared_fb_exports.doc)(db, "settings", "branding"), (snap) => {
      try {
        onData(parseBranding(snap.exists() ? snap.data() || {} : {}));
      } catch (e) {
      }
    }, () => {
    });
  } catch (e) {
    return () => {
    };
  }
}
async function saveLeavePolicy({ repDays, managerDays } = {}) {
  const patch = { updatedAt: (0, shared_fb_exports.serverTimestamp)(), updatedBy: auth.currentUser && auth.currentUser.uid || "" };
  const set = (key, v, label) => {
    const n = Number(v);
    if (!Number.isFinite(n) || n < 0 || n > 365) throw new Error(`${label} must be between 0 and 365 days.`);
    patch[key] = Math.round(n * 10) / 10;
  };
  if (repDays != null) set("repDays", repDays, "Rep balance");
  if (managerDays != null) set("managerDays", managerDays, "Manager balance");
  await wqSet((0, shared_fb_exports.doc)(db, "settings", "leavePolicy"), patch, { merge: true });
  return patch;
}
async function saveOpsSettings({ kmRate, visitsTargets, leaveBalances, leaveTypes, roleSettings } = {}) {
  const ref = (0, shared_fb_exports.doc)(db, "settings", "branding");
  const patch = {};
  const needMap = visitsTargets != null || leaveBalances != null || leaveTypes != null;
  let current2 = {};
  if (needMap) {
    try {
      const snap = await (0, shared_fb_exports.getDoc)(ref);
      current2 = snap.exists() ? snap.data() || {} : {};
    } catch (e) {
      current2 = {};
    }
  }
  if (kmRate != null) {
    const v = Number(kmRate);
    if (!Number.isFinite(v) || v < 0 || v > 1e3) throw new Error("The rate per km must be between 0 and 1000.");
    patch.kmRate = v;
  }
  if (visitsTargets != null) {
    const map2 = { ...current2.visitsTargets && typeof current2.visitsTargets === "object" ? current2.visitsTargets : {} };
    Object.entries(visitsTargets).forEach(([k, v]) => {
      const code = String(k || "").trim();
      if (!code) return;
      const n = Number(v);
      if (Number.isFinite(n) && n > 0) map2[code] = Math.min(9999, Math.round(n));
      else delete map2[code];
    });
    patch.visitsTargets = map2;
  }
  if (leaveBalances != null) {
    const map2 = { ...current2.leaveBalances && typeof current2.leaveBalances === "object" ? current2.leaveBalances : {} };
    Object.entries(leaveBalances).forEach(([k, v]) => {
      const code = String(k || "").trim();
      if (!code) return;
      const n = Number(v);
      if (String(v) !== "" && Number.isFinite(n) && n >= 0) map2[code] = Math.min(365, Math.round(n * 10) / 10);
      else delete map2[code];
    });
    patch.leaveBalances = map2;
  }
  if (leaveTypes != null) {
    const list3 = (Array.isArray(leaveTypes) ? leaveTypes : []).map((t3) => {
      const nm = String(t3 && t3.name || "").trim().slice(0, 40);
      const n = Number(t3 && t3.days);
      const who = t3 && (t3.who === "rep" || t3.who === "manager") ? t3.who : "all";
      return nm ? { name: nm, days: Number.isFinite(n) && n > 0 ? Math.min(365, n) : 0, who } : null;
    }).filter(Boolean);
    patch.leaveTypes = list3;
  }
  if (roleSettings != null) {
    const clamp = (v, max) => {
      const n = Number(v);
      return Number.isFinite(n) && n > 0 ? Math.min(max, n) : 0;
    };
    patch.roleSettings = {
      rep: { leaveBalance: clamp(roleSettings.rep && roleSettings.rep.leaveBalance, 365), visitsTarget: clamp(roleSettings.rep && roleSettings.rep.visitsTarget, 9999) },
      manager: { leaveBalance: clamp(roleSettings.manager && roleSettings.manager.leaveBalance, 365), visitsTarget: clamp(roleSettings.manager && roleSettings.manager.visitsTarget, 9999) }
    };
  }
  if (!Object.keys(patch).length) return patch;
  await wqSet(ref, patch, { merge: true });
  return patch;
}
async function writeBranding(data) {
  const name = (data.name || "").trim().slice(0, 60) || DEFAULT_BRAND.name;
  const logo = typeof data.logo === "string" && data.logo.startsWith("data:image/") ? data.logo : "";
  if (logo.length > 4e5) throw new Error("Logo still too large after compression, try a smaller image");
  await wqSet((0, shared_fb_exports.doc)(db, "settings", "branding"), { name, logo }, { merge: true });
  return { name, logo };
}
function compressLogo(file, size = 180) {
  return new Promise((res, rej) => {
    const img = new Image();
    img.onload = () => {
      const c = document.createElement("canvas");
      c.width = size;
      c.height = size;
      const x3 = c.getContext("2d");
      const s = Math.min(size / img.width, size / img.height), wd = img.width * s, hd2 = img.height * s;
      x3.drawImage(img, (size - wd) / 2, (size - hd2) / 2, wd, hd2);
      URL.revokeObjectURL(img.src);
      res(c.toDataURL("image/png"));
    };
    img.onerror = () => rej(new Error("Could not read image"));
    img.src = URL.createObjectURL(file);
  });
}
var BRAND_ICON = "./icon-mark-v8.png";
function brandMark(br, cls = "logo") {
  const src = br && br.logo ? br.logo : BRAND_ICON;
  const k = cls.includes("brand-img") ? cls : cls + " brand-img";
  return `<img src="${src}" alt="" class="${k}">`;
}

// dash-data.js
init_shared_fb();

// shared-login-map.js
init_shared_fb();
var brandingDoc = () => (0, shared_fb_exports.doc)(db, "settings", "loginMap");
var TTL = 2e4;
var cache = null;
function normMap(m) {
  const out = {};
  if (!m || typeof m !== "object") return out;
  for (const k of Object.keys(m)) {
    const key = normCode(k);
    const v = typeof m[k] === "string" ? m[k].trim().toLowerCase() : "";
    if (key && v.indexOf("@") > 0) out[key] = v;
  }
  return out;
}
async function readLoginMap(force = false) {
  if (!force && cache && Date.now() - cache.at < TTL) return cache.map;
  let map2 = cache ? cache.map : {};
  if (!force && !Object.keys(map2).length) {
    try {
      const raw = localStorage.getItem("pt-login-map");
      if (raw) {
        const saved = JSON.parse(raw);
        if (saved && saved.map && Date.now() - Number(saved.at || 0) < 6048e5) map2 = normMap(saved.map);
      }
    } catch (e) {
    }
  }
  try {
    const s = await (0, shared_fb_exports.getDoc)(brandingDoc());
    const d = s && s.exists() ? s.data() || {} : {};
    map2 = normMap(d.logins);
  } catch (e) {
  }
  if (!Object.keys(map2).length) {
    try {
      const s2 = await (0, shared_fb_exports.getDoc)((0, shared_fb_exports.doc)(db, "settings", "branding"));
      const d2 = s2 && s2.exists() ? s2.data() || {} : {};
      map2 = normMap(d2.logins);
    } catch (e) {
    }
  }
  cache = { map: map2, at: Date.now() };
  try {
    localStorage.setItem("pt-login-map", JSON.stringify({ map: map2, at: Date.now() }));
  } catch (e) {
  }
  return map2;
}
function mappedEmail(map2, code) {
  const k = normCode(code);
  const v = map2 && typeof map2[k] === "string" ? map2[k] : "";
  return v && v.indexOf("@") > 0 ? v : "";
}
function codeVariants(c) {
  const out = [c];
  const noSep = String(c || "").replace(/[-_\s]/g, "");
  if (noSep && !out.includes(noSep)) out.push(noSep);
  const m = noSep.match(/^([a-z]+)(\d+)$/);
  if (m) {
    const d = m[1] + "-" + m[2];
    if (!out.includes(d)) out.push(d);
  }
  return out;
}
async function emailsForCode(code, opts = {}) {
  const c = normCode(code);
  if (!c) return [];
  const map2 = await readLoginMap();
  const out = [];
  const push = (e) => {
    const v = String(e || "").trim().toLowerCase();
    if (v && out.indexOf(v) < 0) out.push(v);
  };
  const vs = codeVariants(c);
  const record = String(c).match(/^([a-z]{1,3}-\d{1,6})-[a-z0-9]{4}$/);
  if (record) push(mappedEmail(map2, record[1]));
  for (const v of vs) push(mappedEmail(map2, v));
  for (const v of vs) push(repEmail(v));
  if (opts.legacy !== false) for (let i = 2; i <= 6; i++) push(repEmail(c, String(i)));
  return out;
}
async function writeLoginMapping(code, email) {
  const k = normCode(code);
  const em = String(email || "").trim().toLowerCase();
  if (!k) return "";
  if (!em || em === repEmail(k)) {
    await removeLoginMapping(k);
    return "";
  }
  await wqSet(brandingDoc(), { logins: { [k]: em } }, { merge: true });
  if (cache) cache = { map: { ...cache.map, [k]: em }, at: Date.now() };
  return em;
}
async function removeLoginMapping(code) {
  const k = normCode(code);
  if (!k) return false;
  if (cache && !(k in cache.map)) return false;
  try {
    await wqSet(brandingDoc(), { logins: { [k]: (0, shared_fb_exports.deleteField)() } }, { merge: true });
  } catch (e) {
    return false;
  }
  if (cache) {
    const m = { ...cache.map };
    delete m[k];
    cache = { map: m, at: Date.now() };
  }
  return true;
}
async function replaceLoginMap(want) {
  const next = normMap(want);
  try {
    await wqUpd(brandingDoc(), { logins: next });
  } catch (e) {
    await wqSet(brandingDoc(), { logins: next }, { merge: true });
  }
  cache = { map: next, at: Date.now() };
  return next;
}

// shared-password.js
var LATIN = /[A-Za-z]/;
var LETTER = /\p{L}/u;
var PASSWORD_MIN = 6;
function namePrefix(name) {
  let out = "";
  for (const ch of String(name == null ? "" : name).normalize("NFC")) {
    if (!LETTER.test(ch)) continue;
    out += LATIN.test(ch) ? ch.toLowerCase() : ch;
    if (out.length >= 3) break;
  }
  return out;
}
var eightDigits = () => {
  const b = new Uint32Array(1);
  if (globalThis.crypto && globalThis.crypto.getRandomValues) globalThis.crypto.getRandomValues(b);
  else b[0] = Math.floor(Math.random() * 4294967296);
  return String(1e7 + b[0] % 9e7);
};
var DEFAULT_REP_PASSWORD = "123456";
function defaultPassword(name) {
  return DEFAULT_REP_PASSWORD;
}
function passwordProblem(pw, opts = {}) {
  const p = String(pw == null ? "" : pw);
  if (p.length < PASSWORD_MIN) return `The password must be at least ${PASSWORD_MIN} characters`;
  if (p.length > 128) return "The password is too long";
  if (opts.defaultPw && p === String(opts.defaultPw)) return "Choose a password different from the default one";
  const lc = String(opts.loginCode || "").trim().toLowerCase();
  if (lc && p.toLowerCase() === lc) return "Choose a password different from your code";
  return "";
}
async function restAuth(path, body) {
  const r = await fetch("https://identitytoolkit.googleapis.com/v1/accounts:" + path + "?key=" + encodeURIComponent(firebaseConfig.apiKey), {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body)
  });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) {
    const m = String(j && j.error && j.error.message || "HTTP " + r.status);
    const e = new Error(m);
    e.code = "auth/" + m.toLowerCase().replace(/[^a-z0-9]+/g, "-");
    throw e;
  }
  return j;
}
async function changeOwnPassword(newPw) {
  const u = auth.currentUser;
  if (!u) throw new Error("Sign in again to change the password");
  const token2 = await u.getIdToken().catch(() => "");
  if (!token2) throw new Error("Sign in again to change the password");
  await restAuth("update", { idToken: token2, password: String(newPw == null ? "" : newPw), returnSecureToken: true });
  try {
    await u.getIdToken(true);
  } catch (e) {
  }
  return true;
}

// shared-ff.js
init_shared_fb();
var SPECIALTIES = [
  "Allergy & Immunology",
  "Anesthesiology",
  "Andrology",
  "Cardiology",
  "Cardiothoracic Surgery",
  "Chest / Pulmonology",
  "Clinical Pathology",
  "Clinical Pharmacy",
  "Community Medicine",
  "Critical Care",
  "Dentistry",
  "Dermatology",
  "Diabetes & Endocrinology",
  "Emergency Medicine",
  "ENT",
  "Family Medicine",
  "Gastroenterology & Hepatology",
  "General Practice",
  "General Surgery",
  "Geriatrics",
  "Gynaecology & Obstetrics",
  "Haematology",
  "Internal Medicine",
  "Nephrology",
  "Neurology",
  "Neurosurgery",
  "Nuclear Medicine",
  "Nursing",
  "Nutrition & Dietetics",
  "Occupational Medicine",
  "Oncology",
  "Ophthalmology",
  "Orthopaedics",
  "Paediatric Surgery",
  "Paediatrics",
  "Pain Management",
  "Pharmacy",
  "Physical Therapy & Rehabilitation",
  "Plastic Surgery",
  "Psychiatry",
  "Radiology",
  "Rheumatology",
  "Sports Medicine",
  "Urology",
  "Vascular Surgery",
  "Other"
];
var JOB_TITLES = [
  "Medical Representative",
  "Senior Medical Representative",
  "Area Manager",
  "District Manager",
  "Sales Manager",
  "Sales Director",
  "Product Manager",
  "Product Specialist",
  "Brand Manager",
  "Marketing Manager",
  "Marketing Director",
  "Business Unit Manager",
  "Key Account Manager",
  "Medical Science Liaison",
  "Training Manager",
  "Regulatory Affairs",
  "Pharmacovigilance",
  "Supply Chain",
  "Logistics",
  "Finance",
  "HR",
  "Administration",
  "General Manager",
  "Other"
];
var SPECS = SPECIALTIES;
var TITLES = { employees: JOB_TITLES, managers: JOB_TITLES };
var ff = { employees: [], managers: [], teams: [], ready: {}, err: {}, live: {} };
var subs = /* @__PURE__ */ new Set();
var onFF = (fn) => {
  subs.add(fn);
  return () => subs.delete(fn);
};
var notify = () => subs.forEach((f4) => {
  try {
    f4();
  } catch (e) {
    console.warn(e);
  }
});
var S2 = (v) => v == null ? "" : String(v);
var sortBy = (a, b, k) => S2(a[k]).localeCompare(S2(b[k]), "en");
var norm = (list3, k) => list3.sort((a, b) => sortBy(a, b, k));
var started3 = false;
function startFF() {
  if (started3) return;
  started3 = true;
  const w = (name, key, field) => (0, shared_fb_exports.onSnapshot)((0, shared_fb_exports.collection)(db, name), (s) => {
    const rawRows = s.docs.map((d) => {
      const v = { id: d.id, ...d.data() };
      if (v.code) v.code = String(v.code).toUpperCase();
      return v;
    });
    // 6.252: نفس سكوب المدير اللي على المناديب والأطباء والزيارات، بيتطبق على الموظفين والفرق
    ff.raw = ff.raw || {};
    ff.raw[key] = rawRows;
    ff[key] = scopeFFRows(key, rawRows);
    try {
      window.__ptFF = ff;
    } catch (e) {
    }
    norm(ff[key], field);
    ff.ready[key] = true;
    if (!s.metadata.fromCache) ff.live[key] = true;
    notify();
  }, (e) => {
    ff.err[key] = e;
    ff.ready[key] = true;
    notify();
  });
  w("employees", "employees", "name");
  w("managers", "managers", "name");
  w("teams", "teams", "name");
}
var ffReady = (k) => !!ff.ready[k];
var ffError = (k) => ff.err[k] || null;
var teamUsers = (name) => (asArray(ff.employees)).filter((e) => String(e.team || "").trim() === String(name || "").trim());
var managerUsers = (name) => (asArray(ff.employees)).filter((e) => String(e.manager || "").trim() === String(name || "").trim());
var plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;
async function freshTeamUsers(name) {
  const s = await (0, shared_fb_exports.getDocs)((0, shared_fb_exports.query)((0, shared_fb_exports.collection)(db, "employees"), (0, shared_fb_exports.where)("team", "==", String(name || "").trim())));
  return s.size;
}
async function freshManagerUsers(name) {
  const s = await (0, shared_fb_exports.getDocs)((0, shared_fb_exports.query)((0, shared_fb_exports.collection)(db, "employees"), (0, shared_fb_exports.where)("manager", "==", String(name || "").trim())));
  return s.size;
}
async function freshProductRefs(name) {
  const ts = await (0, shared_fb_exports.getDocs)((0, shared_fb_exports.collection)(db, "teams"));
  const teams = ts.docs.map((d) => d.data()).filter((t3) => (t3.products || []).indexOf(name) !== -1).map((t3) => String(t3.name || "")).filter(Boolean);
  const vs = await (0, shared_fb_exports.getDocs)((0, shared_fb_exports.query)((0, shared_fb_exports.collection)(db, "visits"), (0, shared_fb_exports.where)("products", "array-contains", name)));
  return { teams, visits: vs.size };
}
var newRecordId = (col) => (0, shared_fb_exports.doc)((0, shared_fb_exports.collection)(db, col)).id;
var SORT_KEY = { employees: "name", managers: "name", teams: "name" };
var apply = (key, list3) => {
  const k = SORT_KEY[key];
  if (k) norm(list3, k);
  ff[key] = list3;
  notify();
};
function ffUpsert(key, rec) {
  const before = ff[key];
  const list3 = (ff[key] || []).slice();
  const i = list3.findIndex((x3) => x3.id === rec.id);
  if (i >= 0) list3[i] = { ...list3[i], ...rec };
  else list3.push(rec);
  apply(key, list3);
  return before;
}
function ffRemove(key, id) {
  const before = ff[key];
  apply(key, (ff[key] || []).filter((x3) => x3.id !== id));
  return before;
}
function ffRemoveMany(key, ids) {
  const before = ff[key];
  const set = new Set(ids || []);
  apply(key, (ff[key] || []).filter((x3) => !set.has(x3.id)));
  return before;
}
function ffRevert(key, before) {
  if (before) {
    ff[key] = before;
    notify();
  }
}
var usedNums = (list3, re) => new Set((list3 || []).map((x3) => {
  const v = S2(x3.code).toUpperCase().match(re);
  return v ? parseInt(v[1], 10) : 0;
}).filter((n) => n > 0));
var freeNum = (used) => {
  let n = 1;
  while (used.has(n)) n += 1;
  return n;
};
var nextCode = (kind) => {
  const pad2 = (n) => String(n).padStart(4, "0");
  if (kind === "employees") return "R-" + pad2(freeNum(usedNums(ff.employees, /^R-(\d+)$/)));
  if (kind === "managers") return "M-" + pad2(freeNum(usedNums(ff.managers, /^M-(\d+)$/)));
  return "T-" + String(freeNum(usedNums(ff.teams, /^T-(\d+)$/))).padStart(2, "0");
};
var clean2 = (o) => {
  const out = {};
  for (const k in o) out[k] = typeof o[k] === "string" ? o[k].trim() : o[k];
  return out;
};
async function saveEmployee(kind, f4, id, opts = {}) {
  const col = kind === "employees" ? "employees" : "managers";
  const data = clean2({
    name: f4.name,
    code: f4.code,
    title: f4.title,
    team: f4.team,
    manager: f4.manager,
    managerId: f4.managerId,
    managerCode: f4.managerCode,
    managerName: f4.managerName,
    area: f4.area,
    hiredAt: f4.hiredAt
  });
  // 6.166: مسح المدير لازم يمسح الربط كمان، مش يسيب id قديم
  if (kind === "employees" && f4.managerId === "") {
    data.managerId = "";
    data.managerCode = "";
  }
  if (!data.name) throw new Error("Full name is required");
  if (!data.title) throw new Error("Job title is required");
  if (!data.hiredAt) throw new Error("Hiring date is required");
  const curEmp = id ? ((kind === "managers" ? ff.managers : ff.employees) || []).find((x3) => x3.id === id) : null;
  if (data.team && String(curEmp ? curEmp.team || "" : "").trim() !== data.team && !(asArray(ff.teams)).some((t3) => String(t3.name || "").trim() === data.team))
    throw new Error(`Team "${data.team}" does not exist. Pick it from the list.`);
  if (data.manager && String(curEmp ? curEmp.manager || "" : "").trim() !== data.manager && !(asArray(ff.managers)).some((m) => String(m.name || "").trim() === data.manager))
    throw new Error(`Manager "${data.manager}" does not exist. Pick it from the list.`);
  if (kind === "managers" && id) {
    const cur2 = (asArray(ff.managers)).find((x3) => x3.id === id);
    if (cur2 && String(cur2.name || "").trim() !== data.name) {
      const n = await freshManagerUsers(cur2.name);
      if (n) throw new Error(`Cannot rename: ${plural(n, "employee record still names", "employee records still name")} this manager. Update them first.`);
    }
  }
  // 6.184: مصدر واحد للحقيقة — خانة Manager في مودال الموظف بتكتب كمان users/{uid}.managerId
  // بنفس القيمة اللي زرار الفريق بيكتبها، فأي شاشة تقرأ من مكان واحد.
  const syncUserManager = async (empCode, empName, mgrId) => {
    try {
      const acc = collValues(state.reps).find((a) => normCode(a.code) === normCode(empCode) || mgrKeyOf(a.name) === mgrKeyOf(empName));
      if (!acc) return;
      const cur3 = S5(acc.managerId);
      const next = S5(mgrId);
      if (cur3 === next) return;
      await wqUpd((0, shared_fb_exports.doc)(db, "users", acc.id), { managerId: next });
    } catch (e) {
    }
  };
  if (kind === "employees") await syncUserManager(data.code, data.name, data.managerId);
  if (id) {
    await wqUpd((0, shared_fb_exports.doc)(db, col, id), { ...data, updatedAt: (0, shared_fb_exports.serverTimestamp)() });
    return { ...data, id };
  }
  const ref = opts.id ? (0, shared_fb_exports.doc)(db, col, opts.id) : (0, shared_fb_exports.doc)((0, shared_fb_exports.collection)(db, col));
  await wqSet(ref, { ...data, createdAt: (0, shared_fb_exports.serverTimestamp)() });
  return { ...data, id: ref.id };
}
async function saveManagerLogin(id, info = {}) {
  const patch = { loginEmail: S2(info.email), loginState: S2(info.state || "error"), loginAt: (0, shared_fb_exports.serverTimestamp)(), loginError: S2(info.error || "") };
  if (info.loginCode) patch.loginCode = S2(info.loginCode);
  if (info.uid) patch.loginUid = S2(info.uid);
  await wqUpd((0, shared_fb_exports.doc)(db, "managers", id), patch);
  return patch;
}
async function setManagerLoginFlag(id, blocked) {
  const patch = { loginBlocked: !!blocked, loginStateAt: (0, shared_fb_exports.serverTimestamp)() };
  await wqUpd((0, shared_fb_exports.doc)(db, "managers", id), patch);
  return patch;
}
async function deleteEmployee(kind, id) {
  if (kind === "managers") {
    const cur2 = (asArray(ff.managers)).find((x3) => x3.id === id);
    if (cur2) {
      const n = await freshManagerUsers(cur2.name);
      if (n) throw new Error(`Cannot delete: ${plural(n, "employee record still names", "employee records still name")} this manager.`);
    }
  }
  await wqDel2((0, shared_fb_exports.doc)(db, kind === "employees" ? "employees" : "managers", id));
}
async function saveTeam(f4, id, opts = {}) {
  const specs = Array.isArray(f4.specialties) ? f4.specialties.filter(Boolean) : f4.specialty ? [f4.specialty] : [];
  const data = clean2({ name: f4.name, code: f4.code, products: f4.products || [], specialties: specs, specialty: specs.join(" · ") });
  if (!data.name) throw new Error("Team name is required");
  if (!data.specialty) throw new Error("Specialty is required");
  if (id) {
    const cur2 = (asArray(ff.teams)).find((x3) => x3.id === id);
    if (cur2 && String(cur2.name || "").trim() !== data.name) {
      const n = await freshTeamUsers(cur2.name);
      if (n) throw new Error(`Cannot rename: ${plural(n, "employee record still uses", "employee records still use")} this team. Update them first.`);
    }
  }
  if (id) await wqUpd((0, shared_fb_exports.doc)(db, "teams", id), { ...data, updatedAt: (0, shared_fb_exports.serverTimestamp)() });
  else {
    const ref = opts.id ? (0, shared_fb_exports.doc)(db, "teams", opts.id) : (0, shared_fb_exports.doc)((0, shared_fb_exports.collection)(db, "teams"));
    await wqSet(ref, { ...data, createdAt: (0, shared_fb_exports.serverTimestamp)() });
    return { ...data, id: ref.id };
  }
  return data;
}
async function deleteTeam(id) {
  const cur2 = (asArray(ff.teams)).find((x3) => x3.id === id);
  if (!cur2) throw new Error("Team not found");
  const n = await freshTeamUsers(cur2.name);
  if (n) throw new Error(`Cannot delete: ${plural(n, "employee record still uses", "employee records still use")} this team.`);
  await wqDel2((0, shared_fb_exports.doc)(db, "teams", id));
}
var emptyAttrs = (empty2) => empty2 ? ` data-empty="${esc(empty2.text || "No match")}"${empty2.btn ? ` data-empty-act="${esc(empty2.act || "")}" data-empty-btn="${esc(empty2.btn)}"` : ""}` : "";
var comboHtml = (list3, ph, hint, empty2) => `<div class="ff-combo"${emptyAttrs(empty2)}><div class="ff-inwrap"><input class="form-control ff-in" type="text" placeholder="${esc(ph)}" autocomplete="off" data-list="${esc(list3.join("|"))}"><i class="bi bi-chevron-down ff-caret"></i></div><div class="ff-list d-none"></div>${hint ? `<div class="ff-hint">${esc(hint)}</div>` : ""}</div>`;
var multiHtml = (list3, ph, hint, extraCls, empty2) => `<div class="ff-combo ff-multi ${extraCls || ""}"${emptyAttrs(empty2)}><div class="ff-chips"></div><div class="ff-inwrap"><input class="form-control ff-in" type="text" placeholder="${esc(ph)}" autocomplete="off" data-list="${esc(list3.join("|"))}"><i class="bi bi-chevron-down ff-caret"></i></div><div class="ff-list d-none"></div>${hint ? `<div class="ff-hint">${esc(hint)}</div>` : ""}</div>`;
var dateHtml = (ph) => `<div class="ff-date"><input class="form-control ff-din" type="text" readonly placeholder="${esc(ph || "Pick a date")}" autocomplete="off"><i class="bi bi-calendar3 ff-dic"></i><div class="ff-cal d-none"></div></div>`;
var MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
var pad = (n) => (n < 10 ? "0" : "") + n;
function placePop(pop, anchor, gap, maxH) {
  const r = anchor.getBoundingClientRect(), vh = window.innerHeight, vw = window.innerWidth;
  pop.style.position = "fixed";
  pop.style.maxHeight = "none";
  pop.style.overflow = "visible";
  const host = pop.closest(".modal-content") || pop.closest(".sheet");
  const hr = host ? host.getBoundingClientRect() : null;
  const top0 = hr ? Math.max(8, hr.top + 6) : 8;
  const bot0 = hr ? Math.min(vh - 8, hr.bottom - 6) : vh - 8;
  const maxW = (hr ? Math.min(hr.width, vw) : vw) - 16;
  const w = Math.min(pop.dataset.w ? parseInt(pop.dataset.w, 10) : 300, Math.max(200, maxW));
  pop.style.width = w + "px";
  const full = pop.offsetHeight || 200;
  const cap = Math.min(full, maxH || 320);
  const below = bot0 - r.bottom - gap, above = r.top - gap - top0;
  const limit2 = Math.min(cap, Math.max(below, above));
  if (full > limit2) {
    pop.style.maxHeight = Math.max(110, limit2) + "px";
    pop.style.overflow = "auto";
  }
  const ph = Math.min(full, limit2);
  const side = below >= ph ? below : above;
  const h = ph;
  let wantTop = side === above ? r.top - gap - h : r.bottom + gap;
  wantTop = Math.max(top0, Math.min(wantTop, bot0 - h));
  pop.style.top = "0px";
  pop.style.left = "0px";
  const pr = pop.getBoundingClientRect();
  const left0 = hr ? hr.left + 8 : 8, right0 = hr ? hr.right - 8 : vw - 8;
  const wantLeft = Math.max(left0, Math.min(r.left, right0 - w));
  pop.style.left = wantLeft + "px";
  pop.style.top = wantTop - pr.top + "px";
  const pr2 = pop.getBoundingClientRect();
  pop.style.left = wantLeft + (wantLeft - pr2.left) + "px";
}
function wireFF(root) {
  root.querySelectorAll(".ff-combo").forEach((box) => {
    const inp = box.querySelector(".ff-in"), list3 = box.querySelector(".ff-list");
    const items = () => (inp.getAttribute("data-list") || "").split("|").filter(Boolean);
    const multi = box.classList.contains("ff-multi");
    const chips = box.querySelector(".ff-chips");
    let chosen = [];
    if (multi) {
      try {
        chosen = JSON.parse(box.dataset.values || "[]");
      } catch (e) {
        chosen = [];
      }
    }
    const setVal = (v) => {
      box.dataset.value = v || "";
    };
    const setVals = (a) => {
      chosen = a;
      box.dataset.values = JSON.stringify(a);
      paintChips();
    };
    function paintChips() {
      if (!chips) return;
      chips.innerHTML = chosen.map((v) => `<span class="ff-chip">${esc(v)}<b data-x="${esc(v)}">&times;</b></span>`).join("");
      chips.querySelectorAll("[data-x]").forEach((b) => {
        b.onclick = () => setVals(chosen.filter((x3) => x3 !== b.getAttribute("data-x")));
      });
    }
    function paint2() {
      const q2 = inp.value.trim().toLowerCase();
      const all = items();
      const hits = all.filter((x3) => (multi ? chosen.indexOf(x3) === -1 : true) && (q2 === "" || x3.toLowerCase().indexOf(q2) !== -1));
      if (!all.length) {
        const btn = box.dataset.emptyBtn || "";
        list3.innerHTML = `<div class="ff-none">${esc(box.dataset.empty || "Nothing to pick yet")}</div>` + (btn ? `<button type="button" class="ff-empty-act"><i class="bi bi-plus-lg ms-1"></i> ${esc(btn)}</button>` : "");
        return;
      }
      list3.innerHTML = hits.length ? hits.map((x3) => {
        const i = q2 ? x3.toLowerCase().indexOf(q2) : -1;
        const lab = i < 0 ? esc(x3) : esc(x3.slice(0, i)) + "<mark>" + esc(x3.slice(i, i + q2.length)) + "</mark>" + esc(x3.slice(i + q2.length));
        return `<button type="button" class="ff-opt" data-v="${esc(x3)}">${lab}</button>`;
      }).join("") : `<div class="ff-none">No match</div>`;
    }
    function show2() {
      paint2();
      list3.dataset.w = String(Math.max(240, Math.round(inp.getBoundingClientRect().width)));
      list3.classList.remove("d-none");
      placePop(list3, inp, 5);
    }
    function hide() {
      list3.classList.add("d-none");
    }
    inp.addEventListener("focus", show2);
    inp.addEventListener("input", show2);
    list3.addEventListener("mousedown", (ev) => {
      const act = ev.target.closest(".ff-empty-act");
      if (act) {
        ev.preventDefault();
        hide();
        box.dispatchEvent(new CustomEvent("ff:empty-action", { bubbles: true, detail: box.dataset.emptyAct || "" }));
        return;
      }
      const b = ev.target.closest(".ff-opt");
      if (!b) return;
      ev.preventDefault();
      const v = b.getAttribute("data-v");
      if (multi) {
        if (chosen.indexOf(v) === -1) setVals(chosen.concat([v]));
        inp.value = "";
        paint2();
        list3.classList.remove("d-none");
        placePop(list3, inp, 5);
      } else {
        inp.value = v;
        setVal(v);
        hide();
      }
    });
    inp.addEventListener("blur", () => setTimeout(hide, 140));
    inp.addEventListener("keydown", (e) => {
      if (e.key === "Escape") {
        hide();
        inp.blur();
      }
    });
    document.addEventListener("scroll", () => {
      if (!list3.classList.contains("d-none")) placePop(list3, inp, 5);
    }, true);
    window.addEventListener("resize", () => {
      if (!list3.classList.contains("d-none")) placePop(list3, inp, 5);
    });
    box._ffSetItems = (arr) => {
      inp.setAttribute("data-list", (arr || []).filter(Boolean).join("|"));
    };
    box._ffRepaint = paint2;
    if (multi) paintChips();
  });
  root.querySelectorAll(".ff-date").forEach((box) => {
    const inp = box.querySelector(".ff-din"), pop = box.querySelector(".ff-cal");
    const view = /* @__PURE__ */ new Date();
    view.setDate(1);
    let sel = null;
    const today2 = /* @__PURE__ */ new Date();
    function paint2() {
      const y = view.getFullYear(), m = view.getMonth();
      const startDow = (new Date(y, m, 1).getDay() + 6) % 7;
      const days = new Date(y, m + 1, 0).getDate();
      let html = `<div class="ff-cal-h"><button type="button" data-nav="-12" title="Previous year">&laquo;</button><button type="button" data-nav="-1" title="Previous month">&lsaquo;</button><b>${MONTHS[m]} ${y}</b><button type="button" data-nav="1" title="Next month">&rsaquo;</button><button type="button" data-nav="12" title="Next year">&raquo;</button></div><div class="ff-cal-w">${["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"].map((d) => `<span>${d}</span>`).join("")}</div><div class="ff-cal-g">`;
      for (let i = 0; i < startDow; i++) html += "<span></span>";
      for (let d = 1; d <= days; d++) {
        let cls = "ff-cal-d";
        if (sel && sel.getFullYear() === y && sel.getMonth() === m && sel.getDate() === d) cls += " on";
        if (today2.getFullYear() === y && today2.getMonth() === m && today2.getDate() === d) cls += " today";
        html += `<button type="button" class="${cls}" data-d="${d}">${d}</button>`;
      }
      pop.innerHTML = html + "</div>";
      pop.querySelectorAll("[data-nav]").forEach((b) => {
        b.onclick = () => {
          view.setMonth(view.getMonth() + parseInt(b.getAttribute("data-nav"), 10));
          paint2();
          placePop(pop, inp, 6);
        };
      });
      pop.querySelectorAll(".ff-cal-d").forEach((b) => {
        b.onclick = () => {
          sel = new Date(y, m, parseInt(b.getAttribute("data-d"), 10));
          inp.value = sel.getFullYear() + "-" + pad(sel.getMonth() + 1) + "-" + pad(sel.getDate());
          box.dataset.value = inp.value;
          pop.classList.add("d-none");
        };
      });
    }
    function open() {
      paint2();
      pop.classList.remove("d-none");
      placePop(pop, inp, 6);
    }
    inp.addEventListener("focus", open);
    inp.addEventListener("click", open);
    inp.addEventListener("blur", () => setTimeout(() => pop.classList.add("d-none"), 160));
    pop.addEventListener("mousedown", (ev) => ev.preventDefault());
    document.addEventListener("scroll", () => {
      if (!pop.classList.contains("d-none")) placePop(pop, inp, 6);
    }, true);
    window.addEventListener("resize", () => {
      if (!pop.classList.contains("d-none")) placePop(pop, inp, 6);
    });
  });
}
var val = (w, sel) => {
  const e = w.querySelector(sel);
  return e ? (e.value || "").trim() : "";
};
var pickVals = (w, sel) => {
  const e = w.querySelector(sel);
  if (!e) return [];
  try {
    return JSON.parse(e.dataset.values || "[]");
  } catch (x3) {
    return [];
  }
};

// shared-logins.js
var S3 = (v) => v == null ? "" : String(v).trim();
var normCode2 = (v) => S3(v).toUpperCase();
var LOGIN_HEADERS = ["Code", "Full name", "Role", "Job title", "Team", "Manager", "\u0628\u0627\u0633\u0648\u0631\u062F \u0645\u0624\u0642\u062A", "Login state", "Note"];
var EMAIL_COL = LOGIN_HEADERS.length;
var PW_COL = 6;
var STOPPED = /* @__PURE__ */ new Set(["inactive", "stopped", "suspended", "disabled", "blocked", "paused", "off", "deleted"]);
function isStoppedUser(u) {
  if (!u) return false;
  if (u.active === false) return true;
  const st4 = S3(u.status).toLowerCase();
  return !!st4 && STOPPED.has(st4);
}
function userForEmployee(employee, users) {
  const c = normCode2(employee && employee.code);
  if (!c) return null;
  return (users || []).find((u) => normCode2(u.code) === c) || null;
}
var UNKNOWN_NOTE = "Not stored. The app keeps no passwords: set a new one from this row (Reset password) if the rep needs it.";
function knownPassword() {
  return { password: "", source: "unknown", note: UNKNOWN_NOTE };
}
var sessionPw = /* @__PURE__ */ new Map();
var setSessionPw = (uid, pw) => {
  const k = S3(uid);
  if (k) sessionPw.set(k, String(pw || ""));
};
var getSessionPw = (uid) => sessionPw.get(S3(uid)) || "";
function employeeLogin(employee, users, pwMap) {
  const u = userForEmployee(employee, users);
  if (!u) return { password: "", state: "No login yet", note: "No login yet. Use New password.", email: "" };
  const stopped = isStoppedUser(u);
  const uid = S3(u.authUid) || S3(u.id);
  const k = knownPassword({ pwDefault: u.pwDefault, tempPw: "" });
  return { uid, password: k.password, state: stopped ? "Stopped" : "Active", note: (stopped ? "Account stopped. " : "") + k.note, email: S3(u.loginEmail) || S3(u.email) };
}
function managerLogin(manager, account, pwMap) {
  const m = manager || {}, a = account || null;
  const stopped = a && a.blocked != null ? a.blocked === true : m.loginBlocked === true;
  const hasLogin = !!(S3(m.loginUid) || S3(m.loginEmail) || a && a.hasLogin);
  if (!hasLogin) return { password: "", state: "No login yet", note: "No login yet. Use Reset password.", email: "" };
  const k = knownPassword({ pwDefault: a ? a.pwDefault : m.pwDefault, tempPw: "" });
  return { uid: S3(m.loginUid), password: k.password, state: stopped ? "Stopped" : "Active", note: (stopped ? "Account stopped. " : "") + k.note, email: S3(m.loginEmail) || S3(a && a.email) || "" };
}
var cleanCode = (v) => {
  const s = S3(v);
  if (!s) return "";
  if (s.indexOf("@") < 0) return s.toUpperCase();
  const m = s.split("@")[0].match(/^([rm])-(\d+)/i);
  return m ? m[1].toUpperCase() + "-" + m[2] : s.split("@")[0].toUpperCase();
};
var shownEmail = (e) => {
  const v = S3(e);
  if (!v) return "";
  // الإيميل الداخلي (code@sernova.local) عادي؛ أي إيميل حقيقي بيتخفي
  return /@sernova\.local$/i.test(v) ? v : "Manager (Admin)";
};
var row = (code, name, role, title, team, manager, login2) => [cleanCode(code), S3(name), S3(role), S3(title), S3(team), S3(manager), getSessionPw(login2.uid) || "", login2.state, login2.note, shownEmail(login2.email)];
function employeeRows(employees, users, pwMap) {
  const list3 = employees || [];
  const seen = /* @__PURE__ */ new Set();
  const rows2 = list3.map((e) => {
    const u = userForEmployee(e, users);
    if (u) seen.add(u.id || normCode2(u.code));
    return row(e.code, e.name, "Rep", e.title, e.team, e.manager, employeeLogin(e, users, pwMap));
  });
  for (const u of users || []) {
    const id = u.id || normCode2(u.code);
    if (seen.has(id)) continue;
    rows2.push(row(u.code, u.name, "Rep", u.title, u.team, u.manager, employeeLogin({ code: u.code }, users, pwMap)));
  }
  return rows2;
}
function managerRows(managers, accounts, pwMap) {
  const map2 = accounts instanceof Map ? accounts : new Map(Object.entries(accounts || {}));
  return (managers || []).map((m) => row(m.code, m.name, m.role === "manager" ? "General manager" : "Supervisor", m.title, m.team, m.manager, managerLogin(m, map2.get(S3(m.loginUid)) || null, pwMap)));
}
var stripMeta = (rows2) => (rows2 || []).map((r) => r.slice(0, LOGIN_HEADERS.length));
function loginSummary(rows2) {
  const all = rows2 || [];
  const known = all.filter((r) => S3(r[PW_COL]) !== "").length;
  return { total: all.length, known, unknown: all.length - known };
}

// shared-auth-admin.js
var authAdminReady = () => !!String(AUTH_ADMIN_URL || "").trim();
var lastReason = "";
var svcState = null;
var primeP = null;
function primeDeletionService() {
  if (!primeP) {
    primeP = checkDeletionService().then((r) => {
      svcState = r;
      return r;
    }).catch(() => {
      svcState = { status: "failed", reason: "network", detail: "" };
      return svcState;
    });
  }
  return primeP;
}
async function callWorker(action, uid) {
  const id = String(uid || "").trim();
  if (!id) return "none";
  if (!authAdminReady()) {
    lastReason = "empty-address";
    return "not-configured";
  }
  const user = auth.currentUser;
  if (!user) {
    lastReason = "no-session";
    return "no-access";
  }
  let token2 = "";
  try {
    token2 = await user.getIdToken();
  } catch (e) {
    lastReason = "token-error";
    return "no-access";
  }
  try {
    const r = await fetch(AUTH_ADMIN_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: "Bearer " + token2 },
      body: JSON.stringify({ action, uid: id })
    });
    const j = await r.json().catch(() => ({}));
    lastReason = j && (j.reason || j.detail) ? [j.reason, j.detail].filter(Boolean).join(": ") : j && j.error || "http-" + r.status;
    if (!r.ok) return j && j.result === "disabled" ? "disabled" : "failed";
    if (j && j.result === "deleted") {
      lastReason = "";
      return "deleted";
    }
    if (j && j.result === "disabled") {
      lastReason = "";
      return "disabled";
    }
    return "failed";
  } catch (e) {
    lastReason = "network: " + String(e && e.message || e);
    return "failed";
  }
}
var deleteAuthAccount = (uid) => callWorker("delete", uid);
var disableAuthAccount = (uid) => callWorker("disable", uid);
async function setTempPassword(uid) {
  const id = String(uid || "").trim();
  if (!id) return { status: "failed" };
  if (!authAdminReady()) return { status: "not-configured" };
  const user = auth.currentUser;
  if (!user) return { status: "unauthorized" };
  let token2 = "";
  try {
    token2 = await user.getIdToken();
  } catch (e) {
    return { status: "unauthorized" };
  }
  try {
    const r = await fetch(AUTH_ADMIN_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: "Bearer " + token2 },
      body: JSON.stringify({ action: "password", uid: id })
    });
    const j = await r.json().catch(() => ({}));
    if (r.ok && j && j.password) {
      lastReason = "";
      return { status: "ok", password: String(j.password) };
    }
    lastReason = j && (j.reason || j.detail) ? [j.reason, j.detail].filter(Boolean).join(": ") : j && j.error || "http-" + r.status;
    if (r.status === 403) return { status: "not-manager" };
    if (r.status === 401) return { status: "unauthorized" };
    return { status: "failed" };
  } catch (e) {
    lastReason = "network: " + String(e && e.message || e);
    return { status: "failed" };
  }
}
async function checkDeletionService() {
  if (!authAdminReady()) return { status: "not-configured", reason: "empty-address", detail: "AUTH_ADMIN_URL is empty in shared-firebase-config.js" };
  const user = auth.currentUser;
  if (!user) return { status: "unauthorized", reason: "no-session", detail: "not signed in" };
  let token2 = "";
  try {
    token2 = await user.getIdToken();
  } catch (e) {
    return { status: "unauthorized", reason: "token-error", detail: String(e && e.message || e) };
  }
  try {
    const r = await fetch(AUTH_ADMIN_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: "Bearer " + token2 },
      body: JSON.stringify({ action: "ping" })
    });
    const j = await r.json().catch(() => ({}));
    if (r.ok && j && j.ok) return { status: "ready", reason: "", detail: "project=" + String(j.project || "") };
    if (r.status === 403) return { status: "not-manager", reason: String(j.reason || "role-check"), detail: String(j.detail || "") };
    if (r.status === 401) return { status: "unauthorized", reason: String(j.reason || "bad-token"), detail: String(j.detail || "") };
    return { status: "failed", reason: String(j.error || "http-" + r.status), detail: String(j.detail || "") };
  } catch (e) {
    return { status: "failed", reason: "network", detail: String(e && e.message || e) };
  }
}
var authWarnText = (auth2) => {
  if (!auth2 || auth2 === "deleted" || auth2 === "disabled" || auth2 === "none") return "";
  const why = lastReason ? ` (${lastReason})` : "";
  if (auth2 === "not-configured") return `the deletion service address is empty${why}`;
  if (auth2 === "no-access") return `the deletion service did not accept the session${why}`;
  return `the deletion service did not remove the sign-in account${why}`;
};

// shared-perms.js
var GROUPS = [
  {
    g: "tabs",
    l: "Rep app tabs",
    who: "rep",
    items: [
      { k: "today", l: "Today tab" },
      { k: "plan", l: "Plan tab" },
      { k: "doctors", l: "Doctors tab" },
      { k: "history", l: "History tab" }
    ]
  },
  {
    g: "pages",
    l: "Dashboard pages",
    who: "mgr",
    items: [
      { k: "overview", l: "Overview" },
      { k: "ff-employees", l: "Employees (Field Force)" },
      { k: "ff-managers", l: "Field Force managers" },
      { k: "ff-teams", l: "Teams" },
      { k: "ff-products", l: "Products" },
      { k: "customers", l: "Customers" },
      { k: "reps", l: "Reps" },
      { k: "managers", l: "Managers" },
      { k: "doctors", l: "Doctors" },
      { k: "plans", l: "Weekly plans" },
      { k: "visits", l: "Visits log" },
      { k: "reports", l: "Reports center" },
      { k: "settings", l: "Settings" },
      { k: "perms", l: "Permissions (company)" },
      { k: "b-requests", l: "Marketing \u00b7 Customer requests" },
      { k: "b-events", l: "Marketing \u00b7 Events" }
    ]
  },
  {
    g: "reports",
    l: "Reports",
    who: "any",
    items: [
      { k: "daily", l: "Daily report" },
      { k: "weekly", l: "Weekly report" },
      { k: "monthly", l: "Monthly report" },
      { k: "rep", l: "Rep performance report" },
      { k: "area", l: "Area performance report" },
      { k: "mismatch", l: "Mismatched visits" },
      { k: "late", l: "Late visits" },
      { k: "doctors", l: "Doctors who were visited" },
      { k: "plan", l: "Planned vs done comparison" }
    ]
  },
  {
    g: "actions",
    l: "Buttons and actions",
    who: "any",
    items: [
      { k: "print", l: "Print / PDF" },
      { k: "export", l: "Export Excel" },
      { k: "addDoctor", l: "Add doctor (in the rep app)" },
      { k: "unplanned", l: "Log an unplanned visit" }
    ]
  }
];
function todayKey(d) {
  const x3 = d || /* @__PURE__ */ new Date();
  return x3.getFullYear() + "-" + String(x3.getMonth() + 1).padStart(2, "0") + "-" + String(x3.getDate()).padStart(2, "0");
}
var DK = /^\d{4}-\d{2}-\d{2}$/;
var LB_CHOICES = [["", "No limit"], ["1", "Day"], ["7", "7 days"], ["14", "14 days"], ["30", "30 days"], ["60", "60 days"], ["90", "90 days"], ["180", "180 days"], ["all", "Everything"], ["custom", "Custom from/to"]];
function lbOf(perms, g, k) {
  const r = perms && perms.ranges && perms.ranges[g] && perms.ranges[g][k];
  const lb = r && r.lb;
  if (!lb || typeof lb !== "object") return { mode: "", days: 0, from: "", to: "" };
  const mode = String(lb.mode || "");
  if (mode === "custom") return { mode, days: 0, from: DK.test(lb.from || "") ? lb.from : "", to: DK.test(lb.to || "") ? lb.to : "" };
  if (mode === "all") return { mode, days: 0, from: "", to: "" };
  const d = Number(lb.days || 0);
  return { mode: d > 0 ? "days" : "", days: d > 0 ? d : 0, from: "", to: "" };
}
function clampRange(perms, g, k, from, to, today2) {
  const t3 = today2 || todayKey();
  const lb = lbOf(perms, g, k);
  let f4 = from || "", t5 = to || "", clamped = false;
  if (lb.mode === "custom") {
    if (lb.from && (!f4 || f4 < lb.from)) {
      f4 = lb.from;
      clamped = true;
    }
    if (lb.to && (!t5 || t5 > lb.to)) {
      t5 = lb.to;
      clamped = true;
    }
  } else if (lb.mode === "days" && lb.days > 0) {
    const min = addDays(t3, -(lb.days - 1));
    if (!f4 || f4 < min) {
      f4 = min;
      clamped = true;
    }
    if (t5 > t3) {
      t5 = t3;
      clamped = true;
    }
  }
  if (f4 && t5 && f4 > t5) {
    f4 = t5;
    clamped = true;
  }
  return { from: f4, to: t5, clamped, lb };
}
function rangeOf(perms, g, k) {
  const r = perms && perms.ranges && perms.ranges[g] && perms.ranges[g][k];
  if (!r || typeof r !== "object") return { from: "", to: "" };
  return { from: DK.test(r.from || "") ? r.from : "", to: DK.test(r.to || "") ? r.to : "" };
}
function rangeState(perms, g, k, today2) {
  const r = rangeOf(perms, g, k), t3 = today2 || todayKey();
  if (!r.from && !r.to) return "none";
  if (r.from && t3 < r.from) return "before";
  if (r.to && t3 > r.to) return "expired";
  return "active";
}
function can(perms, g, k, today2) {
  if (!perms || !perms[g] || typeof perms[g] !== "object") return true;
  if (perms[g][k] === false) return false;
  const st4 = rangeState(perms, g, k, today2);
  return st4 === "none" || st4 === "active";
}
function effSig(perms, today2) {
  const t3 = today2 || todayKey();
  const o = [];
  GROUPS.forEach((gr) => gr.items.forEach((it) => {
    if (!can(perms, gr.g, it.k, t3)) o.push(gr.g + "." + it.k);
  }));
  return o.join(",") + "|" + (areaList(perms) || []).join(",");
}
function areaList(perms) {
  const a = perms && perms.areas;
  return Array.isArray(a) && a.length ? a.map((x3) => String(x3)) : null;
}
function areaOk(perms, area) {
  const L2 = areaList(perms);
  if (!L2) return true;
  return L2.indexOf(String(area || "")) >= 0;
}
function restrictedCount(perms) {
  if (!perms) return 0;
  let n = 0;
  GROUPS.forEach((gr) => gr.items.forEach((it) => {
    if (can(perms, gr.g, it.k) === false) n++;
  }));
  if (areaList(perms)) n++;
  return n;
}

// shared-device.js
var KEY2 = "st-device-id";
var capsOf = () => {
  try {
    return window.__sernovaNativeCaps || null;
  } catch (e) {
    return null;
  }
};
function deviceId() {
  const c = capsOf();
  if (c && c.deviceId) return String(c.deviceId);
  try {
    let id = localStorage.getItem(KEY2);
    if (!id) {
      id = "w" + Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);
      localStorage.setItem(KEY2, id);
    }
    return id;
  } catch (e) {
    return "w-unknown";
  }
}
function deviceNow() {
  const c = capsOf();
  const ua = String(typeof navigator !== "undefined" && navigator.userAgent || "");
  let model = "", os = "", app2 = "";
  if (c && (c.model || c.androidVersion)) {
    model = [c.manufacturer, c.model].filter(Boolean).join(" ").trim();
    os = c.androidVersion ? "Android " + c.androidVersion : "";
    app2 = c.appVer ? "app " + c.appVer : "";
  } else {
    const m = ua.match(/Android\s+([\d.]+)/i);
    if (m) os = "Android " + m[1];
    const mm = ua.match(/;\s*([^;()]+?)\s+Build\//i);
    if (mm) model = mm[1].trim();
    if (!os) os = /iPhone|iPad|iPod/.test(ua) ? "iOS" : "Browser";
    app2 = "web";
  }
  return { id: deviceId(), model, os, app: app2, at: Date.now() };
}
var deviceLabel = (d) => {
  if (!d) return "";
  return [d.model, d.os, d.app].filter(Boolean).join(" · ") || "Unknown device";
};
var t2 = (v) => Date.parse(v && v.deviceTime || "") || 0;
function deviceChanges(visits) {
  const out = /* @__PURE__ */ new Map();
  const list3 = (visits || []).filter((v) => v && v.device && v.device.id);
  const byRep2 = /* @__PURE__ */ new Map();
  for (const v of list3.slice().sort((a, b) => t2(a) - t2(b))) {
    if (!byRep2.has(v.repId)) byRep2.set(v.repId, []);
    byRep2.get(v.repId).push(v);
  }
  for (const arr of byRep2.values()) {
    let prev = null;
    for (const v of arr) {
      const id = v.device.id;
      if (prev && prev.id !== id) out.set(v.id, { changed: true, prev });
      prev = v.device;
    }
  }
  return out;
}
function deviceChangeFor(v, visits) {
  if (!v || !v.device || !v.device.id) return null;
  const before = (visits || []).filter((x3) => x3 && x3.id !== v.id && x3.repId === v.repId && x3.device && x3.device.id && t2(x3) && t2(x3) <= t2(v)).sort((a, b) => t2(b) - t2(a))[0];
  if (!before) return null;
  return before.device.id !== v.device.id ? { changed: true, prev: before.device } : null;
}
// 6.181: تطبيق المندوب بيكتب الجهاز في حقول مسطّحة (deviceId/deviceModel/deviceOs)
// والداشبورد كان بيقرأ v.device.id بس — عشان كده عمود Last devices كان فاضي دايمًا.
var devOf = (v) => {
  if (!v) return null;
  const d = v.device || null;
  const id = String(d && d.id || v.deviceId || "");
  if (!id) return null;
  return {
    id,
    model: String(d && d.model || v.deviceModel || ""),
    os: String(d && d.os || v.deviceOs || ""),
    app: String(d && d.app || v.deviceApp || "")
  };
};
function deviceHistory(visits) {
  const out = /* @__PURE__ */ new Map();
  for (const v of visits || []) {
    const dv = devOf(v);
    if (!v || !dv) continue;
    if (!out.has(v.repId)) out.set(v.repId, /* @__PURE__ */ new Map());
    const m = out.get(v.repId);
    const t0 = Date.parse(v.deviceTime || "") || 0;
    const cur2 = m.get(dv.id) || { id: dv.id, label: deviceLabel(dv), first: t0, last: t0, count: 0 };
    cur2.first = cur2.first ? Math.min(cur2.first, t0) : t0;
    cur2.last = Math.max(cur2.last, t0);
    cur2.count += 1;
    cur2.label = deviceLabel(dv) || cur2.label;
    m.set(dv.id, cur2);
  }
  const res = /* @__PURE__ */ new Map();
  for (const [repId, m] of out) res.set(repId, [...m.values()].sort((a, b) => b.last - a.last));
  return res;
}
function deviceFirstSeen(visits, repId, id) {
  let first = 0;
  for (const v of visits || []) {
    if (!v || !v.device || v.device.id !== id || v.repId !== repId) continue;
    const t0 = Date.parse(v.deviceTime || "") || 0;
    if (t0 && (!first || t0 < first)) first = t0;
  }
  return first;
}

// dash-data.js
async function nextManagerCode() {
  const used = new Set((asArray(ff.managers)).map((m) => String(m.code || "").toUpperCase().match(/^M-(\d+)$/)).filter(Boolean).map((m) => parseInt(m[1], 10)));
  let n = 1;
  while (used.has(n)) n += 1;
  return "M-" + String(n).padStart(4, "0");
}
var state = { uid: null, me: null, perms: null, live: { reps: false }, branding: { name: "PharmaTrack", logo: "" }, reps: /* @__PURE__ */ new Map(), doctors: /* @__PURE__ */ new Map(), plans: /* @__PURE__ */ new Map(), visits: [], products: /* @__PURE__ */ new Map(), managers: [], managerDirectoryReady: false, ready: {}, cacheFrom: null, unsubs: [], errors: {} };
var normRep = (id, x3) => ({ id, ...x3, name: S(x3.name), code: S(x3.code).toUpperCase(), area: S(x3.area), phone: S(x3.phone), email: S(x3.email), status: S(x3.status), allowBrowserVisits: x3.allowBrowserVisits === true });
var normDoc = (id, x3) => ({ id, ...x3, name: stripDr(drName(S(x3.name))), area: S(x3.area), specialty: S(x3.specialty), phone: S(x3.phone), address: S(x3.address), repId: S(x3.repId) });
var normPlan = (id, x3) => ({ id, ...x3, repId: S(x3.repId), repName: S(x3.repName), weekStart: validDayKey(x3.weekStart) ? x3.weekStart : "", status: S(x3.status), days: drDays(x3.days) });
var applyRef = (v) => {
  const ref = (state.doctors.get(v.doctorId) || {}).refLocation || null;
  v.refDistance = refDistanceM(v, ref);
  v.locationStatus = locStatusOf(v, ref, MATCH_RADIUS_M);
  return v;
};
var normVisit = (id, x3) => applyRef({ id, ...x3, device: devOf(x3) || void 0, repId: S(x3.repId), repName: S(x3.repName), doctorName: drName(S(x3.doctorName)), doctorId: S(x3.doctorId), area: S(x3.area), dayKey: serverDayKey(x3) || S(x3.dayKey), deviceTime: serverIso(x3) || S(x3.deviceTime), planDate: S(x3.planDate), locationStatus: S(x3.locationStatus), kind: S(x3.kind), notes: S(x3.notes), visitType: S(x3.visitType) || "single", withManager: S(x3.withManager) });
var subs2 = /* @__PURE__ */ new Set();
function subscribe(fn) {
  subs2.add(fn);
  return () => subs2.delete(fn);
}
var fast = (p) => p;
var notify2 = () => subs2.forEach((f4) => f4());
function errText(e) {
  const c = e.code || "";
  if (c.includes("invalid-credential") || c.includes("wrong-password") || c.includes("user-not-found") || c.includes("invalid-email")) return "Incorrect email or password";
  if (c.includes("too-many-requests")) return "Too many attempts. Wait a bit";
  if (c.includes("email-already-in-use")) return "This code is already used by a sign-in account";
  if (c.includes("permission-denied")) return "No permission (check that the server permissions are published and the manager profile exists)";
  if (c.includes("network")) return "No internet connection";
  return e.message || "Unexpected error";
}
var can2 = (g, k) => can(state.perms, g, k);
var areaAllowed = (a) => areaOk(state.perms, a);
var typedPw = "";
var login = async (idOrEmail, pass) => {
  const v = String(idOrEmail || "").trim();
  typedPw = String(pass == null ? "" : pass);
  if (!v) throw new Error("Enter your code");
  if (v.includes("@")) return (0, shared_fb_exports.signInWithEmailAndPassword)(auth, v, pass);
  const emails = await emailsForCode(v).catch(() => [repEmail(v)]);
  let last2 = null;
  for (const em of emails) {
    try {
      return await (0, shared_fb_exports.signInWithEmailAndPassword)(auth, em, pass);
    } catch (e) {
      const c = String(e && e.code || "");
      if (/invalid-credential|user-not-found|wrong-password|invalid-email/.test(c)) {
        last2 = e;
        continue;
      }
      throw e;
    }
  }
  const err = new Error("Incorrect code or password");
  err.code = "auth/wrong-code";
  throw err;
};
var DUE_KEY = (uid) => "pt-pw-due-" + uid;
var dueMark = (uid, on) => {
  try {
    on ? localStorage.setItem(DUE_KEY(uid), "1") : localStorage.removeItem(DUE_KEY(uid));
  } catch (e) {
  }
};
async function markOwnPasswordChanged(newPw = "") {
  const uid = state.uid;
  const pw = String(newPw == null ? "" : newPw);
  if (state.me) state.me = { ...state.me, pwDefault: false };
  if (uid) dueMark(uid, false);
  if (!uid) return false;
  try {
    await wqUpd((0, shared_fb_exports.doc)(db, "profiles", uid), { pwDefault: false, pwChangedAt: (0, shared_fb_exports.serverTimestamp)(), pwChangedBy: "owner" });
    return { ok: true, error: null };
  } catch (e) {
    try {
      localStorage.setItem("pt-pw-ok-" + uid, "1");
    } catch (err) {
    }
    return { ok: false, error: e };
  }
}
function logout() {
  stop();
  typedPw = "";
  return (0, shared_fb_exports.signOut)(auth);
}
var pendingNotice = "";
var peekNotice = () => pendingNotice;
var dashLogged = false;
var browserLabel = (ua) => {
  const b = /Edg\//.test(ua) ? "Edge" : /OPR\//.test(ua) ? "Opera" : /Chrome\//.test(ua) ? "Chrome" : /Firefox\//.test(ua) ? "Firefox" : /Safari\//.test(ua) ? "Safari" : "Browser";
  const os = /Windows NT/.test(ua) ? "Windows" : /Mac OS X/.test(ua) ? "macOS" : /Android/.test(ua) ? "Android" : /iPhone|iPad/.test(ua) ? "iOS" : /Linux/.test(ua) ? "Linux" : "";
  return os ? `${b} · ${os}` : b;
};
async function logDashboardSession() {
  if (dashLogged || !state.uid) return;
  dashLogged = true;
  try {
    const ua = String(typeof navigator !== "undefined" && navigator.userAgent || "");
    const os = browserLabel(ua);
    const d = deviceNow();
    await wqSet((0, shared_fb_exports.doc)((0, shared_fb_exports.collection)(db, "appSessions")), {
      uid: String(state.uid),
      name: String(state.me?.name || "").slice(0, 120),
      role: String(state.me?.role || "manager").slice(0, 20),
      code: String(state.me?.code || "").slice(0, 40),
      at: (0, shared_fb_exports.serverTimestamp)(),
      surface: "dashboard",
      platform: "Browser",
      model: String(d.model || "").slice(0, 60),
      os: os.slice(0, 60),
      appVer: String(APP_BUILD || "").slice(0, 20),
      deviceId: String(d.id || "").slice(0, 40),
      agent: ua.slice(0, 180)
    });
  } catch (e) {
  }
}
function watchAuth(onUser, onNone, onError) {
  return (0, shared_fb_exports.onAuthStateChanged)(auth, async (u) => {
    if (!u) {
      stop();
      return onNone();
    }
    try {
      const p = await (0, shared_fb_exports.getDoc)((0, shared_fb_exports.doc)(db, "profiles", u.uid));
      const role = p.exists() ? String(p.data().role ?? "").trim().toLowerCase() : "";
      if (p.exists() && p.data().loginBlocked === true) {
        pendingNotice = "This account was stopped by the administration. Contact the general manager to activate it again.";
        await (0, shared_fb_exports.signOut)(auth);
        stop();
        return onNone();
      }
      if (!p.exists() || role !== "manager" && role !== "supervisor") {
        const isRep = p.exists() && role === "rep";
        pendingNotice = isRep ? "A rep account is signed in on this device, and the dashboard opens with a manager account. Sign in with the manager code and password." : p.exists() ? `This account has role "${p.data().role ?? "empty"}" \u2014 dashboard sign-in needs a manager account.` : "This account is not linked to a manager account. Sign in with the manager code and password.";
        await (0, shared_fb_exports.signOut)(auth);
        stop();
        return onNone();
      }
      pendingNotice = "";
      state.uid = u.uid;
      state.me = {
        uid: u.uid,
        email: u.email,
        code: S(p.data().code),
        // 6.200: الإيميل مش اسم خالص — الاسم من البروفايل، وإلا اسم العرض لو مش إيميل، وإلا كود الحساب
        name: S(p.data().name)
          || (/@/.test(S(u.displayName)) ? "" : S(u.displayName))
          || S(p.data().code)
          || (role === "supervisor" ? "Supervisor" : "Manager (Admin)"),
        role,
        label: S(p.data().name) || (role === "supervisor" ? "Supervisor" : "Admin"),
        pwDefault: p.data().pwDefault === true
      };
      if (state.me.pwDefault) dueMark(u.uid, true);
      logDashboardSession().catch(() => {
      });
      start();
      onUser(state.me);
      setTimeout(() => {
        try {
          autoBackup();
        } catch (e) {
        }
      }, 45e3);
      setTimeout(() => {
        try {
          const rl = state.me && state.me.role;
          if (!rl) return;
          loadRolePerms(rl).then((d) => {
            if (!d) return;
            state.perms = mergeRolePerms(state.permsUser, rl);
            try {
              window.dispatchEvent(new CustomEvent("pt-perms"));
            } catch (e) {
            }
            notify2();
          }).catch(() => {
          });
        } catch (e) {
        }
      }, 400);
    } catch (e) {
      stop();
      onError(e);
    }
  });
}
var syncOnce = false;
async function syncLoginMap() {
  if (String(state.me && state.me.role || "") !== "manager") return { skipped: true };
  const want = {};
  const add = (code, email) => {
    const k = normCode(code), em = String(email || "").trim().toLowerCase();
    if (k && em && em.indexOf("@") > 0 && em !== repEmail(k)) want[k] = em;
  };
  for (const r of state.reps.values()) add(r.code, r.loginEmail);
  const mgrs = await srvDocs((0, shared_fb_exports.collection)(db, "managers")).catch(() => null);
  if (mgrs) mgrs.docs.forEach((d) => {
    const m = d.data() || {};
    add(m.code, m.loginEmail);
  });
  const cur2 = await readLoginMap(true).catch(() => ({}));
  // 6.247: this used to REPLACE the whole code -> email map with whatever it could rebuild from the
  // current screen. Anything it could not see (a record without loginEmail, a failed read) lost its
  // mapping for good, and that code stopped signing in. Now it only adds and corrects, never drops.
  const next = Object.assign({}, normMap(cur2));
  let changed = false;
  for (const k of Object.keys(want)) {
    if (next[k] !== want[k]) {
      next[k] = want[k];
      changed = true;
    }
  }
  if (!changed) return { changed: false, count: Object.keys(next).length };
  await replaceLoginMap(next);
  log("sync_login_map", { count: Object.keys(next).length });
  return { changed: true, count: Object.keys(next).length };
}
var visitsBackfillDone = false;
function backfillDayKey() {
  try {
    return localStorage.getItem("pt-backfill-day") || "";
  } catch (e) {
    return "";
  }
}
async function backfillVisits(todayKey) {
  if (visitsBackfillDone) return;
  if (backfillDayKey() === todayKey) return;
  visitsBackfillDone = true;
  if (state.me && state.me.role === "supervisor") return;
  try {
    const from = addDays(todayKey, -35);
    const to = addDays(todayKey, -15);
    const s = await (0, shared_fb_exports.getDocs)((0, shared_fb_exports.query)(
      (0, shared_fb_exports.collection)(db, "visits"),
      (0, shared_fb_exports.where)("serverTime", ">=", shared_fb_exports.Timestamp.fromDate(new Date(from + "T00:00:00"))),
      (0, shared_fb_exports.where)("serverTime", "<=", shared_fb_exports.Timestamp.fromDate(new Date(to + "T23:59:59.999")))
    ));
    const rows = s.docs.map((d) => normVisit(d.id, d.data()));
    try {
      localStorage.setItem("pt-backfill-day", todayKey);
    } catch (e) {
    }
    if (!rows.length) return;
    state.visitsOlder = rows;
    const seen = /* @__PURE__ */ new Set();
    state.visits = (state.visits || []).concat(rows).filter((v) => {
      if (!v || seen.has(v.id)) return false;
      seen.add(v.id);
      return true;
    }).sort((a, b) => (b.deviceTime || "").localeCompare(a.deviceTime || ""));
    state.ready.visits = true;
    notify2();
  } catch (e) {
    visitsBackfillDone = false;
    try {
      localStorage.removeItem("pt-backfill-day");
    } catch (e2) {
    }
  }
}
var rolePermsCache = /* @__PURE__ */ new Map();
function permGroupsOf(obj) {
  const out = {};
  if (!obj || typeof obj !== "object") return out;
  Object.keys(obj).forEach((g) => {
    if (g === "ranges") return;
    if (obj[g] && typeof obj[g] === "object") out[g] = obj[g];
  });
  return out;
}
function mergeRolePerms(userPerms, role) {
  // المدير العام مفتوح على كل حاجة دايمًا - مفيش صلاحيات تتطبق عليه
  if (String(role || "") === "manager") return null;
  const base = rolePermsCache.get(permRoleKey(role)) || null;
  if (!base && !userPerms) return null;
  const out = { ranges: {} };
  const put = (src) => {
    if (!src || typeof src !== "object") return;
    const groups = permGroupsOf(src);
    Object.keys(groups).forEach((g) => {
      out[g] = out[g] || {};
      Object.keys(groups[g]).forEach((k) => {
        if (groups[g][k] === void 0) return;
        out[g][k] = groups[g][k];
      });
    });
    const rr = src.ranges && typeof src.ranges === "object" ? src.ranges : {};
    Object.keys(rr).forEach((g) => {
      out.ranges[g] = out.ranges[g] || {};
      Object.keys(rr[g] || {}).forEach((k) => {
        const uv = rr[g][k];
        const empty = !uv || typeof uv !== "object" || (!uv.from && !uv.to && !uv.lb);
        const prev = out.ranges[g][k];
        const prevHas = prev && typeof prev === "object" && (prev.from || prev.to || prev.lb);
        if (empty && prevHas) return;
        out.ranges[g][k] = uv;
      });
    });
  };
  put(base);
  put(userPerms);
  return out;
}
var PERM_ROLE_KEY = { manager: "admin", supervisor: "manager", rep: "rep" };
var permRoleKey = (role) => PERM_ROLE_KEY[String(role || "")] || String(role || "");
async function loadRolePerms(role) {
  const key = permRoleKey(role);
  if (!key) return null;
  try {
    const s = await (0, shared_fb_exports.getDoc)((0, shared_fb_exports.doc)(db, "perms", "role-" + key));
    const data = s && s.exists() ? s.data() : null;
    rolePermsCache.set(key, data);
    return data;
  } catch (e) {
    return null;
  }
}
function start() {
  stop();
  const today2 = dayKeyOf();
  state.cacheFrom = addDays(today2, -14);
  const mark = (k) => {
    state.ready[k] = true;
    delete state.errors[k];
    notify2();
  };
  const err = (k) => (e) => {
    console.error(k, e);
    state.errors[k] = e.code || e.message || "error";
    state.ready[k] = true;
    notify2();
  };
  const opt = { includeMetadataChanges: false };
  const sup = state.me?.role === "supervisor", myUid = state.uid;
  state.unsubs.push((0, shared_fb_exports.onSnapshot)(sup ? (0, shared_fb_exports.query)((0, shared_fb_exports.collection)(db, "users"), (0, shared_fb_exports.where)("managerId", "==", myUid)) : (0, shared_fb_exports.collection)(db, "users"), (s) => {
    state.reps = new Map(s.docs.map((d) => [d.id, normRep(d.id, d.data())]));
    mark("reps");
    try {
      refilterFF();
    } catch (e) {
    }
    if (!s.metadata.fromCache) state.live.reps = true;
    if (!syncOnce && state.me?.role === "manager") {
      syncOnce = true;
      syncLoginMap().catch(() => {
      });
    }
    autoSweep().catch(() => {
    });
  }, err("users")));
  startFF();
  state.unsubs.push(onFF(() => {
    autoSweep().catch(() => {
    });
  }));
  setTimeout(() => {
    primeDeletionService();
  }, 2e3);
  setTimeout(() => {
    autoSweep().catch(() => {
    });
  }, 12e3);
  state.unsubs.push((0, shared_fb_exports.onSnapshot)(sup ? (0, shared_fb_exports.query)((0, shared_fb_exports.collection)(db, "doctors"), (0, shared_fb_exports.where)("managerId", "==", myUid)) : (0, shared_fb_exports.collection)(db, "doctors"), (s) => {
    state.doctors = new Map(s.docs.map((d) => [d.id, normDoc(d.id, d.data())]));
    state.visits.forEach(applyRef);
    state.visits.forEach((v) => {
      const dd = state.doctors.get(v.doctorId);
      if (dd && dd.name) v.doctorName = dd.name;
    });
    state.plans.forEach((pl) => {
      if (pl && pl.days) Object.keys(pl.days).forEach((k) => {
        const a = pl.days[k];
        if (Array.isArray(a)) a.forEach((it) => {
          if (it && it.doctorId) {
            const dd = state.doctors.get(it.doctorId);
            if (dd && dd.name) it.doctorName = dd.name;
          }
        });
      });
    });
    mark("doctors");
  }, err("doctors")));
  state.unsubs.push((0, shared_fb_exports.onSnapshot)(sup ? (0, shared_fb_exports.query)((0, shared_fb_exports.collection)(db, "plans"), (0, shared_fb_exports.where)("managerId", "==", myUid)) : (0, shared_fb_exports.query)((0, shared_fb_exports.collection)(db, "plans"), (0, shared_fb_exports.where)("weekStart", ">=", addDays(today2, -70))), (s) => {
    state.plans = new Map(s.docs.map((d) => [d.id, normPlan(d.id, d.data())]));
    mark("plans");
  }, err("plans")));
  state.unsubs.push((0, shared_fb_exports.onSnapshot)((0, shared_fb_exports.collection)(db, "products"), (s) => {
    state.products = new Map(s.docs.map((d) => [d.id, { id: d.id, ...d.data() }]));
    notify2();
  }, err("products")));
  state.unsubs.push((0, shared_fb_exports.onSnapshot)((0, shared_fb_exports.doc)(db, "settings", "leavePolicy"), (s) => {
    state.leavePolicy = s.exists() ? s.data() || {} : null;
    notify2();
  }, () => {
  }));
  state.unsubs.push((0, shared_fb_exports.onSnapshot)((0, shared_fb_exports.collection)(db, MANAGER_DIRECTORY), { includeMetadataChanges: true }, (s) => {
    const directory = readManagerDirectory(s);
    state.managers = directory || [];
    state.managerDirectoryReady = directory !== null;
    notify2();
  }, () => {
    state.managers = [];
    state.managerDirectoryReady = false;
    notify2();
  }));
  let managerFingerprint;
  if (!sup) state.unsubs.push((0, shared_fb_exports.onSnapshot)((0, shared_fb_exports.collection)(db, "profiles"), { includeMetadataChanges: true }, (s) => {
    if (s.metadata.fromCache || s.metadata.hasPendingWrites || state.uid !== myUid) return;
    const fingerprint = JSON.stringify(s.docs.filter((d) => ["manager", "supervisor"].includes(roleKey(d.data()))).map((d) => [d.id, d.data()]));
    if (fingerprint === managerFingerprint) return;
    managerFingerprint = fingerprint;
    reconcileManagerDirectory().catch((e) => {
      managerFingerprint = void 0;
      console.warn("manager directory", e);
    });
  }, (e) => console.warn("manager profile sync", e)));
  state.unsubs.push((0, shared_fb_exports.onSnapshot)((0, shared_fb_exports.doc)(db, "perms", myUid), (s) => {
    state.permsUser = s.exists() ? s.data() : null;
    try {
      state.perms = mergeRolePerms(state.permsUser, state.me && state.me.role);
    } catch (e) {
      state.perms = state.permsUser;
    }
    try {
      window.dispatchEvent(new CustomEvent("pt-perms"));
    } catch (e) {
    }
    notify2();
  }, (e) => {
    console.warn("perms", e);
    state.perms = null;
  }));
  const visitsSince = () => shared_fb_exports.Timestamp.fromDate(/* @__PURE__ */ new Date(state.cacheFrom + "T00:00:00"));
  const onVisitsSnap = (s) => {
    const liveRows = s.docs.map((d) => normVisit(d.id, d.data()));
    const older = state.visitsOlder || [];
    const seen = /* @__PURE__ */ new Set();
    state.visits = liveRows.concat(older).filter((v) => {
      if (!v || seen.has(v.id)) return false;
      seen.add(v.id);
      return true;
    }).sort((a, b) => (b.deviceTime || "").localeCompare(a.deviceTime || ""));
    mark("visits");
    backfillVisits(today2);
  };
  const onVisitsErr = (e) => {
    const c = String(e && (e.code || e.message) || "");
    if (sup && !state.supVisitsWide && c.indexOf("failed-precondition") >= 0) {
      state.supVisitsWide = true;
      console.warn("visits: the composite index is not enabled yet, using the wide supervisor query");
      state.unsubs.push((0, shared_fb_exports.onSnapshot)((0, shared_fb_exports.query)((0, shared_fb_exports.collection)(db, "visits"), (0, shared_fb_exports.where)("managerId", "==", myUid)), onVisitsSnap, err("visits")));
      return;
    }
    err("visits")(e);
  };
  state.unsubs.push((0, shared_fb_exports.onSnapshot)(
    sup ? (0, shared_fb_exports.query)((0, shared_fb_exports.collection)(db, "visits"), (0, shared_fb_exports.where)("managerId", "==", myUid), (0, shared_fb_exports.where)("serverTime", ">=", visitsSince())) : (0, shared_fb_exports.query)((0, shared_fb_exports.collection)(db, "visits"), (0, shared_fb_exports.where)("serverTime", ">=", visitsSince())),
    onVisitsSnap,
    onVisitsErr
  ));
}
function stop() {
  state.unsubs.forEach((u) => u());
  state.unsubs = [];
  state.leavePolicy = null;
  state.perms = null;
  state.ready = {};
  state.errors = {};
  state.reps = /* @__PURE__ */ new Map();
  state.doctors = /* @__PURE__ */ new Map();
  state.plans = /* @__PURE__ */ new Map();
  state.visits = [];
  state.products = /* @__PURE__ */ new Map();
  state.managers = [];
  state.managerDirectoryReady = false;
  syncOnce = false;
}
async function visitsRange(from, to) {
  const sup = state.me?.role === "supervisor";
  if (from >= state.cacheFrom) return state.visits.filter((v) => v.dayKey >= from && v.dayKey <= to);
  const cachedRows = () => state.visits.filter((v) => v.dayKey >= from && v.dayKey <= to);
  try {
    const parts = [
      (0, shared_fb_exports.collection)(db, "visits"),
      (0, shared_fb_exports.where)("serverTime", ">=", shared_fb_exports.Timestamp.fromDate(/* @__PURE__ */ new Date(from + "T00:00:00"))),
      (0, shared_fb_exports.where)("serverTime", "<=", shared_fb_exports.Timestamp.fromDate(/* @__PURE__ */ new Date(to + "T23:59:59.999")))
    ];
    if (sup) parts.splice(1, 0, (0, shared_fb_exports.where)("managerId", "==", state.uid));
    const s = await (0, shared_fb_exports.getDocs)((0, shared_fb_exports.query)(...parts));
    const seen2 = /* @__PURE__ */ new Set();
    const out = [];
    s.docs.forEach((d) => {
      const v = normVisit(d.id, d.data());
      if (!seen2.has(v.id)) {
        seen2.add(v.id);
        out.push(v);
      }
    });
    cachedRows().forEach((v) => {
      if (!seen2.has(v.id)) {
        seen2.add(v.id);
        out.push(v);
      }
    });
    return out.sort((a, b) => (b.deviceTime || "").localeCompare(a.deviceTime || ""));
  } catch (e) {
    const c = String(e && (e.code || e.message) || "");
    console.warn("visits range", c);
    return cachedRows();
  }
}
async function plansRange(from, to) {
  if (state.me?.role === "supervisor") {
    const lo = addDays(from, -6);
    return new Map([...state.plans.entries()].filter(([, p]) => p.weekStart >= lo && p.weekStart <= to && inScope(p)));
  }
  const s = await (0, shared_fb_exports.getDocs)((0, shared_fb_exports.query)((0, shared_fb_exports.collection)(db, "plans"), (0, shared_fb_exports.where)("weekStart", ">=", addDays(from, -6)), (0, shared_fb_exports.where)("weekStart", "<=", to)));
  return new Map(s.docs.map((d) => [d.id, normPlan(d.id, d.data())]).filter(([, p]) => inScope(p)));
}
function log(action, details = {}) {
}
function authErrText(e) {
  const c = String(e && (e.code || e.message) || "");
  if (c.includes("email-already-in-use")) return "This code already has a login account.";
  if (c.includes("unauthorized-domain")) return "This site address is not allowed to create logins (Authorized domains).";
  if (c.includes("operation-not-allowed")) return "Email/Password sign-in is turned off in the sign-in settings.";
  if (c.includes("invalid-api-key") || c.includes("api-key-not-valid")) return "The app configuration key is wrong.";
  if (c.includes("weak-password")) return "The password is too weak.";
  if (c.includes("invalid-email")) return "The generated login email is not valid.";
  if (c.includes("too-many-requests") || c.includes("TOO_MANY_ATTEMPTS")) return "Too many attempts. Wait a minute and try again.";
  if (c.includes("network")) return "No connection to the server. Check the internet and try again.";
  return e && (e.code || e.message) || "Unknown error";
}
async function restAuth2(path, body) {
  const r = await fetch("https://identitytoolkit.googleapis.com/v1/accounts:" + path + "?key=" + encodeURIComponent(firebaseConfig.apiKey), {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(Object.assign({ returnSecureToken: true }, body))
  });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) {
    const m = j && j.error && j.error.message || "HTTP " + r.status;
    const e = new Error(m);
    e.code = m === "EMAIL_EXISTS" ? "auth/email-already-in-use" : m === "WEAK_PASSWORD : Password should be at least 6 characters" ? "auth/weak-password" : m === "INVALID_EMAIL" ? "auth/invalid-email" : m === "OPERATION_NOT_ALLOWED" ? "auth/operation-not-allowed" : m === "TOO_MANY_ATTEMPTS_TRY_LATER" ? "auth/too-many-requests" : "auth/" + String(m).toLowerCase().replace(/[^a-z0-9]+/g, "-");
    throw e;
  }
  return j;
}
async function createAuthUser(email, pin, meta = {}) {
  const j = await restAuth2("signUp", { email, password: pin });
  try {
    await restAuth2("signInWithPassword", { email, password: pin });
  } catch (v) {
    throw new Error("Login was created but cannot sign in: " + authErrText(v));
  }
  try {
    await wqSet((0, shared_fb_exports.doc)(db, "accounts", j.localId), { email, code: String(meta && meta.code || "").toUpperCase(), role: String(meta && meta.role || "rep"), pwState: "default", createdAt: (0, shared_fb_exports.serverTimestamp)() });
  } catch (e) {
  }
  return j.localId;
}
async function removeAuthLogin({ uid, email }) {
  if (!uid) return "none";
  let st4 = await deleteAuthAccount(uid).catch(() => "failed");
  if (st4 === "no-access" || st4 === "not-configured") st4 = await disableAuthAccount(uid).catch(() => st4);
  if (st4 === "deleted" || st4 === "disabled") await wqDel2((0, shared_fb_exports.doc)(db, "accounts", uid)).catch(() => {
  });
  else if (uid) {
    try {
      await wqSet((0, shared_fb_exports.doc)(db, "accounts", uid), { email: S(email), pendingRemoval: true }, { merge: true });
    } catch (e) {
    }
  }
  return st4;
}
var pwOk = (p) => String(p == null ? "" : p).length >= PASSWORD_MIN;
async function createAuthUserReclaiming(email, pw, meta = {}) {
  return await createAuthUser(email, pw, meta);
}
async function createCodeLogin(code, pw, role = "rep") {
  const base = normCode(code);
  const plain = repEmail(base);
  const meta = { code: String(code || "").toUpperCase(), role };
  const tries = [plain];
  for (let i = 0; i < 4; i++) tries.push(repEmail(base + "-" + loginSuffix(4)));
  for (const em of tries) {
    try {
      return { uid: await createAuthUserReclaiming(em, pw, meta), email: em };
    } catch (e) {
      if (!String(e.code || "").includes("email-already-in-use")) throw e;
    }
  }
  return null;
}
async function createRep(f4) {
  const code = normCode(f4.code), name = f4.name.trim();
  if (!name || !code) throw new Error("Name and code are required");
  const pw = String(f4.pin == null ? "" : f4.pin);
  if (!pwOk(pw)) throw new Error(`The initial password must be at least ${PASSWORD_MIN} characters`);
  if (collValues(state.reps).some((r) => normCode(r.code) === code)) throw new Error("Rep code is already used");
  const made = await createCodeLogin(code, pw);
  if (!made) throw new Error("Could not create a login for this code. Try again.");
  const { uid, email } = made;
  const b = wqBatch(db);
  b.set((0, shared_fb_exports.doc)(db, "users", uid), { name, code, loginEmail: email, phone: f4.phone.trim(), area: f4.area.trim(), email: (f4.email || "").trim(), title: (f4.title || "").trim(), status: "active", authUid: uid, pwDefault: true, createdAt: (0, shared_fb_exports.serverTimestamp)() });
  b.set((0, shared_fb_exports.doc)(db, "profiles", uid), { role: "rep", repId: uid });
  await b.commit();
  log("create_rep", { repId: uid, code });
  await writeLoginMapping(code, email).catch(() => "");
  setSessionPw(uid, pw);
  return { uid, code: code.toUpperCase(), email, password: pw };
}
async function updateRep(id, f4) {
  await wqUpd((0, shared_fb_exports.doc)(db, "users", id), { name: f4.name.trim(), phone: f4.phone.trim(), area: f4.area.trim(), email: (f4.email || "").trim(), title: (f4.title || "").trim() });
  log("update_rep", { repId: id });
}
async function setRepStatus(id, status) {
  await wqUpd((0, shared_fb_exports.doc)(db, "users", id), { status });
  log("rep_status", { repId: id, status });
}
async function markTempPassword(uid) {
  const id = String(uid || "");
  if (!id) return false;
  let ok = false;
  try {
    await wqUpd((0, shared_fb_exports.doc)(db, "users", id), { pwDefault: true, pwSetAt: (0, shared_fb_exports.serverTimestamp)() });
    ok = true;
  } catch (e) {
  }
  try {
    await wqUpd((0, shared_fb_exports.doc)(db, "profiles", id), { pwDefault: true, pwChangedAt: (0, shared_fb_exports.deleteField)(), pwChangedBy: (0, shared_fb_exports.deleteField)() });
    ok = true;
  } catch (e) {
  }
  log("temp_password", { uid: id });
  return ok;
}
async function setBrowserVisits(id, on) {
  if (String(state.me && state.me.role || "") !== "manager") throw new Error("Only the general manager can change this");
  await wqUpd((0, shared_fb_exports.doc)(db, "users", id), { allowBrowserVisits: !!on });
  log("browser_visits", { repId: id, on: !!on });
}
async function resetPin(rep, pin) {
  const pw = String(pin == null ? "" : pin);
  if (!pwOk(pw)) throw new Error(`The new password must be at least ${PASSWORD_MIN} characters`);
  const code = normCode(rep.code);
  const made = await createCodeLogin(code, pw);
  if (!made) throw new Error("Could not create a new login for this code. Try again later.");
  const { uid, email } = made;
  const b = wqBatch(db);
  b.set((0, shared_fb_exports.doc)(db, "profiles", uid), { role: "rep", repId: rep.id });
  if (rep.authUid && rep.authUid !== uid) b.delete((0, shared_fb_exports.doc)(db, "profiles", rep.authUid));
  b.set((0, shared_fb_exports.doc)(db, "loginIndex", code), { email, repId: rep.id, uid, legacy: true });
  b.update((0, shared_fb_exports.doc)(db, "users", rep.id), { authUid: uid, loginEmail: email, loginCode: (0, shared_fb_exports.deleteField)(), pwDefault: true, pinResetAt: (0, shared_fb_exports.serverTimestamp)() });
  await b.commit();
  log("reset_pin", { repId: rep.id });
  await writeLoginMapping(code, email).catch(() => "");
  const oldUid = String(rep.authUid || ""), oldEmail = S(rep.loginEmail) || repEmail(code);
  if (oldUid && oldUid !== uid) await removeAuthLogin({ uid: oldUid, email: oldEmail }).catch(() => "failed");
  setSessionPw(uid, pw);
  return { uid, email, password: pw };
}
var readAll = async (c) => (await (0, shared_fb_exports.getDocs)((0, shared_fb_exports.collection)(db, c))).docs.map((d) => ({ id: d.id, ...d.data() }));
function loginStateOf(code, users, profiles) {
  const c = normCode(code);
  const u = (users || []).find((x3) => normCode(x3.code) === c) || null;
  if (!u) return { user: null, working: false, why: "no user record" };
  const uid = String(u.authUid || "");
  const prof = uid ? (profiles || []).find((p) => p.id === uid) : null;
  const role = prof ? String(prof.role || "").trim().toLowerCase() : "";
  const rid = prof ? String(prof.repId || "") : "";
  const working = !!(uid && role === "rep" && (rid === u.id || rid === uid));
  return { user: u, working, why: working ? "ok" : uid ? "no role profile" : "no auth account" };
}
async function prepareRepLogin(o) {
  const code = normCode(o && o.code);
  if (!code) throw new Error("This employee record has no rep code.");
  const pin = String(o && o.pin || defaultPassword(o && o.name));
  if (!pwOk(pin)) throw new Error(`The initial password must be at least ${PASSWORD_MIN} characters.`);
  const users = o && o.users || await readAll("users");
  const profiles = o && o.profiles || await readAll("profiles");
  const st4 = loginStateOf(code, users, profiles);
  if (st4.working) return { status: "skipped", code, repId: st4.user.id, uid: String(st4.user.authUid || ""), email: "" };
  let email = "", uid = "";
  const made = await createCodeLogin(code, pin);
  if (!made) throw new Error("Every login address for this code is already taken. Use another code or delete the old account from the sign-in service.");
  uid = made.uid;
  email = made.email;
  await writeLoginMapping(code, email).catch(() => "");
  const old = st4.user;
  const repId = old ? old.id : uid;
  const empName = String(o && o.name || "").trim();
  const empArea = String(o && o.area || "").trim();
  const b = wqBatch(db);
  b.set((0, shared_fb_exports.doc)(db, "profiles", uid), { role: "rep", repId });
  if (old && old.authUid && old.authUid !== uid) b.delete((0, shared_fb_exports.doc)(db, "profiles", old.authUid));
  const base = {
    code: code.toUpperCase(),
    status: "active",
    authUid: uid,
    // v2.74: الباسورد اللي الحساب اتعمل بيه + علامة إنه لسه افتراضي (التطبيق يطلبه يتغير أول دخول)
    pwDefault: true,
    ...o && o.employeeId ? { employeeId: String(o.employeeId) } : {},
    ...o && o.managerId ? { managerId: String(o.managerId) } : {},
    updatedAt: (0, shared_fb_exports.serverTimestamp)()
  };
  if (old) {
    base.loginCode = (0, shared_fb_exports.deleteField)();
    if (!String(old.name || "").trim() && empName) base.name = empName;
    if (!String(old.area || "").trim() && empArea) base.area = empArea;
    b.set((0, shared_fb_exports.doc)(db, "users", old.id), base, { merge: true });
  } else {
    b.set((0, shared_fb_exports.doc)(db, "users", uid), { ...base, name: empName || code.toUpperCase(), area: empArea, createdAt: (0, shared_fb_exports.serverTimestamp)() });
  }
  b.set((0, shared_fb_exports.doc)(db, "loginIndex", code), { email, repId, uid });
  await b.commit();
  log("prepare_login", { repId, code });
  return { status: "prepared", code, uid, email, repId, pin };
}
async function fetchManagerProfiles() {
  const s = await srvDocs((0, shared_fb_exports.collection)(db, "profiles"));
  return s.docs.map((d) => ({ ...d.data(), uid: d.id }));
}
async function listSupervisors() {
  return currentManagerProfiles(await fetchManagerProfiles()).filter((p) => String(p.role).trim().toLowerCase() === "supervisor");
}
var directoryRevision = () => (0, shared_fb_exports.doc)(db, "settings", "managerDirectoryRevision");
var pendingDirectorySync = null;
var directoryRescan = false;
var roleKey = (p) => String(p?.role || "").trim().toLowerCase();
var nameKey = (v) => String(v == null ? "" : v).trim().toLowerCase().replace(/\s+/g, " ");
async function directoryView(rev) {
  const before = (await srvDoc(rev)).data()?.revision || "";
  const [profiles, present] = await Promise.all([fetchManagerProfiles(), srvDocs((0, shared_fb_exports.collection)(db, MANAGER_DIRECTORY))]);
  return { before, profiles, present };
}
async function directoryDiff(profiles, present) {
  const wanted = (await Promise.all(currentManagerProfiles(profiles).map(directoryRecord))).filter(Boolean);
  const byId = new Map(present.docs.map((d) => [d.id, d.data()]));
  const expected = new Set(wanted.map((r) => r.id));
  const changes = wanted.filter((r) => {
    const old = byId.get(r.id);
    return !old || Object.keys(old).length !== 5 || Object.keys(r).some((k) => r[k] !== old[k]);
  }).map((r) => ({ id: r.id, record: r }));
  for (const id of byId.keys()) if (!expected.has(id)) changes.push({ id });
  if (changes.length > 450) throw new Error("Too many directory changes for one transaction.");
  return changes;
}
function applyDirectoryDiff(tx, changes) {
  for (const change of changes) {
    const ref = (0, shared_fb_exports.doc)(db, MANAGER_DIRECTORY, change.id);
    if (change.record) tx.set(ref, change.record);
    else tx.delete(ref);
  }
}
function reconcileManagerDirectory() {
  if (pendingDirectorySync) {
    directoryRescan = true;
    return pendingDirectorySync;
  }
  const session = state.uid;
  const stillManager = () => session && state.uid === session && state.me?.role === "manager";
  pendingDirectorySync = (async () => {
    do {
      directoryRescan = false;
      if (!stillManager()) {
        if (state.uid && state.uid !== session && state.me?.role === "manager") setTimeout(() => reconcileManagerDirectory().catch((e) => console.warn("manager directory", e)), 0);
        return;
      }
      const rev = directoryRevision(), { before, profiles, present } = await directoryView(rev);
      const changes = await directoryDiff(profiles, present);
      if (!changes.length || !stillManager()) continue;
      const committed = await (0, shared_fb_exports.runTransaction)(db, async (tx) => {
        const current2 = (await tx.get(rev)).data()?.revision || "";
        if (current2 !== before || !stillManager()) return false;
        applyDirectoryDiff(tx, changes);
        tx.set(rev, { revision: crypto.randomUUID() });
        return true;
      });
      if (!committed && stillManager()) directoryRescan = true;
    } while (directoryRescan);
  })().finally(() => {
    pendingDirectorySync = null;
  });
  return pendingDirectorySync;
}
async function writeSupervisor(uid, mode, values = {}) {
  const session = state.uid;
  const stillManager = () => session && state.uid === session && state.me?.role === "manager";
  const source = (0, shared_fb_exports.doc)(db, "profiles", uid), rev = directoryRevision();
  for (let attempt = 0; attempt < 4; attempt++) {
    if (!stillManager()) throw new Error("Only the general manager can manage supervisor accounts.");
    const { before, profiles, present } = await directoryView(rev);
    const old = profiles.find((p) => p.uid === uid);
    if (mode === "create" ? old : roleKey(old) !== "supervisor") throw new Error("This supervisor account is no longer available or already exists.");
    const others = profiles.filter((p) => p.uid !== uid);
    if (mode !== "delete") others.push({ ...old, ...values, uid, updatedAt: Date.now() });
    const changes = await directoryDiff(others, present);
    const done = await (0, shared_fb_exports.runTransaction)(db, async (tx) => {
      const [p, r] = await Promise.all([tx.get(source), tx.get(rev)]);
      if ((r.data()?.revision || "") !== before || !stillManager()) return false;
      if (mode === "create" ? p.exists() : !p.exists() || roleKey(p.data()) !== "supervisor") return false;
      if (mode === "delete") tx.delete(source);
      else if (mode === "create") tx.set(source, { ...values, createdAt: (0, shared_fb_exports.serverTimestamp)() });
      else tx.update(source, { ...values, updatedAt: (0, shared_fb_exports.serverTimestamp)() });
      applyDirectoryDiff(tx, changes);
      tx.set(rev, { revision: crypto.randomUUID() });
      return true;
    });
    if (done) return;
  }
  throw new Error("Another manager changed the directory. Try again.");
}
async function setManagerLoginBlocked(uid, blocked) {
  const id = String(uid || "").trim();
  if (!id) throw new Error("Manager account is missing");
  await writeSupervisor(id, "login", { loginBlocked: !!blocked });
  return true;
}
async function managerAccount(uid) {
  const id = String(uid || "").trim();
  if (!id) return null;
  try {
    const s = await (0, shared_fb_exports.getDoc)((0, shared_fb_exports.doc)(db, "profiles", id));
    if (!s.exists()) return null;
    const d = s.data() || {};
    return { hasLogin: true, blocked: d.loginBlocked === true, pwDefault: d.pwDefault !== false, tempPw: "", email: S(d.email) };
  } catch (e) {
    return null;
  }
}
async function managerAccounts() {
  const out = /* @__PURE__ */ new Map();
  const profiles = await fetchManagerProfiles().catch(() => []);
  const tempOf = () => "";
  for (const p of profiles) out.set(String(p.uid || ""), { hasLogin: true, blocked: p.loginBlocked === true, pwDefault: p.pwDefault !== false, tempPw: tempOf(String(p.uid || "")), email: S(p.email) });
  return out;
}
async function loginPasswords() {
  return /* @__PURE__ */ new Map();
}
async function managerUidByCode(code) {
  const c = normCode(code);
  if (!c) return "";
  const profs = await fetchManagerProfiles().catch(() => []);
  const hit2 = profs.find((p) => normCode(p.code) === c);
  return hit2 ? String(hit2.uid || "") : "";
}
async function nextEmployeeCode() {
  const codes = (asArray(ff.employees)).map((e) => e.code);
  const used = new Set(codes.map((c) => String(c || "").toUpperCase().match(/^R-(\d+)$/)).filter(Boolean).map((m) => parseInt(m[1], 10)));
  let n = 1;
  while (used.has(n)) n += 1;
  return "R-" + String(n).padStart(4, "0");
}
async function attachManagerLogin({ name, code, password }) {
  const nm = String(name || "").trim(), cd = normCode(code), pw = String(password || "");
  if (!nm || !cd || pw.length < PASSWORD_MIN) return { state: "error", error: "Manager name, code or password is missing" };
  const same = (await fetchManagerProfiles().catch(() => [])).filter((p) => roleKey(p) === "supervisor").find((p) => nameKey(p.name) === nameKey(nm) && normCode(p.code) !== cd);
  if (same) return { state: "error", error: `A manager called "${nm}" already exists (${normCode(same.code) || "no code"}). Add a differentiator to the name.` };
  let uid = "", email = repEmail(cd), fresh = true;
  try {
    uid = String((await restAuth2("signInWithPassword", { email, password: pw })).localId || "");
  } catch (e) {
    uid = "";
  }
  if (uid) fresh = false;
  else {
    const made = await createCodeLogin(cd, pw, "supervisor");
    if (!made) return { state: "existing" };
    uid = made.uid;
    email = made.email;
  }
  await writeLoginMapping(cd, email).catch(() => "");
  try {
    await writeSupervisor(uid, "create", { role: "supervisor", name: nm, code: cd, email, status: "active", pwDefault: true });
  } catch (e) {
    if (fresh) return { state: "error", uid, error: errText(e) };
    const prof = (await fetchManagerProfiles().catch(() => [])).find((p) => p.uid === uid);
    const role = prof ? roleKey(prof) : "";
    if (role && role !== "supervisor") return { state: "existing", error: "This code belongs to another kind of account" };
  }
  setSessionPw(uid, pw);
  return { state: fresh ? "created" : "reused", uid, email, password: pw };
}
async function retireManagerProfile(oldUid, newUid) {
  const o = String(oldUid || ""), n = String(newUid || "");
  if (!o || !n || o === n) return false;
  const reps = collValues(state.reps).filter((r) => r.managerId === o).map((r) => r.id);
  if (reps.length) await assignTeam(n, reps).catch(() => {
  });
  const prof = await (0, shared_fb_exports.getDoc)((0, shared_fb_exports.doc)(db, "profiles", o)).catch(() => null);
  const email = prof && prof.exists() ? S((prof.data() || {}).email) : "";
  await writeSupervisor(o, "delete").catch(() => false);
  await removeAuthLogin({ uid: o, email }).catch(() => "failed");
  return true;
}
async function renameSupervisor(uid, name) {
  const nm = (name || "").trim();
  if (!nm || nm.length > 120) throw new Error("Manager name required");
  await writeSupervisor(uid, "rename", { name: nm });
  log("rename_supervisor", { uid });
}
async function deleteSupervisor(uid, opts = {}) {
  if (collValues(state.reps).some((r) => r.managerId === uid)) throw new Error("This manager still has reps. Move them to another manager first from the Team button.");
  const prof = await (0, shared_fb_exports.getDoc)((0, shared_fb_exports.doc)(db, "profiles", uid)).catch(() => null);
  const pd = prof && prof.exists() ? prof.data() || {} : {};
  await writeSupervisor(uid, "delete");
  const email = S(pd.email);
  const auth2 = await removeAuthLogin({ uid, email });
  const code = normCode(pd.code);
  try {
    await wqDel2((0, shared_fb_exports.doc)(db, "accounts", uid));
  } catch (e) {
  }
  if (code) {
    try {
      await wqDel2((0, shared_fb_exports.doc)(db, "loginIndex", code));
    } catch (e) {
    }
    try {
      await removeLoginMapping(code);
    } catch (e) {
    }
  }
  log("delete_supervisor", { uid });
  return { auth: auth2, email };
}
async function assignTeam(uid, repIds) {
  const next = new Set(repIds);
  const cur2 = new Set(collValues(state.reps).filter((r) => r.managerId === uid).map((r) => r.id));
  for (const id of [...next].filter((id2) => !cur2.has(id2))) await setRepManager(id, uid);
  for (const id of [...cur2].filter((id2) => !next.has(id2))) await setRepManager(id, "");
  log("assign_team", { uid, count: next.size });
}
async function setRepManager(repId, mid) {
  await wqUpd((0, shared_fb_exports.doc)(db, "users", repId), { managerId: mid });
  for (const col of ["doctors", "plans", "visits", "notifs"]) {
    const sn = await (0, shared_fb_exports.getDocs)((0, shared_fb_exports.query)((0, shared_fb_exports.collection)(db, col), (0, shared_fb_exports.where)("repId", "==", repId)));
    for (const part of chunk(sn.docs, 400)) {
      const b = wqBatch(db);
      part.forEach((d) => b.update((0, shared_fb_exports.doc)(db, col, d.id), { managerId: mid }));
      await b.commit();
    }
  }
}
async function refsWhere(col, field, val3) {
  const sn = await (0, shared_fb_exports.getDocs)((0, shared_fb_exports.query)((0, shared_fb_exports.collection)(db, col), (0, shared_fb_exports.where)(field, "==", val3)));
  return sn.docs.map((d) => d.ref || (0, shared_fb_exports.doc)(db, col, d.id));
}
async function commitDeletes(refs) {
  for (const part of chunk(refs, 400)) {
    const b = wqBatch(db);
    part.forEach((r) => b.delete(r));
    await b.commit();
  }
}
var repNameKey = (v) => String(v || "").replace(/[\u064B-\u0652]/g, "").replace(/[أإآٱ]/g, "\u0627").replace(/ى/g, "\u064A").replace(/ة/g, "\u0647").replace(/\s+/g, " ").trim().toLowerCase();
function findRepByName(v) {
  const k = repNameKey(v);
  if (!k) return null;
  const list3 = collValues(state.reps);
  return list3.find((r) => repNameKey(r.name) === k) || list3.find((r) => normCode(r.code) === normCode(v)) || null;
}
async function freshDoctorRefs(id) {
  const vs = await (0, shared_fb_exports.getDocs)((0, shared_fb_exports.query)((0, shared_fb_exports.collection)(db, "visits"), (0, shared_fb_exports.where)("doctorId", "==", id)));
  let lastVisit = "";
  vs.docs.forEach((d) => {
    const k = S(d.data().dayKey) || "";
    if (k > lastVisit) lastVisit = k;
  });
  const ps = await (0, shared_fb_exports.getDocs)((0, shared_fb_exports.collection)(db, "plans"));
  let plans2 = 0;
  const weeks = [];
  ps.docs.forEach((d) => {
    const days = d.data().days || {};
    let hit2 = false;
    Object.values(days).forEach((a) => (a || []).forEach((it) => {
      if (it && it.doctorId === id) {
        plans2 += 1;
        hit2 = true;
      }
    }));
    if (hit2) weeks.push(S(d.data().weekStart) || d.id);
  });
  return { visits: vs.size, plans: plans2, total: vs.size + plans2, lastVisit, weeks };
}
async function bulkDeleteDoctors(ids) {
  const list3 = [...new Set(ids)];
  const visitRef = new Set((state.visits || []).map((v) => v.doctorId));
  const planRef = /* @__PURE__ */ new Set();
  state.plans.forEach((p) => planItems(p).forEach((it) => {
    if (it && it.doctorId) planRef.add(it.doctorId);
  }));
  const free = [];
  const skipped = [];
  const why = { visits: 0, plans: 0, other: 0 };
  const suspect = [];
  list3.forEach((id) => {
    if (visitRef.has(id) || planRef.has(id)) suspect.push(id);
    else free.push(id);
  });
  if (suspect.length) {
    const checked = await Promise.all(suspect.map((id) => freshDoctorRefs(id).then((r) => ({ id, r })).catch(() => ({ id, r: null }))));
    checked.forEach(({ id, r }) => {
      if (!r) {
        skipped.push({ id, why: "error" });
        why.other += 1;
        return;
      }
      if (r.visits) {
        skipped.push({ id, why: "visits", n: r.visits, last: r.lastVisit });
        why.visits += 1;
        return;
      }
      if (r.plans) {
        skipped.push({ id, why: "plans", n: r.plans, week: (r.weeks || [])[0] || "" });
        why.plans += 1;
        return;
      }
      free.push(id);
    });
  }
  const parts = chunk(free, 400);
  const results = await Promise.all(parts.map(async (part) => {
    try {
      const b = wqBatch(db);
      part.forEach((id) => b.delete((0, shared_fb_exports.doc)(db, "doctors", id)));
      await b.commit();
      return { part, ok: true };
    } catch (e) {
      return { part, ok: false, why: e };
    }
  }));
  let done = 0;
  let firstErr = null;
  results.forEach((r) => {
    if (r.ok) done += r.part.length;
    else {
      firstErr = firstErr || r.why;
      r.part.forEach((id) => {
        skipped.push({ id, why: "error", err: r.why && (r.why.code || r.why.message) || String(r.why) });
        why.other += 1;
      });
    }
  });
  log("bulk_delete_doctors", { asked: list3.length, done, skipped: skipped.length });
  return { done, skipped, why, firstErr };
}
async function deleteDoctorOnly(id) {
  const r = await freshDoctorRefs(id);
  if (r.total) throw new Error(`Cannot delete: this record is linked to ${r.visits} visit(s) and ${r.plans} plan entr${r.plans === 1 ? "y" : "ies"}. Remove those first.`);
  await fast(wqDel2((0, shared_fb_exports.doc)(db, "doctors", id)));
  log("delete_doctor_only", { doctorId: id });
}
var custFields = (f4) => {
  const out = {
    type: String(f4.type || "").trim(),
    governorate: String(f4.governorate || "").trim(),
    brick: String(f4.brick || "").trim(),
    frequency: String(f4.frequency || "").trim()
  };
  if (Array.isArray(f4.specialties)) {
    out.specialties = f4.specialties.filter(Boolean);
    out.specialty = out.specialties.join(" · ");
  }
  if (f4.employeeId !== void 0) {
    out.employeeId = f4.employeeId || "";
    out.employeeName = f4.employeeName || "";
    out.employeeCode = f4.employeeCode || "";
  }
  return out;
};
async function saveCustomer(f4, existingId) {
  const name = stripDr(f4.name), area = String(f4.area || "").trim();
  if (!name || !area) throw new Error("Name and Area are required");
  const key = doctorId(name, area);
  if (collValues(state.doctors).some((d) => d.id !== existingId && (d.key || d.id) === key)) throw new Error("A record with the same name already exists in this area");
  const patch = {
    name,
    area,
    key,
    specialty: String(f4.specialty || "").trim(),
    address: String(f4.address || "").trim(),
    ...custFields(f4)
  };
  const rep = f4.repId ? state.reps.get(f4.repId) : null;
  if (f4.repId !== void 0) {
    patch.repId = f4.repId || null;
    patch.repName = rep?.name || "";
    patch.repCode = rep?.code || "";
  }
  if (rep?.managerId) patch.managerId = rep.managerId;
  if (existingId) {
    const cur2 = state.doctors.get(existingId);
    const sameName = cur2 ? stripDr(cur2.name || "") === name : false;
    const sameArea = cur2 ? String(cur2.area || "").trim() === area : false;
    if (cur2 && (!sameName || !sameArea)) {
      const r = await freshDoctorRefs(existingId);
      if (r.total) throw new Error(`Cannot change the name or area: this record is linked to ${r.visits} visit(s) and ${r.plans} plan entr${r.plans === 1 ? "y" : "ies"}.`);
    }
    if (cur2 && sameName) patch.name = cur2.name;
    if (cur2 && sameArea) patch.area = cur2.area;
    await fast(wqUpd((0, shared_fb_exports.doc)(db, "doctors", existingId), patch));
    log("edit_customer", { doctorId: existingId });
    return existingId;
  }
  await fast(wqSet((0, shared_fb_exports.doc)(db, "doctors", key), {
    ...patch,
    phone: String(f4.phone || "").trim(),
    repId: patch.repId || null,
    repName: patch.repName || "",
    managerId: patch.managerId || (state.me?.role === "supervisor" ? state.uid : ""),
    source: "Customers",
    refLocation: null,
    createdAt: (0, shared_fb_exports.serverTimestamp)()
  }));
  log("add_customer", { doctorId: key });
  return key;
}
async function importCustomers(items, defaultRepId, onProgress = () => {
}, emp = null) {
  const ok = items.filter((i) => i.state === "ok");
  const empRep = emp ? collValues(state.reps).find((r) => normCode(r.code) === normCode(emp.code) && repNameKey(r.name) === repNameKey(emp.name)) || null : null;
  let n = 0;
  for (const part of chunk(ok, 400)) {
    const b = wqBatch(db);
    part.forEach((i) => {
      const rep = (i.repName ? findRepByName(i.repName) : null) || (defaultRepId ? state.reps.get(defaultRepId) : null) || empRep;
      const repNameFinal = emp ? emp.name || "" : rep?.name || "";
      b.set((0, shared_fb_exports.doc)(db, "doctors", i.id), {
        name: i.name,
        area: i.area,
        key: i.id,
        specialty: i.specialty || "",
        specialties: String(i.specialty || "").split(" · ").filter(Boolean),
        address: i.address || "",
        phone: i.phone || "",
        type: i.type || "",
        governorate: i.governorate || "",
        brick: i.brick || "",
        frequency: i.frequency || "",
        employeeId: emp ? emp.id : "",
        employeeName: emp ? emp.name : "",
        employeeCode: emp ? emp.code : "",
        repId: rep?.id || null,
        repName: repNameFinal,
        repCode: emp ? String(emp.code || "").toUpperCase() : String(rep?.code || "").toUpperCase(),
        managerId: rep?.managerId || (state.me?.role === "supervisor" ? state.uid : ""),
        source: "Excel import",
        updatedAt: (0, shared_fb_exports.serverTimestamp)()
      }, { merge: true });
    });
    await b.commit();
    n += part.length;
    onProgress(n, ok.length);
  }
  log("import_customers", { count: n });
  return n;
}
var tokenKey = (tk) => {
  let h = 0;
  const s = String(tk || "");
  for (let i = 0; i < s.length; i++) h = h * 31 + s.charCodeAt(i) >>> 0;
  return `${state.uid}_${h.toString(36)}`;
};
async function saveDeviceToken(token2) {
  if (!token2 || !state.uid) return;
  const ua = String(navigator.userAgent || "").slice(0, 180);
  await wqSet((0, shared_fb_exports.doc)(db, "devices", tokenKey(token2)), {
    uid: state.uid,
    token: token2,
    role: state.me?.role || "",
    repId: state.me?.role === "rep" ? state.me?.repId || state.uid : "",
    ua,
    updatedAt: (0, shared_fb_exports.serverTimestamp)()
  }, { merge: true });
  try {
    const mine = tokenKey(token2), uid = state.uid;
    (async () => {
      try {
        const snap = await (0, shared_fb_exports.getDocs)((0, shared_fb_exports.query)((0, shared_fb_exports.collection)(db, "devices"), (0, shared_fb_exports.where)("uid", "==", uid)));
        const stale = snap.docs.filter((d) => d.id !== mine && String((d.data() || {}).ua || "") === ua);
        if (stale.length) {
          const b = wqBatch(db);
          stale.forEach((d) => b.delete(d.ref));
          await b.commit();
        }
      } catch (e) {
      }
    })();
  } catch (e) {
  }
}
async function pushOut(repId, title, body, kind = "note", link = "") {
  if (!repId || !body) return;
  await wqSet((0, shared_fb_exports.doc)((0, shared_fb_exports.collection)(db, "outbox")), {
    toRepId: repId,
    title,
    body: String(body).slice(0, 400),
    kind,
    link,
    status: "pending",
    createdBy: state.uid,
    createdAt: (0, shared_fb_exports.serverTimestamp)()
  });
}
async function notifyRep(repId, text, kind = "note", target = null) {
  await wqSet((0, shared_fb_exports.doc)((0, shared_fb_exports.collection)(db, "notifs")), { repId, managerId: state.me?.role === "supervisor" ? state.uid : "", text, kind, read: false, serverTime: (0, shared_fb_exports.serverTimestamp)(), ...target ? { target } : {} });
  await pushOut(repId, kind === "plan" ? "Weekly plan" : "Message from manager", text, kind);
}
async function dropNotifsFor({ planId = "", visitIds = [] } = {}) {
  try {
    const snaps = [];
    if (planId) snaps.push(await (0, shared_fb_exports.getDocs)((0, shared_fb_exports.query)((0, shared_fb_exports.collection)(db, "notifs"), (0, shared_fb_exports.where)("target.planId", "==", planId))));
    for (const vid of visitIds.slice(0, 10)) {
      snaps.push(await (0, shared_fb_exports.getDocs)((0, shared_fb_exports.query)((0, shared_fb_exports.collection)(db, "notifs"), (0, shared_fb_exports.where)("target.visits", "array-contains", String(vid)))));
    }
    const seen = /* @__PURE__ */ new Set();
    for (const snap of snaps) {
      for (const d of snap.docs) {
        if (seen.has(d.id)) continue;
        seen.add(d.id);
        await wqDel2((0, shared_fb_exports.doc)(db, "notifs", d.id)).catch(() => {
        });
      }
    }
  } catch (e) {
  }
}
async function approvePlan(id) {
  await guardAction();
  const p = state.plans.get(id);
  await wqUpd((0, shared_fb_exports.doc)(db, "plans", id), { status: "approved", approvedAt: (0, shared_fb_exports.serverTimestamp)(), approvedBy: state.uid });
  log("approve_plan", { planId: id });
  if (p) await notifyRep(p.repId, `The manager approved your plan for week ${id.split("_")[1] || ""}. You can start it now.`, "plan", { planId: id });
}
async function approvePlanSelection(id, { days = [], visits = [] } = {}) {
  await guardAction();
  const p = state.plans.get(id);
  if (!p) throw new Error("This plan is no longer available.");
  const daySet = /* @__PURE__ */ new Set([...p.approvedDays || [], ...days]);
  const visitSet = /* @__PURE__ */ new Set([...p.approvedVisitIds || [], ...visits]);
  const keys2 = Object.keys(p.days || {});
  let total = 0, approved = 0;
  for (const dk of keys2) {
    const list3 = p.days[dk] || [];
    total += list3.length;
    if (daySet.has(dk)) approved += list3.length;
    else approved += list3.filter((x3) => visitSet.has(`${dk}|${x3.doctorId}`)).length;
  }
  if (!total) throw new Error("This plan has no visits to approve.");
  const all = approved >= total;
  await wqUpd((0, shared_fb_exports.doc)(db, "plans", id), {
    approvedDays: [...daySet],
    approvedVisitIds: [...visitSet],
    status: all ? "approved" : "submitted",
    partiallyApproved: !all && approved > 0,
    approvedCount: approved,
    approvedAt: (0, shared_fb_exports.serverTimestamp)(),
    approvedBy: state.uid
  });
  log("approve_plan_parts", { planId: id, days: days.length, visits: visits.length, approved, total });
  if (p) await notifyRep(p.repId, all ? `The manager approved your whole plan for week ${id.split("_")[1] || ""}.` : `The manager approved ${approved} of ${total} visits in your plan for week ${id.split("_")[1] || ""}.`, "plan", { planId: id, days, visits });
  return { approved, total, all };
}
async function rejectPlanSelection(id, { days = [], visits = [] } = {}) {
  await guardAction();
  const p = state.plans.get(id);
  if (!p) throw new Error("This plan is no longer available.");
  const rejDays = /* @__PURE__ */ new Set([...p.rejectedDays || [], ...days]);
  const rejVisits = /* @__PURE__ */ new Set([...p.rejectedVisitIds || [], ...visits]);
  const apprDays = new Set((p.approvedDays || []).filter((d) => !rejDays.has(d)));
  const apprVisits = new Set((p.approvedVisitIds || []).filter((k) => !rejVisits.has(k)));
  let total = 0, approved = 0;
  for (const dk of Object.keys(p.days || {})) {
    const list3 = p.days[dk] || [];
    total += list3.length;
    if (apprDays.has(dk)) approved += list3.length;
    else approved += list3.filter((x3) => apprVisits.has(`${dk}|${x3.doctorId}`)).length;
  }
  await wqUpd((0, shared_fb_exports.doc)(db, "plans", id), {
    rejectedDays: [...rejDays],
    rejectedVisitIds: [...rejVisits],
    approvedDays: [...apprDays],
    approvedVisitIds: [...apprVisits],
    status: "draft",
    partiallyApproved: approved > 0,
    approvedCount: approved,
    reopenedAt: (0, shared_fb_exports.serverTimestamp)(),
    reopenedBy: state.uid
  });
  log("reject_plan_parts", { planId: id, days: days.length, visits: visits.length });
  const NAMES = { sat: "Saturday", sun: "Sunday", mon: "Monday", tue: "Tuesday", wed: "Wednesday", thu: "Thursday" };
  const what = days.length ? days.map((d) => NAMES[d] || d).join(", ") : `${visits.length} visit${visits.length === 1 ? "" : "s"}`;
  if (p) await notifyRep(p.repId, `The manager returned ${what} in your plan for week ${id.split("_")[1] || ""} for editing. Fix it and resend.`, "plan", { planId: id, days, visits });
  return { approved, total };
}
async function reopenPlan(id) {
  await guardAction();
  const p = state.plans.get(id);
  await wqUpd((0, shared_fb_exports.doc)(db, "plans", id), { status: "draft", approvedVisits: null, reopenedAt: (0, shared_fb_exports.serverTimestamp)(), reopenedBy: state.uid });
  log("reopen_plan", { planId: id });
  if (p) await notifyRep(p.repId, "The manager reopened your plan for editing. Review and resend it.", "plan", { planId: id });
}
async function deletePlan(id) {
  await fast(wqDel2((0, shared_fb_exports.doc)(db, "plans", id)));
  await dropNotifsFor({ planId: id });
  log("delete_plan", { planId: id });
}
async function reviewVisit(id, status, note = "") {
  const st4 = ["confirmed", "approved", "rejected"].includes(status) ? status : "confirmed";
  await fast(wqUpd((0, shared_fb_exports.doc)(db, "visits", id), {
    review: { status: st4, by: state.uid || "", byName: state.me && state.me.name || "", note: String(note || "").slice(0, 300), at: (0, shared_fb_exports.serverTimestamp)() }
  }));
  log("review_visit", { visitId: id, status: st4 });
}
async function deleteVisit(id) {
  await fast(wqDel2((0, shared_fb_exports.doc)(db, "visits", id)));
  await dropNotifsFor({ visitIds: [id] });
  log("delete_visit", { visitId: id });
}
async function sendNote(repId, text) {
  const t3 = (text || "").trim();
  if (!t3) throw new Error("Write the note text");
  await wqSet((0, shared_fb_exports.doc)((0, shared_fb_exports.collection)(db, "notifs")), { repId, managerId: state.me?.role === "supervisor" ? state.uid : "", text: t3, kind: "note", read: false, serverTime: (0, shared_fb_exports.serverTimestamp)() });
  await pushOut(repId, "Message from manager", t3, "note");
  log("send_note", { repId });
}
async function listPerms() {
  const s = await (0, shared_fb_exports.getDocs)((0, shared_fb_exports.collection)(db, "perms"));
  return new Map(s.docs.map((d) => [d.id, d.data()]));
}
async function savePerms(uid, data) {
  if (!uid) throw new Error("Select a user first");
  await wqSet((0, shared_fb_exports.doc)(db, "perms", uid), { ...data, updatedAt: (0, shared_fb_exports.serverTimestamp)(), updatedBy: state.uid }, { merge: true });
  log("save_perms", { uid });
}
async function clearPerms(uid) {
  if (!uid) throw new Error("Select a user first");
  await wqDel2((0, shared_fb_exports.doc)(db, "perms", uid));
  log("clear_perms", { uid });
}
async function saveProduct(name, id, opts = {}) {
  const n = (name || "").trim();
  if (!n || n.length > 80) throw new Error("Product name required (up to 80 chars)");
  const price = Number.isFinite(Number(opts.price)) && Number(opts.price) > 0 ? Number(opts.price) : 0;
  if (id) {
    await fast(wqUpd((0, shared_fb_exports.doc)(db, "products", id), { name: n, price, updatedAt: (0, shared_fb_exports.serverTimestamp)() }));
  } else {
    const ref = opts.id ? (0, shared_fb_exports.doc)(db, "products", opts.id) : (0, shared_fb_exports.doc)((0, shared_fb_exports.collection)(db, "products"));
    await fast(wqSet(ref, { name: n, price, createdAt: (0, shared_fb_exports.serverTimestamp)() }));
    return ref.id;
  }
  log("save_product", { name: n });
}
async function deleteProduct(id) {
  await fast(wqDel2((0, shared_fb_exports.doc)(db, "products", id)));
  log("delete_product", { id });
}
var newProductId = () => (0, shared_fb_exports.doc)((0, shared_fb_exports.collection)(db, "products")).id;
function productUpsert(rec) {
  const before = state.products.get(rec.id) || null;
  state.products.set(rec.id, { ...before || {}, ...rec });
  notify2();
  return before;
}
function productRestore(id, before) {
  if (before) state.products.set(id, before);
  else state.products.delete(id);
  notify2();
}
async function deleteRep(rep) {
  if (!rep || !rep.id) throw new Error("Rep not found");
  const uid = S(rep.authUid) || S(rep.id);
  const code = S(rep.code);
  const authEmail = S(rep.loginEmail) || repEmail(code || "");
  const [v, p, n, pf] = await Promise.all([
    refsWhere("visits", "repId", rep.id),
    refsWhere("plans", "repId", rep.id),
    refsWhere("notifs", "repId", rep.id),
    refsWhere("profiles", "repId", rep.id)
  ]);
  const seen = /* @__PURE__ */ new Set();
  const all = [...v, ...p, ...n, ...pf, (0, shared_fb_exports.doc)(db, "users", rep.id)];
  if (rep.authUid) all.push((0, shared_fb_exports.doc)(db, "profiles", rep.authUid));
  if (code) all.push((0, shared_fb_exports.doc)(db, "loginIndex", code));
  const docs = all.filter((r) => {
    const k = r.path;
    if (seen.has(k)) return false;
    seen.add(k);
    return true;
  });
  const auth2 = await removeAuthLogin({ uid, email: authEmail });
  if (auth2 === "failed") throw new Error("Could not remove this login account (the deletion service refused it). Nothing was deleted. Try again, or delete the account from the admin console \u2192 Authentication.");
  try {
    await commitDeletes(docs);
  } catch (e) {
    throw new Error("The login was handled but some records could not be deleted: " + (e && e.message || e));
  }
  log("delete_rep", { repId: rep.id, code, auth: auth2 });
  return { auth: auth2, loginEmail: authEmail };
}
async function repLinksOf(repId) {
  if (!repId) return { doctors: 0, visits: 0, plans: 0, notifs: 0, total: 0 };
  const one = async (col) => {
    try {
      const s = await (0, shared_fb_exports.getDocs)((0, shared_fb_exports.query)((0, shared_fb_exports.collection)(db, col), (0, shared_fb_exports.where)("repId", "==", repId)));
      return s.size;
    } catch (e) {
      return 0;
    }
  };
  const [doctors, visits, plans2, notifs, reqs] = await Promise.all([one("doctors"), one("visits"), one("plans"), one("notifs"), one("employeeRequests")]);
  return { doctors, visits, plans: plans2, notifs, requests: reqs, total: doctors + visits + plans2 + notifs + reqs };
}
async function removeRepAccount(rep, opts = {}) {
  if (!rep || !rep.id) throw new Error("Rep account not found");
  const prof = await (0, shared_fb_exports.getDoc)((0, shared_fb_exports.doc)(db, "profiles", rep.authUid || rep.id)).catch(() => null);
  const role = prof && prof.exists() ? String(prof.data().role || "").trim().toLowerCase() : "";
  if (role === "manager" || role === "supervisor") throw new Error("This is a manager account, not a rep account");
  const links = await repLinksOf(rep.id);
  if (links.total && !opts.withData) {
    const e = new Error("This account still has records");
    e.links = links;
    throw e;
  }
  const first = wqBatch(db);
  first.delete((0, shared_fb_exports.doc)(db, "users", rep.id));
  if (rep.code) first.delete((0, shared_fb_exports.doc)(db, "loginIndex", rep.code));
  first.delete((0, shared_fb_exports.doc)(db, "profiles", rep.id));
  if (rep.authUid && rep.authUid !== rep.id) first.delete((0, shared_fb_exports.doc)(db, "profiles", rep.authUid));
  await first.commit();
  await removeLoginMapping(rep.code).catch(() => false);
  const loginEmail = S(rep.loginEmail) || repEmail(rep.code || "");
  const authUid = S(rep.authUid) || rep.id;
  let auth2 = await removeAuthLogin({ uid: authUid, email: loginEmail });
  if (auth2 === "no-access") auth2 = await disableAuthAccount(authUid).catch(() => "failed");
  if (links.total) {
    const [v, p, n, rq] = await Promise.all([refsWhere("visits", "repId", rep.id), refsWhere("plans", "repId", rep.id), refsWhere("notifs", "repId", rep.id), refsWhere("employeeRequests", "repId", rep.id)]);
    await commitDeletes([...v, ...p, ...n, ...rq]);
    const docs = await (0, shared_fb_exports.getDocs)((0, shared_fb_exports.query)((0, shared_fb_exports.collection)(db, "doctors"), (0, shared_fb_exports.where)("repId", "==", rep.id))).catch(() => null);
    if (docs && docs.size) for (const part of chunk(docs.docs, 400)) {
      const b = wqBatch(db);
      part.forEach((d) => b.update((0, shared_fb_exports.doc)(db, "doctors", d.id), { repId: null, repName: "", repCode: "", empId: "", managerId: "" }));
      await b.commit();
    }
  }
  log("remove_rep_account", { repId: rep.id, code: rep.code || "", links: links.total });
  return { ...links, auth: auth2, loginEmail };
}
async function accountLeftovers() {
  const [acc, users, profiles] = await Promise.all([
    srvDocs((0, shared_fb_exports.collection)(db, "accounts")),
    srvDocs((0, shared_fb_exports.collection)(db, "users")),
    srvDocs((0, shared_fb_exports.collection)(db, "profiles"))
  ]);
  const live = /* @__PURE__ */ new Set([...users.docs.map((d) => d.id), ...profiles.docs.map((d) => d.id)]);
  const all = acc.docs.map((d) => ({ id: d.id, code: S((d.data() || {}).code).toUpperCase() }));
  const leftovers = all.filter((a) => !live.has(a.id));
  return { total: all.length, leftovers };
}
async function purgeAccountLeftovers(onStep) {
  const { leftovers } = await accountLeftovers();
  let removed = 0, kept = 0, stopped = "";
  for (const a of leftovers) {
    const st4 = await deleteAuthAccount(a.id).catch(() => "failed");
    if (st4 === "not-configured") {
      stopped = "not-configured";
      break;
    }
    if (st4 === "deleted" || st4 === "disabled") {
      try {
        await wqDel2((0, shared_fb_exports.doc)(db, "accounts", a.id));
        removed += 1;
      } catch (e) {
        kept += 1;
      }
    } else kept += 1;
    if (onStep) {
      try {
        onStep(removed + kept, leftovers.length);
      } catch (e) {
      }
    }
  }
  log("purge_account_leftovers", { removed, kept });
  return { removed, kept, stopped, total: leftovers.length };
}
var DB_WINDOWS = { notifs: 90, outbox: 30, logs: 180 };
var tsOf = (v) => {
  try {
    if (!v) return 0;
    if (typeof v.toDate === "function") return v.toDate().getTime();
    if (typeof v.seconds === "number") return v.seconds * 1e3;
    if (typeof v === "number") return v;
    const t3 = new Date(v).getTime();
    return isNaN(t3) ? 0 : t3;
  } catch (e) {
    return 0;
  }
};
var olderThan = (days) => shared_fb_exports.Timestamp.fromDate(new Date(Date.now() - days * 864e5));
async function dbJunkScan() {
  const [devSnap, idxSnap, usersSnap, profSnap, notifsSnap, outboxSnap, logsSnap] = await Promise.all([
    (0, shared_fb_exports.getDocs)((0, shared_fb_exports.collection)(db, "devices")).catch(() => null),
    (0, shared_fb_exports.getDocs)((0, shared_fb_exports.collection)(db, "loginIndex")).catch(() => null),
    (0, shared_fb_exports.getDocs)((0, shared_fb_exports.collection)(db, "users")).catch(() => null),
    (0, shared_fb_exports.getDocs)((0, shared_fb_exports.collection)(db, "profiles")).catch(() => null),
    (0, shared_fb_exports.getDocs)((0, shared_fb_exports.query)((0, shared_fb_exports.collection)(db, "notifs"), (0, shared_fb_exports.where)("serverTime", "<", olderThan(DB_WINDOWS.notifs)))).catch(() => null),
    (0, shared_fb_exports.getDocs)((0, shared_fb_exports.query)((0, shared_fb_exports.collection)(db, "outbox"), (0, shared_fb_exports.where)("createdAt", "<", olderThan(DB_WINDOWS.outbox)))).catch(() => null),
    (0, shared_fb_exports.getDocs)((0, shared_fb_exports.query)((0, shared_fb_exports.collection)(db, "logs"), (0, shared_fb_exports.where)("serverTime", "<", olderThan(DB_WINDOWS.logs)))).catch(() => null)
  ]);
  const live = /* @__PURE__ */ new Set([...(usersSnap ? usersSnap.docs : []).map((d) => d.id), ...(profSnap ? profSnap.docs : []).map((d) => d.id)]);
  const groups = /* @__PURE__ */ new Map();
  (devSnap ? devSnap.docs : []).forEach((d) => {
    const v = d.data() || {};
    const uid = String(v.uid || "");
    if (!uid) return;
    const key = uid + "|" + String(v.ua || "");
    const arr = groups.get(key) || [];
    arr.push({ id: d.id, t: tsOf(v.updatedAt), uid });
    groups.set(key, arr);
  });
  const devices = [];
  groups.forEach((arr) => {
    arr.sort((a, b) => b.t - a.t);
    const keep = arr[0];
    arr.forEach((x3) => {
      const dead = !live.has(x3.uid);
      if (dead || x3.id !== keep.id) devices.push(x3.id);
    });
  });
  const ids = new Set((idxSnap ? idxSnap.docs : []).map((d) => d.id));
  const loginIndex = [];
  (idxSnap ? idxSnap.docs : []).forEach((d) => {
    const up = d.id.toUpperCase();
    if (d.id !== up && ids.has(up)) loginIndex.push(d.id);
  });
  const pick = (snap) => snap ? snap.docs.map((d) => d.id) : [];
  const notifs = pick(notifsSnap), outbox = pick(outboxSnap), logs = pick(logsSnap);
  return { devices, loginIndex, notifs, outbox, logs, total: devices.length + loginIndex.length + notifs.length + outbox.length + logs.length };
}
async function dbJunkRun(plan, onStep) {
  const groups = [
    ["devices", plan.devices],
    ["loginIndex", plan.loginIndex],
    ["notifs", plan.notifs],
    ["outbox", plan.outbox],
    ["logs", plan.logs]
  ];
  const out = { devices: 0, loginIndex: 0, notifs: 0, outbox: 0, logs: 0 };
  let done = 0;
  const total = plan.total || 0;
  for (const [col, list3] of groups) {
    for (const part of chunk(list3 || [], 400)) {
      const b = wqBatch(db);
      part.forEach((id) => b.delete((0, shared_fb_exports.doc)(db, col, id)));
      await b.commit();
      out[col] += part.length;
      done += part.length;
      if (onStep) {
        try {
          onStep(done, total);
        } catch (e) {
        }
      }
    }
  }
  log("cleanup_junk", out);
  return out;
}
var sweepDone = false;
var sweepBusy = false;
async function autoSweep() {
  if (sweepBusy || sweepDone) return null;
  if (!state.uid || state.me?.role !== "manager") return null;
  try {
    const k = "pt-sweep-" + state.uid;
    const last = Number(localStorage.getItem(k) || 0);
    if (last && Date.now() - last < 864e5) {
      sweepDone = true;
      return null;
    }
    localStorage.setItem(k, String(Date.now()));
  } catch (e) {
  }
  sweepBusy = true;
  try {
    let emps, users, profiles, registry, mgrs, busy3 = [];
    try {
      const [e, u, p, a, m, v, pl, nf] = await Promise.all([
        srvDocs((0, shared_fb_exports.collection)(db, "employees")),
        srvDocs((0, shared_fb_exports.collection)(db, "users")),
        srvDocs((0, shared_fb_exports.collection)(db, "profiles")),
        srvDocs((0, shared_fb_exports.collection)(db, "accounts")),
        srvDocs((0, shared_fb_exports.collection)(db, "managers")),
        srvDocs((0, shared_fb_exports.collection)(db, "visits")),
        srvDocs((0, shared_fb_exports.collection)(db, "plans")),
        srvDocs((0, shared_fb_exports.collection)(db, "notifs"))
      ]);
      busy3 = [...v.docs, ...pl.docs, ...nf.docs].map((d) => S((d.data() || {}).repId)).filter(Boolean);
      emps = e.docs.map((d) => ({ id: d.id, ...d.data() }));
      users = u.docs.map((d) => ({ id: d.id, ...d.data() }));
      profiles = p.docs.map((d) => ({ id: d.id, ...d.data() }));
      registry = a.docs.map((d) => ({ id: d.id, ...d.data() }));
      mgrs = m.docs.map((d) => ({ id: d.id, ...d.data() }));
    } catch (e) {
      console.warn("auto sweep skipped: a server read failed", e);
      return null;
    }
    const plan = sweepPlan({ employees: emps, users, profiles, registry, managers: mgrs, selfUid: state.uid, busy: busy3 });
    if (plan.skip) {
      console.warn("auto sweep skipped:", plan.skip);
      return null;
    }
    // 6.247: this used to DELETE the sign-in account of every rep/manager it could not match to an
    // employees/managers record, and to delete the stored password fields. That is what made a
    // password "disappear" after a reload. Nothing is deleted here any more: it only reports.
    const orphans = (plan.targets || []).map((t3) => ({ kind: t3.kind, code: S(t3.doc.code), name: S(t3.doc.name), id: S(t3.doc.id) }));
    if (orphans.length) {
      console.warn("auto sweep: " + orphans.length + " account(s) look orphaned and were left alone (review them on the Accounts page):", orphans.map((o) => (o.code || o.name || o.id)));
    }
    sweepDone = true;
    const kept = (plan.kept || []).map((k) => S(k.code)).filter(Boolean);
    if (orphans.length || kept.length) {
      try {
        window.dispatchEvent(new CustomEvent("pt-swept", { detail: { removed: 0, failed: 0, kept, orphans } }));
      } catch (e) {
      }
    }
    return { removed: 0, failed: 0, orphans: orphans.length };
  } finally {
    sweepBusy = false;
  }
}
async function removeManagerAccount(profile) {
  const uid = String(profile.id || "");
  const email = S(profile.email);
  await writeSupervisor(uid, "delete");
  const auth2 = await removeAuthLogin({ uid, email });
  log("remove_orphan_manager", { uid, auth: auth2 });
  return { auth: auth2 };
}
var brandWatcher = null;
async function initBranding() {
  try {
    state.branding = await loadBranding();
  } catch (e) {
  }
  if (!brandWatcher) brandWatcher = watchBranding((b) => {
    state.branding = { ...state.branding, ...b };
    try {
      notify2();
    } catch (e) {
    }
  });
}
async function updateBranding(data) {
  state.branding = { ...state.branding, ...await writeBranding(data) };
  log("save_branding", { name: state.branding.name });
  return state.branding;
}

// shared-libs.js
var LOCAL = {
  xlsx: "./vendor/xlsx.full.min.js",
  leaflet: "./vendor/leaflet.js",
  leafletCss: "./vendor/leaflet.css"
};
var CDN = {
  xlsx: "https://cdn.sheetjs.com/xlsx-0.20.3/package/dist/xlsx.full.min.js",
  leaflet: "https://cdn.jsdelivr.net/npm/leaflet@1.9.4/dist/leaflet.js",
  leafletCss: "https://cdn.jsdelivr.net/npm/leaflet@1.9.4/dist/leaflet.css"
};
var pending = {};
var script = (src) => new Promise((res, rej) => {
  const s = document.createElement("script");
  s.src = src;
  s.async = true;
  s.onload = () => res(true);
  s.onerror = () => rej(new Error("Could not load " + src));
  document.head.appendChild(s);
});
var css = (href) => {
  if (document.querySelector(`link[data-lib="${href}"]`)) return;
  const l = document.createElement("link");
  l.rel = "stylesheet";
  l.href = href;
  l.dataset.lib = href;
  document.head.appendChild(l);
};
var once = (key, fn) => {
  if (!pending[key]) pending[key] = fn().catch(() => false);
  return pending[key];
};
var ensureXlsx = () => window.XLSX ? Promise.resolve(true) : once("xlsx", () => script(LOCAL.xlsx).catch(() => script(CDN.xlsx)));
var ensureLeaflet = () => {
  if (window.L) return Promise.resolve(true);
  css(LOCAL.leafletCss);
  return once("leaflet", () => script(LOCAL.leaflet).catch(() => script(CDN.leaflet)));
};

// shared-toast.js
var ICON = { ok: "bi-check-circle-fill", err: "bi-exclamation-triangle-fill", inf: "bi-info-circle-fill", note: "bi-envelope-paper-heart-fill" };
var COLOR = { ok: "#3ECF8E", err: "#FF7A7A", inf: "#C9A24B", note: "#C9A24B" };
function toast(msg, type = "inf", ms2) {
  try {
    const text = String(msg == null ? "" : msg).replace(/\s+/g, " ").trim();
    if (!text) return;
    const kind = ICON[type] ? type : "inf";
    let wrap = document.getElementById("pt-toasts");
    if (!wrap) {
      wrap = document.createElement("div");
      wrap.id = "pt-toasts";
      wrap.className = "pt-toasts";
      document.body.appendChild(wrap);
    }
    try {
      wrap.classList.toggle("above-inst", !!(document.getElementById("inst-bar") || document.getElementById("inst-bar-pill")));
    } catch (e) {
    }
    const el = document.createElement("div");
    el.className = "pt-toast t-" + kind;
    el.setAttribute("role", "status");
    el.innerHTML = `<i class="bi ${ICON[kind]}" style="color:${COLOR[kind]}"></i><span></span>`;
    el.querySelector("span").textContent = text;
    wrap.appendChild(el);
    try {
      translateTree(el);
    } catch (e) {
    }
    const life = Math.min(3e3, Math.max(2e3, Number(ms2) || (kind === "err" ? 2800 : 2300)));
    requestAnimationFrame(() => el.classList.add("in"));
    setTimeout(() => {
      el.classList.remove("in");
      setTimeout(() => el.remove(), 240);
    }, life);
    while (wrap.children.length > 3) wrap.firstElementChild.remove();
  } catch (e) {
  }
}

// shared-native.js
var tp = () => {
  try {
    return window.SernovaTransport || null;
  } catch (e) {
    return null;
  }
};
var nativeReady = () => {
  const t3 = tp();
  return !!(t3 && typeof t3.postMessage === "function");
};
var handlers = /* @__PURE__ */ new Set();
var inflight = /* @__PURE__ */ new Map();
var sequence = 0;
var device = null;
var notifications = false;
var hybridNative = nativeReady();
var post = (obj) => tp().postMessage(JSON.stringify(obj));
var TIMEOUTS = { caps: 6e3, locate: 39e3, push: 18e3, pushExisting: 18e3, saveFile: 3e3, print: 3e3, share: 3e3, biometric: 6e4 };
var MSG = {
  locate: "The phone did not return a location. Try again.",
  saveFile: "This app version cannot save the file on the phone.",
  print: "This app version cannot print.",
  share: "This app version cannot share the file."
};
function onMessage(ev) {
  let m;
  try {
    m = JSON.parse(ev.data);
  } catch (e) {
    return;
  }
  if (m.type === "state") {
    device = m.device || null;
    notifications = m.notificationsAllowed === true;
    for (const fn of handlers) {
      try {
        fn(device ? { ...device } : null);
      } catch (e) {
      }
    }
    return;
  }
  if (m.type !== "reply" || !inflight.has(m.id)) return;
  const pending2 = inflight.get(m.id);
  inflight.delete(m.id);
  clearTimeout(pending2.timer);
  if (m.error) pending2.reject(new Error(String(m.error)));
  else pending2.resolve(m.data);
}
function bind() {
  const t3 = tp();
  if (!t3) return false;
  if (!t3.__ptBound) {
    try {
      t3.__ptBound = true;
      t3.onmessage = onMessage;
    } catch (e) {
    }
  }
  return true;
}
function call(type, extra = {}) {
  bind();
  return new Promise((resolve, reject) => {
    const id = "n" + ++sequence;
    const timer2 = setTimeout(() => {
      inflight.delete(id);
      const err = new Error(MSG[type] || "The phone did not finish notification setup.");
      err.unsupported = type === "saveFile" || type === "print" || type === "share";
      reject(err);
    }, TIMEOUTS[type] || 18e3);
    inflight.set(id, { resolve, reject, timer: timer2 });
    try {
      post({ type, id, ...extra });
    } catch (e) {
      clearTimeout(timer2);
      inflight.delete(id);
      reject(e);
    }
  });
}
var nativeSaveFile = (name, mime, base64) => call("saveFile", { name, mime, base64 });
var nativePrintHtml = (html) => call("print", { html });
var nativeShareFile = (name, mime, base64) => call("share", { name, mime, base64 });
var nativePushPermission = () => notifications ? "granted" : "default";
var nativePushToken = (prompt = false) => call(prompt ? "push" : "pushExisting");

// shared-reportkit.js
var LOGO_URL = new URL("./brand-logo.png", location.href).href;
var LOGO_BW_URL = new URL("./brand-logo-bw.png", location.href).href;
var CSS = `
#print-root{display:none;font-family:"Cairo",sans-serif;color:#000;line-height:1.45;box-sizing:border-box;direction:ltr}
#print-root *{box-sizing:border-box}
#print-root *{line-height:1.45}
@media print{
  #pr-kit-note{display:none!important}
  body.printing #app,body.printing #toasts,body.printing #sheet-root,body.printing #modal-root,body.printing .modal,body.printing .modal-backdrop{display:none!important}
  body.printing #print-root{display:block!important}
  body.printing{background:#fff!important}
  body.printing .demo-pill,body.printing #inst-bar,body.printing .no-print{display:none!important}

}
#print-root .pr-head{display:flex;align-items:flex-start;gap:14px;border-bottom:2px solid #000;padding:0 3px 8px;margin-bottom:6px;overflow:hidden}
#print-root .pr-head img{filter:grayscale(1)}
#print-root .pr-filter{font-size:9pt;color:#111;border-bottom:1px solid #000;padding:0 3px 7px;margin-bottom:10px}
#print-root .pr-head img{flex:0 0 auto;max-height:60px;max-width:130px;object-fit:contain}
#print-root .pr-head img.pr-logo{max-height:48px;max-width:210px;object-fit:contain}
#print-root .pr-head .pr-id{flex:1 1 auto;min-width:0}
#print-root .pr-head .pr-meta{flex:0 1 auto;min-width:0;max-width:42%;text-align:end;padding-top:3px;overflow-wrap:anywhere}
#print-root .pr-head h2,#print-root .pr-head h4,#print-root .pr-head .pr-sub{display:block;clear:none}
#print-root .pr-head h2{margin:0;color:#000;font-size:16pt;font-weight:800;padding-inline-end:2px}
#print-root .pr-head h4{margin:2px 0;color:#000;font-size:12pt;font-weight:700}
#print-root .pr-sub{color:#444;font-size:9.5pt;white-space:normal;overflow-wrap:anywhere;line-height:1.35}
#print-root h3{font-size:11pt;font-weight:800;color:#000;border:0;border-left:3px solid #000!important;border-inline-start:0!important;border-right:0!important;padding-left:8px;padding-right:0;margin:14px 0 6px;break-after:avoid;page-break-after:avoid}
#print-root .pr-tbl{width:100%;max-width:100%;border-collapse:collapse;font-size:9.5pt;border:1px solid #000;table-layout:auto}
#print-root .pr-tbl thead{display:table-header-group}
#print-root .pr-tbl th{background:#e6e6e6;color:#000;font-weight:800;border:1px solid #000;border-bottom:2px solid #000;padding:6px 8px;text-align:left;vertical-align:middle;white-space:normal;overflow-wrap:anywhere}
#print-root .pr-tbl td{border:1px solid #000;padding:5px 8px;text-align:left;vertical-align:middle;overflow-wrap:break-word}
#print-root .pr-tbl td.nw{white-space:nowrap}
#print-root .pr-tbl td.n{text-align:right;white-space:nowrap;font-variant-numeric:tabular-nums}
#print-root .pr-tbl th.n{text-align:right}
#print-root .pr-tbl td.w{min-width:34mm}
#print-root .pr-tbl tr{break-inside:avoid;page-break-inside:avoid}
#print-root .pr-tbl tbody tr:nth-child(even) td{background:#f2f2f2}
#print-root .pr-badge{font-weight:700}
#print-root .pr-badge.ok::before{content:"\u2713 "}
#print-root .pr-badge.no::before{content:"\u2715 "}
#print-root .pr-tbl.pr-wide{font-size:8.3pt}
#print-root .pr-tbl.pr-wide th,#print-root .pr-tbl.pr-wide td{padding:4px 6px}
#print-root bdi{unicode-bidi:isolate}
#print-root .pr-foot{border-top:1px solid #333;color:#333;font-size:8.5pt;margin-top:14px;padding-top:5px;text-align:center}
#print-root .pr-kv td:first-child{width:34%;font-weight:700;background:#f4f4f4}
#print-root .pr-note{font-size:9pt;color:#333;margin:6px 0 0}
`;
var safety = null;
function endPrint() {
  document.body.classList.remove("printing");
  clearTimeout(safety);
}
function ensureRoot() {
  let root = document.getElementById("print-root");
  if (!root) {
    root = document.createElement("div");
    root.id = "print-root";
    document.body.appendChild(root);
  }
  root.setAttribute("dir", "ltr");
  if (!document.getElementById("pr-kit-css")) {
    const s = document.createElement("style");
    s.id = "pr-kit-css";
    s.textContent = CSS;
    document.head.appendChild(s);
  }
  return root;
}
var cell = (c) => esc(String(tExact(c == null ? "" : c)));
var bidi = (s2) => String(s2).replace(/\d{4}-\d{2}-\d{2}/g, (m) => "\u2066" + m + "\u2069");
var NUM = /^[+-]?[\d\u0660-\u0669.,]+\s?%?$/;
function periodLine(from, to) {
  return from === to || !to ? `Period: ${from}` : `Period: from ${from} to ${to}`;
}
function autoWidths(part) {
  const nc4 = part.headers.length;
  const longestWord = (str) => String(str || "").split(/\s+/).reduce((m, w2) => Math.max(m, w2.length), 0);
  const raw = part.headers.map((h, i) => {
    const vals = part.rows.slice(0, 120).map((r) => String(r[i] == null ? "" : r[i]));
    const word = Math.max(2, longestWord(h), ...vals.map(longestWord));
    const avg = vals.length ? vals.reduce((a, v) => a + v.length, 0) / vals.length : 0;
    return word + Math.min(avg, 40) * 0.34 + 1.5;
  });
  const total = raw.reduce((a, b) => a + b, 0) || 1;
  let w = raw.map((v) => Math.max(5.5, v / total * 100));
  const sum = w.reduce((a, b) => a + b, 0);
  w = w.map((v) => v / sum * 100);
  const rounded = w.map((v) => Math.round(v * 10) / 10);
  const diff = Math.round((100 - rounded.reduce((a, b) => a + b, 0)) * 10) / 10;
  rounded[rounded.length - 1] = Math.round((rounded[rounded.length - 1] + diff) * 10) / 10;
  return rounded;
}
function tableHtml(part, widths) {
  const nc4 = part.headers.length;
  const useW = widths && widths.length === nc4 ? widths : autoWidths(part);
  const colgroup = `<colgroup>${useW.map((w) => `<col style="width:${w}%"></col>`).join("")}</colgroup>`;
  const kind = part.headers.map((h, i) => {
    const vals = part.rows.map((r) => String(r[i] == null ? "" : r[i]));
    if (vals.length && vals.every((v) => v === "" || v === "\u2014" || NUM.test(v.trim()))) return "n";
    const mx = Math.max(0, ...vals.map((v) => v.length));
    if (mx <= 30) return "nw";
    return "w";
  });
  const fmt = (c, k) => {
    const v = cell(c);
    return /\d/.test(v) && k !== "w" ? `<bdi>${v}</bdi>` : v;
  };
  const head = `<tr>${part.headers.map((h, i) => `<th${kind[i] === "n" ? ' class="n"' : ""}>${esc(tExact(h))}</th>`).join("")}</tr>`;
  const body = part.rows.length ? part.rows.map((rw) => `<tr>${rw.map((c, i) => `<td class="${kind[i]}">${fmt(c, kind[i])}</td>`).join("")}</tr>`).join("") : `<tr><td colspan="${nc4}" style="text-align:center;color:#777">No data</td></tr>`;
  const cls = (nc4 >= 13 ? "pr-tbl pr-wide pr-xwide" : nc4 >= 9 ? "pr-tbl pr-wide" : "pr-tbl") + " pr-fixed";
  return `<table class="${cls}">${colgroup}<thead>${head}</thead><tbody>${body}</tbody></table>`;
}
function printReport({ title, sub = "", meta = [], parts = [], brand = {}, note = "", landscape = false, page = "", dir = "", widths = null, lang = "", filter = "" }) {
  const partTitle = (p) => String(p && p.name || "").replace(/\s*\(\s*\d+\s*\)\s*$/, "").trim();
  const br = brand && brand.name ? brand : { name: "PharmaTrack", logo: "" };
  const root = ensureRoot();
  const wide = page === "landscape";
  let pageCss = document.getElementById("pr-page");
  if (!pageCss) {
    pageCss = document.createElement("style");
    pageCss.id = "pr-page";
    document.head.appendChild(pageCss);
  }
  let css3 = wide ? "@media print{@page{size:A4 landscape;margin:12mm}#print-root{width:100%!important;max-width:100%!important;margin:0 auto}body.printing #print-root.pr-fit{min-height:186mm;display:flex!important;flex-direction:column}#print-root.pr-fit .pr-foot{margin-top:auto}}" : "@media print{@page{size:A4 portrait;margin:12mm}#print-root{width:100%!important;max-width:100%!important;margin:0 auto}body.printing #print-root.pr-fit{min-height:273mm;display:flex!important;flex-direction:column}#print-root.pr-fit .pr-foot{margin-top:auto}}";
  const scoped = !!(page || dir || widths);
  if (scoped) css3 += "@media print{#print-root.pr-doc{width:100%!important;max-width:100%!important}body.printing #print-root.pr-doc.pr-fit{min-height:" + (wide ? "186mm" : "271mm") + "}}";
  if (dir === "ltr") css3 += "@media print{#print-root.pr-ltr{direction:ltr}#print-root.pr-ltr .pr-head,#print-root.pr-ltr .pr-id,#print-root.pr-ltr .pr-meta{direction:ltr;text-align:left}#print-root.pr-ltr h3{border-right:0;border-left:3px solid #000;padding-right:0;padding-left:8px;text-align:left}#print-root.pr-ltr .pr-tbl th,#print-root.pr-ltr .pr-tbl td{direction:ltr;text-align:left;unicode-bidi:plaintext}}";
  if (widths) css3 += "@media print{#print-root .pr-tbl.pr-fixed th,#print-root .pr-tbl.pr-fixed td{padding:4px 5px;vertical-align:top}}";
  css3 += "@media print{#print-root .pr-tbl{page-break-inside:auto;break-inside:auto}#print-root .pr-tbl thead{display:table-header-group}#print-root .pr-tbl tfoot{display:table-footer-group}#print-root .pr-tbl tr{page-break-inside:avoid;break-inside:avoid}#print-root .pr-tbl th,#print-root .pr-tbl td{color:#000!important;background:#fff!important;border-color:#000!important}#print-root .pr-tbl th{background:#eee!important;border-bottom:1.1pt solid #000!important;font-weight:800}#print-root .pr-tbl tbody tr:nth-child(even) td{background:#f7f7f7!important}#print-root .pr-tbl .pill,#print-root .pr-tbl .badge,#print-root .pr-tbl .tag{background:#fff!important;color:#000!important;border:1px solid #000!important;box-shadow:none!important}#print-root .pr-tbl .num,#print-root .pr-tbl .zero{color:#000!important}#print-root .pr-tbl.pr-fixed{table-layout:auto!important;font-size:9pt}#print-root .pr-tbl.pr-fixed col{width:auto!important}#print-root .pr-tbl.pr-fixed th,#print-root .pr-tbl.pr-fixed td{padding:4px 5px;vertical-align:top}#print-root .pr-tbl.pr-xwide{font-size:6.8pt}#print-root .pr-tbl.pr-xwide th,#print-root .pr-tbl.pr-xwide td{padding:2.5px 3px;font-size:6.6pt}#print-root .pr-tbl.pr-xwide th{font-size:6.2pt}#print-root .pr-tbl td.n,#print-root .pr-tbl td.nw{white-space:nowrap!important;overflow-wrap:normal!important;word-break:keep-all!important;hyphens:none!important}#print-root .pr-tbl td.w{white-space:normal!important;overflow-wrap:break-word!important;word-break:normal!important}#print-root .pr-tbl th{white-space:normal!important;overflow-wrap:normal!important;word-break:keep-all!important}#print-root .pr-tbl.pr-wide{font-size:7.6pt}#print-root .pr-tbl.pr-wide th,#print-root .pr-tbl.pr-wide td{padding:3px 4px;font-size:7.4pt}#print-root .pr-tbl.pr-wide th{font-size:7pt;overflow-wrap:normal;word-break:keep-all;hyphens:none}#print-root .pr-tbl.pr-wide td{overflow-wrap:break-word;word-break:normal;hyphens:none}#print-root .pr-tbl.pr-fixed th{overflow-wrap:normal;word-break:keep-all;hyphens:none}#print-root .pr-head,#print-root .pr-foot{border-color:#000!important;color:#000!important}#print-root h2,#print-root h3,#print-root h4{color:#000!important}#print-root .pr-logo{filter:grayscale(1) contrast(1.15)}}";
  pageCss.textContent = css3;
  const issued = fmtDateTime(/* @__PURE__ */ new Date());
  root.classList.toggle("pr-ltr", dir === "ltr");
  root.classList.toggle("pr-doc", !!(page || dir || widths));
  root.innerHTML = `
    <div class="pr-head" style="display:flex;align-items:center;gap:12px;border-bottom:2px solid #000;padding:0 0 8px;margin:0 0 14px">
      ${br.logo ? `<img class="pr-logo" src="${esc(br.logo)}" alt="Sernova" style="width:120px;max-width:120px;height:auto;display:block;flex:0 0 auto;align-self:center">` : `<img class="pr-logo" src="${LOGO_BW_URL}" alt="Sernova" style="width:120px;max-width:120px;height:auto;display:block;flex:0 0 auto;align-self:center">`}
      <div class="pr-id" style="flex:1 1 auto;min-width:0"><h2 style="margin:0;font-size:15pt;font-weight:800;color:#000;line-height:1.15">${esc(br.name)}</h2><h4 style="margin:2px 0 0;font-size:11.5pt;font-weight:700;color:#000;line-height:1.2">${esc(tExact(title))}</h4></div>
      ${sub || meta.length ? `<div class="pr-meta" style="flex:0 1 auto;max-width:40%;text-align:right;font-size:9pt;color:#333;line-height:1.35">${sub ? `<div class="pr-sub">${esc(bidi(sub))}</div>` : ""}${meta.length ? `<div class="pr-sub">${esc(bidi(meta.join(" · ")))}</div>` : ""}</div>` : ""}
    </div>
    ${filter ? `<div class="pr-filter">${esc(t("Filter"))}: ${esc(bidi(filter))}</div>` : ""}
    ${parts.map((p) => p.html ? `<h3>${esc(t(partTitle(p)))}</h3>${p.html}` : `<h3>${esc(t(partTitle(p)))} (${p.rows.length})</h3>${tableHtml(p, widths)}`).join("")}
    ${note ? `<div class="pr-note">${esc(t(note))}</div>` : ""}
    <div class="pr-foot">${esc(br.name)} \u2014 ${esc(lang === "en" ? "Rep tracking" : t("Rep visit tracking system"))} · ${esc(issued)}</div>`;
  root.classList.remove("pr-fit");
  root.style.width = page || dir || widths ? wide ? "272mm" : "185mm" : wide ? "274mm" : "187mm";
  if (root.scrollHeight <= (wide ? 700 : 1e3)) root.classList.add("pr-fit");
  document.body.classList.add("printing");
  window.onafterprint = endPrint;
  clearTimeout(safety);
  safety = setTimeout(endPrint, 4e3);
  let printStarted = false;
  const markPrint = () => {
    printStarted = true;
  };
  try {
    window.addEventListener("beforeprint", markPrint, { once: true });
  } catch (e) {
  }
  const fallbackPrint = () => {
    const b = bridge();
    if (b) {
      for (const m of ["printPage", "print", "printHtml"]) {
        if (typeof b[m] !== "function") continue;
        try {
          b[m](root.outerHTML);
          return;
        } catch (e) {
        }
      }
    }
    try {
      window.print();
    } catch (e) {
    }
    setTimeout(() => {
      try {
        window.removeEventListener("beforeprint", markPrint);
      } catch (e) {
      }
      if (!printStarted) exportHelp("print");
    }, 1600);
  };
  setTimeout(() => {
    if (nativeReady() && !nativePrintOff) {
      nativePrintHtml(root.outerHTML).then(() => {
        printStarted = true;
      }).catch((e) => {
        if (e && e.unsupported) nativePrintOff = true;
        fallbackPrint();
      });
      return;
    }
    fallbackPrint();
  }, 80);
}
function kvPart(name, pairs) {
  return { name, headers: ["Item", "Value"], rows: pairs.filter((p) => p && p[1] !== void 0) };
}
function csvDownload(filename, headers, rows2) {
  const q2 = (v) => {
    const s = String(v == null ? "" : v);
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const csv = "\uFEFF" + [headers, ...rows2].map((r) => r.map(q2).join(",")).join("\r\n");
  return saveBlob(new Blob([csv], { type: "text/csv;charset=utf-8" }), filename.replace(/\.xlsx$/i, "") + ".csv");
}
var bridge = () => {
  try {
    return window.AndroidNative || window.SernovaTransport || null;
  } catch (e) {
    return null;
  }
};
var isWebView = () => {
  try {
    if (bridge()) return true;
    const ua = String(navigator.userAgent || "");
    return /;\s*wv\)/i.test(ua) || /Android/i.test(ua) && /Version\/[\d.]+.*Chrome\//i.test(ua);
  } catch (e) {
    return false;
  }
};
var toB64 = (blob) => new Promise((res, rej) => {
  const r = new FileReader();
  r.onload = () => {
    const s = String(r.result || "");
    res(s.slice(s.indexOf(",") + 1));
  };
  r.onerror = () => rej(r.error || new Error("read failed"));
  r.readAsDataURL(blob);
});
var kitToastTimer = null;
function kitNote(text, ms2 = 5200) {
  let box = document.getElementById("pr-kit-note");
  if (!box) {
    box = document.createElement("div");
    box.id = "pr-kit-note";
    box.setAttribute("dir", "auto");
    box.style.cssText = "position:fixed;left:50%;transform:translateX(-50%);bottom:18px;z-index:2147483000;background:#0F1B33;color:#fff;padding:10px 14px;border-radius:12px;font-size:13px;line-height:1.5;max-width:92vw;box-shadow:0 8px 24px rgba(0,0,0,.28);text-align:center";
    document.body.appendChild(box);
  }
  box.textContent = text;
  box.style.display = "block";
  clearTimeout(kitToastTimer);
  kitToastTimer = setTimeout(() => {
    box.style.display = "none";
  }, ms2);
}
var APP_URL = () => {
  try {
    return String(location.href).split("#")[0];
  } catch (e) {
    return "";
  }
};
function chromeIntent(url) {
  const u = String(url || APP_URL());
  const clean3 = u.replace(/^https?:\/\//, "");
  return `intent://${clean3}#Intent;scheme=https;package=com.android.chrome;end`;
}
function exportHelp(kind = "print") {
  const isPrint = kind === "print";
  let box = document.getElementById("pr-help");
  if (box) box.remove();
  box = document.createElement("div");
  box.id = "pr-help";
  box.setAttribute("dir", "auto");
  box.style.cssText = "position:fixed;inset:0;z-index:2147483001;background:rgba(8,14,26,.72);display:flex;align-items:flex-end;justify-content:center;padding:14px";
  const url = APP_URL();
  box.innerHTML = `<div style="background:#fff;color:#0F1B33;border-radius:16px;padding:16px;max-width:520px;width:100%;box-shadow:0 12px 40px rgba(0,0,0,.35);font:14px/1.6 system-ui,'Cairo',sans-serif">
    <h3 style="margin:0 0 6px;font-size:16px">${isPrint ? "Print / Save as PDF" : "Save the Excel file"}</h3>
    <p style="margin:0 0 10px;color:#41506b">${isPrint ? "This app window cannot open the phone's print dialog. Open the same page in Chrome and the Print button gives you Print or Save as PDF." : "This app window cannot save files. Open the same page in Chrome and the Excel button downloads the file."}</p>
    <p style="margin:0 0 12px;color:#41506b;font-size:12px;word-break:break-all">${url}</p>
    <div style="display:flex;gap:8px;flex-wrap:wrap">
      <button id="prh-open" style="flex:1 1 140px;padding:11px 14px;border:0;border-radius:10px;background:#0F1B33;color:#fff;font-weight:700">Open in Chrome</button>
      <button id="prh-copy" style="flex:1 1 120px;padding:11px 14px;border:1px solid #cfd6e4;border-radius:10px;background:#fff;color:#0F1B33;font-weight:700">Copy the link</button>
      <button id="prh-x" style="flex:1 1 90px;padding:11px 14px;border:1px solid #cfd6e4;border-radius:10px;background:#fff;color:#0F1B33;font-weight:700">Close</button>
    </div></div>`;
  document.body.appendChild(box);
  const close = () => box.remove();
  box.querySelector("#prh-x").onclick = close;
  box.onclick = (e) => {
    if (e.target === box) close();
  };
  box.querySelector("#prh-open").onclick = () => {
    try {
      window.open(url, "_blank");
    } catch (e) {
    }
    if (!nativeReady()) {
      try {
        location.href = chromeIntent(url);
      } catch (e) {
      }
    }
    close();
  };
  box.querySelector("#prh-copy").onclick = async () => {
    const b = box.querySelector("#prh-copy");
    try {
      await navigator.clipboard.writeText(url);
      b.textContent = "Copied";
    } catch (e) {
      b.textContent = url.slice(0, 40) + "\u2026";
    }
  };
}
var nativeFileOff = false;
var nativePrintOff = false;
async function saveBlob(blob, filename) {
  if (nativeReady() && !nativeFileOff) {
    const type = blob.type || "application/octet-stream";
    const b64 = await toB64(blob).catch(() => "");
    if (b64) {
      try {
        await nativeSaveFile(filename, type, b64);
        kitNote(`Saved: ${filename}`);
        return "native";
      } catch (e) {
        if (e && e.unsupported) {
          nativeFileOff = true;
        }
      }
      if (!nativeFileOff) {
        try {
          await nativeShareFile(filename, type, b64);
          return "native-share";
        } catch (e) {
        }
      }
    }
  }
  const b = bridge();
  if (b) {
    for (const m of ["saveFile", "saveBase64", "downloadFile", "saveToDownloads"]) {
      if (typeof b[m] !== "function") continue;
      try {
        b[m](filename, await toB64(blob));
        kitNote(`Saved: ${filename}`);
        return "bridge";
      } catch (e) {
      }
    }
    for (const m of ["shareFile", "shareBase64", "openFile"]) {
      if (typeof b[m] !== "function") continue;
      try {
        b[m](filename, await toB64(blob));
        return "bridge-share";
      } catch (e) {
      }
    }
  }
  if (isWebView() && navigator.canShare) {
    try {
      const file = new File([blob], filename, { type: blob.type || "application/octet-stream" });
      if (navigator.canShare({ files: [file] })) {
        await navigator.share({ files: [file], title: filename });
        return "share";
      }
    } catch (e) {
      if (e && e.name === "AbortError") return "cancel";
    }
  }
  try {
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    a.rel = "noopener";
    a.style.display = "none";
    document.body.appendChild(a);
    a.click();
    setTimeout(() => {
      URL.revokeObjectURL(url);
      a.remove();
    }, 4e3);
    kitNote(isWebView() ? `File ready: ${filename} \u2014 if it does not appear, open the app in Chrome.` : `Downloaded: ${filename}`);
    return "download";
  } catch (e) {
    exportHelp("excel");
    return "fail";
  }
}
var loadXlsx = () => ensureXlsx();
var numish = (v) => {
  if (typeof v === "number") return Number.isFinite(v) ? v : "";
  const s = String(v == null ? "" : v).trim();
  if (s === "" || s === "\u2014") return "";
  return /^-?\d{1,12}(\.\d{1,6})?$/.test(s) ? Number(s) : v;
};
var sheetName = (name, i) => {
  const s = String(tExact(name) || `Sheet${i + 1}`).replace(/[\\/?*\[\]:]/g, " ").replace(/\s+/g, " ").trim();
  return (s || `Sheet${i + 1}`).slice(0, 31);
};
var safeFile = (name) => String(name || "report.xlsx").replace(/[\\/:*?"<>|]+/g, "-").replace(/\.xlsx$/i, "") + ".xlsx";
async function exportParts({ filename, parts, dir = "", sheet = "" }) {
  const name = safeFile(filename);
  const clean3 = (parts || []).filter(Boolean);
  if (!clean3.length) return "empty";
  const ok = await loadXlsx();
  if (!ok) {
    await csvDownload(name, clean3[0].headers.map((h) => tExact(h)), clean3[0].rows.map((r) => r.map((c) => tExact(c))));
    return "csv";
  }
  try {
    const wb = XLSX.utils.book_new();
    clean3.forEach((p, i) => {
      const aoa = [p.headers.map((h) => tExact(h)), ...p.rows.map((r) => r.map((c) => numish(tExact(c))))];
      const ws3 = XLSX.utils.aoa_to_sheet(aoa);
      ws3["!cols"] = p.headers.map((h, j) => ({
        wch: Math.min(42, Math.max(10, String(h).length + 4, ...p.rows.slice(0, 100).map((r) => String(r[j] == null ? "" : r[j]).length + 2)))
      }));
      ws3["!autofilter"] = { ref: XLSX.utils.encode_range({ s: { c: 0, r: 0 }, e: { c: Math.max(0, p.headers.length - 1), r: Math.max(0, p.rows.length) } }) };
      XLSX.utils.book_append_sheet(wb, ws3, sheet && i === 0 ? sheetName(sheet, i) : sheetName(p.name, i));
    });
    const hasArabic = clean3.some((p) => p.rows.some((r) => r.some((c) => /[\u0600-\u06FF]/.test(String(c == null ? "" : c)))));
    // 6.160: every Excel export is left to right. Arabic names keep their own shaping,
    // only the sheet direction and the column order are LTR.
    wb.Workbook = { Views: [{ RTL: false }] };
    const buf = XLSX.write(wb, { bookType: "xlsx", type: "array", compression: true });
    await saveBlob(new Blob([buf], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" }), name);
    return "xlsx";
  } catch (e) {
    await csvDownload(name, clean3[0].headers.map((h) => tExact(h)), clean3[0].rows.map((r) => r.map((c) => tExact(c))));
    return "csv";
  }
}
var IMG_DPR = 2;
function imgCtx() {
  return document.createElement("canvas").getContext("2d");
}
function imgWrap(meas, text, font, maxW) {
  meas.font = font;
  const words = String(text == null ? "" : text).replace(/\s+/g, " ").trim().split(" ").filter(Boolean);
  if (!words.length) return [""];
  const lines = [];
  let cur2 = "";
  for (const w of words) {
    const next = cur2 ? cur2 + " " + w : w;
    if (!cur2 || meas.measureText(next).width <= maxW) cur2 = next;
    else {
      lines.push(cur2);
      cur2 = w;
    }
  }
  if (cur2) lines.push(cur2);
  return lines;
}
function reportImageData({ title = "Report", sub = "", filter = "", meta = [], parts = [], brand = {}, lang = "" }) {
  const F = { brand: "800 16px Cairo, sans-serif", title: "800 19px Cairo, sans-serif", sub: "400 12px Cairo, sans-serif", sec: "800 13px Cairo, sans-serif", th: "700 11.5px Cairo, sans-serif", td: "400 11.5px Cairo, sans-serif", foot: "400 10.5px Cairo, sans-serif" };
  const LOGO = (() => {
    try {
      const i = new Image();
      i.src = LOGO_URL;
      return i;
    } catch (e) {
      return null;
    }
  })();
  const logoH = LOGO && LOGO.complete && LOGO.naturalWidth ? 46 : 0;
  const meas = imgCtx();
  const tables0 = parts.filter((p) => p && p.headers);
  const maxCols = tables0.reduce((n, p) => Math.max(n, p.headers.length), 0);
  const W = maxCols >= 8 ? 980 : maxCols >= 6 ? 860 : maxCols >= 5 ? 760 : 640;
  const PAD = 30;
  const AVAIL = W - PAD * 2;
  const LH = 16, PX = 11, PY = 8;
  const blocks = [];
  const br = brand && brand.name ? brand.name : "PharmaTrack";
  const push = (lines, font, color, gapTop = 0, gapAfter = 0) => blocks.push({ lines, font, color, gapTop, gapAfter, h: lines.length * LH + gapTop + gapAfter });
  push(imgWrap(meas, br, F.brand, AVAIL), F.brand, "#0F2440");
  push(imgWrap(meas, title, F.title, AVAIL), F.title, "#0F2440", 6, 2);
  if (sub) push(imgWrap(meas, sub, F.sub, AVAIL), F.sub, "#5A6678", 2);
  if (filter) push(imgWrap(meas, filter, F.sub, AVAIL), F.sub, "#5A6678", 1);
  const metaLine = (meta || []).filter(Boolean).join("  ·  ");
  if (metaLine) push(imgWrap(meas, metaLine, F.sub, AVAIL), F.sub, "#5A6678", 1);
  blocks.push({ rule: true, h: 16, gapTop: 8 });
  const tables = [];
  for (const part of tables0) {
    const headers = part.headers.map((h) => String(h == null ? "" : h));
    const rows2 = (part.rows || []).map((r) => r.map((c) => String(c == null ? "" : c)));
    const nc4 = headers.length;
    meas.font = F.td;
    const natural = headers.map((h, i) => {
      let w = meas.measureText(h).width;
      for (const r of rows2) w = Math.max(w, meas.measureText(String(r[i] == null ? "" : r[i])).width);
      return Math.max(w + PX * 2, 62);
    });
    const sum = natural.reduce((a, b) => a + b, 0);
    const cols2 = sum > AVAIL ? natural.map((w) => w * AVAIL / sum) : natural;
    const scale = AVAIL / cols2.reduce((a, b) => a + b, 0);
    const widths = cols2.map((w) => w * scale);
    const laid = rows2.map((r) => {
      const cells = widths.map((w, i) => imgWrap(meas, r[i], F.td, w - PX * 2));
      return { cells, h: Math.max(...cells.map((c) => c.length)) * LH + PY * 2 };
    });
    const headCells = headers.map((h, i) => imgWrap(meas, h, F.th, widths[i] - PX * 2));
    const headH = Math.max(...headCells.map((c) => c.length)) * LH + PY * 2;
    tables.push({ name: part.name || "", headCells, widths, headH, laid });
  }
  let y = PAD + (logoH ? logoH + 12 : 0);
  for (const b of blocks) y += b.h;
  for (const t3 of tables) y += 22 + t3.headH + t3.laid.reduce((a, r) => a + r.h, 0) + 14;
  const H = Math.max(260, y + 44);
  const cv = document.createElement("canvas");
  cv.width = W * IMG_DPR;
  cv.height = Math.ceil(H) * IMG_DPR;
  const ctx = cv.getContext("2d");
  ctx.scale(IMG_DPR, IMG_DPR);
  ctx.fillStyle = "#FFFFFF";
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = "#0F2440";
  ctx.fillRect(0, 0, W, 6);
  let cy = PAD;
  if (logoH) {
    const lw = Math.min(260, LOGO.naturalWidth * (logoH / LOGO.naturalHeight));
    ctx.drawImage(LOGO, PAD, cy, lw, logoH);
    cy += logoH + 12;
  }
  const drawLines = (lines, font, color, x3, yTop) => {
    ctx.font = font;
    ctx.fillStyle = color;
    lines.forEach((l, i) => ctx.fillText(l, x3, yTop + i * LH + 12));
  };
  for (const b of blocks) {
    if (b.rule) {
      cy += b.h;
      ctx.fillStyle = "#C9A24B";
      ctx.fillRect(PAD, cy - 8, AVAIL, 2);
      continue;
    }
    cy += b.gapTop;
    drawLines(b.lines, b.font, b.color, PAD, cy);
    cy += b.lines.length * LH + b.gapAfter;
  }
  const issued = fmtDateTime(/* @__PURE__ */ new Date());
  for (const t3 of tables) {
    cy += 22;
    ctx.font = F.sec;
    ctx.fillStyle = "#0F2440";
    ctx.fillText(t3.name, PAD, cy + 12);
    ctx.fillStyle = "#C9A24B";
    ctx.fillRect(PAD, cy + 17, 34, 2);
    cy += 26;
    ctx.fillStyle = "#0F2440";
    ctx.fillRect(PAD, cy, AVAIL, t3.headH);
    let x3 = PAD;
    t3.headCells.forEach((cellLines, i) => {
      drawLines(cellLines, F.th, "#FFFFFF", x3 + PX, cy + PY);
      x3 += t3.widths[i];
      if (i < t3.widths.length - 1) {
        ctx.fillStyle = "rgba(255,255,255,.22)";
        ctx.fillRect(x3, cy + 5, 1, t3.headH - 10);
      }
    });
    cy += t3.headH;
    t3.laid.forEach((row2, ri) => {
      if (ri % 2 === 1) {
        ctx.fillStyle = "#F4F6FA";
        ctx.fillRect(PAD, cy, AVAIL, row2.h);
      }
      x3 = PAD;
      row2.cells.forEach((cellLines, i) => {
        drawLines(cellLines, F.td, "#1C2433", x3 + PX, cy + PY);
        x3 += t3.widths[i];
        if (i < t3.widths.length - 1) {
          ctx.fillStyle = "#E1E6EF";
          ctx.fillRect(x3, cy + 4, 1, row2.h - 8);
        }
      });
      ctx.strokeStyle = "#E3E8F0";
      ctx.beginPath();
      ctx.moveTo(PAD, cy + row2.h);
      ctx.lineTo(PAD + AVAIL, cy + row2.h);
      ctx.stroke();
      cy += row2.h;
    });
    cy += 14;
  }
  cy += 16;
  ctx.strokeStyle = "#C9A24B";
  ctx.beginPath();
  ctx.moveTo(PAD, cy);
  ctx.lineTo(PAD + AVAIL, cy);
  ctx.stroke();
  ctx.font = F.foot;
  ctx.fillStyle = "#6B7686";
  ctx.fillText(`${br} · ${issued}`, PAD, cy + 16);
  return cv.toDataURL("image/png");
}
function showReportImage(url, filename = "report.png") {
  let ov = document.getElementById("img-modal");
  if (ov) ov.remove();
  ov = document.createElement("div");
  ov.id = "img-modal";
  ov.setAttribute("role", "dialog");
  ov.setAttribute("aria-modal", "true");
  ov.style.cssText = "position:fixed;inset:0;z-index:9999;background:rgba(8,16,28,.975);display:flex;flex-direction:column;align-items:center;justify-content:flex-start;gap:10px;padding:16px;overflow:auto";
  const btn = "border:0;border-radius:11px;padding:11px 18px;font-weight:800;font-size:.9rem;font-family:inherit";
  ov.innerHTML = `<div style="width:100%;max-width:640px;background:#fff;border-radius:14px;overflow:hidden;box-shadow:0 18px 50px rgba(0,0,0,.45)"><img id="img-out" src="${url}" alt="Report image" style="display:block;width:100%;height:auto"></div>
    <p style="color:#fff;font-size:.85rem;margin:2px 0 0;text-align:center">Press and hold the image to save it</p>
    <div style="display:flex;gap:10px;flex-wrap:wrap;justify-content:center"><a id="img-dl" download="${esc(filename)}" href="${url}" style="${btn};background:#C9A24B;color:#0F2440;text-decoration:none">Download</a><button type="button" id="img-x" style="${btn};background:rgba(255,255,255,.14);color:#fff">Close</button></div>
    <span id="img-status" style="color:#fff;font-size:.8rem;opacity:.85;min-height:1.1em;text-align:center"></span>`;
  document.body.appendChild(ov);
  const close = () => {
    try {
      ov.remove();
    } catch (e) {
    }
  };
  ov.querySelector("#img-x").onclick = close;
  const dl = ov.querySelector("#img-dl"), st4 = ov.querySelector("#img-status");
  if (dl) dl.addEventListener("click", async (ev) => {
    if (!nativeReady()) return;
    ev.preventDefault();
    const b64 = String(url).indexOf("data:") === 0 ? String(url).split(",")[1] || "" : "";
    if (!b64) {
      if (st4) st4.textContent = "Nothing to save.";
      return;
    }
    if (st4) st4.textContent = "Saving\u2026";
    try {
      await nativeSaveFile(filename, "image/png", b64);
      if (st4) st4.textContent = "Saved to Downloads: " + filename;
    } catch (e) {
      if (st4) st4.textContent = "Could not save from here \u2014 press and hold the image and choose Save image.";
    }
  });
  ov.addEventListener("click", (e) => {
    if (e.target === ov) close();
  });
  return ov;
}
function openReportImage(opts = {}) {
  try {
    const url = reportImageData(opts);
    showReportImage(url, String(opts.filename || "report.png"));
    return url;
  } catch (e) {
    try {
      alert("The image could not be made: " + (e && e.message ? e.message : e));
    } catch (e2) {
    }
    return "";
  }
}

// dash-ui.js
var $ = (s, r = document) => r.querySelector(s);
var $$ = (s, r = document) => [...r.querySelectorAll(s)];
function toast2(msg, type = "inf", ms2) {
  toast(msg, type, ms2);
}
function modal(title, body, { size = "", footer = "", onMount } = {}) {
  const wrap = document.createElement("div");
  wrap.className = "modal fade";
  wrap.tabIndex = -1;
  wrap.innerHTML = `<div class="modal-dialog modal-dialog-centered modal-dialog-scrollable ${size}"><div class="modal-content">
    <button type="button" class="m-x" data-bs-dismiss="modal" aria-label="Close" title="Close"><i class="bi bi-x-lg"></i></button>
    <div class="modal-header"><h5 class="modal-title">${title}</h5></div>
    <div class="modal-body">${body}</div>${footer ? `<div class="modal-footer border-0">${footer}</div>` : ""}</div></div>`;
  $("#modal-root").appendChild(wrap);
  const m = new bootstrap.Modal(wrap);
  wrap.addEventListener("hidden.bs.modal", () => {
    m.dispose();
    wrap.remove();
  });
  const api = { el: wrap, close: () => m.hide() };
  translateTree(wrap);
  onMount && onMount(wrap, api);
  m.show();
  return api;
}
function askReason(title, hint = "") {
  return new Promise((res) => {
    let done = false;
    const body = `${hint ? `<div class="small text-secondary mb-2">${hint}</div>` : ""}
      <label class="form-label small" for="rsn-txt">Reason (optional) \u2014 the employee will see it</label>
      <textarea class="form-control" id="rsn-txt" rows="3" maxlength="300" placeholder="Why is it rejected?"></textarea>`;
    const api = modal(esc(title), body, {
      footer: `<button class="btn btn-soft px-3" id="rsn-skip">Reject without a reason</button><button class="btn btn-gold px-3" id="rsn-ok"><i class="bi bi-x-circle ms-1"></i> Reject</button>`,
      onMount: (w, m) => {
        const txt = $("#rsn-txt", w);
        const end = (v) => {
          if (done) return;
          done = true;
          m.close();
          res(v);
        };
        w.addEventListener("hidden.bs.modal", () => {
          if (!done) {
            done = true;
            res(null);
          }
        });
        $("#rsn-skip", w).onclick = () => end("");
        $("#rsn-ok", w).onclick = () => end(String(txt && txt.value || "").trim());
        setTimeout(() => {
          try {
            txt.focus();
          } catch (e) {
          }
        }, 120);
      }
    });
    api;
  });
}
function blockedMsg(title, msg) {
  return modal(title, `<div class="alert alert-warning py-2 mb-0">${msg}</div>`, { footer: `<button class="btn btn-soft px-3" data-bs-dismiss="modal">Close</button>` });
}
function confirmBox(msg, okText = "Confirm", danger = false) {
  return new Promise((res) => {
    const bg = document.createElement("div");
    bg.className = "cf-bg";
    bg.innerHTML = `<div class="cf-card" role="dialog" aria-modal="true" aria-labelledby="cf-t">
      <div class="cf-ic ${danger ? "cf-bad" : "cf-ok"}"><i class="bi ${danger ? "bi-exclamation-triangle-fill" : "bi-question-lg"}"></i></div>
      <h5 class="cf-t" id="cf-t">Confirm</h5>
      <p class="cf-m">${msg}</p>
      <div class="cf-b"><button type="button" class="cf-y ${danger ? "cf-danger" : ""}">${okText}</button><button type="button" class="cf-n">Cancel</button></div>
    </div>`;
    document.body.appendChild(bg);
    translateTree(bg);
    let fin = false;
    const end = (v) => {
      if (fin) return;
      fin = true;
      bg.classList.remove("in");
      setTimeout(() => {
        bg.remove();
        res(v);
      }, 170);
    };
    bg.querySelector(".cf-y").onclick = () => end(true);
    bg.querySelector(".cf-n").onclick = () => end(false);
    bg.onclick = (e) => {
      if (e.target === bg) end(false);
    };
    const key = (e) => {
      if (e.key === "Escape") {
        document.removeEventListener("keydown", key);
        end(false);
      }
    };
    document.addEventListener("keydown", key);
    requestAnimationFrame(() => bg.classList.add("in"));
    setTimeout(() => {
      try {
        bg.querySelector(".cf-y").focus();
      } catch (e) {
      }
    }, 80);
  });
}
var skeleton = (n = 4) => `<div class="row g-3">${Array.from({ length: n }, () => '<div class="col-6 col-lg-3"><div class="skel"></div></div>').join("")}</div>`;
var empty = (icon, t3) => `<div class="empty"><i class="bi ${icon}"></i>${t3}</div>`;
function partFromTable(host, name = "Report") {
  const tbl = host.querySelector("table");
  if (!tbl) return null;
  const heads = [...tbl.querySelectorAll("thead tr:last-child th, thead tr:last-child td")];
  const trs = [...tbl.querySelectorAll("tbody tr")].filter((tr) => tr.style.display !== "none" && !tr.querySelector(".empty"));
  if (!heads.length || !trs.length) return null;
  const grid = trs.map((tr) => heads.map((_, i) => {
    const cell2 = tr.children[i];
    if (!cell2) return "";
    const clone = cell2.cloneNode(true);
    clone.querySelectorAll("button,input,select,textarea,.bulk-td,.no-print,i.bi,svg").forEach((n) => n.remove());
    return (clone.textContent || "").replace(/\s+/g, " ").trim();
  }));
  const keep = heads.map((th) => {
    const h = (th.textContent || "").replace(/\s+/g, " ").trim();
    return !!h;
  });
  const headers = heads.map((th, i) => keep[i] ? (th.textContent || "").replace(/\s+/g, " ").trim() : "").filter((_, i) => keep[i]);
  const rows2 = grid.map((r) => r.filter((_, i) => keep[i]));
  return headers.length ? { name, headers, rows: rows2 } : null;
}
function partFromCards(host, name = "Report") {
  const cards = [...host.querySelectorAll(".ov2-card, .kpi-card, .stat-card")];
  if (!cards.length) return null;
  const rows2 = cards.map((c) => {
    const label = (c.querySelector(".l, .kpi-l, .stat-l") || {}).textContent || "";
    const value = (c.querySelector(".v, .kpi-v, .stat-v") || {}).textContent || "";
    return [label.replace(/\s+/g, " ").trim(), value.replace(/\s+/g, " ").trim()];
  }).filter((r) => r[0] || r[1]);
  return rows2.length ? { name, headers: ["Item", "Value"], rows: rows2 } : null;
}
function screenPart(host, name = "Report") {
  return partFromTable(host, name) || partFromCards(host, name);
}

// 6.159: every list gets the same search box at the bottom too, wired to the one on top.
function autoBottomSearch(host) {
  if (!host) return;
  if (host.querySelector("[data-bsearch]")) return;
  const top = host.querySelector("[data-lvsearch], .dt-q, .ff-q, input[type=search]");
  if (!top) return;
  const card = host.querySelector(".lvcard, .card-x, .card");
  const table = host.querySelector("table");
  const anchor = card || (table && table.closest(".table-responsive")) || (table && table.parentElement);
  if (!anchor) return;
  const wrap = document.createElement("div");
  wrap.className = "dt-search no-print";
  wrap.setAttribute("data-bsearch", "1");
  wrap.style.marginTop = "10px";
  wrap.innerHTML = '<input class="form-control lvsearch" type="search" autocomplete="off" aria-label="Search the list">';
  const input = wrap.querySelector("input");
  input.placeholder = top.placeholder || "Search the list";
  const mirror = () => {
    input.value = top.value;
  };
  input.addEventListener("input", () => {
    top.value = input.value;
    top.dispatchEvent(new Event("input", { bubbles: true }));
  });
  top.addEventListener("input", mirror);
  anchor.appendChild(wrap);
  mirror();
}
function autoReport(host, key) {
  if (!host) return;
  if (host.querySelector("[data-rep-auto]")) return;
  if (host.querySelector('[id$="-print"],[id$="-xls"],[id$="-img"],[id$="-exp"],[id$="-export"],[data-track-print]')) return;
  const bar = host.querySelector(".ph-act") || host.querySelector(".lvicons");
  if (!bar) return;
  const title = ADMIN_LABELS[key] || "";
  if (!title) return;
  const stamp = () => (/* @__PURE__ */ new Date()).toISOString().slice(0, 10);
  bar.insertAdjacentHTML("beforeend", `<span data-rep-auto style="display:contents">${reportButtons("ar")}</span>`);
  const part = () => screenPart(host, title);
  const im = host.querySelector("#ar-img"), xl = host.querySelector("#ar-xls"), pr = host.querySelector("#ar-print");
  const nothing = () => toast2("Nothing to export on this screen yet.", "inf");
  if (im) im.onclick = () => {
    const p = part();
    if (!p) return nothing();
    openReportImage({ title, parts: [p], brand: state.branding, filename: `${key}-${stamp()}.png` });
  };
  if (xl) xl.onclick = async () => {
    const p = part();
    if (!p) return nothing();
    const written = await exportParts({ filename: `${key}-${stamp()}.xlsx`, parts: [p] });
    if (written === "csv") toast2("Excel library did not load, so the file was saved as CSV.", "inf");
  };
  if (pr) pr.onclick = () => {
    const p = part();
    if (!p) return nothing();
    printReport({ title, parts: [p], brand: state.branding, filter: (host.querySelector(".ov2-scope") || {}).textContent || "" });
  };
}
function partFromCols(cols2, rows2, name = "Report") {
  const keep = (cols2 || []).filter((c) => c && String(c.t == null ? "" : c.t).trim());
  if (!keep.length || !rows2 || !rows2.length) return null;
  const headers = keep.map((c) => String(c.t).replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim());
  const body = rows2.map((r) => keep.map((c) => {
    try {
      if (typeof c.val === "function") {
        const v = c.val(r);
        return v == null ? "" : String(v);
      }
      if (typeof c.render === "function") {
        const d = document.createElement("div");
        d.innerHTML = String(c.render(r) == null ? "" : c.render(r));
        return (d.textContent || "").replace(/\s+/g, " ").trim();
      }
    } catch (e) {
      return "";
    }
    return "";
  }));
  return { name, headers, rows: body };
}
function reportButtons(id) {
  const I = {
    img: '<svg viewBox="0 0 24 24" width="17" height="17" fill="currentColor" aria-hidden="true"><path d="M21 19V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2zM8.6 13.4l2.4 2.9 3.4-4.4L19 18H5l3.6-4.6z"/></svg>',
    xls: '<svg viewBox="0 0 24 24" width="17" height="17" fill="currentColor" style="color:#1D6F42" aria-hidden="true"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8l-6-6zm-1 7V3.5L18.5 9H13zM9 12.4h1.7l1 1.9 1-1.9H14l-1.8 2.9 1.9 3h-1.8l-1.1-2-1.1 2H8.4l1.9-3-1.3-2.9z"/></svg>',
    print: '<svg viewBox="0 0 24 24" width="17" height="17" fill="currentColor" aria-hidden="true"><path d="M19 8H5a3 3 0 0 0-3 3v5h4v4h12v-4h4v-5a3 3 0 0 0-3-3zm-3 10H8v-4h8v4zm3-6a1 1 0 1 1 0-2 1 1 0 0 1 0 2zM17 3H7v4h10V3z"/></svg>'
  };
  return `<button class="btn btn-soft no-print" id="${id}-img" title="Report image" aria-label="Report image" style="padding-inline:10px">${I.img}</button>
    <button class="btn btn-soft no-print" id="${id}-xls" title="Export to Excel" aria-label="Export to Excel" style="padding-inline:10px">${I.xls}</button>
    <button class="btn btn-soft no-print" id="${id}-print" title="Print / PDF" aria-label="Print / PDF" style="padding-inline:10px">${I.print}</button>`;
}
function wireReport(host, id, { title, sub = "", meta = [], name = "Report", filename = "", dir = "rtl", landscape = false, getPart = null } = {}) {
  const build2 = () => {
    if (getPart) {
      const p3 = getPart();
      return (Array.isArray(p3) ? p3 : [p3]).filter(Boolean);
    }
    const p = partFromTable(host, name);
    return p ? [p] : [];
  };
  const x3 = $("#" + id + "-xls", host), pr = $("#" + id + "-print", host), im = $("#" + id + "-img", host);
  if (im) im.onclick = () => {
    const parts = build2();
    if (!parts.length) return toast2("Nothing to export on this screen yet.", "inf");
    openReportImage({
      title,
      sub: typeof sub === "function" ? sub() : sub,
      meta: typeof meta === "function" ? meta() : meta,
      parts,
      brand: state.branding,
      filename: (filename || `${id}-${(/* @__PURE__ */ new Date()).toISOString().slice(0, 10)}.xlsx`).replace(/\.xlsx$/i, ".png")
    });
  };
  if (x3) x3.onclick = async () => {
    const parts = build2();
    if (!parts.length) return toast2("Nothing to export on this screen yet.", "inf");
    try {
      await exportParts({ filename: filename || `${id}-${(/* @__PURE__ */ new Date()).toISOString().slice(0, 10)}.xlsx`, parts, dir });
    } catch (e) {
      toast2("Could not export. Try again.", "err");
    }
  };
  if (pr) pr.onclick = () => {
    const parts = build2();
    if (!parts.length) return toast2("Nothing to print on this screen yet.", "inf");
    printReport({ title, sub: typeof sub === "function" ? sub() : sub, meta: typeof meta === "function" ? meta() : meta, parts, brand: state.branding, landscape });
  };
}
function locBadge(v) {
  const s = LOC_STATUS[v.locationStatus] || LOC_STATUS.matched;
  const chip3 = s.label ? `<span class="badge-soft b-${s.cls}">${s.label}</span>` : "";
  return chip3 + (v.lowAccuracy ? ` <span class="badge-soft b-gold" title="Weak GPS accuracy">${t("Low accuracy")}</span>` : "");
}
function kpi(icon, val3, label, cls = "", kind = "") {
  return `<div class="col-6 col-xl-3"><div class="kpi ${cls} ${kind ? "kpi-click" : ""}" ${kind ? `data-kpi="${kind}" title="${label}"` : ""}><div class="ic"><i class="bi ${icon}"></i></div><div><b>${val3}</b><span>${label}</span></div></div></div>`;
}
var SVG_SEARCH = '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.6-3.6"/></svg>';
function dataTable(host, cols2, rows2, { pageSize = 25, onRow, sortIdx = null, sortDir = 1, rowCls = null, bulk = null, search = true, searchPlaceholder = "Search name or code" } = {}) {
  let sIdx = sortIdx, dir = sortDir, page = 0, mode = false, q2 = "";
  const idOf = bulk && bulk.idOf ? bulk.idOf : (r) => r && r.id != null ? r.id : "";
  const sel = /* @__PURE__ */ new Set();
  const noun = bulk && bulk.noun || "items";
  const cNoun = bulk && bulk.confirmNoun || noun;
  const one = bulk && bulk.one || "1 item";
  const en2 = getLang() === "en";
  const count = (n) => n === 1 ? t(one) : en2 ? `${n} ${t(cNoun)}` : `${n} of ${cNoun}`;
  const norm8 = (s) => String(s || "").toLowerCase().replace(/[\u064B-\u0652\u0640]/g, "").replace(/[أإآٱ]/g, "\u0627").replace(/ى/g, "\u064A").replace(/ة/g, "\u0647").replace(/\s+/g, " ").trim();
  const rowText = (r) => norm8(cols2.map((c) => c.val ? String(c.val(r) == null ? "" : c.val(r)) : String(c.render(r) == null ? "" : c.render(r)).replace(/<[^>]*>/g, " ")).join(" "));
  host.innerHTML = (search ? `<div class="dt-search no-print"><i class="s-ic" aria-hidden="true">${SVG_SEARCH}</i><input type="text" class="form-control dt-q" placeholder="${esc(searchPlaceholder)}" autocomplete="off" aria-label="${esc(searchPlaceholder)}"></div>` : "") + `<div class="dt-body"></div>`;
  const body = host.querySelector(".dt-body");
  const input = host.querySelector(".dt-q");
  if (input) {
    let tmr = 0;
    input.oninput = () => {
      clearTimeout(tmr);
      tmr = setTimeout(() => {
        q2 = norm8(input.value);
        page = 0;
        draw3();
      }, 120);
    };
  }
  const bar = () => {
    if (!bulk) return "";
    if (!mode) return `<div class="dt-bulk no-print"><button class="btn btn-soft btn-sm" data-bulk="on"><i class="bi bi-check2-square ms-1"></i> ${t("Select")}</button><span class="dt-hint">${t("Tick more than one row to delete them together")}</span></div>`;
    const n = sel.size;
    return `<div class="dt-bulk no-print">
      <button class="btn btn-soft btn-sm" data-bulk="all">${t("Select all")} (${rows2.length})</button>
      <button class="btn btn-soft btn-sm" data-bulk="none">${t("Clear selection")}</button>
      <button class="btn btn-danger btn-sm" data-bulk="del" ${n ? "" : "disabled"}><i class="bi bi-trash ms-1"></i> ${t("Delete")} (${n})</button>
      <button class="btn btn-soft btn-sm" data-bulk="off">${t("Exit select mode")}</button>
      <span class="dt-hint">${n ? `${count(n)} ${t("selected")}` : t("Tick what you want to delete")}</span>
    </div>`;
  };
  const draw3 = () => {
    let L2 = rows2;
    if (q2) L2 = L2.filter((r) => rowText(r).includes(q2));
    if (sIdx !== null && cols2[sIdx].val) {
      const f4 = cols2[sIdx].val;
      L2 = [...L2].sort((a, b) => {
        const x3 = f4(a), y = f4(b);
        return (x3 > y ? 1 : x3 < y ? -1 : 0) * dir;
      });
    }
    const pages = Math.max(1, Math.ceil(L2.length / pageSize));
    page = Math.min(page, pages - 1);
    const slice = L2.slice(page * pageSize, (page + 1) * pageSize);
    const allOn = rows2.length > 0 && rows2.every((r) => sel.has(String(idOf(r))));
    const ck = mode ? `<th class="dt-ck"><input type="checkbox" id="dt-all" ${allOn ? "checked" : ""} title="Select all"></th>` : "";
    const tally = q2 ? `${L2.length} of ${rows2.length} records` : `${rows2.length} records`;
    body.innerHTML = bar() + (L2.length ? `<div class="tbl-wrap"><table class="dt"><thead><tr>${ck}${cols2.map((c, i) => `<th data-i="${i}" class="${c.cls || ""}">${c.t}${sIdx === i ? dir > 0 ? " \u25B2" : " \u25BC" : ""}</th>`).join("")}</tr></thead>
      <tbody>${slice.map((r, ri) => {
      const id = String(idOf(r));
      const on = sel.has(id);
      return `<tr data-r="${page * pageSize + ri}" class="${[rowCls ? rowCls(r) : "", on ? "dt-sel" : ""].filter(Boolean).join(" ")}" ${onRow && !mode ? 'style="cursor:pointer"' : ""}>${mode ? `<td class="dt-ck"><input type="checkbox" class="form-check-input" data-sel="${esc(id)}" ${on ? "checked" : ""}></td>` : ""}${cols2.map((c) => `<td class="${c.cls || ""}">${c.render(r)}</td>`).join("")}</tr>`;
    }).join("")}</tbody></table></div>
      <div class="d-flex justify-content-between align-items-center mt-2"><small class="text-secondary">${tally}</small>
      <div class="btn-group btn-group-sm"><button class="btn btn-soft" data-pg="-1" ${page === 0 ? "disabled" : ""}>Previous</button><span class="btn btn-soft disabled">${page + 1} / ${pages}</span><button class="btn btn-soft" data-pg="1" ${page >= pages - 1 ? "disabled" : ""}>Next</button></div></div>` : empty("bi-search", q2 ? "No match for this search" : "No data"));
    body.querySelectorAll("th[data-i]").forEach((th) => th.onclick = () => {
      const i = +th.dataset.i;
      if (!cols2[i].val) return;
      dir = sIdx === i ? -dir : cols2[i].descFirst ? -1 : 1;
      sIdx = i;
      draw3();
    });
    body.querySelectorAll("[data-pg]").forEach((b) => b.onclick = () => {
      page += +b.dataset.pg;
      draw3();
    });
    if (bulk) {
      const b = (k) => body.querySelector(`[data-bulk="${k}"]`);
      const on = b("on"), all = b("all"), none = b("none"), del = b("del"), off = b("off");
      if (on) on.onclick = () => {
        mode = true;
        sel.clear();
        draw3();
      };
      if (off) off.onclick = () => {
        mode = false;
        sel.clear();
        draw3();
      };
      if (none) none.onclick = () => {
        sel.clear();
        draw3();
      };
      if (all) all.onclick = () => {
        if (sel.size === rows2.length) sel.clear();
        else rows2.forEach((r) => sel.add(String(idOf(r))));
        draw3();
      };
      if (del) del.onclick = async () => {
        const picked = rows2.filter((r) => sel.has(String(idOf(r))));
        if (!picked.length) return;
        const ok = await confirmBox(`${t("Delete")} ${count(picked.length)} ${t("permanently?")}${bulk.warn ? " " + t(bulk.warn) : ""}`, t("Delete"), true);
        if (!ok) return;
        del.disabled = true;
        try {
          await bulk.onDelete(picked);
          toast2(`${t("Deleted")} ${count(picked.length)}`, "ok");
          sel.clear();
          mode = false;
          if (bulk.reload) bulk.reload();
          else draw3();
        } catch (e) {
          toast2(bulk.errText ? bulk.errText(e) : t("Could not delete. Try again."), "err");
          del.disabled = false;
        }
      };
      const head = body.querySelector("#dt-all");
      if (head) head.onchange = () => {
        if (head.checked) rows2.forEach((r) => sel.add(String(idOf(r))));
        else sel.clear();
        draw3();
      };
      body.querySelectorAll("[data-sel]").forEach((c) => c.onchange = () => {
        const id = c.dataset.sel;
        if (c.checked) sel.add(id);
        else sel.delete(id);
        draw3();
      });
    }
    if (onRow) body.querySelectorAll("tbody tr").forEach((tr) => tr.onclick = (e) => {
      if (e.target.closest("button,a,input")) return;
      const r = L2[+tr.dataset.r];
      if (mode) {
        const id = String(idOf(r));
        if (sel.has(id)) sel.delete(id);
        else sel.add(id);
        draw3();
        return;
      }
      onRow(r);
    });
  };
  draw3();
}
async function exportXlsx(filename, sheets) {
  if (!await ensureXlsx()) {
    toast2("Could not load the Excel reader. The file vendor/xlsx.full.min.js is missing from the app folder.", "err", 7e3);
    return;
  }
  const wb = XLSX.utils.book_new();
  sheets.forEach((s) => {
    const ws3 = XLSX.utils.aoa_to_sheet([s.headers.map((h) => tExact(h)), ...s.rows.map((r) => r.map((c) => tExact(c)))]);
    ws3["!cols"] = s.headers.map((h, i) => ({ wch: Math.min(40, Math.max(String(h).length + 4, ...s.rows.slice(0, 50).map((r) => String(r[i] ?? "").length + 2))) }));
    XLSX.utils.book_append_sheet(wb, ws3, tExact(s.name).slice(0, 31));
  });
  wb.Workbook = { Views: [{ RTL: false }] };
  XLSX.writeFile(wb, filename);
}
var charts = /* @__PURE__ */ new Map();
function chart(id, cfg) {
  const c = document.getElementById(id);
  if (!c) return;
  if (typeof window.Chart !== "function") return;
  if (charts.get(id)) charts.get(id).destroy();
  {
    const dk = document.documentElement.dataset.theme === "dark";
    if (Chart.defaults) {
      Chart.defaults.color = dk ? "#93A2B8" : "#6B7686";
      Chart.defaults.borderColor = dk ? "#22314A" : "#E9EDF3";
    }
  }
  if (Chart.defaults && Chart.defaults.font) {
    Chart.defaults.font.family = "Cairo";
    Chart.defaults.locale = dateLoc();
  }
  {
    const T = (x3) => typeof x3 === "string" ? t(x3) : x3;
    if (cfg.data) {
      if (cfg.data.labels) cfg.data = { ...cfg.data, labels: cfg.data.labels.map(T) };
      if (cfg.data.datasets) cfg.data = { ...cfg.data, datasets: cfg.data.datasets.map((ds) => ({ ...ds, label: T(ds.label) })) };
    }
  }
  charts.set(id, new Chart(c, { ...cfg, options: { responsive: true, maintainAspectRatio: false, ...cfg.options || {} } }));
}
function destroyCharts() {
  charts.forEach((c) => c.destroy());
  charts.clear();
}
function filterBar({ reps, areas, f: f4, presets = true, extra = "" }) {
  return `<div class="card-x"><div class="filters">
    <div><label>Rep</label>${picker({ id: "f-rep", allLabel: "All reps", placeholder: "Type a rep name", value: f4.rep || "", items: reps.map((r) => ({ v: r.id, label: r.name, sub: [r.code, r.area].filter(Boolean).join(" · ") })) })}</div>
    <div><label>Area</label>${picker({ id: "f-area", allLabel: "All areas", placeholder: "Search area", value: f4.area || "", items: areas.map((a) => ({ v: a, label: a })) })}</div>
    <div><label>From date</label><input type="date" class="form-control" id="f-from" value="${f4.from}"></div>
    <div><label>To date</label><input type="date" class="form-control" id="f-to" value="${f4.to}"></div>
    ${presets ? `<div style="flex:none"><label>Quick range</label><div class="btn-group"><button class="btn btn-soft" data-p="today">Today</button><button class="btn btn-soft" data-p="week">Week</button><button class="btn btn-soft" data-p="month">Month</button></div></div>` : ""}
    ${extra}</div></div>`;
}
function bindFilters(root, f4, onChange, today2, weekStartOf2) {
  const rd = () => {
    f4.rep = $("#f-rep", root).value;
    f4.area = $("#f-area", root).value;
    f4.from = $("#f-from", root).value || f4.from;
    f4.to = $("#f-to", root).value || f4.to;
    if (f4.from > f4.to) f4.to = f4.from;
  };
  $$("select,input[type=date]", $(".filters", root)).forEach((i) => i.onchange = () => {
    rd();
    onChange();
  });
  $$("[data-pk]", $(".filters", root)).forEach((box) => bindPicker(root, box.dataset.pk, () => {
    rd();
    onChange();
  }));
  $$("[data-p]", root).forEach((b) => b.onclick = () => {
    f4.to = today2;
    f4.from = b.dataset.p === "today" ? today2 : b.dataset.p === "week" ? weekStartOf2(today2) : today2.slice(0, 8) + "01";
    rd2();
    onChange();
    function rd2() {
      f4.rep = $("#f-rep", root).value;
      f4.area = $("#f-area", root).value;
    }
  });
}
var repAvatar = (r, size = 40) => r.photo ? `<img src="${esc(r.photo)}" alt="" class="d-inline-block rounded-circle" style="width:${size}px;height:${size}px;object-fit:cover;flex-shrink:0">` : `<span class="avatar-fb" data-nt style="width:${size}px;height:${size}px;font-size:${Math.round(size * 0.38)}px">${esc((r.name || "?").trim().split(/\s+/).slice(0, 2).map((w) => w[0]).join(""))}</span>`;
var pageHead = (title, sub = "", actions = "") => `<div class="ph"><div><h2>${title}</h2>${sub ? `<div class="ph-sub">${sub}</div>` : ""}</div><div class="ph-act">${actions}</div></div>`;
var ini = (n) => (n || "?").trim().split(/\s+/).slice(0, 2).map((w) => w[0]).join("");
var whoRepT = (name, sub = "") => `<span class="who who-rep"><span class="kd-av kd-av-rep" data-nt>${esc(ini(name))}</span><span class="who-t"><b>${esc(name)}</b>${sub ? `<small>${esc(sub)}</small>` : ""}</span></span>`;
var whoDocT = (name, sub = "") => `<span class="who who-doc"><span class="kd-av kd-av-doc" data-nt>${esc(ini(name))}</span><span class="who-t"><b>${esc(name)}</b>${sub ? `<small>${esc(sub)}</small>` : ""}</span></span>`;
function picker({ id, items, value = "", placeholder = "Type to search", allLabel = "", cls = "" }) {
  placeholder = t(placeholder);
  allLabel = allLabel ? t(allLabel) : "";
  const cur2 = items.find((x3) => x3.v === value);
  const label = cur2 ? cur2.label : !value ? allLabel : "";
  return `<div class="pk ${cls}" data-pk="${id}" data-ph="${esc(placeholder)}">
    <input type="hidden" id="${id}" value="${esc(value)}">
    <button type="button" class="pk-btn" aria-haspopup="listbox" aria-expanded="false">
      <span class="pk-cur${label ? "" : " ph"}">${esc(label || placeholder)}</span>
      <span class="pk-x${value ? "" : " hide"}" role="button" tabindex="0" title="Clear this filter" aria-label="Clear this filter"><i class="bi bi-x-lg" aria-hidden="true"></i></span>
      <i class="bi bi-chevron-down pk-cv" aria-hidden="true"></i>
    </button>
    <div class="pk-pop" hidden>
      <div class="pk-search"><i class="s-ic" aria-hidden="true">${SVG_SEARCH}</i><input type="text" class="pk-q" placeholder="${esc(placeholder)}" autocomplete="off" aria-label="${esc(placeholder)}"></div>
      <div class="pk-list" role="listbox">
        ${allLabel ? `<button type="button" class="pk-i" data-v="" role="option"><span class="pk-t"><span class="pk-nm">${esc(allLabel)}</span></span></button>` : ""}
        ${items.map((x3) => `<button type="button" class="pk-i" data-v="${esc(x3.v)}" role="option"><span class="kd-av kd-av-rep" data-nt>${esc(ini(x3.label))}</span><span class="pk-t"><span class="pk-nm">${esc(x3.label)}</span>${x3.sub ? `<small>${esc(x3.sub)}</small>` : ""}</span></button>`).join("")}
      </div>
    </div></div>`;
}
function bindPicker(root, id, onChange) {
  const box = root.querySelector(`[data-pk="${id}"]`);
  if (!box) return null;
  const hid = box.querySelector(`#${id}`), btn = box.querySelector(".pk-btn"), curEl = box.querySelector(".pk-cur"), pop = box.querySelector(".pk-pop"), q2 = box.querySelector(".pk-q"), list3 = box.querySelector(".pk-list");
  const items = [...list3.querySelectorAll(".pk-i")];
  const norm8 = (s) => String(s || "").toLowerCase().replace(/[\u064B-\u0652\u0640]/g, "").replace(/[أإآٱ]/g, "\u0627").replace(/ى/g, "\u064A").replace(/ة/g, "\u0647").replace(/\s+/g, " ").trim();
  const ph = box.dataset.ph || "";
  let idx = -1;
  const labelOf = (v) => {
    const it = items.find((x3) => x3.dataset.v === String(v));
    return it ? it.querySelector(".pk-nm").textContent : "";
  };
  const xEl = box.querySelector(".pk-x");
  const paint2 = () => {
    const l = labelOf(hid.value);
    curEl.textContent = l || ph;
    curEl.classList.toggle("ph", !l);
    if (xEl) xEl.classList.toggle("hide", !hid.value);
  };
  if (xEl) {
    const doClear = (ev) => {
      ev.preventDefault();
      ev.stopPropagation();
      if (!hid.value) return;
      hid.value = "";
      paint2();
      onChange("");
      setTimeout(() => {
        btn.click();
        const q3 = box.querySelector(".pk-q");
        if (q3) q3.focus();
      }, 0);
    };
    xEl.onclick = doClear;
    xEl.onkeydown = (ev) => {
      if (ev.key === "Enter" || ev.key === " ") doClear(ev);
    };
  }
  const close = () => {
    pop.hidden = true;
    box.classList.remove("on");
    btn.setAttribute("aria-expanded", "false");
    idx = -1;
    items.forEach((x3) => x3.classList.remove("on"));
  };
  const filter = () => {
    const s = norm8(q2.value);
    let n = 0;
    items.forEach((it) => {
      const ok = !s || norm8(it.textContent).includes(s) || norm8(t(it.textContent)).includes(s);
      it.hidden = !ok;
      if (ok) n++;
    });
    let emp = list3.querySelector(".pk-emp");
    if (!n) {
      if (!emp) {
        emp = document.createElement("div");
        emp.className = "pk-emp";
        emp.textContent = "No results";
        list3.appendChild(emp);
      }
    } else if (emp) emp.remove();
    list3.scrollTop = 0;
  };
  const open = () => {
    pop.hidden = false;
    box.classList.add("on");
    btn.setAttribute("aria-expanded", "true");
    q2.value = "";
    filter();
    setTimeout(() => {
      try {
        q2.focus({ preventScroll: true });
      } catch (e) {
        q2.focus();
      }
    }, 0);
  };
  const setVal = (v) => {
    hid.value = v;
    paint2();
  };
  const choose = (it) => {
    setVal(it.dataset.v);
    close();
    onChange && onChange(it.dataset.v);
  };
  btn.addEventListener("click", (e) => {
    e.preventDefault();
    e.stopPropagation();
    pop.hidden ? open() : close();
  });
  q2.addEventListener("input", filter);
  q2.addEventListener("keydown", (e) => {
    const vis = items.filter((x3) => !x3.hidden);
    if (e.key === "Escape") {
      close();
      btn.focus();
      return;
    }
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      idx = Math.max(0, Math.min(vis.length - 1, idx + (e.key === "ArrowDown" ? 1 : -1)));
      vis.forEach((x3, i) => x3.classList.toggle("on", i === idx));
      if (vis[idx]) vis[idx].scrollIntoView({ block: "nearest" });
      return;
    }
    if (e.key === "Enter") {
      e.preventDefault();
      const pick = vis[idx >= 0 ? idx : 0];
      if (pick) choose(pick);
    }
  });
  items.forEach((it) => it.addEventListener("click", (e) => {
    e.preventDefault();
    choose(it);
  }));
  const onDoc = (e) => {
    if (!box.isConnected) {
      document.removeEventListener("mousedown", onDoc);
      return;
    }
    if (!pop.hidden && !box.contains(e.target)) close();
  };
  document.addEventListener("mousedown", onDoc);
  setVal(hid.value);
  return { get value() {
    return hid.value;
  }, set value(v) {
    setVal(v);
  } };
}

// dash-common.js
var L = (ar, en2) => isEn() ? en2 : ar;
var today = () => dayKeyOf();
// 6.165: ربط الريب بالمدير. كل الاستراتيجيات بالترتيب: managerId -> managerCode -> اسم المدير
// -> team -> repIds/reps في سجل المدير. مفيش أي fallback لكل الريبس.
// 6.169: الرصيد الافتراضي للدور (مندوب/مدير) لو الموظف مالوش رصيد مخصص
var leaveDefaultDays = (isManagerRow) => {
  const pick = (o) => {
    if (!o) return null;
    for (const k of ["leaveBalance", "leaveBalanceDays", "leaveDays", "days", "balance"]) {
      const n = Number(o[k]);
      if (Number.isFinite(n) && n > 0) return n;
    }
    return null;
  };
  const rs = state.branding && state.branding.roleSettings || {};
  let n = pick(isManagerRow ? rs.manager : rs.rep);
  if (n == null) {
    const lp = state.leavePolicy || {};
    const m = Number(isManagerRow ? lp.managerDays : lp.repDays);
    if (Number.isFinite(m) && m > 0) n = m;
  }
  return n;
};
var mgrKeyOf = (v) => S5(v).trim().toLowerCase().replace(/[\u064B-\u0652\u0640]/g, "").replace(/[\u0623\u0625\u0622\u0671]/g, "\u0627").replace(/\u0649/g, "\u064A").replace(/\u0629/g, "\u0647").replace(/\s+/g, " ");
var mgrKeysOf = (m) => {
  if (!m) return [];
  return [m.loginUid, m.uid, m.id, m.userId, m.accountId, m.code, m.loginCode, typeof managerValue === "function" ? managerValue(m) : "", m.name, m.nameEn].filter(Boolean).map(mgrKeyOf);
};
// 6.166: الفلتر بيعتمد على managerId / managerCode بس.
// الفريق مش بيحدد المدير (Garas و Metwaly في نفس فريق Karman)، والاسم النصي كمان مش دليل.
// 6.183: زرار Team بيكتب users/{rep}.managerId = users doc id بتاع المدير.
// سجل المدير في مجلد managers مش شايل الـ id ده، فبنوصل لحساب المدير بالكود (نفس اللي شاشة Managers بتعمله).
var mgrAccountUid = (m) => {
  if (!m) return "";
  // 6.184: مودال Supervisor team بيقارن rep.managerId بـ loginUid بتاع المدير.
  // سجل المدير في مجلد managers مش دايمًا شايل loginUid/code، فبنجيبه من ff.managers بنفس الـ id/code/name.
  const dir = typeof ff !== "undefined" && ff && asArray(ff.managers);
  const keysOf2 = (x) => [x && x.id, x && x.code, x && x.name].filter(Boolean).map(mgrKeyOf);
  const mine = keysOf2(m);
  const hit = dir.find((x) => keysOf2(x).some((k) => mine.includes(k)));
  const uid = S5(hit && hit.loginUid) || S5(m.loginUid) || S5(m.uid);
  if (uid) return uid;
  const all = collValues(state.reps);
  const byCode = m.code ? all.find((a) => normCode(a.code) === normCode(m.code)) : null;
  if (byCode) return String(byCode.id);
  const byName = m.name ? all.find((a) => mgrKeyOf(a.name) === mgrKeyOf(m.name)) : null;
  return byName ? String(byName.id) : "";
};
var repManagerMatch = (r, m) => {
  if (!r || !m) return false;
  const idKey = S5(r.managerId) || S5(r.managerUid) || S5(r.managerAccountId);
  if (idKey) {
    const uid = mgrAccountUid(m);
    if (uid && S5(idKey) === uid) return true;
    return mgrKeysOf(m).includes(mgrKeyOf(idKey));
  }
  if (S5(r.managerCode)) return !!(S5(m.code) && mgrKeyOf(r.managerCode) === mgrKeyOf(m.code));
  // الربط الرسمي هو users.managerId — اللي مالوش managerId مش تابع لأي مدير (وزرار Team بيربطه).
  return false;
};
var repHasManager = (r) => !!(S5(r.managerId) || S5(r.managerUid) || S5(r.managerCode) || S5(r.manager));
var mgrNameForRep = (r, managers) => {
  if (!r) return "";
  const list3 = managers || [];
  const hit = list3.find((m) => repManagerMatch(r, m));
  if (hit) return S5(hit.name);
  return S5(r.managerName) || S5(r.manager);
};
// 6.166: ترحيل لطيف — الاسم النصي بيتحول لـmanagerId لو طابق مدير واحد بالظبط
var mgrByName = (name, managers) => {
  const k = mgrKeyOf(name);
  if (!k) return null;
  const hits = (managers || []).filter((m) => mgrKeyOf(m.name) === k);
  return hits.length === 1 ? hits[0] : null;
};
var repsList = () => {
  const norm8 = (v) => String(v || "").toLowerCase().replace(/[\u064B-\u0652\u0640]/g, "").replace(/[أإآٱ]/g, "\u0627").replace(/ى/g, "\u064A").replace(/ة/g, "\u0647").replace(/\s+/g, " ").trim();
  const accounts = collValues(state.reps);
  const emps = typeof window !== "undefined" && window.__ptFF && window.__ptFF.employees || [];
  const list3 = (emps.length ? emps : accounts.map((r) => ({ id: r.id, name: r.name, code: r.code, area: r.area, __acct: r.id }))).map((e) => {
    const acc = e.__acct ? accounts.find((a) => a.id === e.__acct) : accounts.find((a) => norm8(a.code) === norm8(e.code) || norm8(a.name) === norm8(e.name));
    return {
      id: acc ? acc.id : "emp:" + e.id,
      accountId: acc ? acc.id : "",
      empId: e.id,
      name: S(e.name || acc && acc.name || ""),
      code: String(e.code || acc && acc.code || "").toUpperCase(),
      area: S(e.area || acc && acc.area || ""),
      team: S(e.team || ""),
      manager: S(e.manager || e.managerName || (acc && acc.manager) || ""),
      managerId: S(acc ? acc.managerId || "" : e.managerId || e.managerUid || ""),
      managerCode: S(e.managerCode || (acc && acc.managerCode) || ""),
      status: acc ? acc.status || "" : "no login",
      hasLogin: !!acc
    };
  });
  return list3.filter(inScope).sort((a, b) => a.name.localeCompare(b.name, "ar"));
};
var repMatches = (sel, o) => {
  if (!sel) return true;
  if (sel.accountId && o.repId === sel.accountId) return true;
  const norm8 = (v) => String(v || "").toLowerCase().replace(/[\u064B-\u0652\u0640]/g, "").replace(/[أإآٱ]/g, "\u0627").replace(/ى/g, "\u064A").replace(/ة/g, "\u0647").replace(/\s+/g, " ").trim();
  if (sel.code && o.repCode && norm8(o.repCode) === norm8(sel.code)) return true;
  if (sel.name && o.repName && norm8(o.repName) === norm8(sel.name)) return true;
  return false;
};
var findRep = (id) => repsList().find((r) => r.id === id || r.accountId === id) || null;
var repOk = (f4, obj) => {
  if (!f4 || !f4.rep) return true;
  const sel = findRep(f4.rep);
  return sel ? repMatches(sel, obj || {}) : true;
};
var areasList = () => [...new Set(collValues(state.doctors).map((d) => S(d.area)).concat(collValues(state.reps).map((r) => S(r.area))).filter(Boolean))].filter((a) => areaAllowed(a)).sort((a, b) => a.localeCompare(b, "ar"));
function newFilters(preset = "today") {
  const t3 = today();
  const from = preset === "all" ? "2000-01-01" : preset === "week" ? weekStartOf(t3) : preset === "month" ? t3.slice(0, 8) + "01" : t3;
  return { rep: "", area: "", from, to: t3 };
}
var isReady = (...k) => k.every((x3) => state.ready[x3]);

// dash-analytics.js
function dateRange(from, to) {
  const o = [];
  for (let d = from; d <= to; d = addDays(d, 1)) o.push(d);
  return o;
}
function plannedIn(plans2, from, to, f4 = {}, withDrafts = false) {
  const out = [];
  const sel = f4.rep ? findRep(f4.rep) : null;
  plans2.forEach((pl) => {
    const okStatus = pl.status === "submitted" || pl.status === "approved" || withDrafts && pl.status === "draft";
    if (!okStatus) return;
    if (sel && !repMatches(sel, pl)) return;
    planItems(pl).forEach((it) => {
      if (it.dayKey < from || it.dayKey > to) return;
      if (f4.area && it.area !== f4.area) return;
      out.push({ ...it, repId: pl.repId, repName: pl.repName, repCode: pl.repCode || "", status: pl.status });
    });
  });
  return out;
}
function visitsIn(visits, from, to, f4 = {}) {
  const sel = f4.rep ? findRep(f4.rep) : null;
  return visits.filter((v) => v.dayKey >= from && v.dayKey <= to && (!sel || repMatches(sel, v)) && (!f4.area || v.area === f4.area));
}
function doneKeySet(visits) {
  const s = /* @__PURE__ */ new Set();
  visits.forEach((v) => {
    if (!v.doctorId) return;
    if (v.dayKey) s.add(v.repId + "|" + v.dayKey + "|" + v.doctorId);
    if (v.planDate) s.add(v.repId + "|" + v.planDate + "|" + v.doctorId);
  });
  return s;
}
function isDone(it, doneSet) {
  return doneSet.has(it.repId + "|" + it.dayKey + "|" + it.doctorId);
}
function summarize(plans2, visits, from, to, today2, f4 = {}) {
  const items = plannedIn(plans2, from, to, f4), vs = visitsIn(visits, from, to, f4);
  const drafts = plannedIn(plans2, from, to, f4, true).filter((i) => i.status === "draft");
  const done = doneKeySet(visits);
  const dueItems = items.filter((i) => i.dayKey <= today2);
  const executed = dueItems.filter((i) => isDone(i, done)).length;
  const overdue = items.filter((i) => i.dayKey < today2 && !isDone(i, done));
  return {
    items,
    visits: vs,
    planned: items.length,
    due: dueItems.length,
    executed,
    overdue,
    drafts: drafts.length,
    visitsCount: vs.length,
    plannedDone: executed,
    rate: pct(executed, dueItems.length),
    mismatch: vs.filter((v) => v.locationStatus === "mismatch").length,
    matched: vs.filter((v) => v.locationStatus === "matched").length,
    reference: vs.filter((v) => v.locationStatus === "reference").length,
    activeReps: (() => {
      const emps = repsList();
      const acct = new Map(emps.filter((e) => e.accountId).map((e) => [e.accountId, e.id]));
      const set = /* @__PURE__ */ new Set();
      vs.forEach((v) => {
        const e = acct.get(v.repId);
        if (e) set.add(e);
      });
      return set.size;
    })()
  };
}
function dailySeries(plans2, visits, days, today2, f4 = {}) {
  const done = doneKeySet(visits);
  return days.map((d) => {
    const items = plannedIn(plans2, d, d, f4), due = d <= today2 ? items : [];
    const ex = due.filter((i) => isDone(i, done)).length;
    return { day: d, planned: items.length, executed: ex, visits: visitsIn(visits, d, d, f4).length, rate: pct(ex, due.length) };
  });
}
function byRep(reps, plans2, visits, from, to, today2, f4 = {}) {
  return reps.filter((r) => !f4.rep || r.id === f4.rep).map((r) => {
    const s = summarize(plans2, visits, from, to, today2, { ...f4, rep: r.id });
    return { rep: r, planned: s.planned, due: s.due, executed: s.executed, visits: s.visits.length, rate: s.rate, mismatch: s.mismatch, overdue: s.overdue.length };
  });
}
function byArea(visits) {
  const m = /* @__PURE__ */ new Map();
  visits.forEach((v) => m.set(v.area || "Not set", (m.get(v.area || "Not set") || 0) + 1));
  return [...m.entries()].sort((a, b) => b[1] - a[1]);
}

// shared-map-config.js
var MAPTILER_PUBLIC_KEY = "";

// shared-map-style.js
var KEY3 = "sernova-map-appearance-v1";
var defaults = { base: "hd", rep: "circle", visit: "circle", color: "#1755af", line: true, names: true };
var normalize = (p) => ({ ...defaults, base: defaults.base });
var read = () => {
  try {
    return normalize(JSON.parse(localStorage.getItem(KEY3)));
  } catch {
    return { ...defaults };
  }
};
var mapAppearance = read();
var subs3 = /* @__PURE__ */ new Set();
var tell = () => subs3.forEach((fn) => fn());
window.addEventListener("storage", (e) => {
  if (e.key === KEY3 || e.key === null) {
    Object.assign(mapAppearance, read());
    tell();
  }
});
var mapLegend = () => `<div class="sernova-map-legend" aria-label="Map legend">
  <span><b style="--dot:#1e8e5a"></b> Within reference area</span><span><b style="--dot:#c62f3e"></b> Outside reference area</span>
  <span><b style="--dot:#d08821"></b> No clinic reference</span><span><b style="--dot:#ab3367"></b> \u26A0 Possible fake GPS</span></div>`;
var eox = "https://tiles.maps.eox.at/wmts/1.0.0/s2cloudless_3857/default/g/{z}/{y}/{x}.jpg";
var esri = "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}";
var hd = MAPTILER_PUBLIC_KEY ? `https://api.maptiler.com/tiles/satellite-v2/{z}/{x}/{y}.jpg?key=${encodeURIComponent(MAPTILER_PUBLIC_KEY)}` : esri;
var hdCredits = MAPTILER_PUBLIC_KEY ? '<a href="https://www.maptiler.com/copyright/">&copy; MapTiler</a>' : '<a href="https://www.arcgis.com/home/item.html?id=91def562c21442429343bc3b7c72566f">Esri World Imagery</a> &middot; Maxar, Earthstar Geographics, and the GIS User Community';
var street = "https://tile.openstreetmap.org/{z}/{x}/{y}.png";
var labels = "https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}";
var credits = '<a href="https://cloudless.eox.at/" target="_blank" rel="noopener">EOxCloudless</a> by EOX IT Services GmbH (Contains modified Copernicus Sentinel data 2016), <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener">CC BY 4.0</a>';
function setupMapStyle(L2, map2, host, { onError = () => {
}, onReady = () => {
}, draw: draw3 = () => {
}, base = "" } = {}) {
  const container = map2.getContainer();
  container.classList.add("sernova-map-ui");
  const lockControl = L2.control({ position: "topright" });
  lockControl.onAdd = () => {
    const button = L2.DomUtil.create("button", "sernova-map-lock");
    button.type = "button";
    let locked = false;
    const paint2 = () => {
      button.textContent = locked ? "Unlock map" : "Lock map";
      button.setAttribute("aria-pressed", String(locked));
    };
    L2.DomEvent.disableClickPropagation(button);
    L2.DomEvent.disableScrollPropagation(button);
    button.onclick = () => {
      locked = !locked;
      for (const k of ["dragging", "touchZoom", "doubleClickZoom", "boxZoom", "keyboard"]) {
        if (locked) map2[k]?.disable();
        else map2[k]?.enable();
      }
      paint2();
    };
    paint2();
    return button;
  };
  lockControl.addTo(map2);
  const common = { maxZoom: 19, keepBuffer: 1, updateWhenIdle: true, updateWhenZooming: false };
  const layers = {
    street: L2.tileLayer(street, { ...common, attribution: '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap contributors</a>' }),
    hd: L2.tileLayer(hd, { ...common, maxNativeZoom: 19, attribution: hdCredits }),
    satellite: L2.tileLayer(eox, { ...common, maxNativeZoom: 14, attribution: credits })
  };
  const labelsLayer = L2.tileLayer(labels, { ...common, maxNativeZoom: 18, attribution: '&copy; <a href="https://www.esri.com/">Esri</a>' });
  let active2, fallback = false, streetFallback = false, styleKey = "", hadTile = false;
  let baseChoice = base || defaults.base;
  for (const [key, tile] of Object.entries(layers)) {
    tile.on("loading", () => {
      if (active2 === key) hadTile = false;
    });
    tile.on("tileload", () => {
      if (active2 === key) {
        hadTile = true;
        if (!fallback) onReady();
      }
    });
    tile.on("load", () => {
      if (active2 !== key || hadTile || container.querySelector(".leaflet-tile-loaded")) return;
      if (key === "hd" && !fallback) {
        fallback = true;
        active2 = "satellite";
        map2.removeLayer(layers.hd);
        layers.satellite.addTo(map2);
        onError("Satellite HD could not load. Showing Satellite basic.");
      } else if (key === "satellite" && !streetFallback) {
        streetFallback = true;
        active2 = "street";
        map2.removeLayer(layers.satellite);
        layers.street.addTo(map2);
        onError("The satellite images could not load on this connection. Showing the street map.");
      } else onError();
    });
  }
  const sync = () => {
    const { rep, visit, color, line, names } = mapAppearance;
    const base = baseChoice;
    if (base !== active2 && !(fallback && base === "hd" && active2 === "satellite") && !(streetFallback && base === "hd" && active2 === "street")) {
      fallback = false;
      streetFallback = false;
      if (active2) map2.removeLayer(layers[active2]);
      active2 = base;
      hadTile = false;
      layers[base].addTo(map2);
      onReady();
    }
    if (active2 === "hd" && !map2.hasLayer(labelsLayer)) labelsLayer.addTo(map2);
    if (active2 !== "hd" && map2.hasLayer(labelsLayer)) map2.removeLayer(labelsLayer);
    for (const b of layersMenu.getContainer().querySelectorAll("button")) b.setAttribute("aria-pressed", String(b.dataset.layer === active2));
    const key = `${rep}|${visit}|${color}|${line}|${names}`;
    if (key !== styleKey) {
      styleKey = key;
      draw3(mapAppearance);
    }
  };
  const layersMenu = L2.control({ position: "topleft" });
  layersMenu.onAdd = () => {
    const el = L2.DomUtil.create("details", "sernova-layer-control");
    el.innerHTML = '<summary aria-label="Base map layers" title="Base map layers"><svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true"><path d="M2 8 12 3l10 5-10 5zM3 12l9 5 9-5M3 16l9 5 9-5" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg></summary><div><button data-layer="street" type="button">Map</button><button data-layer="hd" type="button">Satellite HD</button></div>';
    L2.DomEvent.disableClickPropagation(el);
    L2.DomEvent.disableScrollPropagation(el);
    for (const b of el.querySelectorAll("button")) b.onclick = () => {
      fallback = false;
      streetFallback = false;
      baseChoice = b.dataset.layer;
      sync();
      el.open = false;
    };
    return el;
  };
  layersMenu.addTo(map2);
  map2.on("click", () => {
    layersMenu.getContainer().open = false;
  });
  const dispose = () => subs3.delete(sync);
  map2.once("unload", dispose);
  subs3.add(sync);
  sync();
}
var viewKey = (id) => `sernova-session-map-${id}`;
function setTrackingViewport(map2, id, pins, lastPoint, fallback = [27.2579, 33.8116], opts = {}) {
  const sig = pins.map((p) => `${(+p[0]).toFixed(4)},${(+p[1]).toFixed(4)}`).join("|");
  let busy3 = false, moved = false;
  const fit = () => {
    busy3 = true;
    try {
      map2.invalidateSize();
    } catch {
    }
    try {
      if (pins.length >= 2) map2.fitBounds(pins, { padding: [34, 34], maxZoom: 16 });
      else map2.setView(pins[0] || lastPoint || fallback, 15);
    } catch {
    }
    setTimeout(() => {
      busy3 = false;
    }, 450);
  };
  // 6.168: Movement Log بيعمل fit في كل مرة — مفيش استرجاع لفيو قديم اتسحب بالماوس
  let saved = null;
  if (!opts.alwaysFit) try {
    saved = JSON.parse(sessionStorage.getItem(viewKey(id)));
  } catch {
  }
  const usable = saved && saved.sig === sig && Array.isArray(saved.latLng) && saved.latLng.length === 2 && Number.isFinite(saved.zoom);
  if (usable) {
    try {
      map2.setView(saved.latLng, saved.zoom);
    } catch {
      fit();
    }
  } else fit();
  map2.on("zoomend dragend", () => {
    if (!busy3) moved = true;
  });
  if (!usable) setTimeout(() => {
    if (!moved) fit();
  }, 300);
  map2.on("moveend", () => {
    if (!moved || opts.alwaysFit) return;
    try {
      const c = map2.getCenter();
      sessionStorage.setItem(viewKey(id), JSON.stringify({ sig, latLng: [c.lat, c.lng], zoom: map2.getZoom() }));
    } catch {
    }
  });
}

// shared-visit-tracking.js
var hasGps = (v) => typeof v.lat === "number" && typeof v.lng === "number" && Math.abs(v.lat) <= 90 && Math.abs(v.lng) <= 180;
var toR = (d) => d * Math.PI / 180;
var toD = (r) => r * 180 / Math.PI;
var bearing = (a, b) => {
  const y = Math.sin(toR(b[1] - a[1])) * Math.cos(toR(b[0]));
  const x3 = Math.cos(toR(a[0])) * Math.sin(toR(b[0])) - Math.sin(toR(a[0])) * Math.cos(toR(b[0])) * Math.cos(toR(b[1] - a[1]));
  return (toD(Math.atan2(y, x3)) + 360) % 360;
};
var distM = (a, b) => {
  const R = 6371e3, dLat = toR(b[0] - a[0]), dLng = toR(b[1] - a[1]);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(toR(a[0])) * Math.cos(toR(b[0])) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(h)));
};
var arrowIcon = (L2, deg, color) => L2.divIcon({
  className: "tracking-arrow-icon",
  iconSize: [20, 20],
  iconAnchor: [10, 10],
  html: `<span class="tracking-arrow" style="--tracking-color:${color};transform:rotate(${Math.round(deg)}deg)"><svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M12 2 20 20 12 15.6 4 20Z" fill="currentColor"/></svg></span>`
});
var PALETTE = ["#1755af", "#0f7b6c", "#a2318a", "#b35a00", "#3f3fa8", "#8a6d00"];
var when = (v) => v.serverTime?.toMillis?.() || Date.parse(v.deviceTime || "") || 0;
var pointGroups = (visits) => {
  const groups = /* @__PURE__ */ new Map();
  for (const v of visits.filter(hasGps)) {
    const id = `${v.repId}|${v.dayKey || ""}`;
    if (!groups.has(id)) groups.set(id, []);
    groups.get(id).push(v);
  }
  return [...groups.values()].map((list3) => list3.sort((a, b) => when(a) - when(b) || String(a.id).localeCompare(String(b.id))));
};
function visitSequence(rows2, visit) {
  const day = pointGroups(rows2).find((g) => g[0]?.repId === visit.repId && g[0]?.dayKey === visit.dayKey);
  const index = day?.findIndex((v) => v.id === visit.id) ?? -1;
  return index < 0 ? null : index + 1;
}
function namedRepMarker(L2, latLng, name, { shape = "circle", names = true, lifted = false, onClick } = {}) {
  name ||= "Rep";
  const short = name.split(/\s+/).map((bit) => bit[0]).filter(Boolean).slice(0, 2).join("");
  const icon = L2.divIcon({ className: `tracking-rep-icon tracking-${shape}`, iconSize: [46, 48], iconAnchor: [23, lifted ? 72 : 23], html: `<span class="tracking-rep-initial" data-nt><b>${esc(short || "\u2022")}</b></span>${names ? `<strong class="tracking-rep-label" dir="auto" data-nt>${esc(name)}</strong>` : ""}` });
  const marker = L2.marker(latLng, { icon, title: name, alt: name, zIndexOffset: 900, keyboard: !!onClick, interactive: !!onClick });
  if (onClick) marker.on("click", () => onClick(marker.getElement()));
  return marker;
}
function drawTracking(L2, map2, visits, style, { layer, repName, onVisit } = {}) {
  if (layer) layer.clearLayers();
  else layer = L2.layerGroup().addTo(map2);
  const color = /^#[\da-f]{6}$/i.test(style.color) ? style.color : "#1755af";
  const groups = pointGroups(visits), last2 = /* @__PURE__ */ new Map(), pins = [];
  let gi = 0;
  for (const group of groups) {
    const gcol = style.colorOf && style.colorOf(group[0]?.repId) || PALETTE[gi % PALETTE.length] || color;
    gi += 1;
    const coordinates = group.map((v) => [v.lat, v.lng]);
    pins.push(...coordinates);
    if (style.line && coordinates.length > 1) {
      L2.polyline(coordinates, { className: "tracking-path-outline", color: "#fff", weight: 8, opacity: 0.88, interactive: false }).addTo(layer);
      L2.polyline(coordinates, { className: "tracking-path", color: gcol, weight: 4.5, opacity: 0.94, interactive: false }).addTo(layer);
      const step = coordinates.length > 14 ? 2 : 1;
      for (let i = 1; i < coordinates.length; i += step) {
        const a = coordinates[i - 1], b = coordinates[i];
        if (distM(a, b) < 40) continue;
        L2.marker([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], { icon: arrowIcon(L2, bearing(a, b), gcol), interactive: false, keyboard: false, zIndexOffset: 300 }).addTo(layer);
      }
    }
    const colocated = /* @__PURE__ */ new Map();
    group.forEach((v, i) => {
      const k = coordinates[i].join(",");
      if (!colocated.has(k)) colocated.set(k, []);
      colocated.get(k).push({ v, number: i + 1, coords: coordinates[i] });
      const existing = last2.get(v.repId);
      if (!existing || when(v) >= when(existing.v)) last2.set(v.repId, { v, number: i + 1 });
    });
    colocated.forEach((list3) => list3.forEach(({ v, number, coords }, i) => {
      const px = (i - (list3.length - 1) / 2) * 30;
      const title = `${number}. ${v.doctorName || "Visit"} · ${fmtTime(v.deviceTime || v.serverTime)}`;
      const where7 = v.locationStatus === "matched" ? "matched" : v.locationStatus === "mismatch" ? "mismatch" : "reference";
      const check = v._risk?.level === "suspect" || v.risk?.level === "suspect";
      const icon = L2.divIcon({ className: `tracking-visit-icon tracking-${style.visit} location-${where7}${check ? " location-risk" : ""}`, iconSize: [30, 30], iconAnchor: [15 - px, 15], html: `<span style="--tracking-color:${color}"><b>${number}</b></span>` });
      const popup = document.createElement("span");
      popup.textContent = `${title}${v.area ? ` · ${v.area}` : ""}`;
      const marker = L2.marker(coords, { icon, title, alt: title, riseOnHover: true }).addTo(layer).bindTooltip(esc(title));
      if (onVisit) marker.on("click", () => onVisit(v, number, marker.getElement()));
      else marker.bindPopup(popup);
    }));
  }
  if (style.rep === "none") return { layer, pins };
  for (const [id, { v, number }] of last2) {
    const name = repName?.(id) || v.repName || id;
    namedRepMarker(L2, [v.lat, v.lng], name, { shape: style.rep, names: style.names, lifted: true, onClick: onVisit ? (origin) => onVisit(v, number, origin) : null }).addTo(layer);
  }
  return { layer, pins };
}

// shared-risk.js
var RISK_CHECK = 30;
var RISK_SUSPECT = 60;
var RISK_LABEL = { ok: "OK", check: "Needs review", suspect: "Suspected", unknown: "No location data" };
var num = (v) => typeof v === "number" && isFinite(v) ? v : null;
function mockFlags(geo) {
  const m = geo && geo.mock;
  if (!m) return [];
  const out = [];
  if (m.flag) out.push({ code: "native_mock", label: "The rep's phone reported a mocked location", weight: 100 });
  if (m.mockKey) out.push({ code: "mock_key", label: "Mock location is enabled on the phone", weight: 35 });
  if (m.apps && m.apps.length) out.push({ code: "mock_apps", label: `${t("Location-changer apps installed")}: ${m.apps.slice(0, 3).join(", ")}`, weight: 40 });
  if (m.root) out.push({ code: "root_device", label: "The phone is rooted", weight: 15 });
  return out;
}
function computeRisk(geo, ctx = {}) {
  const fromApp = mockFlags(geo);
  if (!geo || num(geo.accuracy) == null && !fromApp.length) {
    return { score: 0, level: "unknown", flags: [], label: RISK_LABEL.unknown, v: 1 };
  }
  const flags2 = fromApp.slice();
  const add = (code, label, weight) => flags2.push({ code, label, weight });
  const acc = geo.accuracy;
  const hist = (ctx.history || []).filter((h) => h && h.geo && num(h.geo.accuracy) != null);
  if (num(acc) != null && acc <= 0) add("zero_accuracy", t("Impossible accuracy: 0 m"), 40);
  if (acc > 0 && acc % 5 === 0) {
    const same = hist.filter((h) => h.geo.accuracy === acc).length;
    if (same >= 2) add("round_accuracy", `Constant accuracy ${acc} m in ${same + 1} visits`, 15);
  }
  const sameCoord = hist.filter((h) => num(h.geo.lat) != null && Math.abs(h.geo.lat - geo.lat) < 1e-6 && Math.abs(h.geo.lon - geo.lon) < 1e-6).length;
  if (sameCoord >= 1) add("static_coords", sameCoord >= 3 ? `${t("Same coordinates across")} ${sameCoord + 1} ${t("visits")}` : t("Exactly the same coordinates as an earlier visit"), sameCoord >= 3 ? 35 : 25);
  if (ctx.ref && num(ctx.ref.lat) != null) {
    if (haversine(geo.lat, geo.lon, ctx.ref.lat, ctx.ref.lng) < 0.5) add("on_pin", "Location exactly on the clinic point (less than half a metre)", 20);
  }
  const withTime = hist.filter((h) => num(h.atMs) > 0).sort((a, b) => b.atMs - a.atMs);
  const last2 = withTime[0];
  if (last2 && num(geo.saveAt) > 0) {
    const dtH = Math.abs(geo.saveAt - last2.atMs) / 36e5;
    const km = haversine(last2.geo.lat, last2.geo.lon, geo.lat, geo.lon) / 1e3;
    if (dtH > 5e-4 && km > 0.5) {
      const sp = km / dtH;
      if (sp > 400) add("impossible_speed", `${t("Impossible speed:")} ${Math.round(sp)} ${t("km/h between two visits")}`, 40);
      else if (sp > 180) add("high_speed", `${t("Unrealistic speed:")} ${Math.round(sp)} ${t("km/h between two visits")}`, 30);
    }
  }
  if (acc > 0 && acc <= 30 && num(geo.altitude) == null && num(geo.altitudeAccuracy) == null && num(geo.speed) == null) {
    add("no_sensors", "Reading with no altitude and no speed despite its accuracy", 10);
  }
  if (num(geo.ts) > 0 && num(geo.saveAt) > 0 && geo.saveAt - geo.ts > 12e4) add("stale_reading", "Location reading time is more than two minutes older than the save time", 10);
  const score = Math.min(100, flags2.reduce((s, f4) => s + f4.weight, 0));
  const level = score >= RISK_SUSPECT ? "suspect" : score >= RISK_CHECK ? "check" : "ok";
  return { score, level, flags: flags2, label: RISK_LABEL[level], v: 1 };
}
function riskForVisit(v, all = [], ref = null) {
  if (!v || !v.geo) return { score: 0, level: "unknown", flags: [], label: RISK_LABEL.unknown, v: 1 };
  const atMs = num(v.geo.saveAt) || (v.deviceTime ? Date.parse(v.deviceTime) || 0 : 0);
  const history = (all || []).filter((o) => o && o.id !== v.id && o.geo).map((o) => ({
    geo: o.geo,
    atMs: num(o.geo.saveAt) || (o.deviceTime ? Date.parse(o.deviceTime) || 0 : 0)
  }));
  const base = computeRisk({ ...v.geo, saveAt: atMs }, { ref, history });
  if (v.verifiedSource === false) {
    const flags2 = [{ code: "unverified_source", label: "Unverified source: logged from the browser, not the app", weight: 60 }].concat(base.flags || []);
    const score = Math.min(100, flags2.reduce((s, f4) => s + f4.weight, 0));
    const level = score >= RISK_SUSPECT ? "suspect" : "check";
    return { ...base, score, level, flags: flags2, label: RISK_LABEL[level] };
  }
  return base;
}
function visitSource(v) {
  const g = v && v.geo, p = v && v.platform || {};
  if (g && (g.source === "android-native" || g.mock)) {
    const ver = g.mock && g.mock.appVer ? " · " + g.mock.appVer : "";
    return { app: true, type: "app", label: "Android app" + ver };
  }
  const ty = p.type || "";
  return { app: false, type: ty || "web", label: ty === "ios" ? "iPhone browser" : ty === "android" ? "Android browser" : "Browser" };
}
var MOCK_APP_NAMES = {
  "com.lexa.fakegps": "Lexa Fake GPS",
  "com.lexa.fakegps.pro": "Lexa Fake GPS Pro",
  "com.theappninjas.fake.gps": "Fake GPS Joystick & Routes",
  "com.theappninjas.fake.gps.pro": "Fake GPS Joystick & Routes Pro",
  "ru.gavrikov.mocklocations": "Mock Locations",
  "com.blogspot.newapphorizons.fakegps": "Fake GPS Location",
  "com.incorporateapps.fakegps.fre": "Fake GPS Free",
  "com.fakegps.mock": "Fake GPS",
  "com.android.fakegps": "Fake GPS"
};
function mockAppLabel(raw) {
  const s = String(raw || "").trim();
  if (!s) return "";
  const name = MOCK_APP_NAMES[s.toLowerCase()];
  return name ? `${name} (${s})` : s;
}
function fakeAppOf(v) {
  const m = v && v.geo && v.geo.mock;
  if (!m) return "";
  return mockAppLabel(m.selectedProvider || m.app || "");
}
function mockAppsOf(v) {
  const m = v && v.geo && v.geo.mock;
  if (!m || !Array.isArray(m.apps)) return [];
  return m.apps.filter(Boolean).map((x3) => mockAppLabel(String(x3))).slice(0, 6);
}
function mockDeviceOf(v) {
  const m = v && v.geo && v.geo.mock;
  if (!m) return "";
  const dev = [m.manufacturer, m.model].filter(Boolean).join(" ").trim();
  const os = m.androidVersion ? "Android " + m.androidVersion : "";
  return [dev, os].filter(Boolean).join(" · ");
}
function fakeProviderOf(v) {
  const m = v && v.geo && v.geo.mock;
  const p = m && m.provider ? String(m.provider) : "";
  return !p || /^(gps|network|passive|fused)$/i.test(p) ? "" : p;
}
function riskWhy(risk, v) {
  const m = v && v.geo && v.geo.mock;
  if (m && m.reason) return String(m.reason);
  const flags2 = risk && risk.flags || [];
  if (!flags2.length) return "";
  return flags2.slice().sort((a, b) => b.weight - a.weight).map((f4) => f4.label).slice(0, 2).join(" · ");
}
function riskShort(risk) {
  if (!risk || !risk.flags || !risk.flags.length) return risk && risk.level === "unknown" ? "No location data" : "";
  return risk.flags.slice().sort((a, b) => b.weight - a.weight)[0].label;
}

// dash-visitdetail.js
var en = (english, arabic) => L(arabic, english);
var ini2 = (s) => (s || "?").trim().split(/\s+/).slice(0, 2).map((w) => w[0]).join("");
function visitDetail(v, onDone) {
  const doc10 = state.doctors.get(v.doctorId), ref = doc10?.refLocation;
  const risk = v._risk || riskForVisit(v, state.visits || [], ref);
  const flagged = risk.level === "suspect" || risk.level === "check";
  const rvNow = v.review && REVIEW_STATUS[v.review.status] ? `<span class="badge-soft ${v.review.status === "approved" ? "b-success" : v.review.status === "rejected" ? "b-danger" : "b-gold"}">${esc(REVIEW_STATUS[v.review.status])}${v.review.byName ? " · " + esc(v.review.byName) : ""}</span>` : "";
  const riskBanner = flagged ? `<div class="risk-banner${risk.level === "check" ? " warn" : ""}">
        <div class="rb-h"><i class="bi bi-exclamation-triangle-fill"></i> ${risk.level === "suspect" ? 'Visit location flagged for review <span dir="ltr">· Fake GPS visit</span>' : "Visit location needs review"}<span class="risk-score">Risk score ${risk.score} out of 100</span></div>
        ${mockBox}
        <ul>${(risk.flags || []).map((f4) => `<li>${esc(f4.label)}</li>`).join("")}</ul>
        ${riskWhy(risk, v) && !(risk.flags || []).some((f4) => f4.label === riskWhy(risk, v)) ? `<div class="risk-why">${esc(riskWhy(risk, v))}</div>` : ""}
        <div class="risk-note"><i class="bi bi-info-circle ms-1"></i> These signs are not proof. Check with the rep before deciding.</div>
        ${rvNow ? `<div class="risk-meta">${rvNow}${v.review.at ? `<span>${fmtDateTime(v.review.at)}</span>` : ""}</div>` : ""}
      </div>` : risk.level === "unknown" ? `<div class="risk-banner info"><div class="rb-h"><i class="bi bi-info-circle"></i> No detailed location data for this visit</div><div class="risk-note">This visit predates the location checks. Altitude, speed and GPS fix time are unavailable. The distance from the clinic is shown below.</div></div>` : rvNow ? `<div class="mb-3">${rvNow}</div>` : "";
  const mockFacts = v.geo && v.geo.mock ? v.geo.mock : null;
  const devChg2 = deviceChangeFor(v, state.visits || []);
  const devBox = devChg2 ? `<div class="dev-banner"><i class="bi bi-phone-flip"></i> <b>Device changed</b><div>This visit was logged from <span dir="ltr">${esc(deviceLabel(v.device))}</span>, a different phone from the one this rep used before (<span dir="ltr">${esc(deviceLabel(devChg2.prev))}</span>). If someone else is using his account, it shows here.</div></div>` : "";
  const mockDev = mockDeviceOf(v), mockApp = fakeAppOf(v), mockProv = fakeProviderOf(v), mockApps = mockAppsOf(v);
  const mockBox = mockFacts ? `<div class="risk-dev">
      <span><i class="bi bi-shield-exclamation"></i><em>OS mock location flag</em><b>${mockFacts.flag ? "Mocked fix reported" : "No mock flag reported"}</b></span>
      ${mockDev ? `<span><i class="bi bi-phone"></i><em>Device</em><b>${esc(mockDev)}</b></span>` : ""}
      ${mockApp ? `<span><i class="bi bi-app-indicator"></i><em>Selected mock app</em><b>${esc(mockApp)}</b></span>` : ""}
      ${mockProv ? `<span><i class="bi bi-broadcast"></i><em>Provider</em><b>${esc(mockProv)}</b></span>` : ""}
      ${mockApps.length ? `<span><i class="bi bi-collection"></i><em>Known location-changing apps</em><b>${esc(mockApps.join(", "))}</b></span>` : ""}
    </div>` : "";
  const attempts = v.attempts || 1;
  const gpsTxt = en(`${v.accuracy} m (${attempts} ${attempts === 1 ? "attempt" : "attempts"})`, `${v.accuracy} m${attempts} ${attempts >= 3 && attempts <= 10 ? "attempts" : "attempt"})`);
  const limit2 = en(`limit ${v.radius || 150} m`, `limit ${v.radius || 150} m`);
  const rows2 = [
    ["Rep", v.repName],
    ["Rep code", v.repCode || "\u2014"],
    ["Doctor", v.doctorName + (v.specialty ? " (" + v.specialty + ")" : "")],
    ["Area", v.area],
    ["Address", v.address || "\u2014"],
    ["Visit type", (VISIT_TYPE[v.visitType] || VISIT_TYPE.single) + (v.visitType === "double" ? v.withManager ? en(" · With manager: ", " · with manager: ") + v.withManager : "" : "")],
    ["Visit status", VISIT_KIND[v.kind] || ""],
    ["Date & time", `${fmtShortDate(v.dayKey)} ${fmtTime(v.deviceTime)}`],
    ["Server time", v.serverTime ? fmtDateTime(v.serverTime) : "\u2014"],
    ...LOC_STATUS[v.locationStatus]?.label ? [["Location status", LOC_STATUS[v.locationStatus].label]] : [],
    ["Location risk", risk.level === "unknown" ? "No location data" : `${risk.label}${risk.score ? ` \u2014 score ${risk.score} out of 100` : ""}`],
    ["Distance from clinic", `${fmtDist(v.refDistance)} (${limit2})`],
    ["Recorded by", visitSource(v).label],
    ...v.device ? [["Device first seen with this rep", (() => {
      const f4 = deviceFirstSeen(state.visits || [], v.repId, v.device.id);
      return f4 ? fmtShortDate(new Date(f4).toISOString().slice(0, 10)) + " " + new Date(f4).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit", hour12: true }) : "This visit";
    })()]] : [],
    ...v.geo?.mock ? [
      ["OS mock location flag", v.geo.mock.flag ? "Mocked fix reported" : "No mock flag reported"],
      ["Selected mock app", fakeAppOf(v) || "Not reported by Android"],
      ["Known location-changing apps installed", mockAppsOf(v).join(", ") || "None matched"]
    ] : [],
    ["GPS accuracy", gpsTxt + (v.lowAccuracy ? en(" · Low accuracy", " · weak accuracy") : "")],
    ["Latitude / Longitude", `${v.lat}, ${v.lng}`],
    ["Products", (v.products || []).join(", ") || "\u2014"],
    ["Samples", (v.samples || []).join(", ") || "\u2014"],
    ["Notes", v.notes]
  ];
  modal(
    "Visit details",
    `
    ${devBox}
    ${riskBanner}
    <div class="kd-visit mb-3">
      <div class="kd-visit-line">
        <span class="kd-tag kd-tag-rep"><i class="bi bi-person-badge"></i>${esc(t("Rep"))}</span>
        <span class="kd-av kd-av-rep" data-nt>${esc(ini2(v.repName))}</span>
        <b class="kd-nm">${esc(v.repName)}</b>
        <span class="kd-when">${esc(fmtShortDate(v.dayKey))} · ${fmtTime(v.deviceTime)}</span>
      </div>
      <div class="kd-visit-line">
        <span class="kd-tag kd-tag-doc"><i class="bi bi-person-vcard"></i>${esc(t("Doctor"))}</span>
        <span class="kd-av kd-av-doc" data-nt>${esc(ini2(v.doctorName))}</span>
        <b class="kd-nm">${esc(v.doctorName)}</b>
        <span class="kd-sub2">${esc([v.specialty, v.area].filter(Boolean).join(" · "))}</span>
      </div>
      <div class="kd-visit-foot">
        ${locBadge(v)} <span class="badge-soft b-navy">${esc(VISIT_KIND[v.kind] || "")}</span>
        <span class="badge-soft b-gold">${VISIT_TYPE[v.visitType] || VISIT_TYPE.single}${v.visitType === "double" && v.withManager ? en(" with ", " with ") + esc(v.withManager) : ""}</span>
      </div>
    </div>
    <div class="row g-3"><div class="col-md-6"><table class="table table-sm"><tbody>
      <tr><th>Rep</th><td>${esc(v.repName)}</td></tr><tr><th>Doctor</th><td>${esc(v.doctorName)} ${v.specialty ? "(" + esc(v.specialty) + ")" : ""}</td></tr>
      <tr><th>Area</th><td>${esc(v.area)}</td></tr><tr><th>Visit type</th><td>${VISIT_TYPE[v.visitType] || VISIT_TYPE.single}${v.visitType === "double" ? v.withManager ? en(" · With manager: ", " · with manager: ") + esc(v.withManager) : "" : ""}</td></tr><tr><th>Date & time</th><td>${esc(fmtShortDate(v.dayKey))} ${fmtTime(v.deviceTime)}</td></tr>
      <tr><th>Server time</th><td>${v.serverTime ? fmtDateTime(v.serverTime) : "\u2014"}</td></tr>
      <tr><th>Device</th><td dir="ltr">${v.device ? esc(deviceLabel(v.device)) : "Not recorded (saved before device tracking)"}</td></tr>
      ${v.device ? `<tr><th>Device first seen</th><td>${(() => {
      const f4 = deviceFirstSeen(state.visits || [], v.repId, v.device.id);
      return f4 ? esc(fmtShortDate(new Date(f4).toISOString().slice(0, 10)) + " " + new Date(f4).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit", hour12: true })) : "This visit";
    })()}</td></tr>` : ""}
      <tr><th>Distance from clinic</th><td>${fmtDist(v.refDistance)} (${limit2})</td></tr><tr><th>GPS accuracy</th><td>${esc(gpsTxt)}${v.lowAccuracy ? ' <span class="badge-soft b-gold">Low accuracy</span>' : ""}</td></tr>
      <tr><th>Products</th><td>${esc((v.products || []).join(", ") || "\u2014")}</td></tr><tr><th>Samples</th><td>${esc((v.samples || []).join(", ") || "\u2014")}</td></tr>
      <tr><th>Notes</th><td>${esc(v.notes)}</td></tr></tbody></table>
      ${mapsLink(v.lat, v.lng) ? `<a class="btn btn-link btn-sm" target="_blank" rel="noopener" href="${esc(mapsLink(v.lat, v.lng))}">Open in Google Maps</a>` : ""}</div></div>`,
    {
      size: "modal-xl",
      footer: `${flagged ? `<button class="btn btn-soft" id="vd-confirm"><i class="bi bi-geo-alt ms-1"></i> Confirm location</button>
               <button class="btn btn-gold" id="vd-approve"><i class="bi bi-check2-circle ms-1"></i> Approve visit</button>` : ""}
               <button class="btn btn-soft" id="vd-print" title="${esc(t("Print / PDF"))}" aria-label="${esc(t("Print / PDF"))}" style="padding-inline:10px"><i class="bi bi-printer" aria-hidden="true"></i></button>
               <button class="btn btn-soft" id="vd-xls" title="${esc(t("Export Excel"))}" aria-label="${esc(t("Export Excel"))}" style="padding-inline:10px"><i class="bi bi-file-earmark-excel-fill" style="color:#1D6F42" aria-hidden="true"></i></button>`,
      onMount: (w) => {
        const doReview = async (st4) => {
          const b = w.querySelector(st4 === "approved" ? "#vd-approve" : "#vd-confirm");
          if (b) {
            b.disabled = true;
            b.innerHTML = '<span class="spinner-border spinner-border-sm"></span>';
          }
          try {
            await reviewVisit(v.id, st4);
            toast2(st4 === "approved" ? "Visit approved" : "Location confirmed", "ok");
            const inst = window.bootstrap?.Modal.getInstance(w);
            if (inst) inst.hide();
            if (onDone) onDone();
          } catch (e) {
            toast2(errText(e), "err");
            if (b) {
              b.disabled = false;
              b.innerHTML = st4 === "approved" ? "Approve visit" : "Confirm location";
            }
          }
        };
        const bc = w.querySelector("#vd-confirm"), ba = w.querySelector("#vd-approve");
        if (bc) bc.onclick = () => doReview("confirmed");
        if (ba) ba.onclick = () => doReview("approved");
        const part = kvPart("Visit data", rows2);
        w.querySelector("#vd-print").onclick = () => printReport({ title: "Visit details", sub: `${v.doctorName} · ${fmtShortDate(v.dayKey)} ${fmtTime(v.deviceTime)}`, meta: [L(`Rep: ${v.repName}`, `Rep: ${v.repName}`), v.area || ""], parts: [part], brand: state.branding });
        w.querySelector("#vd-xls").onclick = () => exportOne(v, rows2);
        w.addEventListener("shown.bs.modal", async () => {
          const box = w.querySelector("#vd-map");
          if (!box) return;
          if (!Number.isFinite(v.lat) || !Number.isFinite(v.lng)) {
            box.textContent = "No visit location was recorded.";
            return;
          }
          const ready = await ensureLeaflet();
          if (!box.isConnected || !w.classList.contains("show")) return;
          if (!ready || !window.L) {
            box.textContent = "The map could not load.";
            return;
          }
          const Leaflet2 = window.L;
          const m = Leaflet2.map(box).setView([v.lat, v.lng], 16);
          const col = v.locationStatus === "mismatch" ? "#C62F3E" : v.locationStatus === "reference" ? "#C9A24B" : "#1E8E5A";
          const pts = [[v.lat, v.lng]];
          let mark;
          setupMapStyle(Leaflet2, m, w, { draw: (style) => {
            mark?.remove();
            mark = namedRepMarker(Leaflet2, [v.lat, v.lng], v.repName || state.reps.get(v.repId)?.name || "Rep", { shape: style.rep, names: style.names }).addTo(m);
          } });
          Leaflet2.circle([v.lat, v.lng], { radius: Number.isFinite(v.accuracy) ? v.accuracy : 0, color: col, weight: 1, fillOpacity: 0.08 }).addTo(m);
          if (ref && v.locationStatus !== "reference") {
            pts.push([ref.lat, ref.lng]);
            Leaflet2.circleMarker([ref.lat, ref.lng], { radius: 9, color: "#fff", weight: 2, fillColor: "#C9A24B", fillOpacity: 1 }).addTo(m).bindPopup("Clinic reference location");
            Leaflet2.circle([ref.lat, ref.lng], { radius: v.radius || 150, color: "#C9A24B", dashArray: "5", fillOpacity: 0.05 }).addTo(m);
            Leaflet2.polyline(pts, { color: "#888", dashArray: "4" }).addTo(m);
          }
          if (pts.length > 1) m.fitBounds(pts, { padding: [40, 40] });
          m.invalidateSize();
          setTimeout(() => {
            try {
              m.invalidateSize();
              if (pts.length > 1) m.fitBounds(pts, { padding: [40, 40] });
              else m.setView([v.lat, v.lng], 16);
            } catch (e) {
            }
          }, 350);
          w.addEventListener("hidden.bs.modal", () => m.remove(), { once: true });
        });
      }
    }
  );
}
function openVisitMap(v) {
  if (!Number.isFinite(v.lat) || !Number.isFinite(v.lng)) {
    toast2("No location was recorded for this visit.", "err");
    return;
  }
  modal("Sernova map", `<div style="max-height:calc(100vh - 190px);overflow:auto"><div id="vm-map" style="height:520px;max-height:64vh;min-height:300px;border-radius:14px;background:#eef1f5"></div>
    <div class="mt-2 d-flex flex-wrap gap-2 justify-content-between align-items-center">
      <small class="text-secondary">${esc(v.doctorName || "")} · ${esc(fmtShortDate(v.dayKey))} ${fmtTime(v.deviceTime)}${Number.isFinite(v.accuracy) ? " · \xB1" + Math.round(v.accuracy) + " m" : ""}</small>
      <a class="btn btn-soft btn-sm" target="_blank" rel="noopener" href="${esc(mapsLink(v.lat, v.lng))}"><i class="bi bi-box-arrow-up-right ms-1"></i> Open in Google Maps</a>
    </div></div>`, {
    size: "modal-lg",
    onMount: (w) => {
      const vmFail = (box, msg) => {
        if (!box || !box.isConnected) return;
        if (box.querySelector(".map-fallback-frame")) return;
        const coord = `${v.lat.toFixed(5)}, ${v.lng.toFixed(5)}`;
        const open = `https://www.google.com/maps/search/?api=1&query=${v.lat},${v.lng}`;
        box.innerHTML = `<div class="map-fallback"><div class="map-fallback-bar"><i class="bi bi-map"></i><b>The interactive map could not load.</b><span>${esc(msg || "Check the connection.")}</span><span class="map-fallback-coord">${esc(coord)}</span><a class="btn btn-soft btn-sm" href="${open}" target="_blank" rel="noopener">Open in Google Maps</a></div><iframe class="map-fallback-frame" title="Map" loading="lazy" referrerpolicy="no-referrer-when-downgrade" src="https://maps.google.com/maps?q=${v.lat},${v.lng}&z=16&output=embed"></iframe></div>`;
      };
      const start2 = async () => {
        const box = w.querySelector("#vm-map");
        if (!box || !box.isConnected) return;
        const ready = await ensureLeaflet();
        if (!ready || !window.L) {
          vmFail(box, "The map library did not load on this device.");
          return;
        }
        const L2 = window.L;
        try {
          const m = L2.map(box, { zoomControl: true }).setView([v.lat, v.lng], 17);
          setTimeout(() => {
            try {
              m.invalidateSize();
            } catch (e) {
            }
          }, 200);
          const col = v.locationStatus === "mismatch" ? "#C62F3E" : v.locationStatus === "reference" ? "#C9A24B" : "#1E8E5A";
          L2.circle([v.lat, v.lng], { radius: Number.isFinite(v.accuracy) ? Math.max(8, v.accuracy) : 20, color: col, weight: 1, fillOpacity: 0.12 }).addTo(m);
          let mark;
          const who = v.repName || state.reps.get(v.repId)?.name || "Rep";
          setupMapStyle(L2, m, w, {
            draw: (style) => {
              mark?.remove();
              mark = namedRepMarker(L2, [v.lat, v.lng], who, { shape: style.rep, names: style.names }).addTo(m);
            },
            onError: (msg) => {
              try {
                box.insertAdjacentHTML("beforeend", `<div class="vm-note">${esc(msg || "Map tiles could not load on this connection.")}</div>`);
              } catch (e) {
              }
            }
          });
          setTimeout(() => {
            try {
              m.invalidateSize();
              m.setView([v.lat, v.lng], 17);
            } catch (e) {
            }
          }, 350);
          setTimeout(() => {
            try {
              if (!box.isConnected) return;
              if (box.querySelector(".leaflet-tile-loaded")) return;
              vmFail(box, "No map tiles arrived.");
            } catch (e) {
            }
          }, 3500);
          w.addEventListener("hidden.bs.modal", () => {
            try {
              m.remove();
            } catch (e) {
            }
          }, { once: true });
        } catch (e) {
          vmFail(box, e && e.message || "");
        }
      };
      setTimeout(start2, 120);
    }
  });
}
function exportOne(v, rows2) {
  return exportParts({ filename: `visit-${v.doctorName}-${v.dayKey}.xlsx`, parts: [{ name: "Visit", headers: ["Item", "Value"], rows: rows2 }] });
}

// dash-kpidetail.js
var ICONS = {
  reps: "bi-people",
  activeReps: "bi-person-check",
  doctors: "bi-person-vcard",
  planned: "bi-calendar-check",
  executed: "bi-check2-circle",
  overdue: "bi-alarm",
  rate: "bi-speedometer2",
  mismatch: "bi-geo-alt"
};
var TITLES2 = {
  reps: "Total reps",
  activeReps: "Active reps",
  doctors: "Total registered doctors",
  planned: "Planned visits",
  executed: "Completed visits",
  overdue: "Late visits",
  rate: "Plan completion rate",
  mismatch: "Location-mismatch visits"
};
var chip = (st4) => LOC_STATUS[st4]?.label ? `<span class="badge-soft b-${LOC_STATUS[st4].cls || "secondary"}">${esc(t(LOC_STATUS[st4].label))}</span>` : "";
var ini3 = (s) => (s || "?").trim().split(/\s+/).slice(0, 2).map((w) => w[0]).join("");
var emptyRow = (msg) => `<div class="empty"><i class="bi bi-inbox"></i>${esc(t(msg))}</div>`;
var REP_HUES = [212, 38, 152, 286, 8, 180, 330, 86];
function repColor(id) {
  let h = 0;
  const k = String(id || "?");
  for (let i = 0; i < k.length; i++) h = h * 31 + k.charCodeAt(i) >>> 0;
  return REP_HUES[h % REP_HUES.length];
}
function visitRow(v) {
  const kind = VISIT_KIND[v.kind] || "";
  const gps = v.accuracy != null ? `${v.accuracy} m` : "";
  return `<div class="kd-visit" style="--rc:${repColor(v.repId || v.repName)}">
    <div class="kd-visit-line">
      <span class="kd-tag kd-tag-rep"><i class="bi bi-person-badge"></i>${esc(t("Rep"))}</span>
      <span class="kd-av kd-av-rep" data-nt>${esc(ini3(v.repName))}</span>
      <b class="kd-nm">${esc(v.repName)}</b>
      <span class="kd-when">${esc(fmtShortDate(v.dayKey))} · ${fmtTime(v.deviceTime)}</span>
    </div>
    <div class="kd-visit-line">
      <span class="kd-tag kd-tag-doc"><i class="bi bi-person-vcard"></i>${esc(t("Doctor"))}</span>
      <span class="kd-av kd-av-doc" data-nt>${esc(ini3(v.doctorName))}</span>
      <b class="kd-nm">${esc(v.doctorName)}</b>
      <span class="kd-sub2">${esc([v.specialty, v.area].filter(Boolean).join(" · "))}</span>
    </div>
    <div class="kd-visit-foot">
      <span class="badge-soft b-navy">${esc(t(kind))}</span>
      ${chip(v.locationStatus)}
      ${v.lowAccuracy ? `<span class="badge-soft b-gold">${esc(t("Low accuracy"))}</span>` : ""}
    </div>
    <div class="kd-visit-meta">
      ${gps ? `<span class="kd-mini"><i class="bi bi-crosshair"></i> ${esc(t("GPS accuracy"))}: ${gps}</span>` : ""}
      ${v.refDistance != null ? `<span class="kd-mini"><i class="bi bi-geo"></i> ${esc(t("Distance"))}: ${fmtDist(v.refDistance)}</span>` : ""}
      <button class="btn btn-soft btn-sm ms-auto" data-vid="${v.id}">${esc(t("Visit details"))}</button>
    </div>
  </div>`;
}
function personRow({ name, sub, val: val3, icon = "bi-person", color = "navy", tag = "" }) {
  return `<div class="kd-row">
    <div class="kd-ic kd-${color}"><i class="bi ${icon}"></i></div>
    <div class="kd-main">
      ${tag ? `<span class="kd-tag kd-tag-${color}">${esc(t(tag))}</span>` : ""}
      <b>${esc(name)}</b>${sub ? `<div class="kd-sub">${sub}</div>` : ""}
    </div>
    ${val3 ? `<div class="kd-val">${val3}</div>` : ""}
  </div>`;
}
function openKpi(kind, ctx) {
  const { S: S7, f: f4, reps } = ctx;
  const inPeriod = `${esc(fmtShortDate(f4.from))} \u2014 ${esc(fmtShortDate(f4.to))}`;
  const scope = [f4.rep ? state.reps.get(f4.rep)?.name || f4.rep : t("All reps"), f4.area ? f4.area : t("All areas")].join(" · ");
  const doneSet = /* @__PURE__ */ new Set();
  S7.visits.forEach((v) => {
    if (v.planDate) doneSet.add(v.repId + "|" + v.planDate + "|" + v.doctorId);
  });
  let value = 0, html = "", sub = "", headers = [], rows2 = [];
  if (kind === "reps" || kind === "activeReps") {
    const list3 = reps.filter((r) => !f4.rep || r.id === f4.rep).map((r) => {
      const vs = S7.visits.filter((v) => v.repId === r.id);
      const last2 = vs.slice().sort((a, b) => (b.deviceTime || "").localeCompare(a.deviceTime || ""))[0];
      return { r, n: vs.length, last: last2 };
    }).filter((x3) => kind === "activeReps" ? x3.n > 0 : true).sort((a, b) => b.n - a.n);
    value = kind === "activeReps" ? S7.activeReps : list3.length;
    sub = kind === "activeReps" ? "Reps with at least one visit in this period" : "Reps registered in the system";
    headers = ["Rep", "Area", "Status", "Visits count", "Last visit"];
    rows2 = list3.map((x3) => [x3.r.name, x3.r.area || "\u2014", x3.r.status === "active" ? "Active" : "Suspended", x3.n, x3.last ? x3.last.dayKey : "\u2014"]);
    html = list3.length ? list3.map((x3) => personRow({
      name: x3.r.name,
      icon: "bi-person-badge",
      color: "navy",
      tag: "Rep",
      sub: `${esc(x3.r.area || "\u2014")} · ${esc(x3.r.status === "active" ? t("Active") : t("Suspended"))}${x3.last ? ` · ${esc(t("Last visit"))}: ${esc(fmtShortDate(x3.last.dayKey))}` : ""}`,
      val: `<b>${x3.n}</b><span>${esc(t("Visit"))}</span>`
    })).join("") : emptyRow("No data in this period");
  } else if (kind === "doctors") {
    const docs = collValues(state.doctors).filter((d) => repOk(f4, d) && (!f4.area || d.area === f4.area)).sort((a, b) => (a.name || "").localeCompare(b.name || "", "ar"));
    value = docs.length;
    sub = "doctor matching the filter";
    headers = ["Doctor", "Specialty", "Area", "Rep", "Visits count"];
    rows2 = docs.map((d) => [d.name, d.specialty || "\u2014", d.area || "\u2014", state.reps.get(d.repId)?.name || "Unassigned", S7.visits.filter((v) => v.doctorId === d.id).length]);
    html = docs.length ? docs.map((d) => personRow({
      name: d.name,
      icon: "bi-person-vcard",
      color: "gold",
      tag: "Doctor",
      sub: `${esc(d.area || "\u2014")}${d.specialty ? ` · ${esc(d.specialty)}` : ""}${d.repId ? ` · ${esc(t("Rep"))}: ${esc(state.reps.get(d.repId)?.name || "")}` : ""}`,
      val: `<b>${S7.visits.filter((v) => v.doctorId === d.id).length}</b><span>${esc(t("Visit"))}</span>`
    })).join("") : emptyRow("No doctors");
  } else if (kind === "planned") {
    const items = S7.items.slice().sort((a, b) => (a.dayKey || "").localeCompare(b.dayKey || ""));
    value = S7.planned;
    sub = "Plan item inside the period (approved or submitted plans)";
    headers = ["Date", "Rep", "Doctor", "Area", "Status"];
    rows2 = items.map((it) => {
      const ok = doneSet.has(`${it.repId}|${it.dayKey}|${it.doctorId}`);
      const late = !ok && it.dayKey < ctx.t;
      return [it.dayKey, it.repName || "", it.doctorName, it.area || "", ok ? "Done" : late ? "Late" : "Upcoming"];
    });
    html = items.length ? items.map((it) => {
      const ok = doneSet.has(`${it.repId}|${it.dayKey}|${it.doctorId}`);
      const late = !ok && it.dayKey < ctx.t;
      return `<div class="kd-visit">
        <div class="kd-visit-line">
          <span class="kd-tag kd-tag-rep"><i class="bi bi-person-badge"></i>${esc(t("Rep"))}</span>
          <span class="kd-av kd-av-rep" data-nt>${esc(ini3(it.repName))}</span><b class="kd-nm">${esc(it.repName || "\u2014")}</b>
          <span class="kd-when">${esc(fmtShortDate(it.dayKey))}</span>
        </div>
        <div class="kd-visit-line">
          <span class="kd-tag kd-tag-doc"><i class="bi bi-person-vcard"></i>${esc(t("Doctor"))}</span>
          <span class="kd-av kd-av-doc" data-nt>${esc(ini3(it.doctorName))}</span><b class="kd-nm">${esc(it.doctorName)}</b>
          <span class="kd-sub2">${esc(it.area || "")}</span>
        </div>
        <div class="kd-visit-foot"><span class="badge-soft b-${ok ? "success" : late ? "danger" : "secondary"}">${esc(t(ok ? "Done" : late ? "Late" : "Upcoming"))}</span></div>
      </div>`;
    }).join("") : emptyRow("No planned visits in this period");
  } else if (kind === "executed") {
    const vs = S7.visits.slice().sort((a, b) => (b.deviceTime || "").localeCompare(a.deviceTime || ""));
    value = S7.visits.length;
    const fromPlan = S7.visits.filter((v) => v.planDate).length;
    sub = S7.due ? `${S7.visits.length} visits recorded in the period · of them ${fromPlan} of ${S7.due} due plan items · unplanned visits count here as completed visits` : `${S7.visits.length} visits recorded in the period · no plan items are due in this period (the plan rate is calculated from plans only)`;
    headers = ["Date", "Time", "Rep", "Doctor", "Area", "Visit type", "Location status", "GPS accuracy (m)", "Distance (m)"];
    rows2 = vs.map((v) => [v.dayKey, fmtTime(v.deviceTime), v.repName, v.doctorName, v.area || "", VISIT_KIND[v.kind] || "", LOC_STATUS[v.locationStatus]?.label || "", v.accuracy ?? "", v.refDistance != null ? Math.round(v.refDistance) : ""]);
    html = vs.length ? vs.map(visitRow).join("") : emptyRow("No executed visits in this period");
  } else if (kind === "overdue") {
    const items = S7.overdue.slice().sort((a, b) => (a.dayKey || "").localeCompare(b.dayKey || ""));
    value = items.length;
    sub = "plan item whose day passed with no visit recorded";
    headers = ["Plan date", "Rep", "Doctor", "Area", "Days late"];
    rows2 = items.map((it) => [it.dayKey, it.repName || "", it.doctorName, it.area || "", Math.round((new Date(ctx.t) - new Date(it.dayKey)) / 864e5)]);
    html = items.length ? items.map((it) => `<div class="kd-visit">
        <div class="kd-visit-line"><span class="kd-tag kd-tag-rep"><i class="bi bi-person-badge"></i>${esc(t("Rep"))}</span>
          <span class="kd-av kd-av-rep" data-nt>${esc(ini3(it.repName))}</span><b class="kd-nm">${esc(it.repName || "\u2014")}</b>
          <span class="kd-when">${esc(fmtShortDate(it.dayKey))}</span></div>
        <div class="kd-visit-line"><span class="kd-tag kd-tag-doc"><i class="bi bi-person-vcard"></i>${esc(t("Doctor"))}</span>
          <span class="kd-av kd-av-doc" data-nt>${esc(ini3(it.doctorName))}</span><b class="kd-nm">${esc(it.doctorName)}</b>
          <span class="kd-sub2">${esc(it.area || "")}</span></div>
        <div class="kd-visit-foot"><span class="badge-soft b-danger">${esc(t("Late"))}</span></div></div>`).join("") : emptyRow("No late visits");
  } else if (kind === "rate") {
    value = S7.rate + "%";
    sub = S7.due ? `${S7.executed} plan items done out of ${S7.due} due \u2014 the rate is calculated from plan items only, not from unplanned visits` : 'No plan items are due in this period, so the rate shows 0% \u2014 recorded visits appear in the "Completed visits" card';
    headers = ["Rep", "Planned", "Due", "Done", "Rate %"];
    const per = reps.filter((r) => !f4.rep || r.id === f4.rep).map((r) => {
      const planned = S7.items.filter((i) => i.repId === r.id);
      const due = planned.filter((i) => i.dayKey <= ctx.t);
      const ex = due.filter((i) => doneSet.has(`${i.repId}|${i.dayKey}|${i.doctorId}`)).length;
      return { r, planned: planned.length, due: due.length, ex, pct: due.length ? Math.round(ex / due.length * 100) : 0 };
    }).sort((a, b) => b.pct - a.pct);
    rows2 = per.map((x3) => [x3.r.name, x3.planned, x3.due, x3.ex, x3.pct + "%"]);
    html = per.length ? per.map((x3) => `<div class="kd-row">
        <div class="kd-ic kd-gold"><i class="bi bi-speedometer2"></i></div>
        <div class="kd-main"><span class="kd-tag kd-tag-gold">${esc(t("Rep"))}</span><b>${esc(x3.r.name)}</b>
          <div class="kd-sub">${x3.ex} / ${x3.due} ${esc(t("executed of due"))} · ${esc(t("Planned"))}: ${x3.planned}</div>
          <div class="kd-prog"><i style="width:${x3.pct}%"></i></div></div>
        <div class="kd-val"><b>${x3.pct}%</b></div>
      </div>`).join("") : emptyRow("No plans in this period");
  } else if (kind === "mismatch") {
    const vs = S7.visits.filter((v) => v.locationStatus === "mismatch").sort((a, b) => (b.deviceTime || "").localeCompare(a.deviceTime || ""));
    value = vs.length;
    sub = "visit recorded far from the clinic location";
    headers = ["Date", "Time", "Rep", "Doctor", "Area", "Distance (m)", "GPS accuracy (m)"];
    rows2 = vs.map((v) => [v.dayKey, fmtTime(v.deviceTime), v.repName, v.doctorName, v.area || "", v.refDistance != null ? Math.round(v.refDistance) : "", v.accuracy ?? ""]);
    html = vs.length ? vs.map(visitRow).join("") : emptyRow("No mismatched visits");
  }
  const title = t(TITLES2[kind]);
  const head = `<div class="pm-head">
      <div class="pm-av kd-av"><i class="bi ${ICONS[kind]}"></i></div>
      <div class="pm-id">${kind === "executed" || kind === "mismatch" ? "" : `<div class="pm-name"><b>${esc(title)}</b></div>`}
        ${kind === "executed" || !sub ? "" : `<div class="pm-sub">${esc(sub)}</div>`}</div>
      <div class="pm-cnt"><b>${esc(String(value))}</b><span>${esc(t(kind === "rate" ? "Percent" : "Total"))}</span></div>
    </div>`;
  const bar = `<div class="kd-bar no-print">
      <button class="btn btn-soft btn-sm" id="kd-print" title="${esc(t("Print / PDF"))}" aria-label="${esc(t("Print / PDF"))}" style="padding-inline:10px"><i class="bi bi-printer" aria-hidden="true"></i></button>
      <button class="btn btn-soft btn-sm" id="kd-xls" title="${esc(t("Export Excel"))}" aria-label="${esc(t("Export Excel"))}" style="padding-inline:10px"><i class="bi bi-file-earmark-excel-fill" style="color:#1D6F42" aria-hidden="true"></i></button>
    </div>`;
  const api = modal(esc(title), head + bar + `<div class="pm-list">${html}</div>`, {
    size: "modal-lg",
    onMount: (wrap) => {
      wrap.querySelectorAll("[data-vid]").forEach((b) => {
        b.onclick = () => {
          const v = state.visits.find((x3) => x3.id === b.dataset.vid);
          if (v) {
            api.close();
            setTimeout(() => visitDetail(v), 250);
          }
        };
      });
      const part = { name: TITLES2[kind], headers, rows: rows2 };
      wrap.querySelector("#kd-print").onclick = () => printReport({ title: TITLES2[kind], sub: kind === "executed" ? "" : sub, meta: [periodLine(f4.from, f4.to), [f4.rep ? state.reps.get(f4.rep)?.name || f4.rep : "", f4.area || ""].filter(Boolean).join(" · ")].filter(Boolean), parts: [part], brand: state.branding });
      wrap.querySelector("#kd-xls").onclick = () => exportParts({ filename: `${TITLES2[kind]}-${f4.from}.xlsx`, parts: [part] });
    }
  });
}

// dash-page-overview.js
var f = newFilters("today");
var rangeKey = "";
var rangeVisits = null;
var rangePlans = null;
var rangeBusy = false;
var rangeErr = false;
var needDays = () => {
  const v = parseInt(localStorage.getItem("pt-need-days") || "14", 10);
  return v >= 1 && v <= 60 ? v : 14;
};
var dayDiff = (a, b) => Math.round((Date.UTC(+a.slice(0, 4), +a.slice(5, 7) - 1, +a.slice(8, 10)) - Date.UTC(+b.slice(0, 4), +b.slice(5, 7) - 1, +b.slice(8, 10))) / 864e5);
var ini4 = (n) => (n || "?").trim().split(/\s+/).slice(0, 2).map((w) => w[0]).join("");
var dayWord = (n) => isEn() ? n === 1 ? "1 day ago" : `${n} days ago` : n === 1 ? "1 day ago" : n === 2 ? "2 days ago" : n <= 10 ? `${n} days ago` : `${n} days ago`;
function drawNeed(host, t3, visitsSrc) {
  const N = needDays(), last2 = /* @__PURE__ */ new Map();
  (visitsSrc || state.visits).forEach((v) => {
    if (v.doctorId && (!last2.has(v.doctorId) || v.dayKey > last2.get(v.doctorId))) last2.set(v.doctorId, v.dayKey);
  });
  const list3 = collValues(state.doctors).filter((d) => repOk(f, d) && (!f.area || d.area === f.area)).map((d) => {
    const lv = last2.get(d.id) || "", days = lv ? dayDiff(t3, lv) : null;
    return { d, lv, days };
  }).filter((x3) => x3.days === null || x3.days > N).sort((a, b) => (b.days === null ? 1e6 : b.days) - (a.days === null ? 1e6 : a.days));
  host.querySelector("#nd-cnt").textContent = list3.length;
  const box = host.querySelector("#nd-list");
  box.innerHTML = list3.length ? list3.map((x3) => {
    const rep = state.reps.get(x3.d.repId), nm = rep ? rep.name : "Unassigned";
    const sev = x3.days === null || x3.days >= N * 2 ? "bad" : "warn";
    const sub = [x3.d.specialty, x3.d.area].filter(Boolean).join(" · ");
    return `<div class="ow-row ow-${sev}"><span class="ow-av" data-nt>${esc(ini4(x3.d.name))}</span>
      <div class="ow-main"><b>${esc(x3.d.name)}</b><small>${esc(sub)}</small></div>
      <div class="ow-rep"><i class="bi bi-person-badge"></i>${esc(nm)}</div>
      <div class="ow-end"><span class="ow-pill ow-p-${sev}">${x3.days === null ? "Never visited" : dayWord(x3.days)}</span><small>${x3.lv ? esc(fmtShortDate(x3.lv)) : "No visit recorded"}</small></div></div>`;
  }).join("") : `<div class="empty"><i class="bi bi-check2-circle"></i>${isEn() ? `All doctors were visited in the last ${N} days` : `All doctors were visited in the last ${N} days`}</div>`;
}
function drawToday(host, t3, visitsSrc) {
  const rows2 = (visitsSrc || state.visits).filter((v) => v.dayKey >= f.from && v.dayKey <= f.to && repOk(f, v) && (!f.area || v.area === f.area)).sort((a, b) => (b.deviceTime || "").localeCompare(a.deviceTime || ""));
  host.querySelector("#ac-cnt").textContent = rows2.length;
  const box = host.querySelector("#ac-list");
  box.innerHTML = rows2.length ? rows2.map((v) => {
    const ls = LOC_STATUS[v.locationStatus] || LOC_STATUS.pending;
    const sev = v.locationStatus === "matched" ? "on" : v.locationStatus === "mismatch" ? "bad" : "none";
    const kind = VISIT_KIND[v.kind] || VISIT_KIND.planned;
    const kc = v.kind === "unplanned" ? "warn" : v.kind === "late" ? "bad" : "mute";
    const lc = ls.cls === "success" ? "ok" : ls.cls === "danger" ? "bad" : ls.cls === "gold" ? "warn" : "mute";
    return `<div class="ow-row ow-${sev}"><span class="ow-av ow-av-rep" data-nt>${esc(ini4(v.repName))}</span>
      <div class="ow-main"><b><span class="kd-tag kd-tag-doc kd-tag-xs"><i class="bi bi-person-vcard"></i>${esc(t("Doctor"))}</span>${esc(v.doctorName || "\u2014")}</b><small><span class="kd-tag kd-tag-rep kd-tag-xs"><i class="bi bi-person-badge"></i>${esc(t("Rep"))}</span>${esc(v.repName || "")} · ${esc(v.area || "")}</small></div>
      <div class="ow-time"><i class="bi bi-clock"></i>${esc(fmtTime(v.deviceTime))}</div>
      <div class="ow-chips"><span class="ow-pill ow-p-${kc} sm">${esc(kind)}</span>${ls.label ? `<span class="ow-pill ow-p-${lc} sm">${esc(ls.label)}</span>` : ""}</div></div>`;
  }).join("") : `<div class="empty"><i class="bi bi-calendar-check"></i>No visits recorded today</div>`;
}
var ovFilter = { mgr: "" };
var dash_page_overview_default = {
  title: "Overview",
  render(host) {
    // 6.177: أي خطأ في الرسم يظهر كارت واضح بدل صفحة فاضية — والصفحة تفضل فيها سايدبار وهيدر
    try {
      dash_page_overview_default.renderInner(host);
    } catch (e) {
      console.error("Overview render failed:", e);
      try {
        const msg = String(e && e.message || e || "unknown error");
        host.innerHTML = pageHead("Overview", "", "") + `<div class="ov2-cards"><div class="ov2-card ov-err"><div class="ic i-red"><i class="bi bi-exclamation-triangle"></i></div><div class="v">!</div><div class="l">This screen could not be drawn</div><div class="sub">${esc(msg)}</div></div></div>`;
      } catch (e2) {
        try {
          host.innerHTML = `<div class="card-x"><div class="text-danger p-3">Overview failed: ${esc(String(e && e.message || e))}</div></div>`;
        } catch (e3) {
        }
      }
    }
  },
  renderInner(host) {
    const self = this;
    if (!isReady("reps", "doctors", "plans", "visits")) {
      host.innerHTML = skeleton(8);
      return;
    }
    const rk = f.from + "|" + f.to;
    if (f.from < state.cacheFrom && rangeKey !== rk) {
      host.innerHTML = pageHead("Performance summary", "") + `<div class="card-x"><div class="text-secondary">Loading history for ${esc(f.from)} to ${esc(f.to)}\u2026</div></div>`;
      if (!rangeBusy) {
        rangeBusy = true;
        const cp = clampRange(state.perms, "pages", "plans", f.from, f.to);
        f.from = cp.from;
        f.to = cp.to;
        Promise.all([visitsRange(f.from, f.to), plansRange(f.from, f.to)]).then(([vs, ps]) => {
          rangeVisits = vs || [];
          rangePlans = ps || [];
          rangeKey = rk;
          rangeErr = false;
        }).catch(() => {
          rangeErr = true;
          rangeKey = rk;
        }).then(() => {
          rangeBusy = false;
          try {
            self.render(host);
          } catch (e) {
          }
        });
      }
      return;
    }
    // 6.177: state.plans خريطة (Map) مش مصفوفة — plansSrc.filter() كان بيرمي
    // "TypeError: plansSrc.filter is not a function" في كل رسم، فالشاشة كانت تطلع فاضية.
    const asList = (v) => Array.isArray(v) ? v : v && typeof v.values === "function" ? [...v.values()] : [];
    const visitsSrc = asList(rangeKey === rk && rangeVisits ? rangeVisits : state.visits);
    const plansSrc = asList(rangeKey === rk && rangePlans ? rangePlans : state.plans);
    const t3 = today(), single = f.from === f.to;
    const lbl = single && f.from === t3 ? "Today" : "In period";
    const ttl = single && f.from === t3 ? "Today" : "Period";
    const reps = repsList();
    // 6.176: كل عدّاد في Overview بيتحسب على مناديب المدير المختار — مفيش رقم بيفلت من الفلتر
    const mgrScopeSet = (() => {
      if (!ovFilter.mgr) return null;
      const m = (state.managers || []).find((x3) => mgrKeyOf(x3.name) === mgrKeyOf(ovFilter.mgr) || S5(x3.id) === S5(ovFilter.mgr) || S5(x3.uid) === S5(ovFilter.mgr) || S5(managerValue(x3)) === S5(ovFilter.mgr));
      if (!m) return null;
      const set2 = new Set();
      reps.filter((r) => repManagerMatch(r, m)).forEach((r) => {
        [r.id, r.code, r.name, r.accountId, r.empId].forEach((v) => {
          if (S5(v)) {
            set2.add(S5(v));
            set2.add(S5(v).toUpperCase());
          }
        });
      });
      return set2;
    })();
    const inMgrScope = (row) => {
      if (!mgrScopeSet) return true;
      return [row && row.repId, row && row.repCode, row && row.repName, row && row.employeeId, row && row.code].map((v) => S5(v)).filter(Boolean).some((k) => mgrScopeSet.has(k) || mgrScopeSet.has(k.toUpperCase()));
    };
    const visitsScoped = mgrScopeSet ? visitsSrc.filter(inMgrScope) : visitsSrc;
    const plansScoped = mgrScopeSet ? plansSrc.filter(inMgrScope) : plansSrc;
    const S7 = summarize(plansScoped, visitsScoped, f.from, f.to, t3, f);
    const doctorsCount = collValues(state.doctors).filter((d) => repOk(f, d) && (!f.area || d.area === f.area) && inScope(d) && inMgrScope(d)).length;
    const rangeIsToday = f.from === t3 && f.to === t3;
    const suffix = rangeIsToday ? " · Today" : "";
    const unplanned = Math.max(0, S7.visitsCount - S7.plannedDone);
    const mgrList = state.managers || [];
    const mgrHit = ovFilter.mgr ? mgrList.find((m) => S5(managerValue(m)) === S5(ovFilter.mgr) || S5(m.id) === S5(ovFilter.mgr) || S5(m.uid) === S5(ovFilter.mgr) || S5(m.loginUid) === S5(ovFilter.mgr) || S5(m.code) === S5(ovFilter.mgr) || mgrKeyOf(m.name) === mgrKeyOf(ovFilter.mgr)) || null : null;
    const mgrName = mgrHit ? S5(mgrHit.name) || "All" : "All";
    const mgrObj = mgrHit;
    const nz = (v) => S5(v).trim().toLowerCase().replace(/\s+/g, " ");
    const mgrReps = (m) => {
      const ids = [].concat(m && m.repIds || [], m && m.reps || [], m && m.teamReps || []).map((x3) => S5(x3 && (x3.id || x3.code) || x3)).filter(Boolean);
      return ids;
    };
    // 6.165: مناديب المدير المختار بس. اللي مالوش مدير ما يظهرش تحت أي مدير.
    const mgrUid2 = S5(mgrObj && (mgrObj.loginUid || mgrObj.uid)) || (mgrObj && mgrObj.code ? S5(uidCache.get(String(mgrObj.code)) || "") : "");
    if (mgrObj && !mgrUid2 && mgrObj.code) {
      uidOf(mgrObj.code).then((u) => {
        if (u && S5(ovFilter.mgr) === S5(managerValue(mgrObj))) {
          try {
            self.render(host);
          } catch (e) {
          }
        }
      }).catch(() => {
      });
    }
    const mgrUidKeys = new Set([mgrUid2, S5(mgrObj && mgrObj.id), S5(mgrObj && mgrObj.uid), S5(mgrObj && mgrObj.code)].filter(Boolean).map(mgrKeyOf));
    const scopedReps = !ovFilter.mgr || !mgrObj ? reps : reps.filter((r) => {
      if (S5(r.managerId) && mgrUidKeys.has(mgrKeyOf(r.managerId))) return true;
      if (S5(r.managerCode) && mgrObj.code && mgrKeyOf(r.managerCode) === mgrKeyOf(mgrObj.code)) return true;
      return repManagerMatch(r, mgrObj);
    });
    const repOptions = ovFilter.mgr && mgrObj ? scopedReps : reps;
    const repsInScope = (ovFilter.mgr && mgrObj ? scopedReps : reps).filter((r) => !f.rep || r.id === f.rep);
    if (f.rep && !repOptions.some((r) => S5(r.id) === S5(f.rep))) f.rep = "";
    const cards2 = [
      { n: 1, c: "i-blue", i: "bi-people-fill", v: repsInScope.length, l: "Total reps", s: "in the selected manager" },
      { n: 2, c: "i-green", i: "bi-person-check-fill", v: S7.activeReps, l: "Active reps" + suffix, s: "reps with at least one visit" },
      { n: 3, c: "i-blue", i: "bi-journal-medical", v: doctorsCount, l: "Total registered doctors", s: "all doctors on the system" },
      { n: 4, c: "i-gold", i: "bi-calendar-check", v: S7.planned, l: "Planned visits" + suffix, s: "from the approved plans" },
      { n: 5, c: "i-green", i: "bi-check2-circle", v: S7.visitsCount, l: "Completed visits" + suffix, s: "recorded in the selected range" },
      { n: 6, c: "i-red", i: "bi-geo", v: S7.mismatch, l: "Location-mismatch visits", s: "recorded away from the clinic" },
      { n: 7, c: "i-gold", i: "bi-plus-circle", v: unplanned, l: "Unplanned visits", s: "visits with no plan for the day" }
    ];
    host.innerHTML = pageHead("Overview", "", lvClearBtn()) + `
      <div class="ov2-filters">
        <div class="f"><label>Manager</label>${picker({ id: "ov-mgr", cls: "ov-mgr-pk", items: mgrList.map((m) => ({ v: S5(m.name || m.id || managerValue(m)), label: m.name || "", sub: [m.code, m.team].filter(Boolean).join(" · ") })), value: S5(ovFilter.mgr), allLabel: "All managers", placeholder: "Search manager name or code" })}</div>
        <div class="f"><label>Rep</label>${picker({ id: "ov-rep", cls: "ov-rep-pk", items: repOptions.map((r) => ({ v: S5(r.id), label: r.name || "", sub: [r.code, r.area].filter(Boolean).join(" · ") })), value: S5(f.rep), allLabel: "All reps", placeholder: "Search rep name or code" })}</div>
        <div class="f"><label>From date</label><input type="date" id="ov-from" value="${esc(f.from)}"></div>
        <div class="f"><label>To date</label><input type="date" id="ov-to" value="${esc(f.to)}"></div>
        <div class="quick" id="ov-quick"><button type="button" data-q="today" class="${rangeIsToday ? "on" : ""}">Today</button><button type="button" data-q="week">Week</button><button type="button" data-q="month">Month</button></div>
      </div>
      ${ovFilter.mgr && mgrObj && !scopedReps.length ? `<div class="alert alert-warning py-2 small mb-2"><i class="bi bi-exclamation-triangle"></i> No rep is linked to <b>${esc(mgrName)}</b> in the data. Link the reps from Employees, or pick another manager.</div>` : ""}
      <div class="ov2-scope">
        <span>Manager <b>${esc(mgrName)}</b></span>
        <span>Reps <b>${repsInScope.length}</b></span>
        <span>Doctors <b>${doctorsCount}</b></span>
        <span>${esc(f.from)} &rarr; ${esc(f.to)}</span>
      </div>
      <div class="ov2-cards">
        ${cards2.map((c) => `<div class="ov2-card"><span class="n">${c.n}</span><div class="ic ${c.c}"><i class="bi ${c.i}"></i></div><div class="v">${esc(String(c.v))}</div><div class="l">${esc(c.l)}</div><div class="sub">${esc(c.s)}</div></div>`).join("")}
      </div>
`;
    const repaint = () => {
      try {
        self.render(host);
      } catch (e) {
      }
    };
    bindPicker(host, "ov-mgr", (v) => {
      ovFilter.mgr = v || "";
      f.rep = "";
      repaint();
    });
    bindPicker(host, "ov-rep", (v) => {
      f.rep = v || "";
      repaint();
    });
    const fromIn = $("#ov-from", host), toIn = $("#ov-to", host);
    if (fromIn) fromIn.onchange = () => {
      f.from = fromIn.value || f.from;
      if (f.to < f.from) f.to = f.from;
      repaint();
    };
    if (toIn) toIn.onchange = () => {
      f.to = toIn.value || f.to;
      if (f.to < f.from) f.from = f.to;
      repaint();
    };
    $$("#ov-quick [data-q]", host).forEach((b) => {
      b.onclick = () => {
        const k = b.dataset.q;
        const now = today();
        f.from = k === "today" ? now : k === "week" ? weekStartOf(now) : now.slice(0, 8) + "01";
        f.to = now;
        repaint();
      };
    });
  },
  destroy: destroyCharts
};

// dash-page-reps.js
var dash_page_reps_default = {
  title: "Reps",
  render(host) {
    if (!isReady("reps", "plans", "visits")) {
      host.innerHTML = skeleton(4);
      return;
    }
    if (state.reps.size === 0) {
      const canAdd = state.me?.role === "manager";
      host.innerHTML = pageHead("Reps", "No reps yet", canAdd ? `<button class="btn btn-gold px-3" id="r-add0"><i class="bi bi-person-plus ms-1"></i> Add the first rep</button>` : "") + `<div class="card-x"><div class="empty"><i class="bi bi-people"></i>No data yet \u2014 add your first rep and their data will appear here</div></div>`;
      if ($("#r-add0", host)) $("#r-add0", host).onclick = () => {
        location.hash = "#/rep-new";
      };
      return;
    }
    const t3 = today(), mo = t3.slice(0, 8) + "01";
    host.innerHTML = pageHead("Reps", `<span>${state.reps.size} reps</span> · <span>Tap any rep to open his full profile</span>`, `<div class="d-flex gap-2 no-print">${lvClearBtn()}<button class="btn btn-soft" id="r-print" title="Print / PDF" aria-label="Print / PDF" style="padding-inline:10px"><i class="bi bi-printer" aria-hidden="true"></i></button><button class="btn btn-soft" id="r-xls" title="Export to Excel" aria-label="Export to Excel" style="padding-inline:10px"><i class="bi bi-file-earmark-excel-fill" style="color:#1D6F42" aria-hidden="true"></i></button><button class="btn btn-soft" id="r-img" title="Report image" aria-label="Report image" style="padding-inline:10px"><i class="bi bi-image" aria-hidden="true"></i></button>${state.me?.role === "manager" ? `<button class="btn btn-gold px-3" id="r-add"><i class="bi bi-person-plus ms-1"></i> Add rep</button>` : ""}</div>`) + `<div class="card-x"><div class="lvfilters"><input id="r-q" class="form-control lvsearch" type="search" autocomplete="off" placeholder="Search name, code or anything\u2026"></div><div id="r-tbl"></div></div>`;
    const rows2 = repsList().map((r) => {
      const s = summarize(state.plans, state.visits, mo, t3, t3, { rep: r.id });
      return { r, rate: s.rate, visits: s.visits.length };
    });
    const norm8 = (v) => String(v || "").toLowerCase().replace(/[\u064B-\u0652\u0640]/g, "").replace(/[أإآٱ]/g, "\u0627").replace(/ى/g, "\u064A").replace(/ة/g, "\u0647").replace(/\s+/g, " ").trim();
    const hay = (x3) => norm8([x3.r.name, x3.r.code, x3.r.phone, x3.r.email, x3.r.area, x3.r.title].join(" "));
    const draw3 = (q2) => {
      const w = norm8(q2).split(" ").filter(Boolean);
      const list3 = w.length ? rows2.filter((x3) => {
        const h = hay(x3);
        return w.every((k) => h.indexOf(k) >= 0);
      }) : rows2;
      drawTable(list3);
    };
    const drawTable = (list3) => dataTable($("#r-tbl", host), [
      { t: "Rep", render: (x3) => `<span class="d-flex align-items-center gap-2">${repAvatar(x3.r, 38)}<span class="rep-name"><b>${esc(x3.r.name)}</b><br><small class="text-secondary rep-sub"><span>${esc(x3.r.phone || "")}</span><span class="rep-m2"><span>${esc(x3.r.title ? x3.r.title + " · " + (x3.r.area || "\u2014") : x3.r.area || "\u2014")}</span> · ${x3.visits} Visit</span></small></span></span>`, val: (x3) => x3.r.name },
      { t: "Code", cls: "c-code", render: (x3) => `<code>${esc(x3.r.code)}</code>`, val: (x3) => x3.r.code },
      { t: "Area", cls: "c-area", render: (x3) => esc(x3.r.area || "\u2014"), val: (x3) => x3.r.area || "" },
      { t: "Status", cls: "c-st", render: (x3) => x3.r.status === "active" ? '<span class="badge-soft b-success">Active</span>' : '<span class="badge-soft b-danger">Suspended</span>', val: (x3) => x3.r.status },
      { t: "Visits this month", cls: "c-vis", render: (x3) => x3.visits, val: (x3) => x3.visits },
      { t: "Achievement (month)", cls: "c-rate", render: (x3) => `<div class="progress" style="height:8px;min-width:90px"><div class="progress-bar bg-warning" style="width:${x3.rate}%"></div></div><small>${x3.rate}%</small>`, val: (x3) => x3.rate },
      { t: "", cls: "c-chev", render: () => `<i class="bi bi-chevron-left text-secondary"></i>` }
    ], list3, { onRow: (x3) => {
      location.hash = "#/rep/" + x3.r.id;
    } });
    draw3("");
    $("#r-q", host).oninput = (e) => draw3(e.target.value);
    const rPart = () => ({
      name: "Reps",
      headers: ["Rep", "Code", "Area", "Phone", "Status", "Visits this month", "Completion rate %"],
      rows: rows2.map((x3) => [x3.r.name, x3.r.code, x3.r.area || "", x3.r.phone || "", x3.r.status === "active" ? "Active" : "Suspended", x3.visits, x3.rate])
    });
    $("#r-print", host).onclick = () => printReport({ title: "Reps", sub: L(`${state.reps.size} reps`, `${state.reps.size} reps`), meta: [L(`Month to date ${t3}`, `Month to ${t3}`)], parts: [rPart()], brand: state.branding });
    $("#r-xls", host).onclick = () => exportParts({ filename: `${L("Reps", "reps")}-${t3}.xlsx`, parts: [rPart()] });
    const rImg = $("#r-img", host);
    if (rImg) rImg.onclick = () => openReportImage({ title: "Reps", sub: `${state.reps.size} reps`, meta: [t3], parts: [rPart()], brand: state.branding, filename: `reps-${t3}.png` });
    if ($("#r-add", host)) $("#r-add", host).onclick = () => {
      location.hash = "#/rep-new";
    };
  }
};

// dash-page-plans.js
var ws = null;
var STATUS = {
  draft: '<span class="badge-soft b-secondary">Draft with rep</span>',
  submitted: '<span class="badge-soft b-gold">Waiting your approval</span>',
  approved: '<span class="badge-soft b-success">Approved</span>'
};
var stHtml = (p) => p?.partiallyApproved && p.status !== "approved" ? '<span class="badge-soft b-gold">Partially approved</span>' : STATUS[p?.status] || STATUS.draft;
var dash_page_plans_default = {
  title: "Weekly plans",
  render(host) {
    if (!isReady("reps", "plans", "visits")) {
      host.innerHTML = skeleton(4);
      return;
    }
    const t3 = today();
    if (!ws) ws = weekStartOf(t3);
    const off = (v) => ["inactive", "stopped", "suspended", "disabled", "blocked", "paused", "off", "deleted"].includes(String(v || "").trim().toLowerCase());
    const weekPlans = [...state.plans.values()].filter((p) => p && p.weekStart === ws);
    const planRepIds = new Set(weekPlans.map((p) => String(p.repId || "")));
    const all = repsList();
    const seen = /* @__PURE__ */ new Set();
    const rows2 = all.filter((r) => !off(r.status) || planRepIds.has(String(r.id)) || planRepIds.has(String(r.accountId || ""))).map((r) => {
      seen.add(String(r.id));
      seen.add(String(r.accountId || ""));
      return { r, p: state.plans.get(`${r.id}_${ws}`) || weekPlans.find((p) => String(p.repId) === String(r.id)) || null };
    });
    for (const p of weekPlans) {
      const rid = String(p.repId || "");
      if (!rid || seen.has(rid)) continue;
      rows2.push({ r: { id: rid, name: p.repName || rid, code: p.repCode || "", status: "" }, p });
    }
    const appr = rows2.filter((x3) => x3.p?.status === "approved").length;
    const pend = rows2.filter((x3) => x3.p?.status === "submitted").length;
    host.innerHTML = `<div class="card-x"><div class="d-flex flex-wrap align-items-center gap-2 mb-3">
      <button class="btn btn-soft" id="w-prev"><i class="bi bi-chevron-right"></i></button>
      <h6 class="mb-0 mx-2">Week ${esc(fmtShortDate(ws))} - ${esc(fmtShortDate(addDays(ws, 6)))}</h6>
      <button class="btn btn-soft" id="w-next"><i class="bi bi-chevron-left"></i></button>
      <button class="btn btn-soft me-2" id="w-now">This week</button><button class="btn btn-soft no-print" id="w-print" title="Print / PDF" aria-label="Print / PDF" style="padding-inline:10px"><i class="bi bi-printer" aria-hidden="true"></i></button><button class="btn btn-soft no-print" id="w-xls" title="Export to Excel" aria-label="Export to Excel" style="padding-inline:10px"><i class="bi bi-file-earmark-excel-fill" style="color:#1D6F42" aria-hidden="true"></i></button>
      <button class="btn btn-gold no-print" id="w-approve-days" disabled title="Tick the days you approve, then press here">Approve selected days</button>
      <span class="badge-soft b-success me-auto">${appr} of ${rows2.length} Approved plan</span>
      ${pend ? `<span class="badge-soft b-gold">${pend} Pending approval</span>` : ""}</div><div id="p-tbl"></div></div>`;
    $("#w-prev", host).onclick = () => {
      ws = addDays(ws, -7);
      this.render(host);
    };
    $("#w-next", host).onclick = () => {
      ws = addDays(ws, 7);
      this.render(host);
    };
    $("#w-now", host).onclick = () => {
      ws = weekStartOf(t3);
      this.render(host);
    };
    const wkPart = () => ({
      name: "This week's plans",
      headers: ["Rep", "Status", "Visits count", "Submitted at"],
      rows: rows2.map((x3) => [
        x3.r.name,
        !x3.p ? "No plan sent" : x3.p.status === "approved" ? "Approved" : x3.p.status === "submitted" ? "Pending approval" : "Draft with rep",
        Object.values(x3.p?.days || {}).reduce((s2, a) => s2 + a.length, 0),
        x3.p?.submittedAt ? fmtTime(x3.p.submittedAt) : "\u2014"
      ])
    });
    $("#w-print", host).onclick = () => printReport({ title: "Weekly plans", sub: L(`Week ${fmtShortDate(ws)} to ${fmtShortDate(addDays(ws, 6))}`, `Week ${fmtShortDate(ws)} to ${fmtShortDate(addDays(ws, 6))}`), meta: [L(`${appr} of ${rows2.length} Approved plan`, `${appr} of ${rows2.length} plans approved`)], parts: [wkPart()], brand: state.branding });
    $("#w-xls", host).onclick = () => exportParts({ filename: `${L("plans", "plans")}-${ws}.xlsx`, parts: [wkPart()] });
    const count = (p) => p ? Object.values(p.days || {}).reduce((s, a) => s + a.length, 0) : 0;
    const stKey = (x3) => x3.p?.status || "none";
    const empOf2 = (r) => (asArray(ff.employees)).find((e) => String(e.code || "").toUpperCase() === String(r.code || "").toUpperCase()) || (asArray(ff.employees)).find((e) => String(e.name || "").trim().toLowerCase() === String(r.name || "").trim().toLowerCase()) || null;
    dataTable($("#p-tbl", host), [
      { t: "Employee", render: (x3) => `<b>${esc(x3.r.name)}</b><div class="small text-secondary">${esc(x3.r.code || "")}</div>`, val: (x3) => x3.r.name },
      { t: "Job title", render: (x3) => {
        const e = empOf2(x3.r);
        return e && e.title ? `<span class="ff-tag">${esc(e.title)}</span>` : "\u2014";
      }, val: (x3) => empOf2(x3.r)?.title || "" },
      { t: "Manager", render: (x3) => esc(empOf2(x3.r)?.manager || "\u2014"), val: (x3) => empOf2(x3.r)?.manager || "" },
      // عمود لكل يوم فيه تشيك بوكس: اعتماد أيام محددة من الجدول نفسه
      ...DAYS.map((d, i) => {
        const dk = planDayKey(ws, i);
        return {
          t: `${d.name.slice(0, 3)} <span class="hint">${esc(fmtShortDate(dk))}</span>`,
          cls: "plan-day-col",
          render: (x3) => {
            const list3 = x3.p?.days?.[d.key] || [];
            if (!x3.p || !list3.length) return '<span class="text-secondary">\u2014</span>';
            const apprDays = new Set(x3.p.approvedDays || []), apprVisits = new Set(x3.p.approvedVisitIds || []);
            const all2 = list3.every((v) => apprDays.has(dk) || apprVisits.has(`${dk}|${v.doctorId}`));
            const can3 = x3.p.status === "submitted" || x3.p.status === "approved";
            const back = (x3.p.rejectedDays || []).includes(d.key);
            const title = `${list3.length} visit${list3.length === 1 ? "" : "s"}${all2 ? " · approved" : ""}${back ? " · returned for editing" : ""}`;
            return `<input type="checkbox" class="plan-day-ck" data-plan="${esc(x3.p.id)}" data-day="${esc(d.key)}" ${all2 ? "checked" : ""} ${can3 ? "" : "disabled"} title="${esc(title)}" aria-label="Approve ${d.name}">`;
          }
        };
      }),
      { t: "Status", render: (x3) => !x3.p ? '<span class="badge-soft b-danger">Not submitted</span>' : stHtml(x3.p), val: stKey },
      { t: "Visits count", render: (x3) => count(x3.p), val: (x3) => count(x3.p) },
      { t: "Submitted at", render: (x3) => x3.p?.submittedAt ? fmtTime(x3.p.submittedAt) : "\u2014", val: (x3) => toDate(x3.p?.submittedAt)?.getTime() || 0 },
      { t: "", cls: "plan-actions", render: (x3) => {
        if (!x3.p) return "";
        const id = x3.p.id;
        let b = `<button class="btn btn-soft btn-sm" data-v="${id}" title="View the plan">View</button>`;
        if (x3.p.status === "submitted") b += `<button class="btn btn-gold btn-sm" data-a="${id}" title="Approve the plan"><i class="bi bi-check2"></i></button><button class="btn btn-soft btn-sm" data-o="${id}" title="Return for editing"><i class="bi bi-arrow-counterclockwise"></i></button>`;
        if (x3.p.status === "approved") b += `<button class="btn btn-soft btn-sm text-warning-emphasis" data-o="${id}" title="Reopen for editing"><i class="bi bi-arrow-counterclockwise"></i></button>`;
        if (state.me?.role !== "supervisor") b += `<button class="btn btn-soft btn-sm text-danger" data-d="${id}" data-n="${esc(x3.r.name)}"><i class="bi bi-trash"></i></button>`;
        return `<div class="rq-act plan-actions-row">${b}</div>`;
      } }
    ], rows2, { pageSize: 50 });
    const dayCks = () => [...host.querySelectorAll(".plan-day-ck")];
    const bulkBtn = $("#w-approve-days", host);
    const syncBulk = () => {
      if (!bulkBtn) return;
      const n = dayCks().filter((c) => c.checked).length;
      bulkBtn.disabled = !n;
      bulkBtn.textContent = n ? `Approve ${n} selected day${n === 1 ? "" : "s"}` : "Approve selected days";
    };
    $("#p-tbl", host).addEventListener("change", (e) => {
      if (e.target.closest(".plan-day-ck")) syncBulk();
    });
    if (bulkBtn) bulkBtn.onclick = async () => {
      const picked = dayCks().filter((c) => c.checked);
      if (!picked.length) return;
      const byPlan = /* @__PURE__ */ new Map();
      picked.forEach((c) => {
        if (!byPlan.has(c.dataset.plan)) byPlan.set(c.dataset.plan, /* @__PURE__ */ new Set());
        byPlan.get(c.dataset.plan).add(c.dataset.day);
      });
      const label = `Approve ${picked.length} day${picked.length === 1 ? "" : "s"} in ${byPlan.size} plan${byPlan.size === 1 ? "" : "s"}`;
      if (!await confirmBox(`${label}? The reps get a notification with what was approved.`, "Approve selected days")) return;
      let done = 0;
      for (const [pid, set] of byPlan) {
        try {
          await approvePlanSelection(pid, { days: [...set] });
          done++;
        } catch (x3) {
          toast2(errText(x3), "err");
        }
      }
      if (done) toast2(`${done} plan${done === 1 ? "" : "s"} updated`, "ok");
      this.render(host);
    };
    $("#p-tbl", host).addEventListener("click", async (e) => {
      const v = e.target.closest("[data-v]"), a = e.target.closest("[data-a]"), o = e.target.closest("[data-o]"), d = e.target.closest("[data-d]");
      if (v) show(state.plans.get(v.dataset.v), () => this.render(host));
      if (a) {
        const p = state.plans.get(a.dataset.a);
        if (await confirmBox(`Approve plan ${esc(p.repName)}? They get an instant notification that the plan is approved.`, "Approve")) {
          try {
            await approvePlan(p.id);
            toast2("Plan approved and rep notified", "ok");
          } catch (x3) {
            toast2(errText(x3), "err");
          }
        }
      }
      if (o) {
        const p = state.plans.get(o.dataset.o);
        if (!p || !["submitted", "approved"].includes(p.status)) return;
        const action = p.status === "submitted" ? "Return" : "Reopen";
        if (await confirmBox(`${action} plan ${esc(p.repName)} for editing? It goes back to draft at the rep and they get a notification.`, action)) {
          try {
            await reopenPlan(p.id);
            toast2("The plan is open for editing at the rep", "ok");
          } catch (x3) {
            toast2(errText(x3), "err");
          }
        }
      }
      if (d) {
        if (await confirmBox(`Delete plan ${esc(d.dataset.n)} for good? This cannot be undone.`, "Delete", true)) {
          try {
            await deletePlan(d.dataset.d);
            toast2("Plan deleted", "ok");
          } catch (x3) {
            toast2(errText(x3), "err");
          }
        }
      }
    });
  }
};
function show(p, refresh) {
  const done = doneKeySet(state.visits), t3 = today();
  const timeOf3 = (v) => {
    const d = toDate(v);
    return d ? fmtTime(d) : "\u2014";
  };
  const opened = p.openedAt ? timeOf3(p.openedAt) : "\u2014";
  const closed = p.closedAt ? timeOf3(p.closedAt) : p.submittedAt ? timeOf3(p.submittedAt) : "\u2014";
  const approvedDays = new Set(p.approvedDays || []);
  const approvedVisits = new Set(p.approvedVisitIds || []);
  const rejectedDays = new Set(p.rejectedDays || []);
  const rejectedVisits = new Set(p.rejectedVisitIds || []);
  const isVisitApproved = (wd, x3) => approvedDays.has(wd) || approvedVisits.has(`${wd}|${x3.doctorId}`);
  const canApprove = p.status === "submitted" || p.status === "approved";
  const shiftBox = (dk, shift) => {
    const f4 = p.shifts?.[dk]?.[shift] || {};
    return `<div class="small"><b>${shift}</b> start <b>${esc(fmtClock(f4.startTime) || "\u2014")}</b>${f4.startPoint ? ` · from ${esc(f4.startPoint)}` : ""}</div>`;
  };
  const dayVisits2 = (dk) => (state.visits || []).filter((v) => v.repId === p.repId && v.dayKey === dk && Number.isFinite(v.lat) && Number.isFinite(v.lng)).sort((a, b) => String(a.deviceTime || "").localeCompare(String(b.deviceTime || "")));
  const totalVisits = Object.values(p.days || {}).reduce((n, a) => n + a.length, 0);
  const body = `<div class="mb-2 d-flex flex-wrap gap-2 align-items-center">${stHtml(p)}
      <span class="badge-soft b-navy">Opened at ${esc(opened)}</span>
      <span class="badge-soft b-navy">Closed / submitted at ${esc(closed)}</span>
      <span class="badge-soft b-gold">${totalVisits} visits</span></div>
    ${(() => {
    const state2 = (dk, list3) => {
      const apprN = list3.filter((x3) => approvedDays.has(dk) || approvedVisits.has(`${dk}|${x3.doctorId}`)).length;
      if (rejectedDays.has(dk)) return { t: "Returned for editing", c: "b-danger" };
      if (apprN === list3.length) return { t: "Approved", c: "b-success" };
      if (apprN > 0) return { t: `Partially approved (${apprN}/${list3.length})`, c: "b-gold" };
      if (p.status === "draft") return { t: "Draft with rep", c: "b-secondary" };
      return { t: "Waiting approval", c: "b-gold" };
    };
    const rows2 = DAYS.map((d, i) => {
      const dk = planDayKey(p.weekStart, i), list3 = p.days?.[d.key] || [];
      if (!list3.length) return "";
      const st22 = state2(dk, list3);
      return `<tr><td><b>${d.name}</b> <small class="text-secondary">${esc(fmtShortDate(dk))}</small></td>
          <td><span class="badge-soft ${st22.c}">${st22.t}</span></td>
          <td>${list3.length}</td>
          <td>${esc(p.submittedAt ? timeOf3(p.submittedAt) : "\u2014")}</td>
          ${canApprove ? `<td class="text-end"><div class="plan-mini"><button class="btn btn-gold btn-sm" data-dayok="${esc(d.key)}"><i class="bi bi-check2"></i> Approve</button><button class="btn btn-soft btn-sm text-danger" data-dayno="${esc(d.key)}"><i class="bi bi-x"></i> Reject</button></div></td>` : ""}</tr>`;
    }).join("");
    return `<table class="table table-sm plan-days-tbl mb-3"><thead><tr><th>Day</th><th>Status</th><th>Visits count</th><th>Submitted at</th>${canApprove ? '<th class="text-end">Approve or reject</th>' : ""}</tr></thead><tbody>${rows2}</tbody></table>`;
  })()}
    <div class="row g-3 plan-week-grid">${DAYS.map((d, i) => {
    const dk = planDayKey(p.weekStart, i), L2 = p.days?.[d.key] || [];
    const actual = dayVisits2(dk);
    const distFor = (x3) => {
      const idx = actual.findIndex((v) => v.doctorId === x3.doctorId);
      if (idx <= 0) return "";
      const a = actual[idx - 1], b = actual[idx];
      const m = haversine(a.lat, a.lng, b.lat, b.lng);
      return Number.isFinite(m) ? `${(m / 1e3).toFixed(1)} km from the previous visit` : "";
    };
    const dayOpened = p.dayOpened && p.dayOpened[dk] ? timeOf3(p.dayOpened[dk]) : opened;
    const dayAll = L2.length && L2.every((x3) => isVisitApproved(d.key, x3));
    return `<div class="col-md-6 col-xl-4"><div class="daycol" data-day-box="${esc(d.key)}">
        <div class="d-flex align-items-start justify-content-between gap-2">
          <div><b>${d.name}</b> <small class="text-secondary">${esc(fmtShortDate(dk))}</small>
            <div class="small text-secondary">Opened ${esc(dayOpened)} · Closed ${esc(closed)}</div></div>
          <div class="text-end">
            ${L2.length && canApprove ? `<label class="plan-pick"><input type="checkbox" data-day="${esc(d.key)}" ${dayAll ? "checked" : ""}><span>Select day</span></label>` : ""}
            ${dayAll ? '<span class="badge-soft b-success d-block mt-1">Approved \u2713</span>' : ""}
          </div>
        </div>
        ${shiftBox(dk, "AM")}${shiftBox(dk, "PM")}
        ${L2.length ? L2.map((x3, n) => {
      const isDone2 = done.has(`${p.repId}|${dk}|${x3.doctorId}`);
      const dist = distFor(x3);
      const appr = isVisitApproved(d.key, x3);
      return `<div class="small mt-1 d-flex gap-2 align-items-start">
            ${canApprove ? `<input type="checkbox" class="plan-visit-ck" data-visit="${esc(d.key)}|${esc(x3.doctorId)}" data-day-of="${esc(d.key)}" ${appr ? "checked" : ""} aria-label="Approve this visit">` : ""}
            <div class="flex-grow-1">${n + 1}. ${esc(x3.doctorName)}${x3.area ? ` · ${esc(x3.area)}` : ""}${x3.shift ? ` · ${esc(x3.shift)}` : ""}
              ${appr ? '<span class="badge-soft b-success">Approved \u2713</span>' : ""}
              ${rejectedVisits.has(`${d.key}|${x3.doctorId}`) ? '<span class="badge-soft b-danger">Returned</span>' : ""}
              ${p.status !== "draft" && dk <= t3 ? isDone2 ? '<span class="badge-soft b-success">Done</span>' : dk < t3 ? '<span class="badge-soft b-danger">Late</span>' : "" : ""}
              ${dist ? `<div class="text-secondary" style="font-size:.72rem">${esc(dist)}</div>` : ""}</div>
            ${canApprove ? `<div class="plan-mini"><button class="btn btn-soft btn-sm" data-vok="${esc(d.key)}|${esc(x3.doctorId)}" title="Approve this visit"><i class="bi bi-check2"></i></button><button class="btn btn-soft btn-sm text-danger" data-vno="${esc(d.key)}|${esc(x3.doctorId)}" title="Return this visit"><i class="bi bi-x"></i></button></div>` : ""}
          </div>`;
    }).join("") : '<div class="small text-secondary">\u2014</div>'}
      </div></div>`;
  }).join("")}</div>`;
  const footer = canApprove ? `<div class="d-flex flex-wrap gap-2 align-items-center w-100">
        <span class="small text-secondary me-auto" id="plan-pick-count">No day or visit selected</span>
        <button class="btn btn-soft btn-sm px-3" data-bs-dismiss="modal">Close</button>
        <button class="btn btn-soft btn-sm px-3" id="plan-return">Return for editing</button>
        <button class="btn btn-soft btn-sm px-3 text-danger" id="plan-reject">Reject selected</button>
        <button class="btn btn-soft btn-sm px-3" id="plan-all">Approve all days</button>
        <button class="btn btn-gold btn-sm px-3" id="plan-approve">Approve selected</button>
      </div>` : `<button class="btn btn-soft px-3" data-bs-dismiss="modal">Close</button>`;
  modal(`plan ${esc(p.repName)}`, body, {
    size: "modal-lg",
    footer,
    onMount: (w, api) => {
      const cnt = w.querySelector("#plan-pick-count");
      const boxes = () => [...w.querySelectorAll("[data-visit]")];
      const dayBoxes = () => [...w.querySelectorAll("[data-day]")];
      const update = () => {
        if (!cnt) return;
        const nd = dayBoxes().filter((b) => b.checked).length;
        const nv = boxes().filter((b) => b.checked && !w.querySelector(`[data-day="${b.dataset.dayOf}"]`)?.checked).length;
        cnt.textContent = !nd && !nv ? "No day or visit selected" : `${nd ? `${nd} day${nd === 1 ? "" : "s"}` : ""}${nd && nv ? " + " : ""}${nv ? `${nv} visit${nv === 1 ? "" : "s"}` : ""} selected`;
      };
      dayBoxes().forEach((b) => b.onchange = () => {
        w.querySelectorAll(`[data-visit][data-day-of="${b.dataset.day}"]`).forEach((v) => {
          v.checked = b.checked;
        });
        update();
      });
      boxes().forEach((b) => b.onchange = () => {
        const day = w.querySelector(`[data-day="${b.dataset.dayOf}"]`);
        if (day) {
          const all2 = w.querySelectorAll(`[data-visit][data-day-of="${b.dataset.dayOf}"]`);
          day.checked = [...all2].every((x3) => x3.checked);
        }
        update();
      });
      update();
      const act = async (days, visits, label) => {
        if (!days.length && !visits.length) return toast2("Pick at least one day or visit first", "err");
        if (!await confirmBox(`${label}? The rep gets a notification with what was approved.`, label)) return;
        try {
          const res = await approvePlanSelection(p.id, { days, visits });
          api.close();
          toast2(res.all ? "Whole plan approved" : `${res.approved} of ${res.total} visits approved`, "ok");
          if (refresh) refresh();
        } catch (e) {
          toast2(e.message || errText(e), "err");
        }
      };
      const selDays = () => dayBoxes().filter((b) => b.checked).map((b) => b.dataset.day);
      const selVisits = () => boxes().filter((b) => b.checked && !w.querySelector(`[data-day="${b.dataset.dayOf}"]`)?.checked).map((b) => b.dataset.visit);
      const a = w.querySelector("#plan-approve");
      if (a) a.onclick = () => act(selDays(), selVisits(), "Approve selected");
      const all = w.querySelector("#plan-all");
      if (all) all.onclick = () => act(DAYS.filter((d) => (p.days?.[d.key] || []).length).map((d) => d.key), [], "Approve all days");
      const ret = w.querySelector("#plan-return");
      if (ret) ret.onclick = async () => {
        if (!await confirmBox("Return the plan to the rep for editing? It goes back to draft at the rep and they get a notification.", "Return for editing")) return;
        try {
          await reopenPlan(p.id);
          api.close();
          toast2("The plan is open for editing at the rep", "ok");
          if (refresh) refresh();
        } catch (e) {
          toast2(e.message || errText(e), "err");
        }
      };
      const rej = async (days, visits, label) => {
        if (!days.length && !visits.length) return toast2("Pick at least one day or visit first", "err");
        if (!await confirmBox(`${label}? It goes back to the rep for editing and they get a notification.`, label, true)) return;
        try {
          await rejectPlanSelection(p.id, { days, visits });
          api.close();
          toast2("Returned to the rep for editing", "ok");
          if (refresh) refresh();
        } catch (e) {
          toast2(e.message || errText(e), "err");
        }
      };
      const rj = w.querySelector("#plan-reject");
      if (rj) rj.onclick = () => rej(selDays(), selVisits(), "Reject selected");
      w.querySelectorAll("[data-dayok]").forEach((b) => {
        b.onclick = () => act([b.dataset.dayok], [], "Approve this day");
      });
      w.querySelectorAll("[data-dayno]").forEach((b) => {
        b.onclick = () => rej([b.dataset.dayno], [], "Reject this day");
      });
      w.querySelectorAll("[data-vok]").forEach((b) => {
        b.onclick = () => act([], [b.dataset.vok], "Approve this visit");
      });
      w.querySelectorAll("[data-vno]").forEach((b) => {
        b.onclick = () => rej([], [b.dataset.vno], "Reject this visit");
      });
    }
  });
}

// dash-page-visits.js
var f2 = newFilters("all");
var x = { text: "", loc: "", kind: "", vt: "", risk: "", manager: "" };
var riskPill = (r) => r.level === "suspect" ? `<span class="risk-pill"><i class="bi bi-exclamation-triangle-fill"></i> <span dir="ltr">Fake GPS visit</span><span class="risk-score">${r.score}</span></span>` : r.level === "check" ? `<span class="risk-pill warn"><i class="bi bi-exclamation-circle-fill"></i> Needs review<span class="risk-score">${r.score}</span></span>` : "";
var riskCell = (v) => {
  const r = v._risk || {};
  if (r.level === "check") return `<span class="row-flag warn" title="${esc(riskShort(r))}"><i class="bi bi-exclamation-circle-fill"></i></span>`;
  if (r.level !== "suspect") return "";
  const app2 = fakeAppOf(v), dev = mockDeviceOf(v), prov = fakeProviderOf(v), why = riskWhy(r, v);
  return `<span class="row-flag" title="${esc(why || riskShort(r))}"><i class="bi bi-exclamation-triangle-fill"></i></span>` + (dev ? `<div class="risk-app"><i class="bi bi-phone"></i> ${esc(dev)}</div>` : "") + (app2 ? `<div class="risk-app"><i class="bi bi-app-indicator"></i> ${esc(app2)}</div>` : "") + (prov ? `<div class="risk-app">${esc(prov)}</div>` : "") + (why ? `<div class="risk-why">${esc(why)}</div>` : "");
};
var reviewChip = (v) => v.review && REVIEW_STATUS[v.review.status] ? `<span class="badge-soft ${v.review.status === "approved" ? "b-success" : v.review.status === "rejected" ? "b-danger" : "b-gold"}" title="${esc(v.review.byName || "")}">${esc(REVIEW_STATUS[v.review.status])}</span>` : v._risk && (v._risk.level === "suspect" || v._risk.level === "check") ? `<span class="badge-soft b-secondary">Under review</span>` : `<span style="color:var(--mut)">\u2014</span>`;
var dash_page_visits_default = {
  title: "Visits log",
  async render(host) {
    if (!isReady("reps", "visits")) {
      host.innerHTML = skeleton(4);
      return;
    }
    const t3 = today();
    if (!state.managers.some((m) => managerValue(m) === x.manager)) x.manager = "";
    const extra = `<div><label>Location status</label>${picker({ id: "x-loc", value: x.loc, allLabel: "All location statuses", placeholder: "Search status", items: ["matched", "mismatch", "reference"].filter((k) => LOC_STATUS[k].label).map((k) => ({ v: k, label: LOC_STATUS[k].label })) })}</div>
      <div><label>Location risk</label>${picker({ id: "x-risk", value: x.risk, allLabel: "All location risks", placeholder: "Search risk", items: [{ v: "flagged", label: "Visits with a questioned location" }, { v: "suspect", label: "Questioned only" }, { v: "check", label: "Needs review" }] })}</div>
      <div><label>Visit type</label>${picker({ id: "x-kind", value: x.kind, allLabel: "All visit types", placeholder: "Search visit type", items: Object.entries(VISIT_KIND).map(([k, v]) => ({ v: k, label: v })) })}</div>
      <div><label>Single / Double</label>${picker({ id: "x-vt", value: x.vt, allLabel: "Single and double", placeholder: "Search", items: Object.entries(VISIT_TYPE).map(([k, v]) => ({ v: k, label: v })) })}</div>
      <div><label>Accompanying manager</label>${picker({ id: "x-manager", value: x.manager, allLabel: "All accompanying managers", placeholder: "Search manager", items: state.managers.map((m) => ({ v: managerValue(m), label: m.name, sub: m.code || "" })) })}</div>
      <div style="flex:2"><label>Search (doctor / notes / product)</label><input id="x-text" class="form-control" value="${esc(x.text)}"></div>`;
    host.innerHTML = filterBar({ reps: repsList(), areas: areasList(), f: f2, extra }) + `<div class="card-x"><div class="d-flex justify-content-between mb-2"><h6 id="v-h">Visits log</h6>
      <div class="d-flex gap-2 no-print"><button class="btn btn-soft" id="v-clear" title="Clear every filter on this screen"><i class="bi bi-funnel" aria-hidden="true"></i> Clear filters</button><button class="btn btn-soft" id="v-print" title="Print / PDF" aria-label="Print / PDF" style="padding-inline:10px"><i class="bi bi-printer" aria-hidden="true"></i></button><button class="btn btn-soft" id="v-exp" title="Export to Excel" aria-label="Export to Excel" style="padding-inline:10px"><i class="bi bi-file-earmark-excel-fill" style="color:#1D6F42" aria-hidden="true"></i></button></div></div><div id="v-tbl">${skeleton(2)}</div></div>`;
    bindFilters(host, f2, () => this.render(host), t3, weekStartOf);
    const vClear = $("#v-clear", host);
    if (vClear) vClear.onclick = () => {
      x = { text: "", loc: "", kind: "", vt: "", risk: "", manager: "" };
      Object.assign(f2, newFilters("all"));
      this.render(host);
    };
    bindPicker(host, "x-loc", (v) => {
      x.loc = v || "";
      draw3();
    });
    bindPicker(host, "x-risk", (v) => {
      x.risk = v || "";
      draw3();
    });
    bindPicker(host, "x-kind", (v) => {
      x.kind = v || "";
      draw3();
    });
    bindPicker(host, "x-vt", (v) => {
      x.vt = v || "";
      draw3();
    });
    bindPicker(host, "x-manager", (v) => {
      x.manager = v;
      draw3();
    });
    $("#x-text", host).oninput = (e) => {
      x.text = e.target.value;
      draw3();
    };
    const cv = clampRange(state.perms, "pages", "visits", f2.from, f2.to);
    f2.from = cv.from;
    f2.to = cv.to;
    const base = await visitsRange(f2.from, f2.to);
    let rows2 = [];
    // 6.163: device changes for the export/print parts (devChg2 is local to draw3)
    const devChgAll = deviceChanges(state.visits && state.visits.length ? state.visits : base);
    const draw3 = () => {
      const q2 = normText(x.text), manager = state.managers.find((m) => managerValue(m) === x.manager);
      const devChg2 = deviceChanges(state.visits && state.visits.length ? state.visits : base);
      rows2 = visitsIn(base, f2.from, f2.to, f2).map((v) => ({ ...v, _risk: riskForVisit(v, base, state.doctors.get(v.doctorId)?.refLocation) })).filter((v) => (!manager || managerOfVisit(manager, v)) && (!x.loc || v.locationStatus === x.loc) && (!x.kind || v.kind === x.kind) && (!x.vt || (v.visitType || "single") === x.vt) && (!x.risk || (x.risk === "flagged" ? v._risk.level === "suspect" || v._risk.level === "check" : v._risk.level === x.risk)) && (!q2 || normText([v.doctorName, v.notes, (v.products || []).join(" "), v.repName].join(" ")).includes(q2)));
      dataTable($("#v-tbl", host), [
        {
          t: "Risk",
          render: (v) => riskCell(v),
          val: (v) => (v._risk.level === "suspect" ? 2 : v._risk.level === "check" ? 1 : 0) * 1e15 + (Date.parse(v.deviceTime || "") || 0)
        },
        { t: "Date", render: (v) => esc(fmtShortDate(v.dayKey)), val: (v) => v.dayKey + (v.deviceTime || ""), descFirst: true },
        { t: "Time", render: (v) => fmtTime(v.deviceTime), val: (v) => v.deviceTime || "" },
        { t: "Rep", render: (v) => whoRepT(v.repName), val: (v) => v.repName },
        { t: "Doctor", render: (v) => whoDocT(v.doctorName, v.specialty || ""), val: (v) => v.doctorName },
        { t: "Area", render: (v) => esc(v.area), val: (v) => v.area },
        { t: "Status", render: (v) => `<span class="badge-soft b-navy">${VISIT_KIND[v.kind]}</span>`, val: (v) => v.kind },
        { t: "Single/Double", render: (v) => v.visitType === "double" ? `<span class="badge-soft b-gold">Double${v.withManager ? " · " + esc(v.withManager) : ""}</span>` : "Single", val: (v) => v.visitType || "single" },
        { t: "Location", render: (v) => locBadge(v) + (riskPill(v._risk) ? `<div class="mt-1">${riskPill(v._risk)}</div>` : "") + (riskShort(v._risk) && v._risk.level !== "unknown" ? `<span class="risk-why">${esc(riskShort(v._risk))}</span>` : "") + (v._risk.level === "unknown" ? `<span class="risk-why" style="color:var(--mut)">No location data</span>` : ""), val: (v) => v._risk.score },
        { t: "GPS accuracy", render: (v) => (v.accuracy ?? "\u2014") + " m", val: (v) => v.accuracy },
        { t: "Distance from clinic", render: (v) => fmtDist(v.refDistance), val: (v) => v.refDistance ?? -1 },
        { t: "Review", render: (v) => reviewChip(v), val: (v) => v.review && v.review.status || "" },
        { t: "Products", render: (v) => esc((v.products || []).join(", ")) || "\u2014" },
        { t: "Samples", render: (v) => esc((v.samples || []).join(", ")) || "\u2014" },
        { t: "Notes", render: (v) => `<span title="${esc(v.notes)}">${esc((v.notes || "").slice(0, 40))}${(v.notes || "").length > 40 ? "\u2026" : ""}</span>` },
        { t: "", render: (v) => `<a class="btn btn-soft btn-sm" target="_blank" rel="noopener" href="${mapsLink(v.lat, v.lng)}"><i class="bi bi-box-arrow-up-right"></i></a>${state.me?.role === "supervisor" ? "" : ` <button class="btn btn-soft btn-sm text-danger" data-del="${v.id}"><i class="bi bi-trash"></i></button>`}` }
      ], rows2, {
        search: false,
        onRow: (v) => visitDetail(v, () => this.render(host)),
        // v6.53: الافتراضي الأحدث للأقدم، والسهم فوق عمود التاريخ هو اللي بيقلب الترتيب
        sortIdx: 1,
        sortDir: -1,
        rowCls: (v) => v._risk.level === "suspect" ? "risk-row" : v._risk.level === "check" ? "risk-row-check" : "",
        bulk: {
          noun: "visits",
          confirmNoun: "Visits",
          one: "one visit",
          idOf: (v) => v.id,
          warn: "The visit is deleted permanently and cannot be undone.",
          onDelete: async (picked) => {
            for (const v of picked) await deleteVisit(v.id);
          },
          reload: () => this.render(host),
          errText
        }
      });
      $("#v-tbl", host).onclick = async (e) => {
        const d = e.target.closest("[data-del]");
        if (!d) return;
        const v = rows2.find((x3) => x3.id === d.dataset.del);
        if (!v) return;
        if (await confirmBox(`Delete visit ${esc(v.doctorName)} dated ${esc(fmtShortDate(v.dayKey))} permanently?`, "Delete", true)) {
          try {
            await deleteVisit(v.id);
            rows2 = rows2.filter((x3) => x3.id !== v.id);
            draw3();
            toast2("Visit deleted", "ok");
          } catch (x3) {
            toast2(errText(x3), "err");
          }
        }
      };
      const flagged = rows2.filter((v) => v._risk.level === "suspect" || v._risk.level === "check").length;
      $("#v-h", host).innerHTML = `${t("Visits log")} (${rows2.length})${flagged ? ` \u2014 ${t("of which")} <span style="color:var(--bad)">${flagged} ${t("have a suspected location")}</span>` : ""}`;
    };
    draw3();
    const vPart = () => ({
      name: "Visits",
      headers: ["Date", "Time", "Rep", "Doctor", "Area", "Visit type", "Single/Double", "Accompanying manager", "Location status", "GPS accuracy (m)", "Distance from clinic (m)", "Location risk", "Risk score", "Reason for flag", "Review status", "Products", "Samples", "Notes", "Latitude", "Longitude"],
      rows: rows2.map((v) => [v.dayKey, fmtTime(v.deviceTime), v.repName, v.doctorName, v.area, VISIT_KIND[v.kind], VISIT_TYPE[v.visitType] || VISIT_TYPE.single, v.withManager || "", LOC_STATUS[v.locationStatus]?.label, v.accuracy, v.refDistance ?? "", v._risk.label, v._risk.score, (v._risk.flags || []).map((f4) => f4.label).join(" | "), v.review && REVIEW_STATUS[v.review.status] || "Under review", (v.products || []).join(", "), (v.samples || []).join(", "), v.notes, v.lat, v.lng])
    });
    $("#v-exp", host).onclick = () => exportParts({ filename: `${L("visits-log", "visits-log")}-${f2.from}-${f2.to}.xlsx`, parts: [vPart()] });
    const vPrintPart = () => ({
      name: "Visits",
      headers: ["Date", "Time", "Rep", "Doctor", "Area", "Visit type", "Location status", "GPS accuracy (m)", "Distance (m)", "Products", "Notes"],
      rows: rows2.map((v) => [v.dayKey, fmtTime(v.deviceTime), v.repName, v.doctorName, v.area, VISIT_KIND[v.kind], LOC_STATUS[v.locationStatus]?.label, v.accuracy, v.refDistance ?? "", (v.products || []).join(", "), v.notes])
    });
    $("#v-print", host).onclick = () => printReport({
      title: "Visits log",
      meta: [periodLine(f2.from, f2.to), f2.rep ? state.reps.get(f2.rep)?.name || f2.rep : "", f2.area || "", `${rows2.length} Visit`].filter(Boolean),
      parts: [vPrintPart()],
      brand: state.branding
    });
  }
};

// dash-map-visit-details.js
var kinds = { planned: "Planned", unplanned: "Unplanned", late: "Late planned visit" };
var locations = { matched: "Matches reference", mismatch: "Outside reference area", reference: "Reference point recorded", missing: "No location recorded" };
var val2 = (v) => v || "\u2014";
var timeFmt = new Intl.DateTimeFormat("en-US", { hour: "numeric", minute: "2-digit", hour12: true });
var dateFmt = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "long", year: "numeric" });
var chip2 = (cls, icon, label) => `<span class="track-detail-chip ${cls}"><i class="bi ${icon}" aria-hidden="true"></i>${esc(label)}</span>`;
var item = ([label, value]) => `<div><dt>${esc(label)}</dt><dd dir="auto" data-nt>${esc(value)}</dd></div>`;
function openMapVisitDetails(visit, number, origin) {
  if (!visit || document.querySelector(".track-visit-detail-modal.show")) return;
  const doctor = state.doctors.get(visit.doctorId);
  const repName = val2(visit.repName || state.reps.get(visit.repId)?.name), doctorName = val2(stripDr(visit.doctorName || doctor?.name || ""));
  const address = [...new Set([visit.area || doctor?.area, visit.address || doctor?.address].filter(Boolean))].join(" · ");
  const double = visit.visitType === "double", companion = double ? visit.withManager : "";
  const date = validDayKey(visit.dayKey) ? dateFmt.format(/* @__PURE__ */ new Date(`${visit.dayKey}T12:00:00`)) : "\u2014";
  const timestamp = toDate(visit.deviceTime) || toDate(visit.serverTime);
  const time = timestamp ? timeFmt.format(timestamp) : "\u2014";
  const source = visitSource(visit), platform = visit.platform || {}, version = visit.geo?.mock?.appVer;
  const app2 = source.app ? ["Android app", version].filter(Boolean).join(" · ") : platform.type === "android" ? "Android browser" : platform.type === "ios" ? "iPhone browser" : platform.type || platform.desc ? "Web browser" : "\u2014";
  const products = Array.isArray(visit.products) ? visit.products.filter(Boolean) : [];
  const summary = [["Visit time", time], ["Location reference", locations[visit.locationStatus] || "\u2014"], ["Visit type", kinds[visit.kind] || "\u2014"]];
  const device2 = visit.geo?.mock?.model;
  const server = toDate(visit.serverTime), sec = new Intl.DateTimeFormat("en-US", { day: "2-digit", month: "2-digit", year: "numeric", hour: "numeric", minute: "2-digit", second: "2-digit", hour12: true });
  const distance = visit.refDistance;
  const limit2 = Number.isFinite(visit.radius) ? visit.radius : 150;
  const attempts = Number.isFinite(visit.attempts) && visit.attempts > 0 ? ` (${visit.attempts} ${visit.attempts === 1 ? "attempt" : "attempts"})` : "";
  const detailType = double ? `Double · With manager: ${val2(companion)}` : "Single";
  const fields = [["Area", val2(visit.area)], ["Visit type", detailType], ["Date", date], ["Server time", server ? sec.format(server) : "\u2014"], ["App / device", device2 ? `${app2} · ${device2}` : app2], ["Distance from clinic", `${Number.isFinite(distance) ? Math.round(distance) + " m" : "\u2014"} (limit ${limit2} m)`], ["GPS accuracy", Number.isFinite(visit.accuracy) ? `${visit.accuracy} m${attempts}` : "\u2014"], ["Products", products.join(", ") || "\u2014"], ["Samples", Array.isArray(visit.samples) ? visit.samples.filter(Boolean).join(", ") || "\u2014" : "\u2014"], ["Notes", val2(visit.notes)]];
  const pairs = [["Visit number", Number.isFinite(number) ? String(number) : "\u2014"], ["Rep", repName], ["Doctor", doctorName], ["Area / street", val2(address)], ...summary, ...fields.map(([k, v]) => [k === "Visit type" ? "Single / double" : k, v])];
  const book = { name: "Visit details", headers: pairs.map(([label]) => label), rows: [pairs.map(([, value]) => value)] };
  const googleLink = mapsLink(visit.lat, visit.lng);
  const allowed = { print: can2("actions", "print"), export: can2("actions", "export") };
  const api = modal("Location details", `<article class="track-details" lang="en" dir="ltr">
    <div class="track-detail-hero"><span class="track-detail-num"><strong>${Number.isFinite(number) ? number : "\u2014"}</strong><small>Visit</small></span>
      <div class="track-detail-person">
        <div>${chip2("rep", "bi-person-badge", "Rep")} <strong dir="auto" data-nt>${esc(repName)}</strong>${double ? chip2("double", "bi-people", "Double visit") : ""}${companion ? `<span data-nt>${chip2("manager", "bi-person-check", companion)}</span>` : ""}</div>
        <div>${chip2("doctor", "bi-person-vcard", "Doctor")} <strong dir="auto" data-nt>${esc(doctorName)}</strong></div>
        ${address ? `<p dir="auto" data-nt><i class="bi bi-geo-alt" aria-hidden="true"></i> ${esc(address)}</p>` : ""}
      </div>
    </div>
    ${(() => {
    const risk = visit._risk || riskForVisit(visit, state.visits || [], doctor?.refLocation);
    if (!risk || !["suspect", "check"].includes(risk.level)) return "";
    const app3 = fakeAppOf(visit), prov = fakeProviderOf(visit), why = riskWhy(risk, visit);
    const dev = mockDeviceOf(visit), apps = mockAppsOf(visit), mk = visit.geo && visit.geo.mock;
    return `<div class="risk-banner${risk.level === "check" ? " warn" : ""}">
        <div class="rb-h"><i class="bi bi-exclamation-triangle-fill"></i> ${risk.level === "suspect" ? 'Visit location flagged for review <span dir="ltr">· Fake GPS visit</span>' : "Visit location needs review"}<span class="risk-score">Risk score ${risk.score} out of 100</span></div>
        ${mk ? `<div class="risk-dev">
          <span><i class="bi bi-shield-exclamation"></i><em>OS mock location flag</em><b>${mk.flag ? "Mocked fix reported" : "No mock flag reported"}</b></span>
          ${dev ? `<span><i class="bi bi-phone"></i><em>Device</em><b>${esc(dev)}</b></span>` : ""}
          ${app3 ? `<span><i class="bi bi-app-indicator"></i><em>Selected mock app</em><b>${esc(app3)}</b></span>` : ""}
          ${prov ? `<span><i class="bi bi-broadcast"></i><em>Provider</em><b>${esc(prov)}</b></span>` : ""}
          ${apps.length ? `<span><i class="bi bi-collection"></i><em>Known location-changing apps</em><b>${esc(apps.join(", "))}</b></span>` : ""}
        </div>` : ""}
        <ul>${(risk.flags || []).map((f4) => `<li>${esc(f4.label)}</li>`).join("")}</ul>
        ${why && !(risk.flags || []).some((f4) => f4.label === why) ? `<div class="risk-why">${esc(why)}</div>` : ""}
        <div class="risk-note"><i class="bi bi-info-circle ms-1"></i> These signs are not proof. Check with the rep before deciding.</div>
      </div>`;
  })()}
    <dl class="track-detail-summary">${summary.map(item).join("")}</dl>
    <div class="track-detail-columns"><div class="track-detail-record"><h6>Visit details</h6><dl>${fields.map(item).join("")}</dl></div>
    </div>
    ${allowed.export || allowed.print || googleLink ? `<div class="track-detail-actions no-print">
      ${allowed.export ? '<button type="button" class="btn btn-soft" data-track-excel title="Export to Excel" aria-label="Export to Excel" style="padding-inline:10px"><i class="bi bi-file-earmark-excel-fill" style="color:#1D6F42" aria-hidden="true"></i></button>' : ""}
      ${allowed.print ? '<button type="button" class="btn btn-soft" data-track-print title="Print / PDF" aria-label="Print / PDF" style="padding-inline:10px"><i class="bi bi-printer" aria-hidden="true"></i></button>' : ""}
      ${googleLink ? `<button type="button" class="btn btn-soft" data-track-open-map aria-expanded="false"><i class="bi bi-geo-alt" aria-hidden="true"></i> View on Sernova map</button><a class="btn btn-link btn-sm" href="${esc(googleLink)}" target="_blank" rel="noopener"><i class="bi bi-box-arrow-up-right" aria-hidden="true"></i> Open in Google Maps</a>` : ""}</div>` : ""}
    </article>`, {
    size: "track-visit-detail-dialog track-visit-detail-wide",
    onMount: (w) => {
      w.classList.add("track-visit-detail-modal");
      w.dir = "ltr";
      w.lang = "en";
      const label = `track-visit-title-${Math.random().toString(36).slice(2)}`;
      w.querySelector(".modal-title").id = label;
      w.setAttribute("aria-labelledby", label);
      const close = w.querySelector(".m-x");
      close.setAttribute("aria-label", "Close location details");
      close.title = "Close";
      w.addEventListener("hidden.bs.modal", () => {
        if ((origin?.element || origin)?.isConnected) (origin?.element || origin).focus({ preventScroll: true });
      });
      const openMap = w.querySelector("[data-track-open-map]"), mapSection = w.querySelector("[data-track-map]");
      let mini;
      const revealMap = async (scroll = true) => {
        if (!openMap) return;
        mapSection.hidden = false;
        openMap.setAttribute("aria-expanded", "true");
        if (mini) {
          mini.invalidateSize();
          if (scroll) mapSection.scrollIntoView({ block: "nearest" });
          return;
        }
        openMap.disabled = true;
        const status = w.querySelector("[data-track-map-status]"), box = mapSection.querySelector(".track-mini-map");
        status.textContent = "Loading map\u2026";
        const ready = await ensureLeaflet();
        if (!w.isConnected || !w.classList.contains("show")) return;
        openMap.disabled = false;
        if (!ready || !window.L) {
          status.textContent = "Could not load the map. Try again or open Google Maps.";
          return;
        }
        const L2 = window.L, coords = [visit.lat, visit.lng];
        mini = L2.map(box, { scrollWheelZoom: false }).setView(coords, 16);
        let repMark;
        setupMapStyle(L2, mini, mapSection, {
          draw: (style) => {
            repMark?.remove();
            repMark = namedRepMarker(L2, coords, repName, { shape: style.rep, names: style.names }).addTo(mini);
          },
          onError: () => {
            status.textContent = "Map tiles could not load.";
          },
          onReady: () => {
            status.textContent = "";
          }
        });
        if (scroll) mapSection.scrollIntoView({ block: "nearest" });
        mini.invalidateSize();
      };
      if (openMap) openMap.onclick = revealMap;
      w.addEventListener("hidden.bs.modal", () => mini?.remove(), { once: true });
      w.addEventListener("shown.bs.modal", () => revealMap(false), { once: true });
      const excel = w.querySelector("[data-track-excel]"), print = w.querySelector("[data-track-print]");
      if (excel) excel.onclick = async () => {
        excel.disabled = true;
        try {
          if (await exportParts({ filename: `visit-${visit.dayKey || "record"}-${number}.xlsx`, parts: [book], dir: "ltr" }) === "csv") toast2("Excel export unavailable. Downloaded CSV instead.", "inf");
        } catch (e) {
          toast2("Could not export this visit. Try again.", "err");
        } finally {
          excel.disabled = false;
        }
      };
      if (print) print.onclick = () => printReport({ title: "Location details", parts: [{ name: "Visit details", headers: ["Field", "Value"], rows: pairs }], brand: state.branding, page: "portrait", dir: "ltr", widths: [28, 72], lang: "en" });
    }
  });
  return api;
}

// shared-work-requests.js
init_shared_fb();
var REQUEST_COLLECTION = "employeeRequests";
var LEAVE_TYPES = ["Annual", "Emergency", "Sick", "Public", "Unpaid", "Instead of\u2026"];
var LEAVE_TYPE_CHOICES = ["Annual", "Emergency", "Sick", "Public", "Unpaid", "Instead of\u2026"];
var TIME_TYPES = ["AV action", "RTD", "Meeting", "Training", "Conference", "Travel", "Office work", "Health Day", "SAM", "Field work", "Other"];
var MAX_REQUEST_FILE = 225 * 1024;
function leaveTypesOf(branding, role = "") {
  const allowed = LEAVE_TYPE_CHOICES;
  const all = branding && Array.isArray(branding.leaveTypes) ? branding.leaveTypes.filter((t3) => t3 && String(t3.name || "").trim()) : [];
  const list3 = all.filter((t3) => allowed.includes(String(t3.name).trim())).filter((t3) => !role || !t3.who || t3.who === "all" || t3.who === role);
  return list3.length ? list3.map((t3) => String(t3.name).trim()) : LEAVE_TYPES.slice();
}
var valid = (lat, lng) => Number.isFinite(lat) && Number.isFinite(lng) && Math.abs(lat) <= 90 && Math.abs(lng) <= 180;
function pointOf(value) {
  if (value == null) return null;
  if (typeof value === "object" && valid(Number(value.lat), Number(value.lng))) return { lat: Number(value.lat), lng: Number(value.lng) };
  const parts = String(value).split(",");
  if (parts.length !== 2) return null;
  const lat = Number(parts[0].trim()), lng = Number(parts[1].trim());
  return valid(lat, lng) ? { lat, lng } : null;
}
function carPoints(rec) {
  if (!rec) return { from: null, to: null };
  const from = valid(Number(rec.fromLat), Number(rec.fromLng)) ? { lat: Number(rec.fromLat), lng: Number(rec.fromLng) } : pointOf(rec.from);
  const to = valid(Number(rec.toLat), Number(rec.toLng)) ? { lat: Number(rec.toLat), lng: Number(rec.toLng) } : pointOf(rec.to);
  return { from, to };
}
async function managerRequestRows(kind, legacyCollection = "settings", opts = {}) {
  const filters = [(0, shared_fb_exports.where)("kind", "==", kind)];
  if (opts.managerId) filters.push((0, shared_fb_exports.where)("managerId", "==", opts.managerId));
  const read2 = async (source, required) => {
    try {
      const result = await (0, shared_fb_exports.getDocs)((0, shared_fb_exports.query)((0, shared_fb_exports.collection)(db, source), ...filters));
      return result.docs.map((d) => ({ ...d.data(), id: d.id, source, rowKey: `${source}/${d.id}` }));
    } catch (e) {
      if (required) throw e;
      console.warn("legacy request read skipped:", source, e && e.code || e);
      return [];
    }
  };
  return (await Promise.all([read2(legacyCollection, false), read2(REQUEST_COLLECTION, true)])).flat();
}
var liveSubs = /* @__PURE__ */ new Set();
// 6.191: مستمع لكل فلتر لوحده. قبل كده أول صفحة كانت بتحدد فلتر المستمع الوحيد،
// فأي صفحة تانية (زي Customer Requests) كانت بتستنى تحديثات مش بتيجي، والصف الجديد
// ما كانش يظهر غير بعد refresh.
var liveMap = /* @__PURE__ */ new Map();
function watchRequests(fn, managerId = "") {
  const key = managerId ? String(managerId) : "";
  let entry = liveMap.get(key);
  if (!entry) {
    const subs = /* @__PURE__ */ new Set();
    const target = key
      ? (0, shared_fb_exports.query)((0, shared_fb_exports.collection)(db, REQUEST_COLLECTION), (0, shared_fb_exports.where)("managerId", "==", key))
      : (0, shared_fb_exports.collection)(db, REQUEST_COLLECTION);
    const fire = (err) => {
      subs.forEach((f) => {
        try {
          f(err);
        } catch (e) {
        }
      });
    };
    const unsub = (0, shared_fb_exports.onSnapshot)(target, () => fire(null), (e) => fire(e));
    entry = { subs, unsub };
    liveMap.set(key, entry);
  }
  entry.subs.add(fn);
  liveSubs.add(fn);
  return () => {
    const e2 = liveMap.get(key);
    liveSubs.delete(fn);
    if (!e2) return;
    e2.subs.delete(fn);
    if (!e2.subs.size) {
      e2.unsub();
      liveMap.delete(key);
    }
  };
}

// dash-page-map.js
var Leaflet = () => window.L;
var f3 = newFilters("today");
var managerFilter = "";
var focusRep = "";
var map = null;
var token = 0;
var PALETTE2 = ["#0d47a1", "#6a1b9a", "#00695c", "#e65100", "#ad1457", "#283593", "#2e7d32", "#00838f", "#4e342e"];
var repColor2 = /* @__PURE__ */ new Map();
function colorOf(rid) {
  if (!repColor2.has(rid)) repColor2.set(rid, PALETTE2[repColor2.size % PALETTE2.length]);
  return repColor2.get(rid);
}
var dash_page_map_default = {
  title: "Tracking map",
  async render(host) {
    if (!isReady("reps", "doctors", "visits", "plans")) {
      host.innerHTML = skeleton(2);
      return;
    }
    if (!await ensureLeaflet()) {
      host.innerHTML = `<div class="alert alert-danger">Could not load the map library. Check your connection and try again.</div>`;
      return;
    }
    const t3 = today();
    const manager = state.managers.find((m) => managerValue(m) === managerFilter);
    if (!manager) managerFilter = "";
    const extra = `<div><label>Accompanying manager</label>${picker({ id: "m-manager", value: managerFilter, allLabel: "All accompanying managers", placeholder: "Search manager", items: state.managers.map((m) => ({ v: managerValue(m), label: m.name, sub: m.code || "" })) })}</div>`;
    host.innerHTML = filterBar({ reps: repsList(), areas: areasList(), f: f3, extra }) + `
      <div class="map-sum" id="m-sum"></div>
      <div class="rep-strip" id="m-reps"></div>
      <div class="card-x">
        <div class="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-2">
          <small class="text-secondary">Numbered visits are connected in order. This is not live tracking.</small>
        </div>
        <div class="sernova-map-layout"><div class="map-wrap">${mapLegend()}<div id="map"></div><small id="m-map-status" role="status"></small>

        </div></div></div>`;
    bindFilters(host, f3, () => this.render(host), t3, weekStartOf);
    bindPicker(host, "m-manager", (v) => {
      managerFilter = v;
      this.render(host);
    });
    let trips = [];
    try {
      const repCode = String((state.reps.get(f3.rep) || {}).code || "").toUpperCase();
      const rows2 = await managerRequestRows("carexpense", "settings", { managerId: state.me?.role === "supervisor" ? state.uid : "" });
      trips = rows2.filter((r) => !f3.rep || r.repId === f3.rep || r.employeeId === f3.rep || repCode && String(r.code || "").toUpperCase() === repCode).filter((r) => !r.date || (!f3.from || r.date >= f3.from) && (!f3.to || r.date <= f3.to)).map((r) => ({ r, ...carPoints(r) })).filter((t4) => t4.from || t4.to);
    } catch (e) {
      trips = [];
    }
    const my = ++token;
    if (map) {
      map.remove();
      map = null;
    }
    map = Leaflet().map("map", { scrollWheelZoom: false, minZoom: 4, maxZoom: 19 });
    const cv3 = clampRange(state.perms, "pages", "visits", f3.from, f3.to);
    f3.from = cv3.from;
    f3.to = cv3.to;
    const base = await visitsRange(f3.from, f3.to);
    if (my !== token || !map) return;
    const vs = visitsIn(base, f3.from, f3.to, f3).filter((v) => !manager || managerOfVisit(manager, v));
    if (f3.rep) focusRep = f3.rep;
    else if (!vs.some((v) => v.repId === focusRep)) focusRep = "";
    const shown = vs.filter((v) => !focusRep || v.repId === focusRep);
    const matched = shown.filter((v) => v.locationStatus === "matched").length;
    const activeReps = new Set(shown.map((v) => v.repId)).size;
    $("#m-sum", host).innerHTML = `
      <div class="ms"><b>${shown.length}</b><span>visits in period</span></div>
      <div class="ms"><b>${matched}</b><span>Inside zone</span></div>
      <div class="ms"><b>${shown.length - matched}</b><span>Needs review</span></div>
      <div class="ms"><b>${activeReps}</b><span>Active rep</span></div>
      ${trips.length ? `<div class="ms"><b>${trips.length}</b><span>Car trips</span></div>` : ""}`;
    const repIds = [...new Set(vs.map((v) => v.repId))];
    const repsInFilter = repsList().filter((r) => !f3.rep || r.id === f3.rep);
    $("#m-reps", host).innerHTML = repIds.length ? repIds.map((rid) => {
      const r = state.reps.get(rid);
      const cnt = vs.filter((v) => v.repId === rid).length;
      return `<button class="rep-chip ${focusRep === rid ? "on" : ""}" data-r="${rid}"><span class="dot" style="background:${colorOf(rid)}"></span>${esc(r?.name || rid)}<small>${cnt} Visit</small></button>`;
    }).join("") : `<small class="text-secondary">No visits in this period${repsInFilter.length ? "" : ""}.</small>`;
    $("#m-reps", host).onclick = (e) => {
      const c = e.target.closest("[data-r]");
      if (!c) return;
      focusRep = focusRep === c.dataset.r ? "" : c.dataset.r;
      this.render(host);
    };
    let tracking;
    const draw3 = (appearance) => {
      tracking = drawTracking(Leaflet(), map, shown, appearance, {
        layer: tracking?.layer,
        repName: (id) => state.reps.get(id)?.name,
        onVisit: openMapVisitDetails
      });
    };
    const points = shown.filter((v) => Number.isFinite(v.lat) && Number.isFinite(v.lng)).map((v) => [v.lat, v.lng]);
    const latest = (f3.rep || focusRep) && state.visits.find((v) => v.repId === (f3.rep || focusRep) && Number.isFinite(v.lat) && Number.isFinite(v.lng));
    setTrackingViewport(map, `dashboard:${f3.from}:${f3.to}:${f3.rep || focusRep || "all"}`, points, latest ? [latest.lat, latest.lng] : null);
    drawCarTrips(trips);
    setupMapStyle(Leaflet(), map, host, { draw: draw3, onError: (msg) => {
      $("#m-map-status", host).textContent = msg || "Map tiles could not load.";
    }, onReady: () => {
      $("#m-map-status", host).textContent = "";
    } });
    if (!points.length && !trips.length) $("#m-reps", host).insertAdjacentHTML("beforeend", `<small class="text-secondary">${latest ? "No points for this period. Centered on the rep's last recorded visit." : "No recorded GPS points for this filter."}</small>`);
    const legend = $(".sernova-map-legend", host);
    if (legend && trips.length) legend.insertAdjacentHTML("beforeend", `<span><b style="--dot:#7b3fa0"></b> Car expense trip</span>`);
    function drawCarTrips(list3) {
      const Lf = Leaflet();
      if (!Lf || !map) return;
      const layer = Lf.layerGroup().addTo(map);
      const pin = (label, color) => Lf.divIcon({ className: "car-trip-pin", iconSize: [26, 26], iconAnchor: [13, 13], html: `<span style="--pin:${color}">${label}</span>` });
      for (const t4 of list3) {
        const r = t4.r;
        const title = `${r.employeeName || "Rep"} · ${r.date || ""}${r.km ? ` · ${r.km} km` : ""}${r.amount ? ` · ${Math.round(Number(r.amount)).toLocaleString("en-US")} EGP` : ""}`;
        if (t4.from && t4.to) Lf.polyline([[t4.from.lat, t4.from.lng], [t4.to.lat, t4.to.lng]], { color: "#7b3fa0", weight: 3, opacity: 0.85, dashArray: "7 6", interactive: false }).addTo(layer);
        const add = (pt, label, color, place) => {
          if (!pt) return;
          const m = Lf.marker([pt.lat, pt.lng], { icon: pin(label, color), title: `${label} · ${title}`, alt: `${label} ${title}`, riseOnHover: true }).addTo(layer);
          m.bindPopup(`<b>${esc(label)}</b> · ${esc(title)}<br><span class="small">${esc(place || "")}</span>`);
        };
        add(t4.from, "A", "#7b3fa0", r.from);
        add(t4.to, "B", "#c62f3e", r.to);
      }
    }
  },
  destroy() {
    if (map) {
      map.remove();
      map = null;
    }
  }
};

// dash-full-export.js
var COL = "settings";
var isTs = (v) => v && typeof v === "object" && (typeof v.seconds === "number" || typeof v.toDate === "function");
var tsText = (v) => {
  const d = typeof v.toDate === "function" ? v.toDate() : new Date((v.seconds || 0) * 1e3);
  if (!d || isNaN(d.getTime())) return "";
  return d.toLocaleDateString("en-GB", { year: "numeric", month: "2-digit", day: "2-digit" }) + " " + d.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit", hour12: true });
};
var MAX_CELL = 900;
var MAX_ROWS = 6e4;
var withTimeout = (pr, ms2, fallback) => Promise.race([
  Promise.resolve(pr).catch(() => fallback),
  new Promise((r) => setTimeout(() => r(fallback), ms2))
]);
var trim = (s) => s.length > MAX_CELL ? s.slice(0, MAX_CELL) + "\u2026" : s;
var plainOf = (v, depth = 0, seen = /* @__PURE__ */ new Set()) => {
  if (v == null) return "";
  if (depth > 3) return "\u2026";
  if (typeof v !== "object") return String(v);
  if (isTs(v)) return tsText(v);
  if (seen.has(v)) return "\u2026";
  seen.add(v);
  try {
    if (Array.isArray(v)) return v.slice(0, 60).map((x3) => plainOf(x3, depth + 1, seen)).join(", ");
    if (typeof v.path === "string" && typeof v.id === "string") return v.path;
    const out = {};
    Object.keys(v).slice(0, 40).forEach((k) => {
      const x3 = v[k];
      if (typeof x3 === "function") return;
      out[k] = typeof x3 === "object" && x3 !== null ? plainOf(x3, depth + 1, seen) : x3;
    });
    return JSON.stringify(out);
  } catch (e) {
    return "\u2026";
  }
};
var cellOf = (v) => {
  try {
    if (v == null) return "";
    if (typeof v === "number") return Number.isFinite(v) ? v : "";
    if (typeof v === "boolean") return v ? "Yes" : "No";
    if (isTs(v)) return tsText(v);
    if (typeof v === "object") return trim(plainOf(v));
    return trim(String(v));
  } catch (e) {
    return "\u2026";
  }
};
var enc = new TextEncoder();
var xesc = (s) => String(s).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\uFFFE\uFFFF]/g, "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&apos;" })[c]);
var XLSX_MAX_TEXT = 32767;
var colName = (i) => {
  let s = "", n = i + 1;
  while (n > 0) {
    const m = (n - 1) % 26;
    s = String.fromCharCode(65 + m) + s;
    n = Math.floor((n - 1) / 26);
  }
  return s;
};
var sheetNameSafe = (n, i) => (String(n || `Sheet${i + 1}`).replace(/[\\/?*\[\]:]/g, " ").replace(/\s+/g, " ").trim() || `Sheet${i + 1}`).slice(0, 31);
var CRC = (() => {
  const t3 = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 3988292384 ^ c >>> 1 : c >>> 1;
    t3[n] = c >>> 0;
  }
  return t3;
})();
var crc32 = (buf) => {
  let c = 4294967295;
  for (let i = 0; i < buf.length; i++) c = CRC[(c ^ buf[i]) & 255] ^ c >>> 8;
  return (c ^ 4294967295) >>> 0;
};
function zipStore(files) {
  const chunks = [], central = [];
  let offset = 0;
  const now = /* @__PURE__ */ new Date();
  const dosTime = (now.getHours() << 11 | now.getMinutes() << 5 | now.getSeconds() >> 1) & 65535;
  const dosDate = (now.getFullYear() - 1980 << 9 | now.getMonth() + 1 << 5 | now.getDate()) & 65535;
  for (const f4 of files) {
    const nameBuf = enc.encode(f4.name), data = f4.data, crc = crc32(data);
    const lh = new DataView(new ArrayBuffer(30));
    lh.setUint32(0, 67324752, true);
    lh.setUint16(4, 20, true);
    lh.setUint16(6, 0, true);
    lh.setUint16(8, 0, true);
    lh.setUint16(10, dosTime, true);
    lh.setUint16(12, dosDate, true);
    lh.setUint32(14, crc, true);
    lh.setUint32(18, data.length, true);
    lh.setUint32(22, data.length, true);
    lh.setUint16(26, nameBuf.length, true);
    lh.setUint16(28, 0, true);
    chunks.push(new Uint8Array(lh.buffer), nameBuf, data);
    const ch = new DataView(new ArrayBuffer(46));
    ch.setUint32(0, 33639248, true);
    ch.setUint16(4, 20, true);
    ch.setUint16(6, 20, true);
    ch.setUint16(8, 0, true);
    ch.setUint16(10, 0, true);
    ch.setUint16(12, dosTime, true);
    ch.setUint16(14, dosDate, true);
    ch.setUint32(16, crc, true);
    ch.setUint32(20, data.length, true);
    ch.setUint32(24, data.length, true);
    ch.setUint16(28, nameBuf.length, true);
    ch.setUint16(30, 0, true);
    ch.setUint16(32, 0, true);
    ch.setUint16(34, 0, true);
    ch.setUint16(36, 0, true);
    ch.setUint32(38, 0, true);
    ch.setUint32(42, offset, true);
    central.push(new Uint8Array(ch.buffer), nameBuf);
    offset += 30 + nameBuf.length + data.length;
  }
  const centralSize = central.reduce((s, b) => s + b.length, 0);
  const end = new DataView(new ArrayBuffer(22));
  end.setUint32(0, 101010256, true);
  end.setUint16(4, 0, true);
  end.setUint16(6, 0, true);
  end.setUint16(8, files.length, true);
  end.setUint16(10, files.length, true);
  end.setUint32(12, centralSize, true);
  end.setUint32(16, offset, true);
  end.setUint16(20, 0, true);
  const all = [...chunks, ...central, new Uint8Array(end.buffer)];
  const total = all.reduce((s, b) => s + b.length, 0);
  const out = new Uint8Array(total);
  let p = 0;
  for (const b of all) {
    out.set(b, p);
    p += b.length;
  }
  return out;
}
var STYLES = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
<fonts count="9">
<font><sz val="10"/><name val="Calibri"/></font>
<font><b/><sz val="10"/><color rgb="FFFFFFFF"/><name val="Calibri"/></font>
<font><b/><sz val="10"/><name val="Calibri"/></font>
<font><b/><sz val="18"/><color rgb="FFFFFFFF"/><name val="Calibri"/></font>
<font><b/><sz val="22"/><color rgb="FFFFFFFF"/><name val="Calibri"/></font>
<font><sz val="9"/><color rgb="FF555555"/><name val="Calibri"/></font>
<font><b/><sz val="12"/><color rgb="FF0F2440"/><name val="Calibri"/></font>
<font><u/><sz val="10"/><color rgb="FF1F4E79"/><name val="Calibri"/></font>
<font><sz val="9"/><color rgb="FFFFFFFF"/><name val="Calibri"/></font>
</fonts>
<fills count="8">
<fill><patternFill patternType="none"/></fill>
<fill><patternFill patternType="gray125"/></fill>
<fill><patternFill patternType="solid"><fgColor rgb="FF0F2440"/><bgColor indexed="64"/></patternFill></fill>
<fill><patternFill patternType="solid"><fgColor rgb="FFF2F5F9"/><bgColor indexed="64"/></patternFill></fill>
<fill><patternFill patternType="solid"><fgColor rgb="FF1F4E79"/><bgColor indexed="64"/></patternFill></fill>
<fill><patternFill patternType="solid"><fgColor rgb="FFBF8F00"/><bgColor indexed="64"/></patternFill></fill>
<fill><patternFill patternType="solid"><fgColor rgb="FF548235"/><bgColor indexed="64"/></patternFill></fill>
<fill><patternFill patternType="solid"><fgColor rgb="FF2E75B6"/><bgColor indexed="64"/></patternFill></fill>
</fills>
<borders count="2"><border><left/><right/><top/><bottom/><diagonal/></border>
<border><left style="thin"><color rgb="FFBFBFBF"/></left><right style="thin"><color rgb="FFBFBFBF"/></right><top style="thin"><color rgb="FFBFBFBF"/></top><bottom style="thin"><color rgb="FFBFBFBF"/></bottom><diagonal/></border></borders>
<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>
<cellXfs count="14">
<xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>
<xf numFmtId="0" fontId="1" fillId="2" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center" wrapText="1"/></xf>
<xf numFmtId="0" fontId="0" fillId="0" borderId="1" xfId="0" applyBorder="1" applyAlignment="1"><alignment vertical="top" wrapText="1"/></xf>
<xf numFmtId="0" fontId="0" fillId="3" borderId="1" xfId="0" applyFill="1" applyBorder="1" applyAlignment="1"><alignment vertical="top" wrapText="1"/></xf>
<xf numFmtId="0" fontId="3" fillId="2" borderId="0" xfId="0" applyFont="1" applyFill="1" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf>
<xf numFmtId="0" fontId="8" fillId="2" borderId="0" xfId="0" applyFont="1" applyFill="1" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf>
<xf numFmtId="0" fontId="4" fillId="4" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf>
<xf numFmtId="0" fontId="4" fillId="5" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf>
<xf numFmtId="0" fontId="4" fillId="6" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf>
<xf numFmtId="0" fontId="4" fillId="7" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf>
<xf numFmtId="0" fontId="5" fillId="3" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center" wrapText="1"/></xf>
<xf numFmtId="0" fontId="6" fillId="0" borderId="0" xfId="0" applyFont="1" applyAlignment="1"><alignment vertical="center"/></xf>
<xf numFmtId="0" fontId="7" fillId="0" borderId="0" xfId="0" applyFont="1" applyAlignment="1"><alignment vertical="center"/></xf>
<xf numFmtId="0" fontId="0" fillId="3" borderId="1" xfId="0" applyFill="1" applyBorder="1" applyAlignment="1"><alignment vertical="center" wrapText="1"/></xf>
</cellXfs>
<cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles>
</styleSheet>`;
function sheetXml(sheet) {
  const nc4 = Math.max(1, sheet.headers.length);
  const widths = sheet.headers.map((h, j) => {
    const lens = sheet.rows.slice(0, 200).map((r) => String(r[j] == null ? "" : r[j]).length);
    return Math.min(48, Math.max(10, String(h).length + 3, ...lens.map((l) => Math.min(l + 2, 48))));
  });
  const cols2 = widths.map((w, j) => `<col min="${j + 1}" max="${j + 1}" width="${w}" customWidth="1"/>`).join("");
  const head = sheet.headers.map((h, j) => `<c r="${colName(j)}1" s="1" t="inlineStr"><is><t xml:space="preserve">${xesc(h)}</t></is></c>`).join("");
  const body = sheet.rows.map((r, i) => {
    const rn = i + 2, style = i % 2 ? 3 : 2;
    const cells = r.map((v, j) => {
      const ref = `${colName(j)}${rn}`;
      if (v === "" || v == null) return `<c r="${ref}" s="${style}"/>`;
      if (typeof v === "number") return `<c r="${ref}" s="${style}"><v>${v}</v></c>`;
      return `<c r="${ref}" s="${style}" t="inlineStr"><is><t xml:space="preserve">${xesc(v)}</t></is></c>`;
    }).join("");
    return `<row r="${rn}">${cells}</row>`;
  }).join("");
  const last2 = `${colName(nc4 - 1)}${sheet.rows.length + 1}`;
  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">
<sheetPr><tabColor rgb="FF${sheet.color}"/><pageSetUpPr fitToPage="1"/></sheetPr>
<dimension ref="A1:${last2}"/>
<sheetViews><sheetView rightToLeft="0" tabSelected="0" workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/><selection pane="bottomLeft" activeCell="A2" sqref="A2"/></sheetView></sheetViews>
<sheetFormatPr defaultRowHeight="15"/>
<cols>${cols2}</cols>
<sheetData><row r="1" ht="24" customHeight="1">${head}</row>${body}</sheetData>
<autoFilter ref="A1:${last2}"/>
<pageMargins left="0.3" right="0.3" top="0.45" bottom="0.45" header="0.2" footer="0.2"/>
<pageSetup paperSize="9" orientation="landscape" fitToWidth="1" fitToHeight="0"/>
</worksheet>`;
}
function dashboardXml(d) {
  const W = 8;
  const widths = [17, 17, 17, 17, 17, 17, 17, 17];
  const cols2 = widths.map((w, j) => `<col min="${j + 1}" max="${j + 1}" width="${w}" customWidth="1"/>`).join("");
  const merges = ["A1:H2", "A3:H3"];
  const rows2 = [];
  const cell2 = (ref, style, v, t3) => {
    if (v === "" || v == null) return `<c r="${ref}" s="${style}"/>`;
    if (typeof v === "number") return `<c r="${ref}" s="${style}"><v>${v}</v></c>`;
    return `<c r="${ref}" s="${style}" t="inlineStr"><is><t xml:space="preserve">${xesc(v)}</t></is></c>`;
  };
  rows2.push(`<row r="1" ht="34" customHeight="1">${cell2("A1", 4, d.title)}</row>`);
  rows2.push(`<row r="2" ht="18" customHeight="1">${cell2("A2", 4, "")}</row>`);
  rows2.push(`<row r="3" ht="20" customHeight="1">${cell2("A3", 5, d.subtitle)}</row>`);
  rows2.push(`<row r="5" ht="22" customHeight="1">${cell2("A5", 11, "Totals by section")}</row>`);
  const kpiStyles = [6, 7, 8, 9];
  d.kpis.forEach((k, i) => {
    const r = 6 + Math.floor(i / 4) * 2, c = 1 + i % 4 * 2;
    const a = colName(c - 1), b = colName(c);
    merges.push(`${a}${r}:${b}${r}`, `${a}${r + 1}:${b}${r + 1}`);
    if (!rows2.find((x3) => x3.startsWith(`<row r="${r}"`))) rows2.push(`<row r="${r}" ht="34" customHeight="1"></row>`);
    rows2.push(`<row r="${r + 1}" ht="20" customHeight="1">${cell2(`${a}${r + 1}`, 10, k.label)}</row>`);
    const idx = rows2.findIndex((x3) => x3.startsWith(`<row r="${r}"`));
    rows2[idx] = rows2[idx].replace("</row>", `${cell2(`${a}${r}`, kpiStyles[i % 4], k.value)}</row>`);
  });
  const linkRow0 = 6 + Math.ceil(d.kpis.length / 4) * 2 + 1;
  rows2.push(`<row r="${linkRow0}" ht="22" customHeight="1">${cell2(`A${linkRow0}`, 11, "Sheets in this file (click a name to open it)")}</row>`);
  const links = [];
  d.sheets.forEach((sh, i) => {
    const r = linkRow0 + 1 + i;
    merges.push(`A${r}:C${r}`, `D${r}:H${r}`);
    links.push({ ref: `A${r}`, location: `'${sh.name.replace(/'/g, "''")}'!A1` });
    rows2.push(`<row r="${r}" ht="19" customHeight="1">${cell2(`A${r}`, 12, sh.name)}${cell2(`D${r}`, 13, sh.desc)}</row>`);
  });
  const sorted = [...rows2].sort((a, b) => Number(a.match(/r="(\d+)"/)[1]) - Number(b.match(/r="(\d+)"/)[1])).join("");
  const hyper = links.length ? `<hyperlinks>${links.map((l) => `<hyperlink ref="${l.ref}" location="${xesc(l.location)}" display="${xesc(l.location.split("!")[0].replace(/'/g, ""))}"/>`).join("")}</hyperlinks>` : "";
  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">
<sheetPr><tabColor rgb="FF0F2440"/><pageSetUpPr fitToPage="1"/></sheetPr>
<sheetViews><sheetView rightToLeft="0" workbookViewId="0"><selection activeCell="A1" sqref="A1"/></sheetView></sheetViews>
<sheetFormatPr defaultRowHeight="15"/>
<cols>${cols2}</cols>
<sheetData>${sorted}</sheetData>
<mergeCells count="${merges.length}">${merges.map((m) => `<mergeCell ref="${m}"/>`).join("")}</mergeCells>
${hyper}
<pageMargins left="0.3" right="0.3" top="0.45" bottom="0.45" header="0.2" footer="0.2"/>
<pageSetup paperSize="9" orientation="portrait" fitToWidth="1" fitToHeight="0"/>
</worksheet>`;
}
function buildWorkbook(sheets, dash = null) {
  const files = [];
  const dashSheet = dash ? { name: "Dashboard", color: "0F2440", dash } : null;
  const all = dashSheet ? [dashSheet, ...sheets] : sheets;
  const names = all.map((s, i) => sheetNameSafe(s.name, i));
  const ct = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
<Default Extension="xml" ContentType="application/xml"/>
<Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>
<Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>
${all.map((s, i) => `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join("\n")}
</Types>`;
  const rels = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/>
</Relationships>`;
  const wbRels = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
${all.map((s, i) => `<Relationship Id="rId${i + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`).join("\n")}
<Relationship Id="rId${all.length + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>
</Relationships>`;
  const wb = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">
<workbookPr/>
<bookViews><workbookView activeTab="0" firstSheet="0"/></bookViews>
<sheets>${names.map((n, i) => `<sheet name="${xesc(n)}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join("")}</sheets>
</workbook>`;
  files.push({ name: "[Content_Types].xml", data: enc.encode(ct) });
  files.push({ name: "_rels/.rels", data: enc.encode(rels) });
  files.push({ name: "xl/workbook.xml", data: enc.encode(wb) });
  files.push({ name: "xl/_rels/workbook.xml.rels", data: enc.encode(wbRels) });
  files.push({ name: "xl/styles.xml", data: enc.encode(STYLES) });
  all.forEach((s, i) => {
    let xml;
    try {
      xml = s.dash ? dashboardXml(s.dash) : sheetXml(s);
    } catch (e) {
      console.warn("sheet xml failed:", s.name, e);
      xml = sheetXml({ name: s.name, headers: ["Note"], rows: [["This sheet could not be built"]], color: s.color || "BFBFBF" });
    }
    files.push({ name: `xl/worksheets/sheet${i + 1}.xml`, data: enc.encode(xml) });
  });
  return zipStore(files);
}
var KIND_SHEETS = [
  ["Leaves", "leave", "7030A0"],
  ["Time off territory", "timeoff", "9E480E"],
  ["Expenses", "expense", "C00000"],
  ["Car expenses", "carexpense", "A61C00"],
  ["Customer requests", "crequest", "00B0F0"],
  ["Events", "event", "FFC000"]
];
var nameOfRep = (id) => (state.reps.get(String(id || "")) || {}).name || "";
var nameOfDoctor = (id) => (state.doctors.get(String(id || "")) || {}).name || "";
var nameOfEmployee = (id) => ((asArray(ff.employees)).find((e) => String(e.id) === String(id || "")) || {}).name || "";
var titleCase = (v) => String(v == null ? "" : v).replace(/[_-]+/g, " ").replace(/\s+/g, " ").trim().replace(/^./, (c) => c.toUpperCase());
var dayText = (v) => {
  if (!v) return "";
  if (isTs(v)) return dateOf(v);
  {
    const tm = String(v).match(/Timestamp\(seconds=(\d+)/);
    if (tm) {
      const d2 = new Date(Number(tm[1]) * 1e3);
      if (!isNaN(d2.getTime())) {
        const p2 = (n) => String(n).padStart(2, "0");
        return d2.getFullYear() + "-" + p2(d2.getMonth() + 1) + "-" + p2(d2.getDate());
      }
    }
  }
  const m = String(v).match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!m) return String(v);
  return m[1] + "-" + m[2] + "-" + m[3];
};
var dateObjOf = (v) => {
  if (!v) return null;
  if (isTs(v)) {
    const d = typeof v.toDate === "function" ? v.toDate() : new Date((v.seconds || 0) * 1e3);
    return isNaN(d.getTime()) ? null : d;
  }
  const m = String(v).match(/^(\d{4})-(\d{2})-(\d{2})(?:[T ](\d{2}):(\d{2}))?/);
  if (m) {
    const d = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]), Number(m[4] || 0), Number(m[5] || 0));
    return isNaN(d.getTime()) ? null : d;
  }
  return null;
};
var dateOf = (v) => {
  const d = dateObjOf(v);
  if (!d) return dayText(v);
  const p = (n) => String(n).padStart(2, "0");
  return d.getFullYear() + "-" + p(d.getMonth() + 1) + "-" + p(d.getDate());
};
var timeOf = (v) => {
  const d = dateObjOf(v);
  if (!d) return "";
  const p = (n) => String(n).padStart(2, "0");
  return p(d.getHours()) + ":" + p(d.getMinutes());
};
var whenText = (v) => {
  const d = dateObjOf(v);
  return d ? `${dateOf(v)}, ${timeOf(v)}` : dayText(v);
};
var listText = (v) => {
  if (!v) return "";
  try {
    if (Array.isArray(v)) return v.map((x3) => x3 && typeof x3 === "object" ? x3.name || x3.productName || x3.title || "" : String(x3)).filter(Boolean).join(" · ");
    if (typeof v === "object") return Object.entries(v).map(([k, x3]) => `${k}: ${typeof x3 === "object" ? listText(x3) : x3}`).join(" · ");
    return String(v);
  } catch (e) {
    return "";
  }
};
function asArray(x) {
  try {
    if (!x) return [];
    if (Array.isArray(x)) return x;
    if (typeof x === "object") {
      if (typeof x.values === "function") return [...x.values()];
      return Object.values(x);
    }
    return [];
  } catch (e) {
    return [];
  }
}
function collValues(m) {
  return asArray(m);
}
function flattenRec(v, prefix, out, depth) {
  try {
    if (depth > 4 || v === void 0 || v === null) return;
    if (isTs(v)) {
      out[prefix] = v;
      return;
    }
    if (Array.isArray(v)) {
      if (v.some((x) => x && typeof x === "object")) return;
      out[prefix] = v.filter((x) => x !== null && x !== void 0 && typeof x !== "object").join(" · ");
      return;
    }
    if (typeof v === "object") {
      if (typeof v.latitude === "number" && typeof v.longitude === "number") {
        out[prefix] = v;
        return;
      }
      if (typeof v.path === "string") {
        out[prefix] = v;
        return;
      }
      const ks = Object.keys(v);
      if (!ks.length) return;
      ks.forEach((k) => flattenRec(v[k], prefix ? prefix + "." + k : k, out, depth + 1));
      return;
    }
    out[prefix] = v;
  } catch (e) {
  }
}
function flattenOne(r) {
  const out = {};
  flattenRec(r, "", out, 0);
  return out;
}
var TECH_KEYS = ["id", "_id", "docid", "uid", "authuid", "password", "pass", "pin", "hash", "salt", "token", "fcmtoken", "devicetoken", "loginindex", "schemaversion", "migratedat", "rev", "createdat", "updatedat", "createdby", "updatedby", "builtby", "builtat", "deviceid", "rowkey"];
var LABELS = { geo: "Location (lat, lng)", location: "Location (lat, lng)", dayKey: "Visit Date", deviceTime: "Visit Date", serverTime: "Visit Date", deviceTime: "Visit Date", dayKey: "Visit Date", planDate: "Plan Date", weekStart: "Week Start", repId: "Rep Name", doctorId: "Doctor Name", managerId: "Manager Name", teamId: "Team Name", productId: "Product Name", employeeId: "Employee Name", withManagerId: "Accompanying Manager", repName: "Rep Name", doctorName: "Doctor Name", managerName: "Manager Name", refDistance: "Distance (m)", accuracy: "Accuracy (m)", locationStatus: "Location Status", visitType: "Visit Type", approvedCount: "Approved", withManager: "With Manager", customerName: "Customer Name", employeeName: "Employee Name", eventDate: "Event Date", inviteeCount: "Invitees", costPerDoctor: "Cost per Doctor", totalCost: "Total Cost", rejectReason: "Reason", jobTitle: "Job Title", title: "Title", name: "Name", code: "Code", area: "Area", phone: "Phone", email: "Email", status: "Status", amount: "Amount", type: "Type", notes: "Notes", description: "Notes", frequency: "Frequency", specialty: "Specialty", governorate: "Governorate", brick: "Brick", address: "Address" };
function isTechKey(k) {
  const s = String(k || "");
  if (!s) return true;
  if (s.charAt(0) === "_") return true;
  const leaf = s.split(".").pop().toLowerCase();
  return TECH_KEYS.indexOf(leaf) >= 0;
}
function labelFor(k) {
  const s = String(k || "");
  if (LABELS[s]) return LABELS[s];
  const parts = s.split(".");
  const leaf = parts.pop();
  const human = (w) => String(w).replace(/([a-z0-9])([A-Z])/g, "$1 $2").replace(/^./, (c) => c.toUpperCase());
  if (LABELS[leaf]) return LABELS[leaf];
  if (parts.length) return human(parts[parts.length - 1]) + " " + human(leaf);
  return human(leaf);
}
function tsText2(v) {
  try {
    const d = typeof v.toDate === "function" ? v.toDate() : new Date((v.seconds || 0) * 1e3);
    if (!d || isNaN(d.getTime())) return "";
    const p = (n) => String(n).padStart(2, "0");
    return d.getFullYear() + "-" + p(d.getMonth() + 1) + "-" + p(d.getDate()) + " " + p(d.getHours()) + ":" + p(d.getMinutes());
  } catch (e) {
    return "";
  }
}
function lookupPerson(id) {
  const v = String(id == null ? "" : id);
  if (!v) return "";
  try {
    for (const r of state.reps.values()) {
      if (String(r.authUid || "") === v || String(r.uid || "") === v || String(r.id || "") === v) return r.name || "";
    }
  } catch (e) {
  }
  try {
    const e2 = asArray(ff.employees).find((x) => String(x.id || "") === v || String(x.authUid || "") === v || String(x.uid || "") === v);
    if (e2 && e2.name) return e2.name;
  } catch (e) {
  }
  try {
    const m = asArray(state.managers).find((x) => String(x.id || "") === v || String(x.uid || "") === v);
    if (m && m.name) return m.name;
  } catch (e) {
  }
  return "";
}
function looksLikeId(v) {
  const s = String(v == null ? "" : v);
  if (!s) return false;
  if (/\|d_/.test(s)) return true;
  if (/^d_/.test(s)) return true;
  if (/^[A-Za-z0-9_-]{18,}$/.test(s)) return true;
  return false;
}
function nameById(field, id) {
  const v = String(id == null ? "" : id);
  if (!v) return "";
  try {
    if (field === "repId") return (state.reps.get(v) || {}).name || "";
    if (field === "doctorId") return (state.doctors.get(v) || {}).name || "";
    if (field === "productId") return (state.products.get(v) || {}).name || "";
    if (field === "managerId") {
      const m = asArray(state.managers).find((x) => String(x.id || x.uid || "") === v);
      if (m) return m.name || "";
      const e = asArray(ff.managers).find((x) => String(x.id || "") === v);
      return (e && e.name) || "";
    }
    if (field === "teamId") {
      const t = asArray(ff.teams).find((x) => String(x.id || "") === v);
      return (t && t.name) || "";
    }
    if (field === "employeeId" || field === "withManagerId") {
      const e = asArray(ff.employees).find((x) => String(x.id || "") === v);
      return (e && e.name) || "";
    }
  } catch (e) {
  }
  return "";
}
function fmtCell(v, field) {
  try {
    if (v === void 0 || v === null) return "";
    const f4 = String(field || "");
    if (/Ids$/.test(f4)) return "";
    if (/By$/.test(f4)) return lookupPerson(v);
    if (/Id$/.test(f4) && f4 !== "id") {
      const nm = nameById(f4, v);
      return nm || "";
    }
    if (typeof v === "number") return isFinite(v) ? v : "";
    if (typeof v === "boolean") return v ? "Yes" : "No";
    if (typeof v === "string") return looksLikeId(v) ? "" : v;
    if (isTs(v)) return tsText2(v);
    if (Array.isArray(v)) return v.map((x) => x && typeof x === "object" ? "" : String(x)).filter(Boolean).join(" · ");
    if (typeof v === "object") {
      if (typeof v.latitude === "number" && typeof v.longitude === "number") return v.latitude.toFixed(6) + ", " + v.longitude.toFixed(6);
      if (typeof v.path === "string") return v.path.split("/").pop();
      return "";
    }
    return "";
  } catch (e) {
    return "";
  }
}
function dropEmptyColumns(sheet) {
  try {
    if (sheet.keepAll) return sheet;
    const keep = [];
    sheet.headers.forEach((h, j) => {
      const has = sheet.rows.some((r) => {
        const v = r[j];
        return v !== "" && v !== null && v !== void 0;
      });
      if (has) keep.push(j);
    });
    if (keep.length === sheet.headers.length) return sheet;
    return {
      name: sheet.name,
      color: sheet.color,
      kind: sheet.kind,
      kpis: sheet.kpis,
      headers: keep.map((j) => sheet.headers[j]),
      rows: sheet.rows.map((r) => keep.map((j) => r[j]))
    };
  } catch (e) {
    return sheet;
  }
}
function mappedAll(name, records, color, headers, rowFn) {
  let recs = [];
  try {
    recs = asArray(records).filter((r) => r && typeof r === "object").slice(0, MAX_ROWS);
  } catch (e) {
    recs = [];
  }
  let flat = [];
  try {
    flat = recs.map(flattenOne);
  } catch (e) {
    flat = recs.map(() => ({}));
  }
  const seen = /* @__PURE__ */ new Set();
  headers.forEach((h) => seen.add(h));
  const usedLabels = new Set(headers.map((h) => String(h).toLowerCase()));
  const extra = [];
  flat.forEach((f) => Object.keys(f).forEach((k) => {
    if (seen.has(k)) return;
    if (isTechKey(k)) return;
    const lb = String(labelFor(k)).toLowerCase();
    if (usedLabels.has(lb)) return;
    usedLabels.add(lb);
    seen.add(k);
    extra.push(k);
  }));
  extra.sort((a, b) => a.localeCompare(b));
  const allHeaders = headers.concat(extra.map(labelFor));
  const rows2 = recs.map((r, i) => {
    let base;
    try {
      base = (rowFn(r) || []).map(cellOf);
    } catch (e) {
      base = headers.map(() => "");
    }
    while (base.length < headers.length) base.push("");
    return base.concat(extra.map((k) => fmtCell(flat[i] ? flat[i][k] : "", k)));
  });
  return dropEmptyColumns({ name, headers: allHeaders, rows: rows2, color });
}
function mapped(name, records, color, headers, rowFn) {
  const keepIdx = headers.map((h, j) => j).filter((j) => !isTechKey(headers[j]));
  if (keepIdx.length !== headers.length) {
    const nh = keepIdx.map((j) => headers[j]);
    const wrapped = (r) => {
      const full = (rowFn(r) || []).map(cellOf);
      return keepIdx.map((j) => full[j]);
    };
    return mappedAll(name, records, color, nh, wrapped);
  }
  let recs = [];
  try {
    recs = asArray(records).filter((r) => r && typeof r === "object").slice(0, MAX_ROWS);
  } catch (e) {
    recs = [];
  }
  const rows2 = recs.map((r) => {
    try {
      return (rowFn(r) || []).map(cellOf);
    } catch (e) {
      return headers.map(() => "");
    }
  });
  return { name, headers, rows: rows2, color };
}
var planVisits = (p) => Object.values(p.days || {}).reduce((n, a) => n + (Array.isArray(a) ? a.length : 0), 0);
var whoOf = (r) => r.employeeName || nameOfRep(r.repId) || nameOfEmployee(r.repId) || "";
var REQ_SPEC = {
  leave: {
    h: ["Employee", "Code", "Type", "From", "To", "Status", "Reason", "Notes"],
    f: (r) => [whoOf(r), r.code || "", titleCase(r.type), dayText(r.from), dayText(r.to), titleCase(r.status), r.rejectReason || "", r.description || ""]
  },
  timeoff: {
    h: ["Employee", "Code", "Type", "From", "To", "Status", "Reason", "Notes"],
    f: (r) => [whoOf(r), r.code || "", titleCase(r.type), dayText(r.from), dayText(r.to), titleCase(r.status), r.rejectReason || "", r.description || ""]
  },
  expense: {
    h: ["Employee", "Code", "Type", "Date", "Amount", "Status", "Reason", "Notes"],
    f: (r) => [whoOf(r), r.code || "", titleCase(r.type), dayText(r.from || r.date), r.amount != null ? r.amount : "", titleCase(r.status), r.rejectReason || "", r.description || ""]
  },
  carexpense: {
    h: ["Employee", "Code", "Type", "Date", "Amount", "Status", "Reason", "Notes"],
    f: (r) => [whoOf(r), r.code || "", titleCase(r.type), dayText(r.from || r.date), r.amount != null ? r.amount : "", titleCase(r.status), r.rejectReason || "", r.description || ""]
  },
  crequest: {
    h: ["Employee", "Code", "Type", "Date", "Amount", "Status", "Notes"],
    f: (r) => [whoOf(r), r.code || "", titleCase(r.type), dayText(r.from || r.date || r.eventDate), r.amount != null ? r.amount : "", titleCase(r.status), r.description || ""]
  },
  event: {
    h: ["Employee", "Code", "Type", "Date", "Amount", "Status", "Notes"],
    f: (r) => [whoOf(r), r.code || "", titleCase(r.type), dayText(r.from || r.date || r.eventDate), r.amount != null ? r.amount : "", titleCase(r.status), r.description || ""]
  }
};
var reqSpec = (kind) => REQ_SPEC[kind] || REQ_SPEC.leave;
function settingsRows() {
  const out = [];
  try {
    const add = (prefix, obj) => {
      if (!obj || typeof obj !== "object") return;
      Object.keys(obj).forEach((k) => {
        const v = obj[k];
        if (v && typeof v === "object" && !isTs(v)) out.push({ key: prefix + "." + k, value: listText(v) });
        else out.push({ key: prefix + "." + k, value: isTs(v) ? tsText(v) : v });
      });
    };
    add("branding", state.branding);
    add("leavePolicy", state.leavePolicy);
  } catch (e) {
  }
  return out;
}
async function activityLogRows() {
  try {
    const s = await (0, shared_fb_exports.getDocs)((0, shared_fb_exports.query)((0, shared_fb_exports.collection)(db, "appSessions"), (0, shared_fb_exports.orderBy)("at", "desc"), (0, shared_fb_exports.limit)(1000)));
    return s.docs.map((d) => d.data() || {});
  } catch (e) {
    return [];
  }
}
var SHEET_ORDER = ["visits log", "visits plans", "doctors", "employees", "managers", "teams", "products", "leaves", "time off", "expenses", "car expenses", "customer requests", "events", "approvals", "activity log"];
function orderSheets(sheets) {
  const rank = (n) => {
    const k = String(n).toLowerCase();
    const i = SHEET_ORDER.indexOf(k);
    return i < 0 ? 999 : i;
  };
  return sheets.slice().sort((a, b) => rank(a.name) - rank(b.name));
}
function collectObjectArrays(rec, prefix, out) {
  try {
    if (!rec || typeof rec !== "object" || Array.isArray(rec)) return;
    Object.keys(rec).forEach((k) => {
      const v = rec[k];
      const path = prefix ? prefix + "." + k : k;
      if (Array.isArray(v)) {
        if (v.some((x) => x && typeof x === "object")) out.push({ path, rows: v.filter((x) => x && typeof x === "object") });
        return;
      }
      if (v && typeof v === "object" && !isTs(v) && typeof v.latitude !== "number") collectObjectArrays(v, path, out);
    });
  } catch (e) {
  }
}
function buildSubSheets(collection, records, color) {
  const sheets = [];
  try {
    const recs = asArray(records).filter((r) => r && typeof r === "object");
    const groups = /* @__PURE__ */ new Map();
    recs.forEach((r) => {
      const found = [];
      collectObjectArrays(r, "", found);
      found.forEach((f4) => {
        const head = String(f4.path).split(".")[0];
        if (!groups.has(head)) groups.set(head, []);
        groups.get(head).push({ rec: r, path: f4.path, rows: f4.rows });
      });
    });
    groups.forEach((items, head) => {
      const keys = [];
      const seen = /* @__PURE__ */ new Set();
      const usedLabels = /* @__PURE__ */ new Set(["rep", "week start", "status", "day"]);
      items.forEach((it) => it.rows.forEach((o) => Object.keys(o).forEach((k) => {
        if (seen.has(k) || isTechKey(k)) return;
        if (/Ids$/.test(k)) return;
        const lb = String(labelFor(k)).toLowerCase();
        if (usedLabels.has(lb)) return;
        usedLabels.add(lb);
        seen.add(k);
        keys.push(k);
      })));
      const rows2 = [];
      items.forEach((it) => {
        const parent = [
          it.rec.repName || (state.reps.get(String(it.rec.repId || "")) || {}).name || "",
          dayText(it.rec.weekStart || it.rec.date || ""),
          titleCase(it.rec.status)
        ];
        it.rows.forEach((o) => {
          rows2.push(parent.concat([titleCase(String(it.path).split(".").pop())]).concat(keys.map((k) => fmtCell(o[k], k))));
        });
      });
      const headers = ["Rep", "Week start", "Status", "Day"].concat(keys.map(labelFor));
      const nm = (collection + " \u2014 " + labelFor(head)).slice(0, 31);
      sheets.push(dropEmptyColumns({ name: nm, headers, rows: rows2, color }));
    });
  } catch (e) {
  }
  return sheets;
}
async function fullSystemSheets() {
  const t3 = today();
  const load2 = (kind) => withTimeout(managerRequestRows(kind, COL, {}), 15e3, []);
  const [visits, plans2, ...reqs] = await Promise.all([
    withTimeout(visitsRange("2000-01-01", t3), 2e4, []),
    withTimeout(plansRange("2000-01-01", addDays(t3, 400)), 2e4, []),
    ...KIND_SHEETS.map(([, kind]) => load2(kind)),
    withTimeout(activityLogRows(), 15e3, [])
  ]);
  const acts = reqs[KIND_SHEETS.length] || [];
  const V = asArray(visits), P = asArray(plans2);
  const T = (v) => String(v == null ? "" : v).trim();
  const N = (v) => v === "" || v === null || v === void 0 || isNaN(Number(v)) ? "" : Number(v);
  const D = (v) => v ? dateOf(v) : "";
  const HH = (v) => v ? timeOf(v) : "";
  const KIND_TXT = { planned: "Planned", unplanned: "Unplanned", late: "Late" };
  const LOC_TXT = { matched: "Inside the clinic", mismatch: "Outside the clinic", reference: "Reference point", pending: "Not checked" };
  const ST_TXT = { approved: "Approved", rejected: "Rejected", submitted: "Waiting your approval", draft: "Draft with rep" };
  const riskOf = (v) => {
    try {
      return computeRisk(v && v.geo || {}, {});
    } catch (e) {
      return { score: 0, level: "unknown", flags: [] };
    }
  };
  const riskTxt = (r) => r.level === "suspect" ? "Suspected" : r.level === "check" ? "Needs review" : r.level === "ok" ? "No flag" : "No location data";
  const cnt = (arr, fn) => arr.filter(fn).length;
  const empByCode = /* @__PURE__ */ new Map();
  asArray(ff.employees).forEach((e) => {
    if (!e) return;
    if (e.code) empByCode.set(String(e.code).toUpperCase(), e);
    if (e.name) empByCode.set("N:" + String(e.name).trim().toLowerCase(), e);
  });
  const empOfRep = (name, code) => empByCode.get(String(code || "").toUpperCase()) || empByCode.get("N:" + String(name || "").trim().toLowerCase()) || null;
  const repsAll = collValues(state.reps);
  const mgrReps = (m) => {
    const keys = [m.uid, m.id, m.loginUid, m.code].filter(Boolean).map((v) => String(v));
    const nm = String(m.name || "").trim().toLowerCase();
    return repsAll.filter((r) => {
      const rid = String(r.managerId || r.managerUid || "");
      if (rid && keys.indexOf(rid) >= 0) return true;
      const rn = String(r.managerName || "").trim().toLowerCase();
      return !!nm && rn === nm;
    });
  };
  const days = (r) => Array.isArray(r) ? r : [];
  const stTxt = (p) => !p.status ? "Not submitted" : p.partiallyApproved && p.status !== "approved" ? "Partially approved" : ST_TXT[p.status] || titleCase(p.status);
  const todayKey = t3;

  const visitHeaders = ["Risk", "Date", "Time", "Rep", "Doctor", "Area", "Status", "Single/Double", "Location", "GPS accuracy", "Distance from clinic", "Review", "Products", "Samples", "Notes"];
  const visitRows = V.map((v) => {
    const rk = riskOf(v);
    return [
      riskTxt(rk),
      D(v.deviceTime) || dayText(v.dayKey),
      HH(v.deviceTime),
      T(v.repName) || nameOfRep(v.repId),
      T(v.doctorName) || nameOfDoctor(v.doctorId),
      T(v.area),
      KIND_TXT[String(v.kind || "")] || titleCase(v.kind),
      v.visitType === "double" ? "Double" + (v.withManager ? " · " + v.withManager : "") : "Single",
      LOC_TXT[String(v.locationStatus || "")] || titleCase(v.locationStatus),
      N(v.accuracy),
      N(v.refDistance),
      v.review && ST_TXT[v.review.status] ? ST_TXT[v.review.status] : "—",
      listText(v.products),
      listText(v.samples),
      T(v.notes)
    ];
  });
  const visitKpis = [
    { label: "Total visits", value: V.length },
    { label: "Today", value: cnt(V, (v) => v.dayKey === todayKey) },
    { label: "Double visits", value: cnt(V, (v) => v.visitType === "double") },
    { label: "Out of bounds", value: cnt(V, (v) => v.locationStatus === "mismatch") },
    { label: "Fake GPS", value: V.filter((v) => riskOf(v).level === "suspect").length }
  ];
  const visitsSheet = dropEmptyColumns({ name: "Visits Log", keepAll: true, color: "C55A11", headers: visitHeaders, rows: visitRows, kpis: visitKpis });

  const planHeaders = ["Employee", "Job title", "Manager"].concat(DAYS.map((d) => d.name.slice(0, 3))).concat(["Status", "Visits count", "Submitted at"]);
  const planRows = P.map((p) => {
    const nm = T(p.repName) || nameOfRep(p.repId);
    const e = empOfRep(nm, p.repCode);
    const pdays = p.days || {};
    const dayVals = DAYS.map((d, i) => {
      const list3 = days(pdays[d.key]);
      if (!list3.length) return "";
      let all2 = false;
      try {
        const dk = planDayKey(p.weekStart, i);
        const apprD = new Set(p.approvedDays || []), apprV = new Set(p.approvedVisitIds || []);
        all2 = list3.every((x) => apprD.has(dk) || apprV.has(dk + "|" + (x.doctorId || "")));
      } catch (err) {
        all2 = false;
      }
      return all2 ? String(list3.length) + " · approved" : list3.length;
    });
    return [nm, e && e.title ? e.title : "", e && e.manager ? e.manager : ""].concat(dayVals, [
      stTxt(p),
      planVisits(p),
      p.submittedAt ? D(p.submittedAt) + " " + HH(p.submittedAt) : "—"
    ]);
  });
  const planKpis = [
    { label: "Plans in this file", value: P.length },
    { label: "Approved", value: cnt(P, (p) => p.status === "approved") },
    { label: "Waiting approval", value: cnt(P, (p) => p.status === "submitted") },
    { label: "Draft with rep", value: cnt(P, (p) => !p.status || p.status === "draft") },
    { label: "Visits planned", value: P.reduce((n, p) => n + planVisits(p), 0) }
  ];
  const plansSheet = dropEmptyColumns({ name: "Visits Plans", keepAll: true, color: "843C0C", headers: planHeaders, rows: planRows, kpis: planKpis });

  const docs = collValues(state.doctors);
  const docRows = docs.map((d) => [
    T(d.name),
    T(d.type),
    listText(Array.isArray(d.specialties) && d.specialties.length ? d.specialties : d.specialty ? [d.specialty] : []),
    T(d.area),
    T(d.governorate),
    T(d.brick),
    T(d.address),
    T(d.frequency),
    d.repName ? T(d.repName) + (d.repCode ? " · " + d.repCode : "") : "Unassigned"
  ]);
  const docKpis = [
    { label: "Total doctors", value: docs.length },
    { label: "Specialties", value: new Set(docs.map((d) => T(d.specialty)).filter(Boolean)).size },
    { label: "Areas", value: new Set(docs.map((d) => T(d.area)).filter(Boolean)).size },
    { label: "Unassigned", value: cnt(docs, (d) => !d.repName && !d.repId) }
  ];
  const docsSheet = dropEmptyColumns({
    name: "Doctors", keepAll: true,
    color: "1F4E79",
    headers: ["Name", "Type", "Specialty", "Area", "Governorate", "Brick", "Address", "Frequency", "Assigned to"],
    rows: docRows,
    kpis: docKpis
  });

  const emps = asArray(ff.employees);
  const empRows = emps.map((e) => [
    T(e.name),
    T(e.code),
    T(e.title),
    listText(e.team || e.teamName || ""),
    T(e.manager),
    T(e.area),
    listText(e.devices || e.lastDevices || e.device || ""),
    D(e.hireDate || e.hiringDate),
    N(e.leaveBalance)
  ]);
  const empsSheet = dropEmptyColumns({
    name: "Employees", keepAll: true,
    color: "548235",
    headers: ["Full name", "Code", "Job title", "Team", "Manager", "Area", "Last devices", "Hiring date", "Leave balance"],
    rows: empRows,
    kpis: [
      { label: "Employees", value: emps.length },
      { label: "Active", value: cnt(emps, (e) => !["inactive", "stopped", "suspended", "disabled", "blocked", "paused", "off", "deleted"].includes(String(e.status || "").trim().toLowerCase())) },
      { label: "Teams", value: asArray(ff.teams).length },
      { label: "With a manager", value: cnt(emps, (e) => !!T(e.manager)) }
    ]
  });

  const mgrs = asArray(ff.managers);
  const mgrRows = mgrs.map((m) => {
    const team = mgrReps(m);
    return [T(m.name), T(m.code), team.length, team.map((r) => T(r.name)).filter(Boolean).join(", ")];
  });
  const linkedReps = new Set();
  mgrs.forEach((m) => mgrReps(m).forEach((r) => linkedReps.add(String(r.id))));
  const mgrsSheet = dropEmptyColumns({
    name: "Managers", keepAll: true,
    color: "375623",
    headers: ["Manager", "Code", "Team size", "Team"],
    rows: mgrRows,
    kpis: [
      { label: "Managers", value: mgrs.length },
      { label: "Reps linked to a manager", value: linkedReps.size },
      { label: "Reps with no manager", value: Math.max(0, repsAll.length - linkedReps.size) },
      { label: "Reps", value: repsAll.length }
    ]
  });

  const teams = asArray(ff.teams);
  const teamRows = teams.map((t) => [T(t.name), T(t.code), listText(t.products), listText(t.specialties)]);
  const teamsSheet = dropEmptyColumns({
    name: "Teams", keepAll: true,
    color: "7F6000",
    headers: ["Name", "Code", "Products", "Specialty"],
    rows: teamRows,
    kpis: [
      { label: "Teams", value: teams.length },
      { label: "Products", value: collValues(state.products).length },
      { label: "Specialties", value: new Set(teams.map((t) => listText(t.specialties)).filter(Boolean)).size }
    ]
  });

  const prods = collValues(state.products);
  const prodRows = prods.map((p) => [T(p.name), N(p.price)]);
  const prodsSheet = dropEmptyColumns({
    name: "Products", keepAll: true,
    color: "BF8F00",
    headers: ["Name", "Price (EGP)"],
    rows: prodRows,
    kpis: [
      { label: "Products", value: prods.length },
      { label: "With a price", value: cnt(prods, (p) => Number(p.price) > 0) },
      { label: "Average price", value: prods.length ? Math.round(prods.reduce((s, p) => s + (Number(p.price) || 0), 0) / prods.length) : 0 }
    ]
  });

  const reqOf = (i) => asArray(reqs[i] || []);
  const statusTxt = (r) => {
    const v = String(r.status || "").toLowerCase();
    if (v === "approved") return "Approved";
    if (v === "rejected" || v === "declined") return "Rejected";
    if (v === "canceled" || v === "cancelled") return "Cancelled";
    return "Pending";
  };
  const leaveRows = reqOf(0).map((r) => [whoOf(r), T(r.code), titleCase(r.type), D(r.from), D(r.to), N(r.balance), N(r.taken), N(r.remaining), statusTxt(r)]);
  const leavesSheet = dropEmptyColumns({
    name: "Leaves", keepAll: true,
    color: "7030A0",
    headers: ["Employee", "Code", "Type", "From", "To", "Balance", "Taken", "Remaining", "Status"],
    rows: leaveRows,
    kpis: [
      { label: "Leave requests", value: leaveRows.length },
      { label: "Approved", value: cnt(reqOf(0), (r) => r.status === "approved") },
      { label: "Pending", value: cnt(reqOf(0), (r) => isPending2(r.status)) },
      { label: "Rejected", value: cnt(reqOf(0), (r) => r.status === "rejected") }
    ]
  });

  const offRows = reqOf(1).map((r) => [whoOf(r), T(r.code), titleCase(r.type), D(r.from), D(r.to), statusTxt(r)]);
  const offSheet = dropEmptyColumns({
    name: "Time Off", keepAll: true,
    color: "9E480E",
    headers: ["Employee", "Code", "Type", "From", "To", "Status"],
    rows: offRows,
    kpis: [
      { label: "Time-off requests", value: offRows.length },
      { label: "Approved", value: cnt(reqOf(1), (r) => r.status === "approved") },
      { label: "Pending", value: cnt(reqOf(1), (r) => isPending2(r.status)) }
    ]
  });

  const expRows = reqOf(2).map((r) => [whoOf(r), T(r.code), D(r.from || r.date), titleCase(r.type), N(r.amount), statusTxt(r)]);
  const expSheet = dropEmptyColumns({
    name: "Expenses", keepAll: true,
    color: "C00000",
    headers: ["Employee", "Code", "Date", "Type", "Amount (EGP)", "Status"],
    rows: expRows,
    kpis: [
      { label: "Expense claims", value: expRows.length },
      { label: "Total claimed", value: Math.round(reqOf(2).reduce((s, r) => s + (Number(r.amount) || 0), 0)) },
      { label: "Approved", value: cnt(reqOf(2), (r) => r.status === "approved") },
      { label: "Pending", value: cnt(reqOf(2), (r) => isPending2(r.status)) }
    ]
  });

  const carRows = reqOf(3).map((r) => [whoOf(r), T(r.code), D(r.from || r.date), T(r.fromPlace || r.from), T(r.toPlace || r.to), N(r.km), T(r.type), N(r.amount), statusTxt(r)]);
  const carSheet = dropEmptyColumns({
    name: "Car Expenses", keepAll: true,
    color: "A61C00",
    headers: ["Employee", "Code", "Date", "From", "To", "Distance", "Type", "Cost", "Status"],
    rows: carRows,
    kpis: [
      { label: "Car claims", value: carRows.length },
      { label: "Total distance (km)", value: Math.round(reqOf(3).reduce((s, r) => s + (Number(r.km) || 0), 0)) },
      { label: "Total cost", value: Math.round(reqOf(3).reduce((s, r) => s + (Number(r.amount) || 0), 0)) },
      { label: "Pending", value: cnt(reqOf(3), (r) => isPending2(r.status)) }
    ]
  });

  const creqRows = reqOf(4).map((r) => {
    const cost = Number(r.cost || r.amount || 0), rev = Number(r.revenue || r.rev || 0);
    const roi = cost > 0 ? Math.round((rev - cost) / cost * 100) : "";
    return [T(r.customerName), whoOf(r), D(r.date), N(cost), N(rev), roi === "" ? "" : roi + "%", statusTxt(r)];
  });
  const creqSheet = dropEmptyColumns({
    name: "Customer Requests", keepAll: true,
    color: "00B0F0",
    headers: ["Customer name", "Employee", "Date", "Budget cost", "Rev", "ROI", "Status"],
    rows: creqRows,
    kpis: [
      { label: "Requests", value: creqRows.length },
      { label: "Total budget", value: Math.round(reqOf(4).reduce((s, r) => s + (Number(r.cost || r.amount) || 0), 0)) },
      { label: "Pending", value: cnt(reqOf(4), (r) => isPending2(r.status)) }
    ]
  });

  const evRows = reqOf(5).map((r) => [
    T(r.title),
    T(r.type),
    D(r.eventDate || r.date),
    whoOf(r),
    listText(r.team),
    N(r.inviteeCount || (Array.isArray(r.invitees) ? r.invitees.length : 0)),
    N(r.costPerDoctor),
    N(r.amount),
    statusTxt(r)
  ]);
  const evSheet = dropEmptyColumns({
    name: "Events", keepAll: true,
    color: "FFC000",
    headers: ["Title", "Type", "Event date", "Employee", "Team", "Invites", "Cost / doctor", "Total cost", "Status"],
    rows: evRows,
    kpis: [
      { label: "Events", value: evRows.length },
      { label: "Invited doctors", value: reqOf(5).reduce((s, r) => s + (Number(r.inviteeCount) || (Array.isArray(r.invitees) ? r.invitees.length : 0)), 0) },
      { label: "Total cost", value: Math.round(reqOf(5).reduce((s, r) => s + (Number(r.amount) || 0), 0)) },
      { label: "Pending", value: cnt(reqOf(5), (r) => isPending2(r.status)) }
    ]
  });

  const KIND_LABEL = { leave: "Leave", timeoff: "Time off", expense: "Expense", carexpense: "Car expense", crequest: "Customer request", event: "Event" };
  const approvalRows = [];
  KIND_SHEETS.forEach(([, kind], i) => {
    reqOf(i).forEach((r) => {
      if (!isPending2(r.status)) return;
      approvalRows.push([KIND_LABEL[kind] || kind, whoOf(r), T(r.code), titleCase(r.type), D(r.from || r.date || r.eventDate), D(r.to), N(r.amount), statusTxt(r), T(r.description)]);
    });
  });
  const apprSheet = dropEmptyColumns({
    name: "Approvals", keepAll: true,
    color: "7F7F7F",
    headers: ["Kind", "Employee", "Code", "Type", "From", "To", "Amount", "Status", "Notes"],
    rows: approvalRows,
    kpis: [
      { label: "Waiting for a decision", value: approvalRows.length },
      { label: "Money requests", value: cnt(approvalRows, (r) => typeof r[6] === "number") },
      { label: "Total amount", value: Math.round(approvalRows.reduce((s, r) => s + (typeof r[6] === "number" ? r[6] : 0), 0)) }
    ]
  });

  const actRows = asArray(acts).map((r) => [T(r.name), r.at ? D(r.at) + " " + HH(r.at) : "", T(r.os), T(r.appVer), ({ android: "Android app", ios: "iPhone app", web: "Browser" }[String(r.surface || "").toLowerCase()] || titleCase(r.surface))]);
  const actSheet = dropEmptyColumns({
    name: "Activity Log", keepAll: true,
    color: "7F7F7F",
    headers: ["Name", "When", "System", "App version", "From"],
    rows: actRows,
    kpis: [
      { label: "Sign-ins", value: actRows.length },
      { label: "Today", value: cnt(asArray(acts), (r) => r.at && D(r.at) === todayKey) },
      { label: "People", value: new Set(asArray(acts).map((r) => T(r.name)).filter(Boolean)).size }
    ]
  });

  const screens = [visitsSheet, plansSheet, docsSheet, empsSheet, mgrsSheet, teamsSheet, prodsSheet, leavesSheet, offSheet, expSheet, carSheet, creqSheet, evSheet, apprSheet, actSheet].filter((s) => s.headers.length);
  const ordered = orderSheets(screens);
  const subs = [];
  [["Visits", V], ["Visits Plans", P], ["Doctors", docs], ["Employees", emps], ["Teams", teams], ["Products", prods],
    ["Leaves", reqOf(0)], ["Time Off", reqOf(1)], ["Expenses", reqOf(2)], ["Car Expenses", reqOf(3)],
    ["Customer Requests", reqOf(4)], ["Events", reqOf(5)]].forEach(([nm, recs]) => {
    try {
      buildSubSheets(nm, recs, "7F7F7F").forEach((x) => subs.push(x));
    } catch (e) {
    }
  });
  subs.forEach((x) => ordered.push(x));

  const S7 = (() => {
    try {
      return summarize(P, V, "2000-01-01", t3, t3, { from: "2000-01-01", to: t3, rep: "", area: "" });
    } catch (e) {
      return { visitsCount: V.length, planned: 0, plannedDone: 0, mismatch: cnt(V, (v) => v.locationStatus === "mismatch"), activeReps: new Set(V.map((v) => v.repId)).size };
    }
  })();
  const unplanned = Math.max(0, (S7.visitsCount || V.length) - (S7.plannedDone || 0));
  const cards = [
    { label: "Total reps", value: repsAll.length },
    { label: "Active reps", value: S7.activeReps != null ? S7.activeReps : new Set(V.map((v) => v.repId)).size },
    { label: "Total registered doctors", value: docs.length },
    { label: "Planned visits", value: S7.planned != null ? S7.planned : P.reduce((n, p) => n + planVisits(p), 0) },
    { label: "Completed visits", value: S7.visitsCount != null ? S7.visitsCount : V.length },
    { label: "Location-mismatch visits", value: S7.mismatch != null ? S7.mismatch : cnt(V, (v) => v.locationStatus === "mismatch") },
    { label: "Unplanned visits", value: unplanned }
  ];
  const summary = {
    name: "Summary",
    kind: "summary",
    color: "1F4E79",
    cards,
    rows: ordered.map((s2) => [s2.name, s2.rows.length, s2.headers.length])
  };
  return [summary].concat(ordered);
}
function isPending2(s2) {
  const v = String(s2 || "").toLowerCase();
  return v !== "approved" && v !== "rejected" && v !== "declined" && v !== "canceled" && v !== "cancelled";
}
var PLAIN_STYLES = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
<numFmts count="2"><numFmt numFmtId="164" formatCode="#,##0"/><numFmt numFmtId="165" formatCode="#,##0.00"/></numFmts>
<fonts count="8">
<font><sz val="11"/><name val="Arial"/></font>
<font><b/><sz val="11"/><color rgb="FFFFFFFF"/><name val="Arial"/></font>
<font><b/><sz val="16"/><color rgb="FFFFFFFF"/><name val="Arial"/></font>
<font><i/><sz val="10"/><color rgb="FF555555"/><name val="Arial"/></font>
<font><b/><sz val="11"/><color rgb="FF1F4E79"/><name val="Arial"/></font>
<font><b/><sz val="12"/><color rgb="FF1F4E79"/><name val="Arial"/></font>
<font><b/><sz val="15"/><color rgb="FF1F4E79"/><name val="Arial"/></font>
<font><sz val="10"/><color rgb="FF404040"/><name val="Arial"/></font>
</fonts>
<fills count="5">
<fill><patternFill patternType="none"/></fill>
<fill><patternFill patternType="gray125"/></fill>
<fill><patternFill patternType="solid"><fgColor rgb="FF1F4E79"/><bgColor indexed="64"/></patternFill></fill>
<fill><patternFill patternType="solid"><fgColor rgb="FFF2F5F9"/><bgColor indexed="64"/></patternFill></fill>
<fill><patternFill patternType="solid"><fgColor rgb="FFDCE6F1"/><bgColor indexed="64"/></patternFill></fill>
</fills>
<borders count="3"><border><left/><right/><top/><bottom/><diagonal/></border>
<border><top style="thin"><color rgb="FF1F4E79"/></top><left/><right/><bottom/><diagonal/></border>
<border><left style="thin"><color rgb="FFB4C6E7"/></left><right style="thin"><color rgb="FFB4C6E7"/></right><top style="thin"><color rgb="FFB4C6E7"/></top><bottom style="thin"><color rgb="FFB4C6E7"/></bottom><diagonal/></border></borders>
<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>
<cellXfs count="17">
<xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>
<xf numFmtId="0" fontId="1" fillId="2" borderId="0" xfId="0" applyFont="1" applyFill="1" applyAlignment="1"><alignment horizontal="center" vertical="center" wrapText="1"/></xf>
<xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0" applyAlignment="1"><alignment vertical="center"/></xf>
<xf numFmtId="0" fontId="2" fillId="2" borderId="0" xfId="0" applyFont="1" applyFill="1" applyAlignment="1"><alignment horizontal="left" vertical="center"/></xf>
<xf numFmtId="0" fontId="3" fillId="0" borderId="0" xfId="0" applyFont="1" applyAlignment="1"><alignment horizontal="left" vertical="center"/></xf>
<xf numFmtId="0" fontId="4" fillId="4" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="left" vertical="center"/></xf>
<xf numFmtId="164" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1" applyAlignment="1"><alignment horizontal="right" vertical="center"/></xf>
<xf numFmtId="164" fontId="4" fillId="4" borderId="1" xfId="0" applyNumberFormat="1" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="right" vertical="center"/></xf>
<xf numFmtId="0" fontId="5" fillId="0" borderId="0" xfId="0" applyFont="1" applyAlignment="1"><alignment horizontal="left" vertical="center"/></xf>
<xf numFmtId="0" fontId="0" fillId="3" borderId="0" xfId="0" applyFill="1" applyAlignment="1"><alignment horizontal="left" vertical="center"/></xf>
<xf numFmtId="164" fontId="6" fillId="3" borderId="2" xfId="0" applyNumberFormat="1" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf>
<xf numFmtId="0" fontId="7" fillId="3" borderId="2" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center" wrapText="1"/></xf>
<xf numFmtId="0" fontId="0" fillId="0" borderId="2" xfId="0" applyBorder="1" applyAlignment="1"><alignment horizontal="right" vertical="center" wrapText="1"/></xf>
<xf numFmtId="164" fontId="0" fillId="0" borderId="2" xfId="0" applyNumberFormat="1" applyBorder="1" applyAlignment="1"><alignment horizontal="right" vertical="center"/></xf>
<xf numFmtId="0" fontId="0" fillId="3" borderId="2" xfId="0" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="right" vertical="center" wrapText="1"/></xf>
<xf numFmtId="164" fontId="0" fillId="3" borderId="2" xfId="0" applyNumberFormat="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="right" vertical="center"/></xf>
<xf numFmtId="0" fontId="1" fillId="2" borderId="2" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center" wrapText="1"/></xf>
</cellXfs>
<cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles>
</styleSheet>`;
function xlCell(ref, style, v) {
  if (v === "" || v === void 0 || v === null) return `<c r="${ref}" s="${style}"/>`;
  if (typeof v === "number" && isFinite(v)) return `<c r="${ref}" s="${style}"><v>${v}</v></c>`;
  let txt = xesc(String(v));
  if (txt.length > XLSX_MAX_TEXT) txt = txt.slice(0, XLSX_MAX_TEXT);
  return `<c r="${ref}" s="${style}" t="inlineStr"><is><t xml:space="preserve">${txt}</t></is></c>`;
}
function colWidths(headers, rows) {
  return headers.map((h, j) => {
    let w = String(h).length;
    rows.forEach((r) => {
      const v = r[j];
      if (v === "" || v === void 0 || v === null) return;
      const len = String(v).length;
      if (len > w) w = len;
    });
    return Math.min(60, Math.max(12, w + 3));
  });
}
var TOTAL_OK = /(visits|count|distance|amount|cost|total|invites|budget|rev|price|balance|taken|remaining|size|days|km|planned|claims|records|columns|sign-ins|people|requests|employees|doctors|managers|teams|products|expenses|events|leave)/i;
var TOTAL_NO = /(accuracy|roi|%|date|time|year|rate|score|code|phone|version|id\b)/i;
function totalsOf(headers, rows) {
  const out = [];
  let any = false;
  headers.forEach((h, j) => {
    const name = String(h);
    const vals = rows.map((r) => r[j]).filter((v) => v !== "" && v !== void 0 && v !== null);
    const nums = vals.filter((v) => typeof v === "number" && isFinite(v));
    const ok = TOTAL_OK.test(name) && !TOTAL_NO.test(name);
    if (ok && vals.length && nums.length === vals.length) {
      out.push(nums.reduce((a, b) => a + b, 0));
      any = true;
    } else out.push("");
  });
  return any ? out : null;
}
function cardBands(nc, count, perBand) {
  const bands = [];
  let i = 0;
  while (i < count) {
    const n = Math.min(perBand, count - i);
    const base = Math.max(1, Math.floor(nc / n));
    let extra = Math.max(0, nc - base * n);
    const spans = [];
    for (let k = 0; k < n; k++) {
      spans.push(base + (extra > 0 ? 1 : 0));
      if (extra > 0) extra--;
    }
    bands.push(spans);
    i += n;
  }
  return bands;
}
function sheetXmlRich(sheet) {
  const headers = sheet.headers || [];
  const kpis = sheet.kpis || [];
  const rows = (sheet.rows || []).slice(0, MAX_ROWS);
  const nc = Math.max(1, headers.length);
  const lastCol = colName(nc - 1);
  const widths = colWidths(headers, rows);
  while (widths.length < nc) widths.push(14);
  const cols2 = widths.map((w, j) => `<col min="${j + 1}" max="${j + 1}" width="${w}" customWidth="1"/>`).join("");
  const perBand = !kpis.length ? 1 : kpis.length <= 5 && nc >= kpis.length * 2 ? kpis.length : Math.max(1, Math.min(4, Math.floor(nc / 2)));
  const bands = kpis.length ? cardBands(nc, kpis.length, perBand) : [];
  const merges = [`<mergeCell ref="A1:${lastCol}1"/>`, `<mergeCell ref="A2:${lastCol}2"/>`];
  const parts = [];
  parts.push(`<row r="1" ht="32" customHeight="1">${xlCell("A1", 3, sheet.name)}</row>`);
  parts.push(`<row r="2" ht="16" customHeight="1">${xlCell("A2", 4, `${rows.length} record${rows.length === 1 ? "" : "s"} · exported ${fmtDateTime(/* @__PURE__ */ new Date())}`)}</row>`);
  parts.push(`<row r="3" ht="6" customHeight="1"></row>`);
  let ci = 0;
  bands.forEach((spans, b) => {
    const vRow = 4 + b * 3, lRow = vRow + 1;
    const vCells = [], lCells = [];
    let col = 0;
    spans.forEach((sp) => {
      const c1 = colName(col), c2 = colName(col + sp - 1), card = kpis[ci++];
      vCells.push(xlCell(`${c1}${vRow}`, 10, card.value));
      lCells.push(xlCell(`${c1}${lRow}`, 11, card.label));
      if (sp > 1) {
        merges.push(`<mergeCell ref="${c1}${vRow}:${c2}${vRow}"/>`);
        merges.push(`<mergeCell ref="${c1}${lRow}:${c2}${lRow}"/>`);
      }
      col += sp;
    });
    parts.push(`<row r="${vRow}" ht="34" customHeight="1">${vCells.join("")}</row>`);
    parts.push(`<row r="${lRow}" ht="24" customHeight="1">${lCells.join("")}</row>`);
    parts.push(`<row r="${lRow + 1}" ht="6" customHeight="1"></row>`);
  });
  const headRow = 4 + bands.length * 3;
  const firstData = headRow + 1;
  parts.push(`<row r="${headRow}" ht="30" customHeight="1">${headers.map((h, j) => xlCell(`${colName(j)}${headRow}`, 16, h)).join("")}</row>`);
  rows.forEach((r, i) => {
    const rn = firstData + i;
    const cells = [];
    for (let j = 0; j < nc; j++) {
      const v = r[j];
      const num = typeof v === "number" && isFinite(v);
      const style = i % 2 === 0 ? num ? 13 : 12 : num ? 15 : 14;
      cells.push(xlCell(`${colName(j)}${rn}`, style, v));
    }
    parts.push(`<row r="${rn}" ht="19" customHeight="1">${cells.join("")}</row>`);
  });
  const tot = totalsOf(headers, rows);
  let totRn = 0;
  if (tot) {
    totRn = firstData + rows.length;
    const cells = tot.map((v, j) => xlCell(`${colName(j)}${totRn}`, typeof v === "number" ? 7 : 5, j === 0 ? (v === "" ? "Total" : v) : v)).join("");
    parts.push(`<row r="${totRn}" ht="22" customHeight="1">${cells}</row>`);
  }
  const dataEnd = totRn || (firstData + rows.length - 1);
  const lastRef = `${lastCol}${Math.max(headRow, dataEnd)}`;
  const pane = `<pane xSplit="1" ySplit="${headRow}" topLeftCell="B${firstData}" activePane="bottomRight" state="frozen"/><selection pane="bottomRight" activeCell="B${firstData}" sqref="B${firstData}"/>`;
  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">
<sheetPr><pageSetUpPr fitToPage="1"/></sheetPr>
<dimension ref="A1:${lastRef}"/>
<sheetViews><sheetView rightToLeft="1" tabSelected="0" workbookViewId="0">${pane}</sheetView></sheetViews>
<sheetFormatPr defaultRowHeight="16"/>
<cols>${cols2}</cols>
<sheetData>${parts.join("")}</sheetData>
<autoFilter ref="A${headRow}:${lastCol}${headRow + rows.length}"/>
${merges.length ? `${merges.length ? `<mergeCells count="${merges.length}">${merges.join("")}</mergeCells>` : ""}` : ""}
<pageMargins left="0.3" right="0.3" top="0.4" bottom="0.4" header="0.2" footer="0.2"/>
<pageSetup paperSize="9" orientation="landscape" fitToWidth="1" fitToHeight="0"/>
</worksheet>`;
}
function summaryXmlRich(sheet) {
  const rows = sheet.rows || [];
  const cards = sheet.cards || [];
  const NC = 12;
  const widths = new Array(NC).fill(15);
  const cols2 = widths.map((w, j) => `<col min="${j + 1}" max="${j + 1}" width="${w}" customWidth="1"/>`).join("");
  const merges = [`<mergeCell ref="A1:L1"/>`, `<mergeCell ref="A2:L2"/>`];
  const parts = [];
  parts.push(`<row r="1" ht="34" customHeight="1">${xlCell("A1", 3, "Sernova — system export")}</row>`);
  parts.push(`<row r="2" ht="16" customHeight="1">${xlCell("A2", 4, `${rows.length} screens · exported ${fmtDateTime(/* @__PURE__ */ new Date())}`)}</row>`);
  parts.push(`<row r="3" ht="6" customHeight="1"></row>`);
  const bands = cards.length ? cardBands(NC, cards.length, 4) : [];
  let ci = 0;
  bands.forEach((spans, b) => {
    const vRow = 4 + b * 3, lRow = vRow + 1;
    const vCells = [], lCells = [];
    let col = 0;
    spans.forEach((sp) => {
      const c1 = colName(col), c2 = colName(col + sp - 1), card = cards[ci++];
      vCells.push(xlCell(`${c1}${vRow}`, 10, card.value));
      lCells.push(xlCell(`${c1}${lRow}`, 11, card.label));
      if (sp > 1) {
        merges.push(`<mergeCell ref="${c1}${vRow}:${c2}${vRow}"/>`);
        merges.push(`<mergeCell ref="${c1}${lRow}:${c2}${lRow}"/>`);
      }
      col += sp;
    });
    parts.push(`<row r="${vRow}" ht="36" customHeight="1">${vCells.join("")}</row>`);
    parts.push(`<row r="${lRow}" ht="26" customHeight="1">${lCells.join("")}</row>`);
    parts.push(`<row r="${lRow + 1}" ht="8" customHeight="1"></row>`);
  });
  const tblHead = 4 + bands.length * 3;
  const headers = ["Screen", "Records", "Columns"];
  const spans = [5, 4, 3];
  const ranges = [];
  let rc = 0;
  spans.forEach((sp) => {
    ranges.push([rc, rc + sp - 1]);
    rc += sp;
  });
  parts.push(`<row r="${tblHead}" ht="26" customHeight="1">${ranges.map((rg, j) => xlCell(`${colName(rg[0])}${tblHead}`, 1, headers[j])).join("")}</row>`);
  ranges.forEach((rg) => merges.push(`<mergeCell ref="${colName(rg[0])}${tblHead}:${colName(rg[1])}${tblHead}"/>`));
  rows.forEach((r, i) => {
    const rn = tblHead + 1 + i;
    parts.push(`<row r="${rn}" ht="19" customHeight="1">${ranges.map((rg, j) => xlCell(`${colName(rg[0])}${rn}`, typeof r[j] === "number" ? 6 : 2, r[j])).join("")}</row>`);
    ranges.forEach((rg) => merges.push(`<mergeCell ref="${colName(rg[0])}${rn}:${colName(rg[1])}${rn}"/>`));
  });
  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">
<sheetPr><pageSetUpPr fitToPage="1"/></sheetPr>
<sheetViews><sheetView rightToLeft="0" tabSelected="1" workbookViewId="0"><selection activeCell="A1" sqref="A1"/></sheetView></sheetViews>
<sheetFormatPr defaultRowHeight="16"/>
<cols>${cols2}</cols>
<sheetData>${parts.join("")}</sheetData>
${merges.length ? `<mergeCells count="${merges.length}">${merges.join("")}</mergeCells>` : ""}
<pageMargins left="0.3" right="0.3" top="0.4" bottom="0.4" header="0.2" footer="0.2"/>
<pageSetup paperSize="9" orientation="landscape" fitToWidth="1" fitToHeight="0"/>
</worksheet>`;
}
function buildWorkbookRich(sheets) {
  const names = sheets.map((s, i) => sheetNameSafe(s.name, i));
  const ct = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
<Default Extension="xml" ContentType="application/xml"/>
<Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>
<Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>
${sheets.map((s, i) => `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join("\n")}
</Types>`;
  const rels = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/>
</Relationships>`;
  const wbRels = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
${sheets.map((s, i) => `<Relationship Id="rId${i + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`).join("\n")}
<Relationship Id="rId${sheets.length + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>
</Relationships>`;
  const defined = sheets.map((s, i) => (s.kind === "summary" ? "" : `<definedName name="_xlnm.Print_Titles" localSheetId="${i}">'${names[i].replace(/'/g, "''")}'!$4:$4</definedName>`)).filter(Boolean).join("");
  const wb = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">
<workbookPr/>
<bookViews><workbookView activeTab="0" firstSheet="0"/></bookViews>
<sheets>${names.map((n, i) => `<sheet name="${xesc(n)}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join("")}</sheets>
${defined ? `<definedNames>${defined}</definedNames>` : ""}
</workbook>`;
  const files = [
    { name: "[Content_Types].xml", data: enc.encode(ct) },
    { name: "_rels/.rels", data: enc.encode(rels) },
    { name: "xl/workbook.xml", data: enc.encode(wb) },
    { name: "xl/_rels/workbook.xml.rels", data: enc.encode(wbRels) },
    { name: "xl/styles.xml", data: enc.encode(PLAIN_STYLES) }
  ];
  sheets.forEach((s, i) => {
    let xml;
    try {
      xml = s.kind === "summary" ? summaryXmlRich(s) : sheetXmlRich(s);
    } catch (e) {
      xml = sheetXmlRich({ name: s.name, headers: ["Note"], rows: [["This sheet could not be built"]] });
    }
    files.push({ name: `xl/worksheets/sheet${i + 1}.xml`, data: enc.encode(xml) });
  });
  return zipStore(files);
}

async function fullSystemWorkbook() {
  const sheets = await fullSystemSheets();
  if (!sheets.length) return "empty";
  const bytes = buildWorkbookRich(sheets);
  saveBlob(new Blob([bytes], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" }), `SernovaTrack-data-${today()}-${String((/* @__PURE__ */ new Date()).getHours()).padStart(2, "0")}${String((/* @__PURE__ */ new Date()).getMinutes()).padStart(2, "0")}.xlsx`);
  return "xlsx";
}
var BK_DB = "pt-backups";
var BK_STORE = "files";
var BK_KEEP = 5;
function bkOpen() {
  return idbTimeout(bkOpenRaw(), IDB_MS, null).then((d) => {
    if (!d) throw new Error("backup storage unavailable");
    return d;
  });
}
function bkOpenRaw() {
  return new Promise((res, rej) => {
    try {
      const r = indexedDB.open(BK_DB, 1);
      r.onupgradeneeded = () => {
        const d = r.result;
        if (!d.objectStoreNames.contains(BK_STORE)) d.createObjectStore(BK_STORE);
      };
      r.onsuccess = () => res(r.result);
      r.onerror = () => rej(r.error);
    } catch (e) {
      rej(e);
    }
  });
}
async function bkKeys() {
  const d = await bkOpen();
  return new Promise((res, rej) => {
    const tx = d.transaction(BK_STORE, "readonly");
    const q = tx.objectStore(BK_STORE).getAllKeys();
    q.onsuccess = () => res(q.result || []);
    q.onerror = () => rej(q.error);
  });
}
async function bkPut(k, v) {
  const d = await bkOpen();
  return new Promise((res, rej) => {
    const tx = d.transaction(BK_STORE, "readwrite");
    tx.objectStore(BK_STORE).put(v, k);
    tx.oncomplete = () => res(true);
    tx.onerror = () => rej(tx.error);
  });
}
async function bkDel(k) {
  const d = await bkOpen();
  return new Promise((res, rej) => {
    const tx = d.transaction(BK_STORE, "readwrite");
    tx.objectStore(BK_STORE).delete(k);
    tx.oncomplete = () => res(true);
    tx.onerror = () => rej(tx.error);
  });
}
function backupPayload() {
  const slim = (arr, keys2) => (arr || []).map((r) => {
    const o = {};
    keys2.forEach((k) => {
      const v = r && r[k];
      if (v == null || typeof v === "function") return;
      o[k] = isTs(v) ? tsText(v) : typeof v === "object" ? listText(v) : v;
    });
    return o;
  });
  return {
    at: (/* @__PURE__ */ new Date()).toISOString(),
    build: APP_BUILD,
    role: state.me && state.me.role || "",
    user: state.me && state.me.name || "",
    counts: {
      doctors: state.doctors.size,
      reps: state.reps.size,
      visits: (state.visits || []).length,
      plans: state.plans.size,
      products: state.products.size
    },
    doctors: slim(collValues(state.doctors), ["id", "name", "specialty", "area", "governorate", "brick", "address", "phone", "repName", "frequency"]),
    reps: slim(collValues(state.reps), ["id", "name", "code", "area", "phone", "email", "status", "managerName"]),
    products: slim(collValues(state.products), ["id", "name", "code", "notes"]),
    visits: slim(state.visits || [], ["id", "dayKey", "deviceTime", "repId", "repName", "doctorId", "doctorName", "area", "kind", "visitType", "locationStatus", "notes"]),
    plans: slim([...state.plans.values()], ["id", "weekStart", "repId", "repName", "status"])
  };
}
async function backupNow(quiet) {
  try {
    const payload = backupPayload();
    const key = "backup-" + today();
    await bkPut(key, payload);
    const keys2 = (await bkKeys()).filter((k) => String(k).indexOf("backup-") === 0).sort();
    while (keys2.length > BK_KEEP) {
      const old = keys2.shift();
      await bkDel(old);
    }
    try {
      localStorage.setItem("pt-last-backup", (/* @__PURE__ */ new Date()).toISOString());
    } catch (e) {
    }
    if (!quiet) toast2("Backup saved on this device (" + keys2.length + " kept)", "ok");
    return "ok";
  } catch (e) {
    if (!quiet) toast2("Backup failed: " + String(e && e.message || e).slice(0, 80), "err", 7e3);
    return "err";
  }
}
async function autoBackup() {
  try {
    if (!state.me || state.me.role !== "manager") return "skip";
    const keys2 = await bkKeys();
    if (keys2.some((k) => String(k) === "backup-" + today())) return "skip";
    return await backupNow(true);
  } catch (e) {
    return "err";
  }
}
async function fullSystemPrint() {
  const sheets = await fullSystemSheets();
  if (!sheets.length) return "empty";
  printReport({
    title: "Full system report",
    sub: "Every part of the system · A4",
    meta: [{ k: "Date", v: today() }],
    parts: sheets.filter((s) => s.name !== "All data").map((s) => ({ name: s.name, headers: s.headers, rows: s.rows }))
  });
  return "print";
}


// dash-page-reports.js
var TYPES = {
  daily: "Daily report",
  weekly: "Weekly report",
  monthly: "Monthly report",
  rep: "Rep performance report",
  area: "Area performance report",
  mismatch: "Mismatch visits report",
  late: "Late visits report",
  doctors: "Visited doctors report",
  plan: "Planned vs done report"
};
var st = { type: "daily", date: today(), rep: "", area: "", manager: "" };
var allowedTypes = () => Object.keys(TYPES).filter((k) => can2("reports", k));
var typesNow = () => {
  const L2 = allowedTypes();
  return L2.length ? L2 : Object.keys(TYPES);
};
function range() {
  const d = st.date;
  if (st.type === "daily") return [d, d];
  if (st.type === "weekly") {
    const w = weekStartOf(d);
    return [w, addDays(w, 6)];
  }
  if (st.type === "monthly") {
    const f4 = d.slice(0, 8) + "01", e = new Date(+d.slice(0, 4), +d.slice(5, 7), 0);
    return [f4, `${e.getFullYear()}-${String(e.getMonth() + 1).padStart(2, "0")}-${String(e.getDate()).padStart(2, "0")}`];
  }
  const m = d.slice(0, 8) + "01";
  return [m, d];
}
var vrow = (v) => [v.dayKey, fmtTime(v.deviceTime), v.repName, v.doctorName, v.area, VISIT_KIND[v.kind], VISIT_TYPE[v.visitType] || VISIT_TYPE.single, v.withManager || "\u2014", LOC_STATUS[v.locationStatus]?.label, fmtDist(v.refDistance), (v.products || []).join(", "), v.notes];
var VH = ["Date", "Time", "Rep", "Doctor", "Area", "Type", "Single/Double", "Accompanying manager", "Location status", "Distance", "Products", "Notes"];
async function build() {
  const [rf, rt] = range();
  const cr = clampRange(state.perms, "reports", st.type, rf, rt);
  const res = await buildRange(cr.from, cr.to);
  res.clamped = cr.clamped;
  res.wantFrom = rf;
  res.wantTo = rt;
  return res;
}
async function buildRange(from, to) {
  const t3 = today(), f4 = { rep: st.rep, area: st.area };
  const mgr = state.managers.find((m) => managerValue(m) === st.manager);
  const base = await visitsRange(from, to);
  const vsAll = base;
  const vs = vsAll.filter((v) => repOk(f4, v) && (!f4.area || v.area === f4.area) && (!mgr || managerOfVisit(mgr, v)));
  if (mgr) return { from, to, parts: [{ name: "Visits", headers: VH, rows: vs.filter((v) => st.type !== "mismatch" || v.locationStatus === "mismatch").map(vrow) }] };
  const plans2 = await plansRange(from, to);
  const reps = repsList();
  const repSummary = () => byRep(reps, plans2, vsAll, from, to, t3, f4).map((x3) => [x3.rep.name, x3.planned, x3.executed, x3.rate + "%", x3.visits, x3.overdue, x3.mismatch]);
  const RSH = ["Rep", "Planned", "Done", "Completion rate", "Total visits", "Late", "Mismatch"];
  switch (st.type) {
    case "daily":
    case "weekly":
    case "monthly":
      return { from, to, parts: [{ name: "Reps summary", headers: RSH, rows: repSummary() }, { name: "Visits", headers: VH, rows: vs.map(vrow) }] };
    case "rep": {
      const days = dateRange(from, to);
      return { from, to, parts: [{ name: "Daily performance", headers: ["Today", "Planned", "Done", "Percent", "Total visits", "Mismatch"], rows: days.map((d) => {
        const s = summarize(plans2, vsAll, d, d, t3, f4);
        return [d, s.planned, s.executed, s.rate + "%", s.visits.length, s.mismatch];
      }) }, { name: "Visits", headers: VH, rows: vs.map(vrow) }] };
    }
    case "area": {
      const m = /* @__PURE__ */ new Map();
      vs.forEach((v) => {
        const a = v.area || "Not set";
        const o = m.get(a) || { v: 0, docs: /* @__PURE__ */ new Set(), reps: /* @__PURE__ */ new Set(), mm: 0 };
        o.v++;
        o.docs.add(v.doctorId);
        o.reps.add(v.repId);
        if (v.locationStatus === "mismatch") o.mm++;
        m.set(a, o);
      });
      return { from, to, parts: [{ name: "Areas", headers: ["Area", "Visits count", "Doctors visited", "Reps count", "Mismatch", "Mismatch rate"], rows: [...m.entries()].sort((a, b) => b[1].v - a[1].v).map(([a, o]) => [a, o.v, o.docs.size, o.reps.size, o.mm, pct(o.mm, o.v) + "%"]) }] };
    }
    case "mismatch":
      return { from, to, parts: [{ name: "Mismatch", headers: [...VH.slice(0, 9), "Distance from clinic", "GPS accuracy (m)", "Notes"], rows: vs.filter((v) => v.locationStatus === "mismatch").map((v) => [v.dayKey, fmtTime(v.deviceTime), v.repName, v.doctorName, v.area, VISIT_KIND[v.kind], VISIT_TYPE[v.visitType] || VISIT_TYPE.single, v.withManager || "\u2014", "Mismatch", fmtDist(v.refDistance), v.accuracy, v.notes]) }] };
    case "late": {
      const done = doneKeySet(vsAll), items = plannedIn(plans2, from, to, f4).filter((i) => i.dayKey < t3 && !isDone(i, done));
      return { from, to, parts: [
        { name: "Missed visits not done", headers: ["Plan date", "Rep", "Doctor", "Area", "Days late"], rows: items.map((i) => [i.dayKey, i.repName, i.doctorName, i.area, Math.round((new Date(t3) - new Date(i.dayKey)) / 864e5)]) },
        { name: "Visits done late", headers: VH, rows: vs.filter((v) => v.kind === "late").map(vrow) }
      ] };
    }
    case "doctors": {
      const m = /* @__PURE__ */ new Map();
      vs.forEach((v) => {
        const o = m.get(v.doctorId) || { v, n: 0 };
        o.n++;
        if ((v.deviceTime || "") > (o.v.deviceTime || "")) o.v = v;
        m.set(v.doctorId, o);
      });
      const notVisited = collValues(state.doctors).filter((d) => !m.has(d.id) && repOk(f4, d) && (!f4.area || d.area === f4.area));
      return { from, to, parts: [
        { name: "Visited", headers: ["Doctor", "Specialty", "Area", "Rep", "Visits count", "Last visit"], rows: [...m.values()].map((o) => [o.v.doctorName, o.v.specialty || "", o.v.area, o.v.repName, o.n, o.v.dayKey]) },
        { name: "Not visited", headers: ["Doctor", "Specialty", "Area", "Rep"], rows: notVisited.map((d) => [d.name, d.specialty || "", d.area, state.reps.get(d.repId)?.name || d.repName || "Unassigned"]) }
      ] };
    }
    case "plan": {
      const done = doneKeySet(vsAll), items = plannedIn(plans2, from, to, f4);
      const vOf = /* @__PURE__ */ new Map();
      vsAll.forEach((v) => {
        if (v.planDate) vOf.set(v.repId + "|" + v.planDate + "|" + v.doctorId, v);
      });
      return { from, to, parts: [
        {
          name: "Planned vs done",
          headers: ["Plan date", "Rep", "Doctor", "Area", "Status", "Done at", "Location status"],
          rows: items.sort((a, b) => S(a.dayKey).localeCompare(S(b.dayKey))).map((i) => {
            const v = vOf.get(i.repId + "|" + i.dayKey + "|" + i.doctorId);
            return [i.dayKey, i.repName, i.doctorName, i.area, v ? v.kind === "late" ? "Done late" : "Done" : i.dayKey < t3 ? "Not done (late)" : i.dayKey === t3 ? "Today" : "Upcoming", v ? fmtTime(v.deviceTime) : "\u2014", v ? LOC_STATUS[v.locationStatus]?.label : "\u2014"];
          })
        },
        { name: "Reps summary", headers: RSH, rows: repSummary() }
      ] };
    }
  }
}
function refreshManagerFilter(host) {
  const mode = ["daily", "weekly", "monthly", "rep", "area", "mismatch"].includes(st.type);
  const wrap = host.querySelector("[data-manager-filter]");
  if (!wrap) return;
  wrap.hidden = !mode;
  if (!mode || !state.managers.some((m) => managerValue(m) === st.manager)) st.manager = "";
  const el = $("#rp-m", host);
  if (el && el.value !== st.manager) el.value = st.manager;
}
// 6.192: فلتر المدير بيقصّر قائمة المندوبين في التقارير على مناديبه
var rpInOrg = (r) => {
  const key = st && st.orgMgr ? st.orgMgr : "";
  if (!key) return true;
  const m = (state.managers || []).find((x4) => managerValue(x4) === key);
  if (!m) return true;
  const e = (asArray(ff.employees)).find((x4) => String(x4.id) === String(r.id) || (x4.code && r.code && String(x4.code).trim().toUpperCase() === String(r.code).trim().toUpperCase()));
  return !!(e && repManagerMatch(e, m));
};
var dash_page_reports_default = {
  title: "Reports center",
  async render(host) {
    if (!isReady("reps", "doctors")) {
      host.innerHTML = skeleton(2);
      return;
    }
    if (host.dataset.built === "1" && host.querySelector("#rp-out")) {
      refreshManagerFilter(host);
      return;
    }
    if (!typesNow().includes(st.type)) st.type = typesNow()[0];
    host.dataset.built = "1";
    host.innerHTML = pageHead(
      "Reports center",
      "Pick a report type and a period, or export every part of the system in one Excel file",
      lvClearBtn() + (can2("actions", "export") ? `<button class="btn btn-soft" id="rp-full" title="One Excel file, data only, a sheet for each part of the system" aria-label="Export the whole system to Excel" style="padding-inline:10px"><i class="bi bi-file-earmark-excel-fill" style="color:#1D6F42" aria-hidden="true"></i></button><button class="btn btn-soft" id="rp-full-print" title="Print or save as PDF (A4)" aria-label="Print the whole system" style="padding-inline:10px"><i class="bi bi-printer" aria-hidden="true"></i></button><button class="btn btn-soft" id="rp-bk" title="Save a backup copy on this device" aria-label="Backup now" style="padding-inline:10px"><i class="bi bi-hdd" aria-hidden="true"></i></button>` : "")
    ) + `<div id="rep-band">${repBand(repOf(st.rep))}</div><div class="card-x"><div class="filters">
      <div style="flex:2"><label>Report type</label>${picker({ id: "rp-t", value: st.type, allLabel: "All report types", placeholder: "Search report type", items: typesNow().map((k) => ({ v: k, label: TYPES[k] })) })}</div>
      <div><label>Date</label><input type="date" id="rp-d" class="form-control" value="${st.date}"></div>
      <div><label>Manager</label>${picker({ id: "rp-orgm", allLabel: "All managers", value: st.orgMgr || "", placeholder: "Search manager", items: (state.managers || []).map((m) => ({ v: managerValue(m), label: m.name || "", sub: m.code || "" })) })}</div>
      <div><label>Rep</label>${picker({ id: "rp-r", allLabel: "All", value: st.rep || "", placeholder: "Type a rep name", items: repsList().filter(rpInOrg).map((r) => ({ v: r.id, label: r.name, sub: [r.code, r.area].filter(Boolean).join(" · ") })) })}</div>
      <div><label>Area</label>${picker({ id: "rp-a", value: st.area || "", allLabel: "All areas", placeholder: "Search area", items: areasList().map((a) => ({ v: a, label: a })) })}</div>
      <div data-manager-filter><label>Accompanying manager</label>${picker({ id: "rp-m", value: st.manager || "", allLabel: "All managers", placeholder: "Search manager", items: state.managers.map((m) => ({ v: managerValue(m), label: m.name || "", sub: m.code || "" })) })}</div>
      <div style="flex:none"><button class="btn btn-gold px-4" id="rp-go"><i class="bi bi-bar-chart ms-1"></i> View report</button></div></div>
      <div class="small text-secondary mt-2" id="rp-hint"></div></div><div id="rp-out">${empty("bi-file-earmark-bar-graph", "Choose a report type then press View report")}</div>`;
    const hint = () => {
      const [a, b] = range();
      $("#rp-hint", host).textContent = `Period: ${a} to ${b}`;
    };
    hint();
    refreshManagerFilter(host);
    const fb = $("#rp-full", host);
    if (fb) fb.onclick = async () => {
      const old = fb.innerHTML;
      fb.disabled = true;
      fb.innerHTML = '<span class="spinner-border spinner-border-sm"></span> Building\u2026';
      try {
        const r = await fullSystemWorkbook();
        toast2(r === "empty" ? "No data to export yet." : "Excel exported \u2014 every part of the system in one file.", r === "empty" ? "inf" : "ok");
      } catch (e) {
        console.error("full excel failed", e);
        toast2("Excel failed: " + String(e && e.message || e).slice(0, 90), "err", 9e3);
      } finally {
        fb.disabled = false;
        fb.innerHTML = old;
      }
    };
    const fbp = $("#rp-full-print", host);
    if (fbp) fbp.onclick = async () => {
      const old = fbp.innerHTML;
      fbp.disabled = true;
      fbp.innerHTML = '<span class="spinner-border spinner-border-sm"></span>';
      try {
        const r = await fullSystemPrint();
        if (r === "empty") toast2("No data to print yet.", "inf");
      } catch (e) {
        console.error("full print failed", e);
        toast2("Print failed: " + String(e && e.message || e).slice(0, 90), "err", 9e3);
      } finally {
        fbp.disabled = false;
        fbp.innerHTML = old;
      }
    };
    const fbk = $("#rp-bk", host);
    if (fbk) fbk.onclick = async () => {
      fbk.disabled = true;
      try {
        await backupNow(false);
      } finally {
        fbk.disabled = false;
      }
    };
    bindPicker(host, "rp-m", (v) => {
      st.manager = v || "";
    });
    bindPicker(host, "rp-t", (v) => {
      st.type = v || st.type;
      refreshManagerFilter(host);
      hint();
    });
    bindPicker(host, "rp-a", (v) => {
      st.area = v || "";
      refreshManagerFilter(host);
      hint();
    });
    $("#rp-d", host).onchange = () => {
      st.date = $("#rp-d", host).value || st.date;
      hint();
    };
    bindPicker(host, "rp-orgm", (v) => {
      st.orgMgr = v;
      const still = repsList().filter(rpInOrg).some((r) => r.id === st.rep);
      if (!still) st.rep = "";
      host.dataset.built = "0";
      dash_page_reports_default.render(host);
    });
    bindPicker(host, "rp-r", (v) => {
      st.rep = v;
      setRepBand(host, repOf(v));
      hint();
    });
    $("#rp-go", host).onclick = async () => {
      const out = $("#rp-out", host);
      out.innerHTML = skeleton(2);
      try {
        const rep = await build();
        out.innerHTML = `<div class="card-x"><div class="d-flex justify-content-between align-items-center mb-3"><h6 class="mb-0">${TYPES[st.type]} <small class="text-secondary">(${rep.from} to ${rep.to})</small>${rep.clamped ? ` <span class="badge-soft b-gold">Range shortened from ${rep.wantFrom}</span>` : ""}</h6>
          <div class="d-flex gap-2 no-print">${can2("actions", "print") ? `<button class="btn btn-soft" id="rp-print" title="Print / PDF" aria-label="Print / PDF" style="padding-inline:10px"><i class="bi bi-printer" aria-hidden="true"></i></button>` : ""}${can2("actions", "export") ? `<button class="btn btn-soft" id="rp-x" title="Export this report to Excel" aria-label="Export to Excel" style="padding-inline:10px"><i class="bi bi-file-earmark-excel-fill" style="color:#1D6F42" aria-hidden="true"></i></button>` : ""}<button class="btn btn-soft" id="rp-img" title="Report image" aria-label="Report image" style="padding-inline:10px"><i class="bi bi-image" aria-hidden="true"></i></button></div></div>
          ${rep.parts.map((p, i) => `<h6 class="mt-3">${p.name} <span class="badge-soft b-navy">${p.rows.length}</span></h6><div id="rp-p${i}"></div>`).join("")}</div>`;
        const WHO = { "Rep": "rep", "Doctor": "doc" };
        rep.parts.forEach((p, i) => dataTable($("#rp-p" + i, out), p.headers.map((h, c) => ({ t: h, render: (r) => {
          const k = WHO[h], v = r[c] ?? "";
          if (k === "rep" && v) return whoRepT(v);
          if (k === "doc" && v) return whoDocT(v);
          return esc(v);
        }, val: (r) => r[c] })), p.rows, { pageSize: 30 }));
        const ib = $("#rp-img", out);
        if (ib) ib.onclick = () => openReportImage({ title: TYPES[st.type], meta: [periodLine(rep.from, rep.to)], parts: rep.parts, brand: state.branding, filename: `${TYPES[st.type]}-${rep.from}.png` });
        const xb = $("#rp-x", out);
        if (xb) xb.onclick = () => exportXlsx(`${TYPES[st.type]}-${rep.from}.xlsx`, rep.parts);
        const pb = $("#rp-print", out);
        if (pb) pb.onclick = () => printReport({ title: TYPES[st.type], meta: [periodLine(rep.from, rep.to)], parts: rep.parts, brand: state.branding });
      } catch (e) {
        out.innerHTML = `<div class="alert alert-danger">Could not prepare the report: ${esc(e.message)}</div>`;
      }
    };
  }
};

// dash-page-settings.js
var dash_page_settings_default = {
  title: "Settings",
  async render(host) {
    if (host.dataset.built === "1" && host.querySelector("#br-name")) return;
    const rv = (role, field) => {
      const v = state.branding?.roleSettings?.[role]?.[field];
      return v === void 0 || v === null || Number(v) <= 0 ? "" : String(v);
    };
    const lbv = (role) => {
      const key = role === "rep" ? "repDays" : "managerDays";
      const v = state.leavePolicy ? state.leavePolicy[key] : null;
      if (v !== void 0 && v !== null && Number(v) > 0) return String(v);
      return rv(role, "leaveBalance");
    };
    host.dataset.built = "1";
    host.innerHTML = pageHead("Settings", "", "") + `<div class="row g-3">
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
      <div class="col-12 col-lg-6"><div class="card-x h-100">
        <h6 class="mb-1">Car expense rate</h6>
        <p class="small text-secondary mb-3">The rep app uses it: the car expense cost is the distance on the map times this rate per km.</p>
        <label class="form-label" for="km-rate">Rate per km (EGP)</label>
        <input id="km-rate" type="number" min="0" max="1000" step="0.01" class="form-control" value="${Number(state.branding.kmRate || 0)}">
        <button class="btn btn-gold mt-3" type="button" id="km-save">Save rate</button>
      </div></div>
      <div class="col-12"><div class="card-x">
        <div class="d-flex align-items-center justify-content-between gap-3 flex-wrap mb-2">
          <div><h6 class="mb-1">Leave balance and daily visits target</h6>
            <p class="small text-secondary mb-0">Two settings only: one for the reps, one for the managers. The visits target is <b>per day</b> (for example 10 visits a day) and the Today screen measures the day against it. The leave balance is stored in a separate settings document that only signed-in users can read.</p></div>
          <button class="btn btn-gold text-nowrap" id="role-save"><i class="bi bi-check2 ms-1"></i> Save</button>
        </div>
        <div class="table-responsive"><table class="table table-sm align-middle mb-0"><thead><tr><th>Role</th><th style="width:190px">Leave balance (days / year)</th><th style="width:190px">Daily visits target</th></tr></thead><tbody>
          <tr><td><b>Reps</b> <span class="text-secondary small">(all field employees)</span></td>
            <td><input class="form-control form-control-sm" id="role-rep-lb" type="number" min="0" max="365" step="0.5" placeholder="e.g. 21" value="${lbv("rep")}"></td>
            <td><input class="form-control form-control-sm" id="role-rep-vt" type="number" min="0" max="9999" step="1" placeholder="e.g. 10" value="${rv("rep", "visitsTarget")}"></td></tr>
          <tr><td><b>Managers</b> <span class="text-secondary small">(all managers)</span></td>
            <td><input class="form-control form-control-sm" id="role-mgr-lb" type="number" min="0" max="365" step="0.5" placeholder="e.g. 21" value="${lbv("manager")}"></td>
            <td><input class="form-control form-control-sm" id="role-mgr-vt" type="number" min="0" max="9999" step="1" placeholder="not used for managers" value="${rv("manager", "visitsTarget")}"></td></tr>
        </tbody></table></div>
      </div></div>
      <div class="col-12"><div class="card-x">
        <div class="d-flex align-items-center justify-content-between gap-3 flex-wrap">
          <div><h6 class="mb-1">My password</h6><p class="small text-secondary mb-0">Change the password you sign in with. It is never mandatory, and nothing else depends on it.</p></div>
          <button class="btn btn-soft" id="my-pw"><i class="bi bi-key ms-1"></i> Change my password</button>
        </div>
      </div></div>
      <div id="acct-leftovers"></div>
      <div id="db-junk"></div>
    </div>`;
    const pwBtn = $("#my-pw", host);
    if (pwBtn) pwBtn.onclick = () => modal(
      "Change my password",
      `<div class="row g-2">
        <div class="col-12"><label class="form-label">New password (at least ${PASSWORD_MIN} characters)</label><input id="mpw1" type="password" maxlength="128" autocomplete="new-password" class="form-control"></div>
        <div class="col-12"><label class="form-label">Confirm new password</label><input id="mpw2" type="password" maxlength="128" autocomplete="new-password" class="form-control"></div>
        <div id="mpw-msg" class="small text-danger" role="alert"></div></div>`,
      {
        footer: `<button class="btn btn-gold px-4" id="mpw-ok">Save</button>`,
        onMount: (w, api) => {
          const msg = (t3) => {
            const m = $("#mpw-msg", w);
            if (m) m.textContent = t3 || "";
          };
          $("#mpw-ok", w).onclick = async () => {
            const b = $("#mpw-ok", w);
            const n = $("#mpw1", w).value || "", n2 = $("#mpw2", w).value || "";
            const problem = passwordProblem(n);
            if (problem) return msg(problem);
            if (n !== n2) return msg("The two passwords do not match");
            b.disabled = true;
            msg("");
            try {
              await changeOwnPassword(n);
              const mark = await markOwnPasswordChanged(n);
              api.close();
              toast2(mark && mark.ok === false ? "Password changed, but your profile could not be updated (" + (mark.error && (mark.error.code || mark.error.message) || "unknown") + ")" : "Password changed", mark && mark.ok === false ? "err" : "ok", 9e3);
            } catch (e) {
              b.disabled = false;
              msg(errText(e) || "Could not change the password");
            }
          };
        }
      }
    );
    const ltList = $("#lt-list", host);
    const whoLabel = (v) => v === "rep" ? "Reps" : v === "manager" ? "Managers" : "All";
    const allowedTypes2 = () => LEAVE_TYPE_CHOICES;
    let ltRows = (state.branding?.leaveTypes || []).map((t3) => ({ name: String(t3.name || "").trim(), days: Number(t3.days) || 0, who: t3.who === "rep" || t3.who === "manager" ? t3.who : "all" })).filter((t3) => t3.name && allowedTypes2().includes(t3.name));
    const balanceOf = (role) => Number(String(($("#role-" + (role === "rep" ? "rep" : "mgr") + "-lb", host) || {}).value || "").trim() || 0) || 0;
    const typesSum = (role) => ltRows.filter((t3) => !t3.who || t3.who === "all" || t3.who === role).reduce((n, t3) => n + (Number(t3.days) || 0), 0);
    const fmtDays = (n) => (Math.round(Number(n) * 10) / 10).toString();
    const balanceState = () => {
      const out = {};
      for (const role of ["rep", "manager"]) {
        const bal = balanceOf(role), sum = typesSum(role);
        out[role] = { bal, sum, diff: Math.round((bal - sum) * 10) / 10, ok: bal <= 0 ? true : Math.abs(bal - sum) < 1e-3 };
      }
      return out;
    };
    const paintSum = () => {
      const box = $("#lt-sum", host);
      if (!box || !box.isConnected) return;
      const st4 = balanceState();
      const line = (label, role) => {
        const x3 = st4[role];
        if (x3.bal <= 0 && x3.sum <= 0) return `<div class="text-secondary">${label}: no balance set yet.</div>`;
        if (x3.ok) return `<div style="color:var(--ok)"><i class="bi bi-check2-circle"></i> ${label}: ${fmtDays(x3.sum)} of ${fmtDays(x3.bal)} days \u2014 the distribution matches the balance.</div>`;
        if (x3.diff > 0) return `<div style="color:#b3261e"><i class="bi bi-exclamation-circle"></i> ${label}: total ${fmtDays(x3.sum)} of ${fmtDays(x3.bal)} \u2014 ${fmtDays(x3.diff)} day(s) still not distributed.</div>`;
        return `<div style="color:#b3261e"><i class="bi bi-exclamation-circle"></i> ${label}: total ${fmtDays(x3.sum)} but the balance is ${fmtDays(x3.bal)} \u2014 ${fmtDays(-x3.diff)} day(s) over.</div>`;
      };
      box.innerHTML = `<div class="mb-1"><b>Days per role</b></div>${line("Reps", "rep")}${line("Managers", "manager")}`;
    };
    const paintLt = () => {
      if (!ltList || !ltList.isConnected) return;
      if (!ltRows.length) {
        ltList.innerHTML = `<div class="small text-secondary mb-2">No types yet. The rep app uses the built-in list until you add one.</div>`;
        return;
      }
      ltList.innerHTML = `<div class="table-responsive"><table class="table table-sm align-middle mb-2"><thead><tr><th>Type</th><th style="width:110px">Days</th><th style="width:120px">Who</th><th style="width:50px"></th></tr></thead><tbody>
        ${ltRows.map((t3, i) => `<tr><td><select class="form-select form-select-sm" data-lt-name="${i}">${LEAVE_TYPE_CHOICES.map((x3) => `<option${x3 === t3.name ? " selected" : ""}>${esc(x3)}</option>`).join("")}</select></td>
          <td><input class="form-control form-control-sm" type="number" min="0" max="365" step="0.5" data-lt-days="${i}" value="${t3.days ? t3.days : ""}" placeholder="not set"></td>
          <td><select class="form-select form-select-sm" data-lt-who="${i}"><option value="all"${t3.who === "all" ? " selected" : ""}>All</option><option value="rep"${t3.who === "rep" ? " selected" : ""}>Reps</option><option value="manager"${t3.who === "manager" ? " selected" : ""}>Managers</option></select></td>
          <td class="text-end"><button class="btn btn-soft btn-sm text-danger" data-lt-del="${i}" title="Remove"><i class="bi bi-trash"></i></button></td></tr>`).join("")}
      </tbody></table></div>`;
      $$("[data-lt-del]", ltList).forEach((b) => b.onclick = () => {
        ltRows.splice(Number(b.dataset.ltDel), 1);
        paintLt();
      });
      $$("[data-lt-name]", ltList).forEach((sel) => sel.onchange = () => {
        ltRows[Number(sel.dataset.ltName)].name = sel.value;
      });
      $$("[data-lt-days]", ltList).forEach((inp) => inp.oninput = () => {
        ltRows[Number(inp.dataset.ltDays)].days = Number(inp.value) || 0;
        paintSum();
      });
      $$("[data-lt-who]", ltList).forEach((sel) => sel.onchange = () => {
        ltRows[Number(sel.dataset.ltWho)].who = sel.value;
        paintSum();
      });
      paintSum();
    };
    paintLt();
    ["#role-rep-lb", "#role-mgr-lb"].forEach((sel) => {
      const el2 = $(sel, host);
      if (el2) el2.addEventListener("input", paintSum);
    });
    const ltAdd = $("#lt-add", host);
    if (ltAdd) ltAdd.onclick = () => {
      const nm = String($("#lt-name", host).value || "").trim();
      if (!nm) return toast2("Write the type name first", "err");
      if (ltRows.some((t3) => t3.name.trim().toLowerCase() === nm.toLowerCase())) return toast2("This type already exists", "err");
      ltRows.push({ name: nm, days: Number($("#lt-days", host).value) || 0, who: $("#lt-who", host).value || "all" });
      $("#lt-name", host).value = "";
      $("#lt-days", host).value = "";
      $("#lt-who", host).value = "all";
      paintLt();
    };
    const ltSave = $("#lt-save", host);
    if (ltSave) ltSave.onclick = async () => {
      const st4 = balanceState();
      const bad = ["rep", "manager"].filter((r) => !st4[r].ok);
      if (bad.length) {
        const msg = bad.map((r) => `${r === "rep" ? "Reps" : "Managers"}: ${fmtDays(st4[r].sum)} of ${fmtDays(st4[r].bal)} (${st4[r].diff > 0 ? fmtDays(st4[r].diff) + " left" : fmtDays(-st4[r].diff) + " over"})`).join(" · ");
        toast2(`Not saved \u2014 the days of the types must equal the leave balance. ${msg}`, "err", 11e3);
        paintSum();
        return;
      }
      ltSave.disabled = true;
      try {
        const list3 = ltRows.map((t3) => ({ name: String(t3.name || "").trim(), days: Number(t3.days) || 0, who: t3.who || "all" })).filter((t3) => t3.name && allowedTypes2().includes(t3.name));
        await saveOpsSettings({ leaveTypes: list3 });
        state.branding = { ...state.branding, leaveTypes: list3 };
        ltRows = list3.map((t3) => ({ ...t3 }));
        toast2("Leave types saved", "ok");
        paintLt();
      } catch (err) {
        toast2(`The leave types were NOT saved: ${errText(err) || err.message || "unknown error"}`, "err", 9e3);
      } finally {
        ltSave.disabled = false;
      }
    };
    const roleSave = $("#role-save", host);
    if (roleSave) roleSave.onclick = async () => {
      roleSave.disabled = true;
      try {
        const num5 = (sel) => Number(String($(sel, host).value || "").trim() || 0) || 0;
        const repDays = num5("#role-rep-lb"), managerDays = num5("#role-mgr-lb");
        await saveLeavePolicy({ repDays, managerDays });
        const roleSettings = {
          rep: { visitsTarget: num5("#role-rep-vt") },
          manager: { visitsTarget: num5("#role-mgr-vt") }
        };
        await saveOpsSettings({ roleSettings });
        try {
          const legacy = state.branding?.leaveBalances || {};
          const keys2 = Object.keys(legacy);
          if (keys2.length) {
            await saveOpsSettings({ leaveBalances: Object.fromEntries(keys2.map((k) => [k, ""])) });
            state.branding = { ...state.branding, leaveBalances: {} };
          }
        } catch (e) {
        }
        state.leavePolicy = { ...state.leavePolicy || {}, repDays, managerDays };
        state.branding = { ...state.branding, roleSettings: { rep: { ...state.branding?.roleSettings?.rep || {}, ...roleSettings.rep }, manager: { ...state.branding?.roleSettings?.manager || {}, ...roleSettings.manager } } };
        toast2("Leave balance and visits target saved for the roles", "ok");
      } catch (err) {
        toast2(`NOT saved: ${errText(err) || err.message || "unknown error"}`, "err", 9e3);
      } finally {
        roleSave.disabled = false;
      }
    };
    const kmBtn = $("#km-save", host);
    if (kmBtn) kmBtn.onclick = async () => {
      kmBtn.disabled = true;
      try {
        const rate = Number($("#km-rate", host).value || 0);
        await saveOpsSettings({ kmRate: rate });
        state.branding = { ...state.branding, kmRate: rate };
        toast2("Car expense rate saved", "ok");
      } catch (err) {
        toast2(errText(err) || err.message, "err");
      } finally {
        kmBtn.disabled = false;
      }
    };
    $("#sections-save", host).onclick = async (e) => {
      const button = e.currentTarget;
      button.disabled = true;
      try {
        await saveSections(Object.fromEntries($$("[data-section-key]", host).map((input) => [input.dataset.sectionKey, input.checked])));
        toast2("Section settings saved", "ok");
      } catch (err) {
        toast2(errText(err), "err");
      } finally {
        button.disabled = false;
      }
    };
    let brLogo = state.branding.logo;
    $("#br-file", host).onchange = async (e) => {
      const f4 = e.target.files && e.target.files[0];
      if (!f4) return;
      try {
        brLogo = await compressLogo(f4);
        $("#br-prev", host).innerHTML = `<img src="${brLogo}" alt="" style="max-height:56px;max-width:110px;object-fit:contain;border:1px solid var(--line);border-radius:8px;padding:4px">`;
      } catch (x3) {
        toast2("Could not read image", "err");
      }
    };
    $("#br-clear", host).onclick = (e) => {
      e.preventDefault();
      brLogo = "";
      $("#br-prev", host).innerHTML = '<span class="text-secondary small">The logo will be removed on save</span>';
    };
    const leftHost = $("#acct-leftovers", host);
    if (leftHost) {
      const paintLeftovers = async () => {
        let info = null;
        try {
          info = await accountLeftovers();
        } catch (e) {
          info = null;
        }
        if (!info || !info.leftovers.length) {
          leftHost.innerHTML = "";
          return;
        }
        leftHost.innerHTML = `<div class="card-x"><h6>Leftover account records</h6>
          <p class="small text-secondary mb-2">The database holds <b>${info.total}</b> account records, and <b>${info.leftovers.length}</b> of them belong to sign-in accounts that no longer exist. They are leftovers from deletions made before the automatic deletion service existed. Removing them deletes the old sign-in account first, then the record.</p>
          <button class="btn btn-soft text-danger" id="acct-purge"><i class="bi bi-eraser ms-1"></i> Clean up ${info.leftovers.length} leftover record${info.leftovers.length === 1 ? "" : "s"}</button>
          <div id="acct-purge-msg" class="small mt-2"></div></div>`;
        const btn = $("#acct-purge", leftHost);
        if (btn) btn.onclick = async () => {
          const msg = $("#acct-purge-msg", leftHost);
          if (!await confirmBox(`Remove <b>${info.leftovers.length}</b> leftover account record${info.leftovers.length === 1 ? "" : "s"}?<br><span class="small">Their sign-in accounts are deleted from the sign-in service first. Records that still belong to a live account are not touched.</span>`, "Clean up", true)) return;
          btn.disabled = true;
          if (msg) msg.textContent = "Working\u2026";
          const out = await purgeAccountLeftovers((n, total) => {
            if (msg) msg.textContent = `Working\u2026 ${n}/${total}`;
          });
          if (out.stopped === "not-configured") {
            if (msg) msg.innerHTML = `<span class="text-danger">The deletion service is not set up yet, so nothing was removed. Do the setup steps first.</span>`;
            btn.disabled = false;
            return;
          }
          toast2(`Cleaned up ${out.removed} account record${out.removed === 1 ? "" : "s"}${out.kept ? ` · ${out.kept} kept` : ""}`, out.kept ? "inf" : "ok", 9e3);
          await paintLeftovers();
        };
      };
      paintLeftovers();
    }
    const junkHost = $("#db-junk", host);
    if (junkHost) {
      const paintJunk = async () => {
        let plan = null;
        try {
          plan = await dbJunkScan();
        } catch (e) {
          plan = null;
        }
        if (!plan || !plan.total) {
          junkHost.innerHTML = "";
          return;
        }
        const rows2 = [
          ["devices", "Old device records (the same browser's previous notification tokens, newest one kept)", plan.devices.length],
          ["loginIndex", "Login index entries duplicated in lower case", plan.loginIndex.length],
          ["notifs", `Notifications older than ${DB_WINDOWS.notifs} days`, plan.notifs.length],
          ["outbox", `Outbox rows older than ${DB_WINDOWS.outbox} days`, plan.outbox.length],
          ["logs", `Operation log rows older than ${DB_WINDOWS.logs} days`, plan.logs.length]
        ].filter((r) => r[2] > 0);
        junkHost.innerHTML = `<div class="card-x"><h6>Database cleanup</h6>
          <p class="small text-secondary mb-2">These records are leftovers, not live data. Nothing else is touched: employees, managers, doctors, visits, plans, products, login accounts and settings are never deleted here.</p>
          <ul class="small mb-2">${rows2.map((r) => `<li>${esc(r[1])}: <b>${r[2]}</b></li>`).join("")}</ul>
          <button class="btn btn-soft text-danger" id="db-clean"><i class="bi bi-eraser ms-1"></i> Clean up ${plan.total} record${plan.total === 1 ? "" : "s"}</button>
          <div id="db-clean-msg" class="small mt-2"></div></div>`;
        const btn = $("#db-clean", junkHost);
        if (btn) btn.onclick = async () => {
          const msg = $("#db-clean-msg", junkHost);
          const list3 = rows2.map((r) => `${r[2]} \xD7 ${esc(r[1])}`).join("<br>");
          if (!await confirmBox(`Delete these records?<br><span class="small">${list3}</span><br><span class="small text-secondary">Retention: notifications ${DB_WINDOWS.notifs} days, outbox ${DB_WINDOWS.outbox} days, logs ${DB_WINDOWS.logs} days. This cannot be undone.</span>`, "Clean up", true)) return;
          btn.disabled = true;
          if (msg) msg.textContent = "Working\u2026";
          try {
            const out = await dbJunkRun(plan, (n, t3) => {
              if (msg) msg.textContent = `Working\u2026 ${n}/${t3}`;
            });
            const total = out.devices + out.loginIndex + out.notifs + out.outbox + out.logs;
            toast2(`Cleaned up ${total} record${total === 1 ? "" : "s"}`, "ok", 8e3);
          } catch (e) {
            toast2(errText(e), "err");
          }
          await paintJunk();
        };
      };
      paintJunk();
    }
    $("#br-save", host).onclick = async () => {
      const b = $("#br-save", host);
      b.disabled = true;
      try {
        await updateBranding({ name: $("#br-name", host).value, logo: brLogo });
        document.title = state.branding.name + " | Dashboard";
        window.dispatchEvent(new Event("pt-brand"));
        toast2("Company identity saved", "ok");
      } catch (x3) {
        toast2(errText(x3), "err");
      }
      b.disabled = false;
    };
  }
};

// dash-page-bplans.js
init_shared_fb();
var S4 = (v) => v == null ? "" : String(v);
var isAdmin = () => state.me?.role !== "supervisor";
var nc = (v) => S4(v).trim().toUpperCase();
var DAY_EN = { sat: "Saturday", sun: "Sunday", mon: "Monday", tue: "Tuesday", wed: "Wednesday", thu: "Thursday" };
var COL2 = "plans";
var STATUS2 = {
  approved: { t: "Approved", c: "b-success" },
  submitted: { t: "Awaiting approval", c: "b-gold" },
  draft: { t: "Draft at rep", c: "b-secondary" },
  none: { t: "Not submitted", c: "b-danger" }
};
var fmtDT = (ts) => {
  const d = toDate(ts);
  return d ? `${d.toLocaleDateString(dateLoc(), { day: "numeric", month: "short" })}, ${fmtTime(ts)}` : "\u2014";
};
var stOf = (p) => p && STATUS2[S4(p.status)] || STATUS2.none;
var approvedCount = (p) => DAYS.reduce((n, d) => {
  const list3 = dayOf(p, d.key);
  if (!Array.isArray(list3)) return n;
  return n + list3.filter((x3) => (p.approvedDays || []).includes(d.key) || (p.approvedVisits?.[d.key] || []).includes(S4(x3.doctorId))).length;
}, 0);
var planStatusBadge = (p) => {
  if (!p) return stOf(p);
  const total = visitsOf(p), appr = approvedCount(p);
  if (S4(p.status) === "approved") return { t: "Approved", c: "b-success" };
  if (appr > 0) return { t: `Partially approved (${appr}/${total})`, c: "b-navy" };
  return stOf(p);
};
var badge = (p) => {
  const s = planStatusBadge(p);
  return `<span class="badge-soft ${s.c}">${s.t}</span>`;
};
var dayOf = (p, k) => p && p.days && p.days[k] || null;
var num2 = (v) => {
  const n = Number(v);
  return isFinite(n) && n > 0 ? n : 0;
};
var dayVisits = (d) => Array.isArray(d) ? d.length : d ? num2(d.amVisits) + num2(d.pmVisits) : 0;
var visitsOf = (p) => DAYS.reduce((n, d) => n + dayVisits(dayOf(p, d.key)), 0);
var hasPlan = (p) => !!p && DAYS.some((d) => {
  const v = dayOf(p, d.key);
  return Array.isArray(v) ? v.length > 0 : !!v;
});
var dayState = (d) => {
  if (!d) return "none";
  if (Array.isArray(d)) return d.length ? "ok" : "none";
  const amP = num2(d.amVisits) > 0 || S4(d.amStart) || S4(d.amEnd);
  const pmP = num2(d.pmVisits) > 0 || S4(d.pmStart) || S4(d.pmEnd);
  if (!amP && !pmP) return "none";
  const okAM = !amP || S4(d.amStart) && S4(d.amEnd);
  const okPM = !pmP || S4(d.pmStart) && S4(d.pmEnd);
  return okAM && okPM ? "ok" : "pend";
};
var confirmedDays = (p) => DAYS.filter((d) => dayState(dayOf(p, d.key)) === "ok").length;
var pendingDays = (p) => DAYS.filter((d) => dayState(dayOf(p, d.key)) === "pend").length;
var planVisitKeys = (plan) => DAYS.flatMap((d) => {
  const list3 = dayOf(plan, d.key);
  return Array.isArray(list3) ? list3.map((x3) => ({ day: d.key, id: S4(x3.doctorId) })) : [];
});
function approvePatch(plan, { days = [], visits = [] } = {}) {
  const ad = /* @__PURE__ */ new Set([...plan.approvedDays || [], ...days]);
  const av = /* @__PURE__ */ new Set([...plan.approvedVisitIds || [], ...visits]);
  const map2 = { ...plan.approvedVisits || {} };
  let approved = 0;
  DAYS.forEach((d) => {
    const list3 = dayOf(plan, d.key);
    if (!Array.isArray(list3) || !list3.length) return;
    const keep = list3.map((x3) => S4(x3.doctorId)).filter((id) => ad.has(d.key) || av.has(`${d.key}|${id}`));
    approved += keep.length;
    if (keep.length) map2[d.key] = keep;
    else delete map2[d.key];
  });
  const total = planVisitKeys(plan).length, all = total > 0 && approved >= total;
  const ds = { ...plan.dayStatus || {} }, reopened = { ...plan.reopenedDays || {} };
  const acted = new Set(days);
  visits.forEach((k) => acted.add(String(k).split("|")[0]));
  const rj = new Set(plan.rejectedDays || []);
  acted.forEach((k) => {
    ds[k] = "draft";
    reopened[k] = (0, shared_fb_exports.serverTimestamp)();
    rj.delete(k);
  });
  return {
    patch: {
      approvedDays: [...ad],
      approvedVisitIds: [...av],
      approvedVisits: Object.keys(map2).length ? map2 : null,
      status: all ? "approved" : "submitted",
      partiallyApproved: !all && approved > 0,
      approvedCount: approved,
      approvedAt: (0, shared_fb_exports.serverTimestamp)(),
      approvedBy: state.uid || "",
      dayStatus: Object.keys(ds).length ? ds : null,
      reopenedDays: Object.keys(reopened).length ? reopened : null,
      rejectedDays: rj.size ? [...rj] : null
    },
    approved,
    total,
    all
  };
}
function rejectPatch(plan, { days = [], visits = [] } = {}) {
  const rd = /* @__PURE__ */ new Set([...plan.rejectedDays || [], ...days]);
  const rv = /* @__PURE__ */ new Set([...plan.rejectedVisitIds || [], ...visits]);
  const ad = new Set((plan.approvedDays || []).filter((k) => !rd.has(k)));
  const av = new Set((plan.approvedVisitIds || []).filter((k) => !rv.has(k)));
  const map2 = { ...plan.approvedVisits || {} };
  rd.forEach((k) => {
    delete map2[k];
  });
  rv.forEach((k) => {
    const [d, id] = k.split("|");
    if (map2[d]) {
      map2[d] = map2[d].filter((x3) => x3 !== id);
      if (!map2[d].length) delete map2[d];
    }
  });
  let approved = 0;
  DAYS.forEach((d) => {
    const list3 = dayOf(plan, d.key);
    if (!Array.isArray(list3)) return;
    approved += list3.filter((x3) => ad.has(d.key) || av.has(`${d.key}|${S4(x3.doctorId)}`)).length;
  });
  const ds = { ...plan.dayStatus || {} }, reopened = { ...plan.reopenedDays || {} };
  const acted = new Set(days);
  visits.forEach((k) => acted.add(String(k).split("|")[0]));
  acted.forEach((k) => {
    ds[k] = "draft";
    reopened[k] = (0, shared_fb_exports.serverTimestamp)();
  });
  return {
    rejectedDays: [...rd],
    rejectedVisitIds: [...rv],
    approvedDays: [...ad],
    approvedVisitIds: [...av],
    approvedVisits: Object.keys(map2).length ? map2 : null,
    status: "draft",
    dayStatus: Object.keys(ds).length ? ds : null,
    reopenedDays: Object.keys(reopened).length ? reopened : null,
    partiallyApproved: approved > 0,
    approvedCount: approved,
    reopenedAt: (0, shared_fb_exports.serverTimestamp)(),
    reopenedBy: state.uid || ""
  };
}
var shiftOf = (p, dateKey, dayKey) => {
  const sh = p && p.shifts || {};
  const by = sh[dateKey] || sh[dayKey] || {};
  return { AM: by.AM || {}, PM: by.PM || {} };
};
var startPointOf = (p, dateKey, dayKey, shift) => {
  const cur2 = shiftOf(p, dateKey, dayKey)[shift] || {};
  if (cur2.startPoint) return S4(cur2.startPoint);
  const map2 = shift === "AM" ? p && p.startDoctor : p && p.startDoctorPM;
  const id = map2 && (map2[dayKey] || map2[dateKey]);
  if (!id) return "";
  const d = state.doctors?.get(S4(id));
  if (d && d.name) return S4(d.name);
  const e = (asArray(ff.employees)).find((x3) => S4(x3.id) === S4(id));
  return e ? S4(e.name) : "";
};
var ws2 = weekStartOf();
var plans = /* @__PURE__ */ new Map();
var loaded = false;
var loadErr = null;
var busy2 = false;
async function loadWeek(week) {
  const s = await (0, shared_fb_exports.getDocs)((0, shared_fb_exports.query)((0, shared_fb_exports.collection)(db, COL2), (0, shared_fb_exports.where)("weekStart", "==", week)));
  const m = /* @__PURE__ */ new Map();
  s.docs.forEach((d) => {
    const v = { id: d.id, ...d.data() };
    m.set(S4(v.repId), v);
  });
  return m;
}
var bpMgr = "";
var bpRep = "";
var bpMgrRec = () => bpMgr ? (state.managers || []).find((m) => managerValue(m) === bpMgr) || null : null;
// 6.192: فلتر المدير بيقصّر قائمة الموظفين على مناديبه
var bpEmpOk = (e) => {
  if (bpRep && nc(e.code) !== nc(bpRep)) return false;
  if (!bpMgr) return true;
  const m = bpMgrRec();
  return m ? repManagerMatch(e, m) : String(e.manager || "").trim() === String(bpMgr).trim();
};
var rows = () => (asArray(ff.employees)).filter(bpEmpOk).map((e) => {
  const rep = collValues(state.reps).find((r) => nc(r.code) && nc(r.code) === nc(e.code)) || null;
  return { e, rep, plan: rep ? plans.get(S4(rep.id)) || null : null };
});
var empById = (id) => (asArray(ff.employees)).find((x3) => x3.id === id) || null;
function shellButtons() {
  return `<div class="d-flex align-items-center gap-2">
      <button class="btn btn-soft btn-sm" data-wk="-1" title="Previous week"><i class="bi bi-chevron-left"></i></button>
      <b class="plan-wk">${esc(fmtShortDate(ws2))} \u2013 ${esc(fmtShortDate(addDays(ws2, 6)))}</b>
      <button class="btn btn-soft btn-sm" data-wk="1" title="Next week"><i class="bi bi-chevron-right"></i></button>
      <button class="btn btn-soft btn-sm" data-wk="0">This week</button>
    </div>`;
}
function bindWeek(host) {
  $$("[data-wk]", host).forEach((b) => {
    b.onclick = async () => {
      const n = Number(b.dataset.wk);
      ws2 = n === 0 ? weekStartOf() : addDays(ws2, n * 7);
      await reload(host);
    };
  });
}
async function reload(host) {
  loaded = false;
  loadErr = null;
  draw(host);
  try {
    plans = await loadWeek(ws2);
  } catch (e) {
    loadErr = e;
    try {
      console.warn("plans load failed:", e && (e.code || e.message) || e);
    } catch (x3) {
    }
  }
  loaded = true;
  draw(host);
}
function drawList(host, arg) {
  if (!ffReady("employees")) {
    host.innerHTML = skeleton(4);
    return;
  }
  const list3 = rows();
  const withPlan = list3.filter((x3) => hasPlan(x3.plan));
  const approved = list3.filter((x3) => S4(x3.plan?.status) === "approved").length;
  const waiting = list3.filter((x3) => S4(x3.plan?.status) === "submitted").length;
  const missing = list3.length - withPlan.length;
  host.innerHTML = pageHead("Visits Plans", "", `${lvClearBtn()}${reportButtons("bp")}`) + `
  ${loadErr ? `<div class="alert alert-warning py-2 small d-flex align-items-center justify-content-between gap-2"><span>This week's plans could not be loaded. Check the connection and try again.</span><button class="btn btn-soft btn-sm" id="bp-retry">Try again</button></div>` : ""}
  <div class="lvkpis">
      <div class="lvkpi"><span class="ic"><i class="bi bi-calendar-week"></i></span><div><b>${withPlan.length}</b><span>Plans this week</span></div></div>
      <div class="lvkpi ok"><span class="ic"><i class="bi bi-check2-circle"></i></span><div><b>${approved}</b><span>Approved</span></div></div>
      <div class="lvkpi gd"><span class="ic"><i class="bi bi-hourglass-split"></i></span><div><b>${waiting}</b><span>Awaiting approval</span></div></div>
      <div class="lvkpi bad"><span class="ic"><i class="bi bi-exclamation-circle"></i></span><div><b>${missing}</b><span>No plan yet</span></div></div>
    </div>
  <div class="card-x">
    <div class="d-flex align-items-center justify-content-between flex-wrap gap-2 mb-3">
      ${shellButtons()}
      ${lvCombo("bp-mgr", "Manager", 180)}
      <div style="width:230px"><span class="lvhint">Rep</span><div id="bp-rep"></div></div>
      <button class="btn btn-soft btn-sm" id="bp-approve-days" disabled title="Tick the days you approve, then press here"><i class="bi bi-check2-square ms-1"></i> Approve selected days</button>
      <span class="lvhint ms-auto">${approved} of ${list3.length} plans approved</span>
    </div>
    <div id="bp-tbl"></div>
  </div>`;
  wireReport(host, "bp", {
    title: "Visits Plans",
    name: "Visits Plans",
    filename: `visits-plans-${ws2}.xlsx`,
    meta: () => [`Week ${ws2}`, `${list3.length} employees`],
    getPart: () => {
      try {
        return partFromCols(BP_COLS, list3, "Visits Plans");
      } catch (e) {
        return partFromTable(host, "Visits Plans");
      }
    }
  });
  bindWeek(host);
  lvWireCombo(host, "bp-mgr", (state.managers || []).map((m) => ({ v: managerValue(m), label: m.name || "", code: m.code || "" })), (v) => {
    bpMgr = v;
    drawList(host, arg);
  }, bpMgr);
  const bpRepBox = $("#bp-rep", host);
  if (bpRepBox) {
    const mgrRec = bpMgrRec();
    const mgrOk = (e) => {
      if (!bpMgr) return true;
      return mgrRec ? repManagerMatch(e, mgrRec) : String(e.manager || "").trim() === String(bpMgr).trim();
    };
    const repItems = (asArray(ff.employees) || []).filter(mgrOk).map((e) => ({ v: S4(e.code), label: S4(e.name) || S4(e.code), sub: S4(e.code) })).filter((x3) => x3.v).sort((a, b) => a.label.localeCompare(b.label));
    bpRepBox.innerHTML = picker({ id: "bp-rep-pick", value: bpRep, allLabel: "All reps", placeholder: "Search rep name or code", items: repItems });
    bindPicker(host, "bp-rep-pick", (v) => {
      bpRep = v;
      drawList(host, arg);
    });
  }
  const rb = $("#bp-retry", host);
  if (rb) rb.onclick = async () => {
    rb.disabled = true;
    await reload(host);
  };
  if (!list3.length) {
    $("#bp-tbl", host).innerHTML = empty("bi-person-badge", "No employee records yet. Add them in Field Force \u2192 Employees.");
    return;
  }
  if (!loaded) {
    $("#bp-tbl", host).innerHTML = skeleton(2);
    return;
  }
  const BP_COLS = [
    { t: "Employee", render: (x3) => `<b>${esc(x3.e.name || "\u2014")}</b><div class="hint">${esc(x3.e.code || "")}</div>`, val: (x3) => S4(x3.e.name) },
    { t: "Job title", render: (x3) => esc(x3.e.title || "\u2014"), val: (x3) => S4(x3.e.title) },
    { t: "Manager", render: (x3) => esc(x3.e.manager || "\u2014"), val: (x3) => S4(x3.e.manager) },
    // v6.87: أعمدة الأيام (Sat..Fri) اتشالت من جدول Visits Plans — الأيام بتتشاف من View،
    // والاعتماد بيتم من زر «Approve selected days» اللي بيفتح نافذة فيها أيام كل خطة.
    { t: "Status", render: (x3) => badge(x3.plan), val: (x3) => S4(x3.plan?.status || "none") },
    { t: "Visits count", render: (x3) => hasPlan(x3.plan) ? `<b>${visitsOf(x3.plan)}</b>` : "\u2014", val: (x3) => visitsOf(x3.plan) },
    { t: "Submitted at", render: (x3) => esc(fmtDT(x3.plan?.submittedAt)), val: (x3) => toDate(x3.plan?.submittedAt)?.getTime() || 0 },
    { t: "", cls: "text-end", render: (x3) => `<div class="rq-act"><button class="btn btn-soft btn-sm" data-view="${esc(x3.e.id)}"><i class="bi bi-eye"></i> View</button>${x3.plan && isAdmin() ? `<button class="btn btn-soft btn-sm rq-rej" data-delplan="${esc(x3.plan.id)}" title="Delete plan"><i class="bi bi-trash"></i></button>` : ""}</div>` }
  ];
  const sorted3 = list3.slice().sort((a, b) => {
    const pa = hasPlan(a.plan) ? 1 : 0, pb = hasPlan(b.plan) ? 1 : 0;
    if (pa !== pb) return pb - pa;
    const ta = toDate(a.plan?.submittedAt)?.getTime() || 0, tb = toDate(b.plan?.submittedAt)?.getTime() || 0;
    if (ta !== tb) return tb - ta;
    return S4(a.e.name).localeCompare(S4(b.e.name));
  });
  dataTable($("#bp-tbl", host), BP_COLS, sorted3, { pageSize: 50, searchPlaceholder: "Search name, code or anything\u2026" });
  const bulk = $("#bp-approve-days", host);
  if (bulk) {
    bulk.disabled = false;
    bulk.onclick = () => {
      const pickable = list3.filter((x3) => hasPlan(x3.plan) && ["submitted", "approved"].includes(S4(x3.plan.status)));
      if (!pickable.length) {
        toast2("No submitted plan in this week", "err");
        return;
      }
      const body = `<div class="small text-secondary mb-3">Tick the days you want to approve, then press Approve selected days.</div>` + pickable.map((x3) => {
        const chips = DAYS.map((d, i) => {
          const dk = planDayKey(ws2, i);
          const arr = dayOf(x3.plan, d.key);
          const n = Array.isArray(arr) ? arr.length : 0;
          const lab = `${(DAY_EN[d.key] || d.key).slice(0, 3)} ${esc(dk.slice(8))}`;
          if (!n) return `<span class="badge-soft b-secondary">${lab} · 0</span>`;
          const apprIds = x3.plan.approvedVisits?.[d.key] || [];
          const all = (x3.plan.approvedDays || []).includes(d.key) || apprIds.length >= n;
          return `<label class="badge-soft ${all ? "b-success" : "b-gold"} d-inline-flex align-items-center gap-1 mb-0"><input type="checkbox" class="bp-pick-ck" data-plan="${esc(x3.plan.id)}" data-day="${esc(d.key)}" data-rep="${esc(x3.rep?.id || "")}" ${all ? "checked" : ""}> ${lab} · ${n}</label>`;
        }).join("");
        return `<div class="mb-3"><div class="d-flex align-items-center gap-2 mb-1"><b>${esc(x3.e.name || "\u2014")}</b>${badge(x3.plan)}</div><div class="d-flex flex-wrap gap-2">${chips}</div></div>`;
      }).join("");
      modal("Approve selected days", body, {
        size: "modal-lg",
        footer: `<button class="btn btn-soft px-3" data-bs-dismiss="modal">Close</button><button class="btn btn-gold px-3" id="bp-pk-go">Approve selected days</button>`,
        onMount: (w, api) => {
          $("#bp-pk-go", w).onclick = async () => {
            const picked = [...w.querySelectorAll(".bp-pick-ck")].filter((c) => c.checked);
            if (!picked.length) {
              toast2("Tick at least one day", "err");
              return;
            }
            const byPlan = /* @__PURE__ */ new Map();
            picked.forEach((c) => {
              if (!byPlan.has(c.dataset.plan)) byPlan.set(c.dataset.plan, { days: /* @__PURE__ */ new Set(), rep: c.dataset.rep });
              byPlan.get(c.dataset.plan).days.add(c.dataset.day);
            });
            const label = `Approve ${picked.length} day${picked.length === 1 ? "" : "s"} in ${byPlan.size} plan${byPlan.size === 1 ? "" : "s"}`;
            if (!await confirmBox(`${label}? The reps get a notification with what was approved.`, "Approve selected days")) return;
            let done = 0;
            for (const [pid, info] of byPlan) {
              const row2 = list3.find((x3) => S4(x3.plan?.id) === S4(pid));
              if (!row2) continue;
              const res = approvePatch(row2.plan, { days: [...info.days] });
              try {
                await wqUpd((0, shared_fb_exports.doc)(db, COL2, pid), res.patch);
                if (row2.plan) plans.set(S4(row2.plan.repId), { ...row2.plan, ...res.patch, approvedAt: row2.plan.approvedAt });
                if (info.rep) {
                  const what = [...info.days].map((k) => DAY_EN[k] || k).join(", ");
                  await notifyRep(info.rep, `The manager approved ${what} in your plan for week ${ws2}.`, "plan").catch(() => {
                  });
                }
                done++;
              } catch (e) {
                toast2(e.message || String(e), "err");
              }
            }
            try {
              api.close();
            } catch (e) {
            }
            if (done) toast2(`${done} plan${done === 1 ? "" : "s"} updated`, "ok");
            await reload(host);
          };
        }
      });
    };
  }
  const bpTbl = $("#bp-tbl", host);
  if (bpTbl && !bpTbl.dataset.viewWired) {
    bpTbl.dataset.viewWired = "1";
    bpTbl.addEventListener("click", (ev) => {
      const b = ev.target.closest("[data-view]");
      if (!b) return;
      ev.preventDefault();
      const id = b.dataset.view;
      try {
        location.hash = `#/b-plans/${id}`;
      } catch (e) {
      }
      drawPlan(host, id);
    });
  }
  $$("[data-delplan]", host).forEach((b) => {
    b.onclick = async () => {
      if (!await confirmBox("Delete this week's plan? The rep will have to submit it again.", "Delete", true)) return;
      try {
        await wqDel2((0, shared_fb_exports.doc)(db, COL2, b.dataset.delplan));
        await dropNotifsFor({ planId: b.dataset.delplan });
        toast2("Plan deleted", "ok");
        await reload(host);
      } catch (e) {
        toast2(e.message || String(e), "err");
      }
    };
  });
}
var selDay = null;
var selEmp = null;
async function drawPlan(host, empId) {
  const e = empById(empId);
  if (!e) {
    location.hash = "#/b-plans";
    return;
  }
  const rep = collValues(state.reps).find((r) => nc(r.code) && nc(r.code) === nc(e.code)) || null;
  const plan = rep ? plans.get(S4(rep.id)) || null : null;
  const ini5 = S4(e.name).trim().split(/\s+/).slice(0, 2).map((w) => w[0] || "").join("").toUpperCase();
  const rejectedDays = new Set(plan?.rejectedDays || []);
  const rejectedVisits = new Set(plan?.rejectedVisitIds || []);
  if (selEmp !== empId) {
    selEmp = empId;
    selDay = null;
  }
  if (!selDay) {
    const fw = DAYS.find((d) => (dayOf(plan, d.key) || []).length);
    selDay = fw ? fw.key : "sat";
  }
  const selIdx = Math.max(0, DAYS.findIndex((d) => d.key === selDay));
  const selKey = DAYS[selIdx].key, selDate = planDayKey(ws2, selIdx);
  const selList = (dayOf(plan, selKey) || []).slice();
  const specOf = (x3) => S4(x3.specialty || state.doctors?.get(S4(x3.doctorId))?.specialty || "");
  const dayStatus = (key) => {
    const list3 = dayOf(plan, key);
    const arr = Array.isArray(list3) ? list3 : [];
    if (!arr.length) return null;
    const appr = arr.filter((x3) => (plan.approvedDays || []).includes(key) || (plan.approvedVisits?.[key] || []).includes(S4(x3.doctorId))).length;
    if (rejectedDays.has(key)) return { t: "Returned for editing", c: "b-danger" };
    if ((plan?.reopenedDays || {})[key] && !(plan.approvedDays || []).includes(key) && !(plan.approvedVisits?.[key] || []).length) return { t: "Open for the rep to edit", c: "b-navy" };
    if (appr === arr.length) return { t: "Approved", c: "b-success" };
    if (appr > 0) return { t: `${appr} of ${arr.length} approved`, c: "b-navy" };
    if (S4(plan?.status) === "draft") return { t: "Draft at rep", c: "b-secondary" };
    return { t: "Awaiting approval", c: "b-secondary" };
  };
  const canDecide = ["submitted", "approved"].includes(S4(plan?.status));
  const confirmed = confirmedDays(plan);
  const pending2 = pendingDays(plan);
  const total = visitsOf(plan);
  const st4 = stOf(plan);
  const shOf = (v) => /^p/i.test(S4(v.shift)) ? "PM" : "AM";
  const halfHtml = (sh) => {
    const list3 = selList.filter((v) => shOf(v) === sh);
    const dayAppr = (plan?.approvedDays || []).includes(selKey);
    const apprIds = plan?.approvedVisits?.[selKey] || [];
    const isOk = (v) => dayAppr || apprIds.includes(S4(v.doctorId));
    const okAll = list3.length > 0 && list3.every(isOk);
    const anyNo = rejectedDays.has(selKey) || list3.some((v) => rejectedVisits.has(S4(v.doctorId)));
    const kind = !list3.length ? "none" : okAll ? "approved" : anyNo ? "returned" : "wait";
    const chip = kind === "approved" ? '<span class="badge-soft b-success">Approved</span>' : kind === "returned" ? '<span class="badge-soft b-danger">Returned for editing</span>' : kind === "none" ? '<span class="badge-soft b-secondary">No visits</span>' : '<span class="badge-soft b-gold">Waiting approval</span>';
    const sh2 = shiftOf(plan, selDate, selKey)[sh] || {};
    const stTime = S4(sh2.startTime) || "";
    const stPoint = startPointOf(plan, selDate, selKey, sh);
    const acts = canDecide && list3.length ? `<span class="pl-shacts">${okAll || kind === "approved" ? "" : `<button type="button" class="pl-sb ok" data-dayshift="${sh}|ok" title="Approve the ${sh} visits of this day"><i class="bi bi-check2-all"></i> Approve</button>`}<button type="button" class="pl-sb no" data-dayshift="${sh}|no" title="Return the ${sh} visits"><i class="bi bi-x-lg"></i> Return</button></span>` : "";
    const rows5 = list3.map((v, i) => {
      const meta = [specOf(v), S4(v.area)].filter(Boolean).join(" · ");
      return `<div class="pl-v"><span class="pl-n">${i + 1}</span><span class="pl-vn"><b>${esc(v.doctorName || v.name || "")}</b><small>${esc(meta || "\u2014")}</small></span>${isOk(v) ? '<span class="badge-soft b-success">Approved</span>' : '<span class="badge-soft b-gold">Pending</span>'}</div>`;
    }).join("");
    return `<div class="pl-half ${sh.toLowerCase()}">
      <div class="pl-sh">
        <span class="ttl"><i class="bi ${sh === "AM" ? "bi-sunrise" : "bi-sunset"}"></i> ${sh}</span>
        <span class="pl-chip">${list3.length} visit${list3.length === 1 ? "" : "s"}</span>
        ${chip}
        ${acts}
      </div>
      <div class="pl-start"><i class="bi bi-geo-alt"></i> Start <b>${esc(stTime || "\u2014")}</b> · ${esc(stPoint || "no start point")}</div>
      ${rows5 || '<div class="pl-empty">No visits planned in this shift</div>'}
    </div>`;
  };
  const selecting = S4(plan?.status) === "submitted";
  const approvalFields = (key) => {
    const list3 = dayOf(plan, key);
    if (!Array.isArray(list3) || !list3.length || !selecting && !plan?.approvedVisits) return "";
    return `<div class="plan-review" data-review-day="${key}">${selecting ? `<label><input type="checkbox" class="form-check-input" data-review-all> Select whole day</label>` : ""}${list3.map((x3) => `<div class="plan-review-row"><label><input type="checkbox" class="form-check-input" data-review-visit value="${esc(x3.doctorId)}" ${selecting ? "" : "disabled"} ${!selecting && plan.approvedVisits[key]?.includes(x3.doctorId) ? "checked" : ""}> ${esc(x3.doctorName)}</label>${selecting ? `<button type="button" class="btn btn-soft btn-sm plan-mini-x" data-vno="${esc(key)}|${esc(x3.doctorId)}" title="Reject this visit"><i class="bi bi-x"></i></button>` : ""}</div>`).join("")}</div>`;
  };
  host.innerHTML = `<div data-plan-detail="1">
  <a class="back-link" href="#/b-plans"><i class="bi bi-arrow-left"></i> Back to Visits Plans</a>
  <div class="rep-hero">
    <div class="rh-av"><div class="avatar-fb" style="width:66px;height:66px;font-size:1.3rem">${esc(ini5 || "?")}</div></div>
    <div class="rh-info">
      <div class="rh-name">${esc(e.name || "\u2014")} <span class="badge-soft ${planStatusBadge(plan).c}" style="font-size:.72rem">${planStatusBadge(plan).t}</span></div>
      <div class="rh-meta">
        <span><i class="bi bi-upc"></i>${esc(e.code || "\u2014")}</span>
        <span><i class="bi bi-person-badge"></i>${esc(e.title || "\u2014")}</span>
        <span><i class="bi bi-diagram-3"></i>Manager: ${esc(e.manager || "\u2014")}</span>
        <span><i class="bi bi-calendar-week"></i>${esc(fmtShortDate(ws2))} \u2013 ${esc(fmtShortDate(addDays(ws2, 6)))}</span>
      </div>
      <div class="rh-act">
        ${S4(plan?.status) === "submitted" ? `<button class="btn btn-gold btn-sm" data-approve="${esc(plan.id)}"><i class="bi bi-check2-circle"></i> Approve plan</button>` : ""}
        ${["submitted", "approved"].includes(S4(plan?.status)) ? `<button class="btn btn-soft btn-sm" data-reopen="${esc(plan.id)}"><i class="bi bi-arrow-counterclockwise"></i> ${plan.status === "submitted" ? "Return for editing" : "Reopen"}</button>` : ""}
        ${plan && isAdmin() ? `<button class="btn btn-soft btn-sm rq-rej" data-delplan2="${esc(plan.id)}"><i class="bi bi-trash"></i> Delete plan</button>` : ""}
        ${reportButtons("bpd")}
        <button class="btn btn-soft btn-sm" data-back="1"><i class="bi bi-arrow-left"></i> All plans</button>
      </div>
    </div>
    <div class="rh-rate"><b>${total}</b><span>planned visits</span><small>${confirmed} of 6 days</small></div>
  </div>

  <div class="hero-kpis">
    <div class="mini"><span>Expected visits</span><b>${total}</b></div>
    <div class="mini"><span>Days confirmed</span><b style="color:var(--ok)">${confirmed}</b></div>
    <div class="mini"><span>Days pending</span><b style="color:var(--gold-ink)">${pendingDays(plan)}</b></div>
    <div class="mini"><span>Submitted at</span><b style="font-size:.95rem">${esc(fmtDT(plan?.submittedAt))}</b></div>
  </div>

  <div class="card-x">
    <div class="pl-cardhead">
      <div class="pl-week">${DAYS.map((d, i) => {
    const dk = planDayKey(ws2, i), st5 = dayStatus(d.key), n = (dayOf(plan, d.key) || []).length;
    const dc = !st5 ? "none" : st5.c === "b-success" ? "ok" : st5.c === "b-danger" ? "bad" : "wait";
    return `<button type="button" class="pl-day${d.key === selKey ? " on" : ""}" data-selday="${esc(d.key)}" title="${esc((DAY_EN[d.key] || d.key))} ${esc(dk)}">
        <span class="d1">${esc((DAY_EN[d.key] || d.key).slice(0, 3).toUpperCase())}</span>
        <span class="d2">${esc(dk.slice(8))}</span>
        <span class="d3"><i class="pl-dot ${dc}"></i>${n || "\u2014"}</span></button>`;
  }).join("")}</div>
      <div class="pl-acts">
        <button class="pl-ib" data-bpwk="-1" title="Previous week" aria-label="Previous week"><i class="bi bi-chevron-left"></i></button>
        <button class="pl-ib" data-bpwk="1" title="Next week" aria-label="Next week"><i class="bi bi-chevron-right"></i></button>
        <button class="pl-ib" data-bpwk="0" title="This week" aria-label="This week"><i class="bi bi-calendar-week"></i></button>
      </div>
    </div>

    <div class="pl-daybar">
      <i class="pl-dot ${(() => {
    const st5 = dayStatus(selKey);
    return !st5 ? "none" : st5.c === "b-success" ? "ok" : st5.c === "b-danger" ? "bad" : "wait";
  })()}"></i>
      <span class="pl-dayt">${esc(DAY_EN[selKey] || selKey)} ${esc(fmtShortDate(selDate))}</span>
      <span class="pl-daym">${selList.length} visits${selList.length ? ` · AM ${selList.filter((v) => shOf(v) === "AM").length} · PM ${selList.filter((v) => shOf(v) === "PM").length}` : ""}</span>
      ${dayStatus(selKey) ? `<span class="badge-soft ${dayStatus(selKey).c} ms-auto">${dayStatus(selKey).t}</span>` : `<span class="badge-soft b-secondary ms-auto">No visits</span>`}
    </div>

    <div class="pl-split" data-review-day="${esc(selKey)}">
      ${halfHtml("AM")}
      <div class="pl-div"></div>
      ${halfHtml("PM")}
    </div>

    <div class="pl-foot">
      <span class="pl-chip">1 day selected · ${selList.length} visits</span>
      <span class="pl-gap"></span>
      ${canDecide && selList.length ? `<button type="button" class="pl-sb undo" data-dayclear="1" title="Clear the approval of this day"><i class="bi bi-arrow-counterclockwise"></i> Clear this day</button>
      <button type="button" class="pl-sb no" data-dayno="${esc(selKey)}"><i class="bi bi-x-lg"></i> Return for editing</button>
      ${(dayStatus(selKey) || {}).c === "b-success" ? "" : `<button type="button" class="pl-sb ok" data-dayok="${esc(selKey)}"><i class="bi bi-check2-all"></i> Approve whole day</button>`}` : ""}
    </div>
  </div></div>`;
  $("[data-back]", host)?.addEventListener("click", () => {
    location.hash = "#/b-plans";
  });
  $$("[data-selday]", host).forEach((b) => {
    b.onclick = () => {
      selDay = b.dataset.selday;
      drawPlan(host, empId);
    };
  });
  $$("[data-bpwk]", host).forEach((b) => {
    b.onclick = async () => {
      const n = Number(b.dataset.bpwk);
      ws2 = n === 0 ? weekStartOf() : addDays(ws2, n * 7);
      selDay = null;
      await reload(host);
    };
  });
  $$("[data-review-day]", host).forEach((box) => {
    const all = $("[data-review-all]", box), parts = $$("[data-review-visit]", box);
    if (!all) return;
    all.onchange = () => parts.forEach((p) => {
      p.checked = all.checked;
    });
    parts.forEach((p) => p.onchange = () => {
      all.checked = parts.every((x3) => x3.checked);
      all.indeterminate = !all.checked && parts.some((x3) => x3.checked);
    });
  });
  const doApprove = async (days = [], visits = [], label = "Approve") => {
    if (!plan) return toast2("No plan to approve yet", "err");
    if (!days.length && !visits.length) return toast2("Select a day or at least one visit first", "err");
    if (!await confirmBox(`${label}? The rep gets a notification with what was approved.`, label)) return;
    const res = approvePatch(plan, { days, visits });
    busy2 = true;
    try {
      await wqUpd((0, shared_fb_exports.doc)(db, COL2, plan.id), res.patch);
      plans.set(S4(rep?.id || plan.repId), { ...plan, ...res.patch, approvedAt: plan.approvedAt });
      draw();
      if (rep) await notifyRep(S4(rep.id), res.all ? `The manager approved your whole plan for week ${ws2}.` : `The manager approved ${res.approved} of ${res.total} visits in your plan for week ${ws2}.`, "plan").catch(() => {
      });
      toast2(res.all ? "Whole plan approved" : `${res.approved} of ${res.total} visits approved`, "ok");
    } catch (x3) {
      toast2(x3.message || String(x3), "err");
    }
    busy2 = false;
    await reload(host);
  };
  const doUnapprove = async (visits = [], label = "Clear approval") => {
    if (!plan) return;
    if (!visits.length) return toast2("Nothing approved on this day yet", "err");
    if (!await confirmBox(`${label}? Those visits go back to waiting for approval.`, label)) return;
    busy2 = true;
    try {
      const next = { ...(plan.approvedVisits || {}) };
      let touched = 0;
      visits.forEach((k) => {
        const [dk, did] = String(k).split("|");
        const before = next[dk] || [];
        const after = before.filter((x3) => x3 !== did);
        if (after.length !== before.length) touched++;
        if (after.length) next[dk] = after;
        else delete next[dk];
      });
      if (!touched) return toast2("Nothing approved on this day yet", "err");
      const anyLeft = Object.keys(next).length > 0;
      const patch = { approvedVisits: anyLeft ? next : null, status: anyLeft ? plan.status : "submitted" };
      await wqUpd((0, shared_fb_exports.doc)(db, COL2, plan.id), { ...patch, updatedAt: (0, shared_fb_exports.serverTimestamp)() });
      plans.set(S4(rep?.id || plan.repId), { ...plan, ...patch });
      toast2("Approval cleared", "ok");
    } catch (x3) {
      toast2(x3.message || String(x3), "err");
    }
    busy2 = false;
    await reload(host);
  };
  const doReject = async (days = [], visits = [], label = "Reject") => {
    if (!plan) return;
    if (!days.length && !visits.length) return toast2("Select a day or at least one visit first", "err");
    if (!await confirmBox(`${label}? It goes back to the rep for editing and they get a notification.`, label, true)) return;
    busy2 = true;
    try {
      const rp = rejectPatch(plan, { days, visits });
      await wqUpd((0, shared_fb_exports.doc)(db, COL2, plan.id), rp);
      plans.set(S4(rep?.id || plan.repId), { ...plan, ...rp, reopenedAt: plan.reopenedAt });
      const what = days.length ? days.map((k) => DAY_EN[k] || k).join(", ") : `${visits.length} visit${visits.length === 1 ? "" : "s"}`;
      if (rep) await notifyRep(S4(rep.id), `The manager returned ${what} in your plan for week ${ws2} for editing. Fix it and resend.`, "plan").catch(() => {
      });
      toast2("Returned to the rep for editing", "ok");
    } catch (x3) {
      toast2(x3.message || String(x3), "err");
    }
    busy2 = false;
    await reload(host);
  };
  const reportParts = () => {
    const head = {
      name: "Week summary",
      headers: ["Day", "Date", "Status", "Visits count", "Submitted at"],
      rows: DAYS.map((d, i) => {
        const list3 = dayOf(plan, d.key) || [];
        const st22 = dayStatus(d.key);
        return [DAY_EN[d.key] || d.key, planDayKey(ws2, i), st22 ? st22.t : "No plan", list3.length, list3.length ? fmtDT(plan?.submittedAt) : "\u2014"];
      })
    };
    const dayParts = DAYS.map((d, i) => {
      const list3 = dayOf(plan, d.key) || [];
      if (!list3.length) return null;
      const dk = planDayKey(ws2, i);
      const st22 = dayStatus(d.key);
      const rows2 = list3.map((x3, n) => [n + 1, x3.doctorName || x3.name || "", specOf(x3), S4(x3.area), x3.shift || ""]);
      ["AM", "PM"].forEach((shf) => rows2.push(["", `${shf} day start`, `Time: ${fmtClock((shiftOf(plan, dk, d.key)[shf] || {}).startTime) || "\u2014"}`, `Start point: ${startPointOf(plan, dk, d.key, shf) || "\u2014"}`, ""]));
      return {
        name: `${DAY_EN[d.key] || d.key} ${fmtShortDate(dk)}${st22 ? " \u2014 " + st22.t : ""}`,
        headers: ["#", "Doctor", "Specialty", "Area", "Shift"],
        rows: rows2
      };
    }).filter(Boolean);
    const totals = {
      name: "Totals",
      headers: ["Item", "Value"],
      rows: [
        ["Expected visits", String(total)],
        ["Days confirmed", String(confirmed)],
        ["Days pending", String(pendingDays(plan))],
        ["Plan status", planStatusBadge(plan).t],
        ["Submitted at", plan?.submittedAt ? fmtDT(plan.submittedAt) : "\u2014"],
        ["Approved at", plan?.approvedAt ? fmtDT(plan.approvedAt) : "\u2014"]
      ]
    };
    return [head, ...dayParts, totals];
  };
  wireReport(host, "bpd", {
    title: `Visits plan \u2014 ${e.name || ""}`.trim(),
    sub: `${e.code || "\u2014"} · ${e.title || "\u2014"} · Manager: ${e.manager || "\u2014"} · Week ${fmtShortDate(ws2)} \u2013 ${fmtShortDate(addDays(ws2, 6))}`,
    meta: () => [
      `Expected visits: ${total}`,
      `Days confirmed: ${confirmed}`,
      `Days pending: ${pendingDays(plan)}`,
      `Submitted at: ${plan?.submittedAt ? fmtDT(plan.submittedAt) : "\u2014"}`
    ],
    filename: `visits-plan-${e.code || e.id}-${ws2}.xlsx`,
    getPart: reportParts
  });
  $("[data-approve]", host)?.addEventListener("click", async () => {
    if (busy2) return;
    const days = [], visits = [];
    $$("[data-review-day]", host).forEach((box) => {
      const parts = $$("[data-review-visit]", box);
      if (!parts.length) return;
      if ($("[data-review-all]", box)?.checked || parts.every((p) => p.checked)) days.push(box.dataset.reviewDay);
      else parts.filter((p) => p.checked).forEach((p) => visits.push(`${box.dataset.reviewDay}|${p.value}`));
    });
    if (!days.length && !visits.length) {
      const allDays = DAYS.filter((d) => (dayOf(plan, d.key) || []).length).map((d) => d.key);
      if (!allDays.length) return toast2("This plan has no visits yet.", "err");
      return doApprove(allDays, [], "Approve plan");
    }
    await doApprove(days, visits, "Approve selected");
  });
  $$("[data-rmdoc]", host).forEach((b) => {
    b.onclick = async () => {
      if (!plan) return;
      if (S4(plan.status) === "approved") return toast2("Reopen the plan before editing it.", "err");
      const [dk, docId] = String(b.dataset.rmdoc).split("|");
      const list3 = (dayOf(plan, dk) || []).filter((x3) => S4(x3.doctorId) !== docId);
      if (!await confirmBox("Remove this doctor from the plan for that day?", "Remove", true)) return;
      try {
        await wqUpd((0, shared_fb_exports.doc)(db, COL2, plan.id), { days: { ...plan.days || {}, [dk]: list3 }, updatedAt: (0, shared_fb_exports.serverTimestamp)() });
        toast2("Removed from the plan", "ok");
        await reload(host);
      } catch (x3) {
        toast2(x3.message || String(x3), "err");
      }
    };
  });
  $$("[data-dayok]", host).forEach((b) => {
    b.onclick = () => doApprove([b.dataset.dayok], [], "Approve this day");
  });
  $$("[data-dayno]", host).forEach((b) => {
    b.onclick = () => doReject([b.dataset.dayno], [], "Reject this day");
  });
  $$("[data-dayshift]", host).forEach((b) => {
    b.onclick = () => {
      const [sh, act] = String(b.dataset.dayshift || "").split("|");
      const ids = (dayOf(plan, selKey) || []).filter((x3) => S5(x3.shift) === sh).map((x3) => `${selKey}|${S4(x3.doctorId)}`);
      if (!ids.length) return toast2(`No ${sh} visits on this day`, "err");
      if (act === "ok") return doApprove([], ids, `Approve the ${sh} visits`);
      return doReject([], ids, `Return the ${sh} visits`);
    };
  });
  $$("[data-dayclear]", host).forEach((b) => {
    b.onclick = () => {
      const ids = (dayOf(plan, selKey) || []).map((x3) => `${selKey}|${S4(x3.doctorId)}`);
      return doUnapprove(ids, "Clear this day's approval");
    };
  });
  $$("[data-vno]", host).forEach((b) => {
    b.onclick = () => doReject([], [b.dataset.vno], "Reject this visit");
  });
  $("[data-delplan2]", host)?.addEventListener("click", async () => {
    if (!await confirmBox("Delete this week's plan? The rep will have to submit it again.", "Delete", true)) return;
    try {
      await wqDel2((0, shared_fb_exports.doc)(db, COL2, plan.id));
      await dropNotifsFor({ planId: plan.id });
      toast2("Plan deleted", "ok");
      location.hash = "#/b-plans";
    } catch (e2) {
      toast2(e2.message || String(e2), "err");
    }
  });
  $("[data-reopen]", host)?.addEventListener("click", async () => {
    if (busy2) return;
    const action = plan.status === "submitted" ? "Return" : "Reopen";
    if (!await confirmBox(`${action} ${esc(e.name)}'s plan for editing? It goes back to the rep.`, action)) return;
    busy2 = true;
    try {
      await wqUpd((0, shared_fb_exports.doc)(db, COL2, plan.id), { status: "draft", approvedVisits: null, reopenedAt: (0, shared_fb_exports.serverTimestamp)(), reopenedBy: state.uid || "" });
      plans.set(S4(rep.id), { ...plan, status: "draft", approvedVisits: null });
      toast2(action === "Return" ? "Plan returned for editing" : "Plan reopened", "ok");
    } catch (x3) {
      toast2(x3.message || String(x3), "err");
    }
    busy2 = false;
    drawPlan(host, empId);
  });
}
var cur = { host: null, arg: void 0 };
function draw() {
  if (!cur.host?.isConnected) return;
  if (cur.arg) drawPlan(cur.host, cur.arg);
  else drawList(cur.host, cur.arg);
}
onFF(() => draw());
function mergeLivePlans() {
  let any = false;
  [...state.plans.values()].forEach((p) => {
    if (S4(p.weekStart) !== S4(ws2)) return;
    plans.set(S4(p.repId), p);
    any = true;
  });
  return any;
}
subscribe(() => {
  try {
    paintPendingBadges();
  } catch (e) {
  }
  if (!cur.host || !cur.host.isConnected) return;
  const el = document.activeElement;
  if (el && cur.host.contains(el) && /^(INPUT|SELECT|TEXTAREA)$/.test(el.tagName)) return;
  mergeLivePlans();
  draw();
});
var dash_page_bplans_default = {
  title: "Visits Plans",
  destroy() {
    cur = { host: null, arg: void 0 };
  },
  render(host, arg) {
    if (arg && cur.host === host && cur.arg === arg && host.querySelector("[data-plan-detail]")) return;
    cur = { host, arg };
    if (!ws2) ws2 = weekStartOf();
    draw();
    if (!arg || !loaded) {
      loadWeek(ws2).then((m) => {
        plans = m;
        loaded = true;
        loadErr = null;
        draw();
      }).catch((e) => {
        loadErr = e;
        loaded = true;
        draw();
      });
    }
  }
};

// dash-page-requests.js
init_shared_fb();
var COL3 = "settings";
var ALLOWANCE = 21;
var roleAllowance = () => {
  const n = Number(state.branding?.roleSettings?.rep?.leaveBalance);
  return Number.isFinite(n) && n > 0 ? n : ALLOWANCE;
};
var MAX_FILES = 3;
var MAX_FILE = 350 * 1024;
var S5 = (v) => v == null ? "" : String(v);
var nc2 = (v) => S5(v).trim().toUpperCase();
var st2 = (r) => r.status === "approved" ? { t: "Approved", c: "b-success" } : r.status === "rejected" ? { t: "Rejected", c: "b-danger" } : { t: "Pending", c: "b-gold" };
var dayKeyOf2 = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
var fmtDay = (k) => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(S5(k))) return "\u2014";
  const d = /* @__PURE__ */ new Date(k + "T00:00:00");
  return d.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
};
var daysBetween = (a, b) => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(S5(a))) return 0;
  const x3 = /* @__PURE__ */ new Date(a + "T00:00:00"), y = /* @__PURE__ */ new Date((/^\d{4}-\d{2}-\d{2}$/.test(S5(b)) ? b : a) + "T00:00:00");
  const n = Math.round((y - x3) / 864e5) + 1;
  return n > 0 ? n : 0;
};
var yearOf = (k) => Number(S5(k).slice(0, 4)) || (/* @__PURE__ */ new Date()).getFullYear();
var reqScope = () => state.me?.role === "supervisor" ? state.uid : "";
async function loadAll(kind) {
  return (await managerRequestRows(kind, COL3, { managerId: reqScope() })).sort((a, b) => {
    const ta = a.createdAt?.toDate ? a.createdAt.toDate().getTime() : new Date(a.createdAt || 0).getTime();
    const tb = b.createdAt?.toDate ? b.createdAt.toDate().getTime() : new Date(b.createdAt || 0).getTime();
    return tb - ta;
  });
}
var usedAnnual = (rows2, code, year) => rows2.filter((r) => r.kind === "leave" && r.status === "approved" && S5(r.type) === "Annual" && nc2(r.code) === nc2(code) && yearOf(r.from) === year).reduce((n, r) => n + daysBetween(r.from, r.to), 0);
var allowanceFor = () => {
  const n = Number(state.leavePolicy?.repDays);
  return Number.isFinite(n) && n > 0 ? n : null;
};
var takenOf = (rows2, code, year) => rows2.filter((r) => r.kind === "leave" && r.status === "approved" && S5(r.type) === "Annual" && nc2(r.code) === nc2(code) && yearOf(r.from) === year).reduce((n, r) => n + daysBetween(r.from, r.to), 0);
var empOptions = (sel) => (asArray(ff.employees)).map((e) => `<option value="${esc(e.id)}" ${e.id === sel ? "selected" : ""}>${esc(e.name)} \u2014 ${esc(e.code || "")}</option>`).join("");
function filesHtml() {
  return `<input class="form-control" type="file" id="rq-files" multiple accept="image/jpeg,image/png,image/webp,application/pdf">
    <div class="ff-hint">Up to ${MAX_FILES} files, ${Math.round(MAX_FILE / 1024)} KB each. They are stored inside the request.</div>
    <div id="rq-file-list" class="rq-files"></div>`;
}
function readFiles(input) {
  return new Promise((resolve) => {
    const files = [...input.files || []].slice(0, MAX_FILES);
    const out = [];
    let i = 0;
    const next = () => {
      if (i >= files.length) return resolve(out);
      const f4 = files[i++];
      if (f4.size > MAX_FILE) {
        out.push({ name: f4.name, size: f4.size, error: "too big" });
        return next();
      }
      const rd = new FileReader();
      rd.onload = () => {
        out.push({ name: f4.name, type: f4.type, size: f4.size, data: String(rd.result) });
        next();
      };
      rd.onerror = () => {
        out.push({ name: f4.name, size: f4.size, error: "unreadable" });
        next();
      };
      rd.readAsDataURL(f4);
    };
    next();
  });
}
async function decide(rows2, row2, status) {
  let reason = "";
  if (status === "approved") {
    const ok = await confirmBox(`Approve ${esc(row2.employeeName)}'s ${esc(row2.type)} request?`, "Approve", false);
    if (!ok) return false;
  } else {
    reason = await askReason(`Reject ${row2.employeeName}'s ${row2.type} request`, "The employee sees this reason in the History tab.");
    if (reason === null) return false;
  }
  await wqUpd((0, shared_fb_exports.doc)(db, row2.source || COL3, row2.id), {
    status,
    rejectReason: status === "rejected" ? reason : "",
    decidedAt: (0, shared_fb_exports.serverTimestamp)(),
    decidedBy: state.uid || "",
    decidedByName: state.me?.name || "Manager"
  });
  toast2(status === "approved" ? "Request approved" : reason ? "Request rejected with a reason" : "Request rejected", status === "approved" ? "ok" : "err");
  return true;
}
function requestDetails(r) {
  modal(esc(r.type), `<dl class="row">
    <dt class="col-4">Employee</dt><dd class="col-8">${esc(r.employeeName)}</dd>
    <dt class="col-4">From</dt><dd class="col-8">${esc(fmtDay(r.from))} ${esc(r.startShift || fmtClock(r.startTime) || "")}</dd>
    <dt class="col-4">To</dt><dd class="col-8">${esc(fmtDay(r.to || r.from))} ${esc(r.endShift || fmtClock(r.endTime) || "")}</dd>
    <dt class="col-4">Description</dt><dd class="col-8 text-break">${esc(r.description || "\u2014")}</dd>
    <dt class="col-4">Status</dt><dd class="col-8"><span class="badge-soft ${st2(r).c}">${st2(r).t}</span></dd>
    ${r.status === "rejected" ? `<dt class="col-4">Rejection reason</dt><dd class="col-8 text-break">${esc(S5(r.rejectReason) || "No reason was written.")}</dd>` : ""}</dl>`, { footer: '<button class="btn btn-soft" data-bs-dismiss="modal">Close</button>' });
}
function attachmentsModal(row2) {
  const list3 = Array.isArray(row2.attachments) ? row2.attachments : [];
  modal("Attachments", list3.length ? `<div class="rq-atts">${list3.map((f4, i) => `<a class="rq-att" href="${esc(f4.data || "#")}" download="${esc(f4.name)}" target="_blank" rel="noopener"><i class="bi bi-paperclip"></i><span>${esc(f4.name)}</span><small>${Math.round((f4.size || 0) / 1024)} KB</small></a>`).join("")}</div>` : `<div class="text-secondary small">No attachments on this request.</div>`, { footer: `<button class="btn btn-soft px-3" data-bs-dismiss="modal">Close</button>` });
}
var LIVE = /* @__PURE__ */ new Set();
onFF(() => LIVE.forEach((f4) => {
  try {
    f4();
  } catch (e) {
  }
}));
/* =====================================================================
   v6.129 — "Leaves system" UI kit
   One shape for every request screen: header (title + search + report
   icons), one card holding the filter row, the total pills and the table,
   and a right-hand details drawer that ends with the shared approval block.
   Used by: Leaves, Time off, Expenses, Car expenses, Customer requests, Events.
   ===================================================================== */
var lvS = (v) => String(v == null ? "" : v).trim();
var lvStKey = (r) => {
  const v = lvS(r && r.status).toLowerCase();
  if (!v || v === "pending" || v === "submitted" || v === "waiting" || v === "wait" || v === "new") return "pending";
  if (v === "approved" || v === "accepted" || v === "ok") return "approved";
  if (v === "rejected" || v === "declined" || v === "returned" || v === "refused") return "rejected";
  return v;
};
var LV_STATUS = (r) => {
  const s = lvStKey(r);
  if (s === "approved") return { t: "Approved", c: "lv-ok" };
  if (s === "rejected") return { t: "Rejected", c: "lv-bad" };
  return { t: "Pending", c: "lv-gold" };
};
var lvStatusWord = (r) => {
  const k = lvStKey(r);
  return k === "approved" ? "Approved" : k === "rejected" ? "Rejected" : "Pending";
};
var lvPill = (r) => {
  const s = LV_STATUS(r);
  return `<span class="lvchip ${s.c}">${s.t}</span>`;
};
var lvNum = (v) => v == null || v === "" || !Number.isFinite(Number(v)) ? "\u2014" : num4(v).toLocaleString("en-US", { minimumFractionDigits: 0, maximumFractionDigits: 2 });
var lvDays = (n) => `${n} <span class="lvhint">day${Number(n) === 1 ? "" : "s"}</span>`;

function lvHeader(title, searchPlaceholder, extra = "") {
  return `<div class="lvhead">
    <h2>${esc(title)}</h2>
    <div class="lvhead-gap"></div>
    <input class="lvsearch" data-lvsearch type="search" placeholder="${esc(searchPlaceholder)}" aria-label="Search">
    ${lvClearBtn()}
    <div class="lvicons" data-lvicons></div>
    ${extra}
  </div>`;
}
function lvWireIcons(host, onReload, id = "lv") {
  const box = $("[data-lvicons]", host);
  if (!box) return;
  box.innerHTML = reportButtons(id) + `<button type="button" class="btn btn-soft no-print" data-lvreload title="Reload the records" aria-label="Reload the records" style="padding-inline:10px"><i class="bi bi-arrow-clockwise"></i></button>`;
  const b = $("[data-lvreload]", host);
  if (b && onReload) b.onclick = () => {
    b.disabled = true;
    onReload();
  };
}
function lvCombo(id, label, width = 230) {
  return `<div class="lvcbx" style="width:${width}px" data-combo="${id}">
    <span class="lvhint">${esc(label)}</span>
    <div class="lvcbx-field"><i class="bi bi-search"></i><input id="${id}-in" autocomplete="off" placeholder="All"><button type="button" class="lvcbx-x" data-lvcbxx title="Clear this filter" aria-label="Clear this filter"><i class="bi bi-x-lg"></i></button><i class="bi bi-chevron-down"></i></div>
    <div class="lvcbx-list" id="${id}-list" hidden></div>
  </div>`;
}
function lvWireCombo(host, id, items, onPick, current = "") {
  const wrap = $(`[data-combo="${id}"]`, host);
  if (!wrap) return;
  const input = $("#" + id + "-in", wrap), list = $("#" + id + "-list", wrap);
  const label0 = lvS((wrap.querySelector(".lvhint") || {}).textContent || "").trim();
  if (!items.some((it) => String(it.v) === "")) items = [{ v: "", label: `All ${label0 ? label0.toLowerCase() : ""}`.trim() }].concat(items);
  let value = String(current == null ? "" : current);
  const shell = () => {
    if (list.dataset.shell === "1") return;
    list.dataset.shell = "1";
    list.innerHTML = `<div class="lvcbx-hd"><input class="lvcbx-q" type="text" placeholder="Search ${label0 ? label0.toLowerCase() : "the list"}\u2026" autocomplete="off" aria-label="Search the list"><span class="lvcbx-c"></span></div><div class="lvcbx-body"></div>`;
    const q3 = list.querySelector(".lvcbx-q");
    q3.oninput = () => {
      input.value = q3.value;
      paint();
    };
    q3.onkeydown = (ev) => {
      if (ev.key === "Escape") close();
    };
  };
  const paint = () => {
    const q3 = lvS(input.value).toLowerCase();
    const hits = items.filter((it) => !q3 || `${it.label} ${it.code || ""}`.toLowerCase().includes(q3));
    const body = list.querySelector(".lvcbx-body");
    const cnt = list.querySelector(".lvcbx-c");
    const qBox = list.querySelector(".lvcbx-q");
    if (qBox && document.activeElement !== qBox) qBox.value = input.value;
    if (cnt) cnt.textContent = q3 ? `${hits.length} match${hits.length === 1 ? "" : "es"}` : `${items.length} item${items.length === 1 ? "" : "s"}`;
    if (body) body.innerHTML = hits.length ? hits.map((it) => `<button type="button" class="lvcbx-it${it.v === value ? " on" : ""}" data-v="${esc(it.v)}"><b>${esc(it.label)}</b><span>${esc(it.code || "")}</span></button>`).join("") : `<div class="lvcbx-it empty">No matches.</div>`;
  };
  const open = () => {
    shell();
    paint();
    list.hidden = false;
  };
  const close = () => {
    list.hidden = true;
    const picked = items.find((it) => it.v === value);
    input.value = picked && picked.v ? picked.label : "";
  };
  const clearBtn = $("[data-lvcbxx]", wrap);
  if (clearBtn) clearBtn.onclick = (ev) => {
    ev.stopPropagation();
    value = "";
    input.value = "";
    onPick("");
    setTimeout(() => {
      input.focus();
      open();
    }, 0);
  };
  input.onfocus = open;
  input.oninput = () => {
    open();
  };
  input.onblur = () => setTimeout(() => {
    if (!wrap.contains(document.activeElement)) close();
  }, 160);
  list.onclick = (ev) => {
    const b = ev.target.closest("[data-v]");
    if (!b) return;
    value = b.dataset.v;
    const picked = items.find((it) => it.v === value);
    input.value = picked && picked.v ? picked.label : "";
    list.hidden = true;
    onPick(value);
  };
  close();
}
function lvClearBtn() {
  return `<button type="button" class="btn btn-soft lvclear" data-lvclearall title="Clear every filter on this screen"><i class="bi bi-funnel" aria-hidden="true"></i><span>Clear filters</span></button>`;
}
function lvClearFilters(host) {
  if (!host) return;
  const fields = host.querySelectorAll(".lvfilters input, .lvfilters select, .filters input, .filters select, .ov2-filters input, .ov2-filters select, .lvhead input[data-lvsearch]");
  [...fields].forEach((el) => {
    if (el.type === "checkbox" || el.type === "radio") return;
    if (el.tagName === "SELECT") {
      if (el.selectedIndex === 0) return;
      el.selectedIndex = 0;
    } else {
      const def = el.defaultValue == null ? "" : el.defaultValue;
      if (el.value === def) return;
      el.value = def;
    }
    el.dispatchEvent(new Event("change", { bubbles: true }));
    el.dispatchEvent(new Event("input", { bubbles: true }));
  });
  host.querySelectorAll(".pk[data-pk]").forEach((box) => {
    const hid = box.querySelector("input[type=hidden]");
    if (!hid || !hid.value) return;
    const all = [...box.querySelectorAll(".pk-i")].find((i) => i.dataset.v === "");
    if (all) all.click();
    else {
      hid.value = "";
      hid.dispatchEvent(new Event("change", { bubbles: true }));
    }
  });
  host.querySelectorAll("[data-combo]").forEach((w) => {
    const all = [...w.querySelectorAll(".lvcbx-it")].find((i) => i.dataset.v === "");
    if (all) all.click();
  });
  toast2("Filters cleared", "inf");
}
document.addEventListener("click", (ev) => {
  const b = ev.target.closest && ev.target.closest("[data-lvclearall]");
  if (!b) return;
  ev.preventDefault();
  lvClearFilters(document.getElementById("page"));
});
function lvEmptyFiltered(rows2, noun) {
  const total = Array.isArray(rows2) ? rows2.length : 0;
  return `<div class="lv-empty"><div><i class="bi bi-funnel"></i> No ${noun || "records"} match these filters.${total ? ` <span class="lvhint">(${total} in total)</span>` : ""}</div><button type="button" class="btn btn-soft btn-sm" data-lvreset>Clear filters</button></div>`;
}
function lvPills(items) {
  return `<div class="lvkpis">${items.map((it) => `<div class="lvkpi${it.k ? " " + it.k : ""}"><div class="ic"><i class="bi ${it.i}"></i></div><div><b>${esc(String(it.n))}</b><span>${esc(it.l)}</span></div></div>`).join("")}</div>`;
}
function lvTable(cols, rows) {
  return `<table class="lvt"><thead><tr>${cols.map((c) => `<th class="${c.cls || ""}">${esc(c.t || "")}</th>`).join("")}</tr></thead>
    <tbody>${rows.map((r) => `<tr data-lvrow="${esc(r.__key || "")}">${cols.map((c) => `<td class="${c.cls || ""}">${c.cell(r)}</td>`).join("")}</tr>`).join("")}</tbody></table>`;
}
function lvDrawerClose() {
  const w = document.getElementById("lv-drawer-wrap");
  if (w) w.remove();
}
function lvDrawerOpen(html, wide = false) {
  lvDrawerClose();
  const w = document.createElement("div");
  w.id = "lv-drawer-wrap";
  w.innerHTML = `<div class="lvs" data-lvclose></div><aside class="lvd${wide ? " wide" : ""}"><button type="button" class="lvdx" data-lvclose aria-label="Close"><i class="bi bi-x-lg"></i></button>${html}</aside>`;
  document.body.appendChild(w);
  $$("[data-lvclose]", w).forEach((b) => {
    b.onclick = lvDrawerClose;
  });
  document.addEventListener("keydown", lvDrawerEsc, true);
}
function lvDrawerEsc(e) {
  if (e.key === "Escape") {
    lvDrawerClose();
    document.removeEventListener("keydown", lvDrawerEsc, true);
  }
}
function lvFmtAt(v) {
  const d = v && v.toDate ? v.toDate() : v instanceof Date ? v : v ? new Date(v) : null;
  if (!d || isNaN(d.getTime())) return "";
  return `${d.toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" })} · ${d.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit", hour12: true })}`;
}
function lvWhoCard(kind, p) {
  const icon = { req: "bi-person", ok: "bi-check2", wait: "bi-hourglass-split", no: "bi-x-lg" }[kind] || "bi-person";
  const when = p.at ? lvFmtAt(p.at) : "";
  const sub = p.sub != null ? p.sub : [p.code, p.role].filter(Boolean).join(" · ");
  return `<div class="lvwho ${kind}"><div class="dot"><i class="bi ${icon}"></i></div><div class="body">
      <div class="nm">${esc(p.name || "\u2014")}</div>
      <div class="role">${esc(sub)}</div>
      ${when ? `<div class="when"><i class="bi bi-clock"></i> ${esc(when)}</div>` : ""}
    </div></div>`;
}
function approvalTrail(o) {
  const status = lvS(o && o.status) || "pending";
  let html = `<div class="lvsec">Requested by</div>` + lvWhoCard("req", o.requestedBy || {});
  if (status === "approved") html += `<div class="lvsec">Approved by</div>` + lvWhoCard("ok", o.decidedBy || {});
  else if (status === "rejected") html += `<div class="lvsec">Rejected by</div>` + lvWhoCard("no", o.decidedBy || {});
  else {
    const w = o.pendingWith || {};
    html += `<div class="lvsec">Approval</div>` + lvWhoCard("wait", { name: "Waiting for approval", sub: [w.name, w.code, w.role].filter(Boolean).join(" · ") });
  }
  return html;
}
function lvTrailFor(r) {
  const emp = (asArray(ff.employees)).find((e) => e.id === r.employeeId) || (asArray(ff.employees)).find((e) => nc3(e.code) === nc3(r.code)) || null;
  const manager = emp && emp.manager ? emp.manager : "";
  const mgr = (asArray(ff.employees)).find((e) => nc3(e.code) === nc3(r.managerCode) || lvS(e.name) === lvS(manager)) || null;
  // 6.202: نفس قاعدة Customer Requests — أدمن → Manager (Admin)، مدير/مندوب → اسمه، ومفيش uid خام
  const decidedUid = typeof r.decidedBy === "string" ? r.decidedBy : r.decidedBy && (r.decidedBy.uid || r.decidedBy.id) || "";
  const rawDecided = lvS(r.decidedByName);
  const usable = (v) => {
    const x4 = lvS(v);
    return x4 && !/^(manager|admin|supervisor)$/i.test(x4) ? x4 : "";
  };
  const decidedName = usable(rawDecided)
    || usable(r.decidedBy && r.decidedBy.name)
    || (typeof whoByUid === "function" ? whoByUid(decidedUid) : "")
    || (decidedUid && decidedUid === String(state.uid) && !(typeof adminLikeMe === "function" && adminLikeMe()) ? lvS(state.me && state.me.name) : "")
    || "Manager (Admin)";
  return approvalTrail({
    requestedBy: { name: r.employeeName || (emp && emp.name) || "\u2014", code: r.code || (emp && emp.code) || "", role: "Rep", at: r.createdAt },
    status: r.status,
    pendingWith: { name: manager || (mgr && mgr.name) || "\u2014", code: (mgr && mgr.code) || r.managerCode || "", role: "Manager" },
    decidedBy: { name: decidedName, code: r.decidedByCode || "", role: "Manager", at: r.decidedAt }
  });
}
function lvDrawerHead(initials, name, sub, badge, chipHtml) {
  return `<div class="lvd-top"><div class="av">${esc(initials || "?")}</div><div class="who"><b>${esc(name || "\u2014")}</b><span>${esc(sub || "")}</span></div></div>
    <div class="lvd-type">${badge ? `<span class="lvtype">${esc(badge)}</span>` : ""}${chipHtml || ""}</div>`;
}
function lvRows(pairs) {
  return `<div class="lvrows">${pairs.filter(([, v]) => v != null && v !== "").map(([k, v]) => `<div class="lvrow"><span class="k">${esc(k)}</span><span class="v">${v}</span></div>`).join("")}</div>`;
}

function makePage(kind) {
  const isLeave = kind === "leave";
  const title = isLeave ? "Leaves" : "Time Off Territory";
  const types = isLeave ? leaveTypesOf(state.branding) : TIME_TYPES;
  let rows2 = [];
  let loaded2 = false;
  let err = null;
  let host = null;
  let unwatch = null;
  const reload2 = async () => {
    try {
      rows2 = await loadAll(kind);
      err = null;
    } catch (e) {
      err = e;
    }
    loaded2 = true;
    draw3();
  };
  function kpis() {
    const pend = rows2.filter((r) => r.status !== "approved" && r.status !== "rejected").length;
    const app2 = rows2.filter((r) => r.status === "approved").length;
    const rej = rows2.filter((r) => r.status === "rejected").length;
    const today2 = dayKeyOf2(/* @__PURE__ */ new Date());
    const onToday = rows2.filter((r) => r.status === "approved" && S5(r.from) <= today2 && S5(r.to || r.from) >= today2).length;
    return `<div class="row g-3 mb-3">
      <div class="col-6 col-lg-3"><div class="kpi gd"><div class="ic"><i class="bi bi-hourglass-split"></i></div><div><b>${pend}</b><span>Pending approval</span></div></div></div>
      <div class="col-6 col-lg-3"><div class="kpi ok"><div class="ic"><i class="bi bi-check2-circle"></i></div><div><b>${app2}</b><span>Approved</span></div></div></div>
      <div class="col-6 col-lg-3"><div class="kpi bad"><div class="ic"><i class="bi bi-x-circle"></i></div><div><b>${rej}</b><span>Rejected</span></div></div></div>
      <div class="col-6 col-lg-3"><div class="kpi"><div class="ic"><i class="bi bi-calendar-check"></i></div><div><b>${onToday}</b><span>${isLeave ? "On leave today" : "Out of territory today"}</span></div></div></div>
    </div>`;
  }
  function formModal(row2) {
    const body = `
      <div class="form-sec">Employee</div>
      <div class="row g-2 mb-2">
        <div class="col-12"><label class="form-label small">Employee *</label><select class="form-select" id="rq-emp">${empOptions("")}</select></div>
      </div>
      <div class="form-sec">Request</div>
      <div class="row g-2">
        <div class="col-12 col-md-6"><label class="form-label small">Type *</label><select class="form-select" id="rq-type">${types.map((t3) => `<option>${esc(t3)}</option>`).join("")}</select></div>
        ${isLeave ? `
          <div class="col-6 col-md-3"><label class="form-label small">Start date *</label><input class="form-control" type="date" id="rq-from"></div>
          <div class="col-6 col-md-3"><label class="form-label small">End date *</label><input class="form-control" type="date" id="rq-to"></div>
          <div class="col-6 col-md-3"><label class="form-label small">Start shift *</label><select class="form-select" id="rq-sshift"><option>AM</option><option>PM</option></select></div>
          <div class="col-6 col-md-3"><label class="form-label small">End shift *</label><select class="form-select" id="rq-eshift"><option>AM</option><option selected>PM</option></select></div>` : `
          <div class="col-6 col-md-3"><label class="form-label small">Date *</label><input class="form-control" type="date" id="rq-from"></div>
          <div class="col-6 col-md-3"><label class="form-label small">Start time</label><input class="form-control" type="time" id="rq-stime"></div>
          <div class="col-6 col-md-3"><label class="form-label small">End time</label><input class="form-control" type="time" id="rq-etime"></div>`}
        <div class="col-12"><label class="form-label small">Description</label><textarea class="form-control" id="rq-desc" rows="2" maxlength="600"></textarea></div>
        <div class="col-12"><label class="form-label small">Attachments</label>${filesHtml()}</div>
        <div class="col-12"><div class="rq-bal" id="rq-bal"></div></div>
      </div>`;
    modal(`${row2 ? "Edit" : "Add"} ${isLeave ? "leave" : "time off"} request`, body, {
      size: "modal-lg",
      footer: `<button class="btn btn-soft px-3" data-bs-dismiss="modal">Cancel</button><button class="btn btn-gold px-3" id="rq-save">Submit</button>`,
      onMount: (w, api) => {
        if (row2) {
          const set = (sel, v) => {
            const el = $(sel, w);
            if (el && v != null) el.value = v;
          };
          set("#rq-emp", row2.employeeId || "");
          set("#rq-type", row2.type || types[0]);
          set("#rq-from", row2.from || "");
          set("#rq-to", row2.to || row2.from || "");
          set("#rq-sshift", row2.startShift || "AM");
          set("#rq-eshift", row2.endShift || "PM");
          set("#rq-stime", row2.startTime || "");
          set("#rq-etime", row2.endTime || "");
          set("#rq-desc", row2.description || "");
        }
        const paintBal = () => {
          const e = (asArray(ff.employees)).find((x3) => x3.id === $("#rq-emp", w).value);
          const type = $("#rq-type", w).value;
          const from = $("#rq-from", w).value, to = $("#rq-to", w)?.value || from;
          const box = $("#rq-bal", w);
          if (!e) {
            box.innerHTML = "";
            return;
          }
          if (!isLeave) {
            box.innerHTML = `<span class="hint">Date: ${esc(fmtDay(from))}${$("#rq-stime", w)?.value ? ` · ${esc($("#rq-stime", w).value)} \u2013 ${esc($("#rq-etime", w).value || "\u2014")}` : ""}</span>`;
            return;
          }
          const n = daysBetween(from, to);
          const bal = type === "Annual" ? roleAllowance() - usedAnnual(rows2, e.code, yearOf(from)) : null;
          box.innerHTML = `<span class="hint">${n ? `${n} day${n === 1 ? "" : "s"}` : "Pick the dates"}${bal != null ? ` · annual balance before this request: <b>${bal}</b> day${bal === 1 ? "" : "s"}` : ""}</span>`;
        };
        if (!row2 && $("#rq-from", w)) $("#rq-from", w).value = dayKeyOf2(/* @__PURE__ */ new Date());
        ["#rq-emp", "#rq-type", "#rq-from", "#rq-to", "#rq-stime", "#rq-etime"].forEach((s) => {
          const el = $(s, w);
          if (el) el.addEventListener("input", paintBal);
        });
        paintBal();
        $("#rq-save", w).onclick = async () => {
          const emp = (asArray(ff.employees)).find((x3) => x3.id === $("#rq-emp", w).value);
          const type = $("#rq-type", w).value;
          const from = $("#rq-from", w).value;
          const to = isLeave ? $("#rq-to", w).value || from : from;
          const desc = ($("#rq-desc", w).value || "").trim();
          if (!emp) return toast2("Pick an employee", "err");
          if (!from) return toast2("Pick the date", "err");
          if (isLeave && to < from) return toast2("End date is before the start date", "err");
          const btn = $("#rq-save", w);
          btn.disabled = true;
          try {
            const files = await readFiles($("#rq-files", w));
            const atts = files.filter((f4) => f4.data);
            const bad = files.filter((f4) => f4.error);
            const rec = {
              kind,
              type,
              employeeId: emp.id,
              employeeName: emp.name,
              code: nc2(emp.code),
              managerName: emp.manager || "",
              team: emp.team || "",
              from,
              to,
              days: isLeave ? daysBetween(from, to) : 1,
              startShift: isLeave ? $("#rq-sshift", w).value : "",
              endShift: isLeave ? $("#rq-eshift", w).value : "",
              startTime: isLeave ? "" : $("#rq-stime", w)?.value || "",
              endTime: isLeave ? "" : $("#rq-etime", w)?.value || "",
              description: desc,
              attachments: atts,
              status: "pending",
              createdAt: (0, shared_fb_exports.serverTimestamp)(),
              createdBy: state.uid || ""
            };
            if (row2) {
              const { status, createdAt, createdBy, ...rest } = rec;
              await wqUpd((0, shared_fb_exports.doc)(db, row2.source || COL3, row2.id), { ...rest, updatedAt: (0, shared_fb_exports.serverTimestamp)(), updatedBy: state.uid || "" });
            } else {
              await wqSet((0, shared_fb_exports.doc)((0, shared_fb_exports.collection)(db, COL3)), rec);
            }
            api.close();
            toast2(bad.length ? `Request saved. ${bad.length} file(s) were too big and were skipped.` : row2 ? "Request updated" : "Request submitted", "ok");
            reload2();
          } catch (e) {
            btn.disabled = false;
            toast2(e.message || String(e), "err");
          }
        };
      }
    });
  }
  let q2 = "", stF = "", typeF = "", empF = "", fromF = "", toF = "";
  const empItems = () => [{ v: "", label: "All employees" }].concat((asArray(ff.employees)).slice().sort((a, b) => S5(a.name).localeCompare(S5(b.name))).map((e) => ({ v: e.id, label: e.name || "", code: nc2(e.code) || "" })));
  const typeItems = () => [{ v: "", label: "All types" }].concat(types.map((t3) => ({ v: t3, label: t3 })));
  const stItems = () => [{ v: "", label: "All statuses" }, { v: "pending", label: "Pending" }, { v: "approved", label: "Approved" }, { v: "rejected", label: "Rejected" }];
  const rowEmp = (r) => (asArray(ff.employees)).find((e) => e.id === r.employeeId) || (asArray(ff.employees)).find((e) => nc2(e.code) && nc2(e.code) === nc2(r.code)) || null;
  const matchEmp = (r) => {
    if (!empF) return true;
    const e = rowEmp(r);
    return r.employeeId === empF || (e && e.id === empF);
  };
  const matchDates = (r) => {
    const f = S5(r.from), t2 = S5(r.to || r.from);
    if (fromF && t2 && t2 < fromF) return false;
    if (toF && f && f > toF) return false;
    return true;
  };
  const matchQ = (r) => !q2 || `${S5(r.employeeName)} ${S5(r.code)} ${S5(r.type)} ${S5(r.description)}`.toLowerCase().includes(q2);
  const filtered = () => rows2.filter((r) => matchEmp(r) && matchDates(r) && matchQ(r) && (!typeF || S5(r.type) === typeF) && (!stF || lvStKey(r) === stF));
  const isMgrRow = (r) => {
    const e = rowEmp(r) || {};
    return e.role === "manager" || e.isManager === true || /manager/i.test(S5(e.title));
  };
  function allowOf(r) {
    if (!isLeave) return null;
    const pol = state.leavePolicy || {};
    const raw = isMgrRow(r) ? pol.managerDays != null ? pol.managerDays : pol.repDays : pol.repDays;
    const num = Number(raw);
    return Number.isFinite(num) && num > 0 ? num : null;
  }
  // AM -> AM = 0.5 · PM -> PM = 0.5 · AM -> PM = 1 · multi-day = days minus a half for a PM start or an AM end
  function shiftDaysOf(x3) {
    const from = S5(x3.from), to = S5(x3.to || x3.from);
    const a = S5(x3.startShift).toUpperCase(), b = S5(x3.endShift).toUpperCase();
    if (!from) return 0;
    if (from === to) {
      if (!a && !b) return 1;
      return a === "AM" && b === "PM" ? 1 : 0.5;
    }
    let n = daysBetween(from, to);
    if (n <= 0) n = 1;
    if (a === "PM") n -= 0.5;
    if (b === "AM") n -= 0.5;
    return Math.max(0.5, n);
  }
  const daysOfRequest = (x3) => shiftDaysOf(x3);
  const nonDeduct = (x3) => {
    const t2 = S5(x3.leaveType || x3.type).toLowerCase();
    return t2 === "public" || t2.startsWith("instead of");
  };
  function takenFor(r) {
    const mine = rows2.filter((x3) => S5(x3.status) === "approved" && !S5(x3.type).toLowerCase().startsWith("instead of") && nc2(x3.code) === nc2(r.code) && yearOf(x3.from) === yearOf(r.from));
    if (isLeave) return mine.filter((x3) => S5(x3.kind) === "leave" && !nonDeduct(x3)).reduce((t2, x3) => t2 + shiftDaysOf(x3), 0);
    // 6.158: time off counts half a day as 0.5 and a full day (AM -> PM) as 1
    return mine.filter((x3) => S5(x3.kind) !== "leave").reduce((t2, x3) => t2 + daysOfRequest(x3), 0);
  }
  const typeOf = (r) => {
    const v = S5(r.leaveType || r.type || r.category || "").trim();
    return v || "\u2014";
  };
  function openRow(r) {
    const emp = rowEmp(r) || {};
    const nm = r.employeeName || emp.name || "\u2014";
    const ini = nm.split(/\s+/).filter(Boolean).slice(0, 2).map((x3) => x3[0]).join("").toUpperCase();
    const sub = [nc2(r.code || emp.code), "Rep", emp.team || "", emp.manager ? `Manager: ${emp.manager}` : ""].filter(Boolean).join(" · ");
    const days = String(shiftDaysOf(r));
    const tail = [
      ["Days", days],
      ["Description", esc(r.description || "\u2014")],
      ["Attachment", Array.isArray(r.attachments) && r.attachments.length ? `<i class="bi bi-paperclip"></i> ${r.attachments.length} file${r.attachments.length === 1 ? "" : "s"}` : "\u2014"]
    ];
    let rowsOut;
    if (isLeave) {
      const a = allowOf(r), tk = takenFor(r);
      const left = a == null ? null : Math.max(0, a - tk);
      rowsOut = [
        ["Type", esc(typeOf(r))],
        ["From", `${esc(fmtDay(r.from))}${r.startShift ? ` · ${esc(r.startShift)}` : r.startTime ? ` · ${esc(fmtClock(r.startTime))}` : ""}`],
        ["To", `${esc(fmtDay(r.to || r.from))}${r.endShift ? ` · ${esc(r.endShift)}` : r.endTime ? ` · ${esc(fmtClock(r.endTime))}` : ""}`]
      ].concat(tail.slice(0, 1), tail.slice(1));
    } else {
      rowsOut = [
        ["Type", esc(typeOf(r))],
        ["Date", esc(fmtDay(r.from))],
        ["Time", r.startTime || r.endTime ? `${esc(fmtClock(r.startTime) || "\u2014")} \u2013 ${esc(fmtClock(r.endTime) || "\u2014")}` : "\u2014"]
      ].concat(tail);
    }
    lvDrawerOpen(
      lvDrawerHead(ini, nm, sub, typeOf(r) === "\u2014" ? isLeave ? "Leave" : "Time off" : typeOf(r), lvPill(r)) +
      lvRows(rowsOut) +
      `<div class="lvtrial">${lvTrailFor(r)}</div>`
    );
  }
  function draw3() {
    if (!host || !host.isConnected) return;
    if (!ffReady("employees")) {
      host.innerHTML = skeleton(4);
      return;
    }
    const empErr = ffError("employees");
    host.innerHTML = `
      ${empErr ? `<div class="alert alert-danger py-2 small">The employee list did not load (${esc(errText(empErr))}). Requests are hidden until it loads, so this is a server permission or connection problem, not missing requests.</div>` : ""}
      ${err ? `<div class="alert alert-warning py-2 small">The requests did not load (${esc(errText(err))}). Use the reload icon, and check that firestore.rules from this build is published.</div>` : ""}
      ${lvHeader(title, "Employee / code / type", `<button class="btn btn-gold btn-sm text-nowrap" id="lv-add"><i class="bi bi-plus-lg ms-1"></i> Add ${isLeave ? "leave" : "time off"}</button>`)}
      <div id="lv-bal"></div>
      <div id="lv-pills"></div>
      <div class="lvcard">
        <div class="lvfilters">
          ${lvCombo("lv-emp", "Employee", 230)}
          <div><span class="lvhint">From date</span><input type="date" id="lv-from" style="width:138px"></div>
          <div><span class="lvhint">To date</span><input type="date" id="lv-to" style="width:138px"></div>
          ${lvCombo("lv-type", "Type", 180)}
          ${lvCombo("lv-st", "Status", 160)}
        </div>
        <div id="lv-body"></div>
      </div>`;
    lvWireIcons(host, () => reload2());
    lvWireCombo(host, "lv-emp", empItems(), (v) => {
      empF = v;
      paint2();
    });
    lvWireCombo(host, "lv-type", typeItems(), (v) => {
      typeF = v;
      paint2();
    });
    lvWireCombo(host, "lv-st", stItems(), (v) => {
      stF = v;
      paint2();
    });
    const s2 = $("[data-lvsearch]", host);
    if (s2) s2.oninput = () => {
      q2 = s2.value.trim().toLowerCase();
      paint2();
    };
    const f1 = $("#lv-from", host), f2 = $("#lv-to", host);
    if (f1) f1.onchange = () => {
      fromF = f1.value;
      paint2();
    };
    if (f2) f2.onchange = () => {
      toF = f2.value;
      paint2();
    };
    const add = $("#lv-add", host);
    if (add) add.onclick = () => formModal(null);
    paint2();
  }
  function paint2() {
    if (!host || !host.isConnected) return;
    const pills = $("#lv-pills", host), body = $("#lv-body", host);
    if (!pills || !body) return;
    if (!loaded2) {
      body.innerHTML = skeleton(2);
      return;
    }
    const list3 = filtered();
    const pend = list3.filter((r) => LV_STATUS(r).t === "Pending").length;
    const app2 = list3.filter((r) => LV_STATUS(r).t === "Approved").length;
    const rej = list3.filter((r) => LV_STATUS(r).t === "Rejected").length;
    const today2 = dayKeyOf2(/* @__PURE__ */ new Date());
    const onToday = list3.filter((r) => LV_STATUS(r).t === "Approved" && S5(r.from) <= today2 && S5(r.to || r.from) >= today2).length;
    pills.innerHTML = lvPills([
      { n: pend, l: "Pending approval", i: "bi-hourglass-split", k: "gd" },
      { n: app2, l: "Approved", i: "bi-check2-circle", k: "ok" },
      { n: rej, l: "Rejected", i: "bi-x-circle", k: "bad" },
      { n: onToday, l: isLeave ? "On leave today" : "Out of territory today", i: "bi-geo-alt" }
    ]);
    const balCards = (items) => `<div style="display:flex;justify-content:flex-end;gap:8px;flex-wrap:wrap;margin:0 0 10px">${items.map((it) => `<div class="lvkpi${it.k ? " " + it.k : ""}" style="padding:5px 11px;min-height:0;border-radius:9px"><span class="ic" style="width:24px;height:24px;font-size:.72rem"><i class="bi ${it.i}"></i></span><div><b style="font-size:1rem">${esc(String(it.n))}</b><span style="font-size:.58rem">${esc(it.l)}</span></div></div>`).join("")}</div>`;
    const balBox = $("#lv-bal", host);
    if (balBox) {
      const year = new Date().getFullYear();
      const approved = rows2.filter((r) => S5(r.status) === "approved" && !nonDeduct(r) && yearOf(r.from) === year);
      if (isLeave) {
        const takenY = approved.filter((r) => S5(r.kind) === "leave").reduce((t2, r) => t2 + shiftDaysOf(r), 0);
        const allow = roleAllowance();
        const left = Math.max(0, allow - takenY);
        balBox.innerHTML = balCards([
          { n: takenY, l: "Days taken this year", i: "bi-calendar-minus", k: "gd" },
          { n: left, l: `Remaining of ${allow}`, i: "bi-calendar-check", k: left > 0 ? "ok" : "bad" }
        ]);
      } else {
        const takenList = list3.filter((r) => S5(r.kind) !== "leave").reduce((t2, r) => t2 + shiftDaysOf(r), 0);
        const takenAll = approved.filter((r) => S5(r.kind) !== "leave").reduce((t2, r) => t2 + shiftDaysOf(r), 0);
        balBox.innerHTML = balCards([
          { n: takenList, l: takenList !== takenAll ? `Days out of territory (this filter) \u00b7 ${takenAll} in total` : "Days out of territory", i: "bi-hourglass-split", k: "gd" }
        ]);
      }
    }
    if (!list3.length) {
      body.innerHTML = lvEmptyFiltered(rows2, "requests");
      const rb = $("[data-lvreset]", body);
      if (rb) rb.onclick = () => {
        q2 = "";
        stF = "";
        typeF = "";
        empF = "";
        fromF = "";
        toF = "";
        draw3();
      };
      return;
    }
    const cols = [
      { t: "Employee", cell: (r) => `<span class="nm2">${esc(r.employeeName || (rowEmp(r) || {}).name || "\u2014")}</span>` },
      { t: "Code", cell: (r) => esc(r.code || "") },
      { t: "Type", cls: "g", cell: (r) => `<span class="lvtag">${esc(r.type || "\u2014")}</span>` },
      { t: "From", cls: "g", cell: (r) => `${esc(fmtDay(r.from))}${r.startShift ? ` · ${esc(r.startShift)}` : r.startTime ? ` · ${esc(fmtClock(r.startTime))}` : ""}` },
      { t: "To", cell: (r) => `${esc(fmtDay(r.to || r.from))}${r.endShift ? ` · ${esc(r.endShift)}` : r.endTime ? ` · ${esc(fmtClock(r.endTime))}` : ""}` },
      { t: "Days", cls: "g", cell: (r) => `<span class="num">${shiftDaysOf(r)}</span>` },
      { t: "Status", cls: "g", cell: (r) => lvPill(r) },
      { t: "", cls: "g", cell: (r) => `<div class="lvact">${state.me?.role !== "supervisor" ? `<button type="button" class="del" data-lvdel="${esc(r.rowKey || r.id)}" title="Delete request" aria-label="Delete request"><i class="bi bi-trash"></i></button>` : ""}</div>` }
    ];
    list3.forEach((r) => {
      r.__key = r.rowKey || r.id;
    });
    body.innerHTML = lvTable(cols, list3);
    wireReport(host, "lv", {
      title: isLeave ? "Leaves" : "Time off territory",
      name: isLeave ? "Leaves" : "Time off",
      filename: `${isLeave ? "leaves" : "timeoff"}-${(/* @__PURE__ */ new Date()).toISOString().slice(0, 10)}.xlsx`,
      getPart: () => partFromTable(host, isLeave ? "Leaves" : "Time off"),
      meta: () => [`${list3.length} requests`]
    });
    $$("[data-lvdel]", body).forEach((b) => {
      b.onclick = async (ev) => {
        ev.stopPropagation();
        const r = rows2.find((x3) => (x3.rowKey || x3.id) === b.dataset.lvdel);
        if (!r) return;
        if (!await confirmBox(`Delete ${esc(r.employeeName)}'s ${esc(r.type)} request? This cannot be undone.`, "Delete", true)) return;
        try {
          await wqDel2((0, shared_fb_exports.doc)(db, r.source || COL3, r.id));
          toast2("Deleted", "ok");
          reload2();
        } catch (e) {
          toast2(e.message || String(e), "err");
        }
      };
    });
    $$("[data-lvrow]", body).forEach((tr) => {
      tr.onclick = () => {
        const r = list3.find((x3) => (x3.rowKey || x3.id) === tr.dataset.lvrow);
        if (r) openRow(r);
      };
    });
  }
  return {
    title,
    render(h) {
      host = h;
      LIVE.add(draw3);
      if (!unwatch) unwatch = watchRequests(() => {
        if (host && host.isConnected) reload2();
      }, reqScope());
      if (!$("#rq-tbl", host)) {
        draw3();
        reload2();
      }
    },
    destroy() {
      host = null;
      LIVE.delete(draw3);
      if (unwatch) {
        unwatch();
        unwatch = null;
      }
    }
  };
}
var leavesPage = makePage("leave");
var timeOffPage = makePage("timeoff");

// dash-page-ops.js
init_shared_fb();

// shared-doctor-picker.js
var doctorPickerHtml = (key, label = "Invitees") => `<fieldset class="doctor-picker" data-doctor-picker="${key}">
  <legend>${label}</legend>
  <label class="visually-hidden" for="${key}-search">Search doctors, pharmacies or areas</label>
  <input class="form-control lvsearch" id="${key}-search" type="search" autocomplete="off" placeholder="Search name, code or anything\u2026" data-doc-search>
  <div class="doctor-picker-results" data-doc-results></div>
  <div class="doctor-picker-count" role="status" data-doc-count></div>
  <div class="doctor-picker-selected" data-doc-selected></div>
</fieldset>`;
function mountDoctorPicker(host, doctors, { initialNames = [], limit: limit2 = 150, onChange = () => {
} } = {}) {
  const search = host.querySelector("[data-doc-search]"), result = host.querySelector("[data-doc-results]");
  const count = host.querySelector("[data-doc-count]"), selectedList = host.querySelector("[data-doc-selected]");
  const rows2 = Array.from(doctors).filter((d) => d.id && d.name && inScope(d)).sort((a, b) => a.name.localeCompare(b.name)).map((d, key) => ({
    key,
    name: d.name,
    area: d.area,
    search: [d.name, d.area, d.pharmacy, d.facility, d.address].map(normText).join(" ")
  }));
  const selected = /* @__PURE__ */ new Map();
  for (const name of initialNames) {
    const matches2 = rows2.filter((r) => r.name === name);
    const row2 = matches2.length === 1 && !selected.has(matches2[0].key) ? matches2[0] : { name, key: `saved-${selected.size}` };
    selected.set(row2.key, row2);
  }
  const values = () => [...selected.values()];
  const renderSelection = () => {
    count.textContent = `${selected.size} selected${selected.size >= limit2 ? ` · limit ${limit2}` : ""}`;
    selectedList.innerHTML = values().map((r) => `<button type="button" data-doc-remove="${r.key}" class="doctor-picker-chip" aria-label="Remove ${esc(r.name)}${r.area ? `, ${esc(r.area)}` : ""}">${esc(r.name)}${r.area ? `<small>${esc(r.area)}</small>` : ""}<span aria-hidden="true">\xD7</span></button>`).join("");
    for (const check of result.querySelectorAll("[data-doc-key]")) {
      check.checked = selected.has(Number(check.dataset.docKey));
      check.disabled = !check.checked && selected.size >= limit2;
    }
    onChange(values());
  };
  const renderResults = () => {
    const q2 = normText(search.value), visible = rows2.filter((r) => !q2 || r.search.includes(q2));
    result.innerHTML = visible.map((r) => `<label class="doctor-picker-row"><input type="checkbox" data-doc-key="${r.key}"${selected.has(r.key) ? " checked" : selected.size >= limit2 ? " disabled" : ""}><span>${esc(r.name)}${r.area ? `<small>${esc(r.area)}</small>` : ""}</span></label>`).join("") || `<p class="doctor-picker-empty">${rows2.length ? "No matches" : "No doctors available"}</p>`;
    result.scrollTop = 0;
  };
  search.addEventListener("input", renderResults);
  search.addEventListener("keydown", (e) => {
    if (e.key === "Enter") e.preventDefault();
  });
  result.addEventListener("change", (e) => {
    const input = e.target.closest("[data-doc-key]");
    if (!input) return;
    const key = Number(input.dataset.docKey);
    if (input.checked && selected.size < limit2) selected.set(key, rows2[key]);
    else if (!input.checked) selected.delete(key);
    renderSelection();
  });
  selectedList.addEventListener("click", (e) => {
    const button = e.target.closest("[data-doc-remove]");
    if (!button) return;
    const key = button.dataset.docRemove;
    selected.delete(key.startsWith("saved-") ? key : Number(key));
    renderSelection();
    (selectedList.querySelector("button") || search).focus({ preventScroll: true });
  });
  renderResults();
  renderSelection();
  return { values };
}

// shared-point-picker.js
var num3 = (v) => v === "" || v == null ? NaN : Number(v);
var pointText = (p) => p && Number.isFinite(p.lat) && Number.isFinite(p.lng) ? `${p.lat.toFixed(6)}, ${p.lng.toFixed(6)}` : "";
function openPointPicker(title, current2, onPick) {
  const start2 = current2 && Number.isFinite(current2.lat) && Number.isFinite(current2.lng) ? current2 : null;
  const body = `<div id="pk-map" style="height:320px;border-radius:12px;overflow:hidden;background:#dfe8f2"></div>
    <div class="row g-2 mt-1">
      <div class="col-6"><label class="form-label small" for="pk-lat">Latitude</label><input class="form-control" id="pk-lat" inputmode="decimal" placeholder="27.257900" value="${start2 ? start2.lat.toFixed(6) : ""}"></div>
      <div class="col-6"><label class="form-label small" for="pk-lng">Longitude</label><input class="form-control" id="pk-lng" inputmode="decimal" placeholder="33.811600" value="${start2 ? start2.lng.toFixed(6) : ""}"></div>
    </div>
    <p class="small text-secondary mt-2 mb-0" id="pk-help">Tap the map or drag the pin. You can also type the coordinates.</p>`;
  modal(esc(title), body, {
    size: "modal-lg",
    footer: `<button class="btn btn-soft px-3" data-bs-dismiss="modal">Cancel</button><button class="btn btn-gold px-3" id="pk-use" ${start2 ? "" : "disabled"}>Use point</button>`,
    onMount: (w, api) => {
      const latEl = w.querySelector("#pk-lat"), lngEl = w.querySelector("#pk-lng"), help = w.querySelector("#pk-help"), use = w.querySelector("#pk-use");
      let map2 = null, pin = null, selected = start2;
      const paint2 = () => {
        const ok = selected && Number.isFinite(selected.lat) && Number.isFinite(selected.lng) && Math.abs(selected.lat) <= 90 && Math.abs(selected.lng) <= 180;
        use.disabled = !ok;
        if (!ok) return;
        latEl.value = selected.lat.toFixed(6);
        lngEl.value = selected.lng.toFixed(6);
        if (!map2) return;
        if (pin) {
          pin.setLatLng([selected.lat, selected.lng]);
          return;
        }
        pin = window.L.marker([selected.lat, selected.lng], { draggable: true, title: "Selected point", alt: "Selected point" }).addTo(map2);
        pin.on("dragend", () => {
          const p = pin.getLatLng().wrap();
          selected = { lat: p.lat, lng: p.lng };
          paint2();
        });
      };
      const fromInputs = () => {
        const lat = num3(latEl.value.trim()), lng = num3(lngEl.value.trim());
        if (!Number.isFinite(lat) || !Number.isFinite(lng) || Math.abs(lat) > 90 || Math.abs(lng) > 180) {
          selected = null;
          use.disabled = true;
          return;
        }
        selected = { lat, lng };
        paint2();
        if (map2) map2.setView([lat, lng], Math.max(map2.getZoom(), 15));
      };
      latEl.onchange = fromInputs;
      lngEl.onchange = fromInputs;
      use.onclick = () => {
        if (selected) {
          onPick({ lat: selected.lat, lng: selected.lng });
          api.close();
        }
      };
      ensureLeaflet().then((ready) => {
        if (!w.isConnected) return;
        const host = w.querySelector("#pk-map");
        if (!ready || !window.L) {
          help.textContent = "The map could not load. Type the coordinates above.";
          return;
        }
        map2 = window.L.map(host, { scrollWheelZoom: false, maxZoom: 19 }).setView(start2 ? [start2.lat, start2.lng] : [26.8, 30.8], start2 ? 16 : 6);
        setupMapStyle(window.L, map2, w, { draw: () => {
        }, onError: (m) => {
          help.textContent = m || "Map tiles could not load. Type the coordinates above.";
        } });
        map2.on("click", (e) => {
          const p = e.latlng.wrap();
          selected = { lat: p.lat, lng: p.lng };
          paint2();
        });
        paint2();
        const resize = () => {
          if (w.isConnected && map2) map2.invalidateSize({ pan: false });
        };
        requestAnimationFrame(resize);
        setTimeout(resize, 260);
        setTimeout(resize, 620);
      });
    }
  });
}

// dash-page-ops.js
var COL4 = "settings";
var S6 = (v) => v == null ? "" : String(v);
var nc3 = (v) => S6(v).trim().toUpperCase();
var num4 = (v) => {
  const n = Number(String(v).replace(/,/g, ""));
  return isFinite(n) ? n : 0;
};
var money = (n) => n || n === 0 ? `${num4(n).toLocaleString("en-US", { minimumFractionDigits: 0, maximumFractionDigits: 2 })} EGP` : "\u2014";
// 6.190: الإيراد بيتقرأ من السجل نفسه (revenue ← grandTotal ← مجموع الأصناف)،
// والـROI بالمعادلة اللي العميل حددها: (cost / rev) * 100
// 6.195: الإيراد = revenue لو متسجل، وإلا grandTotal، وإلا مجموع أصناف الطلب.
// ده مصدر الحقيقة للطلبات الجاية من تطبيق المندوب (فيها منتجات و GRAND TOTAL).
var recRev = (r) => {
  if (!r) return null;
  const pick = (v) => v === null || v === void 0 || v === "" || !Number.isFinite(Number(v)) ? null : Number(v);
  const direct = pick(r.revenue);
  if (direct !== null) return direct;
  const gt = pick(r.grandTotal);
  if (gt !== null) return gt;
  const items = Array.isArray(r.products) ? r.products : Array.isArray(r.items) ? r.items : [];
  let sum = 0, any = false;
  items.forEach((it) => {
    if (!it) return;
    const total = pick(it.total);
    const qty = pick(it.qty), price = pick(it.price);
    if (total !== null) {
      sum += total;
      any = true;
    } else if (qty !== null && price !== null && qty > 0) {
      sum += qty * price;
      any = true;
    }
  });
  return any ? sum : null;
};
// التكلفة: amount ولو مش موجودة نجرب cost/budgetCost، مع قراءة الأرقام المكتوبة كنص فيه فواصل
var recCost = (r) => {
  if (!r) return null;
  const cand = [r.amount, r.cost, r.budgetCost, r.totalCost];
  for (let i = 0; i < cand.length; i++) {
    const v = cand[i];
    if (v === null || v === void 0 || v === "") continue;
    const n = Number(String(v).replace(/[^0-9.\-]/g, ""));
    if (Number.isFinite(n)) return n;
  }
  return null;
};
var recCostN = (r) => {
  const c = recCost(r);
  return c === null ? 0 : c;
};
// ROI = (budget cost / rev) * 100 — بتظهر دايمًا كرقم، و0% لو الإيراد لسه مش متسجل
var recRoi = (r) => {
  const rev = recRev(r);
  const cost = recCostN(r);
  if (!(rev > 0)) return null;
  return cost / rev * 100;
};
var recRevSet = (r) => !!(r && r.revenue !== null && r.revenue !== void 0 && r.revenue !== "" && Number.isFinite(Number(r.revenue)));
var roiTxt = (r) => {
  const v = recRoi(r);
  return v === null ? "\u2014" : `${v.toFixed(0)}%`;
};
var MAX_FILES2 = 3;
var MAX_FILE2 = 350 * 1024;
var dayKeyOf3 = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
var todayKey2 = () => dayKeyOf3(/* @__PURE__ */ new Date());
// 6.172: سكوب فريق المدير. الأدمن (role=manager) بيشوف كل حاجة، ومدير الفريق (supervisor)
// بيشوف مناديبه بس — من ربط زرار الفريق (users.managerId) أو اسم المدير في سجل الموظف.
// 6.174: كل الدوال دي محمية — لو أي جزء من الحالة لسه مش جاهز، بترجّع بأمان
// بدل ما ترمي exception وتوقّع الشاشة.
var isTeamManager = () => {
  try {
    return typeof isSup === "function" && !!isSup();
  } catch (e) {
    return false;
  }
};
var myMgrRecord = () => {
  try {
    if (!isTeamManager()) return null;
    const uid = S5(state.uid || state.me?.uid || state.me?.id);
    const list3 = Array.isArray(state.managers) ? state.managers : [];
    return list3.find((m) => S5(m.loginUid || m.uid || m.id) === uid) || list3.find((m) => mgrKeyOf(m.name) === mgrKeyOf(state.me?.name || "")) || null;
  } catch (e) {
    return null;
  }
};
var scopeRepIds = () => {
  try {
    if (!isTeamManager()) return null;
    const m = myMgrRecord();
    const out = /* @__PURE__ */ new Set();
    if (!m) return out;
    const add = (v) => {
      const k = S5(v);
      if (k) {
        out.add(k);
        out.add(k.toUpperCase());
      }
    };
    const reps = state && state.reps && typeof state.reps.values === "function" ? collValues(state.reps) : [];
    reps.forEach((r) => {
      if (r && repManagerMatch(r, m)) {
        add(r.id);
        add(r.code);
        add(r.loginCode);
      }
    });
    const emps = typeof ff !== "undefined" && ff && Array.isArray(ff.employees) ? ff.employees : [];
    emps.forEach((e) => {
      if (e && repManagerMatch(e, m)) {
        add(e.id);
        add(e.code);
      }
    });
    return out;
  } catch (e) {
    return /* @__PURE__ */ new Set();
  }
};
var inScope = (row) => {
  try {
    const set2 = scopeRepIds();
    if (!set2) return true;
    if (!set2.size) return false;
    const keys = [row && row.repId, row && row.repCode, row && row.employeeId, row && row.code, row && row.repName, row && row.employeeName, row && row.name].map((v) => S5(v)).filter(Boolean);
    return keys.some((k) => set2.has(k) || set2.has(k.toUpperCase()));
  } catch (e) {
    return true;
  }
};
var noTeam = () => {
  try {
    if (!isTeamManager()) return false;
    return scopeRepIds().size === 0;
  } catch (e) {
    return false;
  }
};
var accessibleVisit = (v) => areaAllowed(v.area) && inScope(v);
var isAdmin2 = () => state.me?.role !== "supervisor";
var fmtDay2 = (k) => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(S6(k))) return "\u2014";
  return (/* @__PURE__ */ new Date(k + "T00:00:00")).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
};
var stamp = (v) => {
  const t3 = v && v.toDate ? v.toDate() : new Date(v || 0);
  return t3.getTime() || 0;
};
var KIND_EN = { planned: "Planned", late: "Late", unplanned: "Unplanned" };
function reqKindOf(r) {
  const k = S6(r && r.kind).trim().toLowerCase();
  if (k) return k;
  // older records have no kind field - work it out from what the record carries
  if (!r) return "";
  if (r.customerName || r.mobile) return "crequest";
  if (r.title || r.venue || r.eventDate) return "event";
  if (r.km || r.fromName || r.toName) return "carexpense";
  if (r.from && r.to) return r.territory || r.governorate || r.areaOut ? "timeoff" : "leave";
  if (r.amount != null) return "expense";
  return "";
}
async function managerRequestRowsAll(legacyCollection = "settings", opts = {}) {
  const filters = [];
  if (opts.managerId) filters.push((0, shared_fb_exports.where)("managerId", "==", opts.managerId));
  const read2 = async (source, required) => {
    try {
      const q3 = filters.length ? (0, shared_fb_exports.query)((0, shared_fb_exports.collection)(db, source), ...filters) : (0, shared_fb_exports.collection)(db, source);
      const result = await (0, shared_fb_exports.getDocs)(q3);
      return result.docs.map((d) => ({ ...d.data(), id: d.id, source, rowKey: `${source}/${d.id}` }));
    } catch (e) {
      if (required) throw e;
      console.warn("legacy request read skipped:", source, e && e.code || e);
      return [];
    }
  };
  return (await Promise.all([read2(legacyCollection, false), read2(REQUEST_COLLECTION, true)])).flat();
}
var KIND_MEMO = /* @__PURE__ */ new Map();
var KIND_MEMO_TTL = 12e4;
// 6.250: نفس القسم بيتفتح أكتر من مرة في الجلسة (الشاشة + تقرير القسم + شاشة الموافقات).
// بدل قراءة كاملة كل مرة، بنحتفظ بنسخة واحدة 2 دقيقة، وبتتمسح أول ما يحصل أي كتابة على الطلبات.
function kindMemoDrop(ref) {
  try {
    const p = String(wqPathOf(ref) || "");
    if (p.indexOf(REQUEST_COLLECTION) >= 0 || p.indexOf("settings") === 0) KIND_MEMO.clear();
  } catch (e) {
  }
}
async function loadKind(kind) {
  const hit = KIND_MEMO.get(kind);
  if (hit && Date.now() - hit.at < KIND_MEMO_TTL) return hit.rows.slice();
  const rows = (await managerRequestRows(kind, COL4, { managerId: state.me?.role === "supervisor" ? state.uid : "" })).filter(inScope).sort((a, b) => stamp(b.createdAt) - stamp(a.createdAt));
  KIND_MEMO.set(kind, { at: Date.now(), rows });
  return rows.slice();
}
var saveReq = async (rec) => wqSet((0, shared_fb_exports.doc)((0, shared_fb_exports.collection)(db, COL4)), { ...rec, status: rec.status || "pending", createdAt: (0, shared_fb_exports.serverTimestamp)(), createdBy: state.uid || "" });
var decideWhat = (kind) => kind === "carexpense" ? "car expense" : kind === "crequest" ? "customer request" : kind === "event" ? "event" : kind === "leave" ? "leave request" : kind === "timeoff" ? "time off request" : "expense";
async function decide2(row2, status) {
  let reason = "";
  if (status === "approved") {
    const ok = await confirmBox(`Approve this ${decideWhat(row2.kind)} for ${esc(row2.employeeName || row2.customerName || "")}?`, "Approve", false);
    if (!ok) return false;
  } else {
    reason = await askReason(`Reject this ${decideWhat(row2.kind)} for ${row2.employeeName || row2.customerName || ""}`, "The employee sees this reason in the History tab.");
    if (reason === null) return false;
  }
  await wqUpd((0, shared_fb_exports.doc)(db, row2.source || COL4, row2.id), { status, rejectReason: status === "rejected" ? reason : "", decidedAt: (0, shared_fb_exports.serverTimestamp)(), decidedBy: state.uid || "", decidedByName: selfDeciderName() });
  if (row2.repId) {
    const what = row2.kind === "carexpense" ? "car expense" : row2.kind === "expense" ? "expense" : row2.kind === "leave" ? "leave request" : row2.kind === "timeoff" ? "time off request" : row2.kind === "crequest" ? "customer request" : row2.kind === "event" ? "event request" : "request";
    await notifyRep(row2.repId, `The manager ${status === "approved" ? "approved" : "rejected"} your ${what}${row2.type ? ` (${row2.type})` : ""}${row2.date ? ` for ${row2.date}` : row2.from ? ` from ${row2.from}` : ""}.${reason ? ` Reason: ${reason}` : ""}`, "note", { requestId: row2.id }).catch(() => {
    });
  }
  toast2(status === "approved" ? "Approved" : reason ? "Rejected with a reason" : "Rejected", status === "approved" ? "ok" : "err");
  return true;
}
var statusBadge = (r) => {
  const s = r.status === "approved" ? ["Approved", "b-success"] : r.status === "rejected" ? ["Rejected", "b-danger"] : ["Pending", "b-gold"];
  const why = r.status === "rejected" ? S6(r.rejectReason) || "" : "";
  return `<span class="badge-soft ${s[1]}">${s[0]}</span>${why ? `<div class="hint rq-why">${esc(why)}</div>` : ""}`;
};
var stMatch = (r, f4) => !f4 || (f4 === "pending" ? !r.status || r.status === "pending" : r.status === f4);
var stSelect = (id) => `<select class="form-select form-select-sm" id="${id}" style="max-width:150px" title="Filter by status"><option value="">All statuses</option><option value="pending">Pending</option><option value="approved">Approved</option><option value="rejected">Rejected</option></select>`;
var filesHtml2 = (label = "Attachments") => `<label class="form-label small">${label}</label>
  <input class="form-control" type="file" id="rq-files" multiple accept="image/jpeg,image/png,image/webp,application/pdf">
  <div class="ff-hint">Up to ${MAX_FILES2} files, ${Math.round(MAX_FILE2 / 1024)} KB each.</div>`;
function readFiles2(input) {
  return new Promise((resolve) => {
    const files = [...input?.files || []].slice(0, MAX_FILES2);
    const out = [];
    let i = 0;
    const next = () => {
      if (i >= files.length) return resolve(out);
      const f4 = files[i++];
      if (f4.size > MAX_FILE2) {
        out.push({ name: f4.name, size: f4.size, error: "too big" });
        return next();
      }
      const rd = new FileReader();
      rd.onload = () => {
        out.push({ name: f4.name, type: f4.type, size: f4.size, data: String(rd.result) });
        next();
      };
      rd.onerror = () => {
        out.push({ name: f4.name, size: f4.size, error: "unreadable" });
        next();
      };
      rd.readAsDataURL(f4);
    };
    next();
  });
}
function attsBtn(r) {
  const n = Array.isArray(r.attachments) ? r.attachments.length : 0;
  return n ? `<button class="btn btn-soft btn-sm" data-att="${esc(r.rowKey || r.id)}" title="Attachments"><i class="bi bi-paperclip"></i> ${n}</button>` : "";
}
function reqProductsBlock(r) {
  const items = (Array.isArray(r.products) ? r.products : []).filter((it) => it && (it.name || it.product) && Number(it.qty) > 0);
  if (!items.length) return "";
  const rows2 = items.map((it) => {
    const qty = num4(it.qty), price = num4(it.price);
    const total = Number.isFinite(Number(it.total)) && Number(it.total) > 0 ? Number(it.total) : qty * price;
    return `<tr><td>${esc(it.name || it.product)}</td><td class="n">${esc(money(price))}</td><td class="n">${qty}</td><td class="n"><b>${esc(money(total))}</b></td></tr>`;
  }).join("");
  const sum = items.reduce((t3, it) => {
    const qty = num4(it.qty), price = num4(it.price);
    return t3 + (Number.isFinite(Number(it.total)) && Number(it.total) > 0 ? Number(it.total) : qty * price);
  }, 0);
  const grand = reqRevenue(r) != null ? reqRevenue(r) : sum;
  return `<div class="rq-prods">
    <div class="rq-prods-h"><b>Products</b><span>${items.length} line${items.length === 1 ? "" : "s"}</span></div>
    <table class="lvt"><thead><tr><th>Product</th><th class="n">Price</th><th class="n">Qty</th><th class="n">Total</th></tr></thead><tbody>${rows2}</tbody></table>
    <div class="rq-grand"><span>Grand total</span><b>${esc(money(grand))}</b></div>
  </div>`;
}
// 6.200: حساب الأدمن = إيميل حقيقي (مش إيميل داخلي بكود) — يظهر «Manager (Admin)»
var adminLikeMe = () => {
  const me = state.me || {};
  const mail = S(me.email).toLowerCase();
  if (!mail) return !S(me.code);
  return !/@sernova\.local$/i.test(mail);
};
var selfDeciderName = () => {
  if (adminLikeMe()) return "Manager (Admin)";
  return S(state.me && state.me.name) || S(state.me && state.me.code) || "Manager (Admin)";
};
var whoByUid = (uid) => {
  const k = String(uid == null ? "" : uid).trim();
  if (!k) return "";
  const hit = (o, keys) => o && keys.some((key) => String(o[key] == null ? "" : o[key]).trim() === k);
  try {
    const me = state.me;
    if (hit(me, ["uid", "id", "code"])) {
      if (adminLikeMe()) return "";
      if (S(me.name)) return S(me.name);
    }
    const mgr = (state.managers || []).find((m) => hit(m, ["loginUid", "id", "uid", "authUid", "code"]));
    if (mgr && S(mgr.name)) return S(mgr.name);
    const emp = (asArray(ff.employees)).find((e) => hit(e, ["id", "authUid", "uid", "code"]));
    if (emp && S(emp.name)) return S(emp.name);
    const rep = [...(state.reps ? state.reps.values() : [])].find((r) => hit(r, ["id", "authUid", "uid", "code"]));
    if (rep && S(rep.name)) return S(rep.name);
    const acc = (state.accounts ? [...state.accounts.values()] : []).find((a) => hit(a, ["uid", "id", "code"]));
    if (acc && S(acc.name)) return S(acc.name);
    const br = state.branding || {};
    if (S(br.adminName)) return S(br.adminName);
  } catch (e) {
  }
  return "";
};
function reqHistoryBlock(r) {
  const emp = (asArray(ff.employees)).find((e) => e.id === r.employeeId) || (asArray(ff.employees)).find((e) => nc3(e.code) === nc3(r.code)) || null;
  const requestedAt = r.createdAt || r.created || r.requestedAt || r.date || "";
  const decidedAt = r.decidedAt || r.decided_at || r.approvedAt || "";
  const who = r.employeeName || (emp && emp.name) || "\u2014";
  const code = r.code || (emp && emp.code) || "";
  const mgrName = r.managerName || (emp && emp.manager) || "";
  const mgrCode = r.managerCode || "";
  // 6.196: بدل ما نعرض uid خام، بنجيب اسم اللي اعتمد من users/profiles
  const decidedUid = typeof r.decidedBy === "string" ? r.decidedBy : r.decidedBy && (r.decidedBy.uid || r.decidedBy.id) || "";
  const rawDecided = S(r.decidedByName);
  const usableName = (v) => {
    const x4 = S(v);
    return x4 && !/^(manager|admin|supervisor)$/i.test(x4) ? x4 : "";
  };
  const decidedName = usableName(rawDecided)
    || usableName(r.decidedBy && r.decidedBy.name)
    || whoByUid(decidedUid)
    || (String(decidedUid) && String(decidedUid) === String(state.uid) && !adminLikeMe() ? S(state.me && state.me.name) : "")
    || "Manager (Admin)";
  const decidedCode = r.decidedByCode || "";
  const status = lvStKey(r);
  const hasAny = !!(requestedAt || decidedAt);
  const body = hasAny
    ? approvalTrail({
      requestedBy: { name: who, code, role: "Rep", at: requestedAt },
      status,
      pendingWith: { name: mgrName || "\u2014", code: mgrCode, role: "Manager" },
      decidedBy: { name: decidedName, code: decidedCode, role: "Manager", at: decidedAt }
    })
    : `<div class="lvsec">History</div><div class="rq-nohist">No history yet.</div>`;
  return `<div class="lvtrial rq-history">${body}</div>`;
}
function requestDetails2(r) {
  const fields = [
    ["Date", fmtDay2(r.date)],
    ["Type", r.type],
    ["Description", r.description],
    ...r.kind === "carexpense" ? [["From", r.from], ["To", r.to], ["Distance (km)", r.km], ["Total Cost", money(r.amount)]] : [],
    ...r.kind === "expense" ? [["Amount", money(r.amount)]] : [],
    ...r.kind === "crequest" ? [
      ["Status", lvStatusText(r)],
      ["Customer Name", r.customerName],
      ["Mobile", r.mobile],
      ["Request date", fmtDay2(r.createdDate || r.date)],
      ["Target Date", fmtDay2(r.targetDate)],
      ["Target from", fmtDay2(r.targetFrom)],
      ["Target to", fmtDay2(r.targetTo)],
      ["Budgetary Cost", money(r.amount)]
    ] : [],
    ...r.kind === "event" ? [["Title", r.title], ["Event Date", fmtDay2(r.eventDate || r.date)], ["Event Time", fmtClock(r.timeFrom)], ["Venue", r.venue], ["Invitees", r.invitees?.join(", ")], ["Cost per Doctor", money(r.costPerDoctor)], ["Total Cost", money(r.amount)]] : []
  ];
  const head = `<div class="rq-head"><b>${esc(r.kind === "crequest" ? (r.customerName || r.employeeName || "Customer request") : (r.employeeName || "Employee"))}</b>${lvPill(r)}</div>`;
  const body = head
    + `<dl class="row rq-dl">${fields.filter(([, v]) => v != null && v !== "" && v !== "\u2014").map(([k, v]) => `<dt class="col-5">${esc(k)}</dt><dd class="col-7 text-break">${esc(v)}</dd>`).join("")}</dl>`
    + reqProductsBlock(r)
    + (r.attachments?.length ? `<div class="rq-atts">${r.attachments.filter((f4) => /^data:[^,]*;base64,/.test(f4.data || "")).map((f4) => `<a class="rq-att" href="${esc(f4.data)}" download="${esc(f4.name)}"><i class="bi bi-paperclip"></i>${esc(f4.name)}</a>`).join("")}</div>` : "")
    + reqHistoryBlock(r);
  modal(esc(r.kind === "crequest" ? (r.customerName || "Customer request") : (r.employeeName || "Employee")), body, { size: "modal-lg", footer: '<button class="btn btn-soft" data-bs-dismiss="modal">Close</button>' });
}
function lvStatusText(r) {
  const st = lvStKey(r);
  return st === "approved" ? "Approved" : st === "rejected" ? "Rejected" : "Pending";
}
function attsModal(rows2, id) {
  const row2 = rows2.find((r) => (r.rowKey || r.id) === id);
  const list3 = Array.isArray(row2?.attachments) ? row2.attachments : [];
  modal(
    "Attachments",
    `<div class="rq-atts">${list3.map((f4) => `<a class="rq-att" href="${esc(f4.data || "#")}" download="${esc(f4.name)}" target="_blank" rel="noopener"><i class="bi bi-paperclip"></i><span>${esc(f4.name)}</span><small>${Math.round((f4.size || 0) / 1024)} KB</small></a>`).join("")}</div>`,
    { footer: `<button class="btn btn-soft px-3" data-bs-dismiss="modal">Close</button>` }
  );
}
var empSelect = (id = "rq-emp", sel = "") => `<select class="form-select" id="${id}"><option value="">Pick an employee\u2026</option>${(asArray(ff.employees)).map((e) => `<option value="${esc(e.id)}" ${e.id === sel ? "selected" : ""}>${esc(e.name)} \u2014 ${esc(e.code || "")}</option>`).join("")}</select>`;
var empOf = (id) => (asArray(ff.employees)).find((e) => e.id === id) || null;
var empBlock = (sel = "") => `<div class="form-sec">Employee</div><div class="row g-2 mb-2"><div class="col-12">${empSelect("rq-emp", sel)}</div></div>`;
var gpsPoint = (v) => Number.isFinite(v.lat) && Number.isFinite(v.lng) && Math.abs(v.lat) <= 90 && Math.abs(v.lng) <= 180;
var visitTime = (v) => toDate(v.deviceTime) || toDate(v.serverTime);
var chronological = (a, b) => (visitTime(a)?.getTime() ?? Infinity) - (visitTime(b)?.getTime() ?? Infinity) || S6(a.id).localeCompare(S6(b.id));
var trackingPeople = (rows2) => {
  const byId = new Map([...state.reps].map(([id, r]) => [id, { id, name: r.name, code: r.code }]));
  for (const v of rows2) if (v.repId && !byId.has(v.repId)) byId.set(v.repId, { id: v.repId, name: v.repName, code: v.repCode });
  return [...byId.values()].sort((a, b) => S6(a.name).localeCompare(S6(b.name)) || a.id.localeCompare(b.id));
};
var visitsLogPage = (() => {
  let host = null, rows2 = [], from = weekStartOf(), to = addDays(weekStartOf(), 6), rep = "", managerFilter2 = "", q2 = "", loaded2 = false, tableError = false, orgMgr = "";
  let locFilter = "", riskFilter = "", typeFilter = "", quick = "week";
  let map2 = null, mapDay = todayKey2(), mapRep = "", mapGeneration = 0, tableGeneration = 0;
  let cachedMapDay = "", cachedMapRows = [], lastMapKey = "";
  async function load2() {
    const generation = ++tableGeneration;
    loaded2 = false;
    tableError = false;
    draw3();
    try {
      const data = quick === "all" ? await visitsRange("0001-01-01", todayKey2()) : from && to && from <= to ? await visitsRange(from, to) : [];
      if (generation !== tableGeneration) return;
      rows2 = data.filter(accessibleVisit);
    } catch (e) {
      if (generation !== tableGeneration) return;
      rows2 = [];
      tableError = true;
    }
    loaded2 = true;
    drawTable();
  }
  function updateRepSelect(select, people, current2, prompt) {
    select.replaceChildren(new Option(prompt, ""));
    people.forEach((e) => select.add(new Option(`${e.name || e.code || e.id}${e.name && e.code ? ` (${e.code})` : ""}`, e.id)));
    select.value = current2;
  }
  async function paintMap() {
    const generation = ++mapGeneration;
    const panel = host?.querySelector("#v-tracking");
    if (!panel) return;
    const el = $("#v-track-map", panel), status = $("#v-track-status", panel);
    if (!el || !status) return;
    const selector = $("#v-track-rep", panel);
    if (!map2) status.textContent = "Loading visit locations\u2026";
    try {
      const useCache = cachedMapDay === mapDay && state.cacheFrom && mapDay < state.cacheFrom;
      const daily = (useCache ? cachedMapRows : await visitsRange(mapDay, mapDay)).filter(accessibleVisit);
      if (generation !== mapGeneration || !panel.isConnected) return;
      if (state.cacheFrom && mapDay < state.cacheFrom) {
        cachedMapDay = mapDay;
        cachedMapRows = daily;
      }
      const people = trackingPeople(daily);
      if (!people.some((e) => e.id === mapRep)) mapRep = "";
      if (!mapRep) mapRep = daily.find((v) => gpsPoint(v) && v.repId)?.repId || people[0]?.id || "";
      updateRepSelect(selector, people, mapRep, "Select an employee");
      const points = daily.filter((v) => mapRep && v.repId === mapRep && gpsPoint(v)).sort(chronological);
      const key = JSON.stringify([mapDay, mapRep, points.map((v) => [v.id, v.lat, v.lng, v.locationStatus])]);
      if (map2 && lastMapKey === key && map2.getContainer() === el) return;
      if (map2) {
        map2.remove();
        map2 = null;
      }
      lastMapKey = key;
      const latest = mapRep && state.visits.find((v) => v.repId === mapRep && accessibleVisit(v) && gpsPoint(v));
      const ready = await ensureLeaflet();
      if (generation !== mapGeneration || !panel.isConnected) return;
      if (!ready || !window.L) {
        status.textContent = "The map could not be loaded. Reload the page to try again.";
        return;
      }
      const L2 = window.L;
      const coords = points.map((v) => [v.lat, v.lng]);
      el.hidden = false;
      map2 = L2.map(el, { scrollWheelZoom: false, minZoom: 4, maxZoom: 19 });
      setTrackingViewport(map2, `visits:${mapDay}:${mapRep || "all"}`, coords, latest ? [latest.lat, latest.lng] : null);
      const pointCount = points.length ? `${points.length} GPS ${points.length === 1 ? "point" : "points"} · Based on recorded visits` : latest ? "No visits in this view. Centered on the rep's last recorded visit." : "No recorded GPS points for this selection.";
      let track;
      setupMapStyle(L2, map2, panel, {
        draw: (appearance) => {
          track = drawTracking(L2, map2, points, appearance, { layer: track?.layer, repName: (id) => state.reps.get(id)?.name, onVisit: openMapVisitDetails });
        },
        onError: (message) => {
          status.textContent = `${pointCount} · ${message || "Map tiles could not load."}`;
        },
        onReady: () => {
          status.textContent = pointCount;
        }
      });
    } catch (e) {
      if (generation === mapGeneration && panel.isConnected) {
        if (map2) {
          map2.remove();
          map2 = null;
        }
        el.hidden = true;
        status.textContent = "Visit locations could not be loaded.";
      }
    }
  }
  function draw3() {
    if (!host) return;
    if (map2) {
      map2.remove();
      map2 = null;
    }
    host.innerHTML = `
      ${lvHeader("Visits Log", "Search name, code or anything\u2026", "")}
      ${repBand(rep ? collValues(state.reps).find((x3) => S5(x3.id) === S5(rep)) : null)}
      <div class="card-x">
        <div class="d-flex align-items-center justify-content-between flex-wrap gap-2 mb-3">
          <div class="lvfilters">
            <div><span class="lvhint">Manager</span><div id="v-orgmgr-pick"></div></div>
            <div><span class="lvhint">Rep</span><div id="v-picker"></div></div>
            <div><span class="lvhint">From date</span><input class="form-control form-control-sm" type="date" id="v-from" value="${esc(from)}"></div>
            <div><span class="lvhint">To date</span><input class="form-control form-control-sm" type="date" id="v-to" value="${esc(to)}"></div>
            ${lvCombo("v-quick", "Quick range", 170)}
            ${lvCombo("v-loc", "Location status", 210)}
            ${lvCombo("v-risk", "Location risk", 190)}
            ${lvCombo("v-type", "Visit type", 160)}
            <div><span class="lvhint">Accompanying manager</span><div id="v-manager-pick"></div></div>
          </div>
        </div>
        <div class="d-flex flex-wrap align-items-center justify-content-end gap-2 mb-2"><div class="d-flex gap-2">
          ${can2("actions", "print") ? '<button class="btn btn-soft btn-sm" id="v-print" title="Print / PDF" aria-label="Print / PDF" style="padding-inline:10px"><i class="bi bi-printer" aria-hidden="true"></i></button>' : ""}
          ${can2("actions", "export") ? '<button class="btn btn-soft btn-sm" id="v-export" title="Export to Excel" aria-label="Export to Excel" style="padding-inline:10px"><i class="bi bi-file-earmark-excel-fill" style="color:#1D6F42" aria-hidden="true"></i></button>' : ""}
          <button class="btn btn-soft btn-sm" id="v-img" title="Report image" aria-label="Report image"><i class="bi bi-image"></i></button></div></div>
        <div id="v-tbl"></div>
      </div>
`;
    function datesChanged() {
      quick = "";
      load2();
    }
    $("#v-from", host).onchange = (e) => {
      from = e.target.value;
      datesChanged();
    };
    $("#v-to", host).onchange = (e) => {
      to = e.target.value;
      datesChanged();
    };
    lvWireCombo(host, "v-quick", [{ v: "today", label: "Today" }, { v: "week", label: "This week" }, { v: "month", label: "This month" }, { v: "all", label: "All" }], (v) => {
      quick = v;
      if (!quick) return;
      to = todayKey2();
      from = quick === "today" ? to : quick === "month" ? to.slice(0, 8) + "01" : quick === "all" ? "" : weekStartOf(to);
      load2();
    }, quick);
    repPickerKey = "";
    lvWireCombo(host, "v-loc", [{ v: "reference", label: "Reference location" }, { v: "matched", label: "Matches reference" }, { v: "mismatch", label: "Outside reference area" }, { v: "missing", label: "No location" }], (v) => {
      locFilter = v;
      drawTable();
    }, locFilter);
    lvWireCombo(host, "v-risk", [{ v: "flagged", label: "Flagged only" }, { v: "suspect", label: "Suspected" }, { v: "check", label: "Needs review" }, { v: "unknown", label: "No detailed data" }], (v) => {
      riskFilter = v;
      drawTable();
    }, riskFilter);
    lvWireCombo(host, "v-type", [{ v: "single", label: "Single" }, { v: "double", label: "Double" }], (v) => {
      typeFilter = v;
      drawTable();
    }, typeFilter);
    const imgBtn = $("#v-img", host);
    if (imgBtn) imgBtn.onclick = () => openReportImage({ title: "Visits Log", meta: [`${visibleRows.length} visits`], parts: [visitExport(visibleRows)], brand: state.branding, page: "landscape", dir: "ltr", lang: "en", widths: [5, 6, 4, 7, 8, 6, 6, 7, 10, 5, 5, 5, 7, 5, 14], filename: `visits-${to || todayKey2()}.png` });
    const hq = $("[data-lvsearch]", host);
    if (hq) {
      hq.id = "v-q";
      hq.value = q2;
      hq.oninput = () => {
        q2 = hq.value;
        drawTable();
      };
    }
    const print = $("#v-print", host), excel = $("#v-export", host);
    if (print) print.onclick = () => {
      const part = visitExport(visibleRows);
      printReport({ title: "Visits Log", meta: [`${quick === "all" ? "All dates" : `${from} to ${to}`} · ${visibleRows.length} visits`], parts: [part], brand: state.branding, page: "landscape", dir: "ltr", lang: "en", widths: [5, 6, 4, 7, 8, 6, 6, 7, 10, 5, 5, 5, 7, 5, 14] });
    };
    if (excel) excel.onclick = async () => {
      try {
        await exportParts({ filename: `visits-${to}.xlsx`, parts: [visitExport(visibleRows)], dir: "ltr" });
      } catch (e) {
        toast2("Could not export visits. Try again.", "err");
      }
    };
    drawTable();
  }
  const titles = ["Doctor", "Specialty", "Date", "Time", "Area", "Brick", "Employee", "Status", "Type", "Risk"];
  const visitLocation = (v) => ({ matched: "Matches reference", reference: "Reference location", mismatch: "Outside reference area" })[v.locationStatus] || "No location";
  const locationText = (v) => [visitLocation(v), v.address || state.doctors.get(v.doctorId)?.address].filter(Boolean).join(" · ");
  const riskText = (v) => ({ suspect: "Suspected", check: "Needs review", unknown: "No detailed data", ok: "No flag" })[v._risk?.level] || "No flag";
  const reviewText = (v) => ({ approved: "Approved", rejected: "Rejected", confirmed: "Confirmed" })[v.review?.status] || "\u2014";
  const docOf = (v) => (v && (state.doctors.get(v.doctorId) || collValues(state.doctors).find((d) => S6(d.name) === S6(v.doctorName)))) || null;
  const visitValues = (v) => {
    const d = docOf(v);
    return [stripDr(v.doctorName), (d && d.specialty) || "", fmtDay2(v.dayKey), fmtTime(visitTime(v)), v.area || (d && d.area) || "", (d && d.brick) || "", v.repName, KIND_EN[v.kind], v.visitType === "double" ? ["Double", v.withManager].filter(Boolean).join(" · ") : "Single", riskText(v)];
  };
  const openRow = (v, target) => {
    if (v) openMapVisitDetails(v, visitSequence(rows2, v), target);
  };
  const visitExport = (list3) => ({ name: "Visits Log", headers: titles, rows: list3.map(visitValues) });
  let visibleRows = [], repPickerKey = "", repPicker, mgrPickerKey = "";
  const remove = async (list3) => {
    const failed = /* @__PURE__ */ new Set(), successful = /* @__PURE__ */ new Set();
    for (let offset = 0; offset < list3.length; offset += 400) {
      const part = list3.slice(offset, offset + 400), batch = wqBatch(db);
      for (const row2 of part) batch.delete((0, shared_fb_exports.doc)(db, "visits", row2.id));
      try {
        await batch.commit();
        part.forEach((v) => successful.add(v.id));
      } catch (e) {
        part.forEach((v) => failed.add(v.id));
      }
    }
    rows2 = rows2.filter((v) => !successful.has(v.id));
    cachedMapDay = "";
    if (failed.size) {
      drawTable();
      paintMap();
      throw Error(`Deleted ${successful.size}; ${failed.size} could not be deleted.`);
    }
    paintMap();
  };
  var orgPickerKey = "";
  function drawTable() {
    if (!host) return;
    const tbl = $("#v-tbl", host);
    if (!tbl) return;
    // 6.192: فلتر المدير بيقصّر قائمة المندوبين والزيارات على مناديبه
    const orgMgrRec = orgMgr ? (state.managers || []).find((m) => managerValue(m) === orgMgr) || null : null;
    const orgEmpOf = (id) => (asArray(ff.employees)).find((e) => String(e.id) === String(id)) || null;
    const repInOrg = (id) => {
      if (!orgMgr) return true;
      if (!orgMgrRec) return true;
      const e = orgEmpOf(id);
      return !!(e && repManagerMatch(e, orgMgrRec));
    };
    const repList = trackingPeople([...rows2, ...state.visits]).filter((p) => repInOrg(p.id));
    if (rep && !repList.some((p) => String(p.id) === String(rep))) {
      rep = "";
      mapRep = "";
    }
    const key = JSON.stringify(repList.map((p) => [p.id, p.name, p.code]));
    const pickerHost = $("#v-picker", host);
    if (pickerHost && key !== repPickerKey) {
      repPickerKey = key;
      pickerHost.innerHTML = picker({ id: "v-rep-search", value: rep, allLabel: "All reps", placeholder: "Search rep name or code", items: repList.map((e) => ({ v: e.id, label: e.name || e.code || e.id, sub: e.code || "" })) });
      repPicker = bindPicker(host, "v-rep-search", (value) => {
        rep = value;
        mapRep = value;
        paintMap();
        drawTable();
      });
    }
    const manager = state.managers.find((m) => managerValue(m) === managerFilter2);
    if (!manager) managerFilter2 = "";
    const mgrBox = $("#v-manager-pick", host);
    const mgrKey = JSON.stringify(state.managers.map((m) => [managerValue(m), m.name])) + "|" + managerFilter2;
    if (mgrBox && mgrKey !== mgrPickerKey) {
      mgrPickerKey = mgrKey;
      mgrBox.innerHTML = picker({ id: "v-manager", value: managerFilter2, allLabel: "All accompanying managers", placeholder: "Search manager", items: state.managers.map((m) => ({ v: managerValue(m), label: m.name, sub: m.code || "" })) });
      bindPicker(host, "v-manager", (value) => {
        managerFilter2 = value;
        drawTable();
      });
    }
    const orgBox = $("#v-orgmgr-pick", host);
    const orgKey = JSON.stringify((state.managers || []).map((m) => [managerValue(m), m.name])) + "|" + orgMgr;
    if (orgBox && orgKey !== orgPickerKey) {
      orgPickerKey = orgKey;
      orgBox.innerHTML = picker({ id: "v-orgmgr", value: orgMgr, allLabel: "All managers", placeholder: "Search manager", items: (state.managers || []).map((m) => ({ v: managerValue(m), label: m.name, sub: m.code || "" })) });
      bindPicker(host, "v-orgmgr", (value) => {
        orgMgr = value;
        drawTable();
        paintMap();
      });
    }
    const needle = normText(q2);
    const list3 = rows2.filter((v) => (!orgMgr || repInOrg(v.repId)) && (!manager || managerOfVisit(manager, v)) && (!rep || v.repId === rep) && (!locFilter || (v.locationStatus || "missing") === locFilter) && (!typeFilter || (v.visitType || "single") === typeFilter) && (!needle || normText([v.doctorName, v.notes, ...v.products || []].join(" ")).includes(needle))).map((v) => ({ ...v, _risk: riskForVisit(v, rows2, state.doctors.get(v.doctorId)?.refLocation) })).filter((v) => !riskFilter || (riskFilter === "flagged" ? ["suspect", "check"].includes(v._risk.level) : v._risk.level === riskFilter));
    visibleRows = loaded2 && !tableError && !state.errors.visits ? list3 : [];
    for (const selector of ["#v-print", "#v-export"]) {
      const btn = $(selector, host);
      if (btn) btn.disabled = !visibleRows.length;
    }
    const vtitle = $("#v-title", host);
    if (vtitle) vtitle.textContent = `Visits Log (${visibleRows.length})`;
    if (!loaded2) {
      tbl.innerHTML = skeleton(2);
      return;
    }
    if (tableError || state.errors.visits) {
      tbl.innerHTML = empty("bi-exclamation-triangle", "Visits could not be loaded.");
      return;
    }
    const allowDelete = state.me?.role === "manager";
    const cols2 = titles.map((t3, i) => ({ t: t3, render: (v) => {
      const value = visitValues(v)[i];
      if (t3 === "Doctor") {
        const fk = ["suspect"].includes(v._risk && v._risk.level);
        return `<span class="nm2">${esc(value || "\u2014")}${fk ? ' <i class="fgps" title="Fake GPS detected" aria-label="Fake GPS detected"></i>' : ""}</span>`;
      }
      if (t3 === "Risk" && ["suspect", "check"].includes(v._risk.level)) {
        const app2 = fakeAppOf(v), prov = fakeProviderOf(v), why = riskWhy(v._risk, v);
        return `<span class="badge-soft ${v._risk.level === "suspect" ? "b-danger" : "b-gold"}">${esc(value)}</span>${app2 ? `<div class="risk-app"><i class="bi bi-phone"></i> ${esc(app2)}</div>` : ""}${prov ? `<div class="risk-app">${esc(prov)}</div>` : ""}${why ? `<div class="risk-why">${esc(why)}</div>` : ""}`;
      }
      if (t3 === "Type") return `<span class="lvtag">${esc(value || "\u2014")}</span>`;
      return `<span title="${esc(value)}">${esc(value || "\u2014")}</span>`;
    }, val: (v) => t3 === "Date" ? v.dayKey : t3 === "Time" ? visitTime(v) : t3 === "Risk" ? (v._risk.score || 0) : visitValues(v)[i] }));
    cols2.push({ t: "Actions", render: (v) => `<div class="rq-act"><button type="button" class="btn btn-soft btn-sm" title="View visit" aria-label="View visit" data-viewv="${esc(v.id)}"><i class="bi bi-eye"></i></button>${allowDelete ? `<button type="button" class="btn btn-soft btn-sm" title="Delete visit" aria-label="Delete visit" data-delv="${esc(v.id)}"><i class="bi bi-trash"></i></button>` : ""}</div>` });
    dataTable(tbl, cols2, list3, { pageSize: 30, sortIdx: 1, sortDir: -1, search: false, onRow: (v) => openRow(v), bulk: allowDelete ? { noun: "visits", confirmNoun: "visits", one: "one visit", warn: "This cannot be undone.", onDelete: remove, reload: drawTable, errText: (e) => e.message } : null });
    tbl.onclick = (e) => {
      const view = e.target.closest("[data-viewv]");
      if (view) {
        openRow(list3.find((v) => v.id === view.dataset.viewv), view);
        return;
      }
      const b = e.target.closest("[data-delv]");
      if (b) deleteOne(b);
    };
    const deleteOne = async (b) => {
      const v = list3.find((r) => r.id === b.dataset.delv);
      if (!v || !await confirmBox(`Delete this visit to ${esc(v.doctorName || "the doctor")}? This cannot be undone.`, "Delete", true)) return;
      b.disabled = true;
      try {
        await remove([v]);
        drawTable();
        toast2("Visit deleted", "ok");
      } catch (e) {
        toast2(e.message, "err");
        b.disabled = false;
      }
    };
  }
  let liveTimer2 = null, offLive = null;
  const startLive = () => {
    if (offLive) return;
    offLive = subscribe(() => {
      if (!host || !host.isConnected) return;
      clearTimeout(liveTimer2);
      liveTimer2 = setTimeout(() => {
        if (host && host.isConnected) load2();
      }, 600);
    });
  };
  return {
    title: "Visits Log",
    render(h) {
      host = h;
      startLive();
      if (!$("#v-tbl", host)) {
        loaded2 = false;
        draw3();
      }
      load2();
    },
    destroy() {
      clearTimeout(liveTimer2);
      if (offLive) {
        offLive();
        offLive = null;
      }
      ++mapGeneration;
      ++tableGeneration;
      if (map2) map2.remove();
      map2 = null;
      host = null;
      rows2 = [];
      mapRep = "";
      rep = "";
      q2 = "";
      mapDay = todayKey2();
      cachedMapDay = "";
      cachedMapRows = [];
    }
  };
})();
var movementPage = (() => {
  let host = null, map2 = null, rows2 = [], rep = "", orgMgr = "", day = todayKey2(), loaded2 = false, loadError = null;
  const COLORS2 = ["#1755af", "#0f7b6c", "#a2318a", "#b35a00", "#3f3fa8", "#8a6d00"];
  const decorate = (v) => ({ ...v, _risk: v._risk || riskForVisit(v, state.visits || [], state.doctors.get(v.doctorId)?.refLocation) });
  async function load2() {
    loaded2 = false;
    draw3();
    let err2 = null;
    try {
      rows2 = (await visitsRange(day, day)).filter(accessibleVisit).map(decorate);
    } catch (e) {
      err2 = e;
      rows2 = [];
    }
    // 6.158: the day query can fail (or come back empty while the visits are already in
    // memory). Fall back to the visits loaded for the app so the screen is never blank.
    if (!rows2.length) {
      const local = (state.visits || []).filter((v) => S5(v.dayKey) === S5(day) && accessibleVisit(v));
      if (local.length) rows2 = local.map(decorate);
    }
    loadError = err2 && !rows2.length ? err2 : null;
    loaded2 = true;
    draw3();
  }
  const groups = () => {
    const m = /* @__PURE__ */ new Map();
    rows2.filter((v) => gpsPoint(v) && (!rep || S5(v.repId) === S5(rep))).forEach((v) => {
      const k = S6(v.repId) || S6(v.repName);
      if (!m.has(k)) m.set(k, { name: S6(v.repName) || "\u2014", pts: [] });
      m.get(k).pts.push(v);
    });
    return [...m.values()].map((g) => ({ ...g, pts: g.pts.sort(chronological) }));
  };
  const dist = (pts) => pts.length > 1 ? pts.reduce((n, v, i) => i ? n + haversine(pts[i - 1].lat, pts[i - 1].lng, v.lat, v.lng) / 1e3 : 0, 0) : 0;
  function draw3() {
    if (!host) return;
    // 6.192: فلتر المدير بيقصّر قائمة المندوبين والنقاط على مناديبه
    const mOrgRec = orgMgr ? (state.managers || []).find((m) => managerValue(m) === orgMgr) || null : null;
    const mRepInOrg = (id) => {
      if (!orgMgr) return true;
      if (!mOrgRec) return true;
      const e = (asArray(ff.employees)).find((x4) => String(x4.id) === String(id));
      return !!(e && repManagerMatch(e, mOrgRec));
    };
    if (rep && !mRepInOrg(rep)) rep = "";
    const list3 = rows2.filter((v) => mRepInOrg(v.repId) && (!rep || S5(v.repId) === S5(rep))).slice().sort((a, b) => (S5(a.repName) || "").localeCompare(S5(b.repName) || "") || (visitTime(a)?.getTime() || 0) - (visitTime(b)?.getTime() || 0));
    const people = [...new Set(rows2.map((v) => S5(v.repId)).filter(Boolean).filter(mRepInOrg))];
    const withGps = list3.filter((v) => gpsPoint(v));
    const km = (() => {
      const byRep = new Map();
      withGps.forEach((v) => {
        const k = S5(v.repId);
        if (!byRep.has(k)) byRep.set(k, []);
        byRep.get(k).push(v);
      });
      let t2 = 0;
      byRep.forEach((pts) => {
        pts.sort(chronological);
        for (let i = 1; i < pts.length; i++) t2 += haversine(pts[i - 1].lat, pts[i - 1].lng, pts[i].lat, pts[i].lng) / 1e3;
      });
      return t2;
    })();
    const gs = groups();
    const pinNo = new Map();
    gs.forEach((g) => g.pts.forEach((v, i) => pinNo.set(S5(v.id), i + 1)));
    const endOf = (v) => {
      const g = gs.find((x3) => x3.pts.some((pt) => S5(pt.id) === S5(v.id)));
      if (!g) return "";
      const i = g.pts.findIndex((pt) => S5(pt.id) === S5(v.id));
      const nxt = g.pts[i + 1];
      return nxt ? fmtTime(visitTime(nxt)) : "";
    };
    const geoCls = (v) => v.locationStatus === "mismatch" ? "bad" : v.locationStatus === "matched" ? "ok" : "warn";
    const prevOf = (v, i) => {
      const same = list3.filter((x3) => S5(x3.repId) === S5(v.repId) && gpsPoint(x3));
      const j = same.indexOf(v);
      if (j <= 0) return null;
      const prev = same[j - 1];
      return haversine(prev.lat, prev.lng, v.lat, v.lng) / 1e3;
    };
    host.innerHTML = `
      ${repBand(repOf(rep))}
      ${lvHeader("Movement Log", "Employee / doctor / area", "")}
      ${lvPills([
        { n: list3.length, l: "Points", i: "bi-geo" },
        { n: people.length, l: "Employees", i: "bi-person-badge" },
        { n: withGps.length, l: "With GPS", i: "bi-broadcast" },
        { n: km ? km.toFixed(1) : "0", l: "Distance (km)", i: "bi-signpost-split" }
      ])}
      ${loadError ? `<div class="alert alert-warning py-2 small">The visits could not be loaded (${esc(errText(loadError))}). Showing what is already on this device.</div>` : ""}
      <div class="lvcard">
        <div class="lvfilters">
          <div><span class="lvhint">Date</span><input type="date" id="m-day" style="width:138px" value="${esc(day)}"></div>
          ${lvCombo("m-mgr", "Manager", 180)}
          ${lvCombo("m-emp", "Employee", 230)}
        </div>
        
        <div class="mv-split">
          <div class="mv-mapcol">${mapLegend()}<div id="m-map"></div></div>
          <div class="mv-listcol"><div id="m-body"></div></div>
        </div>
      </div>`;
    lvWireIcons(host, () => load2(), "mv");
    wireReport(host, "mv", { title: "Movement Log", name: "Movement Log", filename: `movement-${day || todayKey2()}.xlsx`, meta: () => [`${day || todayKey2()}`, "Movement points"] });
    lvWireCombo(host, "m-mgr", (state.managers || []).map((m) => ({ v: managerValue(m), label: m.name || "", code: m.code || "" })), (v) => {
      orgMgr = v;
      draw3();
    }, orgMgr);
    lvWireCombo(host, "m-emp", trackingPeople([...rows2, ...(state.visits || [])]).filter((e) => mRepInOrg(e.id)).map((e) => ({ v: e.id, label: e.name || e.code || e.id, code: e.code || "" })), (v) => {
      rep = v;
      draw3();
    }, rep);
    const d = $("#m-day", host);
    if (d) d.onchange = (e) => {
      day = e.target.value;
      load2();
    };
    const body = $("#m-body", host);
    if (!loaded2) {
      body.innerHTML = skeleton(2);
      return;
    }
    if (!list3.length) {
      const near = (() => {
        const ds = [...new Set((state.visits || []).filter(accessibleVisit).map((v) => S5(v.dayKey)).filter((d) => d && d !== S5(day)))].sort();
        return ds.length ? ds[ds.length - 1] : "";
      })();
      body.innerHTML = `<div class="mvd-empty"><i class="bi bi-signpost-split" aria-hidden="true"></i><b>${loadError ? "The movement could not be loaded." : `No movement recorded on ${esc(day)}.`}</b><span>${loadError ? esc(errText(loadError)) : `Nothing was logged${rep ? " for this employee" : ""} on this day. Pick another date or try again.`}</span><div class="mvd-empty-act"><button type="button" class="btn btn-sm btn-primary" data-mvretry><i class="bi bi-arrow-clockwise" aria-hidden="true"></i> Try again</button>${near ? `<button type="button" class="btn btn-sm btn-soft" data-mvjump="${esc(near)}">Go to ${esc(near)}</button>` : ""}</div></div>`;
      const rb = $("[data-mvretry]", body);
      if (rb) rb.onclick = () => load2();
      const jb = $("[data-mvjump]", body);
      if (jb) jb.onclick = () => {
        day = jb.dataset.mvjump;
        load2();
      };
      drawMap(gs, $("#m-map", host));
      return;
    }
    const cols = [
      { t: "#", cell: (v) => `<span class="mv-n">${pinNo.get(S5(v.id)) || "\u2014"}</span>` },
      { t: "Time", cell: (v) => {
        const e2 = endOf(v);
        return `<b>${esc(fmtTime(visitTime(v)) || "\u2014")}</b>${e2 ? ` <span class="lvhint">\u2192 ${esc(e2)}</span>` : ""}`;
      } },
      { t: "Customer", cell: (v) => `<span class="nm2">${esc(stripDr(v.doctorName) || "\u2014")}</span>` },
      { t: "Area", cls: "g", cell: (v) => `<span class="lvhint">${esc(v.area || "\u2014")}</span>` },
      { t: "Distance", cls: "g", cell: (v) => {
        const k = prevOf(v);
        return k == null ? `<span class="num zero">\u2014</span>` : `<span class="num">${k.toFixed(1)}</span> <span class="lvhint">km</span>`;
      } },
      { t: "Geo", cls: "g", cell: (v) => `<i class="mv-dot ${geoCls(v)}" title="${esc(v.locationStatus === "mismatch" ? "Visit outside the geofence" : v.locationStatus === "matched" ? "Visit within the geofence" : "No customer location")}" aria-label="status"></i>` }
    ];
    body.innerHTML = lvTable(cols, list3.map((v, i) => ({ ...v, __key: String(i) })));
    drawMap(gs, $("#m-map", host));
  }
  const mapCenter = () => {
    const pts = groups().flatMap((g) => g.pts).filter((v) => Number.isFinite(v.lat) && Number.isFinite(v.lng));
    if (!pts.length) return null;
    const lat = pts.reduce((a, v) => a + v.lat, 0) / pts.length;
    const lng = pts.reduce((a, v) => a + v.lng, 0) / pts.length;
    return { lat, lng, n: pts.length };
  };
  const mapFail = (el, msg) => {
    if (!el) return;
    const c = mapCenter();
    const coord = c ? `${c.lat.toFixed(5)}, ${c.lng.toFixed(5)}` : "";
    const open = c ? `https://www.google.com/maps/search/?api=1&query=${c.lat},${c.lng}` : "https://www.google.com/maps";
    const embed = c ? `<iframe class="map-fallback-frame" title="Map" loading="lazy" referrerpolicy="no-referrer-when-downgrade" src="https://maps.google.com/maps?q=${c.lat},${c.lng}&z=13&output=embed"></iframe>` : "";
    el.innerHTML = `<div class="map-fallback"><div class="map-fallback-bar"><i class="bi bi-map"></i><b>The interactive map could not load.</b><span>${esc(msg || "Check the connection and try again.")}</span>${c ? `<span class="map-fallback-coord">${esc(coord)} · ${c.n} points</span>` : ""}<a class="btn btn-soft btn-sm" href="${open}" target="_blank" rel="noopener">Open in Google Maps</a><button type="button" class="btn btn-soft btn-sm" data-mapretry>Try again</button></div>${embed}</div>`;
    const b = el.querySelector("[data-mapretry]");
    if (b) b.onclick = () => {
      el.innerHTML = "";
      drawMap(groups(), el);
    };
  };
  async function drawMap(gs, el) {
    let ok = false;
    try {
      ok = await ensureLeaflet();
    } catch (e) {
      ok = false;
    }
    const L2 = window.L;
    if (!ok || !L2) return mapFail(el, "The map library did not load.");
    if (!el?.isConnected || el !== host?.querySelector("#m-map")) return;
    try {
      if (map2) {
        map2.remove();
        map2 = null;
      }
      const all = gs.flatMap((g) => g.pts);
      map2 = L2.map(el, { scrollWheelZoom: false, minZoom: 4, maxZoom: 19 });
      const latest = rep && state.visits.find((v) => v.repId === rep && accessibleVisit(v) && gpsPoint(v));
      const view = all.map((v) => [v.lat, v.lng]);
      if (!view.length) {
        // مفيش نقط: نسنتر على آخر موقع معروف للفريق، وإلا على منطقة العمل نفسها
        const anyPt = (state.visits || []).filter((v) => gpsPoint(v) && accessibleVisit(v)).sort((a, b) => (visitTime(b)?.getTime() || 0) - (visitTime(a)?.getTime() || 0))[0];
        view.push(anyPt ? [anyPt.lat, anyPt.lng] : [30.79, 31.0]);
      }
      let track;
      setupMapStyle(L2, map2, host, { base: "street", draw: (appearance) => {
        track = drawTracking(L2, map2, all, { ...appearance, colorOf: () => "#1755af", rep: "none", names: false }, { layer: track?.layer, repName: (id) => gs.find((g) => g.pts[0]?.repId === id)?.name, onVisit: openMapVisitDetails });
      } });
      // 6.168: الـfit بعد ما الدبابيس والخط اتضافوا وبعد ما الكونتينر ياخد مقاسه
      const fitAll = () => {
        try {
          if (!map2 || !el.isConnected) return;
          map2.invalidateSize({ pan: false });
          if (view.length > 1) map2.fitBounds(L2.latLngBounds(view), { padding: [40, 40], maxZoom: 15 });
          else map2.setView(view[0], 15);
        } catch (e) {
        }
      };
      setTrackingViewport(map2, `movement:${day}:${rep || "all"}`, view, latest ? [latest.lat, latest.lng] : view[0], [27.2579, 33.8116], { alwaysFit: true });
      requestAnimationFrame(() => {
        fitAll();
        setTimeout(fitAll, 150);
        setTimeout(fitAll, 700);
      });
      try {
        if (el && typeof ResizeObserver !== "undefined") {
          let ro = el.__mvRo;
          if (ro) ro.disconnect();
          ro = new ResizeObserver(() => fitAll());
          ro.observe(el);
          el.__mvRo = ro;
        }
      } catch (e) {
      }
      setTimeout(() => {
        try {
          map2 && map2.invalidateSize();
        } catch (e) {
        }
      }, 120);
      setTimeout(() => {
        try {
          if (!el.isConnected || !map2) return;
          if (el.querySelector(".leaflet-tile-loaded")) return;
          mapFail(el, "No map tiles arrived.");
        } catch (e) {
        }
      }, 3500);
    } catch (e) {
      console.warn("movement map failed:", e && e.message || e);
      mapFail(el, e && e.message || "");
    }
  }
  return {
    title: "Movement Log",
    render(h) {
      host = h;
      load2();
    },
    destroy() {
      if (map2) map2.remove();
      map2 = null;
      host = null;
    }
  };
})();
function expensesPage(kind, title, addLabel, cols2, form4, totals) {
  let host = null, rows2 = [], loaded2 = false, err = null, unwatch = null;
  const reload2 = async () => {
    try {
      rows2 = await loadKind(kind);
      err = null;
    } catch (e) {
      err = e;
    }
    loaded2 = true;
    draw3();
  };
  let q2 = "", stF = "", empF = "", fromF = "", toF = "", mgrF = "";
  const isCarKind = kind === "carexpense";
  const coordRe = /^-?\d{1,3}\.\d{3,}\s*,\s*-?\d{1,3}\.\d{3,}$/;
  const carPlace = (r, w) => {
    const nm = S5(r[w + "Name"]);
    if (nm) return nm;
    const v = S5(r[w]);
    return v && !coordRe.test(v) ? v : "";
  };
  const rowEmp = (r) => (asArray(ff.employees)).find((e) => e.id === r.employeeId) || (asArray(ff.employees)).find((e) => nc3(e.code) && nc3(e.code) === nc3(r.code)) || null;
  const matchEmp = (r) => !empF || r.employeeId === empF || (rowEmp(r) || {}).id === empF;
  const matchDates = (r) => {
    const d = S5(r.date);
    if (fromF && d && d < fromF) return false;
    if (toF && d && d > toF) return false;
    return true;
  };
  const matchQ = (r) => !q2 || `${S5(r.employeeName)} ${S5(r.code)} ${S5(r.type)} ${S5(r.description)} ${carPlace(r, "from")} ${carPlace(r, "to")}`.toLowerCase().includes(q2);
  const filtered = () => rows2.filter((r) => matchEmp(r) && matchMgr(r) && matchDates(r) && matchQ(r) && (!stF || lvStKey(r) === stF));
  // 6.192: المدير بيقصّر قائمة المندوبين والصفوف على مناديبه
  const mgrRecOf = (v) => v ? (state.managers || []).find((m) => managerValue(m) === v) || null : null;
  const empsInMgr = () => {
    const all = (asArray(ff.employees)).slice();
    if (!mgrF) return all;
    const m = mgrRecOf(mgrF);
    return all.filter((e) => m ? repManagerMatch(e, m) : String(e.manager || "").trim() === String(mgrF).trim());
  };
  const mgrItems = () => (state.managers || []).map((m) => ({ v: managerValue(m), label: m.name || "", code: m.code || "" }));
  const matchMgr = (r) => {
    if (!mgrF) return true;
    const m = mgrRecOf(mgrF);
    if (!m) return true;
    const e = rowEmp(r);
    return !!(e && repManagerMatch(e, m));
  };
  const empItems = () => [{ v: "", label: "All employees" }].concat(empsInMgr().sort((a, b) => S5(a.name).localeCompare(S5(b.name))).map((e) => ({ v: e.id, label: e.name || "", code: nc3(e.code) || "" })));
  const stItems = () => [{ v: "", label: "All statuses" }, { v: "pending", label: "Pending" }, { v: "approved", label: "Approved" }, { v: "rejected", label: "Rejected" }];
  function openRow(r) {
    const emp = rowEmp(r) || {};
    const nm = r.employeeName || emp.name || "\u2014";
    const ini = nm.split(/\s+/).filter(Boolean).slice(0, 2).map((x3) => x3[0]).join("").toUpperCase();
    const sub = [nc3(r.code || emp.code), "Rep", emp.team || "", emp.manager ? `Manager: ${emp.manager}` : ""].filter(Boolean).join(" · ");
    const atts = Array.isArray(r.attachments) && r.attachments.length ? `<i class="bi bi-paperclip"></i> ${r.attachments.length} file${r.attachments.length === 1 ? "" : "s"}` : "";
    const rowsHtml = isCarKind
      ? [["Date", esc(fmtDay2(r.date))], ["From", esc(carPlace(r, "from") || "\u2014")], ["To", esc(carPlace(r, "to") || "\u2014")], ["Distance", r.km ? `${num4(r.km).toLocaleString("en-US")} km` : "\u2014"], ["Cost", `${lvNum(r.amount)} EGP`], ["Description", esc(r.description || "")], ["Attachment", atts]]
      : [["Date", esc(fmtDay2(r.date))], ["Type", esc(r.type || "")], ["Cost", `${lvNum(r.amount)} EGP`], ["Description", esc(r.description || "")], ["Attachment", atts]];
    lvDrawerOpen(
      lvDrawerHead(ini, nm, sub, isCarKind ? "Car expense" : (S5(r.type || "").trim() || "Expense"), lvPill(r)) +
      lvRows(rowsHtml) +
      `<div class="lvtrial">${lvTrailFor(r)}</div>`
    );
  }
  function draw3() {
    if (!host || !host.isConnected) return;
    host.innerHTML = `
      ${err ? `<div class="alert alert-warning py-2 small">The records did not load (${esc(errText(err))}). Use the reload icon, and check that firestore.rules from this build is published.</div>` : ""}
      ${lvHeader(title, isCarKind ? "Employee / code / place" : "Employee / code / type", `<button class="btn btn-gold btn-sm text-nowrap" id="lv-add"><i class="bi bi-plus-lg ms-1"></i> ${esc(addLabel)}</button>`)}
      <div id="lv-pills"></div>
      <div class="lvcard">
        <div class="lvfilters">
          ${lvCombo("lv-mgr", "Manager", 180)}
          ${lvCombo("lv-emp", "Employee", 230)}
          <div><span class="lvhint">From date</span><input type="date" id="lv-from" style="width:138px"></div>
          <div><span class="lvhint">To date</span><input type="date" id="lv-to" style="width:138px"></div>
          ${isCarKind ? "" : lvCombo("lv-type", "Type", 180)}
          ${lvCombo("lv-st", "Status", 160)}
        </div>
        <div id="lv-body"></div>
      </div>`;
    lvWireIcons(host, () => reload2());
    lvWireCombo(host, "lv-mgr", mgrItems(), (v) => {
      mgrF = v;
      if (empF && !empItems().some((i) => i.v === empF)) empF = "";
      draw3();
    }, mgrF);
    lvWireCombo(host, "lv-emp", empItems(), (v) => {
      empF = v;
      paint2();
    }, empF);
    if (!isCarKind) {
      const types = [...new Set(rows2.map((r) => S5(r.type)).filter(Boolean))].sort();
      lvWireCombo(host, "lv-type", [{ v: "", label: "All types" }].concat(types.map((t3) => ({ v: t3, label: t3 }))), (v) => {
        typeF = v;
        paint2();
      });
    }
    lvWireCombo(host, "lv-st", stItems(), (v) => {
      stF = v;
      paint2();
    });
    const s2 = $("[data-lvsearch]", host);
    if (s2) s2.oninput = () => {
      q2 = s2.value.trim().toLowerCase();
      paint2();
    };
    const f1 = $("#lv-from", host), f2 = $("#lv-to", host);
    if (f1) f1.onchange = () => {
      fromF = f1.value;
      paint2();
    };
    if (f2) f2.onchange = () => {
      toF = f2.value;
      paint2();
    };
    const add = $("#lv-add", host);
    if (add) add.onclick = () => form4(() => reload2(), null);
    paint2();
  }
  let typeF = "";
  function paint2() {
    if (!host || !host.isConnected) return;
    const pills = $("#lv-pills", host), body = $("#lv-body", host);
    if (!pills || !body) return;
    if (!loaded2) {
      body.innerHTML = skeleton(2);
      return;
    }
    const list3 = filtered();
    const pend = list3.filter((r) => LV_STATUS(r).t === "Pending").length;
    const app2 = list3.filter((r) => LV_STATUS(r).t === "Approved").length;
    const rej = list3.filter((r) => LV_STATUS(r).t === "Rejected").length;
    const total = list3.filter((r) => lvStKey(r) === "approved").reduce((n, r) => n + num4(r.amount), 0);
    pills.innerHTML = lvPills([
      { n: pend, l: "Pending approval", i: "bi-hourglass-split", k: "gd" },
      { n: app2, l: "Approved", i: "bi-check2-circle", k: "ok" },
      { n: rej, l: "Rejected", i: "bi-x-circle", k: "bad" },
      { n: num4(total).toLocaleString("en-US"), l: totals || "Approved total (EGP)", i: "bi-cash-coin" }
    ]);
    if (!list3.length) {
      body.innerHTML = lvEmptyFiltered(rows2, "records");
      const rb = $("[data-lvreset]", body);
      if (rb) rb.onclick = () => {
        q2 = "";
        stF = "";
        empF = "";
        typeF = "";
        fromF = "";
        toF = "";
        draw3();
      };
      return;
    }
    const acts = (r) => {
      const key = esc(r.rowKey || r.id);
      const pending2 = !r.status || S5(r.status) === "pending";
      return `<div class="lvact">${pending2 ? `<button type="button" class="ok" data-ok="${key}" title="Approve" aria-label="Approve"><i class="bi bi-check2"></i></button><button type="button" class="del" data-no="${key}" title="Reject" aria-label="Reject"><i class="bi bi-x"></i></button>` : ""}${state.me?.role !== "supervisor" ? `<button type="button" class="del" data-del="${key}" title="Delete" aria-label="Delete"><i class="bi bi-trash"></i></button>` : ""}</div>`;
    };
    const cols = [
      { t: "Employee", cell: (r) => `<span class="nm2">${esc(r.employeeName || "\u2014")}</span>` },
      { t: "Code", cell: (r) => esc(r.code || "") },
      { t: "Date", cls: "g", cell: (r) => esc(fmtDay2(r.date)) }
    ];
    if (isCarKind) {
      cols.push({ t: "From", cls: "g", cell: (r) => esc(carPlace(r, "from") || "\u2014") });
      cols.push({ t: "To", cls: "g", cell: (r) => esc(carPlace(r, "to") || "\u2014") });
      cols.push({ t: "Distance", cls: "g", cell: (r) => `<span class="num">${num4(r.km).toLocaleString("en-US")}</span> <span class="lvhint">km</span>` });
    } else {
      cols.push({ t: "Type", cls: "g", cell: (r) => `<span class="lvtag">${esc(r.type || "\u2014")}</span>` });
    }
    cols.push({ t: "Cost", cls: "g", cell: (r) => `<span class="num">${lvNum(r.amount)}</span>` });
    cols.push({ t: "Status", cls: "g", cell: (r) => lvPill(r) });
    cols.push({ t: "Action", cls: "g", cell: (r) => acts(r) });
    list3.forEach((r) => {
      r.__key = r.rowKey || r.id;
    });
    body.innerHTML = lvTable(cols, list3);
    wireReport(host, "lv", {
      title,
      name: title,
      filename: `${kind}-${(/* @__PURE__ */ new Date()).toISOString().slice(0, 10)}.xlsx`,
      getPart: () => partFromTable(host, title),
      meta: () => [`${list3.length} records`]
    });
    const stop = (ev) => ev.stopPropagation();
    $$("[data-ok],[data-no]", body).forEach((b) => {
      b.onclick = async (ev) => {
        stop(ev);
        const r = rows2.find((x3) => (x3.rowKey || x3.id) === (b.dataset.ok || b.dataset.no));
        if (!r || b.disabled) return;
        b.disabled = true;
        try {
          if (await decide2(r, b.dataset.ok ? "approved" : "rejected")) reload2();
        } catch (e) {
          toast2(e.message || String(e), "err");
        } finally {
          b.disabled = false;
        }
      };
    });
    $$("[data-del]", body).forEach((b) => {
      b.onclick = async (ev) => {
        stop(ev);
        const r = rows2.find((x3) => (x3.rowKey || x3.id) === b.dataset.del);
        if (!r) return;
        if (!await confirmBox(`Delete this ${isCarKind ? "car expense" : "expense"} for ${esc(r.employeeName)}? This cannot be undone.`, "Delete", true)) return;
        try {
          await wqDel2((0, shared_fb_exports.doc)(db, r.source || COL4, r.id));
          toast2("Deleted", "ok");
          reload2();
        } catch (e) {
          toast2(e.message || String(e), "err");
        }
      };
    });
    $$("[data-lvrow]", body).forEach((tr) => {
      tr.onclick = () => {
        const r = list3.find((x3) => (x3.rowKey || x3.id) === tr.dataset.lvrow);
        if (r) openRow(r);
      };
    });
  }
  onFF(() => {
    if (host?.isConnected && !host.contains(document.activeElement)) draw3();
  });
  return { title, render(h) {
    host = h;
    if (!unwatch) unwatch = watchRequests(() => {
      if (host && host.isConnected) reload2();
    }, state.me?.role === "supervisor" ? state.uid : "");
    if (!$("h6", host)) {
      draw3();
      reload2();
    }
  }, destroy() {
    host = null;
    if (unwatch) {
      unwatch();
      unwatch = null;
    }
  } };
}
var decisionCol = {
  t: "",
  cls: "text-end",
  render: (r) => {
    const act = !r.status || r.status === "pending" ? `<button class="btn btn-gold btn-sm" data-ok="${esc(r.rowKey || r.id)}"><i class="bi bi-check2"></i> Approve</button><button class="btn btn-soft btn-sm rq-rej" data-no="${esc(r.rowKey || r.id)}"><i class="bi bi-x"></i> Reject</button>` : statusBadge(r);
    return `<div class="rq-act">${attsBtn(r)}${act}</div>`;
  }
};
var toolsCol = {
  t: "",
  cls: "text-end",
  render: (r) => `<div class="rq-act">${isAdmin2() && r.source === COL4 ? `<button class="btn btn-soft btn-sm" data-edit="${esc(r.rowKey || r.id)}" title="Edit"><i class="bi bi-pencil"></i></button>` : ""}${isAdmin2() ? `<button class="btn btn-soft btn-sm rq-rej" data-del="${esc(r.rowKey || r.id)}" title="Delete"><i class="bi bi-trash"></i></button>` : ""}</div>`
};
function expenseForm(kind, onDone, row2) {
  const isCar = kind === "carexpense";
  const body = `
    ${empBlock()}
    <div class="form-sec">${isCar ? "Trip" : "Expense"}</div>
    <div class="row g-2">
      <div class="col-6 col-md-3"><label class="form-label small">Date *</label><input class="form-control" type="date" id="x-date" value="${todayKey2()}"></div>
      ${isCar ? `
        <div class="col-6 col-md-3"><label class="form-label small">Distance (km) *</label><input class="form-control" type="number" min="0" step="0.1" id="x-km"></div>
        <div class="col-6 col-md-3"><label class="form-label small">Total cost (EGP) *</label><input class="form-control" type="number" min="0" step="0.01" id="x-amount"></div>
        <div class="col-12 col-md-6"><label class="form-label small">From</label><div class="input-group"><input class="form-control" id="x-from" placeholder="Hurghada office"><button class="btn btn-soft" type="button" id="x-from-pick"><i class="bi bi-geo-alt ms-1"></i> Pick on map</button></div><div class="ff-hint" id="x-from-pt">No point picked yet</div></div>
        <div class="col-12 col-md-6"><label class="form-label small">To</label><div class="input-group"><input class="form-control" id="x-to" placeholder="Safaga clinic"><button class="btn btn-soft" type="button" id="x-to-pick"><i class="bi bi-geo-alt ms-1"></i> Pick on map</button></div><div class="ff-hint" id="x-to-pt">No point picked yet</div></div>` : `
        <div class="col-6 col-md-3"><label class="form-label small">Type *</label><select class="form-select" id="x-type"><option>Meal</option><option>Public transport</option><option>Misc.</option></select></div>
        <div class="col-6 col-md-3"><label class="form-label small">Amount (EGP) *</label><input class="form-control" type="number" min="0" step="0.01" id="x-amount"></div>`}
      <div class="col-12"><label class="form-label small">Description</label><textarea class="form-control" dir="auto" id="x-desc" rows="2" maxlength="600"></textarea></div>
      <div class="col-12">${filesHtml2("Attachment")}</div>
    </div>`;
  modal(`${row2 ? "Edit" : "Add"} ${isCar ? "car expense" : "expense"}`, body, {
    size: "modal-lg",
    footer: `<button class="btn btn-soft px-3" data-bs-dismiss="modal">Cancel</button><button class="btn btn-gold px-3" id="x-save">Submit</button>`,
    onMount: (w, api) => {
      let fromPt = null, toPt = null;
      const showPt = (which) => {
        const pt = which === "from" ? fromPt : toPt;
        const el = $(which === "from" ? "#x-from-pt" : "#x-to-pt", w);
        if (el) el.textContent = pt ? `Point: ${pointText(pt)}` : "No point picked yet";
      };
      if (row2) {
        const set = (sel, v) => {
          const el = $(sel, w);
          if (el && v != null) el.value = v;
        };
        set("#rq-emp", row2.employeeId || "");
        set("#x-date", row2.date || "");
        set("#x-amount", row2.amount != null ? row2.amount : "");
        set("#x-desc", row2.description || "");
        if (isCar) {
          set("#x-km", row2.km != null ? row2.km : "");
          set("#x-from", row2.from || "");
          set("#x-to", row2.to || "");
          const pts = carPoints(row2);
          fromPt = pts.from;
          toPt = pts.to;
          showPt("from");
          showPt("to");
        } else set("#x-type", row2.type || "Meal");
      }
      if (isCar) {
        const pick = (which) => () => {
          const cur2 = which === "from" ? fromPt : toPt;
          openPointPicker(which === "from" ? "Pick the trip start" : "Pick the trip end", cur2, (p) => {
            if (which === "from") fromPt = p;
            else toPt = p;
            showPt(which);
            const textEl = $(which === "from" ? "#x-from" : "#x-to", w);
            if (textEl && !textEl.value.trim()) textEl.value = pointText(p);
          });
        };
        $("#x-from-pick", w).onclick = pick("from");
        $("#x-to-pick", w).onclick = pick("to");
        const readText = (which) => {
          const el = $(which === "from" ? "#x-from" : "#x-to", w);
          const p = pointOf(el ? el.value : "");
          if (!p) return;
          if (which === "from") fromPt = p;
          else toPt = p;
          showPt(which);
        };
        $("#x-from", w).onchange = () => readText("from");
        $("#x-to", w).onchange = () => readText("to");
      }
      $("#x-save", w).onclick = async () => {
        const emp = empOf($("#rq-emp", w).value);
        const date = $("#x-date", w).value;
        const amount = num4($("#x-amount", w).value);
        if (!emp) return toast2("Pick an employee", "err");
        if (!date) return toast2("Pick the date", "err");
        if (!amount) return toast2("Enter the amount", "err");
        const btn = $("#x-save", w);
        btn.disabled = true;
        try {
          const files = await readFiles2($("#rq-files", w));
          const data = {
            kind,
            employeeId: emp.id,
            employeeName: emp.name,
            code: nc3(emp.code),
            team: emp.team || "",
            date,
            type: isCar ? "Car" : $("#x-type", w).value,
            description: ($("#x-desc", w).value || "").trim(),
            amount,
            km: isCar ? num4($("#x-km", w).value) : 0,
            from: isCar ? ($("#x-from", w).value || "").trim() : "",
            to: isCar ? ($("#x-to", w).value || "").trim() : "",
            fromLat: isCar && fromPt ? fromPt.lat : null,
            fromLng: isCar && fromPt ? fromPt.lng : null,
            toLat: isCar && toPt ? toPt.lat : null,
            toLng: isCar && toPt ? toPt.lng : null,
            attachments: files.filter((f4) => f4.data)
          };
          if (row2) await wqUpd((0, shared_fb_exports.doc)(db, row2.source || COL4, row2.id), { ...data, updatedAt: (0, shared_fb_exports.serverTimestamp)() });
          else await saveReq(data);
          api.close();
          toast2(row2 ? "Updated" : "Saved", "ok");
          onDone();
        } catch (e) {
          btn.disabled = false;
          toast2(e.message || String(e), "err");
        }
      };
    }
  });
}
var expensesPageObj = expensesPage("expense", "Expenses", "Add expense", () => [
  { t: "Employee", render: (r) => `<b>${esc(r.employeeName || "\u2014")}</b>`, val: (r) => S6(r.employeeName) },
  { t: "Code", render: (r) => esc(r.code || "\u2014"), val: (r) => S6(r.code) },
  { t: "Date", render: (r) => esc(fmtDay2(r.date)), val: (r) => S6(r.date) },
  { t: "Type", render: (r) => esc(r.type || "\u2014"), val: (r) => S6(r.type) },
  { t: "Amount (EGP)", cls: "text-end", render: (r) => `<b>${esc(money(r.amount))}</b>`, val: (r) => num4(r.amount) },
  decisionCol,
  toolsCol
], (onDone, row2) => expenseForm("expense", onDone, row2), "Approved total (EGP)");
var carExpensesPageObj = expensesPage("carexpense", "Car Expenses", "Add car expense", () => [
  { t: "Employee", render: (r) => `<b>${esc(r.employeeName || "\u2014")}</b>`, val: (r) => S6(r.employeeName) },
  { t: "Code", render: (r) => esc(r.code || "\u2014"), val: (r) => S6(r.code) },
  { t: "Date", render: (r) => esc(fmtDay2(r.date)), val: (r) => S6(r.date) },
  { t: "From", render: (r) => esc(r.from || "\u2014"), val: (r) => S6(r.from) },
  { t: "To", render: (r) => esc(r.to || "\u2014"), val: (r) => S6(r.to) },
  { t: "Distance", cls: "text-end", render: (r) => `${num4(r.km).toLocaleString("en-US")} km`, val: (r) => num4(r.km) },
  { t: "Cost", cls: "text-end", render: (r) => {
    const rv = reqRevenue(r), ro = reqRoi(r);
    return `<b>${esc(money(r.amount))}</b><div class="hint">Rev ${esc(moneyOrDash(rv))} · ROI ${ro === null ? "\u2014" : esc(ro.toFixed(0)) + "%"}</div>`;
  }, val: (r) => num4(r.amount) },
  decisionCol,
  toolsCol
], (onDone, row2) => expenseForm("carexpense", onDone, row2), "Approved total (EGP)");
function marketingPage(kind, title, addLabel, cols2, form4) {
  let host = null, rows2 = [], loaded2 = false, err = null, unwatch = null;
  const reload2 = async () => {
    try {
      rows2 = await loadKind(kind);
      err = null;
    } catch (e) {
      err = e;
    }
    loaded2 = true;
    draw3();
  };
  let q2 = "", stF = "", empF = "", fromF = "", toF = "", mgrF = "";
  const isEvent = kind === "event";
  const rowEmp = (r) => (asArray(ff.employees)).find((e) => e.id === r.employeeId) || (asArray(ff.employees)).find((e) => nc3(e.code) && nc3(e.code) === nc3(r.code)) || null;
  const matchEmp = (r) => !empF || r.employeeId === empF || (rowEmp(r) || {}).id === empF;
  const rowDate = (r) => S5(isEvent ? r.eventDate || r.date : r.date);
  const matchDates = (r) => {
    const d = rowDate(r);
    if (fromF && d && d < fromF) return false;
    if (toF && d && d > toF) return false;
    return true;
  };
  const matchQ = (r) => !q2 || `${S5(r.customerName)} ${S5(r.title)} ${S5(r.employeeName)} ${S5(r.code)} ${S5(r.type)} ${S5(r.venue)} ${S5(r.mobile)}`.toLowerCase().includes(q2);
  const filtered = () => rows2.filter((r) => matchEmp(r) && matchMgr(r) && matchDates(r) && matchQ(r) && (!stF || lvStKey(r) === stF));
  // 6.192: سلسلة الفلترة — المدير بيقصّر قائمة المندوبين، والمندوب بيقصّر الصفوف
  const mgrRecOf = (v) => v ? (state.managers || []).find((m) => managerValue(m) === v) || null : null;
  const empsInMgr = () => {
    const all = (asArray(ff.employees)).slice();
    if (!mgrF) return all;
    const m = mgrRecOf(mgrF);
    return all.filter((e) => m ? repManagerMatch(e, m) : String(e.manager || "").trim() === String(mgrF).trim());
  };
  const mgrItems = () => (state.managers || []).map((m) => ({ v: managerValue(m), label: m.name || "", code: m.code || "" }));
  const matchMgr = (r) => {
    if (!mgrF) return true;
    const m = mgrRecOf(mgrF);
    if (!m) return true;
    const e = rowEmp(r);
    return !!(e && repManagerMatch(e, m));
  };
  const empItems = () => [{ v: "", label: "All employees" }].concat(empsInMgr().sort((a, b) => S5(a.name).localeCompare(S5(b.name))).map((e) => ({ v: e.id, label: e.name || "", code: nc3(e.code) || "" })));
  const stItems = () => [{ v: "", label: "All statuses" }, { v: "pending", label: "Pending" }, { v: "approved", label: "Approved" }, { v: "rejected", label: "Rejected" }];
  const revOf = (r) => recRev(r);
  const roiOf = (r) => recRoi(r);
  function openEvent(r) {
    const emp = rowEmp(r) || {};
    const nm = r.title || "Event";
    const ini = nm.split(/\s+/).filter(Boolean).slice(0, 2).map((x3) => x3[0]).join("").toUpperCase();
    const sub = [S5(r.venue), r.employeeName || emp.name, nc3(r.code || emp.code)].filter(Boolean).join(" · ");
    const atts = Array.isArray(r.attachments) && r.attachments.length ? `<i class="bi bi-paperclip"></i> ${r.attachments.length} file${r.attachments.length === 1 ? "" : "s"}` : "";
    lvDrawerOpen(
      lvDrawerHead(ini, nm, sub, S5(r.title || r.type || "").trim() || "Event", lvPill(r)) +
      lvRows([
        ["Event date", esc(fmtDay2(r.eventDate || r.date))],
        ["Event time", esc(r.timeFrom || r.time || "")],
        ["Employee", esc(r.employeeName || emp.name || "\u2014")],
        ["Team", esc(teamOf(r) || "\u2014")],
        ["Venue", esc(r.venue || "\u2014")],
        ["Invites", r.inviteeCount || (Array.isArray(r.invitees) ? r.invitees.length : 0) ? String(r.inviteeCount || r.invitees.length) : "\u2014"],
        ["Cost / doctor", `${lvNum(r.costPerDoctor)} EGP`],
        ["Total cost", `${lvNum(r.amount)} EGP`],
        ["Description", esc(r.description || "")],
        ["Attachment", atts]
      ]) +
      `<div class="lvtrial">${lvTrailFor(r)}</div>`
    );
  }
  function draw3() {
    if (!host || !host.isConnected) return;
    host.innerHTML = `
      ${err ? `<div class="alert alert-warning py-2 small">The records did not load (${esc(errText(err))}). Use the reload icon, and check that firestore.rules from this build is published.</div>` : ""}
      ${lvHeader(title, isEvent ? "Title / employee / venue" : "Customer / employee", `<button class="btn btn-gold btn-sm text-nowrap" id="lv-add"><i class="bi bi-plus-lg ms-1"></i> ${esc(addLabel)}</button>`)}
      <div id="lv-pills"></div>
      <div class="lvcard">
        <div class="lvfilters">
          ${lvCombo("lv-mgr", "Manager", 180)}
          ${lvCombo("lv-emp", "Employee", 230)}
          <div><span class="lvhint">From date</span><input type="date" id="lv-from" style="width:138px"></div>
          <div><span class="lvhint">To date</span><input type="date" id="lv-to" style="width:138px"></div>
          ${lvCombo("lv-st", "Status", 160)}
        </div>
        <div id="lv-body"></div>
      </div>`;
    lvWireIcons(host, () => reload2());
    lvWireCombo(host, "lv-mgr", mgrItems(), (v) => {
      mgrF = v;
      if (empF && !empItems().some((i) => i.v === empF)) empF = "";
      draw3();
    }, mgrF);
    lvWireCombo(host, "lv-emp", empItems(), (v) => {
      empF = v;
      paint2();
    }, empF);
    lvWireCombo(host, "lv-st", stItems(), (v) => {
      stF = v;
      paint2();
    }, stF);
    const s2 = $("[data-lvsearch]", host);
    if (s2) s2.oninput = () => {
      q2 = s2.value.trim().toLowerCase();
      paint2();
    };
    const f1 = $("#lv-from", host), f2 = $("#lv-to", host);
    if (f1) f1.onchange = () => {
      fromF = f1.value;
      paint2();
    };
    if (f2) f2.onchange = () => {
      toF = f2.value;
      paint2();
    };
    const add = $("#lv-add", host);
    if (add) add.onclick = () => form4(() => reload2(), null);
    paint2();
  }
  function paint2() {
    if (!host || !host.isConnected) return;
    const pills = $("#lv-pills", host), body = $("#lv-body", host);
    if (!pills || !body) return;
    if (!loaded2) {
      body.innerHTML = skeleton(2);
      return;
    }
    const list3 = filtered();
    const pend = list3.filter((r) => LV_STATUS(r).t === "Pending").length;
    const app2 = list3.filter((r) => LV_STATUS(r).t === "Approved").length;
    const rej = list3.filter((r) => LV_STATUS(r).t === "Rejected").length;
    const total = list3.filter((r) => lvStKey(r) === "approved").reduce((n, r) => n + recCostN(r), 0);
    pills.innerHTML = lvPills([
      { n: pend, l: "Pending approval", i: "bi-hourglass-split", k: "gd" },
      { n: app2, l: "Approved", i: "bi-check2-circle", k: "ok" },
      { n: rej, l: "Rejected", i: "bi-x-circle", k: "bad" },
      { n: num4(total).toLocaleString("en-US"), l: "Approved total (EGP)", i: "bi-cash-coin" }
    ]);
    if (!list3.length) {
      body.innerHTML = lvEmptyFiltered(rows2, "records");
      const rb = $("[data-lvreset]", body);
      if (rb) rb.onclick = () => {
        q2 = "";
        stF = "";
        empF = "";
        fromF = "";
        toF = "";
        draw3();
      };
      return;
    }
    const acts = (r) => {
      const key = esc(r.rowKey || r.id);
      const pending2 = !r.status || S5(r.status) === "pending";
      return `<div class="lvact">${pending2 ? `<button type="button" class="ok" data-ok="${key}" title="Approve" aria-label="Approve"><i class="bi bi-check2"></i></button><button type="button" class="del" data-no="${key}" title="Reject" aria-label="Reject"><i class="bi bi-x"></i></button>` : ""}${isAdmin2() ? `<button type="button" class="del" data-del="${key}" title="Delete" aria-label="Delete"><i class="bi bi-trash"></i></button>` : ""}</div>`;
    };
    let cols;
    if (isEvent) {
      cols = [
        { t: "Title", cell: (r) => `<span class="nm2">${esc(r.title || "\u2014")}</span><span class="sub2">${esc(r.venue || "")}</span>` },
        { t: "Type", cell: (r) => `<span class="lvtag">${esc(r.type || "\u2014")}</span>` },
        { t: "Event date", cls: "g", cell: (r) => esc(fmtDay2(r.eventDate || r.date)) },
        { t: "Employee", cls: "g", cell: (r) => esc(r.employeeName || "\u2014") },
        { t: "Team", cls: "g", cell: (r) => esc(teamOf(r) || "\u2014") },
        { t: "Invites", cls: "g", cell: (r) => `<span class="num">${num4(r.inviteeCount || (Array.isArray(r.invitees) ? r.invitees.length : 0))}</span>` },
        { t: "Cost / doctor", cls: "g", cell: (r) => `<span class="num">${lvNum(r.costPerDoctor)}</span>` },
        { t: "Total cost", cls: "g", cell: (r) => `<span class="num">${lvNum(r.amount)}</span>` },
        { t: "Status", cls: "g", cell: (r) => lvPill(r) },
        { t: "Action", cls: "g", cell: (r) => acts(r) }
      ];
    } else {
      cols = [
        { t: "Customer name", cell: (r) => `<span class="nm2">${esc(r.customerName || "\u2014")}</span><span class="sub2">${esc(r.mobile || "")}</span>` },
        { t: "Employee", cell: (r) => esc(r.employeeName || "\u2014") },
        { t: "Date", cls: "g", cell: (r) => `<span class="sub2">Request date <b>${esc(fmtDay2(r.date))}</b></span><span class="sub2">Target date <b>${esc(fmtDay2(r.targetDate) || "\u2014")}</b></span>` },
        { t: "Budget cost", cls: "g", cell: (r) => `<span class="num">${lvNum(recCost(r))}</span>` },
        { t: "Rev", cls: "g", cell: (r) => revOf(r) == null ? `<span class="num zero">\u2014</span>` : `<span class="num">${lvNum(revOf(r))}</span>` },
        { t: "ROI", cls: "g", cell: (r) => roiOf(r) == null ? `<span class="num zero">\u2014</span>` : `<span class="num">${roiOf(r).toFixed(0)}%</span>` },
        { t: "Status", cls: "g", cell: (r) => lvPill(r) },
        { t: "Action", cls: "g", cell: (r) => acts(r) }
      ];
    }
    list3.forEach((r) => {
      r.__key = r.rowKey || r.id;
    });
    body.innerHTML = lvTable(cols, list3);
    wireReport(host, "lv", {
      title,
      name: title,
      filename: `${kind}-${(/* @__PURE__ */ new Date()).toISOString().slice(0, 10)}.xlsx`,
      getPart: () => partFromTable(host, isEvent ? "Events" : "Customer requests"),
      meta: () => [`${list3.length} records`]
    });
    const stop = (ev) => ev.stopPropagation();
    $$("[data-ok],[data-no]", body).forEach((b) => {
      b.onclick = async (ev) => {
        stop(ev);
        const r = rows2.find((x3) => (x3.rowKey || x3.id) === (b.dataset.ok || b.dataset.no));
        if (!r || b.disabled) return;
        b.disabled = true;
        try {
          if (await decide2(r, b.dataset.ok ? "approved" : "rejected")) reload2();
        } catch (e) {
          toast2(e.message || String(e), "err");
        } finally {
          b.disabled = false;
        }
      };
    });
    $$("[data-del]", body).forEach((b) => {
      b.onclick = async (ev) => {
        stop(ev);
        const r = rows2.find((x3) => (x3.rowKey || x3.id) === b.dataset.del);
        if (!r) return;
        if (!await confirmBox("Delete this record? This cannot be undone.", "Delete", true)) return;
        try {
          await wqDel2((0, shared_fb_exports.doc)(db, r.source || COL4, r.id));
          toast2("Deleted", "ok");
          reload2();
        } catch (e) {
          toast2(e.message || String(e), "err");
        }
      };
    });
    $$("[data-lvrow]", body).forEach((tr) => {
      tr.onclick = () => {
        const r = list3.find((x3) => (x3.rowKey || x3.id) === tr.dataset.lvrow);
        if (!r) return;
        if (isEvent) openEvent(r);
        else requestDetails2(r);
      };
    });
  }
  onFF(() => {
    if (host?.isConnected && !host.contains(document.activeElement)) draw3();
  });
  return { title, render(h) {
    host = h;
    if (!unwatch) unwatch = watchRequests(() => {
      if (host && host.isConnected) reload2();
    }, state.me?.role === "supervisor" ? state.uid : "");
    if (!$("h6", host)) {
      draw3();
      reload2();
    }
  }, destroy() {
    host = null;
    if (unwatch) {
      unwatch();
      unwatch = null;
    }
  } };
}
var REQ_TYPES = ["AV action", "Conference", "Participation", "SAM", "Engagement", "ROI activity"];
var EVENT_TYPES = ["RTD", "SAM", "International", "SA"];
function requestForm(onDone, row2) {
  const body = `
    ${empBlock()}
    <div class="form-sec">Customer request</div>
    <div class="row g-2">
      <div class="col-12 col-md-6"><label class="form-label small">Customer name *</label><input class="form-control" id="x-cust" dir="auto"></div>
      <div class="col-6 col-md-3"><label class="form-label small">Mobile</label><input class="form-control" id="x-mobile" inputmode="tel"></div>
      <div class="col-6 col-md-3"><label class="form-label small">Date *</label><input class="form-control" type="date" id="x-date" value="${todayKey2()}"></div>
      <div class="col-6 col-md-4"><label class="form-label small">Type *</label><select class="form-select" id="x-type">${REQ_TYPES.map((t3) => `<option>${esc(t3)}</option>`).join("")}</select></div>
      <div class="col-6 col-md-4"><label class="form-label small">Target date</label><input class="form-control" type="date" id="x-target"></div>
      <div class="col-12 col-md-4"><label class="form-label small">Budgetary cost (EGP)</label><input class="form-control" type="number" min="0" step="0.01" id="x-cost"></div>
      <div class="col-12"><label class="form-label small">Description</label><textarea class="form-control" dir="auto" id="x-desc" rows="2" maxlength="800"></textarea></div>
      <div class="col-12">${filesHtml2()}</div>
    </div>`;
  modal(`${row2 ? "Edit" : "Add"} customer request`, body, {
    size: "modal-lg",
    footer: `<button class="btn btn-soft px-3" data-bs-dismiss="modal">Cancel</button><button class="btn btn-gold px-3" id="x-save">Submit</button>`,
    onMount: (w, api) => {
      if (row2) {
        const set = (sel, v) => {
          const el = $(sel, w);
          if (el && v != null) el.value = v;
        };
        set("#rq-emp", row2.employeeId || "");
        set("#x-cust", row2.customerName || "");
        set("#x-mobile", row2.mobile || "");
        set("#x-date", row2.date || "");
        set("#x-type", row2.type || REQ_TYPES[0]);
        set("#x-target", row2.targetDate || "");
        set("#x-cost", row2.amount != null ? row2.amount : "");
        set("#x-desc", row2.description || "");
      }
      $("#x-save", w).onclick = async () => {
        const emp = empOf($("#rq-emp", w).value);
        const cust = ($("#x-cust", w).value || "").trim();
        if (!emp) return toast2("Pick an employee", "err");
        if (!cust) return toast2("Customer name is required", "err");
        const btn = $("#x-save", w);
        btn.disabled = true;
        try {
          const files = await readFiles2($("#rq-files", w));
          const data = {
            kind: "crequest",
            employeeId: emp.id,
            employeeName: emp.name,
            code: nc3(emp.code),
            team: emp.team || "",
            customerName: cust,
            mobile: ($("#x-mobile", w).value || "").trim(),
            date: $("#x-date", w).value,
            type: $("#x-type", w).value,
            targetDate: $("#x-target", w).value || "",
            amount: num4($("#x-cost", w).value),
            description: ($("#x-desc", w).value || "").trim(),
            attachments: files.filter((f4) => f4.data)
          };
          if (row2) await wqUpd((0, shared_fb_exports.doc)(db, row2.source || COL4, row2.id), { ...data, updatedAt: (0, shared_fb_exports.serverTimestamp)() });
          else await saveReq(data);
          api.close();
          toast2(row2 ? "Updated" : "Saved", "ok");
          onDone();
        } catch (e) {
          btn.disabled = false;
          toast2(e.message || String(e), "err");
        }
      };
    }
  });
}
function eventForm(onDone, row2) {
  const body = `
    ${empBlock()}
    <div class="form-sec">Event</div>
    <div class="row g-2">
      <div class="col-12 col-md-6"><label class="form-label small">Title *</label><input class="form-control" id="x-title"></div>
      <div class="col-6 col-md-3"><label class="form-label small">Event date *</label><input class="form-control" type="date" id="x-date" value="${todayKey2()}"></div>
      <div class="col-6 col-md-3"><label class="form-label small">Type *</label><select class="form-select" id="x-type">${EVENT_TYPES.map((t3) => `<option>${esc(t3)}</option>`).join("")}</select></div>
      <div class="col-6 col-md-3"><label class="form-label small">Target date</label><input class="form-control" type="date" id="x-target"></div>
      <div class="col-6 col-md-2"><label class="form-label small">From</label><input class="form-control" type="time" id="x-from"></div>
      <div class="col-6 col-md-2"><label class="form-label small">To</label><input class="form-control" type="time" id="x-to"></div>
      <div class="col-12 col-md-5"><label class="form-label small">Venue</label><input class="form-control" id="x-venue" placeholder="Hurghada \u2014 Sernova hall"></div>
      <div class="col-6 col-md-4"><label class="form-label small">Cost per doctor (EGP)</label><input class="form-control" type="number" min="0" step="0.01" id="x-cpd"></div>
      <div class="col-6 col-md-4"><label class="form-label small">Total cost (EGP)</label><input class="form-control" type="number" min="0" step="0.01" id="x-total" readonly></div>
      <div class="col-12 col-md-4"><label class="form-label small"># invitees</label><input class="form-control" id="x-count" readonly value="0"></div>
      <div class="col-12">${doctorPickerHtml("x-inv")}</div>
      <div class="col-12"><label class="form-label small">Description</label><textarea class="form-control" dir="auto" id="x-desc" rows="2" maxlength="800"></textarea></div>
      <div class="col-12">${filesHtml2()}</div>
    </div>`;
  modal(`${row2 ? "Edit" : "Add"} event`, body, {
    size: "modal-lg",
    footer: `<button class="btn btn-soft px-3" data-bs-dismiss="modal">Cancel</button><button class="btn btn-gold px-3" id="x-save">Submit</button>`,
    onMount: (w, api) => {
      if (row2) {
        const set = (sel, v) => {
          const el = $(sel, w);
          if (el && v != null) el.value = v;
        };
        set("#rq-emp", row2.employeeId || "");
        set("#x-title", row2.title || "");
        set("#x-date", row2.date || "");
        set("#x-type", row2.type || EVENT_TYPES[0]);
        set("#x-target", row2.targetDate || "");
        set("#x-from", row2.timeFrom || "");
        set("#x-to", row2.timeTo || "");
        set("#x-venue", row2.venue || "");
        set("#x-cpd", row2.costPerDoctor != null ? row2.costPerDoctor : "");
        set("#x-desc", row2.description || "");
      }
      const calc = (rows2) => {
        $("#x-count", w).value = rows2.length;
        $("#x-total", w).value = (rows2.length * num4($("#x-cpd", w).value)).toFixed(2);
      };
      const picker2 = mountDoctorPicker($("[data-doctor-picker]", w), collValues(state.doctors).filter((d) => areaAllowed(d.area)), {
        initialNames: Array.isArray(row2?.invitees) ? row2.invitees : [],
        onChange: calc
      });
      const inv = () => picker2.values().map((d) => d.name);
      $("#x-cpd", w).oninput = () => calc(picker2.values());
      $("#x-save", w).onclick = async () => {
        const emp = empOf($("#rq-emp", w).value);
        const title = ($("#x-title", w).value || "").trim();
        if (!emp) return toast2("Pick an employee", "err");
        if (!title) return toast2("Title is required", "err");
        const per = $("#x-cpd", w);
        if (!per.checkValidity() || inv().length > 150 || num4($("#x-total", w).value) > 99999999) return toast2("Check the invitee count and event costs.", "err");
        const btn = $("#x-save", w);
        btn.disabled = true;
        try {
          const files = await readFiles2($("#rq-files", w));
          const data = {
            kind: "event",
            employeeId: emp.id,
            employeeName: emp.name,
            code: nc3(emp.code),
            team: emp.team || "",
            title,
            date: $("#x-date", w).value,
            type: $("#x-type", w).value,
            targetDate: $("#x-target", w).value || "",
            timeFrom: $("#x-from", w).value || "",
            timeTo: $("#x-to", w).value || "",
            venue: ($("#x-venue", w).value || "").trim(),
            invitees: inv(),
            inviteeCount: inv().length,
            costPerDoctor: num4($("#x-cpd", w).value),
            amount: num4($("#x-total", w).value),
            description: ($("#x-desc", w).value || "").trim(),
            attachments: files.filter((f4) => f4.data)
          };
          if (row2) await wqUpd((0, shared_fb_exports.doc)(db, row2.source || COL4, row2.id), { ...data, updatedAt: (0, shared_fb_exports.serverTimestamp)() });
          else await saveReq(data);
          api.close();
          toast2(row2 ? "Updated" : "Saved", "ok");
          onDone();
        } catch (e) {
          btn.disabled = false;
          toast2(e.message || String(e), "err");
        }
      };
    }
  });
}
// 6.118: revenue and ROI for a customer request, and the doctor impact view
function reqRevenue(r) {
  return recRev(r);
}
function reqRoi(r) {
  return recRoi(r);
}
var moneyOrDash = (v) => v === null || v === void 0 || !Number.isFinite(Number(v)) ? "\u2014" : money(Number(v));
function reqWanted(r) {
  const items = Array.isArray(r.products) ? r.products : [];
  const parts = items.filter((it) => it && it.name && Number(it.qty) > 0).map((it) => `${it.name} \xD7 ${Number(it.qty)}`);
  if (parts.length) return parts.join("\u060C ");
  return S6(r.description || r.type || "");
}
function doctorVisits(name) {
  const key = S6(name).toLowerCase();
  const rows = (state.visits || []).filter((v) => S6(v.doctorName).toLowerCase() === key);
  const approved = rows.filter((v) => S6(v.status) === "approved" || S6(v.approval) === "approved");
  const reps = new Map();
  rows.forEach((v) => {
    const n = S6(v.repName) || "\u2014";
    reps.set(n, (reps.get(n) || 0) + 1);
  });
  const repList = [...reps.entries()].sort((a, b) => b[1] - a[1]).map(([n, c]) => ({ name: n, count: c }));
  const last = rows.map((v) => S6(v.deviceTime || v.planDate || "")).filter(Boolean).sort().pop() || "";
  return { total: rows.length, approved: approved.length, reps: repList, last };
}
function doctorImpactBody(name, rows) {
  const key = S6(name).toLowerCase();
  const mine = (rows || []).filter((r) => S6(r.customerName).toLowerCase() === key);
  const rev = mine.reduce((t2, r) => t2 + (reqRevenue(r) || 0), 0);
  const cost = mine.reduce((t2, r) => t2 + (Number(r.amount) || 0), 0);
  const anyRev = mine.some((r) => reqRevenue(r) !== null);
  const roi = rev > 0 ? cost / rev * 100 : null;
  const v = doctorVisits(name);
  const tile = (label, value) => `<div class="drf-tile"><span>${label}</span><b>${value}</b></div>`;
  const reps = v.reps.length ? v.reps.map((r) => `<span class="drf-chip">${esc(r.name)} <b>${r.count}</b></span>`).join("") : `<span class="drf-chip">No visits recorded</span>`;
  const evs = mine.length ? mine.slice().sort((a, b) => S6(b.date).localeCompare(S6(a.date))).map((r) => `
      <div class="drf-ev">
        <div class="d"><span>${esc(fmtDay2(r.date) || "\u2014")}</span><span>${esc(money(r.amount))}</span></div>
        <div class="w">${esc(reqWanted(r) || "\u2014")}<small>${esc(r.employeeName || "\u2014")}${r.status ? ` · ${esc(String(r.status))}` : ""}</small></div>
        <div class="m"><span>Revenue ${esc(moneyOrDash(reqRevenue(r)))}</span><span>ROI ${reqRoi(r) === null ? "\u2014" : esc(reqRoi(r).toFixed(0)) + "%"}</span></div>
      </div>`).join("") : `<div class="drf-ev"><div class="w">No requests recorded for this doctor yet.</div></div>`;
  return `
    <div class="drf-hero">
      <div class="av">${esc(reqInitials(name))}</div>
      <div><h2>${esc(name || "Doctor")}</h2><p>${v.total} visits · visited by ${v.reps.length} reps · ${mine.length} requests</p></div>
    </div>
    <div class="drf-grid">
      ${tile("Visits", v.total)}
      ${tile("Approved", v.approved)}
      ${tile("Revenue", esc(moneyOrDash(anyRev ? rev : null)))}
      ${tile("ROI", roi === null ? "\u2014" : esc(roi.toFixed(0)) + "%")}
    </div>
    <div class="drf-h">Visited by</div>
    <div class="drf-chips">${reps}</div>
    <div class="drf-h">Requests: ${mine.length}</div>
    <div class="drf-tl">${evs}</div>`;
}
var doctorImpactPage = {
  title: "Doctor",
  render(host, id) {
    const name = (() => {
      try {
        return decodeURIComponent(String(id || "")).replace(/\+/g, " ");
      } catch (e) {
        return String(id || "");
      }
    })();
    const back = `<a href="#/b-requests" class="back-link"><i class="bi bi-arrow-left"></i> Customer Requests</a>`;
    host.innerHTML = `${back}<div class="card-x"><div class="text-secondary small">Loading the doctor file...</div></div>`;
    const paint3 = (rows) => {
      host.innerHTML = `${back}<div class="card-x" style="padding:14px">${doctorImpactBody(name, rows)}</div>`;
      try {
        window.scrollTo(0, 0);
        document.documentElement.scrollTop = 0;
        document.body.scrollTop = 0;
      } catch (e) {
      }
    };
    try {
      window.scrollTo(0, 0);
    } catch (e) {
    }
    loadKind("crequest").then(paint3).catch(() => paint3([]));
  }
};
// 6.120: Customer Requests as month-grouped cards (picked direction B)
function reqMonthLabel(dateStr) {
  const d = String(dateStr || "");
  const m = /^(\d{4})-(\d{2})/.exec(d);
  if (!m) return "No date";
  const names = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
  const i = Number(m[2]) - 1;
  return (names[i] || m[2]) + " " + m[1];
}
function reqInitials(name) {
  const t2 = S6(name).replace(/^(\u062F\.|\u0645\u0631\u0643\u0632|\u0635\u064A\u062F\u0644\u064A\u0629|\u0645\u0633\u062A\u0634\u0641\u0649)\s*/, "").trim();
  return t2.slice(0, 2) || "\u2014";
}
var reqListUI = { closed: {}, more: {}, repaint: null };
var REQ_PAGE_SIZE = 12;
function reqRowsHtml(rows) {
  if (!rows.length) return `<div class="req-empty">No requests yet.</div>`;
  const groups = new Map();
  rows.forEach((r) => {
    const k = reqMonthLabel(r.date);
    if (!groups.has(k)) groups.set(k, []);
    groups.get(k).push(r);
  });
  const totalCost = rows.reduce((t2, r) => t2 + (Number(r.amount) || 0), 0);
  const totalRev = rows.reduce((t2, r) => t2 + (reqRevenue(r) || 0), 0);
  const anyRev = rows.some((r) => reqRevenue(r) !== null);
  const summary = `<div class="req-sum"><span><b>${rows.length}</b> requests</span><span>Cost <b>${esc(money(totalCost))}</b></span><span>Revenue <b>${esc(moneyOrDash(anyRev ? totalRev : null))}</b></span></div>`;
  const body = [...groups.entries()].map(([month, list]) => {
    const closed = !!reqListUI.closed[month];
    const shown = reqListUI.more[month] || REQ_PAGE_SIZE;
    const slice = list.slice(0, shown);
    const rest = list.length - slice.length;
    const rowsHtml = slice.map((r) => {
      const p = reqRoi(r);
      const key = esc(r.rowKey || r.id || "");
      return `<div class="req-row${p === null ? " na" : ""}" data-req-card="${key}">
        <div class="req-who" data-doc="${esc(r.customerName || "")}" title="Open the doctor file"><b>${esc(r.customerName || "\u2014")}</b><small>${esc(r.employeeName || "\u2014")}${r.code ? " · " + esc(r.code) : ""}</small></div>
        <div class="req-date">${esc(fmtDay2(r.date) || "\u2014")}</div>
        <div class="req-nums">
          <div class="req-num"><i>Cost</i><b>${esc(money(r.amount))}</b></div>
          <div class="req-num rev"><i>Revenue</i><b>${esc(moneyOrDash(reqRevenue(r)))}</b></div>
          <div class="req-num roi"><i>ROI</i><b>${p === null ? "\u2014" : esc(p.toFixed(0)) + "%"}</b></div>
        </div>
      </div>`;
    }).join("");
    return `<div class="req-m" data-req-month="${esc(month)}" role="button" tabindex="0" title="${closed ? "Show" : "Hide"} ${esc(month)}">
        <span class="req-caret">${closed ? "\u25B8" : "\u25BE"}</span>${esc(month)}<span class="req-count">${list.length}</span>
      </div>
      ${closed ? "" : rowsHtml + (rest > 0 ? `<button type="button" class="req-more" data-req-more="${esc(month)}">Show ${rest} more</button>` : "")}`;
  }).join("");
  return summary + body;
}
var requestsPageObj = marketingPage("crequest", "Customer Requests", "Add request", () => [
  { t: "Customer", render: (r) => `<b><span data-doc="${esc(r.customerName || "")}" title="Doctor impact and earlier requests" style="cursor:pointer;text-decoration:underline dotted;text-underline-offset:3px">${esc(r.customerName || "\u2014")}</span></b>${r.mobile ? `<div class="hint">${esc(r.mobile)}</div>` : ""}`, val: (r) => S6(r.customerName) },
  { t: "Employee", render: (r) => esc(r.employeeName || "\u2014"), val: (r) => S6(r.employeeName) },
  { t: "Date", render: (r) => esc(fmtDay2(r.date)), val: (r) => S6(r.date) },
  { t: "Target date", render: (r) => esc(fmtDay2(r.targetDate)), val: (r) => S6(r.targetDate) },
  { t: "Cost", cls: "text-end", render: (r) => `<b>${esc(money(r.amount))}</b>`, val: (r) => num4(r.amount) },
  decisionCol,
  { t: "", cls: "text-end", render: (r) => `<div class="rq-act">${isAdmin2() && r.source === COL4 ? `<button class="btn btn-soft btn-sm" data-edit="${esc(r.rowKey || r.id)}" title="Edit"><i class="bi bi-pencil"></i></button>` : ""}${isAdmin2() ? `<button class="btn btn-soft btn-sm rq-rej" data-del="${esc(r.rowKey || r.id)}" title="Delete"><i class="bi bi-trash"></i></button>` : ""}</div>` }
], (onDone, row2) => requestForm(onDone, row2));
var teamOf = (r) => r.team || ff.employees.find((e) => nc3(e.code) === nc3(r.code))?.team || "";
var eventsPageObj = marketingPage("event", "Events", "Add event", () => [
  { t: "Title", render: (r) => `<b>${esc(r.title || "\u2014")}</b>${r.venue ? `<div class="hint">${esc(r.venue)}</div>` : ""}`, val: (r) => S6(r.title) },
  { t: "Type", render: (r) => `<span class="badge-soft b-secondary">${esc(r.type || "\u2014")}</span>`, val: (r) => S6(r.type) },
  { t: "Event date", render: (r) => esc(fmtDay2(r.eventDate || r.date)), val: (r) => S6(r.eventDate || r.date) },
  { t: "Employee", render: (r) => esc(r.employeeName || "\u2014"), val: (r) => S6(r.employeeName) },
  { t: "Team", render: (r) => esc(teamOf(r) || "\u2014"), val: (r) => S6(teamOf(r)) },
  { t: "Invitees", cls: "text-end", render: (r) => `<b>${num4(r.inviteeCount)}</b>`, val: (r) => num4(r.inviteeCount) },
  { t: "Cost/Doctor", cls: "text-end", render: (r) => esc(money(r.costPerDoctor)), val: (r) => num4(r.costPerDoctor) },
  { t: "Total cost", cls: "text-end", render: (r) => `<b>${esc(money(r.amount))}</b>`, val: (r) => num4(r.amount) },
  decisionCol,
  { t: "", cls: "text-end", render: (r) => `<div class="rq-act">${isAdmin2() && r.source === COL4 ? `<button class="btn btn-soft btn-sm" data-edit="${esc(r.rowKey || r.id)}" title="Edit"><i class="bi bi-pencil"></i></button>` : ""}${isAdmin2() ? `<button class="btn btn-soft btn-sm rq-rej" data-del="${esc(r.rowKey || r.id)}" title="Delete"><i class="bi bi-trash"></i></button>` : ""}</div>` }
], (onDone, row2) => eventForm(onDone, row2));
onFF(() => {
});

// dash-page-rep.js
var tab = "visits";
var lastId = "";
var statusBadge2 = (r) => r.status === "active" ? '<span class="badge-soft b-success">Active</span>' : '<span class="badge-soft b-danger">Suspended</span>';
var dash_page_rep_default = {
  title: "Rep profile",
  render(host, id) {
    if (id !== lastId) {
      tab = "visits";
      lastId = id;
    }
    if (!isReady("reps", "plans", "visits")) {
      host.innerHTML = skeleton(4);
      return;
    }
    const r = state.reps.get(id);
    if (!r) {
      host.innerHTML = `<a href="#/reps" class="back-link"><i class="bi bi-arrow-right"></i> Reps</a><div class="card-x"><div class="empty"><i class="bi bi-person-x"></i>This rep was not found. They may have been deleted.</div></div>`;
      return;
    }
    const t3 = today(), cur2 = weekStartOf(t3), nxt = addDays(cur2, 7), mo = t3.slice(0, 8) + "01";
    const s = summarize(state.plans, state.visits, mo, t3, t3, { rep: id }), sLate = summarize(state.plans, state.visits, addDays(t3, -35), t3, t3, { rep: id });
    const dailyTarget = Number((state.branding?.roleSettings?.rep || {}).visitsTarget || 0);
    const todayVisits = state.visits.filter((v) => v.repId === id && v.dayKey === t3).length;
    const rate = dailyTarget > 0 ? Math.min(100, Math.round(todayVisits * 100 / dailyTarget)) : s.rate;
    const rateNote = dailyTarget > 0 ? `${todayVisits} of ${dailyTarget} visits today` : `${s.executed} of ${s.due}`;
    const vs = state.visits.filter((v) => v.repId === id);
    const myDocs = collValues(state.doctors).filter((d) => d.repId === id);
    const planHtml = (ws3, label) => {
      const p = state.plans.get(`${id}_${ws3}`);
      const st4 = !p ? "" : p.status === "approved" ? '<span class="badge-soft b-success">Approved</span>' : p.status === "submitted" ? '<span class="badge-soft b-gold">Pending approval</span>' : '<span class="badge-soft b-secondary">Draft</span>';
      const days = p ? DAYS.map((d) => (p.days?.[d.key] || []).length ? `<div class="plan-day"><b>${d.name}</b><span>${p.days[d.key].map((x3) => esc(x3.doctorName)).join(", ")}</span></div>` : "").join("") : "";
      return `<div class="card-x"><div class="d-flex justify-content-between align-items-center mb-2"><h6 class="mb-0">${label}</h6>${st4}</div>${p ? days || '<div class="text-secondary small">The plan is empty</div>' : '<div class="text-secondary small">No plan</div>'}</div>`;
    };
    host.innerHTML = `<a href="#/reps" class="back-link"><i class="bi bi-arrow-right"></i> All reps</a>
      <div class="rep-hero"><div class="rh-av">${repAvatar(r, 84)}</div>
        <div class="rh-info"><div class="rh-name">${esc(r.name)} ${statusBadge2(r)}</div>
          <div class="rh-meta"><span><i class="bi bi-hash"></i>Code ${esc(r.code)}</span><span><i class="bi bi-telephone"></i>${esc(r.phone || "No phone")}</span><span><i class="bi bi-geo-alt"></i>${esc(r.area || "\u2014")}</span></div>
          <div class="rh-act no-print"><button class="btn btn-gold btn-sm" id="d-edit"><i class="bi bi-pencil ms-1"></i> Edit details</button><button class="btn btn-light btn-sm" id="d-note"><i class="bi bi-bell ms-1"></i> Send note</button></div></div>
        <div class="rh-rate"><b>${rate}%</b><span>Today's achievement</span><small>${rateNote}</small></div></div>
      <div class="row g-3 mb-3">
        <div class="col-6 col-lg-3"><div class="kpi"><div><b>${s.visits.length}</b><span>Visits this month</span></div></div></div>
        <div class="col-6 col-lg-3"><div class="kpi ok"><div><b>${s.executed}</b><span>Plans done</span></div></div></div>
        <div class="col-6 col-lg-3"><div class="kpi bad"><div><b>${sLate.overdue.length}</b><span>Missed visits (5 weeks)</span></div></div></div>
        <div class="col-6 col-lg-3"><div class="kpi gd"><div><b>${myDocs.length}</b><span>Their registered doctors</span></div></div></div></div>
      ${sLate.overdue.length ? `<div class="alert alert-danger py-2 px-3 mb-3 small"><i class="bi bi-exclamation-octagon ms-1"></i><b>Missed visits not done (${sLate.overdue.length}):</b> ${sLate.overdue.slice(0, 10).map((o) => esc(o.doctorName) + " (" + esc(fmtShortDate(o.dayKey)) + ")").join(", ")}${sLate.overdue.length > 10 ? " \u2026" : ""}</div>` : ""}
      <div class="tabs-x no-print"><button data-t="visits" class="${tab === "visits" ? "on" : ""}">Visits log <span>${vs.length}</span></button><button data-t="plan" class="${tab === "plan" ? "on" : ""}">Plan</button><button data-t="docs" class="${tab === "docs" ? "on" : ""}">Doctors <span>${myDocs.length}</span></button><button data-t="acct" class="${tab === "acct" ? "on" : ""}">Account</button></div>
      <div id="tab-body"></div>`;
    const body = $("#tab-body", host);
    if (tab === "visits") {
      body.innerHTML = `<div class="card-x"><div id="rv-tbl"></div></div>`;
      dataTable($("#rv-tbl", body), [
        { t: "Date", render: (v) => `${esc(fmtShortDate(v.dayKey))} ${fmtTime(v.deviceTime)}`, val: (v) => v.dayKey },
        { t: "Doctor", render: (v) => whoDocT(v.doctorName, v.specialty || ""), val: (v) => v.doctorName },
        { t: "Area", render: (v) => esc(v.area || "\u2014") },
        { t: "Type", render: (v) => (VISIT_KIND[v.kind] || "") + (v.visitType === "double" ? ` · <span class="badge-soft b-gold">Double${v.withManager ? " " + esc(v.withManager) : ""}</span>` : "") },
        { t: "Location", render: (v) => locBadge(v) }
      ], vs, { onRow: visitDetail, sortIdx: 0, sortDir: -1, pageSize: 15 });
    } else if (tab === "plan") {
      body.innerHTML = `<div class="row g-3"><div class="col-md-6">${planHtml(cur2, "This week's plan")}</div><div class="col-md-6">${planHtml(nxt, "Next week's plan")}</div></div>`;
    } else if (tab === "docs") {
      body.innerHTML = `<div class="card-x">${myDocs.length ? `<table class="dt"><thead><tr><th>Doctor</th><th>Specialty</th><th>Area</th><th>Reference location</th></tr></thead><tbody>${myDocs.slice(0, 200).map((d) => `<tr><td><b>${esc(d.name)}</b></td><td>${esc(d.specialty || "\u2014")}</td><td>${esc(d.area || "\u2014")}</td><td>${d.refLocation ? '<span class="badge-soft b-gold">Saved</span>' : '<span class="badge-soft b-secondary">Not set</span>'}</td></tr>`).join("")}</tbody></table>` : '<div class="empty"><i class="bi bi-person-vcard"></i>No doctors assigned to this rep</div>'}</div>`;
    } else {
      body.innerHTML = `<div class="card-x"><h6>Account</h6><div class="acct-list">
        <div class="acct-row"><div><b>PIN</b><small>Creating a new PIN stops the old one immediately</small></div><button class="btn btn-soft" id="d-pin"><i class="bi bi-key ms-1"></i> Reset</button></div>
        <div class="acct-row"><div><b>\u062A\u0633\u062C\u064A\u0644 \u0627\u0644\u0632\u064A\u0627\u0631\u0627\u062A \u0645\u0646 \u0627\u0644\u0645\u062A\u0635\u0641\u062D (\u0622\u064A\u0641\u0648\u0646)</b><small dir="rtl" style="text-align:right;display:block">\u0645\u0641\u0639\u0651\u0644: \u0627\u0644\u0645\u0646\u062F\u0648\u0628 \u064A\u0642\u062F\u0631 \u064A\u0633\u062C\u0644 \u0632\u064A\u0627\u0631\u0629 \u0645\u0646 \u0645\u062A\u0635\u0641\u062D \u0627\u0644\u0622\u064A\u0641\u0648\u0646\u060C \u0648\u0643\u0644 \u0632\u064A\u0627\u0631\u0629 \u0645\u0646 \u0627\u0644\u0645\u062A\u0635\u0641\u062D \u0628\u062A\u062A\u062D\u0641\u0638 \u0628\u0639\u0644\u0627\u0645\u0629 \xAB\u0645\u0635\u062F\u0631 \u063A\u064A\u0631 \u0645\u062A\u062D\u0642\u0642\xBB \u0648\u0628\u062A\u062F\u062E\u0644 \u0627\u0644\u0645\u0631\u0627\u062C\u0639\u0629. \u0645\u0642\u0641\u0648\u0644: \u0627\u0644\u0632\u064A\u0627\u0631\u0629 \u0645\u0646 \u0627\u0644\u0645\u062A\u0635\u0641\u062D \u0645\u0631\u0641\u0648\u0636\u0629.</small><small>Browser visits for this rep: every browser visit is stored as unverified and goes to review.</small></div><button class="btn ${r.allowBrowserVisits ? "btn-soft text-danger" : "btn-navy"}" id="d-browser">${r.allowBrowserVisits ? "\u0625\u0642\u0641\u0627\u0644" : "\u062A\u0641\u0639\u064A\u0644"}</button></div>
        <div class="acct-row"><div><b>Account status</b><small>${r.status === "active" ? "The account is active. Suspending it stops the rep from using the app" : "The account is suspended now"}</small></div><button class="btn ${r.status === "active" ? "btn-soft text-danger" : "btn-navy"}" id="d-stat">${r.status === "active" ? "Suspend account" : "Activate account"}</button></div>
        <div class="acct-row"><div><b>Delete rep</b><small>Removes the rep, his visits, his plans and his notifications, and his sign-in account too when the app still knows his password. This cannot be undone</small></div><button class="btn btn-soft text-danger" id="d-del"><i class="bi bi-trash ms-1"></i> Permanent delete</button></div></div></div>`;
    }
    $$("[data-t]", host).forEach((b) => b.onclick = () => {
      tab = b.dataset.t;
      this.render(host, id);
    });
    $("#d-edit", host).onclick = () => {
      location.hash = "#/rep-new/" + id;
    };
    $("#d-note", host).onclick = () => modal(
      `Send a note to ${esc(r.name)}`,
      `
        <p class="small text-secondary">The note arrives as an instant notification inside the rep app.</p>
        <textarea id="nt-t" class="form-control" rows="3" maxlength="500" placeholder="Write the note..."></textarea><div id="nt-msg" class="mt-2"></div>`,
      {
        footer: `<button class="btn btn-soft" data-bs-dismiss="modal">Cancel</button><button class="btn btn-gold px-4" id="nt-ok"><i class="bi bi-send ms-1"></i> Send</button>`,
        onMount: (w3, a3) => $("#nt-ok", w3).onclick = async () => {
          const b = $("#nt-ok", w3);
          b.disabled = true;
          try {
            await sendNote(r.id, $("#nt-t", w3).value);
            a3.close();
            toast2("Note sent to rep", "ok");
          } catch (e) {
            $("#nt-msg", w3).innerHTML = `<div class="alert alert-danger py-2 mb-0">${esc(errText(e))}</div>`;
            b.disabled = false;
          }
        }
      }
    );
    if ($("#d-browser", host)) $("#d-browser", host).onclick = async () => {
      const on = !r.allowBrowserVisits;
      const q2 = on ? "\u0627\u0644\u0633\u0645\u0627\u062D \u0644\u0644\u0645\u0646\u062F\u0648\u0628 \u0628\u062A\u0633\u062C\u064A\u0644 \u0632\u064A\u0627\u0631\u0627\u062A \u0645\u0646 \u0627\u0644\u0645\u062A\u0635\u0641\u062D\u061F \u0643\u0644 \u0632\u064A\u0627\u0631\u0629 \u0645\u0646 \u0627\u0644\u0645\u062A\u0635\u0641\u062D \u0628\u062A\u062A\u062D\u0641\u0638 \xAB\u0645\u0635\u062F\u0631 \u063A\u064A\u0631 \u0645\u062A\u062D\u0642\u0642\xBB \u0648\u0628\u062A\u062F\u062E\u0644 \u0627\u0644\u0645\u0631\u0627\u062C\u0639\u0629." : "\u0625\u0642\u0641\u0627\u0644 \u062A\u0633\u062C\u064A\u0644 \u0627\u0644\u0632\u064A\u0627\u0631\u0627\u062A \u0645\u0646 \u0627\u0644\u0645\u062A\u0635\u0641\u062D \u0644\u0647\u0630\u0627 \u0627\u0644\u0645\u0646\u062F\u0648\u0628\u061F";
      if (!await confirmBox(q2, on ? "\u062A\u0641\u0639\u064A\u0644" : "\u0625\u0642\u0641\u0627\u0644")) return;
      try {
        await setBrowserVisits(id, on);
        toast2(on ? "\u062A\u0645 \u0627\u0644\u062A\u0641\u0639\u064A\u0644" : "\u062A\u0645 \u0627\u0644\u0625\u0642\u0641\u0627\u0644", "ok");
      } catch (e) {
        toast2(errText(e), "err");
      }
    };
    if ($("#d-stat", host)) $("#d-stat", host).onclick = async () => {
      const to = r.status === "active" ? "suspended" : "active";
      if (await confirmBox(to === "suspended" ? "Suspend this account? The rep won't be able to use the app." : "Activate the account?")) {
        try {
          await setRepStatus(id, to);
          toast2("Status updated", "ok");
        } catch (e) {
          toast2(errText(e), "err");
        }
      }
    };
    if ($("#d-del", host)) $("#d-del", host).onclick = async () => {
      if (!await confirmBox(`Delete rep ${esc(r.name)} for good? This removes the rep, his visits, his plans and his notifications, and his sign-in account too when the app still knows his password. This cannot be undone.`, "Permanent delete", true)) return;
      try {
        await deleteRep(r);
        toast2("Rep deleted", "ok");
        location.hash = "#/reps";
      } catch (e) {
        toast2(errText(e), "err");
      }
    };
    if ($("#d-pin", host)) $("#d-pin", host).onclick = () => modal(
      "Reset password",
      `<p class="small text-secondary">A new password is created and the old one stops immediately. The rep sets his own password at the next sign-in.</p>
        <input id="np" class="form-control" maxlength="128" value="${esc(defaultPassword(r.name))}" placeholder="New password (at least ${PASSWORD_MIN} characters)"><div id="np-msg" class="mt-2"></div>`,
      { footer: `<button class="btn btn-gold" id="np-ok">Assign</button>`, onMount: (w2, a2) => $("#np-ok", w2).onclick = async () => {
        const pw = String($("#np", w2).value || "").trim();
        if (pw.length < PASSWORD_MIN) {
          $("#np-msg", w2).innerHTML = `<div class="alert alert-danger py-2">The password must be at least ${PASSWORD_MIN} characters</div>`;
          return;
        }
        try {
          await resetPin(r, pw);
          a2.close();
          toast2(`New password for ${r.name}: ${pw}`, "ok", 12e3);
        } catch (e) {
          $("#np-msg", w2).innerHTML = `<div class="alert alert-danger py-2">${esc(errText(e))}</div>`;
        }
      } }
    );
  }
};

// dash-page-repnew.js
var dash_page_repnew_default = {
  title: "Reps",
  noLive: true,
  render(host, id) {
    if (!isReady("reps")) {
      host.innerHTML = skeleton(2);
      return;
    }
    const r = id ? state.reps.get(id) : null;
    if (id && !r) {
      host.innerHTML = `<a href="#/reps" class="back-link"><i class="bi bi-arrow-right"></i> All reps</a><div class="card-x"><div class="empty"><i class="bi bi-person-x"></i>This rep was not found</div></div>`;
      return;
    }
    const back = r ? "#/rep/" + r.id : "#/reps";
    host.innerHTML = `<a href="${back}" class="back-link"><i class="bi bi-arrow-right"></i> ${r ? "Back to the rep profile" : "All reps"}</a>
      <div class="ph"><div><h2>${r ? "Edit rep details" : "Add a new rep"}</h2><div class="ph-sub">${r ? "Edit the details then press save" : "Fill in the basic details; the rep will log in with the code and password"}</div></div></div>
      <div class="row g-3"><div class="col-lg-8"><div class="card-x"><div class="row g-3">
        <div class="col-md-6"><label class="form-label">Full name *</label><input id="rf-name" class="form-control" value="${esc(r?.name || "")}"></div>
        <div class="col-md-6"><label class="form-label">Rep code * ${r ? "(cannot change)" : ""}</label><input id="rf-code" class="form-control" ${r ? "disabled" : ""} value="${esc(r?.code || "")}" placeholder="Example: R001"></div>
        <div class="col-md-6"><label class="form-label">Phone</label><input id="rf-phone" type="tel" class="form-control" value="${esc(r?.phone || "")}"></div>
        <div class="col-md-6"><label class="form-label">Area responsible for</label><input id="rf-area" class="form-control" value="${esc(r?.area || "")}"></div>
        <div class="col-md-6"><label class="form-label">Job title</label><div id="rf-title">${comboHtml(JOB_TITLES, "Search job title", "")}</div></div>
        <div class="col-md-6"></div></div>
        ${r ? "" : `<div class="ff-gap"></div><div class="small text-secondary">The login password is made from the name: the first three letters plus eight digits (example: you48213719). It is shown once after saving and is not stored anywhere. The rep must choose his own password the first time he signs in.</div>`}
        <div id="rf-msg" class="mt-3"></div>
        <div class="d-flex gap-2 mt-4"><button class="btn btn-gold px-4" id="rf-ok"><i class="bi bi-check2 ms-1"></i> ${r ? "Save changes" : "Save and create account"}</button><a class="btn btn-soft" href="${back}">Cancel</a></div></div></div>
      <div class="col-lg-4"><div class="card-x text-center">${r ? repAvatar(r, 84) : '<span class="avatar-fb" style="width:84px;height:84px;font-size:2rem"><i class="bi bi-person-plus"></i></span>'}
        <div class="fw-bold mt-3" style="color:var(--title)">${r ? esc(r.name) : "New rep"}</div>
        <p class="small text-secondary mt-2 mb-0">${r ? "The rep adds their photo from their menu inside the app." : "After saving, give the rep the code and PIN. He can add his own photo from the app."}</p></div></div></div>`;
    wireFF(host);
    const titleBox = $("#rf-title .ff-combo", host);
    if (r && r.title && titleBox) {
      titleBox.querySelector(".ff-in").value = r.title;
      titleBox.dataset.value = r.title;
    }
    $("#rf-ok", host).onclick = async () => {
      const b = $("#rf-ok", host), v = (k) => $("#" + k, host)?.value || "";
      b.disabled = true;
      try {
        const titleV = titleBox ? (titleBox.dataset.value || titleBox.querySelector(".ff-in").value || "").trim() : "";
        const form4 = { name: v("rf-name"), code: v("rf-code"), phone: v("rf-phone"), area: v("rf-area"), pin: defaultPassword(v("rf-name")), title: titleV };
        if (r) {
          await updateRep(r.id, form4);
          toast2("Rep updated", "ok");
          location.hash = "#/rep/" + r.id;
        } else {
          const res = await createRep(form4);
          toast2(`Rep created. Code ${res.code} \u2014 password ${form4.pin}`, "ok", 12e3);
          location.hash = "#/reps";
        }
      } catch (e) {
        $("#rf-msg", host).innerHTML = `<div class="alert alert-danger py-2 mb-0">${esc(errText(e))}</div>`;
        b.disabled = false;
      }
    };
  }
};

// dash-page-managers.js
var norm2 = (v) => String(v || "").toLowerCase().replace(/[\u064B-\u0652\u0640]/g, "").replace(/[أإآٱ]/g, "\u0627").replace(/ى/g, "\u064A").replace(/ة/g, "\u0647").replace(/\s+/g, " ").trim();
var hit = (hay, q2) => {
  const w = norm2(q2).split(" ").filter(Boolean);
  const h = norm2(hay);
  return w.every((k) => h.indexOf(k) >= 0);
};
var SEARCH = `<input class="form-control lvsearch tm-q" type="search" autocomplete="off" placeholder="Search name, code or anything\u2026">`;
var dash_page_managers_default = {
  title: "Managers",
  render(host) {
    if (!isReady("reps")) {
      host.innerHTML = skeleton(3);
      return;
    }
    wireReport(host, "mgr", {
      title: "Managers",
      name: "Managers",
      filename: `managers-${(/* @__PURE__ */ new Date()).toISOString().slice(0, 10)}.xlsx`,
      meta: () => [`${lastSups.length} managers`],
      getPart: () => ({
        name: "Managers",
        headers: ["Manager", "Code", "Team size", "Team"],
        rows: lastSups.map((s) => {
          const team = collValues(state.reps).filter((r) => r.managerId === s.uid);
          return [s.name || "", displayCode(s.code) || "", team.length, team.map((r) => r.name).join(", ")];
        })
      })
    });
    startFF();
    host.innerHTML = pageHead("Managers", "A manager is a Field Force record; saving it creates his sign-in account and he sees only his team", `${lvClearBtn()}${reportButtons("mgr")}<a class="btn btn-gold px-3" href="#/ff-managers"><i class="bi bi-person-plus ms-1"></i> Add manager</a>`) + `<div class="card-x" id="m-body"><div class="text-secondary small">Loading...</div></div>`;
    if (this._off) this._off();
    this._off = onFF(() => {
      const b = $("#m-body", host);
      if (b && b.isConnected) draw2(b, () => this.render(host));
    });
    draw2($("#m-body", host), () => this.render(host));
  },
  destroy() {
    if (this._off) {
      this._off();
      this._off = null;
    }
  }
};
var lastSups = [];
async function draw2(host, refresh) {
  let sups;
  try {
    sups = await listSupervisors();
  } catch (e) {
    host.innerHTML = `<div class="alert alert-danger">${esc(errText(e))}</div>`;
    return;
  }
  const headerBar = `<div class="mb-3 d-flex flex-wrap gap-2 align-items-center">${SEARCH}${reportButtons("mgr")}</div>`;
  const wireMgrReport = () => wireReport(host, "mgr", {
    title: "Managers",
    name: "Managers",
    filename: `managers-${(/* @__PURE__ */ new Date()).toISOString().slice(0, 10)}.xlsx`,
    meta: () => [`${sups.length} managers`],
    getPart: () => ({
      name: "Managers",
      headers: ["Manager", "Code", "Team size", "Team"],
      rows: sups.map((s) => {
        const team = teamOf2(s.uid);
        return [s.name || "", displayCode(s.code) || "", team.length, team.map((r) => r.name).join(", ")];
      })
    })
  });
  if (!ffReady("managers")) {
    host.innerHTML = headerBar + `<div class="text-secondary small">Loading manager records\u2026</div>`;
    wireMgrReport();
    return;
  }
  sups = sups.filter((s) => managerRecordFor(asArray(ff.managers), s));
  lastSups = sups;
  if (!sups.length) {
    host.innerHTML = headerBar + `<div class="empty"><i class="bi bi-diagram-3"></i>No managers yet. Add the first one from the button above.</div>`;
    wireMgrReport();
    return;
  }
  const teamOf2 = (uid) => collValues(state.reps).filter((r) => r.managerId === uid && (!ffReady("employees") || employeeFor(asArray(ff.employees), r)));
  host.innerHTML = headerBar + `<div class="row g-3" id="m-cards">${sups.map((s) => {
    const team = teamOf2(s.uid);
    return `<div class="col-md-6 col-xl-4 m-card" data-q="${esc([s.name, s.code, ...team.map((r) => r.name + " " + r.code)].join(" "))}"><div class="card-x h-100">
      <div class="d-flex align-items-center gap-2 mb-2"><span class="avatar-fb" style="width:44px;height:44px"><i class="bi bi-person-badge"></i></span>
        <div><b>${esc(s.name || "No name")}</b><br><small class="text-secondary">${esc(displayCode(s.code) || "\u2014")}</small></div></div>
      <div class="small mb-3"><i class="bi bi-people ms-1"></i> ${team.length ? team.map((r) => esc(r.name)).join(", ") : '<span class="text-secondary">No reps yet</span>'}</div>
      <div class="d-flex gap-2">
        <button class="btn btn-gold btn-sm" data-team="${s.uid}" data-n="${esc(s.name)}"><i class="bi bi-people ms-1"></i> Team</button>
        <button class="btn btn-soft btn-sm" data-ren="${s.uid}" data-n="${esc(s.name)}"><i class="bi bi-pencil"></i></button>
        <button class="btn btn-soft btn-sm text-danger me-auto" data-del="${s.uid}" data-n="${esc(s.name)}"><i class="bi bi-trash"></i></button>
      </div></div></div>`;
  }).join("")}</div>`;
  wireMgrReport();
  host.querySelector(".tm-q").oninput = (e) => {
    const q2 = e.target.value;
    host.querySelectorAll(".m-card").forEach((c) => {
      c.style.display = hit(c.dataset.q, q2) ? "" : "none";
    });
  };
  host.onclick = async (e) => {
    const t3 = e.target.closest("[data-team],[data-ren],[data-del]");
    if (!t3) return;
    const uid = t3.dataset.team || t3.dataset.ren || t3.dataset.del, name = t3.dataset.n || "";
    if (t3.dataset.team) teamModal(uid, name, refresh);
    if (t3.dataset.ren) {
      modal("Edit manager name", `<label class="form-label">Name</label><input id="rn-name" class="form-control" value="${esc(name)}">`, {
        footer: `<button class="btn btn-gold px-4" id="rn-ok">Save</button>`,
        onMount: (w, api) => {
          $("#rn-ok", w).onclick = async () => {
            try {
              await renameSupervisor(uid, $("#rn-name", w).value);
              api.close();
              toast2("Name saved", "ok");
              refresh();
            } catch (x3) {
              toast2(errText(x3), "err");
            }
          };
        }
      });
    }
    if (t3.dataset.del) {
      if (await confirmBox(`Delete supervisor account ${esc(name)}? They will not be able to sign in to the dashboard any more. (A supervisor who still has reps cannot be deleted)`, "Delete", true)) {
        try {
          const res = await deleteSupervisor(uid);
          const warn = authWarnText(res && res.auth);
          toast2(warn ? `Manager deleted \u2014 but ${warn}` : "Manager and sign-in account deleted", warn ? "inf" : "ok", warn ? 14e3 : 9e3);
          refresh();
        } catch (x3) {
          toast2(errText(x3), "err");
        }
      }
    }
  };
}
function teamModal(uid, name, refresh) {
  startFF();
  const all = collValues(state.reps);
  const emps = asArray(ff.employees);
  const ready = ffReady("employees");
  const reps = (ready ? all.filter((r) => employeeFor(emps, r)) : all).sort((a, b) => a.name.localeCompare(b.name, "ar"));
  modal(`Supervisor team: ${esc(name)}`, `<div class="small text-secondary mb-2">Pick the reps who report to this supervisor. A rep who already belongs to another manager moves here when selected.</div>
    <div class="mb-2">${SEARCH}</div><div style="max-height:320px;overflow:auto" id="tm-list">${reps.map((r) => {
    const owner = r.managerId || "", mine = owner === uid;
    return `<label class="d-flex align-items-center gap-2 py-1 tm-row" data-q="${esc([r.name, r.code, r.phone, r.area].join(" "))}"><input type="checkbox" class="form-check-input tm-cb" value="${r.id}" ${mine ? "checked" : ""}>
        <span>${esc(r.name)} <small class="text-secondary">${esc(displayCode(r.code))}</small></span>
        ${owner && !mine ? '<small class="badge-soft b-gold">Belongs to another manager</small>' : ""}</label>`;
  }).join("") || `<div class="empty"><i class="bi bi-people"></i>${ready ? "No reps yet" : "Employee records are still loading"}</div>`}</div>
    <div id="tm-msg" class="mt-2"></div>`, {
    footer: `<button class="btn btn-gold px-4" id="tm-ok">Save team</button>`,
    onMount: (w, api) => {
      w.querySelector(".tm-q").oninput = (e) => {
        const q2 = e.target.value;
        w.querySelectorAll(".tm-row").forEach((r) => {
          r.style.display = hit(r.dataset.q, q2) ? "" : "none";
        });
      };
      $("#tm-ok", w).onclick = async () => {
        const b = $("#tm-ok", w);
        b.disabled = true;
        b.textContent = "Saving...";
        try {
          const ids = [...w.querySelectorAll(".tm-cb:checked")].map((c) => c.value);
          await assignTeam(uid, ids);
          api.close();
          toast2("Team saved", "ok");
          refresh();
        } catch (x3) {
          $("#tm-msg", w).innerHTML = `<div class="alert alert-danger py-2 mb-0">${esc(errText(x3))}</div>`;
          b.disabled = false;
          b.textContent = "Save team";
        }
      };
    }
  });
}

// shared-bulk.js
var bulkBar = () => `<div class="bulk-bar">
  <label class="bulk-all-w"><input type="checkbox" class="bulk-all"><span>Select all</span></label>
  <button type="button" class="btn btn-soft btn-sm text-danger bulk-del" disabled><i class="bi bi-trash ms-1"></i> Delete selected</button>
  <span class="small text-secondary bulk-n"></span></div>`;
var bulkCell = (id) => `<td class="bulk-td"><input type="checkbox" class="bulk-row" value="${id}"></td>`;
function wireBulk(host, onDelete) {
  const all = host.querySelector(".bulk-all");
  const del = host.querySelector(".bulk-del");
  const nEl = host.querySelector(".bulk-n");
  const boxes = () => [...host.querySelectorAll("tbody input.bulk-row")];
  const shown = (b) => {
    const tr = b.closest("tr");
    return tr && tr.style.display !== "none";
  };
  const sync = () => {
    const picked = boxes().filter((b) => b.checked);
    const vis = boxes().filter(shown);
    if (del) {
      del.disabled = !picked.length;
      del.innerHTML = `<i class="bi bi-trash ms-1"></i> Delete selected${picked.length ? ` (${picked.length})` : ""}`;
    }
    if (all) all.checked = vis.length > 0 && vis.every((b) => b.checked);
    if (nEl) nEl.textContent = picked.length ? `${picked.length} selected` : "";
  };
  if (all) all.onchange = () => {
    boxes().forEach((b) => {
      if (shown(b)) b.checked = all.checked;
    });
    sync();
  };
  boxes().forEach((b) => {
    b.onchange = sync;
  });
  if (del) del.onclick = async () => {
    const picked = boxes().filter((b) => b.checked).map((b) => b.value);
    if (!picked.length) return;
    del.disabled = true;
    await onDelete(picked);
  };
  sync();
  return sync;
}

// dash-page-ffproducts.js
var norm3 = (v) => String(v || "").toLowerCase().replace(/\s+/g, " ").trim();
var list = () => collValues(state.products).map((p) => ({ id: p.id, name: p.name || "", price: Number(p.price) > 0 ? Number(p.price) : 0 })).sort((a, b) => a.name.localeCompare(b.name, "en"));
var dash_page_ffproducts_default = {
  title: "Products",
  render(host) {
    startFF();
    const draw3 = () => {
      if (!state.ready.reps && !state.products.size) {
        host.innerHTML = pageHead("Products", "") + skeleton(2);
        return;
      }
      const rows2 = list();
      host.innerHTML = pageHead(
        "Products",
        "",
        `${lvClearBtn()}${reportButtons("ffp")}<button class="btn btn-gold px-3" id="ff-add"><i class="bi bi-plus-lg ms-1"></i> Add product</button>`
      ) + `<div class="card-x">
            <div class="lvfilters">
              <input class="form-control lvsearch ff-q" type="search" placeholder="Search name, code or anything\u2026">
              <span class="lvhint ms-auto">${rows2.length} product${rows2.length === 1 ? "" : "s"}</span>
            </div>
            ${bulkBar()}
            <div class="table-responsive"><table class="table align-middle ff-tbl mb-0"><thead><tr><th class="bulk-td"></th><th>Name</th><th class="text-end">Price (EGP)</th><th></th></tr></thead>
              <tbody>${rows2.length ? rows2.map((r) => `<tr data-q="${esc(r.name)}">${bulkCell(esc(r.id))}<td><b>${esc(r.name)}</b></td><td class="text-end ff-price">${r.price ? Number(r.price).toLocaleString("en-US", { maximumFractionDigits: 2 }) : '<span class="text-secondary">\u2014</span>'}</td><td class="text-nowrap text-end"><button class="btn btn-soft btn-sm" data-edit="${esc(r.id)}" title="Edit"><i class="bi bi-pencil"></i></button><button class="btn btn-soft btn-sm text-danger" data-del="${esc(r.id)}" title="Delete"><i class="bi bi-trash"></i></button></td></tr>`).join("") : `<tr><td colspan="4"><div class="empty"><i class="bi bi-box-seam"></i>No products yet.</div></td></tr>`}</tbody></table></div>
          </div>`;
      wireReport(host, "ffp", { title: "Products", name: "Products", filename: `products-${(/* @__PURE__ */ new Date()).toISOString().slice(0, 10)}.xlsx`, meta: () => [`${rows2.length} products`] });
      const q2 = host.querySelector(".ff-q");
      if (q2) q2.oninput = () => {
        const v = norm3(q2.value);
        host.querySelectorAll("tbody tr[data-q]").forEach((tr) => {
          tr.style.display = norm3(tr.getAttribute("data-q")).indexOf(v) >= 0 ? "" : "none";
        });
      };
      host.querySelector("#ff-add").onclick = () => form(draw3);
      host.querySelectorAll("[data-edit]").forEach((b) => {
        b.onclick = () => form(draw3, rows2.find((r) => r.id === b.getAttribute("data-edit")));
      });
      wireBulk(host, async (ids) => {
        if (!await confirmBox(`Delete ${ids.length} selected product${ids.length === 1 ? "" : "s"}?<br><span class="small">Products still used by a team are skipped.</span>`, "Delete", true)) {
          draw3();
          return;
        }
        let done = 0, skipped = 0;
        for (const id of ids) {
          const p = rows2.find((x3) => x3.id === id);
          try {
            const refs = await freshProductRefs(p.name);
            if (refs.teams.length) throw new Error("used");
            await deleteProduct(id);
            done += 1;
          } catch (e) {
            skipped += 1;
          }
        }
        toast2(`Deleted ${done}${skipped ? `, skipped ${skipped} (still used)` : ""}`, skipped ? "inf" : "ok");
        draw3();
      });
      host.querySelectorAll("[data-del]").forEach((b) => {
        b.onclick = async () => {
          const r = rows2.find((x3) => x3.id === b.getAttribute("data-del"));
          if (!r) return;
          let refs;
          try {
            refs = await freshProductRefs(r.name);
          } catch (e) {
            return blockedMsg("Cannot check references", "Could not read the records that use this product, so it was not deleted.");
          }
          if (refs.teams.length) return blockedMsg("Cannot delete product", `<b>${esc(r.name)}</b> is used by ${refs.teams.length} team${refs.teams.length === 1 ? "" : "s"}: ${refs.teams.map((t3) => esc(t3)).join(", ")}. Remove it from those teams first.`);
          const hist = refs.visits ? `<br><span class="small">Recorded visits keep the product name as history and are not changed.</span>` : "";
          if (!await confirmBox(`Delete product <b>${esc(r.name)}</b>?<br><span class="small">This removes the record only. Nothing else is changed.</span>${hist}`, "Delete", true)) return;
          const beforeDel = state.products.get(r.id) || null;
          productRestore(r.id, null);
          try {
            await deleteProduct(r.id);
            toast2("Deleted", "ok");
          } catch (e) {
            productRestore(r.id, beforeDel);
            toast2(e.message || errText(e), "err");
          }
        };
      });
    };
    draw3();
    this._un = subscribe(draw3);
  },
  destroy() {
    if (this._un) this._un();
  }
};
function openProductForm(refresh, row2) {
  return form(refresh, row2);
}
function form(refresh, row2) {
  const body = `<div class="ff-gap"></div>
    <div class="row g-3"><div class="col-12"><label class="form-label">Name</label><input class="form-control" id="ff-name" placeholder="e.g. Cardio Plus" value="${esc(row2 ? row2.name : "")}"></div>
    <div class="col-12"><label class="form-label">Price (EGP)</label><input class="form-control" id="ff-price" type="number" min="0" step="0.01" inputmode="decimal" placeholder="e.g. 145" value="${row2 && Number(row2.price) > 0 ? Number(row2.price) : ""}"><div class="form-text">The rep app shows this price on a customer request. The rep cannot change it.</div></div></div>
`;
  modal(`${row2 ? "Edit" : "Add"} product`, body, {
    footer: `<button class="btn btn-soft px-3" data-bs-dismiss="modal">Cancel</button><button class="btn btn-gold px-4" id="ff-save">Save</button>`,
    onMount: (w, api) => {
      $("#ff-save", w).onclick = async () => {
        const b = $("#ff-save", w);
        b.disabled = true;
        try {
          const nm = $("#ff-name", w).value.trim();
          const rawPrice = $("#ff-price", w) ? $("#ff-price", w).value.trim() : "";
          const priceNum = rawPrice === "" ? 0 : Number(rawPrice);
          if (rawPrice !== "" && (!Number.isFinite(priceNum) || priceNum < 0)) {
            b.disabled = false;
            return toast2("Price must be a number of 0 or more", "err");
          }
          if (row2 && nm !== String(row2.name || "").trim()) {
            let refs;
            try {
              refs = await freshProductRefs(row2.name);
            } catch (e) {
              b.disabled = false;
              return blockedMsg("Cannot check references", "Could not read the records that use this product, so the name was not changed.");
            }
            if (refs.teams.length) {
              b.disabled = false;
              return blockedMsg("Cannot rename product", `<b>${esc(row2.name)}</b> is used by ${refs.teams.length} team${refs.teams.length === 1 ? "" : "s"}: ${refs.teams.map((t3) => esc(t3)).join(", ")}. Remove it from those teams first.`);
            }
          }
          if (!nm) {
            toast2("Product name is required", "err");
            b.disabled = false;
            return;
          }
          const pid = row2 ? row2.id : newProductId();
          const before = productUpsert({ id: pid, name: nm, price: priceNum });
          api.close();
          toast2(row2 ? "Saved" : "Added", "ok");
          refresh();
          saveProduct(nm, row2 ? row2.id : null, { id: pid, price: priceNum }).catch((e) => {
            productRestore(pid, before);
            refresh();
            toast2(e.message || errText(e), "err", 8e3);
          });
        } catch (e) {
          toast2(e.message || errText(e), "err");
          b.disabled = false;
        }
      };
    }
  });
}

// dash-page-ffteams.js
var norm4 = (v) => String(v || "").toLowerCase().replace(/\s+/g, " ").trim();
var prodNames = () => collValues(state.products).map((p) => p.name).filter(Boolean).sort((a, b) => a.localeCompare(b, "en"));
var dash_page_ffteams_default = {
  title: "Team",
  render(host) {
    startFF();
    const draw3 = () => {
      if (!ffReady("teams")) {
        host.innerHTML = pageHead("Team", "") + skeleton(3);
        return;
      }
      const err = ffError("teams");
      const rows2 = asArray(ff.teams);
      host.innerHTML = pageHead(
        "Team",
        "",
        `${lvClearBtn()}${reportButtons("fft")}<button class="btn btn-gold px-3" id="ff-add"><i class="bi bi-plus-lg ms-1"></i> Add team</button>`
      ) + (err ? `<div class="alert alert-danger">${esc(errText(err))}</div>` : "") + `<div class="card-x">
            <div class="lvfilters">
              <input class="form-control lvsearch ff-q" type="search" placeholder="Search name, code or anything\u2026">
              <span class="lvhint ms-auto">${rows2.length} team${rows2.length === 1 ? "" : "s"}</span>
            </div>
            ${bulkBar()}
            <div class="table-responsive"><table class="table align-middle ff-tbl mb-0"><thead><tr>
              <th class="bulk-td"></th><th>Name</th><th>Code</th><th>Products</th><th>Specialty</th><th></th>
            </tr></thead><tbody>${rows2.length ? rows2.map((r) => `<tr data-q="${esc([r.name, r.code, (r.products || []).join(" "), (r.specialties || []).join(" "), r.specialty].join(" "))}">
              ${bulkCell(esc(r.id))}
              <td><b>${esc(r.name)}</b></td>
              <td><span class="ff-code">${esc(r.code)}</span></td>
              <td>${(r.products || []).length ? (r.products || []).map((p) => `<span class="ff-tag">${esc(p)}</span>`).join(" ") : '<span class="text-secondary">\u2014</span>'}</td>
              <td>${(r.specialties && r.specialties.length ? r.specialties : r.specialty ? [r.specialty] : []).map((x3) => `<span class="ff-tag">${esc(x3)}</span>`).join(" ") || '<span class="text-secondary">\u2014</span>'}</td>
              <td class="text-nowrap text-end"><button class="btn btn-soft btn-sm" data-edit="${esc(r.id)}" title="Edit"><i class="bi bi-pencil"></i></button>
                <button class="btn btn-soft btn-sm text-danger" data-del="${esc(r.id)}" title="Delete"><i class="bi bi-trash"></i></button></td>
            </tr>`).join("") : `<tr><td colspan="6"><div class="empty"><i class="bi bi-people-fill"></i>No teams yet.</div></td></tr>`}</tbody></table></div>
          </div>`;
      wireReport(host, "fft", { title: "Team", name: "Teams", filename: `teams-${(/* @__PURE__ */ new Date()).toISOString().slice(0, 10)}.xlsx`, meta: () => [`${rows2.length} teams`] });
      const q2 = host.querySelector(".ff-q");
      if (q2) q2.oninput = () => {
        const v = norm4(q2.value);
        host.querySelectorAll("tbody tr[data-q]").forEach((tr) => {
          tr.style.display = norm4(tr.getAttribute("data-q")).indexOf(v) >= 0 ? "" : "none";
        });
      };
      host.querySelector("#ff-add").onclick = () => form2(null, draw3);
      host.querySelectorAll("[data-edit]").forEach((b) => {
        b.onclick = () => form2(rows2.find((r) => r.id === b.getAttribute("data-edit")), draw3);
      });
      wireBulk(host, async (ids) => {
        if (!await confirmBox(`Delete ${ids.length} selected team${ids.length === 1 ? "" : "s"}?<br><span class="small">Teams still used by employees are skipped.</span>`, "Delete", true)) {
          draw3();
          return;
        }
        let done = 0, skipped = 0;
        for (const id of ids) {
          try {
            await deleteTeam(id);
            done += 1;
          } catch (e) {
            skipped += 1;
          }
        }
        toast2(`Deleted ${done}${skipped ? `, skipped ${skipped} (still used)` : ""}`, skipped ? "inf" : "ok");
        draw3();
      });
      host.querySelectorAll("[data-del]").forEach((b) => {
        b.onclick = async () => {
          const r = rows2.find((x3) => x3.id === b.getAttribute("data-del"));
          if (!r) return;
          if (!ffReady("employees")) return blockedMsg("Cannot check references", "Employee records are still loading. Try again in a moment.");
          const used = teamUsers(r.name);
          if (used.length) return blockedMsg("Cannot delete team", `<b>${esc(r.name)}</b> is used by ${used.length} employee record${used.length === 1 ? "" : "s"}. Update them first.`);
          if (!await confirmBox(`Delete team <b>${esc(r.name)}</b> (${esc(r.code)})?<br><span class="small">This removes the record only. Nothing else is changed.</span>`, "Delete", true)) return;
          const beforeDel = ffRemove("teams", r.id);
          draw3();
          try {
            await deleteTeam(r.id);
            toast2("Deleted", "ok");
          } catch (e) {
            ffRevert("teams", beforeDel);
            draw3();
            const m = e.message || errText(e);
            if (/^Cannot|still loading/.test(m)) blockedMsg("Cannot delete team", esc(m));
            else toast2(m, "err");
          }
        };
      });
    };
    draw3();
    this._off = onFF(draw3);
  },
  destroy() {
    if (this._off) this._off();
  }
};
function openTeamForm(refresh, row2) {
  return form2(row2, refresh);
}
function form2(row2, refresh) {
  const isEdit = !!row2;
  const body = `<div class="ff-gap"></div>
    <div class="row g-3">
      <div class="col-12 col-md-6"><label class="form-label">Name</label><input class="form-control" id="ff-name" placeholder="e.g. Gamma" value="${esc(row2 ? row2.name : "")}"></div>
      <div class="col-12 col-md-6"><label class="form-label">Code (auto)</label><input class="form-control" id="ff-code" readonly value="${esc(row2 ? row2.code : nextCode("teams"))}"></div>
    </div>
    <div class="ff-gap"></div>
    <div class="row g-3">
      <div class="col-12"><label class="form-label">Products</label>${multiHtml(prodNames(), "Search product", "", "", { text: "No products yet", btn: "Add product", act: "product" })}</div>
      <div class="col-12"><label class="form-label">Specialty</label>${multiHtml(SPECS, "Pick specialties", "", "ff-multi-sp", { text: "No specialties" })}</div>
    </div>
`;
  modal(`${isEdit ? "Edit" : "Add"} team`, body, {
    size: "modal-lg",
    footer: `<button class="btn btn-soft px-3" data-bs-dismiss="modal">Cancel</button><button class="btn btn-gold px-4" id="ff-save">Save</button>`,
    onMount: (w, api) => {
      const prodBox = w.querySelector(".ff-multi:not(.ff-multi-sp)");
      const refreshProds = () => {
        if (!prodBox) return;
        if (prodBox._ffSetItems) prodBox._ffSetItems(prodNames());
        if (prodBox._ffRepaint) prodBox._ffRepaint();
      };
      w.addEventListener("ff:empty-action", (ev) => {
        if (ev.detail === "product") openProductForm(refreshProds);
      });
      const offProds = subscribe(refreshProds);
      w.addEventListener("hidden.bs.modal", offProds);
      if (row2) {
        const multi = w.querySelector(".ff-multi");
        if (multi) multi.dataset.values = JSON.stringify(row2.products || []);
        const sp = w.querySelector(".ff-multi-sp");
        if (sp) sp.dataset.values = JSON.stringify(row2.specialties || (row2.specialty ? String(row2.specialty).split(" · ") : []));
      }
      wireFF(w);
      $("#ff-save", w).onclick = async () => {
        const b = $("#ff-save", w);
        b.disabled = true;
        try {
          const f4 = {
            name: val(w, "#ff-name"),
            code: val(w, "#ff-code"),
            products: pickVals(w, ".ff-multi:not(.ff-multi-sp)"),
            specialties: pickVals(w, ".ff-multi-sp")
          };
          if (!f4.name) {
            toast2("Team name is required", "err");
            b.disabled = false;
            return;
          }
          if (!f4.specialties || !f4.specialties.length) {
            toast2("Specialty is required", "err");
            b.disabled = false;
            return;
          }
          const recId = row2 ? row2.id : newRecordId("teams");
          const specs = (f4.specialties || []).filter(Boolean);
          const before = ffUpsert("teams", { id: recId, name: f4.name, code: f4.code, products: f4.products || [], specialties: specs, specialty: specs.join(" · ") });
          api.close();
          toast2(isEdit ? "Saved" : "Added", "ok");
          refresh();
          saveTeam(f4, row2 ? row2.id : null, { id: recId }).catch((e) => {
            ffRevert("teams", before);
            refresh();
            toast2(e.message || errText(e), "err", 8e3);
          });
        } catch (e) {
          const m = e.message || errText(e);
          if (/^Cannot|still loading/.test(m)) {
            b.disabled = false;
            blockedMsg("Cannot save team", esc(m));
          } else {
            toast2(m, "err");
            b.disabled = false;
          }
        }
      };
    }
  });
}

// dash-page-ffpeople.js
var norm5 = (v) => String(v || "").toLowerCase().replace(/\s+/g, " ").trim();
var BLOCKED = /* @__PURE__ */ new Set(["inactive", "stopped", "suspended", "disabled", "blocked", "paused", "off", "deleted"]);
var isStopped = (u) => {
  if (!u) return false;
  if (u.active === false) return true;
  const st4 = String(u.status == null ? "" : u.status).trim().toLowerCase();
  return !!st4 && BLOCKED.has(st4);
};
function credsBox(name, code, isMgr, pw, opts = {}) {
  const ready = !!opts.ready;
  modal(
    "Login ready",
    `<div class="alert alert-success py-2 mb-3"><b>${esc(name)}</b></div>
    <div class="row g-2"><div class="col-12 col-sm-6"><label class="form-label">Code</label><input class="form-control" readonly value="${esc(code)}"></div>
    <div class="col-12 col-sm-6"><label class="form-label">Temporary password</label><div class="d-flex gap-2"><input class="form-control flex-grow-1" readonly id="pt-creds-pw" value="${esc(pw || "")}" style="font-family:ui-monospace,monospace"><button type="button" class="btn btn-soft flex-shrink-0" id="pt-creds-copy"><i class="bi bi-clipboard ms-1"></i> Copy</button></div></div></div>
    <div class="small text-secondary mt-3">Shown once \u2014 the app does not save it. Send it to ${esc(name)} on WhatsApp. ${isMgr ? "He signs in to the dashboard" : "He signs in to the rep app"} with this code and password, and must change it the first time he signs in.</div>
    <div id="pt-creds-status" class="small mt-2" style="color:${ready ? "var(--ok)" : "var(--gold-ink)"}">${ready ? "Login created." : "Creating the login\u2026"}</div>`,
    { footer: `<button class="btn btn-gold px-4" data-bs-dismiss="modal">Done</button>` }
  );
  const copyBtn = document.getElementById("pt-creds-copy");
  if (copyBtn) copyBtn.onclick = async () => {
    try {
      await navigator.clipboard.writeText(pw || "");
    } catch (e) {
      const i = document.getElementById("pt-creds-pw");
      if (i) {
        i.select();
        try {
          document.execCommand("copy");
        } catch (x3) {
        }
      }
    }
    copyBtn.innerHTML = `<i class="bi bi-check2 ms-1"></i> Copied`;
  };
}
function credsStatus(ok) {
  const el = document.getElementById("pt-creds-status");
  if (!el) return;
  if (ok) {
    el.style.color = "var(--ok)";
    el.textContent = "Login created.";
    return;
  }
  el.style.color = "var(--mut2)";
  el.textContent = "Login not created yet. Open New password on the row to create it.";
}
function loginBox(code, pw) {
  return `<div class="row g-2">
      <div class="col-12 col-sm-6"><label class="form-label">Code</label><input class="form-control" readonly value="${esc(code)}"></div>
      ${pw ? `<div class="col-12 col-sm-6"><label class="form-label">Password</label><div class="d-flex gap-2"><input class="form-control flex-grow-1" readonly id="ld-pw" value="${esc(pw)}"><button type="button" class="btn btn-soft flex-shrink-0" id="ld-copy">Copy</button></div></div>` : ""}
    </div>`;
}
function wireLoginBox(w) {
  const b = w.querySelector("#ld-copy");
  if (!b) return;
  b.onclick = async () => {
    const i = w.querySelector("#ld-pw");
    if (!i) return;
    try {
      await navigator.clipboard.writeText(i.value);
      b.textContent = "Copied";
    } catch (e) {
      i.select();
      b.textContent = "Select and copy";
    }
  };
}
var stateBadge = (s) => s === "Active" ? '<span class="badge text-bg-success">Active</span>' : s === "Stopped" ? '<span class="badge text-bg-danger">Stopped</span>' : '<span class="badge text-bg-secondary">No login</span>';
async function mgrCredsModal(r, refresh) {
  const code = r.code;
  const email = r.loginEmail || repEmail(code);
  const uid = String(r.loginUid || "");
  const acc = uid ? await managerAccount(uid) : null;
  let pw = "", changed = false, caveat = "";
  if (acc) changed = acc.pwDefault === false;
  const stopped = acc ? acc.blocked === true : r.loginBlocked === true;
  const note = stopped ? "This account is stopped: it cannot sign in to the dashboard until you activate it again." : pw ? caveat || "Signs in to the dashboard with this code and password. He can change it from Settings whenever he wants." : changed ? "The password was changed by its owner, so the app does not know it. Use Reset password to give him a new one." : r.loginState === "existing" ? "This code already had a login with a password set earlier and it is not saved here. Use Reset password to give this manager a new password." : "No login is saved for this code yet. Use Reset password to create one.";
  modal(
    "Login details",
    `${loginBox(code, pw)}<div class="small text-secondary mt-3">${esc(note)}</div>
    <div class="small mt-2">${stateBadge(stopped ? "Stopped" : pw || changed || r.loginState === "existing" ? "Active" : "No login")}</div>`,
    {
      footer: `<button class="btn btn-soft px-3" id="mc-temp"><i class="bi bi-shuffle ms-1"></i> New temp password</button><button class="btn btn-soft px-3" id="mc-reset">Reset password</button><button class="btn btn-soft px-3" id="mc-stop">${stopped ? "Activate account" : "Stop account"}</button><button class="btn btn-gold px-4" data-bs-dismiss="modal">Done</button>`,
      onMount: (w, api) => {
        wireLoginBox(w);
        const rb = w.querySelector("#mc-reset"), sb = w.querySelector("#mc-stop"), tb = w.querySelector("#mc-temp");
        if (tb) tb.onclick = () => tempPwFlow(String(r.loginUid || ""), r.name, refresh, tb);
        if (rb) rb.onclick = async () => {
          rb.disabled = true;
          if (sb) sb.disabled = true;
          const out = await managerResetLogin(r, refresh);
          if (!out) {
            rb.disabled = false;
            if (sb) sb.disabled = false;
            return;
          }
          api.close();
          toast2(`New login for ${r.name}: ${out.loginCode}`, "ok", 9e3);
          mgrCredsModal({ ...r, ...out }, refresh);
        };
        if (sb) sb.onclick = async () => {
          sb.disabled = true;
          if (rb) rb.disabled = true;
          const ok = await managerSetStopped(r, !stopped, refresh);
          if (!ok) {
            sb.disabled = false;
            if (rb) rb.disabled = false;
            return;
          }
          api.close();
          toast2(stopped ? "Account activated" : "Account stopped", "ok");
          mgrCredsModal({ ...r, loginBlocked: !stopped }, refresh);
        };
      }
    }
  );
}
function showTempPw(name, pw) {
  modal(
    "Temporary password",
    `<div class="alert alert-warning py-2 mb-3">Shown once. Copy it now \u2014 the app does not save it anywhere.</div>
    <label class="form-label">Account</label><input class="form-control mb-2" readonly value="${esc(name || "")}">
    <label class="form-label">Temporary password</label>
    <div class="d-flex gap-2"><input class="form-control flex-grow-1" readonly id="tpw-val" value="${esc(pw)}" style="font-family:ui-monospace,monospace"><button type="button" class="btn btn-gold flex-shrink-0" id="tpw-copy"><i class="bi bi-clipboard ms-1"></i> Copy</button></div>
    <div class="small text-secondary mt-2">Send it to ${esc(name || "this account")} on WhatsApp. He must change it the first time he signs in.</div>`,
    { footer: `<button class="btn btn-soft px-4" data-bs-dismiss="modal">Done</button>` }
  );
  const btn = document.getElementById("tpw-copy");
  if (btn) btn.onclick = async () => {
    try {
      await navigator.clipboard.writeText(pw);
    } catch (e) {
      const i = document.getElementById("tpw-val");
      if (i) {
        i.select();
        try {
          document.execCommand("copy");
        } catch (x3) {
        }
      }
    }
    btn.innerHTML = `<i class="bi bi-check2 ms-1"></i> Copied`;
  };
}
async function tempPwFlow(uid, name, refresh, btn) {
  const id = String(uid || "");
  if (!id) {
    toast2("This record has no login account yet.", "err");
    return;
  }
  if (btn) btn.classList.add("is-busy");
  const out = await setTempPassword(id);
  if (btn) btn.classList.remove("is-busy");
  if (out.status === "not-configured") return blockedMsg("Deletion service is not set up", "The address of the service is empty in this build. Do the one-time setup steps, then upload <b>shared-firebase-config.js</b> with the address filled in.");
  if (out.status === "not-manager") return blockedMsg("Service refused", "The service did not accept this session as the general manager. Check that your profile role is <b>manager</b>.");
  if (out.status === "unauthorized") return blockedMsg("Service refused the session", "Sign out and sign in again, then try once more.");
  if (out.status !== "ok") {
    toast2("Could not set a new password. Try again.", "err");
    return;
  }
  setSessionPw(id, out.password);
  try {
    await markTempPassword(id);
  } catch (e) {
  }
  showTempPw(name, out.password);
  if (refresh) refresh();
}
async function empCredsModal(row2, u, refresh) {
  const login2 = employeeLogin(row2, collValues(state.reps), await loginPasswords().catch(() => /* @__PURE__ */ new Map()));
  modal(
    "Login",
    `${loginBox(row2.code, login2.password)}<div class="small text-secondary mt-3">${esc(login2.note)}</div>
    <div class="small mt-2">${stateBadge(login2.state)}</div>`,
    // v2.96: النافذة فيها الكود والباسورد و«Reset password» بس — إيقاف/تفعيل الدخول اتشال
    {
      footer: `<button class="btn btn-soft px-3" id="ld-def"><i class="bi bi-arrow-counterclockwise ms-1"></i> Default ${esc(DEFAULT_REP_PASSWORD)}</button><button class="btn btn-soft px-3" id="ld-temp"><i class="bi bi-shuffle ms-1"></i> New temp password</button><button class="btn btn-soft px-3" id="ld-newpw">${login2.password ? "Reset password" : "Create the login"}</button>
        <button class="btn btn-gold px-4" data-bs-dismiss="modal">Done</button>`,
      onMount: (w, api) => {
        wireLoginBox(w);
        const dfn = w.querySelector("#ld-def");
        if (dfn) dfn.onclick = async () => {
          if (!await confirmBox(`Reset the password of <b>${esc(row2.name)}</b> to the default <b>${esc(DEFAULT_REP_PASSWORD)}</b>? His current password stops working immediately.`, "Reset to default", true)) return;
          dfn.disabled = true;
          try {
            const rep2 = collValues(state.reps).find((r) => normCode(r.code) === normCode(row2.code)) || null;
            if (rep2) await resetPin(rep2, DEFAULT_REP_PASSWORD);
            else await prepareRepLogin({ code: row2.code, name: row2.name, area: row2.area, employeeId: row2.id, pin: DEFAULT_REP_PASSWORD });
            toast2(`Password for ${row2.code} is now ${DEFAULT_REP_PASSWORD}`, "ok", 12e3);
            api.close();
            refresh();
          } catch (e) {
            dfn.disabled = false;
            toast2(errText(e), "err");
          }
        };
        const b = w.querySelector("#ld-newpw");
        if (b) b.onclick = () => {
          api.close();
          passwordModal(row2, u, refresh);
        };
        const tb = w.querySelector("#ld-temp");
        if (tb) tb.onclick = () => tempPwFlow(String(u && (u.authUid || u.id) || row2.id || ""), row2.name, refresh, tb);
      }
    }
  );
}
async function managerResetLogin(rec, refresh) {
  const name = String(rec.name || "").trim();
  const code = String(rec.code || "").trim();
  const pw = defaultPassword(name);
  const res = await attachManagerLogin({ name, code, password: pw }).catch(() => ({ state: "error" }));
  if (res.state !== "created" && res.state !== "reused") return null;
  const oldUid = String(rec.loginUid || "");
  const saved = await saveManagerLogin(rec.id, { email: res.email || "", loginCode: code, ...res }).then(() => true).catch(() => false);
  if (!saved) return null;
  if (oldUid && oldUid !== res.uid) await retireManagerProfile(oldUid, res.uid);
  if (refresh) refresh();
  return { loginCode: code, loginEmail: res.email || "", loginState: res.state, loginUid: String(res.uid || ""), loginError: "", loginBlocked: false };
}
async function managerSetStopped(rec, stopped, refresh) {
  const uid = String(rec.loginUid || "");
  if (!uid) return false;
  const ok = await setManagerLoginBlocked(uid, stopped).then(() => true).catch(() => false);
  if (!ok) return false;
  await setManagerLoginFlag(rec.id, stopped).catch(() => {
  });
  if (refresh) refresh();
  return true;
}
function passwordModal(row2, rep, refresh) {
  const pw = defaultPassword(row2.name);
  const isNew = !rep;
  modal(isNew ? "Create the login" : "Reset password", `<p class="small text-secondary mb-2">${isNew ? `A login account is created for <b>${esc(row2.name)}</b> with this password.` : `A new password for <b>${esc(row2.name)}</b>. The old one stops working immediately.`}</p>
    <label class="form-label">Code</label><input class="form-control mb-2" readonly value="${esc(row2.code)}">
    <label class="form-label">Password</label><input id="np-pw" class="form-control" value="${esc(pw)}">
    <div class="small text-secondary mt-2">Give them this code and password. They can change it from their own screen whenever they want.</div>
    <div id="np-msg" class="mt-2"></div>`, {
    footer: `<button class="btn btn-soft px-3" data-bs-dismiss="modal">Cancel</button><button class="btn btn-gold px-4" id="np-ok">${isNew ? "Create" : "Reset"}</button>`,
    onMount: (w, api) => {
      const ok = w.querySelector("#np-ok");
      ok.onclick = async () => {
        const val3 = String(w.querySelector("#np-pw").value || "").trim();
        const m = w.querySelector("#np-msg");
        if (val3.length < PASSWORD_MIN) {
          m.innerHTML = `<div class="alert alert-danger py-2 mb-0">The password must be at least ${PASSWORD_MIN} characters.</div>`;
          return;
        }
        ok.disabled = true;
        try {
          if (rep) await resetPin(rep, val3);
          else await prepareRepLogin({ code: row2.code, name: row2.name, area: row2.area, employeeId: row2.id, pin: val3 });
          const body = w.querySelector(".modal-body");
          if (body) body.innerHTML = `<div class="alert alert-success py-2 mb-3">${isNew ? "The login is created." : "The new password is set. The old one stopped working now."}</div>${loginBox(row2.code, val3)}<div class="small text-secondary mt-3">Hand this to ${esc(row2.name)}. They can change it from their own screen whenever they want.</div>`;
          try {
            wireLoginBox(w);
          } catch (e) {
          }
          const f4 = w.querySelector(".modal-footer");
          if (f4) f4.innerHTML = `<button class="btn btn-gold px-4" data-bs-dismiss="modal">Done</button>`;
          toast2(`${isNew ? "Login created" : "New password"} for ${row2.code}: ${val3}`, "ok", 9e3);
          refresh();
        } catch (e) {
          m.innerHTML = `<div class="alert alert-danger py-2 mb-0">${esc(errText(e))}</div>`;
          ok.disabled = false;
        }
      };
    }
  });
}
async function managerLogin2(rec, f4, refresh) {
  const pw = f4.pw || defaultPassword(f4.name);
  const code = String(rec.code || f4.code || "").trim();
  const res = await attachManagerLogin({ name: f4.name, code, password: pw }).catch(() => ({ state: "error" }));
  await saveManagerLogin(rec.id, { email: res.email || "", loginCode: code, ...res }).catch(() => {
  });
  if (refresh) refresh();
  return { ...res, loginCode: code, email: res.email || "", pw };
}
function repsUnderManager(r, uidArg) {
  const uid = String(uidArg || r && r.loginUid || "");
  if (uid) return collValues(state.reps).filter((x3) => String(x3.managerId || "") === uid).length;
  const nm = String(r && r.name || "").trim();
  return (asArray(ff.employees)).filter((e) => String(e.manager || "").trim() === nm).length;
}
var uidCache = /* @__PURE__ */ new Map();
async function uidOf(code) {
  const k = String(code || "");
  if (!k) return "";
  if (uidCache.has(k)) return uidCache.get(k);
  let u = "";
  try {
    u = await managerUidByCode(k);
  } catch (e) {
    u = "";
  }
  if (u) uidCache.set(k, u);
  return u;
}
function ffPeoplePage(kind) {
  const isMgr = kind === "managers";
  const label = isMgr ? "Managers" : "Employees";
  const one = isMgr ? "manager" : "employee";
  const titles = TITLES[kind];
  return {
    title: label,
    render(host) {
      startFF();
      const draw3 = async () => {
        if (!ffReady(kind)) {
          host.innerHTML = pageHead(label, "") + skeleton(3);
          return;
        }
        const err = ffError(kind);
        const rows2 = (ff[kind] || []).filter((r) => kind !== "employees" || inScope(r));
        const mgrUid = /* @__PURE__ */ new Map();
        if (kind === "managers") {
          for (const r of rows2) {
            let u = String(r.loginUid || "");
            if (!u) {
              try {
                u = await uidOf(r.code);
              } catch (e) {
                u = "";
              }
            }
            mgrUid.set(r.id, u);
          }
        }
        const devs = kind === "managers" ? /* @__PURE__ */ new Map() : deviceHistory(state.visits || []);
        const teams = ff.teams.map((t3) => t3.name).filter(Boolean);
        const mgrs = currentManagerProfiles(ff.managers.map((m) => ({ ...m, uid: m.id, role: "manager" }))).map((m) => m.name);
        const repOf = (r) => {
          const c = normCode(r.code), lc = normCode(r.loginCode || "");
          const all = collValues(state.reps);
          return lc && all.find((u) => normCode(u.loginCode || "") === lc) || all.find((u) => normCode(u.code) === c) || null;
        };
        const isAdmin3 = state.me?.role !== "supervisor";
        host.innerHTML = pageHead(
          label,
          isMgr ? "Saving a manager record creates his sign-in account automatically; his team is set from the Team button on his row." : "",
          `${lvClearBtn()}${isAdmin3 ? `<button class="btn btn-soft" id="ff-export" title="Export the logins list to Excel" aria-label="Export the logins list to Excel" style="padding-inline:10px"><i class="bi bi-file-earmark-excel-fill" style="color:#1D6F42" aria-hidden="true"></i></button>` : ""}${reportButtons("ffl")}<button class="btn btn-gold px-3" id="ff-add"><i class="bi bi-plus-lg ms-1"></i> Add ${one}</button>`
        ) + (err ? `<div class="alert alert-danger">${esc(errText(err))}</div>` : "")
          + (!isMgr ? (() => {
            const mgrList7 = currentManagerProfiles((asArray(ff.managers)).map((m) => ({ ...m, uid: m.id, role: "manager" })));
            const unlinked = rows2.filter((r) => {
              const u3 = repOf(r);
              return !(u3 && S5(u3.managerId)) && !S5(r.managerCode);
            });
            if (!unlinked.length) return "";
            return `<div class="alert alert-warning py-2 small"><i class="bi bi-exclamation-triangle"></i> <b>${unlinked.length}</b> employee${unlinked.length === 1 ? "" : "s"} without a manager \u2014 link them from the Manager button on the manager's row (or the Manager field when editing the employee).</div>`;
          })() : "")
          + `<div class="card-x">
              <div class="lvfilters">
                <input class="form-control lvsearch ff-q" type="search" placeholder="Search name, code or anything\u2026">
                <span class="lvhint ms-auto">${rows2.length} record${rows2.length === 1 ? "" : "s"}</span>
              </div>
              ${bulkBar()}
              <div class="table-responsive"><table class="table align-middle ff-tbl mb-0"><thead><tr>
                <th class="bulk-td"></th><th>Full name</th><th>Code</th><th>Job title</th><th>Team</th>${isMgr ? "" : "<th>Manager</th>"}<th>Area</th><th>Last devices</th><th>Hiring date</th><th>Leave balance</th><th></th>
              </tr></thead><tbody>${rows2.length ? rows2.map((r) => {
          const u = isMgr ? null : repOf(r);
          const off2 = !isMgr && isStopped(u);
          const teamN = isMgr ? repsUnderManager(r, mgrUid.get(r.id) || "") : 0;
          return `<tr data-q="${esc([r.name, r.code, r.title, r.team, r.manager, r.area, r.hiredAt].join(" "))}">
                ${bulkCell(esc(r.id))}
                <td><b>${esc(r.name)}</b>${isMgr ? ` <span class="badge-soft b-gold" title="Reps reporting to this manager">${teamN} rep${teamN === 1 ? "" : "s"}</span>` : ""}${off2 ? ' <span class="badge text-bg-danger">Stopped</span>' : ""}</td>
                <td><span class="ff-code">${esc(displayCode(r.code))}</span></td>
                <td><span class="ff-tag">${esc(r.title)}</span></td>
                <td>${esc(r.team || "\u2014")}</td>${isMgr ? "" : `
                <td>${(() => {
            const u2 = isMgr ? null : repOf(r);
            const linked = !!(u2 && S5(u2.managerId)) || !!S5(r.managerCode);
            const nm = linked ? mgrNameForRep(r, asArray(ff.managers)) : "";
            if (linked && nm) return `<span class="ff-tag">${esc(nm)}</span>`;
            const old2 = S5(r.managerName) || S5(r.manager);
            return `<span class="badge-soft b-danger" title="No managerId on this employee - link him from the Team button on his manager's row">No manager linked</span>${old2 ? ` <span class="text-secondary small">(${esc(old2)})</span>` : ""}`;
          })()}</td>`}
                <td>${esc(r.area || "\u2014")}</td>
                <td>${(() => {
            const dh = devs.get((repOf(r) || {}).id) || devs.get(r.id) || [];
            if (!dh.length) return '<span class="text-secondary">\u2014</span>';
            const first = dh.slice(0, 2).map((d) => `<div class="dev-cell" dir="ltr">${esc(d.label)}</div><div class="dev-when">${esc(fmtShortDate(new Date(d.last).toISOString().slice(0, 10)))}${d.count > 1 ? ` · ${d.count} visits` : ""}</div>`).join("");
            const more = dh.length > 2 ? `<div class="dev-when">+${dh.length - 2} more device${dh.length - 2 === 1 ? "" : "s"}</div>` : "";
            return first + more;
          })()}</td>
                <td>${esc(r.hiredAt || "\u2014")}</td>
                <td>${(() => {
            const map2 = state.branding?.leaveBalances || {};
            const cands = [r.code, displayCode(r.code), normCode(r.code), String(r.code || "").toUpperCase()].filter(Boolean);
            let val3;
            for (const c of cands) {
              const hit = map2[c];
              if (hit !== void 0 && hit !== null && hit !== "") {
                val3 = hit;
                break;
              }
            }
            let isDefault = false;
            if (val3 === void 0) {
              const def = leaveDefaultDays(isMgr || /manager/i.test(S6(r.role) + " " + S6(r.title)));
              if (def != null) {
                val3 = def;
                isDefault = true;
              }
            }
            return val3 === void 0 || val3 === null || val3 === "" ? '<span class="text-secondary">\u2014</span>' : `<span class="ff-code${isDefault ? " ff-default" : ""}"${isDefault ? ' title="Default balance from the settings (no balance set for this employee)"' : ""}>${esc(String(val3))}</span>`;
          })()}</td>
                <td class="text-nowrap text-end">${isMgr ? `<button class="btn btn-team btn-sm" data-team="${esc(mgrUid.get(r.id) || "")}" data-mid="${esc(r.id)}" title="Team: pick the reps who report to this manager (${teamN})"><i class="bi bi-people-fill"></i><span class="tm-n">${teamN}</span></button><button class="btn btn-soft btn-sm" data-creds="${esc(r.id)}" title="Login details"><i class="bi bi-key"></i></button>` : ``}<button class="btn btn-soft btn-sm" data-edit="${esc(r.id)}" title="Edit"><i class="bi bi-pencil"></i></button>
                  <button class="btn btn-soft btn-sm text-danger" data-del="${esc(r.id)}" title="Delete"><i class="bi bi-trash"></i></button></td>
              </tr>`;
        }).join("") : `<tr><td colspan="10"><div class="empty"><i class="bi bi-people"></i>No ${one} records yet.</div></td></tr>`}</tbody></table></div>
            </div>`;
        wireReport(host, "ffl", { title: label, name: label, filename: `${kind}-${(/* @__PURE__ */ new Date()).toISOString().slice(0, 10)}.xlsx`, meta: () => [`${rows2.length} records`] });
        const q2 = host.querySelector(".ff-q");
        if (q2) q2.oninput = () => {
          const v = norm5(q2.value);
          host.querySelectorAll("tbody tr[data-q]").forEach((tr) => {
            tr.style.display = norm5(tr.getAttribute("data-q")).indexOf(v) >= 0 ? "" : "none";
          });
        };
        const add = host.querySelector("#ff-add");
        if (add) add.onclick = () => form4(null, teams, mgrs, draw3);
        const exp = host.querySelector("#ff-export");
        if (exp) exp.onclick = async () => {
          exp.disabled = true;
          try {
            const users = collValues(state.reps);
            const pwMap = await loginPasswords();
            const empRows = employeeRows(asArray(ff.employees), users, pwMap);
            const accounts = await managerAccounts();
            const mgrRows = managerRows(asArray(ff.managers), accounts, pwMap);
            const emp = loginSummary(empRows), mgr = loginSummary(mgrRows);
            const empOut = empRows, mgrOut = mgrRows;
            const emp2 = loginSummary(empOut), mgr2 = loginSummary(mgrOut);
            const written = await exportParts({
              dir: "ltr",
              filename: `SernovaTrack-logins-${(/* @__PURE__ */ new Date()).toLocaleDateString("en-CA")}.xlsx`,
              parts: [{ name: "Employees", headers: LOGIN_HEADERS, rows: stripMeta(empOut) }, { name: "Managers", headers: LOGIN_HEADERS, rows: stripMeta(mgrOut) }]
            });
            const tempCount = [...sessionPw.values()].filter(Boolean).length;
            toast2(`Logins exported: ${emp2.total + mgr2.total} records · ${tempCount ? `${tempCount} temporary password${tempCount === 1 ? "" : "s"} in the \u201C\u0628\u0627\u0633\u0648\u0631\u062F \u0645\u0624\u0642\u062A\u201D column` : "no temporary passwords in this session (press New temp password on a row first)"}${written === "csv" ? " · CSV (the Excel library did not load)" : ""}`, "ok", 12e3);
          } catch (e) {
            toast2(errText(e) || "Could not export the logins", "err", 8e3);
          } finally {
            exp.disabled = false;
          }
        };
        host.querySelectorAll("[data-team]").forEach((b) => {
          b.onclick = () => {
            const uid = b.getAttribute("data-team");
            const r = rows2.find((x3) => x3.id === b.getAttribute("data-mid"));
            if (!uid) {
              toast2("This manager has no login yet. Open Login details and create one first.", "err");
              return;
            }
            teamModal(uid, r && r.name || "", draw3);
          };
        });
        host.querySelectorAll("[data-creds]").forEach((b) => {
          b.onclick = () => {
            const r = rows2.find((x3) => x3.id === b.getAttribute("data-creds"));
            if (r) mgrCredsModal(r, draw3);
          };
        });
        host.querySelectorAll("[data-edit]").forEach((b) => {
          b.onclick = () => form4(rows2.find((r) => r.id === b.getAttribute("data-edit")), teams, mgrs, draw3);
        });
        wireBulk(host, async (ids) => {
          if (!await confirmBox(`Delete ${ids.length} selected record${ids.length === 1 ? "" : "s"}?<br><span class="small">Records still referenced by others are skipped.</span>`, "Delete", true)) {
            draw3();
            return;
          }
          let done = 0, skipped = 0;
          const beforeBulk = ffRemoveMany(kind, ids);
          draw3();
          for (const id of ids) {
            try {
              await deleteEmployee(kind, id);
              done += 1;
            } catch (e) {
              skipped += 1;
            }
          }
          if (skipped) {
            ffRevert(kind, beforeBulk);
          }
          toast2(`Deleted ${done}${skipped ? `, skipped ${skipped}` : ""}`, skipped ? "inf" : "ok");
          draw3();
        });
        host.querySelectorAll("[data-del]").forEach((b) => {
          b.onclick = async () => {
            const r = rows2.find((x3) => x3.id === b.getAttribute("data-del"));
            if (!r) return;
            if (kind === "managers") {
              if (!ffReady("employees")) return blockedMsg("Cannot check references", "Employee records are still loading. Try again in a moment.");
              const used = managerUsers(r.name);
              if (used.length) return blockedMsg("Cannot delete manager", `<b>${esc(r.name)}</b> is named by ${used.length} employee record${used.length === 1 ? "" : "s"}. Update them first.`);
            }
            const acc = isMgr ? null : repOf(r);
            const removes = isMgr ? "his manager record, his team and his login account" : acc ? "his employee record, his visits, his plans and his login account" : "his employee record";
            if (!await confirmBox(`Delete ${one} <b>${esc(r.name)}</b> (${esc(r.code)})?<br><span class="small">This removes ${removes}. It cannot be undone.</span>`, "Delete", true)) return;
            b.disabled = true;
            const beforeDel = ffRemove(kind, r.id);
            draw3();
            try {
              let res = null;
              if (isMgr) {
                const uid = String(mgrUid.get(r.id) || "");
                if (uid) res = await deleteSupervisor(uid);
              } else if (acc) {
                res = await removeRepAccount(acc, { withData: true });
              }
              await deleteEmployee(kind, r.id);
              const warn = authWarnText(res && res.auth);
              if (warn) toast2(`${isMgr ? "Manager" : "Employee"} deleted \u2014 but ${warn}`, "inf", 14e3);
              else toast2(`${isMgr ? "Manager" : "Employee"} deleted with the login account`, "ok");
              draw3();
            } catch (e) {
              b.disabled = false;
              ffRevert(kind, beforeDel);
              draw3();
              const m = e.message || errText(e);
              if (/^Cannot|still loading|still has reps/.test(m)) blockedMsg("Cannot delete", esc(m));
              else toast2(m, "err");
            }
          };
        });
      };
      draw3();
      const off = onFF(draw3);
      this._off = off;
    },
    destroy() {
      if (this._off) this._off();
    }
  };
  async function form4(row2, teams, mgrs, refresh) {
    const isEdit = !!row2;
    let code = row2 ? row2.code : nextCode(kind);
    if (!row2 && kind === "managers") {
      try {
        code = await nextManagerCode();
      } catch (e) {
      }
    }
    if (!row2 && kind === "employees") {
      try {
        code = await nextEmployeeCode();
      } catch (e) {
        console.warn("employee code", e);
      }
    }
    const body = `<div class="ff-gap"></div>
      <div class="row g-3">
        <div class="col-12 col-md-6"><label class="form-label">Full name</label><input class="form-control" id="ff-name" placeholder="e.g. Ahmed Abdallah" value="${esc(row2 ? row2.name : "")}"></div>
        <div class="col-12 col-md-6"><label class="form-label">Code (auto)</label><input class="form-control" id="ff-code" readonly value="${esc(code)}"></div>
        <div class="col-12"><label class="form-label">Job title</label>${comboHtml(titles, "Search job title", "")}</div>
      </div>
      <div class="ff-gap"></div>
      <div class="row g-3">
        <div class="col-12 col-md-6"><label class="form-label">Team</label>${comboHtml(teams, "Search team", "", { text: "No teams yet", btn: "Add team", act: "team" })}</div>
        ${isMgr ? "" : `<div class="col-12 col-md-6"><label class="form-label">Manager</label>${comboHtml(mgrs, "Search manager", "", { text: "No managers yet", btn: "Add manager", act: "manager" })}</div>`}
        <div class="col-12 col-md-6"><label class="form-label">Area</label><input class="form-control" id="ff-area" placeholder="e.g. Dahar" value="${esc(row2 ? row2.area : "")}"></div>
        <div class="col-12 col-md-6"><label class="form-label">Hiring date</label>${dateHtml()}</div>
      </div>
`;
    modal(`${isEdit ? "Edit" : "Add"} ${one}`, body, {
      size: "modal-lg",
      footer: `<button class="btn btn-soft px-3" data-bs-dismiss="modal">Cancel</button><button class="btn btn-gold px-4" id="ff-save">Save</button>`,
      onMount: (w, api) => {
        const combosLive = w.querySelectorAll(".ff-combo");
        const teamBox = combosLive[1];
        const mgrBox = isMgr ? null : combosLive[2];
        const refreshLists = () => {
          if (teamBox && teamBox._ffSetItems) {
            teamBox._ffSetItems((asArray(ff.teams)).map((t3) => t3.name));
            teamBox._ffRepaint();
          }
          if (mgrBox && mgrBox._ffSetItems) {
            mgrBox._ffSetItems(currentManagerProfiles(ff.managers.map((m) => ({ ...m, uid: m.id, role: "manager" }))).map((m) => m.name));
            mgrBox._ffRepaint();
          }
        };
        w.addEventListener("ff:empty-action", (ev) => {
          if (ev.detail === "team") openTeamForm(refreshLists);
          else if (ev.detail === "manager") {
            location.hash = "#/managers";
          }
        });
        const offLists = onFF(refreshLists);
        w.addEventListener("hidden.bs.modal", offLists);
        if (row2) {
          const combos = w.querySelectorAll(".ff-combo");
          const setC = (el, v) => {
            if (!el) return;
            el.querySelector(".ff-in").value = v || "";
            el.dataset.value = v || "";
          };
          setC(combos[0], row2.title);
          setC(combos[1], row2.team);
          if (!isMgr) {
            const rowLive = repsList().find((x5) => String(x5.empId) === String(row2.id)) || row2;
            setC(combos[2], mgrNameForRep(rowLive, currentManagerProfiles((asArray(ff.managers)).map((m) => ({ ...m, uid: m.id, role: "manager" })))));
          }
          const d = w.querySelector(".ff-din");
          if (d) {
            d.value = row2.hiredAt || "";
            w.querySelector(".ff-date").dataset.value = row2.hiredAt || "";
          }
        }
        wireFF(w);
        $("#ff-save", w).onclick = async () => {
          const b = $("#ff-save", w);
          b.disabled = true;
          const combos = w.querySelectorAll(".ff-combo");
          const f4 = {
            name: val(w, "#ff-name"),
            code: val(w, "#ff-code"),
            title: combos[0] ? combos[0].dataset.value || combos[0].querySelector(".ff-in").value : "",
            team: combos[1] ? combos[1].dataset.value || combos[1].querySelector(".ff-in").value : "",
            manager: !isMgr && combos[2] ? combos[2].dataset.value || combos[2].querySelector(".ff-in").value : "",
            area: val(w, "#ff-area"),
            hiredAt: w.querySelector(".ff-date").dataset.value || val(w, ".ff-din")
          };
          // 6.166: المدير بيتخزن بالـid والكود والاسم، مش نص حر
          if (!isMgr) {
            const mgrName = S5(f4.manager).trim();
            const mgrList4 = currentManagerProfiles((asArray(ff.managers)).map((m) => ({ ...m, uid: m.id, role: "manager" })));
            const hit4 = mgrName ? mgrList4.find((m) => mgrKeyOf(m.name) === mgrKeyOf(mgrName)) : null;
            f4.managerName = mgrName;
            f4.managerId = hit4 ? S5(hit4.loginUid || hit4.uid || hit4.id) : "";
            f4.managerCode = hit4 ? S5(hit4.code) : "";
            if (mgrName && !hit4) toast2("That manager name does not match a manager record, so no link was saved. Pick the manager from the list.", "err", 8e3);
          }
          if (!f4.name) {
            toast2("Full name is required", "err");
            b.disabled = false;
            return;
          }
          if (!f4.title) {
            toast2("Job title is required", "err");
            b.disabled = false;
            return;
          }
          if (!f4.hiredAt) {
            toast2("Hiring date is required", "err");
            b.disabled = false;
            return;
          }
          if (!isEdit) {
            f4.pw = defaultPassword(f4.name);
          }
          api.close();
          const makeLogin = () => createRep({ name: f4.name, code: f4.code, pin: f4.pw || defaultPassword(f4.name), area: f4.area, phone: "" });
          if (isEdit) toast2("Saved", "ok");
          else if (!isMgr) credsBox(f4.name, f4.code, isMgr, f4.pw);
          const recId = row2 ? row2.id : newRecordId(kind);
          const before = ffUpsert(kind, { id: recId, ...f4 });
          refresh();
          saveEmployee(kind, f4, row2 ? row2.id : null, { id: recId }).then((rec) => {
            if (isEdit) return null;
            if (isMgr) return managerLogin2(rec, f4, refresh).then((r) => {
              if (r.state === "created" || r.state === "reused") credsBox(f4.name, f4.code, true, r.pw, { ready: true });
            });
            return makeLogin().then(() => credsStatus(true)).catch(() => credsStatus(false));
          }).catch((e) => {
            ffRevert(kind, before);
            refresh();
            toast2(errText(e) || e.message, "err", 8e3);
          });
        };
      }
    });
  }
}
var dash_page_ffpeople_default = ffPeoplePage("employees");

// dash-page-applog.js
init_shared_fb();
var delMany = async (ids) => {
  const list3 = ids.filter(Boolean);
  for (let i = 0; i < list3.length; i += 400) {
    const b = wqBatch(db);
    list3.slice(i, i + 400).forEach((id) => b.delete((0, shared_fb_exports.doc)(db, "appSessions", id)));
    await b.commit();
  }
};
var clearAllLog = async () => {
  let gone = 0;
  for (let round = 0; round < 40; round++) {
    const s = await srvDocs((0, shared_fb_exports.query)((0, shared_fb_exports.collection)(db, "appSessions"), (0, shared_fb_exports.limit)(400)));
    const ids = s.docs.map((d) => d.id);
    if (!ids.length) break;
    await delMany(ids);
    gone += ids.length;
    if (ids.length < 400) break;
  }
  return gone;
};
var ROLE = { manager: "General manager", supervisor: "Team manager", rep: "Rep" };
var ROLE_CLS = { manager: "b-gold", supervisor: "b-navy", rep: "b-secondary" };
var x2 = { q: "", period: "all", role: "" };
var tsOf2 = (r) => {
  const t3 = r && r.at;
  try {
    if (t3 && typeof t3.toDate === "function") return t3.toDate().getTime();
    if (t3 && typeof t3.seconds === "number") return t3.seconds * 1e3;
    return t3 ? new Date(t3).getTime() || 0 : 0;
  } catch (e) {
    return 0;
  }
};
var dayOf2 = (ms2) => new Date(ms2).toLocaleDateString("en-GB", { day: "2-digit", month: "2-digit", year: "numeric" });
var timeOf2 = (ms2) => new Date(ms2).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit", hour12: true });
var cols = [
  {
    t: "Name",
    render: (r) => `<div class="fw-semibold">${esc(r.name || "\u2014")}</div><div class="small text-secondary"><span class="badge-soft ${ROLE_CLS[String(r.role || "")] || "b-secondary"}">${esc(ROLE[String(r.role || "")] || String(r.role || ""))}</span> ${esc(r.code || "")}</div>`,
    val: (r) => String(r.name || "").toLowerCase()
  },
  {
    t: "When",
    descFirst: true,
    render: (r) => r._ts ? `<div dir="ltr" class="fw-semibold">${esc(timeOf2(r._ts))}</div><div class="small text-secondary">${esc(dayOf2(r._ts))}</div>` : `<span class="text-secondary">\u2014</span>`,
    val: (r) => r._ts || 0
  },
  {
    t: "Phone",
    render: (r) => {
      const sys2 = [r.os, r.appVer].filter(Boolean).join(" \u00b7 ");
      if (!sys2) return `<span class="text-secondary small">Not recorded</span>`;
      return `<span class="dev-model" dir="ltr">${esc(sys2)}</span>` + (r._newDevice ? ` <span class="badge-soft b-danger" title="Different phone from this person's previous sign-in">New device</span>` : "");
    },
    val: (r) => [r.os, r.appVer].filter(Boolean).join(" ")
  },
  {
    t: "System",
    render: (r) => r.os ? `<span dir="ltr">${esc(r.os)}</span>` : `<span class="text-secondary">\u2014</span>`,
    val: (r) => String(r.os || "")
  },
  {
    t: "App version",
    render: (r) => r.appVer ? `<span class="dev-os" dir="ltr">${esc(String(r.appVer))}</span>` : `<span class="text-secondary">\u2014</span>`,
    val: (r) => String(r.appVer || "")
  },
  {
    t: "From",
    render: (r) => String(r.surface || "") === "dashboard" ? `<span class="badge-soft b-navy">Dashboard</span>` : `<span class="badge-soft b-gold">Mobile app</span>`,
    val: (r) => String(r.surface || "app")
  }
];
var dash_page_applog_default = {
  title: "App sign-ins",
  async render(host) {
    if (host.dataset.built === "1") return;
    host.dataset.built = "1";
    host.innerHTML = skeleton(4);
    let rows2 = [];
    let err = "";
    try {
      const s = await srvDocs((0, shared_fb_exports.query)((0, shared_fb_exports.collection)(db, "appSessions"), (0, shared_fb_exports.orderBy)("at", "desc"), (0, shared_fb_exports.limit)(500)));
      rows2 = s.docs.map((d) => ({ id: d.id, ...d.data() || {} }));
    } catch (e) {
      err = String(e && (e.code || e.message) || e);
    }
    if (err) {
      host.innerHTML = `<div class="card-x"><div class="d-flex justify-content-between align-items-center flex-wrap gap-2"><div><h6 class="text-danger mb-1">Could not load the sign-ins</h6><div class="small text-secondary">${esc(err)}</div></div><div class="d-flex gap-2">${reportButtons("apl")}</div></div></div>`;
      wireReport(host, "apl", { title: "App sign-ins", name: "App sign-ins", filename: `app-signins-${(/* @__PURE__ */ new Date()).toISOString().slice(0, 10)}.xlsx`, meta: () => ["No records loaded"] });
      return;
    }
    rows2 = rows2.map((r) => ({ ...r, _ts: tsOf2(r) })).sort((a, b) => a._ts - b._ts);
    const lastDevice = /* @__PURE__ */ new Map();
    for (const r of rows2) {
      const id = String(r.deviceId || "");
      const prev = lastDevice.get(String(r.uid || ""));
      r._newDevice = !!(id && prev && prev !== id);
      if (id) lastDevice.set(String(r.uid || ""), id);
    }
    rows2.reverse();
    const now = Date.now();
    const fromOf = (p) => p === "today" ? (/* @__PURE__ */ new Date()).setHours(0, 0, 0, 0) : p === "7" ? now - 7 * 864e5 : p === "30" ? now - 30 * 864e5 : 0;
    const people = new Set(rows2.map((r) => String(r.uid || r.name || ""))).size;
    const today2 = rows2.filter((r) => r._ts >= (/* @__PURE__ */ new Date()).setHours(0, 0, 0, 0)).length;
    const last2 = rows2[0];
    host.innerHTML = pageHead("App sign-ins", "", `${lvClearBtn()}<span class="badge-soft b-gold" id="al-n">${rows2.length} sign-ins</span><span class="badge-soft b-navy" id="al-today">${today2} today</span><span class="badge-soft b-secondary" id="al-people">${people} people</span>${reportButtons("apl")}`)
      + `${last2 && last2._ts ? `<div class="lvhint mb-2">Last sign-in: <b>${esc(last2.name || "\u2014")}</b> · ${esc(dayOf2(last2._ts))} ${esc(timeOf2(last2._ts))}</div>` : ""}`
      + `<div class="card-x"><div class="lvfilters no-print">
        <div style="flex:2;min-width:220px"><label class="small text-secondary">Search (name / code / phone)</label><input id="al-q" class="form-control" placeholder="Type a name, code or phone model" value="${esc(x2.q)}"></div>
        ${lvCombo("al-period", "Period", 180)}
        ${lvCombo("al-role", "Role", 190)}
        <div class="ms-auto"><label class="small text-secondary d-block">&nbsp;</label><button type="button" class="btn btn-soft btn-sm text-danger" id="al-clear"><i class="bi bi-trash ms-1"></i> Clear the whole log</button></div>
      </div>
      <div id="al-tbl"></div></div>`;
    const tbl = host.querySelector("#al-tbl");
    const filtered = () => {
      const q2 = x2.q.trim().toLowerCase();
      const from = fromOf(x2.period);
      return rows2.filter((r) => {
        if (typeof inScope === "function" && !inScope(r)) return false;
        if (from && r._ts < from) return false;
        if (x2.role && String(r.role || "") !== x2.role) return false;
        if (!q2) return true;
        return [r.name, r.code, r.model, r.os, r.appVer].map((v) => String(v || "").toLowerCase()).join(" ").indexOf(q2) >= 0;
      });
    };
    const draw3 = () => {
      const list3 = filtered();
      if (!list3.length) {
        tbl.innerHTML = `<div class="text-secondary small py-4">${rows2.length ? "No sign-in matches this filter." : "No sign-ins recorded yet. The record starts from the next sign-in after this build and the rules file are uploaded."}</div>`;
        return;
      }
      dataTable(tbl, cols, list3, {
        pageSize: 25,
        sortIdx: 1,
        sortDir: -1,
        search: false,
        bulk: {
          noun: "sign-ins",
          one: "1 sign-in",
          confirmNoun: "sign-ins",
          warn: "Only the sign-in records are removed; the accounts themselves are not touched.",
          onDelete: async (picked) => {
            await delMany(picked.map((r) => r.id));
            const gone = new Set(picked.map((r) => r.id));
            rows2 = rows2.filter((r) => !gone.has(r.id));
            syncCounts();
          },
          reload: () => draw3()
        }
      });
    };
    draw3();
    const syncCounts = () => {
      const dayFrom = (/* @__PURE__ */ new Date()).setHours(0, 0, 0, 0);
      const n = host.querySelector("#al-n"), td = host.querySelector("#al-today"), pp = host.querySelector("#al-people");
      if (n) n.textContent = `${rows2.length} sign-ins`;
      if (td) td.textContent = `${rows2.filter((r) => r._ts >= dayFrom).length} today`;
      if (pp) pp.textContent = `${new Set(rows2.map((r) => String(r.uid || r.name || ""))).size} people`;
    };
    host.querySelector("#al-clear").onclick = async () => {
      const ok = await confirmBox(`Clear the whole sign-in log?<br><span class="small">Every sign-in record will be deleted (the ${rows2.length} shown and any older ones). Accounts and passwords are not touched. This cannot be undone.</span>`, "Clear all", true);
      if (!ok) return;
      const btn = host.querySelector("#al-clear");
      const old = btn.innerHTML;
      btn.disabled = true;
      btn.textContent = "Clearing\u2026";
      try {
        await clearAllLog();
        rows2 = [];
        syncCounts();
        draw3();
        toast2("The sign-in log is cleared", "ok");
      } catch (e) {
        toast2(errText(e), "err");
      } finally {
        btn.disabled = false;
        btn.innerHTML = old;
      }
    };
    host.querySelector("#al-q").oninput = (e) => {
      x2.q = e.target.value;
      draw3();
    };
    lvWireCombo(host, "al-period", [{ v: "today", label: "Today" }, { v: "7", label: "Last 7 days" }, { v: "30", label: "Last 30 days" }], (v) => {
      x2.period = v || "all";
      draw3();
    }, x2.period === "all" ? "" : x2.period);
    lvWireCombo(host, "al-role", [{ v: "rep", label: "Reps" }, { v: "manager", label: "General manager" }, { v: "supervisor", label: "Team managers" }], (v) => {
      x2.role = v;
      draw3();
    }, x2.role);
    wireReport(host, "apl", {
      title: "App sign-ins",
      sub: () => x2.period === "all" ? "All recorded sign-ins" : x2.period === "today" ? "Today" : `Last ${x2.period} days`,
      name: "App sign-ins",
      filename: `app-signins-${(/* @__PURE__ */ new Date()).toISOString().slice(0, 10)}.xlsx`,
      meta: () => [`${filtered().length} sign-ins`],
      getPart: () => partFromCols(cols, filtered(), "App sign-ins")
    });
  }
};

// dash-page-customers.js
var COLS = ["Name", "Type", "Specialty", "Area", "Governorate", "Brick", "Address", "Frequency", "Assigned to"];
var norm6 = (v) => String(v || "").toLowerCase().replace(/\s+/g, " ").trim();
var list2 = () => collValues(state.doctors).map((d) => {
  const emps = asArray(ff.employees);
  const acc = d.repId ? state.reps.get(d.repId) : null;
  const emp = d.employeeId && emps.find((e) => e.id === d.employeeId) || acc && emps.find((e) => normCode(e.code) === normCode(acc.code) && normCode(e.name) === normCode(acc.name)) || d.employeeCode && emps.find((e) => normCode(e.code) === normCode(d.employeeCode)) || null;
  const repName = emp ? emp.name || "" : "";
  const repCode = emp ? String(emp.code || "").toUpperCase() : "";
  const empId = emp ? emp.id : d.employeeId || "";
  return {
    id: d.id,
    key: d.key || d.id,
    name: d.name || "",
    type: d.type || "",
    specialty: d.specialty || "",
    specialties: Array.isArray(d.specialties) ? d.specialties : d.specialty ? String(d.specialty).split(" · ") : [],
    employeeName: d.employeeName || "",
    employeeCode: d.employeeCode || "",
    repId: d.repId || "",
    repName,
    repCode,
    empId,
    manager: mgrByEmp.get(String(empId || "")) || d.manager || "",
    repKey: empId ? "emp:" + empId : "",
    area: d.area || "",
    governorate: d.governorate || "",
    brick: d.brick || "",
    address: d.address || "",
    frequency: d.frequency || ""
  };
}).sort((a, b) => a.name.localeCompare(b.name, "en"));
var mgrByEmp = (() => {
  const m = /* @__PURE__ */ new Map();
  (repsList() || []).forEach((e) => {
    if (e && e.empId) m.set(String(e.empId), String(e.manager || ""));
  });
  return m;
})();
var q = { text: "", type: "", area: "", rep: "", mgr: "" };
var rowVals = (r) => [r.name, r.type, r.specialty, r.area, r.governorate, r.brick, r.address, r.frequency, r.repName || ""];
var exportVals = (r) => [r.name, r.type, r.specialty, r.area, r.governorate, r.brick, r.address, r.frequency, (r.repName || "") + (r.repCode ? ` (${r.repCode})` : "")];
var dash_page_customers_default = {
  title: "Doctors",
  render(host) {
    let shown = [];
    const draw3 = () => {
      if (!state.ready.doctors && !state.doctors.size) {
        host.innerHTML = pageHead("Doctors", "") + skeleton(2);
        return;
      }
      const all = list2();
      const types = [...new Set(all.map((r) => r.type).filter(Boolean))].sort();
      const areas = [...new Set(all.map((r) => r.area).filter(Boolean))].sort();
      const norm8 = (v) => String(v || "").toLowerCase().replace(/[\u064B-\u0652\u0640]/g, "").replace(/[أإآٱ]/g, "\u0627").replace(/ى/g, "\u064A").replace(/ة/g, "\u0647").replace(/\s+/g, " ").trim();
      const emps = repsList();
      const empById = /* @__PURE__ */ new Map();
      emps.forEach((e) => {
        if (e.empId) empById.set(String(e.empId), e);
      });
      const empOf2 = (r) => r.empId && empById.get(String(r.empId)) || null;
      const counts = /* @__PURE__ */ new Map();
      let oldCount = 0;
      let noneCount = 0;
      all.forEach((r) => {
        if (!r.repKey) {
          noneCount += 1;
          return;
        }
        const e = empOf2(r);
        if (e) counts.set(String(e.empId), (counts.get(String(e.empId)) || 0) + 1);
        else oldCount += 1;
      });
      const mgrNames = [...new Set(emps.map((e) => String(e.manager || "").trim()).filter(Boolean))].sort();
      const mgrItems = mgrNames.map((n2) => ({ v: n2, label: n2 }));
      // 6.192: اختيار المدير بيقصّر قائمة المندوبين على مناديبه بس (users.managerId)
      const mgrSel = q.mgr ? (state.managers || []).find((m) => mgrKeyOf(m.name) === mgrKeyOf(q.mgr)) : null;
      const empsInMgr = q.mgr ? emps.filter((e) => mgrSel ? repManagerMatch(e, mgrSel) : String(e.manager || "").trim() === String(q.mgr).trim()) : emps;
      const repItems = empsInMgr.filter((e) => e.empId && counts.get(String(e.empId))).map((e) => ({
        v: "emp:" + e.empId,
        label: e.name || "",
        sub: [e.code, `${counts.get(String(e.empId))} doctor${counts.get(String(e.empId)) === 1 ? "" : "s"}`].filter(Boolean).join(" · ")
      }));
      if (oldCount) repItems.push({ v: "__old", label: "Not linked to an employee", sub: `${oldCount} doctor${oldCount === 1 ? "" : "s"}` });
      if (noneCount) repItems.push({ v: "__none", label: "Unassigned", sub: `${noneCount} doctor${noneCount === 1 ? "" : "s"}` });
      if (q.rep && !repItems.some((i) => i.v === q.rep)) q.rep = "";
      const repLabel = q.rep ? (repItems.find((i) => i.v === q.rep) || {}).label || "" : "All reps";
      const matchRep = (r) => {
        if (!q.rep) return true;
        if (q.rep === "__none") return !r.repKey;
        if (q.rep === "__old") return !!r.repKey && !empOf2(r);
        const id = String(q.rep.slice(4));
        return !!(r.empId && String(r.empId) === id);
      };
      // 6.177: الدكتور مش شايل اسم المدير — بنربطه بمدير مندوبه. قبل كده أي اختيار مدير كان بيفضي الجدول.
      const mgrRepIds = /* @__PURE__ */ new Set();
      const mgrRepNames = /* @__PURE__ */ new Set();
      if (q.mgr) {
        emps.forEach((e) => {
          if (String(e.manager || "").trim() !== String(q.mgr)) return;
          if (e.empId) mgrRepIds.add(String(e.empId));
          [e.name, e.code].filter(Boolean).forEach((v2) => mgrRepNames.add(String(v2)));
        });
      }
      // 6.183: نفس قاعدة الربط — managerId على حساب المندوب
      const mgrRec = q.mgr ? (state.managers || []).find((m) => mgrKeyOf(m.name) === mgrKeyOf(q.mgr)) : null;
      const matchMgr = (r) => {
        if (!q.mgr) return true;
        if (!mgrRec) return false;
        const e = empOf2(r);
        if (e && repManagerMatch(e, mgrRec)) return true;
        const emp = r.empId ? emps.find((x4) => String(x4.empId) === String(r.empId)) : null;
        return !!(emp && repManagerMatch(emp, mgrRec));
      };
      shown = all.filter((r) => (!q.type || r.type === q.type) && (!q.area || r.area === q.area) && matchRep(r) && matchMgr(r));
      const LIMIT = 400;
      const rowHtml = (r) => `<tr data-q="${esc(rowVals(r).join(" "))}">
              ${bulkCell(esc(r.id))}
              <td><b>${esc(r.name)}</b></td>
              <td>${r.type ? `<span class="ff-tag">${esc(r.type)}</span>` : '<span class="text-secondary">\u2014</span>'}</td>
              <td>${(r.specialties && r.specialties.length ? r.specialties : r.specialty ? [r.specialty] : []).map((x3) => `<span class="ff-tag">${esc(x3)}</span>`).join(" ") || '<span class="text-secondary">\u2014</span>'}</td>
              <td>${esc(r.area)}</td>
              <td>${esc(r.governorate || "\u2014")}</td>
              <td>${esc(r.brick || "\u2014")}</td>
              <td>${esc(r.address || "\u2014")}</td>
              <td>${esc(r.frequency || "\u2014")}</td>
              <td>${r.repName ? `${esc(r.repName)} <span class="ff-code">${esc(r.repCode)}</span>` : '<span class="text-secondary">Unassigned</span>'}</td>
              <td class="text-nowrap text-end"><button class="btn btn-soft btn-sm" data-viewdoc="${esc(r.id)}" title="Details" aria-label="Details"><i class="bi bi-eye"></i></button><button class="btn btn-soft btn-sm" data-edit="${esc(r.id)}" title="Edit"><i class="bi bi-pencil"></i></button>
                <button class="btn btn-soft btn-sm text-danger" data-del="${esc(r.id)}" title="Delete"><i class="bi bi-trash"></i></button></td>
            </tr>`;
      host.innerHTML = pageHead(
        "Doctors",
        "",
        `${lvClearBtn()}<button class="btn btn-navy" id="cu-imp" title="Import from Excel" aria-label="Import from Excel" style="padding-inline:10px"><i class="bi bi-box-arrow-in-down" aria-hidden="true"></i></button>
         <button class="btn btn-soft" id="cu-exp" title="Export to Excel" aria-label="Export to Excel" style="padding-inline:10px"><i class="bi bi-file-earmark-excel-fill" style="color:#1D6F42" aria-hidden="true"></i></button>
         <button class="btn btn-soft" id="cu-tpl" title="Ready Excel template" aria-label="Ready Excel template" style="padding-inline:10px"><i class="bi bi-file-earmark-arrow-down" aria-hidden="true"></i></button>
         <button class="btn btn-soft" id="cu-print" title="Print / PDF" aria-label="Print / PDF" style="padding-inline:10px"><i class="bi bi-printer" aria-hidden="true"></i></button>
         <button class="btn btn-soft" id="cu-img" title="Report image" aria-label="Report image" style="padding-inline:10px"><i class="bi bi-image" aria-hidden="true"></i></button>`
      ) + `<div id="rep-band">${repBand(repOf(q.rep))}</div><div class="card-x">
            <div class="lvfilters">
              <input class="form-control lvsearch ff-q" id="cu-q" type="search" placeholder="Search name, code or anything\u2026" value="${esc(q.text)}">
              <span class="text-secondary small ms-auto" id="cu-count"></span>
            </div>
            <div class="lvfilters">
              ${picker({ id: "cu-type", cls: "cu-type-pk", items: types.map((t3) => ({ v: t3, label: t3 })), value: q.type, allLabel: "All types", placeholder: "Search type" })}
              ${picker({ id: "cu-area", cls: "cu-area-pk", items: areas.map((a) => ({ v: a, label: a })), value: q.area, allLabel: "All areas", placeholder: "Search area" })}
              ${picker({ id: "cu-mgr", cls: "cu-mgr-pk", items: mgrItems, value: q.mgr, allLabel: "All managers", placeholder: "Search manager" })}
              ${picker({ id: "cu-rep", cls: "cu-rep-pk", items: repItems, value: q.rep, allLabel: "All reps", placeholder: "Search rep name or code" })}
            </div>
            ${bulkBar()}
            <div class="table-responsive"><table class="table align-middle ff-tbl mb-0"><thead><tr>
              <th class="bulk-td"></th><th>Name</th><th>Type</th><th>Specialty</th><th>Area</th><th>Governorate</th><th>Brick</th><th>Address</th><th>Frequency</th><th>Assigned to</th><th></th>
            </tr></thead><tbody id="cu-tb"></tbody></table></div>
            <div class="text-secondary small mt-2" id="cu-note" hidden></div>
          </div>`;
      const inp = $("#cu-q", host);
      const renderRows = () => {
        const v = norm8(q.text);
        const list3 = shown.filter((r) => v === "" || norm8(rowVals(r).join(" ")).indexOf(v) >= 0);
        const cap2 = list3.slice(0, LIMIT);
        $("#cu-tb", host).innerHTML = cap2.length ? cap2.map(rowHtml).join("") : `<tr><td colspan="11"><div class="empty"><i class="bi bi-person-vcard"></i>${v ? "No records match the search." : "No records yet."}</div></td></tr>`;
        const c = $("#cu-count", host);
        if (c) c.textContent = `${list3.length} record${list3.length === 1 ? "" : "s"}`;
        const note = $("#cu-note", host);
        if (note) {
          note.hidden = list3.length <= LIMIT;
          note.textContent = list3.length > LIMIT ? `Showing first ${LIMIT} of ${list3.length}. Use the search to narrow the list.` : "";
        }
        wireBulk(host, doBulkDelete);
        wireRows();
      };
      inp.oninput = () => {
        q.text = inp.value;
        renderRows();
      };
      renderRows();
      bindPicker(host, "cu-type", (v) => {
        q.type = v || "";
        draw3();
      });
      bindPicker(host, "cu-area", (v) => {
        q.area = v || "";
        draw3();
      });
      bindPicker(host, "cu-mgr", (v) => {
        q.mgr = v || "";
        draw3();
      });
      bindPicker(host, "cu-rep", (v) => {
        q.rep = v || "";
        setRepBand(host, repOf(q.rep));
        draw3();
      });
      const doctorDetails = (r) => {
        if (!r) return;
        const visits = (state.visits || []).filter((v) => S6(v.doctorId) === S6(r.id) || S6(v.doctorName) === S6(r.name));
        const last = visits.slice().sort((a, b) => S6(b.dayKey).localeCompare(S6(a.dayKey)))[0];
        const pairs = [
          ["Type", r.type],
          ["Specialty", (r.specialties && r.specialties.length ? r.specialties.join(", ") : r.specialty) || ""],
          ["Area", r.area],
          ["Governorate", r.governorate],
          ["Brick", r.brick],
          ["Address", r.address],
          ["Frequency", r.frequency],
          ["Assigned to", r.repName ? `${r.repName}${r.repCode ? ` (${r.repCode})` : ""}` : "Unassigned"],
          ["Manager", r.manager || ""],
          ["Visits recorded", String(visits.length)],
          ["Last visit", last ? `${fmtDay2(last.dayKey)} · ${fmtTime(visitTime(last))}` : ""]
        ];
        modal(esc(r.name || "Doctor"), `<div class="rq-head"><b>${esc(r.name || "")}</b></div><dl class="row rq-dl">${pairs.filter(([, v]) => v != null && v !== "" && v !== "\u2014").map(([k, v]) => `<dt class="col-5">${esc(k)}</dt><dd class="col-7 text-break">${esc(v)}</dd>`).join("")}</dl><div class="lvtrial rq-history"><div class="lvsec">History</div><div class="rq-nohist">No history yet.</div></div>`, { size: "modal-lg", footer: '<button class="btn btn-soft" data-bs-dismiss="modal">Close</button>' });
      };
      function wireRows() {
        host.querySelectorAll("[data-viewdoc]").forEach((b) => {
          b.onclick = () => doctorDetails(shown.find((r) => r.id === b.getAttribute("data-viewdoc")));
        });
        host.querySelectorAll("[data-edit]").forEach((b) => {
          b.onclick = () => form3(draw3, shown.find((r) => r.id === b.getAttribute("data-edit")));
        });
        host.querySelectorAll("[data-del]").forEach((b) => {
          b.onclick = async () => {
            const r = shown.find((x3) => x3.id === b.getAttribute("data-del"));
            if (!r) return;
            if (!await confirmBox(`Delete <b>${esc(r.name)}</b>${r.area ? ` <span class="text-secondary">(${esc(r.area)})</span>` : ""}?<br><span class="small">Only this record is removed. It cannot be deleted while visits or plans still use it.</span>`, "Delete", true)) return;
            try {
              await deleteDoctorOnly(r.id);
              toast2("Deleted", "ok");
            } catch (e) {
              const m = e.message || errText(e);
              if (/^Cannot/.test(m)) blockedMsg("Cannot delete", esc(m));
              else toast2(m, "err");
            }
          };
        });
      }
      $("#cu-imp", host).onclick = importModal;
      $("#cu-tpl", host).onclick = () => exportXlsx("Doctors-template.xlsx", [{ name: "Doctors", headers: COLS, rows: [
        ["Ahmed Ali", "Doctor", "IM", "Hurghada", "Red Sea", "Hurghada 1", "El Nasr St.", "2 per month"],
        ["Nour Pharmacy", "Pharmacy", "", "Hurghada", "Red Sea", "Hurghada 2", "Sheraton Rd.", "4 per month"]
      ] }]);
      const dataRows = () => {
        const v = norm8(q.text);
        return shown.filter((r) => v === "" || norm8(rowVals(r).join(" ")).indexOf(v) >= 0).map(exportVals);
      };
      $("#cu-exp", host).onclick = () => exportParts({ dir: "ltr", filename: `Doctors-${dayKeyOf()}.xlsx`, parts: [{ name: "Doctors", headers: COLS, rows: dataRows() }] });
      async function doBulkDelete(ids) {
        const ok = await confirmBox(`Delete ${ids.length} selected record${ids.length === 1 ? "" : "s"}?<br><span class="small">Only records with no visits or plans are removed; the rest are skipped.</span>`, "Delete", true);
        if (!ok) {
          draw3();
          return;
        }
        toast2("Deleting\u2026", "inf", 3e3);
        const r = await bulkDeleteDoctors(ids);
        const bits = [];
        if (r.why && r.why.visits) {
          const last2 = (r.skipped || []).filter((x3) => x3.why === "visits" && x3.last).map((x3) => x3.last).sort().pop();
          bits.push(`${r.why.visits} with visits${last2 ? ` (latest ${last2})` : ""}`);
        }
        if (r.why && r.why.plans) {
          const wk = (r.skipped || []).filter((x3) => x3.why === "plans" && x3.week).map((x3) => x3.week).sort().pop();
          bits.push(`${r.why.plans} in weekly plans${wk ? ` (week of ${wk})` : ""}`);
        }
        if (r.why && r.why.other) bits.push(`${r.why.other} failed${r.firstErr ? ` (${errText(r.firstErr)})` : ""}`);
        let hint = "";
        if (r.why && r.why.visits) {
          const first = (r.skipped || []).filter((x3) => x3.why === "visits" && x3.last).map((x3) => x3.last).sort()[0];
          if (first) hint = ` Open Visits and set From date to ${first} to see them.`;
        } else if (r.why && r.why.plans) {
          const wk = (r.skipped || []).filter((x3) => x3.why === "plans" && x3.week).map((x3) => x3.week).sort()[0];
          if (wk) hint = ` Open Plans and set From date to ${wk} to see them.`;
        }
        toast2(`Deleted ${r.done}${bits.length ? `, skipped ${r.skipped.length}: ${bits.join(", ")}` : ""}${hint}`, bits.length ? "inf" : "ok", bits.length ? 8e3 : 1900);
        draw3();
      }
      wireBulk(host, doBulkDelete);
      const cuImg = $("#cu-img", host);
      if (cuImg) cuImg.onclick = () => {
        const rows2 = dataRows();
        if (!rows2.length) return toast2("Nothing to export on this screen yet.", "inf");
        openReportImage({ title: "Doctors", sub: `${rows2.length} records`, meta: [q.type || "All types", q.area || "All areas", repLabel], parts: [{ name: "Doctors", headers: COLS, rows: rows2 }], brand: state.branding, filename: `doctors-${(/* @__PURE__ */ new Date()).toISOString().slice(0, 10)}.png` });
      };
      $("#cu-print", host).onclick = () => {
        const rows2 = dataRows();
        printReport({ title: "Doctors", sub: `${rows2.length} record${rows2.length === 1 ? "" : "s"}`, meta: [q.type || "All types", q.area || "All areas", repLabel], parts: [{ name: "Doctors", headers: COLS, rows: rows2 }], brand: state.branding, page: "portrait", dir: "ltr", widths: [14, 7, 12, 10, 10, 7, 20, 8, 12] });
      };
    };
    draw3();
    this._un = subscribe(draw3);
  },
  destroy() {
    if (this._un) this._un();
  }
};
function form3(refresh, row2) {
  const body = `<div class="ff-gap"></div>
    <div class="row g-3">
      <div class="col-md-6"><label class="form-label">Name *</label><input class="form-control" id="cu-name" value="${esc(row2 ? row2.name : "")}"></div>
      <div class="col-md-6"><label class="form-label">Type</label><input class="form-control" id="cu-ftype" placeholder="Doctor, Pharmacy, Hospital" value="${esc(row2 ? row2.type : "")}"></div>
      <div class="col-md-6"><label class="form-label">Specialty</label>${multiHtml(SPECS, "Pick specialties")}</div>
      <div class="col-md-6"><label class="form-label">Area *</label><input class="form-control" id="cu-area2" value="${esc(row2 ? row2.area : "")}"></div>
      <div class="col-md-6"><label class="form-label">Governorate</label><input class="form-control" id="cu-gov" value="${esc(row2 ? row2.governorate : "")}"></div>
      <div class="col-md-6"><label class="form-label">Brick</label><input class="form-control" id="cu-brick" value="${esc(row2 ? row2.brick : "")}"></div>
      <div class="col-md-8"><label class="form-label">Address</label><input class="form-control" id="cu-addr" value="${esc(row2 ? row2.address : "")}"></div>
      <div class="col-md-4"><label class="form-label">Frequency (visits / month)</label><input class="form-control" id="cu-freq" placeholder="e.g. 2" value="${esc(row2 ? row2.frequency : "")}"></div>
      <div class="col-md-4"><label class="form-label">Class</label><input class="form-control" id="cu-class" placeholder="e.g. A, B, HM, MM" value="${esc(row2 ? row2.class || "" : "")}"></div>
      <div class="col-md-4"><label class="form-label">Profile / Line</label><input class="form-control" id="cu-profile" placeholder="e.g. Cardio line" value="${esc(row2 ? row2.profile || "" : "")}"></div>
      <div class="col-md-4"><label class="form-label">Target</label><select class="form-select" id="cu-target"><option value="In"${row2 && String(row2.target || "").toLowerCase() === "out" ? "" : " selected"}>In target</option><option value="Out"${row2 && String(row2.target || "").toLowerCase() === "out" ? " selected" : ""}>Out of target</option></select></div>
      <div class="col-md-6"><label class="form-label">Assigned to</label>${picker({ id: "cu-rep", allLabel: "Unassigned", placeholder: "Search employee name or code", items: repsList().map((e) => ({ v: "emp:" + e.id, label: e.name || "", sub: [e.code, e.area].filter(Boolean).join(" · ") })), value: row2 && row2.empId ? "emp:" + row2.empId : "" })}</div>
    </div>`;
  modal(row2 ? "Edit doctor" : "Add doctor", body, {
    footer: `<button class="btn btn-soft px-3" data-bs-dismiss="modal">Cancel</button><button class="btn btn-gold px-4" id="cu-save">Save</button>`,
    onMount: (w, api) => {
      wireFF(w);
      bindPicker(w, "cu-rep");
      if (row2 && (row2.specialties || []).length) {
        const m = w.querySelector(".ff-multi");
        if (m) m.dataset.values = JSON.stringify(row2.specialties);
      }
      $("#cu-save", w).onclick = async () => {
        const b = $("#cu-save", w);
        b.disabled = true;
        const pickV = ($("#cu-rep", w) || {}).value || "";
        const empSel = pickV.startsWith("emp:") ? repsList().find((e) => e.id === pickV.slice(4)) || null : null;
        try {
          await saveCustomer({
            name: val(w, "#cu-name"),
            type: val(w, "#cu-ftype"),
            specialties: pickVals(w, ".ff-multi"),
            area: val(w, "#cu-area2"),
            governorate: val(w, "#cu-gov"),
            brick: val(w, "#cu-brick"),
            address: val(w, "#cu-addr"),
            frequency: val(w, "#cu-freq"),
            class: val(w, "#cu-class"),
            profile: val(w, "#cu-profile"),
            target: val(w, "#cu-target") || "In",
            employeeId: empSel ? empSel.id : "",
            employeeName: empSel ? empSel.name : "",
            employeeCode: empSel ? empSel.code : "",
            repId: empSel ? state.reps.get(empSel.accountId) ? empSel.accountId : "" : ""
          }, row2 ? row2.id : null);
          api.close();
          toast2(row2 ? "Saved" : "Added", "ok");
          refresh();
        } catch (e) {
          const m = e.message || errText(e);
          if (/^Cannot/.test(m)) {
            b.disabled = false;
            blockedMsg("Cannot save", esc(m));
          } else {
            toast2(m, "err");
            b.disabled = false;
          }
        }
      };
    }
  });
}
var HEAD = {
  name: ["name", "customer", "customer name", "\u0627\u0633\u0645", "\u0627\u0644\u0627\u0633\u0645", "\u0627\u0633\u0645 \u0627\u0644\u0639\u0645\u064A\u0644", "\u0627\u0633\u0645 \u0627\u0644\u0637\u0628\u064A\u0628"],
  type: ["type", "\u0627\u0644\u0646\u0648\u0639", "\u0646\u0648\u0639"],
  specialty: ["specialty", "speciality", "\u0627\u0644\u062A\u062E\u0635\u0635", "\u062A\u062E\u0635\u0635"],
  area: ["area", "\u0627\u0644\u0645\u0646\u0637\u0642\u0629", "\u0645\u0646\u0637\u0642\u0629"],
  governorate: ["governorate", "\u0627\u0644\u0645\u062D\u0627\u0641\u0638\u0629", "\u0645\u062D\u0627\u0641\u0638\u0629"],
  brick: ["brick", "\u0627\u0644\u0628\u0631\u0643", "\u0627\u0644\u0628\u0631\u064A\u0643", "\u0628\u0631\u0643"],
  address: ["address", "\u0627\u0644\u0639\u0646\u0648\u0627\u0646", "\u0639\u0646\u0648\u0627\u0646"],
  frequency: ["frequency", "\u0627\u0644\u062A\u0643\u0631\u0627\u0631", "\u0645\u0639\u062F\u0644 \u0627\u0644\u062A\u0643\u0631\u0627\u0631", "\u0627\u0644\u0632\u064A\u0627\u0631\u0627\u062A", "\u0645\u0639\u062F\u0644 \u0627\u0644\u0632\u064A\u0627\u0631\u0629"]
};
function headerIndex(cells) {
  const idx = {};
  (cells || []).forEach((c, i) => {
    const v = norm6(c).replace(/[.:*]/g, "").trim();
    for (const k in HEAD) {
      if (idx[k] == null && HEAD[k].some((h) => norm6(h) === v)) idx[k] = i;
    }
  });
  return idx;
}
function parseCustomerRows(rows2, existingKeys = /* @__PURE__ */ new Set()) {
  const hIdx = rows2.findIndex((r) => Object.keys(headerIndex(r)).length >= 2);
  if (hIdx < 0) return { error: "No header row found. Download the ready template and fill it." };
  const idx = headerIndex(rows2[hIdx]);
  if (idx.name == null || idx.area == null) return { error: "The file must have a Name column and an Area column." };
  const items = [], seen = /* @__PURE__ */ new Set();
  for (let i = hIdx + 1; i < rows2.length; i++) {
    const r = rows2[i] || [];
    if (!r.length || r.every((c) => String(c == null ? "" : c).trim() === "")) continue;
    const g = (k) => idx[k] == null ? "" : String(r[idx[k]] == null ? "" : r[idx[k]]).trim();
    const it = {
      line: i + 1,
      name: stripDr(g("name")),
      area: g("area"),
      type: g("type"),
      specialty: g("specialty"),
      governorate: g("governorate"),
      brick: g("brick"),
      address: g("address"),
      frequency: g("frequency"),
      id: "",
      state: "ok",
      reason: ""
    };
    if (!it.name || !it.area) {
      it.state = "incomplete";
      it.reason = "Name and Area are required";
    } else {
      it.id = doctorId(it.name, it.area);
      if (seen.has(it.id)) {
        it.state = "dupfile";
        it.reason = "repeated row in the file";
      } else if (existingKeys.has(it.id)) {
        it.state = "dupdb";
        it.reason = "already exists, not changed";
      }
      seen.add(it.id);
    }
    items.push(it);
  }
  return { items };
}
var ST = { ok: ["Ready", "success"], incomplete: ["Missing data", "danger"], dupfile: ["Repeated in file", "secondary"], dupdb: ["Already exists", "secondary"] };
function importModal() {
  let parsed = null;
  startFF();
  const empItems = () => (asArray(ff.employees)).map((e) => ({ v: e.id, label: e.name || "", sub: [e.code, e.area].filter(Boolean).join(" · ") }));
  const emps = empItems();
  modal(
    "Import from Excel",
    `<input type="file" id="cu-file" class="form-control mb-3" accept=".xlsx,.xls,.csv"><div class="mb-3"><label class="form-label">Assign to employee</label>${picker({ id: "cu-emp", allLabel: "No employee", placeholder: "Search employee name or code", items: emps })}</div><div id="cu-prev"></div>`,
    {
      size: "modal-xl",
      footer: `<button class="btn btn-soft px-3" data-bs-dismiss="modal">Cancel</button><button class="btn btn-gold px-4" id="cu-ok" disabled>Save</button>`,
      onMount: (w, api) => {
        bindPicker(w, "cu-emp");
        ensureXlsx().catch(() => {
        });
        if (!ffReady("employees")) {
          const off = onFF(() => {
            if (!ffReady("employees")) return;
            off();
            const box = w.querySelector('[data-pk="cu-emp"]');
            if (!box) return;
            const list3 = box.querySelector(".pk-list");
            if (!list3) return;
            const allLabel = "No employee";
            list3.innerHTML = `<button type="button" class="pk-i" data-v=""><span class="pk-t"><span class="pk-nm">${esc(allLabel)}</span></span></button>` + empItems().map((x3) => `<button type="button" class="pk-i" data-v="${esc(x3.v)}"><span class="kd-av kd-av-rep" data-nt>${esc(ini(x3.label))}</span><span class="pk-t"><span class="pk-nm">${esc(x3.label)}</span>${x3.sub ? `<small>${esc(x3.sub)}</small>` : ""}</span></button>`).join("");
            bindPicker(w, "cu-emp");
          });
        }
        $("#cu-file", w).onchange = async (e) => {
          const file = e.target.files[0];
          if (!file) return;
          $("#cu-prev", w).innerHTML = `<div class="alert alert-secondary py-2">${window.XLSX ? "Reading the file\u2026" : "Opening the Excel reader\u2026"}</div>`;
          if (!await ensureXlsx()) {
            $("#cu-prev", w).innerHTML = `<div class="alert alert-danger">Could not load the Excel reader. The file vendor/xlsx.full.min.js is missing from the app folder.</div>`;
            return;
          }
          $("#cu-prev", w).innerHTML = `<div class="alert alert-secondary py-2">Reading the file\u2026</div>`;
          try {
            const wb = /\.csv$/i.test(file.name) ? XLSX.read(await file.text(), { type: "string" }) : XLSX.read(await file.arrayBuffer(), { type: "array" });
            const rows2 = XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]], { header: 1, defval: "", raw: false });
            parsed = parseCustomerRows(rows2, new Set(collValues(state.doctors).map((d) => d.key || d.id)));
          } catch (x3) {
            $("#cu-prev", w).innerHTML = `<div class="alert alert-danger">Could not read the file.</div>`;
            $("#cu-ok", w).disabled = true;
            return;
          }
          if (parsed.error) {
            $("#cu-prev", w).innerHTML = `<div class="alert alert-danger">${esc(parsed.error)}</div>`;
            $("#cu-ok", w).disabled = true;
            return;
          }
          const c = (s) => parsed.items.filter((i) => i.state === s).length;
          const rowHtml = (i) => `<tr><td>${i.line}</td><td>${esc(i.name)}</td><td>${esc(i.type)}</td><td>${esc(i.specialty)}</td><td>${esc(i.area)}</td><td>${esc(i.governorate)}</td><td>${esc(i.brick)}</td><td>${esc(i.address)}</td><td>${esc(i.frequency)}</td><td><span class="badge-soft b-${ST[i.state][1]}">${ST[i.state][0]}${i.reason ? " - " + i.reason : ""}</span></td></tr>`;
          const shown = parsed.items.slice(0, 300);
          $("#cu-prev", w).innerHTML = `<div class="d-flex flex-wrap gap-2 mb-2">
              <span class="badge-soft b-success">Ready ${c("ok")}</span>
              <span class="badge-soft b-danger">Missing data ${c("incomplete")}</span>
              <span class="badge-soft b-secondary">Already exists ${c("dupdb")}</span>
              <span class="badge-soft b-secondary">Repeated ${c("dupfile")}</span></div>
            <div class="tbl-wrap" style="max-height:340px"><table class="dt"><thead><tr><th>Line</th><th>Name</th><th>Type</th><th>Specialty</th><th>Area</th><th>Governorate</th><th>Brick</th><th>Address</th><th>Frequency</th><th>Status</th></tr></thead><tbody id="cu-rows">
            ${shown.slice(0, 40).map(rowHtml).join("")}</tbody></table></div>
            <div id="cu-more" class="small text-secondary"></div>
            ${parsed.items.length > 300 ? `<small class="text-secondary">Preview shows the first 300 rows of ${parsed.items.length}</small>` : ""}
            ${c("dupdb") ? `<div class="alert alert-warning py-2 mt-3 mb-0 small">Rows that already exist are skipped and left exactly as they are. Nothing is overwritten.</div>` : ""}`;
          let at = 40;
          const more = () => {
            if (!document.body.contains(w)) return;
            const tb = $("#cu-rows", w), note = $("#cu-more", w);
            if (!tb) return;
            if (at >= shown.length) {
              if (note) note.textContent = "";
              return;
            }
            const next = shown.slice(at, at + 60);
            tb.insertAdjacentHTML("beforeend", next.map(rowHtml).join(""));
            at += 60;
            if (note) note.textContent = at < shown.length ? `Showing ${Math.min(at, shown.length)} of ${shown.length} rows\u2026` : "";
            setTimeout(more, 0);
          };
          if (shown.length > 40) setTimeout(more, 0);
          const ok = c("ok");
          $("#cu-ok", w).disabled = !ok;
          $("#cu-ok", w).textContent = `Save ${ok} record${ok === 1 ? "" : "s"}`;
        };
        $("#cu-ok", w).onclick = async () => {
          const b = $("#cu-ok", w);
          b.disabled = true;
          try {
            const empId = $("#cu-emp", w).value;
            const emp = empId ? (asArray(ff.employees)).find((x3) => x3.id === empId) : null;
            const n = await importCustomers(parsed.items, "", (d, t3) => {
              b.textContent = `Saving ${d}/${t3}`;
            }, emp ? { id: emp.id, name: emp.name || "", code: emp.code || "" } : null);
            api.close();
            toast2(`Imported ${n} record${n === 1 ? "" : "s"}`, "ok");
          } catch (e) {
            toast2(errText(e), "err");
            b.disabled = false;
          }
        };
      }
    }
  );
}

// dash-page-perms.js
var st3 = { uid: "", users: [], all: /* @__PURE__ */ new Map(), ready: false, areas: [], q: "" };
function stripInherited(data, rp) {
  const out = JSON.parse(JSON.stringify(data));
  GROUPS.forEach((g) => {
    g.items.forEach((it) => {
      const mine = data[g.g] && data[g.g][it.k];
      const base = rp[g.g] && rp[g.g][it.k];
      if (base !== void 0 && mine === base) delete out[g.g][it.k];
      const mr = data.ranges && data.ranges[g.g] && data.ranges[g.g][it.k];
      const br = rp.ranges && rp.ranges[g.g] && rp.ranges[g.g][it.k];
      if (br && mr && JSON.stringify(mr) === JSON.stringify(br)) delete out.ranges[g.g][it.k];
    });
  });
  return out;
}
var norm7 = (t3) => String(t3 || "").toLowerCase().replace(/[\u064B-\u0652\u0640]/g, "").replace(/[أإآٱ]/g, "\u0627").replace(/ى/g, "\u064A").replace(/ة/g, "\u0647").replace(/\s+/g, " ").trim();
var matches = (u, q2) => {
  const n = norm7(q2);
  if (!n) return true;
  return n.split(" ").every((w) => u.q.indexOf(w) >= 0);
};
function css2() {
  if (document.getElementById("pm-css")) return;
  const s = document.createElement("style");
  s.id = "pm-css";
  s.textContent = `
.pm-top{display:flex;flex-wrap:wrap;gap:10px;align-items:flex-end}
.pm-top>div{flex:1;min-width:240px}
.pm-top>div.pm-fit{flex:none;min-width:0}
.pm-cb{position:relative}
.pm-btn{text-align:start;cursor:pointer;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.pm-panel{position:absolute;z-index:50;inset-inline:0;top:100%;margin-top:4px;background:var(--card,#101c33);border:1px solid var(--gold,#C9A24B);border-radius:12px;padding:10px;box-shadow:0 12px 32px rgba(0,0,0,.45)}
.pm-panel[hidden]{display:none}
.pm-cnt{font-size:.78rem;color:var(--muted,#9aa7bd);min-height:16px;margin:4px 2px}
.pm-list{max-height:260px;overflow:auto}
.pm-item{padding:8px 10px;border-radius:8px;cursor:pointer;display:flex;flex-direction:column}
.pm-item small{color:var(--muted,#9aa7bd)}
.pm-item:hover,.pm-item.cur{background:rgba(201,162,75,.16)}
.pm-note{font-size:.82rem;color:var(--muted,#9aa7bd);margin:6px 0 0}
.pm-state{font-size:.85rem;margin-top:10px;padding:8px 12px;border-radius:10px;background:var(--soft,rgba(255,255,255,.04));border:1px solid var(--line,rgba(255,255,255,.08))}
.pm-sec{margin:0;padding:11px 0;border-top:1px solid var(--line,rgba(255,255,255,.08))}
.pm-sec:first-of-type{border-top:0;padding-top:0}
.pm-sec h6{display:flex;align-items:center;gap:8px;margin:0 0 6px;font-size:.92rem}
.pm-sec h6 .badge-soft{font-weight:700}
.pm-rows{display:flex;flex-direction:column;gap:4px}
.pm-lb{grid-area:lb;display:flex;gap:6px;align-items:center}
.pm-lb select{width:118px;padding:1px 6px;font-size:.75rem;height:26px}
.pm-lbc{display:flex;gap:4px}
.pm-lbc input[type=date]{width:112px;padding:1px 6px;font-size:.75rem;height:26px}
.pm-row{display:grid;grid-template-columns:20px minmax(0,1fr) auto auto;grid-template-areas:"cb name lb range";align-items:center;gap:10px;background:var(--soft,rgba(255,255,255,.04));border:1px solid var(--line,rgba(255,255,255,.08));border-radius:9px;padding:5px 10px;margin:0;cursor:pointer}
.pm-row.off{opacity:.5}
.pm-row>input[type=checkbox]{grid-area:cb;width:18px;height:18px;margin:0;cursor:pointer}
.pm-name{grid-area:name;font-size:.9rem;display:flex;align-items:center;gap:6px;min-width:0}
.pm-name>span:first-child{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.pm-rng{grid-area:range;display:flex;gap:6px;align-items:center;font-size:.74rem;color:var(--muted,#9aa7bd);white-space:nowrap}
.pm-rng input[type=date]{width:120px;padding:1px 6px;font-size:.75rem;height:26px}
.pm-tag{font-size:.68rem;border-radius:999px;padding:1px 7px;white-space:nowrap}
.pm-tag.act{background:rgba(201,162,75,.18);color:var(--gold,#C9A24B)}
.pm-tag.exp{background:rgba(220,80,80,.18);color:#e07a7a}
.pm-tag.bef{background:rgba(120,150,220,.18);color:#8fb0ee}
.pm-tag.inh{background:rgba(150,150,170,.16);color:#a9b3c6}
.pm-row.inh{opacity:.62}
.pm-row.inh:hover{opacity:.85}
.pm-hd{font-size:.74rem;font-weight:700;color:var(--muted,#9aa7bd);padding:6px 8px 2px;letter-spacing:.02em}
.pm-areas{display:flex;flex-wrap:wrap;gap:8px}
.pm-chip{display:inline-flex;align-items:center;gap:6px;border:1px solid var(--line,rgba(255,255,255,.12));border-radius:999px;padding:6px 12px;cursor:pointer;font-size:.86rem;margin:0}
.pm-chip input{width:16px;height:16px;margin:0}
@media (max-width:900px){
  .pm-row{grid-template-columns:22px minmax(0,1fr);grid-template-areas:"cb name" "lb lb" "range range"}
  .pm-rng{justify-content:flex-start}
  .pm-rng input[type=date]{width:calc(50% - 34px);min-width:110px}
}`;
  document.head.appendChild(s);
}
async function load() {
  const [sups, all] = await Promise.all([listSupervisors().catch(() => []), listPerms().catch(() => /* @__PURE__ */ new Map())]);
  st3.all = all;
  const reps = collValues(state.reps).map((r) => ({ uid: r.id, alt: r.authUid && r.authUid !== r.id ? r.authUid : "", name: r.name, role: "rep", sub: `rep · ${r.code || ""}${r.area ? " · " + r.area : ""}`, extra: `${r.code || ""} ${r.phone || ""} ${r.area || ""}` }));
  const mgrs = [{ uid: state.uid, name: (state.me?.name || "Manager") + " (you)", role: "manager", sub: "General manager" }].concat(sups.map((s) => ({ uid: s.uid, name: s.name || s.code || "Supervisor", role: "supervisor", sub: "Team manager · " + (s.code || "") })));
  const ROLE_LABEL = { admin: "Admin — general manager", manager: "Manager — team manager", rep: "Rep" };
  st3.roles = ["admin", "manager", "rep"].map((r) => ({
    uid: "role-" + r, role: r === "rep" ? "rep" : "mgr", isRole: true, key: r,
    name: ROLE_LABEL[r], sub: "Role matrix · " + r, extra: r
  }));
  st3.users = st3.roles.concat(mgrs, reps);
  st3.users.forEach((u) => {
    u.q = norm7([u.name, u.sub, u.extra || "", u.role === "rep" ? "rep" : "manager"].join(" "));
  });
  st3.areas = [...new Set(collValues(state.doctors).map((d) => S(d.area)).concat(collValues(state.reps).map((r) => S(r.area))).filter(Boolean))].sort((a, b) => a.localeCompare(b, "ar"));
  if (!st3.uid || !st3.users.some((u) => u.uid === st3.uid)) st3.uid = reps[0]?.uid || st3.users[0].uid;
  st3.ready = true;
}
var userOf = () => st3.users.find((u) => u.uid === st3.uid) || st3.users[0] || { role: "rep", name: "" };
var permsOf = (uid) => {
  const u = st3.users.find((x3) => x3.uid === uid);
  return st3.all.get(uid) || u && u.alt && st3.all.get(u.alt) || null;
};
function rolePermsOf(u) {
  if (!u || u.isRole || !u.role) return null;
  return st3.all.get("role-" + permRoleKey(u.role)) || null;
}
function permVal(p, rp, g, k) {
  if (p && p[g] && p[g][k] !== void 0) return { v: p[g][k], inh: false };
  if (rp && rp[g] && rp[g][k] !== void 0) return { v: rp[g][k], inh: true };
  return { v: void 0, inh: false };
}
function permRange(p, rp, g, k) {
  const a = rangeOf(p, g, k);
  if ((a.from || a.to) || !rp) return { r: a, inh: false };
  const b = rangeOf(rp, g, k);
  return (b.from || b.to) ? { r: b, inh: true } : { r: a, inh: false };
}
var PM_HINT = {
  tabs: {
    today: "The rep's home screen: today's plan, the day's numbers and the visit button.",
    plan: "The weekly plan the rep submits and the manager approves.",
    doctors: "The rep's own doctors list.",
    history: "Everything the rep logged before."
  },
  pages: {
    overview: "The first dashboard screen: today's numbers and the live map.",
    "ff-employees": "The list of employees and their devices.",
    "ff-managers": "The list of managers.",
    "ff-teams": "Teams and who is in each one.",
    "ff-products": "The products the reps carry.",
    customers: "The customer section as a whole.",
    reps: "The reps screen with the monthly numbers.",
    managers: "The managers screen.",
    doctors: "The full doctors list with import and export.",
    plans: "The weekly plans of every rep.",
    visits: "Every logged visit with its location and risk.",
    reports: "The reports center and every report inside it.",
    settings: "Branding, password rules and app settings."
  },
  reports: {
    daily: "One day: planned, done, and the visits themselves.",
    weekly: "One week of the same numbers.",
    monthly: "One month of the same numbers.",
    rep: "Day by day performance for one rep.",
    area: "Which areas get the most visits.",
    mismatch: "Visits logged away from the doctor's location.",
    late: "Planned visits that were missed or done late.",
    doctors: "Doctors who were actually visited.",
    plan: "Planned against done."
  },
  actions: {
    print: "Print any screen or save it as a PDF.",
    export: "Download any screen or report as an Excel file.",
    addDoctor: "The rep can add a new doctor from the phone.",
    unplanned: "The rep can log a visit that was not in the plan."
  }
};
function bodyHtml() {
  const u = userOf(), p = permsOf(st3.uid), rp = rolePermsOf(u);
  const groups = GROUPS.filter((g) => g.who === "any" || g.who === (u.role === "rep" ? "rep" : "mgr"));
  const areasSel = areaList(p) || areaList(rp) || [];
  const hintOf = (g, k) => (PM_HINT[g] || {})[k] || "";
  const style2 = `<style>
    #pm-body .pm-row{flex-wrap:wrap}
    #pm-body .pm-hint{display:block;font-size:11.5px;line-height:1.35;color:var(--mut,#8b95a5);margin-top:2px;max-width:52ch}
    #pm-body .pm-bulk{display:inline-flex;gap:6px;margin-inline-start:auto}
    #pm-body .pm-bulk .btn{padding:1px 9px;font-size:11.5px}
    #pm-body .pm-opts{cursor:pointer;font-size:11.5px;font-weight:700;color:var(--gold,#C9A24B);border:1px solid currentColor;border-radius:999px;padding:1px 9px;white-space:nowrap;user-select:none}
    #pm-body .pm-adv{flex:1 1 100%;display:flex;flex-wrap:wrap;gap:10px;align-items:center;padding:6px 0 2px;border-top:1px dashed rgba(140,150,170,.35);margin-top:6px}
    #pm-body .pm-adv[hidden]{display:none}
    #pm-body .pm-adv > span{display:flex;gap:6px;align-items:center;font-size:11.5px;color:var(--mut,#8b95a5)}
    #pm-body .pm-sec h6{display:flex;align-items:center;gap:8px;flex-wrap:wrap}
  </style>`;
  const secs = groups.map((g) => {
    const off = g.items.filter((it) => !can(p, g.g, it.k)).length;
    return `<div class="pm-sec"><h6><span>${esc(g.l)}</span><span class="badge-soft b-${off ? "danger" : "success"}">${off ? off + " blocked" : "All allowed"}</span>
      <span class="pm-bulk"><span class="pm-opts" data-pmall="${esc(g.g)}" role="button" tabindex="0">All</span><span class="pm-opts" data-pmnone="${esc(g.g)}" role="button" tabindex="0">None</span></span></h6>
      <div class="pm-rows">${g.items.map((it) => {
      const pv = permVal(p, rp, g.g, it.k);
      const on = pv.v === false ? false : true;
      const pr = permRange(p, rp, g.g, it.k), rg = pr.r, rs = rangeState(pr.inh ? rp : p, g.g, it.k);
      const lbv = lbOf(p, g.g, it.k).mode || lbOf(p, g.g, it.k).days ? lbOf(p, g.g, it.k) : lbOf(rp, g.g, it.k);
      const tag = (rs === "active" ? `<span class="pm-tag act">Timed</span>` : rs === "expired" ? `<span class="pm-tag exp">Expired</span>` : rs === "before" ? `<span class="pm-tag bef">Not started</span>` : "") + (pv.inh || pr.inh ? `<span class="pm-tag inh">\u0645\u0646 \u0627\u0644\u062F\u0648\u0631</span>` : "");
      const hasAdv = !!(rg.from || rg.to || lbv.mode);
      return `<label class="pm-row ${can(p, g.g, it.k) ? "" : "off"}${pv.inh || pr.inh ? " inh" : ""}"><input type="checkbox" class="form-check-input" data-g="${g.g}" data-k="${it.k}" ${on ? "checked" : ""}>
          <span class="pm-name"><span>${esc(it.l)}</span>${tag}${hintOf(g.g, it.k) ? `<span class="pm-hint">${esc(hintOf(g.g, it.k))}</span>` : ""}</span>
          <span class="pm-opts" data-pmadv="1" role="button" tabindex="0" title="Date limit and how far back this screen may read">Dates</span>
          <span class="pm-adv"${hasAdv ? "" : " hidden"}><span>Reads back <select class="form-select form-select-sm" data-lb data-g="${g.g}" data-k="${it.k}" title="How far back this screen may read">${LB_CHOICES.map(([v, l]) => `<option value="${v}"${(lbv.mode === "days" && v === String(lbv.days)) || (lbv.mode === v) || (lbv.mode === "" && v === "") ? " selected" : ""}>${l}</option>`).join("")}</select><span class="pm-lbc"${lbv.mode === "custom" ? "" : " hidden"}><input type="date" class="form-control form-control-sm" data-lbf data-g="${g.g}" data-k="${it.k}" value="${lbv.from}"><input type="date" class="form-control form-control-sm" data-lbt data-g="${g.g}" data-k="${it.k}" value="${lbv.to}"></span></span>
          <span><span>Allowed from</span><input type="date" class="form-control form-control-sm" data-rg="from" data-g="${g.g}" data-k="${it.k}" value="${rg.from}"><span>to</span><input type="date" class="form-control form-control-sm" data-rg="to" data-g="${g.g}" data-k="${it.k}" value="${rg.to}"></span></span></label>`;
    }).join("")}</div></div>`;
  }).join("");
  const note = `<div class="pm-note">Switch off anything this person must not see or do. Everything starts allowed. \u201CDates\u201D opens an optional limit: how far back the screen may read, and a from/to period the permission works inside.</div>`;
  const areaSec = `<div class="pm-sec"><h6><span>Allowed areas</span><span class="badge-soft b-${areasSel.length ? "gold" : "success"}">${areasSel.length ? areasSel.length + " areas" : "All areas"}</span></h6>
    <div class="pm-areas">${st3.areas.length ? st3.areas.map((a) => `<label class="pm-chip"><input type="checkbox" class="form-check-input" data-area="${esc(a)}" ${areasSel.includes(a) ? "checked" : ""}>${esc(a)}</label>`).join("") : `<span class="pm-note">No areas registered yet (they are added with doctors and reps).</span>`}</div>
    <div class="pm-note">Pick no area and every area is allowed.</div></div>`;
  return style2 + note + secs + areaSec;
}
function pmWire(host) {
  if (!host || host.dataset.pmwired === "1") return;
  host.dataset.pmwired = "1";
  host.addEventListener("click", (e) => {
    const body = host.querySelector("#pm-body");
    if (!body) return;
    const adv = e.target.closest("[data-pmadv]");
    if (adv) {
      e.preventDefault();
      e.stopPropagation();
      const box = adv.parentElement.querySelector(".pm-adv");
      if (box) box.hidden = !box.hidden;
      return;
    }
    const all = e.target.closest("[data-pmall]"), none = e.target.closest("[data-pmnone]");
    if (all || none) {
      e.preventDefault();
      e.stopPropagation();
      const g = (all || none).getAttribute(all ? "data-pmall" : "data-pmnone");
      body.querySelectorAll(`input[type=checkbox][data-g="${g}"]`).forEach((cb) => {
        cb.checked = !!all;
        const row = cb.closest(".pm-row");
        if (row) row.classList.toggle("off", !cb.checked);
      });
    }
  });
}
function readForm(host) {
  const data = {};
  data.ranges = {};
  GROUPS.forEach((g) => {
    data[g.g] = {};
    data.ranges[g.g] = {};
    g.items.forEach((it) => {
      data.ranges[g.g][it.k] = { from: "", to: "" };
    });
  });
  host.querySelectorAll("input[type=checkbox][data-g]").forEach((cb) => {
    data[cb.dataset.g][cb.dataset.k] = !!cb.checked;
  });
  host.querySelectorAll("select[data-lb]").forEach((s2) => {
    const g = s2.dataset.g, k = s2.dataset.k, v = s2.value || "";
    const cell = data.ranges[g] && data.ranges[g][k];
    if (!cell) return;
    if (!v) cell.lb = { mode: "", days: 0, from: "", to: "" };
    else if (v === "custom") {
      const f4 = host.querySelector('input[data-lbf][data-g="' + g + '"][data-k="' + k + '"]');
      const t5 = host.querySelector('input[data-lbt][data-g="' + g + '"][data-k="' + k + '"]');
      cell.lb = { mode: "custom", days: 0, from: f4 && f4.value || "", to: t5 && t5.value || "" };
    } else if (v === "all") cell.lb = { mode: "all", days: 0, from: "", to: "" };
    else cell.lb = { mode: "days", days: Number(v) || 0, from: "", to: "" };
  });
  host.querySelectorAll("input[data-rg]").forEach((i) => {
    if (data.ranges[i.dataset.g] && data.ranges[i.dataset.g][i.dataset.k]) data.ranges[i.dataset.g][i.dataset.k][i.dataset.rg] = i.value || "";
  });
  for (const g of GROUPS) for (const it of g.items) {
    const r = data.ranges[g.g][it.k];
    if (r.from && r.to && r.from > r.to) throw new Error('In permission "' + it.l + '": the start date is after the end date');
  }
  data.areas = [...host.querySelectorAll("input[data-area]")].filter((c) => c.checked).map((c) => c.dataset.area);
  return data;
}
function paint(host) {
  const u = userOf(), p = permsOf(st3.uid), n = restrictedCount(p);
  host.innerHTML = pageHead("Permissions", "", "") + `<div class="card-x"><div class="pm-top">
      <div class="pm-cb"><label class="form-label fw-bold" for="pm-btn">${u.isRole ? "Role" : "User"}</label>
        <button type="button" id="pm-btn" class="form-select pm-btn">${esc(u.name)} \u2014 ${esc(u.sub)}</button>
        <div id="pm-panel" class="pm-panel" hidden>
          <input id="pm-q" class="form-control lvsearch" type="search" autocomplete="off" placeholder="Search name, code or anything\u2026">
          <div class="pm-cnt" id="pm-cnt"></div>
          <div id="pm-list" class="pm-list"></div></div></div>
      <div class="pm-fit"><button class="btn btn-soft" id="pm-addrole"><i class="bi bi-plus-lg ms-1"></i> Add role</button></div>
      <div class="pm-fit"><button class="btn btn-soft" id="pm-reset"><i class="bi bi-arrow-counterclockwise ms-1"></i> ${u.isRole ? "Clear role matrix" : "Reset to default"}</button></div>
      <div class="pm-fit"><button class="btn btn-gold" id="pm-save"><i class="bi bi-check2-circle ms-1"></i> Save permissions</button></div>
    </div>
    <div class="pm-state" id="pm-state">${u.isRole ? (n ? `<b style="color:var(--gold,#C9A24B)">This role is restricted (${n} items)</b>` : "This role has no restrictions \u2014 everyone on it sees everything.") + " · Applies to every user with this role; a personal exception on the user wins over it." : (n ? `<b style="color:var(--gold,#C9A24B)">This user is restricted now (${n} items)</b>` : "This user has no restrictions \u2014 they see everything as it is now.") + " · Changes reach the user immediately without signing in again."}</div></div>
    <div class="card-x mt-3" id="pm-body">${bodyHtml()}</div>`;
  const panel = $("#pm-panel", host), qi = $("#pm-q", host), list3 = $("#pm-list", host);
  const fill = () => {
    const shown = st3.users.filter((x3) => matches(x3, qi.value));
    $("#pm-cnt", host).textContent = qi.value ? shown.length ? shown.length + " results" : "No results" : "";
    let hdr = "";
    list3.innerHTML = shown.map((x3) => {
      let pre = "";
      if (x3.isRole && !hdr) {
        hdr = "1";
        pre = `<div class="pm-hd">Roles</div>`;
      }
      return pre + `<div class="pm-item ${x3.uid === st3.uid ? "cur" : ""}" data-uid="${esc(x3.uid)}"><b>${esc(x3.name)}</b><small>${esc(x3.sub)}</small></div>`;
    }).join("");
    list3.querySelectorAll(".pm-item").forEach((el) => el.onclick = () => {
      st3.uid = el.dataset.uid;
      paint(host);
    });
  };
  $("#pm-btn", host).onclick = () => {
    panel.hidden = !panel.hidden;
    if (!panel.hidden) {
      qi.value = "";
      fill();
      qi.focus();
    }
  };
  qi.oninput = fill;
  qi.onkeydown = (e) => {
    if (e.key === "Escape") panel.hidden = true;
    if (e.key === "Enter") {
      e.preventDefault();
      const f4 = list3.querySelector(".pm-item");
      if (f4) f4.click();
    }
  };
  if (!window.__pmOut) {
    window.__pmOut = true;
    document.addEventListener("click", (e) => {
      const pn = document.getElementById("pm-panel");
      if (pn && !pn.hidden && !e.target.closest(".pm-cb")) pn.hidden = true;
    });
  }
  host.querySelectorAll("input[type=checkbox][data-g]").forEach((cb) => cb.onchange = () => {
    cb.closest(".pm-row").classList.toggle("off", !cb.checked);
  });
  host.querySelectorAll("select[data-lb]").forEach((s2) => s2.onchange = () => {
    const box = s2.parentElement.querySelector(".pm-lbc");
    if (box) box.hidden = s2.value !== "custom";
  });
  $("#pm-save", host).onclick = async (e) => {
    const b = e.currentTarget;
    b.disabled = true;
    try {
      const data = readForm(host);
      const sel = userOf();
      const rp2 = rolePermsOf(sel);
      const payload = rp2 ? stripInherited(data, rp2) : data;
      await savePerms(st3.uid, payload);
      st3.all.set(st3.uid, payload);
      const alt = userOf().alt;
      if (alt) {
        st3.all.delete(alt);
        clearPerms(alt).catch(() => {
        });
      }
      if (sel.isRole && st3.roles && !st3.roles.some((r) => r.uid === st3.uid)) {
        st3.roles.push({ uid: st3.uid, role: "mgr", isRole: true, key: st3.uid.slice(5), name: st3.uid.slice(5), sub: "Role matrix" });
        st3.users = st3.roles.concat(st3.users.filter((x4) => !x4.isRole));
      }
      paint(host);
      toast2(sel.isRole ? "Role matrix saved \u2014 applies to every user on this role" : "Permissions saved and updated for the user immediately", "ok");
    } catch (x3) {
      toast2(x3.message || String(x3), "err", 5e3);
      b.disabled = false;
    }
  };
  $("#pm-addrole", host).onclick = () => {
    const raw = window.prompt("New role name (same word used in the user's role field, e.g. accountant)", "");
    const nm = String(raw || "").trim();
    if (!nm) return;
    const uid = "role-" + nm;
    if (!st3.users.some((x4) => x4.uid === uid)) {
      st3.roles = st3.roles || [];
      st3.roles.push({ uid, role: "mgr", isRole: true, key: nm, name: nm, sub: "Role matrix \xB7 " + nm });
      st3.users = st3.roles.concat(st3.users.filter((x4) => !x4.isRole));
    }
    st3.uid = uid;
    paint(host);
  };
  $("#pm-reset", host).onclick = async (e) => {
    const b = e.currentTarget;
    b.disabled = true;
    try {
      await clearPerms(st3.uid);
      st3.all.delete(st3.uid);
      const alt2 = userOf().alt;
      if (alt2) {
        st3.all.delete(alt2);
        clearPerms(alt2).catch(() => {
        });
      }
      paint(host);
      toast2(userOf().isRole ? "Role matrix cleared (this role allows everything again)" : "User returned to default permissions (everything allowed)", "ok");
    } catch (x3) {
      toast2(x3.message || String(x3), "err", 5e3);
      b.disabled = false;
    }
  };
}
var dash_page_perms_default = {
  title: "Permissions",
  async render(host) {
    css2();
    if (!st3.ready) {
      host.innerHTML = skeleton(3);
      try {
        await load();
      } catch (e) {
        host.innerHTML = `<div class="alert alert-danger">Could not load permissions: ${esc(e.message)}</div>`;
        return;
      }
    }
    paint(host);
  }
};

// shared-push-config.js
var PUSH_VAPID = "BGalMKUg1PPPp0WOUIbxslo3y2r0qKXSicS7NBB4CmvvyLVdIoUEegfbaNg9QOas9dtHL4u6pDAhfmbM6QLAnHM";

// shared-push.js
var SW_URL = "push-sw.js";
var SW_SCOPE = "./push-scope/";
var MSG2 = "https://www.gstatic.com/firebasejs/10.12.2/firebase-messaging.js";
function pushSupported() {
  if (hybridNative) return true;
  try {
    return "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;
  } catch (e) {
    return false;
  }
}
function pushConfigured() {
  return hybridNative || !!PUSH_VAPID;
}
function pushPermission() {
  if (hybridNative) return nativePushPermission();
  try {
    return typeof Notification !== "undefined" ? Notification.permission : "default";
  } catch (e) {
    return "default";
  }
}
var regP = null;
function registration() {
  if (!regP) regP = navigator.serviceWorker.register(SW_URL, { scope: SW_SCOPE });
  return regP;
}
async function enablePush() {
  if (hybridNative) return nativePushToken(true);
  if (!pushConfigured()) throw new Error("Notifications are not enabled in this build yet (the notifications key has not been added)");
  if (!pushSupported()) throw new Error("This browser does not support phone notifications. Open the site in Chrome, not inside a WebView app");
  const perm = pushPermission() === "granted" ? "granted" : await Notification.requestPermission();
  if (perm !== "granted") throw new Error("Notifications were not allowed. Open the site settings in the browser, allow notifications, then try again");
  const reg = await registration();
  const mod = await import(MSG2);
  const messaging = mod.getMessaging(app);
  const token2 = await mod.getToken(messaging, { vapidKey: PUSH_VAPID, serviceWorkerRegistration: reg });
  if (!token2) throw new Error("Could not get the device token from Google");
  return token2;
}
async function existingToken() {
  if (hybridNative) return nativePushToken().catch(() => "");
  if (!pushConfigured() || !pushSupported() || pushPermission() !== "granted") return "";
  try {
    const reg = await registration();
    const mod = await import(MSG2);
    const messaging = mod.getMessaging(app);
    return await mod.getToken(messaging, { vapidKey: PUSH_VAPID, serviceWorkerRegistration: reg }) || "";
  } catch (e) {
    return "";
  }
}

// dash-pushui.js
var lastToken = "";
async function initPush() {
  try {
    const tk = await existingToken();
    if (tk) {
      lastToken = tk;
      await saveDeviceToken(tk);
    }
  } catch (e) {
  }
}
function openPushPanel() {
  const supported = pushSupported(), configured = pushConfigured(), perm = pushPermission();
  const on = supported && configured && perm === "granted" && !!lastToken;
  const status = !configured ? t("Notifications are not enabled in this build yet (the notifications key has not been added)") : !supported ? t("This browser does not support phone notifications. Open the site in Chrome, not inside a WebView app") : on ? t("Notifications are on for this device") : t("Allow notifications to get an alert when a message or a plan approval arrives");
  const body = `<div class="${on ? "" : "mb-3"}">${esc(status)}</div>
    ${on ? "" : `<button class="btn btn-gold w-100" id="pk-on" ${!supported || !configured ? "disabled" : ""}><i class="bi bi-bell ms-1"></i> ${t("Turn on phone notifications")}</button>`}`;
  const api = modal(t("Phone notifications"), body, {
    onMount: (wrap) => {
      const b = wrap.querySelector("#pk-on");
      if (b) b.onclick = async () => {
        b.disabled = true;
        try {
          const tk = await enablePush();
          lastToken = tk;
          try {
            await saveDeviceToken(tk);
          } catch (e) {
            console.warn("token save", e);
          }
          toast2(t("Notifications are on for this device"), "ok");
          api.close();
          setTimeout(openPushPanel, 350);
        } catch (e) {
          toast2(e.message || String(e), "err", 5e3);
          b.disabled = false;
        }
      };
    }
  });
}

// dash-mobile.js
var CARD_TABLES = "table.dt, table.ff-tbl";
var TITLE_COLS = [/doctor/i, /^(full\s*)?name$/i, /^name/i, /employee/i, /^rep$/i, /rep name/i, /manager/i, /product/i, /team/i, /customer/i];
var titleIndex = (heads) => {
  for (const re of TITLE_COLS) {
    const i = heads.findIndex((h) => re.test(h));
    if (i >= 0) return i;
  }
  return heads.findIndex((h) => h);
};
function labelRow(tr, heads, first) {
  [...tr.children].forEach((td, i) => {
    const label = heads[i] || "";
    if (label) td.setAttribute("data-l", label);
    const isBulk = td.classList.contains("dt-ck") || td.classList.contains("bulk-td");
    const field = td.querySelector("button, a.btn, input, select");
    const text = (td.textContent || "").replace(/\s+/g, " ").trim();
    if (isBulk) {
      td.classList.add("m-ck");
      return;
    }
    if (i === first && !field) {
      td.classList.add("m-first");
      return;
    }
    if (field && !text) td.classList.add("m-act");
  });
}
function labelTables(root = document) {
  root.querySelectorAll(CARD_TABLES).forEach((t3) => {
    if (t3.dataset.mtReady === "v1") return;
    const heads = [...t3.querySelectorAll("thead th")].map((th) => (th.innerText || "").trim());
    if (!heads.length) return;
    t3.dataset.mtReady = "v1";
    t3.classList.add("mt-card");
    const first = titleIndex(heads);
    t3.querySelectorAll("tbody tr").forEach((tr) => labelRow(tr, heads, first));
  });
}
function labelFilters(root = document) {
  root.querySelectorAll(".filters > div, .v-track-filters > div, .bulk-bar").forEach((d) => {
    if (d.classList.contains("f-wide") || d.classList.contains("f-half")) return;
    const sel = d.querySelector("select");
    const longSel = sel && sel.selectedOptions && sel.selectedOptions[0] && (sel.selectedOptions[0].textContent || "").length > 13;
    const wide = longSel || d.querySelector(".pk, input[type=text], input[type=search], input:not([type]), .btn-group, .dt-hint");
    d.classList.add(wide ? "f-wide" : "f-half");
  });
}
function applyMobile(root = document) {
  labelTables(root);
  labelFilters(root);
}
var queued = false;
function initMobile() {
  applyMobile();
  if (window.__ptMobileObs) return;
  window.__ptMobileObs = true;
  const obs = new MutationObserver(() => {
    if (queued) return;
    queued = true;
    requestAnimationFrame(() => {
      queued = false;
      applyMobile();
    });
  });
  obs.observe(document.body, { childList: true, subtree: true });
}

// dash-app.js
applyDir();
initTitleAnim();
var ffEmployees = ffPeoplePage("employees");
var ffManagersPage = ffPeoplePage("managers");
/* =====================================================================
   v6.129 — My Approvals, Calendar, rep band (shared helpers)
   ===================================================================== */
var repOf = (id) => id ? collValues(state.reps).find((r) => S5(r.id) === S5(id)) || null : null;
function setRepBand(host, rep) {
  const el = host && host.querySelector("#rep-band");
  if (el) el.innerHTML = repBand(rep);
}
function repBand(rep) {
  if (!rep) return "";
  const nm = rep.name || "";
  const ini = nm.split(/\s+/).filter(Boolean).slice(0, 2).map((x3) => x3[0]).join("").toUpperCase() || "?";
  const role = rep.role === "manager" || rep.isManager ? "Manager" : "Rep";
  const area = [rep.area, rep.governorate].filter(Boolean).join(" · ");
  const docs = state.doctors ? collValues(state.doctors).filter((d) => S5(d.repId) === S5(rep.id)).length : 0;
  const vwk = (state.visits || []).filter((v) => S5(v.repId) === S5(rep.id)).length;
  return `<div class="repband">
    <div class="rb-av">${esc(ini)}</div>
    <div class="rb-info">
      <div class="rb-nm">${esc(nm || "\u2014")}</div>
      <div class="rb-meta"><span class="rb-role">${esc(role)}</span><span class="rb-code">${esc(nc3(rep.code) || "\u2014")}</span>${area ? `<span class="rb-area"><i class="bi bi-geo-alt"></i>${esc(area)}</span>` : ""}</div>
    </div>
    <div class="rb-stats"><div><b>${docs}</b><span>Doctors</span></div><i></i><div><b>${vwk}</b><span>Visits</span></div></div>
  </div>`;
}

/* ---------------- My Approvals ---------------- */
var approvalsPageObj = (() => {
  let host = null, all = [], loaded2 = false, err = null, tab = "all", q2 = "", repF = "", unwatch = null;
  const KINDS = [
    { k: "all", l: "All pending", i: "bi-inboxes" },
    { k: "leave", l: "Leaves", i: "bi-suitcase2" },
    { k: "timeoff", l: "Time off", i: "bi-clock-history" },
    { k: "expense", l: "Expenses", i: "bi-receipt" },
    { k: "carexpense", l: "Car expenses", i: "bi-fuel-pump" },
    { k: "crequest", l: "Customer requests", i: "bi-capsule-pill" },
    { k: "event", l: "Events", i: "bi-calendar2-event" }
  ];
  const metaOf = (k) => KINDS.find((x3) => x3.k === k) || KINDS[0];
  const load = async () => {
    try {
      const kinds = ["leave", "timeoff", "expense", "carexpense", "crequest", "event"];
      const lists = await Promise.all(kinds.map((k) => loadKind(k).catch(() => [])));
      const seen = new Set();
      const merged = [];
      const add = (r) => {
        const key = r.rowKey || `${r.source || ""}/${r.id || ""}`;
        if (key && seen.has(key)) return;
        if (key) seen.add(key);
        merged.push(r);
      };
      lists.flat().forEach(add);
      // 6.158: a per-kind query can come back empty (missing index or an old record with
      // no kind). Read the whole collection once and bucket it here so no tab stays empty.
      const short = lists.some((l) => !l.length);
      if (short || !merged.length) {
        const every = await managerRequestRowsAll(COL4, { managerId: state.me?.role === "supervisor" ? state.uid : "" }).catch(() => []);
        every.forEach(add);
      }
      all = merged.filter((r) => lvStKey(r) === "pending");
      err = null;
    } catch (e) {
      err = e;
    }
    loaded2 = true;
    draw();
  };
  const whenOf = (r) => {
    if (r.kind === "leave" || r.kind === "timeoff") return `${esc(fmtDay2(r.from))}${r.to && r.to !== r.from ? ` \u2192 ${esc(fmtDay2(r.to))}` : ""}`;
    if (r.kind === "carexpense") return `${esc(fmtDay2(r.date))} · ${num4(r.km).toLocaleString("en-US")} km`;
    if (r.kind === "event") return esc(fmtDay2(r.eventDate || r.date));
    return esc(fmtDay2(r.date));
  };
  const whoOf = (r) => r.employeeName || r.customerName || "\u2014";
  const hay = (r) => [r.employeeName, r.customerName, r.code, r.type, r.leaveType, r.title, r.status, lvStatusWord(r), r.from, r.to, r.date, r.eventDate, r.targetDate, r.description, r.area, r.amount, r.managerName, r.doctorName, r.repName, r.branch, r.specialty, r.withManager, r.city, r.product].map((v) => S5(v)).join(" ").toLowerCase();
  const rowsFor = (k) => all.filter((r) => k === "all" || reqKindOf(r) === k).filter((r) => !repF || S5(r.code) === repF).filter((r) => !q2 || hay(r).includes(q2));
  function draw() {
    if (!host || !host.isConnected) return;
    const counts = {};
    KINDS.forEach((k) => {
      counts[k.k] = rowsFor(k.k).length;
    });
    const list3 = rowsFor(tab);
    host.innerHTML = `
      ${err ? `<div class="alert alert-warning py-2 small">Approvals did not load (${esc(errText(err))}). Use the reload icon.</div>` : ""}
      ${lvHeader("My Approvals", "Employee / customer / type", "")}
      <div class="apv-rep"><span>Employee</span><div id="apv-rep" class="apv-rep-pick"></div></div>
      <div class="apv-tabs">${KINDS.map((k) => `<button type="button" class="apv-tab${tab === k.k ? " on" : ""}" data-apvtab="${k.k}"><i class="bi ${k.i}"></i><span>${esc(k.l)}</span><b>${counts[k.k] || 0}</b></button>`).join("")}</div>
      <div class="lvcard">
        <div id="apv-body"></div>
      </div>`;
    lvWireIcons(host, () => load(), "apv");
    wireReport(host, "apv", { title: "My Approvals", name: "Approvals", filename: `approvals-${(/* @__PURE__ */ new Date()).toISOString().slice(0, 10)}.xlsx`, meta: () => [`${list3.length} pending`] });
    const repBox = $("#apv-rep", host);
    if (repBox) {
      const repItems = [...state.reps.values()].map((r) => ({ v: S5(r.code), label: S5(r.name) || S5(r.code), sub: S5(r.code) })).sort((a, b) => a.label.localeCompare(b.label));
      repBox.innerHTML = picker({ id: "apv-rep-pick", value: repF, allLabel: "All employees", placeholder: "Search employee name or code", items: repItems });
      bindPicker(host, "apv-rep-pick", (value) => {
        repF = value;
        draw();
      });
    }
    const s2 = $("[data-lvsearch]", host);
    if (s2) {
      s2.value = q2;
      s2.oninput = () => {
        q2 = s2.value.trim().toLowerCase();
        const pos = s2.selectionStart;
        draw();
        try {
          autoBottomSearch(host);
        } catch (e) {
        }
        const again = $("[data-lvsearch]", host);
        if (again) {
          again.focus();
          try {
            again.setSelectionRange(pos, pos);
          } catch (e) {
          }
        }
      };
    }
    $$("[data-apvtab]", host).forEach((b) => {
      b.onclick = () => {
        tab = b.dataset.apvtab;
        draw();
      };
    });
    const body = $("#apv-body", host);
    if (!loaded2) {
      body.innerHTML = skeleton(2);
      return;
    }
    if (!list3.length) {
      body.innerHTML = empty("bi-check2-circle", "Nothing waiting for approval.");
      return;
    }
    const coordRe = /^-?\d{1,3}\.\d{3,}\s*,\s*-?\d{1,3}\.\d{3,}$/;
    const carPlaceA = (r, w) => {
      const nm = S5(r[w + "Name"]);
      if (nm) return nm;
      const v = S5(r[w]);
      return v && !coordRe.test(v) ? v : "";
    };
    const revA = (r) => recRev(r);
    const roiA = (r) => recRoi(r);
    const actCell = (r) => {
      const key = esc(r.rowKey || r.id);
      return `<div class="lvact"><button type="button" class="ok" data-apvok="${key}" title="Approve" aria-label="Approve"><i class="bi bi-check2"></i></button><button type="button" class="no" data-apvno="${key}" title="Reject" aria-label="Reject"><i class="bi bi-x-lg"></i></button></div>`;
    };
    // 6.163: allowOf / takenFor live inside the leaves page. The approvals page used them
    // without defining them, which threw "allowOf is not defined" as soon as the Leaves
    // tab finally had rows to draw. They are defined here for this page.
    const leaveAllowOf = (r) => {
      const pol = state.leavePolicy || {};
      const rs = state.branding?.roleSettings || {};
      const raw = pol.managerDays != null || pol.repDays != null ? pol.repDays : rs.rep && rs.rep.leaveBalance;
      const n = Number(raw);
      return Number.isFinite(n) && n > 0 ? n : null;
    };
    const dayDiff = (a, b, half) => {
      const d1 = new Date(String(a || "") + "T00:00:00"), d2 = new Date(String(b || a || "") + "T00:00:00");
      if (isNaN(d1) || isNaN(d2)) return 0;
      const n = Math.max(0, Math.round((d2 - d1) / 864e5) + 1);
      return half && n === 1 ? 0.5 : n;
    };
    const leaveDaysOf = (r) => {
      const a = S5(r.from), b = S5(r.to) || a;
      const d1 = new Date(a + "T00:00:00"), d2 = new Date(b + "T00:00:00");
      if (isNaN(d1) || isNaN(d2)) return 0;
      const n = Math.max(0, Math.round((d2 - d1) / 864e5) + 1);
      const ss = S5(r.startShift).toUpperCase(), es = S5(r.endShift).toUpperCase();
      if (!ss && !es) return n;
      if (n === 1) return ss === "AM" && es === "PM" ? 1 : 0.5;
      let out = n;
      if (ss === "PM") out -= 0.5;
      if (es === "AM") out -= 0.5;
      return Math.max(0, out);
    };
    const nonDeductType = (x3) => {
      const t4 = S5(x3.leaveType || x3.type).toLowerCase();
      return t4 === "public" || t4.startsWith("instead of");
    };
    const leaveTakenFor = (r) => (all || []).filter((x3) => S5(x3.kind) === "leave" && lvStKey(x3) === "approved" && !nonDeductType(x3) && S5(x3.code) === S5(r.code) && S5(x3.from).slice(0, 4) === S5(r.from).slice(0, 4)).reduce((t3, x3) => t3 + leaveDaysOf(x3), 0);
    const colsFor = (k) => {
      if (k === "leave" || k === "timeoff") {
        return [
          { t: "Employee", cell: (r) => `<span class="nm2">${esc(r.employeeName || "\u2014")}</span>` },
          { t: "Code", cell: (r) => esc(r.code || "") },
          { t: "Type", cls: "g", cell: (r) => `<span class="lvtag">${esc(S5(r.leaveType || r.type || "").trim() || "\u2014")}</span>` },
          { t: "From", cls: "g", cell: (r) => `${esc(fmtDay(r.from))}${r.startShift ? ` · ${esc(r.startShift)}` : r.startTime ? ` · ${esc(fmtClock(r.startTime))}` : ""}` },
          { t: "To", cell: (r) => `${esc(fmtDay(r.to || r.from))}${r.endShift ? ` · ${esc(r.endShift)}` : r.endTime ? ` · ${esc(fmtClock(r.endTime))}` : ""}` },
          ...k === "leave" ? [{ t: "Balance", cls: "g", cell: (r) => {
            const a = leaveAllowOf(r);
            return a == null ? `<span class="lvhint">not set</span>` : `<span class="num">${a}</span>`;
          } }] : [],
          { t: "Taken", cls: "g", cell: (r) => {
            const tk = leaveTakenFor(r);
            return `<span class="num${tk ? "" : " zero"}">${tk}</span>`;
          } },
          ...k === "leave" ? [{ t: "Remaining", cls: "g", cell: (r) => {
            const a = leaveAllowOf(r);
            if (a == null) return `<span class="lvhint">not set</span>`;
            const left = Math.max(0, a - leaveTakenFor(r));
            return `<span class="num" style="color:${left > 0 ? "var(--ok)" : "var(--bad)"}">${left}</span>`;
          } }] : [],
          { t: "Status", cls: "g", cell: (r) => lvPill(r) },
          { t: "Action", cls: "g", cell: actCell }
        ];
      }
      if (k === "expense") {
        return [
          { t: "Employee", cell: (r) => `<span class="nm2">${esc(r.employeeName || "\u2014")}</span>` },
          { t: "Code", cell: (r) => esc(r.code || "") },
          { t: "Date", cls: "g", cell: (r) => esc(fmtDay2(r.date)) },
          { t: "Type", cls: "g", cell: (r) => `<span class="lvtag">${esc(r.type || "\u2014")}</span>` },
          { t: "Cost", cls: "g", cell: (r) => `<span class="num">${lvNum(r.amount)}</span>` },
          { t: "Status", cls: "g", cell: (r) => lvPill(r) },
          { t: "Action", cls: "g", cell: actCell }
        ];
      }
      if (k === "carexpense") {
        return [
          { t: "Employee", cell: (r) => `<span class="nm2">${esc(r.employeeName || "\u2014")}</span>` },
          { t: "Code", cell: (r) => esc(r.code || "") },
          { t: "Date", cls: "g", cell: (r) => esc(fmtDay2(r.date)) },
          { t: "From", cls: "g", cell: (r) => esc(carPlaceA(r, "from") || "\u2014") },
          { t: "To", cls: "g", cell: (r) => esc(carPlaceA(r, "to") || "\u2014") },
          { t: "Distance", cls: "g", cell: (r) => `<span class="num">${num4(r.km).toLocaleString("en-US")}</span> <span class="lvhint">km</span>` },
          { t: "Cost", cls: "g", cell: (r) => `<span class="num">${lvNum(r.amount)}</span>` },
          { t: "Status", cls: "g", cell: (r) => lvPill(r) },
          { t: "Action", cls: "g", cell: actCell }
        ];
      }
      if (k === "crequest") {
        return [
          { t: "Customer name", cell: (r) => `<span class="nm2">${esc(r.customerName || "\u2014")}</span><span class="sub2">${esc(r.mobile || "")}</span>` },
          { t: "Employee", cell: (r) => esc(r.employeeName || "\u2014") },
          { t: "Date", cls: "g", cell: (r) => `<span class="sub2">Request date <b>${esc(fmtDay2(r.date))}</b></span><span class="sub2">Target date <b>${esc(fmtDay2(r.targetDate) || "\u2014")}</b></span>` },
          { t: "Budget cost", cls: "g", cell: (r) => `<span class="num">${lvNum(recCost(r))}</span>` },
          { t: "Rev", cls: "g", cell: (r) => revA(r) == null ? `<span class="num zero">\u2014</span>` : `<span class="num">${lvNum(revA(r))}</span>` },
          { t: "ROI", cls: "g", cell: (r) => roiA(r) == null ? `<span class="num zero">\u2014</span>` : `<span class="num">${roiA(r).toFixed(0)}%</span>` },
          { t: "Status", cls: "g", cell: (r) => lvPill(r) },
          { t: "Action", cls: "g", cell: actCell }
        ];
      }
      if (k === "event") {
        return [
          { t: "Title", cell: (r) => `<span class="nm2">${esc(r.title || "\u2014")}</span><span class="sub2">${esc(r.venue || "")}</span>` },
          { t: "Type", cell: (r) => `<span class="lvtag">${esc(r.type || "\u2014")}</span>` },
          { t: "Event date", cls: "g", cell: (r) => esc(fmtDay2(r.eventDate || r.date)) },
          { t: "Employee", cls: "g", cell: (r) => esc(r.employeeName || "\u2014") },
          { t: "Team", cls: "g", cell: (r) => esc(teamOf(r) || "\u2014") },
          { t: "Invites", cls: "g", cell: (r) => `<span class="num">${num4(r.inviteeCount || (Array.isArray(r.invitees) ? r.invitees.length : 0))}</span>` },
          { t: "Cost / doctor", cls: "g", cell: (r) => `<span class="num">${lvNum(r.costPerDoctor)}</span>` },
          { t: "Total cost", cls: "g", cell: (r) => `<span class="num">${lvNum(r.amount)}</span>` },
          { t: "Status", cls: "g", cell: (r) => lvPill(r) },
          { t: "Action", cls: "g", cell: actCell }
        ];
      }
      return [
        { t: "Request", cell: (r) => {
          const m = metaOf(r.kind);
          return `<div class="apv-req"><span class="apv-ic"><i class="bi ${m.i}"></i></span><div><b>${esc(m.l)}</b><span>${esc(r.type || r.title || "")}</span></div></div>`;
        } },
        { t: "Employee", cls: "g", cell: (r) => `<span class="nm2">${esc(whoOf(r))}</span><span class="sub2">${esc(nc3(r.code) || "")}</span>` },
        { t: "When", cls: "g", cell: (r) => whenOf(r) },
        { t: "Amount", cls: "g", cell: (r) => r.amount ? `<span class="num">${lvNum(r.amount)}</span>` : `<span class="num zero">\u2014</span>` },
        { t: "Status", cls: "g", cell: (r) => lvPill(r) },
        { t: "Action", cls: "g", cell: actCell }
      ];
    };
    body.innerHTML = lvTable(colsFor(tab), list3);
    $$("[data-apvok],[data-apvno]", body).forEach((b) => {
      b.onclick = async (ev) => {
        ev.stopPropagation();
        const id = b.dataset.apvok || b.dataset.apvno;
        const r = all.find((x3) => (x3.rowKey || x3.id) === id);
        if (!r || b.disabled) return;
        b.disabled = true;
        try {
          if (await decide2(r, b.dataset.apvok ? "approved" : "rejected")) await load();
        } catch (e) {
          toast2(e.message || String(e), "err");
        } finally {
          b.disabled = false;
        }
      };
    });
  }
  return {
    title: "My Approvals",
    render(h) {
      host = h;
      if (!unwatch) unwatch = watchRequests(() => {
        if (host && host.isConnected) load();
      }, reqScope());
      draw();
      load();
    },
    destroy() {
      host = null;
      if (unwatch) {
        unwatch();
        unwatch = null;
      }
    }
  };
})();

/* ---------------- Calendar (month view) ---------------- */
var calendarPageObj = (() => {
  let host = null, loaded2 = false, err = null, month = "", rep = "", leaves = [], toffs = [], trips = [], events2 = [], unwatch = null;
  const WD = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  const monthOf = (k) => (S5(k) || iso(new Date())).slice(0, 7);
  const load = async () => {
    try {
      const [lv, to, ex, ce, ev] = await Promise.all([loadKind("leave").catch(() => []), loadKind("timeoff").catch(() => []), loadKind("expense").catch(() => []), loadKind("carexpense").catch(() => []), loadKind("event").catch(() => [])]);
      leaves = lv.filter((r) => lvStKey(r) === "approved");
      toffs = to.filter((r) => lvStKey(r) === "approved");
      // 6.174: مصاريف السفر والإيفنتس بتظهر في التقويم كمان
      trips = [...ex, ...ce].filter((r) => lvStKey(r) !== "rejected");
      events2 = ev.filter((r) => lvStKey(r) !== "rejected");
      err = null;
    } catch (e) {
      err = e;
    }
    loaded2 = true;
    draw();
  };
  const repRows = () => collValues(state.reps);
  const matchRep = (r) => !rep || S5(r.employeeId) === S5(rep) || S5(r.repId) === S5(rep) || (() => {
    const e = repRows().find((x3) => S5(x3.id) === S5(rep));
    return e && nc3(e.code) && nc3(e.code) === nc3(r.code);
  })();
  const inSpan = (r, key) => {
    const f = S5(r.from), t2 = S5(r.to || r.from);
    return f && f <= key && t2 >= key;
  };
  const daysInMonth = () => {
    const [y, m] = (month || monthOf(iso(new Date()))).split("-").map(Number);
    const first = new Date(y, m - 1, 1);
    const count = new Date(y, m, 0).getDate();
    const lead = first.getDay();
    const cells = [];
    for (let i = 0; i < lead; i++) cells.push(null);
    for (let d = 1; d <= count; d++) cells.push(new Date(y, m - 1, d));
    while (cells.length % 7) cells.push(null);
    return cells;
  };
  function draw() {
    if (!host || !host.isConnected) return;
    if (!month) month = monthOf(iso(new Date()));
    const cells = daysInMonth();
    const today2 = iso(new Date());
    const mine = (state.visits || []).filter((v) => S5(v.dayKey).slice(0, 7) === month && (!rep || S5(v.repId) === S5(rep)));
    const lvMine = leaves.filter((r) => matchRep(r) && S5(r.from).slice(0, 7) <= month && S5(r.to || r.from).slice(0, 7) >= month);
    const toMine = toffs.filter((r) => matchRep(r) && S5(r.from).slice(0, 7) <= month && S5(r.to || r.from).slice(0, 7) >= month);
    const totalVisits = mine.length;
    const [yy, mm] = month.split("-").map(Number);
    const lastDay = new Date(yy, mm, 0).getDate();
    const fromK = `${month}-01`, toK = `${month}-${String(lastDay).padStart(2, "0")}`;
    const plansArr = [...state.plans.values()];
    const doneSet = doneKeySet(state.visits || []);
    const due = plannedIn(plansArr, fromK, toK, { rep }).filter((i) => i.dayKey <= today2);
    const openN = due.filter((i) => !isDone(i, doneSet)).length;
    const doneN = visitsIn(state.visits || [], fromK, toK, { rep }).length;
    const repObj = rep ? repRows().find((x3) => S5(x3.id) === S5(rep)) || null : null;
    const repIni = repObj ? S5(repObj.name).trim().split(/\s+/).slice(0, 2).map((w) => w[0] || "").join("").toUpperCase() : "";
    const weeks = [];
    for (let i = 0; i < cells.length; i += 7) weeks.push(cells.slice(i, i + 7));
    // 6.174: نفس التولتيب المنسّق لكل نوع (زيارة · إجازة · تايم أوف · مصروف سفر · إيفنت)
    const tipOf = (title, rows) => `<div class="c2-tip"><b>${esc(title)}</b>${rows.filter(Boolean).map((r) => `<span>${r}</span>`).join("")}</div>`;
    const bar = (lab, ic, cls, n, tip, body) => `<div class="c2-bar ${cls}"${tip ? ` data-cal-tip="${esc(tip)}"` : ""}${body ? ` data-cal-body="${esc(body)}"` : ""}><i class="bi ${ic}"></i>${lab}${n ? `<span>${n} visit${n === 1 ? "" : "s"}</span>` : "<span></span>"}</div>`;
    host.innerHTML = `
      ${err ? `<div class="alert alert-warning py-2 small">The calendar could not load leaves and time off. Visits still show.</div>` : ""}
      ${lvHeader("Calendar", "", "")}
      <div class="lvkpis">
        <div class="lvkpi ok"><span class="ic"><i class="bi bi-check2-circle"></i></span><div><b>${doneN}</b><span>Visits done</span></div></div>
        <div class="lvkpi gd"><span class="ic"><i class="bi bi-hourglass-split"></i></span><div><b>${openN}</b><span>Still open</span></div></div>
        <div class="lvkpi"><span class="ic"><i class="bi bi-suitcase2"></i></span><div><b>${lvMine.length}</b><span>Leave days</span></div></div>
        <div class="lvkpi"><span class="ic"><i class="bi bi-clock-history"></i></span><div><b>${toMine.length}</b><span>Time off</span></div></div>
      </div>
      <div class="lvcard">
        <div class="lvfilters">
          <div><span class="lvhint">Month</span><input type="month" id="cal-month" value="${esc(month)}" style="width:150px"></div>
          ${lvCombo("cal-rep", "Employee", 230)}
          <div class="cal-quick"><button type="button" class="btn btn-soft btn-sm" data-calstep="0">This month</button></div>
        </div>

        <div class="c2-top wk1">
          <div class="c2-rep">
            <span class="av">${esc(repIni || "ALL")}</span>
            <div><b>${esc(repObj ? repObj.name || "" : "All employees")}</b><small>${esc(repObj ? [repObj.code, repObj.area].filter(Boolean).join(" · ") : `${repRows().length} employees`)}</small></div>
            <span class="pl-chip">${esc(repObj ? "Rep" : "All")}</span>
          </div>
          <div class="c2-nav">
            <button type="button" class="c2-nb" data-calstep="-1" title="Previous month" aria-label="Previous month"><i class="bi bi-chevron-left"></i></button>
            <span class="c2-mo">${esc(new Date(yy, mm - 1, 1).toLocaleDateString("en-GB", { month: "long" }))} <b>${yy}</b></span>
            <button type="button" class="c2-nb" data-calstep="1" title="Next month" aria-label="Next month"><i class="bi bi-chevron-right"></i></button>
          </div>
        </div>

        <div class="c2-grid">
          ${WD.map((w) => `<div class="c2-dow">${w}</div>`).join("")}
          ${weeks.map((wk) => `<div class="c2-week"><div class="c2-wk">${esc(iso(wk.find((d) => d) || new Date()).slice(0, 10))}</div>${wk.map((d) => {
    if (!d) return `<div class="c2-cell out"></div>`;
    const key = iso(d);
    const weekend = d.getDay() === 4 || d.getDay() === 5;
    const dv = mine.filter((v) => S5(v.dayKey) === key);
    const am = dv.filter((v) => S5(v.shift) !== "PM").length;
    const pm = dv.filter((v) => S5(v.shift) === "PM").length;
    const lvRow = lvMine.find((r) => inSpan(r, key));
    const toRow = toMine.find((r) => inSpan(r, key));
    const bars = [];
    const span = (r) => `${fmtDay2(r.from)}${S5(r.to) && S5(r.to) !== S5(r.from) ? " \u2192 " + fmtDay2(r.to) : ""}${S5(r.startShift) ? " · " + S5(r.startShift) : ""}${S5(r.endShift) ? " \u2192 " + S5(r.endShift) : ""}`;
    const who = (r) => r.employeeName || (state.reps.get(r.repId) || {}).name || "";
    const tripRow = trips.find((r) => S5(r.date) === key && matchRep(r));
    const evRow = events2.find((r) => S5(r.eventDate || r.date) === key && matchRep(r));
    const tripBody = (r) => [`${who(r)}`, `${num4(r.km).toLocaleString("en-US")} km${r.fromName || r.toName ? ` · ${S5(r.fromName) || "\u2014"} \u2192 ${S5(r.toName) || "\u2014"}` : ""}`, `${money(r.amount)} · ${lvStatusWord(r)}`].join("|");
    const evBody = (r) => [`${S5(r.title) || "Event"}`, `${who(r)}${r.area ? " · " + S5(r.area) : ""}`, `${S5(r.type) || "Event"} · ${money(r.cost || r.totalCost)} · ${lvStatusWord(r)}`].join("|");
    if (lvRow) bars.push(bar(esc(S5(lvRow.type) || "Leave"), "bi-sun", "lv", 0, `${S5(lvRow.type) || "Leave"} · ${who(lvRow)} · ${span(lvRow)} · ${lvStatusWord(lvRow)}`, [`${who(lvRow)}`, span(lvRow), `${S5(lvRow.type) || "Leave"} · ${lvStatusWord(lvRow)}`].join("|")));
    if (toRow) bars.push(bar(esc(S5(toRow.type || toRow.timeOffType) || "Time off"), "bi-hourglass-split", "to", 0, `${S5(toRow.type || toRow.timeOffType) || "Time off"} · ${who(toRow)} · ${span(toRow)} · ${lvStatusWord(toRow)}`, [`${who(toRow)}`, span(toRow), `${S5(toRow.type || toRow.timeOffType) || "Time off"} · ${lvStatusWord(toRow)}`].join("|")));
    if (tripRow) bars.push(bar("Travel", "bi-car-front", "tr", 0, `Travel expense · ${who(tripRow)} · ${money(tripRow.amount)}`, tripBody(tripRow)));
    if (evRow) bars.push(bar("Event", "bi-calendar2-event", "ev", 0, `${S5(evRow.title) || "Event"} · ${who(evRow)}`, evBody(evRow)));
    if (weekend) bars.push(bar("Weekend", "bi-sun-fill", "wk"));
    {
      const inAm = dv.filter((v) => S5(v.shift) !== "PM"), inPm = dv.filter((v) => S5(v.shift) === "PM");
      const vBody = (list3) => list3.map((v) => `${S5(v.doctorName) || "Visit"}${v.area ? " · " + S5(v.area) : ""}${v.repName ? " · " + S5(v.repName) : ""}`).slice(0, 6).join("|");
      bars.push(bar("AM", am ? "bi-check2" : "bi-dash-lg", am ? "ok" : "no", am, am ? `${am} visit${am === 1 ? "" : "s"} · AM` : "No visits in the morning", am ? vBody(inAm) : ""));
      bars.push(bar("PM", pm ? "bi-check2" : "bi-dash-lg", pm ? "ok" : "no", pm, pm ? `${pm} visit${pm === 1 ? "" : "s"} · PM` : "No visits in the evening", pm ? vBody(inPm) : ""));
    }
    return `<div class="c2-cell${weekend ? " we" : ""}${key === today2 ? " today" : ""}">
      <div class="c2-dn"><span class="c2-dwl">${esc(WD[d.getDay()])}</span>${d.getDate()}${weekend ? '<span class="c2-wbadge">Weekend</span>' : ""}</div>
      <div class="c2-bars">${bars.join("")}</div>
    </div>`;
  }).join("")}</div>`).join("")}
        </div>
      </div>`;
    wireReport(host, "cal", {
      title: "Calendar",
      name: "Calendar",
      filename: `calendar-${month}.xlsx`,
      meta: () => [`Month ${month}`, `${doneN} visits done`, `${openN} still open`],
      getPart: () => ({
        name: "Calendar",
        headers: ["Date", "Day", "AM visits", "PM visits", "Leave", "Time off"],
        rows: cells.filter(Boolean).map((d) => {
          const key = iso(d);
          const dv = mine.filter((v) => S5(v.dayKey) === key);
          return [key, WD[d.getDay()], dv.filter((v) => S5(v.shift) !== "PM").length, dv.filter((v) => S5(v.shift) === "PM").length, lvMine.some((r) => inSpan(r, key)) ? "Yes" : "", toMine.some((r) => inSpan(r, key)) ? "Yes" : ""];
        })
      })
    });
    lvWireIcons(host, () => load(), "cal");
    // 6.174: تولتيب منسّق واحد لكل الأنواع (زيارة · إجازة · تايم أوف · مصروف سفر · إيفنت)
    (() => {
      let tip = document.getElementById("c2-tip");
      if (!tip) {
        tip = document.createElement("div");
        tip.id = "c2-tip";
        tip.className = "c2-tipbox";
        tip.hidden = true;
        document.body.appendChild(tip);
      }
      const show = (el) => {
        const title = el.getAttribute("data-cal-tip") || "";
        if (!title) return;
        const body = (el.getAttribute("data-cal-body") || "").split("|").filter(Boolean);
        tip.innerHTML = `<b>${esc(title)}</b>${body.map((x3) => `<span>${esc(x3)}</span>`).join("")}`;
        tip.hidden = false;
        const r = el.getBoundingClientRect();
        const w = tip.offsetWidth, h = tip.offsetHeight;
        let left = Math.min(Math.max(8, r.left + r.width / 2 - w / 2), window.innerWidth - w - 8);
        let top = r.top - h - 8;
        if (top < 8) top = r.bottom + 8;
        tip.style.left = left + "px";
        tip.style.top = top + "px";
      };
      const hide = () => {
        tip.hidden = true;
      };
      host.querySelectorAll("[data-cal-tip]").forEach((el) => {
        el.addEventListener("mouseenter", () => show(el));
        el.addEventListener("focus", () => show(el));
        el.addEventListener("mouseleave", hide);
        el.addEventListener("blur", hide);
      });
      host.addEventListener("scroll", hide, { passive: true });
    })();
    const mi = $("#cal-month", host);
    if (mi) mi.onchange = () => {
      month = mi.value || month;
      draw();
    };
    lvWireCombo(host, "cal-rep", [{ v: "", label: "All employees" }].concat(repRows().slice().sort((a, b) => S5(a.name).localeCompare(S5(b.name))).map((e) => ({ v: e.id, label: e.name || "", code: nc3(e.code) || "" }))), (v) => {
      rep = v;
      draw();
    });
    $$("[data-calstep]", host).forEach((b) => {
      b.onclick = () => {
        const n = Number(b.dataset.calstep);
        const [y, m] = month.split("-").map(Number);
        const d = new Date(y, m - 1 + n, 1);
        month = iso(d).slice(0, 7);
        draw();
      };
    });
  }
  return {
    title: "Calendar",
    render(h) {
      host = h;
      if (!unwatch) unwatch = watchRequests(() => {
        if (host && host.isConnected) load();
      }, reqScope());
      draw();
      load();
    },
    destroy() {
      host = null;
      if (unwatch) {
        unwatch();
        unwatch = null;
      }
    }
  };
})();

var PAGES = {
  overview: [dash_page_overview_default, "bi-speedometer2"],
  reps: [dash_page_reps_default, "bi-people"],
  managers: [dash_page_managers_default, "bi-diagram-3"],
  doctors: [dash_page_customers_default, "bi-person-vcard"],
  plans: [dash_page_plans_default, "bi-calendar-week"],
  visits: [dash_page_visits_default, "bi-clipboard2-check"],
  reports: [dash_page_reports_default, "bi-file-earmark-bar-graph"],
  settings: [dash_page_settings_default, "bi-gear"],
  perms: [dash_page_perms_default, "bi-shield-lock"],
  "app-log": [dash_page_applog_default, "bi-phone"],
  "ff-employees": [ffEmployees, "bi-person-badge"],
  "ff-managers": [ffManagersPage, "bi-diagram-3"],
  "ff-teams": [dash_page_ffteams_default, "bi-people-fill"],
  "ff-products": [dash_page_ffproducts_default, "bi-box-seam"],
  "b-plans": [dash_page_bplans_default, "bi-calendar-week"],
  "b-leaves": [leavesPage, "bi-calendar-x"],
  "b-timeoff": [timeOffPage, "bi-geo-alt"],
  "b-visits": [visitsLogPage, "bi-clipboard2-check"],
  "b-movement": [movementPage, "bi-signpost-split"],
  "b-expenses": [expensesPageObj, "bi-wallet2"],
  "b-car": [carExpensesPageObj, "bi-car-front"],
  "b-reports": [dash_page_reports_default, "bi-file-earmark-bar-graph"],
  "b-requests": [requestsPageObj, "bi-inbox"],
  "b-events": [eventsPageObj, "bi-calendar-event"],
  "b-approvals": [approvalsPageObj, "bi-check2-square"],
  "calendar": [calendarPageObj, "bi-calendar3"]
};
var ADMIN_ONLY = /* @__PURE__ */ new Set(["reps", "managers", "settings", "rep", "rep-new", "perms", "app-log", "ff-employees", "ff-managers", "ff-teams", "ff-products", "b-leaves", "b-timeoff", "b-visits", "b-movement", "b-expenses", "b-car", "b-requests", "b-events", "b-approvals", "calendar"]);
var isSup = () => state.me?.role === "supervisor";
var HIDDEN = { rep: [dash_page_rep_default, "reps"], "rep-new": [dash_page_repnew_default, "reps"], doctor: [doctorImpactPage, "b-requests"] };
var ADMIN_NAV = [
  { type: "item", key: "overview", label: "Overview", icon: "bi-speedometer2" },
  { type: "item", key: "b-approvals", label: "My Approvals", icon: "bi-check2-square" },
  { type: "group", id: "ff", label: "Field Force", icon: "bi-people", items: [
    { key: "ff-employees", label: "Employees", icon: "bi-person-badge" },
    { key: "ff-managers", label: "Managers", icon: "bi-diagram-3" },
    { key: "ff-teams", label: "Team", icon: "bi-people-fill" },
    { key: "ff-products", label: "Products", icon: "bi-box-seam" }
  ] },
  { type: "group", id: "cust", label: "Customers", icon: "bi-person-vcard", items: [
    { key: "doctors", label: "Doctors", icon: "bi-person-vcard" }
  ] },
  { type: "group", id: "plan", label: "Planning", icon: "bi-calendar-week", items: [
    { key: "b-plans", label: "Visits Plans", icon: "bi-calendar-week" },
    { key: "calendar", label: "Calendar", icon: "bi-calendar3" },
    { key: "b-leaves", label: "Leaves", icon: "bi-calendar-x" },
    { key: "b-timeoff", label: "Time Off Territory", icon: "bi-geo-alt" }
  ] },
  { type: "group", id: "vis", label: "Visits", icon: "bi-clipboard2-check", items: [
    { key: "b-visits", label: "Visits Log", icon: "bi-clipboard2-check" },
    { key: "b-movement", label: "Movement Log", icon: "bi-signpost-split" }
  ] },
  { type: "group", id: "exp", label: "Expenses", icon: "bi-wallet2", items: [
    { key: "b-expenses", label: "Expenses", icon: "bi-wallet2" },
    { key: "b-car", label: "Car Expenses", icon: "bi-car-front" }
  ] },
  { type: "group", id: "mkt", label: "Marketing", icon: "bi-megaphone", items: [
    { key: "b-requests", label: "Customer Request", icon: "bi-inbox" },
    { key: "b-events", label: "Events", icon: "bi-calendar-event" }
  ] },
  { type: "group", id: "adm", label: "Administration", icon: "bi-sliders", items: [
    { key: "settings", label: "Settings", icon: "bi-gear" },
    { key: "perms", label: "Permissions", icon: "bi-shield-lock" }
  ] },
  { type: "item", key: "app-log", label: "App sign-ins", icon: "bi-phone" },
  { type: "item", key: "pv-list", label: "Reports", icon: "bi-file-earmark-bar-graph" }
];
var ADMIN_LABELS = (() => {
  const m = {};
  ADMIN_NAV.forEach((n) => {
    if (n.items) n.items.forEach((i) => {
      m[i.key] = i.label;
    });
    else if (n.key) m[n.key] = n.label;
  });
  return m;
})();

// 6.193: رقم جنب شاشات الطلبات = عدد المستني موافقة (live)
var PENDING_MAP = { crequest: "b-requests", event: "b-events", leave: "b-leaves", timeoff: "b-timeoff", expense: "b-expenses", carexpense: "b-car" };
var pendingByKind = {};
var pendingUnsub = null;
function startPendingWatch() {
  if (pendingUnsub || !signedIn) return;
  const target = isSup() ? (0, shared_fb_exports.query)((0, shared_fb_exports.collection)(db, REQUEST_COLLECTION), (0, shared_fb_exports.where)("managerId", "==", state.uid)) : (0, shared_fb_exports.collection)(db, REQUEST_COLLECTION);
  pendingUnsub = (0, shared_fb_exports.onSnapshot)(target, (snap) => {
    const m = {};
    snap.docs.forEach((d) => {
      const v = d.data() || {};
      if (lvStKey(v) !== "pending") return;
      const k = String(v.kind || "");
      m[k] = (m[k] || 0) + 1;
    });
    pendingByKind = m;
    paintPendingBadges();
  }, () => {
  });
}
function pendingCounts() {
  const byKey = {};
  Object.keys(PENDING_MAP).forEach((kind) => {
    const key = PENDING_MAP[kind];
    byKey[key] = (byKey[key] || 0) + (pendingByKind[kind] || 0);
  });
  let plansPending = 0;
  try {
    (state.plans ? [...state.plans.values()] : []).forEach((p) => {
      if (p && String(p.status || "").toLowerCase() === "submitted") plansPending += 1;
    });
  } catch (e) {
  }
  byKey["b-plans"] = (byKey["b-plans"] || 0) + plansPending;
  const total = Object.keys(PENDING_MAP).reduce((n, k) => n + (pendingByKind[k] || 0), 0);
  byKey["b-approvals"] = total;
  return byKey;
}
function paintPendingBadges() {
  if (!signedIn) return;
  // 6.197: الرقم بيظهر جنب My Approvals بس — مفيش أي رقم تاني في السايدبار
  const total = pendingCounts()["b-approvals"] || 0;
  document.querySelectorAll("a.nl[data-k]").forEach((a) => {
    const n = a.dataset.k === "b-approvals" ? total : 0;
    let b = a.querySelector(".nav-badge");
    if (!n) {
      if (b) b.remove();
      return;
    }
    if (!b) {
      b = document.createElement("span");
      b.className = "nav-badge";
      a.appendChild(b);
    }
    b.textContent = n > 99 ? "99+" : String(n);
    b.title = `${n} waiting for approval`;
  });
}
var adminNavHtml = () => {
  const allowed = new Set(Object.keys(PAGES).filter(canPage));
  let i = 0;
  return ADMIN_NAV.map((n) => {
    if (n.type === "sep") return "";
    if (n.type === "item") {
      if (!allowed.has(n.key)) return "";
      i += 1;
      const ws3 = n.key === "overview" ? `<div class="nav-sec ws-sec"><span>Workspace</span></div>` : "";
      return ws3 + `<a class="nl" href="#/${n.key}" data-k="${n.key}" style="--i:${i}" title="${esc(n.label)}"><i class="bi ${n.icon}"></i><span class="nl-t">${esc(n.label)}</span>${n.soon ? `<span class="soon-tag">Soon</span>` : ""}</a>`;
    }
    const kids = n.items.filter((x3) => allowed.has(x3.key));
    if (!kids.length) return "";
    i += 1;
    return `<div class="ng" data-g="${n.id}"><button type="button" class="ng-h" data-g="${n.id}" aria-expanded="false" style="--i:${i}"><i class="bi ${n.icon}"></i><span class="ng-t">${esc(n.label)}</span><i class="bi bi-chevron-down ng-c"></i></button><div class="ng-kids"><div>${kids.map((x3) => `<a class="nl kid" href="#/${x3.key}" data-k="${x3.key}" title="${esc(x3.label)}"><span class="kd"></span><span class="nl-t">${esc(x3.label)}</span>${x3.soon ? `<span class="soon-tag">Soon</span>` : ""}</a>`).join("")}</div></div></div>`;
  }).join("");
};
var lastRaw = "";
var current = "overview";
var signedIn = false;
var timer = null;
var active = null;
var watch = null;
var lastPerms = "";
var MANAGER_ONLY = /* @__PURE__ */ new Set(["b-movement"]);
// 6.172: مدير الفريق بقى يفتح نفس شاشات الأدمن (بس على فريقه)، وممنوع عليه شاشات الإدارة بس
var SUP_HIDDEN = /* @__PURE__ */ new Set(["reps", "managers", "app-log", "ff-managers", "ff-products", "ff-teams", "rep", "rep-new"]);
var canPage = (k) => sectionEnabled(k) && (!isSup() || !SUP_HIDDEN.has(k)) && can2("pages", k) && (!MANAGER_ONLY.has(k) || state.me?.role === "manager" || (isSup() && k === "b-movement"));
watchSections(() => {
  if (signedIn) renderShell();
});
var LANDING = ["overview", "ff-employees", "ff-managers", "ff-teams", "ff-products", "doctors"];
var firstAllowed = () => LANDING.find((k) => PAGES[k] && canPage(k)) || Object.keys(PAGES).find((k) => canPage(k)) || "overview";
function renderLogin(err = "", notice = "") {
  applyDir();
  if (!notice) notice = peekNotice();
  const mark = brandMark(state.branding, "login-logo login-logo-img mx-auto mb-3") || `<div class="login-logo mx-auto mb-3">PT</div>`;
  const lamp = `<svg viewBox="0 0 240 420" class="lp-svg" aria-hidden="true"><defs><linearGradient id="lpS" x1="0" x2="1"><stop offset="0" stop-color="#6b4a2a"/><stop offset=".5" stop-color="#f2c98a"/><stop offset="1" stop-color="#6b4a2a"/></linearGradient></defs>
    <g stroke="#b98d55" stroke-width="3" stroke-linecap="round" fill="none"><path d="M120 150 L52 400"/><path d="M120 150 L188 400"/><path d="M120 150 L120 405"/></g>
    <ellipse cx="120" cy="408" rx="86" ry="7" fill="#000" opacity=".5"/>
    <path d="M70 40 L170 40 L196 140 L44 140 Z" fill="url(#lpS)" class="lp-shade"/>
    <g class="lp-ribs" stroke="rgba(60,30,0,.35)" stroke-width="2"><path d="M95 40 L82 140"/><path d="M120 40 L120 140"/><path d="M145 40 L158 140"/></g>
    <rect x="116" y="140" width="8" height="14" fill="#b98d55"/><circle cx="170" cy="150" r="5" fill="#d9a85f" class="lp-pull"/></svg>`;
  $("#app").innerHTML = `<div class="login-wrap lp-wrap" id="lpw"><div class="lp-bokeh"></div><div class="lp-cone"></div>
    <button type="button" class="lp-lamp" id="lp-lamp" title="\u{1F4A1}">${lamp}</button>
    <form class="login-card lp-card" id="lf"><span id="brand-mark">${mark}</span>
    <h4 class="fw-bold lp-h" id="brand-name">${esc(state.branding.name)}</h4><p class="lp-sub mb-4 app-name">Sernova Dashboard</p>
    <label class="form-label fw-bold" id="l-e-lb">Code or email</label><input id="l-e" type="text" class="form-control mb-3" autocomplete="username" autocapitalize="off" spellcheck="false" required>
    <label class="form-label fw-bold">Password</label><input id="l-p" type="password" class="form-control mb-3" autocomplete="current-password" required>
    <div id="l-err">${err ? `<div class="alert alert-danger py-2">${esc(err)}</div>` : ""}${notice ? `<div class="login-note py-2 small">${esc(notice)}</div>` : ""}</div>
    <button class="btn btn-gold w-100 py-2 lp-btn" id="l-b">Sign in</button>
    <button type="button" class="btn btn-link w-100 mt-1" id="l-forgot" style="font-size:.85rem">Forgot password?</button></form></div>`;
  $("#lp-lamp").onclick = () => $("#lpw").classList.toggle("lp-on");
  const fg = $("#l-forgot");
  if (fg) fg.onclick = async () => {
    const typed = String(($("#l-e") || {}).value || "").trim();
    if (!typed) return toast2("Type your code or email first, then tap Forgot password.", "err");
    if (!await confirmBox(`Send a password reset request for <b>${esc(typed)}</b> to the general manager?`, "Forgot password", false)) return;
    try {
      await wqSet((0, shared_fb_exports.doc)(db, "passwordRequests", normCode(typed) || typed), { code: normCode(typed) || typed, status: "open", at: (0, shared_fb_exports.serverTimestamp)(), surface: "dashboard", ua: String(navigator.userAgent || "").slice(0, 180) }, { merge: true });
      toast2("Request sent. The general manager will reset it to " + DEFAULT_REP_PASSWORD + ".", "ok", 12e3);
    } catch (e) {
      toast2(errText(e), "err");
    }
  };
  translateTree($("#app"));
  $("#lf").onsubmit = async (e) => {
    e.preventDefault();
    const b = $("#l-b");
    b.disabled = true;
    try {
      await login($("#l-e").value, $("#l-p").value);
    } catch (x3) {
      $("#l-err").innerHTML = `<div class="alert alert-danger py-2">${esc(errText(x3))}</div>`;
      b.disabled = false;
    }
  };
  initBranding().then(() => {
    const m = $("#brand-mark"), n = $("#brand-name");
    if (!signedIn && m && n) {
      m.outerHTML = brandMark(state.branding, "login-logo login-logo-img mx-auto mb-3") || `<div class="login-logo mx-auto mb-3" id="brand-mark">PT</div>`;
      n.textContent = state.branding.name;
    }
  });
}
function renderShell() {
  try {
    startPendingWatch();
  } catch (e) {
  }
  const smark = brandMark(state.branding, "logo brand-img") || `<div class="logo">PT</div>`;
  const shownId = (state.me && String(state.me.role || "") === "manager" ? "Admin" : state.me && (state.me.label || state.me.code)) || "Admin";
  const admin = !isSup();
  const NAV_GROUPS = [
    { label: "", keys: ["overview"] },
    { label: "Follow-up", keys: ["reps", "managers", "doctors", "plans", "visits"] },
    { label: "Administration", keys: ["reports", "settings", "perms"] }
  ];
  const allowed = Object.keys(PAGES).filter(canPage);
  const used = /* @__PURE__ */ new Set();
  const groups = NAV_GROUPS.map((g) => {
    const keys2 = g.keys.filter((k) => allowed.includes(k));
    keys2.forEach((k) => used.add(k));
    return { label: g.label, keys: keys2 };
  });
  const rest = allowed.filter((k) => !used.has(k));
  if (rest.length) groups[groups.length - 1].keys.push(...rest);
  let idx = 0;
  const legacyNav = groups.filter((g) => g.keys.length).map(
    (g) => (g.label ? `<div class="nav-sec"><span>${esc(g.label)}</span></div>` : "") + g.keys.map((k) => `<a class="nl" href="#/${k}" data-k="${k}" style="--i:${idx += 1}" title="${esc(PAGES[k][0].title)}"><i class="bi ${PAGES[k][1]}"></i><span class="nl-t">${esc(PAGES[k][0].title)}</span></a>`).join("")
  ).join("");
  const navHtml = admin ? adminNavHtml() : legacyNav;
  const min = (() => {
    try {
      return localStorage.getItem("pt-side-min") === "1";
    } catch (e) {
      return false;
    }
  })();
  document.body.classList.toggle("side-min", min);
  $("#app").innerHTML = `<aside class="side" id="side"><button type="button" class="side-x" id="side-x" aria-label="Close menu" title="Close menu"><i class="bi bi-x-lg"></i></button><button type="button" class="side-tgl" id="side-tgl" aria-label="Collapse menu" title="Collapse menu"><i class="bi bi-chevron-double-left"></i></button>
    <div class="brand" id="side-brand">${smark}<span class="brand-t app-name">Sernova Dashboard</span></div>
    <nav>${navHtml}</nav>
    </aside>
    <div class="backdrop" id="bd"></div>
    <div class="main"><div class="tb"><button class="btn btn-soft d-lg-none" id="burger"><i class="bi bi-list"></i></button><h4 id="ttl"></h4><div class="tb-sp"></div>
      <div class="tb-tools">
        <span class="tb-ver" title="App version">v${esc(APP_BUILD)}</span>
        <button class="btn btn-soft" id="theme-btn" type="button" aria-pressed="false" title="Dark mode"><i class="bi bi-moon-stars"></i></button>
        <button class="btn btn-soft" id="bell" title="Phone notifications"><i class="bi bi-bell"></i></button>
        <div class="tb-acct"><span class="tb-mail" title="${esc(shownId)}">${esc(shownId)}</span><button class="btn btn-soft btn-sm" id="out" title="Sign out"><i class="bi bi-box-arrow-left"></i><span class="tb-out-t">Sign out</span></button></div>
        <span class="tb-date"><i class="bi bi-calendar3 me-1"></i>${esc((/* @__PURE__ */ new Date()).toLocaleDateString(dateLoc(), { weekday: "long", day: "numeric", month: "long" }))}</span>
      </div></div><div class="page" id="page"></div></div>`;
  $("#out").onclick = logout;
  const thBtn = $("#theme-btn");
  const paintTheme = () => {
    const t3 = effective(), toDark = t3 !== "dark";
    const ic = thBtn.querySelector("i");
    if (ic) ic.className = "bi " + (t3 === "dark" ? "bi-sun" : "bi-moon-stars");
    const lbl = toDark ? "Dark mode" : "Light mode";
    thBtn.setAttribute("title", lbl);
    thBtn.setAttribute("aria-label", lbl);
    thBtn.setAttribute("aria-pressed", String(t3 === "dark"));
  };
  const toggleTheme = () => {
    setPref(effective() === "dark" ? "light" : "dark");
    paintTheme();
  };
  thBtn.onclick = toggleTheme;
  thBtn.addEventListener("keydown", (e) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      toggleTheme();
    }
  });
  paintTheme();
  window.addEventListener("pt-theme", paintTheme);
  translateTree($("#app"));
  const tgl = $("#side-tgl");
  const paintTgl = () => {
    const on = document.body.classList.contains("side-min");
    tgl.setAttribute("aria-label", on ? "Expand menu" : "Collapse menu");
    tgl.setAttribute("title", on ? "Expand menu" : "Collapse menu");
    tgl.setAttribute("aria-expanded", String(!on));
  };
  paintTgl();
  tgl.onclick = () => {
    document.body.classList.toggle("side-min");
    try {
      localStorage.setItem("pt-side-min", document.body.classList.contains("side-min") ? "1" : "0");
    } catch (e) {
    }
    paintTgl();
  };
  if (!window.__ptSideKey) {
    window.__ptSideKey = true;
    document.addEventListener("keydown", (e) => {
      if (!(e.ctrlKey || e.metaKey) || String(e.key).toLowerCase() !== "b") return;
      if (!document.querySelector("#side-tgl")) return;
      e.preventDefault();
      document.querySelector("#side-tgl").click();
    });
  }
  $("#bell").onclick = openPushPanel;
  try {
    paintPendingBadges();
  } catch (e) {
  }
  initPush();
  lastPerms = effSig(state.perms);
  $("#burger").onclick = () => {
    $("#side").classList.add("open");
    $("#bd").classList.add("show");
    document.body.classList.add("nav-open");
  };
  $("#bd").onclick = closeSide;
  const sideX = $("#side-x");
  if (sideX) sideX.onclick = closeSide;
  $$(".nl").forEach((a) => a.onclick = closeSide);
  if (admin) {
    $$(".ng-h").forEach((h) => h.addEventListener("click", () => {
      const g = h.parentElement;
      if (document.body.classList.contains("side-min")) {
        document.body.classList.remove("side-min");
        try {
          localStorage.setItem("pt-side-min", "0");
        } catch (e) {
        }
        paintTgl();
      }
      const on = !g.classList.contains("open");
      g.classList.toggle("open", on);
      h.setAttribute("aria-expanded", String(on));
    }));
    $$(".ng-h, .side a.nl").forEach((el) => el.addEventListener("pointerdown", (ev) => {
      const r = el.getBoundingClientRect();
      const s = document.createElement("span");
      s.className = "rip";
      s.style.left = (ev.clientX || r.left + r.width / 2) - r.left + "px";
      s.style.top = (ev.clientY || r.top + r.height / 2) - r.top + "px";
      el.appendChild(s);
      setTimeout(() => s.remove(), 800);
    }));
  }
  go();
}
function closeSide() {
  $("#side")?.classList.remove("open");
  $("#bd")?.classList.remove("show");
  document.body.classList.remove("nav-open");
}
var noMotion = () => {
  try {
    return matchMedia("(prefers-reduced-motion: reduce)").matches;
  } catch (e) {
    return false;
  }
};
function pageIn() {
  const pg = $("#page");
  if (!pg || noMotion()) return;
  pg.classList.remove("page-in");
  void pg.offsetWidth;
  pg.classList.add("page-in");
}
// 6.175: المؤشر في القائمة بيتزحلق من العنصر القديم للجديد بدل ما يختفي ويظهر
function moveNavPill() {
  // 6.185: اتشال المؤشر المتزحلق — العنصر النشط نفسه بقى الكبسولة الزجاجية (CSS فقط).
}
function go() {
  if (!signedIn) return;
  let raw = location.hash.replace("#/", "") || firstAllowed();
  if (!canPage(raw.split("/")[0]) && !HIDDEN[raw.split("/")[0]]) {
    raw = firstAllowed();
    location.hash = "#/" + raw;
  }
  const [k0, arg] = raw.split("/");
  const entry = PAGES[k0] || HIDDEN[k0];
  const k = entry ? k0 : "overview";
  current = PAGES[k] ? k : HIDDEN[k] ? HIDDEN[k][1] : "overview";
  const [page] = entry || PAGES.overview;
  if (active && active !== page && active.destroy) active.destroy();
  if (active !== page || lastRaw !== raw) {
    const h = $("#page");
    if (h) {
      delete h.dataset.built;
      h.innerHTML = "";
    }
  }
  const routeChanged = lastRaw !== raw;
  lastRaw = raw;
  if (routeChanged) {
    try {
      window.scrollTo(0, 0);
    } catch (e) {
    }
  }
  active = page;
  $$(".nl").forEach((a) => a.classList.toggle("active", a.dataset.k === current));
  if (!isSup()) $$(".ng").forEach((g) => {
    const has = !!g.querySelector(`.nl.kid[data-k="${current}"]`);
    g.classList.toggle("open", has);
    const h = g.querySelector(".ng-h");
    if (h) h.setAttribute("aria-expanded", String(has));
  });
  $("#ttl").textContent = !isSup() && ADMIN_LABELS[k] ? ADMIN_LABELS[k] : page.title;
  try {
    regNames();
    if (noTeam() && k !== "b-approvals") {
      $("#page").innerHTML = `<div class="card-x"><div class="empty"><i class="bi bi-people"></i>No team assigned<br><small class="text-secondary">Your account is not linked to any reps yet. Ask the admin to link your team from the Team button on your row in Managers.</small></div></div>`;
      return;
    }
    const paintPage = () => page.render($("#page"), arg ? decodeURIComponent(arg) : void 0);
    if (typeof document.startViewTransition === "function" && !document.body.classList.contains("side-min")) {
      try {
        document.startViewTransition(paintPage);
      } catch (e) {
        paintPage();
      }
    } else paintPage();
    translateTree($("#page"));
    try {
      autoReport($("#page"), k);
    } catch (e) {
    }
    try {
      autoBottomSearch($("#page"));
    } catch (e) {
    }
    translateTree($(".tb"));
  } catch (e) {
    console.error(e);
    const pg = $("#page");
    if (pg) pg.innerHTML = `<div class="pgfail"><i class="bi bi-exclamation-triangle"></i><div><b>This page could not be displayed.</b><div class="pgfail-sub">Something went wrong while drawing it. Your data is safe.</div><button type="button" class="btn btn-sm btn-primary" id="pgfail-retry">Reload</button></div></div>`;
    try { const rb = document.getElementById("pgfail-retry"); if (rb) rb.onclick = () => location.reload(); } catch (e2) {}
    try { console.error("page render failed:", e); } catch (e2) {}
  }
  try {
    moveNavPill();
  } catch (e) {
  }
  try {
    startFF();
  } catch (e) {
  }
  try {
    applyMobile($("#page"));
  } catch (e) {
  }
  if (routeChanged) pageIn();
  closeSide();
  if (!page.blank) showHealth();
  clearTimeout(watch);
  watch = setTimeout(() => {
    const pg = $("#page");
    if (pg && pg.querySelector(".skel")) pg.insertAdjacentHTML("afterbegin", `<div class="alert alert-warning">The data has not arrived yet. Check your internet connection and that the server permissions are published. If it keeps happening, send a screenshot of this page.</div>`);
  }, 9e3);
}
function showHealth() {
  const pg = $("#page");
  if (!pg) return;
  const errs = Object.entries(state.errors || {});
  pg.querySelector("#health")?.remove();
  if (!errs.length) return;
  const hint = errs.some(([, c]) => String(c).includes("permission")) ? "Most likely the server permissions or the manager profile: make sure you published the full permissions file, and that your profile record exists with role set to exactly manager (lowercase, no spaces)." : "Check your internet connection, then reload the page.";
  pg.insertAdjacentHTML("afterbegin", `<div class="alert alert-danger" id="health"><b>Some data could not be loaded:</b> ${errs.map(([k, c]) => `${esc(k)} (${esc(String(c))})`).join(", ")}<br><small>${hint}</small></div>`);
}
window.addEventListener("pt-swept", (ev) => {
  const d = ev && ev.detail || {};
  const n = 0;
  if ((d.orphans || []).length) toast2(`${d.orphans.length} account(s) look orphaned. Nothing was deleted - review them on the Accounts page.`, "inf", 9e3);
  if (n) toast2(`${n} login account${n === 1 ? "" : "s"} removed automatically`, "ok", 6e3);
  const kept = d.kept || [];
  if (kept.length) toast2(`${kept.length} account${kept.length === 1 ? "" : "s"} kept because ${kept.length === 1 ? "it has" : "they have"} data: ${kept.slice(0, 12).join(", ")}${kept.length > 12 ? " +" + (kept.length - 12) : ""} - delete them by hand from the rep or manager record`, "inf", 9e3);
});
window.addEventListener("pt-perms", () => {
  const j = effSig(state.perms);
  if (j === lastPerms || !signedIn) return;
  lastPerms = j;
  renderShell();
  toast2("Your permissions were updated", "inf", 3e3);
});
setInterval(() => {
  try {
    window.dispatchEvent(new CustomEvent("pt-perms"));
  } catch (e) {
  }
}, 6e4);
window.addEventListener("pt-theme", () => {
  try {
    if (typeof go === "function" && document.querySelector("#page")) go();
  } catch (e) {
  }
});
window.addEventListener("hashchange", () => {
  go();
  window.scrollTo(0, 0);
});
window.addEventListener("popstate", () => {
  try {
    go();
  } catch (e) {
    console.error(e);
  }
});
function regNames() {
  try {
    const L2 = [];
    (state.doctors ? collValues(state.doctors) : []).forEach((x3) => L2.push(x3.name));
    (state.reps ? collValues(state.reps) : []).forEach((x3) => L2.push(x3.name));
    (state.managers || []).forEach((x3) => L2.push(x3.name));
    (state.visits || []).forEach((v) => {
      L2.push(v.doctorName, v.repName);
    });
    (state.plans ? [...state.plans.values()] : []).forEach((p) => L2.push(p.repName));
    registerNames(L2.filter(Boolean));
  } catch (e) {
  }
}
subscribe(() => {
  regNames();
  clearTimeout(timer);
  timer = setTimeout(() => {
    if (!signedIn) return;
    const ae = document.activeElement;
    if (ae && ["INPUT", "TEXTAREA", "SELECT"].includes(ae.tagName) && $("#page")?.contains(ae)) return;
    if (document.querySelector(".modal.show")) return;
    if (active && active.noLive && $("#rf-ok")) return;
    go();
  }, 500);
});
try {
  initMobile();
} catch (e) {
}
watchAuth(async () => {
  await initBranding();
  signedIn = true;
  renderShell();
}, () => {
  signedIn = false;
  active?.destroy?.();
  active = null;
  renderLogin();
}, (e) => {
  signedIn = false;
  active?.destroy?.();
  active = null;
  renderLogin(errText(e));
});
window.addEventListener("pt-brand", () => {
  const b = $("#side-brand");
  if (b) b.innerHTML = (brandMark(state.branding, "logo brand-img") || `<div class="logo">PT</div>`) + esc(state.branding.name);
});
if ("serviceWorker" in navigator) {
  navigator.serviceWorker.register("./sw.js", { updateViaCache: "none" }).then((reg) => {
    reg.update().catch(() => {
    });
  }).catch(() => {
  });
}
initUpdate();
// ===== 6.250: Reports center — a report for every section of the app =====
// كل قسم في التطبيق له تقرير واحد: أرقام فوق + جدول + تصدير إكسل + طباعة A4.
// فلتر المدير بيقصّر المناديب والأرقام على مناديبه.
var SR_SECTIONS = [
  { k: "employees", t: "Employees", i: "bi-person-badge", g: "Field force" },
  { k: "managers", t: "Managers", i: "bi-diagram-3", g: "Field force" },
  { k: "teams", t: "Teams", i: "bi-people-fill", g: "Field force" },
  { k: "products", t: "Products", i: "bi-box-seam", g: "Field force" },
  { k: "doctors", t: "Doctors", i: "bi-person-vcard", g: "Customers" },
  { k: "plans", t: "Visits plans", i: "bi-calendar-week", g: "Planning" },
  { k: "visits", t: "Visits", i: "bi-clipboard2-check", g: "Visits" },
  { k: "leaves", t: "Leaves", i: "bi-suitcase2", g: "Planning" },
  { k: "timeoff", t: "Time off territory", i: "bi-geo-alt", g: "Planning" },
  { k: "expenses", t: "Expenses", i: "bi-wallet2", g: "Expenses" },
  { k: "carexpense", t: "Car expenses", i: "bi-car-front", g: "Expenses" },
  { k: "crequest", t: "Customer requests", i: "bi-inbox", g: "Marketing" },
  { k: "event", t: "Events", i: "bi-calendar-event", g: "Marketing" },
  { k: "approvals", t: "Approvals", i: "bi-check2-square", g: "Administration" },
  { k: "applog", t: "App sign-ins", i: "bi-phone", g: "Administration" }
];
var srState = { from: "", to: "", mgr: "", rep: "", busy: false };
var SR_DAY = (v) => {
  try {
    return dayText(v) || "";
  } catch (e) {
    return String(v == null ? "" : v);
  }
};
var SR_PICK = (o, keys) => {
  for (let i = 0; i < keys.length; i++) {
    const v = o ? o[keys[i]] : "";
    if (v !== void 0 && v !== null && String(v).trim() !== "") return v;
  }
  return "";
};
var SR_NUM = (v) => {
  const n = Number(String(v == null ? "" : v).replace(/[^\d.\-]/g, ""));
  return isFinite(n) ? n : 0;
};
var SR_MGR = (key) => key ? (state.managers || []).find((m) => String(managerValue(m)) === String(key)) || null : null;
// كل مندوب/موظف تحت المدير المختار — بالمطابقة اللي شاشة Employees بتستخدمها
var SR_EMPS = (key) => {
  const m = SR_MGR(key);
  const all = asArray(ff.employees);
  if (!m) return null;
  return all.filter((e) => {
    try {
      return repManagerMatch(e, m);
    } catch (e2) {
      return false;
    }
  });
};
var SR_CODES = (key) => {
  const emps = SR_EMPS(key);
  if (!emps) return null;
  const out = /* @__PURE__ */ new Set();
  emps.forEach((e) => {
    [e.id, e.code, e.uid].forEach((v) => {
      if (v) out.add(String(v).trim().toUpperCase());
    });
  });
  return out;
};
var SR_REPS = (key) => {
  const emps = SR_EMPS(key);
  if (!emps) return null;
  const out = /* @__PURE__ */ new Set();
  emps.forEach((e) => {
    if (e.code) out.add(String(e.code).trim().toUpperCase());
  });
  return out;
};
var SR_IN = (rec, set, keys) => {
  if (!set) return true;
  for (let i = 0; i < keys.length; i++) {
    const v = rec ? rec[keys[i]] : "";
    if (v && set.has(String(v).trim().toUpperCase())) return true;
  }
  return false;
};
var SR_STATUS = (r) => {
  const s = String(r && r.status || "").toLowerCase();
  if (s === "approved") return "Approved";
  if (s === "rejected") return "Rejected";
  if (!s || s === "pending") return "Pending";
  return s.charAt(0).toUpperCase() + s.slice(1);
};
var SR_AMT = (r) => {
  const n = SR_NUM(SR_PICK(r, ["amount", "cost", "total", "totalCost", "costPerDoctor"]));
  try {
    return money(n);
  } catch (e) {
    return String(n);
  }
};

// ---- بيانات كل قسم ----
async function srLoad(key, from, to) {
  const empCodes = SR_CODES(srState.mgr);
  const repSet = SR_REPS(srState.mgr);
  const repFilter = srState.rep || "";
  const repMatch = (id, code, name) => {
    if (repFilter) {
      const r = state.reps.get(String(id || "")) || {};
      const mine = String(r.code || code || "").trim().toUpperCase() === repFilter.toUpperCase();
      if (!mine && String(id || "") !== repFilter) return false;
    }
    return true;
  };
  switch (key) {
    case "employees": {
      let rows = asArray(ff.employees);
      if (empCodes) rows = rows.filter((e) => SR_IN(e, empCodes, ["id", "code", "uid"]));
      return {
        title: "Employees", headers: ["Code", "Name", "Job title", "Team", "Manager", "Status"],
        rows: rows.map((e) => [e.code || "", e.name || "", SR_PICK(e, ["jobTitle", "title", "position"]), SR_PICK(e, ["team", "teamName"]), SR_PICK(e, ["managerName", "manager"]), e.active === false ? "Inactive" : "Active"]),
        kpis: [["Employees", rows.length], ["Teams", new Set(rows.map((e) => String(e.team || ""))).size], ["Active", rows.filter((e) => e.active !== false).length]]
      };
    }
    case "managers": {
      let rows = state.managers || [];
      return {
        title: "Managers", headers: ["Code", "Name", "Job title", "Team", "Reps"],
        rows: rows.map((m) => {
          const reps = asArray(ff.employees).filter((e) => {
            try {
              return repManagerMatch(e, m);
            } catch (e2) {
              return false;
            }
          }).length;
          return [m.code || "", m.name || "", SR_PICK(m, ["jobTitle", "title"]), SR_PICK(m, ["team", "teamName"]), reps];
        }),
        kpis: [["Managers", rows.length], ["Reps linked", asArray(ff.employees).filter((e) => SR_PICK(e, ["manager", "managerName"])).length]]
      };
    }
    case "teams": {
      const rows = asArray(ff.teams);
      return {
        title: "Teams", headers: ["Team", "Manager", "Employees"],
        rows: rows.map((t) => [SR_PICK(t, ["name", "team"]), SR_PICK(t, ["managerName", "manager"]), asArray(ff.employees).filter((e) => String(e.team || "") === String(t.name || t.team || "")).length]),
        kpis: [["Teams", rows.length], ["Employees", asArray(ff.employees).length]]
      };
    }
    case "products": {
      let rows = [...state.products.values()];
      return {
        title: "Products", headers: ["Code", "Name", "Category", "Price", "Status"],
        rows: rows.map((p) => [p.code || "", p.name || "", SR_PICK(p, ["category", "group", "class"]), SR_NUM(SR_PICK(p, ["price", "unitPrice"])) || "", p.active === false ? "Inactive" : "Active"]),
        kpis: [["Products", rows.length], ["Active", rows.filter((p) => p.active !== false).length]]
      };
    }
    case "doctors": {
      let rows = [...state.doctors.values()];
      if (repSet) rows = rows.filter((d) => SR_IN(d, repSet, ["repCode", "code2", "rep"]) || !SR_PICK(d, ["repCode", "rep"]));
      return {
        title: "Doctors", headers: ["Code", "Name", "Specialty", "Area", "Class", "Rep", "Phone"],
        rows: rows.map((d) => [d.code || "", d.name || "", SR_PICK(d, ["specialty", "speciality"]), d.area || "", SR_PICK(d, ["class", "grade", "category"]), SR_PICK(d, ["repName", "rep"]), SR_PICK(d, ["phone", "mobile"])]),
        kpis: [["Doctors", rows.length], ["Areas", new Set(rows.map((d) => String(d.area || ""))).size], ["Specialties", new Set(rows.map((d) => String(SR_PICK(d, ["specialty", "speciality"]) || ""))).size]]
      };
    }
    case "visits": {
      let rows = await visitsRange(from, to);
      if (repSet) rows = rows.filter((v) => SR_IN(v, repSet, ["repCode"]) || SR_IN(state.reps.get(String(v.repId || "")) || {}, repSet, ["code"]));
      else rows = rows.filter((v) => repMatch(v.repId, v.repCode, v.repName));
      return {
        title: "Visits", headers: ["Date", "Time", "Rep", "Doctor", "Area", "Visit type", "Location", "Products"],
        rows: rows.map((v) => [v.dayKey || "", fmtTime(v.deviceTime), v.repName || "", v.doctorName || "", v.area || "", (VISIT_KIND[v.kind] || "") + (v.visitType === "double" ? " · Double" : ""), (LOC_STATUS[v.locationStatus] || {}).label || "", (v.products || []).join(", ")]),
        kpis: [["Visits", rows.length], ["Doctors", new Set(rows.map((v) => String(v.doctorId || ""))).size], ["Reps", new Set(rows.map((v) => String(v.repId || ""))).size], ["Outside location", rows.filter((v) => v.locationStatus === "mismatch").length]]
      };
    }
    case "plans": {
      let rows = await plansRange(from, to);
      if (repSet) rows = rows.filter((p) => SR_IN(p, repSet, ["repCode"]) || SR_IN(state.reps.get(String(p.repId || "")) || {}, repSet, ["code"]));
      else rows = rows.filter((p) => repMatch(p.repId, p.repCode, p.repName));
      const list = rows.map((p) => [p.dayKey || p.date || "", p.repName || "", p.doctorName || "", p.area || "", SR_STATUS(p)]);
      return {
        title: "Visits plans", headers: ["Date", "Rep", "Doctor", "Area", "Status"], rows: list,
        kpis: [["Plan lines", list.length], ["Approved", list.filter((r) => r[4] === "Approved").length], ["Pending", list.filter((r) => r[4] === "Pending").length]]
      };
    }
    case "leaves":
    case "timeoff":
    case "expenses":
    case "carexpense":
    case "crequest":
    case "event":
    case "approvals": {
      const kinds = key === "approvals" ? ["leave", "timeoff", "expense", "carexpense", "crequest", "event"] : [key];
      let all = [];
      for (const kd of kinds) {
        const part = await loadKind(kd);
        all = all.concat(part.map((r) => ({ ...r, kind: kd })));
      }
      if (empCodes) all = all.filter((r) => SR_IN(r, empCodes, ["employeeId", "code", "repId"]) || (r.managerId && String(r.managerId) === String(srState.mgr)));
      if (key === "approvals") all = all.filter((r) => !r.status || r.status === "pending");
      const kindName = { leave: "Leave", timeoff: "Time off", expense: "Expense", carexpense: "Car expense", crequest: "Customer request", event: "Event" };
      const heads = key === "approvals" ? ["Kind", "Employee / customer", "Date", "Amount", "Status"] : null;
      const rowsFor = (kd, list2) => {
        if (kd === "leaves" || kd === "timeoff") return list2.map((r) => [r.employeeName || "", r.code || "", SR_PICK(r, ["type"]), SR_DAY(r.from), SR_DAY(r.to), SR_STATUS(r)]);
        if (kd === "expenses") return list2.map((r) => [r.employeeName || "", r.code || "", SR_DAY(r.date), SR_PICK(r, ["type"]), SR_PICK(r, ["description", "notes"]), SR_AMT(r), SR_STATUS(r)]);
        if (kd === "carexpense") return list2.map((r) => [r.employeeName || "", r.code || "", SR_DAY(r.date), SR_PICK(r, ["fromName", "from"]), SR_PICK(r, ["toName", "to"]), SR_PICK(r, ["distance"]), SR_AMT(r), SR_STATUS(r)]);
        if (kd === "crequest") return list2.map((r) => [r.customerName || "", SR_PICK(r, ["mobile", "phone"]), r.employeeName || "", SR_DAY(r.date), SR_DAY(r.targetDate), SR_AMT(r), SR_STATUS(r)]);
        return list2.map((r) => [SR_PICK(r, ["title", "name"]), SR_PICK(r, ["type"]), SR_DAY(SR_PICK(r, ["eventDate", "date"])), r.employeeName || "", SR_PICK(r, ["team"]), SR_PICK(r, ["inviteeCount"]), SR_AMT({ amount: SR_PICK(r, ["costPerDoctor"]) }), SR_AMT(r), SR_STATUS(r)]);
      };
      const headFor = (kd) => kd === "leaves" ? ["Employee", "Code", "Type", "From", "To", "Status"]
        : kd === "timeoff" ? ["Employee", "Code", "Type", "From", "To", "Status"]
        : kd === "expenses" ? ["Employee", "Code", "Date", "Type", "Description", "Amount", "Status"]
        : kd === "carexpense" ? ["Employee", "Code", "Date", "From", "To", "Distance", "Cost", "Status"]
        : kd === "crequest" ? ["Customer", "Mobile", "Employee", "Date", "Target date", "Cost", "Status"]
        : ["Title", "Type", "Event date", "Employee", "Team", "Invitees", "Cost/doctor", "Total cost", "Status"];
      if (key === "approvals") {
        const rows = all.map((r) => [kindName[r.kind] || r.kind, r.employeeName || r.customerName || r.title || "", SR_DAY(SR_PICK(r, ["date", "from", "eventDate"])), SR_AMT(r), SR_STATUS(r)]);
        return {
          title: "Approvals", headers: heads, rows,
          kpis: [["Waiting", rows.length], ["Money requests", all.filter((r) => SR_NUM(SR_PICK(r, ["amount", "cost"])) > 0).length], ["Total amount", Math.round(all.reduce((s, r) => s + SR_NUM(SR_PICK(r, ["amount", "cost"])), 0))]]
        };
      }
      const rows = rowsFor(key, all);
      const money2 = all.reduce((s, r) => s + SR_NUM(SR_PICK(r, ["amount", "cost"])), 0);
      const kpis = [["Records", rows.length], ["Approved", all.filter((r) => r.status === "approved").length], ["Pending", all.filter((r) => !r.status || r.status === "pending").length]];
      if (money2) kpis.push(["Total amount", Math.round(money2)]);
      return { title: (SR_SECTIONS.find((s) => s.k === key) || {}).t || key, headers: headFor(key), rows, kpis };
    }
    case "applog": {
      const s = await srvDocs((0, shared_fb_exports.query)((0, shared_fb_exports.collection)(db, "appSessions"), (0, shared_fb_exports.orderBy)("at", "desc"), (0, shared_fb_exports.limit)(500)));
      let rows = s.docs.map((d) => Object.assign({ id: d.id }, d.data() || {}));
      if (empCodes) rows = rows.filter((r) => SR_IN(r, empCodes, ["uid", "id", "code"]));
      else if (typeof inScope === "function") rows = rows.filter((r) => inScope(r));
      return {
        title: "App sign-ins", headers: ["Name", "When", "System", "App version", "From"],
        rows: rows.map((r) => [SR_PICK(r, ["name", "employeeName"]), r.at && r.at.toDate ? r.at.toDate().toLocaleString("en-GB") : SR_DAY(r.at), SR_PICK(r, ["os"]), SR_PICK(r, ["appVer", "appVersion"]), SR_PICK(r, ["surface"])]),
        kpis: [["Sign-ins", rows.length], ["People", new Set(rows.map((r) => String(SR_PICK(r, ["name", "employeeName"]) || ""))).size]]
      };
    }
  }
  return null;
}

function srCard(host) {
  if (host.querySelector("#sr-grid")) return;
  const anchor = host.querySelector("#rep-band") || host.querySelector(".card-x");
  if (!anchor || !anchor.parentNode) return;
  const groups = [];
  SR_SECTIONS.forEach((s) => {
    if (!groups.includes(s.g)) groups.push(s.g);
  });
  const wrap = document.createElement("div");
  wrap.className = "card-x";
  wrap.id = "sr-card";
  wrap.innerHTML = `<div class="d-flex justify-content-between align-items-center flex-wrap gap-2 mb-2">
      <div><h6 class="mb-0">Section reports</h6><div class="small text-secondary">One report for every part of the app: numbers, table, Excel and A4 print.</div><button type="button" class="btn btn-soft btn-sm mt-2" id="sr-pv"><i class="bi bi-table ms-1"></i> Visits Details Report</button></div>
      <div class="d-flex gap-2 align-items-end flex-wrap">
        <div><label class="small text-secondary d-block">Manager</label><select class="form-select form-select-sm" id="sr-mgr" style="min-width:170px"><option value="">All managers</option>${(state.managers || []).map((m) => `<option value="${esc(managerValue(m))}">${esc(m.name || "")}</option>`).join("")}</select></div>
        <div><label class="small text-secondary d-block">From</label><input type="date" class="form-control form-control-sm" id="sr-from" value="${esc(srState.from)}"></div>
        <div><label class="small text-secondary d-block">To</label><input type="date" class="form-control form-control-sm" id="sr-to" value="${esc(srState.to)}"></div>
      </div></div>
    <div class="d-flex flex-wrap gap-2" id="sr-grid">${groups.map((g) => `<div style="flex:1 1 100%"><div class="small text-secondary mb-1" style="font-weight:700">${esc(g)}</div><div class="d-flex flex-wrap gap-2">${SR_SECTIONS.filter((s) => s.g === g).map((s) => `<button type="button" class="btn btn-soft btn-sm" data-sr="${esc(s.k)}"><i class="bi ${s.i} ms-1"></i> ${esc(s.t)}</button>`).join("")}</div></div>`).join("")}</div>`;
  anchor.parentNode.insertBefore(wrap, anchor);
  const bind = (id, key) => {
    const el = wrap.querySelector(id);
    if (el) el.onchange = () => {
      srState[key] = el.value;
    };
  };
  bind("#sr-mgr", "mgr");
  bind("#sr-from", "from");
  bind("#sr-to", "to");
  wrap.querySelectorAll("[data-sr]").forEach((b) => {
    b.onclick = () => srOpen(host, b.getAttribute("data-sr"));
  });
  const pvBtn = wrap.querySelector("#sr-pv");
  if (pvBtn) pvBtn.onclick = () => {
    location.hash = "#/pv-reports";
  };
}

async function srOpen(host, key) {
  const out = host.querySelector("#rp-out");
  if (!out || srState.busy) return;
  const meta = SR_SECTIONS.find((s) => s.k === key) || { t: key };
  const today2 = (/* @__PURE__ */ new Date()).toISOString().slice(0, 10);
  const to = srState.to || today2;
  const from = srState.from || to.slice(0, 8) + "01";
  srState.busy = true;
  out.innerHTML = skeleton(2);
  try {
    const rep = await srLoad(key, from, to);
    if (!rep) {
      out.innerHTML = `<div class="alert alert-warning">This report is not available.</div>`;
      return;
    }
    const scope = [SR_MGR(srState.mgr) ? SR_MGR(srState.mgr).name : "", srState.rep || "", `${from} to ${to}`].filter(Boolean).join(" · ");
    out.innerHTML = `<div class="card-x">
      <div class="d-flex justify-content-between align-items-center flex-wrap gap-2 mb-3">
        <div><h6 class="mb-0">${esc(rep.title)} <span class="badge-soft b-navy">${rep.rows.length}</span></h6><div class="small text-secondary">${esc(scope)}</div></div>
        <div class="d-flex gap-2 no-print">
          <button class="btn btn-soft" id="sr-print" title="Print / PDF" aria-label="Print / PDF" style="padding-inline:10px"><i class="bi bi-printer"></i></button>
          <button class="btn btn-soft" id="sr-xls" title="Export to Excel" aria-label="Export to Excel" style="padding-inline:10px"><i class="bi bi-file-earmark-excel-fill" style="color:#1D6F42"></i></button>
          <button class="btn btn-soft" id="sr-img" title="Report image" aria-label="Report image" style="padding-inline:10px"><i class="bi bi-image"></i></button>
        </div>
      </div>
      <div class="row g-2 mb-3">${rep.kpis.map((k2) => kpi("bi-dot", String(k2[1]), k2[0])).join("")}</div>
      <div id="sr-tbl"></div></div>`;
    dataTable($("#sr-tbl", out), rep.headers.map((h, c) => ({ t: h, render: (r) => esc(r[c] == null ? "" : r[c]), val: (r) => r[c] })), rep.rows, { pageSize: 30, search: true, searchPlaceholder: "Search this report" });
    const part = () => ({ name: rep.title, headers: rep.headers, rows: rep.rows });
    const p = $("#sr-print", out);
    if (p) p.onclick = () => printReport({ title: rep.title, meta: [scope], parts: [part()], brand: state.branding });
    const x3 = $("#sr-xls", out);
    if (x3) x3.onclick = () => exportParts({ filename: `${key}-${from}-${to}.xlsx`, parts: [part()] });
    const im = $("#sr-img", out);
    if (im) im.onclick = () => openReportImage({ title: rep.title, meta: [scope], parts: [part()], brand: state.branding, filename: `${key}-${from}.png` });
  } catch (e) {
    out.innerHTML = `<div class="alert alert-danger">Could not build this report: ${esc(String(e && e.message || e))}</div>`;
  } finally {
    srState.busy = false;
  }
}

(function () {
  const orig = dash_page_reports_default.render;
  dash_page_reports_default.render = async function (host) {
    await orig.call(this, host);
    try {
      if (isReady("reps")) srCard(host);
    } catch (e) {
    }
  };
})();

// 6.250: the permissions screen keeps one switch per item; the date controls live behind "Dates"
(function () {
  const origP = dash_page_perms_default.render;
  dash_page_perms_default.render = async function (host) {
    await origP.call(this, host);
    try {
      pmWire(host);
      if (typeof isSup === "function" && isSup()) pmReadOnly(host);
    } catch (e) {
    }
  };
})();

// ===== 6.252: سكوب واحد للمدير (supervisor) — نفس التطبيق ونفس القوائم، بيانات مناديبه بس =====
// مصدر الحقيقة للـ"مين مناديبي" هو state.reps نفسه (المستمع بتاعه مقصوص بـwhere managerId == uid)،
// فكل الشاشات بتتفلتر من نفس المكان ده، والأدمن العام (role "manager") مش بيتأثر بأي حاجة.
function scopeFFRows(key, rows) {
  try {
    if (typeof isTeamManager !== "function" || !isTeamManager()) return rows;
    const codes = /* @__PURE__ */ new Set();
    try {
      (state.reps ? [...state.reps.values()] : []).forEach((r) => {
        const c = S5(r && r.code).toUpperCase();
        if (c) codes.add(c);
      });
    } catch (e) {
    }
    const m = typeof myMgrRecord === "function" ? myMgrRecord() : null;
    const keys = m ? [S5(m.id), S5(m.code), S5(m.name)].filter(Boolean).map((x3) => x3.toUpperCase()) : [];
    const own = (v) => keys.length > 0 && [S5(v.managerId), S5(v.manager), S5(v.managerName)].filter(Boolean).some((x3) => keys.indexOf(x3.toUpperCase()) >= 0);
    const mineEmp = (v) => (codes.size > 0 && codes.has(S5(v.code).toUpperCase())) || (m ? repManagerMatch(v, m) : false) || own(v);
    if (key === "employees") return rows.filter(mineEmp);
    if (key === "teams") {
      const names = /* @__PURE__ */ new Set();
      ((ff.raw && ff.raw.employees) || []).forEach((e) => {
        if (mineEmp(e)) {
          const tn = S5(e.team || e.teamName);
          if (tn) names.add(tn);
        }
      });
      return rows.filter((t) => own(t) || names.has(S5(t.name || t.team)));
    }
  } catch (e) {
  }
  return rows;
}
function refilterFF() {
  try {
    if (!ff.raw) return;
    if (ff.raw.employees) ff.employees = scopeFFRows("employees", ff.raw.employees);
    if (ff.raw.teams) ff.teams = scopeFFRows("teams", ff.raw.teams);
    notify();
  } catch (e) {
  }
}

// 6.254: المدير بيفتح شاشة الصلاحيات read-only لو الأدمن العام سامح له بيها — القراءة بس، مفيش تعديل.
function pmReadOnly(host) {
  try {
    ["#pm-save", "#pm-reset", "#pm-addrole"].forEach((sel) => {
      const b = host.querySelector(sel);
      if (b) b.style.display = "none";
    });
    host.querySelectorAll("#pm-body input, #pm-body select").forEach((el) => {
      el.disabled = true;
    });
    const st2 = host.querySelector("#pm-state");
    if (st2 && !host.querySelector("[data-pm-ro]")) st2.insertAdjacentHTML("afterend", `<div class="pm-note" data-pm-ro>Read only — a manager account can look but not change these. The general manager sets them.</div>`);
  } catch (e) {
  }
}
// ===== 6.255: تقارير PharmaVee — محرك جدول واحد + 16 تقرير =====
// نفس سلوك PharmaVee: زر Display، فلتر لكل عمود، ترتيب بالعنوان، تجميع بسحب العمود،
// صفحات 5/10/20/50/100/200، وتصدير إكسيل لكل الصفوف. مفيش زر طباعة في القسم ده.
var PV_MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
var PV_ST = { key: "coverage", from: "", to: "", rows: [], shown: [], page: 0, size: 20, sort: "", dir: 1, groups: [], filters: {}, busy: false, loaded: false, open: {} };
var PV_PAGES = [5, 10, 20, 50, 100, 200];

var pvNum = (v) => {
  const n = Number(String(v == null ? "" : v).replace(/[^\d.\-]/g, ""));
  return isFinite(n) ? n : 0;
};
var pvPct = (a, b) => {
  const x3 = pvNum(a), y3 = pvNum(b);
  if (!y3) return "0.00%";
  return (x3 / y3 * 100).toFixed(2) + "%";
};
var pvDay = (v) => {
  try {
    return dayText(v) || "";
  } catch (e) {
    return String(v == null ? "" : v);
  }
};
var pvMonthStart = (d) => d.slice(0, 8) + "01";
var pvMonthEnd = (d) => {
  const y3 = +d.slice(0, 4), m = +d.slice(5, 7);
  const e = new Date(y3, m, 0);
  return e.getFullYear() + "-" + String(e.getMonth() + 1).padStart(2, "0") + "-" + String(e.getDate()).padStart(2, "0");
};
var pvMonthLabel = (d) => {
  const m = +String(d || "").slice(5, 7);
  return (PV_MONTHS[(m || 1) - 1] || "") + "-" + String(d || "").slice(0, 4);
};
// كل مندوب → كوده واسمه وفريقه ومديره وبروفايله
var pvEmpOf = (repId) => {
  const r = state.reps.get(String(repId || "")) || {};
  const e = asArray(ff.employees).find((x3) => String(x3.code || "").toUpperCase() === String(r.code || "").toUpperCase()) || {};
  return {
    id: String(repId || ""),
    code: S5(r.code || e.code),
    name: S5(r.name || e.name),
    team: S5(e.team || r.team),
    profile: S5(e.profile || r.profile || e.line || r.line),
    title: S5(e.jobTitle || e.title || r.title),
    manager: S5(e.manager || e.managerName || r.manager),
    hiring: dayText(e.hiringDate || e.hireDate || r.hiringDate || r.createdAt)
  };
};
// حقول الدكتور الجديدة (Frequency / Class / Target / Profile / نوع العميل)
var pvDocMeta = (d) => {
  const o = d || {};
  const type = S5(o.customerType || o.type || "Doctor") || "Doctor";
  return {
    type,
    isOrg: /hospital|pharmacy|clinic|organization|مستشفى|صيدلي/i.test(type) && !/doctor|دكتور/i.test(type),
    freq: pvNum(o.frequency || o.profileFrequency || o.freq) || 0,
    cls: S5(o.class || o.grade || o.classification),
    target: o.target === false || String(o.target || "").toLowerCase() === "out" ? "Out" : "In",
    profile: S5(o.profile || o.line || o.profileName)
  };
};
// بنود الخطة في المدى: {repId, doctorId, dayKey}
async function pvPlannedLines(from, to) {
  const out = [];
  const plans = await plansRange(from, to);
  const each = (p) => {
    const days = p && p.days ? p.days : {};
    Object.keys(days).forEach((k) => {
      const day = String(k || "");
      if (!day || day < from || day > to) return;
      (Array.isArray(days[k]) ? days[k] : []).forEach((it) => {
        if (it && it.doctorId) out.push({ repId: String(p.repId || ""), doctorId: String(it.doctorId), dayKey: day });
      });
    });
  };
  if (plans && typeof plans.forEach === "function") plans.forEach(each);
  else asArray(plans).forEach(each);
  return out;
}
async function pvVisits(from, to) {
  try {
    return await visitsRange(from, to);
  } catch (e) {
    return [];
  }
}
// ---- بناء صفوف التقارير ----
async function pvBuild(key, from, to) {
  const planned = await pvPlannedLines(from, to);
  const visits = await pvVisits(from, to);
  const plannedSet = new Set(planned.map((p) => p.repId + "|" + p.doctorId));
  const rows = [];

  const coverageRows = () => {
    const map = new Map();
    const slot = (repId, doctorId) => {
      const k = repId + "|" + doctorId;
      let r = map.get(k);
      if (!r) {
        r = { repId, doctorId, plans: 0, visits: 0, plannedVisits: 0, last: "" };
        map.set(k, r);
      }
      return r;
    };
    planned.forEach((p) => {
      slot(p.repId, p.doctorId).plans += 1;
    });
    visits.forEach((v) => {
      const r = slot(String(v.repId || ""), String(v.doctorId || ""));
      r.visits += 1;
      if (String(v.kind || "") !== "unplanned") r.plannedVisits += 1;
      const when = String(v.deviceTime || v.dayKey || "");
      if (when > r.last) r.last = when;
    });
    [...state.doctors.values()].forEach((d) => {
      const rid = String(d.repId || "");
      if (rid) slot(rid, String(d.id || ""));
    });
    return [...map.values()].map((r) => {
      const d = state.doctors.get(String(r.doctorId)) || {};
      const meta = pvDocMeta(d);
      const emp = pvEmpOf(r.repId);
      return {
        period: pvMonthLabel(from), team: emp.team, profile: meta.profile || emp.profile,
        empCode: emp.code, employee: emp.name, hiring: pvDay(emp.hiring), title: emp.title, manager: emp.manager,
        type: meta.type, docCode: S5(d.code), docName: S5(d.name), specialty: S5(d.specialty),
        cls: meta.cls, area: S5(d.area), address: S5(d.address), clinicGroup: S5(d.clinicGroup || d.group), brick: S5(d.brick),
        freq: meta.freq, plans: r.plans, plannedVisits: r.plannedVisits, visits: r.visits,
        planningCov: pvPct(r.plans, meta.freq), visitCov: pvPct(r.visits, meta.freq), actualCov: pvPct(r.plannedVisits, r.plans),
        last: r.last ? fmtShortDate(r.last.slice(0, 10)) + " " + fmtTime(r.last) : "",
        repId: r.repId, doctorId: r.doctorId
      };
    });
  };

  if (key === "coverage" || key === "coverageSummary") {
    const all = coverageRows();
    if (key === "coverage") return all;
    const by = new Map();
    all.forEach((r) => {
      const k = r.repId;
      let o = by.get(k);
      if (!o) {
        o = { period: r.period, type: "All", team: r.team, profile: r.profile, empCode: r.empCode, employee: r.employee, hiring: r.hiring, title: r.title, manager: r.manager, visited: 0, notVisited: 0, plans: 0, visits: 0, plannedVisits: 0 };
        by.set(k, o);
      }
      if (r.visits > 0) o.visited += 1; else o.notVisited += 1;
      o.plans += r.plans;
      o.visits += r.visits;
      o.plannedVisits += r.plannedVisits;
    });
    return [...by.values()].map((o) => {
      const docs = all.filter((r) => r.repId === o.empCode || r.empCode === o.empCode);
      const freq = docs.reduce((s, r) => s + pvNum(r.freq), 0);
      return Object.assign(o, { freq, planningCov: pvPct(o.plans, freq), visitCov: pvPct(o.visits, freq), actualCov: pvPct(o.plannedVisits, o.plans) });
    });
  }

  if (key === "doctor" || key === "organization") {
    const wantOrg = key === "organization";
    const docs = [...state.doctors.values()].filter((d) => pvDocMeta(d).isOrg === wantOrg);
    return docs.map((d) => {
      const meta = pvDocMeta(d);
      const repId = S5(d.repId);
      const emp = pvEmpOf(repId);
      const mine = visits.filter((v) => String(v.doctorId) === String(d.id));
      const lastV = mine.slice().sort((a, b) => String(b.deviceTime || "").localeCompare(String(a.deviceTime || "")))[0];
      return {
        type: meta.type, docCode: S5(d.code), docName: S5(d.name), specialty: S5(d.specialty), cls: meta.cls,
        area: S5(d.area), address: S5(d.address), clinicGroup: S5(d.clinicGroup || d.group), team: emp.team,
        profile: meta.profile || emp.profile, empCode: emp.code, employee: emp.name, hiring: pvDay(emp.hiring),
        title: emp.title, manager: emp.manager, freq: meta.freq, visits: mine.length,
        last: lastV ? fmtShortDate(String(lastV.deviceTime || lastV.dayKey || "").slice(0, 10)) + " " + fmtTime(lastV.deviceTime) : "",
        repId, doctorId: String(d.id)
      };
    });
  }

  if (key === "visitsDetailed") {
    const RISK = { suspect: "Suspected", check: "Needs review", unknown: "No detailed data", ok: "No flag" };
    return visits.map((v) => {
      const d = state.doctors.get(String(v.doctorId)) || {};
      const emp = pvEmpOf(v.repId);
      const t = visitTime(v);
      return {
        doctor: stripDr(v.doctorName || S5(d.name)),
        specialty: S5(d.specialty) || S5(v.specialty),
        date: v.dayKey || "",
        start: t ? fmtTime(t) : "",
        area: S5(v.area) || S5(d.area),
        brick: S5(d.brick),
        employee: emp.name || S5(v.repName),
        status: KIND_EN[String(v.kind || "planned").toLowerCase()] || "Planned",
        vtype: v.visitType === "double" ? ["Double", v.withManager].filter(Boolean).join(" \u00b7 ") : "Single",
        risk: RISK[v._risk && v._risk.level || "ok"] || "No flag",
        repId: v.repId, doctorId: v.doctorId
      };
    });
  }

  if (key === "visitsSummary") {
    const typeOf = (d) => (pvDocMeta(d || {}).type || "Doctor");
    const listByRep = /* @__PURE__ */ new Map();
    [...state.doctors.values()].forEach((d) => {
      const rid = String(d.repId || "");
      if (!rid) return;
      const t = typeOf(d);
      if (!listByRep.has(rid)) listByRep.set(rid, /* @__PURE__ */ new Map());
      const m = listByRep.get(rid);
      m.set(t, (m.get(t) || 0) + 1);
    });
    const vByRep = /* @__PURE__ */ new Map();
    visits.forEach((v) => {
      const rid = String(v.repId || "");
      const t = typeOf(state.doctors.get(String(v.doctorId)));
      let o = vByRep.get(rid);
      if (!o) {
        o = { types: /* @__PURE__ */ new Map(), all: { visits: 0, docs: /* @__PURE__ */ new Set(), days: /* @__PURE__ */ new Set() } };
        vByRep.set(rid, o);
      }
      let x3 = o.types.get(t);
      if (!x3) {
        x3 = { visits: 0, docs: /* @__PURE__ */ new Set(), days: /* @__PURE__ */ new Set() };
        o.types.set(t, x3);
      }
      const did = String(v.doctorId || ""), dk = String(v.dayKey || "");
      x3.visits++; x3.docs.add(did); x3.days.add(dk);
      o.all.visits++; o.all.docs.add(did); o.all.days.add(dk);
    });
    const repIds = /* @__PURE__ */ new Set([...listByRep.keys(), ...vByRep.keys()]);
    [...state.reps.values()].forEach((r) => {
      const id = String(r.id || "");
      if (id) repIds.add(id);
    });
    const ORDER = ["Doctor", "Hospital", "Pharmacy", "Clinic"];
    const rank = (t) => {
      const i = ORDER.indexOf(t);
      return i < 0 ? 9 : i;
    };
    const out = [];
    [...repIds].forEach((rid) => {
      const emp = pvEmpOf(rid);
      const lm = listByRep.get(rid) || /* @__PURE__ */ new Map();
      const vo = vByRep.get(rid) || { types: /* @__PURE__ */ new Map(), all: { visits: 0, docs: /* @__PURE__ */ new Set(), days: /* @__PURE__ */ new Set() } };
      const types = [.../* @__PURE__ */ new Set([...lm.keys(), ...vo.types.keys()])].sort((a, b) => rank(a) - rank(b));
      const push = (typeLabel, totalList, a) => {
        const visited = a.docs.size;
        out.push({
          empCode: emp.code || rid, employee: emp.name || rid, team: emp.team || "", type: typeLabel,
          totalList, visited, notVisited: Math.max(0, totalList - visited),
          visits: a.visits, workingDay: a.days.size,
          callRate: a.days.size ? (a.visits / a.days.size).toFixed(2) : "0.00",
          coverage: pvPct(visited, totalList)
        });
      };
      types.forEach((t) => push(t, lm.get(t) || 0, vo.types.get(t) || { visits: 0, docs: /* @__PURE__ */ new Set(), days: /* @__PURE__ */ new Set() }));
      const tot = [...lm.values()].reduce((a, b) => a + b, 0);
      if (types.length > 1) push("All types", tot, vo.all);
    });
    return out;
  }

  if (key === "visitDays") {
    const ymd = (d) => d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
    const cal = [];
    const dEnd = new Date(to + "T00:00:00");
    for (let d = new Date(from + "T00:00:00"); d <= dEnd; d.setDate(d.getDate() + 1)) cal.push(ymd(d));
    const calSet = /* @__PURE__ */ new Set(cal);
    const totalDays = cal.length;
    const shiftOf = (v) => {
      const t = String(v.shift || "");
      if (/^p/i.test(t)) return "PM";
      if (/^a/i.test(t)) return "AM";
      const dt = visitTime(v);
      return dt && dt.getHours() >= 12 ? "PM" : "AM";
    };
    const reqShifts = (rows) => {
      const set = /* @__PURE__ */ new Set();
      asArray(rows).forEach((r) => {
        if (String(r.status || "") !== "approved") return;
        const a = pvDay(r.from), b = pvDay(r.to) || a;
        if (!a) return;
        const whos = [S5(r.code || r.employeeCode), S5(r.employeeName || r.name)].filter(Boolean);
        if (!whos.length) return;
        const ss = /^p/i.test(String(r.startShift || "")) ? "PM" : "AM";
        const es = String(r.endShift || "") ? (/^p/i.test(String(r.endShift)) ? "PM" : "AM") : "PM";
        const half = a === b && ss === es;
        const e2 = new Date(b + "T00:00:00");
        for (let d = new Date(a + "T00:00:00"), i = 0; i < 400 && d <= e2; i++) {
          const day = ymd(d);
          (half ? [ss] : ["AM", "PM"]).forEach((sh) => whos.forEach((w) => set.add(w + "|" + day + "|" + sh)));
          d.setDate(d.getDate() + 1);
        }
      });
      return set;
    };
    const leaveRaw = await loadKind("leave").catch(() => []);
    const pubRaw = [], othRaw = [];
    asArray(leaveRaw).filter((r) => String(r.status || "") === "approved").forEach((r) => {
      const t = S5(r.leaveType || r.type || r.category || "").toLowerCase();
      if (t.startsWith("instead of")) return;
      (t === "public" ? pubRaw : othRaw).push(r);
    });
    const leaveShifts = reqShifts(othRaw);
    const pubShifts = reqShifts(pubRaw);
    const actRaw = await loadKind("timeoff").catch(() => []);
    const actShifts = reqShifts(actRaw);
    const visitShifts = /* @__PURE__ */ new Map();
    visits.forEach((v) => {
      const k = String(v.repId || "");
      if (!visitShifts.has(k)) visitShifts.set(k, /* @__PURE__ */ new Set());
      visitShifts.get(k).add(String(v.dayKey || "") + "|" + shiftOf(v));
    });
    const has = (set, emp, day, sh) => set.has(emp.code + "|" + day + "|" + sh) || set.has(emp.name + "|" + day + "|" + sh);
    const reps = state.reps.size ? [...state.reps.keys()] : [...visitShifts.keys()];
    return reps.map((rid) => {
      const emp = pvEmpOf(rid);
      const vs = visitShifts.get(String(rid)) || /* @__PURE__ */ new Set();
      let weekend = 0, leave = 0, holiday = 0, activity = 0, visit = 0, overtime = 0;
      cal.forEach((day) => {
        const d = new Date(day + "T00:00:00"), wd = d.getDay();
        const isWeekend = wd === 4 || wd === 5;
        if (isWeekend) weekend += 1;
        ["AM", "PM"].forEach((sh) => {
          const isLeave = has(leaveShifts, emp, day, sh);
          const isPub = has(pubShifts, emp, day, sh);
          const isAct = has(actShifts, emp, day, sh);
          const isVisit = vs.has(day + "|" + sh);
          if (isLeave) leave += 0.5;
          if (isPub) holiday += 0.5;
          if (isAct) activity += 0.5;
          if (isVisit) visit += 0.5;
          if ((isVisit || isAct) && (isWeekend || isLeave || isPub)) overtime += 0.5;
        });
      });
      const supposed = totalDays - weekend - leave - holiday;
      const missing = Math.max(0, supposed - visit - activity + overtime);
      const r2 = (n) => Math.round(n * 100) / 100;
      return {
        empCode: emp.code, employee: emp.name, totalDays, visitDays: r2(visit), timeOff: r2(activity),
        leave: r2(leave), weekend, holiday: r2(holiday), supposed: r2(supposed),
        missing: r2(missing), overtime: r2(overtime), repId: String(rid)
      };
    });
  }

  if (key === "dailyStart") {
    const map = new Map();
    visits.forEach((v) => {
      const k = String(v.repId || "") + "|" + String(v.dayKey || "");
      const t3 = String(v.deviceTime || "");
      if (!t3) return;
      const cur = map.get(k);
      if (!cur || t3 < cur) map.set(k, t3);
    });
    return [...map.entries()].map(([k, t3]) => {
      const [rid, day] = k.split("|");
      const emp = pvEmpOf(rid);
      return { employee: emp.name, team: emp.team, day, first: fmtTime(t3), repId: rid };
    }).sort((a, b) => String(b.day).localeCompare(String(a.day)));
  }

  if (key === "employee") {
    return [...state.reps.keys()].map((rid) => {
      const emp = pvEmpOf(rid);
      const mine = visits.filter((v) => String(v.repId) === String(rid));
      const clinic = mine.filter((v) => !pvDocMeta(state.doctors.get(String(v.doctorId)) || {}).isOrg).length;
      const org = mine.length - clinic;
      return {
        code: emp.code, name: emp.name, profile: emp.profile, hiring: pvDay(emp.hiring), manager: emp.manager,
        team: emp.team, booked: "", current: "", clinic, org, pharmacy: 0, sales: "", repId: String(rid)
      };
    });
  }

  if (key === "geoArea") {
    const map = new Map();
    [...state.doctors.values()].forEach((d) => {
      const area = S5(d.area);
      const repId = S5(d.repId);
      if (!area || !repId) return;
      const k = area + "|" + repId;
      if (map.has(k)) return;
      const emp = pvEmpOf(repId);
      map.set(k, { areaCode: "", area, empCode: emp.code, employee: emp.name, profileCode: "", profile: emp.profile });
    });
    return [...map.values()];
  }

  if (key === "daysDetails") {
    const ymd = (d) => d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
    const cal = [];
    const dEnd = new Date(to + "T00:00:00");
    for (let d = new Date(from + "T00:00:00"); d <= dEnd; d.setDate(d.getDate() + 1)) cal.push(ymd(d));
    const shiftOf = (v) => {
      const t = String(v.shift || "");
      if (/^p/i.test(t)) return "PM";
      if (/^a/i.test(t)) return "AM";
      const dt = visitTime(v);
      return dt && dt.getHours() >= 12 ? "PM" : "AM";
    };
    const reqShifts = (rows) => {
      const set = /* @__PURE__ */ new Set();
      asArray(rows).forEach((r) => {
        if (String(r.status || "") !== "approved") return;
        const a = pvDay(r.from), b = pvDay(r.to) || a;
        if (!a) return;
        const whos = [S5(r.code || r.employeeCode), S5(r.employeeName || r.name)].filter(Boolean);
        if (!whos.length) return;
        const ss = /^p/i.test(String(r.startShift || "")) ? "PM" : "AM";
        const es = String(r.endShift || "") ? (/^p/i.test(String(r.endShift)) ? "PM" : "AM") : "PM";
        const half = a === b && ss === es;
        const e2 = new Date(b + "T00:00:00");
        for (let d = new Date(a + "T00:00:00"), i = 0; i < 400 && d <= e2; i++) {
          const day = ymd(d);
          (half ? [ss] : ["AM", "PM"]).forEach((sh) => whos.forEach((w) => set.add(w + "|" + day + "|" + sh)));
          d.setDate(d.getDate() + 1);
        }
      });
      return set;
    };
    const leaveRaw = await loadKind("leave").catch(() => []);
    const pubRaw = [], othRaw = [];
    asArray(leaveRaw).filter((r) => String(r.status || "") === "approved").forEach((r) => {
      const t = S5(r.leaveType || r.type || r.category || "").toLowerCase();
      if (t.startsWith("instead of")) return;
      (t === "public" ? pubRaw : othRaw).push(r);
    });
    const leaveShifts = reqShifts(othRaw);
    const pubShifts = reqShifts(pubRaw);
    const actShifts = reqShifts(await loadKind("timeoff").catch(() => []));
    const visitBy = /* @__PURE__ */ new Map();
    visits.forEach((v) => {
      const k = String(v.repId || "") + "|" + String(v.dayKey || "") + "|" + shiftOf(v);
      visitBy.set(k, (visitBy.get(k) || 0) + 1);
    });
    const has = (set, emp, day, sh) => set.has(emp.code + "|" + day + "|" + sh) || set.has(emp.name + "|" + day + "|" + sh);
    const reps = state.reps.size ? [...state.reps.keys()] : [...new Set(visits.map((v) => String(v.repId || "")))];
    const out = [];
    reps.forEach((rid) => {
      const emp = pvEmpOf(rid);
      cal.forEach((day) => {
        const d = new Date(day + "T00:00:00"), wd = d.getDay();
        const isWeekend = wd === 4 || wd === 5;
        ["AM", "PM"].forEach((sh) => {
          const n = visitBy.get(String(rid) + "|" + day + "|" + sh) || 0;
          const isVisit = n > 0;
          const isLeave = has(leaveShifts, emp, day, sh);
          const isPub = has(pubShifts, emp, day, sh);
          const isAct = has(actShifts, emp, day, sh);
          const off = isWeekend || isLeave || isPub;
          const missing = !off && !isVisit && !isAct;
          const overtime = off && (isVisit || isAct);
          const tick = (b) => b ? "\u2713" : "";
          out.push({
            empCode: emp.code, employee: emp.name, day, shift: sh, repId: String(rid),
            visit: tick(isVisit), leave: tick(isLeave), activity: tick(isAct), holiday: tick(isPub),
            weekend: tick(isWeekend), missing: tick(missing), overtime: tick(overtime)
          });
        });
      });
    });
    return out;
  }
  if (key === "events") {
    const evs = await loadKind("event").catch(() => []);
    return asArray(evs).filter((e) => {
      const d = pvDay(e.eventDate || e.date);
      return !d || (d >= from && d <= to);
    }).map((e) => {
      const emp = pvEmpOf(e.repId || e.employeeId);
      return {
        account: S5(e.customerName || e.doctorName), event: S5(e.title || e.name), type: S5(e.type),
        addedBy: S5(e.createdByName || e.employeeName), team: S5(e.team || emp.team), area: S5(e.area || emp.area),
        cls: "", docVisits: "", clinicVisits: "", orgVisits: "", planned: e.planned ? "Yes" : "No",
        custAddedBy: "", invitedBy: "", inviteDate: pvDay(e.eventDate || e.date), regBy: "", regDate: "",
        cost: pvNum(e.amount), products: (e.products || []).join(", "), employees: S5(e.employeeName || emp.name)
      };
    });
  }
  return rows;
}
// ---- تعريف الـ16 تقرير: الأعمدة والفلاتر (زي PharmaVee) ----
var PV_REPORTS = [
  { k: "coverage", t: "Coverage Report", period: "month", need: 1,
    filters: ["team", "profile", "employee", "target", "area"],
    cols: [["employee", "Employee"], ["hiring", "Hiring date"], ["manager", "Manager"], ["type", "Type"], ["docName", "Customer"], ["specialty", "Speciality"], ["brick", "Brick"], ["freq", "Frequency"], ["visits", "Visits count"], ["last", "Last visit date"]] },
  { k: "coverageSummary", t: "Coverage Summary Report", period: "month", need: 1,
    filters: ["team", "profile", "employee", "target", "area"],
    cols: [["period", "Period"], ["team", "Team"], ["profile", "Profile"], ["empCode", "Employee Code"], ["employee", "Employee"], ["hiring", "Hiring Date"], ["title", "Title"], ["manager", "Manager"], ["visited", "Visited Customers"], ["notVisited", "Non Visited Customers"], ["plans", "Plans Count"], ["planningCov", "Planning Coverage", "pct"], ["visits", "Visits Count"], ["visitCov", "Visit Coverage", "pct"], ["plannedVisits", "Planned Visits Count"], ["actualCov", "Actual Plan Coverage", "pct"]] },
  { k: "visitsSummary", t: "Visits Summary Report", period: "day", need: 1,
    filters: ["employee"],
    cols: [["empCode", "Employee Code"], ["employee", "Employee"], ["team", "Team"], ["type", "Type"], ["totalList", "Total List"], ["visited", "Visited"], ["notVisited", "Not Visited"], ["visits", "Visits"], ["workingDay", "Working Day"], ["callRate", "Call Rate"], ["coverage", "Coverage", "pct"]] },
  { k: "visitsDetailed", t: "Visits Detailed Report", period: "day", need: 1,
    filters: ["employee"],
    cols: [["doctor", "Doctor"], ["specialty", "Specialty"], ["date", "Date"], ["start", "Time"], ["area", "Area"], ["brick", "Brick"], ["employee", "Employee"], ["status", "Status"], ["vtype", "Type"], ["risk", "Risk"]] },
  { k: "doctor", t: "Doctor Report", period: "month", need: 1,
    filters: ["team", "profile", "employee", "target", "area"],
    cols: [["type", "Type"], ["docCode", "Doctor Code"], ["docName", "Doctor Name"], ["specialty", "Specialty"], ["cls", "Class"], ["area", "Area"], ["address", "Address"], ["clinicGroup", "Clinic Group"], ["team", "Team"], ["profile", "Profile"], ["empCode", "Employee Code"], ["employee", "Employee"], ["hiring", "Hiring Date"], ["title", "Title"], ["manager", "Manager"], ["freq", "Frequency"], ["visits", "Calls Count"], ["last", "Last Visit Date"]] },
  { k: "organization", t: "Organization Report", period: "month", need: 1,
    filters: ["team", "profile", "employee", "target", "area"],
    cols: [["type", "Type"], ["docCode", "Organization Code"], ["docName", "Organization Name"], ["cls", "Class"], ["area", "Area"], ["address", "Address"], ["team", "Team"], ["profile", "Profile"], ["empCode", "Employee Code"], ["employee", "Employee"], ["hiring", "Hiring Date"], ["title", "Title"], ["manager", "Manager"], ["freq", "Frequency"], ["visits", "Calls Count"], ["last", "Last Visit Date"]] },
  { k: "visitDays", t: "Visit Days Analysis", period: "day", need: 1,
    filters: ["team", "employee"],
    cols: [["empCode", "Employee Code"], ["employee", "Employee"], ["totalDays", "Total Days"], ["visitDays", "Visit Days"], ["timeOff", "Time Off Days"], ["leave", "Leave Days"], ["weekend", "Weekend"], ["holiday", "Holiday"], ["supposed", "Supposed Working Days"], ["missing", "Missing Day"], ["overtime", "Over Time"]] },
  { k: "dailyStart", t: "Daily Visit Start Report", period: "day", need: 1,
    filters: ["team", "employee"],
    cols: [["employee", "Employee Name"], ["team", "Team Name"], ["day", "Working Day"], ["first", "First Visit Time"]] },
  { k: "employee", t: "Employee Report", period: "month", need: 1,
    filters: ["team", "employee"],
    cols: [["code", "Code"], ["name", "Name"], ["profile", "Profile"], ["hiring", "Hiring Date"], ["manager", "Manager"], ["team", "Team"], ["booked", "Booked Leave Balance"], ["current", "Current Leave Balance"], ["clinic", "Clinic Visits"], ["org", "Organization Visits"], ["pharmacy", "Pharmacies Visits Count"], ["sales", "Total Sales"]] },
  { k: "geoArea", t: "Geo Area Assignment Report", period: "month", need: 1,
    filters: ["team"],
    cols: [["areaCode", "Area Code"], ["area", "Area Name"], ["empCode", "Employee Code"], ["employee", "Employee Name"], ["profileCode", "Profile Code"], ["profile", "Profile Name"]] },
  { k: "events", t: "Events Report", period: "day", need: 1,
    filters: ["team"],
    cols: [["account", "Account"], ["event", "Event"], ["type", "Type"], ["addedBy", "Event Added By"], ["team", "Team"], ["area", "Area"], ["cls", "Class"], ["docVisits", "Doctor Visits"], ["clinicVisits", "Clinic Visits"], ["orgVisits", "Organization Visits"], ["planned", "Planned"], ["custAddedBy", "Customer Added By"], ["invitedBy", "Invited By"], ["inviteDate", "Invitation Date"], ["regBy", "Registered By"], ["regDate", "Registration Date"], ["cost", "Total Cost"], ["products", "Products"], ["employees", "Employees"]] },
  { k: "daysDetails", t: "Days Details", period: "day", need: 1,
    filters: ["team", "employee"],
    cols: [["day", "Day"], ["shift", "Shift"], ["visit", "Visit"], ["leave", "Leave"], ["activity", "Activity"], ["holiday", "Holiday"], ["weekend", "Weekend"], ["missing", "Missing"], ["overtime", "Overtime"]] },
  { k: "servedCustomers", t: "Served Customers Report", period: "day", need: 0, why: "needs service cost and sales data the app does not capture",
    filters: [], cols: [["customer", "Customer"]] },
  { k: "employeeLog", t: "Employee Log History", period: "month", need: 0, why: "needs a history of team/profile changes the app does not record",
    filters: [], cols: [["code", "Employee Code"]] },
  { k: "topSales", t: "Top Sales Report", period: "day", need: 0, why: "needs sales data (amount and quantity) the app does not capture",
    filters: [], cols: [["employee", "Employee"]] },
  { k: "salesAchievement", t: "Sales Achievement Report", period: "month", need: 0, why: "needs sales against target and a marketing budget the app does not capture",
    filters: [], cols: [["employee", "Employee"]] },
  { k: "surveys", t: "Surveys Report", period: "month", need: 0, why: "needs survey questions and answers the app does not capture",
    filters: [], cols: [["type", "Type"]] }
];
var pvReport = (k) => PV_REPORTS.find((r) => r.k === k) || PV_REPORTS[0];

// ---- الجدول: فلتر/ترتيب/تجميع/صفحات ----
function pvFiltered() {
  const rep = pvReport(PV_ST.key);
  let rows = PV_ST.rows.slice();
  if (PV_ST.key === "coverage" && (PV_ST.target || "in") !== "all") {
    rows = rows.filter((r) => pvNum(r.freq) > 0);
  }
  const f = PV_ST.filters || {};
  Object.keys(f).forEach((col) => {
    const q2 = String(f[col] || "").trim().toLowerCase();
    if (!q2) return;
    rows = rows.filter((r) => String(r[col] == null ? "" : r[col]).toLowerCase().indexOf(q2) >= 0);
  });
  if (PV_ST.sort) {
    const col = PV_ST.sort, dir = PV_ST.dir, pct = (rep.cols.find((c) => c[0] === col) || [])[2] === "pct";
    rows.sort((a, b) => {
      let x3 = a[col], y3 = b[col];
      if (pct) {
        x3 = parseFloat(String(x3)) || 0;
        y3 = parseFloat(String(y3)) || 0;
      } else if (typeof x3 === "number" || typeof y3 === "number") {
        x3 = pvNum(x3);
        y3 = pvNum(y3);
      } else {
        x3 = String(x3 == null ? "" : x3).toLowerCase();
        y3 = String(y3 == null ? "" : y3).toLowerCase();
      }
      return (x3 < y3 ? -1 : x3 > y3 ? 1 : 0) * dir;
    });
  }
  return rows;
}
function pvPageHtml() {
  const rep = pvReport(PV_ST.key);
  const rows = pvFiltered();
  const size = PV_ST.size, pages = Math.max(1, Math.ceil(rows.length / size));
  if (PV_ST.page >= pages) PV_ST.page = pages - 1;
  const from = PV_ST.page * size, slice = rows.slice(from, from + size);
  const pct = (k2) => (rep.cols.find((c) => c[0] === k2) || [])[2] === "pct";
  const head = rep.cols.map((c) => {
    const [k2, label] = c;
    const arrow = PV_ST.sort === k2 ? (PV_ST.dir > 0 ? " \u25b2" : " \u25bc") : "";
    const on = PV_ST.filters[k2] ? " on" : "";
    return `<th data-pvsort="${esc(k2)}" draggable="true" data-pvdrag="${esc(k2)}"><span>${esc(label)}${arrow}</span><button type="button" class="pv-f${on}" data-pvf="${esc(k2)}" title="Filter this column" aria-label="Filter"><i class="bi bi-funnel-fill"></i></button>${PV_ST.filters[k2] !== void 0 ? `<input class="pv-fi" data-pvfi="${esc(k2)}" value="${esc(PV_ST.filters[k2] || "")}" placeholder="Filter\u2026">` : ""}</th>`;
  }).join("");
  const body = slice.map((r) => `<tr>${rep.cols.map((c) => {
    const v = r[c[0]];
    const isPct = c[2] === "pct";
    return `<td class="${isPct ? "pv-n" : ""}">${esc(v == null ? "" : v)}</td>`;
  }).join("")}</tr>`).join("");
  const pager = Array.from({ length: pages }, (_, i) => i).filter((i) => i === 0 || i === pages - 1 || Math.abs(i - PV_ST.page) <= 2)
    .map((i, idx, arr) => (idx && arr[idx - 1] !== i - 1 ? `<span class="pv-gap">\u2026</span>` : "") + `<button type="button" class="pv-pg${i === PV_ST.page ? " on" : ""}" data-pvpg="${i}">${i + 1}</button>`).join("");
  return `<div class="pv-wrap"><div class="pv-gz" id="pv-gz">${PV_ST.groups.length ? PV_ST.groups.map((g) => `<span class="pv-gtag">${esc((rep.cols.find((c) => c[0] === g) || [g, g])[1])}<button type="button" data-pvung="${esc(g)}" aria-label="Remove">\u00d7</button></span>`).join("") : "Drag a column header and drop it here to group by that column"}</div>
    <div class="pv-scroll"><table class="pv-tbl"><thead><tr>${head}</tr></thead><tbody>${body || `<tr><td colspan="${rep.cols.length}" class="pv-empty">It seems like no records were found.</td></tr>`}</tbody></table></div>
    <div class="pv-foot"><div class="pv-size">Show <select id="pv-size">${PV_PAGES.map((n) => `<option value="${n}"${n === size ? " selected" : ""}>${n}</option>`).join("")}</select> rows</div>
      <div class="pv-pages"><button type="button" class="pv-pg" data-pvpg="${Math.max(0, PV_ST.page - 1)}" aria-label="Previous">\u2039</button>${pager}<button type="button" class="pv-pg" data-pvpg="${Math.min(pages - 1, PV_ST.page + 1)}" aria-label="Next">\u203a</button></div>
      <div class="pv-cnt">${rows.length ? from + 1 : 0}\u2013${Math.min(rows.length, from + size)} of ${rows.length}</div>
      <button type="button" class="btn btn-soft btn-sm" id="pv-refresh"><i class="bi bi-arrow-clockwise"></i> Refresh</button></div></div>`;
}
var VD_TABS = [
  { k: "visitsDetailed", t: "Details" },
  { k: "visitsSummary", t: "Visits Summary" },
  { k: "visitDays", t: "Days Analysis" },
  { k: "daysDetails", t: "Days Details" },
  { k: "coverage", t: "Coverage Report" }
];
var VD_MODE = "visits";
var VD_EXPORT = null;
var vd_reports_page = {
  title: "Visits Details Report",
  async render(host) {
    const isCov = VD_MODE === "coverage";
    VD_MODE = "visits";
    if (isCov) {
      PV_ST.key = "coverage";
      PV_ST.page = 0;
    }
    const rep = pvReport(PV_ST.key);
    if (!PV_ST.from) {
      const t3 = (/* @__PURE__ */ new Date()).toISOString().slice(0, 10);
      PV_ST.from = pvMonthStart(t3);
      PV_ST.to = t3;
    }
    if (!isCov && !VD_TABS.some((t3) => t3.k === PV_ST.key)) PV_ST.key = "visitsDetailed";
    const fEmp = PV_ST.emp || "", fType = PV_ST.type || "";
    host.innerHTML = `<style>
      .vd-tb{display:flex;align-items:center;gap:12px;flex-wrap:wrap;margin-bottom:16px;justify-content:space-between}
      .vd-tb h4{margin:0;font-weight:800;color:var(--title);font-size:1.28rem}
      .vd-tb .btn{white-space:nowrap;flex:none}
      .vd-card{background:var(--card);border:1px solid var(--line);border-radius:6px;padding:18px 20px;margin-bottom:16px}
      .vd-f{display:flex;flex-direction:column;gap:5px;min-width:170px}
      .vd-f label{font-size:11.5px;font-weight:700;color:var(--mut)}
      .vd-tabs{display:flex;gap:4px;border-bottom:2px solid var(--line);margin:0 0 14px;overflow-x:auto}
      .vd-tab{padding:11px 18px;font-weight:800;font-size:13px;color:var(--mut);border-bottom:3px solid transparent;margin-bottom:-2px;display:flex;gap:8px;align-items:center;white-space:nowrap;background:none;border-top:0;border-left:0;border-right:0;cursor:pointer;font-family:inherit}
      .vd-tab.on{color:var(--title);border-bottom-color:var(--gold)}
      .vd-tab .n{background:var(--soft);color:var(--title);border-radius:999px;font-size:11px;padding:1px 8px;font-weight:800}
      .vd-gz{border:1.5px dashed var(--line2);border-radius:8px;padding:8px 12px;font-size:12px;color:var(--mut);margin:0 0 10px;min-height:36px;display:flex;gap:8px;align-items:center;flex-wrap:wrap}
      .vd-gz.over{border-color:var(--gold);color:var(--gold)}
      .vd-gtag{background:#F8F1DF;color:#8a6a1c;border-radius:999px;padding:3px 10px;font-weight:700;display:inline-flex;gap:6px;align-items:center}
      .vd-gtag button{border:0;background:none;color:inherit;font-size:14px;line-height:1;cursor:pointer}
      .vd-scroll{overflow:auto;max-height:62vh;border:1px solid var(--line);border-radius:6px}
      .vd-tbl{width:100%;border-collapse:collapse;font-size:12.5px}
      .vd-tbl th{position:sticky;top:0;background:var(--soft);color:var(--title);text-align:start;padding:9px 10px;white-space:nowrap;font-weight:800;cursor:pointer;z-index:2;border-bottom:1px solid var(--line2)}
      .vd-tbl td{padding:8px 10px;border-bottom:1px solid var(--line);white-space:nowrap}
      .vd-tbl tbody tr:nth-child(even) td{background:rgba(140,150,170,.07)}
      .vd-tbl td.vd-n{font-variant-numeric:tabular-nums;font-weight:700}
      .vd-tbl tr.vd-grp td{background:var(--soft);font-weight:800;color:var(--title)}
      .vd-fbtn{border:0;background:none;color:inherit;opacity:.5;padding:0 2px;cursor:pointer}
      .vd-fbtn.on{opacity:1;color:#C9A24B}
      .vd-fi{width:100%;margin-top:4px;border-radius:5px;border:1px solid var(--line2);font-size:11px;padding:2px 6px;font-family:inherit}
      .vd-chip{font-size:11px;font-weight:800;padding:2px 9px;border-radius:4px;display:inline-block}
      .vd-ok{background:#E7F4EE;color:#1E8E5A}.vd-mid{background:#F8F1DF;color:#8a6a1c}.vd-bad{background:#FBECEE;color:#C62F3E}.vd-nn{background:#EEF1F7;color:#3A4A63}
      .vd-foot{display:flex;align-items:center;gap:14px;padding:10px 14px;border-top:1px solid var(--line);font-size:12.5px;color:var(--mut);flex-wrap:wrap}
      .vd-pg{min-width:28px;height:28px;border-radius:5px;border:1px solid var(--line2);background:var(--card);color:var(--title);font-weight:700;margin:0 2px;cursor:pointer}
      .vd-pg.on{background:var(--gold);border-color:var(--gold);color:#0F2440}
      .vd-empty{text-align:center;padding:26px 0;color:var(--mut)}
      .vd-gap{padding:0 4px}
      .vd-tgt{display:flex;align-items:center;gap:8px;margin:10px 12px 0;font-size:12px;font-weight:700;color:var(--mut)}
      .vd-tgt select{width:auto;display:inline-block}
      .vd-day td{background:var(--soft);font-weight:800;color:var(--title);cursor:pointer;border-top:1px solid var(--line2);font-size:12.5px}
      .vd-day i{color:var(--gold);font-size:11px;margin-inline-end:5px}
      .vd-dsum{font-weight:600;color:var(--mut);font-size:11.5px;margin-inline-start:8px}
      .vd-tbl tr.vd-sub td:first-child{box-shadow:inset 3px 0 0 var(--line2)}
      .vd-tbl tr.vd-sub td{color:var(--mut)}
      .vd-tbl tr.vd-sub td b{color:var(--title)}
      .vd-b{display:inline-flex !important;align-items:center;gap:6px;white-space:nowrap;flex:none !important;border:1px solid var(--line2);background:var(--soft);color:var(--title);border-radius:6px;padding:6px 12px !important;font-family:inherit;font-size:12px;font-weight:800;cursor:pointer;height:32px !important;width:auto !important;min-width:0}
    </style>
    <div class="vd-tb"><h4>${isCov ? "Coverage Report" : "Visits Details Report"}</h4><div style="flex:1"></div>
      <button class="btn btn-gold" id="vd-go" style="white-space:nowrap;flex:none"><i class="bi bi-play-fill ms-1"></i> Display</button></div>
    <div class="vd-card"><div style="display:flex;gap:14px;align-items:flex-end;flex-wrap:wrap">
      <div class="vd-f" style="min-width:230px"><label>Employee</label><select class="form-select form-select-sm" id="vd-emp"><option value="">All employees</option>${[...state.reps.values()].map((r) => `<option value="${esc(S5(r.code))}"${fEmp === S5(r.code) ? " selected" : ""}>${esc(r.name || "")}</option>`).join("")}</select></div>
      <div class="vd-f"><label>From date</label><input type="date" class="form-control form-control-sm" id="vd-from" value="${esc(PV_ST.from)}"></div>
      <div class="vd-f"><label>To date</label><input type="date" class="form-control form-control-sm" id="vd-to" value="${esc(PV_ST.to)}"></div>
      <div class="vd-f" style="min-width:210px"><label>Doctor / Customer type</label><select class="form-select form-select-sm" id="vd-type"><option value="">All</option><option value="Doctor"${fType === "Doctor" ? " selected" : ""}>Doctor</option><option value="Clinic"${fType === "Clinic" ? " selected" : ""}>Clinic</option><option value="Hospital"${fType === "Hospital" ? " selected" : ""}>Hospital</option><option value="Pharmacy"${fType === "Pharmacy" ? " selected" : ""}>Pharmacy</option></select></div>
      <div style="flex:1"></div>
      <div class="vd-f"><label>&nbsp;</label><button class="btn btn-gold" id="vd-apply" style="padding:0 24px"><i class="bi bi-funnel-fill ms-1"></i> Apply filters</button></div>
    </div></div>
    ${isCov ? "" : `<div class="vd-tabs">${VD_TABS.map((t3) => `<button type="button" class="vd-tab${t3.k === PV_ST.key ? " on" : ""}" data-vdtab="${t3.k}">${esc(t3.t)}</button>`).join("")}</div>`}
    <div id="vd-out">${PV_ST.loaded ? vdPageHtml() : `<div class="vd-card"><div class="vd-gz">It seems like no records were found. Press Display.</div></div>`}</div>`;
    host.querySelectorAll("[data-vdtab]").forEach((b) => b.onclick = () => {
      PV_ST.key = b.getAttribute("data-vdtab");
      PV_ST.page = 0;
      PV_ST.sort = "";
      PV_ST.filters = {};
      PV_ST.groups = [];
      PV_ST.open = null;
      PV_ST.loaded = false;
      vd_reports_page.render(host).then(() => host.querySelector("#vd-go").click());
    });
    const go = async () => {
      PV_ST.from = host.querySelector("#vd-from").value || PV_ST.from;
      PV_ST.to = host.querySelector("#vd-to").value || PV_ST.to;
      PV_ST.emp = host.querySelector("#vd-emp").value || "";
      PV_ST.type = host.querySelector("#vd-type").value || "";
      const out = host.querySelector("#vd-out");
      if (PV_ST.key === "daysDetails" && !PV_ST.emp) {
        out.innerHTML = `<div class="vd-card"><div class="vd-gz">Choose an employee from the Employee filter to see the day-by-day sheet.</div></div>`;
        return;
      }
      out.innerHTML = skeleton(2);
      try {
        let rows = await pvBuild(PV_ST.key, PV_ST.from, PV_ST.to);
        if (PV_ST.emp) rows = rows.filter((r) => String(r.empCode || r.code || "") === PV_ST.emp);
        if (PV_ST.type) rows = rows.filter((r) => !r.type || String(r.type).toLowerCase() === PV_ST.type.toLowerCase());
        PV_ST.rows = rows;
        PV_ST.loaded = true;
        PV_ST.page = 0;
        PV_ST.open = null;
        out.innerHTML = vdPageHtml();
        pvWire(host);
      } catch (e) {
        out.innerHTML = `<div class="alert alert-danger">Could not build this report: ${esc(String(e && e.message || e))}</div>`;
      }
    };
    host.querySelector("#vd-go").onclick = go;
    host.querySelector("#vd-apply").onclick = go;
    VD_EXPORT = async () => {
      const rows = pvFiltered();
      if (!rows.length) return toast2("Nothing to export yet \u2014 press Display first.", "inf");
      const cols = pvReport(PV_ST.key).cols;
      await exportParts({ filename: `${(VD_TABS.find((t3) => t3.k === PV_ST.key) || {}).t || "Report"}.xlsx`, parts: [{ name: pvReport(PV_ST.key).t, headers: cols.map((c) => c[1]), rows: rows.map((r) => cols.map((c) => (r[c[0]] == null ? "" : r[c[0]]))) }] });
      toast2("Excel exported \u2014 every row, not only this page.", "ok");
    };
    if (PV_ST.loaded) pvWire(host);
  }
};
function vdChip(v) {
  const n = parseFloat(String(v));
  if (!isFinite(n)) return `<span class="vd-chip vd-nn">${esc(v == null ? "" : v)}</span>`;
  return `<span class="vd-chip ${n >= 100 ? "vd-ok" : n >= 50 ? "vd-mid" : "vd-bad"}">${esc(v)}</span>`;
}
function vdPageHtml() {
  const rep = pvReport(PV_ST.key);
  const rows = pvFiltered();
  const size = PV_ST.size;
  const dayLog = PV_ST.key === "visitsDetailed";
  const isPct = (k2) => (rep.cols.find((c) => c[0] === k2) || [])[2] === "pct";
  const groups = PV_ST.groups || [];
  const dayOf = (r) => String(r.visitDate || r.day || r.date || "").slice(0, 10);
  const byDay = /* @__PURE__ */ new Map();
  const days = [];
  if (dayLog) rows.forEach((r) => {
    const d = dayOf(r);
    if (!byDay.has(d)) {
      byDay.set(d, []);
      days.push(d);
    }
    byDay.get(d).push(r);
  });
  if (dayLog) days.sort();
  if (dayLog && !PV_ST.open) {
    PV_ST.open = {};
    if (days.length) PV_ST.open[days[0]] = true;
  }
  const open = PV_ST.open || {};
  const units = dayLog ? days.length : rows.length;
  const pages = Math.max(1, Math.ceil(units / size));
  if (PV_ST.page >= pages) PV_ST.page = pages - 1;
  const from = PV_ST.page * size;
  const slice = dayLog ? [] : rows.slice(from, from + size);
  let body = "";
  function vdRow(r, sub) {
    return `<tr${sub ? ' class="vd-sub"' : ""}>${rep.cols.map((c) => {
      const v = r[c[0]];
      if (isPct(c[0])) return `<td>${vdChip(v)}</td>`;
      return `<td class="${typeof v === "number" ? "vd-n" : ""}">${esc(v == null ? "" : v)}</td>`;
    }).join("")}</tr>`;
  }
  if (dayLog) {
    days.slice(from, from + size).forEach((d) => {
      const dr = byDay.get(d) || [];
      const isOpen = !!open[d];
      const cust = new Set(dr.map((r) => String(r.customer || r.doctor || r.customerName || ""))).size;
      let pl = 0;
      dr.forEach((r) => {
        const v = String(r.status || r.planned || r.locStatus || r.planStatus || "").toLowerCase();
        if (v.indexOf("unplanned") < 0 && v.indexOf("planned") >= 0) pl++;
      });
      body += `<tr class="vd-day" data-vdday="${esc(d)}"><td colspan="${rep.cols.length}"><i class="bi bi-chevron-${isOpen ? "down" : "right"}"></i><b>${esc(d || "(no date)")}</b><span class="vd-dsum">${dr.length} ${dr.length === 1 ? "visit" : "visits"} \u00b7 ${cust} ${cust === 1 ? "customer" : "customers"} \u00b7 ${pl} planned \u00b7 ${dr.length - pl} unplanned</span></td></tr>`;
      if (isOpen) dr.forEach((r) => {
        body += vdRow(r, true);
      });
    });
  } else if (groups.length) {
    let lastKey = null;
    slice.forEach((r) => {
      const gk = groups.map((g) => String(r[g] == null ? "" : r[g])).join(" \u00b7 ");
      if (gk !== lastKey) {
        lastKey = gk;
        const cnt = rows.filter((x3) => groups.map((g) => String(x3[g] == null ? "" : x3[g])).join(" \u00b7 ") === gk).length;
        body += `<tr class="vd-grp"><td colspan="${rep.cols.length}">${esc(gk || "(empty)")} \u2014 ${cnt}</td></tr>`;
      }
      body += vdRow(r);
    });
  } else {
    body = slice.map((r) => vdRow(r)).join("");
  }
  const head = rep.cols.map((c) => {
    const [k2, label] = c;
    const arrow = PV_ST.sort === k2 ? (PV_ST.dir > 0 ? " \u25b2" : " \u25bc") : "";
    const on = PV_ST.filters[k2] ? " on" : "";
    return `<th data-pvsort="${esc(k2)}" draggable="true" data-pvdrag="${esc(k2)}"><span>${esc(label)}${arrow}</span><button type="button" class="vd-fbtn${on}" data-pvf="${esc(k2)}" title="Filter this column"><i class="bi bi-funnel-fill"></i></button>${PV_ST.filters[k2] !== void 0 ? `<input class="vd-fi" data-pvfi="${esc(k2)}" value="${esc(PV_ST.filters[k2] || "")}" placeholder="Filter\u2026">` : ""}</th>`;
  }).join("");
  const pager = Array.from({ length: pages }, (_, i) => i).filter((i) => i === 0 || i === pages - 1 || Math.abs(i - PV_ST.page) <= 2).map((i, idx, arr) => (idx && arr[idx - 1] !== i - 1 ? `<span class="vd-gap">\u2026</span>` : "") + `<button type="button" class="vd-pg${i === PV_ST.page ? " on" : ""}" data-pvpg="${i}">${i + 1}</button>`).join("");
  const unitWord = dayLog ? (units === 1 ? "day" : "days") : "rows";
  return `<div class="vd-card" style="padding:0;overflow:hidden">
    ${PV_ST.key === "coverage" ? `<div class="vd-tgt"><span>Target</span><select id="pv-target" class="form-select form-select-sm"><option value="in"${(PV_ST.target || "in") !== "all" ? " selected" : ""}>In (frequency above 0)</option><option value="all"${(PV_ST.target || "in") === "all" ? " selected" : ""}>All customers</option></select></div>` : ""}
    ${dayLog ? "" : `<div class="vd-gz" id="pv-gz" style="margin:10px 12px">${groups.length ? groups.map((g) => `<span class="vd-gtag">${esc((rep.cols.find((c) => c[0] === g) || [g, g])[1])}<button type="button" data-pvung="${esc(g)}">\u00d7</button></span>`).join("") : "Drag a column header and drop it here to group by that column"}</div>`}
    <div class="vd-scroll"><table class="vd-tbl"><thead><tr>${head}</tr></thead><tbody>${body || `<tr><td colspan="${rep.cols.length}" class="vd-empty">It seems like no records were found.</td></tr>`}</tbody></table></div>
    <div class="vd-foot"><span>Show <select id="pv-size" class="form-select form-select-sm" style="width:auto;display:inline-block">${PV_PAGES.map((n) => `<option value="${n}"${n === size ? " selected" : ""}>${n}</option>`).join("")}</select> ${unitWord}</span>
      <span><button type="button" class="vd-pg" data-pvpg="${Math.max(0, PV_ST.page - 1)}">\u2039</button>${pager}<button type="button" class="vd-pg" data-pvpg="${Math.min(pages - 1, PV_ST.page + 1)}">\u203a</button></span>
      <span>${units ? from + 1 : 0}\u2013${Math.min(units, from + size)} of ${units} ${unitWord}</span><div style="flex:1"></div>
      <button type="button" class="vd-b" id="vd-xls" title="Export To Excel"><i class="bi bi-file-earmark-excel-fill" style="color:#1D6F42"></i> Export To Excel</button>
      <button type="button" class="vd-b" id="pv-refresh"><i class="bi bi-arrow-clockwise ms-1"></i> Refresh</button></div></div>`;
}
function pvWire(host) {
  const out = host.querySelector("#pv-out") || host.querySelector("#vd-out");
  if (!out) return;
  const rerender = () => {
    out.innerHTML = host.querySelector("#vd-out") ? vdPageHtml() : pvPageHtml();
  };
  out.querySelectorAll("[data-pvpg]").forEach((b) => b.onclick = () => {
    PV_ST.page = +b.getAttribute("data-pvpg");
    rerender();
    pvWire(host);
  });
  const sz = out.querySelector("#pv-size");
  if (sz) sz.onchange = () => {
    PV_ST.size = +sz.value;
    PV_ST.page = 0;
    rerender();
    pvWire(host);
  };
  const tg = out.querySelector("#pv-target");
  if (tg) tg.onchange = () => {
    PV_ST.target = tg.value;
    PV_ST.page = 0;
    rerender();
  };
  const rf = out.querySelector("#pv-refresh");
  if (rf) rf.onclick = () => {
    const g2 = host.querySelector("#vd-go") || host.querySelector("#pv-go");
    if (g2) g2.click();
  };
  const xb = out.querySelector("#vd-xls");
  if (xb) xb.onclick = () => {
    if (typeof VD_EXPORT === "function") VD_EXPORT();
  };
  out.querySelectorAll("[data-vdday]").forEach((tr) => tr.onclick = (e) => {
    if (e.target.closest("button,input")) return;
    const d = tr.getAttribute("data-vdday");
    PV_ST.open = PV_ST.open || {};
    PV_ST.open[d] = !PV_ST.open[d];
    rerender();
    pvWire(host);
  });
  out.querySelectorAll("[data-pvung]").forEach((b) => b.onclick = () => {
    PV_ST.groups = PV_ST.groups.filter((g) => g !== b.getAttribute("data-pvung"));
    rerender();
    pvWire(host);
  });
  out.querySelectorAll("[data-pvsort]").forEach((th) => th.onclick = (e) => {
    if (e.target.closest("button,input")) return;
    const k2 = th.getAttribute("data-pvsort");
    if (PV_ST.sort === k2) PV_ST.dir = -PV_ST.dir;
    else {
      PV_ST.sort = k2;
      PV_ST.dir = 1;
    }
    rerender();
    pvWire(host);
  });
  out.querySelectorAll("[data-pvf]").forEach((b) => b.onclick = (e) => {
    e.stopPropagation();
    const k2 = b.getAttribute("data-pvf");
    if (PV_ST.filters[k2] === void 0) PV_ST.filters[k2] = "";
    else delete PV_ST.filters[k2];
    rerender();
    pvWire(host);
  });
  out.querySelectorAll("[data-pvfi]").forEach((inp) => {
    inp.onclick = (e) => e.stopPropagation();
    inp.oninput = () => {
      PV_ST.filters[inp.getAttribute("data-pvfi")] = inp.value;
      PV_ST.page = 0;
      const keep = inp.value;
      rerender();
      pvWire(host);
      const again = out.querySelector(`[data-pvfi="${inp.getAttribute("data-pvfi")}"]`);
      if (again) {
        again.focus();
        again.value = keep;
      }
    };
  });
  out.querySelectorAll("[data-pvdrag]").forEach((th) => {
    th.ondragstart = (e) => {
      try {
        e.dataTransfer.setData("text/plain", th.getAttribute("data-pvdrag"));
      } catch (x3) {
      }
    };
  });
  const gz = out.querySelector("#pv-gz");
  if (gz) {
    gz.ondragover = (e) => {
      e.preventDefault();
      gz.classList.add("over");
    };
    gz.ondragleave = () => gz.classList.remove("over");
    gz.ondrop = (e) => {
      e.preventDefault();
      gz.classList.remove("over");
      const col = e.dataTransfer.getData("text/plain");
      if (col && PV_ST.groups.indexOf(col) < 0) PV_ST.groups.push(col);
      rerender();
      pvWire(host);
    };
  }
}

// 6.255: تسجيل شاشة تقارير PharmaVee + زر للوصول ليها من مركز التقارير
PAGES["pv-reports"] = [vd_reports_page, "bi-table"];


// 6.257: شاشة تقرير التغطية لوحدها — نفس الشكل والفلاتر، بمعادلات التغطية الثلاثة
var coverage_page = {
  title: "Coverage Report",
  async render(host) {
    VD_MODE = "coverage";
    return vd_reports_page.render(host);
  }
};
PAGES["pv-coverage"] = [coverage_page, "bi-pie-chart"];
try {
  const i2 = ADMIN_NAV.findIndex((n) => n.type === "item" && n.key === "pv-list");
  if (i2 >= 0) ADMIN_NAV.splice(i2 + 1, 1);
} catch (e) {
}

// 6.258: شاشة Reports = قائمة بنود. بند واحد شغال (Visits Details Report) والباقي بنود موجودة بدون شغل.
var PV_LIST = [
  { k: "pv-reports", t: "Visits Details Report", d: "Details · Visits Summary · Days Analysis · Days Details", i: "bi-clipboard2-check", on: 1 },
  { k: "pv-coverage", t: "Coverage Report", d: "Plans, visits and plan execution against the doctor's monthly frequency", i: "bi-pie-chart" },
  { k: "pv-summary", t: "Coverage Summary Report", d: "One row per rep instead of one row per doctor", i: "bi-bar-chart" },
  { k: "pv-doctor", t: "Doctor Report", d: "Every doctor with his class, area, frequency and last visit", i: "bi-person-vcard" },
  { k: "pv-org", t: "Organization Report", d: "Hospitals, pharmacies and clinics", i: "bi-hospital" },
  { k: "pv-days", t: "Visit Days Analysis", d: "Working days, visit days, leaves and missing days", i: "bi-calendar-check" },
  { k: "pv-start", t: "Daily Visit Start Report", d: "The first visit time of every rep", i: "bi-clock" },
  { k: "pv-employee", t: "Employee Report", d: "Reps with their profile, manager and visit counts", i: "bi-people" },
  { k: "pv-geo", t: "Geo Area Assignment Report", d: "Which rep is responsible for which area", i: "bi-geo-alt" },
  { k: "pv-events", t: "Events Report", d: "Invitations, attendance, cost and products", i: "bi-calendar-event" },
  { k: "pv-served", t: "Served Customers Report", d: "Served customers with cost and sales", i: "bi-receipt" },
  { k: "pv-log", t: "Employee Log History", d: "Team and profile changes over time", i: "bi-clock-history" },
  { k: "pv-sales", t: "Top Sales Report", d: "Best sales by customer and product", i: "bi-graph-up" },
  { k: "pv-ach", t: "Sales Achievement Report", d: "Sales against target and marketing budget", i: "bi-bullseye" },
  { k: "pv-survey", t: "Surveys Report", d: "Survey answers recorded during visits", i: "bi-ui-checks" }
];
var pv_list_page = {
  title: "Reports",
  async render(host) {
    host.innerHTML = `<style>
      .rl-h{display:flex;align-items:center;gap:12px;margin-bottom:16px}
      .rl-h h4{margin:0;font-weight:800;color:var(--title);font-size:1.28rem}
      .rl-g{display:grid;grid-template-columns:repeat(auto-fill,minmax(330px,1fr));gap:12px}
      .rl-i{display:flex;gap:12px;align-items:flex-start;background:var(--card);border:1px solid var(--line);border-radius:6px;padding:16px 18px;text-align:start;font-family:inherit;cursor:pointer;width:100%}
      .rl-i:hover{border-color:var(--gold)}
      .rl-i.off{opacity:.55;cursor:default}
      .rl-i.off:hover{border-color:var(--line)}
      .rl-i .ic{width:38px;height:38px;border-radius:9px;background:var(--soft);color:var(--title);display:flex;align-items:center;justify-content:center;font-size:17px;flex:none}
      .rl-i b{display:block;font-size:13.5px;color:var(--title);font-weight:800;margin-bottom:2px}
      .rl-i span{display:block;font-size:11.5px;color:var(--mut);line-height:1.45}
      .rl-soon{display:inline-block !important;width:auto !important;background:#F8F1DF;color:#8a6a1c;border-radius:4px;font-size:10.5px;font-weight:800;padding:1px 7px;margin-inline-start:6px}
    </style>
    <div class="rl-h"><h4>Reports</h4><div style="flex:1"></div><span class="small text-secondary">${PV_LIST.filter((x3) => x3.on).length} ready \u00b7 ${PV_LIST.filter((x3) => !x3.on).length} coming</span></div>
    <div class="rl-g">${PV_LIST.map((x3) => `<button type="button" class="rl-i${x3.on ? "" : " off"}" ${x3.on ? `data-rl="${esc(x3.k)}"` : "disabled"}><span class="ic"><i class="bi ${x3.i}"></i></span><span><b>${esc(x3.t)}${x3.on ? "" : `<span class="rl-soon">Soon</span>`}</b><span>${esc(x3.d)}</span></span></button>`).join("")}</div>`;
    host.querySelectorAll("[data-rl]").forEach((b) => b.onclick = () => {
      location.hash = "#/" + b.getAttribute("data-rl");
    });
  }
};
PAGES["pv-list"] = [pv_list_page, "bi-file-earmark-bar-graph"];
