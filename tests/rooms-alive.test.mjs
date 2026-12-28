/**
 * THE REST OF THE TOWN (errata 387; Tyler, 2026-12-28, on the Nugget's fiddler and its fires: "do the rest"). Before,
 * a visitor to most rooms saw something move in fewer than one moment in twenty. Held here:
 *  - whoever goes on working goes on working: no pose held longer than six seconds, none flicked past, and in
 *    conversation he breathes at rest pace instead of working at the player;
 *  - every room with a lamp or a stove burning in it has a flame that burns, and a flame in a hung lantern swings with it;
 *  - a moth keeps to its lamp;
 *  - the rooms that are quiet on purpose stay quiet (invariants 2 and 8, and doc 55 §8).
 */
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import test from 'node:test';

import { mothsAt } from '../engine/render/MotionLayer.ts';
import { ambientFrameAt, conversationFrameAt } from '../engine/render/Renderer.ts';

const read = (path) => JSON.parse(readFileSync(new URL(`../${path}`, import.meta.url), 'utf8'));
const list = (dir) => readdirSync(new URL(`../${dir}/`, import.meta.url)).filter((one) => one.endsWith('.json'));

const workers = [];
const seek = (name, node) => {
  if (!node || typeof node !== 'object') return;
  if (Array.isArray(node.plays) && Array.isArray(node.frames)) workers.push([name, node]);
  for (const one of Object.values(node)) seek(name, one);
};
for (const file of list('content/ambient')) seek(file.replace('.json', ''), read(`content/ambient/${file}`));

test('there are people working all over town', () => assert.ok(workers.length >= 25, `${workers.length}`));

for (const [name, sprite] of workers) {
  test(`${name} goes on with it, at a pace a person works at`, () => {
    for (const one of sprite.plays) assert.ok(sprite.frames[one], `no frame ${one}`);
    const holds = []; let last = -1; let since = 0;
    for (let t = 0; t < 90; t += 0.02) {
      const now = ambientFrameAt(sprite, 0, t);
      if (now === last) continue;
      if (last >= 0) holds.push(t - since);
      last = now; since = t;
    }
    assert.ok(holds.length > 0, 'never changes');
    const inner = holds.slice(1);
    assert.ok(Math.max(...inner) <= 6, `holds one pose ${Math.max(...inner).toFixed(1)} s`);
    assert.ok(Math.min(...inner) >= 0.1, `flicks past one in ${Math.min(...inner).toFixed(2)} s`);
    if (sprite.restRate !== undefined) return;
    let changes = 0; let was = conversationFrameAt(sprite, 0, 0, false);
    for (let t = 0; t < 20; t += 0.02) { const now = conversationFrameAt(sprite, 0, t, false); if (now !== was) changes += 1; was = now; }
    assert.ok(changes <= 13, `${changes} changes in twenty seconds of talk`);
  });
}

const rooms = Object.fromEntries(list('content/rooms').map((file) => [file.replace('.json', '').replaceAll('-', '_'), read(`content/rooms/${file}`)]));
const motions = (id) => rooms[id].motion ?? [];

const LIT = ['nugget_back', 'assay_office', 'assay_records', 'claims_registrar', 'archive', 'company_lobby', 'fanshawe_office',
  'mercantile', 'clarion', 'hotel_lobby', 'thads_room', 'back_alley', 'lower_street', 'the_lane', 'watchmans_shack', 'laundry',
  'pratts_claim', 'undertaker', 'livery', 'ozymandias_tent', 'church', 'under_prosperity', 'company_vault', 'barbers',
  'photographers_studio', 'boarding_house_parlour', 'bakehouse', 'gulch_tents', 'main_street'];
for (const id of LIT) {
  test(`${id}: its flames burn`, () => {
    const fires = motions(id).filter((one) => one.kind === 'fire');
    assert.ok(fires.length > 0, 'nothing burns');
    for (const fire of fires) {
      assert.equal(fire.when, undefined, 'a fire waits on nothing (invariant 9)');
      const [x, y, w, h] = fire.rect; const cx = x + w / 2; const cy = y + h / 2;
      const hung = motions(id).find((one) => one.kind === 'sway' && one.rect
        && cx > one.rect[0] && cx < one.rect[0] + one.rect[2] && cy > one.rect[1] && cy < one.rect[1] + one.rect[3]);
      if (hung) assert.equal(fire.on, hung.id, `${fire.id} hangs in ${hung.id} and does not swing with it`);
      if (fire.on) assert.ok(motions(id).some((one) => one.kind === 'sway' && one.id === fire.on), `${fire.id} hangs in nothing`);
    }
  });
}

test('a moth keeps to its lamp', () => {
  let seen = 0;
  for (const id of Object.keys(rooms)) for (const moth of motions(id).filter((one) => one.kind === 'moth')) {
    seen += 1;
    const [x, y, w, h] = moth.rect;
    for (let t = 0; t < 60; t += 0.1) for (const wing of mothsAt(moth, t, moth.block ?? 3)) {
      assert.ok(wing.x >= x - 3 && wing.y >= y - 3 && wing.x + wing.w <= x + w + 3 && wing.y + wing.h <= y + h + 3, `${id}: out at ${wing.x},${wing.y}`);
    }
  }
  assert.ok(seen >= 5);
});

test('the quiet rooms are quiet: no fire, moth or wind was added to them', () => {
  for (const id of ['coffin', 'listening_chamber', 'empty_storefront', 'funeral', 'boot_hill']) {
    assert.ok(rooms[id], id);
    assert.deepEqual(motions(id).filter((one) => /Errata 387/.test(one.note ?? '')).map((one) => one.id), [], id);
  }
});
