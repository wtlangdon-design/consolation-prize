/**
 * THAD SAYS "IT'S" (errata 394). After thirty-odd rooms had the voice pass, a count of "It is", "I have", "does not" and
 * their like found three the list had missed: the Company lobby (one line in five), the alley (one in six), the
 * registrar (one in eight). A few are right -- a pause leans on them -- so this is a share, not a ban: in a room on
 * tests/data/voice-passed-rooms.json, fewer than one ungated look or listen in ten is written the long way.
 * Proved against the defect: on main before errata 394 the three fail with 20%, 22% and 18%.
 * The hotel lobby, the November sample, was redrafted to match (errata 395) and is held to it too.
 */
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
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

for (const file of Object.keys(read('./data/voice-passed-rooms.json'))) {
  test(`${file}: Thad talks, he does not recite`, () => {
    const part = share(read(`../content/rooms/${file}.json`));
    assert.ok(part < 0.1, `${Math.round(part * 100)}% of its lines are written the long way`);
  });
}

test('what he carries, and what he says when a thing does not work, are written as he talks (errata 405)', () => {
  const lines = [];
  for (const file of readdirSync(new URL('../content/items/', import.meta.url))) {
    for (const rules of Object.values(read(`../content/items/${file}`).responses ?? {})) {
      for (const rule of [rules].flat()) lines.push(...(typeof rule === 'string' ? [rule] : [rule.say, ...(rule.repeat ?? [])]));
    }
  }
  const { pools, people } = read('../content/ui/verb-fallbacks.json');
  const { note, ...said } = people;
  lines.push(...Object.values(pools).flat(), ...Object.values(said).flat());
  const spoken = lines.filter((line) => typeof line === 'string');
  const long = spoken.filter((line) => LONG.test(line));
  assert.ok(spoken.length > 200);
  assert.ok(long.length / spoken.length < 0.1, `${long.length} of ${spoken.length} are written the long way`);
});

test('what he says of people, and his replies in every act, are written as he talks (errata 406)', () => {
  const manifest = read('../content/manifest.json');
  const lines = [];
  const take = (rules) => {
    for (const rule of [rules].flat()) {
      if (typeof rule === 'string') { lines.push(rule); continue; }
      if (!rule || rule.by || rule.direction) continue;
      lines.push(rule.say, ...(rule.repeat ?? []), ...(rule.then ?? []));
    }
  };
  for (const file of manifest.rooms.filter((one) => !/harness|candidate|stub/.test(one))) {
    const room = read(`../${file}`);
    for (const verbs of Object.values(room.peopleResponses ?? {})) Object.values(verbs).forEach(take);
    for (const target of [...(room.hotspots ?? []), ...(room.exits ?? [])]) {
      // The letters home and his mother's are the documents' own, and stay as they were written.
      if (/letters/.test(target.id)) continue;
      for (const [verb, rules] of Object.entries(target.responses ?? {})) if (!/LOOK|LISTEN/.test(verb)) take(rules);
    }
  }
  const spoken = lines.filter((line) => typeof line === 'string');
  const long = spoken.filter((line) => LONG.test(line));
  assert.ok(spoken.length > 400, `only ${spoken.length} lines were read`);
  assert.ok(long.length / spoken.length < 0.03, `${long.length} of ${spoken.length} are written the long way: ${long.slice(0, 5).join(' / ')}`);
});

test('his key and the rack it hangs on give his room one number (errata 406)', () => {
  const key = JSON.stringify(read('../content/items/room-key.json').responses);
  const rack = read('../content/rooms/hotel-lobby.json').hotspots.find((one) => one.id === 'key_rack');
  assert.match(JSON.stringify(rack), /nineteen/i);
  assert.match(key, /number nineteen/);
  assert.doesNotMatch(key, /number three/);
});
