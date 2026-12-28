/**
 * ONE THING IN THE ROOM NEVER STOPS (errata 384). Tyler, 2026-12-28: "Monkey Island somehow felt more alive than my
 * game." Measured on both: in each Monkey Island room looked at, one thing was moving nearly all the time -- the man on the
 * chandelier, a campfire -- while the rest hardly moved; in ours many small things moved, and paused together. In the
 * Nugget it is the fiddler, with the pianist behind him, and the fires burn. Held here:
 *  - each goes through frames without a pause but one (a string tuned, a drink), and that no longer than two seconds;
 *  - the fiddler's whole outline moves, not only his bow;
 *  - a fire is a different picture at every step, and the light it throws jumps rather than swells;
 *  - the fires wait on nothing (invariant 9).
 */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

import { castOf, fireAt } from '../engine/render/MotionLayer.ts';
import { ambientFrameAt, conversationFrameAt } from '../engine/render/Renderer.ts';
import { readPng } from '../tools/lib/png.mjs';

const read = (path) => JSON.parse(readFileSync(new URL(`../${path}`, import.meta.url), 'utf8'));
const person = (name) => read(`content/ambient/${name}.json`).sprite;

for (const name of ['fiddler', 'nugget-pianist']) {
  test(`the ${name} never stops but once a round`, () => {
    const sprite = person(name);
    const holds = [];
    let last = -1; let since = 0;
    for (let t = 0; t < 40; t += 0.02) {
      const frame = ambientFrameAt(sprite, 0, t);
      if (frame === last) continue;
      if (last >= 0) holds.push(t - since);
      last = frame; since = t;
    }
    const long = holds.filter((one) => one > 0.45);
    assert.ok(Math.max(...holds) <= 2, `held one frame ${Math.max(...holds).toFixed(2)} s`);
    assert.ok(long.length <= 4, `${long.length} pauses in 40 s`);
    assert.ok(holds.length > 120, `only ${holds.length} changes in 40 s`);
  });
}

test('the fiddler swings from his boots: his hat travels and his feet do not', () => {
  const sprite = person('fiddler');
  const png = readPng(readFileSync(new URL(`../${sprite.sheet}`, import.meta.url)));
  const middle = (index, from, to) => {
    const [x, y, w] = sprite.frames[index];
    let sum = 0; let n = 0;
    for (let row = from; row < to; row += 1) for (let col = 0; col < w; col += 1) {
      if (png.pixels[((y + row) * png.width + x + col) * 4 + 3] > 0) { sum += col - w / 2; n += 1; }
    }
    return sum / n;
  };
  const hats = [...new Set(sprite.plays)].map((one) => middle(one, 14, 28));
  const boots = [...new Set(sprite.plays)].map((one) => middle(one, 276, 288));
  assert.ok(Math.max(...hats) - Math.min(...hats) >= 24, `the hat travels ${(Math.max(...hats) - Math.min(...hats)).toFixed(1)}`);
  assert.ok(Math.max(...boots) - Math.min(...boots) <= 6, `the boots slide ${(Math.max(...boots) - Math.min(...boots)).toFixed(1)}`);
});

test('in conversation he is no faster than he was', () => {
  const sprite = person('fiddler');
  let changes = 0; let last = conversationFrameAt(sprite, 0, 0, false);
  for (let t = 0; t < 10; t += 0.02) { const f = conversationFrameAt(sprite, 0, t, false); if (f !== last) changes += 1; last = f; }
  assert.ok(changes <= 27, `${changes} strokes in ten seconds`);
});

test('the fires burn: every step a new picture, and the light they throw jumps', () => {
  const fires = read('content/rooms/nugget.json').motion.filter((one) => one.kind === 'fire');
  assert.ok(fires.length >= 6, 'the stove and five candles');
  for (const fire of fires) {
    assert.equal(fire.when, undefined);
    let same = 0; let jump = 0;
    const [x, y, w, h] = fire.rect;
    for (let step = 0; step < 100; step += 1) {
      const now = fireAt(fire, step / 10 + 0.01, 3); const next = fireAt(fire, step / 10 + 0.11, 3);
      if (JSON.stringify(now) === JSON.stringify(next)) same += 1;
      jump += Math.abs(castOf(fire, step / 10 + 0.01) - castOf(fire, step / 10 + 0.11));
      for (const one of now) assert.ok(one.x >= x && one.y >= y && one.x + one.size <= x + w && one.y + one.size <= y + h, 'inside its place');
    }
    assert.ok(same <= 5, `${fire.id}: ${same} of 100 steps change nothing`);
    assert.ok(jump / 100 > 0.12, `${fire.id}: its light moves ${(jump / 100).toFixed(3)} a step`);
  }
});
