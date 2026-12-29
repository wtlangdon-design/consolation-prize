/**
 * THAD SAYS "IT'S" (errata 394). After thirty-odd rooms had the voice pass, a count of "It is", "I have", "does not" and
 * their like found three the list had missed: the Company lobby (one line in five), the alley (one in six), the
 * registrar (one in eight). A few are right -- a pause leans on them -- so this is a share, not a ban: in a room on
 * tests/data/voice-passed-rooms.json, fewer than one ungated look or listen in ten is written the long way.
 * Proved against the defect: on main before errata 394 the three fail with 20%, 22% and 18%.
 * The hotel lobby is not held to it: its words are Tyler's approved sample (2026-11-15, "Approve it all"), and nothing
 * approved is reworded to please a count.
 */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const read = (path) => JSON.parse(readFileSync(new URL(path, import.meta.url), 'utf8'));
export const LONG = /\b(I am|I have|I would|I will|[Ii]t is|[Tt]hat is|[Tt]here is|He is|He has|She is|She has|(?:does|do|did|is|was|has|have|would) not|cannot)\b(?! (?:used|stood|sat|tried)\b)/;

export function share(room) {
  let said = 0; let long = 0;
  for (const target of [...(room.hotspots ?? []), ...(room.exits ?? [])]) {
    if (target.stateOf) continue;
    for (const verb of ['LOOK_AT', 'LISTEN_TO']) for (const rule of target.responses?.[verb] ?? []) {
      if (rule.when) continue;
      for (const line of [rule.say, ...(rule.then ?? []), ...(rule.repeat ?? [])]) if (typeof line === 'string') { said += 1; if (LONG.test(line)) long += 1; }
    }
  }
  return said ? long / said : 0;
}

const APPROVED_AS_WRITTEN = new Set(['hotel-lobby']);
for (const file of Object.keys(read('./data/voice-passed-rooms.json')).filter((one) => !APPROVED_AS_WRITTEN.has(one))) {
  test(`${file}: Thad talks, he does not recite`, () => {
    const part = share(read(`../content/rooms/${file}.json`));
    assert.ok(part < 0.1, `${Math.round(part * 100)}% of its lines are written the long way`);
  });
}
