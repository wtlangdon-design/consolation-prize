/**
 * ERRATA 407: THE WOOD-AND-BRASS PANEL, THE SHADOW ON THE FLOOR, THE LAMP'S SIDE OF A MAN (Tyler, 2026-12-29: "Go".)
 * Each part fails on main before errata 407: there was no skin and no grounding.
 */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

// @ts-expect-error -- a plain .mjs module with no declarations; it reads 8-bit RGBA PNGs.
import { readPng } from '../tools/lib/png.mjs';
import { PANEL_GLYPH_SCALE, sentenceScale } from '../engine/render/BitmapFont.ts';
import { GRAIN, keyLight, shadowShape, sideShape } from '../engine/render/Grounding.ts';

const ROOT = resolve(fileURLToPath(new URL('.', import.meta.url)), '..');
const read = (path: string) => JSON.parse(readFileSync(resolve(ROOT, path), 'utf8'));
const png = (path: string) => readPng(readFileSync(resolve(ROOT, path))) as { width: number; height: number; pixels: Uint8Array };
const panel = read('content/ui/panel.json');

test("the panel's picture was drawn from the geometry the clicks use", () => {
  const { verbs, inventory, fullscreenButton, skin } = panel;
  assert.deepEqual(skin.drawnFrom, {
    cols: verbs.cols, rows: verbs.rows, verb: [verbs.width, verbs.height],
    tray: [inventory.x, inventory.y, inventory.cols, inventory.rows, ...inventory.cell],
    up: inventory.arrows.up, down: inventory.arrows.down, fullscreen: fullscreenButton.rect,
  }, 'run tools/art/panel-skin.py');
  const sheet = png(skin.sheet);
  for (const piece of ['base', 'plain', 'verb', 'well', 'shrink']) {
    const [x, y, w, h] = skin[piece];
    assert.ok(x + w <= sheet.width && y + h <= sheet.height, `${piece} lies inside the picture`);
  }
});

test('nothing on the bar overlaps, and all of it is on the screen', () => {
  const { verbs, inventory, fullscreenButton } = panel;
  const boxes: [string, number[]][] = [];
  for (const [c, x] of verbs.cols.entries()) for (const [r, y] of verbs.rows.entries()) boxes.push([`verb ${c},${r}`, [x, y, verbs.width, verbs.height]]);
  boxes.push(['tray', [inventory.x, inventory.y, inventory.cols * inventory.cell[0], inventory.rows * inventory.cell[1]]]);
  boxes.push(['up', inventory.arrows.up], ['down', inventory.arrows.down], ['fullscreen', fullscreenButton.rect]);
  boxes.push(['sentence', [panel.sentence.x, panel.sentence.y, inventory.x - 12 - panel.sentence.x, 7 * PANEL_GLYPH_SCALE]]);
  for (const [i, [name, a]] of boxes.entries()) {
    const [x, y, w, h] = a as [number, number, number, number];
    assert.ok(x >= 0 && y >= 864 && x + w <= 1920 && y + h <= 1080, `${name} is off the bar`);
    for (const [other, b] of boxes.slice(i + 1)) {
      const [bx, by, bw, bh] = b as [number, number, number, number];
      assert.ok(x + w <= bx || bx + bw <= x || y + h <= by || by + bh <= y, `${name} and ${other} overlap`);
    }
  }
});

test('the sentence has air round it, and the verbs and the tray stand on one line (errata 408)', () => {
  const { sentence, verbs, inventory, skin } = panel;
  const RAIL = 880;
  const top = verbs.rows[0] - 4;
  const foot = sentence.y + 7 * PANEL_GLYPH_SCALE;
  assert.ok(sentence.y - RAIL >= 12, `${sentence.y - RAIL} under the rail`);
  assert.ok(top - foot >= 12, `${top - foot} over the verbs`);
  assert.equal(verbs.rows.at(-1) + verbs.height + 4, inventory.y + inventory.rows * inventory.cell[1]);
  // One open tray and one panel of verbs: no edge is drawn between two things carried, or between two verbs.
  const sheet = png(skin.sheet);
  const light = (x: number, y: number) => [0, 1, 2].reduce((n, k) => n + (sheet.pixels[((y - 864) * sheet.width + x) * 4 + k] as number), 0) / 3;
  for (let i = 1; i < inventory.cols; i += 1) for (let dx = -8; dx <= 8; dx += 4) {
    assert.ok(light(inventory.x + i * inventory.cell[0] + dx, inventory.y + 44) < 30, 'a line between two things carried');
  }
  for (const x of verbs.cols.slice(1)) for (let dx = -16; dx <= 8; dx += 4) {
    assert.ok(light(x + dx, verbs.rows[1] + 18) < 40, 'a line between two verbs');
  }
});

test('a sentence too long for the bar steps down a whole size and never runs under the tray', () => {
  assert.equal(sentenceScale(1080, 1080), 4);
  assert.equal(sentenceScale(1084, 1080), 3);
  assert.equal(sentenceScale(1524, 1080), 2);
  for (const wide of [400, 1080, 1200, 1440, 1524, 1848]) assert.ok((wide / 4) * sentenceScale(wide, 1080) <= 1080);
});

const lamp = (x: number) => [{ id: 'lamp', at: [x, 300] as [number, number], radius: 200 }] as unknown as Parameters<typeof keyLight>[0];
const room = { shadow: 0.8, side: 1, reach: 1200 };

test('his shadow lies away from the lamp, and his bright side is toward it', () => {
  for (const side of [-1, 1]) {
    const key = keyLight(lamp(800 + side * 400), room, 800, 700, 400);
    assert.equal(Math.sign(key.side), side);
    const shadow = shadowShape(400, 60, key, room.shadow);
    const mean = (blocks: { x: number; alpha: number }[], cols: number) => blocks.reduce((n, b) => n + (b.x + 0.5 - cols / 2) * b.alpha, 0)
      / blocks.reduce((n, b) => n + b.alpha, 0);
    assert.equal(Math.sign(mean(shadow.blocks, shadow.cols)), -side, 'the shadow is on the far side of him');
    const body = sideShape(400, 60, key, room.side);
    assert.equal(Math.sign(mean(body.lit, body.cols)), side, 'the lit side is the lamp side');
    assert.equal(Math.sign(mean(body.blocks, body.cols)), -side, 'the dark side is the other');
    assert.ok(Math.max(...body.lit.map((b) => b.alpha)) <= 0.55, 'and a hand beside the flame does not burn out');
    assert.ok(Math.max(...body.blocks.map((b) => b.alpha)) <= 0.4, 'nor does a face turned from it go gray');
  }
});

test('a shadow is hard squares in a few flat steps, never a blur', () => {
  const shadow = shadowShape(400, 60, keyLight(lamp(1200), room, 800, 700, 400), 1);
  assert.equal(GRAIN, 4);
  assert.ok(shadow.blocks.every((b) => Number.isInteger(b.x) && Number.isInteger(b.y)));
  assert.ok(new Set(shadow.blocks.map((b) => b.alpha.toFixed(3))).size <= 6);
});

test('a light the plate paints lights him as a lamp does', () => {
  const window = { shadow: 0.7, side: 0.9, from: [{ id: 'w', at: [200, 300] as [number, number], reach: 1500 }] };
  const key = keyLight([], window, 900, 700, 400);
  assert.equal(key.side, -1);
  assert.ok(key.strength > 0.4);
});
