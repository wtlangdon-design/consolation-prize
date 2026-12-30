/**
 * THE TOWN'S TUNE IS TWO MINUTES LONG, WHEREVER IT IS PLAYED (errata 416; Tyler, 2026-12-30: "use it"). It was 25
 * seconds, in more than half the rooms of a ten-hour game.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';

import { audioSeconds } from './lib/audio-length.mjs';

const ROOT = new URL('../', import.meta.url);
const music = JSON.parse(readFileSync(new URL('content/manifest.json', ROOT), 'utf8')).music;

const seconds = (src) => audioSeconds(new URL(src, ROOT));

const tracks = [music.title, ...Object.values(music.rooms).filter((one) => one?.src).flatMap((one) => [one, ...(one.variants ?? [])])];
const files = [...new Set(tracks.flatMap((one) => [one.src, ...(one.layers ?? []).map((layer) => layer.src)]))];
// The close plays its file out (Music.finish), and the graveside's is slow and tolled under: both keep the eight bars.
const SHORT = ['audio/consolation-dawn.wav', 'audio/consolation-funeral.wav'];
const town = files.filter((src) => src.startsWith('audio/consolation-') && !SHORT.includes(src));

test('every arrangement of the town\'s tune is the whole of it', () => {
  assert.ok(town.length >= 17);
  for (const src of town) assert.ok(seconds(src) > 120, `${src} is ${seconds(src).toFixed(1)} s`);
});

test('and all of one length, so the tune goes on through a door', () => {
  // Music.play carries the playhead only between files within a twentieth of a second of each other.
  const half = ['audio/consolation-tent.ogg', 'audio/consolation-mine.ogg'];
  const at = town.filter((src) => !half.includes(src)).map(seconds);
  assert.ok(Math.max(...at) - Math.min(...at) < 0.05, at.join(' '));
});

test('the loudness on file is of the file that ships', () => {
  const levels = JSON.parse(readFileSync(new URL('audio/levels.json', ROOT), 'utf8')).files;
  for (const src of files.filter((one) => one.endsWith('.ogg'))) {
    assert.equal(levels[src]?.sha256, createHash('sha256').update(readFileSync(new URL(src, ROOT))).digest('hex'), `${src}: render it again with tools/render-music.mjs`);
  }
});
