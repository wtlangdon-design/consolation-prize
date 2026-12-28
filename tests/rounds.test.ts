/**
 * A MAN WITH ROUNDS WALKS THEM, AND CAN BE SPOKEN TO (AmbientFile.rounds; errata 383).
 *
 * Doc 04 has Thad say of the night watchman "He kept walking."; doc 10, "I have never once seen him stand still." He
 * stood still, all game. Held here, on the engine's own layer with a clock:
 *   - he sets off, reaches the far end of his path, and is back at his place;
 *   - he never sets off while something is being said or done, or while the player stands near him;
 *   - on the way he is clickable where he is drawn, and not where he was;
 *   - called back, he returns the short way from where he is, and only then is he at his place;
 *   - his path keeps to the room's floor.
 * Proved against the defect: without `rounds` on his record the first test never sees him leave his place.
 */
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

import { AmbientLayer } from '../engine/core/Ambient.ts';
import { loadContent, type JsonReader } from '../engine/core/ContentLoader.ts';
import { GameState } from '../engine/core/GameState.ts';
import { MemoryStorage } from '../engine/core/SaveManager.ts';

const ROOT = resolve(fileURLToPath(new URL('.', import.meta.url)), '..');
const reader: JsonReader = async (path) => JSON.parse(await readFile(resolve(ROOT, path), 'utf8'));
const content = await loadContent(reader);

function alley() {
  const state = new GameState(content, new MemoryStorage());
  state.enterRoom('back_alley');
  const layer = new AmbientLayer(state);
  layer.playerAt = { x: 260, y: 740 };
  let clock = 0;
  const feet = () => { const one = layer.departing.find((each) => each.npc.id === 'hob'); return one ? one.pose : null; };
  const run = (seconds: number, until?: () => boolean) => {
    for (const end = clock + seconds; clock < end; clock += 0.05) { layer.noteDepartures(clock); if (until?.()) return true; }
    return false;
  };
  return { state, layer, run, feet };
}
const hob = content.ambient.get('hob')!;
const farX = Math.max(...hob.rounds!.path.map(([x]) => x));

test('he walks to the end of his rounds and back to his place', () => {
  const { layer, run, feet } = alley();
  assert.ok(run(30, () => layer.onRounds('hob')), 'he sets off');
  assert.ok(run(30, () => (feet()?.x ?? 0) >= farX - 5), 'he reaches the far end');
  assert.ok(run(30, () => !layer.onRounds('hob')), 'and he is back');
  assert.equal(feet(), null);
});

test('he does not set off while anything is said or done, or with the player beside him', () => {
  const held = alley();
  held.layer.holdRounds = true;
  assert.equal(held.run(90, () => held.layer.onRounds('hob')), false);
  const near = alley();
  near.layer.playerAt = { x: hob.walkTo!.x, y: hob.walkTo!.y };
  assert.equal(near.run(90, () => near.layer.onRounds('hob')), false, 'where a conversation with him stands');
});

test('he is clicked where he is, and called back he comes straight home', () => {
  const { layer, run, feet } = alley();
  run(30, () => (feet()?.x ?? 0) >= farX - 100);
  const { x, y } = feet()!;
  assert.equal(layer.npcAt(x, y - 100)?.id, 'hob');
  assert.notEqual(layer.npcAt(hob.x, hob.y - 100)?.id, 'hob', 'not at the place he has left');
  layer.callBack('hob');
  layer.callBack('hob');
  let most = 0;
  assert.ok(run(10, () => { most = Math.max(most, feet()?.x ?? 0); return !layer.onRounds('hob'); }), 'home');
  assert.ok(most <= x + 5, 'he turned where he was, and did not walk on to the end first');
  assert.equal(layer.npcAt(hob.x, hob.y - 100)?.id, 'hob');
});

test('every round keeps to the floor of its room', () => {
  for (const npc of content.ambient.values()) {
    if (!npc.rounds) continue;
    const state = new GameState(content, new MemoryStorage());
    state.enterRoom(npc.room);
    const points: [number, number][] = [[npc.x, npc.y], ...npc.rounds.path];
    for (let at = 1; at < points.length; at += 1) for (let t = 0; t <= 1; t += 0.05) {
      const x = points[at - 1]![0] + (points[at]![0] - points[at - 1]![0]) * t;
      const y = points[at - 1]![1] + (points[at]![1] - points[at - 1]![1]) * t;
      const floor = state.nearestFloor(x, y)!;
      assert.ok(Math.hypot(floor.x - x, floor.y - y) < 2, `${npc.id} leaves the floor at ${Math.round(x)},${Math.round(y)}`);
    }
  }
});
