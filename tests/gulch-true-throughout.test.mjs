/**
 * THE GULCH, TRUE THROUGHOUT (errata 400). Thad told the road he was "not going back for good without Vessel", and
 * went on telling it once he had found him: a line with no gate has to be true on both sides of the finding. And doc
 * 108's rule for the mine is held here too: where there is a choice of ways, no LISTEN prefers one of them.
 * Proved against the defect: on main before errata 400 the first fails.
 */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const room = (file) => JSON.parse(readFileSync(new URL(`../content/rooms/${file}.json`, import.meta.url), 'utf8'));
const lines = (target, verb) => (target.responses?.[verb] ?? []).filter((one) => !one.when)
  .flatMap((one) => [one.say, ...(one.then ?? []), ...(one.repeat ?? [])]).filter((one) => typeof one === 'string');

test('nothing said to the road stops being true when Vessel is found', () => {
  const road = room('washout').hotspots.find((one) => one.id === 'road_back');
  assert.ok(lines(road, 'LOOK_AT').length >= 3);
  for (const verb of ['LOOK_AT', 'LISTEN_TO']) {
    for (const line of lines(road, verb)) assert.doesNotMatch(line, /\bVessel\b/, line);
  }
});

test('no way through the mine is recommended by ear', () => {
  const choices = {
    'mine-adit': ['left_opening', 'middle_opening', 'right_opening'],
    'mine-climb': ['passage_up', 'passage_on'],
    'mine-two-rocks': ['way_past_big_rock', 'way_past_other_rock'],
    'mine-line': ['left_passage', 'right_passage'],
  };
  for (const [file, ways] of Object.entries(choices)) {
    const one = room(file);
    for (const id of ways) {
      const way = [...one.exits, ...one.hotspots].find((each) => each.id === id);
      assert.ok(way, `${file}/${id}`);
      const heard = lines(way, 'LISTEN_TO');
      assert.ok(heard.length >= 3, `${file}/${id}`);
      for (const line of heard) assert.doesNotMatch(line, /\b(this way|warmer|louder|stronger|fresher|birds|daylight|right way|wrong way)\b/i, line);
    }
  }
});
