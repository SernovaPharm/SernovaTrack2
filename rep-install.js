// v3.5: شريط «Install the app on your phone» اتشال بالكامل بطلب البشمهندس.
// مفيش شريط ثابت، ومفيش دعوة تثبيت من المتصفح (بنمنع الـmini-infobar بتاع كروم كمان).
// التطبيق بيتثبت من قائمة المتصفح نفسه، والإرشاد على الآيفون موجود جوه شاشة الإشعارات.
// اللي باقي في الملف ده هو كشف إذا كنا جوه تطبيق الأندرويد.

// جوه تطبيق الأندرويد: جسر التطبيق، أو بصمة WebView في الـUser Agent،
// أو شكل نسخة الـWebView (Version/x.x Chrome/...) اللي مش موجود في كروم العادي.
export const inApp = () => {
  try {
    if (window.AndroidNative || window.SernovaTransport) return true;
    const ua = String(navigator.userAgent || "");
    if (/SernovaTrack\//i.test(ua)) return true;
    if (/;\s*wv\)/i.test(ua)) return true;
    if (/Android/i.test(ua) && /Version\/[\d.]+.*Chrome\//i.test(ua)) return true;
  } catch (e) {}
  return false;
};

// بنمنع دعوة التثبيت بتاعة المتصفح، ومفيش أي شريط بنعمله
try {
  if (!inApp()) window.addEventListener("beforeinstallprompt", (e) => { e.preventDefault(); });
} catch (e) {}

// متبقية عشان أي كود قديم بيستوردها ما يكسرش (مفيش دعوة تثبيت خلاص)
export const getInstallEvent = () => null;
export const clearInstallEvent = () => {};
