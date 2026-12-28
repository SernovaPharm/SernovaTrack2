var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __hasOwnProp = Object.prototype.hasOwnProperty;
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

// shared-firebase-config.js
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import { getAuth } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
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
var db = (function() {
  try {
    return initializeFirestore(app, { localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() }) });
  } catch (e) {
    try {
      return initializeFirestore(app, { localCache: memoryLocalCache() });
    } catch (e2) {
      return initializeFirestore(app, {});
    }
  }
})();
var dbPersistent = true;

// shared-fb.js
var shared_fb_exports = {};
__export(shared_fb_exports, {
  deleteApp: () => deleteApp,
  initializeApp: () => initializeApp2
});
__reExport(shared_fb_exports, firebase_firestore_star);
__reExport(shared_fb_exports, firebase_auth_star);
import * as firebase_firestore_star from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
import * as firebase_auth_star from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import { initializeApp as initializeApp2, deleteApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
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
var wqLast = { ok: 0, failed: 0, reasons: [] };
async function wqFlush() {
  if (wqBusy || wqOffline()) return;
  wqBusy = true;
  wqLast = { ok: 0, failed: 0, reasons: [] };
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
        wqLast.ok++;
      } catch (e) {
        const code = String(e && (e.code || e.message) || "");
        wqLast.failed++;
        if (wqLast.reasons.length < 3) wqLast.reasons.push(code || "failed");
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
  } catch (e) {
  }
}
function syncPaint() {
  try {
    var b = document.getElementById("net-sync");
    if (!b) return;
    var n = wqPending || 0;
    b.style.display = n > 0 || wqRejected > 0 ? "flex" : "none";
    b.innerHTML = '<i class="bi bi-arrow-repeat"></i>' + (n > 0 ? '<span class="ns-n">' + n + "</span>" : "");
    b.title = n > 0 ? n + " item(s) waiting to upload - tap to upload now" : "Nothing waiting";
    b.setAttribute("aria-label", b.title);
  } catch (e) {
  }
}
function syncBoot() {
  try {
    if (document.getElementById("net-sync")) return;
    var b = document.createElement("button");
    b.id = "net-sync";
    b.type = "button";
    b.style.cssText = "position:fixed;top:6px;left:26px;z-index:2147483000;display:none;align-items:center;gap:4px;border:0;border-radius:14px;background:#f39c12;color:#fff;font:700 11px/1 Arial,sans-serif;padding:5px 8px;box-shadow:0 1px 4px rgba(0,0,0,.25);cursor:pointer";
    b.onclick = async function() {
      try {
        if (wqOffline()) {
          toast2("No connection yet. The upload starts by itself when the phone is back online.", "err", 5e3);
          return;
        }
        b.disabled = true;
        b.innerHTML = '<i class="bi bi-arrow-repeat"></i>';
        await wqFlush();
        var ok = wqLast.ok, bad = wqLast.failed;
        if (!ok && !bad) toast2("Nothing waiting to upload.", "ok", 4e3);
        else if (bad) toast2("Uploaded " + ok + ", failed " + bad + " (" + (wqLast.reasons.join(", ") || "error") + ").", "err", 7e3);
        else toast2("Uploaded " + ok + " item(s).", "ok", 5e3);
      } catch (e) {
        toast2("Upload failed: " + String(e && e.message || e), "err", 6e3);
      } finally {
        b.disabled = false;
        wqPaint();
      }
    };
    document.body.appendChild(b);
  } catch (e) {
  }
}
function lampBoot() {
  try {
    syncBoot();
    lampPaint();
    syncPaint();
    offlineHint();
    window.addEventListener("online", function() {
      lampPaint();
      offlineHint();
    });
    window.addEventListener("offline", function() {
      lampPaint();
      offlineHint();
    });
  } catch (e) {
  }
}
function wqPaint() {
  lampPaint();
  syncPaint();
}
var wqTimer = null;
function wqSchedule() {
  try {
    if (!wqTimer) {
      wqTimer = setInterval(function() {
        wqFlush();
      }, 15000);
      window.addEventListener("online", function() {
        wqFlush();
      });
      document.addEventListener("visibilitychange", function() {
        try {
          if (!document.hidden) wqFlush();
        } catch (e) {
        }
      });
    }
    wqFlush();
  } catch (e) {
  }
}
function cacheGuardOnce() {
  try {
    if (localStorage.getItem("pt-cache-build") === APP_BUILD) return;
    wqAll().then(function(rows) {
      if (rows && rows.length) {
        setTimeout(cacheGuardOnce, 3e4);
        return;
      }
      var finish = function() {
        try {
          localStorage.setItem("pt-cache-build", APP_BUILD);
        } catch (e) {
        }
        lampPaint();
      };
      try {
        if (!indexedDB || typeof indexedDB.databases !== "function") return finish();
        indexedDB.databases().then(function(dbs) {
          var names = (dbs || []).map(function(d) {
            return d && d.name;
          }).filter(function(n) {
            return n && n.indexOf("firestore/") === 0;
          });
          if (!names.length) return finish();
          var left = names.length;
          names.forEach(function(n) {
            try {
              var rq = indexedDB.deleteDatabase(n);
              rq.onsuccess = rq.onerror = rq.onblocked = function() {
                left--;
                if (left <= 0) finish();
              };
            } catch (e) {
              left--;
              if (left <= 0) finish();
            }
          });
          setTimeout(function() {
            if (left > 0) finish();
          }, 4e3);
        }).catch(finish);
      } catch (e) {
        finish();
      }
    }).catch(function() {
    });
  } catch (e) {
  }
}

setTimeout(function() {
  lampBoot();
  wqSchedule();
  cacheGuardOnce();
}, 1200);
function wqNoteError(e) {
  try {
    const code = String(e && (e.code || e.message) || "");
    if (code.indexOf("permission-denied") >= 0 || code.indexOf("invalid-argument") >= 0) {
      wqRejected++;
      lampPaint();
    }
  } catch (e2) {
  }
}
function wqSet(ref, data, opts) {
  if (wqOffline()) wqEnqueue("set", ref, data, opts);
  const p = opts ? shared_fb_exports.setDoc(ref, data, opts) : shared_fb_exports.setDoc(ref, data);
  return p && p.catch ? p.catch((e) => {
    wqNoteError(e);
    throw e;
  }) : p;
}
function wqUpd(ref, data) {
  if (wqOffline()) wqEnqueue("upd", ref, data);
  const p = shared_fb_exports.updateDoc(ref, data);
  return p && p.catch ? p.catch((e) => {
    wqNoteError(e);
    throw e;
  }) : p;
}
function wqDel2(ref) {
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
      const queueIt = () => {
        ops.forEach((o) => wqEnqueue(o.op, { path: o.path }, o.data, o.opts));
      };
      if (wqOffline()) {
        queueIt();
        try {
          real.commit().catch(() => {
          });
        } catch (e) {
        }
        return Promise.resolve("queued");
      }
      return real.commit().then(() => "sent").catch((e) => {
        const code = String(e && (e.code || e.message) || "");
        if (code.indexOf("permission-denied") >= 0 || code.indexOf("invalid-argument") >= 0) throw e;
        queueIt();
        wqNoteError(e);
        return "queued";
      });
    }
  };
  return wrap;
}



// shared-sections.js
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

// shared-save-confirm.js
function confirmServerSave(attempt, operation, timeout = 16e3) {
  if (!attempt.pending) {
    attempt.pending = Promise.resolve().then(operation);
    attempt.pending.catch(() => {
      attempt.pending = null;
    });
  }
  let timer;
  const warning = new Promise((_, reject) => {
    timer = setTimeout(() => {
      const e = new Error("The server has not confirmed this save. Keep the form open, check your connection, then tap Retry to check the same save.");
      e.code = "offline-pending";
      reject(e);
    }, timeout);
  });
  return Promise.race([attempt.pending, warning]).finally(() => clearTimeout(timer));
}

// shared-constants.js
var MATCH_RADIUS_M = 150;
var MAX_ACCURACY_M = 100;
var ACCEPT_ACCURACY_M = 400;
var GPS_ATTEMPTS = 3;
var GPS_WATCH_MS = 8e3;
var LOGIN_DOMAIN = "pharmatrack.local";
var APP_ANDROID_OPEN = "intent:#Intent;package=com.sernova.track;action=android.intent.action.MAIN;category=android.intent.category.LAUNCHER;S.browser_fallback_url=" + encodeURIComponent("https://github.com/SernovaPharm/SernovaTrack2/releases/latest") + ";end";
var APP_ONLY_TITLE = "Visits are recorded from the Sernova app";
var APP_ONLY_MSG = "A visit cannot be accepted from the browser. Open the Sernova app on the phone and record it there, then come back to the tablet or computer.";
var APP_ONLY_EN = "Visits can only be logged from the Sernova Android app.";
var DAYS = [
  { key: "sat", name: "Saturday" },
  { key: "sun", name: "Sunday" },
  { key: "mon", name: "Monday" },
  { key: "tue", name: "Tuesday" },
  { key: "wed", name: "Wednesday" },
  { key: "thu", name: "Thursday" },
  { key: "fri", name: "Friday" }
];
var VISIT_KIND = { planned: "Planned", late: "Late", unplanned: "Unplanned" };
var VISIT_TYPE = { single: "Single", double: "Double" };

// shared-i18n.js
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
  const link = [...document.querySelectorAll('link[href*="bootstrap"]')].find((x) => /bootstrap(\.rtl)?\.min\.css/.test(x.href));
  if (link && !link.href.endsWith("bootstrap.min.css")) link.href = link.href.replace(/bootstrap(\.rtl)?\.min\.css/, "bootstrap.min.css");
}
function translateTree() {
}
function registerNames() {
}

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
var looksLikeRecordCode = (v) => /^[A-Za-z]{1,3}-\d{1,6}$/.test(String(v ?? "").trim());
var looksLikeLoginCode = (v) => /^.{3,}-[A-Za-z0-9]{4}$/.test(String(v ?? "").trim());
function recordCodeOf(v) {
  const s = String(v ?? "").trim();
  const m = s.match(/^([A-Za-z]{1,3}-\d{1,6})-([A-Za-z0-9]{4})$/);
  return m ? m[1] : s;
}
function haversine(lat1, lon1, lat2, lon2) {
  const R = 6371e3, rad = (x) => x * Math.PI / 180;
  const dLat = rad(lat2 - lat1), dLon = rad(lon2 - lon1);
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(rad(lat1)) * Math.cos(rad(lat2)) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(a));
}
function serverIso(x) {
  const t2 = x && x.serverTime;
  if (!t2) return "";
  try {
    const d = typeof t2.toDate === "function" ? t2.toDate() : t2 instanceof Date ? t2 : typeof t2.seconds === "number" ? new Date(t2.seconds * 1e3) : null;
    return d && !isNaN(d.getTime()) ? d.toISOString() : "";
  } catch (e) {
    return "";
  }
}
function evalLocation(pos, ref, radius) {
  if (!ref || typeof ref.lat !== "number" || typeof ref.lng !== "number") return { status: "reference", distance: null };
  const d = haversine(pos.lat, pos.lng, ref.lat, ref.lng);
  return { status: d <= radius ? "matched" : "mismatch", distance: Math.round(d) };
}
var p2 = (n) => String(n).padStart(2, "0");
function dayKeyOf(d = /* @__PURE__ */ new Date()) {
  return `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`;
}
var S = (v) => typeof v === "string" ? v : v == null ? "" : String(v);
var DAYKEY_RE = /^\d{4}-\d{2}-\d{2}$/;
var validDayKey = (k) => typeof k === "string" && DAYKEY_RE.test(k);
function serverDayKey(x) {
  const t2 = x && x.serverTime;
  if (!t2) return "";
  try {
    const d = typeof t2.toDate === "function" ? t2.toDate() : t2 instanceof Date ? t2 : typeof t2.seconds === "number" ? new Date(t2.seconds * 1e3) : null;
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
function fmtDate(k) {
  if (!validDayKey(k)) return "\u2014";
  return parseDayKey(k).toLocaleDateString(dateLoc(), { weekday: "long", day: "numeric", month: "long" });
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
function pct(a, b) {
  return b > 0 ? Math.round(a * 100 / b) : 0;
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
      if (plan.status === "approved" && plan.approvedVisits && Object.prototype.hasOwnProperty.call(plan.approvedVisits, d.key) && Array.isArray(plan.approvedVisits[d.key]) && !plan.approvedVisits[d.key].includes(it.doctorId)) return;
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
var DOCTOR_WEEK_MSG = "This doctor is already booked for you this week";
function visitDoneInWeek(doctorIdValue, weekStart, visits) {
  const id = String(doctorIdValue || "");
  if (!id || !weekStart) return false;
  return (visits || []).some((v) => String(v && v.doctorId || "") === id && String(weekStartOf(String(v && v.dayKey || ""))) === String(weekStart));
}
function duplicateDoctorInWeek(items) {
  const seen = /* @__PURE__ */ new Set();
  for (const x of items || []) {
    const id = String(x && x.doctorId || "");
    if (!id) continue;
    if (seen.has(id)) {
      const nm = String(x && x.doctorName || "").trim();
      return DOCTOR_WEEK_MSG + (nm ? " (" + nm + ")" : "");
    }
    seen.add(id);
  }
  return "";
}
var DOCTOR_TODAY_MSG = "This doctor is already booked for you today";
function visitDoneOn(doctorIdValue, dayKey, visits) {
  const id = String(doctorIdValue || "");
  if (!id) return false;
  const k = String(dayKey || "");
  return (visits || []).some((v) => String(v && v.doctorId || "") === id && String(v && v.dayKey || "") === k);
}
function duplicateDoctorInDay(list) {
  const seen = /* @__PURE__ */ new Set();
  for (const x of list || []) {
    const id = String(x && x.doctorId || "");
    if (!id) continue;
    if (seen.has(id)) {
      const nm = String(x && x.doctorName || "").trim();
      return (nm ? nm + " is" : "The same doctor is") + " added twice in this day. Remove the duplicate and send again.";
    }
    seen.add(id);
  }
  return "";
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
var managerValue = (row) => row.id || managerNameKey(row.name);
var productNameKey = (v) => cleanName(v).toLowerCase().replace(/\s+/g, "");
function currentProducts(rows) {
  const candidates = rows.filter((p) => isCurrentManager({ ...p, role: "manager" })).map((p) => ({ ...p, name: cleanName(p.name) })).filter((p) => p.name && p.name.length <= 80);
  candidates.sort((a, b) => {
    const active = (p) => activeLabels.has(String(p.status ?? "").trim().toLowerCase()) || p.active === true || p.enabled === true;
    return Number(active(b)) - Number(active(a)) || Math.max(ms(b.updatedAt), ms(b.createdAt)) - Math.max(ms(a.updatedAt), ms(a.createdAt)) || String(a.id).localeCompare(String(b.id));
  });
  const seen = /* @__PURE__ */ new Set();
  return candidates.filter((p) => {
    const key = productNameKey(p.name);
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  }).sort((a, b) => a.name.localeCompare(b.name));
}

// shared-branding.js
var DEFAULT_BRAND = { name: "PharmaTrack", logo: "" };
var BK = "pt-brand";
function brandNow() {
  try {
    const j = JSON.parse(localStorage.getItem(BK) || "null");
    if (j && typeof j.name === "string" && j.name.trim()) return { name: j.name.trim(), logo: typeof j.logo === "string" && j.logo.startsWith("data:image/") ? j.logo : "" };
  } catch (e) {
  }
  return { ...DEFAULT_BRAND };
}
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
    raw.leaveTypes.forEach((t2) => {
      if (!t2 || typeof t2 !== "object") return;
      const nm = String(t2.name || "").trim().slice(0, 40);
      const days = Number(t2.days);
      const who = t2.who === "rep" || t2.who === "manager" ? t2.who : "all";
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
var BRAND_ICON = "./icon-mark-v8.png";
function brandMark(br, cls = "logo") {
  const src = br && br.logo ? br.logo : BRAND_ICON;
  const k = cls.includes("brand-img") ? cls : cls + " brand-img";
  return `<img src="${src}" alt="" class="${k}">`;
}

// shared-login-map.js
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
  let map = cache ? cache.map : {};
  try {
    const s = await (0, shared_fb_exports.getDoc)(brandingDoc());
    const d = s && s.exists() ? s.data() || {} : {};
    map = normMap(d.logins);
  } catch (e) {
  }
  if (!Object.keys(map).length) {
    try {
      const s2 = await (0, shared_fb_exports.getDoc)((0, shared_fb_exports.doc)(db, "settings", "branding"));
      const d2 = s2 && s2.exists() ? s2.data() || {} : {};
      map = normMap(d2.logins);
    } catch (e) {
    }
  }
  cache = { map, at: Date.now() };
  return map;
}
function mappedEmail(map, code) {
  const k = normCode(code);
  const v = map && typeof map[k] === "string" ? map[k] : "";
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
  const map = await readLoginMap();
  const out = [];
  const push = (e) => {
    const v = String(e || "").trim().toLowerCase();
    if (v && out.indexOf(v) < 0) out.push(v);
  };
  const vs = codeVariants(c);
  const record = String(c).match(/^([a-z]{1,3}-\d{1,6})-[a-z0-9]{4}$/);
  if (record) push(mappedEmail(map, record[1]));
  // 6.315: الإيميل الرسمي للكود من loginIndex — بعد أي Reset بيتعمل حساب جديد بإيميل مختلف
  try {
    for (const key of [c, c.toLowerCase(), c.toUpperCase()]) {
      const idx = await (0, shared_fb_exports.getDoc)((0, shared_fb_exports.doc)(db, "loginIndex", key)).catch(() => null);
      if (idx && idx.exists()) {
        const em = String((idx.data() || {}).email || "");
        if (em) {
          push(em);
          break;
        }
      }
    }
  } catch (e) {
  }
  for (const v of vs) push(mappedEmail(map, v));
  for (const v of vs) push(repEmail(v));
  if (opts.legacy !== false) for (let i = 2; i <= 6; i++) push(repEmail(c, String(i)));
  return out;
}

// shared-risk.js
var RISK_CHECK = 30;
var RISK_SUSPECT = 60;
var RISK_LABEL = { ok: "OK", check: "Needs review", suspect: "Suspected", unknown: "No location data" };
var num = (v) => typeof v === "number" && isFinite(v) ? v : null;
var r6 = (v) => num(v) == null ? null : Math.round(v * 1e6) / 1e6;
function geoOf(pos, saveAtMs) {
  if (!pos || num(pos.lat) == null || num(pos.lng) == null) return null;
  return {
    lat: r6(pos.lat),
    lon: r6(pos.lng),
    accuracy: num(pos.accuracy),
    altitude: num(pos.altitude),
    altitudeAccuracy: num(pos.altitudeAccuracy),
    heading: num(pos.heading),
    speed: num(pos.speed),
    ts: num(pos.ts),
    // وقت القراءة نفسه (ms) كما رجّعه المتصفح
    saveAt: num(saveAtMs),
    // وقت الحفظ على الجهاز
    attempts: num(pos.attempts) || 1,
    lowAccuracy: !!pos.lowAccuracy,
    source: pos.source || "web-geolocation"
  };
}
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
  const score = Math.min(100, flags2.reduce((s, f) => s + f.weight, 0));
  const level = score >= RISK_SUSPECT ? "suspect" : score >= RISK_CHECK ? "check" : "ok";
  return { score, level, flags: flags2, label: RISK_LABEL[level], v: 1 };
}
function riskForVisit(v, all = [], ref = null) {
  if (!v || !v.geo) return { score: 0, level: "unknown", flags: [], label: RISK_LABEL.unknown, v: 1 };
  const atMs = num(v.geo.saveAt) || (v.deviceTime ? Date.parse(v.deviceTime) || 0 : 0);
  const history2 = (all || []).filter((o) => o && o.id !== v.id && o.geo).map((o) => ({
    geo: o.geo,
    atMs: num(o.geo.saveAt) || (o.deviceTime ? Date.parse(o.deviceTime) || 0 : 0)
  }));
  const base = computeRisk({ ...v.geo, saveAt: atMs }, { ref, history: history2 });
  if (v.verifiedSource === false) {
    const flags2 = [{ code: "unverified_source", label: "Unverified source: logged from the browser, not the app", weight: 60 }].concat(base.flags || []);
    const score = Math.min(100, flags2.reduce((s, f) => s + f.weight, 0));
    const level = score >= RISK_SUSPECT ? "suspect" : "check";
    return { ...base, score, level, flags: flags2, label: RISK_LABEL[level] };
  }
  return base;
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
  const t2 = tp();
  return !!(t2 && typeof t2.postMessage === "function");
};
var handlers = /* @__PURE__ */ new Set();
var inflight = /* @__PURE__ */ new Map();
var sequence = 0;
var device = null;
var notifications = false;
var booted = false;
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
  const t2 = tp();
  if (!t2) return false;
  if (!t2.__ptBound) {
    try {
      t2.__ptBound = true;
      t2.onmessage = onMessage;
    } catch (e) {
    }
  }
  return true;
}
function call(type, extra = {}) {
  bind();
  return new Promise((resolve, reject) => {
    const id = "n" + ++sequence;
    const timer = setTimeout(() => {
      inflight.delete(id);
      const err = new Error(MSG[type] || "The phone did not finish notification setup.");
      err.unsupported = type === "saveFile" || type === "print" || type === "share";
      reject(err);
    }, TIMEOUTS[type] || 18e3);
    inflight.set(id, { resolve, reject, timer });
    try {
      post({ type, id, ...extra });
    } catch (e) {
      clearTimeout(timer);
      inflight.delete(id);
      reject(e);
    }
  });
}
function startNative(version) {
  if (!nativeReady() || booted) return;
  booted = true;
  bind();
  window.SernovaNative = Object.freeze({
    isMock: () => device?.mock ?? null,
    deviceInfo: () => device ? { ...device, apps: [...device.apps || []] } : null,
    subscribe(fn) {
      if (typeof fn !== "function") throw new TypeError("A callback is required");
      handlers.add(fn);
      fn(device ? { ...device, apps: [...device.apps || []] } : null);
      post({ type: "subscribe" });
      return () => handlers.delete(fn);
    },
    getLocation: () => call("locate")
  });
  post({ type: "ready", version });
}
var getNativePosition = () => call("locate");
var nativeSaveFile = (name, mime, base64) => call("saveFile", { name, mime, base64 });
var nativePrintHtml = (html) => call("print", { html });
var nativeShareFile = (name, mime, base64) => call("share", { name, mime, base64 });
var injectedCaps = () => {
  try {
    return window.__sernovaNativeCaps || null;
  } catch (e) {
    return null;
  }
};
var nativeCapsSync = () => injectedCaps();
var nativeCaps = () => call("caps");
var nativeBiometricReady = () => {
  const c = injectedCaps();
  if (c && c.biometric) return true;
  return !!(device && device.biometric);
};
var nativeBiometric = (reason = "Unlock") => call("biometric", { reason });
var nativePushPermission = () => notifications ? "granted" : "default";
var nativePushToken = (prompt = false) => call(prompt ? "push" : "pushExisting");

// rep-gps.js
var TOTAL_MS = 4e4;
var ERR = {
  denied: "Location permission was denied. Allow location for the browser in the phone settings, then tap Locate again..",
  deniedApp: "Location permission is off for the app. Open: phone settings \u2190 apps \u2190 Sernova \u2190 Permissions \u2190 Location \u2190 Allow, then tap Locate again..",
  disabled: "Location services (GPS) are off on this phone. Turn on Location in the phone settings, then tap Locate again..",
  unavailable: "Could not get your location. Make sure GPS is on, step outside, then tap Locate again..",
  timeout: "Locating took too long. Tap Locate again and try from an open area..",
  accuracy: `Could not get an acceptable location (worse than ${ACCEPT_ACCURACY_M} m) after ${GPS_ATTEMPTS} attempts. Move near a window or the street and tap Locate again..`,
  insecure: "Location works only when the app is opened from a secure link (HTTPS). Open it from the official link..",
  unsupported: "This browser does not support location.."
};
var sleep = (ms2) => new Promise((r) => setTimeout(r, ms2));
var num2 = (v) => typeof v === "number" && isFinite(v) ? v : null;
function nativeInfo() {
  try {
    const b = window.AndroidNative;
    if (!b || typeof b.info !== "function") return null;
    const s = b.info();
    return s ? JSON.parse(s) : null;
  } catch (e) {
    return null;
  }
}
function nativeMockFacts(pos) {
  if (hybridNative) {
    let n2 = pos?.nativeFacts;
    if (!n2 && window.SernovaNative && typeof window.SernovaNative.deviceInfo === "function") {
      try {
        n2 = window.SernovaNative.deviceInfo();
      } catch (e) {
        n2 = null;
      }
    }
    if (!n2 || typeof n2.mock !== "boolean") return null;
    const str = (v, n3 = 90) => typeof v === "string" ? v.slice(0, n3) : "";
    return {
      flag: n2.mock,
      provider: str(n2.provider),
      selectedProvider: str(n2.selected),
      apps: Array.isArray(n2.apps) ? n2.apps.filter((x) => typeof x === "string").slice(0, 12).map((x) => str(x)) : [],
      model: str(n2.model),
      manufacturer: str(n2.manufacturer),
      androidVersion: str(n2.androidVersion),
      sdk: Number.isInteger(n2.sdk) ? n2.sdk : null,
      appVer: str(n2.appVer)
    };
  }
  const n = nativeInfo();
  if (!n) return null;
  return {
    flag: !!n.mock,
    provider: n.provider || "",
    providers: n.providers || [],
    mockKey: !!n.mockKey,
    root: !!n.root,
    apps: n.apps || [],
    app: n.app || "",
    appVer: n.appVer || "",
    model: n.model || "",
    sdk: n.sdk || 0
  };
}
function nativeStatus() {
  const n = nativeInfo();
  if (!n) return null;
  return { perm: n.perm || "granted", locEnabled: n.locEnabled !== false };
}
function nativePos(n) {
  if (!n || typeof n.lat !== "number" || typeof n.lon !== "number") return null;
  if (!n.time || Date.now() - n.time > 18e4) return null;
  return {
    lat: n.lat,
    lng: n.lon,
    accuracy: num2(n.acc),
    altitude: num2(n.alt),
    altitudeAccuracy: null,
    heading: num2(n.bearing),
    speed: num2(n.speed),
    ts: n.time,
    attempts: 1,
    lowAccuracy: false,
    source: "android-native"
  };
}
async function waitNative(ms2) {
  const end = Date.now() + ms2;
  while (Date.now() < end) {
    const p = nativePos(nativeInfo());
    if (p && p.accuracy != null) return p;
    await sleep(400);
  }
  return null;
}
var accepted = (p) => p && num2(p.accuracy) != null && p.accuracy <= ACCEPT_ACCURACY_M;
var finish = (p) => ({ ...p, lowAccuracy: num2(p.accuracy) == null ? false : p.accuracy > MAX_ACCURACY_M });
var permErrText = () => {
  const st = nativeStatus();
  if (st && st.perm === "denied") return ERR.deniedApp;
  if (st && st.locEnabled === false) return ERR.disabled;
  return ERR.denied;
};
function once(ms2, high = true) {
  return new Promise((res, rej) => {
    let done = false;
    const bail = setTimeout(() => {
      if (done) return;
      done = true;
      rej({ code: 3, timeout: true });
    }, Math.max(1500, ms2) + 1200);
    const ok = (p) => {
      if (done) return;
      done = true;
      clearTimeout(bail);
      res({
        lat: p.coords.latitude,
        lng: p.coords.longitude,
        accuracy: p.coords.accuracy,
        altitude: p.coords.altitude,
        altitudeAccuracy: p.coords.altitudeAccuracy,
        heading: p.coords.heading,
        speed: p.coords.speed,
        ts: p.timestamp,
        source: "web-geolocation"
      });
    };
    const bad = (e) => {
      if (done) return;
      done = true;
      clearTimeout(bail);
      rej(e);
    };
    try {
      navigator.geolocation.getCurrentPosition(ok, bad, { enableHighAccuracy: high, timeout: Math.max(1e3, ms2), maximumAge: 0 });
    } catch (e) {
      bad({ code: 2 });
    }
  });
}
function watchBest(ms2, onProgress) {
  return new Promise((res) => {
    let best = null, done = false, id = null;
    const finishW = () => {
      if (done) return;
      done = true;
      if (id != null) {
        try {
          navigator.geolocation.clearWatch(id);
        } catch (e) {
        }
      }
      res(best);
    };
    const timer = setTimeout(finishW, Math.max(1e3, ms2));
    try {
      id = navigator.geolocation.watchPosition((p) => {
        const r = {
          lat: p.coords.latitude,
          lng: p.coords.longitude,
          accuracy: p.coords.accuracy,
          altitude: p.coords.altitude,
          altitudeAccuracy: p.coords.altitudeAccuracy,
          heading: p.coords.heading,
          speed: p.coords.speed,
          ts: p.timestamp,
          source: "web-geolocation"
        };
        if (!best || r.accuracy < best.accuracy) best = r;
        if (onProgress) onProgress(r);
        if (r.accuracy <= MAX_ACCURACY_M) {
          clearTimeout(timer);
          finishW();
        }
      }, () => {
      }, { enableHighAccuracy: true, maximumAge: 0, timeout: Math.max(1e3, ms2) });
    } catch (e) {
      clearTimeout(timer);
      finishW();
    }
  });
}
async function core(onAttempt) {
  const started3 = Date.now();
  const budget = () => TOTAL_MS - (Date.now() - started3);
  const attempt = (i, n, phase) => {
    try {
      onAttempt(i, n, phase);
    } catch (e) {
    }
  };
  const st = nativeStatus();
  if (st && st.perm === "denied") throw new Error(ERR.deniedApp);
  if (st && st.locEnabled === false) throw new Error(ERR.disabled);
  let np = nativePos(nativeInfo());
  if (accepted(np)) return finish(np);
  if (!window.isSecureContext && !st) throw new Error(ERR.insecure);
  const hasGeo = !!navigator.geolocation;
  if (!hasGeo && !st) throw new Error(ERR.unsupported);
  let best = null, lastErr = null;
  const keep = (p) => {
    if (p && num2(p.accuracy) != null && (!best || p.accuracy < best.accuracy)) best = p;
  };
  const gpsOnce = async (i, n, ms2) => {
    if (!hasGeo || budget() < ms2 + 1e3) return;
    attempt(i, n, "gps");
    try {
      const p = await once(Math.min(ms2, budget() - 1e3), true);
      keep(p);
      if (p.accuracy <= MAX_ACCURACY_M) throw { done: finish(p) };
    } catch (e) {
      if (e && e.done) throw e;
      lastErr = e;
      if (e && e.code === 1) throw new Error(permErrText());
    }
  };
  try {
    await gpsOnce(1, 3, 9e3);
    np = nativePos(nativeInfo());
    if (accepted(np)) return finish(np);
    if (hasGeo && budget() > 6e3) {
      attempt(2, 3, "net");
      try {
        const p = await once(Math.min(7e3, budget() - 1e3), false);
        keep(p);
        if (p.accuracy <= MAX_ACCURACY_M) return finish(p);
      } catch (e) {
        lastErr = e;
        if (e && e.code === 1) throw new Error(permErrText());
      }
    }
    np = nativePos(nativeInfo());
    if (accepted(np)) return finish(np);
    await gpsOnce(3, 3, 8e3);
    if (budget() > 3e3) {
      attempt(3, 3, "wait");
      const ms2 = Math.min(GPS_WATCH_MS, budget() - 1e3);
      const w = await Promise.race([
        hasGeo ? watchBest(ms2, (r) => keep(r)) : sleep(ms2),
        waitNative(ms2)
      ]);
      keep(w);
    }
  } catch (e) {
    if (e && e.done) return e.done;
    throw e;
  }
  if (accepted(best)) return finish(best);
  if (best && best.accuracy <= ACCEPT_ACCURACY_M) return finish(best);
  if (lastErr && lastErr.code === 1) throw new Error(permErrText());
  if (lastErr && lastErr.code === 3) throw new Error(ERR.timeout);
  throw new Error(ERR.unavailable);
}
async function getValidPosition(onAttempt = () => {
}) {
  if (hybridNative) {
    onAttempt(1, 1, "gps");
    const fix = await getNativePosition();
    if (!fix || typeof fix.device?.mock !== "boolean" || !accepted(fix) || !Number.isFinite(fix.lat) || !Number.isFinite(fix.lng)) throw new Error(ERR.unavailable);
    return finish({ ...fix, nativeFacts: fix.device, source: "android-native", attempts: 1, mockWarn: !!(fix.device.mock || fix.device.selected) });
  }
  let timer = null;
  const deadline = new Promise((_, rej) => {
    timer = setTimeout(() => rej(new Error(ERR.timeout)), TOTAL_MS + 3e3);
  });
  try {
    return await Promise.race([core(onAttempt), deadline]);
  } finally {
    clearTimeout(timer);
  }
}

// shared-work-requests.js
var REQUEST_COLLECTION = "employeeRequests";
var LEAVE_TYPES = ["Annual", "Emergency", "Sick", "Public", "Unpaid", "Instead of\u2026"];
var LEAVE_TYPE_CHOICES = ["Annual", "Emergency", "Sick", "Public", "Unpaid", "Instead of\u2026"];
var TIME_TYPES = ["AV action", "RTD", "Meeting", "Training", "Conference", "Travel", "Office work", "Health Day", "SAM", "Field work", "Other"];
var EXPENSE_TYPES = ["Meal", "Public Transport", "Fuel", "Parking", "Accommodation", "Phone / Internet", "Sample delivery", "Misc."];
var REQUEST_TYPES = ["AV action", "Conference Participation", "SAM", "Engagement", "ROI activity"];
var EVENT_TYPES = ["RTD", "Local SA", "International SA"];
var MAX_REQUEST_FILES = 3;
var MAX_REQUEST_FILE = 225 * 1024;
function leaveTypesOf(branding, role = "") {
  const allowed = LEAVE_TYPE_CHOICES;
  const all = branding && Array.isArray(branding.leaveTypes) ? branding.leaveTypes.filter((t2) => t2 && String(t2.name || "").trim()) : [];
  const list = all.filter((t2) => allowed.includes(String(t2.name).trim())).filter((t2) => !role || !t2.who || t2.who === "all" || t2.who === role);
  return list.length ? list.map((t2) => String(t2.name).trim()) : LEAVE_TYPES.slice();
}
function leaveTypeDays(branding, name) {
  const list = branding && Array.isArray(branding.leaveTypes) ? branding.leaveTypes : [];
  const hit = list.find((t2) => String(t2.name || "").trim() === String(name || "").trim());
  return hit ? Number(hit.days) || 0 : 0;
}
function leaveDays(rec) {
  const from = String(rec && rec.from || ""), to = String(rec && rec.to || from);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(from)) return 0;
  const a = /* @__PURE__ */ new Date(from + "T00:00:00"), b = /* @__PURE__ */ new Date((to || from) + "T00:00:00");
  if (isNaN(a.getTime()) || isNaN(b.getTime()) || b < a) return 0;
  if (from === to) return rec.startShift === "AM" && rec.endShift === "PM" ? 1 : 0.5;
  let days = Math.round((b - a) / 864e5) + 1;
  if (rec.startShift === "PM") days -= 0.5;
  if (rec.endShift === "AM") days -= 0.5;
  return Math.max(0, days);
}
function isSubstituteLeave(rec) {
  const t2 = String(rec && rec.type || "").trim().toLowerCase();
  if (rec && (rec.substitute === true || rec.isSubstitute === true)) return true;
  return t2.indexOf("instead of") === 0 || t2.indexOf("\u0628\u062F\u0644") === 0;
}
function isNonDeductLeave(rec) {
  // 6.406: مطابقة متسامحة (إنجليزي/عربي) — نفس القاعدة بتاعة الداشبورد
  const v = String(rec && (rec.leaveType || rec.type) || "");
  const t2 = v.replace(/[\u0623\u0625\u0622]/g, "\u0627").replace(/\u0629/g, "\u0647").replace(/\u0649/g, "\u064a").replace(/[\u0640\u200e\u200f\u00a0]/g, " ").replace(/\s+/g, " ").trim().toLowerCase();
  return t2.indexOf("public") === 0 || t2.indexOf("official holiday") === 0 || t2.indexOf("\u0639\u0637\u0644\u0647") === 0 || t2.indexOf("\u0627\u062c\u0627\u0632\u0647 \u0631\u0633\u0645\u064a\u0647") === 0 || t2.indexOf("instead of") === 0 || t2.indexOf("\u0628\u062f\u0644") === 0;
}
function leaveUsed(requests, year) {
  return (requests || []).filter((r) => r.kind === "leave" && String(r.status) === "approved" && String(r.from || "").slice(0, 4) === String(year) && !isSubstituteLeave(r) && !isNonDeductLeave(r)).reduce((s, r) => s + leaveDays(r), 0);
}
function leaveBalanceInfo(balance, requests, year) {
  const allowed = Number(balance) > 0 ? Number(balance) : 0;
  const used = leaveUsed(requests, year);
  return { allowed, used, remaining: allowed > 0 ? Math.max(0, Math.round((allowed - used) * 10) / 10) : null, set: allowed > 0 };
}
var PLACE_NAMES = /* @__PURE__ */ new Map();
async function placeName(lat, lng) {
  const a = Number(lat), b = Number(lng);
  if (!Number.isFinite(a) || !Number.isFinite(b)) return "";
  const k = a.toFixed(4) + "," + b.toFixed(4);
  if (PLACE_NAMES.has(k)) return PLACE_NAMES.get(k);
  let name = "";
  try {
    const r = await fetch(`https://nominatim.openstreetmap.org/reverse?format=jsonv2&zoom=16&lat=${a}&lon=${b}`, { headers: { Accept: "application/json" } });
    if (r.ok) {
      const j = await r.json();
      name = String(j.display_name || "").slice(0, 140);
    }
  } catch (e) {
    name = "";
  }
  PLACE_NAMES.set(k, name);
  return name;
}
var lbEsc = (v) => String(v == null ? "" : v).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
var lbNum = (n) => {
  const x = Math.round(Number(n) * 10) / 10;
  return Number.isFinite(x) ? Number.isInteger(x) ? String(x) : x.toFixed(1) : "0";
};
function leaveBalanceCard(branding, balance, requests, year, opts = {}) {
  const info = leaveBalanceInfo(balance, requests, year);
  const idAttr = opts.id ? ` id="${lbEsc(opts.id)}"` : "";
  const recorded = info.set;
  const rem = recorded ? info.remaining == null ? lbNum(Math.max(0, info.allowed - info.used)) : lbNum(info.remaining) : "\u2014";
  return `<div class="lb-cards"${idAttr}>
    <div class="lb-card lb-total"><span>Balance</span><b>${recorded ? lbNum(info.allowed) : "\u2014"}</b><small>days</small></div>
    <div class="lb-card lb-used"><span>Taken</span><b>${lbNum(info.used)}</b><small>days</small></div>
    <div class="lb-card lb-left"><span>Remaining</span><b>${rem}</b><small>days</small></div>
  </div>${recorded ? "" : `<div class="hint lb-note">Your leave balance is not recorded yet \u2014 ask the admin to set it.</div>`}`;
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
async function shrinkPhoto(file) {
  if (file.size > 25 * 1024 * 1024) throw new Error("Choose a photo smaller than 25 MB before compression.");
  const url = URL.createObjectURL(file);
  let image;
  try {
    image = await new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = () => reject(new Error("This image cannot be opened. Try a JPEG, PNG or WebP photo."));
      img.src = url;
    });
    const canvas = document.createElement("canvas"), ctx = canvas.getContext("2d", { alpha: false });
    let size = Math.min(1600, Math.max(image.naturalWidth, image.naturalHeight));
    while (size >= 300) {
      const factor = size / Math.max(image.naturalWidth, image.naturalHeight);
      canvas.width = Math.max(1, Math.round(image.naturalWidth * factor));
      canvas.height = Math.max(1, Math.round(image.naturalHeight * factor));
      ctx.fillStyle = "#fff";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
      for (const quality of [0.88, 0.76, 0.63, 0.52]) {
        const blob = await new Promise((resolve) => canvas.toBlob(resolve, "image/jpeg", quality));
        if (blob && blob.size <= MAX_REQUEST_FILE) return { file: blob, name: `${file.name.replace(/\.[^.]*$/, "").slice(0, 145)}.jpg` };
      }
      size = Math.floor(size * 0.82);
    }
    throw new Error("This photo is still too large after compression. Choose a smaller image.");
  } finally {
    URL.revokeObjectURL(url);
  }
}
async function readRequestFiles(input) {
  const files = Array.from(input.files);
  if (files.length > MAX_REQUEST_FILES) throw new Error("Choose up to 3 attachments.");
  const result = [];
  for (const original of files) {
    const pic = /^image\/(?:jpeg|png|webp|heic|heif|bmp)$/i.test(original.type) || /\.(?:jpe?g|png|webp|heic|heif|bmp)$/i.test(original.name);
    const { file, name } = pic ? await shrinkPhoto(original) : { file: original, name: original.name.slice(0, 150) };
    if (file.size > MAX_REQUEST_FILE) throw new Error("PDF and document files must be 225 KiB or smaller.");
    const type = /^[a-z0-9.+/-]+$/i.test(file.type || "") ? file.type : "application/octet-stream";
    if (!pic && type !== "application/pdf") throw new Error("Attachments must be a photo (JPG, PNG, WebP) or a PDF.");
    const data = await new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result));
      reader.onerror = () => reject(new Error("An attachment could not be read."));
      reader.readAsDataURL(file.slice(0, file.size, type));
    });
    result.push({ name, type, size: file.size, data });
  }
  return result;
}

// shared-build.js
var APP_BUILD = "6.476";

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
var nums = (s) => String(s || "").split(/[^0-9]+/).filter(Boolean).map((x) => parseInt(x, 10) || 0);
function isNewer(a, b) {
  const x = nums(a), y = nums(b), n = Math.max(x.length, y.length);
  if (!n) return false;
  for (let i = 0; i < n; i++) {
    const p = x[i] || 0, q = y[i] || 0;
    if (p !== q) return p > q;
  }
  return false;
}
async function warm() {
  try {
    await Promise.all(CORE.map((f) => fetch(f, { cache: "reload" }).catch(() => {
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
  const t2 = Date.now();
  if (!force && t2 - lastSw < SW_EVERY) return;
  lastSw = t2;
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
function begin(build) {
  busy = true;
  BUILD_SEEN = build;
  writeSS(DONE, build);
  const n = triesFor(build) + 1;
  writeSS(TRY, build + "|" + n);
  if (n > MAX_TRY) {
    writeSS(GIVEUP, build);
    busy = false;
    return;
  }
  setTimeout(() => silentUpdate(build), 300);
}
async function silentUpdate(build) {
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
  u.searchParams.set("v", build || APP_BUILD);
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
  let timer = null;
  const stop = () => {
    if (timer) {
      clearTimeout(timer);
      timer = null;
    }
  };
  document.addEventListener("pointerdown", (e) => {
    const el = e.target && e.target.closest ? e.target.closest(SEL) : null;
    if (!el) return;
    stop();
    timer = setTimeout(() => {
      timer = null;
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
    stop();
  }, true));
  document.addEventListener("blur", stop, true);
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
  const t2 = Date.now();
  if (!force && t2 - last < GAP) return false;
  last = t2;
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
      r = await fetch(VURL + "?t=" + t2, { cache: "no-store", signal: ac.signal });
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
      { k: "map", l: "Tracking map" },
      { k: "reports", l: "Reports center" },
      { k: "settings", l: "Settings" }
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
  const x = d || /* @__PURE__ */ new Date();
  return x.getFullYear() + "-" + String(x.getMonth() + 1).padStart(2, "0") + "-" + String(x.getDate()).padStart(2, "0");
}
var DK = /^\d{4}-\d{2}-\d{2}$/;
function rangeOf(perms, g, k) {
  const r = perms && perms.ranges && perms.ranges[g] && perms.ranges[g][k];
  if (!r || typeof r !== "object") return { from: "", to: "" };
  return { from: DK.test(r.from || "") ? r.from : "", to: DK.test(r.to || "") ? r.to : "" };
}
function rangeState(perms, g, k, today2) {
  const r = rangeOf(perms, g, k), t2 = today2 || todayKey();
  if (!r.from && !r.to) return "none";
  if (r.from && t2 < r.from) return "before";
  if (r.to && t2 > r.to) return "expired";
  return "active";
}
function can(perms, g, k, today2) {
  if (!perms || !perms[g] || typeof perms[g] !== "object") return true;
  if (perms[g][k] === false) return false;
  const st = rangeState(perms, g, k, today2);
  return st === "none" || st === "active";
}
function effSig(perms, today2) {
  const t2 = today2 || todayKey();
  const o = [];
  GROUPS.forEach((gr) => gr.items.forEach((it) => {
    if (!can(perms, gr.g, it.k, t2)) o.push(gr.g + "." + it.k);
  }));
  return o.join(",") + "|" + (areaList(perms) || []).join(",");
}
function areaList(perms) {
  const a = perms && perms.areas;
  return Array.isArray(a) && a.length ? a.map((x) => String(x)) : null;
}
function areaOk(perms, area) {
  const L = areaList(perms);
  if (!L) return true;
  return L.indexOf(String(area || "")) >= 0;
}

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
  const token = await mod.getToken(messaging, { vapidKey: PUSH_VAPID, serviceWorkerRegistration: reg });
  if (!token) throw new Error("Could not get the device token from Google");
  return token;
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

// shared-repdoc.js
var BLOCKED = /* @__PURE__ */ new Set(["inactive", "stopped", "suspended", "disabled", "blocked", "paused", "off", "deleted", "disabled "]);
var isBlocked = (d) => {
  if (!d) return false;
  if (d.active === false) return true;
  const st = String(d.status == null ? "" : d.status).trim().toLowerCase();
  return !!st && BLOCKED.has(st);
};
var MSG_DISABLED = "Your account is disabled. Contact the manager.";
var MSG_GONE = "This account no longer exists. Ask the manager.";
var MSG_UNLINKED = "Your rep record could not be found under its saved link. Ask the manager to open Employees and save this account again.";
var ex = (s) => !!(s && (typeof s.exists === "function" ? s.exists() : s.exists));
var dat = (s) => s && (typeof s.data === "function" ? s.data() : s.data) || {};
async function resolveRepDoc(u, io) {
  if (!u) return { pd: null, role: "", snap: null, error: "" };
  const prof = await io.profile(u.uid);
  const pd = ex(prof) ? dat(prof) : null;
  const role = pd && pd.role ? String(pd.role) : "";
  if (role && role.trim().toLowerCase() !== "rep") return { pd, role, snap: null, error: "" };
  const repId = pd && pd.repId || u.uid;
  let live = null, readOk = false;
  try {
    live = await io.usersServer(repId);
    readOk = true;
  } catch (e) {
    readOk = false;
  }
  if (!ex(live) && repId !== u.uid) {
    try {
      const alt = await io.usersServer(u.uid);
      if (ex(alt)) {
        live = alt;
        readOk = true;
      }
    } catch (e) {
    }
  }
  if (ex(live) && isBlocked(dat(live))) return { pd, role: "rep", snap: live, error: MSG_DISABLED };
  if (readOk && !ex(live)) {
    if (!pd) return { pd, role: "rep", snap: null, error: MSG_GONE };
    return { pd, role: "rep", snap: null, error: MSG_UNLINKED };
  }
  let r = ex(live) ? live : await io.usersCache(repId);
  if (!ex(r) && repId !== u.uid) r = await io.usersCache(u.uid);
  return { pd, role: "rep", snap: ex(r) ? r : null, error: "" };
}

// shared-device.js
var KEY = "st-device-id";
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
    let id = localStorage.getItem(KEY);
    if (!id) {
      id = "w" + Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);
      localStorage.setItem(KEY, id);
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

// shared-password.js
var PASSWORD_MIN = 6;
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
  const token = await u.getIdToken().catch(() => "");
  if (!token) throw new Error("Sign in again to change the password");
  await restAuth("update", { idToken: token, password: String(newPw == null ? "" : newPw), returnSecureToken: true });
  try {
    await u.getIdToken(true);
  } catch (e) {
  }
  return true;
}
async function passwordWorks(email, pw) {
  const em = String(email || "").trim();
  if (!em || !pw) return "unknown";
  try {
    await restAuth("signInWithPassword", { email: em, password: String(pw), returnSecureToken: false });
    return "ok";
  } catch (e) {
    const c = String(e.code || "");
    if (/email-not-found/.test(c)) return "gone";
    if (/invalid-login-credentials|invalid-password|wrong-password|invalid-email/.test(c)) return "changed";
    return "unknown";
  }
}

// rep-data.js
var state = { uid: null, repId: null, push: { ok: false, rid: "", at: 0 }, perms: null, branding: { name: "Sernova", logo: "" }, rep: null, doctors: /* @__PURE__ */ new Map(), plans: /* @__PURE__ */ new Map(), visits: [], products: [], notifs: [], requests: [], managers: [], managerDirectoryReady: false, productsReady: false, listeners: [], ready: { d: false, p: false, v: false }, sources: {}, refreshing: false, lastSynced: null, requestsError: null, setupProblem: "" };
var subs = /* @__PURE__ */ new Set();
function subscribe(fn) {
  subs.add(fn);
  return () => subs.delete(fn);
}
var repDocOf = async (u) => {
  if (!u) return null;
  const r = await resolveRepDoc(u, {
    profile: (uid) => (0, shared_fb_exports.getDoc)((0, shared_fb_exports.doc)(db, "profiles", uid)).catch(() => null),
    usersServer: (id) => (0, shared_fb_exports.getDocFromServer)((0, shared_fb_exports.doc)(db, "users", id)),
    usersCache: (id) => (0, shared_fb_exports.getDoc)((0, shared_fb_exports.doc)(db, "users", id)).catch(() => null)
  });
  if (r.error) throw new Error(r.error);
  if (r.role && String(r.role).trim().toLowerCase() !== "rep") return { pd: r.pd, role: r.role, snap: null };
  state.setupProblem = !r.pd ? "Your account has no role record, so the server refuses everything you save. Ask the manager to save your record again in Employees." : r.pd.role && String(r.pd.role).trim().toLowerCase() !== "rep" ? `Your account is set up as "${r.pd.role}", not a rep. Ask the manager to fix it.` : "";
  return { pd: r.pd, role: r.role || "rep", snap: r.snap };
};
function notify() {
  subs.forEach((f) => f());
  try {
    offlineHint();
  } catch (e) {
  }
}
function hasCachedData() {
  try {
    return (state.visits && state.visits.length > 0) || (state.plans && state.plans.size > 0) || (state.doctors && state.doctors.size > 0);
  } catch (e) {
    return true;
  }
}
function offlineHint() {
  try {
    if (!state.uid && !state.repId) {
      var e0 = document.getElementById("offline-hint");
      if (e0 && e0.parentNode) e0.parentNode.removeChild(e0);
      return;
    }
  } catch (e1) {
  }
  var off = false;
  try {
    off = navigator.onLine === false;
  } catch (e) {
    off = false;
  }
  var el = document.getElementById("offline-hint");
  if (!off || hasCachedData()) {
    if (el && el.parentNode) el.parentNode.removeChild(el);
    return;
  }
  if (el) return;
  el = document.createElement("div");
  el.id = "offline-hint";
  el.style.cssText = "position:fixed;left:8px;right:8px;bottom:12px;z-index:2147482000;background:#1f4e79;color:#fff;font:600 13px/1.5 Arial,sans-serif;padding:10px 14px;border-radius:10px;box-shadow:0 6px 18px rgba(0,0,0,.25);text-align:center";
  el.textContent = "Connect to the internet once so your data can download";
  try {
    document.body.appendChild(el);
  } catch (e) {
  }
}
var bump = () => notify();
var can2 = (g, k) => can(state.perms, g, k);
var areaAllowed = (a) => areaOk(state.perms, a);
var LKEY = (c) => "pt-lock-" + c;
var lockState = (c) => {
  try {
    return JSON.parse(localStorage.getItem(LKEY(c)) || '{"n":0,"until":0}');
  } catch (e) {
    return { n: 0, until: 0 };
  }
};
function lockCheck(c) {
  /* 6.348: no attempt counter and no wait message on the rep login.
     A manager reset must let the rep sign in at once, so the local lock never blocks a try. */
  try {
    localStorage.removeItem(LKEY(c));
  } catch (e) {
  }
}
function lockFail(c) {
  const s = lockState(c);
  s.n = (s.n || 0) + 1;
  if (s.n >= 5) s.until = Date.now() + (s.n < 10 ? 3e4 : s.n < 15 ? 12e4 : 3e5);
  try {
    localStorage.setItem(LKEY(c), JSON.stringify(s));
  } catch (e) {
  }
}
var lockReset = (c) => {
  try {
    localStorage.removeItem(LKEY(c));
  } catch (e) {
  }
};
var DEFAULT_PIN = "123456";
var recNow = null;
var signingIn = false;
function enterManagerApp(u, pd) {
  stopListeners();
  state.uid = u.uid;
  state.repId = u.uid;
  state.me = { ...state.me || {}, role: String(pd && pd.role || "").trim().toLowerCase(), name: String(pd && pd.name || pd && pd.code || (String(pd && pd.role || "").trim().toLowerCase() === "manager" ? "Admin" : "Manager")) };
  state.rep = { id: u.uid, name: state.me.name, code: String(pd && pd.code || ""), role: state.me.role };
  state.mode = "manager";
  pendingNotice = "";
}
function enterApp(uid, repId, d) {
  try {
    stopListeners();
  } catch (e) {
  }
  pendingNotice = "";
  state.uid = uid;
  state.repId = repId;
  state.mode = "rep";
  state.rep = { id: repId, ...d || {}, code: String(d && d.code || "").toUpperCase(), rawCode: String(d && d.code || "") };
  startListeners();
}
async function login(code, pin) {
  signingIn = true;
  try {
    return await performLogin(code, pin);
  } finally {
    signingIn = false;
  }
}
async function performLogin(code, pin) {
  await guardAction();
  const c = normCode(code);
  if (!c) throw new Error("Enter the rep code");
  lockCheck(c);
  const badCred = (e) => /invalid-credential|user-not-found|wrong-password/.test(String(e && e.code || ""));
  const finish2 = () => {
    lockReset(c);
    let okLocal = false;
    try {
      okLocal = localStorage.getItem("pt-pw-ok-" + String(state.uid || "")) === "1";
    } catch (e) {
    }
    try {
      const uf = auth.currentUser;
      fpSave(c, pin, (uf && uf.uid) || state.uid, recNow && (recNow.pinResetAt || recNow.pwSetAt));
    } catch (e) {
    }
  };
  const linked = async () => {
    const u = auth.currentUser;
    if (!u) return false;
    const { role, snap } = await repDocOf(u);
    if (role && role !== "rep") {
      await (0, shared_fb_exports.signOut)(auth);
      return false;
    }
    if (!snap) return false;
    const d = snap.data() || {};
    recNow = d;
    if (isBlocked(d)) {
      await (0, shared_fb_exports.signOut)(auth);
      throw new Error("Your account was stopped by the manager. Contact the manager.");
    }
    const rc = normCode(d.code);
    return rc === c || rc === normCode(recordCodeOf(c)) || (d.loginCode ? normCode(d.loginCode) === c : false);
  };
  let linkedFail = false;
  const enterFromCurrent = async () => {
    const u = auth.currentUser;
    if (!u) return false;
    const { snap } = await repDocOf(u);
    if (!snap) return false;
    enterApp(u.uid, snap.id, snap.data() || {});
    return true;
  };
  const attempt = async (em) => {
    try {
      await (0, shared_fb_exports.signInWithEmailAndPassword)(auth, em, pin);
    } catch (e) {
      if (badCred(e)) return "bad";
      throw e;
    }
    const u0 = auth.currentUser;
    if (u0) {
      let gone = false;
      try {
        const s0 = await (0, shared_fb_exports.getDocFromServer)((0, shared_fb_exports.doc)(db, "users", u0.uid));
        gone = !!s0 && !s0.exists();
        if (gone) {
          const prof0 = await (0, shared_fb_exports.getDoc)((0, shared_fb_exports.doc)(db, "profiles", u0.uid)).catch(() => null);
          const pd0 = prof0 && prof0.exists() ? prof0.data() : null;
          const rid0 = pd0 && pd0.repId || "";
          if (rid0 && rid0 !== u0.uid) {
            const r0 = await (0, shared_fb_exports.getDocFromServer)((0, shared_fb_exports.doc)(db, "users", rid0)).catch(() => null);
            if (r0 && r0.exists()) gone = false;
          }
        }
      } catch (e) {
        gone = false;
      }
      const internal = String(u0.email || "").trim().toLowerCase().slice(-18) === "@pharmatrack.local";
      if (gone && internal) {
        const prof = await (0, shared_fb_exports.getDoc)((0, shared_fb_exports.doc)(db, "profiles", u0.uid)).catch(() => null);
        const pd = prof && prof.exists() ? prof.data() : null;
        const role0 = String((pd && pd.role) || "").trim().toLowerCase();
        /* 6.352: a manager/supervisor signs in on the rep app with his code too - never delete that account */
        const isManagerRole = role0 === "supervisor" || role0 === "manager" || role0 === "general manager" || role0 === "admin";
        if (!pd || (role0 !== "rep" && !isManagerRole)) {
          try {
            await (0, shared_fb_exports.deleteUser)(u0);
          } catch (e) {
          }
          try {
            await wqDel2((0, shared_fb_exports.doc)(db, "accounts", u0.uid));
          } catch (e) {
          }
          try {
            await (0, shared_fb_exports.signOut)(auth);
          } catch (e) {
          }
          throw new Error("This account does not exist.");
        }
      }
    }
    {
      const u1 = auth.currentUser;
      if (u1) {
        const { pd, role } = await repDocOf(u1);
        if (role && String(role).trim().toLowerCase() !== "rep") {
          enterManagerApp(u1, pd);
          finish2();
          return "ok";
        }
      }
    }
    if (await linked()) {
      finish2();
      await enterFromCurrent();
      return "ok";
    }
    try {
      const u = auth.currentUser;
      let idx = await (0, shared_fb_exports.getDoc)((0, shared_fb_exports.doc)(db, "loginIndex", c)).catch(() => null);
      if (!idx || !idx.exists()) idx = await (0, shared_fb_exports.getDoc)((0, shared_fb_exports.doc)(db, "loginIndex", c.toLowerCase())).catch(() => null);
      if (!idx || !idx.exists()) idx = await (0, shared_fb_exports.getDoc)((0, shared_fb_exports.doc)(db, "loginIndex", c.toUpperCase())).catch(() => null);
      const rid = idx && idx.exists() && idx.data() ? idx.data().repId : "";
      if (u && rid) {
        await wqSet((0, shared_fb_exports.doc)(db, "profiles", u.uid), { role: "rep", repId: rid, code: c });
        if (await linked()) {
          finish2();
          await enterFromCurrent();
          return "ok";
        }
      }
    } catch (e) {
    }
    await (0, shared_fb_exports.signOut)(auth);
    linkedFail = true;
    return "nolink";
  };
  const emails = await emailsForCode(c).catch(() => [repEmail(c)]);
  let netDown = !navigator.onLine;
  for (const em of emails) {
    try {
      if (await attempt(em) === "ok") return;
    } catch (e) {
      const m = String(e && (e.code || e.message) || "");
      if (/network|unavailable|offline|timeout|failed to get document/i.test(m)) {
        netDown = true;
        break;
      }
      throw e;
    }
  }
  if (netDown) {
    await offlineSignIn(c, pin);
    return "ok";
  }
  // 6.316: الكود موجود في السجلات لكن مالوش حساب دخول شغّال → نعمل حساب بالباسورد الافتراضي
  try {
    let rec = null;
    const us = await (0, shared_fb_exports.getDocsFromServer)((0, shared_fb_exports.query)((0, shared_fb_exports.collection)(db, "users"), (0, shared_fb_exports.where)("code", "==", c))).catch(() => null);
    if (us && us.docs && us.docs.length) rec = { role: "rep", repId: us.docs[0].id };
    if (!rec) {
      const pr = await (0, shared_fb_exports.getDocsFromServer)((0, shared_fb_exports.query)((0, shared_fb_exports.collection)(db, "profiles"), (0, shared_fb_exports.where)("code", "==", c))).catch(() => null);
      if (pr && pr.docs && pr.docs.length) rec = { role: String((pr.docs[0].data() || {}).role || "supervisor").trim().toLowerCase(), repId: "" };
    }
    if (rec) {
      const em = repEmail(c);
      const made = await restAuth2("signUp", { email: em, password: DEFAULT_PIN });
      if (made && made.localId) {
        const uid2 = String(made.localId);
        await (0, shared_fb_exports.setDoc)((0, shared_fb_exports.doc)(db, "profiles", uid2), { role: rec.role === "supervisor" ? "supervisor" : "rep", repId: rec.repId || uid2, code: c }, { merge: true }).catch(() => {
        });
        await (0, shared_fb_exports.setDoc)((0, shared_fb_exports.doc)(db, "loginIndex", c), { email: em, uid: uid2, repId: rec.repId || uid2 }, { merge: true }).catch(() => {
        });
        if (rec.repId) await (0, shared_fb_exports.setDoc)((0, shared_fb_exports.doc)(db, "users", rec.repId), { authUid: uid2, loginEmail: em, pwDefault: true }, { merge: true }).catch(() => {
        });
        if (await attempt(em) === "ok") return;
      }
    }
  } catch (e) {
  }
  const known = !!mappedEmail(await readLoginMap().catch(() => ({})), c);
  if (known || !looksLikeRecordCode(c) && !looksLikeLoginCode(c)) {
    lockFail(c);
    throw new Error("Rep code or password is incorrect");
  }
  lockFail(c);
  throw new Error("This code is not registered yet. Ask the manager to add it from Employees.");
}
var hasSession = () => {
  try {
    return !!auth.currentUser;
  } catch (e) {
    return false;
  }
};
function logout() {
  stopListeners();
  state.uid = null;
  state.repId = null;
  state.rep = null;
  return (0, shared_fb_exports.signOut)(auth);
}
function authErrorText(e) {
  const c = e.code || "";
  if (c.includes("invalid-credential") || c.includes("wrong-password") || c.includes("user-not-found")) return "Rep code or password is incorrect";
  if (c.includes("too-many-requests")) return "Please wait a moment and try again.";
  if (c.includes("network")) return "No internet connection. The first sign-in needs internet.";
  if (c.includes("permission-denied")) {
    const st = String(state.rep && state.rep.status || "").trim().toLowerCase();
    if (st !== "active") return "Your account is not marked active on the server, so the server refuses this save. Ask the manager to press Activate on your account in Employees.";
    return "You do not have permission. Contact the manager.";
  }
  return e.message || "Something went wrong";
}
async function changePassword(newPw, oldPw = "") {
  const p = String(newPw == null ? "" : newPw);
  const rec = state.rep || {};
  const problem = passwordProblem(p, { loginCode: rec.loginCode || rec.code || "" });
  if (problem) throw new Error(problem);
  if (oldPw) {
    const st = await passwordWorks(auth.currentUser?.email || "", oldPw);
    if (st === "changed" || st === "gone") throw new Error("The current password is incorrect");
  }
  await changeOwnPassword(p);
  const mark = await markPasswordChanged(p);
  if (!mark.ok) {
    try {
      localStorage.setItem("pt-pw-ok-" + String(state.uid || ""), "1");
    } catch (e) {
    }
    try {
      localStorage.setItem(PW_PENDING_KEY, JSON.stringify({ at: Date.now(), code: mark.reason || mark.error && (mark.error.code || mark.error.message) || "unknown" }));
    } catch (e) {
    }
    try {
      console.warn("[pw] record flag not saved yet:", mark.reason || mark.error && (mark.error.code || mark.error.message) || "unknown");
    } catch (e) {
    }
    retryPendingPwMark().catch(() => {
    });
  }
  return true;
}
async function resolveRepDocId() {
  if (state.repId) return String(state.repId);
  if (state.rep && state.rep.id) return String(state.rep.id);
  const u = auth.currentUser;
  if (!u) return "";
  try {
    const p = await (0, shared_fb_exports.getDoc)((0, shared_fb_exports.doc)(db, "profiles", u.uid));
    if (p && p.exists()) {
      const rid = String((p.data() || {}).repId || "");
      if (rid) return rid;
    }
  } catch (e) {
  }
  return String(u.uid || "");
}
async function markPasswordChanged(newPw = "") {
  const pw = String(newPw == null ? "" : newPw);
  if (state.rep) state.rep = { ...state.rep, pwDefault: false };
  const id = await resolveRepDocId();
  if (!id) return { ok: false, error: null, reason: "no-record-id" };
  const patch = { pwDefault: false, pwChangedAt: (0, shared_fb_exports.serverTimestamp)(), pwChangedBy: "owner" };
  let lastErr = null;
  for (let i = 0; i < 2; i++) {
    try {
      await wqUpd((0, shared_fb_exports.doc)(db, "users", id), patch);
      return { ok: true, error: null };
    } catch (e) {
      lastErr = e;
      await new Promise((r) => setTimeout(r, 600));
    }
  }
  const u = auth.currentUser;
  if (u && u.uid && String(u.uid) !== id) {
    try {
      await wqUpd((0, shared_fb_exports.doc)(db, "users", u.uid), patch);
      return { ok: true, error: null };
    } catch (e) {
      lastErr = lastErr || e;
    }
  }
  return { ok: false, error: lastErr };
}
var PW_PENDING_KEY = "pt-pw-pending";
async function retryPendingPwMark() {
  let pend = null;
  try {
    pend = JSON.parse(localStorage.getItem(PW_PENDING_KEY) || "null");
  } catch (e) {
  }
  if (!pend) return false;
  const m = await markPasswordChanged("");
  if (m.ok) {
    try {
      localStorage.removeItem(PW_PENDING_KEY);
    } catch (e) {
    }
    return true;
  }
  return false;
}
var codeChanged = (stored, shown) => {
  const a = normCode(stored), b = normCode(shown);
  return !!(a && b && a !== b);
};
var pendingNotice = "";
var kickMsg = "";
try {
  const k0 = localStorage.getItem("pt-kick");
  if (k0) {
    kickMsg = k0;
    pendingNotice = k0;
    localStorage.removeItem("pt-kick");
  }
} catch (e) {
}
var peekNotice = () => pendingNotice;
var clearKick = () => {
  kickMsg = "";
  pendingNotice = "";
};
function watchAuth(onUser, onNone, onError) {
  return (0, shared_fb_exports.onAuthStateChanged)(auth, async (u) => {
    if (signingIn) return;
    if (!u) {
      stopListeners();
      state.uid = null;
      state.repId = null;
      state.rep = null;
      return onNone();
    }
    try {
      const { pd, role, snap } = await repDocOf(u);
      if (role && String(role).trim().toLowerCase() !== "rep") {
        enterManagerApp(u, pd);
        onUser(state.rep);
        return;
      }
      if (signingIn || auth.currentUser?.uid !== u.uid) return;
      if (!snap) throw new Error("Your account was not found. Contact the manager.");
      const rd = snap.data() || {};
      if (isBlocked(rd)) {
        await (0, shared_fb_exports.signOut)(auth);
        throw new Error("Your account was stopped by the manager. Contact the manager.");
      }
      if (!pd) console.warn("rep profile missing for", u.uid, "- the manager must recreate this account");
      pendingNotice = "";
      state.uid = u.uid;
      state.repId = snap.id;
      state.rep = { id: snap.id, ...rd, code: String(rd.code || "").toUpperCase(), rawCode: String(rd.code || "") };
      if (!state.setupProblem && String(rd.status || "").trim().toLowerCase() !== "active") {
        state.setupProblem = 'Your account is not marked active on the server (status: "' + String(rd.status == null ? "" : rd.status) + '"), so the server refuses every save. Ask the manager to open Employees and press Activate on your account.';
      }
      startListeners();
      onUser(state.rep);
    } catch (e) {
      stopListeners();
      onError(e);
    }
  });
}
var onKicked = () => {
};
var kicked = false;
async function verifyAccess() {
  const rid = state.repId;
  if (!rid || kicked) return true;
  try {
    const r = await (0, shared_fb_exports.getDocFromServer)((0, shared_fb_exports.doc)(db, "users", rid));
    if (!r.exists()) {
      state.kick && state.kick("Your account was deleted by the manager and you were signed out.");
      return false;
    }
    const dd = r.data() || {};
    if (isBlocked(dd)) {
      state.kick && state.kick("Your account was stopped by the manager and you were signed out. Contact the manager.");
      return false;
    }
    const cd = S(dd.code);
    if (cd && state.rep && state.rep.code && codeChanged(cd, state.rep.code)) {
      state.kick && state.kick("The manager changed your login code. Sign in with the new code.");
      return false;
    }
    return true;
  } catch (e) {
    return true;
  }
}
var accessTimer = null;
function watchAccess() {
  clearInterval(accessTimer);
  accessTimer = setInterval(() => {
    if (!document.hidden) verifyAccess();
  }, 60 * 1e3);
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden) verifyAccess();
  });
  window.addEventListener("online", () => verifyAccess());
}
function setKickHandler(f) {
  onKicked = f;
}
async function checkAccount() {
  const uid = state.uid;
  let rid = state.repId || uid;
  if (!rid) return { ok: false, message: "Sign in with your code and password." };
  if (!state.repId && uid) {
    const p = await (0, shared_fb_exports.getDoc)((0, shared_fb_exports.doc)(db, "profiles", uid)).catch(() => null);
    const pd = p && p.exists() ? p.data() : null;
    if (pd && pd.repId) rid = pd.repId;
  }
  try {
    let r = null;
    try {
      r = await (0, shared_fb_exports.getDoc)((0, shared_fb_exports.doc)(db, "users", rid));
    } catch (e) {
      r = null;
    }
    if (!r || !r.exists()) {
      try {
        const cached2 = await (0, shared_fb_exports.getDoc)((0, shared_fb_exports.doc)(db, "users", uid || rid));
        if (cached2 && cached2.exists()) r = cached2;
      } catch (e) {
      }
    }
    if ((!r || !r.exists()) && !wqOffline()) {
      r = await (0, shared_fb_exports.getDocFromServer)((0, shared_fb_exports.doc)(db, "users", rid));
      if (!r.exists() && uid && rid !== uid) {
        const alt = await (0, shared_fb_exports.getDocFromServer)((0, shared_fb_exports.doc)(db, "users", uid)).catch(() => null);
        if (alt && alt.exists()) r = alt;
      }
    }
    if (!r || !r.exists()) {
      if (wqOffline()) return { ok: true, offline: true };
      try {
        await (0, shared_fb_exports.signOut)(auth);
      } catch (e) {
      }
      return { ok: false, message: MSG_GONE };
    }
    if (!r.exists()) {
      try {
        await (0, shared_fb_exports.signOut)(auth);
      } catch (e) {
      }
      return { ok: false, message: MSG_GONE };
    }
    const dd = r.data() || {};
    if (isBlocked(dd)) {
      try {
        await (0, shared_fb_exports.signOut)(auth);
      } catch (e) {
      }
      return { ok: false, message: "Your account is disabled. Contact the manager." };
    }
    return { ok: true };
  } catch (e) {
    if ((e.code || "").includes("permission-denied")) {
      return { ok: true, unverified: true };
    }
    return { ok: true, offline: true };
  }
}
function startListeners() {
  stopListeners();
  const rid = state.repId, opt = { includeMetadataChanges: true };
  const pp = { a: null, b: null };
  const applyPerms = () => {
    state.perms = pp.a || pp.b || null;
    try {
      window.dispatchEvent(new CustomEvent("pt-perms"));
    } catch (e) {
    }
    notify();
  };
  const permWatch = (id, slot) => state.listeners.push((0, shared_fb_exports.onSnapshot)((0, shared_fb_exports.doc)(db, "perms", id), (s) => {
    pp[slot] = s.exists() ? s.data() : null;
    applyPerms();
  }, (e) => {
    console.warn("perms", id, e && e.code);
    pp[slot] = null;
    applyPerms();
  }));
  permWatch(rid, "a");
  if (state.uid !== rid) permWatch(state.uid, "b");
  kicked = false;
  const kick = (reason) => {
    if (kicked) return;
    kicked = true;
    kickMsg = reason || "Your account was disabled. Contact the manager.";
    pendingNotice = kickMsg;
    try {
      localStorage.setItem("pt-kick", kickMsg);
    } catch (e) {
    }
    stopListeners();
    (0, shared_fb_exports.signOut)(auth).catch(() => {
    });
    onKicked(kickMsg);
  };
  state.kick = kick;
  state.listeners.push((0, shared_fb_exports.onSnapshot)((0, shared_fb_exports.doc)(db, "settings", "leavePolicy"), (s) => {
    state.leavePolicy = s.exists() ? s.data() || {} : null;
    notify();
  }, () => {
  }));
  state.listeners.push((0, shared_fb_exports.onSnapshot)((0, shared_fb_exports.doc)(db, "users", rid), (s) => {
    if (s.metadata && s.metadata.fromCache) return;
    if (!s.exists()) return kick("Your account was deleted by the manager and you were signed out.");
    const dd = s.data() || {};
    if (isBlocked(dd)) return kick("Your account was stopped by the manager and you were signed out. Contact the manager.");
    const cd = S(dd.code);
    if (cd && state.rep && state.rep.code && codeChanged(cd, state.rep.code)) return kick("The manager changed your login code. Sign in with the new code.");
  }, (e) => {
    if ((e.code || "").includes("permission-denied")) kick("Your account was disabled by the manager and you were signed out. Contact the manager.");
  }));
  verifyAccess();
  watchAccess();
  const session = ++dataSession;
  REP_PAGE.v.extra = []; REP_PAGE.v.cursor = null; REP_PAGE.v.more = false;
  REP_PAGE.q.extra = []; REP_PAGE.q.cursor = null; REP_PAGE.q.more = false;
  REP_PAGE.n.extra = []; REP_PAGE.n.cursor = null; REP_PAGE.n.more = false;
  for (const key of Object.keys(DATA_COLLECTIONS)) {
    state.listeners.push((0, shared_fb_exports.onSnapshot)(
      repQuery(key, rid),
      opt,
      (snap) => {
        if (session === dataSession) acceptData(key, snap);
      },
      (error) => {
        if (session !== dataSession) return;
        if (REP_LIMITS[key] && !REP_FALLBACK[key] && String(error && error.code || "").includes("failed-precondition")) {
          REP_FALLBACK[key] = true;
          console.warn("[sernova] the index for " + DATA_COLLECTIONS[key] + " is not published yet - reading without the date cap until it is. Open this link to create it: " + String(error && error.message || ""));
          state.listeners.push((0, shared_fb_exports.onSnapshot)(repQuery(key, rid), opt, (s2) => {
            if (session === dataSession) acceptData(key, s2);
          }, (e2) => {
            if (session === dataSession) reportDataError(key, e2);
          }));
          return;
        }
        reportDataError(key, error);
      }
    ));
  }
  state.listeners.push((0, shared_fb_exports.onSnapshot)((0, shared_fb_exports.query)((0, shared_fb_exports.collection)(db, "products")), { includeMetadataChanges: true }, (s) => {
    state.productsReady = !s.metadata.fromCache;
    state.products = state.productsReady ? currentProducts(s.docs.map((d) => ({ ...d.data(), id: d.id }))).map((p) => p.name) : [];
    notify();
  }, () => {
    state.products = [];
    state.productsReady = false;
    notify();
  }));
  state.listeners.push(watchBranding((b) => {
    state.branding = b;
    notify();
  }));
  const reqSub = (capped) => state.listeners.push((0, shared_fb_exports.onSnapshot)((0, shared_fb_exports.query)((0, shared_fb_exports.collection)(db, REQUEST_COLLECTION), (0, shared_fb_exports.where)("repId", "==", rid), ...capped ? [(0, shared_fb_exports.orderBy)("createdAt", "desc"), (0, shared_fb_exports.limit)(50)] : []), (s) => {
    REP_PAGE.q.cursor = s.docs.length ? s.docs[s.docs.length - 1] : REP_PAGE.q.cursor;
    REP_PAGE.q.more = s.docs.length >= REP_PAGE.q.n;
    state.requests = mergeReqs(s.docs.map((d) => ({ id: d.id, ...d.data() })).sort((a, b) => (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0)), REP_PAGE.q.extra);
    state.requestsError = null;
    notify();
  }, (e) => {
    if (capped && String(e && e.code || "").includes("failed-precondition")) {
      REP_CAPPED.requests = false;
      reqSub(false);
      return;
    }
    state.requests = [];
    state.requestsError = e;
    console.error("requests", e);
    notify();
  }));
  reqSub(REP_CAPPED.requests);
  const notifSub = (capped) => state.listeners.push((0, shared_fb_exports.onSnapshot)((0, shared_fb_exports.query)((0, shared_fb_exports.collection)(db, "notifs"), (0, shared_fb_exports.where)("repId", "==", rid), ...capped ? [(0, shared_fb_exports.orderBy)("serverTime", "desc"), (0, shared_fb_exports.limit)(50)] : []), (s) => {
    const prev = new Set((state.notifs || []).map((n) => n.id));
    REP_PAGE.n.cursor = s.docs.length ? s.docs[s.docs.length - 1] : REP_PAGE.n.cursor;
    REP_PAGE.n.more = s.docs.length >= REP_PAGE.n.n;
    state.notifs = mergeNotifs(s.docs.map((d) => ({ id: d.id, ...d.data(), text: S(d.data().text), kind: S(d.data().kind) })).sort((a, b) => (b.serverTime?.seconds || 0) - (a.serverTime?.seconds || 0)).slice(0, 50), REP_PAGE.n.extra).slice(0, 200);
    try {
      if (window.AndroidNative && window.AndroidNative.showNotification) {
        state.notifs.filter((n) => !prev.has(n.id) && !n.read).slice(0, 3).forEach((n) => {
          window.AndroidNative.showNotification(n.kind === "plan" ? "Plan update" : "Message from the manager", String(n.text || ""));
        });
      }
    } catch (e) {
    }
    notify();
  }, (e) => {
    if (capped && String(e && e.code || "").includes("failed-precondition")) {
      REP_CAPPED.notifs = false;
      notifSub(false);
      return;
    }
    console.error("notifs", e);
  }));
  notifSub(REP_CAPPED.notifs);
  state.listeners.push((0, shared_fb_exports.onSnapshot)((0, shared_fb_exports.collection)(db, MANAGER_DIRECTORY), { includeMetadataChanges: true }, (s) => {
    const directory = readManagerDirectory(s);
    state.managers = directory || [];
    state.managerDirectoryReady = directory !== null;
    notify();
  }, () => {
    state.managers = [];
    state.managerDirectoryReady = false;
    notify();
  }));
}
async function markNotifsRead() {
  const un = state.notifs.filter((n) => !n.read);
  if (!un.length) return;
  const b = wqBatch(db);
  un.forEach((n) => b.update((0, shared_fb_exports.doc)(db, "notifs", n.id), { read: true }));
  await b.commit().catch(() => {
  });
}
var DATA_COLLECTIONS = { d: "doctors", p: "plans", v: "visits" };
var DATA_PROPS = { d: "doctors", p: "plans", v: "visits" };
var dataSession = 0;
// 6.251: كل فتحة كانت بتقرا تاريخ المندوب كله (زيارات وخطط بلا حد). بقى ليه سقف:
// آخر 300 زيارة وآخر 26 خطة. لو الـindex المركّب لسه مش منشور، Firestore بيرفض الاستعلام
// (failed-precondition) والتطبيق بيرجع للاستعلام القديم بدل ما الشاشة تفضل فاضية.
var REP_LIMITS = { v: { f: "dayKey", n: 60 }, p: { f: "weekStart", n: 26 } };
var REP_FALLBACK = {};
// 6.409: أول فتحة بتحمّل أحدث 60 زيارة وأحدث 50 طلب/إشعار بس. الأقدم بيتحمّل لما يحتاجه
// (سجل الزيارات بمدى قديم، أو زرار "أقدم" في الإشعارات) — مفيش حاجة بتختفي.
var REP_PAGE = {
  v: { n: 60, more: false, busy: false, cursor: null, extra: [] },
  q: { n: 50, more: false, busy: false, cursor: null, extra: [] },
  n: { n: 50, more: false, busy: false, cursor: null, extra: [] }
};
var REP_CAPPED = { notifs: true, requests: true };
var mergeVisits = (live, extra) => {
  const seen = /* @__PURE__ */ new Set(), out = [];
  [...live || [], ...extra || []].forEach((v) => {
    if (!v || seen.has(v.id)) return;
    seen.add(v.id);
    out.push(v);
  });
  return out.sort((a, b) => String(b.deviceTime || "").localeCompare(String(a.deviceTime || "")));
};
var mergeReqs = (live, extra) => {
  const seen = /* @__PURE__ */ new Set(), out = [];
  [...live || [], ...extra || []].forEach((r) => {
    if (!r || seen.has(r.id)) return;
    seen.add(r.id);
    out.push(r);
  });
  return out.sort((a, b) => (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0));
};
var mergeNotifs = (live, extra) => {
  const seen = /* @__PURE__ */ new Set(), out = [];
  [...live || [], ...extra || []].forEach((n) => {
    if (!n || seen.has(n.id)) return;
    seen.add(n.id);
    out.push(n);
  });
  return out.sort((a, b) => (b.serverTime?.seconds || 0) - (a.serverTime?.seconds || 0));
};
var oldestDay = (list) => (list || []).reduce((m, v) => {
  const k = String(v && v.dayKey || "");
  return !m || k && k < m ? k : m;
}, "");
async function loadMoreVisits(untilDayKey) {
  const P = REP_PAGE.v;
  if (!state.repId || P.busy || !P.more || REP_FALLBACK.v || !P.cursor) return false;
  P.busy = true;
  try {
    let guard = 0;
    while (P.more && guard < 12) {
      guard += 1;
      const oldest = oldestDay(state.visits);
      if (untilDayKey && oldest && oldest <= String(untilDayKey)) break;
      const snap = await (0, shared_fb_exports.getDocs)((0, shared_fb_exports.query)((0, shared_fb_exports.collection)(db, "visits"), (0, shared_fb_exports.where)("repId", "==", state.repId), (0, shared_fb_exports.orderBy)("dayKey", "desc"), (0, shared_fb_exports.startAfter)(P.cursor), (0, shared_fb_exports.limit)(P.n)));
      const rows = snap.docs.map(mapVisitDoc);
      const before = (state.visits || []).length;
      P.extra = mergeVisits(P.extra, rows);
      P.cursor = snap.docs.length ? snap.docs[snap.docs.length - 1] : P.cursor;
      P.more = snap.docs.length >= P.n;
      state.visits = mergeVisits(state.visits, P.extra);
      notify();
      if ((state.visits || []).length === before) break;
    }
    if (guard >= 12) P.more = false;
  } catch (e) {
    P.more = false;
    console.warn("visits page", e && (e.code || e.message));
  } finally {
    P.busy = false;
  }
  return true;
}
var ensureVisitsFrom = (fromDayKey) => {
  const P = REP_PAGE.v;
  if (!P.more || P.busy || REP_FALLBACK.v || !P.cursor) return;
  const oldest = oldestDay(state.visits);
  if (!fromDayKey || oldest && oldest <= String(fromDayKey)) return;
  loadMoreVisits(fromDayKey);
};
async function loadMoreReqs(untilDayKey) {
  const P = REP_PAGE.q;
  if (!state.repId || P.busy || !P.more || !REP_CAPPED.requests || !P.cursor) return false;
  P.busy = true;
  try {
    let guard = 0;
    while (P.more && guard < 12) {
      guard += 1;
      const oldest = (state.requests || []).reduce((m, r) => {
        const k = String(reqDay(r) || "");
        return !m || k && k < m ? k : m;
      }, "");
      if (untilDayKey && oldest && oldest <= String(untilDayKey)) break;
      const snap = await (0, shared_fb_exports.getDocs)((0, shared_fb_exports.query)((0, shared_fb_exports.collection)(db, REQUEST_COLLECTION), (0, shared_fb_exports.where)("repId", "==", state.repId), (0, shared_fb_exports.orderBy)("createdAt", "desc"), (0, shared_fb_exports.startAfter)(P.cursor), (0, shared_fb_exports.limit)(P.n)));
      const rows = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      const before = (state.requests || []).length;
      P.extra = mergeReqs(P.extra, rows);
      P.cursor = snap.docs.length ? snap.docs[snap.docs.length - 1] : P.cursor;
      P.more = snap.docs.length >= P.n;
      state.requests = mergeReqs(state.requests, P.extra);
      notify();
      if ((state.requests || []).length === before) break;
    }
    if (guard >= 12) P.more = false;
  } catch (e) {
    P.more = false;
    console.warn("requests page", e && (e.code || e.message));
  } finally {
    P.busy = false;
  }
  return true;
}
var ensureReqsFrom = (fromDayKey) => {
  const P = REP_PAGE.q;
  if (!P.more || P.busy || !REP_CAPPED.requests || !P.cursor) return;
  const oldest = (state.requests || []).reduce((m, r) => {
    const k = String(reqDay(r) || "");
    return !m || k && k < m ? k : m;
  }, "");
  if (!fromDayKey || oldest && oldest <= String(fromDayKey)) return;
  loadMoreReqs(fromDayKey);
};
async function loadMoreNotifs() {
  const P = REP_PAGE.n;
  if (!state.repId || P.busy || !P.more || !REP_CAPPED.notifs || !P.cursor) return false;
  P.busy = true;
  try {
    const snap = await (0, shared_fb_exports.getDocs)((0, shared_fb_exports.query)((0, shared_fb_exports.collection)(db, "notifs"), (0, shared_fb_exports.where)("repId", "==", state.repId), (0, shared_fb_exports.orderBy)("serverTime", "desc"), (0, shared_fb_exports.startAfter)(P.cursor), (0, shared_fb_exports.limit)(P.n)));
    P.extra = mergeNotifs(P.extra, snap.docs.map((d) => ({ id: d.id, ...d.data(), text: S(d.data().text), kind: S(d.data().kind) })));
    P.cursor = snap.docs.length ? snap.docs[snap.docs.length - 1] : P.cursor;
    P.more = snap.docs.length >= P.n;
    state.notifs = mergeNotifs(state.notifs, P.extra).slice(0, 200);
    notify();
  } catch (e) {
    P.more = false;
    console.warn("notifs page", e && (e.code || e.message));
  } finally {
    P.busy = false;
  }
  return true;
}
var repQuery = (key, rid) => {
  const lim = REP_LIMITS[key];
  if (lim && !REP_FALLBACK[key]) {
    return (0, shared_fb_exports.query)((0, shared_fb_exports.collection)(db, DATA_COLLECTIONS[key]), (0, shared_fb_exports.where)("repId", "==", rid), (0, shared_fb_exports.orderBy)(lim.f, "desc"), (0, shared_fb_exports.limit)(lim.n));
  }
  return (0, shared_fb_exports.query)((0, shared_fb_exports.collection)(db, DATA_COLLECTIONS[key]), (0, shared_fb_exports.where)("repId", "==", rid));
};
var mapVisitDoc = (d) => {
  const x = d.data();
  return { ...repVisit(x), id: d.id, doctorName: drName(S(x.doctorName)), doctorId: S(x.doctorId), dayKey: serverDayKey(x) || S(x.dayKey), deviceTime: serverIso(x) || S(x.deviceTime), planDate: S(x.planDate), locationStatus: S(x.locationStatus), kind: S(x.kind), notes: S(x.notes), visitType: S(x.visitType) || "single", withManager: S(x.withManager), _pending: d.metadata.hasPendingWrites };
};
function repVisit(x) {
  const o = { ...x };
  delete o.risk;
  delete o.mockLocation;
  delete o.device;
  if (o.geo && typeof o.geo === "object") {
    const g = { ...o.geo };
    delete g.mock;
    o.geo = g;
  }
  return o;
}
function syncDoctorNames() {
  if (!state.doctors || !state.doctors.size) return;
  const nm = (id, fallback) => {
    const d = state.doctors.get(String(id || ""));
    return d && d.name ? d.name : fallback;
  };
  state.visits = state.visits.map((v) => v && v.doctorId ? { ...v, doctorName: nm(v.doctorId, v.doctorName) } : v);
  if (state.plans) state.plans.forEach((pl) => {
    if (!pl || !pl.days) return;
    Object.keys(pl.days).forEach((k) => {
      const arr = pl.days[k];
      if (Array.isArray(arr)) arr.forEach((it) => {
        if (it && it.doctorId) it.doctorName = nm(it.doctorId, it.doctorName);
      });
    });
  });
}
function acceptData(key, snap) {
  const docs = snap.docs;
  if (key === "d") state.doctors = new Map(docs.map((d) => {
    const x = d.data();
    return [d.id, { ...x, id: d.id, name: stripDr(drName(S(x.name))), area: S(x.area), specialty: S(x.specialty), phone: S(x.phone), address: S(x.address), repId: S(x.repId) }];
  }));
  if (key === "p") state.plans = new Map(docs.map((d) => {
    const x = d.data();
    return [d.id, { ...x, id: d.id, repId: S(x.repId), status: S(x.status), weekStart: validDayKey(x.weekStart) ? x.weekStart : "", days: drDays(x.days), _pending: d.metadata.hasPendingWrites }];
  }));
  if (key === "v") {
    state.visits = mergeVisits(docs.map(mapVisitDoc), REP_PAGE.v.extra);
    REP_PAGE.v.cursor = snap.docs.length ? snap.docs[snap.docs.length - 1] : REP_PAGE.v.cursor;
    REP_PAGE.v.more = snap.docs.length >= REP_PAGE.v.n;
  }
  if (state.errors) delete state.errors[key];
  state.sources[key] = snap.metadata.fromCache ? "cache" : snap.metadata.hasPendingWrites ? "pending" : "server";
  state.ready[key] = true;
  if (Object.keys(DATA_COLLECTIONS).every((k) => state.sources[k] === "server")) state.lastSynced = Date.now();
  syncDoctorNames();
  notify();
}
function reportDataError(key, error) {
  console.warn(DATA_COLLECTIONS[key], error?.code || error?.message);
  try {
    state.errors = state.errors || {};
    state.errors[key] = String(error && (error.code || error.message) || "error");
  } catch (e) {
  }
  if (String(error?.code || "").includes("permission-denied")) {
    state[DATA_PROPS[key]] = key === "v" ? [] : /* @__PURE__ */ new Map();
  }
  state.sources[key] = "error";
  state.ready[key] = true;
  notify();
}
var withTimeout = (p, ms2) => Promise.race([
  p,
  new Promise((_, rej) => setTimeout(() => rej(Object.assign(new Error("The server did not answer"), { code: "deadline-exceeded" })), ms2))
]);
async function refreshRepData() {
  if (!state.repId || state.refreshing) return false;
  if (wqOffline()) return false;
  const rid = state.repId, session = dataSession;
  state.refreshing = true;
  notify();
  try {
    const outcomes = await Promise.allSettled(Object.keys(DATA_COLLECTIONS).map(async (key) => {
      try {
        const snap = await withTimeout((0, shared_fb_exports.getDocsFromServer)(repQuery(key, rid)), 12e3);
        if (session === dataSession) acceptData(key, snap);
      } catch (e) {
        if (session === dataSession) reportDataError(key, e);
        throw e;
      }
    }));
    if (session !== dataSession) return false;
    if (outcomes.some((x) => x.status === "rejected")) throw new Error("Could not refresh all data. Check the connection and retry.");
    return true;
  } finally {
    if (session === dataSession) {
      state.refreshing = false;
      notify();
    }
  }
}
function stopListeners() {
  ++dataSession;
  clearInterval(accessTimer);
  state.sources = {};
  state.errors = {};
  state.refreshing = false;
  state.lastSynced = null;
  state.perms = null;
  state.listeners.forEach((u) => u());
  state.listeners = [];
  state.doctors = /* @__PURE__ */ new Map();
  state.plans = /* @__PURE__ */ new Map();
  state.visits = [];
  state.products = [];
  state.notifs = [];
  state.requests = [];
  state.managers = [];
  state.managerDirectoryReady = false;
  state.productsReady = false;
  state.ready = { d: false, p: false, v: false };
}
function addLog(action, details) {
}
function codeVariants2() {
  const out = /* @__PURE__ */ new Set();
  const add = (v) => {
    const t2 = String(v == null ? "" : v).trim();
    if (!t2) return;
    out.add(t2);
    out.add(t2.toUpperCase());
    out.add(t2.toLowerCase());
    const digits = t2.replace(/[^0-9]/g, "");
    if (digits) {
      out.add(digits);
      out.add("R-" + digits);
      out.add("M-" + digits);
      out.add("R" + digits);
    }
  };
  add(state.rep && state.rep.code);
  add(state.rep && state.rep.rawCode);
  add(state.rep && state.rep.loginCode);
  add(state.repId);
  return out;
}
function pickByCode(map) {
  if (!map || typeof map !== "object") return null;
  const keys2 = codeVariants2();
  for (const k of Object.keys(map)) if (keys2.has(String(k).trim())) return map[k];
  const lower = new Map(Object.entries(map).map(([k, v]) => [String(k).trim().toLowerCase(), v]));
  for (const k of keys2) {
    const hit = lower.get(String(k).toLowerCase());
    if (hit !== void 0) return hit;
  }
  return null;
}
function roleValue(field) {
  const rs = state.branding && state.branding.roleSettings;
  const v = rs && rs.rep ? rs.rep[field] : null;
  const n = Number(v);
  return Number.isFinite(n) && n > 0 ? n : null;
}
function leaveBalanceValue() {
  const n = Number(state.leavePolicy && state.leavePolicy.repDays);
  if (Number.isFinite(n) && n > 0) return n;
  const byRole = roleValue("leaveBalance");
  if (byRole) return byRole;
  return null;
}
function visitsTargetValue() {
  const byRole = roleValue("visitsTarget");
  if (byRole) return byRole;
  const v = pickByCode(state.branding && state.branding.visitsTargets);
  const n = Number(v);
  return v === null || v === void 0 || v === "" || !Number.isFinite(n) || n <= 0 ? null : n;
}
async function confirmPlanWrite(id, expect = {}) {
  if (wqOffline()) return true;
  let snap = null;
  try {
    snap = await (0, shared_fb_exports.getDocFromServer)((0, shared_fb_exports.doc)(db, "plans", id));
  } catch (e) {
    const code = String(e && e.code || "");
    if (/unavailable|deadline-exceeded|network-request-failed|offline/i.test(code)) {
      const w = new Error("The server has not confirmed your plan yet. Keep the plan open, check your connection, then press Submit again.");
      w.code = "offline-pending";
      throw w;
    }
    throw e;
  }
  if (!snap || !snap.exists() || snap.metadata.hasPendingWrites) {
    const e = new Error("Your plan did not reach the server. Check your connection and press Submit again.");
    e.code = "not-confirmed";
    throw e;
  }
  const d = snap.data() || {};
  if (expect.dayKey && expect.dayStatus && String((d.dayStatus || {})[expect.dayKey] || "") !== expect.dayStatus) {
    const e = new Error("The server saved the plan but not this day. Open the plan again and press Submit.");
    e.code = "not-confirmed";
    throw e;
  }
  if (expect.status && String(d.status || "") !== expect.status) {
    const e = new Error("The server saved the plan but not with the submitted status. Open the plan again and press Submit.");
    e.code = "not-confirmed";
    throw e;
  }
  return d;
}
function planId(weekStart) {
  return `${state.repId}_${weekStart}`;
}
function getPlan(weekStart) {
  return state.plans.get(planId(weekStart)) || null;
}
async function savePlanDay(weekStart, dayKey, dayList, shifts = {}, startDoctorId = "", submit = true, pmStartDoctorId = "") {

  if (submit) await guardAction();
  const id = planId(weekStart), old = state.plans.get(id);
  const idx = DAYS.findIndex((d) => d.key === dayKey);
  const dk = planDayKey(weekStart, Math.max(0, idx));
  const approvedDays = old && old.approvedDays || [];
  const wasReopened = !!(old && old.reopenedDays && (old.reopenedDays[dk] || old.reopenedDays[dayKey]));
  if (approvedDays.includes(dk) && !wasReopened) throw new Error("The manager already approved this day. Ask them to reopen it first.");
  if (old && old.status !== "draft" && old.dayStatus && old.dayStatus[dayKey] && old.dayStatus[dayKey] !== "draft") throw new Error("This day is already sent and locked until the manager reviews it.");
  if (!old && !submit) throw new Error("Send the day to the manager.");
  const clean2 = (dayList || []).map((x) => ({ doctorId: x.doctorId, doctorName: x.doctorName, area: x.area || "", specialty: x.specialty || "", ...x.shift === "AM" || x.shift === "PM" ? { shift: x.shift } : {} }));
  {
    const dup = duplicateDoctorInDay(clean2);
    if (dup) throw new Error(dup);
  }
  const days = { ...old && old.days || {}, [dayKey]: clean2 };
  {
    const weekItems = [];
    Object.entries(days).forEach(([k, arr]) => (arr || []).forEach((x) => weekItems.push({ ...x, dayKey: k })));
    const dupW = duplicateDoctorInWeek(weekItems);
    if (dupW) throw new Error(dupW);
  }
  const sh = { ...old && old.shifts || {} };
  sh[dayKey] = shifts[dayKey] || {};
  const startDoctor = { ...old && old.startDoctor || {}, [dayKey]: startDoctorId || "" };
  const startDoctorPM = { ...old && old.startDoctorPM || {}, [dayKey]: pmStartDoctorId || "" };
  const dayStatus = { ...old && old.dayStatus || {}, [dayKey]: submit ? "submitted" : "draft" };
  const reopenedDays = (() => {
    const m = { ...old && old.reopenedDays || {} };
    delete m[dayKey];
    return Object.keys(m).length ? m : null;
  })();
  const daySubmittedAt = { ...old && old.daySubmittedAt || {} };
  if (submit) daySubmittedAt[dayKey] = (0, shared_fb_exports.serverTimestamp)();
  const anySent = Object.values(dayStatus).some((v) => v === "submitted");
  const data = {
    repId: state.repId,
    repName: state.rep.name,
    repCode: state.rep.code,
    managerId: state.rep.managerId || "",
    weekStart,
    days,
    shifts: sh,
    startDoctor,
    startDoctorPM,
    dayStatus,
    daySubmittedAt,
    reopenedDays,
    status: anySent ? "submitted" : "draft",
    updatedAt: (0, shared_fb_exports.serverTimestamp)(),
    submittedAt: old && old.submittedAt || (anySent ? (0, shared_fb_exports.serverTimestamp)() : null),
    // يوم اترجع للتعديل من المدير: علاماته بتتشال لما المندوب يبعته تاني
    rejectedDays: old && old.rejectedDays ? old.rejectedDays.filter((k) => k !== dayKey) : null,
    rejectedVisitIds: old && old.rejectedVisitIds ? old.rejectedVisitIds.filter((v) => !String(v).startsWith(dayKey + "|")) : null,
    openedAt: old && old.openedAt || (0, shared_fb_exports.serverTimestamp)(),
    closedAt: submit ? (0, shared_fb_exports.serverTimestamp)() : old && old.closedAt || null,
    // v6.89: اليوم اللي رجع للتعديل واتسلّم تاني بيفقد اعتماده القديم — المدير يراجعه من جديد
    ...submit ? {
      approvedDays: (() => {
        const a = (old && old.approvedDays || []).filter((k) => k !== dk);
        return a.length ? a : null;
      })(),
      approvedVisitIds: (() => {
        const a = (old && old.approvedVisitIds || []).filter((k) => !String(k).startsWith(dk + "|"));
        return a.length ? a : null;
      })(),
      approvedVisits: (() => {
        const m = { ...old && old.approvedVisits || {} };
        delete m[dayKey];
        delete m[dk];
        return Object.keys(m).length ? m : null;
      })()
    } : {}
  };
  await wqSet((0, shared_fb_exports.doc)(db, "plans", id), data, { merge: true });
  await confirmPlanWrite(id, submit ? { dayKey, dayStatus: "submitted", status: "submitted" } : {});
  addLog("submit_plan", { weekStart, day: dayKey });
}
async function savePhoto(dataUrl) {
  if (typeof dataUrl !== "string" || !dataUrl.startsWith("data:image/")) throw new Error("The image is not valid");
  if (dataUrl.length > 4e5) throw new Error("The image is too large. Try another one.");
  await wqUpd((0, shared_fb_exports.doc)(db, "users", state.repId), { photo: dataUrl });
  state.rep.photo = dataUrl;
  addLog("update_photo", {});
}
function visitedSet() {
  const s = /* @__PURE__ */ new Set();
  state.visits.forEach((v) => {
    if (v.planDate) s.add(v.planDate + "|" + v.doctorId);
  });
  return s;
}
function overdueItems(today2 = dayKeyOf()) {
  const done = visitedSet(), out = [];
  state.plans.forEach((pl) => {
    if (pl.status !== "rejected") planItems(pl).forEach((it) => {
      if (it.dayKey < today2 && !done.has(it.dayKey + "|" + it.doctorId)) out.push(it);
    });
  });
  return out.sort((a, b) => a.dayKey.localeCompare(b.dayKey));
}
function visitDoneToday(id, dayKey = dayKeyOf()) {
  return visitDoneOn(id, dayKey, state.visits);
}
function weekTakenIds(dayKey = dayKeyOf()) {
  const ws = weekStartOf(dayKey), s = /* @__PURE__ */ new Set();
  state.visits.forEach((v) => {
    if (v && v.doctorId && String(weekStartOf(String(v.dayKey || ""))) === String(ws)) s.add(String(v.doctorId));
  });
  state.plans.forEach((pl) => {
    if (pl && pl.status !== "rejected") planItems(pl).forEach((it) => {
      if (it && it.doctorId && String(weekStartOf(String(it.dayKey || ""))) === String(ws)) s.add(String(it.doctorId));
    });
  });
  return s;
}
function todayItems(today2 = dayKeyOf()) {
  const out = [];
  state.plans.forEach((pl) => {
    planItems(pl).forEach((it) => {
      if (it.dayKey !== today2) return;
      const di = DAYS.findIndex((d, n) => planDayKey(pl.weekStart, n) === it.dayKey);
      const dk = di >= 0 ? DAYS[di].key : "";
      const ds = pl.dayStatus && dk ? String(pl.dayStatus[dk] || "") : "";
      const apprList = pl.approvedDays || [];
      const rejList = pl.rejectedDays || [];
      const apprIds = pl.approvedVisitIds || [];
      const rejIds = pl.rejectedVisitIds || [];
      const dayKeyPair = `${dk}|${it.doctorId}`;
      const dateKeyPair = `${it.dayKey}|${it.doctorId}`;
      const dayApproved = pl.status === "approved" || ds === "approved" || apprList.includes(it.dayKey) || (!!dk && apprList.includes(dk));
      const daySent = ds === "submitted" || pl.status === "submitted";
      const dayRejected = rejList.some((k) => k === it.dayKey || k === dk);
      const visitApproved = apprIds.includes(dayKeyPair) || apprIds.includes(dateKeyPair);
      const visitRejected = rejIds.includes(dayKeyPair) || rejIds.includes(dateKeyPair);
      if (visitRejected && !dayApproved) return;
      if (!dayApproved && !visitApproved && (!daySent || dayRejected)) return;
      out.push(it);
    });
  });
  return out.sort((a, b) => a.order - b.order);
}
function missedTodayItems(today2 = dayKeyOf()) {
  const done = visitedSet();
  return todayItems(today2).filter((it) => !done.has(it.dayKey + "|" + it.doctorId));
}
async function saveVisit({ doctor, kind, planDate, products, samples, notes, pos, visitType, withManagerKey, saveAttempt = {} }) {

  if (visitDoneOn(doctor && doctor.id, dayKeyOf(), state.visits)) throw new Error(DOCTOR_TODAY_MSG);
  if (visitDoneInWeek(doctor && doctor.id, weekStartOf(dayKeyOf()), state.visits)) throw new Error(DOCTOR_WEEK_MSG);
  if (planDate && String(planDate) < dayKeyOf()) throw new Error("This visit is from a past day. A visit can only be recorded on its own day.");
  await guardAction();
  const manager = visitType === "double" && state.managers.find((m) => managerValue(m) === withManagerKey);
  if (visitType === "double" && !manager) throw new Error("Choose a manager from the current list.");
  const current = new Map(state.products.map((name) => [productNameKey(name), name]));
  if (products.some((name) => !current.has(productNameKey(name)))) throw new Error("A selected product is no longer available. Choose again from the current list.");
  products = [...new Set(products.map((name) => current.get(productNameKey(name))))];
  const ref = doctor.refLocation && typeof doctor.refLocation.lat === "number" ? doctor.refLocation : null;
  const ev = evalLocation(pos, ref, MATCH_RADIUS_M);
  const vref = saveAttempt.ref || (saveAttempt.ref = (0, shared_fb_exports.doc)((0, shared_fb_exports.collection)(db, "visits")));
  const now = /* @__PURE__ */ new Date();
  const geo = geoOf(pos, now.getTime());
  const nmock = nativeMockFacts(pos);
  if (geo && nmock) geo.mock = nmock;
  const risk = computeRisk(geo, {
    ref,
    history: state.visits.filter((v) => v.geo).map((v) => ({ geo: v.geo, atMs: v.geo.saveAt || (Date.parse(v.deviceTime) || 0) }))
  });
  const ua = String(navigator.userAgent || "");
  const platform = { type: /android/i.test(ua) ? "android" : /iphone|ipad|ipod/i.test(ua) ? "ios" : "web", desc: ua.slice(0, 140) };
  const data = {
    repId: state.repId,
    repName: state.rep.name,
    repCode: state.rep.code,
    // v6.1: زيارة المدير بتتسجل باسمه هو، ومراجعتها للمدير العام
    managerId: state.mode === "manager" ? state.uid : state.rep.managerId || "",
    doctorId: doctor.id,
    doctorName: doctor.name,
    specialty: doctor.specialty || "",
    area: doctor.area,
    address: doctor.address || "",
    dayKey: dayKeyOf(now),
    planDate: planDate || null,
    kind,
    visitType: visitType === "double" ? "double" : "single",
    withManager: manager ? manager.name : "",
    ...manager?.id ? { withManagerId: manager.id } : {},
    products,
    samples,
    notes: notes.trim(),
    lat: pos.lat,
    lng: pos.lng,
    accuracy: Math.round(pos.accuracy),
    attempts: pos.attempts || 1,
    lowAccuracy: !!pos.lowAccuracy,
    refDistance: ev.distance,
    locationStatus: ev.status,
    radius: MATCH_RADIUS_M,
    deviceTime: now.toISOString(),
    serverTime: (0, shared_fb_exports.serverTimestamp)(),
    // إضافات كشف الفيك لوكيشن (العقد القديm كmا هو فوق)
    geo,
    distance: ev.distance,
    platform,
    risk,
    // v6.50: هوية الجهاز اللي اتسجلت منه الزيارة (للمدير بس — بتتشال قبل ما توصل للمندوب)
    device: deviceNow(),
    // v3.3: مصدر الزيارة صريح: من التطبيق (متحقق) أو من المتصفح (غير متحقق) — والقواعد بتفرض ده
    source: nmock ? "app" : "browser",
    verifiedSource: !!nmock,
    // v2.99: الزيارة بموقع متزيّف تتسجل زي أي زيارة، وعليها علامة صريحة بدل ما تتمنع
    ...nmock ? { mockLocation: !!nmock.flag } : {}
  };
  return confirmServerSave(saveAttempt, async () => {
    const batch = wqBatch(db);
    batch.set(vref, data);
    if (ev.status === "reference" && !pos.lowAccuracy && !(nmock && nmock.flag)) {
      batch.update((0, shared_fb_exports.doc)(db, "doctors", doctor.id), { refLocation: { lat: pos.lat, lng: pos.lng, accuracy: Math.round(pos.accuracy) }, refSetAt: (0, shared_fb_exports.serverTimestamp)(), refVisitId: vref.id });
    }
    if (saveAttempt.written && !wqOffline()) {
      const already = await (0, shared_fb_exports.getDoc)(vref).catch(() => null);
      if (already && already.exists() && !already.metadata.hasPendingWrites) return saveAttempt.result;
    } else {
      let commitRes = "sent";
      try {
        commitRes = await batch.commit();
      } catch (e) {
        if (String(e && e.code || "").includes("permission-denied")) {
          const err = new Error(APP_ONLY_MSG);
          err.code = "visit-app-only";
          err.title = APP_ONLY_TITLE;
          err.hint = APP_ONLY_EN;
          throw err;
        }
        throw e;
      }
      saveAttempt.written = true;
      saveAttempt.result = { id: vref.id, locationStatus: ev.status, distance: ev.distance, lowAccuracy: !!pos.lowAccuracy, mock: !!(nmock && nmock.flag), queued: commitRes === "queued" };
      saveAttempt.queued = commitRes === "queued";
    }
    if (!saveAttempt.queued && !wqOffline()) {
      const saved = await (0, shared_fb_exports.getDoc)(vref);
      if (!saved.exists() || saved.metadata.hasPendingWrites) throw new Error("The server has not confirmed this visit. Keep the form open and check your connection.");
    }
    addLog("visit", { visitId: vref.id, doctorId: doctor.id, locationStatus: ev.status });
    return saveAttempt.result;
  });
}
var tokenKey = (tk) => {
  let h = 0;
  const s = String(tk || "");
  for (let i = 0; i < s.length; i++) h = h * 31 + s.charCodeAt(i) >>> 0;
  return `${state.uid}_${h.toString(36)}`;
};
async function saveDeviceToken(token) {
  if (!token || !state.uid || !state.repId) return "";
  await wqSet((0, shared_fb_exports.doc)(db, "devices", tokenKey(token)), {
    uid: state.uid,
    token,
    role: "rep",
    repId: state.repId,
    ua: String(navigator.userAgent || "").slice(0, 180),
    updatedAt: (0, shared_fb_exports.serverTimestamp)()
  }, { merge: true });
  try {
    const mine = tokenKey(token), ua = String(navigator.userAgent || "").slice(0, 180), uid = state.uid;
    (async () => {
      try {
        const snap = await (0, shared_fb_exports.getDocsFromServer)((0, shared_fb_exports.query)((0, shared_fb_exports.collection)(db, "devices"), (0, shared_fb_exports.where)("uid", "==", uid)));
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
  state.push = { ok: true, rid: state.repId, at: Date.now() };
  return state.repId;
}
var syncing = null;
async function syncDeviceToken() {
  if (syncing) return syncing;
  syncing = (async () => {
    try {
      if (!state.uid || !state.repId) return "";
      if (pushPermission() !== "granted") {
        state.push = { ok: false, rid: state.repId, at: Date.now() };
        return "";
      }
      const tk = await existingToken();
      if (!tk) {
        state.push = { ok: false, rid: state.repId, at: Date.now() };
        return "";
      }
      return await saveDeviceToken(tk);
    } catch (e) {
      state.push = { ok: false, rid: state.repId || "", at: Date.now() };
      return "";
    } finally {
      syncing = null;
    }
  })();
  return syncing;
}
async function initBranding() {
  try {
    const b = await loadBranding();
    state.branding = { ...b || {}, name: "Sernova" };
  } catch (e) {
    state.branding = { ...state.branding || {}, name: "Sernova" };
  }
}

// shared-map-config.js
var MAPTILER_PUBLIC_KEY = "";

// shared-map-style.js
var KEY2 = "sernova-map-appearance-v1";
var defaults = { base: "hd", rep: "circle", visit: "circle", color: "#1755af", line: true, names: true };
var normalize = (p) => ({ ...defaults, base: defaults.base });
var read = () => {
  try {
    return normalize(JSON.parse(localStorage.getItem(KEY2)));
  } catch {
    return { ...defaults };
  }
};
var mapAppearance = read();
var subs2 = /* @__PURE__ */ new Set();
var tell = () => subs2.forEach((fn) => fn());
window.addEventListener("storage", (e) => {
  if (e.key === KEY2 || e.key === null) {
    Object.assign(mapAppearance, read());
    tell();
  }
});
var eox = "https://tiles.maps.eox.at/wmts/1.0.0/s2cloudless_3857/default/g/{z}/{y}/{x}.jpg";
var esri = "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}";
var hd = MAPTILER_PUBLIC_KEY ? `https://api.maptiler.com/tiles/satellite-v2/{z}/{x}/{y}.jpg?key=${encodeURIComponent(MAPTILER_PUBLIC_KEY)}` : esri;
var hdCredits = MAPTILER_PUBLIC_KEY ? '<a href="https://www.maptiler.com/copyright/">&copy; MapTiler</a>' : '<a href="https://www.arcgis.com/home/item.html?id=91def562c21442429343bc3b7c72566f">Esri World Imagery</a> &middot; Maxar, Earthstar Geographics, and the GIS User Community';
var street = "https://tile.openstreetmap.org/{z}/{x}/{y}.png";
var labels = "https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}";
var credits = '<a href="https://cloudless.eox.at/" target="_blank" rel="noopener">EOxCloudless</a> by EOX IT Services GmbH (Contains modified Copernicus Sentinel data 2016), <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener">CC BY 4.0</a>';
function setupMapStyle(L, map, host, { onError = () => {
}, onReady = () => {
}, draw = () => {
} } = {}) {
  const container = map.getContainer();
  container.classList.add("sernova-map-ui");
  const lockControl = L.control({ position: "topright" });
  lockControl.onAdd = () => {
    const button = L.DomUtil.create("button", "sernova-map-lock");
    button.type = "button";
    let locked = false;
    const paint = () => {
      button.textContent = locked ? "Unlock map" : "Lock map";
      button.setAttribute("aria-pressed", String(locked));
    };
    L.DomEvent.disableClickPropagation(button);
    L.DomEvent.disableScrollPropagation(button);
    button.onclick = () => {
      locked = !locked;
      for (const k of ["dragging", "touchZoom", "doubleClickZoom", "boxZoom", "keyboard"]) {
        if (locked) map[k]?.disable();
        else map[k]?.enable();
      }
      paint();
    };
    paint();
    return button;
  };
  lockControl.addTo(map);
  const common = { maxZoom: 19, keepBuffer: 1, updateWhenIdle: true, updateWhenZooming: false };
  const layers = {
    street: L.tileLayer(street, { ...common, attribution: '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap contributors</a>' }),
    hd: L.tileLayer(hd, { ...common, maxNativeZoom: 19, attribution: hdCredits }),
    satellite: L.tileLayer(eox, { ...common, maxNativeZoom: 14, attribution: credits })
  };
  const labelsLayer = L.tileLayer(labels, { ...common, maxNativeZoom: 18, attribution: '&copy; <a href="https://www.esri.com/">Esri</a>' });
  let active, fallback = false, streetFallback = false, styleKey = "", hadTile = false;
  let baseChoice = defaults.base;
  for (const [key, tile] of Object.entries(layers)) {
    tile.on("loading", () => {
      if (active === key) hadTile = false;
    });
    tile.on("tileload", () => {
      if (active === key) {
        hadTile = true;
        if (!fallback) onReady();
      }
    });
    tile.on("load", () => {
      if (active !== key || hadTile || container.querySelector(".leaflet-tile-loaded")) return;
      if (key === "hd" && !fallback) {
        fallback = true;
        active = "satellite";
        map.removeLayer(layers.hd);
        layers.satellite.addTo(map);
        onError("Satellite HD could not load. Showing Satellite basic.");
      } else if (key === "satellite" && !streetFallback) {
        streetFallback = true;
        active = "street";
        map.removeLayer(layers.satellite);
        layers.street.addTo(map);
        onError("The satellite images could not load on this connection. Showing the street map.");
      } else onError();
    });
  }
  const sync = () => {
    const { rep, visit, color, line, names } = mapAppearance;
    const base = baseChoice;
    if (base !== active && !(fallback && base === "hd" && active === "satellite") && !(streetFallback && base === "hd" && active === "street")) {
      fallback = false;
      streetFallback = false;
      if (active) map.removeLayer(layers[active]);
      active = base;
      hadTile = false;
      layers[base].addTo(map);
      onReady();
    }
    if (active === "hd" && !map.hasLayer(labelsLayer)) labelsLayer.addTo(map);
    if (active !== "hd" && map.hasLayer(labelsLayer)) map.removeLayer(labelsLayer);
    for (const b of layersMenu.getContainer().querySelectorAll("button")) b.setAttribute("aria-pressed", String(b.dataset.layer === active));
    const key = `${rep}|${visit}|${color}|${line}|${names}`;
    if (key !== styleKey) {
      styleKey = key;
      draw(mapAppearance);
    }
  };
  const layersMenu = L.control({ position: "topleft" });
  layersMenu.onAdd = () => {
    const el = L.DomUtil.create("details", "sernova-layer-control");
    el.innerHTML = '<summary aria-label="Base map layers" title="Base map layers"><svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true"><path d="M2 8 12 3l10 5-10 5zM3 12l9 5 9-5M3 16l9 5 9-5" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg></summary><div><button data-layer="street" type="button">Roadmap (street)</button><button data-layer="hd" type="button">Satellite HD</button><button data-layer="satellite" type="button">Satellite basic</button></div>';
    L.DomEvent.disableClickPropagation(el);
    L.DomEvent.disableScrollPropagation(el);
    for (const b of el.querySelectorAll("button")) b.onclick = () => {
      fallback = false;
      streetFallback = false;
      baseChoice = b.dataset.layer;
      sync();
      el.open = false;
    };
    return el;
  };
  layersMenu.addTo(map);
  map.on("click", () => {
    layersMenu.getContainer().open = false;
  });
  const dispose = () => subs2.delete(sync);
  map.once("unload", dispose);
  subs2.add(sync);
  sync();
}

// shared-toast.js
var ICON = { ok: "bi-check-circle-fill", err: "bi-exclamation-triangle-fill", inf: "bi-info-circle-fill", note: "bi-envelope-paper-heart-fill" };
var COLOR = { ok: "#3ECF8E", err: "#FF7A7A", inf: "#C9A24B", note: "#C9A24B" };
function toast(msg, type = "inf", ms2) {
  try {
    const text2 = String(msg == null ? "" : msg).replace(/\s+/g, " ").trim();
    if (!text2) return;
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
    el.querySelector("span").textContent = text2;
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

// rep-ui.js
var $ = (s, r = document) => r.querySelector(s);
var $$ = (s, r = document) => [...r.querySelectorAll(s)];
function toast2(msg, type = "inf", ms2) {
  toast(msg, type, ms2);
}
var POP = { ok: ["done", "bi-check-circle-fill"], err: ["Alert", "bi-exclamation-triangle-fill"], inf: ["Notification", "bi-bell-fill"], note: ["Message from the manager", "bi-envelope-paper-heart-fill"] };
var popQ = [];
var popBusy = false;
function showPop(text2, o = {}) {
  const type = o.type || "inf", modal = !!o.modal;
  if (modal) {
    popQ.push({ text: text2, o });
    if (!popBusy) nextPop();
    return;
  }
  document.querySelectorAll(".note-bg.tpop").forEach((x) => x.remove());
  mountPop(text2, o, () => {
  });
}
function nextPop() {
  const n = popQ.shift();
  if (!n) {
    popBusy = false;
    return;
  }
  popBusy = true;
  mountPop(n.text, n.o, nextPop);
}
function mountPop(text2, o, after) {
  const type = o.type || "inf", modal = !!o.modal, P = POP[type] || POP.inf;
  const bg = document.createElement("div");
  bg.className = "note-bg " + (modal ? "mpop" : "tpop") + " t-" + type;
  bg.innerHTML = `<div class="note-box" role="alert"><div class="note-ic"><i class="bi ${P[1]}"></i></div><div class="note-from"></div><div class="note-text"></div><div class="note-bar"><i></i></div></div>`;
  bg.querySelector(".note-from").textContent = o.head || P[0];
  bg.querySelector(".note-text").textContent = text2;
  translateTree(bg);
  const len = String(text2).length;
  const ms2 = modal ? Math.min(7e3, Math.max(3e3, 1750 + len * 45)) : Math.min(4500, Math.max((o.ms || 3500) / 2, 1300 + len * 30));
  bg.querySelector(".note-bar i").style.animationDuration = ms2 + "ms";
  document.body.appendChild(bg);
  let done = false;
  const close = () => {
    if (done) return;
    done = true;
    bg.classList.add("out");
    setTimeout(() => {
      bg.remove();
      after();
    }, 450);
  };
  bg.querySelector(".note-box").onclick = close;
  setTimeout(close, ms2);
}
function noteBox(text2, from) {
  showPop(text2, { type: "note", head: from, modal: true });
}
function openSheet(html, onMount) {
  const root = $("#sheet-root");
  const bg = document.createElement("div");
  bg.className = "sheet-bg";
  bg.innerHTML = `<section class="sheet" role="dialog" aria-modal="true"><div class="grab" aria-hidden="true"></div>${html}</section>`;
  const panel = $(".sheet", bg), heading = panel.querySelector("h5, h4");
  const xb = document.createElement("button");
  xb.type = "button";
  xb.className = "sheet-close";
  xb.setAttribute("data-close", "");
  xb.setAttribute("aria-label", "Close");
  xb.innerHTML = '<svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/></svg>';
  panel.classList.add("has-x");
  panel.insertBefore(xb, panel.firstChild);
  if (heading) {
    heading.id ||= `rep-sheet-${Math.random().toString(36).slice(2)}`;
    panel.setAttribute("aria-labelledby", heading.id);
  }
  const primary = panel.querySelector('#f-save,#df-save,#im-ok,#p-ok,[data-use],.work-request-form button[type="submit"]');
  if (primary) (primary.parentElement === panel ? primary : primary.parentElement).classList.add("rep-sheet-action");
  root.appendChild(bg);
  translateTree(bg);
  document.body.style.overflow = "hidden";
  const close = () => {
    bg.remove();
    if (!root.children.length) document.body.style.overflow = "";
  };
  bg.addEventListener("mousedown", (e) => {
    if (e.target === bg) close();
  });
  bg.addEventListener("click", (e) => {
    if (e.target.closest("[data-close]")) close();
  });
  onMount && onMount(panel, close);
  return close;
}
function confirmBox(message, okText = "Confirm", danger = false) {
  return new Promise((res) => {
    let done = false;
    const close = openSheet(
      `
      <div class="text-center mb-3"><i class="bi ${danger ? "bi-exclamation-triangle text-danger" : "bi-question-circle text-warning"}" style="font-size:2.4rem"></i></div>
      <p class="text-center fw-bold mb-4">${message}</p>
      <div class="d-flex gap-2"><button class="btn btn-soft flex-fill" data-close>Cancel</button>
      <button class="btn ${danger ? "btn-danger" : "btn-navy"} flex-fill" id="cb-ok">${okText}</button></div>`,
      (sh, cl) => {
        $("#cb-ok", sh).onclick = () => {
          done = true;
          cl();
          res(true);
        };
      }
    );
    const obs = new MutationObserver(() => {
      if (!document.body.contains($(".sheet-bg"))) {
        obs.disconnect();
        if (!done) res(false);
      }
    });
    obs.observe($("#sheet-root"), { childList: true });
  });
}
function skeleton(n = 4) {
  return Array.from({ length: n }, () => '<div class="skel"></div>').join("");
}
function empty(icon, text2) {
  return `<div class="empty"><i class="bi ${icon}"></i>${text2}</div>`;
}
function searchList(inp, getItems, onPick, { always = false, max = 60, emptyText = "No results", icon = "bi-person-badge", normalize: normalize2 = normText } = {}) {
  const panel = document.createElement("div");
  panel.className = "pl-box";
  panel.style.display = always ? "" : "none";
  inp.parentNode.insertBefore(panel, inp.nextSibling);
  const draw = () => {
    const q = normText(inp.value), all = getItems(), list = all.filter((x) => !q || normalize2(x).includes(q)).slice(0, max);
    panel.innerHTML = list.length ? list.map((x, i) => `<button type="button" class="pl-it" data-i="${i}"><i class="bi ${icon}"></i><span>${esc(x)}</span></button>`).join("") : `<div class="pl-empty">${all.length ? emptyText : "The list is empty"}</div>`;
    panel._list = list;
  };
  const show = () => {
    draw();
    panel.style.display = "";
  };
  inp.addEventListener("input", show);
  if (!always) {
    inp.addEventListener("focus", () => {
      show();
      setTimeout(() => {
        try {
          inp.scrollIntoView({ block: "center", behavior: "smooth" });
        } catch (e) {
        }
      }, 380);
    });
    inp.addEventListener("blur", () => setTimeout(() => {
      panel.style.display = "none";
    }, 180));
  }
  panel.addEventListener("pointerdown", (e) => e.preventDefault());
  panel.addEventListener("click", (e) => {
    const b = e.target.closest("[data-i]");
    if (!b) return;
    const v = panel._list[+b.dataset.i];
    if (v == null) return;
    onPick(v);
    if (!always) panel.style.display = "none";
  });
  if (always) draw();
  return { refresh: draw };
}

// shared-doctor-picker.js
var doctorPickerHtml = (key, label = "Invitees") => `<fieldset class="doctor-picker" data-doctor-picker="${key}">
  <legend>${label}</legend>
  <label class="visually-hidden" for="${key}-search">Search doctors, pharmacies or areas</label>
  <input class="form-control" id="${key}-search" type="search" autocomplete="off" placeholder="Search name, pharmacy or area\u2026" data-doc-search>
  <div class="doctor-picker-results" data-doc-results></div>
  <div class="doctor-picker-count" role="status" data-doc-count></div>
  <div class="doctor-picker-selected" data-doc-selected></div>
</fieldset>`;
function mountDoctorPicker(host, doctors, { initialNames = [], limit = 150, onChange = () => {
} } = {}) {
  const search = host.querySelector("[data-doc-search]"), result = host.querySelector("[data-doc-results]");
  const count = host.querySelector("[data-doc-count]"), selectedList = host.querySelector("[data-doc-selected]");
  const rows = Array.from(doctors).filter((d) => d.id && d.name).sort((a, b) => a.name.localeCompare(b.name)).map((d, key) => ({
    key,
    name: d.name,
    area: d.area,
    search: [d.name, d.area, d.pharmacy, d.facility, d.address].map(normText).join(" ")
  }));
  const selected = /* @__PURE__ */ new Map();
  for (const name of initialNames) {
    const matches = rows.filter((r) => r.name === name);
    const row = matches.length === 1 && !selected.has(matches[0].key) ? matches[0] : { name, key: `saved-${selected.size}` };
    selected.set(row.key, row);
  }
  const values = () => [...selected.values()];
  const renderSelection = () => {
    count.textContent = `${selected.size} selected${selected.size >= limit ? ` \xB7 limit ${limit}` : ""}`;
    selectedList.innerHTML = values().map((r) => `<button type="button" data-doc-remove="${r.key}" class="doctor-picker-chip" aria-label="Remove ${esc(r.name)}${r.area ? `, ${esc(r.area)}` : ""}">${esc(r.name)}${r.area ? `<small>${esc(r.area)}</small>` : ""}<span aria-hidden="true">\xD7</span></button>`).join("");
    for (const check of result.querySelectorAll("[data-doc-key]")) {
      check.checked = selected.has(Number(check.dataset.docKey));
      check.disabled = !check.checked && selected.size >= limit;
    }
    onChange(values());
  };
  const renderResults = () => {
    const q = normText(search.value), visible = rows.filter((r) => !q || r.search.includes(q));
    result.innerHTML = visible.map((r) => `<label class="doctor-picker-row"><input type="checkbox" data-doc-key="${r.key}"${selected.has(r.key) ? " checked" : selected.size >= limit ? " disabled" : ""}><span>${esc(r.name)}${r.area ? `<small>${esc(r.area)}</small>` : ""}</span></label>`).join("") || `<p class="doctor-picker-empty">${rows.length ? "No matches" : "No doctors available"}</p>`;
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
    if (input.checked && selected.size < limit) selected.set(key, rows[key]);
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
var once2 = (key, fn) => {
  if (!pending[key]) pending[key] = fn().catch(() => false);
  return pending[key];
};
var ensureXlsx = () => window.XLSX ? Promise.resolve(true) : once2("xlsx", () => script(LOCAL.xlsx).catch(() => script(CDN.xlsx)));
var ensureLeaflet = () => {
  if (window.L) return Promise.resolve(true);
  css(LOCAL.leafletCss);
  return once2("leaflet", () => script(LOCAL.leaflet).catch(() => script(CDN.leaflet)));
};

// rep-work-requests.js
var WORK_FORMS = [["leave", "Leaves"], ["timeoff", "Time Off Territory"], ["expense", "Expenses"], ["carexpense", "Car Expenses"], ["crequest", "Customer Request"], ["event", "Events"]];
var pick = (id, label, opts, attrs = "") => control(id, label, `<select class="form-select" id="${id}" ${attrs}>${opts}</select>`);
var options = (values) => values.map((x) => `<option>${esc(x)}</option>`).join("");
var control = (id, label, html) => `<div class="wf-field"><label class="form-label mb-1" for="${id}">${label}</label>${html}</div>`;
var text = (id, label, opts = "") => control(id, label, `<input class="form-control" id="${id}" ${opts}>`);
var date = (id, label, def = "") => text(id, label, `type="date" value="${def}" required`);
var money = (id, label, req = "") => text(id, label, `type="number" min="0" max="99999999" step="0.01" ${req}`);
var point = (id, label) => control(id, label, `<div class="d-flex gap-2"><input class="form-control" id="${id}" required readonly><button type="button" class="btn btn-soft" data-map-point="${id}">Map</button></div>`);
var fixedDate = (id, label, def = "") => control(id, label, `<input class="form-control" id="${id}" type="date" value="${def}" readonly aria-readonly="true"><small class="text-secondary" style="font-size:.72rem">Set to today automatically</small>`);
function requestDoc(kind, { rep, uid, repId, values, attachments = [], customer = null, invitees = [] }) {
  const v = values || {};
  const rec = {
    // v2.89: الكود اللي في السجل بالحرف (مش الشكل المعروض) — القواعد بتقارنه بكود users بالحرف
    kind,
    repId,
    code: String(rep.rawCode || rep.code || ""),
    employeeName: rep.name,
    createdBy: uid,
    createdAt: (0, shared_fb_exports.serverTimestamp)(),
    description: v.description || "",
    attachments,
    // v2.77: مدير المندوب مع الطلب — المشرف بيقرا طلبات فريقه بالقيمة دي (اختياري في القواعد)
    managerId: String(rep.managerId || "")
  };
  if (["leave", "timeoff", "expense"].includes(kind)) rec.status = "pending";
  if (kind === "leave" || kind === "timeoff") Object.assign(rec, { type: v.type, from: v.start, to: v.end, startShift: v.startShift, endShift: v.endShift });
  if (kind === "expense") Object.assign(rec, { date: v.date, type: v.type, amount: Number(v.cost) });
  if (kind === "carexpense") {
    Object.assign(rec, { date: v.date, from: v.from, to: v.to, km: Number(v.km), amount: Number(v.cost) });
    const fp = pointOf(v.from), tp2 = pointOf(v.to);
    if (fp) Object.assign(rec, { fromLat: fp.lat, fromLng: fp.lng });
    if (tp2) Object.assign(rec, { toLat: tp2.lat, toLng: tp2.lng });
  }
  if (kind === "crequest") Object.assign(rec, { date: v.date, type: v.type, customerId: customer.id, customerName: customer.name, mobile: v.mobile, targetDate: v.target, amount: Number(v.cost) });
  if (kind === "event") Object.assign(rec, { date: v.date, title: v.title, type: v.type, eventDate: v.target, timeFrom: v.time, venue: v.venue, invitees: invitees.map((d) => d.name), inviteeCount: invitees.length, costPerDoctor: Number(v.per), amount: Number(v.cost) });
  return rec;
}
function compatRequestDoc(rec) {
  const out = { ...rec };
  let changed = false;
  for (const k of ["managerId", "fromLat", "fromLng", "toLat", "toLng", "fromName", "toName"]) if (k in out) {
    delete out[k];
    changed = true;
  }
  return changed ? out : null;
}
var RULES_MSG = "The server refused this request. Tell the admin that the server permissions of the latest build are not published yet.";
async function submitRequest(rec, attempt = {}) {
  const ref = attempt.ref || (attempt.ref = (0, shared_fb_exports.doc)((0, shared_fb_exports.collection)(db, REQUEST_COLLECTION)));
  return confirmServerSave(attempt, async () => {
    if (!attempt.written) {
      try {
        await wqSet(ref, rec);
      } catch (e) {
        const compat = /permission-denied/i.test(String(e && e.code || "")) ? compatRequestDoc(rec) : null;
        if (!compat) throw e;
        await wqSet(ref, compat);
      }
      attempt.written = true;
    }
    let back = null;
    if (!wqOffline()) try {
      back = await (0, shared_fb_exports.getDocFromServer)(ref);
    } catch (e) {
      const code = String(e && e.code || "");
      if (/unavailable|deadline-exceeded|network-request-failed|offline/i.test(code)) {
        const w = new Error("The server has not confirmed this request. Keep this form open and check your connection.");
        w.code = "offline-pending";
        throw w;
      }
      throw e;
    }
    if (!wqOffline() && (!back || !back.exists() || back.metadata.hasPendingWrites)) {
      const e = new Error("The server did not keep this request.");
      e.code = "permission-denied";
      throw e;
    }
  });
}
var BASE_KEYS = ["kind", "repId", "code", "employeeName", "createdBy", "createdAt", "description", "attachments", "managerId"];
var KIND_KEYS = {
  leave: ["status", "type", "from", "to", "startShift", "endShift"],
  timeoff: ["status", "type", "from", "to", "startShift", "endShift"],
  expense: ["status", "date", "type", "amount"],
  carexpense: ["date", "from", "to", "km", "amount", "fromLat", "fromLng", "toLat", "toLng", "fromName", "toName"],
  crequest: ["date", "type", "customerId", "customerName", "mobile", "targetDate", "amount"],
  event: ["date", "title", "type", "eventDate", "timeFrom", "venue", "invitees", "inviteeCount", "costPerDoctor", "amount"]
};
function extraKeys(rec) {
  if (!rec) return [];
  const allowed = new Set(BASE_KEYS.concat(KIND_KEYS[String(rec.kind || "")] || []));
  return Object.keys(rec).filter((k) => !allowed.has(k));
}
async function requestProblems(rec) {
  const problems = [];
  const extra = extraKeys(rec);
  if (extra.length) problems.push("The server does not accept these fields in this request: " + extra.join(", ") + ".");
  try {
    if (!state.uid) return ["This login is not ready yet. Sign in again."];
    const p = await (0, shared_fb_exports.getDoc)((0, shared_fb_exports.doc)(db, "profiles", state.uid));
    if (!p.exists()) return ["The login has no profile document (profiles/" + state.uid + ")."];
    const pd = p.data() || {};
    const role = String(pd.role == null ? "" : pd.role).trim().toLowerCase();
    if (role !== "rep") problems.push(`The profile role is "${pd.role}" instead of rep.`);
    const rid = pd.repId;
    if (!rid) {
      problems.push("The profile has no repId, so the request cannot be tied to a rep record.");
      return problems;
    }
    if (String(rec.repId) !== String(rid)) problems.push(`The request is for rep ${rec.repId} but the profile points at ${rid}.`);
    const u = await (0, shared_fb_exports.getDoc)((0, shared_fb_exports.doc)(db, "users", rid));
    if (!u.exists()) {
      problems.push(`The rep record users/${rid} does not exist.`);
      return problems;
    }
    const ud = u.data() || {};
    if (ud.status !== "active") problems.push(`The rep record status is "${ud.status}", not active.`);
    if (String(ud.code == null ? "" : ud.code).toLowerCase() !== String(rec.code == null ? "" : rec.code).toLowerCase())
      problems.push(`The code does not match: record "${ud.code}" vs request "${rec.code}".`);
    if (String(ud.name || "") !== String(rec.employeeName || ""))
      problems.push(`The name does not match: record "${ud.name}" vs request "${rec.employeeName}".`);
  } catch (e) {
    problems.push("The check itself failed (" + (e && (e.code || e.message) || e) + ").");
  }
  return problems;
}
async function rulesAreCurrent() {
  try {
    await wqSet((0, shared_fb_exports.doc)(db, "ruleProbe", state.uid), { v: APP_BUILD, at: (0, shared_fb_exports.serverTimestamp)() });
    try {
      await wqDel2((0, shared_fb_exports.doc)(db, "ruleProbe", state.uid));
    } catch (e) {
    }
    return true;
  } catch (e) {
    return false;
  }
}
function logRefused(rec, e) {
  try {
    const safe = { ...rec };
    if (Array.isArray(safe.attachments)) safe.attachments = safe.attachments.map((a) => ({ name: a && a.name, type: a && a.type, size: a && a.size }));
    console.error("request refused", { code: e && e.code || "", message: e && e.message || "", doc: safe });
  } catch (x) {
  }
}
function openWorkRequest(kind, enabled = () => true) {
  const name = WORK_FORMS.find(([k]) => k === kind)?.[1];
  if (!name || !state.uid || !state.repId || !enabled()) return;
  const today2 = dayKeyOf();
  const doctors = [...state.doctors.values()].sort((a, b) => a.name.localeCompare(b.name));
  const doctorOptions = doctors.map((d) => `<option value="${esc(d.id)}">${esc(d.name)}${d.area ? ` (${esc(d.area)})` : ""}</option>`).join("");
  const desc = control("wr-desc", "Description", '<textarea class="form-control" id="wr-desc" rows="2" maxlength="600"></textarea>');
  const files = control("wr-files", ["carexpense", "event"].includes(kind) ? "Attachment" : "Attachments", `<input class="form-control" type="file" id="wr-files" ${["carexpense", "event"].includes(kind) ? "" : "multiple"} accept="image/jpeg,image/png,image/webp,application/pdf"><small class="text-secondary">${["carexpense", "event"].includes(kind) ? "A photo or a PDF, up to 225 KiB (photos are resized automatically)." : "Up to 3 files: photos or PDFs, 225 KiB each (photos are resized automatically)."}</small><small class="d-block mt-1" id="wr-file-status" role="status"></small>`);
  const absence = kind === "leave" || kind === "timeoff";
  let fields;
  const leaveTypeOptions = () => {
    const names = leaveTypesOf(state.branding, "rep");
    const year = String(today2).slice(0, 4);
    return names.map((n) => {
      const days = leaveTypeDays(state.branding, n);
      if (!(days > 0)) return `<option value="${esc(n)}">${esc(n)}</option>`;
      const usedT = (state.requests || []).filter((r) => r.kind === "leave" && String(r.status) === "approved" && String(r.from || "").slice(0, 4) === year && String(r.type || "").trim() === n).reduce((t2, r) => t2 + leaveDays(r), 0);
      const left = Math.max(0, Math.round((days - usedT) * 10) / 10);
      return `<option value="${esc(n)}">${esc(n)} \u2014 ${left} of ${days} left</option>`;
    }).join("");
  };
  if (absence) fields = pick("wr-type", "Type *", kind === "leave" ? leaveTypeOptions() : options(TIME_TYPES)) + desc + `<div class="work-pair">${date("wr-start", "Start Date *", today2)}${date("wr-end", "End Date *", today2)}${pick("wr-ss", "Start shift", options(["AM", "PM"]))}${pick("wr-es", "End shift", options(["AM", "PM"]))}</div>`;
  if (kind === "expense") fields = date("wr-date", "Date *", today2) + pick("wr-type", "Type *", options(EXPENSE_TYPES)) + desc + money("wr-cost", "Amount (EGP) *", "required");
  if (kind === "carexpense") fields = date("wr-date", "Date *", today2) + desc + point("wr-from", "From *") + `<p class="small mb-2" id="wr-from-name" dir="ltr"></p>` + point("wr-to", "To *") + `<p class="small mb-2" id="wr-to-name" dir="ltr"></p>` + text("wr-km", "Distance (km) *", 'type="number" min="0" max="999999" step="0.01" required readonly') + money("wr-cost", "Total Cost (EGP) *", "required readonly") + `<p class="small text-secondary mb-2" id="wr-rate-note"></p>`;
  if (kind === "crequest") fields = fixedDate("wr-date", "Customer Request Date *", today2) + `<div class="wf-field"><label class="form-label mb-1" for="wr-cust">Customer Name *</label><input class="form-control" id="wr-cust" type="search" autocomplete="off" placeholder="Search by name or brick"><input type="hidden" id="wr-doctor"><div id="wr-cust-list" class="doc-pick-list"></div></div>` + pick("wr-type", "Type *", options(REQUEST_TYPES)) + text("wr-mobile", "Mobile *", 'type="tel" maxlength="40" required') + desc + date("wr-target", "Target Date *") + money("wr-cost", "Budgetary Cost (EGP) *", "required");
  if (kind === "event") fields = fixedDate("wr-date", "Date *", today2) + text("wr-title", "Title *", 'required maxlength="160"') + pick("wr-type", "Type *", options(EVENT_TYPES)) + fixedDate("wr-target", "Event Date *", today2) + text("wr-time", "Event Time *", 'type="time" required') + desc + text("wr-venue", "Venue *", 'maxlength="160" required') + doctorPickerHtml("wr-invitees") + text("wr-count", "Number of invitees", 'value="0" readonly') + money("wr-per", "Cost per Doctor (EGP)") + money("wr-cost", "Total Cost (EGP)", "readonly");
  let balanceCard = "";
  if (kind === "leave") {
    balanceCard = leaveBalanceCard(state.branding, leaveBalanceValue(), state.requests, String(today2).slice(0, 4), { id: "wr-balance" });
  }
  fields = (fields || "").replace(/<(input|select|textarea)(?![^>]*\brequired\b)(?![^>]*type="(?:search|file|checkbox|radio|hidden)")/g, "<$1 required");
  openSheet(`<h5 class="mb-3">${name}</h5>${balanceCard}<form class="work-request-form">${fields}${files}<div id="wr-msg" role="alert" class="mb-2"></div><div class="d-flex gap-2"><button type="button" class="btn btn-soft flex-fill" data-close>Cancel</button><button class="btn btn-gold flex-fill" type="submit">Submit</button></div></form>`, (sheet, close) => {
    const form = $("form", sheet);
    const val = (id) => $(`#wr-${id}`, form)?.value.trim() || "";
    let invitees;
    if (kind === "event") {
      const compute = (rows) => {
        $("#wr-count", form).value = rows.length;
        $("#wr-cost", form).value = (rows.length * Number(val("per"))).toFixed(2);
      };
      invitees = mountDoctorPicker($("[data-doctor-picker]", form), doctors, { onChange: compute });
      $("#wr-per", form).oninput = () => compute(invitees.values());
    }
    const selected = () => invitees?.values() || [];
    if (kind === "leave" || kind === "timeoff") $("#wr-es", form).value = "PM";
    let recalcCar = () => {
    };
    const carNames = { from: "", to: "" };
    if (kind === "carexpense") {
      const rate = Number(state.branding && state.branding.kmRate ? state.branding.kmRate : 0);
      const note = $("#wr-rate-note", form);
      if (note) note.textContent = rate > 0 ? `Rate: ${rate} EGP per km (set by the admin). Distance and cost are calculated from the map points.` : "No rate per km is set yet. Ask the admin to set it in Settings, then the cost is calculated automatically.";
      recalcCar = () => {
        const f = pointOf(val("from")), t2 = pointOf(val("to"));
        const kmEl = $("#wr-km", form), costEl = $("#wr-cost", form);
        if (!f || !t2) {
          if (kmEl) kmEl.value = "";
          if (costEl) costEl.value = "";
          return;
        }
        const km = haversine(f.lat, f.lng, t2.lat, t2.lng) / 1e3;
        if (kmEl) kmEl.value = km.toFixed(2);
        if (costEl) costEl.value = (km * rate).toFixed(2);
        placeName2(f.lat, f.lng).then((n) => {
          carNames.from = n || "";
          const el = $("#wr-from-name", form);
          if (el && n) el.textContent = "From: " + n;
        });
        placeName2(t2.lat, t2.lng).then((n) => {
          carNames.to = n || "";
          const el = $("#wr-to-name", form);
          if (el && n) el.textContent = "To: " + n;
        });
      };
      recalcCar();
    }
    if (kind === "crequest") {
      const qEl = $("#wr-cust", form), listEl = $("#wr-cust-list", form), hid = $("#wr-doctor", form);
      const draw = () => {
        if (!qEl.isConnected) {
          try {
            unDraw();
          } catch (e) {
          }
          return;
        }
        const all = [...state.doctors.values()];
        const q = normText(qEl.value);
        const rows = all.filter((d) => !q || normText(d.name).includes(q) || normText(d.brick).includes(q) || normText(d.area).includes(q)).slice(0, 60);
        listEl.innerHTML = !all.length ? `<div class="small text-secondary p-2">No customers are assigned to you yet. Ask the admin to assign doctors to you.</div>` : rows.length ? rows.map((d) => `<button type="button" class="vitem" data-pick="${esc(d.id)}"><div class="t"><b>${esc(d.name)}</b><small>${esc(d.brick || "")}${d.brick && d.area ? " \xB7 " : ""}${esc(d.area || "")}</small></div></button>`).join("") : `<div class="small text-secondary p-2">No customer matches "${esc(qEl.value)}".</div>`;
      };
      let unDraw = () => {
      };
      qEl.oninput = draw;
      draw();
      try {
        unDraw = subscribe(draw);
      } catch (e) {
        unDraw = () => {
        };
      }
      listEl.onclick = (e) => {
        const b = e.target.closest("[data-pick]");
        if (!b) return;
        const d = state.doctors.get(b.dataset.pick);
        if (!d) return;
        hid.value = d.id;
        qEl.value = d.name;
        const mob = $("#wr-mobile", form);
        if (mob && !mob.value) mob.value = d.phone || "";
        listEl.innerHTML = `<div class="small" style="color:var(--ok)">Selected: ${esc(d.name)}</div>`;
      };
    }
    form.querySelectorAll("[data-map-point]").forEach((b) => b.onclick = () => {
      const input = $(`#${b.dataset.mapPoint}`, form);
      openExpensePoint(b.dataset.mapPoint === "wr-from" ? "trip start" : "trip end", input.value, (value) => {
        input.value = value;
        recalcCar();
      });
    });
    const fileInput = $("#wr-files", form), fileStatus = $("#wr-file-status", form);
    let preparation = Promise.resolve([]);
    fileInput.onchange = () => {
      fileStatus.textContent = fileInput.files.length ? "Preparing attachments\u2026" : "";
      const ticket = readRequestFiles(fileInput);
      preparation = ticket;
      ticket.then((files2) => {
        if (ticket === preparation) fileStatus.textContent = files2.map((f) => `${f.name}: ${Math.ceil(f.size / 1024)} KiB ready`).join(" \xB7 ");
      }, (e) => {
        if (ticket === preparation) fileStatus.textContent = e.message;
      });
    };
    form.onsubmit = async (event) => {
      event.preventDefault();
      if (!enabled()) {
        close();
        return toast2("This section is no longer available.", "err");
      }
      const submit = form.querySelector('[type="submit"]');
      let lastRec = null;
      const saveAttempt = {};
      if (!state.uid || !state.repId || !state.rep || submit.disabled) return toast2("Sign in again to continue.", "err");
      if (absence && (val("start") > val("end") || val("start") === val("end") && val("ss") === "PM" && val("es") === "AM")) return toast2("End must not be before start.", "err");
      if (kind === "carexpense" && (!val("from") || !val("to"))) return toast2("Select both trip points on the map.", "err");
      if (kind === "carexpense" && !(Number(val("km")) > 0)) return toast2("Choose the two points on the map so the distance can be calculated.", "err");
      const customer = state.doctors.get(val("doctor"));
      if (kind === "crequest" && !customer) return toast2("Choose the customer from the list (search by name or brick).", "err");
      if (kind === "crequest" && !val("date")) return toast2("Date is required.", "err");
      if (kind === "crequest" && !val("type")) return toast2("Type is required.", "err");
      if (kind === "crequest" && !val("mobile")) return toast2("Mobile is required.", "err");
      if (kind === "crequest" && !val("desc")) return toast2("Description is required.", "err");
      if (kind === "crequest" && !val("target")) return toast2("Target date is required.", "err");
      if (kind === "crequest" && !(Number(val("cost")) > 0)) return toast2("Budgetary cost is required.", "err");
      if (kind === "event" && !val("title")) return toast2("Enter the title.", "err");
      if (kind === "event" && Number(val("cost")) > 99999999) return toast2("Total cost exceeds the allowed amount.", "err");
      if (kind === "event" && selected().length > 150) return toast2("Select 150 invitees or fewer.", "err");
      const missingField = firstEmptyField(form);
      if (missingField) return toast2(`Fill in: ${missingField}`, "err");
      const rep = state.rep, uid = state.uid, repId = state.repId;
      submit.disabled = true;
      try {
        let selection = preparation;
        let attachments = await selection;
        while (preparation !== selection) {
          selection = preparation;
          attachments = await selection;
        }
        if (!enabled()) throw new Error("This section is no longer available.");
        if (uid !== state.uid || repId !== state.repId) throw new Error("Sign in again before submitting.");
        const values = {
          date: kind === "crequest" ? dayKeyOf() : val("date"),
          start: val("start"),
          end: val("end"),
          description: val("desc"),
          type: val("type"),
          startShift: val("ss"),
          endShift: val("es"),
          cost: val("cost"),
          km: val("km"),
          from: val("from"),
          to: val("to"),
          mobile: val("mobile"),
          target: val("target"),
          title: val("title"),
          time: val("time"),
          venue: val("venue"),
          per: val("per")
        };
        const rec = requestDoc(kind, { rep, uid, repId, values, attachments, customer, invitees: selected() });
        if (kind === "carexpense") {
          if (carNames.from) rec.fromName = carNames.from;
          if (carNames.to) rec.toName = carNames.to;
        }
        lastRec = rec;
        await submitRequest(rec, saveAttempt);
        close();
        toast2(attachments.length ? `Submitted \xB7 ${attachments.map((f) => `${Math.ceil(f.size / 1024)} KiB`).join(" + ")} attached` : "Submitted", "ok");
      } catch (e) {
        submit.disabled = false;
        const offlinePending = String(e && e.code || "") === "offline-pending";
        const denied = !offlinePending && /permission-denied/i.test(String(e && e.code || ""));
        let msg = offlinePending ? String(e && e.message || "The server has not confirmed this request.") : denied ? RULES_MSG : authErrorText(e);
        if (denied) {
          logRefused(lastRec, e);
          const problems = await requestProblems(lastRec);
          const current = problems.length ? false : await rulesAreCurrent();
          if (problems.length) msg = "This request was refused by the server. What the app can check: " + problems.join(" ") + " Ask the manager to fix the record above.";
          else if (!current) msg = "This request was refused by the server, and everything the app can check is correct. The server permissions are older than this build (" + APP_BUILD + "). Ask the admin to publish the permissions file of build " + APP_BUILD + ", then submit again.";
          else msg = "The server refused this request even though the published rules are current and every field the app checks is correct. Send this message to the admin: refused with " + (e && e.code || "no code") + ".";
        }
        const box = $("#wr-msg", sheet);
        if (box && box.isConnected) box.innerHTML = `<div class="alert alert-danger py-2 mb-0 small">${esc(msg)}</div>`;
        toast2(denied ? "Request refused - see the message in the form" : msg, "err", 9e3);
      }
    };
  });
}
async function placeName2(lat, lng) {
  try {
    const r = await fetch(`https://nominatim.openstreetmap.org/reverse?format=jsonv2&zoom=16&lat=${lat}&lon=${lng}`, { headers: { Accept: "application/json" } });
    if (!r.ok) return "";
    const j = await r.json();
    return String(j.display_name || "").slice(0, 140);
  } catch (e) {
    return "";
  }
}
function openExpensePoint(title, previous, onPick) {
  openSheet(`<h5 class="mb-2">Choose ${title}</h5>
    <div class="wp-search">
      <div class="wp-search-row"><i class="bi bi-search" aria-hidden="true"></i><input id="wp-q" class="form-control" type="search" autocomplete="off" placeholder="Search a place or area (Arabic or English)" aria-label="Search a place"></div>
      <div id="wp-results" class="wp-results" role="listbox" aria-label="Search results"></div>
    </div>
    <div class="work-point-map" aria-label="Choose a map location"></div>
    <div class="work-point-meta">
      <div><div class="work-point-label">Point to save</div><output class="work-point-coords" data-point-coords dir="ltr">No point selected</output><p class="small mb-0" data-point-place></p></div>
      <button type="button" class="btn btn-soft work-point-locate" data-point-locate><i class="bi bi-crosshair" aria-hidden="true"></i> Use my location</button>
    </div>
    <div class="row g-2 mb-2">
      <div class="col-6"><label class="form-label small" for="wp-lat">Latitude</label><input class="form-control" id="wp-lat" inputmode="decimal" placeholder="27.257900"></div>
      <div class="col-6"><label class="form-label small" for="wp-lng">Longitude</label><input class="form-control" id="wp-lng" inputmode="decimal" placeholder="33.811600"></div>
    </div>
    <p class="small mb-2 work-point-status" role="status" data-point-help>Finding your location\u2026</p>
    <p class="small mb-2 work-point-status" role="status" data-point-tiles hidden>Map tiles could not load. Check your connection before choosing a point visually.</p>
    <div class="d-flex gap-2"><button type="button" class="btn btn-soft flex-fill" data-close>Cancel</button><button type="button" class="btn btn-gold flex-fill" disabled data-use>Use point</button></div>`, (sheet, close) => {
    const box = $(".work-point-map", sheet), help = $("[data-point-help]", sheet), coords = $("[data-point-coords]", sheet);
    const placeEl = $("[data-point-place]", sheet);
    let placeReq = 0;
    const showPlace = () => {
      if (!placeEl) return;
      if (!selected) {
        placeEl.textContent = "";
        return;
      }
      const id = ++placeReq, at = selected;
      placeEl.textContent = "Reading the place name\u2026";
      placeName2(at[0], at[1]).then((n) => {
        if (id === placeReq) placeEl.textContent = n || `Point at ${at[0].toFixed(5)}, ${at[1].toFixed(5)}`;
      });
    };
    const locateButton = $("[data-point-locate]", sheet), use = $("[data-use]", sheet), mapStatus = $("[data-point-tiles]", sheet);
    const [lat, lng] = previous.split(",").map((v) => v.trim() === "" ? NaN : Number(v));
    let selected = previous && Number.isFinite(lat) && Math.abs(lat) <= 90 && Number.isFinite(lng) && Math.abs(lng) <= 180 ? [lat, lng] : null;
    let map, L, pin, accuracyCircle, gpsDot, fix, deadline, request = 0, manual = 0, mapError = false, manualAtFix = 0, centerOnFix = false;
    const pinText = "Tap the map or drag the pin to adjust.";
    let mapStyle = { visit: "circle", color: "#1755af" };
    const pointIcon = () => {
      const color = mapStyle.color;
      const glyph = mapStyle.visit === "diamond" ? '<path d="M17 2 33 18 17 35 1 18Z"/>' : mapStyle.visit === "rounded" ? '<rect x="2" y="2" width="30" height="32" rx="7"/>' : '<circle cx="17" cy="18" r="15"/>';
      return L.divIcon({ className: "work-point-marker", iconSize: [34, 36], iconAnchor: [17, 18], html: `<svg viewBox="0 0 34 36" width="34" height="36" aria-hidden="true"><g fill="${color}" stroke="#fff" stroke-width="2">${glyph}</g><circle cx="17" cy="18" r="4" fill="#fff"/></svg>` });
    };
    const latIn = $("#wp-lat", sheet), lngIn = $("#wp-lng", sheet);
    const qIn = $("#wp-q", sheet), resBox = $("#wp-results", sheet);
    let searchTimer = null, searchReq = 0, searchCtl = null;
    const closeResults = () => {
      if (resBox) {
        resBox.innerHTML = "";
        resBox.style.display = "none";
      }
    };
    const runSearch = async (text2) => {
      const q = String(text2 || "").trim();
      if (q.length < 3) {
        closeResults();
        return;
      }
      const id = ++searchReq;
      try {
        if (searchCtl) searchCtl.abort();
      } catch (e) {
      }
      searchCtl = typeof AbortController !== "undefined" ? new AbortController() : null;
      if (resBox) {
        resBox.style.display = "block";
        resBox.innerHTML = `<div class="wp-res-item muted">Searching\u2026</div>`;
      }
      try {
        const url = `https://nominatim.openstreetmap.org/search?format=jsonv2&limit=6&accept-language=ar,en&q=${encodeURIComponent(q)}`;
        const r = await fetch(url, { headers: { Accept: "application/json" }, signal: searchCtl ? searchCtl.signal : void 0 });
        if (!r.ok) throw new Error("search failed");
        const list = await r.json();
        if (id !== searchReq || !resBox || !resBox.isConnected) return;
        if (!Array.isArray(list) || !list.length) {
          resBox.innerHTML = `<div class="wp-res-item muted">No place matches "${esc(q)}".</div>`;
          return;
        }
        resBox.innerHTML = list.map((it) => {
          const a = Number(it.lat), o = Number(it.lon);
          return `<button type="button" class="wp-res-item" data-lat="${a}" data-lng="${o}" data-name="${esc(String(it.display_name || "").slice(0, 140))}"><i class="bi bi-geo-alt"></i><span>${esc(String(it.display_name || "").slice(0, 90))}</span></button>`;
        }).join("");
      } catch (e) {
        if (id !== searchReq || !resBox || !resBox.isConnected) return;
        resBox.innerHTML = `<div class="wp-res-item muted">Search did not work. Check the connection, or pick the point on the map.</div>`;
      }
    };
    if (qIn) {
      qIn.addEventListener("input", () => {
        clearTimeout(searchTimer);
        searchTimer = setTimeout(() => runSearch(qIn.value), 450);
      });
      qIn.addEventListener("keydown", (e) => {
        if (e.key === "Enter") {
          e.preventDefault();
          clearTimeout(searchTimer);
          runSearch(qIn.value);
        }
      });
    }
    if (resBox) resBox.addEventListener("click", (e) => {
      const b = e.target.closest("[data-lat]");
      if (!b) return;
      const a = Number(b.dataset.lat), o = Number(b.dataset.lng);
      if (!Number.isFinite(a) || !Number.isFinite(o)) return;
      selected = [a, o];
      try {
        if (placeEl) placeEl.textContent = b.dataset.name || "";
      } catch (x) {
      }
      closeResults();
      onPick(selected.map((n) => n.toFixed(6)).join(", "));
      close();
    });
    const renderSelected = () => {
      coords.textContent = selected ? selected.map((n) => n.toFixed(6)).join(", ") : "No point selected";
      use.disabled = !selected;
      showPlace();
      if (selected && latIn && lngIn) {
        latIn.value = selected[0].toFixed(6);
        lngIn.value = selected[1].toFixed(6);
      }
      if (!map || !selected) return;
      if (pin) {
        pin.setLatLng(selected);
        return;
      }
      pin = L.marker(selected, { icon: pointIcon(), draggable: true, title: "Selected point", alt: "Selected point", zIndexOffset: 500 }).addTo(map);
      pin.on("dragend", () => updateFromMap(pin.getLatLng()));
    };
    const updateFromMap = (ll) => {
      const p = ll.wrap();
      manual++;
      selected = [p.lat, p.lng];
      renderSelected();
    };
    const renderFix = (center = false) => {
      if (!map || !fix) return;
      const [a, o, radius] = fix;
      if (accuracyCircle) accuracyCircle.remove();
      if (gpsDot) gpsDot.remove();
      if (radius > 0) accuracyCircle = L.circle([a, o], { radius, color: "#125BC4", fillColor: "#4389EB", weight: 2, fillOpacity: 0.18, interactive: false }).addTo(map);
      gpsDot = L.circleMarker([a, o], { radius: 5, color: "#fff", weight: 2, fillColor: "#125BC4", fillOpacity: 1, interactive: false }).addTo(map);
      if (center) map.setView([a, o], radius > 250 ? 15 : 17, { animate: false });
    };
    const locate = (explicit = false) => {
      clearTimeout(deadline);
      const id = ++request, editedAtStart = manual;
      locateButton.disabled = true;
      help.textContent = "Finding your location\u2026";
      const finish2 = (p, error) => {
        if (!box.isConnected || id !== request) return;
        request++;
        clearTimeout(deadline);
        locateButton.disabled = false;
        if (!p) {
          help.textContent = `${error === 1 ? "Location permission is off. Allow location for this app or site, then retry." : "Could not get your location. Turn on Location and retry."}${mapError ? "" : " You can also select a point on the map."}`;
          return;
        }
        const { latitude: a, longitude: o, accuracy } = p.coords;
        fix = [a, o, Number.isFinite(accuracy) && accuracy > 0 ? accuracy : 0];
        const untouched = manual === editedAtStart;
        manualAtFix = manual;
        centerOnFix = untouched && (!previous || explicit);
        if (untouched && (!selected || explicit)) selected = [a, o];
        renderFix(centerOnFix);
        renderSelected();
        const metres = fix[2] > 0 ? ` (\xB1${Math.max(1, Math.round(fix[2]))} m)` : "";
        help.textContent = `Current location found${metres}.${mapError ? "" : ` ${pinText}`}`;
      };
      if (!navigator.geolocation) {
        finish2(null, 2);
        return;
      }
      deadline = setTimeout(() => finish2(null, 3), 8500);
      try {
        navigator.geolocation.getCurrentPosition((p) => finish2(p), (e) => finish2(null, e.code), { enableHighAccuracy: true, maximumAge: 0, timeout: 8e3 });
      } catch (e) {
        finish2(null, 2);
      }
    };
    const cleanup = new MutationObserver(() => {
      if (!box.isConnected) {
        cleanup.disconnect();
        clearTimeout(deadline);
        map?.remove();
      }
    });
    cleanup.observe(sheet.parentElement.parentElement, { childList: true });
    const readManual = () => {
      const a = latIn && latIn.value.trim() !== "" ? Number(latIn.value) : NaN;
      const o = lngIn && lngIn.value.trim() !== "" ? Number(lngIn.value) : NaN;
      if (!Number.isFinite(a) || !Number.isFinite(o) || Math.abs(a) > 90 || Math.abs(o) > 180) return;
      manual++;
      selected = [a, o];
      renderSelected();
      if (map) {
        map.setView(selected, Math.max(map.getZoom(), 15));
        if (pin) pin.setLatLng(selected);
      }
    };
    if (latIn) latIn.onchange = readManual;
    if (lngIn) lngIn.onchange = readManual;
    locateButton.onclick = () => locate(true);
    use.onclick = () => {
      if (selected) {
        onPick(selected.map((n) => n.toFixed(6)).join(", "));
        close();
      }
    };
    renderSelected();
    locate();
    ensureLeaflet().then((ready) => {
      if (!box.isConnected) return;
      if (!ready || !window.L) {
        mapError = true;
        mapStatus.hidden = false;
        mapStatus.textContent = "Map unavailable. If location is available, you can still use its coordinates.";
        return;
      }
      L = window.L;
      map = L.map(box, { scrollWheelZoom: false, maxZoom: 19 }).setView(selected || [26.7, 30.3], selected ? 17 : 6);
      setupMapStyle(L, map, sheet, {
        draw: (style) => {
          mapStyle = style;
          if (pin) pin.setIcon(pointIcon());
        },
        onError: (message) => {
          mapStatus.hidden = false;
          mapStatus.textContent = message || "Map tiles could not load. Check your connection.";
        },
        onReady: () => {
          mapStatus.hidden = true;
        }
      });
      map.on("click", (e) => updateFromMap(e.latlng));
      renderFix(centerOnFix && manual === manualAtFix);
      renderSelected();
      requestAnimationFrame(() => {
        if (box.isConnected) map.invalidateSize({ pan: false });
      });
    });
  });
}

// shared-theme.js
var KEY3 = "pt-theme";
function getPref() {
  try {
    return localStorage.getItem(KEY3) || "dark";
  } catch (e) {
    return "dark";
  }
}
function effective() {
  const p = getPref();
  return p === "auto" ? window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light" : p;
}
function applyTheme() {
  const t2 = effective(), h = document.documentElement;
  h.setAttribute("data-theme", t2);
  h.setAttribute("data-bs-theme", t2);
  const m = document.querySelector('meta[name="theme-color"]');
  if (m) m.setAttribute("content", t2 === "dark" ? "#0A1424" : "#0B1F3A");
  window.dispatchEvent(new Event("pt-theme"));
}
function setPref(p) {
  try {
    localStorage.setItem(KEY3, p);
  } catch (e) {
  }
  applyTheme();
}
applyTheme();
if (window.matchMedia) window.matchMedia("(prefers-color-scheme: dark)").addEventListener?.("change", () => {
  if (getPref() === "auto") applyTheme();
});

// rep-install.js
var inApp = () => {
  try {
    if (window.AndroidNative || window.SernovaTransport) return true;
    const ua = String(navigator.userAgent || "");
    if (/SernovaTrack\//i.test(ua)) return true;
    if (/;\s*wv\)/i.test(ua)) return true;
    if (/Android/i.test(ua) && /Version\/[\d.]+.*Chrome\//i.test(ua)) return true;
  } catch (e) {
  }
  return false;
};
try {
  if (!inApp()) window.addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault();
  });
} catch (e) {
}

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
function autoWidths(part) {
  const nc = part.headers.length;
  const longestWord = (str) => String(str || "").split(/\s+/).reduce((m, w2) => Math.max(m, w2.length), 0);
  const raw = part.headers.map((h, i) => {
    const vals = part.rows.slice(0, 120).map((r) => String(r[i] == null ? "" : r[i]));
    const avg = vals.length ? vals.reduce((a, v) => a + v.length, 0) / vals.length : 0;
    const word = vals.length ? Math.max(...vals.map(longestWord)) : 0;
    const hdrWord = longestWord(h);
    return Math.max(hdrWord * 1.4, word * 1.12, Math.min(avg, 24), 4);
  });
  const total = raw.reduce((a, b) => a + b, 0) || 1;
  let w = raw.map((v) => Math.max(5, v / total * 100));
  const sum = w.reduce((a, b) => a + b, 0);
  w = w.map((v) => v / sum * 100);
  const rounded = w.map((v) => Math.round(v * 10) / 10);
  const diff = Math.round((100 - rounded.reduce((a, b) => a + b, 0)) * 10) / 10;
  rounded[rounded.length - 1] = Math.round((rounded[rounded.length - 1] + diff) * 10) / 10;
  return rounded;
}
function tableHtml(part, widths) {
  const nc = part.headers.length;
  const useW = widths && widths.length === nc ? widths : autoWidths(part);
  const colgroup = `<colgroup>${useW.map((w) => `<col style="width:${w}%"></col>`).join("")}</colgroup>`;
  const kind = part.headers.map((h, i) => {
    const vals = part.rows.map((r) => String(r[i] == null ? "" : r[i]));
    if (vals.length && vals.every((v) => v === "" || v === "\u2014" || NUM.test(v.trim()))) return "n";
    const mx = Math.max(0, ...vals.map((v) => v.length));
    return mx <= 24 ? "nw" : "w";
  });
  const fmt = (c, k) => {
    const v = cell(c);
    return /\d/.test(v) && k !== "w" ? `<bdi>${v}</bdi>` : v;
  };
  const head = `<tr>${part.headers.map((h, i) => `<th${kind[i] === "n" ? ' class="n"' : ""}>${esc(tExact(h))}</th>`).join("")}</tr>`;
  const body = part.rows.length ? part.rows.map((rw) => `<tr>${rw.map((c, i) => `<td class="${kind[i]}">${fmt(c, kind[i])}</td>`).join("")}</tr>`).join("") : `<tr><td colspan="${nc}" style="text-align:center;color:#777">No data</td></tr>`;
  const cls = (nc >= 9 ? "pr-tbl pr-wide" : "pr-tbl") + " pr-fixed";
  return `<table class="${cls}">${colgroup}<thead>${head}</thead><tbody>${body}</tbody></table>`;
}
function printReport({ title, sub = "", meta = [], parts = [], brand = {}, note = "", landscape = false, page = "", dir = "", widths = null, lang = "", filter = "" }) {
  const partTitle = (p) => String(p && p.name || "").replace(/\s*\(\s*\d+\s*\)\s*$/, "").trim();
  const br = brand && brand.name ? brand : { name: "PharmaTrack", logo: "" };
  const root = ensureRoot();
  const wide = page ? page === "landscape" : landscape || parts.some((p) => p.headers && p.headers.length >= 9);
  let pageCss = document.getElementById("pr-page");
  if (!pageCss) {
    pageCss = document.createElement("style");
    pageCss.id = "pr-page";
    document.head.appendChild(pageCss);
  }
  let css2 = wide ? "@media print{@page{size:A4 landscape;margin:12mm}#print-root{width:100%!important;max-width:100%!important;margin:0 auto}body.printing #print-root.pr-fit{min-height:186mm;display:flex!important;flex-direction:column}#print-root.pr-fit .pr-foot{margin-top:auto}}" : "@media print{@page{size:A4 portrait;margin:12mm}#print-root{width:100%!important;max-width:100%!important;margin:0 auto}body.printing #print-root.pr-fit{min-height:273mm;display:flex!important;flex-direction:column}#print-root.pr-fit .pr-foot{margin-top:auto}}";
  const scoped = !!(page || dir || widths);
  if (scoped) css2 += "@media print{#print-root.pr-doc{width:100%!important;max-width:100%!important}body.printing #print-root.pr-doc.pr-fit{min-height:" + (wide ? "186mm" : "271mm") + "}}";
  if (dir === "ltr") css2 += "@media print{#print-root.pr-ltr{direction:ltr}#print-root.pr-ltr .pr-head,#print-root.pr-ltr .pr-id,#print-root.pr-ltr .pr-meta{direction:ltr;text-align:left}#print-root.pr-ltr h3{border-right:0;border-left:3px solid #000;padding-right:0;padding-left:8px;text-align:left}#print-root.pr-ltr .pr-tbl th,#print-root.pr-ltr .pr-tbl td{direction:ltr;text-align:left;unicode-bidi:plaintext}}";
  if (widths) css2 += "@media print{#print-root .pr-tbl.pr-fixed{table-layout:fixed;font-size:8.4pt}#print-root .pr-tbl.pr-fixed th,#print-root .pr-tbl.pr-fixed td{white-space:normal;overflow-wrap:anywhere;padding:4px 5px;vertical-align:top}}";
  pageCss.textContent = css2;
  const issued = fmtDateTime(/* @__PURE__ */ new Date());
  root.classList.toggle("pr-ltr", dir === "ltr");
  root.classList.toggle("pr-doc", !!(page || dir || widths));
  root.innerHTML = `
    <div class="pr-head" style="display:flex;align-items:center;gap:12px;border-bottom:2px solid #000;padding:0 0 8px;margin:0 0 14px">
      ${br.logo ? `<img class="pr-logo" src="${esc(br.logo)}" alt="Sernova" style="width:120px;max-width:120px;height:auto;display:block;flex:0 0 auto;align-self:center">` : `<img class="pr-logo" src="${LOGO_BW_URL}" alt="Sernova" style="width:120px;max-width:120px;height:auto;display:block;flex:0 0 auto;align-self:center">`}
      <div class="pr-id" style="flex:1 1 auto;min-width:0"><h2 style="margin:0;font-size:15pt;font-weight:800;color:#000;line-height:1.15">${esc(br.name)}</h2><h4 style="margin:2px 0 0;font-size:11.5pt;font-weight:700;color:#000;line-height:1.2">${esc(tExact(title))}</h4></div>
      ${sub || meta.length ? `<div class="pr-meta" style="flex:0 1 auto;max-width:40%;text-align:right;font-size:9pt;color:#333;line-height:1.35">${sub ? `<div class="pr-sub">${esc(bidi(sub))}</div>` : ""}${meta.length ? `<div class="pr-sub">${esc(bidi(meta.join(" \xB7 ")))}</div>` : ""}</div>` : ""}
    </div>
    ${filter ? `<div class="pr-filter">${esc(t("Filter"))}: ${esc(bidi(filter))}</div>` : ""}
    ${parts.map((p) => p.html ? `<h3>${esc(t(partTitle(p)))}</h3>${p.html}` : `<h3>${esc(t(partTitle(p)))} (${p.rows.length})</h3>${tableHtml(p, widths)}`).join("")}
    ${note ? `<div class="pr-note">${esc(t(note))}</div>` : ""}
    <div class="pr-foot">${esc(br.name)} \u2014 ${esc(lang === "en" ? "Rep tracking" : t("Rep visit tracking system"))} \xB7 ${esc(issued)}</div>`;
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
function csvDownload(filename, headers, rows) {
  const q = (v) => {
    const s = String(v == null ? "" : v);
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const csv = "\uFEFF" + [headers, ...rows].map((r) => r.map(q).join(",")).join("\r\n");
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
function kitNote(text2, ms2 = 5200) {
  let box = document.getElementById("pr-kit-note");
  if (!box) {
    box = document.createElement("div");
    box.id = "pr-kit-note";
    box.setAttribute("dir", "auto");
    box.style.cssText = "position:fixed;left:50%;transform:translateX(-50%);bottom:18px;z-index:2147483000;background:#0F1B33;color:#fff;padding:10px 14px;border-radius:12px;font-size:13px;line-height:1.5;max-width:92vw;box-shadow:0 8px 24px rgba(0,0,0,.28);text-align:center";
    document.body.appendChild(box);
  }
  box.textContent = text2;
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
  const clean2 = u.replace(/^https?:\/\//, "");
  return `intent://${clean2}#Intent;scheme=https;package=com.android.chrome;end`;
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
    const b642 = await toB64(blob).catch(() => "");
    if (b642) {
      try {
        await nativeSaveFile(filename, type, b642);
        kitNote(`Saved: ${filename}`);
        return "native";
      } catch (e) {
        if (e && e.unsupported) {
          nativeFileOff = true;
        }
      }
      if (!nativeFileOff) {
        try {
          await nativeShareFile(filename, type, b642);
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
  const clean2 = (parts || []).filter(Boolean);
  if (!clean2.length) return "empty";
  const ok = await loadXlsx();
  if (!ok) {
    await csvDownload(name, clean2[0].headers.map((h) => tExact(h)), clean2[0].rows.map((r) => r.map((c) => tExact(c))));
    return "csv";
  }
  try {
    const wb = XLSX.utils.book_new();
    clean2.forEach((p, i) => {
      const aoa = [p.headers.map((h) => tExact(h)), ...p.rows.map((r) => r.map((c) => numish(tExact(c))))];
      const ws = XLSX.utils.aoa_to_sheet(aoa);
      ws["!cols"] = p.headers.map((h, j) => ({
        wch: Math.min(42, Math.max(10, String(h).length + 4, ...p.rows.slice(0, 100).map((r) => String(r[j] == null ? "" : r[j]).length + 2)))
      }));
      ws["!autofilter"] = { ref: XLSX.utils.encode_range({ s: { c: 0, r: 0 }, e: { c: Math.max(0, p.headers.length - 1), r: Math.max(0, p.rows.length) } }) };
      XLSX.utils.book_append_sheet(wb, ws, sheet && i === 0 ? sheetName(sheet, i) : sheetName(p.name, i));
    });
    const hasArabic = clean2.some((p) => p.rows.some((r) => r.some((c) => /[\u0600-\u06FF]/.test(String(c == null ? "" : c)))));
    wb.Workbook = { Views: [{ RTL: dir === "ltr" ? false : dir === "rtl" ? true : hasArabic || !isEn() }] };
    const buf = XLSX.write(wb, { bookType: "xlsx", type: "array", compression: true });
    await saveBlob(new Blob([buf], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" }), name);
    return "xlsx";
  } catch (e) {
    await csvDownload(name, clean2[0].headers.map((h) => tExact(h)), clean2[0].rows.map((r) => r.map((c) => tExact(c))));
    return "csv";
  }
}
var IMG_DPR = 2;
function imgCtx() {
  return document.createElement("canvas").getContext("2d");
}
function imgWrap(meas, text2, font, maxW) {
  meas.font = font;
  const words = String(text2 == null ? "" : text2).replace(/\s+/g, " ").trim().split(" ").filter(Boolean);
  if (!words.length) return [""];
  const lines = [];
  let cur = "";
  for (const w of words) {
    const next = cur ? cur + " " + w : w;
    if (!cur || meas.measureText(next).width <= maxW) cur = next;
    else {
      lines.push(cur);
      cur = w;
    }
  }
  if (cur) lines.push(cur);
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
  const metaLine = (meta || []).filter(Boolean).join("  \xB7  ");
  if (metaLine) push(imgWrap(meas, metaLine, F.sub, AVAIL), F.sub, "#5A6678", 1);
  blocks.push({ rule: true, h: 16, gapTop: 8 });
  const tables = [];
  for (const part of tables0) {
    const headers = part.headers.map((h) => String(h == null ? "" : h));
    const rows = (part.rows || []).map((r) => r.map((c) => String(c == null ? "" : c)));
    const nc = headers.length;
    meas.font = F.td;
    const natural = headers.map((h, i) => {
      let w = meas.measureText(h).width;
      for (const r of rows) w = Math.max(w, meas.measureText(String(r[i] == null ? "" : r[i])).width);
      return Math.max(w + PX * 2, 62);
    });
    const sum = natural.reduce((a, b) => a + b, 0);
    const cols = sum > AVAIL ? natural.map((w) => w * AVAIL / sum) : natural;
    const scale = AVAIL / cols.reduce((a, b) => a + b, 0);
    const widths = cols.map((w) => w * scale);
    const laid = rows.map((r) => {
      const cells = widths.map((w, i) => imgWrap(meas, r[i], F.td, w - PX * 2));
      return { cells, h: Math.max(...cells.map((c) => c.length)) * LH + PY * 2 };
    });
    const headCells = headers.map((h, i) => imgWrap(meas, h, F.th, widths[i] - PX * 2));
    const headH = Math.max(...headCells.map((c) => c.length)) * LH + PY * 2;
    tables.push({ name: part.name || "", headCells, widths, headH, laid });
  }
  let y = PAD + (logoH ? logoH + 12 : 0);
  for (const b of blocks) y += b.h;
  for (const t2 of tables) y += 22 + t2.headH + t2.laid.reduce((a, r) => a + r.h, 0) + 14;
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
  const drawLines = (lines, font, color, x, yTop) => {
    ctx.font = font;
    ctx.fillStyle = color;
    lines.forEach((l, i) => ctx.fillText(l, x, yTop + i * LH + 12));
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
  for (const t2 of tables) {
    cy += 22;
    ctx.font = F.sec;
    ctx.fillStyle = "#0F2440";
    ctx.fillText(t2.name, PAD, cy + 12);
    ctx.fillStyle = "#C9A24B";
    ctx.fillRect(PAD, cy + 17, 34, 2);
    cy += 26;
    ctx.fillStyle = "#0F2440";
    ctx.fillRect(PAD, cy, AVAIL, t2.headH);
    let x = PAD;
    t2.headCells.forEach((cellLines, i) => {
      drawLines(cellLines, F.th, "#FFFFFF", x + PX, cy + PY);
      x += t2.widths[i];
      if (i < t2.widths.length - 1) {
        ctx.fillStyle = "rgba(255,255,255,.22)";
        ctx.fillRect(x, cy + 5, 1, t2.headH - 10);
      }
    });
    cy += t2.headH;
    t2.laid.forEach((row, ri) => {
      if (ri % 2 === 1) {
        ctx.fillStyle = "#F4F6FA";
        ctx.fillRect(PAD, cy, AVAIL, row.h);
      }
      x = PAD;
      row.cells.forEach((cellLines, i) => {
        drawLines(cellLines, F.td, "#1C2433", x + PX, cy + PY);
        x += t2.widths[i];
        if (i < t2.widths.length - 1) {
          ctx.fillStyle = "#E1E6EF";
          ctx.fillRect(x, cy + 4, 1, row.h - 8);
        }
      });
      ctx.strokeStyle = "#E3E8F0";
      ctx.beginPath();
      ctx.moveTo(PAD, cy + row.h);
      ctx.lineTo(PAD + AVAIL, cy + row.h);
      ctx.stroke();
      cy += row.h;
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
  ctx.fillText(`${br} \xB7 ${issued}`, PAD, cy + 16);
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
  const dl = ov.querySelector("#img-dl"), st = ov.querySelector("#img-status");
  if (dl) dl.addEventListener("click", async (ev) => {
    if (!nativeReady()) return;
    ev.preventDefault();
    const b642 = String(url).indexOf("data:") === 0 ? String(url).split(",")[1] || "" : "";
    if (!b642) {
      if (st) st.textContent = "Nothing to save.";
      return;
    }
    if (st) st.textContent = "Saving\u2026";
    try {
      await nativeSaveFile(filename, "image/png", b642);
      if (st) st.textContent = "Saved to Downloads: " + filename;
    } catch (e) {
      if (st) st.textContent = "Could not save from here \u2014 press and hold the image and choose Save image.";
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

// shared-biometric.js
var KEY4 = "st-bio-v1";
var b64 = (buf) => btoa(String.fromCharCode(...new Uint8Array(buf)));
var unb64 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
var bioRecord = () => {
  try {
    const r = JSON.parse(localStorage.getItem(KEY4) || "null");
    return r && (r.uid || r.id) ? r : null;
  } catch (e) {
    return null;
  }
};
var bioEnabledFor = (uid) => {
  const r = bioRecord();
  return !!(r && uid && String(r.uid) === String(uid));
};
var bioForget = () => {
  try {
    localStorage.removeItem(KEY4);
  } catch (e) {
  }
};
var bioName = () => /iPhone|iPad|iPod|Macintosh/.test(navigator.userAgent || "") ? "Face ID / Touch ID" : "Fingerprint";
function bioFriendly(e) {
  const n = String(e && (e.name || e.code) || "");
  const m = String(e && e.message || "");
  if (/^(This phone|Fingerprint)/.test(m)) return m;
  if (/InvalidState/i.test(n + m)) return "Fingerprint is already set up on this device.";
  if (/NotAllowed|AbortError|Timeout/i.test(n + m)) return "Fingerprint was cancelled. You can still sign in with your password.";
  if (/SecurityError|invalid domain|secure/i.test(n + m)) return "Fingerprint login needs the site opened over https on a real domain. Use your password for now.";
  if (/NotSupported|Constraint|no fingerprint sensor|not available/i.test(n + m)) return "This device does not offer fingerprint to the browser. Use your password.";
  if (/no-native-biometric/i.test(m)) return "Fingerprint is not available in this version of the app. Use your password.";
  return "Fingerprint did not work on this device. You can still sign in with your password.";
}
var friendlyError = (e) => {
  const err = new Error(bioFriendly(e));
  err.friendly = true;
  return err;
};
function bioPossible() {
  try {
    if (nativeReady()) return nativeBiometricReady();
    if (typeof window === "undefined") return false;
    if (!window.isSecureContext) return false;
    if (!window.PublicKeyCredential || !navigator.credentials || typeof navigator.credentials.create !== "function") return false;
    return true;
  } catch (e) {
    return false;
  }
}
var webAuthnOk = async () => {
  try {
    if (!window.PublicKeyCredential || !navigator.credentials) return false;
    if (typeof PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable !== "function") return false;
    return await PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable();
  } catch (e) {
    return false;
  }
};
async function bioReady() {
  const caps = nativeCapsSync();
  if (caps) return !!caps.biometric;
  if (await bioAvailable()) return true;
  if (!nativeReady()) return false;
  for (let i = 0; i < 5; i++) {
    await new Promise((r) => setTimeout(r, 300));
    if (await bioAvailable()) return true;
  }
  return false;
}
async function bioAvailable() {
  if (nativeReady()) {
    if (nativeBiometricReady()) return true;
    try {
      const c = await nativeCaps();
      return !!(c && c.biometric);
    } catch (e) {
      return false;
    }
  }
  if (!bioPossible()) return false;
  return webAuthnOk();
}
var rand = () => {
  const a = new Uint8Array(32);
  crypto.getRandomValues(a);
  return a;
};
var rpId = () => {
  const h = String(location.hostname || "");
  if (!h || /^[\d.]+$/.test(h) || h.includes(":")) return null;
  return h;
};
async function bioEnroll(uid, name) {
  if (!uid) throw friendlyError(new Error("Sign in first"));
  if (!bioPossible()) throw friendlyError(new Error("NotSupported"));
  if (nativeBiometricReady()) {
    await nativeBiometric("Enable fingerprint login");
    localStorage.setItem(KEY4, JSON.stringify({ k: "native", uid: String(uid), name: String(name || ""), at: Date.now() }));
    return true;
  }
  if (!await webAuthnOk()) throw friendlyError(new Error("NotSupported"));
  let cred = null;
  try {
    cred = await navigator.credentials.create({
      publicKey: {
        challenge: rand(),
        rp: { name: "Sernova", ...rpId() ? { id: rpId() } : {} },
        user: { id: new TextEncoder().encode(String(uid)), name: String(name || uid), displayName: String(name || uid) },
        pubKeyCredParams: [{ type: "public-key", alg: -7 }, { type: "public-key", alg: -257 }],
        authenticatorSelection: { authenticatorAttachment: "platform", userVerification: "required", residentKey: "preferred", requireResidentKey: false },
        timeout: 6e4,
        attestation: "none"
      }
    });
  } catch (e) {
    throw friendlyError(e);
  }
  if (!cred || !cred.rawId) throw friendlyError(new Error("NotAllowed"));
  localStorage.setItem(KEY4, JSON.stringify({ k: "web", id: b64(cred.rawId), uid: String(uid), name: String(name || ""), at: Date.now() }));
  return true;
}
async function bioVerify(reason = "Unlock Sernova") {
  const rec = bioRecord();
  if (!rec) return false;
  if (rec.k === "native" || nativeBiometricReady()) {
    try {
      await nativeBiometric(reason);
      return true;
    } catch (e) {
      throw friendlyError(e);
    }
  }
  if (!await webAuthnOk()) return false;
  const once3 = () => navigator.credentials.get({
    publicKey: {
      challenge: rand(),
      ...rpId() ? { rpId: rpId() } : {},
      allowCredentials: rec.id ? [{ type: "public-key", id: unb64(rec.id) }] : [],
      userVerification: "required",
      timeout: 6e4
    }
  });
  let last2 = null;
  for (let i = 0; i < 2; i++) {
    try {
      const res = await once3();
      if (res) return true;
      last2 = last2 || new Error("empty");
    } catch (e) {
      last2 = e;
      const name = String(e && (e.name || e.code) || "");
      const retryable = /NotAllowed|AbortError|TimeoutError|UnknownError|NetworkError/i.test(name);
      if (!retryable || i === 1) break;
      await new Promise((r) => setTimeout(r, 700));
    }
  }
  throw friendlyError(last2 || new Error("bio-failed"));
}

// rep-views.js
var locPhaseTxt = (i, n, ph) => ph === "net" ? "Locating from the network (faster, less accurate)..." : ph === "wait" ? "Getting the best possible location reading..." : `attempt ${i} from ${n} \u2014 Looking for a GPS signal. Stay in an open area if you can..`;
var askLocPerm = () => {
  try {
    if (window.AndroidNative && window.AndroidNative.askPermission) window.AndroidNative.askPermission();
  } catch (e) {
  }
};
function avatarHtml(rep, size = 40) {
  const st = `width:${size}px;height:${size}px;border-radius:50%;object-fit:cover;flex:none`;
  if (rep?.photo) return `<img src="${rep.photo}" alt="" style="${st}">`;
  const init = (rep?.name || "?").trim().split(/\s+/).slice(0, 2).map((w) => w[0]).join("");
  return `<span class="avatar-fb" data-nt style="${st};display:inline-flex;align-items:center;justify-content:center;font-weight:800;font-size:${Math.round(size * 0.38)}px">${esc(init)}</span>`;
}
function compressImage(file, size = 160) {
  return new Promise((res, rej) => {
    const img = new Image();
    img.onload = () => {
      const c = document.createElement("canvas");
      c.width = c.height = size;
      const x = c.getContext("2d");
      const m = Math.min(img.width, img.height), sx = (img.width - m) / 2, sy = (img.height - m) / 2;
      x.drawImage(img, sx, sy, m, m, 0, 0, size, size);
      URL.revokeObjectURL(img.src);
      res(c.toDataURL("image/jpeg", 0.72));
    };
    img.onerror = () => rej(new Error("Could not read the image"));
    img.src = URL.createObjectURL(file);
  });
}
var diagTimer = null;
function diagHtml() {
  const src = state.sources || {}, err = state.errors || {};
  const rows = [["doctors", "d"], ["plans", "p"], ["visits", "v"]].map(([n, k]) => `<div class="d-flex justify-content-between small"><span>${n}</span><b>${esc(src[k] || "no answer")}${err[k] ? " \xB7 " + esc(err[k]) : ""}</b></div>`).join("");
  return `<h6 class="text-danger mb-2">Data is not arriving</h6>
    <div class="small text-secondary mb-2">The app asked the server for the data and nothing came back. This is not your password and not your code \u2014 it is either the connection or the account link.</div>
    ${rows}
    <div class="small mt-2" style="opacity:.75">code ${esc(String(state.rep?.code || "-"))} \xB7 repId ${esc(String(state.repId || "-"))} \xB7 uid ${esc(String(state.uid || "-"))}</div>
    <button class="btn btn-soft btn-sm w-100 mt-2" id="today-retry"><i class="bi bi-arrow-clockwise ms-1"></i> Try again</button>`;
}
function mountDiag(el) {
  clearTimeout(diagTimer);
  diagTimer = setTimeout(() => {
    const box = el.querySelector("#today-diag");
    if (!box || state.ready.p && state.ready.v && state.ready.d) return;
    box.style.display = "block";
    box.innerHTML = diagHtml();
    const b = box.querySelector("#today-retry");
    if (b) b.onclick = () => {
      b.disabled = true;
      b.textContent = "Trying\u2026";
      refreshRepData().catch(() => {
      }).then(() => {
        try {
          b.disabled = false;
          b.textContent = "Try again";
        } catch (e) {
        }
      });
    };
  }, 6e3);
}
function dailyTarget() {
  return visitsTargetValue() || 0;
}
var DP_SUN = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#8FC0FF" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M12 4v3M5 8l2 2M19 8l-2 2M3 16h18M6 16a6 6 0 0 1 12 0"/></svg>';
var DP_SUNSET = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#FFC45A" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M3 17h18M5 17a7 7 0 0 1 14 0M12 6v2M4.5 10l1.6 1.4M19.5 10l-1.6 1.4"/></svg>';
var DP_PIN = '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M12 21s7-6.1 7-11a7 7 0 1 0-14 0c0 4.9 7 11 7 11z"/><circle cx="12" cy="10" r="2.4"/></svg>';
function dayPlanCard(cur, today2, wk) {
  const idx = DAYS.findIndex((d, n) => planDayKey(wk, n) === today2);
  const dkey = idx >= 0 ? DAYS[idx].key : "";
  const sh = cur && cur.shifts && cur.shifts[dkey] || {};
  const amT = sh.AM && sh.AM.startTime || "";
  const pmT = sh.PM && sh.PM.startTime || "";
  const amD = cur && cur.startDoctor && cur.startDoctor[dkey] ? (state.doctors.get(cur.startDoctor[dkey]) || {}).name : "";
  const pmD = cur && cur.startDoctorPM && cur.startDoctorPM[dkey] ? (state.doctors.get(cur.startDoctorPM[dkey]) || {}).name : "";
  return `<div class="dp-card">
    <div class="dp-head"><b>Day plan</b><span>${esc(fmtDate(today2))}</span></div>
    <div class="dp-grid">
      <div class="dp-col am">
        <div class="dp-top">${DP_SUN}<b>AM start</b></div>
        <div class="dp-time-row"><span class="dp-time">${amT ? esc(fmtClock(amT)) : "\u2014"}</span></div>
        <div class="dp-point">${DP_PIN}<span>${amD ? esc(amD) : "Not set"}</span></div>
      </div>
      <div class="dp-col pm">
        <div class="dp-top">${DP_SUNSET}<b>PM start</b></div>
        <div class="dp-time-row"><span class="dp-time">${pmT ? esc(fmtClock(pmT)) : "\u2014"}</span></div>
        <div class="dp-point">${DP_PIN}<span>${pmD ? esc(pmD) : "Not set"}</span></div>
      </div>
    </div>
  </div>`;
}
function viewToday(el) {
  const today2 = dayKeyOf();
  if (!state.ready.p || !state.ready.v || !state.ready.d) {
    el.innerHTML = skeleton(5) + `<div id="today-diag" class="pcard" style="display:none"></div>`;
    mountDiag(el);
    return;
  }
  const items = todayItems(today2), done = visitedSet(), lateOld = overdueItems(today2);
  const missedToday = missedTodayItems(today2);
  const visitsToday = state.visits.filter((v) => v.dayKey === today2);
  const unplannedToday = visitsToday.filter((v) => v.kind === "unplanned");
  const lateToday = visitsToday.filter((v) => v.kind === "late");
  const doneKind = /* @__PURE__ */ new Map();
  state.visits.forEach((v) => {
    if (!v.planDate) return;
    const k = v.planDate + "|" + v.doctorId, cur2 = doneKind.get(k);
    if (!cur2 || cur2 === "unplanned") doneKind.set(k, v.kind || "planned");
  });
  const plannedDoneToday = items.filter((i) => {
    const k = doneKind.get(i.dayKey + "|" + i.doctorId);
    return k && k !== "unplanned";
  }).length;
  const plannedCard = plannedDoneToday + lateToday.length;
  const unplannedCard = unplannedToday.length;
  const totalDone = plannedCard + unplannedCard;
  const target = dailyTarget();
  const p = target > 0 ? Math.min(100, pct(totalDone, target)) : pct(totalDone, items.length);
  const achNote = target > 0 ? `${totalDone} of ${target} visits today` : `${totalDone} of ${items.length} planned visits today`;
  const wk = weekStartOf(today2), cur = getPlan(wk);
  const planNote = !cur ? "No plan for this week yet." : cur.status === "submitted" ? "Your plan was sent and is waiting for the manager's approval." : "";
  el.innerHTML = `
    <div class="pcard">
      <div class="d-flex justify-content-between align-items-center mb-2">
        <div><div class="fw-bold" style="color:var(--title)">${esc(fmtDate(today2))}</div><small class="text-secondary">${esc(state.rep.name)}</small></div>
        <span class="badge-soft b-navy">${p}% achievement</span>
      </div>
      <div class="rep-tools no-print">
        <button class="btn btn-soft btn-sm no-print tool-ico" id="t-print" title="Print / PDF" aria-label="Print / PDF"><i class="bi bi-printer" aria-hidden="true"></i></button>
        <button class="btn btn-soft btn-sm no-print tool-ico" id="t-xls" title="Export Excel" aria-label="Export Excel"><i class="bi bi-file-earmark-excel" aria-hidden="true"></i></button>
        <button class="btn btn-soft btn-sm no-print tool-ico" id="t-img" title="Report image" aria-label="Report image"><i class="bi bi-image" aria-hidden="true"></i></button>
      </div>
      <div class="progress mb-2"><div class="progress-bar" style="width:${p}%"></div></div>
      <div class="small text-secondary mb-2">${esc(achNote)}</div>
      <div class="stat stat-2 stat-3">
        <div><b>${plannedCard}</b><span>Planned</span></div>
        <div><b>${unplannedCard}</b><span>Unplanned</span></div>
        <div><b>${missedToday.length}</b><span>Missed</span></div>
      </div>
      ${planNote ? `<div class="warn-dup mt-3 d-block text-center p-2">${planNote} <a href="#plan" class="fw-bold">Open planning</a></div>` : ""}
    </div>
    ${can2("actions", "unplanned") ? `<button class="btn btn-gold w-100 mb-3" id="btn-unplanned"><i class="bi bi-plus-circle ms-1"></i> Log an unplanned visit</button>` : ""}
    ${dayPlanCard(cur, today2, wk)}
    <div class="pcard"><h6>Today's visits</h6>
      ${items.length ? items.map((it) => itemRow(it, done.has(it.dayKey + "|" + it.doctorId))).join("") : empty("bi-calendar2-x", "No planned visits today")}
    </div>
    ${unplannedToday.length + lateToday.length ? `<div class="pcard"><h6>Other visits you logged today (${unplannedToday.length + lateToday.length})</h6>
      ${[...unplannedToday, ...lateToday].map((v) => `<div class="vitem done"><div class="av done-mark"><i class="bi bi-check-lg"></i></div><div class="t"><b>${esc(v.doctorName)}</b><small>${esc(v.area)} \xB7 ${VISIT_KIND[v.kind]}${v.visitType === "double" ? " \xB7 double with " + esc(v.withManager) : ""} \xB7 ${fmtTime(v.deviceTime)}</small></div></div>`).join("")}</div>` : ""}`;
  const ub = $("#btn-unplanned", el);
  if (ub) ub.onclick = () => {
    const taken = weekTakenIds();
    pickDoctorSheet((d) => {
      if (taken.has(String(d.id)) || visitDoneToday(d.id)) {
        toast2(DOCTOR_TODAY_MSG, "err", 4500);
        return;
      }
      openVisitSheet(d, "unplanned", null);
    }, { title: "Pick a doctor", exclude: taken });
  };
  const todayParts = () => {
    const rec = state.visits.filter((v) => v.dayKey === today2).sort((a, b) => (a.deviceTime || "").localeCompare(b.deviceTime || ""));
    return [
      {
        name: "Visits you logged today",
        headers: ["Time", "Doctor", "Area", "Visit type"],
        rows: rec.map((v) => [fmtTime(v.deviceTime), v.doctorName, v.area || "", VISIT_KIND[v.kind] || ""])
      },
      {
        name: "Today's plan",
        headers: ["Doctor", "Specialty", "Area", "Status"],
        rows: items.map((it) => [it.doctorName, it.specialty || "", it.area || "", done.has(it.dayKey + "|" + it.doctorId) ? "done" : "Not done"])
      }
    ];
  };
  const tpb = $("#t-print", el);
  if (tpb) tpb.onclick = () => printReport({ title: "Rep day", sub: `${state.rep.name} \xB7 ${fmtDate(today2)}`, filter: `Today \xB7 ${today2}`, meta: [`${totalDone} visits logged`, `Achievement ${p}%`, achNote], parts: todayParts(), brand: state.branding });
  const txb = $("#t-xls", el);
  if (txb) txb.onclick = () => exportParts({ filename: `day-${today2}.xlsx`, parts: todayParts(), dir: "rtl" });
  const tib = $("#t-img", el);
  if (tib) tib.onclick = () => openReportImage({ title: "Rep day", sub: `${state.rep.name} \xB7 ${fmtDate(today2)}`, filter: `Today \xB7 ${today2}`, meta: [`${totalDone} visits logged`, `Achievement ${p}%`, achNote], parts: todayParts(), brand: state.branding, filename: `day-${today2}.png` });
  el.onclick = (e) => {
    const b = e.target.closest("[data-visit]");
    if (!b) return;
    const doc7 = state.doctors.get(b.dataset.doc);
    if (!doc7) return toast2("This doctor is not in your list", "err");
    openVisitSheet(doc7, b.dataset.kind, b.dataset.date);
  };
}
function itemRow(it, isDone, late) {
  const v = state.visits.find((x) => x.planDate === it.dayKey && x.doctorId === it.doctorId);
  return `<button class="vitem ${isDone ? "done" : ""}" ${isDone ? "" : `data-visit="1" data-doc="${esc(it.doctorId)}" data-date="${it.dayKey}" data-kind="${late ? "late" : "planned"}"`}>
    <div class="av ${isDone ? "done-mark" : ""}"><i class="bi ${isDone ? "bi-check-lg" : "bi-person-badge"}"></i></div>
    <div class="t"><b>${esc(it.doctorName)}</b><small>${esc(it.specialty || "")} ${it.specialty ? "\xB7" : ""} ${esc(it.area || "")}${late ? " \xB7 " + esc(fmtShortDate(it.dayKey)) : ""}</small></div>
    ${late ? `<span class="badge-soft b-danger">Overdue</span>` : ""}</button>`;
}
function pickDoctorSheet(onPick, { title = "Pick a doctor", exclude = /* @__PURE__ */ new Set(), marks = {}, filters = false } = {}) {
  const docs = [...state.doctors.values()].filter((d) => areaAllowed(S(d.area)));
  const uniq = (arr) => [...new Set(arr.filter(Boolean))].sort();
  const types = uniq(docs.map((d) => S(d.type)));
  const bricks = uniq(docs.map((d) => S(d.brick)));
  openSheet(`<h5 class="fw-bold mb-3" style="color:var(--title)">${title}</h5>
    <input id="pk-q" class="form-control mb-2" placeholder="Search by name or area...">
    ${filters ? `<div class="row g-2 mb-2"><div class="col-6"><select id="pk-t" class="form-select"><option value="">All types</option>${types.map((t2) => `<option>${esc(t2)}</option>`).join("")}</select></div>
    <div class="col-6"><select id="pk-b" class="form-select"><option value="">All bricks</option>${bricks.map((t2) => `<option>${esc(t2)}</option>`).join("")}</select></div></div>` : ""}
    <div id="pk-list"></div>`, (sh, close) => {
    const draw = () => {
      const q = normText($("#pk-q", sh).value);
      const t2 = filters ? $("#pk-t", sh).value : "", br = filters ? $("#pk-b", sh).value : "";
      const list = docs.filter((d) => (!t2 || S(d.type) === t2) && (!br || S(d.brick) === br) && (!q || normText(d.name).includes(q) || normText(d.area).includes(q)) && !exclude.has(d.id)).sort((x, y) => S(x.name).localeCompare(S(y.name), "ar")).slice(0, 100);
      $("#pk-list", sh).innerHTML = list.length ? list.map((d) => `<button class="vitem" data-id="${esc(d.id)}"><div class="av"><i class="bi bi-person"></i></div>
        <div class="t"><b>${esc(d.name)}</b><small>${esc(d.specialty || "")} ${d.specialty ? "\xB7" : ""} ${esc(d.area)}${d.brick ? " \xB7 " + esc(d.brick) : ""}${d.type ? " \xB7 " + esc(d.type) : ""}</small></div>${marks[d.id] ? `<span class="warn-dup">${marks[d.id]}</span>` : ""}</button>`).join("") : empty("bi-search", state.doctors.size ? "No results" : "No doctors assigned to you yet.");
    };
    sh.addEventListener("input", draw);
    sh.addEventListener("change", draw);
    draw();
    $("#pk-list", sh).addEventListener("click", (e) => {
      const b = e.target.closest("[data-id]");
      if (!b) return;
      close();
      onPick(state.doctors.get(b.dataset.id));
    });
  });
}
function openVisitSheet(doctor, kind, planDate) {
  openSheet(
    `
    <div class="d-flex align-items-center gap-3 mb-3"><div class="av vitem" style="width:48px;height:48px;padding:0;justify-content:center;border:0"><i class="bi bi-person-badge"></i></div>
      <div><div class="fw-bold fs-5" style="color:var(--title)">${esc(doctor.name)}</div>
      <small class="text-secondary">${esc(doctor.specialty || "")}</small></div>
      <span class="badge-soft b-navy ms-auto me-0" style="margin-right:auto">${VISIT_KIND[kind]}</span></div>
    <div class="mb-2 small"><i class="bi bi-geo-alt text-warning"></i> ${esc(doctor.area)}${doctor.address ? " - " + esc(doctor.address) : ""}</div>
    ${doctor.refLocation ? "" : `<div class="small text-secondary mb-2"><i class="bi bi-info-circle"></i> This is the first logged visit: your current location becomes the clinic reference location.</div>`}
    ${""}
    <div class="loc-card mt-2" id="f-loc"><div class="loc-ic"><i class="bi bi-geo-alt"></i></div>
      <div class="loc-t"><b id="loc-h">Your current location</b><small id="loc-s">Tap the button to capture your location. It is captured only at that moment.</small></div>
      <button type="button" class="btn btn-navy btn-sm" id="loc-go"><i class="bi bi-crosshair ms-1"></i> Locate me</button></div>
    <label class="form-label fw-bold mt-3">Visit type</label>
    <div class="seg" id="f-type"><button type="button" data-t="single" class="active">Single</button><button type="button" data-t="double">Double (with a manager)</button></div>
    <div id="f-mgr-wrap" style="display:none">
      <label class="form-label fw-bold">The manager who was with you <span class="text-danger">*</span></label>
      <input id="f-mgr" class="form-control" autocomplete="off" placeholder="Search and select a manager">
      <div id="f-mgr-status" class="small text-secondary mt-1" role="status"></div>
    </div>
    <label class="form-label fw-bold mt-3">Visit notes <span class="text-danger">*</span></label>
    <textarea id="f-notes" class="form-control" rows="3" maxlength="2000" placeholder="Write a visit summary (required)"></textarea>
    <div id="f-msg" class="mt-3"></div>
    <div class="visit-actions mt-3">
      <button type="button" class="btn btn-soft" id="f-cancel">Cancel</button>
      <button class="btn btn-gold btn-shimmer" id="f-save"><i class="bi bi-check2-circle ms-1"></i> Visit done</button>
    </div>
    <div class="small text-secondary text-center mt-2">Your location is captured only when you tap Locate or save the visit. You are not tracked afterwards. A saved visit cannot be edited.</div>`,
    (sh, close) => {
      const btn = $("#f-save", sh), msg = $("#f-msg", sh);
      $("#f-cancel", sh).onclick = () => close();
      let vType = "single";
      const mgrWrap = $("#f-mgr-wrap", sh), mgrSel = $("#f-mgr", sh);
      let managerKey = "";
      mgrSel.addEventListener("input", () => {
        managerKey = "";
        mgrSel.classList.remove("pl-ok");
      });
      const managerList = searchList(mgrSel, () => state.managers.map((m) => m.name), (n) => {
        const picked = state.managers.find((m) => m.name === n);
        if (picked) {
          managerKey = managerValue(picked);
          mgrSel.value = picked.name;
          mgrSel.classList.add("pl-ok");
        }
      }, { max: 100, emptyText: "No matching active managers", normalize: managerNameKey });
      const updateLists = () => {
        if (!sh.isConnected) {
          unlisten();
          return;
        }
        const active = state.managers.find((m) => managerValue(m) === managerKey);
        if (managerKey && !active) {
          managerKey = "";
          mgrSel.value = "";
          mgrSel.classList.remove("pl-ok");
        }
        if (active) mgrSel.value = active.name;
        $("#f-mgr-status", sh).textContent = state.managerDirectoryReady ? state.managers.length ? "" : "No active managers or supervisors are available." : "Current manager list is unavailable. Check your connection.";
        if (document.activeElement === mgrSel) managerList.refresh();
      };
      const unlisten = subscribe(updateLists);
      updateLists();
      $$("#f-type button", sh).forEach((b) => b.onclick = () => {
        vType = b.dataset.t;
        $$("#f-type button", sh).forEach((x) => x.classList.toggle("active", x === b));
        mgrWrap.style.display = vType === "double" ? "" : "none";
      });
      let fix = null, fixAt = 0;
      const saveAttempt = {};
      const card = $("#f-loc", sh), lh = $("#loc-h", sh), ls = $("#loc-s", sh), lgo = $("#loc-go", sh);
      lgo.onclick = async () => {
        lgo.disabled = true;
        card.className = "loc-card mt-2 busy";
        lh.textContent = "Locating...";
        ls.style.display = "";
        askLocPerm();
        await new Promise((r) => setTimeout(r, window.AndroidNative ? 900 : 0));
        try {
          const p = await getValidPosition((i, n, ph) => {
            ls.style.display = "";
            ls.textContent = locPhaseTxt(i, n, ph);
          });
          fix = p;
          fixAt = Date.now();
          const mockWarn = false;
          card.className = "loc-card ok";
          lh.textContent = "Location captured";
          ls.textContent = "";
          ls.style.display = "none";
          lgo.innerHTML = '<i class="bi bi-arrow-repeat ms-1"></i> Refresh';
        } catch (e) {
          fix = null;
          card.className = "loc-card bad";
          lh.textContent = "Could not get the location";
          ls.style.display = "";
          ls.textContent = authErrorText(e);
          lgo.innerHTML = '<i class="bi bi-crosshair ms-1"></i> Locate again';
        }
        lgo.disabled = false;
      };
      btn.onclick = async () => {
        const notes = $("#f-notes", sh).value.trim();
        if (!notes) {
          msg.innerHTML = `<div class="alert alert-danger py-2 mb-0">Visit notes are required</div>`;
          $("#f-notes", sh).focus();
          return;
        }
        const manager = vType === "double" && (state.managers.find((m) => managerValue(m) === managerKey) || state.managers.find((m) => managerNameKey(m.name) === managerNameKey(mgrSel.value)));
        if (vType === "double" && !manager) {
          msg.innerHTML = `<div class="alert alert-danger py-2 mb-0">Pick a manager from the current list.</div>`;
          mgrSel.focus();
          return;
        }
        btn.disabled = true;
        msg.innerHTML = "";
        try {
          const pos = fix && Date.now() - fixAt < 12e4 ? fix : await getValidPosition((i, n, ph) => {
            btn.innerHTML = `<span class="spinner-border spinner-border-sm ms-1"></span> ${locPhaseTxt(i, n, ph)}`;
          });
          btn.innerHTML = `<span class="spinner-border spinner-border-sm ms-1"></span> Saving...`;
          const r = await saveVisit({ doctor, kind, planDate, products: [], samples: [], notes, pos, visitType: vType, withManagerKey: manager ? managerValue(manager) : "", saveAttempt });
          close();
          const txt = r.lowAccuracy ? "Visit saved. Accuracy is weak and the manager will see it." : r.locationStatus === "reference" ? "Visit saved and the clinic reference location was recorded." : r.locationStatus === "matched" ? "Visit saved. Location matches." : "Visit saved. Location does not match.";
          toast2(r.queued ? "Saved on the phone. It uploads by itself when the connection is back." : txt, r.locationStatus === "mismatch" ? "err" : "ok", 5e3);
        } catch (e) {
          if (e && e.code === "visit-app-only") {
            msg.innerHTML = `<div class="alert alert-danger py-3 mb-0" dir="rtl" style="text-align:right">
              <b>${esc(APP_ONLY_TITLE)}</b><br>${esc(APP_ONLY_MSG)}
              <div class="mt-2" dir="ltr" style="font-size:.85em;opacity:.85;text-align:left">${esc(APP_ONLY_EN)}</div>
              <a class="btn btn-navy btn-sm mt-2" href="${APP_ANDROID_OPEN}">Open the Sernova app</a></div>`;
          } else {
            msg.innerHTML = `<div class="alert alert-danger py-2 mb-0">${esc(authErrorText(e))}</div>`;
          }
          btn.disabled = false;
          btn.innerHTML = `<i class="bi bi-arrow-repeat ms-1"></i> Try again`;
        }
      };
    }
  );
}
var pv = { week: "cur", day: "", days: null, key: null, dirty: false, shifts: {}, startDoc: {} };
function absenceMap() {
  const out = {};
  (state.requests || []).forEach((r) => {
    if (r.kind !== "leave" && r.kind !== "timeoff") return;
    const st = S(r.status);
    if (st !== "approved" && st !== "pending") return;
    const from = S(r.from), to = S(r.to) || from;
    if (!/^\d{4}-\d{2}-\d{2}$/.test(from)) return;
    let k = from, guard = 0;
    while (k <= to && guard++ < 120) {
      const prev = out[k];
      if (!prev || st === "approved" && prev.status !== "approved") out[k] = { type: S(r.type) || (r.kind === "leave" ? "Leave" : "Time off"), kind: r.kind, status: st };
      k = addDays(k, 1);
    }
  });
  return out;
}
function tsMsOf(v) {
  if (!v) return 0;
  if (v.toDate) return v.toDate().getTime();
  if (typeof v === "number") return v;
  const t = Date.parse(v);
  return isNaN(t) ? 0 : t;
}
function labelOfField(scope, el) {
  const id = el.id;
  const lab = id ? scope.querySelector(`label[for="${id}"]`) : null;
  const txt = lab ? lab.textContent : el.getAttribute("aria-label") || el.getAttribute("placeholder") || "";
  return String(txt || "").replace(/\*/g, "").trim();
}
function firstEmptyField(scope) {
  if (!scope) return "";
  const els = [...scope.querySelectorAll("input, select, textarea")];
  for (const el of els) {
    const t = String(el.type || "").toLowerCase();
    if (["hidden", "submit", "button", "reset", "file", "checkbox", "radio", "search"].includes(t)) continue;
    if (el.disabled || el.readOnly) continue;
    if (el.closest(".d-none") || el.closest("[hidden]")) continue;
    if (!el.getClientRects().length) continue;
    if (String(el.value == null ? "" : el.value).trim() === "") return labelOfField(scope, el) || "This field";
  }
  return "";
}
function dayStatusOf(saved, dayKey, dk) {
  if (!saved) return "draft";
  const ds = saved.dayStatus || {};
  const sentAt = tsMsOf(saved.daySubmittedAt && saved.daySubmittedAt[dayKey]);
  const reAt = tsMsOf(saved.reopenedAt);
  const rejList = saved.rejectedDays || [];
  const rejected = rejList.some((k) => k === dayKey || k === dk);
  const reopenedFlag = !!(saved.reopenedDays && (saved.reopenedDays[dk] || saved.reopenedDays[dayKey]));
  const wasReopened = reopenedFlag || (reAt && (!sentAt || reAt > sentAt));
  if (saved.status === "approved" || (saved.approvedDays || []).includes(dk) || (saved.approvedDays || []).includes(dayKey)) return "approved";
  if (rejected || wasReopened) return "draft";
  if (ds[dayKey] === "submitted" || ds[dayKey] === "approved") return ds[dayKey];
  if (sentAt) return "submitted";
  if (!saved.dayStatus && saved.status === "submitted") return "submitted";
  return "draft";
}
var DAY_ST = {
  draft: '<span class="badge-soft b-secondary">Not sent</span>',
  submitted: '<span class="badge-soft b-gold">Waiting for approval</span>',
  approved: '<span class="badge-soft b-success">Approved</span>'
};
function pickStartPointSheet(list, currentId, onPick) {
  const rows = (list || []).map((x) => ({ doctorId: x.doctorId, doctorName: x.doctorName, area: x.area || "", specialty: x.specialty || "" }));
  openSheet(`<h5 class="fw-bold mb-2" style="color:var(--title)">Start point</h5>
    <div class="small text-secondary mb-2">Pick the doctor where the day starts.</div>
    <input id="sp-q" class="form-control mb-2" type="search" autocomplete="off" placeholder="Search by any part of the name">
    <div id="sp-list" class="plan-start-list"></div>`, (sh, close) => {
    const q = $("#sp-q", sh), box = $("#sp-list", sh);
    const draw = () => {
      const needle = normText(q.value);
      const shown = rows.filter((r) => !needle || normText(r.doctorName).includes(needle) || normText(r.area).includes(needle));
      box.innerHTML = shown.length ? shown.map((r) => `<button type="button" class="vitem plan-start-row ${r.doctorId === currentId ? "done" : ""}" data-start="${esc(r.doctorId)}" data-name="${esc(r.doctorName)}"><div class="av"><i class="bi ${r.doctorId === currentId ? "bi-check2-circle" : "bi-person-badge"}"></i></div><div class="t"><b>${esc(r.doctorName)}</b><small>${esc(r.specialty || "")} ${r.specialty ? "\xB7" : ""} ${esc(r.area)}</small></div></button>`).join("") : `<div class="small text-secondary p-2">No doctor matches "${esc(q.value)}".</div>`;
    };
    q.oninput = draw;
    draw();
    box.addEventListener("click", (e) => {
      const b = e.target.closest("[data-start]");
      if (!b) return;
      close();
      onPick({ doctorId: b.dataset.start, doctorName: b.dataset.name });
    });
    setTimeout(() => {
      try {
        q.focus({ preventScroll: true });
      } catch (e) {
      }
    }, 60);
  });
}
function viewPlan(el) {
  if (!state.ready.p || !state.ready.d) {
    el.innerHTML = skeleton(5);
    return;
  }
  const today2 = dayKeyOf(), cur = weekStartOf(today2), ws = pv.week === "cur" ? cur : addDays(cur, 7);
  if (pv.today !== today2) {
    pv.today = today2;
    const ti = DAYS.findIndex((d, n) => planDayKey(weekStartOf(today2), n) === today2);
    if (ti >= 0 && pv.week === "cur") pv.day = DAYS[ti].key;
  }
  const saved = getPlan(ws), removed = pv.hadSaved && !saved && state.sources.p === "server";
  if (pv.repId !== state.repId || pv.key !== ws || removed || !pv.dirty) {
    pv.repId = state.repId;
    pv.key = ws;
    pv.dirty = false;
    pv.days = {};
    pv.shifts = {};
    pv.startDoc = { ...saved?.startDoctor || {} };
    pv.startDocPM = { ...saved?.startDoctorPM || {} };
    DAYS.forEach(({ key }) => {
      const visits = saved?.days?.[key];
      pv.days[key] = Array.isArray(visits) ? (() => {
        const seen = /* @__PURE__ */ new Set();
        return visits.map((x) => ({ ...x })).filter((x) => {
          const id = String(x.doctorId || "");
          if (!id) return true;
          if (seen.has(id)) return false;
          seen.add(id);
          return true;
        });
      })() : [];
      pv.shifts[key] = {};
      for (const shift of ["AM", "PM"]) pv.shifts[key][shift] = { ...saved?.shifts?.[key]?.[shift] || {} };
    });
  }
  pv.hadSaved = !!saved || pv.hadSaved && state.sources.p !== "server";
  if (!DAYS.some((d) => d.key === pv.day)) {
    const i = DAYS.findIndex((d, n) => planDayKey(ws, n) === today2);
    pv.day = (DAYS[i] || DAYS[0]).key;
  }
  const abs = absenceMap();
  const idx = Math.max(0, DAYS.findIndex((d) => d.key === pv.day));
  const dk = planDayKey(ws, idx);
  const list = pv.days[pv.day] || [];
  const daySt = dayStatusOf(saved, pv.day, dk);
  const dayReopened = !!(saved && saved.reopenedDays && (saved.reopenedDays[pv.day] || saved.reopenedDays[dk]));
  const locked = daySt !== "draft" || !!(pv.sent && pv.sent[pv.day]);
  const dayDoctorCount = {};
  DAYS.forEach((d) => (pv.days[d.key] || []).forEach((x) => dayDoctorCount[x.doctorId] = (dayDoctorCount[x.doctorId] || 0) + 1));
  const total = DAYS.reduce((s, d) => s + (pv.days[d.key] || []).length, 0);
  const shiftsOf = pv.shifts[pv.day] || (pv.shifts[pv.day] = { AM: {}, PM: {} });
  const startTime = shiftsOf.AM.startTime || "";
  const startId = pv.startDoc[pv.day] || "";
  const startDoctor = startId ? state.doctors.get(startId) : null;
  const pmStartTime = shiftsOf.PM.startTime || "";
  const pmStartId = pv.startDocPM[pv.day] || "";
  const pmStartDoctor = pmStartId ? state.doctors.get(pmStartId) : null;
  const lastDate = planDayKey(ws, DAYS.length - 1);
  el.innerHTML = `
    <div class="pcard">
      <div class="seg"><button data-w="cur" class="${pv.week === "cur" ? "active" : ""}">This week</button><button data-w="next" class="${pv.week === "next" ? "active" : ""}">Next week</button></div>
      <div class="rep-tools no-print">
        <button class="btn btn-soft btn-sm no-print tool-ico" id="pl-print" title="Print / PDF" aria-label="Print / PDF"><i class="bi bi-printer" aria-hidden="true"></i></button>
        <button class="btn btn-soft btn-sm no-print tool-ico" id="pl-xls" title="Export Excel" aria-label="Export Excel"><i class="bi bi-file-earmark-excel" aria-hidden="true"></i></button>
        <button class="btn btn-soft btn-sm no-print tool-ico" id="pl-img" title="Report image" aria-label="Report image"><i class="bi bi-image" aria-hidden="true"></i></button>
      </div>
      <div class="d-flex justify-content-between align-items-center mb-2">
        <div class="small text-secondary">from ${esc(fmtShortDate(ws))} to ${esc(fmtShortDate(lastDate))}</div>
        ${saved ? saved.status === "approved" ? `<span class="badge-soft b-success">Approved by the manager</span>` : saved.partiallyApproved ? `<span class="badge-soft b-gold">Partially approved${saved.approvedCount ? ` (${saved.approvedCount})` : ""}</span>` : saved.status === "submitted" ? `<span class="badge-soft b-gold">Waiting for manager approval</span>` : `<span class="badge-soft b-secondary">Not sent</span>` : `<span class="badge-soft b-secondary">Not sent</span>`}
      </div>
      ${dayReopened ? `<div class="alert alert-warning py-2 small mb-2"><i class="bi bi-unlock ms-1"></i> The manager unlocked this day so you can edit it. Fix what is needed and send it again for approval.</div>` : ""}
      ${saved && ((saved.rejectedDays || []).length || (saved.rejectedVisitIds || []).length) ? `<div class="warn-dup d-block mb-2">Returned for editing: ${esc((saved.rejectedDays || []).map((k) => DAYS.find((d) => d.key === k)?.name || k).join(", ") || "some visits")}. Fix it and submit again.</div>` : ""}
      <div class="daytabs">${DAYS.map((d, i) => {
    const k = planDayKey(ws, i);
    return `<button class="daytab ${pv.day === d.key ? "active" : ""}" data-d="${d.key}">${d.name}<small>${esc(fmtShortDate(k))} <span class="cnt">${(pv.days[d.key] || []).length}</span></small></button>`;
  }).join("")}</div>
      <div class="d-flex justify-content-between align-items-center mt-3 mb-2"><b style="color:var(--title)">Visits ${DAYS[idx].name} \xB7 ${esc(fmtShortDate(dk))}</b><span class="ms-2">${DAY_ST[daySt]}</span></div>
      <div id="pl-list">${list.length ? list.map((x, i) => `<div class="vitem plan-item"><div class="av">${i + 1}</div>
        <div class="t"><b>${esc(x.doctorName)}</b><small>${esc(x.specialty || "")} ${x.specialty ? "\xB7" : ""} ${esc(x.area || "")}</small></div>
        ${locked ? `<span class="small">${esc(x.shift || "\u2014")}</span>` : `<div class="plan-ctrls"><select class="form-select form-select-sm plan-shift-sel" data-visit-shift="${i}" aria-label="Shift"><option value="" ${!x.shift ? "selected" : ""}>Shift</option><option ${x.shift === "AM" ? "selected" : ""}>AM</option><option ${x.shift === "PM" ? "selected" : ""}>PM</option></select><button class="btn btn-soft btn-sm" data-up="${i}" title="Move up" aria-label="Move up" ${i === 0 ? "disabled" : ""}><i class="bi bi-arrow-up"></i></button>
        <button class="btn btn-soft btn-sm" data-dn="${i}" title="Move down" aria-label="Move down" ${i === list.length - 1 ? "disabled" : ""}><i class="bi bi-arrow-down"></i></button>
        <button class="btn btn-soft btn-sm text-danger" data-rm="${i}" title="Remove" aria-label="Remove"><i class="bi bi-trash"></i></button></div>`}</div>`).join("") : empty("bi-calendar-plus", "No visits on this day")}</div>
      ${locked ? "" : `<button class="btn btn-soft w-100 mt-2" id="pl-add"><i class="bi bi-plus-lg ms-1"></i> Add a doctor to this day</button>`}
      ${(() => {
    const logged = (state.visits || []).filter((v) => v.dayKey === dk).sort((a, b) => String(a.deviceTime || "").localeCompare(String(b.deviceTime || "")));
    return `<div class="plan-logged"><b style="color:var(--title)">Visits logged on this day</b>
          ${logged.length ? logged.map((v, i) => {
      const prev = i > 0 ? logged[i - 1] : null;
      const km = prev && Number.isFinite(v.lat) && Number.isFinite(prev.lat) ? haversine(prev.lat, prev.lng, v.lat, v.lng) : null;
      return `<div class="vitem done"><div class="av done-mark"><i class="bi bi-check-lg"></i></div>
              <div class="t"><b>${esc(v.doctorName)}</b><small>${esc(v.area || "")} \xB7 ${fmtTime(v.deviceTime)}${v.visitType === "double" ? " \xB7 double" : ""}</small></div></div>`;
    }).join("") : `<div class="small text-secondary">No visits logged on this day yet.</div>`}</div>`;
  })()}
    </div>
    <div class="pcard plan-start">
      <h6 class="mb-2"><i class="bi bi-sunrise ms-1"></i> AM day start \u2014 ${DAYS[idx].name} <span class="badge-soft b-secondary">Optional</span></h6>
      <div class="row g-2">
        <div class="col-12 col-sm-5"><label class="form-label small mb-1" for="pl-start-time">Start time</label><input class="form-control form-control-sm" id="pl-start-time" type="time" value="${esc(startTime)}" ${locked ? "readonly" : ""}></div>
        <div class="col-12 col-sm-7"><label class="form-label small mb-1" for="pl-start-btn">Start point \u2014 one doctor from this day</label><button type="button" class="form-control form-control-sm text-start plan-pick-btn" id="pl-start-btn" ${locked ? "disabled" : ""}><i class="bi bi-list-ul ms-1"></i> ${startDoctor ? esc(startDoctor.name) : "Choose the start point"}</button></div>
      </div>
      <div class="small text-secondary mt-2">${startDoctor ? `<i class="bi bi-pin-map"></i> ${esc(startDoctor.name)}${startDoctor.area ? " \xB7 " + esc(startDoctor.area) : ""}` : "You can leave this empty if there is no AM visit."}</div>
    </div>
    <div class="pcard plan-start">
      <h6 class="mb-2"><i class="bi bi-sunset ms-1"></i> PM day start \u2014 ${DAYS[idx].name} <span class="badge-soft b-gold">Required</span></h6>
      <div class="row g-2">
        <div class="col-12 col-sm-5"><label class="form-label small mb-1" for="pl-start-time-pm">Start time *</label><input class="form-control form-control-sm" id="pl-start-time-pm" type="time" value="${esc(pmStartTime)}" ${locked ? "readonly" : ""}></div>
        <div class="col-12 col-sm-7"><label class="form-label small mb-1" for="pl-start-btn-pm">Start point * \u2014 one doctor from this day</label><button type="button" class="form-control form-control-sm text-start plan-pick-btn" id="pl-start-btn-pm" ${locked ? "disabled" : ""}><i class="bi bi-list-ul ms-1"></i> ${pmStartDoctor ? esc(pmStartDoctor.name) : "Choose the start point"}</button></div>
      </div>
      <div class="small text-secondary mt-2">${pmStartDoctor ? `<i class="bi bi-pin-map"></i> ${esc(pmStartDoctor.name)}${pmStartDoctor.area ? " \xB7 " + esc(pmStartDoctor.area) : ""}` : list.length ? "Required before you send the plan." : "Add doctors to this day first, then choose where the PM shift starts."}</div>
    </div>
    ${locked ? `<div class="alert alert-secondary py-2 small">${daySt === "approved" ? "The manager approved this day. Ask them to reopen it if you need changes." : "This day was sent to the manager and is locked until they review it."}</div>` : `<button class="btn btn-gold w-100 py-3" id="pl-submit-day"><i class="bi bi-send ms-1"></i> Submit plan for ${DAYS[idx].name} (${list.length})</button>`}`;
  const redraw = () => viewPlan(el);
  const planStatus = saved ? saved.status === "approved" ? "Approved" : saved.status === "submitted" ? "Waiting for approval" : "Not sent" : "Not sent";
  const planPart = () => ({
    name: "Weekly plan",
    headers: ["Day", "Date", "Visits", "AM start", "AM point", "PM start", "PM point", "Doctors"],
    rows: DAYS.map((d, i) => {
      const k = planDayKey(ws, i), lv = abs[k], sh = pv.shifts[d.key] || {}, st = pv.startDoc[d.key] ? state.doctors.get(pv.startDoc[d.key])?.name || "" : "", stPm = pv.startDocPM[d.key] ? state.doctors.get(pv.startDocPM[d.key])?.name || "" : "";
      return [
        d.name,
        k,
        (pv.days[d.key] || []).length,
        fmtClock(sh.AM?.startTime) || "\u2014",
        st || "\u2014",
        fmtClock(sh.PM?.startTime) || "\u2014",
        stPm || "\u2014",
        lv ? `${lv.type} (${lv.status})` : (pv.days[d.key] || []).map((x, n) => `${n + 1}. ${x.doctorName}${x.area ? " - " + x.area : ""}${x.shift ? " (" + x.shift + ")" : ""}`).join(" | ") || "\u2014"
      ];
    })
  });
  const dayPart = () => ({
    name: `Plan for ${DAYS[idx].name}`,
    headers: ["#", "Doctor", "Specialty", "Area", "Shift", "Status"],
    rows: list.map((x, n) => [n + 1, x.doctorName, x.specialty || "", x.area || "", x.shift || "", dayStatusOf(saved, pv.day, dk) === "approved" ? "Approved" : daySt === "submitted" ? "Sent" : "Draft"])
  });
  const planFilter = `Week ${ws} \u2192 ${lastDate} \xB7 ${DAYS[idx].name} ${dk} \xB7 ${planStatus}`;
  const plp = $("#pl-print", el);
  if (plp) plp.onclick = () => printReport({ title: "Weekly plan", sub: `${state.rep.name} \xB7 from ${fmtShortDate(ws)} to ${fmtShortDate(lastDate)}`, filter: planFilter, meta: [`${total} visits`, planStatus], parts: [planPart(), dayPart()], brand: state.branding });
  const plx = $("#pl-xls", el);
  if (plx) plx.onclick = () => exportParts({ filename: `plan-${ws}.xlsx`, parts: [planPart(), dayPart()], dir: "rtl" });
  $("#pl-img", el).onclick = () => openReportImage({ title: "Weekly plan", sub: `${state.rep.name} \xB7 from ${fmtShortDate(ws)} to ${fmtShortDate(lastDate)}`, filter: planFilter, meta: [`${total} visits`, planStatus], parts: [planPart(), dayPart()], brand: state.branding, filename: `plan-${ws}.png` });
  $$(".seg button", el).forEach((b) => b.onclick = () => {
    if (pv.dirty && !confirm("You have unsaved changes. Discard them?")) return;
    pv.week = b.dataset.w;
    pv.days = null;
    pv.dirty = false;
    redraw();
  });
  $$(".daytab", el).forEach((b) => b.onclick = () => {
    pv.day = b.dataset.d;
    redraw();
  });
  if (locked) return;
  const timeInput = $("#pl-start-time", el);
  if (timeInput) timeInput.oninput = () => {
    pv.shifts[pv.day].AM.startTime = timeInput.value;
    pv.dirty = true;
  };
  const startBtn = $("#pl-start-btn", el);
  if (startBtn) startBtn.onclick = () => {
    pickStartPointSheet(list, startId, (d) => {
      pv.startDoc[pv.day] = d.doctorId;
      pv.shifts[pv.day].AM.startPoint = d.doctorName;
      pv.dirty = true;
      redraw();
    });
  };
  const pmTimeInput = $("#pl-start-time-pm", el);
  if (pmTimeInput) pmTimeInput.oninput = () => {
    pv.shifts[pv.day].PM.startTime = pmTimeInput.value;
    pv.dirty = true;
  };
  const pmStartBtn = $("#pl-start-btn-pm", el);
  if (pmStartBtn) pmStartBtn.onclick = () => {
    pickStartPointSheet(list, pmStartId, (d) => {
      pv.startDocPM[pv.day] = d.doctorId;
      pv.shifts[pv.day].PM.startPoint = d.doctorName;
      pv.dirty = true;
      redraw();
    });
  };
  $$("[data-visit-shift]", el).forEach((input) => input.onchange = () => {
    list[Number(input.dataset.visitShift)].shift = input.value;
    pv.dirty = true;
    redraw();
  });
  $("#pl-add", el).onclick = () => {
    const usedDay = new Set((pv.days[pv.day] || []).map((x) => String(x.doctorId || "")));
    pickDoctorSheet((d) => {
      if (usedDay.has(String(d.id))) {
        toast2("This doctor is already in this day.", "err");
        return;
      }
      if (visitDoneToday(d.id, dk)) {
        toast2(DOCTOR_TODAY_MSG, "err", 4500);
        return;
      }
      usedDay.add(String(d.id));
      pv.days[pv.day].push({ doctorId: d.id, doctorName: d.name, area: d.area, specialty: d.specialty || "" });
      pv.dirty = true;
      redraw();
    }, { title: "Add a doctor to this day", exclude: usedDay, filters: true });
  };
  $("#pl-list", el).addEventListener("click", (e) => {
    const b = e.target.closest("button");
    if (!b) return;
    const L = pv.days[pv.day];
    if (b.dataset.rm !== void 0) L.splice(+b.dataset.rm, 1);
    else if (b.dataset.up !== void 0) {
      const i = +b.dataset.up;
      [L[i - 1], L[i]] = [L[i], L[i - 1]];
    } else if (b.dataset.dn !== void 0) {
      const i = +b.dataset.dn;
      [L[i + 1], L[i]] = [L[i], L[i + 1]];
    } else return;
    pv.dirty = true;
    redraw();
  });
  const submitBtn = $("#pl-submit-day", el);
  if (submitBtn) submitBtn.onclick = async () => {
    if (!list.length) return toast2("Add at least one doctor to this day before submitting.", "err");
    const noShift = list.filter((x) => x.shift !== "AM" && x.shift !== "PM");
    if (noShift.length) return toast2(`Choose AM or PM for: ${noShift.map((x) => x.doctorName).join(", ")}`, "err");
    if (!pv.shifts[pv.day].PM.startTime) return toast2("Set the PM start time for this day.", "err");
    if (!pv.startDocPM[pv.day]) return toast2("Choose the PM start point for this day (one doctor from the plan).", "err");
    if (!await confirmBox(`Send ${DAYS[idx].name}'s plan (${list.length} visits) to the manager? Only this day is sent.`, "Submit day")) return;
    submitBtn.disabled = true;
    try {
      await savePlanDay(ws, pv.day, list, pv.shifts, pv.startDoc[pv.day], true, pv.startDocPM[pv.day]);
      pv.dirty = false;
      pv.sent = pv.sent || {};
      pv.sent[pv.day] = true;
      pv.days = null;
      toast2(`${DAYS[idx].name} sent to the manager`, "ok");
      redraw();
    } catch (e) {
      submitBtn.disabled = false;
      toast2(authErrorText(e), "err", 9e3);
    }
  };
}
var dv = { q: "", spec: "", brick: "" };
function viewDoctors(el) {
  if (!state.ready.d) {
    el.innerHTML = skeleton(5);
    return;
  }
  const allDocs = [...state.doctors.values()].filter((d) => areaAllowed(S(d.area)));
  const uniqOf = (k) => [...new Set(allDocs.map((d) => S(d[k])).filter(Boolean))].sort((a, b) => a.localeCompare(b, "ar"));
  const specs = uniqOf("specialty"), bricks = uniqOf("brick");
  el.innerHTML = `<div class="pcard"><div class="d-flex gap-2 mb-2"><input id="dq" class="form-control" placeholder="Search by name or area..." value="${esc(dv.q)}">
    ${""}
    ${can2("actions", "print") ? `<button class="btn btn-soft no-print tool-ico" id="d-print" style="white-space:nowrap" title="Print / PDF"><i class="bi bi-printer"></i></button>` : ""}
    ${can2("actions", "export") ? `<button class="btn btn-soft no-print tool-ico" id="d-xls" style="white-space:nowrap" title="Export Excel"><i class="bi bi-file-earmark-excel"></i></button>` : ""}
    <button class="btn btn-soft no-print tool-ico" id="d-img" style="white-space:nowrap" title="Report image" aria-label="Report image"><i class="bi bi-image"></i></button></div>
    <div class="row g-2 mb-3">
      <div class="col-6"><select id="dspec" class="form-select form-select-sm" aria-label="Filter by specialty"><option value="">All specialties</option>${specs.map((v) => `<option value="${esc(v)}" ${dv.spec === v ? "selected" : ""}>${esc(v)}</option>`).join("")}</select></div>
      <div class="col-6"><select id="dbrick" class="form-select form-select-sm" aria-label="Filter by brick"><option value="">All bricks</option>${bricks.map((v) => `<option value="${esc(v)}" ${dv.brick === v ? "selected" : ""}>${esc(v)}</option>`).join("")}</select></div>
    </div>
    <div id="dlist"></div></div>`;
  const draw = () => {
    const q = normText(dv.q);
    const L = allDocs.filter((d) => (!q || normText(d.name).includes(q) || normText(d.area).includes(q)) && (!dv.spec || S(d.specialty) === dv.spec) && (!dv.brick || S(d.brick) === dv.brick)).sort((a, b) => S(a.name).localeCompare(S(b.name), "ar"));
    el._L = L;
    $("#dlist", el).innerHTML = (L.length ? `<div class="small text-secondary mb-2">${L.length} Doctor${L.length === 1 ? "" : "s"}</div>` : "") + (L.length ? L.map((d) => `<button class="vitem" data-id="${esc(d.id)}"><div class="av"><i class="bi bi-person-badge"></i></div>
      <div class="t"><b>${esc(d.name)}</b><small>${esc(d.specialty || "")} ${d.specialty ? "\xB7" : ""} ${esc(d.area)}</small></div></button>`).join("") : empty("bi-people", dv.spec || dv.brick || dv.q ? "No doctor matches these filters" : "No doctors. Doctors are assigned by the manager."));
  };
  draw();
  $("#dq", el).oninput = (e) => {
    dv.q = e.target.value;
    draw();
  };
  const specSel = $("#dspec", el), brickSel = $("#dbrick", el);
  if (specSel) specSel.onchange = () => {
    dv.spec = specSel.value;
    draw();
  };
  if (brickSel) brickSel.onchange = () => {
    dv.brick = brickSel.value;
    draw();
  };
  const dPart = () => ({
    name: "My doctors",
    headers: ["Doctor", "Specialty", "Area", "Phone", "Address", "Reference location"],
    rows: (el._L || []).map((d) => [d.name, d.specialty || "", d.area || "", d.phone || "", d.address || "", d.refLocation ? "Recorded" : "Not recorded"])
  });
  const dpb = $("#d-print", el);
  if (dpb) dpb.onclick = () => printReport({ title: "My doctors", sub: `${state.rep.name} \xB7 ${(el._L || []).length} Doctor`, meta: [dv.q ? `Search: ${dv.q}` : "All doctors", dv.spec ? `Specialty: ${dv.spec}` : "", dv.brick ? `Brick: ${dv.brick}` : ""].filter(Boolean), parts: [dPart()], brand: state.branding });
  const dxb = $("#d-xls", el);
  if (dxb) dxb.onclick = () => exportParts({ filename: `my-doctors-${dayKeyOf()}.xlsx`, parts: [dPart()], dir: "rtl" });
  const dib = $("#d-img", el);
  if (dib) dib.onclick = () => openReportImage({ title: "My doctors", sub: `${state.rep.name} \xB7 ${(el._L || []).length} Doctor`, meta: [dv.q ? `Search: ${dv.q}` : "All doctors", dv.spec ? `Specialty: ${dv.spec}` : "", dv.brick ? `Brick: ${dv.brick}` : ""].filter(Boolean), parts: [dPart()], brand: state.branding, filename: `my-doctors-${dayKeyOf()}.png` });
  $("#dlist", el).addEventListener("click", (e) => {
    const b = e.target.closest("[data-id]");
    if (b) doctorForm(state.doctors.get(b.dataset.id));
  });
}
function doctorForm(d) {
  if (!d) return;
  openSheet(
    `<h5 class="fw-bold mb-3" style="color:var(--title)">${esc(d.name)}</h5>
    <div class="small text-secondary mb-1">${esc(d.specialty || "")}${d.specialty ? " \xB7 " : ""}${esc(d.area || "")}</div>
    ${d.address ? `<div class="small mb-1"><i class="bi bi-geo-alt"></i> ${esc(d.address)}</div>` : ""}
    ${d.phone ? `<div class="small mb-1"><i class="bi bi-telephone"></i> ${esc(d.phone)}</div>` : ""}
    <div class="small text-secondary mt-2"><i class="bi bi-lock"></i> Doctor details are managed by the manager.</div>
    ${d.refLocation ? '<div class="small text-secondary mt-2"><i class="bi bi-pin-map"></i> The clinic reference location is recorded and only the manager can change it.</div>' : ""}
    <div class="d-flex gap-2 mt-3"><button class="btn btn-soft flex-fill" data-close>Close</button></div>`,
    (sh, close) => {
    }
  );
}
var hv = { range: "all", tab: "leave", status: "all" };
var REQ_TABS = [["leave", "Leaves"], ["timeoff", "Time off"], ["expense", "Expenses"], ["carexpense", "Car expenses"], ["crequest", "Customer requests"], ["event", "Events"]];
var CAR_PLACES = /* @__PURE__ */ new Map();
var CAR_PENDING = /* @__PURE__ */ new Set();
var histEl = null;
var coordText = (p) => p ? `${p.lat.toFixed(5)}, ${p.lng.toFixed(5)}` : "";
var carPlace = (r, which) => {
  const stored = String(r[which + "Name"] || "").trim();
  if (stored) return stored;
  const p = carPoints(r)[which];
  if (!p) return "";
  const k = p.lat.toFixed(4) + "," + p.lng.toFixed(4);
  if (CAR_PLACES.has(k)) return CAR_PLACES.get(k) || coordText(p);
  if (!CAR_PENDING.has(k)) {
    CAR_PENDING.add(k);
    placeName(p.lat, p.lng).then((n) => {
      CAR_PLACES.set(k, n || "");
      CAR_PENDING.delete(k);
      if (n && histEl && document.contains(histEl)) {
        try {
          viewHistory(histEl);
        } catch (e) {
        }
      }
    }).catch(() => {
      CAR_PLACES.set(k, "");
      CAR_PENDING.delete(k);
    });
  }
  return coordText(p);
};
var shortPlace = (t2) => {
  const x = String(t2 || "").trim();
  return x.length > 12 ? x.slice(0, 11).trimEnd() + "\u2026" : x;
};
var carRoute = (r) => {
  const a = carPlace(r, "from"), b = carPlace(r, "to");
  if (!a && !b) return "";
  const full = `From: ${a || "\u2014"} \u2192 To: ${b || "\u2014"}`;
  return `<span class="rt-l">From:</span> <bdi class="rt-n">${esc(shortPlace(a) || "\u2014")}</bdi> <span class="rt-ar">\u2192</span> <span class="rt-l">To:</span> <bdi class="rt-n">${esc(shortPlace(b) || "\u2014")}</bdi>`;
};
var carRouteFull = (r) => `From: ${carPlace(r, "from") || "\u2014"} \u2192 To: ${carPlace(r, "to") || "\u2014"}`;
var statusWord = (st) => st === "approved" ? "Approved" : st === "rejected" ? "Rejected" : "Pending";
var statusBadge = (st) => st === "approved" ? '<span class="badge-soft b-success"><i class="bi bi-check2"></i> Approved</span>' : st === "rejected" ? '<span class="badge-soft b-danger"><i class="bi bi-x"></i> Rejected</span>' : '<span class="badge-soft b-gold"><i class="bi bi-hourglass-split"></i> Pending</span>';
var reqReason = (r) => S(r.rejectReason) || S(r.reason) || S(r.decisionNote) || S(r.managerNote) || "";
var reqDay = (r) => S(r.date) || S(r.from) || "";
var reqWhen = (r) => {
  if (r.kind === "leave" || r.kind === "timeoff") return `${esc(r.from || "")}${r.to && r.to !== r.from ? ` \u2192 ${esc(r.to)}` : ""}${r.startShift ? ` \xB7 ${esc(r.startShift)}\u2013${esc(r.endShift || "")}` : ""}`;
  if (r.kind === "carexpense") return `${esc(r.date || "")} \xB7 ${Number(r.km || 0).toFixed(1)} km \xB7 ${Number(r.amount || 0).toFixed(2)} EGP`;
  if (r.kind === "crequest") return `${esc(r.date || "")}${r.targetDate ? ` \xB7 target ${esc(r.targetDate)}` : ""}${r.amount ? ` \xB7 ${Number(r.amount).toFixed(2)} EGP` : ""}`;
  if (r.kind === "event") return `${esc(r.eventDate || r.date || "")}${r.venue ? ` \xB7 ${esc(r.venue)}` : ""}${r.inviteeCount ? ` \xB7 ${r.inviteeCount} doctors` : ""}`;
  if (r.kind === "expense") return `${esc(r.date || "")} \xB7 ${esc(r.type || "")} \xB7 ${Number(r.amount || 0).toFixed(2)} EGP`;
  return esc(reqDay(r));
};
var reqTitle = (r) => r.kind === "event" ? r.title || "Event" : r.type || (r.kind === "crequest" ? r.customerName || "Customer request" : "Request");
function reqPart(kind, list) {
  const base = { name: REQ_TABS.find(([k]) => k === kind)?.[1] || "Requests" };
  const st = (r) => statusWord(r.status);
  const why = (r) => reqReason(r);
  if (kind === "leave" || kind === "timeoff") return { ...base, headers: ["Type", "From", "To", "Start", "End", "Status", "Rejection reason", "Notes"], rows: list.map((r) => [r.type || "", r.from || "", r.to || "", r.startShift || "", r.endShift || "", st(r), why(r), r.description || ""]) };
  if (kind === "expense") return { ...base, headers: ["Date", "Type", "Amount (EGP)", "Status", "Rejection reason", "Notes"], rows: list.map((r) => [r.date || "", r.type || "", Number(r.amount || 0).toFixed(2), st(r), why(r), r.description || ""]) };
  if (kind === "carexpense") return { ...base, headers: ["Date", "From", "To", "Distance (km)", "Cost (EGP)", "Status", "Rejection reason", "Notes"], rows: list.map((r) => [r.date || "", carPlace(r, "from"), carPlace(r, "to"), Number(r.km || 0).toFixed(2), Number(r.amount || 0).toFixed(2), st(r), why(r), r.description || ""]) };
  if (kind === "crequest") return { ...base, headers: ["Date", "Customer", "Type", "Mobile", "Target date", "Cost (EGP)", "Status", "Rejection reason", "Notes"], rows: list.map((r) => [r.date || "", r.customerName || "", r.type || "", r.mobile || "", r.targetDate || "", r.amount ? Number(r.amount).toFixed(2) : "", st(r), why(r), r.description || ""]) };
  return { ...base, headers: ["Date", "Title", "Type", "Event date", "Venue", "Doctors", "Cost (EGP)", "Status", "Rejection reason"], rows: list.map((r) => [r.date || "", r.title || "", r.type || "", r.eventDate || "", r.venue || "", r.inviteeCount || 0, Number(r.amount || 0).toFixed(2), st(r), why(r)]) };
}
/* 6.348: every list opens newest first; the small arrow in the list header flips it to oldest first */
var SORTDESC = {};
var sortByKey = (list, keyFn, id) => list.slice().sort((a, b) => {
  const x = String(keyFn(a) || ""), y = String(keyFn(b) || "");
  return SORTDESC[id] === false ? x.localeCompare(y) : y.localeCompare(x);
});
var sortArrowBtn = (id) => `<button type="button" class="srt-tog" data-srt="${id}" title="${SORTDESC[id] === false ? "Oldest first" : "Newest first"}" aria-label="Sort by date" style="border:0;background:none;padding:0 6px;font-size:.85rem;line-height:1;opacity:.7;color:inherit"><i class="bi bi-arrow-down-up"></i></button>`;
function viewHistory(el) {
  if (!state.ready.v) {
    el.innerHTML = skeleton(5);
    return;
  }
  const today2 = dayKeyOf();
  const weekFrom = weekStartOf(today2), weekTo = addDays(weekFrom, 6);
  const monthTo = (() => {
    const d = /* @__PURE__ */ new Date(today2 + "T00:00:00");
    const e = new Date(d.getFullYear(), d.getMonth() + 1, 0);
    return `${e.getFullYear()}-${String(e.getMonth() + 1).padStart(2, "0")}-${String(e.getDate()).padStart(2, "0")}`;
  })();
  const WINDOWS = { today: [today2, today2], week: [weekFrom, weekTo], month: [today2.slice(0, 8) + "01", monthTo], all: ["0000", "9999"] };
  const [from, to] = WINDOWS[hv.range] || WINDOWS.all;
  ensureVisitsFrom(from);
  ensureReqsFrom(from);
  const inWin = (d) => {
    const k = String(d || "");
    return !!k && k >= from && k <= to;
  };
  const L = sortByKey(state.visits.filter((v) => inWin(v.dayKey)), (v) => String(v.dayKey || "") + " " + String(v.deviceTime || ""), "visits");
  const reqIn = (r) => {
    if (r.kind === "leave" || r.kind === "timeoff") {
      const a = S(r.from) || S(r.date), b = S(r.to) || a;
      return !!a && a <= to && b >= from;
    }
    return inWin(reqDay(r));
  };
  const reqs = (state.requests || []).filter(reqIn);
  const stOk = (r) => hv.status === "all" ? true : hv.status === "approved" ? r.status === "approved" : hv.status === "rejected" ? r.status === "rejected" : !r.status || r.status === "pending";
  const ofKindAll = (k) => reqs.filter((r) => r.kind === k).sort((a, b) => String(reqDay(b)).localeCompare(String(reqDay(a))));
  const ofKind = (k) => ofKindAll(k).filter(stOk);
  const tab2 = hv.tab;
  const reqList = sortByKey(tab2 === "visits" || tab2 === "plans" ? [] : ofKind(tab2), (r) => String(reqDay(r) || ""), "reqs");
  const tabReqs = tab2 === "visits" || tab2 === "plans" ? [] : ofKindAll(tab2);
  const stCount = { all: tabReqs.length, approved: tabReqs.filter((r) => r.status === "approved").length, pending: tabReqs.filter((r) => !r.status || r.status === "pending").length, rejected: tabReqs.filter((r) => r.status === "rejected").length };
  const plansAll = sortByKey([...state.plans.values()].filter((p) => p && p.weekStart && (from === "0000" || p.weekStart <= to && addDays(p.weekStart, 6) >= from)), (p) => String(p.weekStart || ""), "plans");
  const planVisits = (p) => Object.values(p.days || {}).reduce((n, arr) => n + (Array.isArray(arr) ? arr.length : 0), 0);
  const planState = (p) => (p.rejectedDays || []).length || (p.rejectedVisitIds || []).length ? "returned" : p.status === "approved" ? "approved" : p.status === "submitted" ? "submitted" : "draft";
  const planBadge = (p) => {
    const st = planState(p);
    return st === "approved" ? '<span class="badge-soft b-success"><i class="bi bi-check2"></i> Approved</span>' : st === "returned" ? '<span class="badge-soft b-danger"><i class="bi bi-arrow-return-left"></i> Returned</span>' : st === "submitted" ? '<span class="badge-soft b-gold"><i class="bi bi-hourglass-split"></i> Submitted</span>' : '<span class="badge-soft b-secondary"><i class="bi bi-pencil"></i> Draft</span>';
  };
  const rangeBtns = [["today", "Today"], ["week", "Week"], ["month", "Month"], ["all", "All"]];
  const stBtns = [["all", "All"], ["approved", "Approved"], ["pending", "Pending"], ["rejected", "Rejected"]];
  el.innerHTML = `<div class="pcard">
    <div class="seg">${rangeBtns.map(([k, t2]) => `<button data-r="${k}" class="${hv.range === k ? "active" : ""}">${t2}</button>`).join("")}</div>
    <div class="hist-tabs">${REQ_TABS.map(([k, t2]) => `<button data-t="${k}" class="${tab2 === k ? "on" : ""}">${t2} <span>${ofKindAll(k).length}</span></button>`).join("")}</div>
    <div class="seg seg-sm hist-st">${stBtns.map(([k, t2]) => `<button data-st="${k}" class="${hv.status === k ? "active" : ""}">${t2} <span>${stCount[k]}</span></button>`).join("")}</div>
    <div class="rep-tools no-print">
      <button class="btn btn-soft btn-sm no-print tool-ico" id="h-print" title="Print / PDF" aria-label="Print / PDF"><i class="bi bi-printer" aria-hidden="true"></i></button>
      <button class="btn btn-soft btn-sm no-print tool-ico" id="h-xls" title="Export Excel" aria-label="Export Excel"><i class="bi bi-file-earmark-excel" aria-hidden="true"></i></button>
      <button class="btn btn-soft btn-sm no-print tool-ico" id="h-img" title="Report image" aria-label="Report image"><i class="bi bi-image" aria-hidden="true"></i></button>
      <span class="live-dot${navigator.onLine ? "" : " off"}" id="h-live" role="status" aria-label="Updates live from the server" title="Updates live from the server"></span>
    </div>
    ${state.requestsError ? `<div class="alert alert-danger py-2 small mb-2">Your requests could not be loaded (${esc(authErrorText(state.requestsError))}). <button class="btn btn-soft btn-sm ms-2" id="h-retry">Try again</button></div>` : ""}
    ${tab2 === "plans" ? `<div class="small text-secondary mb-2">${plansAll.length} weekly plans ${sortArrowBtn("plans")}</div>
      ${plansAll.length ? plansAll.map((p) => `<button class="vitem hist-row" data-plan="${esc(p.id)}"><div class="av"><i class="bi bi-calendar3-week"></i></div>
        <div class="t"><b>Week of ${esc(p.weekStart)}</b><small>${planVisits(p)} visits \xB7 ${Object.keys(p.days || {}).filter((k) => (p.days[k] || []).length).length} days</small>
        ${planState(p) === "returned" ? `<small class="hist-note hist-rej"><i class="bi bi-exclamation-circle"></i> Returned for editing${(p.rejectedDays || []).length ? `: ${esc((p.rejectedDays || []).map((k) => DAYS.find((d) => d.key === k)?.name || k).join(", "))}` : ""}</small>` : ""}</div>
        ${planBadge(p)}</button>`).join("") : empty("bi-calendar3-week", "No weekly plan in this period")}` : tab2 === "visits" ? `<div class="small text-secondary mb-2">${L.length} visits ${sortArrowBtn("visits")}</div>
      ${L.length ? L.map((v) => `<button class="vitem" data-id="${v.id}"><div class="av"><i class="bi bi-clipboard2-check"></i></div>
      <div class="t"><b>${v._pending ? '<span class="vdot" title="Saved on the phone, waiting to upload"></span>' : ""}${esc(v.doctorName)}</b><small>${esc(fmtShortDate(v.dayKey))} \xB7 ${fmtTime(v.deviceTime)} \xB7 ${VISIT_KIND[v.kind]}${v.visitType === "double" ? " \xB7 double with " + esc(v.withManager) : ""}</small></div></button>`).join("") : empty("bi-clock-history", "No visits in this period")}` : `${tab2 === "leave" ? leaveBalanceCard(state.branding, leaveBalanceValue(), state.requests, String(today2).slice(0, 4), { id: "h-balance" }) : ""}<div class="small text-secondary mb-2">${reqList.length} ${esc((REQ_TABS.find(([k]) => k === tab2) || [])[1] || "records").toLowerCase()} ${sortArrowBtn("reqs")}</div>
      ${reqList.length ? reqList.map((r) => `<div class="vitem hist-row"><div class="av"><i class="bi ${r.kind === "leave" ? "bi-calendar-x" : r.kind === "carexpense" ? "bi-car-front" : r.kind === "crequest" ? "bi-inbox" : r.kind === "event" ? "bi-calendar-event" : "bi-receipt"}"></i></div>
        <div class="t"><b>${esc(reqTitle(r))}</b><small>${reqWhen(r)}</small>${r.description ? `<small class="hist-note">${esc(r.description)}</small>` : ""}${r.status === "rejected" && reqReason(r) ? `<small class="hist-note hist-rej"><i class="bi bi-exclamation-circle"></i> Reason: ${esc(reqReason(r))}</small>` : ""}${r.status === "rejected" && !reqReason(r) ? `<small class="hist-note hist-rej"><i class="bi bi-exclamation-circle"></i> Rejected by the manager</small>` : ""}</div>
        ${statusBadge(r.status)}${r.kind === "carexpense" && carRoute(r) ? `<small class="hist-note hist-route hist-route-wide" dir="ltr" title="${esc(carRouteFull(r))}">${carRoute(r)}</small>` : ""}</div>`).join("") : empty("bi-inbox", hv.status === "all" ? "Nothing in this period" : `No ${hv.status} requests in this period`)}`}
  </div>`;
  histEl = el;
  $$("[data-srt]", el).forEach((b) => b.onclick = () => { SORTDESC[b.dataset.srt] = SORTDESC[b.dataset.srt] === false; viewHistory(el); });
  const liveDot = $("#h-live", el);
  if (liveDot) {
    const syncLive = () => liveDot.classList.toggle("off", !navigator.onLine);
    syncLive();
    window.addEventListener("online", syncLive);
    window.addEventListener("offline", syncLive);
  }
  const retry = $("#h-retry", el);
  if (retry) retry.onclick = () => {
    retry.disabled = true;
    refreshRepData().catch(() => {
    }).then(() => viewHistory(el));
  };
  $$(".seg button", el).forEach((b) => b.onclick = () => {
    hv.range = b.dataset.r;
    viewHistory(el);
  });
  $$(".hist-tabs button", el).forEach((b) => b.onclick = () => {
    hv.tab = b.dataset.t;
    viewHistory(el);
  });
  $$(".hist-st button", el).forEach((b) => b.onclick = () => {
    hv.status = b.dataset.st;
    viewHistory(el);
  });
  const hPart = () => ({
    name: "My visits",
    headers: ["Date", "Time", "Doctor", "Area", "Visit type", "Notes"],
    rows: L.map((v) => [v.dayKey, fmtTime(v.deviceTime), v.doctorName, v.area || "", VISIT_KIND[v.kind] || "", v.notes || ""])
  });
  const plansPart = () => ({
    name: "My weekly plans",
    headers: ["Week", "From", "To", "Visits", "Days", "Status", "Returned days"],
    rows: plansAll.map((p) => [
      p.weekStart,
      p.weekStart,
      addDays(p.weekStart, 6),
      planVisits(p),
      Object.keys(p.days || {}).filter((k) => (p.days[k] || []).length).length,
      planState(p) === "returned" ? "Returned" : planState(p) === "approved" ? "Approved" : planState(p) === "submitted" ? "Submitted" : "Draft",
      (p.rejectedDays || []).map((k) => DAYS.find((d) => d.key === k)?.name || k).join(", ")
    ])
  });
  const partNow = () => tab2 === "visits" ? hPart() : tab2 === "plans" ? plansPart() : reqPart(tab2, reqList);
  const label = tab2 === "visits" ? "My visit log" : tab2 === "plans" ? "My weekly plans" : REQ_TABS.find(([k]) => k === tab2)?.[1] || "Requests";
  const stSummary = () => ({ name: "Status summary", headers: ["Status", "Requests"], rows: [["Approved", stCount.approved], ["Pending", stCount.pending], ["Rejected", stCount.rejected], ["Total", stCount.all]] });
  const hFilter = `${label} \xB7 ${hv.range === "all" ? "All dates" : `${from} \u2192 ${to}`}${tab2 === "visits" || tab2 === "plans" ? "" : ` \xB7 Status: ${hv.status === "all" ? "All (approved, pending, rejected)" : statusWord(hv.status)}`}`;
  const hStart = from === "0000" ? (tab2 === "visits" ? L[L.length - 1]?.dayKey : reqList[reqList.length - 1] && reqDay(reqList[reqList.length - 1])) || today2 : from;
  const hEnd = to === "9999" ? today2 : to;
  const simpleTab = tab2 === "visits" || tab2 === "plans";
  const rowCount = tab2 === "visits" ? L.length : tab2 === "plans" ? plansAll.length : reqList.length;
  const hp = $("#h-print", el);
  if (hp) hp.onclick = () => printReport({ title: label, sub: `${state.rep.name} \xB7 from ${fmtShortDate(hStart)} to ${fmtShortDate(hEnd)}`, filter: hFilter, meta: [hv.range === "all" ? "All records" : `${rowCount} records`], parts: simpleTab ? [partNow()] : [partNow(), stSummary()], brand: state.branding });
  const hx = $("#h-xls", el);
  if (hx) hx.onclick = () => exportParts({ filename: `${tab2}-${simpleTab ? "" : hv.status + "-"}${today2}.xlsx`, parts: simpleTab ? [partNow()] : [partNow(), stSummary()], dir: "rtl" });
  $("#h-img", el).onclick = () => openReportImage({ title: label, sub: `${state.rep.name} \xB7 from ${fmtShortDate(hStart)} to ${fmtShortDate(hEnd)}`, filter: hFilter, meta: [hv.range === "all" ? "All records" : `${rowCount} records`], parts: simpleTab ? [partNow()] : [partNow(), stSummary()], brand: state.branding, filename: `${tab2}-${simpleTab ? "" : hv.status + "-"}${today2}.png` });
  $$("[data-plan]", el).forEach((b) => b.onclick = () => {
    const p = state.plans.get(b.dataset.plan) || [...state.plans.values()].find((x) => String(x.id) === b.dataset.plan);
    if (!p) return;
    const days = DAYS.map((d, i) => ({ name: d.name, key: d.key, list: p.days?.[d.key] || [] }));
    openSheet(`<h5 class="fw-bold mb-2" style="color:var(--title)">Week of ${esc(p.weekStart)}</h5>
      <div class="mb-2">${planBadge(p)} <span class="badge-soft b-navy">${planVisits(p)} visits</span></div>
      ${planState(p) === "returned" ? `<div class="alert alert-danger py-2 small"><i class="bi bi-exclamation-circle ms-1"></i> Returned for editing: ${esc((p.rejectedDays || []).map((k) => DAYS.find((d) => d.key === k)?.name || k).join(", ") || "some visits")}. Open Plan, fix it and send again.</div>` : ""}
      <table class="table table-sm"><tbody>${days.map((d) => `<tr><th>${esc(d.name)}</th><td>${d.list.length ? d.list.map((x) => esc(x.doctorName || x.name || "")).join(", ") : "\u2014"}</td></tr>`).join("")}</tbody></table>
      <button class="btn btn-soft w-100 mt-2" data-close>Close</button>`);
  });
  $$(".vitem[data-id]", el).forEach((b) => b.onclick = () => {
    const v = state.visits.find((x) => x.id === b.dataset.id);
    if (!v) return;
    openSheet(
      `<h5 class="fw-bold" style="color:var(--title)">${esc(v.doctorName)}</h5>
      <div class="mb-2"><span class="badge-soft b-navy">${VISIT_KIND[v.kind]}</span> <span class="badge-soft b-gold">${VISIT_TYPE[v.visitType] || VISIT_TYPE.single}${v.visitType === "double" && v.withManager ? " with " + esc(v.withManager) : ""}</span></div>
      <table class="table table-sm"><tbody>
      <tr><th>Area</th><td>${esc(v.area)}</td></tr><tr><th>Time</th><td>${esc(fmtShortDate(v.dayKey))} ${fmtTime(v.deviceTime)}</td></tr>
      <tr><th>Products</th><td>${esc((v.products || []).join(",  ") || "\u2014")}</td></tr><tr><th>Samples</th><td>${esc((v.samples || []).join(",  ") || "\u2014")}</td></tr>
      <tr><th>Notes</th><td>${esc(v.notes)}</td></tr></tbody></table>
      <a class="btn btn-navy w-100" target="_blank" rel="noopener" href="${mapsLink(v.lat, v.lng)}"><i class="bi bi-geo-alt ms-1"></i> Open the location on the map</a>
      <div class="d-flex gap-2 mt-2 no-print"><button class="btn btn-soft flex-fill" id="vs-print"><i class="bi bi-printer ms-1"></i> Print / PDF</button>
      <button class="btn btn-soft flex-fill" id="vs-xls"><i class="bi bi-file-earmark-excel ms-1"></i> Excel</button>
      <button class="btn btn-soft tool-ico" id="vs-img" title="Report image" aria-label="Report image"><i class="bi bi-image"></i></button></div>`,
      (sh) => {
        const part = { name: "Visit", headers: ["Item", "Value"], rows: [
          ["Doctor", v.doctorName],
          ["Area", v.area || ""],
          ["Date and time", `${fmtShortDate(v.dayKey)} ${fmtTime(v.deviceTime)}`],
          ["Visit type", VISIT_KIND[v.kind] || ""],
          ["Single/Double", (VISIT_TYPE[v.visitType] || VISIT_TYPE.single) + (v.withManager ? " with " + v.withManager : "")],
          ["Products", (v.products || []).join(",  ") || "\u2014"],
          ["Samples", (v.samples || []).join(",  ") || "\u2014"],
          ["Notes", v.notes || ""]
        ] };
        $("#vs-print", sh).onclick = () => printReport({ title: "Visit details", sub: `${v.doctorName} \xB7 ${fmtShortDate(v.dayKey)} ${fmtTime(v.deviceTime)}`, meta: [`Rep: ${state.rep.name}`], parts: [part], brand: state.branding });
        $("#vs-xls", sh).onclick = () => exportParts({ filename: `visit-${v.dayKey}.xlsx`, parts: [part], dir: "rtl" });
        $("#vs-img", sh).onclick = () => openReportImage({ title: "Visit details", sub: `${v.doctorName} \xB7 ${fmtShortDate(v.dayKey)} ${fmtTime(v.deviceTime)}`, meta: [`Rep: ${state.rep.name}`], parts: [part], brand: state.branding, filename: `visit-${v.dayKey}.png` });
      }
    );
  });
}
var MORE_GROUPS = [
  ["Planning", [["leave", "Leaves", "bi-calendar-x"], ["timeoff", "Time Off Territory", "bi-geo-alt"]]],
  ["Expenses", [["expense", "Expenses", "bi-receipt"], ["carexpense", "Car Expenses", "bi-car-front"]]],
  ["Marketing", [["crequest", "Customer Request", "bi-inbox"], ["event", "Events", "bi-calendar-event"]]]
];
var MORE_SECTIONS = { leave: "b-leaves", timeoff: "b-timeoff", expense: "b-expenses", carexpense: "b-car", crequest: "b-requests", event: "b-events" };
var enabledMoreGroups = () => MORE_GROUPS.map(([title, entries]) => [title, entries.filter(([key]) => sectionEnabled(MORE_SECTIONS[key]))]).filter(([, entries]) => entries.length);
var moreAvailable = () => enabledMoreGroups().length > 0;
function viewMore(el) {
  el.innerHTML = `<div class="pcard rep-more"><h1>More</h1>${enabledMoreGroups().map(([group, links]) => `<section><h2>${group}</h2><div class="rep-more-list">${links.map(([key, title, icon]) => `<button type="button" data-work-form="${key}"><span class="rep-more-icon" aria-hidden="true"><i class="bi ${icon}"></i></span><span class="rep-more-name">${title}</span><i class="bi bi-chevron-right" aria-hidden="true"></i></button>`).join("")}</div></section>`).join("")}</div>`;
  $$("[data-work-form]", el).forEach((b) => b.onclick = () => {
    if (sectionEnabled(MORE_SECTIONS[b.dataset.workForm])) openWorkRequest(b.dataset.workForm, () => sectionEnabled(MORE_SECTIONS[b.dataset.workForm]));
  });
}
function openPasswordSheet() {
  const bioOn = bioEnabledFor(state.uid);
  openSheet(`<h5 class="fw-bold mb-3"><i class="bi bi-key ms-1"></i> Account and password</h5>
    <div class="bio-row"><div><b>${esc(bioName())}</b><small id="bio-note">${bioOn ? "Sign in without typing the password" : "Turn on to sign in without typing"}</small></div><button class="btn ${bioOn ? "btn-soft" : "btn-gold"} btn-sm" id="bio-tgl">${bioOn ? "Turn off" : "Turn on"}</button></div>
    <input id="p-old" type="password" maxlength="128" autocomplete="current-password" class="form-control mb-2" placeholder="Current password">
    <input id="p-new" type="password" maxlength="128" autocomplete="new-password" class="form-control mb-2" placeholder="New password (at least ${PASSWORD_MIN} characters)">
    <div id="p-msg"></div>
    <div class="form-actions mt-2"><button type="button" class="btn btn-soft" data-close>Cancel</button><button class="btn btn-gold" id="p-ok">Save</button></div>`, (s2, c2) => {
    const bt = $("#bio-tgl", s2);
    if (bt && !bioOn) bioReady().then((ok) => {
      if (ok) return;
      try {
        bt.remove();
      } catch (e) {
      }
      const note = $("#bio-note", s2);
      if (note) note.textContent = "Not available on this device. Sign in with your password.";
    }).catch(() => {
    });
    if (bt) bt.onclick = async () => {
      bt.disabled = true;
      try {
        if (bioEnabledFor(state.uid)) {
          bioForget();
          toast2(`${bioName()} login is off`, "ok");
          c2();
          return;
        }
        if (!await bioReady()) {
          try {
            bt.remove();
          } catch (e) {
          }
          const note = $("#bio-note", s2);
          if (note) note.textContent = "Not available on this device. Sign in with your password.";
          return;
        }
        await bioEnroll(state.uid, state.rep?.code || state.rep?.name || "");
        toast2(`${bioName()} login is on`, "ok");
        c2();
      } catch (e) {
        toast2(bioFriendly(e), "inf", 9e3);
        bt.disabled = false;
      }
    };
    $("#p-ok", s2).onclick = async () => {
      const o = $("#p-old", s2).value, n = $("#p-new", s2).value;
      if (String(n).length < PASSWORD_MIN) {
        $("#p-msg", s2).innerHTML = `<div class="alert alert-danger py-2">The new password must be at least ${PASSWORD_MIN} characters</div>`;
        return;
      }
      try {
        await changePassword(n, o);
        c2();
        toast2("Password changed", "ok");
      } catch (e) {
        $("#p-msg", s2).innerHTML = `<div class="alert alert-danger py-2">${esc(e.message || authErrorText(e))}</div>`;
      }
    };
  });
}
function openPhotoPicker(onDone) {
  const inp = document.createElement("input");
  inp.type = "file";
  inp.accept = "image/*";
  inp.style.display = "none";
  document.body.appendChild(inp);
  const done = () => {
    try {
      inp.remove();
    } catch (e) {
    }
  };
  inp.onchange = async () => {
    const f = inp.files && inp.files[0];
    if (!f) {
      done();
      return;
    }
    try {
      const url = await compressImage(f);
      await savePhoto(url);
      state.rep.photo = url;
      toast2("Photo saved", "ok");
      if (typeof onDone === "function") onDone();
    } catch (e) {
      toast2(authErrorText(e) || e.message, "err");
    } finally {
      done();
    }
  };
  inp.click();
}

// rep-manager.js
var today = () => dayKeyOf();
var mgr = () => state.mgr = state.mgr || { reps: [], visits: [], doctors: [], ready: false, error: "", repId: "" };
var isFull = () => String(state.me?.role || "") === "manager";
var loggedUid = "";
async function logAppSession() {
  const uid = String(state.uid || "");
  if (!uid || loggedUid === uid) return;
  loggedUid = uid;
  try {
    const ua = String(navigator.userAgent || "");
    const caps = (() => {
      try {
        return window.__sernovaNativeCaps || {};
      } catch (e) {
        return {};
      }
    })();
    const d = deviceNow();
    const inApp2 = !!(caps && (caps.model || caps.androidVersion || caps.appVer));
    const platform = inApp2 || /android/i.test(ua) ? "Android" : /iphone|ipad|ipod/i.test(ua) ? "iPhone" : "Browser";
    await wqSet((0, shared_fb_exports.doc)((0, shared_fb_exports.collection)(db, "appSessions")), {
      uid,
      name: String(state.me?.name || state.rep?.name || "").slice(0, 120),
      role: String(state.me?.role || "rep").slice(0, 20),
      code: String(state.rep?.code || state.me?.code || "").slice(0, 40),
      at: (0, shared_fb_exports.serverTimestamp)(),
      surface: "app",
      platform,
      model: String(d.model || "").slice(0, 60),
      os: String(d.os || "").slice(0, 60),
      appVer: String(caps && caps.appVer || window.__APP_BUILD || "").slice(0, 20),
      deviceId: String(d.id || "").slice(0, 40),
      agent: ua.slice(0, 180)
    });
  } catch (e) {
  }
}
async function startManager() {
  const m = mgr();
  m.ready = false;
  m.error = "";
  m.visits = [];
  m.reps = [];
  m.doctors = [];
  m.repId = "";
  bump();
  const uid = state.uid, full = isFull(), d = today();
  try {
    const uq = full ? (0, shared_fb_exports.collection)(db, "users") : (0, shared_fb_exports.query)((0, shared_fb_exports.collection)(db, "users"), (0, shared_fb_exports.where)("managerId", "==", uid));
    const vq = full ? (0, shared_fb_exports.query)((0, shared_fb_exports.collection)(db, "visits"), (0, shared_fb_exports.where)("dayKey", "==", d)) : (0, shared_fb_exports.query)((0, shared_fb_exports.collection)(db, "visits"), (0, shared_fb_exports.where)("managerId", "==", uid));
    const dq = full ? (0, shared_fb_exports.collection)(db, "doctors") : (0, shared_fb_exports.query)((0, shared_fb_exports.collection)(db, "doctors"), (0, shared_fb_exports.where)("managerId", "==", uid));
    const pq = full ? (0, shared_fb_exports.collection)(db, "plans") : (0, shared_fb_exports.query)((0, shared_fb_exports.collection)(db, "plans"), (0, shared_fb_exports.where)("managerId", "==", uid));
    const sq = full ? null : (0, shared_fb_exports.query)((0, shared_fb_exports.collection)(db, "visits"), (0, shared_fb_exports.where)("withManagerId", "==", uid));
    const [u, v, dd, pp, sv] = await Promise.all([
      (0, shared_fb_exports.getDocsFromServer)(uq),
      (0, shared_fb_exports.getDocsFromServer)(vq),
      (0, shared_fb_exports.getDocsFromServer)(dq),
      (0, shared_fb_exports.getDocsFromServer)(pq).catch(() => null),
      sq ? (0, shared_fb_exports.getDocsFromServer)(sq).catch(() => null) : Promise.resolve(null)
    ]);
    m.reps = u.docs.map((x) => ({ id: x.id, ...x.data() || {} })).filter((r) => String(r.status || "").toLowerCase() !== "deleted");
    const byId = /* @__PURE__ */ new Map();
    v.docs.forEach((x) => byId.set(x.id, { id: x.id, ...x.data() || {} }));
    if (sv) sv.docs.forEach((x) => {
      const d2 = { id: x.id, ...x.data() || {} };
      if (!byId.has(d2.id)) byId.set(d2.id, { ...d2, _shared: true });
    });
    const all = [...byId.values()];
    m.visits = (full ? all : all.filter((x) => S(x.dayKey) === d)).sort((a, b) => String(b.deviceTime || "").localeCompare(String(a.deviceTime || ""))).slice(0, 400);
    m.doctors = dd.docs.map((x) => ({ id: x.id, ...x.data() || {} }));
    m.plans = pp ? pp.docs.map((x) => ({ id: x.id, ...x.data() || {} })).filter((x) => !isFull() || true).sort((a, b) => String(b.weekStart || "").localeCompare(String(a.weekStart || ""))).slice(0, 60) : [];
    /* 6.362: the admin's Team dialog saves the manager under the id it resolves for him, which is not
       always the uid he signs in with. Pull by every handle he has and merge, so the team is never empty. */
    if (!full) {
      const extra = [];
      const addE = (v) => {
        const s = S(v);
        if (s && s !== S(uid) && extra.indexOf(s) < 0) extra.push(s);
      };
      const me0 = state.me || {};
      addE(me0.repId);
      addE(me0.uid);
      addE(me0.id);
      const codeE = normCode((state.rep && state.rep.code) || me0.code || "");
      const nmE = (state.rep && state.rep.name) || me0.name || "";
      const recE = (state.managers || []).find((x) => (codeE && normCode(x.code) === codeE) || (nmE && mgrKeyOf(x.name) === mgrKeyOf(nmE)));
      if (recE) {
        addE(recE.id);
        addE(recE.uid);
        addE(recE.loginUid);
        addE(recE.authUid);
      }
      for (const idE of extra) {
        const qu = await (0, shared_fb_exports.getDocs)((0, shared_fb_exports.query)((0, shared_fb_exports.collection)(db, "users"), (0, shared_fb_exports.where)("managerId", "==", idE))).catch(() => null);
        if (qu) qu.docs.forEach((x) => {
          const o = { id: x.id, ...x.data() || {} };
          if (String(o.status || "").toLowerCase() !== "deleted" && !m.reps.some((r) => r.id === o.id)) m.reps.push(o);
        });
        const qv = await (0, shared_fb_exports.getDocs)((0, shared_fb_exports.query)((0, shared_fb_exports.collection)(db, "visits"), (0, shared_fb_exports.where)("managerId", "==", idE))).catch(() => null);
        if (qv) qv.docs.forEach((x) => {
          const o = { id: x.id, ...x.data() || {} };
          if (!m.visits.some((v) => v.id === o.id)) m.visits.push(o);
        });
        const qd = await (0, shared_fb_exports.getDocs)((0, shared_fb_exports.query)((0, shared_fb_exports.collection)(db, "doctors"), (0, shared_fb_exports.where)("managerId", "==", idE))).catch(() => null);
        if (qd) qd.docs.forEach((x) => {
          const o = { id: x.id, ...x.data() || {} };
          if (!m.doctors.some((d3) => d3.id === o.id)) m.doctors.push(o);
        });
        const qp = await (0, shared_fb_exports.getDocs)((0, shared_fb_exports.query)((0, shared_fb_exports.collection)(db, "plans"), (0, shared_fb_exports.where)("managerId", "==", idE))).catch(() => null);
        if (qp) qp.docs.forEach((x) => {
          const o = { id: x.id, ...x.data() || {} };
          if (!(m.plans || []).some((p3) => p3.id === o.id)) m.plans.push(o);
        });
      }
      m.visits.sort((a, b) => String(b.deviceTime || "").localeCompare(String(a.deviceTime || "")));
    }
    m.ready = true;
  } catch (e) {
    m.error = String(e && (e.code || e.message) || e);
  }
  bump();
}
var repById = (id) => (mgr().reps || []).find((r) => r.id === id) || null;
var visitsOf = (id) => (mgr().visits || []).filter((v) => S(v.repId) === S(id));
var riskBadge = (v) => {
  const r = riskForVisit(v, mgr().visits, null);
  if (!v.geo && !v.lat) return `<span class="badge-soft" style="background:rgba(120,130,150,.18);color:#6b7686">No location</span>`;
  if (r.level === "suspect") return `<span class="badge-soft" style="background:rgba(198,47,62,.16);color:#C62F3E">Suspected</span>`;
  if (r.level === "check") return `<span class="badge-soft" style="background:rgba(201,162,75,.2);color:#9a7420">Needs review</span>`;
  return `<span class="badge-soft" style="background:rgba(30,142,90,.14);color:#1E8E5A">OK</span>`;
};
function mgrViewTeam(el) {
  const m = mgr();
  if (!m.ready && !m.error) {
    el.innerHTML = `<div class="pcard"><div class="spinner-border spinner-border-sm text-warning"></div> Loading your team\u2026</div>`;
    return;
  }
  if (m.error) {
    el.innerHTML = `<div class="pcard"><h6 class="text-danger">Could not load the team</h6>
      <div class="small text-secondary">${esc(m.error)}</div>
      <button class="btn btn-soft btn-sm mt-2" id="mgr-retry">Try again</button></div>`;
    const b = $("#mgr-retry", el);
    if (b) b.onclick = () => startManager();
    return;
  }
  const d = today(), vs = m.visits;
  const late = vs.filter((v) => S(v.kind) === "late").length;
  const unplanned = vs.filter((v) => S(v.kind) === "unplanned").length;
  const active = new Set(vs.map((v) => S(v.repId))).size;
  el.innerHTML = `<div class="pcard">
      <div class="d-flex justify-content-between align-items-center mb-2">
        <div><div class="fw-bold">Today</div><small class="text-secondary">${esc(state.me?.name || "")} \xB7 ${isFull() ? "General manager" : "Team manager"}</small></div>
        <span class="badge-soft" style="background:rgba(201,162,75,.2);color:#9a7420">${m.reps.length} reps</span>
      </div>
      <div class="stat"><div><b>${vs.length}</b><span>visits</span></div><div><b>${active}</b><span>active</span></div><div><b>${late}</b><span>late</span></div></div>
      <div class="small text-secondary mt-2">${unplanned} unplanned visit${unplanned === 1 ? "" : "s"} logged today</div>
    </div>
    <div class="pcard"><h6>Plans</h6>
      ${(m.plans || []).length ? (m.plans || []).slice(0, 12).map((p) => `<div class="d-flex justify-content-between align-items-center py-1">
        <span class="small">${esc(repById(p.repId)?.name || p.repName || "")} \xB7 ${esc(String(p.weekStart || ""))}</span>
        <span class="badge-soft" style="background:rgba(120,130,150,.16);color:inherit">${esc(String(p.status || ""))}</span></div>`).join("") : `<div class="text-secondary small">No plans for your team yet.</div>`}
    </div>
    <div class="pcard"><h6>Reps</h6>
      ${(m.reps.length ? m.reps : [{ id: "", name: "No reps in your team", code: "" }]).map((r) => {
    const n = visitsOf(r.id).length;
    return `<button class="witem w-100 text-start" data-rep="${esc(r.id)}" ${r.id ? "" : "disabled"}>
          <div class="d-flex justify-content-between align-items-center"><b>${esc(r.name || "")}</b><span class="badge-soft" style="background:rgba(120,130,150,.16);color:inherit">${n} today</span></div>
          <small class="text-secondary">${esc([r.code, r.area].filter(Boolean).join(" \xB7 "))}</small></button>`;
  }).join("")}
    </div>`;
  $$("[data-rep]", el).forEach((b) => b.onclick = () => {
    mgr().repId = b.dataset.rep;
    openRepSheet();
  });
}
function openRepSheet() {
  const r = repById(mgr().repId);
  if (!r) return;
  const vs = visitsOf(r.id);
  openSheet(`<h5 class="fw-bold mb-1">${esc(r.name || "")}</h5>
    <div class="small text-secondary mb-3">${esc([r.code, r.area].filter(Boolean).join(" \xB7 "))} \xB7 ${vs.length} visit${vs.length === 1 ? "" : "s"} today</div>
    ${vs.length ? vs.map((v) => `<div class="pcard mb-2"><div class="d-flex justify-content-between align-items-center"><b>${esc(v.doctorName || "")}</b>${riskBadge(v)}</div>
      <small class="text-secondary">${esc(v.area || "")} \xB7 ${fmtTime(v.deviceTime)} \xB7 ${esc(String(v.kind || ""))}</small></div>`).join("") : `<div class="text-secondary small">No visits logged today.</div>`}`);
}
function mgrViewVisits(el) {
  const m = mgr();
  if (!m.ready && !m.error) {
    el.innerHTML = `<div class="pcard"><div class="spinner-border spinner-border-sm text-warning"></div> Loading visits\u2026</div>`;
    return;
  }
  if (m.error) {
    el.innerHTML = `<div class="pcard"><h6 class="text-danger">Could not load visits</h6><div class="small text-secondary">${esc(m.error)}</div></div>`;
    return;
  }
  const vs = sortByKey(m.visits || [], (v) => String(v.dayKey || "") + " " + String(v.deviceTime || ""), "mgrvisits");
  const pending2 = vs.filter((v) => !v.review);
  el.innerHTML = `<div class="pcard">
      <button class="btn btn-gold w-100 mb-2" id="mgr-add-visit"><i class="bi bi-plus-circle ms-1"></i> Log my own visit</button>
      <div class="small text-secondary">Your own visits are saved under your name and reviewed by the general manager.</div></div>
    <div class="pcard"><div class="d-flex justify-content-between align-items-center">
      <h6 class="mb-0">Today's visits ${sortArrowBtn("mgrvisits")}</h6><span class="badge-soft" style="background:rgba(201,162,75,.2);color:#9a7420">${pending2.length} to review</span></div>
      <div class="small text-secondary mt-1">Tap a visit to review it. Every visit keeps its location data and its source (app or browser).</div></div>
    ${vs.length ? vs.map((v) => {
    const rep = repById(v.repId);
    const rv = v.review ? `<span class="badge-soft" style="background:rgba(30,142,90,.14);color:#1E8E5A">${esc(String(v.review.status || ""))}</span>` : riskBadge(v);
    return `<button class="pcard w-100 text-start mb-2" data-v="${esc(v.id)}">
        <div class="d-flex justify-content-between align-items-center"><b>${esc(v.doctorName || "")}</b>${rv}</div>
        <small class="text-secondary">${esc(rep?.name || v.repName || "")} \xB7 ${esc(v.area || "")} \xB7 ${fmtTime(v.deviceTime)}${v._shared || v.withManagerId && v.withManagerId === state.uid ? " \xB7 double with you" : ""}${v.verifiedSource === false ? " \xB7 browser (unverified)" : ""}</small></button>`;
  }).join("") : `<div class="pcard text-secondary small">No visits logged today.</div>`}`;
  $$("[data-srt]", el).forEach((b) => b.onclick = () => { SORTDESC[b.dataset.srt] = SORTDESC[b.dataset.srt] === false; mgrViewVisits(el); });
  const add = $("#mgr-add-visit", el);
  if (add) add.onclick = () => pickDoctorForManager();
  $$("[data-v]", el).forEach((b) => b.onclick = () => openReviewSheet(b.dataset.v));
}
function pickDoctorForManager() {
  const list = (mgr().doctors || []).slice(0, 400);
  openSheet(`<h5 class="fw-bold mb-2">Choose a doctor</h5>
    <input id="md-q" class="form-control mb-2" type="search" placeholder="Search by name or area" autocomplete="off">
    <div id="md-list" style="max-height:52vh;overflow:auto"></div>`, (sheet) => {
    const box = $("#md-list", sheet), q = $("#md-q", sheet);
    const draw = () => {
      const t2 = String(q.value || "").trim().toLowerCase();
      const rows = list.filter((d) => !t2 || (String(d.name || "") + " " + String(d.area || "")).toLowerCase().includes(t2)).slice(0, 60);
      box.innerHTML = rows.length ? rows.map((d) => `<button class="witem w-100 text-start" data-doc="${esc(d.id)}">
        <b>${esc(d.name || "")}</b><div class="small text-secondary">${esc(d.area || "")}</div></button>`).join("") : `<div class="text-secondary small p-2">No doctors found.</div>`;
      $$("[data-doc]", box).forEach((b) => b.onclick = () => {
        const d = list.find((x) => x.id === b.dataset.doc);
        if (!d) return;
        openVisitSheet({ id: d.id, name: d.name, area: d.area, specialty: d.specialty, address: d.address, repId: d.repId, refLocation: d.refLocation || null }, "unplanned", null);
      });
    };
    q.oninput = draw;
    draw();
  });
}
function openReviewSheet(id) {
  const v = (mgr().visits || []).find((x) => x.id === id);
  if (!v) return;
  const r = riskForVisit(v, mgr().visits, null);
  const flags2 = (r.flags || []).map((f) => `<li>${esc(f.label)}${f.weight ? ` <span class="text-secondary">(${f.weight})</span>` : ""}</li>`).join("");
  openSheet(
    `<h5 class="fw-bold mb-1">${esc(v.doctorName || "")}</h5>
    <div class="small text-secondary mb-2">${esc(v.repName || "")} \xB7 ${esc(v.area || "")} \xB7 ${fmtTime(v.deviceTime)}</div>
    <div class="mb-2">${v.review ? `Reviewed: <b>${esc(String(v.review.status || ""))}</b>` : `Risk: <b>${esc(r.label)}</b>`}</div>
    ${flags2 ? `<ul class="small mb-3">${flags2}</ul>` : `<div class="small text-secondary mb-3">No location flags.</div>`}
    <div class="small text-secondary mb-2">Source: ${v.verifiedSource === false ? "browser (unverified)" : "app"}</div>
    <div class="d-flex gap-2"><button class="btn btn-soft flex-fill" id="rv-rej">Reject</button>
    <button class="btn btn-gold flex-fill" id="rv-ok">Confirm</button></div>`,
    (sheet, close) => {
      const doReview = async (status) => {
        try {
          await wqUpd((0, shared_fb_exports.doc)(db, "visits", v.id), { review: { status, by: String(state.uid), byName: String(state.me?.name || "Manager").slice(0, 120), note: "" } });
          v.review = { status, by: state.uid, byName: state.me?.name || "" };
          bump();
          close();
          toast2(status === "confirmed" ? "Visit confirmed" : "Visit rejected", "ok");
        } catch (e) {
          toast2(authErrorText(e), "err");
        }
      };
      $("#rv-ok", sheet).onclick = () => doReview("confirmed");
      $("#rv-rej", sheet).onclick = async () => {
        if (await confirmBox("Reject this visit?", "Reject", true)) doReview("rejected");
      };
    }
  );
}
function mgrViewMore(el) {
  const me = state.me || {};
  el.innerHTML = `<div class="pcard"><h6>Account</h6>
      <div class="d-flex justify-content-between"><span>Name</span><b>${esc(me.name || "")}</b></div>
      <div class="d-flex justify-content-between mt-1"><span>Role</span><b>${isFull() ? "General manager" : "Team manager"}</b></div>
      <div class="d-flex justify-content-between mt-1"><span>Code</span><b>${esc(state.rep?.code || "")}</b></div></div>
    <div class="pcard"><button class="btn btn-soft w-100 mb-2" id="m-pw"><i class="bi bi-key ms-1"></i> Change password</button>
      <button class="btn btn-soft w-100 text-danger" id="m-out"><i class="bi bi-box-arrow-right ms-1"></i> Sign out</button></div>
    <div class="pcard small text-secondary">Every time you sign in to the app it is recorded with the time and the device, and the general manager can see it.</div>`;
  $("#m-pw", el).onclick = () => openPasswordSheet();
  $("#m-out", el).onclick = () => logout();
}
var MGR_TABS = [["m-team", "Team", "bi-people", mgrViewTeam], ["m-visits", "Visits", "bi-geo-alt", mgrViewVisits], ["more", "More", "bi-three-dots", mgrViewMore]];

// shared-title.js
var APP_TITLE = "Sernova Dashboard";
function initTitleAnim() {
  const reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  document.title = APP_TITLE;
  if (reduce) return;
  const text2 = APP_TITLE + "   ";
  let i = 0, timer = null;
  const step = () => {
    document.title = text2.slice(i) + text2.slice(0, i);
    i = (i + 1) % text2.length;
  };
  const start = () => {
    if (timer) return;
    step();
    timer = setInterval(step, 420);
  };
  const stop = () => {
    if (timer) {
      clearInterval(timer);
      timer = null;
    }
    document.title = APP_TITLE;
  };
  document.addEventListener("visibilitychange", () => document.hidden ? stop() : start());
  window.addEventListener("focus", start);
  window.addEventListener("blur", stop);
  start();
}

// rep-app.js
applyDir();
initTitleAnim();
var TABS = [["today", "Today", "bi-house-door", viewToday], ["plan", "Plan", "bi-calendar-week", viewPlan], ["doctors", "Doctors", "bi-people", viewDoctors], ["history", "History", "bi-clock-history", viewHistory], ["more", "More", "bi-three-dots", viewMore]];
var REP_TAB_SECTIONS = { today: "b-visits", history: "b-visits", plan: "b-plans", doctors: "doctors" };
var tabsNow = () => state.mode === "manager" ? MGR_TABS : TABS.filter(([key]) => can2("tabs", key) && (key === "more" ? moreAvailable() : sectionEnabled(REP_TAB_SECTIONS[key])));
var firstTab = () => tabsNow()[0]?.[0];
function fixTab() {
  const want = (location.hash || "#" + firstTab()).slice(1);
  if (tabsNow().some((entry) => entry[0] === want)) return want;
  const f = firstTab();
  if (f && location.hash !== "#" + f) history.replaceState(null, "", "#" + f);
  return f;
}
var tab = "today";
var signedIn = false;
var paintedTab = null;
var unlockedOnce = false;
var lockBusy = false;
var manualOut = false;
if (!hybridNative && "serviceWorker" in navigator) navigator.serviceWorker.register("sw.js", { updateViaCache: "none" }).catch(() => {
});
startNative(APP_BUILD);
try {
  const go = () => {
    try {
      initUpdate();
    } catch (e) {
    }
  };
  (window.requestIdleCallback || ((f) => setTimeout(f, 1200)))(go);
} catch (e) {
  initUpdate();
}
window.addEventListener("pt-error", (e) => toast2(e.detail, "err", 6e3));
var lastPermsJ = "";
setInterval(() => {
  try {
    window.dispatchEvent(new CustomEvent("pt-perms"));
  } catch (e) {
  }
}, 6e4);
var liveDay = dayKeyOf();
var midnightTimer = null;
function dayTick() {
  const d = dayKeyOf();
  if (d === liveDay) return;
  liveDay = d;
  try {
    refreshRepData().catch(() => {
    });
  } catch (e) {
  }
  try {
    if (signedIn) {
      rDirty = false;
      renderView();
      toast2("New day started \u2014 showing " + d, "inf", 4e3);
    }
  } catch (e) {
  }
}
function armMidnight() {
  clearTimeout(midnightTimer);
  const now = /* @__PURE__ */ new Date();
  const next = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 0, 0, 2, 0);
  midnightTimer = setTimeout(() => {
    dayTick();
    armMidnight();
  }, Math.max(1e3, next - now));
}
armMidnight();
setInterval(dayTick, 6e4);
document.addEventListener("visibilitychange", () => {
  if (!document.hidden) dayTick();
});
window.addEventListener("focus", () => dayTick());
setInterval(() => {
  if (rDirty && signedIn && !document.hidden) {
    rDirty = false;
    scheduleRender();
  }
}, 5e3);
window.addEventListener("pt-perms", () => {
  const j = effSig(state.perms);
  if (j === lastPermsJ) return;
  lastPermsJ = j;
  if (!signedIn) return;
  renderShell();
  toast2("Your permissions were updated", "inf", 3e3);
});
watchSections(() => {
  if (signedIn) renderShell();
});
function saveShell() {
  try {
    const top = $(".topbar"), nav = $(".bnav");
    if (!top) return;
    const h = top.outerHTML + (nav ? nav.outerHTML : "");
    if (!h || h.length > 18e4) return;
    localStorage.setItem("st-shell-v1", JSON.stringify({ k: "app", h, t: Date.now() }));
  } catch (e) {
  }
}
// 6.247: offline sign-in by password (local fingerprint, never the password itself) + forgot-password request
var FP_KEY = "pt-pwf-v1";
function fpRead() {
  try {
    var v = JSON.parse(localStorage.getItem(FP_KEY) || "null");
    return v && v.hash && v.salt ? v : null;
  } catch (e) {
    return null;
  }
}
function fpWrite(v) {
  try {
    if (v) localStorage.setItem(FP_KEY, JSON.stringify(v));
    else localStorage.removeItem(FP_KEY);
  } catch (e) {
  }
}
function fpSalt() {
  var a = new Uint8Array(16);
  try {
    crypto.getRandomValues(a);
  } catch (e) {
    for (var i = 0; i < 16; i++) a[i] = Math.floor(Math.random() * 256);
  }
  return Array.prototype.map.call(a, function(b) {
    return ("0" + b.toString(16)).slice(-2);
  }).join("");
}
async function fpHash(salt, pw) {
  var s = String(salt) + "|" + String(pw);
  try {
    var buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s));
    return Array.prototype.map.call(new Uint8Array(buf), function(b) {
      return ("0" + b.toString(16)).slice(-2);
    }).join("");
  } catch (e) {
    return "";
  }
}
async function fpSave(code, pw, uid, stamp) {
  try {
    if (!pw || !uid) return;
    var salt = fpSalt();
    var hash = await fpHash(salt, pw);
    if (!hash) return;
    fpWrite({ code: normCode(code), uid: String(uid), salt: salt, hash: hash, stamp: String(stamp || ""), at: Date.now() });
  } catch (e) {
  }
}
async function fpDropIfReset() {
  try {
    var fp = fpRead();
    if (!fp || !fp.uid) return;
    var s = await (0, shared_fb_exports.getDoc)((0, shared_fb_exports.doc)(db, "users", fp.uid)).catch(() => null);
    if (!s || !s.exists()) return;
    var d = s.data() || {};
    var stamp = String(d.pinResetAt || d.pwSetAt || "");
    if (stamp && fp.stamp && stamp !== fp.stamp) {
      fpWrite(null);
      console.warn("[pw] the manager reset this password - the saved offline sign-in was cleared");
    }
  } catch (e) {
  }
}
setTimeout(function() {
  try {
    if (navigator.onLine) fpDropIfReset();
  } catch (e) {
  }
}, 4500);
setTimeout(function() {
  try {
    if (navigator.onLine) fpDropIfReset();
  } catch (e) {
  }
}, 4500);
async function offlineSignIn(code, pin) {
  var fp = fpRead();
  if (!fp || fp.code !== normCode(code)) throw new Error("The first sign-in on this device needs internet. Connect once, then it works offline.");
  var h = await fpHash(fp.salt, pin);
  if (!h || h !== fp.hash) throw new Error("Wrong password for this device. Check it, or tap Forgot password when you have internet.");
  var uid = String(fp.uid || "");
  var rid = uid, data = null;
  var snap = await (0, shared_fb_exports.getDocFromCache)((0, shared_fb_exports.doc)(db, "users", uid)).catch(() => null);
  if (snap && snap.exists()) {
    data = snap.data() || {};
    rid = snap.id;
  } else {
    var prof = await (0, shared_fb_exports.getDocFromCache)((0, shared_fb_exports.doc)(db, "profiles", uid)).catch(() => null);
    var pd = prof && prof.exists() ? prof.data() : null;
    rid = (pd && pd.repId) || uid;
    var r2 = await (0, shared_fb_exports.getDocFromCache)((0, shared_fb_exports.doc)(db, "users", rid)).catch(() => null);
    if (r2 && r2.exists()) data = r2.data() || {};
  }
  if (!data) throw new Error("No saved data for this account on this device. Open the app once with internet.");
  if (String(data.status || "").toLowerCase() !== "active") throw new Error("Your account is not active. Contact the manager.");
  state.uid = uid;
  state.repId = rid;
  state.rep = data;
  enterApp(uid, rid, data);
  return true;
}
function pwReqErrorText(e) {
  var c = String(e && (e.code || e.message) || e || "");
  var k = c.toLowerCase();
  if (k.indexOf("permission-denied") >= 0) return "The request was not sent: the server refused the write (permission-denied). Firestore rules need updating - tell the admin.";
  if (k.indexOf("unavailable") >= 0 || k.indexOf("network-request-failed") >= 0 || k.indexOf("deadline-exceeded") >= 0 || k.indexOf("offline") >= 0) return "No connection to the server right now - try again in a moment.";
  if (k.indexOf("resource-exhausted") >= 0) return "Too many attempts - wait a minute and try again.";
  if (k.indexOf("not-found") >= 0) return "This path does not exist on the server - tell the admin.";
  if (k.indexOf("invalid-argument") >= 0) return "That code is not accepted - check it and try again.";
  return "The request was not sent (" + c + ") - try again or tell the admin.";
}
async function forgotPassword(code) {
  var c = normCode(code);
  if (!c) throw new Error("Type your rep code first");
  var base = { code: c, status: "open", at: (0, shared_fb_exports.serverTimestamp)(), surface: "rep", uid: String((auth && auth.currentUser && auth.currentUser.uid) || ""), ua: String(navigator.userAgent || "").slice(0, 180) };
  var ref = (0, shared_fb_exports.doc)(db, "passwordRequests", c);
  // 6.332: طلب واحد بس لكل مندوب — لو فيه طلب مفتوح بالفعل مش بنكتب واحد تاني
  try {
    var cur = await (0, shared_fb_exports.getDoc)(ref);
    if (cur && cur.exists && String((cur.data() || {}).status || "") === "open") return { ok: true, id: c, existing: true };
  } catch (e0) {
  }
  var say = (e) => {
    var out = new Error(pwReqErrorText(e));
    out.code = String(e && (e.code || e.message) || e);
    return out;
  };
  try {
    await (0, shared_fb_exports.setDoc)(ref, base, { merge: true });
    return { ok: true, id: c };
  } catch (e1) {
    var k1 = String(e1 && (e1.code || e1.message) || e1).toLowerCase();
    if (k1.indexOf("permission-denied") < 0) throw say(e1);
  }
  try {
    await (0, shared_fb_exports.setDoc)(ref, { code: c, status: "open", at: (0, shared_fb_exports.serverTimestamp)() }, { merge: true });
    return { ok: true, id: c };
  } catch (e2) {
  }
  // 6.345: مفيش مستند جديد لو الطلب موجود بالفعل — بنحدّثه بدل ما نكرره
  try {
    await (0, shared_fb_exports.updateDoc)(ref, { code: c, status: "open", at: (0, shared_fb_exports.serverTimestamp)() });
    return { ok: true, id: c };
  } catch (e2b) {
  }
  // 6.302: الطلب مفتوح من قبل (المستند موجود) والقواعد بتسمح بالإنشاء بس — طلب جديد بمعرّف جديد
  var fresh = c + "-" + Date.now().toString(36);
  try {
    await (0, shared_fb_exports.setDoc)((0, shared_fb_exports.doc)(db, "passwordRequests", fresh), base);
    return { ok: true, id: fresh };
  } catch (e3) {
    throw say(e3);
  }
}

function renderLogin(err = "", notice = "") {
  if (!notice) notice = peekNotice();
  const mark = brandMark(state.branding, "logo brand-img") || `<div class="logo">PT</div>`;
  $("#app").innerHTML = `<div class="login"><button class="iconbtn themebtn login-theme" data-themebtn title="Theme"><i class="bi bi-circle-half"></i></button><span id="brand-mark">${mark}</span><h1 id="brand-name">${esc(state.branding.name)}</h1><p>Rep app</p>
    ${notice ? `<div class="alert alert-warning py-2" id="l-note" style="max-width:420px">${esc(notice)}</div>` : ""}
    <form class="box" id="lf" autocomplete="off">
      <label class="form-label fw-bold">Code</label><input id="l-code" class="form-control mb-3" autocapitalize="off" autocomplete="username" placeholder="Rep code R-0001 or manager code M-0001">
      <label class="form-label fw-bold">Password</label><input id="l-pin" type="password" maxlength="128" class="form-control pin mb-3" autocomplete="current-password" autocapitalize="off" spellcheck="false" placeholder="Your password">
      <div id="l-err"></div>
      <button class="btn btn-gold w-100 py-2" id="l-btn">Sign in</button>
      <button type="button" class="btn btn-link w-100 mt-1" id="l-forgot" style="font-size:.85rem">Forgot password?</button></form>
    </div>`;
  $("#lf").onsubmit = async (e) => {
    e.preventDefault();
    const b = $("#l-btn");
    b.disabled = true;
    b.innerHTML = '<span class="spinner-border spinner-border-sm"></span>';
    try {
      await login($("#l-code").value, $("#l-pin").value);
      unlockedOnce = true;
      if (state.rep) {
        await openSignedIn();
        setTimeout(offerBiometric, 900);
      }
    } catch (x) {
      b.disabled = false;
      b.textContent = "Sign in";
      try {
        toast2(authErrorText(x), "err");
      } catch (e2) {
      }
    }
  };
  var fb = $("#l-forgot");
  if (fb) fb.onclick = async () => {
    var code = String(($("#l-code") || {}).value || "").trim();
    if (!code) {
      toast2("Type your rep code first, then tap Forgot password", "err");
      return;
    }
    if (fb.dataset.busy === "1") return;
    if (!confirm("Send a password reset request to the manager for " + code + "?")) return;
    // 6.332: ضغطة واحدة = طلب واحد. الزرار بيتقفل وهو شغال ومش بيتبعت طلب تاني
    fb.dataset.busy = "1";
    fb.disabled = true;
    try {
      const r2 = await forgotPassword(code);
      toast2(r2 && r2.existing ? "You already have a request open with the admin. They will set a new password for you." : "Request sent to the admin. They will set a new password for you.", "ok", 12e3);
    } catch (e) {
      toast2(String(e && e.message || e), "err", 12e3);
    } finally {
      fb.dataset.busy = "";
      fb.disabled = false;
    }
  };
  try {
    let taps = 0, tapT = 0;
    const logo = $("#app .login h1, #app .login .logo, #brand-name");
    if (logo) logo.onclick = () => {
      const now = Date.now();
      taps = now - tapT < 1200 ? taps + 1 : 1;
      tapT = now;
      if (taps >= 5) {
        taps = 0;
        try {
          toast2("Build " + APP_BUILD, "inf", 4e3);
        } catch (e) {
        }
      }
    };
  } catch (e) {
  }
  initBranding().then(() => {
    const m = $("#brand-mark"), n = $("#brand-name");
    if (!signedIn && m && n) {
      m.outerHTML = brandMark(state.branding, "logo brand-img") || `<div class="logo" id="brand-mark">PT</div>`;
      n.textContent = state.branding.name;
    }
  });
}
function renderShell() {
  paintedTab = null;
  const tabs = tabsNow();
  const me = state.rep || {};
  const isMgr = state.mode === "manager";
  const codeLine = [me.code, me.area].filter(Boolean).map((x) => esc(x)).join(" \xB7 ");
  $("#app").innerHTML = `<div class="topbar">
    <div class="tb-row">
      ${brandMark(state.branding, "brand-logo-tb tb-logo") || ""}
      <button class="me-photo" id="tb-photo" type="button" title="${me.photo ? "Change profile photo" : "Add a profile photo"}" aria-label="Profile photo">${avatarHtml(me, 46)}<span class="me-cam" aria-hidden="true"><i class="bi bi-camera"></i></span></button>
      <div class="tb-name">
        <div class="me-name">${esc(me.name || "")}</div>
        <div class="me-sub">
          <span id="net" class="netdot" title="Online" aria-label="Online"></span>
          ${me.code ? `<span class="me-code">${esc(me.code)}</span>` : ""}
          ${me.area ? `<span class="me-area"><i class="bi bi-geo-alt" aria-hidden="true"></i>${esc(me.area)}</span>` : ""}
          ${isMgr ? `<span class="me-role">${state.me?.role === "manager" ? "General manager" : "Team manager"}</span>` : ""}
        </div>
      </div>
      <div class="tb-acts">
        <button class="iconbtn themebtn" type="button" data-themebtn title="Theme" aria-label="Theme"><i class="bi bi-circle-half" aria-hidden="true"></i></button>
        <button class="iconbtn bell" id="bell" type="button" title="Notifications" aria-label="Notifications"><i class="bi bi-bell" aria-hidden="true"></i><span class="nbadge" id="nbadge" hidden>0</span></button>
        <button class="iconbtn" id="tb-pw" type="button" title="Change password" aria-label="Change password"><i class="bi bi-key" aria-hidden="true"></i></button>
        <button class="iconbtn" id="tb-out" type="button" title="Sign out" aria-label="Sign out"><i class="bi bi-box-arrow-right" aria-hidden="true"></i></button>
      </div>
    </div>
  </div>
  <div class="content"><div id="view"></div></div>
    ${tabs.length ? `<nav class="bnav" aria-label="Rep navigation"><div class="bnav-track" style="--tab-count:${tabs.length}"><span class="bnav-indicator" aria-hidden="true"></span>${tabs.map((t2) => `<button type="button" data-t="${t2[0]}" aria-controls="view"><i aria-hidden="true" class="bi ${t2[2]}"></i><span>${t2[1]}</span></button>`).join("")}</div></nav>` : ""}`;
  $("#tb-pw").onclick = () => openPasswordSheet();
  $("#tb-out").onclick = () => {
    manualOut = true;
    unlockedOnce = false;
    logout();
  };
  $("#tb-photo").onclick = () => openPhotoPicker(() => {
    if (signedIn) renderShell();
  });
  const refreshBtn = $("#rep-refresh");
  if (refreshBtn) refreshBtn.onclick = async () => {
    if (!navigator.onLine) return toast2("Offline. Connect to the internet to refresh.", "err");
    try {
      if (state.mode === "manager") {
        await startManager();
        renderView();
        toast2("Refreshed", "ok");
        return;
      }
      if (await refreshRepData()) {
        renderView();
        toast2("Refreshed", "ok");
      }
    } catch (e) {
      renderView();
      toast2(authErrorText(e), "err");
    }
  };
  paintSyncStatus();
  saveShell();
  $("#bell").onclick = openNotifs;
  updateBell();
  $$(".bnav button").forEach((b) => b.onclick = () => {
    location.hash = b.dataset.t;
  });
  updateNet();
  renderView();
  translateTree($("#app"));
}
function renderView({ navigate = false } = {}) {
  if (!signedIn) return;
  tab = fixTab();
  const entries = tabsNow();
  const nextIndex = entries.findIndex((entry) => entry[0] === tab);
  const current = entries[nextIndex];
  const v = $("#view");
  if (!v) return;
  if (!current) {
    v.innerHTML = '<div class="pcard">No screens are available for this account.</div>';
    return;
  }
  const oldIndex = entries.findIndex((entry) => entry[0] === paintedTab);
  const transition = navigate && oldIndex >= 0 && oldIndex !== nextIndex;
  const track = $(".bnav-track");
  track?.style.setProperty("--tab-index", nextIndex);
  $$(".bnav button").forEach((b) => {
    const active = b.dataset.t === tab;
    b.classList.toggle("active", active);
    b.classList.toggle("bnav-pulse", transition && active);
    if (active) b.setAttribute("aria-current", "page");
    else b.removeAttribute("aria-current");
  });
  try {
    const L = [state.rep && state.rep.name];
    (state.doctors ? [...state.doctors.values()] : []).forEach((x) => L.push(x.name));
    (state.visits || []).forEach((x) => L.push(x.doctorName, x.repName));
    registerNames(L.filter(Boolean));
  } catch (e) {
  }
  const y = transition ? 0 : window.scrollY;
  if (transition) {
    v.classList.remove("rep-tab-enter");
    void v.offsetWidth;
    v.style.setProperty("--rep-enter-x", nextIndex > oldIndex ? "10px" : "-10px");
  }
  current[3](v);
  translateTree(v);
  window.scrollTo(0, y);
  if (transition) v.classList.add("rep-tab-enter");
  paintedTab = tab;
}
var rTimer = null;
var rDirty = false;
function scheduleRender() {
  clearTimeout(rTimer);
  rTimer = setTimeout(() => {
    if (!signedIn) return;
    if ($("#sheet-root")?.children.length) {
      rDirty = true;
      return;
    }
    const ae = document.activeElement;
    if (ae && ["INPUT", "TEXTAREA", "SELECT"].includes(ae.tagName) && $("#view")?.contains(ae)) {
      rDirty = true;
      return;
    }
    if (document.hidden) {
      rDirty = true;
      return;
    }
    renderView();
  }, 400);
}
document.addEventListener("visibilitychange", () => {
  if (!document.hidden && rDirty) {
    rDirty = false;
    scheduleRender();
  }
});
setKickHandler((msg) => toast2(msg || "Your account was disabled and you were signed out.", "err", 9e3));
var lastNotifKey = null;
function updateBell() {
  const b = $("#nbadge");
  if (!b) return;
  const un = liveNotifs().filter((n) => !n.read).length;
  b.hidden = !un;
  b.textContent = un > 9 ? "9+" : un;
  const newest = liveNotifs()[0];
  const key = newest ? newest.id : "none";
  if (lastNotifKey === null) {
    lastNotifKey = key;
    return;
  }
  if (key !== lastNotifKey && newest && !newest.read) notifMarkSeen(newest.id);
  lastNotifKey = key;
}
function notifTargetGone(n) {
  const t2 = n.target || {};
  if (t2.planId) {
    const p = state.plans.get(String(t2.planId));
    if (!p) return true;
    const keys2 = (t2.visits || []).map(String);
    if (keys2.length) {
      const have = /* @__PURE__ */ new Set();
      Object.entries(p.days || {}).forEach(([dk, arr]) => (arr || []).forEach((x) => have.add(`${dk}|${x.doctorId}`)));
      if (keys2.every((k) => !have.has(k))) return true;
    }
    const days = (t2.days || []).map(String);
    if (days.length && !days.some((dk) => (p.days?.[dk] || []).length)) return true;
    return false;
  }
  if (t2.visitId) return !(state.visits || []).some((v) => v.id === String(t2.visitId));
  if (t2.requestId) return !(state.requests || []).some((r) => r.id === String(t2.requestId));
  const m = String(n.text || "").match(/week (\d{4}-\d{2}-\d{2})/);
  if (m && n.kind === "plan") return !state.plans.get(`${state.repId}_${m[1]}`);
  return false;
}
var liveNotifs = () => (state.notifs || []).filter((n) => !notifTargetGone(n));
function openNotifs() {
  const L = liveNotifs();
  openSheet(`<h5 class="mb-3"><i class="bi bi-bell-fill ms-2" style="color:var(--gold)"></i>Manager notifications</h5>
    ${L.length ? L.map((n) => `<div class="nitem ${n.read ? "" : "unread"}">
      <i class="bi ${n.kind === "plan" ? "bi-calendar-check" : "bi-chat-left-text"}"></i>
      <div><div class="nt">${esc(n.text)}</div><small>${n.serverTime?.seconds ? fmtDateTime(new Date(n.serverTime.seconds * 1e3)) : ""}</small></div></div>`).join("") : `<div class="empty"><i class="bi bi-bell-slash"></i>No notifications yet</div>`}
    <div class="mt-3 pt-3" style="border-top:1px solid var(--line)">
      ${pushBlockHtml()}
    </div>
    ${REP_PAGE.n.more && REP_CAPPED.notifs ? `<button class="btn btn-soft w-100 mt-2" data-nmore><i class="bi bi-arrow-down-circle ms-1"></i> Load older notifications</button>` : ""}
    <button class="btn btn-soft w-100 mt-3" data-close>Close</button>`);
  markNotifsRead();
}
function pushBlockHtml() {
  if (inApp() && !hybridNative) return `<small class="text-success d-block fw-bold"><i class="bi bi-check-circle-fill me-1"></i>Android notifications are on for this app</small>
    <small class="text-secondary d-block mt-1">They arrive as phone notifications while the app is open or in the background.</small>`;
  if (!pushConfigured()) return `<small class="text-secondary d-block">${esc(t("Notifications are not enabled in this version yet (no push key)."))}</small>`;
  if (!pushSupported()) {
    const ios = /iphone|ipad|ipod/i.test(navigator.userAgent);
    return ios ? `<small class="text-secondary d-block">${esc(t("On iPhone, add the app to the Home Screen from Safari to get phone notifications."))}</small>` : `<small class="text-secondary d-block">${esc(t("This browser does not support phone notifications. Open the site in Chrome, not inside a WebView app."))}</small>`;
  }
  if (pushPermission() === "granted") {
    if (state.push && state.push.ok) return `<small class="text-success d-block fw-bold"><i class="bi bi-check-circle-fill me-1"></i>Notifications are connected to the server</small>
      <small class="text-secondary d-block mt-1">${esc(t("Notifications work on this device"))}</small>`;
    return `<small class="text-warning d-block fw-bold"><i class="bi bi-exclamation-circle-fill me-1"></i>Notifications are enabled on this device but not connected to the server.</small>
      <button class="btn btn-soft w-100 mt-2" data-pushsync><i class="bi bi-arrow-repeat ms-1"></i> Reconnect</button>`;
  }
  return `<button class="btn btn-gold w-100" data-push><i class="bi bi-bell ms-1"></i> ${esc(t("Enable phone notifications"))}</button>
    <small class="text-secondary d-block mt-2">${esc(t("Allow notifications to be alerted when a message arrives or a plan is approved."))}</small>`;
}
function paintSyncStatus() {
  const btn = $("#rep-refresh");
  if (!btn) return;
  btn.disabled = !!state.refreshing;
}
function paintBrand() {
  try {
    const b = state.branding || {};
    const mark = brandMark(b, "brand-logo-tb");
    const logo = document.querySelector(".topbar .brand-logo-tb");
    if (mark && logo) logo.outerHTML = mark;
    const nm = document.querySelector(".topbar .app-name");
    if (nm && b.name) nm.textContent = b.name;
  } catch (e) {
  }
}
function updateNet() {
  const n = $("#net");
  if (!n) return;
  const on = navigator.onLine;
  n.classList.toggle("off", !on);
  const lbl = on ? "Online" : "Offline";
  n.setAttribute("title", lbl);
  n.setAttribute("aria-label", lbl);
}
window.addEventListener("online", () => {
  updateNet();
  paintSyncStatus();
  if (signedIn) refreshRepData().catch(() => {
  });
});
window.addEventListener("offline", () => {
  updateNet();
  paintSyncStatus();
});
window.addEventListener("hashchange", () => renderView({ navigate: true }));
var lastSync = 0;
var hiddenAt = 0;
document.addEventListener("visibilitychange", () => {
  if (document.visibilityState === "hidden") {
    hiddenAt = Date.now();
    return;
  }
  if (!signedIn) {
    hiddenAt = 0;
    return;
  }
  const away = hiddenAt ? Date.now() - hiddenAt : 0;
  hiddenAt = 0;
  if (state.uid && bioEnabledFor(state.uid) && away > 2e4) {
    lockOverlay();
    return;
  }
  if (Date.now() - lastSync < 6e4) return;
  lastSync = Date.now();
  syncDeviceToken().then(() => {
    try {
      scheduleRender();
    } catch (e) {
    }
  }).catch(() => {
  });
});
subscribe(scheduleRender);
subscribe(paintSyncStatus);
subscribe(updateBell);
tab = fixTab();
function renderLock() {
  const me = state.rep || {};
  const mark = brandMark(state.branding, "logo brand-img") || `<div class="logo">ST</div>`;
  $("#app").innerHTML = `<div class="lock">
    <div class="lock-in">
      <span id="lock-mark">${mark}</span>
      <h1>${esc(state.branding?.name || "Sernova")}</h1>
      <div class="lock-name">${esc(me.name || "")}</div>
      <button class="btn btn-gold w-100 lock-btn" id="lock-bio"><i class="bi bi-fingerprint ms-1" aria-hidden="true"></i> Unlock with ${esc(bioName())}</button>
      <div id="lock-msg" class="lock-msg"></div>
      <button class="btn btn-link lock-alt" id="lock-pw">Use the password instead</button>
    </div>
  </div>`;
  const go = async (auto = false) => {
    if (lockBusy) return;
    lockBusy = true;
    const b = $("#lock-bio"), m = $("#lock-msg");
    if (b) {
      b.disabled = true;
      b.innerHTML = '<span class="spinner-border spinner-border-sm"></span>';
    }
    if (m && !auto) m.textContent = "";
    try {
      const ok = await bioVerify("Unlock Sernova");
      if (!ok) throw new Error("not-verified");
      unlockedOnce = true;
      await openSignedIn();
      return;
    } catch (e) {
      if (m && !auto) m.textContent = bioFriendly(e);
    } finally {
      lockBusy = false;
      const bb = $("#lock-bio");
      if (bb) {
        bb.disabled = false;
        bb.innerHTML = `<i class="bi bi-fingerprint ms-1" aria-hidden="true"></i> Unlock with ${esc(bioName())}`;
      }
    }
  };
  $("#lock-bio").onclick = () => go(false);
  $("#lock-pw").onclick = async () => {
    try {
      await logout();
    } catch (e) {
    }
    unlockedOnce = false;
    signedIn = false;
    renderLogin();
  };
  if (hybridNative()) setTimeout(() => go(true), 600);
}
function lockOverlay() {
  if (!state.uid || !bioEnabledFor(state.uid)) return;
  if (document.getElementById("bio-lock")) return;
  const me = state.rep || {};
  const mark = brandMark(state.branding, "logo brand-img") || `<div class="logo">ST</div>`;
  const el = document.createElement("div");
  el.id = "bio-lock";
  el.className = "lock lock-overlay";
  el.innerHTML = `<div class="lock-in">
      ${mark}
      <h1>${esc(state.branding?.name || "Sernova")}</h1>
      <div class="lock-name">${esc(me.name || "")}</div>
      <button class="btn btn-gold w-100 lock-btn" id="ov-bio"><i class="bi bi-fingerprint ms-1" aria-hidden="true"></i> Unlock with ${esc(bioName())}</button>
      <div id="ov-msg" class="lock-msg"></div>
      <button class="btn btn-link lock-alt" id="ov-pw">Use the password instead</button>
    </div>`;
  document.body.appendChild(el);
  let busy2 = false, autoTries = 0;
  const close = () => {
    try {
      el.remove();
    } catch (e) {
    }
  };
  const go = async (auto = false) => {
    if (busy2) return;
    busy2 = true;
    const b = el.querySelector("#ov-bio"), m = el.querySelector("#ov-msg");
    if (b) {
      b.disabled = true;
      b.innerHTML = '<span class="spinner-border spinner-border-sm"></span>';
    }
    try {
      const ok = await bioVerify("Unlock Sernova");
      if (!ok) throw new Error("not-verified");
      unlockedOnce = true;
      close();
      try {
        scheduleRender();
      } catch (e) {
      }
      return;
    } catch (e) {
      const msg = bioFriendly(e);
      if (auto && /could not start|did not work/i.test(msg) && autoTries < 1) {
        autoTries++;
        busy2 = false;
        setTimeout(() => go(true), 1e3);
        return;
      }
      if (m) m.textContent = msg;
    } finally {
      busy2 = false;
      const bb = el.querySelector("#ov-bio");
      if (bb) {
        bb.disabled = false;
        bb.innerHTML = `<i class="bi bi-fingerprint ms-1" aria-hidden="true"></i> Unlock with ${esc(bioName())}`;
      }
    }
  };
  el.querySelector("#ov-bio").onclick = () => go(false);
  el.querySelector("#ov-pw").onclick = async () => {
    close();
    try {
      await logout();
    } catch (e) {
    }
    unlockedOnce = false;
    signedIn = false;
    renderLogin();
  };
  setTimeout(() => go(true), 350);
}
async function offerBiometric() {
  try {
    if (!state.uid || bioEnabledFor(state.uid)) return;
    if (!await bioReady()) return;
    openSheet(`<h5 class="fw-bold mb-2"><i class="bi bi-fingerprint ms-1"></i> Sign in with ${esc(bioName())}?</h5>
      <div class="small text-secondary mb-3">Next time you open the app, ${esc(bioName())} signs you in without typing. Your password is never saved on the phone \u2014 only a key for this device. You can turn it off any time from the key icon.</div>
      <div class="form-actions"><button type="button" class="btn btn-soft" data-close>Not now</button><button class="btn btn-gold" id="bio-on">Enable ${esc(bioName())}</button></div>`, (sh, close) => {
      $("#bio-on", sh).onclick = async () => {
        const b = $("#bio-on", sh);
        b.disabled = true;
        b.innerHTML = '<span class="spinner-border spinner-border-sm"></span>';
        try {
          await bioEnroll(state.uid, state.rep?.code || state.rep?.name || "");
          close();
          toast2(`${bioName()} login is on`, "ok");
        } catch (e) {
          b.disabled = false;
          b.textContent = "Enable " + bioName();
          const msg = bioFriendly(e);
          toast2(msg, /needs https|does not offer|did not work/i.test(msg) ? "inf" : "err", 9e3);
        }
      };
    });
  } catch (e) {
  }
}
async function waitSession(ms2 = 6e3) {
  const t0 = Date.now();
  while (Date.now() - t0 < ms2) {
    if (state.uid && state.repId) return true;
    await new Promise((r) => setTimeout(r, 150));
  }
  return !!(state.uid && state.repId);
}
var accountOkAt = 0;
var ACCOUNT_FRESH_MS = 5 * 60 * 1e3;
async function enterShell() {
  clearKick();
  retryPendingPwMark().catch(() => {
  });
  const uid = state.uid;
  state.branding = brandNow();
  signedIn = true;
  renderShell();
  initBranding().then(() => {
    if (signedIn && state.uid === uid) paintBrand();
  }).catch(() => {
  });
  if (state.setupProblem) setTimeout(() => {
    if (signedIn) toast2(state.setupProblem, "err", 14e3);
  }, 700);
  logAppSession();
  if (state.mode === "manager") {
    startManager().catch(() => {
    });
  } else {
    syncDeviceToken().then(() => scheduleRender()).catch(() => {
    });
  }
}
async function openSignedIn() {
  let chk = { ok: true };
  if (!(accountOkAt && Date.now() - accountOkAt < ACCOUNT_FRESH_MS)) {
    chk = await checkAccount();
    if (!chk.ok && /Sign in with your code and password/i.test(String(chk.message || ""))) {
      await waitSession(5e3);
      chk = await checkAccount();
    }
  }
  if (!chk.ok) {
    unlockedOnce = false;
    signedIn = false;
    accountOkAt = 0;
    if (/no longer exists|disabled|could not be found/i.test(String(chk.message || ""))) {
      try {
        localStorage.removeItem("st-bio-v1");
      } catch (e) {
      }
    }
    renderLogin("", chk.message);
    setTimeout(() => {
      try {
        toast2(chk.message, "err", 12e3);
      } catch (e) {
      }
    }, 400);
    return;
  }
  accountOkAt = Date.now();
  if (!unlockedOnce && bioEnabledFor(state.uid)) {
    signedIn = true;
    renderLock();
    return;
  }
  await enterShell();
}
watchAuth(
  openSignedIn,
  () => {
    if (manualOut) {
      manualOut = false;
      signedIn = false;
      unlockedOnce = false;
      renderLogin();
      return;
    }
    setTimeout(() => {
      if (hasSession()) {
        openSignedIn();
        return;
      }
      signedIn = false;
      unlockedOnce = false;
      renderLogin();
    }, 1500);
  },
  (e) => {
    signedIn = false;
    renderLogin(authErrorText(e));
  }
);
document.addEventListener("click", (e) => {
  const nm = e.target.closest("[data-nmore]");
  if (nm) {
    nm.disabled = true;
    loadMoreNotifs().then(() => openNotifs());
    return;
  }
  const ps = e.target.closest("[data-pushsync]");
  if (ps) {
    ps.disabled = true;
    syncDeviceToken().then((rid) => {
      if (rid) {
        toast2("Notifications connected to the server", "ok");
        openNotifs();
      } else {
        toast2("Not connected yet. Make sure notifications are allowed in the browser and try again.", "err", 5e3);
        ps.disabled = false;
      }
    }).catch(() => {
      toast2("Could not connect", "err");
      ps.disabled = false;
    });
    return;
  }
  const pb = e.target.closest("[data-push]");
  if (pb) {
    pb.disabled = true;
    enablePush().then((tk) => {
      if (!tk) throw new Error("Notifications were not allowed.");
      return saveDeviceToken(tk).then(() => tk);
    }).then(() => {
      toast2(t("Notifications work on this device"), "ok");
      openNotifs();
    }).catch((err) => {
      toast2(err.message || String(err), "err", 5e3);
      pb.disabled = false;
    });
    return;
  }
  const b = e.target.closest("[data-themebtn]");
  if (!b) return;
  setPref(effective() === "dark" ? "light" : "dark");
});
export {
  lockOverlay,
  openSignedIn,
  renderLock
};
