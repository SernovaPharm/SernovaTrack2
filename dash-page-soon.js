// صفحة مؤقتة للأقسام اللي لسه مش مبنية: بتوضح إن البند في القائمة بس الشاشة مش موجودة
import { esc } from "./shared-utils.js";

export function soonPage(title) {
  return {
    title,
    noLive: true,
    render(el) {
      el.innerHTML = `<div class="soon-pg">
        <div class="soon-card">
          <div class="soon-ic"><i class="bi bi-hourglass-split"></i></div>
          <h5>${esc(title)} is not built yet</h5>
          <p>This item is in the new menu, but its screen has not been built. Send what this page should show and it will be built next.</p>
          <div class="soon-note">Nothing here reads or changes data, and the existing pages are unchanged.</div>
          <a class="btn btn-gold btn-sm mt-3" href="#/overview">Back to Overview</a>
        </div>
      </div>`;
    }
  };
}
