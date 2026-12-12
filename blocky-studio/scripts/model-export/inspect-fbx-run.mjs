// node scripts/model-export/inspect-fbx-run.mjs <file.fbx> <out.png>
import { build } from "esbuild"; import { createRequire } from "node:module"; import fs from "node:fs";
const { chromium } = createRequire(import.meta.url)("playwright");
const [file, out, zoom = "1", look = "0", hide = ""] = process.argv.slice(2);
const b = await build({ entryPoints: [new URL("./inspect-fbx.ts", import.meta.url).pathname], bundle: true, write: false, format: "iife" });
const br = await chromium.launch({ args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"] }); const p = await br.newPage();
p.on("pageerror", (e) => console.error("page:", e.message)); p.on("console", (m) => { if (m.type() === "error" || m.type() === "warning") console.error("console:", m.text().slice(0, 200)); });
await p.setContent("<html></html>"); await p.evaluate(([z, l, h]) => { window.zoom = +z; window.lookY = +l; window.hide = h ? h.split(",") : []; window.groups = []; }, [zoom, look, hide]); await p.addScriptTag({ content: b.outputFiles[0].text });
const r = await p.evaluate(([f]) => window.inspect(f, 360), [fs.readFileSync(file).toString("base64")]);
fs.writeFileSync(out, Buffer.from(r.png.split(",")[1], "base64")); await br.close();
console.log(r.tree.join("\n")); console.log("anims:", r.anims); console.log(r.groups.join("\n"));
