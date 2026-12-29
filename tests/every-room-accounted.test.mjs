/**
 * EVERY ROOM IS ACCOUNTED FOR (errata 396). The voice pass was called finished twice with rooms still to do, because
 * the checks read only the rooms already on their list. Every room file is on voice-passed-rooms.json or on
 * voice-other-rooms.json with its reason, and never on both. On main before errata 396 there is no second list.
 */
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import test from 'node:test';

const read = (path) => JSON.parse(readFileSync(new URL(path, import.meta.url), 'utf8'));

export function unaccounted(rooms, passed, other) {
  return rooms.filter((room) => (room in passed) === (room in other));
}

const rooms = readdirSync(new URL('../content/rooms/', import.meta.url)).filter((f) => f.endsWith('.json')).map((f) => f.slice(0, -5));
const passed = read('./data/voice-passed-rooms.json');
const other = read('./data/voice-other-rooms.json');

test('every room is on one list and not both', () => {
  assert.deepEqual(unaccounted(rooms, passed, other), []);
  for (const [room, why] of Object.entries(other)) assert.ok(why.length > 5 && rooms.includes(room), room);
});

test('a forgotten room is caught, and so is one on both lists', () => {
  assert.deepEqual(unaccounted(['a', 'b', 'c'], { a: 1, b: 1 }, { b: 'why' }), ['b', 'c']);
});
