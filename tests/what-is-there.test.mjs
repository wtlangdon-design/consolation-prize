/**
 * HE SAYS WHAT IS THERE (errata 399). The queue bench is drawn empty and nobody is staged on it, and lines approved
 * in December put two men there; the claim markers ticked "in the sun" on a row that is always night; and the
 * register of assays was compared with his letters home, which nothing outside his own room may mention (CLAUDE.md,
 * invariant 10). Proved against the defect: on main before errata 399 all three fail.
 */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const read = (path) => JSON.parse(readFileSync(new URL(`../${path}`, import.meta.url), 'utf8'));
const room = (file) => read(`content/rooms/${file}.json`);
const said = (target) => [
  ...Object.values(target.overrides ?? {}),
  ...Object.values(target.responses ?? {}).flat().flatMap((one) => [one.say, ...(one.then ?? []), ...(one.repeat ?? [])]),
].filter((one) => typeof one === 'string');

test('nobody is said to be sitting on the empty bench', () => {
  const bench = room('assay-office').hotspots.find((one) => one.id === 'queue_bench');
  assert.ok(said(bench).length > 8);
  for (const line of said(bench)) assert.doesNotMatch(line, /\btwo (?:men|people|on it)\b|\bholds two\b/i, line);
});

test('the claim row is night: nothing on it is in the sun or the heat', () => {
  const row = room('claim-row');
  for (const target of [...row.hotspots, ...row.exits]) {
    for (const line of said(target)) assert.doesNotMatch(line, /\bin the sun\b|\bwith the heat\b|\bsunlight\b/i, `${target.id}: ${line}`);
  }
});

test('his letters home are not mentioned in a room somebody has rewritten, but his own', () => {
  for (const file of Object.keys(read('tests/data/voice-passed-rooms.json'))) {
    const one = room(file);
    for (const target of [...one.hotspots, ...(one.exits ?? [])]) {
      for (const line of said(target)) assert.doesNotMatch(line, /\bmy letters home\b/i, `${file}/${target.id}: ${line}`);
    }
  }
});
