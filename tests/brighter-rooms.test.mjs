/**
 * ERRATA 410: THE THREE MURKIEST ROOMS, LIT (Tyler, 2026-12-29: "Go"). A plate has to be bright enough to look round in
 * and no lamp in it may burn to white. Fails on main before it: the archive measures 24, the other two 27.
 */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { readPng } from '../tools/lib/png.mjs';

for (const name of ['room-08-archive', 'room-40-empty-storefront', 'room-41-schoolhouse']) {
  test(`${name} can be seen, and its light is not burnt out`, () => {
    const { pixels } = readPng(readFileSync(new URL(`../art/backgrounds/${name}.png`, import.meta.url)));
    let sum = 0; let white = 0; let count = 0;
    for (let at = 0; at < pixels.length; at += 4 * 7) {
      const value = (pixels[at] + pixels[at + 1] + pixels[at + 2]) / 3;
      sum += value; count += 1; if (value > 235) white += 1;
    }
    assert.ok(sum / count >= 34, `mean ${(sum / count).toFixed(1)}`);
    assert.ok(white / count < 0.002, `${((white / count) * 100).toFixed(2)}% of it is white`);
  });
}
