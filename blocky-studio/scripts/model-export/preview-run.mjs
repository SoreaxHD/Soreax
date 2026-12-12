import { build } from "esbuild"; import { createRequire } from "node:module"; import fs from "node:fs";
const { chromium } = createRequire(import.meta.url)("playwright");
const [out, ...files] = process.argv.slice(2);
const b = await build({ entryPoints: [new URL("./preview.ts", import.meta.url).pathname], bundle: true, write: false, format: "iife" });
const br = await chromium.launch({ args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"] }); const p = await br.newPage();
p.on("pageerror", (e) => console.error(e.message)); await p.setContent("<html></html>"); await p.addScriptTag({ content: b.outputFiles[0].text });
const url = await p.evaluate(([f]) => window.preview(f, 300), [files.map((f) => fs.readFileSync(f).toString("base64"))]);
fs.writeFileSync(out, Buffer.from(url.split(",")[1], "base64")); await br.close(); console.log("ok");
