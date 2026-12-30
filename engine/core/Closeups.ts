import type { CloseupPart, RoomCloseup } from './types.ts';
import type { Utterance } from './DialoguePerformance.ts';

/**
 * A CLOSE-UP INSIDE A SCENE (errata 417). The cut-aways' close-up belongs to
 * a scene somewhere else; this one belongs to lines said in the room he is
 * standing in. The picture is held, silent, for `lead` seconds before the
 * first of them; then each line is said over the picture, or back in the
 * room. Which lines, in which room, is content (content/cutaways.json) and
 * nothing here names them.
 */
export interface CloseupLine { one: RoomCloseup; index: number }

export function closeupFor(closeups: readonly RoomCloseup[], room: string,
                           spoken: { speaker: string | null; line: string }): CloseupLine | null {
  for (const one of closeups) {
    if (one.room !== room) continue;
    const index = one.lines.findIndex((each) => each.speaker === spoken.speaker && each.line === spoken.line);
    if (index >= 0) return { one, index };
  }
  return null;
}

/** Every picture a close-up is made of: it is shown only when all of them are here. */
export function closeupImages(one: RoomCloseup): string[] {
  return [...new Set([one.image, ...one.parts.flatMap((part) => part.frames)])].filter((path) => path !== '');
}

/** The line with its close-up staged: before the first, the silent beat; then the line, over the picture if it is said there. */
export function withCloseup<T extends Utterance>({ one, index }: CloseupLine, spoken: T): Utterance[] {
  const over = one.lines[index]!.say !== undefined;
  return [
    ...(index === 0 ? [{ speaker: spoken.speaker, line: spoken.line, silent: true, rest: one.lead, closeup: one.id,
      ...(one.cue ? { cue: one.cue } : {}) }] : []),
    { ...spoken, ...(over ? { closeup: one.id } : {}) },
  ];
}

/** Every line of an exchange, those with a close-up staged. `ready` is whether its pictures have arrived: without them the line is only said. */
export function withCloseups(closeups: readonly RoomCloseup[], room: string, lines: readonly Utterance[],
                             ready: (one: RoomCloseup) => boolean): Utterance[] {
  return lines.flatMap((spoken) => {
    const found = spoken.silent ? null : closeupFor(closeups, room, spoken);
    return found && ready(found.one) ? withCloseup(found, spoken) : [spoken];
  });
}

/**
 * Which frame of a part is up, or null for the bare picture. `since` is how
 * long the picture has been up; `speaking` is who is mid-line, or null.
 */
export function partFrame(part: CloseupPart, since: number, speaking: string | null): string | null {
  if (part.kind === 'blink') {
    const t = since - (part.first ?? 0);
    return t >= 0 && t % (part.every ?? 4) < part.hold ? part.frames[0] ?? null : null;
  }
  if (part.kind === 'talk' && (speaking === null || speaking !== part.who)) return null;
  return part.frames[Math.floor(since / part.hold) % part.frames.length] || null;
}
