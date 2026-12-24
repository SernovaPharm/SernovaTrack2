// Service Worker: (dashboard) يخزن الواجهة ليعمل التطبيق دون إنترنت. بيانات Firestore ليست جزءًا من كاش التطبيق.
// v6.146: الشبكة أولًا للمستندات، ومفتاح الكاش بدون query string، ومسح كل الكاشات القديمة عند التفعيل.
const VERSION = "pt-sernova-v6.211";
const SHELL = [
  "./dashboard2.html",
  "./dashboard.html",
  "./app-dash.js",
  "./dash.css",
  "./shared-theme.css",
  "./version.json",
  "./vendor/leaflet.js",
  "./vendor/leaflet.css",
  "./vendor/xlsx.full.min.js",
  "./vendor/html2canvas.min.js",
  "./vendor/jspdf.umd.min.js",
  "./brand-logo.png",
  "./brand-logo-bw.png",
  "./icon-48-v8.png",
  "./icon-72-v8.png",
  "./icon-96-v8.png",
  "./icon-192-v8.png",
  "./icon-512-v8.png",
  "./icon-maskable-512-v8.png",
  "./apple-touch-icon-180-v8.png",
  "./favicon-32-v8.png",
  "./icon-mark-v8.png",
  "./manager.webmanifest",
];
const CDN_HOSTS = ["cdn.jsdelivr.net", "fonts.googleapis.com", "fonts.gstatic.com", "www.gstatic.com", "cdn.sheetjs.com"];

// مفتاح الكاش: نفس المسار بدون ?v= أو أي query، عشان النسخ ما تبقاش نسختين
const keyOf = (url) => {
  const u = new URL(url, self.location.href);
  u.search = "";
  u.hash = "";
  return u.toString();
};
const put = (key, res) => {
  try {
    if (!res || !res.ok) return;
    const copy = res.clone();
    caches.open(VERSION).then((c) => c.put(key, copy)).catch(() => {});
  } catch (e) {}
};

self.addEventListener("install", (e) => {
  e.waitUntil(
    caches.open(VERSION)
      .then((c) => Promise.all(SHELL.map((u) => c.add(new Request(u, { cache: "reload" })).catch(() => {}))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== VERSION).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("message", (e) => {
  if (e.data && e.data.type === "SKIP_WAITING") self.skipWaiting();
});

self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  const sameOrigin = url.origin === self.location.origin;

  // النسخة الجديدة (/chroma/) لها سيرفس وركر خاص بها
  if (sameOrigin && url.pathname.indexOf("/chroma/") >= 0) return;
  if (!sameOrigin && !CDN_HOSTS.includes(url.hostname)) return; // Firestore/Auth لا تمر عبر الكاش

  // رقم النسخة يُقرأ دائمًا من الشبكة
  if (sameOrigin && (url.pathname.endsWith("/version.json") || url.searchParams.has("_native"))) return;

  const key = keyOf(req.url);
  const isDoc = req.mode === "navigate" || (req.headers.get("accept") || "").indexOf("text/html") >= 0;

  // 1) المستندات: الشبكة أولًا بدون كاش المتصفح، والكاش فقط عند انقطاع الإنترنت
  if (sameOrigin && isDoc) {
    e.respondWith(
      fetch(req, { cache: "no-store" }).then((r) => {
        put(key, r);
        put(new Request("./__last_html"), r.clone());
        return r;
      }).catch(() =>
        caches.match(key)
          .then((m) => m || caches.match("./__last_html"))
          .then((m) => m || caches.match(keyOf("./index.html")))
      )
    );
    return;
  }

  // 2) مكتبات ثابتة (vendor): الكاش أولًا
  if (sameOrigin && url.pathname.indexOf("/vendor/") >= 0) {
    e.respondWith(caches.match(key).then((m) => m || fetch(req).then((r) => { put(key, r); return r; })));
    return;
  }

  // 3) بقية الملفات: الشبكة أولًا، والكاش عند الفشل — بمفتاح بدون query
  e.respondWith(
    fetch(req, { cache: "no-store" }).then((r) => {
      put(key, r);
      return r;
    }).catch(() => caches.match(key).then((m) => m || caches.match(req, { ignoreSearch: true })))
  );
});
