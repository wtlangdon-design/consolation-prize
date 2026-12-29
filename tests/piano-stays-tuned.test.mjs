/**
 * A PIANO HE HAS TUNED IS IN TUNE (errata 395). Tuning the parlor piano earns Thad his room, and for a month of play
 * afterwards LISTEN still said "Still wrong. The A is the worst." What is heard at the thing a puzzle put right must
 * know it was put right. Proved against the defect: on main before errata 395 this fails.
 */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const room = JSON.parse(readFileSync(new URL('../content/rooms/hotel-lobby.json', import.meta.url), 'utf8'));
const piano = room.hotspots.find((one) => one.id === 'parlor_piano');

test('once he has tuned it and has his room, the piano is not called wrong', () => {
  for (const verb of ['LOOK_AT', 'LISTEN_TO']) {
    const rule = piano.responses[verb].find((one) => !one.when || Object.entries(one.when).every(([flag, want]) => flag === 'T_ROOM_GRANTED' && want === true));
    assert.deepEqual(rule.when, { T_ROOM_GRANTED: true }, `${verb} has an answer for after`);
    const said = [rule.say, ...(rule.then ?? []), ...(rule.repeat ?? [])];
    assert.equal(new Set(said).size >= 3, true, 'three of them');
    for (const line of said) assert.doesNotMatch(line, /\b(wrong|worst|flat|sharp|out of tune)\b/i);
  }
});

test('before that it is, and he says so', () => {
  const rule = piano.responses.LISTEN_TO.find((one) => !one.when);
  assert.match([rule.say, ...(rule.then ?? []), ...(rule.repeat ?? [])].join(' '), /wrong/);
});
