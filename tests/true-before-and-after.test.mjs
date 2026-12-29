/**
 * A LINE IS TRUE BEFORE AND AFTER (errata 398). The judges' chalk can be pocketed (errata 258), and Thad went on
 * describing the stub on its ledge; and the Lane's storefront door, which opens, said it was boarded up. What can be
 * taken is not described as sitting there by a line with no gate on it, and a door that opens is not called shut.
 * Proved against the defect: on main before errata 398 both fail.
 */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const room = (file) => JSON.parse(readFileSync(new URL(`../content/rooms/${file}.json`, import.meta.url), 'utf8'));
const ungated = (target, verb) => (target.responses?.[verb] ?? []).filter((one) => !one.when)
  .flatMap((one) => [one.say, ...(one.then ?? []), ...(one.repeat ?? [])]).filter((one) => typeof one === 'string');

test('the chalk he can take is not described as still lying there', () => {
  const chalk = room('nugget-back').hotspots.find((one) => one.id === 'chalk');
  assert.ok(chalk.responses.PICK_UP.some((one) => one.when?.T_CHALK_TAKEN === false), 'it can be taken');
  const lines = [...ungated(chalk, 'LOOK_AT'), ...ungated(chalk, 'LISTEN_TO')];
  assert.ok(lines.length >= 6);
  for (const line of lines) assert.doesNotMatch(line, /\bstub\b|\bon the (?:scoreboard's )?ledge\b|chalk at rest/i, line);
});

test('the door that opens is not boarded up', () => {
  const door = room('the-lane').exits.find((one) => one.id === 'to_empty_storefront');
  assert.ok(door);
  for (const line of ungated(door, 'LOOK_AT')) assert.doesNotMatch(line, /door, boarded|boarded up with the rest/i, line);
});

test('what the Nugget shows lit is not called out, and the claims are as far as the milepost says (errata 404)', () => {
  const nugget = room('nugget');
  for (const id of ['chandelier', 'stove']) {
    const thing = nugget.hotspots.find((one) => one.id === id);
    for (const line of [...ungated(thing, 'LOOK_AT'), ...ungated(thing, 'LISTEN_TO')]) assert.doesNotMatch(line, /unlit|gone out|as it cools/i, line);
  }
  const road = room('main-street').exits.find((one) => one.id === 'to_claims_road');
  for (const rule of road.responses.LOOK_AT) for (const line of [rule.say, ...(rule.repeat ?? [])]) assert.doesNotMatch(line, /two miles/i, line);
});

test('and he tells Madame Ozymandia the same distance (errata 405)', () => {
  const pairs = JSON.parse(readFileSync(new URL('../content/combinations.json', import.meta.url), 'utf8')).pairs;
  const fee = pairs.filter((pair) => pair.item === 'filing_fee' && pair.target === 'ozymandia');
  assert.ok(fee.length);
  assert.match(JSON.stringify(fee), /a mile away/);
  assert.doesNotMatch(JSON.stringify(fee), /two miles/i);
});
