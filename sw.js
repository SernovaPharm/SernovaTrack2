// Service Worker: يخزن الواجهة ليعمل التطبيق دون إنترنت. بيانات Firestore ليست جزءًا من كاش التطبيق.
const VERSION = "pt-sernova-v6.145";
// الحزمة الواحدة فيها التطبيقين: تطبيق المندوب + لوحة التحكم، بنفس الملفات المشتركة وبنفس رقم النسخة
const SHELL = [
  "./index.html", "./dashboard.html", "./rep.html", "./rep.webmanifest", "./manager.webmanifest",
  "./app-rep.js", "./app-dash.js", "./rep.css", "./dash.css", "./shared-theme.css",
  "./chroma/rep.html", "./chroma/app-rep.js", "./chroma/rep.css", "./chroma/chroma.css", "./chroma/shared-theme.css",
  "./version.json", "./push-sw.js", "./shared-push-sw.js",
  "./icon-48-v8.png", "./icon-72-v8.png", "./icon-96-v8.png", "./icon-192-v8.png", "./icon-512-v8.png", "./icon-maskable-512-v8.png", "./apple-touch-icon-180-v8.png", "./favicon-32-v8.png", "./icon-mark-v8.png"
];
const CDN_HOSTS = ["cdn.jsdelivr.net", "fonts.googleapis.com", "fonts.gstatic.com", "www.gstatic.com", "cdn.sheetjs.com"];

self.addEventListener("install", e => {
  // v6.23: التحميل المسبق بيتخطى كاش المتصفح (cache: "reload")،
  // وإلا ممكن يخزّن نسخة قديمة من الملفات تحت اسم كاش النسخة الجديدة.
  e.waitUntil(caches.open(VERSION).then(c => Promise.all(SHELL.map(u => c.add(new Request(u, { cache: "reload" })).catch(() => {})))).then(() => self.skipWaiting()));
});
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => /^pt-sernova-v/.test(k) && k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
// رسالة من الصفحة عند التحديث: نفعّل النسخة الجديدة فورًا
self.addEventListener("message", e => { if (e.data && e.data.type === "SKIP_WAITING") self.skipWaiting(); });

self.addEventListener("fetch", e => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  const sameOrigin = url.origin === location.origin;
  // v6.63: مجلد /chroma/ (النسخة الجديدة) ليه سيرفس وركر بتاعه — السيرفس وركر ده مايلمسوش
  if (sameOrigin && url.pathname.indexOf("/chroma/") >= 0) return;
  if (!sameOrigin && !CDN_HOSTS.includes(url.hostname)) return; // Firestore/Auth لا تمر عبر الكاش
  if (sameOrigin) {
    // رقم النسخة يُقرأ دائمًا من الشبكة (حتى لا يعلق كاش قديم)
    if (url.pathname.endsWith("/version.json") || url.searchParams.has("_native")) return;
    // ملفات المكتبات (vendor/) ثابتة: تتقرأ من الكاش أول مرة وبعد كده فورًا
    if (url.pathname.indexOf("/vendor/") >= 0) {
      e.respondWith(caches.match(req).then(m => m || caches.match(req, { ignoreSearch: true })).then(m => m || fetch(req).then(r => { const c = r.clone(); caches.open(VERSION).then(ch => ch.put(req, c)); return r; })));
      return;
    }
    // الشبكة أولًا بدون كاش المتصفح، ثم الكاش عند انقطاع الإنترنت
    // v6.23: الشبكة أولًا؛ ولو فشلت بنخدم آخر HTML ناجح بنفسه (مش نسخة قديمة محفوظة من التحميل المسبق)
    e.respondWith(fetch(req, { cache: "no-store" }).then(r => {
      const c = r.clone();
      caches.open(VERSION).then(ch => { ch.put(req, c); if (req.mode === "navigate") ch.put(new Request("./__last_html"), r.clone()); });
      return r;
    }).catch(() => {
      const isDoc = req.mode === "navigate" || (req.headers.get("accept") || "").indexOf("text/html") >= 0;
      return (isDoc ? caches.match("./__last_html") : Promise.resolve(null))
        .then(m => m || caches.match(req))
        .then(m => m || caches.match(req, { ignoreSearch: true }))
        .then(m => m || caches.match("./rep.html", { ignoreSearch: true }))
        .then(m => m || caches.match("./index.html", { ignoreSearch: true }));
    }));
  } else {
    e.respondWith(caches.match(req).then(m => m || caches.match(req, { ignoreSearch: true })).then(m => m || fetch(req).then(r => { const c = r.clone(); caches.open(VERSION).then(ch => ch.put(req, c)); return r; })));
  }
});
