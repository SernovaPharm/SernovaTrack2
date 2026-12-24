// بيلد النسخة: رقم واحد في version.json، وبيتكتب منه في sw.js و shared-build.js.
// الاستخدام: node build.mjs            (يظبط الملفات ويطابقها)
//            node build.mjs 2.38       (يغيّر الرقم لكل الملفات مرة واحدة)
// أي عدم تطابق بيوقف البيلد بكود خروج 1.
import fs from "node:fs";

const vfile = "version.json";
const ver = JSON.parse(fs.readFileSync(vfile, "utf8"));
const next = process.argv[2];
const v = next || ver.v || ver.build || ver.version;

if (!/^\d+\.\d+$/.test(String(v))) {
  console.error(`BUILD FAILED: version "${v}" is not in the form X.Y`);
  process.exit(1);
}

fs.writeFileSync(vfile, JSON.stringify({ v, build: v, version: v }, null, 2) + "\n");

// كل تطبيق (الموقع الرئيسي + /classic + /chroma) له version.json و sw.js خاصين.
// لو واحد منهم فضل على رقم قديم، التطبيق بيفضل يفضل على النسخة القديمة — عشان كده بنختم الثلاثة مع بعض.
const APPS = [".", "classic", "chroma"];
const swFiles = APPS.map((d) => (d === "." ? "sw.js" : `${d}/sw.js`)).filter((f) => fs.existsSync(f));
for (const swPath of swFiles) {
  let sw = fs.readFileSync(swPath, "utf8");
  if (!/const VERSION = "pt-sernova-v[^"]+";/.test(sw)) {
    console.error(`BUILD FAILED: ${swPath} has no VERSION line`);
    process.exit(1);
  }
  sw = sw.replace(/const VERSION = "pt-sernova-v[^"]+";/, `const VERSION = "pt-sernova-v${v}";`);
  fs.writeFileSync(swPath, sw);
}
for (const d of APPS) {
  if (d === ".") continue;
  const f = `${d}/version.json`;
  if (fs.existsSync(f)) fs.writeFileSync(f, JSON.stringify({ v, build: v, version: v }, null, 2) + "\n");
}

// 6.163: كل حزمة فيها APP_BUILD ثابت. قبل كده build.mjs مكان بيختمه، فالحارس فضل
// فاكر إن التطبيق 6.115 وversion.json 6.162 -> التحديث ما اشتغلش.
const bundleFiles = ["app-dash.js", "app-rep.js", "classic/app-dash.js", "classic/app-rep.js", "chroma/app-rep.js"].filter((f) => fs.existsSync(f));
for (const f of bundleFiles) {
  let s = fs.readFileSync(f, "utf8");
  if (!/var APP_BUILD = "[^"]*";/.test(s)) {
    console.error(`BUILD FAILED: ${f} has no APP_BUILD line`);
    process.exit(1);
  }
  fs.writeFileSync(f, s.replace(/var APP_BUILD = "[^"]*";/, `var APP_BUILD = "${v}";`));
}

const bPath = "shared-build.js";
let b = fs.readFileSync(bPath, "utf8");
b = b.replace(/export const APP_BUILD = "[^"]*";/, `export const APP_BUILD = "${v}";`);
fs.writeFileSync(bPath, b);

// تحقق نهائي: الثلاثة لازم يكونوا نفس الرقم
const checks = [];
const vj = JSON.parse(fs.readFileSync(vfile, "utf8"));
["v", "build", "version"].forEach((k) => checks.push([`version.json ${k}`, String(vj[k]), v]));
for (const swPath of swFiles) checks.push([`${swPath} VERSION`, (fs.readFileSync(swPath, "utf8").match(/const VERSION = "pt-sernova-v([^"]+)";/) || [])[1], v]);
for (const d of APPS) {
  const f = d === "." ? "version.json" : `${d}/version.json`;
  if (!fs.existsSync(f)) continue;
  const j = JSON.parse(fs.readFileSync(f, "utf8"));
  checks.push([`${f} v`, String(j.v), v]);
}
for (const d of APPS) {
  const f = d === "." ? "shared-build.js" : `${d}/shared-build.js`;
  if (!fs.existsSync(f)) continue;
  fs.writeFileSync(f, fs.readFileSync(f, "utf8").replace(/export const APP_BUILD = "[^"]*";/, `export const APP_BUILD = "${v}";`));
  checks.push([`${f} APP_BUILD`, (fs.readFileSync(f, "utf8").match(/export const APP_BUILD = "([^"]*)";/) || [])[1], v]);
}
for (const f of bundleFiles) checks.push([`${f} APP_BUILD`, (fs.readFileSync(f, "utf8").match(/var APP_BUILD = "([^"]*)";/) || [])[1], v]);

let bad = 0;
for (const [what, got, want] of checks) {
  if (got !== want) { console.error(`BUILD FAILED: ${what} = "${got}", expected "${want}"`); bad++; }
}
if (bad) process.exit(1);
// --- HTML: guard build constant, asset queries and the app-build meta ---
// 6.177: كل ملف محلي (js/css) بيتحمّل بـ ?v=BUILD — بما فيها أي رابط ناقص، وأي modulepreload
// لملف مش موجود بيتشال عشان ما يبقاش فيه 404 صامت بيبطّأ الفتح.
const htmlFiles = ["index.html", "dashboard.html", "rep.html", "classic/dashboard.html", "classic/dashboard2.html", "classic/rep.html", "chroma/rep.html", "chroma/rep2.html"].filter((f) => fs.existsSync(f));
const missingAssets = [];
let droppedLinks = 0;
const dirOf = (f) => (f.includes("/") ? f.slice(0, f.lastIndexOf("/")) : ".");
for (const f of htmlFiles) {
  let h = fs.readFileSync(f, "utf8");
  const dir = dirOf(f);
  h = h.split("\n").filter((line) => {
    if (!(line.includes('rel="modulepreload"') && line.includes("<link"))) return true;
    const m = line.match(/href="([^"]+)"/);
    if (!m) return true;
    const file = m[1].split("?")[0].replace(/^\.\//, "");
    if (fs.existsSync(`${dir}/${file}`)) return true;
    droppedLinks++;
    return false;
  }).join("\n");
  h = h.replace(/var BUILD = "[^"]*";/g, `var BUILD = "${v}";`);
  h = h.replace(/(href|src)="\.\/([^"?]+\.(?:css|js|json|webmanifest))[^"]*"/g, (m0, attr, file) => {
    if (!fs.existsSync(`${dir}/${file}`)) {
      missingAssets.push(`${f} -> ${file}`);
      return m0;
    }
    return `${attr}="./${file}?v=${v}"`;
  });
  h = h.replace(/<meta name="app-build" content="[^"]*">/g, `<meta name="app-build" content="${v}">`);
  fs.writeFileSync(f, h);
}
// 6.186: أي مسار في SHELL بتاع أي service worker لازم يكون موجود فعلًا
for (const d of APPS) {
  const swPath = d === "." ? "sw.js" : `${d}/sw.js`;
  if (!fs.existsSync(swPath)) continue;
  const sw = fs.readFileSync(swPath, "utf8");
  const m = sw.match(/const SHELL = \[([\s\S]*?)\];/);
  if (!m) continue;
  const dir = d === "." ? "." : d;
  const missing = [...m[1].matchAll(/"(\.\/[^"]+)"/g)].map((x) => x[1].slice(2)).filter((f) => !fs.existsSync(`${dir}/${f}`));
  if (missing.length) {
    console.error(`BUILD FAILED: ${swPath} SHELL lists missing files: ${missing.join(", ")}`);
    process.exit(1);
  }
}
console.log(`BUILD: html build stamps set to ${v} (${htmlFiles.length} files, dropped ${droppedLinks} dead preloads)`);
if (missingAssets.length) console.log(`BUILD: WARNING ${missingAssets.length} referenced assets are missing: ${missingAssets.slice(0, 8).join(", ")}`);

// --- JS: أي import محلي بياخد نفس رقم النسخة ---
const jsFiles = fs.readdirSync(".").filter((f) => f.endsWith(".js"));
let importsStamped = 0;
for (const f of jsFiles) {
  let j = fs.readFileSync(f, "utf8");
  const before = j;
  j = j.replace(/from "\.\/([^"?]+\.js)(?:\?v=[^"]*)?"/g, (m0, file) => {
    if (!fs.existsSync(`./${file}`)) return m0;
    importsStamped++;
    return `from "./${file}?v=${v}"`;
  });
  if (j !== before) fs.writeFileSync(f, j);
}
if (importsStamped) console.log(`BUILD: ${importsStamped} local module imports stamped with ?v=${v}`);
console.log(`BUILD OK: version.json + sw.js in ${swFiles.length} app folders and shared-build.js are all ${v}`);
