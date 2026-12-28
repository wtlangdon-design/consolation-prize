import type { RoomMotion } from '../core/types.ts';

/**
 * THE ROOM'S OWN SMALL MOTION (errata 273). Tyler, 2026-11-10, of what still worried him before playing: the rooms
 * are still. Monkey Island's screens are never quite still -- smoke goes up, water moves, a sign swings, the stars
 * come and go -- and ours moved only where a person stood or a lamp breathed.
 *
 * Every kind here is made from the plate's own pixels or from a few squares the size of the room's pixel, never a
 * new picture: `shimmer` and `sway` move strips of the plate itself; `twinkle` lifts the stars the plate already
 * has; `smoke` and `motes` are squares, drawn as the room's own pixel is drawn. Which of them shows is a function
 * of the clock and nothing else, so nothing is saved, and a load resumes mid-puff.
 *
 * INVARIANT 9: none of this conveys anything. A motion may wait on which picture of the room is shown (its `plates`)
 * and on nothing else -- never a puzzle's flag, so nothing starts or stops moving because the player did something.
 * Room 33 and Room 32 have none, by invariants 8 and 2.
 */

/** One square to draw: where, how big, what colour, how opaque. */
export interface Puff { x: number; y: number; size: number; alpha: number }

const fract = (v: number) => v - Math.floor(v);
/** A fixed pseudo-random number in [0, 1) for an integer seed, the same every run. */
export const hash = (n: number) => fract(Math.sin(n * 12.9898 + 78.233) * 43758.5453);

/** The squares of a column of smoke at `seconds`: puffs born at the rect's top-centre, rising, drifting, fading. */
export function smokeAt(motion: RoomMotion, seconds: number, block: number): Puff[] {
  const [x, y, w] = motion.rect;
  const count = motion.amount ?? 6;
  const life = 1 / Math.max(0.05, motion.rate ?? 0.25);
  const rise = motion.rise ?? 120;
  const drift = motion.drift ?? 18;
  const out: Puff[] = [];
  for (let n = 0; n < count; n += 1) {
    const born = (n / count) * life;
    const cycle = Math.floor((seconds - born) / life);
    const age = fract((seconds - born) / life);
    const seed = hash(n * 97 + cycle * 13 + (motion.seed ?? 0));
    const px = x + w / 2 + (seed - 0.5) * w + drift * age + Math.sin((age * 2 + seed) * Math.PI) * block;
    const py = y - rise * age;
    // It leaves the pipe small and dense and spreads as it thins.
    const size = block * (2 + Math.floor(age * 4));
    const alpha = (motion.alpha ?? 0.35) * Math.min(1, age * 6) * (1 - age);
    if (alpha > 0.01) out.push({ x: snap(px, block), y: snap(py, block), size, alpha });
  }
  return out;
}

/** Dust in a light: a few squares drifting slowly in the rect, each coming and going. */
export function motesAt(motion: RoomMotion, seconds: number, block: number): Puff[] {
  const [x, y, w, h] = motion.rect;
  const count = motion.amount ?? 8;
  const rate = motion.rate ?? 0.05;
  const out: Puff[] = [];
  for (let n = 0; n < count; n += 1) {
    const a = hash(n * 31 + (motion.seed ?? 0)); const b = hash(n * 17 + 5 + (motion.seed ?? 0));
    const t = seconds * rate + a;
    const px = x + fract(a + 0.13 * Math.sin(t * Math.PI * 2 + b * 6)) * w;
    const py = y + fract(b + t * 0.4) * h;
    const alpha = (motion.alpha ?? 0.3) * Math.max(0, Math.sin((t * 1.7 + b) * Math.PI * 2));
    if (alpha > 0.02) out.push({ x: snap(px, block), y: snap(py, block), size: block, alpha });
  }
  return out;
}

/** How far a row of `shimmer` is shifted at `seconds`: whole blocks, a slow wave down the water. */
export function shimmerShift(motion: RoomMotion, row: number, seconds: number, block: number): number {
  const t = seconds * (motion.rate ?? 0.6);
  const band = Math.floor(row / block);
  const v = Math.sin((t + band * 0.37) * Math.PI * 2) * 0.6 + Math.sin((t * 0.57 + band * 0.11) * Math.PI * 2) * 0.4;
  return Math.round(v * (motion.amount ?? 1)) * block;
}

/**
 * How far a row of `sway` is shifted: a pendulum from its hook. The rect's top row is the hook and never moves; each
 * row below swings in proportion to its distance from it, in whole screen pixels, so the thing turns about the hook
 * instead of shaking in the middle (Tyler, 2026-11-10: "why isn't the lantern swinging from its hook?"). `amount` is
 * the swing at the bottom row, in screen pixels.
 */
export function swayShift(motion: RoomMotion, row: number, seconds: number): number {
  const [, y, , h] = motion.rect;
  const from = motion.hinge === 'bottom' ? (y + h - row) / h : (row - y) / h;
  // Each of several things in one wind starts from its own place in the swing, when it has a seed (errata 387).
  const swing = Math.sin((seconds * (motion.rate ?? 0.3) + (motion.seed === undefined ? 0 : hash(motion.seed))) * Math.PI * 2);
  return Math.round(swing * (motion.amount ?? 4) * Math.max(0, Math.min(1, from)));
}

/** How bright a star is now, 0-1: most of the time itself, now and then brighter or nearly gone. */
export function twinkleOf(star: number, seconds: number, rate: number): number {
  const t = seconds * rate * (0.6 + hash(star) * 0.8) + hash(star + 1);
  const s = Math.sin(t * Math.PI * 2);
  return s > 0.7 ? 1 : s < -0.85 ? 0 : 0.5;
}

/**
 * How a `glow` stands at `seconds`, -1 to 1: below 0 it is dimmer than painted, above 0 brighter (errata 297; Tyler,
 * 2026-11-13: "make the lamps and windows on main street glow and pulse at different intervals"). Two slow waves of
 * unrelated periods, so it swells and settles and never ticks; a flame adds a quicker waver on top. Each light's seed
 * puts it at its own place in its own cycle, so no two lights on a street rise together.
 */
export function glowOf(motion: RoomMotion, seconds: number): number {
  const rate = motion.rate ?? 0.12;
  const s = hash((motion.seed ?? 0) + 7);
  const t = seconds * rate + s;
  let v = 0.65 * Math.sin(t * Math.PI * 2) + 0.35 * Math.sin((t * 2.71 + s * 3) * Math.PI * 2);
  if (motion.flame) v = 0.55 * v + 0.3 * Math.sin((seconds * 1.37 + s * 5) * Math.PI * 2) + 0.15 * Math.sin((seconds * 2.9 + s * 11) * Math.PI * 2);
  return Math.max(-1, Math.min(1, v));
}

/** One square of a fire: where, how big, and how hot, 0 at the tips to 1 at the heart. */
export interface Flame { x: number; y: number; size: number; heat: number }

/** Which picture of a fire is up: it changes `rate` times a second (ten, the room's own tick, unless it says). */
const fireStep = (motion: RoomMotion, seconds: number) => Math.floor(seconds * (motion.rate ?? 10));

/**
 * A FIRE THAT NEVER STOPS (errata 384; Tyler, 2026-12-28: "Maybe it was the fire flickering brightly in the tavern?").
 * Tongues standing on the rect's bottom row, tallest in the middle, each a new height every step and the whole leaning a
 * little one way and then the other. Every step is a different picture, which is what a glow, swelling, never is.
 */
export function fireAt(motion: RoomMotion, seconds: number, block: number): Flame[] {
  const [x, y, w, h] = motion.rect;
  const cols = Math.max(1, Math.floor(w / block)); const rows = Math.max(1, Math.floor(h / block));
  const step = fireStep(motion, seconds); const seed = motion.seed ?? 0;
  const lean = (hash(step * 7 + seed * 3) - 0.5) * 2;
  const out: Flame[] = [];
  for (let c = 0; c < cols; c += 1) {
    const u = cols === 1 ? 0 : (c / (cols - 1)) * 2 - 1;
    const tall = (1 - 0.55 * u * u) * (0.45 + 0.55 * hash(step * 31 + c * 17 + seed));
    const high = Math.max(1, Math.round(tall * rows));
    for (let r = 0; r < high; r += 1) {
      const up = r / rows;
      const shift = Math.round(lean * up * 1.4) * block;
      const px = x + c * block + shift;
      if (px < x || px + block > x + w) continue;
      out.push({ x: px, y: y + h - (r + 1) * block, size: block, heat: Math.max(0, (1 - r / high) * (1 - 0.35 * Math.abs(u))) });
    }
  }
  return out;
}

/** How brightly a fire lights the room round it at `seconds`, 0-1: jumping from step to step, never settling. */
export function castOf(motion: RoomMotion, seconds: number): number {
  const step = fireStep(motion, seconds); const seed = (motion.seed ?? 0) * 5;
  return 0.15 + 0.85 * (0.75 * hash(step * 11 + seed) + 0.25 * hash(Math.floor(step / 7) * 23 + seed));
}

/** A fire's colour at a heat: red at the tips, orange, yellow, near white at the heart. */
export function heatColour(heat: number): [number, number, number] {
  if (heat > 0.8) return [255, 238, 176];
  if (heat > 0.55) return [255, 196, 84];
  if (heat > 0.28) return [246, 128, 36];
  return [196, 62, 20];
}

/** A wing or a body of a moth: where, how wide, how tall. */
export interface Wing { x: number; y: number; w: number; h: number }

/**
 * A MOTH AT A LAMP (errata 387): round it and never settling, on two circles of unrelated periods, its wings open and
 * shut from one step to the next. It is what is moving in a room whose only light is a lamp. `amount` is how many.
 */
export function mothsAt(motion: RoomMotion, seconds: number, block: number): Wing[] {
  const [x, y, w, h] = motion.rect;
  const out: Wing[] = [];
  const step = Math.floor(seconds * 10);
  for (let n = 0; n < (motion.amount ?? 1); n += 1) {
    const s = hash((motion.seed ?? 0) + n * 37);
    const t = (step / 10) * (motion.rate ?? 0.3) * (1 + n * 0.23) + s;
    const mx = x + w / 2 + (0.34 * Math.sin(t * Math.PI * 2) + 0.12 * Math.sin((t * 3.7 + s) * Math.PI * 2)) * w;
    const my = y + h / 2 + (0.3 * Math.cos((t * 1.31 + s) * Math.PI * 2) + 0.16 * Math.sin((t * 4.3 + s * 5) * Math.PI * 2)) * h;
    const px = snap(mx, block); const py = snap(my, block);
    if ((step + n) % 2) out.push({ x: px - block, y: py - block, w: block, h: block }, { x: px + block, y: py - block, w: block, h: block }, { x: px, y: py, w: block, h: block });
    else out.push({ x: px, y: py - block, w: block, h: block * 2 });
  }
  return out;
}

/** How far a `scroll` has run, in whole rows, within its repeat: `rate` rows a second. */
export function scrollOffset(motion: RoomMotion, seconds: number, period: number): number {
  return Math.floor(seconds * (motion.rate ?? 8)) % period;
}

export const snap = (v: number, block: number) => Math.round(v / block) * block;

/** True when anything this room moves has changed between two instants at the room's tick. */
export function motionTicks(motions: readonly RoomMotion[] | undefined): boolean {
  return (motions?.length ?? 0) > 0;
}

/**
 * Draws a room's motion over its plate: after the plate and the object states, before the people. `plate` is the
 * picture the room is showing, in room pixels; `stars` is found on it once, by `findStars`.
 */
export class MotionLayer {
  private readonly stars = new Map<string, [number, number][]>();
  private readonly lit = new Map<string, HTMLCanvasElement | null>();
  private readonly pools = new Map<string, HTMLCanvasElement | null>();

  draw(ctx: CanvasRenderingContext2D, motions: readonly RoomMotion[], plate: CanvasImageSource | null,
    plateKey: string, seconds: number, block: number, shown: (motion: RoomMotion) => boolean): void {
    for (const motion of motions) {
      if (!shown(motion)) continue;
      const size = motion.block ?? block;
      if (motion.kind === 'smoke' || motion.kind === 'motes') {
        const puffs = motion.kind === 'smoke' ? smokeAt(motion, seconds, size) : motesAt(motion, seconds, size);
        const [r, g, b] = motion.colour ?? (motion.kind === 'smoke' ? [150, 150, 160] : [255, 220, 160]);
        for (const puff of puffs) {
          ctx.fillStyle = ['rgba(', r, ',', g, ',', b, ',', puff.alpha.toFixed(3), ')'].join('');
          ctx.fillRect(puff.x - puff.size / 2, puff.y - puff.size / 2, puff.size, puff.size);
          if (motion.kind !== 'smoke' || puff.size <= size) continue;
          // A puff is a little cloud, not a tile: its edges at half strength, one square out.
          ctx.fillStyle = ['rgba(', r, ',', g, ',', b, ',', (puff.alpha * 0.45).toFixed(3), ')'].join('');
          ctx.fillRect(puff.x - puff.size / 2 - size, puff.y - puff.size / 2 + size, size, puff.size - 2 * size);
          ctx.fillRect(puff.x + puff.size / 2, puff.y - puff.size / 2 + size, size, puff.size - 2 * size);
          ctx.fillRect(puff.x - puff.size / 2 + size, puff.y - puff.size / 2 - size, puff.size - 2 * size, size);
        }
        continue;
      }
      if (motion.kind === 'moth') {
        const [r, g, b] = motion.colour ?? [232, 214, 176];
        ctx.fillStyle = ['rgb(', r, ',', g, ',', b, ')'].join('');
        for (const wing of mothsAt(motion, seconds, motion.block ?? 3)) ctx.fillRect(wing.x, wing.y, wing.w, wing.h);
        continue;
      }
      if (!plate) continue;
      const [x, y, w, h] = motion.rect;
      if (motion.kind === 'fire') {
        const hung = motion.on ? motions.find((one) => one.id === motion.on && one.kind === 'sway') : undefined;
        const swing = hung ? swayShift(hung, y + h / 2, seconds) : 0;
        // THE LIGHT IT THROWS: the plate's own pixels round it, added to themselves and warmed, so the boards and the
        // floor catch the fire. Never a fog laid over them (errata 54).
        if (motion.cast) {
          const key = `${plateKey}|${motion.id}`;
          let pool = this.pools.get(key);
          if (pool === undefined) {
            pool = firelit(plate, x + w / 2, y + h / 2, motion.cast);
            this.pools.set(key, pool);
          }
          if (pool) {
            ctx.save();
            ctx.globalCompositeOperation = 'lighter';
            ctx.globalAlpha = Math.min(1, (motion.castAmount ?? 0.6) * castOf(motion, seconds));
            ctx.drawImage(pool, Math.round(x + w / 2 - motion.cast) + swing, Math.round(y + h / 2 - motion.cast));
            ctx.restore();
          }
        }
        for (const flame of fireAt(motion, seconds, motion.block ?? 3)) {
          const [r, g, b] = heatColour(flame.heat);
          ctx.fillStyle = ['rgb(', r, ',', g, ',', b, ')'].join('');
          ctx.fillRect(flame.x + swing, flame.y, flame.size, flame.size);
        }
        continue;
      }
      if (motion.kind === 'shimmer' || motion.kind === 'sway') {
        // Water moves in bands of the room's pixel; a hanging thing turns row by row about its hook.
        const step = motion.kind === 'shimmer' ? size : 1;
        // Rows that move by the same amount are one draw: a long bell rope is a handful of draws, not hundreds.
        let from = y; let shiftFrom = Number.NaN;
        const flush = (to: number) => {
          if (shiftFrom && to > from) ctx.drawImage(plate, x, from, w, to - from, x + shiftFrom, from, w, to - from);
        };
        for (let row = y; row < y + h; row += step) {
          const shift = motion.kind === 'shimmer' ? shimmerShift(motion, row, seconds, size) : swayShift(motion, row, seconds);
          if (shift === shiftFrom) continue;
          flush(row);
          from = row; shiftFrom = shift;
        }
        flush(y + h);
        continue;
      }
      if (motion.kind === 'scroll') {
        // A pattern that runs along itself: a barber's pole turning, a fall of water. `amount` is the pattern's repeat
        // in rows; the rect is drawn from itself shifted by `scrollOffset` rows, wrapping by that repeat.
        const period = Math.min(h, Math.max(1, motion.amount ?? h));
        const off = scrollOffset(motion, seconds, period);
        // The rect is filled with its first `period` rows, repeated and run along by `off`: one repeat of the pattern
        // drawn again and again, so the pattern never tears where it wraps.
        const sign = motion.hinge === 'top' ? -1 : 1;   // 'top' runs downward, as water falls; otherwise up the pole
        for (let d = 0; d < h;) {
          const src = (((d + sign * off) % period) + period) % period;
          const rows = Math.min(period - src, h - d);
          ctx.drawImage(plate, x, y + src, w, rows, x, y + d, w, rows);
          d += rows;
        }
        continue;
      }
      if (motion.kind === 'glow') {
        // The plate's own lit pixels in the rect, and only those: the glass, the flame, the light on the frame. Read
        // once per plate and kept. Brightened by adding them to themselves, dimmed by multiplying them by themselves,
        // so it is the painted light that swells and sinks, never a new light laid over the wall.
        const key = `${plateKey}|${motion.id}`;
        let lit = this.lit.get(key);
        if (lit === undefined) {
          lit = litPixels(plate, motion.rect);
          this.lit.set(key, lit);
        }
        if (!lit) continue;
        const v = glowOf(motion, seconds);
        const amount = motion.amount ?? 0.4;
        ctx.save();
        ctx.globalCompositeOperation = v > 0 ? 'lighter' : 'multiply';
        ctx.globalAlpha = Math.min(1, amount * Math.abs(v) * (v > 0 ? 1 : 0.7));
        ctx.drawImage(lit, x, y);
        if (motion.halo && v > 0) {
          const cx = x + w / 2; const cy = y + h / 2;
          const glow = ctx.createRadialGradient(cx, cy, 0, cx, cy, motion.halo);
          const warm = (alpha: number) => ['rgba(255,178,92,', alpha.toFixed(3), ')'].join('');
          glow.addColorStop(0, warm(0.16 * amount * v));
          glow.addColorStop(1, warm(0));
          ctx.globalCompositeOperation = 'lighter';
          ctx.globalAlpha = 1;
          ctx.fillStyle = glow;
          ctx.fillRect(cx - motion.halo, cy - motion.halo, motion.halo * 2, motion.halo * 2);
        }
        ctx.restore();
        continue;
      }
      if (motion.kind === 'twinkle') {
        const key = `${plateKey}|${motion.id}`;
        let stars = this.stars.get(key);
        if (!stars) {
          stars = findStars(plate, motion.rect, motion.amount ?? 40);
          if (!stars.length) continue;
          this.stars.set(key, stars);
        }
        const rate = motion.rate ?? 0.2;
        ctx.save();
        for (const [index, [sx, sy]] of stars.entries()) {
          const level = twinkleOf(index, seconds, rate);
          if (level === 0.5) continue;
          if (level === 1) {
            ctx.globalCompositeOperation = 'lighter';
            ctx.globalAlpha = 0.6;
            ctx.drawImage(plate, sx - size, sy - size, size * 2, size * 2, sx - size, sy - size, size * 2, size * 2);
          } else {
            // Gone for a moment: the sky beside it laid over it.
            ctx.globalCompositeOperation = 'source-over';
            ctx.globalAlpha = 0.85;
            ctx.drawImage(plate, sx - size * 3, sy - size, size * 2, size * 2, sx - size, sy - size, size * 2, size * 2);
          }
        }
        ctx.restore();
      }
    }
  }
}

/** True for a pixel lit warm by a flame: bright, and red well above blue. Exported so a test can hold the rule. */
export const litWarm = (r: number, g: number, b: number) => r > 120 && g > 70 && r - b > 60 && r * 0.3 + g * 0.59 + b * 0.11 > 80;

/** A rect of the plate with only its warm-lit pixels kept, everything else clear. Read once per plate and kept. */
export function litPixels(plate: CanvasImageSource, rect: [number, number, number, number]): HTMLCanvasElement | null {
  if (typeof document === 'undefined') return null;
  const [x, y, w, h] = rect;
  const canvas = document.createElement('canvas');
  canvas.width = w; canvas.height = h;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) return null;
  ctx.drawImage(plate, x, y, w, h, 0, 0, w, h);
  const image = ctx.getImageData(0, 0, w, h);
  const data = image.data;
  let kept = 0;
  for (let i = 0; i < data.length; i += 4) {
    if (litWarm(data[i]!, data[i + 1]!, data[i + 2]!)) kept += 1;
    else data[i + 3] = 0;
  }
  if (kept === 0) return null;
  ctx.putImageData(image, 0, 0);
  return canvas;
}

/** The plate round a fire, warmed, fading to nothing at `radius`: what its light falls on. Made once per plate and kept. */
export function firelit(plate: CanvasImageSource, cx: number, cy: number, radius: number): HTMLCanvasElement | null {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = radius * 2; canvas.height = radius * 2;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  ctx.drawImage(plate, Math.round(radius - cx), Math.round(radius - cy));
  // A little of the fire's own colour on the dark boards too, so what is nearly black still catches it.
  ctx.globalCompositeOperation = 'lighter';
  ctx.fillStyle = 'rgb(46,20,4)';
  ctx.fillRect(0, 0, radius * 2, radius * 2);
  ctx.globalCompositeOperation = 'multiply';
  ctx.fillStyle = 'rgb(255,190,110)';
  ctx.fillRect(0, 0, radius * 2, radius * 2);
  ctx.globalCompositeOperation = 'destination-in';
  const fall = ctx.createRadialGradient(radius, radius, 0, radius, radius, radius);
  fall.addColorStop(0, 'rgba(0,0,0,1)');
  fall.addColorStop(0.45, 'rgba(0,0,0,0.5)');
  fall.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = fall;
  ctx.fillRect(0, 0, radius * 2, radius * 2);
  return canvas;
}

/** The brightest small points in a rect of the plate: its stars. Read once per plate and kept. */
export function findStars(plate: CanvasImageSource, rect: [number, number, number, number], most: number): [number, number][] {
  if (typeof document === 'undefined') return [];
  const [x, y, w, h] = rect;
  const canvas = document.createElement('canvas');
  canvas.width = w; canvas.height = h;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) return [];
  ctx.drawImage(plate, x, y, w, h, 0, 0, w, h);
  const data = ctx.getImageData(0, 0, w, h).data;
  const lum = (i: number) => (data[i]! * 0.3 + data[i + 1]! * 0.59 + data[i + 2]! * 0.11);
  const found: [number, number, number][] = [];
  for (let row = 2; row < h - 2; row += 2) {
    for (let col = 2; col < w - 2; col += 2) {
      const at = (row * w + col) * 4;
      const here = lum(at);
      if (here < 120) continue;
      // A star: bright, with dark sky round it.
      const round = (lum(at - 8) + lum(at + 8) + lum(at - w * 8) + lum(at + w * 8)) / 4;
      if (here - round > 50) found.push([x + col, y + row, here]);
    }
  }
  found.sort((a, b) => b[2] - a[2]);
  const kept: [number, number][] = [];
  for (const [sx, sy] of found) {
    if (kept.some(([kx, ky]) => Math.abs(kx - sx) < 12 && Math.abs(ky - sy) < 12)) continue;
    kept.push([sx, sy]);
    if (kept.length >= most) break;
  }
  return kept;
}
