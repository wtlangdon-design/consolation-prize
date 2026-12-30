/**
 * WHAT A FIRST-TIME PLAYER TRIPPED ON IN ACTS II TO IV (errata 414): each of these was met by playing the game with only
 * what it shows, and each is held here by playing the same moment again.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { loadContent } from '../engine/core/ContentLoader.ts';
import { GameState } from '../engine/core/GameState.ts';
import { MemoryStorage } from '../engine/core/SaveManager.ts';
import { HeadlessPlayer, playStep, unmet } from './lib/headless-player.ts';
import { DuelSession } from '../engine/core/Assay.ts';

const json = async (path) => JSON.parse(await readFile(new URL(`../${path}`, import.meta.url), 'utf8'));
const content = await loadContent(json);
const { steps } = await json('tests/data/full-game-walkthrough.json');

/** A game played by the known way up to (not including) the step `until`. */
function playedTo(until) {
  const state = new GameState(content, new MemoryStorage());
  const player = new HeadlessPlayer(state);
  for (const step of steps) {
    if (step.id === until) return { state, player };
    playStep(player, step);
    assert.deepEqual(unmet(player, step.expect), [], `${step.id} on the way to ${until}`);
  }
  throw new Error(`no step ${until}`);
}

test('the map is no way out of his own funeral, of the open drawer, or of the plate', () => {
  for (const [until, room] of [['E7.4', 'funeral'], ['C4.3b', 'fanshawe_office'], ['D4.1c', 'boot_hill']]) {
    const { state } = playedTo(until);
    assert.equal(state.roomId, room, until);
    const refused = state.wayOutRefused;
    assert.ok(refused, `${room}: the map opens on a door that will not let him go`);
    const answer = state.interact(refused, 'WALK_TO');
    assert.ok(answer.say, `${room}: the refusal says nothing`);
    assert.equal(state.roomId, room);
  }
  const { state } = playedTo('B1.1');
  assert.equal(state.wayOutRefused, null, 'an ordinary room holds the map back');
  assert.equal(state.mapShut, false);
});

test('there is no map in the coffin, nor at the last dawn', () => {
  const state = new GameState(content, new MemoryStorage());
  for (const room of ['coffin', 'main_street_dawn', 'coach_stop_dawn']) { state.enterRoom(room); assert.equal(state.mapShut, true, room); }
  for (const room of ['main_street', 'funeral', 'boot_hill', 'listening_chamber']) { state.enterRoom(room); assert.equal(state.mapShut, false, room); }
});

test('the survey can be read from the top again, however often it was read before', () => {
  const { state } = playedTo('G2.0');
  const paper = state.itemTarget('third_copy');
  const said = Array.from({ length: 7 }, () => state.interact(paper, 'LOOK_AT').say);
  const rule = content.items.get('third_copy').responses.LOOK_AT[0];
  for (const line of [rule.say, rule.repeat[0]]) assert.ok(said.slice(3).includes(line), `gone after three looks: ${line}`);
});

test('the barman\'s money is a new thing to say each time he owes it', () => {
  const { state, player } = playedTo('G1.2b');
  player.talk('nugget_barman');
  const paid = state.dialogue.presentOptions().find((one) => one.option.givesEachTime);
  assert.ok(paid && paid.selections > 0, 'this is the second tuning');
  assert.equal(paid.exhausted, false, 'it is greyed as already said');
});

test('the rules are read once: a rematch opens on the boast', () => {
  const duel = content.assay.duels.duel_two;
  const lines = (losses) => new DuelSession(content.assay, 'duel_two', new Set(), undefined, losses).intro().length;
  assert.equal(lines(0), duel.opening.length + 1);
  assert.equal(lines(1), 1);
});

test('once she has signed it, Winnie is not asked for it again', () => {
  const { state, player } = playedTo('E4.2');
  player.talk('winnie');
  player.choose('winnie3'); player.choose('winnie4');
  assert.ok(state.carried.includes('death_certificate'));
  assert.deepEqual(state.dialogue.presentOptions().map((one) => one.option.tag), ['EXIT']);
});

test('the certificate can be handed to Sump', () => {
  const { state, player } = playedTo('E5.2');
  player.give('death_certificate', 'sump');
  assert.equal(state.dialogue.activeTreeId, 'SUMP');
  player.choose('sump1');
  assert.ok(state.carried.includes('executor_form'));
});

test('a debt that is paid is not asked for', () => {
  const { state, player } = playedTo('E3.2');
  assert.equal(state.flags.get('T_LINEN_COLLECTED'), true);
  state.flags.set('T_NEED_TO_DIE', false);
  if (state.dialogue.isActive) state.dialogue.end();
  state.dialogue.start('SOWERBY');
  assert.ok(!state.dialogue.presentOptions().some((one) => one.option.id === 'sowerby6'));
});

test('the price board sends him to a buyer only when the buyer will buy', () => {
  const rule = content.rooms.get('undertaker').hotspots.find((one) => one.id === 'price_board').responses.LOOK_AT
    .find((one) => one.when?.T_NEED_TO_DIE === true);
  const buyer = content.dialogue.get('PRATT').entries.find((one) => one.node === 'PRA_E3');
  assert.equal(rule.when.T_SOWERBY_PRICE, buyer.when.T_SOWERBY_PRICE);
});

test('the hen is not back in while Thad is holding her', () => {
  const { state, player } = playedTo('E3.5');
  assert.ok(state.carried.includes('hen'));
  state.flags.set('PRATT_OFFERS', 9);
  if (state.dialogue.isActive) player.leave();
  player.go('pratts_claim');
  player.talk('pratt');
  const last = content.dialogue.get('PRATT').closing;
  const exit = state.dialogue.presentOptions().find((one) => one.option.tag === 'EXIT');
  const answer = state.dialogue.select(exit.option.id);
  assert.ok(![answer.say, ...answer.rest.map((one) => one.line)].includes(last.lines.at(-1)[0]));
});

test('opening a book reads it', () => {
  const { verb, as, targets } = content.verbFallbacks.readings;
  const state = new GameState(content, new MemoryStorage());
  for (const each of targets) {
    const [room, id] = each.split('/');
    const spot = content.rooms.get(room)?.hotspots.find((one) => one.id === id);
    assert.ok(spot?.responses?.[as], `${each} is not in its room, or has no ${as}`);
    state.enterRoom(room);
    const target = state.findTarget(id);
    if (!target) continue;
    const said = state.interact(target, verb).say;
    assert.ok(spot.responses[as].some((rule) => [rule.say, ...(rule.repeat ?? [])].includes(said)), `${each} opened says: ${said}`);
  }
});

// ---- the lines Tyler approved for the rest of it (errata 415) ----

const give = (state, player, item, who) => { if (state.dialogue.isActive) state.dialogue.end(); return player.give(item, who); };

test('Pratt, told the figure, and the stake both say what is missing', () => {
  const told = content.dialogue.get('PRATT_JUMP').nodes.PRA_B1.options.find((one) => one.set?.T_FIGURE_TOLD);
  assert.notEqual(told.repeat, told.exchange.at(-1).line, 'asked again he adds nothing');
  const state = new GameState(content, new MemoryStorage());
  state.flags.set('ACT', 2); state.enterRoom('prosperity');
  const look = () => state.interact(state.findTarget('claim_marker'), 'LOOK_AT').say;
  const before = look();
  state.flags.set('T_FIGURE_TOLD', true);
  const waiting = look();
  assert.notEqual(waiting, before);
  state.flags.set('T_PRATT_TURNED', true);
  assert.notEqual(look(), waiting, 'it goes on waiting after it is chalked');
});

test('the form offered round the town is answered as the form, until Hob has signed; and Hob is asked', () => {
  const { state, player } = playedTo('E6.1');
  const { until, lines } = content.combinations.givePools.items.executor_form;
  assert.ok(state.carried.includes('executor_form'));
  const say = () => state.verbs.resolveWith('GIVE', 'executor_form', { id: 'map_seller' }, 'main_street', state.carried, true).say;
  assert.deepEqual([say(), say(), say()], lines);
  if (state.roomId !== 'back_alley') player.go('back_alley');
  give(state, player, 'executor_form', 'hob');
  assert.equal(state.dialogue.activeTreeId, 'HOB');
  state.flags.set(until, true);
  assert.ok(!lines.includes(say()));
});

test('the deed held out to the two men who have named a price is answered by them', () => {
  const of = (room, target) => content.combinations.pairs.find((one) => one.item === 'deed' && one.room === room && one.target === target && one.rules);
  for (const [room, target] of [['fanshawe_office', 'fanshawe'], ['pratts_claim', 'pratt']]) assert.equal(of(room, target)?.rules[0].by, target);
  const sale = content.combinations.pairs.find((one) => one.item === 'deed' && one.opens === 'PRATT');
  assert.equal(of('pratts_claim', 'pratt').rules[0].when.T_SOWERBY_PRICE, !sale.requiresFlags.T_SOWERBY_PRICE, 'he says come back, and then he buys');
});

test('Sump says what he makes of A and of B once each, and then opens his list', () => {
  for (const letter of ['a', 'b']) {
    const both = content.combinations.pairs.filter((one) => one.item === `document_${letter}` && one.target === 'sump');
    const flag = `T_SUMP_SAW_${letter.toUpperCase()}`;
    assert.equal(both.find((one) => one.rules).rules[0].when[flag], false);
    assert.equal(both.find((one) => one.opens).requiresFlags[flag], true);
  }
});
