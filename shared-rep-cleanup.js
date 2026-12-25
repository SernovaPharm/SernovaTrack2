// v2.79: مساعدات حذف حساب مندوب. مفيش أي شريط تحذير ولا زرار «نظّف» في الواجهة:
// الحسابات اللي ملهاش سجل موظف بتتشال أوتوماتيك (autoSweep في dash-data.js) أول ما المدير يفتح البرنامج.
import { removeRepAccount } from "./dash-data.js?v=6.227";
import { confirmBox } from "./dash-ui.js?v=6.227";
import { esc } from "./shared-utils.js?v=6.227";

// حذف حساب: الأول من غير أي بيانات. لو عليه سجلات، بنقول الأرقام ونستنى موافقة صريحة.
export async function removeRepWithPrompt(rep, password = "") {
  try { const res = await removeRepAccount(rep, { password }); return { status: "removed", auth: res.auth }; }
  catch (e) {
    if (!e.links) throw e;
    const l = e.links, parts = [];
    if (l.visits) parts.push(`${l.visits} visit${l.visits === 1 ? "" : "s"}`);
    if (l.plans) parts.push(`${l.plans} plan${l.plans === 1 ? "" : "s"}`);
    if (l.doctors) parts.push(`${l.doctors} doctor${l.doctors === 1 ? "" : "s"}`);
    if (l.notifs) parts.push(`${l.notifs} notification${l.notifs === 1 ? "" : "s"}`);
    const ok = await confirmBox(`<b>${esc(rep.name || rep.code || "This account")}</b> still has ${esc(parts.join(", "))}.<br><span class="small">Removing the account deletes those visits, plans and notifications. Doctors stay in the Doctors screen without a rep.</span>`, "Remove everything", true);
    if (!ok) return { status: "skipped" };
    const res = await removeRepAccount(rep, { withData: true, password });
    return { status: "removed", auth: res.auth };
  }
}
