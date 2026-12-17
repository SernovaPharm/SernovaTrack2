export const APP_NAME = "PharmaTrack";
export const MATCH_RADIUS_M = 150;      // نصف قطر مطابقة موقع العيادة
export const MAX_ACCURACY_M = 100;      // أقصى دقة GPS مقبولة (متر)
export const ACCEPT_ACCURACY_M = 400;   // أقصى دقة تُقبل مع تسجيل «دقة ضعيفة» (تُسجَّل للمدير)
export const GPS_ATTEMPTS = 3;          // عدد محاولات تحديد الموقع
export const GPS_WATCH_MS = 8000;       // مدة المراقبة الأخيرة لالتقاط أفضل قراءة
export const GPS_TIMEOUT_MS = 15000;
export const LOGIN_DOMAIN = "pharmatrack.local";
export const PIN_LENGTH = 8;

// v3.2: الزيارة بتتسجل من تطبيق الأندرويد بس. اللينك ده بيفتح التطبيق، ولو مش متثبت
// بيروح لصفحة تنزيل التطبيق.
export const APP_ANDROID_OPEN = "intent:#Intent;package=com.sernova.track;action=android.intent.action.MAIN;category=android.intent.category.LAUNCHER;S.browser_fallback_url=" +
  encodeURIComponent("https://github.com/SernovaPharm/SernovaTrack2/releases/latest") + ";end";
export const APP_ONLY_TITLE = "الزيارة بتتسجل من تطبيق Sernova Track";
export const APP_ONLY_MSG = "الزيارة مش هتتقبل من المتصفح. افتح تطبيق Sernova Track على الموبايل وسجّل الزيارة من هناك، وبعدها ارجع للتابلت أو الكمبيوتر لو تحب.";
export const APP_ONLY_EN = "Visits can only be logged from the Sernova Track Android app.";
export const APP_BROWSER_MSG = "الزيارة دي هتتسجل من المتصفح، فهتتحفظ بعلامة «مصدر غير متحقق» ويدخلها المدير في المراجعة.";

// الأسبوع: السبت → الخميس، والجمعة إجازة
export const DAYS = [
  { key: "sat", name: "Saturday" },
  { key: "sun", name: "Sunday" },
  { key: "mon", name: "Monday" },
  { key: "tue", name: "Tuesday" },
  { key: "wed", name: "Wednesday" },
  { key: "thu", name: "Thursday" }
];

export const LOC_STATUS = {
  matched: { label: "", cls: "success" },   // بطلب من البشمهندس (10 ديسمبر): الشيب الأخضر «جوّه الحدود» ميتعرضش في الواجهة
  mismatch: { label: "Outside zone", cls: "danger" },
  reference: { label: "Reference location", cls: "gold" },
  pending: { label: "Pending sync", cls: "secondary" },
  missing: { label: "No location data", cls: "secondary" }
};
// حالة مراجعة المدير للزيارة المشكوك في موقعها
export const REVIEW_STATUS = {
  pending: "Under review",
  confirmed: "Location confirmed",
  approved: "Visit approved",
  rejected: "Rejected"
};
export const VISIT_KIND = { planned: "Planned", late: "Late", unplanned: "Unplanned" };
export const VISIT_TYPE = { single: "Single", double: "Double" };
export const COLORS = {
  navy: "#0F1B33", navy2: "#1B2C52", gold: "#C9962B", gold2: "#E8D5A3",
  bg: "#F6F7FB", success: "#1E8E5A", danger: "#C62F3E"
};
