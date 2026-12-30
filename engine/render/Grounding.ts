import type { Grounding, RoomLamp } from '../core/types.ts';

/**
 * WHERE A FIGURE MEETS THE ROOM (errata 407; Tyler, 2026-12-29: "I really want to make sure it feels cohesive"). Two things
 * a painted room does to a chair it did to nobody standing beside it: it puts his shadow on the floor, and it lights the
 * side of him the lamp is on.
 *
 * BOTH ARE BLOCKS, NOT BLURS. The play area's grain is about four pixels, so a shadow is four-pixel squares in a few flat
 * steps, the steps broken up by the same ordered dither a painter's would be. Nothing is smoothed (CLAUDE.md).
 *
 * Pure: the same lamps, the same man and the same place give the same squares, so a test can read them.
 */

/** The grain, in play-area pixels. */
export const GRAIN = 4;
const STEPS = 6;
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
/** The most of his own colour a lamp gives back to him: past this a hand beside the flame burns out. */
const MOST_LIT = 0.55;
/** The most the far side loses: past this a face turned from the lamp goes gray. */
const MOST_DARK = 0.38;
const FLAME: [number, number, number] = [255, 176, 92];

/** The light that matters to a man: which side it is on (-1 left, 1 right), how much of it reaches him, its colour. */
export interface KeyLight {
  side: number;
  strength: number;
  colour: [number, number, number];
}

/** One square: its place in cells from the shape's own corner, and how solid it is. */
export interface Block {
  x: number;
  y: number;
  alpha: number;
}

const clamp = (v: number, low: number, high: number) => Math.max(low, Math.min(high, v));

/** A value stepped to a few flat levels, the boundary between two of them dithered. */
function stepped(value: number, x: number, y: number): number {
  const threshold = (BAYER[(y & 3) * 4 + (x & 3)] as number) / 16;
  return Math.floor(clamp(value, 0, 1) * STEPS + threshold) / STEPS;
}

/**
 * The strongest live lamp at the middle of a man `height` tall standing at (x, y), or the room's sky (`Grounding.sky`)
 * where no lamp reaches. A lamp straight over him is on neither side.
 */
export function keyLight(lamps: readonly RoomLamp[], ground: Grounding, x: number, y: number, height: number): KeyLight {
  let best: KeyLight | null = null;
  const lights = [
    ...lamps.map((lamp) => ({ at: lamp.at, reach: ground.reach ?? lamp.radius * 2, colour: lamp.movers?.colour })),
    ...(ground.from ?? []),
  ];
  for (const { at, reach, colour } of lights) {
    const dx = at[0] - x;
    const dy = at[1] - (y - height * 0.55);
    const strength = 1 - Math.hypot(dx, dy) / reach;
    if (strength <= 0 || (best && best.strength >= strength)) continue;
    best = { side: clamp(dx / (height * 0.5), -1, 1), strength, colour: colour ?? FLAME };
  }
  const sky = ground.sky;
  if (sky && (!best || best.strength < sky.strength)) {
    return { side: sky.side, strength: sky.strength, colour: sky.colour ?? [255, 255, 255] };
  }
  return best ?? { side: 0, strength: 0, colour: FLAME };
}

/** The key rounded to what the eye can tell apart, so a walking man's shapes come from a small shelf of them. */
export function roundedKey(key: KeyLight): KeyLight {
  return { ...key, side: Math.round(key.side * 4) / 4, strength: Math.round(key.strength * 8) / 8 };
}

export interface Shape {
  /** The shape's left and top, in play-area pixels from his feet. */
  left: number;
  top: number;
  cols: number;
  rows: number;
  blocks: Block[];
}

/**
 * THE SHADOW ON THE FLOOR, from the middle of his feet: a dark patch where his soles meet it, and a longer, fainter one
 * lying away from the light. `half` is half his width on the floor.
 */
export function shadowShape(height: number, half: number, key: KeyLight, strength: number): Shape {
  const lean = -key.side * key.strength;
  const throwBy = lean * height * 0.62;
  const near = { cx: lean * half * 0.35, rx: half * 1.25, ry: Math.max(GRAIN * 1.6, half * 0.36), k: 1 };
  const far = { cx: throwBy * 0.62, rx: half * 1.1 + Math.abs(throwBy) * 0.72, ry: Math.max(GRAIN * 1.8, half * 0.40), k: 0.72 };
  const reach = Math.max(near.rx + Math.abs(near.cx), far.rx + Math.abs(far.cx));
  const cols = 2 * Math.ceil(reach / GRAIN) + 2;
  const rows = 2 * Math.ceil(far.ry / GRAIN) + 2;
  const blocks: Block[] = [];
  for (let y = 0; y < rows; y += 1) {
    for (let x = 0; x < cols; x += 1) {
      const px = (x + 0.5 - cols / 2) * GRAIN;
      const py = (y + 0.5 - rows / 2) * GRAIN;
      let dark = 0;
      for (const patch of [near, far]) {
        const r = ((px - patch.cx) / patch.rx) ** 2 + (py / patch.ry) ** 2;
        if (r < 1) dark = Math.max(dark, patch.k * (1 - r) ** 0.4);
      }
      const alpha = stepped(dark, x, y) * strength;
      if (alpha > 0) blocks.push({ x, y, alpha });
    }
  }
  return { left: -(cols / 2) * GRAIN, top: -(rows / 2) * GRAIN - GRAIN, cols, rows, blocks };
}

/**
 * THE SIDE OF HIM THE LAMP IS ON, as two masks over his own pixels: how dark the far side goes, how bright the near.
 * `half` is half his body's width; beyond it (an arm held out) the nearest value carries on.
 */
export function sideShape(height: number, half: number, key: KeyLight, amount: number): Shape & { lit: Block[] } {
  const cols = 2 * Math.ceil((half * 2.4) / GRAIN);
  const rows = Math.ceil((height * 1.12) / GRAIN);
  const weight = amount * key.strength * Math.abs(key.side);
  const blocks: Block[] = [];
  const lit: Block[] = [];
  const toward = Math.sign(key.side);
  if (weight > 0.01) {
    for (let y = 0; y < rows; y += 1) {
      for (let x = 0; x < cols; x += 1) {
        const across = clamp(((x + 0.5 - cols / 2) * GRAIN) / (half * 0.8), -1, 1) * toward;
        const dark = stepped((0.35 - across) / 1.35, x, y) * Math.min(MOST_DARK, weight * 0.8);
        const light = stepped((across - 0.15) / 0.85, x, y) * Math.min(MOST_LIT, weight);
        if (dark > 0) blocks.push({ x, y, alpha: dark });
        if (light > 0) lit.push({ x, y, alpha: light });
      }
    }
  }
  return { left: -(cols / 2) * GRAIN, top: -rows * GRAIN + GRAIN, cols, rows, blocks, lit };
}
