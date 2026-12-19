import { createRequire } from 'module'; const { chromium } = createRequire(import.meta.url)('playwright');
import http from 'http'; import fs from 'fs'; import path from 'path';
import { fileURLToPath } from 'url'; const root = path.dirname(fileURLToPath(import.meta.url));
const types = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.otf': 'font/otf' };
const server = http.createServer((req, res) => { const p = path.join(root, decodeURIComponent(req.url.split('?')[0])); fs.readFile(p, (e, d) => { if (e) { res.writeHead(404); res.end(); return; } res.writeHead(200, { 'Content-Type': types[path.extname(p)] || 'application/octet-stream' }); res.end(d); }); }).listen(0);
const port = server.address().port;
const [, , mode, a, b, outDir = 'frames', fps = '30'] = process.argv;
// GL=gpu: the graphics card (default on Windows); GL=cpu: SwiftShader software rendering (machines without a GPU)
const GL = process.env.GL || (process.platform === 'win32' ? 'gpu' : 'cpu');
const browser = await chromium.launch({ args: GL === 'gpu' ? ['--use-gl=angle', '--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] : ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: 400, height: 600 } });
page.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') console.log('PAGE', m.type(), m.text()); });
page.on('pageerror', e => console.log('PAGEERR', e.message));
await page.goto(`http://localhost:${port}/index.html?${mode === 'frames' ? 'nocap=1' : ''}&${process.env.Q || ''}`);
await page.waitForFunction('window.ready === true', null, { timeout: 60000 });
console.log('GL', GL, await page.evaluate(() => { const g = document.createElement('canvas').getContext('webgl2'); const x = g && g.getExtension('WEBGL_debug_renderer_info'); return x ? g.getParameter(x.UNMASKED_RENDERER_WEBGL) : 'unknown'; }));
fs.mkdirSync(outDir, { recursive: true });
const save = async (t, file) => { const url = await page.evaluate(t => window.renderFrame(t), t); fs.writeFileSync(file, Buffer.from(url.split(',')[1], 'base64')); };
if (mode === 'caps') { const F = Number(fps); for (let f = Number(a); f < Number(b); f++) { const url = await page.evaluate(T => window.renderCaption(T), f / F); fs.writeFileSync(path.join(outDir, `c_${String(f).padStart(5, '0')}.png`), Buffer.from(url.split(',')[1], 'base64')); } }
else if (mode === 'stills') { for (const t of a.split(',').map(Number)) { const t0 = Date.now(); await save(t, path.join(outDir, `still_${t.toFixed(2)}.jpg`)); console.log('t', t, Date.now() - t0, 'ms'); } }
else { const F = Number(fps); const f0 = Number(a), f1 = Number(b); const t0 = Date.now();
  for (let f = f0; f < f1; f++) { await save(f / F, path.join(outDir, `f_${String(f).padStart(5, '0')}.jpg`)); if ((f - f0) % 100 === 0) console.log('frame', f, ((Date.now() - t0) / (f - f0 + 1)).toFixed(0), 'ms/frame'); } }
await browser.close(); server.close();
