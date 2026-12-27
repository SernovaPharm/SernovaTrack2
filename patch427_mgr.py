import io, re, sys
p = "/workspace/full239/chroma/app-rep.js"
src = io.open(p, encoding="utf-8").read()
block = io.open("/workspace/full239/patch_mgr_screens.js", encoding="utf-8").read()

# 1) insert the new manager screens block right before MGR_TABS
anchor = "var MGR_TABS = ["
assert src.count(anchor) == 1, src.count(anchor)
src = src.replace(anchor, block + "\n" + anchor)

# 2) drop the old, shorter mgrViewMore (replaced by the full one in the block)
old_start = src.index("function mgrViewMore(el) {")
old_end = src.index("/* ===== 6.423:", old_start)
old = src[old_start:old_end]
assert "m-out" in old and len(old) < 2000, len(old)
src = src[:old_start] + "/* 6.427: mgrViewMore moved below — the full screen list */\n" + src[old_end:]

# 3) manager tab entry -> full reports screen
src = src.replace('["m-rep", "Reports", "bi-bar-chart", mgrViewReports]',
                  '["m-rep", "Reports", "bi-bar-chart", mgrViewReportsFull]')

# 4) startManager: load all team visits, every request and the products
old_vq = '''    const vq = full ? (0, shared_fb_exports.query)((0, shared_fb_exports.collection)(db, "visits"), (0, shared_fb_exports.where)("dayKey", "==", d)) : (0, shared_fb_exports.query)((0, shared_fb_exports.collection)(db, "visits"), (0, shared_fb_exports.where)("managerId", "==", uid));'''
new_vq = old_vq + '''
    /* 6.427: المدير العام بيجيب شغل الشهر اللي فات بفلتر واحد على dayKey (مفيش فهرس مركب) */
    const from30 = addDays(d, -30);
    const hq = full ? (0, shared_fb_exports.query)((0, shared_fb_exports.collection)(db, "visits"), (0, shared_fb_exports.where)("dayKey", ">=", from30)) : null;
    const rq = full ? (0, shared_fb_exports.collection)(db, "employeeRequests") : (0, shared_fb_exports.query)((0, shared_fb_exports.collection)(db, "employeeRequests"), (0, shared_fb_exports.where)("managerId", "==", uid));
    const prq = (0, shared_fb_exports.collection)(db, "products");'''
assert src.count(old_vq) == 1
src = src.replace(old_vq, new_vq)

old_all = '''    const [u, v, dd, pp, sv] = await Promise.all([
      (0, shared_fb_exports.getDocsFromServer)(uq),
      (0, shared_fb_exports.getDocsFromServer)(vq),
      (0, shared_fb_exports.getDocsFromServer)(dq),
      (0, shared_fb_exports.getDocsFromServer)(pq).catch(() => null),
      sq ? (0, shared_fb_exports.getDocsFromServer)(sq).catch(() => null) : Promise.resolve(null)
    ]);'''
new_all = '''    const [u, v, dd, pp, sv, hh, rr, prr] = await Promise.all([
      (0, shared_fb_exports.getDocsFromServer)(uq),
      (0, shared_fb_exports.getDocsFromServer)(vq),
      (0, shared_fb_exports.getDocsFromServer)(dq),
      (0, shared_fb_exports.getDocsFromServer)(pq).catch(() => null),
      sq ? (0, shared_fb_exports.getDocsFromServer)(sq).catch(() => null) : Promise.resolve(null),
      hq ? (0, shared_fb_exports.getDocsFromServer)(hq).catch(() => null) : Promise.resolve(null),
      (0, shared_fb_exports.getDocsFromServer)(rq).catch(() => null),
      (0, shared_fb_exports.getDocsFromServer)(prq).catch(() => null)
    ]);'''
assert src.count(old_all) == 1
src = src.replace(old_all, new_all)

old_vis = '''    m.visits = (full ? all : all.filter((x) => S(x.dayKey) === d)).sort((a, b) => String(b.deviceTime || "").localeCompare(String(a.deviceTime || ""))).slice(0, 400);'''
new_vis = '''    m.visits = (full ? all : all.filter((x) => S(x.dayKey) === d)).sort((a, b) => String(b.deviceTime || "").localeCompare(String(a.deviceTime || ""))).slice(0, 400);
    /* 6.427: كل زيارات الفريق (مش زيارات النهارده بس) للتقارير وسجل الزيارات */
    const wide = /* @__PURE__ */ new Map();
    all.forEach((x) => wide.set(x.id, x));
    if (hh) hh.docs.forEach((x) => {
      const r2 = { id: x.id, ...x.data() || {} };
      if (!wide.has(r2.id)) wide.set(r2.id, r2);
    });
    m.allVisits = [...wide.values()].sort((a, b) => String(b.dayKey || "").localeCompare(String(a.dayKey || "")) || String(b.deviceTime || "").localeCompare(String(a.deviceTime || ""))).slice(0, 4000);
    m.requests = rr ? rr.docs.map((x) => ({ id: x.id, ...x.data() || {} })) : [];
    m.products = prr ? prr.docs.map((x) => ({ id: x.id, ...x.data() || {} })).filter((x) => String(x.status || "").toLowerCase() !== "deleted") : [];'''
assert src.count(old_vis) == 1
src = src.replace(old_vis, new_vis)

# also reset the new slots at the top of startManager
src = src.replace('''  m.doctors = [];
  m.repId = "";
  bump();''', '''  m.doctors = [];
  m.allVisits = [];
  m.requests = [];
  m.products = [];
  m.repId = "";
  bump();''', 1)

# 5) renderView: show the manager sub screen, and clear it on a tab change
old_rv = '''  const y = transition ? 0 : window.scrollY;'''
new_rv = '''  if (state.mode === "manager" && tab !== paintedTab) MGR_SUB = "";
  const y = transition ? 0 : window.scrollY;'''
assert src.count(old_rv) == 1
src = src.replace(old_rv, new_rv)

old_call = '''  current[3](v);
  translateTree(v);'''
new_call = '''  if (state.mode === "manager" && MGR_SUB) mgrSubView(v);
  else current[3](v);
  translateTree(v);'''
assert src.count(old_call) == 1
src = src.replace(old_call, new_call)

io.open(p, "w", encoding="utf-8").write(src)
print("patched", len(src))
