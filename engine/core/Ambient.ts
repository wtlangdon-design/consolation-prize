import type { AmbientExit, AmbientFile, Condition } from './types.ts';
import { departureAt, walkDuration, type DeparturePose, type HeightAt } from './Departure.ts';
import type { GameState } from './GameState.ts';

export interface FiredBark {
  npc: AmbientFile;
  line: string;
  /** A bark two people say (AmbientFile.barkExchange): every line, in order, `line` the first. */
  exchange?: { speaker: string; line: string }[];
  /** A bark that is played, not said (AmbientFile.barkCues): the sound cue to fire. */
  cue?: string;
}

/**
 * Ambient barks: the town appearing to pay attention to the player.
 *
 * Doc 07's rules, implemented literally. Barks fire on approach rather than
 * on click. One bark per reputation state per character, and once it has
 * fired it does not fire again in that state -- the town is not a soundboard.
 */
/**
 * How wide a character is to click, as a fraction of his DRAWN height.
 *
 * IT WAS A FLAT 8 AND IT WAS THE 320-ERA NUMBER. A figure was about 40 rows
 * tall then, so a 16px box was 40% of his height and about the width of a man.
 * The zones are 263/240/222 now and the constant was never multiplied -- so
 * every ambient character in the game had a SIXTEEN PIXEL hit box against a
 * 240px figure, 7% of his width. They were not unclickable in principle; they
 * were unclickable in practice, and doc 07 has eighteen of them.
 *
 * 8/40 = 0.2, so at 240 this gives 48 -- which is exactly x6, and that matters:
 * the mechanical migration and the proportional rule agree today, so storing
 * the ratio does not re-choose the number, it records where the number came
 * from. "Multiplied, not re-chosen" is honoured either way.
 *
 * THE REASON TO STORE THE RATIO IS DEPTH, NOT THE NEXT ZONE CHANGE. Drawn
 * height already varies inside one room -- 222 at the back of Room 1's band
 * against 98 up the road -- so a fixed 48 would be a 96px box on a man drawn 98
 * tall, wider than he is tall, swallowing whatever stood beside him. The
 * ambient three sit at fixed positions so it would not bite today; the mover
 * hit path crosses depth by definition and is built on top of this.
 */
const NPC_HALF_WIDTH = 0.2;

/** A character walking out (AmbientFile.exit), where he is this frame. */
export interface Departing {
  npc: AmbientFile;
  exit: AmbientExit;
  pose: DeparturePose;
}

/**
 * Whether a person's own conditions place him in this room: the placement's
 * `when` there if it declares one, else the file's `when` with its `whenAny`
 * (AmbientFile.whenAny).
 * The one reading of it, so the scene, the tests and the probe cannot differ.
 */
/**
 * How far a figure's drawn frame reaches below its feet (`sprite.footRow`):
 * the frame's rows under the foot row, at the size it is drawn. 0 for a figure
 * standing on its frame's last row. The renderer and the staging checks place
 * a frame with this, so they agree on where every pixel lands (errata 201).
 */
export function drawnBelowFeet(frameHeight: number, drawnHeight: number, footRow?: number): number {
  if (footRow === undefined) return 0;
  return Math.round(((frameHeight - 1 - footRow) * drawnHeight) / frameHeight);
}

export function ambientHere(npc: AmbientFile, roomId: string, test: (when?: Condition) => boolean): boolean {
  const placed = npc.placements?.[roomId]?.when;
  if (placed !== undefined) return test(placed);
  return test(npc.when) && (!npc.whenAny?.length || npc.whenAny.some((one) => test(one)));
}

/**
 * THE FIGURE WHO SAYS `speaker`'s LINES, among those present: his own id
 * first, else a figure that speaks as him (AmbientFile.speaksAs; errata 131
 * C). The one reading of it, so the renderer, the scene and the tests agree.
 */
/**
 * WHICH BREAK IS PLAYING, AND WHICH CYCLE IT BELONGS TO, for a figure whose breaks come every `every` seconds.
 * Pure in the clock: the cycle number picks the break, the time into the cycle picks the step (0.34 s a frame).
 */
export function breakAt(clock: number, every: number, phase: number, lengths: readonly number[]):
  { index: number; step: number; cycle: number } | null {
  if (lengths.length === 0) return null;
  const t = clock + phase * every;
  const cycle = Math.floor(t / every);
  const into = t - cycle * every;
  const step = Math.floor(into / 0.34);
  const index = Math.abs(cycle * 2654435761) % lengths.length;
  return step < (lengths[index] ?? 0) ? { index, step, cycle } : null;
}

/**
 * THE KEY A SPOKEN BREAK IS SAID ONCE UNDER: the figure and the cycle (errata 222). It was the wall-clock second,
 * and a break's first frame lasts 0.34 s, so a first frame that straddled a second boundary said the line twice,
 * about 90 ms apart -- the pie woman's "Pie, Mr. Grubb. On the house." three times in one pass.
 */
/**
 * THE SAME LINE IS NOT SAID TWICE ON ONE WALK PAST (errata 242). A figure whose break shouts says her line for Thad's
 * reputation on a timer, and says the same line once to his face the first time he passes in that reputation. The two
 * are separate clocks, so now and then they landed seconds apart and the line came out twice running (the whole game
 * played, 2026-11-09: three times). Whichever comes second inside `within` seconds is not shown; a different line, or
 * the same one later, is.
 */
/** How far nearer than a thing's base a person's feet must stand to be in front of it, in room pixels (errata 330). */
const IN_FRONT = 10;

export class SaidLately {
  private readonly last = new Map<string, { line: string; at: number }>();

  /** True if `speaker` may say `line` now, and it is then counted as said; false if she said it under `within` seconds ago. */
  allow(speaker: string, line: string, now: number, within = 60): boolean {
    const before = this.last.get(speaker);
    if (before && before.line === line && now - before.at < within) return false;
    this.last.set(speaker, { line, at: now });
    return true;
  }
}

export function spokenBreakKey(npcId: string, playing: { cycle: number }): string {
  return npcId + ':' + String(playing.cycle);
}

export function figureSpeaking(present: readonly AmbientFile[], speaker: string | null): AmbientFile | undefined {
  if (speaker === null) return undefined;
  return present.find((npc) => npc.id === speaker) ?? present.find((npc) => npc.speaksAs === speaker);
}

/** How long a figure stirs after a cue it stirs on (AmbientFile.stirsOn), in seconds. */
export const STIR_SECONDS = 3;

export class AmbientLayer {
  private readonly fired = new Set<string>();
  /** Who was present last frame, in which room: how a departure is noticed. */
  private seen = new Map<string, AmbientFile>();
  private seenRoom: string | null = null;
  private departures: { npc: AmbientFile; exit: AmbientExit; startedAt: number }[] = [];
  /** Figures with an acted beat of theirs still to play: they do not walk out yet (see `present`). */
  holdLeavers: ReadonlySet<string> = new Set();
  /** Lines are still being said: nobody begins to fade out of the scene that sends him away (errata 246). */
  holdFades = false;
  /** Set by the scene: nobody sets off on his rounds (AmbientFile.rounds) while anything is being said or done. */
  holdRounds = false;
  /** Set by the scene: where the player stands, so nobody walks off as he is walked up to. */
  playerAt: { x: number; y: number } | null = null;
  /** The rounds being walked, and when each man next sets off. */
  private walking = new Map<string, { npc: AmbientFile; exit: AmbientExit; startedAt: number; calledBack: boolean }>();
  private nextRound = new Map<string, number>();

  /** Whoever's condition has just ended and who has a walk out he has not started: the figures `holdLeavers` can keep. */
  get leaving(): AmbientFile[] {
    if (this.latched === null || this.latchedRoom !== this.state.room.id) return [];
    const live = new Set(this.live.map((npc) => npc.id));
    return [...this.latched.values()].filter((npc) => npc.exit && !live.has(npc.id)
      && !this.departures.some((one) => one.npc.id === npc.id));
  }
  /** Figures walking IN (AmbientFile.arrive), latched as present when they arrive. */
  private arrivals: { npc: AmbientFile; exit: AmbientExit; startedAt: number }[] = [];
  private clock = 0;

  /** Who was in the room when Thad arrived in it. See `present`. */
  private latched: Map<string, AmbientFile> | null = null;
  private latchedRoom: string | null = null;
  /** Figures fading out (AmbientFile.leaves): id to when the fade began. */
  private fadings = new Map<string, number>();
  /** The `leaves` cues owed: sounded once the figure has gone. */
  private cuesOwed: string[] = [];
  private readonly cued = new Set<string>();
  /** Who has said a line of his run (AmbientFile.barkRun) this visit: one a visit. */
  private readonly ranThisVisit = new Set<string>();
  /** When a cue last fired, by id, for the figures that stir on it. */
  private stirredAt = new Map<string, number>();

  private readonly state: GameState;

  // A plain field rather than a parameter property, so node's type stripping
  // can load this module and a test can drive the layer without a browser.
  constructor(state: GameState) {
    this.state = state;
  }

  /** Thad has arrived in a room (or a save has put him there): who is here is decided afresh. */
  arrived(): void {
    this.latched = null;
    this.fadings.clear();
    this.cued.clear();
    this.ranThisVisit.clear();
    this.summoned.clear();
  }

  /**
   * Ambient characters in the current room.
   *
   * NOBODY POPS IN OR OUT OF VIEW (Tyler, 2026-11-01: "it would bother me
   * immensely to have a character just disappear"). Who is here is decided
   * when Thad arrives. A character whose condition stops holding while he
   * watches walks out if he has an `exit`, and otherwise stays until Thad
   * leaves -- the judges after Duel Two, who have no walk. One whose condition
   * starts holding while he watches is there next time he comes in.
   */
  get present(): AmbientFile[] {
    const live = this.live;
    const room = this.state.room.id;
    if (this.latched === null || this.latchedRoom !== room) {
      this.latchedRoom = room;
      this.latched = new Map(live.map((npc) => [npc.id, npc]));
    }
    // ONE THE PLAYER PUTS THERE (AmbientFile.setDown; errata 238): the hen Thad sets at the hole's mouth is there
    // the moment he sets her down, and from then on she is one who was here.
    for (const npc of live) if (npc.setDown && !this.latched!.has(npc.id)) this.latched!.set(npc.id, npc);
    const out = live.filter((npc) => this.latched!.has(npc.id));
    // Whoever somebody live stands in for (AmbientFile.standsInFor) has not stayed behind: she is the one walking.
    const replaced = new Set(live.map((npc) => npc.standsInFor).filter((id): id is string => id !== undefined));
    for (const [id, npc] of this.latched) {
      if (out.some((one) => one.id === id) || replaced.has(id)) continue;
      // HE ACTS HIS PART, THEN GOES (doc 54 A5: "The raccoon emerges, gives Thad one look of complete
      // contempt, and leaves at a walk"). While an acted beat of his is still to play in what sent him
      // away, a figure with a walk out stays; he walks when his last beat is over.
      if (npc.exit) {
        if (this.holdLeavers.has(id) && !this.departures.some((one) => one.npc.id === id)) out.push(npc);
        continue;
      }
      // ONE WHO FADES (AmbientFile.leaves) is drawn until the fade is over.
      if (npc.leaves) {
        const began = this.fadings.get(id);
        if (began !== undefined && this.clock - began >= npc.leaves.fade) continue;
      }
      // IN THE SHEET THE FLAGS NOW CHOOSE (AmbientFile.spriteWhen; errata 238), not the one he arrived in: the raccoon
      // who came halfway out while Thad watched goes under the coat halfway out, not sitting, and the séance that
      // ends as the lamp comes up is drawn lit as it goes.
      out.push(this.dressed(this.state.content.ambient.get(id) ?? npc, room));
    }
    return out;
  }

  /** How opaque a figure is drawn: 1, or less while it fades out (AmbientFile.leaves). */
  opacity(id: string): number {
    const began = this.fadings.get(id);
    const npc = this.latched?.get(id);
    if (began === undefined || !npc?.leaves) return 1;
    return Math.max(0, 1 - (this.clock - began) / Math.max(0.01, npc.leaves.fade));
  }

  /** The cues owed by figures that have finished leaving, once each. The scene sounds them. */
  takeCues(): string[] {
    const out = this.cuesOwed;
    this.cuesOwed = [];
    return out;
  }

  /** A cue has fired: figures that stir on it (AmbientFile.stirsOn) stir. */
  heard(cue: string): void {
    this.stirredAt.set(cue, this.clock);
  }

  /** Whether this figure is stirring now, and for how long it has been. */
  stirring(npc: AmbientFile): number | null {
    for (const cue of npc.stirsOn ?? []) {
      const at = this.stirredAt.get(cue);
      if (at !== undefined && this.clock - at < STIR_SECONDS) return this.clock - at;
    }
    return null;
  }

  /** Who the conditions place here right now. */
  private get live(): AmbientFile[] {
    const ids = this.state.room.ambient ?? [];
    const roomId = this.state.room.id;
    const here = ids
      .map((id) => this.state.content.ambient.get(id))
      .filter((npc): npc is AmbientFile => npc !== undefined)
      // PRESENT ONLY WHILE THEIR CONDITION HOLDS, the room's placement first -- or called out of the wings (`summon`).
      .filter((npc) => ambientHere(npc, roomId, (when) => this.state.flags.test(when))
        || (this.summoned.has(npc.id) && this.summonedRoom === roomId))
      .map((npc) => this.dressed(npc, roomId));
    // THE SAME PERSON SOMEWHERE ELSE (AmbientFile.standsInFor): the one she stands in for is not here while she is.
    const replaced = new Set(here.map((npc) => npc.standsInFor).filter((id): id is string => id !== undefined));
    return replaced.size ? here.filter((npc) => !replaced.has(npc.id)) : here;
  }

  /** Called out of the wings this visit (AmbientExit.onAct). Not kept: the flags the scene writes take over. */
  private readonly summoned = new Set<string>();
  private summonedRoom: string | null = null;

  /** Figures of this room who are not here and come in when a direction of theirs is reached (AmbientExit.onAct). */
  get wings(): AmbientFile[] {
    const roomId = this.state.room.id;
    const here = new Set(this.present.map((npc) => npc.id));
    return (this.state.room.ambient ?? [])
      .map((id) => this.state.content.ambient.get(id))
      .filter((npc): npc is AmbientFile => npc !== undefined && npc.arrive?.onAct === true && !here.has(npc.id))
      .map((npc) => this.dressed(npc, roomId));
  }

  /** Her direction has come up: she comes in. True while she is still on her way. */
  summon(id: string): boolean {
    if (!this.wings.some((npc) => npc.id === id)) return false;
    this.summoned.add(id);
    this.summonedRoom = this.state.room.id;
    return true;
  }

  /** A figure as he is drawn in this room now: the sheet the flags choose, and the room's own placement. */
  private dressed(file: AmbientFile, roomId: string): AmbientFile {
    return [file]
      // ANOTHER SHEET WHILE A CONDITION HOLDS (AmbientFile.spriteWhen; errata 197): Fanshawe turned to his
      // guest while the dinner is laid. The first whose condition holds is drawn instead.
      .map((npc) => {
        const variant = npc.spriteWhen?.find((one) => this.state.flags.test(one.when));
        return variant && npc.sprite ? { ...npc, sprite: { ...npc.sprite, ...variant.sprite } } : npc;
      })
      // A PER-ROOM PLACEMENT WINS over the file's own x,y in that room (doc 36
      // Q117): the same dog, standing where THIS plate has ground for him.
      .map((npc) => {
        const placed = npc.placements?.[roomId];
        return placed
          ? {
            ...npc,
            x: placed.x,
            y: placed.y,
            zone: placed.zone ?? npc.zone,
            // A PER-ROOM PLANE TOO, and for the same reason as the
            // position: the plate she is standing on is not the one her
            // file was written against.
            clipPlane: placed.clipPlane ?? npc.clipPlane,
            // AND THE ART, where the room supplies its own: a recast
            // character against a replacement plate is a different
            // picture, and the shipping room keeps the one it shipped.
            sprite: placed.sprite ?? npc.sprite,
            posture: placed.posture ?? npc.posture,
            walkTo: placed.walkTo ?? npc.walkTo,
            tree: placed.tree ?? npc.tree,
            // AND WHAT HE SAYS HERE, where the room says otherwise: the dog's
            // owner, found and standing beside his dog, asks nobody whether
            // they have seen one (doc 07 #18; errata 110).
            barks: placed.barks ?? npc.barks,
          }
          : npc;
      })[0]!;
  }

  /**
   * NOTICES WHO HAS JUST GONE. Called once a frame by the scene. A character
   * present last frame and absent now, in the same room, with an `exit`,
   * starts walking it; arriving in a room notices nothing, so a man who left
   * while Thad was away is simply not there. True while anyone is walking.
   */
  noteDepartures(now: number): boolean {
    this.clock = now;
    const room = this.state.room.id;
    const present = new Map(this.present.map((npc) => [npc.id, npc]));
    if (room !== this.seenRoom) {
      this.seenRoom = room;
      this.departures = [];
      this.arrivals = [];
      this.walking.clear();
      this.nextRound.clear();
      this.fadings.clear();
      this.cued.clear();
    } else {
      // ONE WHOSE CONDITION HAS ENDED AND WHO HAS NO WALK fades (AmbientFile.leaves).
      const liveIds = new Set(this.live.map((npc) => npc.id));
      for (const [id, npc] of this.latched ?? new Map<string, AmbientFile>()) {
        if (!npc.leaves || npc.exit || liveIds.has(id)) continue;
        const began = this.fadings.get(id);
        // The Colonel thanks Thad for pushing him out of his own door, and goes when he has said it.
        if (began === undefined && this.holdFades) continue;
        if (began === undefined) this.fadings.set(id, now);
        else if (now - began >= npc.leaves.fade && npc.leaves.cue && !this.cued.has(id)) {
          this.cuesOwed.push(npc.leaves.cue);
          this.cued.add(id);
        }
      }
      // ONE WHO COMES IN WHILE THAD WATCHES walks in (AmbientFile.arrive),
      // and is latched present when he reaches his place.
      for (const npc of this.live) {
        if (!npc.arrive || present.has(npc.id) || this.arrivals.some((one) => one.npc.id === npc.id)) continue;
        // Not while the lines that sent him are still being said (AmbientExit.afterLines): the same wait a fader keeps.
        if (npc.arrive.afterLines && this.holdFades) continue;
        this.arrivals.push({ npc, exit: { ...npc.arrive, path: [...npc.arrive.path, [npc.x, npc.y]] }, startedAt: now });
      }
      for (const one of this.arrivals) {
        if (departureAt(one.exit, now - one.startedAt).done && this.latched) this.latched.set(one.npc.id, one.npc);
      }
      this.arrivals = this.arrivals.filter((one) => !departureAt(one.exit, now - one.startedAt).done);
      for (const [id, npc] of this.seen) {
        const exit = npc.exit;
        if (!present.has(id) && exit && !this.departures.some((one) => one.npc.id === id)) {
          // FROM WHERE HE STOOD: the path is the way to the door, and its
          // first leg starts at his own feet.
          this.departures.push({ npc, exit: { ...exit, path: [[npc.x, npc.y], ...exit.path] }, startedAt: now });
        }
      }
    }
    this.noteRounds(now, present);
    this.seen = present;
    // A walker who went out by a door stays on the list, not drawn, until it has shut behind him.
    this.departures = this.departures.filter((one) => !departureAt(one.exit, now - one.startedAt).done
      || (one.exit.door !== undefined && now - one.startedAt < walkDuration(one.exit) + one.exit.door.linger));
    const fading = [...this.fadings].some(([id, began]) => now - began < (this.latched?.get(id)?.leaves?.fade ?? 0) + 0.1);
    const stirring = [...this.stirredAt.values()].some((at) => now - at < STIR_SECONDS + 0.1);
    return this.departures.length > 0 || this.arrivals.length > 0 || this.walking.size > 0 || fading || stirring
      || this.present.some((npc) => npc.loop);
  }

  /** Who sets off on his rounds this frame, and who is back from them (AmbientFile.rounds; errata 383). */
  private noteRounds(now: number, present: Map<string, AmbientFile>): void {
    for (const [id, one] of this.walking) {
      if (!present.has(id)) this.walking.delete(id);
      else if (departureAt(one.exit, now - one.startedAt, this.manAt(one.npc)).done) {
        this.walking.delete(id);
        this.nextRound.set(id, now + (one.npc.rounds?.every ?? 0));
      }
    }
    for (const npc of present.values()) {
      const rounds = npc.rounds;
      if (!rounds || this.walking.has(npc.id)) continue;
      // The first is sooner: a man on his rounds is seen on them by whoever has just come in.
      const due = this.nextRound.get(npc.id) ?? now + rounds.every * 0.25;
      this.nextRound.set(npc.id, due);
      const near = this.playerAt !== null && Math.abs(this.playerAt.x - npc.x) < rounds.clearOf;
      if (now < due || this.holdRounds || near) continue;
      const back = rounds.path.slice(0, -1).reverse();
      const path: [number, number][] = [[npc.x, npc.y], ...rounds.path, ...back, [npc.x, npc.y]];
      this.walking.set(npc.id, { npc, exit: { ...rounds, path }, startedAt: now, calledBack: false });
    }
  }

  /** Whether he is away from his place, on his rounds. */
  onRounds(id: string | undefined): boolean {
    return id !== undefined && this.walking.has(id);
  }

  /** Spoken to on his rounds: he turns where he is and comes straight back to his place. */
  callBack(id: string): void {
    const one = this.walking.get(id);
    if (!one || one.calledBack) return;
    const pose = departureAt(one.exit, this.clock - one.startedAt, this.manAt(one.npc));
    one.exit = { ...one.exit, path: [[pose.x, pose.y], [one.npc.x, one.npc.y]] };
    one.startedAt = this.clock;
    one.calledBack = true;
  }

  /** Where his feet are this frame: his place, or where his rounds have taken him. */
  private feetOf(npc: AmbientFile): { x: number; y: number } {
    const one = this.walking.get(npc.id);
    return one ? departureAt(one.exit, this.clock - one.startedAt, this.manAt(npc)) : npc;
  }

  /** The doors standing open this frame: one a walker is going out by, or has just gone through. */
  get openDoors(): NonNullable<AmbientExit['door']>[] {
    const out: NonNullable<AmbientExit['door']>[] = [];
    for (const { npc, exit, startedAt } of this.departures) {
      const door = exit.door;
      if (!door) continue;
      const pose = departureAt(exit, this.clock - startedAt, this.manAt(npc));
      const [ex, ey] = exit.path[exit.path.length - 1]!;
      if (pose.done || Math.hypot(pose.x - ex, pose.y - ey) <= door.within) out.push(door);
    }
    return out;
  }

  /** A man's drawn height at a floor point, for this figure (his stature): what a stride is measured against. */
  private manAt(npc: AmbientFile): HeightAt {
    const stature = npc.sprite?.stature ?? 1;
    return (x, y, declared) => (declared ?? this.state.stagedHeightAt(x, y) ?? 0) * stature;
  }

  /** Everyone walking out this frame, and everyone walking a loop, and where. */
  get departing(): Departing[] {
    const out: Departing[] = [...this.departures, ...this.arrivals, ...this.walking.values()].map(({ npc, exit, startedAt }) => ({
      npc, exit, pose: departureAt(exit, this.clock - startedAt, this.manAt(npc)),
    })).filter((one) => !one.pose.done);
    for (const npc of this.present) {
      const pose = loopPose(npc, this.clock, this.manAt(npc));
      if (pose && npc.loop) out.push({ npc, exit: npc.loop, pose });
    }
    return out;
  }

  get reputationState(): string {
    const states = this.state.content.reputation.states;
    return states[Math.max(0, Math.min(states.length - 1, this.state.reputationIndex))] ?? states[0]!;
  }

  /** The bark for whoever the actor has just walked up to, or null. */
  checkApproach(x: number, y: number, only?: string): FiredBark | null {
    const state = this.reputationState;
    for (const npc of this.present) {
      if (only !== undefined && npc.id !== only) continue;
      if (this.walking.has(npc.id)) continue;
      if (Math.hypot(npc.x - x, npc.y - y) > npc.approachRadius) continue;
      const key = `${npc.id}:${state}`;
      if (!this.fired.has(key)) {
        const exchange = npc.barkExchange?.[state];
        const line = exchange?.[0]?.line ?? npc.barks?.[state];
        const cue = npc.barkCues?.[state];
        if (line || cue) {
          this.fired.add(key);
          return { npc, line: line ?? '', ...(exchange ? { exchange } : {}), ...(cue ? { cue } : {}) };
        }
      }
      const run = this.nextOfRun(npc);
      if (run) return run;
      const turn = this.nextOfTurns(npc);
      if (turn) return turn;
    }
    return null;
  }

  /** The next of this person's barks in turn (AmbientFile.barkTurns), one a visit, round again; null if said this visit. */
  private nextOfTurns(npc: AmbientFile): FiredBark | null {
    const set = npc.barkTurns?.find((one) => !one.onBreaks && this.state.flags.test(one.when));
    if (!set?.lines.length || this.ranThisVisit.has(npc.id)) return null;
    const said = this.state.flags.getNumber(set.counter);
    this.ranThisVisit.add(npc.id);
    this.state.flags.set(set.counter, said + 1);
    return { npc, line: set.lines[said % set.lines.length]! };
  }

  /**
   * WHAT A SPEAKING BREAK SAYS (sprite.breaksThatSpeak): his bark for Thad's reputation, as ever, or, where he has
   * none, the next of his barks taken in turn on his breaks (barkTurns `onBreaks`; doc 110, THE PRAYER), round
   * again, counted as said so a save keeps the place. Null when he has nothing to say.
   */
  breakLine(npc: AmbientFile): string | null {
    const reputation = this.barkFor(npc);
    if (reputation) return reputation;
    const set = npc.barkTurns?.find((one) => one.onBreaks && this.state.flags.test(one.when));
    if (!set?.lines.length) return null;
    const said = this.state.flags.getNumber(set.counter);
    this.state.flags.set(set.counter, said + 1);
    return set.lines[said % set.lines.length]!;
  }

  /** The next line of this man's run (AmbientFile.barkRun), counted as said; null if none is owed this visit. */
  private nextOfRun(npc: AmbientFile): FiredBark | null {
    const run = npc.barkRun;
    if (!run || this.ranThisVisit.has(npc.id) || !this.state.flags.test(run.when)) return null;
    const said = this.state.flags.getNumber(run.counter);
    const next = run.lines[said];
    if (!next?.length) return null;
    this.ranThisVisit.add(npc.id);
    this.state.flags.set(run.counter, said + 1);
    return { npc, line: next[0]!.line, ...(next.length > 1 ? { exchange: next } : {}) };
  }

  /**
   * Records this character's bark for the current reputation as said, so the
   * walk past him later does not repeat what he has just told Thad face to
   * face. Used when a conversation opens with the bark (greetsWithBark).
   */
  markBarked(npc: AmbientFile): void {
    this.fired.add(`${npc.id}:${this.reputationState}`);
  }

  /** The line this character has for the reputation Thad currently carries. */
  barkFor(npc: AmbientFile): string | null {
    return npc.barkExchange?.[this.reputationState]?.[0]?.line ?? npc.barks?.[this.reputationState] ?? null;
  }

  /**
   * Every line of this character's bark for the current reputation, each with
   * who says it: one line, his own, or a pair's exchange in both voices.
   */
  barkLinesFor(npc: AmbientFile): { speaker: string; line: string }[] {
    const exchange = npc.barkExchange?.[this.reputationState];
    if (exchange?.length) return exchange;
    const line = npc.barks?.[this.reputationState];
    return line ? [{ speaker: npc.id, line }] : [];
  }

  /**
   * THE PERSON A CLICK (OR THE POINTER) IS ON, with a verb selected: the one
   * precedence the sentence line and the click share. A hotspot rect under
   * the point names the hotspot, not the person over it, unless the verb is
   * TALK TO or the hotspot is the bigger of the two -- otherwise the sentence
   * line promised "Pick up WINNIE" for a click that picked up her pen.
   * Moved here from GameScene so a test can ask it (errata 151).
   */
  personAt(wx: number, y: number, verb: string | null): AmbientFile | undefined {
    const npc = this.npcAt(wx, y);
    if (!npc) return undefined;
    const object = this.state.targetAt(wx, y);
    // A FIGURE WHO CANNOT TALK, UNDER A HOTSPOT THAT ANSWERS TALK TO, IS THAT
    // HOTSPOT (errata 96 E): the raccoon is spoken to through THE RACCOON,
    // which opens his naming and then carries his name.
    // Its TALK TO may be an override (doc 49's THE MOURNERS · TALK_TO), which
    // answers as surely as a rule does.
    // Unless the room writes the figure a TALK TO of her own (errata 355: Winnie at the filing answered as the archive
    // door behind her, "I'll save my charm for something that can answer").
    if (object && verb === 'TALK_TO' && !npc.tree && !this.state.room.peopleResponses?.[npc.id]?.TALK_TO
      && (object.responses?.TALK_TO?.length || object.overrides?.TALK_TO)) return undefined;
    if (!object || verb === 'TALK_TO') return npc;
    const [, oy, ow, oh] = this.state.presentation(object)?.bounds ?? object.rect;
    // A person with lines of his own here (the Nugget's pianist, errata 330), drawn in front of the thing, is what
    // the pointer is on, though he has no conversation.
    const answers = Boolean(npc.tree || this.state.room.peopleResponses?.[npc.id]);
    const carriesEarly = (this.state.content.verbs.carryVerbs ?? []).includes(verb ?? '');
    if (answers && !carriesEarly && npc.y > oy + oh + IN_FRONT) return npc;
    // A FIGURE WITH LINES OF HER OWN, SMALLER THAN THE THING BEHIND HER, IS WHAT THE POINTER IS ON (errata 355): the
    // Act II to IV playtest found Winnie at the filing answering as the archive door, and the duel's judges as the
    // false fronts. As for a person with a conversation (below), the smaller of the two wins: a thing as big as a
    // wall is not what a click on a face means.
    if (!npc.tree && !answers) return undefined;
    // A PERSON DRAWN IN FRONT OF A THING IS WHAT THE POINTER IS ON (errata 330; Tyler, 2026-11-15: "Most spots you
    // point at the Fiddler don't register as being able to interact with the Fiddler. Only when you point at his
    // legs."). The piano's hotspot stands behind his head and his fiddle, and, being a little smaller than his box,
    // took them. A figure whose feet stand nearer than the thing's own base is in front of it, and wins.
    // Not for a verb that carries an item (USE, GIVE): that goes where the thing it is for is (A8), as before.
    const carries = (this.state.content.verbs.carryVerbs ?? []).includes(verb ?? '');
    if (!carries && npc.y > oy + oh + IN_FRONT) return npc;
    const [, , pw, ph] = this.hitBox(npc);
    return ow * oh > pw * ph ? npc : undefined;
  }

  /**
   * THE PERSON A HELD ITEM IS USED ON, when the click lands on one (errata
   * 151): the person `personAt` names -- the one the sentence line says the
   * item is going to -- or one this item has a written pair with in this
   * room, whatever scenery stands behind them (A9's fee on Sump, C5's log on
   * Winnie). Otherwise nobody: the scenery under the click answers.
   *
   * THE CLICK USED TO TAKE WHOEVER'S BOX THE POINT WAS IN. The Nugget's
   * fiddler stands in front of the piano, and USE THE TUNING FORK on the
   * piano -- the sentence line reading "Use THE TUNING FORK on THE PIANO" --
   * used it on the fiddler: A8 could not be played by clicking the piano
   * (the browser full-game run).
   */
  itemTakerAt(wx: number, y: number, verb: string | null, item: string): AmbientFile | undefined {
    const under = this.npcAt(wx, y);
    if (!under) return undefined;
    const room = this.state.room.id;
    const pairs = this.state.content.combinations?.pairs ?? [];
    const paired = pairs.some((pair) => pair.item === item && pair.room === room && pair.target === under.id);
    if (paired) return under;
    // AND A THING THE ITEM IS FOR, BEHIND A PERSON WHO STANDS IN FRONT OF IT (errata 330): the tuning fork on the
    // piano, through the fiddler, is still the fork on the piano (A8), now that a person in front wins the pointer.
    const object = this.state.targetAt(wx, y);
    if (object && pairs.some((pair) => pair.item === item && pair.room === room && pair.target === object.id)) return undefined;
    return this.personAt(wx, y, verb)?.id === under.id ? under : undefined;
  }

  /** The rect a character answers the pointer in: the box npcAt tests. */
  hitBox(npc: AmbientFile): [number, number, number, number] {
    const height = npc.sprite?.frames?.[0]?.[3] ?? this.state.heightForZone(npc.zone);
    const half = height * NPC_HALF_WIDTH;
    const feet = this.feetOf(npc);
    return [feet.x - half, feet.y - height, half * 2, height];
  }

  npcAt(x: number, y: number): AmbientFile | undefined {
    // A PERSON WHO SPEAKS WINS over a figure who does not, where they
    // overlap. The Nugget's named regulars are identities laid over men the
    // patron bands draw, and the cast list is sorted by id -- so without this,
    // which one a click found depended on the alphabet.
    // A walker on a loop is examined through the hotspot over its road.
    // SCENERY ANSWERS NOTHING (errata 187): the pointer passes through it.
    const hits = this.present.filter((npc) => !npc.loop && !npc.scenery).filter((npc) => {
      // THE SPRITE'S OWN HEIGHT WHEN IT HAS ONE, the zone's when it does not.
      // The zone heights are the game's three fixed drawn sizes; a figure
      // whose sheet is 440 rows tall behind a counter has a head 200 rows
      // above the top of a 240 box, and a click on her face missed her.
      const height = npc.sprite?.frames?.[0]?.[3] ?? this.state.heightForZone(npc.zone);
      const half = height * NPC_HALF_WIDTH;
      const feet = this.feetOf(npc);
      return x >= feet.x - half && x <= feet.x + half
        && y >= feet.y - height && y <= feet.y;
    });
    return hits.find((npc) => npc.tree !== undefined) ?? hits[0];
  }

  progressSnapshot(): string[] {
    return [...this.fired].sort();
  }

  restore(keys: string[]): void {
    this.fired.clear();
    for (const key of keys) this.fired.add(key);
  }
}

/**
 * WHERE A LOOPING WALKER IS (AmbientFile.loop), or null while it is off the
 * frame between walks. Pure in the clock, as a departure is.
 */
export function loopPose(npc: AmbientFile, clock: number, heightAt?: HeightAt): DeparturePose | null {
  const walk = npc.loop;
  if (!walk || (walk.speed <= 0 && !(walk.pace && walk.pace > 0))) return null;
  const walking = walkDuration(walk, heightAt);
  const cycle = walking + Math.max(0, walk.pause ?? 0);
  if (cycle <= 0) return null;
  const t = (((clock + (walk.offset ?? 0)) % cycle) + cycle) % cycle;
  if (t >= walking) return null;
  const pose = departureAt(walk, t, heightAt);
  return pose.done ? null : pose;
}
