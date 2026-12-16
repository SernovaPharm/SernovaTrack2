// ===== v2.75: عرض الموبايل للوحة التحكم =====
// الجداول على شاشة ضيقة بتتحول لكروت: كل صف كارت، وأول خانة عنوان الكارت،
// والباقي سطور «اسم العمود: القيمة». والفلاتر بتتلم في زر واحد على الموبايل.
// ده كله بيحصل وقت العرض بس — على الديسكتوب الجداول زي ما هي بالحرف، والطباعة على A4 ما بتتأثرش.

const CARD_TABLES = "table.dt, table.ff-tbl";
// العمود اللي يبقى عنوان الكارت: الدكتور/الاسم/الموظف… قبل أي عمود تاني
const TITLE_COLS = [/doctor/i, /^(full\s*)?name$/i, /^name/i, /employee/i, /^rep$/i, /rep name/i, /manager/i, /product/i, /team/i, /customer/i];
const titleIndex = (heads) => {
  for (const re of TITLE_COLS) { const i = heads.findIndex((h) => re.test(h)); if (i >= 0) return i; }
  return heads.findIndex((h) => h);
};

function labelRow(tr, heads, first) {
  [...tr.children].forEach((td, i) => {
    const label = heads[i] || "";
    if (label) td.setAttribute("data-l", label);
    const isBulk = td.classList.contains("dt-ck") || td.classList.contains("bulk-td");
    const field = td.querySelector("button, a.btn, input, select");
    const text = (td.textContent || "").replace(/\s+/g, " ").trim();
    if (isBulk) { td.classList.add("m-ck"); return; }
    if (i === first && !field) { td.classList.add("m-first"); return; }
    // خانة أزرار بس (تعديل/حذف/مفتاح): سطر لوحده في آخر الكارت
    if (field && !text) td.classList.add("m-act");
  });
}

export function labelTables(root = document) {
  root.querySelectorAll(CARD_TABLES).forEach((t) => {
    if (t.dataset.mtReady === "v1") return;
    const heads = [...t.querySelectorAll("thead th")].map((th) => (th.innerText || "").trim());
    if (!heads.length) return;
    t.dataset.mtReady = "v1";
    t.classList.add("mt-card");
    const first = titleIndex(heads);
    t.querySelectorAll("tbody tr").forEach((tr) => labelRow(tr, heads, first));
  });
}

export function labelFilters(root = document) {
  root.querySelectorAll(".filters > div, .v-track-filters > div, .bulk-bar").forEach((d) => {
    if (d.classList.contains("f-wide") || d.classList.contains("f-half")) return;
    const sel = d.querySelector("select");
    // قائمة نصها طويل بتتقص على نص الشاشة: تاخد العرض كله
    const longSel = sel && sel.selectedOptions && sel.selectedOptions[0] && (sel.selectedOptions[0].textContent || "").length > 13;
    const wide = longSel || d.querySelector(".pk, input[type=text], input[type=search], input:not([type]), .btn-group, .dt-hint");
    d.classList.add(wide ? "f-wide" : "f-half");
  });
}

export function applyMobile(root = document) {
  labelTables(root);
  labelFilters(root);
}

let queued = false;
export function initMobile() {
  applyMobile();
  if (window.__ptMobileObs) return;
  window.__ptMobileObs = true;
  // الصفحات بتعيد رسم الجداول (فرز/ترقيم/تحديث حي)، فبنعيد التوسيم بعد كل تغيير
  const obs = new MutationObserver(() => {
    if (queued) return;
    queued = true;
    requestAnimationFrame(() => { queued = false; applyMobile(); });
  });
  obs.observe(document.body, { childList: true, subtree: true });
}
