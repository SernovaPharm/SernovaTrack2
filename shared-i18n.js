// Language handling. English is the app's source language: every user-facing string in
// the code is English. Arabic lives only in shared-i18n-catalog.js, keyed by that exact
// English text, so no Arabic is hard-coded anywhere else.
// Default is English. The switcher stores the choice in localStorage and flips the
// direction, the Bootstrap build (LTR/RTL) and every visible string.
import { AR } from "./shared-i18n-catalog.js";

const KEY = "pt-lang";
let lang = "en";
try { if (localStorage.getItem(KEY) === "ar") lang = "ar"; } catch (e) {}

export const getLang = () => lang;
export const isEn = () => lang === "en";
export const dateLoc = () => (lang === "en" ? "en-GB" : "ar-EG-u-nu-latn");

const listeners = new Set();
export function onLang(fn) { listeners.add(fn); return () => listeners.delete(fn); }

// ترجمة نص واحد: في الإنجليزي يُرجع النص كما هو، وفي العربي يرجّع الترجمة إن وُجدت
export function t(s) {
  if (typeof s !== "string" || lang === "en") return s;
  return AR[s.trim()] ?? s;
}
// نفس الدالة لكن بدون أي بديل: تُستخدم في التصدير والطباعة حتى لا يخرج نص مكسّر
export const tExact = t;

export function setLang(next) {
  lang = next === "ar" ? "ar" : "en";
  try { localStorage.setItem(KEY, lang); } catch (e) {}
  applyDir();
  if (lang === "ar") translateTree(document.body); else restoreTree(document.body);
  listeners.forEach((fn) => { try { fn(lang); } catch (e) {} });
}

// فرض لغة على الشاشة الحالية بدون حفظها في المتصفح
export function forceLang(next) {
  lang = next === "ar" ? "ar" : "en";
  applyDir();
  if (lang === "ar") translateTree(document.body); else restoreTree(document.body);
  listeners.forEach((fn) => { try { fn(lang); } catch (e) {} });
}

export function applyDir() {
  const en = lang === "en";
  document.documentElement.setAttribute("dir", en ? "ltr" : "rtl");
  document.documentElement.setAttribute("lang", en ? "en" : "ar");
  const link = [...document.querySelectorAll('link[href*="bootstrap"]')]
    .find((x) => /bootstrap(\.rtl)?\.min\.css/.test(x.href));
  if (link) {
    const want = en ? "bootstrap.min.css" : "bootstrap.rtl.min.css";
    if (!link.href.endsWith(want)) link.href = link.href.replace(/bootstrap(\.rtl)?\.min\.css/, want);
  }
}

// النص الإنجليزي الأصلي لكل عقدة/خاصية، حتى ترجع كما هي عند التبديل للإنجليزي
const origText = new WeakMap(), origAttr = new WeakMap();
const SKIP = "script,style,textarea,[data-nt]";

function translateNode(n) {
  const v = n.nodeValue;
  if (!v || !v.trim()) return;
  if (n.parentNode?.closest?.(SKIP)) return;
  const k = v.trim();
  const out = AR[k];
  if (!out || out === k) return;
  if (!origText.has(n)) origText.set(n, v);
  n.nodeValue = v.replace(k, out);
}

function translateAttrs(root) {
  root.querySelectorAll?.("[placeholder],[title],[aria-label],alt").forEach((el) => {
    ["placeholder", "title", "aria-label", "alt"].forEach((a) => {
      const v = el.getAttribute(a);
      if (!v) return;
      const out = AR[v.trim()];
      if (!out || out === v) return;
      if (!origAttr.has(el)) origAttr.set(el, {});
      const m = origAttr.get(el);
      if (!(a in m)) m[a] = v;
      el.setAttribute(a, out);
    });
  });
}

// ترجمة كل النصوص الظاهرة داخل عنصر (تُستدعى بعد كل رسم)
export function translateTree(root) {
  if (lang === "en" || !root || !root.ownerDocument) return;
  if (root.nodeType === 3) return translateNode(root);
  const walk = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  const nodes = [];
  while (walk.nextNode()) nodes.push(walk.currentNode);
  nodes.forEach(translateNode);
  translateAttrs(root);
}

// إرجاع النص الإنجليزي الأصلي لكل ما تُرجم داخل عنصر
export function restoreTree(root) {
  if (!root || !root.ownerDocument) return;
  const walk = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  const nodes = [];
  while (walk.nextNode()) nodes.push(walk.currentNode);
  nodes.forEach((n) => { if (origText.has(n)) n.nodeValue = origText.get(n); });
  root.querySelectorAll?.("[placeholder],[title],[aria-label],alt").forEach((el) => {
    const m = origAttr.get(el);
    if (m) Object.entries(m).forEach(([a, v]) => el.setAttribute(a, v));
  });
}

// أسماء الأطباء والمناديب بيانات لا تُترجم: الدالتان محفوظتان للتوافق فقط
export function registerNames() {}
export function isNameText() { return false; }

// مبدّل اللغة (إنجليزي افتراضيًا، والعربي متاح)
export function langSegHtml() {
  return `<div class="seg lang-seg" id="lang-seg"><button type="button" data-lang="en" class="${lang === "en" ? "on" : ""}" title="English">EN</button><button type="button" data-lang="ar" class="${lang === "ar" ? "on" : ""}" title="Arabic">AR</button></div>`;
}

export function bindLangSeg(root, after) {
  if (!root) return;
  root.querySelectorAll("#lang-seg [data-lang]").forEach((b) => {
    b.onclick = () => {
      if (b.dataset.lang === lang) return;
      setLang(b.dataset.lang);
      document.querySelectorAll("#lang-seg [data-lang]").forEach((x) => x.classList.toggle("on", x.dataset.lang === lang));
      after && after(lang);
    };
  });
}

// أي عنصر يُضاف للصفحة بعد التحميل (نوافذ، إشعارات، جداول) يُترجم تلقائيًا في الوضع العربي
(function () {
  if (typeof MutationObserver === "undefined" || typeof document === "undefined") return;
  let q = [], busy = false;
  const flush = () => {
    busy = false;
    const items = q; q = [];
    if (lang === "en") return;
    items.forEach((n) => { if (n.isConnected) translateTree(n); });
  };
  const start = () => {
    new MutationObserver((ms) => {
      if (lang === "en") return;
      ms.forEach((m) => m.addedNodes.forEach((n) => q.push(n)));
      if (!busy && q.length) { busy = true; Promise.resolve().then(flush); }
    }).observe(document.body, { childList: true, subtree: true });
  };
  if (document.body) start(); else document.addEventListener("DOMContentLoaded", start);
})();
