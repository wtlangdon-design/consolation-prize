/**
 * WHAT THE NOVEMBER REVIEW FOUND AND NOBODY FIXED (errata 382). The December check of the Acts II to IV review against
 * the live game replayed each finding; these are the ones a gate or a cut could mend, held so they stay mended.
 *
 * 1. A question that can be walked past is still there next time, and nobody mentions what he was never told: a man
 *    who took his assay and left could never hear of the nineteen names, and quoted them in Act III.
 * 2. A name is not spoken of before it is given: the raccoon's, to the editor.
 * 3. A thing described by a man who is not in the room is described as he left it.
 * 4. A letter delivered is not in his coat.
 * 5. Two places that count the same thing count it alike.
 * 6. No key screen on the map seller's outline.
 *
 * Proved against the defects: every test below fails on main before errata 382.
 */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

import { readPng } from '../tools/lib/png.mjs';

const json = (path) => JSON.parse(readFileSync(new URL(`../${path}`, import.meta.url), 'utf8'));
const node = (name, id) => json(`content/dialogue/${name}.json`).nodes[id].options;
const hotspot = (name, id) => json(`content/rooms/${name}.json`).hotspots.find((one) => one.id === id);
const said = (rule) => [rule.say, ...(rule.repeat ?? [])].join(' ');

test('the nineteen names can always be asked for, and are quoted only by a man who has heard them', () => {
  const later = node('winnie', 'WIN_B4');
  const gold = later.find((one) => one.set?.T_NO_MOTT_GOLD);
  const names = later.find((one) => one.set?.T_SECOND_LEDGER);
  assert.equal(gold?.when?.T_NO_MOTT_GOLD, false);
  assert.equal(names?.goto, 'WIN_B3');
  assert.deepEqual(names?.when, { T_NO_MOTT_GOLD: true, T_SECOND_LEDGER: false });
  const first = node('winnie', 'WIN_B2');
  for (const row of [gold, names]) {
    const same = first.find((one) => one.text === row.text);
    assert.equal(row.say, same.say ?? same.exchange.find((one) => !one.direction).line, 'her words are the ones already written');
  }
  assert.equal(node('winnie', 'WIN_C1').find((one) => one.text.startsWith('Nineteen names')).when?.T_SECOND_LEDGER, true);
});

test('the raccoon has a name before Thad says so to the editor', () => {
  assert.equal(node('frame', 'FRA_B1').find((one) => one.text.includes('raccoon')).when?.T_RACCOON_NAMED, true);
});

test('the log does not lie within his reach while he is out', () => {
  for (const verb of ['LOOK_AT', 'LISTEN_TO']) {
    const first = hotspot('fanshawe-office', 'submission_log').responses[verb][0];
    assert.deepEqual(first.when, { T_FUNERAL_DAY: true });
    assert.doesNotMatch(said(first), /\b(he|his|him)\b/i);
  }
});

test('a letter nailed to a board is not in his coat', () => {
  const [first] = hotspot('boot-hill', 'pike_s_marker').responses.LOOK_AT;
  assert.deepEqual(first.when, { T_LETTER_DELIVERED: true });
  assert.doesNotMatch(said(first), /in my coat/);
});

test('the statute names as many persons at the door as at the window', () => {
  const door = hotspot('claims-registrar', 'sealed_archive_door').responses.LOOK_AT.map(said).join(' ');
  assert.match(door, /three persons who may pass/);
  assert.doesNotMatch(door, /four persons/);
});

test('no pink key screen on the map seller', () => {
  const { sheet } = json('content/ambient/map-seller.json').sprite;
  const png = readPng(readFileSync(new URL(`../${sheet}`, import.meta.url)));
  let pink = 0;
  for (let at = 0; at < png.pixels.length; at += 4) {
    const [r, g, b, a] = png.pixels.subarray(at, at + 4);
    if (a > 0 && r > 200 && g > 90 && b >= g && r - b > 80) pink += 1;
  }
  assert.ok(pink < 20, `${pink} bright pink pixels (434 before errata 382)`);
});
