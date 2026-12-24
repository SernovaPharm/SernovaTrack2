import { mergePerms, diffPerms, countOverrides, canAct } from "./shared-perms.js";

const out = [];
const role = { screen: { "visits.export": false, "expenses.approve": false }, ranges: {}, areas: ["Hurghada"] };
const user = { screen: { "visits.export": true }, ranges: {}, areas: [] };

const merged = mergePerms(role, user);
out.push("1 role_blocks_expenses=" + (canAct(merged, "b-expenses", "approve") === false));
out.push("2 user_reopens_export=" + (canAct(merged, "visits", "export") === true));
out.push("3 role_kept_where_user_silent=" + (canAct(merged, "visits", "print") === true));
out.push("4 areas_inherited=" + (JSON.stringify(merged.areas) === JSON.stringify(["Hurghada"])));

const noRole = mergePerms(null, user);
out.push("5 no_role_means_user_only=" + (canAct(noRole, "visits", "export") === true));
const bothNull = mergePerms(null, null);
out.push("6 both_null=" + (bothNull === null));

// الفرق: الشخص فتح visits.export عن الدور -> يتسجل هو بس
const full = { screen: { "visits.export": true, "expenses.approve": false }, ranges: {}, areas: ["Hurghada"] };
const diff = diffPerms(role, full);
out.push("7 diff_keeps_only_change=" + (JSON.stringify(diff.screen) === JSON.stringify({ "visits.export": true })));
out.push("8 diff_count=" + (countOverrides(role, diff) === 1));
out.push("9 no_diff_when_same=" + (countOverrides(role, diffPerms(role, role)) === 0));

// الأدوار: مندوب مش هيشوف شاشة الأدمن
const repRole = { screen: { "reports.view": false } };
out.push("10 rep_role_blocks_reports=" + (canAct(mergePerms(repRole, null), "b-reports", "view") === false));

console.log("RESULT " + out.join(" | "));
