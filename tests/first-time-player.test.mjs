/**
 * WHAT THE FIRST-TIME PLAYER FOUND IN ACT I (errata 403; Tyler, 2026-12-29: "Go"). Each half fails on the game as it was.
 */
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import test from 'node:test';
import { readPng } from '../tools/lib/png.mjs';

const root = new URL('..', import.meta.url);
const read = (path) => JSON.parse(readFileSync(new URL(path, root), 'utf8'));
const pairs = read('content/combinations.json').pairs;
const acted = new Map(read('content/acted-directions.json').directions.map((one) => [one.words, one]));

test('one thing is handed over once: an option that gives what another gives goes when the other is taken', () => {
  const twice = [];
  for (const file of readdirSync(new URL('content/dialogue/', root))) {
    for (const node of Object.values(read(`content/dialogue/${file}`).nodes ?? {})) {
      const giving = (node.options ?? []).filter((one) => one.gives?.length && one.puzzle && one.afterUse === 'remove');
      for (const one of giving) for (const other of giving) {
        if (one !== other && JSON.stringify([one.gives, one.puzzle]) === JSON.stringify([other.gives, other.puzzle])
          && !one.notAfter?.includes(other.id)) twice.push(`${file} ${node.id}: ${one.id} after ${other.id}`);
      }
    }
  }
  assert.deepEqual(twice, []);
});

test('he is seen to tune both pianos, at the piano, before he says so', () => {
  for (const [room, target, file] of [['hotel_lobby', 'parlor_piano', 'hotel-lobby'], ['nugget', 'piano', 'nugget']]) {
    const rules = pairs.find((one) => one.item === 'tuning_fork' && one.room === room && one.target === target).rules
      .filter((rule) => rule.set?.T_ROOM_GRANTED || rule.set?.T_NUGGET_PIANO_TUNED);
    assert.ok(rules.length > 0);
    for (const rule of rules) {
      assert.ok(rule.direction && acted.get(rule.say)?.performedBy.some((one) => one.startsWith('thad:')), `${room}, ${rule.case}: said, not done`);
    }
    const piano = read(`content/rooms/${file}.json`).hotspots.find((one) => one.id === target);
    assert.ok(piano.inFrontWith?.includes('tuning_fork'), `${room}: he stands aside from the piano to tune it`);
  }
});

test('the blanket is seen over the hole', () => {
  const rule = pairs.find((one) => one.item === 'blanket' && one.target === 'hole').rules.find((one) => one.completes === 'A5');
  const act = acted.get(rule.then.find((one) => one.direction).line);
  assert.ok(act.performedBy.includes('thad:blanket/back'));
  const raccoon = read('content/ambient/raccoon.json').sprite;
  const [, , w, h] = raccoon.frames[act.framesBy[act.performedBy.indexOf('raccoon')].find((one) => one >= 4)];
  const [, , hw, hh] = read('content/rooms/prosperity.json').hotspots.find((one) => one.id === 'hole').rect;
  assert.ok(w > hw * 0.9 && h > hh * 0.9, `a ${w}x${h} blanket over a ${hw}x${hh} hole`);
});

test('the way into the Lane is lit, and can be found', () => {
  const room = read('content/rooms/main-street.json');
  const [x, y, w, h] = room.exits.find((one) => one.to === 'the_lane').rect;
  const plate = readPng(readFileSync(new URL(room.background, root)));
  let lit = 0;
  for (let j = y; j < y + h; j += 1) for (let i = x; i < x + w; i += 1) {
    const at = (j * plate.width + i) * 4;
    if (plate.pixels[at] > 190 && plate.pixels[at] > plate.pixels[at + 2] + 60) lit += 1;
  }
  assert.ok(lit > 300, `${lit} lit pixels at the way into the Lane`);
});
