// Captures the six scenes of the home (one screenshot each) and builds a 3x2 sheet. Usage: node scripts/capture-scenes.mjs <outDir>
import { chromium } from '@playwright/test';
import { spawn, execFileSync } from 'node:child_process';
import { mkdirSync } from 'node:fs';
const out = process.argv[2]; mkdirSync(out, { recursive: true });
const srv = spawn('python3', ['-m', 'http.server', '4463', '--bind', '127.0.0.1', '-d', 'dist'], { stdio: 'ignore' });
await new Promise((r) => setTimeout(r, 800));
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome-stable', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const p = await b.newPage({ viewport: { width: 960, height: 540 } });
await p.addInitScript(() => { navigator.getGamepads = () => []; window.__skipLoading = true; });
await p.goto('http://127.0.0.1:4463/'); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(500);
for (let i = 0; i < 6; i++) { if (i) await p.keyboard.press('ArrowDown'); await p.waitForTimeout(700); await p.screenshot({ path: `${out}/s${i}.png` }); }
await b.close(); srv.kill();
execFileSync('python3', ['-I', '-c', `from PIL import Image\nims=[Image.open('${out}/s%d.png'%i).resize((640,360)) for i in range(6)]\ns=Image.new('RGB',(1280,1080))\n[s.paste(im,((i%2)*640,(i//2)*360)) for i,im in enumerate(ims)]\ns.save('${out}/sheet.png')`]);
