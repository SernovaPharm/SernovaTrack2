// Service Worker: يخزن الواجهة ليعمل التطبيق دون إنترنت. بيانات Firestore ليست جزءًا من كاش التطبيق.
const VERSION = "pt-sernova-v6.128";
// الحزمة الواحدة فيها التطبيقين: تطبيق المندوب + لوحة التحكم، بنفس الملفات المشتركة وبنفس رقم النسخة
// v6.72: قايمة الملفات بقت ملفات فولدر chroma بس (كانت بتطلب ملفات مش موجودة → 404)
const SHELL = [
  "./rep.html", "./rep.webmanifest",
  "./app-rep.js", "./rep.css", "./chroma.css", "./shared-theme.css", "./vendor/fonts/cairo_amiri.css",
  "./admin-a.html", "./admin-b.html", "./admin-d.html",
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
  if (!sameOrigin && !CDN_HOSTS.includes(url.hostname)) return; // Firestore/Auth لا تمر عبر الكاش
  if (sameOrigin) {
    // رقم النسخة يُقرأ دائمًا من الشبكة (حتى لا يعلق كاش قديم)
    if (url.pathname.endsWith("/version.json") || url.searchParams.has("_native")) return;
    // ملفات المكتبات (vendor/) ثابتة: تتقرأ من الكاش أول مرة وبعد كده فورًا
    if (url.pathname.indexOf("/vendor/") >= 0) {
      e.respondWith(caches.match(req).then(m => m || fetch(req).then(r => { const c = r.clone(); caches.open(VERSION).then(ch => ch.put(req, c)); return r; })));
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
        .then(m => m || caches.match("./index.html", { ignoreSearch: true }))
        .then(m => m || offlinePage());
    }));
  } else {
    e.respondWith(caches.match(req).then(m => m || fetch(req).then(r => { const c = r.clone(); caches.open(VERSION).then(ch => ch.put(req, c)); return r; })));
  }
});

// 6.123: بدل صفحة خطأ المتصفح، صفحة صغيرة تقول إن الجهاز أوفلاين
function offlinePage() {
  return new Response(
    '<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">' +
    '<title>Sernova</title><style>html,body{margin:0;height:100%;background:#0C0D23;color:#EDEBFF;font-family:system-ui,sans-serif}' +
    'div{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px;height:100%;padding:24px;text-align:center}' +
    'h1{font-size:19px;margin:0}p{margin:0;opacity:.75;font-size:14px;line-height:1.7;max-width:300px}' +
    'button{margin-top:6px;padding:13px 22px;border-radius:14px;border:0;font-weight:800;font-size:15px;background:linear-gradient(135deg,#8B7BFF,#C9BFFF);color:#141033}</style></head>' +
    '<body><div><h1>مفيش إنترنت</h1><p>التطبيق محتاج يفتح مرة واحدة والنت شغال عشان يحفظ نفسه على الجهاز. جرّب تاني بعد ما النت يرجع.</p>' +
    '<button onclick="location.reload()">جرّب تاني</button></div></body></html>',
    { headers: { "Content-Type": "text/html; charset=utf-8" } }
  );
}
