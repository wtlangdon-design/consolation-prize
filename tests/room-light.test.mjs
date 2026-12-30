/**
 * ERRATA 409: SHADOWS AND LAMPLIGHT IN EVERY ROOM (Tyler, 2026-12-29: "In every room as they are"). Fails on main before
 * it, where three rooms had them; and the empty frame, on the livery as first lit, where a mule not yet out of her stall
 * threw a shadow on the straw.
 */
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { readPng } from '../tools/lib/png.mjs';

const ROOT = resolve(fileURLToPath(new URL('.', import.meta.url)), '..');
const read = (path) => JSON.parse(readFileSync(resolve(ROOT, path), 'utf8'));
const png = (path) => readPng(readFileSync(resolve(ROOT, path)));
const files = new Map(readdirSync(resolve(ROOT, 'content/rooms')).map((f) => [read(`content/rooms/${f}`).id, f.replace('.json', '')]));
const roomFile = (id) => files.get(id);


const BARE = new Set(['coffin', 'town-map', 'interior-identities', 'harness-a', 'harness-b', 'stub-nugget-back', 'main-street-candidate', 'nugget-candidate']);

test('every room the player walks in puts his shadow on its floor (errata 409)', () => {
  const missing = readdirSync(resolve(ROOT, 'content/rooms')).map((f) => f.replace('.json', ''))
    .filter((name) => !BARE.has(name) && !(read(`content/rooms/${name}.json`).grounding?.shadow > 0));
  assert.deepEqual(missing, []);
});

test('nobody casts a shadow from an empty frame, or a floor away from his feet', () => {
  for (const file of readdirSync(resolve(ROOT, 'content/ambient'))) {
    const npc = read(`content/ambient/${file}`);
    if (!['standing', 'animal', 'child'].includes(npc.posture) || !npc.sprite?.frames) continue;
    const skip = new Set(read(`content/rooms/${roomFile(npc.room)}.json`).grounding?.noShadow ?? []);
    if (skip.has(npc.id)) continue;
    const image = png(npc.sprite.sheet);
    const empty = [];
    for (const [index, [x, y, w, h]] of npc.sprite.frames.entries()) {
      let drawn = false;
      for (let py = y; py < y + h && !drawn; py += 1) for (let px = x; px < x + w && !drawn; px += 1) drawn = image.pixels[(py * image.width + px) * 4 + 3] > 0;
      if (!drawn) empty.push(index);
    }
    assert.deepEqual(npc.sprite.emptyFrames ?? [], empty, `${npc.id}: frames with nothing on them`);
    // A stall door's top or a table's edge is not a floor: whoever is anchored there says where his feet are.
    if (npc.feetY !== undefined) assert.equal(npc.feetY, npc.y, `${npc.id} is anchored off his feet: name him in the room's noShadow`);
  }
});
