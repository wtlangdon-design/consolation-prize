/** Errata 417: the close-ups inside a scene. Each sits on a line the game says, its picture is here, and it can be clicked through. */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { test } from 'node:test';

import { planNear, planRoom } from '../engine/core/BootAssets.ts';
import { closeupFor, closeupImages, partFrame, withCloseups } from '../engine/core/Closeups.ts';
import { loadContent } from '../engine/core/ContentLoader.ts';
import { readPng } from '../tools/lib/png.mjs';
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

test('each close-up is on lines said once, one after the other, by whoever says them', () => {
  assert.deepEqual(content.closeups.map((one) => one.id), ['winnie_signs', 'hob_yes', 'thad_seam']);
  const read = (name) => said(JSON.parse(readFileSync(resolve(ROOT, `content/dialogue/${name}.json`), 'utf8')));
  const seam = content.rooms.get('under_prosperity').onEnter.say.map((line) => ['thad', line]);
  for (const [at, lines] of [[0, read('winnie')], [1, read('hob')], [2, seam]]) {
    const one = content.closeups[at];
    const places = one.lines.map((each) => {
      const found = lines.flatMap(([who, line], index) => (who === each.speaker && line === each.line ? [index] : []));
      assert.equal(found.length, 1, `${one.id}: "${each.line}" is there, once`);
      return found[0];
    });
    places.forEach((place, index) => assert.equal(place, places[0] + index, `${one.id}: no line between them is left in the room`));
  }
  // She has signed in the room before the picture: the beat before her line is the signing.
  const winnie = read('winnie');
  assert.deepEqual(winnie[winnie.findIndex(([, line]) => line === content.closeups[0].lines[0].line) - 1], ['winnie', 'signing']);
});

test('each picture is the play area\'s size, every part is here and inside it, and it is alive', () => {
  const size = (path) => { const bytes = readFileSync(resolve(ROOT, path)); return [bytes.readUInt32BE(16), bytes.readUInt32BE(20)]; };
  for (const one of content.closeups) {
    assert.deepEqual(size(one.image), [1920, 864], one.image);
    assert.ok(one.lead >= 2 && one.lead <= 7, `${one.id}: held, and not for long`);
    assert.equal(one.push, undefined, `${one.id}: the camera does not move`);
    const blink = one.parts.find((part) => part.kind === 'blink');
    assert.ok(blink && blink.first + blink.hold < one.lead, `${one.id}: a face that has blinked before a word is said`);
    for (const part of one.parts) for (const path of part.frames.filter(Boolean)) {
      const [w, h] = size(path);
      assert.ok(part.at[0] + w <= 1920 && part.at[1] + h <= 864, path);
    }
    // Whoever is seen to speak over it has a mouth that moves; whoever is not in it speaks from the bottom, off the face.
    const mouth = one.parts.find((part) => part.kind === 'talk');
    for (const line of one.lines) {
      if (!line.say) continue;
      if (line.speaker === mouth?.who) assert.ok(line.say[0] - mouth.at[0] > 400, `${one.id}: his words are beside his face`);
      else assert.ok(line.say[1] >= 700, `${one.id}: another voice is under it`);
    }
  }
});

test('the picture is held in silence, then the line; without its picture the line is only said', () => {
  const [winnie, hob] = content.closeups;
  const said = winnie.lines[0];
  const lines = [{ speaker: 'winnie', line: 'signing', direction: true, silent: true, rest: 1.6 }, { speaker: said.speaker, line: said.line }];
  const staged = withCloseups(content.closeups, winnie.room, lines, () => true);
  assert.deepEqual(staged.map((one) => [one.silent === true, one.closeup ?? null]), [[true, null], [true, winnie.id], [false, null]]);
  assert.deepEqual(withCloseups(content.closeups, winnie.room, lines, () => false), lines);
  assert.equal(closeupFor(content.closeups, 'main_street', hob.lines[0]), null, 'nowhere but its own room');
  const over = withCloseups(content.closeups, hob.room, hob.lines.map(({ speaker, line }) => ({ speaker, line })), () => true);
  assert.deepEqual(over.map((one) => [one.silent === true, one.closeup]), [[true, hob.id], [false, hob.id], [false, hob.id], [false, hob.id]],
    'one silence, and the view stays on him to the last of them');
});

test('eyes blink now and then, a mouth goes only for its own words, a loop goes round', () => {
  const hob = content.closeups[1];
  const blink = hob.parts.find((part) => part.kind === 'blink'); const mouth = hob.parts.find((part) => part.kind === 'talk');
  assert.equal(partFrame(blink, 0.5, null), null);
  assert.equal(partFrame(blink, blink.first + 0.05, null), blink.frames[0]);
  assert.equal(partFrame(blink, blink.first + blink.hold + 0.05, null), null);
  assert.equal(partFrame(blink, blink.first + blink.every + 0.05, 'hob'), blink.frames[0]);
  assert.equal(partFrame(mouth, 0, null), null);
  assert.equal(partFrame(mouth, 0, 'thad'), null, 'not for a voice out of the picture');
  assert.equal(partFrame(mouth, 0, 'hob'), mouth.frames[0]);
  const gold = content.closeups[2].parts.find((part) => part.kind === 'loop');
  assert.equal(partFrame(gold, gold.hold * gold.frames.length + 0.01, null), gold.frames[0]);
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
  const near = (room) => new Set(planNear(content, room).map((asset) => asset.path));
  for (const path of closeupImages(seam)) assert.ok(near('listening_chamber').has(path), 'asked for before the wall gives way');
  for (const one of content.closeups) {
    for (const path of closeupImages(one)) assert.ok(near(one.room).has(path), path);
    assert.ok(!planRoom(content, one.room).some((asset) => closeupImages(one).includes(asset.path)));
  }
});

test('she writes in her open ledger, as she does in the room, and there is no loose sheet (Tyler)', () => {
  const mean = (path, x0, y0) => {
    const { width, height, pixels } = path; const channels = pixels.length / (width * height);
    let sum = 0;
    for (let y = y0; y < y0 + 36; y += 1) for (let x = x0; x < x0 + 36; x += 1) for (let c = 0; c < 3; c += 1) sum += pixels[(y * width + x) * channels + c];
    return sum / (36 * 36);
  };
  const read = (path) => readPng(readFileSync(resolve(ROOT, path)));
  const shown = read('art/cutaways/winnie-closeup.png'); const drawn = read('art/staging/closeup-winnie/closeup-op-2.png');
  // A page to each side of the spine, where the drawing had bare counter.
  for (const [name, x, y] of [['the left page', 690, 720], ['the right page', 1150, 780]]) assert.ok(mean(shown, x, y) > mean(drawn, x, y) + 60, name);
  // The spine runs where the sheet lay.
  assert.ok(mean(shown, 906, 800) < mean(shown, 800, 780) * 0.7, 'the spine, and nothing lying over it');
  for (const [name, x, y] of [['her face', 980, 280], ['the blue book', 1600, 740]]) assert.equal(mean(shown, x, y), mean(drawn, x, y), name);
});

test('his lantern is in his hand, below the picture, and not beside him on a table (Tyler)', () => {
  const read = (path) => readPng(readFileSync(resolve(ROOT, path)));
  // The bottle-dark and flame-bright of a lantern make its corner uneven; bare plank is not.
  const spread = ({ width, height, pixels }) => {
    const channels = pixels.length / (width * height); const seen = [];
    for (let y = 700; y < 860; y += 3) for (let x = 30; x < 240; x += 3) seen.push(pixels[(y * width + x) * channels]);
    const mean = seen.reduce((a, b) => a + b) / seen.length;
    return Math.sqrt(seen.reduce((a, b) => a + (b - mean) ** 2, 0) / seen.length);
  };
  assert.ok(spread(read('art/cutaways/hob-closeup.png')) < spread(read('art/staging/closeup-hob/closeup.png')) * 0.6);
  const lamp = content.closeups[1].lamp;
  assert.ok(lamp.y > 864, 'its light comes from under the frame');
});

test('what he says of the seam does not cover the seam, or him: three lines, none over three rows', () => {
  const said = content.rooms.get('under_prosperity').onEnter.say;
  assert.equal(said.length, 3);
  for (const line of said) assert.ok(line.length <= 100, line);
});

test('nobody is in two places in one frame: a close-up in a room he is carried to has the dark between (Tyler)', () => {
  // Any close-up on a room's arrival line is the first thing seen of it.
  for (const one of content.closeups) {
    const arrival = content.rooms.get(one.room).onEnter?.say ?? [];
    if (![arrival].flat().includes(one.lines[0].line)) continue;
    assert.ok(one.through, `${one.id}: cut to straight from another room`);
    assert.ok(one.through.black >= 1.5 && one.through.black <= 4, `${one.id}: long enough to have walked, short enough to wait for`);
    assert.ok(0.3 + one.through.steps * 0.43 <= one.through.black, `${one.id}: his steps are over before the light comes up`);
    const from = JSON.stringify(content.combinations.pairs.filter((pair) => pair.room === one.through.from));
    assert.ok(from.includes(`"goto":"${one.room}"`), `${one.id}: that is the way he comes`);
    // And when the view goes back he is where the picture had him: on its side of what he is looking at, facing it.
    const { x, y, facing } = one.through.stand;
    const [left, , width] = content.rooms.get(one.room).hotspots.find((each) => each.id === 'seam').rect;
    assert.ok(facing === 'right' ? x < left : x > left + width, `${one.id}: on the side the picture shows`);
    assert.ok(content.rooms.get(one.room).walkBoxes.some((box) => {
      const xs = box.points.map((point) => point.x); const ys = box.points.map((point) => point.y);
      return x >= Math.min(...xs) && x <= Math.max(...xs) && y >= Math.min(...ys) && y <= Math.max(...ys);
    }), `${one.id}: on the floor`);
  }
});
