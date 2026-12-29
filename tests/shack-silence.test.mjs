/**
 * THE ROOM THAT MAKES NO SOUND (doc 05, Room 21; errata 392). "In a game where LISTEN never lies, the truest room in
 * Consolation is the one that makes no sound." The voice pass takes "Nothing." out of every other room but one line
 * (tests/one-nothing.test.mjs), so this holds the shack to the opposite: its cot, coat, stove, lamp and wall answer
 * LISTEN with nothing. And the archive's timesheet, one of the three lines that matter, says its line every time and
 * no differently from anything beside it (invariant 3).
 */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const room = (name) => JSON.parse(readFileSync(new URL(`../content/rooms/${name}.json`, import.meta.url), 'utf8'));
const heard = (name, id) => room(name).hotspots.find((one) => one.id === id).responses.LISTEN_TO.flatMap((rule) => [rule.say, ...(rule.repeat ?? [])]);

test('the shack answers LISTEN with nothing', () => {
  for (const id of ['cot', 'coat_on_the_nail', 'stove', 'lamp', 'tally_marks']) {
    assert.match(heard('watchmans-shack', id)[0], /^Nothing\b/, id);
  }
  for (const id of ['cot', 'coat_on_the_nail', 'stove']) for (const line of heard('watchmans-shack', id)) assert.match(line, /^Nothing\b/, `${id}: ${line}`);
});

test('the timesheet says one thing, and is not marked', () => {
  const said = heard('archive', 'timesheet');
  assert.equal(said.length, 3);
  assert.equal(new Set(said).size, 1);
  const rule = room('archive').hotspots.find((one) => one.id === 'timesheet').responses.LISTEN_TO[0];
  assert.deepEqual(Object.keys(rule).sort(), ['repeat', 'say']);
});
