import type { FlagValue } from './types.ts';

/**
 * THE LIAR'S ASSAY, AS A MACHINE (doc 03, errata 73, errata 76 A).
 *
 * Everything said in a duel comes from content/assay/assay.json, which
 * tools/extract-content.mjs parses out of docs/03-liars-assay.md. This file
 * holds the rules that the errata state as mechanism -- who throws what, what
 * the player is offered, when it ends -- and no line of the fiction.
 *
 * PURE AND DETERMINISTIC. A session is built from the assay file, a duel id
 * and the pairs the player knows when it starts, and every later state is a function
 * of the choices made. `resolve` describes a choice without changing anything;
 * `commit` makes it so. That split is the dialogue runner's own (doc 34
 * section 1.2): the duel's choices are reserved and performed like any
 * other selection and land only when the lines have played.
 *
 * WHAT THE PLAYER KNOWS DOES NOT CHANGE DURING A DUEL. Errata 73 D: Duel One's
 * notebook "joins his repertoire when the duel is over, not during it". So the
 * knowledge is a snapshot at the start, and the order Vessel throws in is
 * fixed at the start too.
 */

export interface AssayLine {
  speaker: string;
  line: string;
  /** A performed stage direction (doc 58), not speech: Fanshawe "puts on his hat". */
  direction?: boolean;
  /**
   * A HELD BEAT, NOT A LINE: nothing is shown, the beat lasts this many
   * seconds whatever the player clicks, and then the next line comes. The
   * judges' pencil is one (`mark`); Duel Three's "Silence on Main Street.
   * Long." is another.
   */
  rest?: number;
  /** The judges write a point down here (doc 45 U-ASSAY-PENCIL): the pencil sounds and its holder marks it. */
  mark?: boolean;
  /** The cue a mark sounds, where its duel scores some other way than the judges' pencil (`DuelDefinition.markCue`). */
  markCue?: string;
  /** The music stops here and stays stopped until a line with a `cue` (errata 131 D: "Silence on Main Street."). */
  quiet?: boolean;
  /** A doc 45 cue the line sounds as it is shown (errata 131 E: "The street erupts."). */
  cue?: string;
  /** The document's own words for what is performed here, quoted. Never shown. */
  staging?: string;
}

export interface AssayWrong {
  text: string;
  reply: string;
  by: string;
  /**
   * Doc 03 Part Three's own attribution. "Reply" answers pairs 4 and 9, which
   * Vessel and (in Duel Three) Fanshawe both throw: it is spoken by whoever
   * threw the boast.
   */
  attribution?: string;
}

export interface AssayPair {
  n: number;
  tier: number;
  boast: string;
  counter: string;
  wrong: AssayWrong[];
  /** The flag that holds whether the player has learned this pair. Absent on the final duel's opponent's. */
  flag?: string;
  /** Or the puzzle that teaches it (doc 57 E10: pairs 22-24 join with the confession). */
  learnedAt?: string;
}

export interface DuelDefinition {
  puzzle: string;
  opponent: string;
  opening?: AssayLine[];
  /** The opening is played until this duel has been lost once; a rematch goes straight to the boast (errata 414). */
  openingOnce?: boolean;
  /** A fixed order (Duel One, errata 73 D). */
  sequence?: number[];
  /** A pool and a threshold (Duel Two, errata 73 E / 74 A). */
  pool?: number[];
  threshold?: number;
  notebook?: Record<string, AssayLine>;
  learns?: number[];
  /**
   * DOC 03 PART ONE'S LEARNING RULE, for every boast he cannot answer: "When an
   * opponent uses a boast Thad has no answer to, Thad hears the correct counter
   * from the crowd -- some bystander mutters it." The first time such a boast
   * is thrown in this duel the ring mutters its counter, and it joins his
   * repertoire when the duel is over, won or lost (errata 130 A).
   */
  learnsByLosing?: boolean;
  /**
   * THE COUNTER HE HAS JUST WRITTEN DOWN IS OFFERED (errata 136 D; Tyler,
   * 2026-11-06, "Offer the counter just learned"): a boast thrown again after
   * the ring muttered its counter offers that counter, though the duel cannot
   * be won. Duel One's repeat of pair 1.
   */
  offersMuttered?: boolean;
  /**
   * THE STANDING MOCKERY (doc 03 Part Three: "rotated on any loss"; errata 136
   * B; Tyler, 2026-11-06, "Use the unused mockery lines"): when this duel is
   * lost, the opponent says the next of these lines from `AssayFile.mockery`
   * (by index), in turn across losses, after the reply that lost it. `counter`
   * is the integer flag that keeps the turn.
   */
  mocks?: { pool: number[]; counter: string };
  sets?: Record<string, FlagValue>;
  setsOnWin?: Record<string, FlagValue>;
  loss?: AssayLine[];
  win?: AssayLine[];
  winnable?: boolean;
  yields?: string[];
  /**
   * A LOST EXCHANGE IS THROWN AGAIN (Duel Three, errata 75): after the reply to
   * a wrong answer, the next of these lines, in turn, and the same boast. Such
   * a duel cannot be lost; it ends when its last boast is answered.
   */
  rethrow?: AssayLine[];
  /** Pairs always on offer in this duel, learned or not (pair 24: the truth). */
  knows?: number[];
  /** The opponent calls it on Thad (an accost), and it ends the conversation when it ends. */
  calledByOpponent?: boolean;
  /**
   * WHERE THIS DUEL IS NOT THE BACK ROOM'S (doc 109, DUEL ONE, ON THE BAR): who mutters the counters in place of the
   * ring's voice (`AssayFile.bystander`), who scores in place of the judges' pencil (`AssayFile.pencil`), and the cue
   * a point sounds in place of the pencil's (`SoundsFile.events.duelMark`) -- the panner, the rule-keeper, and a
   * pebble set down on gravel (doc 45 R53-PEBBLE).
   */
  bystander?: string;
  pencil?: string;
  markCue?: string;
}

export interface AssayFile {
  schema: number;
  id: string;
  exchangesToWin: number;
  bystander: string;
  /** Who holds the judges' pencil (doc 03: "Sowerby holds the pencil"): the mark beat is his. */
  pencil?: string;
  /** How long the judges take to write a point down, in seconds: the beat after each scored exchange. */
  markSeconds?: number;
  pairs: AssayPair[];
  mockery: string[];
  duels: Record<string, DuelDefinition>;
}

export interface DuelOffer {
  id: string;
  text: string;
}

export type DuelOutcome = 'won' | 'lost';

/** What a choice would do. Nothing has happened when this exists. */
export interface DuelChoice {
  optionId: string;
  correct: boolean;
  /** Everything said after the player's echo, in order: reply, mutter, notebook, then the next boast or the ending. */
  lines: AssayLine[];
  ended: boolean;
  outcome: DuelOutcome | null;
  /** Flag writes that land when this choice settles. Empty until the duel ends. */
  sets: Record<string, FlagValue>;
  /** Counters raised when this choice settles: the mockery's turn after a loss (errata 136 B). */
  adds: Record<string, number>;
  /**
   * The puzzle this choice completes: Duel One's (B5) when it ends, since it
   * cannot be won; Duel Two's (B6) only when it is won (doc 57 B5, B6).
   */
  completes: string | null;
  /** Items that land when this choice settles. Empty unless the duel is won. */
  yields: string[];
}

/** The part of a session the save file carries. */
export interface DuelSnapshot {
  duel: string;
  sequence: number[];
  known: number[];
  index: number;
  player: number;
  opponent: number;
  muttered: number[];
  /** Losses before this duel began, which choose its mockery (errata 136 B). */
  losses?: number;
}

const RIGHT = 'right';

/**
 * Where the right counter sits among the four. Errata 73 C: "Its position
 * among the four varies by pair and is never always the same slot."
 */
export function rightSlot(pair: number): number {
  return (pair * 3 + 1) % 4;
}

/**
 * The order of boasts for a duel, given what the player knows when it starts.
 *
 * Duel One plays its fixed sequence. Duel Two (errata 73 E, ruled in errata
 * 74 A): with the threshold met, Tier 1 first ("Vessel escalates"), then the
 * pairs the player has learned, then the rest, each run ascending; short of it,
 * Vessel leads with the boasts the player cannot answer. Doc 02 B6's ">=14 pairs"
 * is therefore a property of the duel and not a gate in front of it: EVERY
 * player holding fourteen can win and no player holding thirteen can.
 *
 * WHY THE ORDER READS WHAT HE KNOWS. A fixed order cannot keep that promise
 * for every fourteen: Tier 1 then ascending sends five unanswerable boasts in
 * a row at a player who lacks pairs 5-11, and Tier 4 is "optional, missable"
 * (doc 03), so he may never find a fifteenth. That is invariant 6, and
 * tests/assay.test.ts walks every set of pairs to hold it. Losing closes
 * nothing either way (errata 73 H).
 */
export function duelOrder(file: AssayFile, duelId: string, known: ReadonlySet<number>): number[] {
  const duel = file.duels[duelId];
  if (!duel) throw new Error(`Unknown duel: ${duelId}`);
  if (duel.sequence) return [...duel.sequence];
  const pool = [...(duel.pool ?? [])].sort((a, b) => a - b);
  const tierOf = (n: number) => file.pairs.find((p) => p.n === n)?.tier ?? 0;
  const held = pool.filter((n) => known.has(n)).length;
  const first = pool.filter((n) => tierOf(n) === 1);
  const later = pool.filter((n) => tierOf(n) !== 1);
  // THE PAIRS HE HOLDS, LATEST TIER FIRST (errata 130 C). Ascending, a winning
  // player only ever heard pair 5 after Tier 1, and the town's pairs -- "the
  // reward for talking to everyone" (doc 03) -- were never thrown at him.
  const held2 = later.filter((n) => known.has(n)).reverse();
  const unheld = later.filter((n) => !known.has(n));
  // Tier 1 always first (doc 57 B6); what follows is what decides it.
  return held >= (duel.threshold ?? 0) ? [...first, ...held2, ...unheld] : [...first, ...unheld, ...held2];
}

/** The pairs the player knows, read from the knowledge flags. */
export function knownPairs(file: AssayFile, isTrue: (flag: string) => boolean,
  reached: (puzzle: string) => boolean = () => false): Set<number> {
  return new Set(file.pairs.filter((p) => (p.flag && isTrue(p.flag)) || (p.learnedAt && reached(p.learnedAt))).map((p) => p.n));
}

export class DuelSession {
  readonly id: string;
  private readonly file: AssayFile;
  private readonly duel: DuelDefinition;
  private readonly sequence: number[];
  private readonly known: Set<number>;
  private index = 0;
  private player = 0;
  private opponent = 0;
  private muttered = new Set<number>();
  private readonly losses: number;

  /** `losses`: how many times this duel has been lost before, which turns its mockery (errata 136 B). */
  constructor(file: AssayFile, duelId: string, known: ReadonlySet<number>, from?: DuelSnapshot, losses = 0) {
    const duel = file.duels[duelId];
    if (!duel) throw new Error(`Unknown duel: ${duelId}`);
    this.id = duelId;
    this.file = file;
    this.duel = duel;
    if (from) {
      if (from.duel !== duelId) throw new Error(`Snapshot is for ${from.duel}, not ${duelId}`);
      this.known = new Set(from.known);
      this.sequence = [...from.sequence];
      this.index = from.index;
      this.player = from.player;
      this.opponent = from.opponent;
      this.muttered = new Set(from.muttered);
      this.losses = from.losses ?? 0;
    } else {
      this.losses = losses;
      this.known = new Set([...known, ...(duel.knows ?? [])]);
      this.sequence = duelOrder(file, duelId, this.known);
    }
    if (this.sequence.length === 0) throw new Error(`Duel ${duelId} has nothing to throw`);
  }

  private pair(n: number): AssayPair {
    const found = this.file.pairs.find((p) => p.n === n);
    if (!found) throw new Error(`The assay has no pair ${n}`);
    return found;
  }

  /** The boast now standing. */
  get currentPair(): number {
    return this.sequence[this.index] as number;
  }

  get score(): { player: number; opponent: number } {
    return { player: this.player, opponent: this.opponent };
  }

  /** The opening scene (if any) and the first boast: played when the duel starts. */
  intro(): AssayLine[] {
    const heard = this.duel.openingOnce === true && this.losses > 0;
    return [...(heard ? [] : this.duel.opening ?? []), this.boastLine(this.currentPair)];
  }

  /** The judges writing a point down: a held beat, the pencil's (errata 130 B). */
  private markBeat(): AssayLine {
    return { speaker: this.duel.pencil ?? this.file.pencil ?? this.duel.opponent, line: '', rest: this.file.markSeconds ?? 0.6,
      mark: true, ...(this.duel.markCue ? { markCue: this.duel.markCue } : {}) };
  }

  private boastLine(n: number): AssayLine {
    return { speaker: this.duel.opponent, line: this.pair(n).boast };
  }

  /** Errata 73 C: three wrong answers, and the right one only once it is learned. */
  offered(): DuelOffer[] {
    const pair = this.pair(this.currentPair);
    const offers: DuelOffer[] = pair.wrong.map((w, i) => ({ id: `w${i}`, text: w.text }));
    // Errata 136 D: and the one he has just written down, where this duel offers it.
    if (this.known.has(pair.n) || (this.duel.offersMuttered === true && this.muttered.has(pair.n))) {
      offers.splice(Math.min(rightSlot(pair.n), offers.length), 0, { id: RIGHT, text: pair.counter });
    }
    return offers;
  }

  /** What choosing `optionId` would do. Changes nothing. */
  resolve(optionId: string): DuelChoice {
    return this.step(optionId).choice;
  }

  /** Applies a choice previously resolved. */
  commit(optionId: string): DuelChoice {
    const { choice, next } = this.step(optionId);
    this.index = next.index;
    this.player = next.player;
    this.opponent = next.opponent;
    this.muttered = next.muttered;
    return choice;
  }

  private step(optionId: string): {
    choice: DuelChoice;
    next: { index: number; player: number; opponent: number; muttered: Set<number> };
  } {
    const pair = this.pair(this.currentPair);
    const offers = this.offered();
    if (!offers.some((o) => o.id === optionId)) throw new Error(`Not offered: ${optionId} on pair ${pair.n}`);
    const correct = optionId === RIGHT;
    const lines: AssayLine[] = [];
    let { player, opponent } = this;
    const muttered = new Set(this.muttered);
    if (correct) {
      player += 1;
      // His counter was the scoring line: the pencil goes down after it.
      lines.push(this.markBeat());
    } else {
      opponent += 1;
      const wrong = pair.wrong[Number(optionId.slice(1))];
      if (!wrong) throw new Error(`No wrong answer ${optionId} on pair ${pair.n}`);
      lines.push({ speaker: wrong.attribution === 'Reply' ? this.duel.opponent : wrong.by, line: wrong.reply });
      // THE POINT IS WRITTEN DOWN when the reply that won it is over (errata
      // 130 B), before anything else is said.
      lines.push(this.markBeat());
      // Errata 73 D and F: in Duel One, a voice from the ring mutters the
      // right counter the first time each pair is thrown; the player writes it
      // down. Doc 03's rule for every duel that learns by losing (errata 130 A):
      // the same, for any boast he could not answer.
      const mutters = (this.duel.learns ?? []).includes(pair.n)
        || (this.duel.learnsByLosing === true && !this.known.has(pair.n));
      if (mutters && !muttered.has(pair.n)) {
        muttered.add(pair.n);
        lines.push({ speaker: this.duel.bystander ?? this.file.bystander, line: pair.counter });
        const note = this.duel.notebook?.[String(pair.n)];
        if (note) lines.push(note);
      }
    }
    const rethrow = this.duel.rethrow;
    if (rethrow?.length && !correct) {
      // Thrown again: the next line in turn, then the same boast. Nothing ends.
      lines.push(rethrow[(opponent - 1) % rethrow.length]!);
      lines.push(this.boastLine(pair.n));
      return {
        choice: { optionId, correct, lines, ended: false, outcome: null, sets: {}, adds: {}, yields: [], completes: null },
        next: { index: this.index, player, opponent, muttered },
      };
    }
    const index = this.index + 1;
    // A duel that throws again ends only when its last boast is answered: won.
    const toWin = this.file.exchangesToWin;
    const ended = rethrow?.length ? index >= this.sequence.length
      : player >= toWin || opponent >= toWin || index >= this.sequence.length;
    const outcome: DuelOutcome | null = !ended ? null : (rethrow?.length || player >= toWin ? 'won' : 'lost');
    const sets: Record<string, FlagValue> = {};
    const adds: Record<string, number> = {};
    let yields: string[] = [];
    let completes: string | null = null;
    if (ended) {
      const learned = [...(this.duel.learns ?? []), ...(this.duel.learnsByLosing ? muttered : [])];
      for (const n of learned) {
        const flag = this.pair(n).flag;
        if (flag) sets[flag] = true;
      }
      Object.assign(sets, this.duel.sets ?? {});
      if (this.duel.winnable === false || outcome === 'won') completes = this.duel.puzzle ?? null;
      if (outcome === 'won') {
        Object.assign(sets, this.duel.setsOnWin ?? {});
        yields = [...(this.duel.yields ?? [])];
        const win = this.duel.win ?? [];
        // A WIN THAT OPENS ON A HELD SILENCE (Duel Three's "Silence on Main
        // Street. Long.") holds it first; the pencil goes down in it, before
        // the verdict, since Sowerby is the one holding it (errata 131 D).
        if (win[0]?.rest !== undefined && lines[0]?.mark) {
          lines.unshift(win[0]);
          lines.push(...win.slice(1));
        } else {
          lines.push(...win);
        }
      } else {
        // Errata 73 H: a lost Duel Two ends on the reply that lost it. Duel
        // One's loss has its own scene.
        lines.push(...(this.duel.loss ?? []));
        // THE STANDING MOCKERY, in turn (errata 136 B): the opponent's jeer
        // follows the reply that lost it and the judges' mark, before anything
        // the ring has to teach.
        const mocks = this.duel.mocks;
        if (mocks?.pool.length) {
          const jeer = this.file.mockery[mocks.pool[this.losses % mocks.pool.length]!];
          if (jeer === undefined) throw new Error(`${this.id}: no standing mockery line ${mocks.pool[this.losses % mocks.pool.length]}`);
          const markAt = lines.findIndex((line) => line.mark);
          lines.splice(markAt + 1, 0, { speaker: this.duel.opponent, line: jeer });
          adds[mocks.counter] = 1;
        }
      }
    } else {
      lines.push(this.boastLine(this.sequence[index] as number));
    }
    return {
      choice: { optionId, correct, lines, ended, outcome, sets, adds, yields, completes },
      next: { index, player, opponent, muttered },
    };
  }

  snapshot(): DuelSnapshot {
    return {
      duel: this.id,
      sequence: [...this.sequence],
      known: [...this.known].sort((a, b) => a - b),
      index: this.index,
      player: this.player,
      opponent: this.opponent,
      muttered: [...this.muttered].sort((a, b) => a - b),
      losses: this.losses,
    };
  }
}
