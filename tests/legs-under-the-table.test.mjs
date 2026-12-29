/**
 * A MAN BEHIND A TABLE HAS LEGS UNDER IT (errata 401; Tyler, 2026-12-29: "The undertaker here has no legs and looks
 * small and super ghostly"). A figure cut at the waist is only for furniture closed to the floor. Behind a table open
 * underneath he is drawn whole and the table is drawn in front of him by a plane.
 */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { readPng } from '../tools/lib/png.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const read = (path) => JSON.parse(readFileSync(resolve(ROOT, path), 'utf8'));
const png = (path) => readPng(readFileSync(resolve(ROOT, path)));
const cast = read('content/manifest.json').ambient.map(read);

/** Looked at in the running game, 2026-12-29: each stands behind a counter, desk or cloth that reaches the floor. */
const CLOSED_TO_THE_FLOOR = ['winnie_registrar', 'winnie', 'lobby_clerk', 'hotel_clerk', 'fanshawe', 'sump', 'ozymandia'];

test('nobody is cut at the waist behind furniture you can see under', () => {
  const cut = cast.filter((npc) => npc.posture === 'behind-counter').map((npc) => npc.id);
  assert.deepEqual(cut.filter((id) => !CLOSED_TO_THE_FLOOR.includes(id)), [],
    'look at him in the room: if the furniture is closed to the floor add him here, if not draw him whole behind a plane');
});

test("the undertaker's legs show under his table, and the table is in front of the rest of him", () => {
  const npc = cast.find((one) => one.id === 'undertaker');
  const plane = read('content/rooms/undertaker.json').occlusionPlanes.find((one) => one.level === npc.clipPlane);
  assert.ok(plane, 'the undertaker names no plane of his room');
  const mask = png(plane.mask);
  const sheet = png(npc.sprite.sheet);
  for (const [sx, sy, w, h] of npc.sprite.frames) {
    let hidden = 0; let under = 0;
    const left = Math.round(npc.x - w / 2); const top = npc.y - h;
    for (let x = 0; x < w; x += 1) {
      let passed = false;
      for (let y = 0; y < h; y += 1) {
        const masked = mask.pixels[((top + y) * mask.width + left + x) * 4 + 3] > 0;
        const on = sheet.pixels[((sy + y) * sheet.width + sx + x) * 4 + 3] > 128;
        if (masked) { passed = true; if (on) hidden += 1; } else if (passed && on) under += 1;
      }
    }
    assert.ok(hidden > 4000, `the table covers only ${hidden} of his pixels`);
    assert.ok(under > 4000, `only ${under} pixels of him show under the table: he has no legs`);
  }
});
