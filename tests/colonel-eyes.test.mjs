/**
 * ERRATA 407: "does the colonel not have eyes?" (Tyler, 2026-12-29). He had been shrunk twice and enlarged once, and a
 * face twelve art pixels wide lost its eyes to the averaging. Fails on the sheet before: 74 and 86.
 */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { readPng } from '../tools/lib/png.mjs';

const ROOT = new URL('../', import.meta.url);
const read = (path) => JSON.parse(readFileSync(new URL(path, ROOT), 'utf8'));
const png = (path) => readPng(readFileSync(new URL(path, ROOT)));

/** The darkest pixel each side of the middle of the face, in the eyes' band, clear of the hair at its edges. */
function eyes(sheet, [x, y, w]) {
  const image = png(sheet);
  const at = (px, py) => (y + py) * image.width * 4 + (x + px) * 4;
  const pixels = (px, py) => [0, 1, 2, 3].map((k) => image.pixels[at(px, py) + k]);
  let top = 0;
  while (![...Array(w).keys()].some((px) => pixels(px, top)[3] > 0)) top += 1;
  const skin = new Set();
  for (let py = top + 28; py < top + 48; py += 1) for (let px = 0; px < w; px += 1) {
    const [r, g, b, a] = pixels(px, py);
    if (a > 0 && r > 150 && r - b > 60 && g < r) skin.add(px);
  }
  const [low, high] = [Math.min(...skin), Math.max(...skin)];
  const middle = (low + high) / 2;
  const darkest = (from, to) => {
    let least = 255;
    for (let py = top + 28; py < top + 48; py += 1) for (let px = Math.ceil(from); px < to; px += 1) {
      const [r, g, b, a] = pixels(px, py);
      if (a > 0) least = Math.min(least, (r + g + b) / 3);
    }
    return least;
  };
  return [darkest(low + 8, middle), darkest(middle, high - 8)];
}

test('the man behind the big desk has eyes', () => {
  const record = read('content/ambient/fanshawe.json');
  for (const index of [0, 1]) {
    const [left, right] = eyes(record.sprite.sheet, record.sprite.frames[index]);
    assert.ok(left < 65 && right < 65, `frame ${index}: the darkest of his eyes' band is ${left.toFixed(0)} and ${right.toFixed(0)}`);
  }
});
