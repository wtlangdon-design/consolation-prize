/**
 * ERRATA 413: WHAT GOING THROUGH THE WHOLE STORY FOUND IN TWO PLATES, held by number (Tyler, 2026-12-29: "Go").
 * All three fail on the plates before it.
 */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { readPng } from '../tools/lib/png.mjs';

const plate = (name) => readPng(readFileSync(new URL(`../art/backgrounds/${name}.png`, import.meta.url)));
const at = (image, x, y) => { const i = (y * image.width + x) * 4; return [image.pixels[i], image.pixels[i + 1], image.pixels[i + 2]]; };
const light = ([r, g, b]) => 0.299 * r + 0.587 * g + 0.114 * b;

test("the saloon's floor is not speckled: few pixels stand far over both their neighbours", () => {
  const image = plate('room-03-nugget'); let dots = 0; let count = 0;
  for (let y = 600; y < 840; y += 1) for (let x = 420; x < 800; x += 1) {
    const here = light(at(image, x, y));
    count += 1;
    if (here > light(at(image, x - 3, y)) + 22 && here > light(at(image, x + 3, y)) + 22) dots += 1;
  }
  assert.ok(dots / count < 0.012, `${((dots / count) * 100).toFixed(2)}% of the floor`);
});

test("the night in the saloon's door is the town's blue, not the colour's own full strength", () => {
  const image = plate('room-03-nugget'); let sum = [0, 0, 0]; let count = 0;
  for (let y = 110; y < 170; y += 2) for (let x = 90; x < 215; x += 2) { sum = sum.map((v, i) => v + at(image, x, y)[i]); count += 1; }
  const [r, g, b] = sum.map((v) => v / count);
  assert.ok(b < 130 && b < 4.5 * Math.max(r, g), `${r.toFixed(0)}, ${g.toFixed(0)}, ${b.toFixed(0)}`);
});

test('the river meets its bank on no straight line', () => {
  const image = plate('room-53-river');
  // For one column to be an edge, what is left of it and right of it differ all the way down.
  let worst = 0;
  for (let x = 700; x < 900; x += 2) {
    let same = 0; let rows = 0;
    for (let y = 520; y < 860; y += 10) {
      const mean = (from) => { let sum = 0; for (let k = 0; k < 24; k += 2) for (let j = 0; j < 10; j += 2) sum += light(at(image, from + k, y + j > 863 ? 863 : y + j)); return sum / 60; };
      rows += 1; if (mean(x + 8) - mean(x - 32) > 6) same += 1;
    }
    worst = Math.max(worst, same / rows);
  }
  assert.ok(worst < 0.62, `one column is the edge over ${(worst * 100).toFixed(0)}% of its height`);
});
