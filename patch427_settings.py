import io
p = "/workspace/full239/classic/app-dash.js"
src = io.open(p, encoding="utf-8").read()

start_marker = 'host.innerHTML = pageHead("Settings", "", "") + `<div class="row g-3">'
end_marker = '    const pwBtn = $("#my-pw", host);'
i = src.index(start_marker)
j = src.index(end_marker, i)
old = src[i:j]
assert 'id="br-name"' in old and 'id="km-rate"' in old and 'id="my-pw"' in old, "settings block not found"
assert 'id="bk-full"' in old and 'id="role-rep-lb"' in old

new = r'''host.innerHTML = pageHead("Settings", "", "") + `<div class="set-grid">
      <div class="card-x set-wide">
        <div class="set-h"><span class="set-ic"><i class="bi bi-building"></i></span><div><b>Company identity</b><small class="set-sub">Shown on the login screens, the top of the app and printed reports.</small></div></div>
        <div class="set-two">
          <div>
            <label class="form-label" for="br-name">Company / app name</label>
            <input id="br-name" class="form-control" maxlength="60" value="${esc(state.branding.name)}" placeholder="Example: Sernova Pharma">
          </div>
          <div>
            <label class="form-label" for="br-file">Logo (PNG or JPG, compressed automatically)</label>
            <input type="file" id="br-file" accept="image/*" class="form-control">
          </div>
        </div>
        <div class="set-foot">
          <span id="br-prev">${state.branding.logo ? `<img src="${state.branding.logo}" alt="" style="max-height:46px;max-width:104px;object-fit:contain;border:1px solid var(--line);border-radius:8px;padding:4px">` : '<span class="set-note">No saved logo</span>'}</span>
          <span class="set-note">An empty file field keeps the current logo. <a href="#" id="br-clear">Remove logo</a></span>
          <button class="btn btn-gold" id="br-save"><i class="bi bi-check2 ms-1"></i> Save identity</button>
        </div>
      </div>
      <div class="card-x set-wide">
        <div class="set-h"><span class="set-ic"><i class="bi bi-calendar-check"></i></span><div><b>Leave balance and daily visits target</b><small class="set-sub">One row for the reps and one for the managers. The visits target is per day, and the Today screen measures the day against it.</small></div>
          <button class="btn btn-gold text-nowrap" id="role-save"><i class="bi bi-check2 ms-1"></i> Save</button></div>
        <div class="table-responsive"><table class="table table-sm align-middle mb-0 set-tbl"><thead><tr><th>Role</th><th style="width:210px">Leave balance (days / year)</th><th style="width:210px">Daily visits target</th></tr></thead><tbody>
          <tr><td><b>Reps</b> <span class="set-sub d-block">all field employees</span></td>
            <td><input class="form-control form-control-sm" id="role-rep-lb" type="number" min="0" max="365" step="0.5" placeholder="e.g. 21" value="${lbv("rep")}"></td>
            <td><input class="form-control form-control-sm" id="role-rep-vt" type="number" min="0" max="9999" step="1" placeholder="e.g. 10" value="${rv("rep", "visitsTarget")}"></td></tr>
          <tr><td><b>Managers</b> <span class="set-sub d-block">all managers</span></td>
            <td><input class="form-control form-control-sm" id="role-mgr-lb" type="number" min="0" max="365" step="0.5" placeholder="e.g. 21" value="${lbv("manager")}"></td>
            <td><input class="form-control form-control-sm" id="role-mgr-vt" type="number" min="0" max="9999" step="1" placeholder="not used for managers" value="${rv("manager", "visitsTarget")}"></td></tr>
        </tbody></table></div>
      </div>
      <div class="card-x">
        <div class="set-h"><span class="set-ic"><i class="bi bi-car-front"></i></span><div><b>Car expense rate</b><small class="set-sub">The rep app uses it: the car expense cost is the distance on the map times this rate per km.</small></div></div>
        <label class="form-label" for="km-rate">Rate per km (EGP)</label>
        <div class="set-row"><input id="km-rate" type="number" min="0" max="1000" step="0.01" class="form-control" value="${Number(state.branding.kmRate || 0)}">
          <button class="btn btn-gold text-nowrap" type="button" id="km-save"><i class="bi bi-check2 ms-1"></i> Save rate</button></div>
      </div>
      <div class="card-x">
        <div class="set-h"><span class="set-ic"><i class="bi bi-hdd"></i></span><div><b>Full backup</b><small class="set-sub">One file with every record this account can read: employees, managers, teams, products, customers, plans, visits, leaves, time off, expenses, car expenses, customer requests, events and the settings.</small></div></div>
        <div class="set-row"><button class="btn btn-gold" type="button" id="bk-full"><i class="bi bi-download ms-1"></i> Download full backup</button></div>
        <div class="set-note mt-2" id="bk-out"></div>
      </div>
      <div class="card-x set-wide">
        <div class="set-h"><span class="set-ic"><i class="bi bi-key"></i></span><div><b>My password</b><small class="set-sub">Change the password you sign in with. It is never mandatory, and nothing else depends on it.</small></div>
          <button class="btn btn-soft text-nowrap" id="my-pw"><i class="bi bi-key ms-1"></i> Change my password</button></div>
      </div>
      <div id="acct-leftovers" class="set-wide"></div>
      <div id="db-junk" class="set-wide"></div>
    </div>`;
'''

src = src[:i] + new + src[j:]

# add the layout CSS + move the page title above the theme card
old_css_tail = '''        __themesSection(host);'''
new_css_tail = '''        if (!document.getElementById("set-css2")) {
          const st2 = document.createElement("style");
          st2.id = "set-css2";
          st2.textContent =
            "#page.set-page{display:block!important}" +
            ".set-page .set-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:14px;align-items:start}" +
            ".set-page .set-grid>.set-wide{grid-column:1/-1}" +
            "@media(max-width:1100px){.set-page .set-grid{grid-template-columns:1fr}}" +
            ".set-page .set-grid>.card-x{padding:15px 17px;margin:0;height:auto}" +
            ".set-page .set-h{display:flex;align-items:flex-start;gap:10px;margin-bottom:12px}" +
            ".set-page .set-h>b{font-size:13.5px}" +
            ".set-page .set-h>div{flex:1;min-width:0}" +
            ".set-page .set-ic{width:30px;height:30px;border-radius:9px;display:flex;align-items:center;justify-content:center;background:rgba(201,162,75,.14);color:#9a7420;flex:0 0 auto}" +
            ".set-page .set-sub{display:block;font-size:11.5px;font-weight:500;opacity:.72;margin-top:2px;line-height:1.45}" +
            ".set-page .set-two{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}" +
            "@media(max-width:900px){.set-page .set-two{grid-template-columns:1fr}}" +
            ".set-page .set-foot{display:flex;align-items:center;gap:12px;flex-wrap:wrap;margin-top:12px;padding-top:12px;border-top:1px solid var(--line)}" +
            ".set-page .set-foot #br-prev{flex:0 0 auto}" +
            ".set-page .set-foot .set-note{flex:1;min-width:180px}" +
            ".set-page .set-row{display:flex;align-items:center;gap:10px;flex-wrap:wrap}" +
            ".set-page .set-row .form-control{flex:1;min-width:150px}" +
            ".set-page .set-note{font-size:11.5px;opacity:.72;line-height:1.45}" +
            ".set-page .set-tbl td,.set-page .set-tbl th{vertical-align:middle}" +
            ".set-page .set-tbl .form-control{max-width:210px}" +
            ".set-page .ph{margin-bottom:16px}";
          document.head.appendChild(st2);
        }
        try {
          const __ph = host.querySelector(":scope > .ph");
          if (__ph && host.firstElementChild !== __ph) host.insertBefore(__ph, host.firstElementChild);
        } catch (e) {}
        __themesSection(host);'''
assert src.count(old_css_tail) == 1
src = src.replace(old_css_tail, new_css_tail)

io.open(p, "w", encoding="utf-8").write(src)
print("settings patched", len(src))
