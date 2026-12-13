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

export async function readRequestFiles(input) {
  const files = Array.from(input.files);
  if (files.length > MAX_REQUEST_FILES || files.some(f => f.size > MAX_REQUEST_FILE)) throw new Error("Choose up to 3 attachments of 225 KB each.");
  return Promise.all(files.map(f => new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve({ name: f.name.slice(0, 150), type: f.type, size: f.size, data: String(reader.result) });
    reader.onerror = () => reject(new Error("An attachment could not be read."));
    reader.readAsDataURL(f);
  })));
}
