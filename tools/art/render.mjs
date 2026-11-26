// Renders the generated SVG into 4x4 chunks of 2048px (8192px total) with headless Chrome.
// Usage: node tools/art/render.mjs <map.svg> <outDir>   (needs puppeteer-core + Chrome)
import { readFileSync, mkdirSync } from 'node:fs';
import puppeteer from 'puppeteer-core';
const [, , SVG, OUT] = process.argv; mkdirSync(OUT, { recursive: true });
const src = readFileSync(SVG, 'utf8');
const N = 4, PX = 2048, U = 1000 / N;
const b = await puppeteer.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox'] });
const p = await b.newPage(); await p.setViewport({ width: PX, height: PX });
for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
  const s = src.replace('viewBox="0 0 1000 1000" width="1000" height="1000"', `viewBox="${i * U} ${j * U} ${U} ${U}" width="${PX}" height="${PX}"`);
  await p.setContent(`<html><body style="margin:0;background:#0b2c46">${s}</body></html>`, { waitUntil: 'load', timeout: 0 });
  await p.screenshot({ path: `${OUT}/c_${i}_${j}.png`, clip: { x: 0, y: 0, width: PX, height: PX } });
  console.log('chunk', i, j);
}
await b.close();
