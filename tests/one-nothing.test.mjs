/**
 * ONE "NOTHING." A ROOM (errata 343; Tyler, 2026-11-15, the hotel lobby sample: "Approve it all").
 *
 * The Act I review's dialogue editor counted "Nothing." as the game's most repeated line: the lobby alone answered
 * LISTEN with it seventeen times. A silent object is given a small real sound instead, and a room keeps one "Nothing."
 * for the object that has earned it. This is a ratchet: a room goes on the list when its lines have had the pass, and
 * no room on the list may slip back. Proved against the defect: on main before errata 343 the lobby fails with 17.
 */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

// The list is data, so a room joining it does not edit the check (errata 389).
const PASSED = JSON.parse(readFileSync(new URL('./data/voice-passed-rooms.json', import.meta.url), 'utf8'));
// Doc 08 Room 27: the last marker's "Nothing." is written to be heard again and again (as tests/still-to-write.test.mjs).
const DESIGNED = new Set(['claim-row/claim_marker_the_blank_one']);
// The word has to stop there: "Nothing I can name" is a sentence, not a silence (errata 399).
const BARE = /^(?:Still nothing|Nothing at all|Nothing)(?:$|[.,](?:$| [A-Z]))/;

test('a room that has had the voice pass answers LISTEN with one "Nothing." at most', () => {
  assert.ok(Object.keys(PASSED).length >= 7, 'a room never comes off the list');
  for (const [file, ruling] of Object.entries(PASSED)) {
    const room = JSON.parse(readFileSync(new URL(`../content/rooms/${file}.json`, import.meta.url), 'utf8'));
    const seen = new Set();
    for (const target of [...room.hotspots, ...(room.exits ?? [])]) {
      if (target.stateOf || DESIGNED.has(`${file}/${target.id}`)) continue;
      for (const rule of target.responses?.LISTEN_TO ?? []) {
        for (const line of [rule.say, ...(rule.repeat ?? [])]) if (typeof line === 'string' && BARE.test(line)) seen.add(`${target.id}: ${line}`);
      }
    }
    assert.ok(seen.size <= 1, `${file} (${ruling}) has ${seen.size} bare "Nothing." lines: ${[...seen].join(' / ')}`);
  }
});

test('it counts a bare "Nothing.", and not a sentence that starts with the word', () => {
  for (const line of ['Nothing.', 'Nothing', 'Nothing. It is shut.', 'Still nothing. Not a peep.', 'Nothing at all.']) assert.match(line, BARE);
  for (const line of ['Nothing I can name. I am going in to name it.', 'Nothing from inside.', 'Nothing in it is mine.']) assert.doesNotMatch(line, BARE);
});
