// node scripts/model-export/run.mjs <cast.json> <character> <outDir> [expression]
// Bundles entry.ts, builds the character in headless Chromium and writes <name>_full/head/cap/katanas.glb.
import { build } from "esbuild";
import { createRequire } from "node:module";
const { chromium } = createRequire(import.meta.url)("playwright");
import fs from "node:fs";
import path from "node:path";
const [castPath, who, outDir, expr = "dotSmile"] = process.argv.slice(2);
const def = JSON.parse(fs.readFileSync(castPath, "utf8"))[who];
if (!def) throw new Error(`no character ${who} in ${castPath}`);
const bundle = await build({ entryPoints: [new URL("./entry.ts", import.meta.url).pathname], bundle: true, write: false, format: "iife", platform: "browser", loader: { ".json": "json" } });
const browser = await chromium.launch();
const page = await browser.newPage();
page.on("pageerror", (e) => console.error("page error:", e.message));
await page.setContent("<html><body></body></html>");
await page.addScriptTag({ content: bundle.outputFiles[0].text });
const parts = await page.evaluate(([d, e]) => window.exportParts(d, e), [def, expr]);
await browser.close();
fs.mkdirSync(outDir, { recursive: true });
for (const [k, b64] of Object.entries(parts)) {
  const f = path.join(outDir, `${who}_${k}.glb`);
  fs.writeFileSync(f, Buffer.from(b64, "base64"));
  console.log(f, fs.statSync(f).size, "bytes");
}
