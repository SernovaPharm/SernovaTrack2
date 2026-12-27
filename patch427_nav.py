import io
d = "/workspace/full239/classic/app-dash.js"
r = "/workspace/full239/chroma/app-rep.js"

src = io.open(d, encoding="utf-8").read()

old = '''    const paintPage = () => page.render($("#page"), arg ? decodeURIComponent(arg) : void 0);'''
new = '''    /* 6.427: الحفظ ما بيعملش قفزة — بنحفظ مكان التمرير والتركيز ونرجّعهم بعد إعادة الرسم */
    const __sameRoute = !routeChanged;
    const __sy = (() => { try { return window.scrollY || document.documentElement.scrollTop || 0; } catch (e) { return 0; } })();
    const __ae0 = document.activeElement;
    const __fk = __sameRoute && __ae0 && __ae0.id && /^(INPUT|TEXTAREA|SELECT)$/.test(__ae0.tagName) ? { id: __ae0.id, s: __ae0.selectionStart, e: __ae0.selectionEnd } : null;
    const paintPage = () => page.render($("#page"), arg ? decodeURIComponent(arg) : void 0);'''
assert src.count(old) == 1
src = src.replace(old, new)

old2 = '''    translateTree($("#page"));
    try {
      autoReport($("#page"), k);'''
new2 = '''    translateTree($("#page"));
    if (__sameRoute) {
      try {
        if (__fk) {
          const fe = document.getElementById(__fk.id);
          if (fe && document.activeElement !== fe) {
            fe.focus();
            try { fe.setSelectionRange(__fk.s, __fk.e); } catch (e) {}
          }
        }
        if (__sy) window.scrollTo(0, __sy);
      } catch (e) {}
    }
    try {
      autoReport($("#page"), k);'''
assert src.count(old2) == 1
src = src.replace(old2, new2)

old3 = '''window.addEventListener("hashchange", () => {
  go();
  window.scrollTo(0, 0);
});'''
new3 = '''window.addEventListener("hashchange", () => {
  /* 6.427: go() بيعمل التمرير لأول الصفحة لما المسار يتغير بس — مفيش قفزة زيادة */
  go();
});'''
assert src.count(old3) == 1
src = src.replace(old3, new3)

io.open(d, "w", encoding="utf-8").write(src)
print("dash nav patched")

s2 = io.open(r, encoding="utf-8").read()

# renderView: keep focus as well as scroll across a re-render
old4 = '''  const y = transition ? 0 : window.scrollY;'''
new4 = '''  const __ae = document.activeElement;
  const __fk = __ae && __ae.id && /^(INPUT|TEXTAREA|SELECT)$/.test(__ae.tagName) && v.contains(__ae) ? { id: __ae.id, s: __ae.selectionStart, e: __ae.selectionEnd } : null;
  const y = transition ? 0 : window.scrollY;'''
assert s2.count(old4) == 1
s2 = s2.replace(old4, new4)

old5 = '''  translateTree(v);
  window.scrollTo(0, y);'''
new5 = '''  translateTree(v);
  if (__fk) {
    try {
      const fe = document.getElementById(__fk.id);
      if (fe && document.activeElement !== fe) { fe.focus(); try { fe.setSelectionRange(__fk.s, __fk.e); } catch (e) {} }
    } catch (e) {}
  }
  window.scrollTo(0, y);'''
assert s2.count(old5) == 1
s2 = s2.replace(old5, new5)

# approvals: no full-screen spinner hop when a decision is saved
old6 = '''async function mgrLoadApprovals() {
  try {
    MGR_APP.ready = false;'''
new6 = '''async function mgrLoadApprovals(quiet) {
  try {
    if (!quiet) MGR_APP.ready = false;'''
assert s2.count(old6) == 1
s2 = s2.replace(old6, new6)

old7 = '''  try {
    MGR_APP.busy = r.id;
    renderView();
    await shared_fb_exports.updateDoc(shared_fb_exports.doc(db, "employeeRequests", r.id), {'''
new7 = '''  try {
    MGR_APP.busy = r.id;
    /* 6.427: بنقفل زرار القرار بس، من غير ما الشاشة كلها تترسم من الأول */
    $$("[data-ok],[data-no]").forEach((b) => {
      if (b.dataset.ok === r.id || b.dataset.no === r.id) b.disabled = true;
    });
    await shared_fb_exports.updateDoc(shared_fb_exports.doc(db, "employeeRequests", r.id), {'''
assert s2.count(old7) == 1
s2 = s2.replace(old7, new7)

old8 = '''    await mgrLoadApprovals();
  } catch (e) {
    try {
      toast2(String(e && (e.message || e.code) || e), "err", 12e3);
    } catch (e2) {
    }
  }
  MGR_APP.busy = "";
  renderView();'''
new8 = '''    MGR_APP.items = (MGR_APP.items || []).filter((x) => x.id !== r.id);
    MGR_APP.busy = "";
    renderView();
    await mgrLoadApprovals(true);
  } catch (e) {
    try {
      toast2(String(e && (e.message || e.code) || e), "err", 12e3);
    } catch (e2) {
    }
  }
  MGR_APP.busy = "";
  renderView();'''
assert s2.count(old8) == 1
s2 = s2.replace(old8, new8)

io.open(r, "w", encoding="utf-8").write(s2)
print("rep nav patched")
