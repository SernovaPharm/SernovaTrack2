import { db } from "./shared-firebase-config.js?v=6.183";
import { collection, getDocs, query, where, onSnapshot } from "./shared-fb.js?v=6.183";

export const REQUEST_COLLECTION = "employeeRequests";
// مطابقة لأنواع الإجازات في ورق البشمهندس بالحرف
export const LEAVE_TYPES = ["Annual", "Emergency", "Sick", "Public", "Unpaid", "Instead of…"];
export const TIME_TYPES = ["AV action", "RTD", "Meeting", "Training", "Conference", "Travel", "Office work", "Health Day", "SAM", "Field work", "Other"];
export const EXPENSE_TYPES = ["Meal", "Public Transport", "Fuel", "Parking", "Accommodation", "Phone / Internet", "Sample delivery", "Misc."];
export const REQUEST_TYPES = ["AV action", "Conference Participation", "SAM", "Engagement", "ROI activity"];
export const EVENT_TYPES = ["RTD", "Local SA", "International SA"];
export const MAX_REQUEST_FILES = 3, MAX_REQUEST_FILE = 225 * 1024;

/* ---------- نقاط مصروف العربية ---------- */
// الـAPK بيبعت fromLat/fromLng/toLat/toLng كأرقام، والويب بيحفظ النقطة كنص "lat, lng".
// الدالة دي بتقرا الشكلين، وبترجّع null لو النقطة مش موجودة أو غلط.
const valid = (lat, lng) => Number.isFinite(lat) && Number.isFinite(lng) && Math.abs(lat) <= 90 && Math.abs(lng) <= 180;
export function pointOf(value) {
  if (value == null) return null;
  if (typeof value === "object" && valid(Number(value.lat), Number(value.lng))) return { lat: Number(value.lat), lng: Number(value.lng) };
  const parts = String(value).split(",");
  if (parts.length !== 2) return null;
  const lat = Number(parts[0].trim()), lng = Number(parts[1].trim());
  return valid(lat, lng) ? { lat, lng } : null;
}
export function carPoints(rec) {
  if (!rec) return { from: null, to: null };
  const from = valid(Number(rec.fromLat), Number(rec.fromLng)) ? { lat: Number(rec.fromLat), lng: Number(rec.fromLng) } : pointOf(rec.from);
  const to = valid(Number(rec.toLat), Number(rec.toLng)) ? { lat: Number(rec.toLat), lng: Number(rec.toLng) } : pointOf(rec.to);
  return { from, to };
}

// v2.89: سبب رسالة «The requests did not load» عند المدير:
//  1) القراءة القديمة من settings مستحيلة مع القواعد الحالية، لأن شرط القراءة فيها معلّق على معرّف
//     المستند (id == 'branding' ...)، وأي استعلام list على settings بيترفض permission-denied.
//     وكانت بتوقف الصفحة كلها قبل ما تقرا employeeRequests أصلًا.
//  2) المشرف لازم يبعت شرط managerId في الاستعلام نفسه، وإلا القاعدة mine() مش هتتحقق.
// دلوقتي: القراءة القديمة بقت اختيارية (فشلها مش بيوقف حاجة)، وشرط المشرف بيتضاف لما يلزم.
export async function managerRequestRows(kind, legacyCollection = "settings", opts = {}) {
  const filters = [where("kind", "==", kind)];
  if (opts.managerId) filters.push(where("managerId", "==", opts.managerId));
  const read = async (source, required) => {
    try {
      const result = await getDocs(query(collection(db, source), ...filters));
      return result.docs.map(d => ({ ...d.data(), id: d.id, source, rowKey: `${source}/${d.id}` }));
    } catch (e) {
      if (required) throw e;
      console.warn("legacy request read skipped:", source, (e && e.code) || e);
      return [];
    }
  };
  return (await Promise.all([read(legacyCollection, false), read(REQUEST_COLLECTION, true)])).flat();
}

/* ---------- v2.77: تحديث لايف لشاشات المدير ---------- */
// لسنر واحد على employeeRequests بيخدم كل الصفحات المفتوحة: أي طلب جديد من أي مندوب بيوصل
// لشاشة المدير في نفس اللحظة من غير ريفريش (وده اللي كان ناقص: الصفحة كانت بتقرا مرة واحدة عند فتحها).
let liveUnsub = null, liveTimer = null, liveWarned = false;
const liveSubs = new Set();
const fireLive = (error) => {
  clearTimeout(liveTimer);
  liveTimer = setTimeout(() => { liveSubs.forEach(fn => { try { fn(error); } catch (e) {} }); }, 250);
};
// v2.89: نفس شرط المشرف على السنبشوت اللايف — وإلا المشرف بياخد permission-denied ومفيش تحديث
let liveFilter = "";
export function watchRequests(fn, managerId = "") {
  liveSubs.add(fn);
  if (!liveUnsub) {
    liveFilter = managerId ? String(managerId) : "";
    const target = liveFilter
      ? query(collection(db, REQUEST_COLLECTION), where("managerId", "==", liveFilter))
      : collection(db, REQUEST_COLLECTION);
    liveUnsub = onSnapshot(target, () => { liveWarned = false; fireLive(null); },
      // قواعد قديمة/صلاحيات: بنبلّغ مرة واحدة، والصفحة بتكمل بزرار Refresh
      e => { if (!liveWarned) { liveWarned = true; fireLive(e); } });
  }
  return () => { liveSubs.delete(fn); if (!liveSubs.size && liveUnsub) { liveUnsub(); liveUnsub = null; clearTimeout(liveTimer); } };
}

async function shrinkPhoto(file) {
  if (file.size > 25 * 1024 * 1024) throw new Error("Choose a photo smaller than 25 MB before compression.");
  const url = URL.createObjectURL(file);
  let image;
  try {
    image = await new Promise((resolve, reject) => {
      const img = new Image(); img.onload = () => resolve(img);
      img.onerror = () => reject(new Error("This image cannot be opened. Try a JPEG, PNG or WebP photo."));
      img.src = url;
    });
    const canvas = document.createElement("canvas"), ctx = canvas.getContext("2d", { alpha: false });
    let size = Math.min(1600, Math.max(image.naturalWidth, image.naturalHeight));
    while (size >= 300) {
      const factor = size / Math.max(image.naturalWidth, image.naturalHeight);
      canvas.width = Math.max(1, Math.round(image.naturalWidth * factor)); canvas.height = Math.max(1, Math.round(image.naturalHeight * factor));
      ctx.fillStyle = "#fff"; ctx.fillRect(0, 0, canvas.width, canvas.height); ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
      for (const quality of [.88, .76, .63, .52]) {
        const blob = await new Promise(resolve => canvas.toBlob(resolve, "image/jpeg", quality));
        if (blob && blob.size <= MAX_REQUEST_FILE) return { file: blob, name: `${file.name.replace(/\.[^.]*$/, "").slice(0, 145)}.jpg` };
      }
      size = Math.floor(size * .82);
    }
    throw new Error("This photo is still too large after compression. Choose a smaller image.");
  } finally { URL.revokeObjectURL(url); }
}
export async function readRequestFiles(input) {
  const files = Array.from(input.files);
  if (files.length > MAX_REQUEST_FILES) throw new Error("Choose up to 3 attachments.");
  const result = [];
  for (const original of files) {
    const pic = /^image\/(?:jpeg|png|webp|heic|heif|bmp)$/i.test(original.type) || /\.(?:jpe?g|png|webp|heic|heif|bmp)$/i.test(original.name);
    const { file, name } = pic ? await shrinkPhoto(original) : { file: original, name: original.name.slice(0, 150) };
    if (file.size > MAX_REQUEST_FILE) throw new Error("PDF and document files must be 225 KiB or smaller.");
    const type = /^[a-z0-9.+/-]+$/i.test(file.type || "") ? file.type : "application/octet-stream";
    // v2.70 (أمني): صور أو PDF فقط — مفيش أي نوع تاني يترفع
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
