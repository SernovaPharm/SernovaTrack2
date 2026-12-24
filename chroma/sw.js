// Service Worker: (rep) يخزن الواجهة ليعمل التطبيق دون إنترنت. بيانات Firestore ليست جزءًا من كاش التطبيق.
// v6.146: الشبكة أولًا للمستندات، ومفتاح الكاش بدون query string، ومسح كل الكاشات القديمة عند التفعيل.
const VERSION = "pt-sernova-v6.203";
const SHELL = [
  "./rep2.html",
  "./rep.html",
  "./app-rep.js",
  "./rep.css",
  "./chroma.css",
  "./shared-theme.css",
  "./version.json",
  // 6.186: الأصول اللي كانت بتضيع أوفلاين (أيقونات + خطوط + بوتستراب)
  "./vendor/cdn/bootstrap.min.css",
  "./vendor/cdn/bootstrap-icons.min.css",
  "./vendor/cdn/bootstrap-icons.woff2",
  "./vendor/cdn/bootstrap-icons.woff",
  "./vendor/cdn/bootstrap.bundle.min.js",
  "./vendor/cdn/chart.umd.min.js",
  "./vendor/fonts/cairo_amiri.css",
  "./vendor/fonts/J7aRnpd8CGxBHpUgtLMS7JNKIjk.woff2",
  "./vendor/fonts/J7aRnpd8CGxBHpUrtLMS7JNKIjk.woff2",
  "./vendor/fonts/J7aRnpd8CGxBHpUutLMS7JNK.woff2",
  "./vendor/fonts/J7acnpd8CGxBHp2VkaY6zp5gGDAbnCA.woff2",
  "./vendor/fonts/J7acnpd8CGxBHp2VkaY_zp5gGDAb.woff2",
  "./vendor/fonts/J7acnpd8CGxBHp2VkaYxzp5gGDAbnCA.woff2",
  "./vendor/fonts/SLXVc1nY6HkvangtZmpQdkhzfH5lkSscQyyS8p4_RHH1.woff2",
  "./vendor/fonts/SLXVc1nY6HkvangtZmpQdkhzfH5lkSscRiyS8p4_RA.woff2",
  "./vendor/fonts/SLXVc1nY6HkvangtZmpQdkhzfH5lkSscSCyS8p4_RHH1.woff2",
  "./vendor/leaflet.js",
  "./vendor/leaflet.css",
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
  "./rep.webmanifest",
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

  // 3) v6.203: الملفات الثابتة (css/js/صور) من الكاش أولًا — الفتح بقى لحظي، والتحديث بييجي مع نسخة السيرفس وركر
  if (sameOrigin) {
    e.respondWith(
      caches.match(key).then((m) => m || fetch(req).then((r) => { put(key, r); return r; }))
    );
    return;
  }

  // 4) CDN (خطوط/مكتبات): الكاش أولًا مع تحديث في الخلفية
  e.respondWith(
    caches.match(key).then((m) => {
      const net = fetch(req).then((r) => { put(key, r); return r; });
      return m || net;
    })
  );
});
