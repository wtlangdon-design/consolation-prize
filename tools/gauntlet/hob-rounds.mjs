/**
 * HOB ON HIS ROUNDS, PLAYED (errata 383). Room 20 from its fixture: a frame every half second through a whole round,
 * then he is spoken to at the far end of the next, and must be back at his place before the conversation opens.
 *
 *   node tools/gauntlet/hob-rounds.mjs <out-dir>
 *
 * It asserts nothing: tests/rounds.test.ts holds the rules; this is the look.
 */
import { mkdirSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';

import { browser } from '../lib/chromium.mjs';
import { readPng } from '../lib/png.mjs';
import { serve } from './proof.mjs';
import { runRoute } from './route.mjs';

const OUT = resolve(process.argv[2] ?? 'renders/proofs/hob-rounds/raw-captures-ignored');
mkdirSync(OUT, { recursive: true });
const server = await serve();
const chrome = await browser();
try {
  const page = await chrome.newPage({ viewport: { width: 1920, height: 1080 } });
  page.on('pageerror', (e) => console.log('page error', e.message));
  await page.goto(`${server.url}/?fixture=r20-a`);
  await page.waitForTimeout(9000);
  const start = Date.now();
  for (let n = 0; n < 24; n += 1) {
    await page.screenshot({ path: `${OUT}/round-${String(n).padStart(3, '0')}.png` });
    await page.waitForTimeout(Math.max(0, start + (n + 1) * 500 - Date.now()));
  }
  // SPOKEN TO ON HIS WAY: clicked where he is drawn, past the barrels, on his next round.
  const clip = { x: 1560, y: 560, width: 200, height: 240 };
  const lum = async () => {
    const file = `${OUT}/watch.png`;
    await page.screenshot({ path: file, clip });
    const png = readPng(readFileSync(file));
    let sum = 0;
    for (let y = 0; y < clip.height; y += 4) for (let x = 0; x < clip.width; x += 4) sum += png.pixels[(y * png.width + x) * 4];
    return sum / ((clip.width / 4) * (clip.height / 4));
  };
  await page.waitForTimeout(6000);
  const empty = await lum();
  const until = Date.now() + 60_000;
  while (Math.abs(await lum() - empty) < 6 && Date.now() < until) await page.waitForTimeout(80);
  await runRoute(page, { actions: [{ do: 'verb', verb: 'TALK_TO' }] });
  await page.mouse.click(1660, 700);
  for (let n = 0; n < 14; n += 1) {
    await page.screenshot({ path: `${OUT}/talk-${String(n).padStart(3, '0')}.png` });
    const f = await page.evaluate(() => window.__gauntlet?.probe?.() ?? null);
    console.log(n, 'says', JSON.stringify(f?.says), 'options', f?.options);
    await page.waitForTimeout(700);
  }
} finally {
  await chrome.close();
  server.stop();
}
