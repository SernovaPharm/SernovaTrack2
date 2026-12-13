import { db } from "./shared-firebase-config.js";
import { collection, getDocs, query, where } from "./shared-fb.js";

export const REQUEST_COLLECTION = "employeeRequests";
export const LEAVE_TYPES = ["Annual", "Emergency", "Sick", "Public", "Unpaid", "Instead of…"];
export const TIME_TYPES = ["AV action", "RTD", "Meeting", "Travel", "Health Day", "Office work", "Training", "SAM"];
export const EXPENSE_TYPES = ["Meal", "Public Transport", "Misc."];
export const REQUEST_TYPES = ["AV action", "Conference Participation", "SAM", "Engagement", "ROI activity"];
export const EVENT_TYPES = ["RTD", "Local SA", "International SA"];
export const MAX_REQUEST_FILES = 3, MAX_REQUEST_FILE = 225 * 1024;

export async function managerRequestRows(kind, legacyCollection = "settings") {
  const read = async source => {
    const result = await getDocs(query(collection(db, source), where("kind", "==", kind)));
    return result.docs.map(d => ({ ...d.data(), id: d.id, source, rowKey: `${source}/${d.id}` }));
  };
  return (await Promise.all([read(legacyCollection), read(REQUEST_COLLECTION)])).flat();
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
