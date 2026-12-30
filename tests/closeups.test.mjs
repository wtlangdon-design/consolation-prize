/** Errata 417: the close-ups inside a scene. Each sits on a line the game says, its picture is here, and it can be clicked through. */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { test } from 'node:test';

import { planNear, planRoom } from '../engine/core/BootAssets.ts';
import { closeupFor, withCloseups } from '../engine/core/Closeups.ts';
import { loadContent } from '../engine/core/ContentLoader.ts';
import { DialoguePerformance } from '../engine/core/DialoguePerformance.ts';

const ROOT = resolve(import.meta.dirname, '..');
const content = await loadContent(async (path) => JSON.parse(readFileSync(resolve(ROOT, path), 'utf8')));
const TIMING = { base: 0.45, perGlyph: 0.055, minimum: 1.8, maximum: 8, waitForClick: true };

/** Every line in a piece of content, with who says it. */
function said(node, out = []) {
  if (Array.isArray(node)) for (const one of node) said(one, out);
  else if (node && typeof node === 'object') {
    if (typeof node.speaker === 'string' && typeof node.line === 'string') out.push([node.speaker, node.line]);
    for (const one of Object.values(node)) said(one, out);
  }
  return out;
}

test('each close-up is on a line said once, by its speaker, where it says', () => {
  assert.deepEqual(content.closeups.map((one) => one.id), ['winnie_signs', 'hob_yes', 'thad_seam']);
  const winnie = said(content.dialogue.get('WINNIE') ?? JSON.parse(readFileSync(resolve(ROOT, 'content/dialogue/winnie.json'), 'utf8')));
  const hob = said(JSON.parse(readFileSync(resolve(ROOT, 'content/dialogue/hob.json'), 'utf8')));
  const seam = content.rooms.get('under_prosperity').onEnter.say.map((line) => ['thad', line]);
  for (const [at, lines] of [[0, winnie], [1, hob], [2, seam]]) {
    const one = content.closeups[at];
    assert.equal(lines.filter(([who, line]) => who === one.speaker && line === one.line).length, 1, `${one.id}: its line is there, once`);
  }
  // She has signed in the room before the picture: the beat before her line is the signing.
  const at = winnie.findIndex(([, line]) => line === content.closeups[0].line);
  assert.deepEqual(winnie[at - 1], ['winnie', 'signing']);
});

test('each picture is the play area\'s size, creeps in slowly, and keeps its words off the face', () => {
  for (const one of content.closeups) {
    const bytes = readFileSync(resolve(ROOT, one.image));
    assert.deepEqual([bytes.readUInt32BE(16), bytes.readUInt32BE(20)], [1920, 864], one.image);
    assert.ok(one.lead >= 2 && one.lead <= 7, `${one.id}: held, and not for long`);
    assert.ok(one.push > 0 && one.push / one.pushSeconds <= 0.05, `${one.id}: creeps, does not zoom`);
    // A line said over a picture declares where, well to one side of what the view goes in on.
    if (one.stays) assert.ok(one.say && Math.abs(one.say[0] - one.focus[0]) > 400, `${one.id}: its words are beside the face`);
  }
});

test('the picture is held in silence, then the line; without its picture the line is only said', () => {
  const [winnie, hob] = content.closeups;
  const lines = [{ speaker: 'winnie', line: 'signing', direction: true, silent: true, rest: 1.6 }, { speaker: winnie.speaker, line: winnie.line }];
  const staged = withCloseups(content.closeups, winnie.room, lines, () => true);
  assert.deepEqual(staged.map((one) => [one.silent === true, one.closeup ?? null]), [[true, null], [true, winnie.id], [false, null]]);
  assert.deepEqual(withCloseups(content.closeups, winnie.room, lines, () => false), lines);
  assert.equal(closeupFor(content.closeups, 'main_street', hob), null, 'nowhere but its own room');
  const over = withCloseups(content.closeups, hob.room, [{ speaker: hob.speaker, line: hob.line }], () => true);
  assert.deepEqual(over.map((one) => one.closeup), [hob.id, hob.id], 'his line is said over it');
});

test('a click goes through a close-up\'s silence, and not through a held beat', () => {
  const play = (beat) => new DialoguePerformance({ advance() {}, settle() {} }, null, [beat, { speaker: 'winnie', line: 'After.' }], TIMING, 0);
  const beat = { speaker: 'winnie', line: '', silent: true, rest: 6 };
  assert.equal(play(beat).skip(1), false);
  const pictured = play({ ...beat, closeup: 'winnie_signs' });
  assert.equal(pictured.skip(1), true);
  assert.equal(pictured.current.line, 'After.');
  const left = play({ ...beat, closeup: 'winnie_signs' });
  assert.equal(left.tick(5.9), false);
  assert.equal(left.tick(6), true, 'and it ends by itself');
});

test('a picture is fetched from next door, and no room waits on one', () => {
  const seam = content.closeups[2];
  assert.ok(planNear(content, 'listening_chamber').some((one) => one.path === seam.image), 'asked for before the wall gives way');
  for (const one of content.closeups) {
    assert.ok(planNear(content, one.room).some((asset) => asset.path === one.image));
    assert.ok(!planRoom(content, one.room).some((asset) => asset.path === one.image));
  }
});
