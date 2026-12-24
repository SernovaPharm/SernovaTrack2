// ===== حماية الأزرار والحركات في شاشات الأدمن =====
// كل زرار في كل شاشة مربوط بحركة في مصفوفة الصلاحيات (View · Add · Edit · Delete · Approve · Export · Print):
//  ١) لو الحركة مقفولة للمستخدم، الزرار بيتشال من الشاشة قبل ما تترسم (مش مخفي بالـCSS — مفيش في الـDOM).
//  ٢) ولو فضل في الشاشة لأي سبب، الضغط عليه بيتمنع ويطلع "Not allowed" — الحماية على الفنكشن نفسها.
//  ٣) الحماية الأخيرة (الحقيقية) في dash-data.js و shared-ff.js: قبل أي setDoc / updateDoc / deleteDoc.
import { canAct as canActPerm, screenOf } from "./shared-perms.js?v=6.211";

// id الزرار → الحركة. لو الزرار بيخدم أكتر من حركة (إضافة أو تعديل)، أي واحدة منهم مفتوحة بتفتحه،
// والفحص الدقيق بيحصل جوه الدالة نفسها (add للسجل الجديد، edit للسجل الموجود).
export const BTN_ACTS = {
  overview: { "ov-print": "print", "ov-xls": "export" },
  "ff-employees": { "ff-add": "add", "ff-save": ["add", "edit"], "ff-export": "export" },
  "ff-managers": { "ff-add": "add", "ff-save": ["add", "edit"], "ff-export": "export" },
  "ff-teams": { "ff-add": "add", "ff-save": ["add", "edit"] },
  "ff-products": { "ff-add": "add", "ff-save": ["add", "edit"] },
  doctors: { "cu-imp": "add", "cu-ok": "add", "cu-save": ["add", "edit"], "cu-exp": "export", "cu-print": "print" },
  reps: { "r-add": "add", "r-add0": "add", "r-print": "print", "r-xls": "export" },
  managers: { "rn-ok": "edit", "tm-ok": "edit" },
  plans: {
    "w-print": "print", "w-xls": "export", "w-approve-days": "approve",
    "plan-approve": "approve", "plan-reject": "approve", "plan-all": "approve", "plan-return": "approve",
    "bp-approve-days": "approve", "sh-save": "edit"
  },
  visits: { "v-print": "print", "v-exp": "export", "v-export": "export",
            "vd-print": "print", "vd-xls": "export", "vd-approve": "approve", "vd-confirm": "approve" },
  reports: { "rp-print": "print", "rp-x": "export", "rp-png": "export" },
  settings: { "br-save": "edit", "br-clear": "edit", "sections-save": "edit", "acct-purge": "edit", "db-clean": "edit" },
  expenses: { "e-add": "add", "x-save": ["add", "edit"] },
  car: { "e-add": "add", "x-save": ["add", "edit"] },
  leaves: { "rq-save": ["add", "edit"] },
  timeoff: { "rq-save": ["add", "edit"] },
  requests: { "e-add": "add", "x-save": ["add", "edit"] },
  events: { "e-add": "add", "x-save": ["add", "edit"] }
};

// أزرار الصفوف جوه الجداول (تعديل · حذف · اعتماد · رفض) — بتتشال لو الحركة مقفولة
export const ROW_ACTS = {
  "ff-employees": { "[data-edit]": "edit", "[data-del]": "del", "[data-creds-emp]": "edit" },
  "ff-managers": { "[data-edit]": "edit", "[data-del]": "del", "[data-team]": "edit", "[data-creds]": "edit" },
  "ff-teams": { "[data-edit]": "edit", "[data-del]": "del" },
  "ff-products": { "[data-edit]": "edit", "[data-del]": "del" },
  doctors: { "[data-edit]": "edit", "[data-del]": "del" },
  managers: { "[data-ren]": "edit", "[data-team]": "edit", "[data-del]": "del" },
  plans: { "[data-dayok]": "approve", "[data-dayno]": "approve", "[data-vok]": "approve", "[data-vno]": "approve", "[data-delplan]": "del", "[data-delplan2]": "del", "[data-rmdoc]": "edit", "[data-reopen]": "approve" },
  expenses: { "[data-edit]": "edit", "[data-del]": "del", "[data-ok]": "approve", "[data-no]": "approve" },
  car: { "[data-edit]": "edit", "[data-del]": "del", "[data-ok]": "approve", "[data-no]": "approve" },
  requests: { "[data-edit]": "edit", "[data-del]": "del", "[data-ok]": "approve", "[data-no]": "approve" },
  events: { "[data-edit]": "edit", "[data-del]": "del", "[data-ok]": "approve", "[data-no]": "approve" },
  leaves: { "[data-edit]": "edit", "[data-del]": "del", "[data-ok]": "approve", "[data-no]": "approve" },
  timeoff: { "[data-edit]": "edit", "[data-del]": "del", "[data-ok]": "approve", "[data-no]": "approve" },
  visits: { "[data-del]": "del" },
  reps: { "[data-del]": "del" }
};

// هل الحركة (أو واحدة من الحركات) مسموحة في الشاشة دي؟
export function actAllowed(perms, screen, acts) {
  const L = Array.isArray(acts) ? acts : [acts];
  return L.some((a) => canActPerm(perms, screen, a));
}

// يمر على كل زرار مربوط في الشاشة: يشيله لو الحركة مقفولة، ويحط الفحص على الضغط نفسه
export function gateTree(root, screenKey, getPerms, onDeny) {
  if (!root || !root.querySelector) return 0;
  const screen = screenOf(screenKey);
  const map = BTN_ACTS[screen];
  if (!map) return 0;
  let n = 0;
  const rows = ROW_ACTS[screen];
  if (rows) Object.keys(rows).forEach((sel) => {
    if (actAllowed(getPerms(), screen, rows[sel])) return;
    root.querySelectorAll(sel).forEach((el) => { el.remove(); n += 1; });
  });
  Object.keys(map).forEach((id) => {
    const el = root.querySelector('[id="' + id + '"]');
    if (!el || el.dataset.gate === screen + "|" + id) return;
    const acts = map[id];
    if (!actAllowed(getPerms(), screen, acts)) { el.remove(); n += 1; return; }
    const prev = el.onclick;
    el.onclick = function (e) {
      if (!actAllowed(getPerms(), screen, acts)) { if (onDeny) onDeny(screen, Array.isArray(acts) ? acts[0] : acts); return; }
      return prev ? prev.call(this, e) : undefined;
    };
    el.dataset.gate = screen + "|" + id;
    n += 1;
  });
  return n;
}
