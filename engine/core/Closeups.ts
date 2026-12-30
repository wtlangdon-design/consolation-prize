import type { RoomCloseup } from './types.ts';
import type { Utterance } from './DialoguePerformance.ts';

/**
 * A CLOSE-UP INSIDE A SCENE (errata 417). The cut-aways' close-up belongs to
 * a scene somewhere else; this one belongs to a line said in the room he is
 * standing in. The picture is held, silent, for `lead` seconds before the
 * line, the view creeping in; then the game cuts back to the room for the
 * line, or, where it `stays`, the line is said over the picture. Which line,
 * in which room, is content (content/cutaways.json) and nothing here names it.
 */
export function closeupFor(closeups: readonly RoomCloseup[], room: string,
                           spoken: { speaker: string | null; line: string }): RoomCloseup | null {
  return closeups.find((one) => one.room === room && one.speaker === spoken.speaker && one.line === spoken.line) ?? null;
}

/** The line with its close-up staged: the silent beat first, then the line, over the picture only if it stays. */
export function withCloseup<T extends Utterance>(one: RoomCloseup, spoken: T): Utterance[] {
  return [
    { speaker: spoken.speaker, line: spoken.line, silent: true, rest: one.lead, closeup: one.id, ...(one.cue ? { cue: one.cue } : {}) },
    { ...spoken, ...(one.stays ? { closeup: one.id } : {}) },
  ];
}

/** Every line of an exchange, those with a close-up staged. `ready` is whether its picture has arrived: without it the line is only said. */
export function withCloseups(closeups: readonly RoomCloseup[], room: string, lines: readonly Utterance[],
                             ready: (one: RoomCloseup) => boolean): Utterance[] {
  return lines.flatMap((spoken) => {
    const one = spoken.silent ? null : closeupFor(closeups, room, spoken);
    return one && ready(one) ? withCloseup(one, spoken) : [spoken];
  });
}
