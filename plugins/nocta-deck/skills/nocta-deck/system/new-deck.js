#!/usr/bin/env node
/* 새 덱 만들기 / 덱의 디자인 시스템 갱신 — Windows·macOS 공통
     node new-deck.js <덱 폴더> ["제목"]     새 덱: <덱 폴더>/index.html + <덱 폴더>/ds/ 생성
     node new-deck.js <덱 폴더> --update     기존 덱의 ds/ 만 최신 시스템으로 교체 (index.html 그대로)
   덱 폴더마다 ds/ 사본을 두므로 인터넷·플러그인 위치와 상관없이 그 폴더만 옮기면 열린다. */
const fs = require("fs");
const path = require("path");

const [target, arg] = process.argv.slice(2);
if (!target) {
  console.error('사용법: node new-deck.js <덱 폴더> ["제목" | --update]');
  process.exit(1);
}
const SYS = __dirname;
const dest = path.resolve(target);
const ds = path.join(dest, "ds");
const update = arg === "--update";
const FILES = ["tokens.css", "deck.css", "deck.js", "components", "DESIGN.md"];

if (!update && fs.existsSync(path.join(dest, "index.html"))) {
  console.error(`이미 덱이 있음: ${path.join(dest, "index.html")} (ds/ 만 갱신하려면 --update)`);
  process.exit(1);
}
fs.mkdirSync(ds, { recursive: true });
for (const f of FILES) {
  fs.cpSync(path.join(SYS, f), path.join(ds, f), { recursive: true, force: true });
}
const version = (() => {
  try { return JSON.parse(fs.readFileSync(path.join(SYS, "..", "..", "..", ".claude-plugin", "plugin.json"), "utf8")).version; }
  catch { return "unknown"; }
})();
fs.writeFileSync(path.join(ds, "VERSION"), version + "\n");

if (!update) {
  let html = fs.readFileSync(path.join(SYS, "templates", "starter.html"), "utf8");
  if (arg) html = html.replace("<title>제목</title>", `<title>${arg.replace(/[<>&]/g, "")}</title>`);
  fs.writeFileSync(path.join(dest, "index.html"), html);
  fs.mkdirSync(path.join(dest, "assets"), { recursive: true });
}
console.log(`${update ? "갱신" : "생성"} 완료 → ${dest}  (ds v${version})`);
console.log(`미리보기: node "${path.join(SYS, "serve.js")}" "${dest}" 5181  →  http://localhost:5181`);
