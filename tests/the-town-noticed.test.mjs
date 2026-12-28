/**
 * THE TOWN NOTICED (errata 385; Tyler, 2026-12-28: "approve"). The December audit played to the end and found that nobody
 * but four people ever remarked on the death, the burial or the duel, that three people answered LOOK AT with the line
 * written for nobody, and that some lines were untrue where they were heard. Held here, through the real runner.
 * Proved against the defect: every test fails on main before errata 385.
 */
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

import { loadContent } from '../engine/core/ContentLoader.ts';
import { GameState } from '../engine/core/GameState.ts';
import { MemoryStorage } from '../engine/core/SaveManager.ts';

const ROOT = resolve(fileURLToPath(new URL('.', import.meta.url)), '..');
const reader = async (path) => JSON.parse(await readFile(resolve(ROOT, path), 'utf8'));
const content = await loadContent(reader);
const fresh = (flags) => {
  const state = new GameState(content, new MemoryStorage());
  state.flags.applyWrites(flags);
  return state;
};

test('after the funeral, eight people have something to say about it, and not before', () => {
  for (const tree of ['UNDERTAKER', 'LIVERY_MAN', 'SHENG', 'OZYMANDIA', 'PRATT', 'BARMAN', 'STOREKEEPER', 'HOTEL_CLERK']) {
    const offered = (flags) => {
      const state = fresh(flags);
      state.dialogue.start(tree);
      return state.dialogue.presentOptions().map((one) => one.option.id);
    };
    const during = { ACT: 3, T_NEED_TO_DIE: true, T_PRATT_TURNED: true };
    const before = offered(during);
    const after = offered({ ...during, T_FUNERAL_DONE: true });
    assert.ok(after.some((id) => !before.includes(id)), `${tree} offers nothing new once he has been buried`);
  }
});

test('the undertaker is not asked to measure a man he has buried', () => {
  const state = fresh({ ACT: 3, T_NEED_TO_DIE: true, T_FUNERAL_DONE: true });
  state.dialogue.start('UNDERTAKER');
  assert.equal(state.dialogue.positionSnapshot().node, 'UND_C2');
});

test('the duel is remarked on once', () => {
  for (const tree of ['BARMAN', 'LIVERY_MAN']) {
    const state = fresh({ ACT: 4, T_FANSHAWE_BEATEN: true });
    const first = state.dialogue.openingOf(tree);
    state.dialogue.start(tree);
    state.dialogue.end();
    assert.ok(first.length, `${tree} says nothing`);
    assert.notDeepEqual(state.dialogue.openingOf(tree), first, `${tree} says it twice`);
  }
});

test('the Colonel opens Act III knowing what is between them, and is not asked for a filing already read', () => {
  const second = fresh({ ACT: 2, T_BORDERS_MOTT: true, T_DINED: true });
  const third = fresh({ ACT: 3, T_BORDERS_MOTT: true, T_DINED: true, T_CLAIM1_BLANK: true, T_EXCAVATION_CLAUSE: true });
  assert.notDeepEqual(third.dialogue.openingOf('FANSHAWE'), second.dialogue.openingOf('FANSHAWE'));
  third.dialogue.start('FANSHAWE');
  const ids = third.dialogue.presentOptions().map((one) => one.option.id);
  assert.ok(!ids.includes('fanshawe1'), 'the filing');
  // What only the hidden row led to is still to be had: one of the five things that never match.
  assert.ok(ids.includes('fanshawe8'), 'Buena Vista');
  third.dialogue.select('fanshawe8');
  assert.equal(third.flags.get('WAR_CONTRADICTIONS'), 1);
});

test('nobody in these three places is a stranger', () => {
  for (const [room, person] of [['church', 'sowerby'], ['boot_hill', 'sowerby_gate'], ['coach_stop_dawn', 'sign_painter']]) {
    const rules = content.rooms.get(room)?.peopleResponses?.[person]?.LOOK_AT;
    assert.equal(rules?.[0]?.repeat?.length, 2, `${person} in ${room} has three looks`);
  }
});

test('the drawer keeps its secret until it has been opened', () => {
  const drawer = content.rooms.get('fanshawe_office').hotspots.find((one) => one.names?.length && one.id.endsWith('drawer'));
  const name = (flags) => drawer.names.find((one) => fresh(flags).flags.test(one.when))?.name ?? drawer.name;
  assert.notEqual(name({}), drawer.name);
  assert.equal(name({ T_MOTT_FACE_UNKNOWN: true }), drawer.name);
});
