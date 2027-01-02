import type { Condition, DialogueFile, DialogueNode, DialogueOption, DialogueRepeat, PuzzleStatus } from './types.ts';
import type { FlagStore } from './FlagStore.ts';
import { pureResolution } from './Assertions.ts';
import { commitBundle, flagEffects, localJournals, type DurableWorld, type JournalSource } from './Commit.ts';
import type { DialogueTransaction, DurableEffect, FinishReason } from './runtime-types.ts';
import { DuelSession, knownPairs, type AssayFile, type DuelSnapshot } from './Assay.ts';

/**
 * THE LIAR'S ASSAY, AS THE RUNNER SEES IT. The file to play from, and where a
 * won duel's yields go: a tree may not write inventory (doc 34 section 4.2,
 * refused by `dialogueWorld`), so the game state owns that half and is handed
 * the items when the choice that wins settles.
 */
export interface AssayHost {
  file: AssayFile;
  grant(items: readonly string[]): void;
}

/**
 * An option as the UI should draw it. `text` is the wording to draw and to
 * echo -- the option's own, or its `rephrase` wording once that milestone is
 * reached. `exhausted` greys an option that has been taken; a counted-repeat
 * that is the way on (PROGRESS, ASSAY) never greys (errata 57, 130 E, 317). `selections`
 * is how many times it has been taken, committed.
 */
/**
 * WHAT THAD SAYS WHEN AN OPTION IS CHOSEN (doc 30 section 6.2; errata 322): its `echo` when present, otherwise the
 * wording drawn. A rephrased option speaks its rephrase's own echo: the clerk's "I have four. Could four be
 * persuaded?" was still said after the swindle had taken the four, because the original echo won over the new words.
 */
export function echoOf(chosen: { option: DialogueOption; text: string }): string {
  const rephrase = chosen.option.rephrase;
  if (rephrase && chosen.text === rephrase.text) return rephrase.echo ?? rephrase.text;
  return chosen.option.echo ?? chosen.text;
}

export interface PresentedOption {
  option: DialogueOption;
  text: string;
  exhausted: boolean;
  selections: number;
}

/**
 * One line of a response as it is performed. A duel adds held beats to the
 * words (errata 130): `rest` is a silence of so many seconds that the player
 * cannot click through, and `mark` is the judges writing a point down in it.
 */
export interface PerformedLine {
  speaker: string;
  line: string;
  direction?: boolean;
  rest?: number;
  mark?: boolean;
  /** The cue the mark sounds, where its duel scores some other way (AssayLine.markCue). */
  markCue?: string;
  quiet?: boolean;
  cue?: string;
}

export interface SelectionResult {
  /** Response line to show, or null if the option had none. */
  say: string | null;
  /**
   * The remaining lines of a multi-speaker response, in order, when the
   * option carries an exchange rather than a single line. `say` is the first
   * of them; these are shown one at a time after it.
   */
  rest: PerformedLine[];
  /**
   * Who says `say`.
   *
   * An exchange names a speaker per line and keeps it. An option's own `say`
   * or `repeat` names none, and that used to report NULL -- which meant both
   * "nobody said this" and "the character whose tree this is said it". Two
   * different facts down one wire, and the second is far more common: every
   * line in the driver's tree came back unattributed, drew in the fallback
   * ink, and the fallback ink is the colour Thad speaks in. The whole
   * conversation looked like Thad talking to himself.
   *
   * An unattributed answer is now the TREE'S OWNER, which the tree declares.
   * That is not an inference: the answers in a character's tree are that
   * character's. Null now means only what it says.
   */
  sayer: string | null;
  /**
   * `say` is the option's authored STAGE DIRECTION, not a spoken line: the
   * option has a `beat` and nothing to say. Tyler, 2026-10-31 (option A):
   * a beat is shown as written, over the character, in a quieter ink --
   * the one-strike man's "Tell me about it." had been answered by nothing.
   */
  direction: boolean;
  /** True once the conversation has closed. */
  ended: boolean;
}

/**
 * What selecting an option WOULD do. Produced without touching anything.
 *
 * Doc 34 section 1.2's first defect: "Dialogue option selection immediately
 * writes flags/additions and may end/change node." Everything that used to
 * happen inside select() is described here instead, and none of it has
 * happened yet.
 */
export interface DialogueResolution {
  readonly optionId: string;
  readonly tree: string;
  readonly node: string;
  /** The lines to perform: Thad's echo is the caller's, these are the reply. */
  readonly presentation: SelectionResult;
  /** Where the node moves once the exchange drains, or null to stay put. */
  readonly goto: string | null;
  /** True for an EXIT option: the tree closes after the drain, not before. */
  readonly ends: boolean;
  /** Dialogue counts and flag writes, reserved rather than applied. */
  readonly effects: readonly DurableEffect[];
  /** The duel this selection starts once it settles (an option's `duel`). */
  readonly duelStart?: string;
  /** A counter chosen in a running duel: the duel advances when this settles. */
  readonly duelChoice?: string;
  /** Who that counter scores for, so the slate can chalk it as the pencil goes down (errata 136 A). */
  readonly duelPoint?: 'player' | 'opponent';
  /** Items the option hands over when this settles (its `gives`: first selection only, or every one with `givesEachTime`). */
  readonly grants?: readonly string[];
  /** Items the option takes when this settles (its `takes`, first selection only), before it gives. */
  readonly payments?: readonly string[];
}

/**
 * SERIALISED SELECTION COUNTS: tree -> "node:option" -> how many times taken.
 * Doc 30 section 7: per-option selection counts, not taken/not-taken. A save
 * written before W1 carried `string[]` of taken keys per tree; `restore`
 * reads that shape as a count of one each.
 */
export type DialogueProgress = Record<string, Record<string, number>>;
type LegacyProgress = Record<string, string[] | Record<string, number>>;

/**
 * THE PUZZLE PROGRESS A TREE READS AND MAY WRITE. `reached` answers a
 * rephrase's milestone and a puzzle-gated entry; `set` lands an option's
 * `puzzle` writes (doc 04 gives WIN_B2's first row that job: C6 pending).
 */
export interface MilestoneStore {
  reached(id: string): boolean;
  set(id: string, status: PuzzleStatus): void;
  /** Whether he carries this item: read only, for an option's `holds` gate. */
  holds?(item: string): boolean;
  /** The game state takes items an option `gives` (DialogueOption.gives). */
  grant?(items: string[]): void;
  /** And gives up the items an option `takes` (DialogueOption.takes): what it is paid with. */
  take?(items: string[]): void;
}

//: EXIT ENDS THE CONVERSATION. That is the tag's function, not an exemption
//: from a removal rule -- errata 37 is revoked and nothing is removed, so
//: "EXIT is always present" is true of every option and needs no code.
const EXIT_TAG = 'EXIT';

/**
 * One selection, from reservation to settle.
 *
 * Doc 30 section 6.2, which errata 45 adopts: "State writes may be reserved
 * immediately in a DialogueTransaction, but the node must not visibly advance
 * and EXIT must not hand control to the next sequence until the echo, reply,
 * and post-beat finish. This prevents the coach from starting to depart under
 * 'Wasn't for you.'"
 *
 * So the constructor reserves and the phases advance as the presentation
 * plays. `settle()` is the only thing here that changes the world, and it is
 * the last thing that happens.
 */
export class DialogueExchange {
  readonly tx: DialogueTransaction;
  readonly resolution: DialogueResolution;

  private readonly runner: DialogueRunner;
  private finished: FinishReason | null = null;

  constructor(runner: DialogueRunner, resolution: DialogueResolution, tx: DialogueTransaction) {
    this.runner = runner;
    this.resolution = resolution;
    this.tx = tx;
  }

  get presentation(): SelectionResult {
    return this.resolution.presentation;
  }

  get settled(): boolean {
    return this.tx.phase === 'settled';
  }

  /**
   * Records how far the performance has got. Section 9.1's trace wants the
   * line phases in it, and D30's drain is echo, then reply, then post-beat.
   *
   * `echo` marks `line` because Thad's echo is the first utterance of the
   * exchange -- errata 45's first correction is that the selection is spoken
   * over his head before the reply, and that is where the line phase starts.
   */
  advance(phase: 'echo' | 'reply' | 'postBeat'): void {
    if (this.settled) throw new Error(`Exchange already settled: ${this.tx.id}`);
    if (phase === 'echo' && !this.tx.journal.has('line')) this.tx.journal.mark('line');
    if (phase === 'postBeat' && !this.tx.journal.has('lineSettle')) {
      if (!this.tx.journal.has('line')) this.tx.journal.mark('line');
      this.tx.journal.mark('lineSettle');
    }
    this.tx.phase = phase;
  }

  /**
   * The drain is over. Applies the reserved bundle in journal-phase order,
   * then moves the node or closes the tree.
   *
   * Writes before node movement, because doc 30 section 11 step 4 puts them
   * in that order: "After the queue drains, apply or finalize state writes
   * exactly once. If EXIT, end the tree and invoke its continuation now;
   * otherwise move to goto/current node."
   */
  settle(): void {
    if (this.settled) return;
    this.advance('postBeat');
    this.runner.applyExchange(this);
    this.tx.phase = 'settled';
    this.tx.counts = {
      node: this.runner.positionSnapshot().node,
      taken: this.runner.takenIn(this.resolution.tree),
    };
    this.tx.journal.mark('stable');
    this.tx.journal.release();
    this.finished = 'settled';
  }

  /**
   * Drops the exchange without applying it, and hands its effect ids back.
   *
   * A load or a restart abandons the whole unsaved live session -- doc 34
   * section 4.4's LOAD/RESTART row -- and an exchange that merely vanished
   * would keep its ids claimed and make the next identical selection fire
   * assertion 2 for no reason.
   */
  abandon(reason: FinishReason): void {
    if (this.settled || this.finished !== null) return;
    this.runner.dropPending(this);
    this.tx.journal.release();
    this.finished = reason;
  }

  finishedWith(): FinishReason | null {
    return this.finished;
  }
}

/**
 * Reads trees from JSON, evaluates gates against the flag store, RESOLVES a
 * selection without applying it, and tracks exhaustion. Exhausted options are
 * never removed -- they grey out, stay selectable, and answer differently.
 *
 * ERRATA 45 IS NOT DONE HERE. `DialogueOption.repeat` is one string where doc
 * 04's Winnie tree needs five, so the middle three of that arc are
 * unrepresentable. That is errata 45's work and step B leaves the shape
 * exactly as it found it: this class moved WHEN the repeat line is chosen,
 * never WHICH one.
 */
/** Errata 167: how many universal exits have been taken, which picks the next one's wording. */
const EXIT_TURN = 'EXIT_TURN';

export class DialogueRunner {
  private readonly trees: Map<string, DialogueFile>;
  /** treeId -> `${nodeId}:${optionId}` -> committed selection count. */
  private counts = new Map<string, Map<string, number>>();
  private activeTree: DialogueFile | null = null;
  private activeNodeId: string | null = null;
  private readonly flags: FlagStore;
  private readonly journals: JournalSource;
  private readonly milestones: MilestoneStore;
  private pending: DialogueExchange | null = null;
  private serial = 0;
  private readonly assay: AssayHost | null;
  /** The duel being fought inside the open conversation, if one is. */
  private duel: DuelSession | null = null;

  /** The duel being fought, if one is: the scene plays its music while it lasts (doc 45 R04-DUEL, U-FINAL-DUEL). */
  get duelId(): string | null {
    return this.duel?.id ?? null;
  }

  /**
   * The duel that is playing or about to: the one a pending selection starts
   * counts from the moment it is chosen, so its music comes in under Sowerby's
   * rules rather than after them (doc 45 R04-DUEL: "Any Liar's Assay duel
   * begins"; errata 130 B).
   */
  get duelSounding(): string | null {
    return this.duel?.id ?? this.pending?.resolution.duelStart ?? null;
  }

  constructor(trees: Map<string, DialogueFile>, flags: FlagStore, journals?: JournalSource,
    milestones?: MilestoneStore, assay?: AssayHost) {
    this.trees = trees;
    this.flags = flags;
    this.assay = assay ?? null;
    this.journals = journals ?? localJournals();
    // NO MILESTONE IS REACHED UNTIL SOMETHING CANONICAL SAYS SO. A rephrase
    // names a puzzle (`after: "C5"`); the game state answers from its puzzle
    // progress, and a runner built without one answers no and keeps nothing.
    this.milestones = milestones ?? { reached: () => false, set: () => {} };
  }

  /**
   * DOC 04'S UNIVERSAL EXITS ROTATE (errata 167; Tyler, 2026-11-07: "'I've taken enough of your time. I'll take
   * more later.' shouldn't be used multiple times"). Doc 04: a "rotating pool available at every node". Each node
   * had one line dealt to it at extraction and said it every visit. A universal exit now reads the pool's line at
   * EXIT_TURN, and taking one moves the count on. Empty: every option shows its own text, as before.
   */
  exitPool: readonly string[] = [];

  /**
   * A QUIET EXIT (errata 225; Tyler, 2026-11-09: trim the comic goodbyes after the emotional scenes, "yes"). Where
   * the open node declares one and its gate holds, the universal exit says that line instead of the pool's next
   * joke, and the pool does not move on: the rotation resumes where it was at the next ordinary goodbye.
   */
  private quietExit(): string | null {
    const quiet = this.currentNode?.quietExit;
    return quiet && this.flags.test(quiet.when) ? quiet.text : null;
  }

  private exitWording(): string | null {
    if (!this.exitPool.length || !this.flags.isDefined(EXIT_TURN)) return null;
    return this.exitPool[this.flags.getNumber(EXIT_TURN) % this.exitPool.length] ?? null;
  }

  private milestoneReached(id: string): boolean {
    return this.milestones.reached(id);
  }

  /** Whether he carries everything an option's `holds` names, and nothing its `lacks` names (DialogueOption.holds, lacks). */
  private carries(option: DialogueOption): boolean {
    return (option.holds ?? []).every((item) => this.milestones.holds?.(item) ?? false)
      && !(option.lacks ?? []).some((item) => this.milestones.holds?.(item) ?? false);
  }

  get isActive(): boolean {
    return this.activeTree !== null;
  }

  /**
   * A DUEL THE OPPONENT CALLS HIMSELF (doc 57 F4: "Fanshawe is waiting ... and
   * doc 03's challenge plays"). No option starts it: his tree opens and the
   * duel is running from its first boast. Its opening and first boast are the
   * greeting (`duelIntro`), performed before this is called.
   */
  startDuel(treeId: string, duelId: string): void {
    if (!this.assay) throw new Error(`${duelId} is called and no assay is loaded`);
    this.start(treeId);
    this.duel = this.newDuel(duelId);
  }

  /** The challenge and first boast of a duel the opponent calls: spoken as he opens on Thad. */
  duelIntro(duelId: string): { speaker: string; line: string; direction?: boolean }[] {
    if (!this.assay) throw new Error(`${duelId} is called and no assay is loaded`);
    return this.newDuel(duelId).intro();
  }

  start(treeId: string): void {
    const tree = this.trees.get(treeId);
    if (!tree) {
      throw new Error(`Unknown dialogue tree: ${treeId}`);
    }
    this.activeTree = tree;
    this.activeNodeId = this.opensOn(tree);
    const node = tree.nodes[this.activeNodeId];
    const once = node?.openingOnce;
    // The opening's own act (doc 04 WIN_B4: completes C6, issues Document B),
    // performed the first time only: `openingOnce` is what says so.
    if (once && node?.onOpen && this.flags.get(once) !== true) {
      this.flags.applyWrites(node.onOpen.set);
      for (const [puzzle, status] of Object.entries(node.onOpen.puzzle ?? {})) this.milestones.set(puzzle, status);
      if (node.onOpen.gives?.length) this.milestones.grant?.(node.onOpen.gives);
    }
    if (once) this.flags.set(once, true);
    const now = this.openingNow(node);
    if (now?.once) this.flags.set(now.once, true);
  }

  /** The opening this state gives a node in place of its own (DialogueNode.openingWhen), if one holds. */
  private openingNow(node: DialogueNode | undefined): NonNullable<DialogueNode['openingWhen']>[number] | undefined {
    return node?.openingWhen?.find((one) => this.flags.test(one.when) && (!one.once || this.flags.get(one.once) !== true));
  }

  /** The entry a tree opens through right now: the first whose flags hold and whose puzzle, if any, is complete. */
  private entryFor(tree: DialogueFile): { when?: Condition; puzzle?: string; node: string } | undefined {
    return (tree.entries ?? []).find((one) => this.flags.test(one.when)
      && (!one.puzzle || this.milestoneReached(one.puzzle)));
  }

  /** The node a tree opens on right now: the first entry whose gate holds, else `start`. */
  private opensOn(tree: DialogueFile): string {
    const opensOn = this.entryFor(tree)?.node ?? tree.start;
    if (!tree.nodes[opensOn]) {
      throw new Error(`Dialogue tree ${tree.id} opens on "${opensOn}", which it has no node for`);
    }
    return opensOn;
  }

  /**
   * The exchange the tree would speak on opening right now, in order, or
   * nothing. Read BEFORE `start`, by whoever walks the player up to the
   * speaker: the greeting plays on arrival and the list opens when it is
   * over, so the tree is not active while its own greeting is being said.
   *
   * AN OPENING REACHED THROUGH A PUZZLE-GATED ENTRY BELONGS TO THE ACTION
   * that completed the puzzle (errata 66 C): the action performs it once,
   * asking with `viaAction`; an ordinary TALK TO afterwards opens the node's
   * list and does not replay the confrontation. Flag-gated and start
   * openings are unchanged -- Act I's greeting plays on every visit.
   */
  /** Whether the node this tree would open on has an opening it says once and has not yet said (errata 239). */
  opensOnce(treeId: string): boolean {
    const tree = this.trees.get(treeId);
    if (!tree) throw new Error(`Unknown dialogue tree: ${treeId}`);
    const node = tree.nodes[this.opensOn(tree)];
    return Boolean(node?.openingOnce && node.opening?.length && this.flags.get(node.openingOnce) !== true);
  }

  openingOf(treeId: string, viaAction = false): { speaker: string; line: string; direction?: boolean }[] {
    const tree = this.trees.get(treeId);
    if (!tree) throw new Error(`Unknown dialogue tree: ${treeId}`);
    const entry = this.entryFor(tree);
    if (entry?.puzzle && !viaAction) return [];
    const node = tree.nodes[entry?.node ?? tree.start];
    const now = this.openingNow(node);
    if (now) return now.opening;
    // AN OPENING PLAYED ONCE (doc 57 B4: "The first TALK TO plays..."): its
    // flag records that it has been heard, and `start` sets it.
    if (node?.openingOnce && this.flags.get(node.openingOnce) === true) return node.returnOpening ?? [];
    return node?.opening ?? [];
  }

  /** The id of the open tree, or null. Read by the renderer to hold a speaker still. */
  get activeTreeId(): string | null {
    return this.activeTree?.id ?? null;
  }

  end(): void {
    // A conversation closed from outside still owes its last selection: the
    // writes were reserved and the player has seen the reply. Settling here
    // rather than abandoning keeps `end()` what it has always been -- the way
    // out of a tree, not a way to lose a commit.
    this.pending?.settle();
    this.pending = null;
    // A duel is fought inside its conversation and goes with it. No EXIT is
    // offered while it runs, so play cannot get here mid-duel; a closure from
    // outside drops it with nothing written, and `isSpent` keeps the option
    // that started it on offer until the duel has written its result.
    this.duel = null;
    this.activeTree = null;
    this.activeNodeId = null;
  }

  /** True while a duel is being fought. The option list is its counters. */
  get inDuel(): boolean {
    return this.duel !== null;
  }

  /** The running duel's state for the save file, or null. */
  duelSnapshot(): DuelSnapshot | null {
    return this.duel?.snapshot() ?? null;
  }

  /**
   * WHETHER A TAKEN `remove` OPTION IS GONE. Always, except an option that
   * starts a duel: that one is gone once its duel has written its result
   * (Duel One's `sets`), and offered again if the duel never finished.
   * Invariant 6 -- a duel dropped mid-fight must not take the duel with it.
   */
  private isSpent(option: DialogueOption, taken: number): boolean {
    if (option.afterUse !== 'remove' || taken === 0) return false;
    if (!option.duel || !this.assay) return true;
    const writes = this.assay.file.duels[option.duel]?.sets ?? {};
    return Object.entries(writes).every(([flag, value]) => this.flags.get(flag) === value);
  }

  /** Whether every option this one follows has been asked in this node. See DialogueOption.after. */
  private followsAsked(option: DialogueOption, treeId: string, nodeId: string): boolean {
    return (option.after ?? []).every((id) => this.countOf(treeId, nodeId, id) > 0)
      && (!option.afterAny?.length || option.afterAny.some((id) => this.countOf(treeId, nodeId, id) > 0))
      && !(option.notAfter ?? []).some((id) => this.countOf(treeId, nodeId, id) > 0);
  }

  /**
   * A duel as it starts now: what he knows, and how often it has been lost,
   * which turns its mockery (errata 136 B).
   */
  private newDuel(duelId: string): DuelSession {
    const file = (this.assay as AssayHost).file;
    const counter = file.duels[duelId]?.mocks?.counter;
    return new DuelSession(file, duelId, this.knownPairs(), undefined, counter ? this.flags.getNumber(counter) : 0);
  }

  /**
   * THE SCORE AS THE JUDGES HAVE IT, before the exchange being performed lands
   * (errata 136 A: the slate chalks it). Null outside a duel.
   */
  get duelScore(): { player: number; opponent: number } | null {
    return this.duel?.score ?? null;
  }

  private knownPairs(): Set<number> {
    if (!this.assay) return new Set();
    return knownPairs(this.assay.file, (flag) => this.flags.get(flag) === true, (puzzle) => this.milestoneReached(puzzle));
  }

  get currentNode(): DialogueNode | null {
    if (!this.activeTree || !this.activeNodeId) return null;
    return this.activeTree.nodes[this.activeNodeId] ?? null;
  }

  /** The selection that has been reserved and not yet drained, if any. */
  get pendingExchange(): DialogueExchange | null {
    return this.pending;
  }

  /** Options whose gate currently holds, in authored order. */
  /**
   * DOC 04 RULE 4, UNAMENDED: every used option greys and stays. Nothing is
   * ever removed from a node.
   *
   * ERRATA 37 IS REVOKED and this is where it lived. It removed an exhausted
   * [PROGRESS] option and kept the rest, on the stated premise that "Monkey
   * Island removes an option once it has been asked". The premise is
   * backwards. Monkey Island removed an option when the branch it led to was
   * UNIMPORTANT to the player's progress -- flavour vanished and the things a
   * player needed stayed -- so the ruling removed exactly the options that
   * matter and kept the jokes.
   *
   * REVOKED RATHER THAN INVERTED, because removing the other tag would have
   * been just as unlearnable: the property deciding it is the tag, and the
   * tag is invisible. Removal also reshuffles -- six of nine nodes mix
   * PROGRESS with other tags, so a used row disappears and everything below
   * it jumps up. And nothing here is long enough to need pruning: the largest
   * node is seven options against a distribution of 4, 4, 4, 4, 5, 5, 6, 6, 7,
   * where Monkey Island pruned because its trees ran long on a 200px screen.
   *
   * THE TAGS SURVIVE AND STOP CONTROLLING VISIBILITY. PROGRESS, TOPIC, COMIC
   * and EXIT still say what an option is for, to authors and to checks. EXIT
   * still ends the conversation, which is what EXIT means -- that is the
   * option's function and not an exemption from a removal rule that no longer
   * exists. Errata 37's "EXIT is always present" is now true of everything,
   * and needs no code to make it so.
   *
   * AN OPTION MAY STILL ARRIVE LATE, and that is not the same thing. The
   * stage driver's EXIT is gated on the other three having been asked, so his
   * list is three rows and then four. Nothing is removed and nothing
   * reshuffles -- an option that has never been available was never taken away
   * -- and the property this rule protects is that the list under the cursor
   * does not SHRINK, which a `when` cannot do: `flags.test` is monotonic here
   * because the gate is an `atLeast` on a counter nothing decrements.
   *
   * Doc 04's Winnie arc -- the raccoon, asked five times until she cracks --
   * is kept by default rather than by special-casing [COMIC].
   *
   * It reads committed state only. An option reserved and not yet drained is
   * not yet taken, which is doc 30's "the node must not visibly advance"
   * applied to the list as well as to the node.
   */
  presentOptions(): PresentedOption[] {
    // A DUEL'S LIST IS ITS COUNTERS (errata 73 C), drawn and clicked exactly
    // as a node's options are. None greys: each boast is a fresh question.
    if (this.duel) {
      return this.duel.offered().map((offer) => ({
        option: { id: offer.id, text: offer.text, tag: 'ASSAY' as const },
        text: offer.text,
        exhausted: false,
        selections: 0,
      }));
    }
    const node = this.currentNode;
    if (!node || !this.activeTree) return [];
    const treeId = this.activeTree.id;
    const nodeId = this.activeNodeId as string;
    const out: PresentedOption[] = [];
    for (const authored of node.options) {
      if (!this.flags.test(authored.when)) continue;
      if (authored.whenAny && !authored.whenAny.some((one) => this.flags.test(one))) continue;
      if (!this.carries(authored)) continue;
      if (!this.followsAsked(authored, treeId, nodeId)) continue;
      const taken = this.countOf(treeId, nodeId, authored.id);
      // ERRATA 57: THE OPTION'S OWN AFTERMATH DECIDES. `remove` is gone once
      // taken; `replace` gives way to what it names; `retain` and `rephrase`
      // stay and grey; `counted-repeat` greys too (errata 317: "It's remaining the brighter colour for unspoken
      // lines"), unless it is the way on -- a PROGRESS or ASSAY row, as the rematch is (errata 130 E), where a
      // greyed row would read "already asked" and hide the only road forward.
      if (this.isSpent(authored, taken)) continue;
      const option = authored.afterUse === 'replace' && taken > 0 && authored.replaceWith
        ? authored.replaceWith : authored;
      const selections = option === authored ? taken : this.countOf(treeId, nodeId, option.id);
      out.push({
        option,
        text: this.wordingOf(option),
        // ... and unless it hands something over every time it is offered (errata 414): it is new business each time.
        exhausted: selections > 0 && !option.givesEachTime && !(option.afterUse === 'counted-repeat' && (option.tag === 'PROGRESS' || option.tag === 'ASSAY')),
        selections,
      });
    }
    return out;
  }

  /** The option's wording right now: its `rephrase` text once that milestone is reached. */
  private wordingOf(option: DialogueOption): string {
    if (option.universal) return this.quietExit() ?? this.exitWording() ?? option.text;
    if (option.afterUse === 'rephrase' && option.rephrase && this.milestoneReached(option.rephrase.after)) {
      return option.rephrase.text;
    }
    return option.text;
  }

  /** The committed selection counts of the current node's options, by option id. For the probe. */
  selectionsHere(): Record<string, number> {
    if (!this.activeTree || !this.activeNodeId || this.duel) return {};
    const out: Record<string, number> = {};
    for (const option of this.currentNode?.options ?? []) {
      out[option.id] = this.countOf(this.activeTree.id, this.activeNodeId, option.id);
    }
    return out;
  }

  /**
   * What this option would say and would write. Changes nothing.
   *
   * Wrapped in pureResolution, so the guard doc 34 section 4.6 row 7 asks for
   * -- "deep state snapshot equal before/after resolve" -- runs against the
   * real trees on every selection in a dev build rather than only in a test.
   */
  resolveSelection(optionId: string): DialogueResolution {
    return pureResolution(() => this.signature(), () => this.resolvePure(optionId));
  }

  private resolvePure(optionId: string): DialogueResolution {
    const node = this.currentNode;
    if (!node || !this.activeTree || !this.activeNodeId) {
      throw new Error(`Selection with no active node: ${optionId}`);
    }
    if (this.duel) return this.resolveDuelChoice(optionId);
    // THE OPTION AS PRESENTED: a `replace` aftermath offers what it names in
    // the authored option's place, and that is what the player selected.
    const option = this.presentOptions().find((shown) => shown.option.id === optionId)?.option
      ?? node.options.find((candidate) => candidate.id === optionId);
    if (!option) {
      throw new Error(`Unknown option: ${optionId}`);
    }
    // THE SAME GATE THE LIST USES, `whenAny` included (errata 143): the list
    // never offered a row whose alternatives all failed, but a selection of
    // one by id was let through.
    if (!this.flags.test(option.when) || !this.carries(option)
      || (option.whenAny && !option.whenAny.some((one) => this.flags.test(one)))
      || !this.followsAsked(option, this.activeTree.id, this.activeNodeId as string)) {
      throw new Error(`Gated option selected: ${optionId}`);
    }
    if (this.isSpent(option, this.countOf(this.activeTree.id, this.activeNodeId, option.id))) {
      throw new Error(`Removed option selected: ${optionId}`);
    }

    const treeId = this.activeTree.id;
    const nodeId = this.activeNodeId;
    // WHICH SELECTION THIS IS, counted from one. Doc 30 section 7 and errata
    // 45: the first selection plays the authored exchange; a later one plays
    // the authored repeat for that selection number, clamped at the last
    // authored variant; with none authored, the exchange again. A rephrased
    // option answers with its rephrased line once its milestone is reached.
    const selection = this.countOf(treeId, nodeId, option.id) + 1;
    const rephrased = option.afterUse === 'rephrase' && option.rephrase
      && this.milestoneReached(option.rephrase.after) ? option.rephrase : null;
    const repeat = selection > 1 ? repeatFor(option, selection) : null;
    let say: string | null;
    let sayer: string | null = null;
    let rest: { speaker: string; line: string; direction?: boolean }[] = [];
    let direction = false;
    if (rephrased) {
      say = rephrased.say;
    } else if (repeat?.exchange?.length) {
      say = repeat.exchange[0]!.line;
      sayer = repeat.exchange[0]!.speaker;
      direction = repeat.exchange[0]!.direction === true;
      rest = repeat.exchange.slice(1);
    } else if (repeat?.say) {
      say = repeat.say;
    } else if ((option.exchange ?? []).length > 0) {
      // A STAGE DIRECTION IN AN EXCHANGE (doc 58) is performed in its place,
      // in the beat's quieter ink, and carries that through `rest`.
      const exchange = option.exchange as { speaker: string; line: string; direction?: boolean }[];
      say = exchange[0]!.line;
      sayer = exchange[0]!.speaker;
      direction = exchange[0]!.direction === true;
      rest = exchange.slice(1);
    } else {
      say = option.say ?? null;
      // A BEAT IS SHOWN, NEVER FILLED. The option has nothing to say and a
      // stage direction for what happens instead; the direction is presented
      // verbatim. check-content-schema forbids a beat beside a line, so this
      // cannot shadow one.
      if (say === null && option.beat) {
        say = option.beat;
        direction = true;
      }
    }
    // AN UNATTRIBUTED ANSWER IS THE TREE'S OWNER, NOT NOBODY. An exchange
    // names its own speakers and keeps them; a plain `say` or `repeat` is the
    // character whose tree this is, and the tree says which. Applied after the
    // branches rather than inside each, so a line that DID name a speaker
    // keeps the one it named.
    if (say !== null && sayer === null) sayer = this.activeTree.speaker ?? null;

    // AN OPTION THAT STARTS A DUEL: its own reply, then the duel's opening and
    // first boast, spoken in the same performance. The duel itself begins
    // when this exchange settles, from the same knowledge read here.
    let duelStart: string | undefined;
    if (option.duel) {
      if (!this.assay) throw new Error(`Option ${option.id} starts ${option.duel} and no assay is loaded`);
      duelStart = option.duel;
      const intro = this.newDuel(option.duel).intro();
      if (say === null && intro.length) {
        say = intro[0]!.line;
        sayer = intro[0]!.speaker;
        rest = [...rest, ...intro.slice(1)];
      } else {
        rest = [...rest, ...intro];
      }
    }

    // EXIT, or an option whose document says the conversation is over (doc 27
    // `ends`: Vessel takes the money and leaves, doc 57 A3).
    const ends = option.tag === EXIT_TAG || option.ends === true;
    // EVERY CONVERSATION ENDS WITH HIS OFFER (DialogueFile.closing; doc 04,
    // Nickel Pratt: "It never stops"). The next in the run, held at the last.
    const closing = ends ? this.activeTree.closing : undefined;
    let closingAdd: Record<string, number> | undefined;
    if (closing && closing.lines.length) {
      const said = Number(this.flags.get(closing.counter) ?? 0);
      const at = Math.min(Math.max(0, said), closing.lines.length - 1);
      const held = closing.notWhile;
      const offer = held && at === held.line && (this.milestones.holds?.(held.item) ?? false) ? [] : closing.lines[at]!;
      const speaker = this.activeTree.speaker ?? '';
      const spoken = offer.map((line) => ({ speaker, line }));
      if (say === null && spoken.length) {
        say = spoken[0]!.line; sayer = speaker; direction = false;
        rest = [...rest, ...spoken.slice(1)];
      } else rest = [...rest, ...spoken];
      closingAdd = { [closing.counter]: 1 };
    }
    const goto = !ends && option.goto ? option.goto : null;
    if (goto && !this.activeTree.nodes[goto]) {
      throw new Error(`Unknown goto target: ${goto}`);
    }
    // A NODE REACHED BY GOTO SAYS ITS OPENING (errata 181). An opening was performed only when a tree was
    // started on its node, so four nodes reached from a row never said theirs: Frame's terms for the trade,
    // the Colonel's card, Sheng's "You want money." and the second ledger's whole scene. It is said after the
    // row's own reply, in the same performance, and once where the node says once.
    let openingOnceAdd: Record<string, boolean> | undefined;
    if (goto) {
      const target = this.activeTree.nodes[goto]!;
      const heard = target.openingOnce !== undefined && this.flags.get(target.openingOnce) === true;
      if (target.opening?.length && !heard) {
        const spoken = target.opening.map((line) => ({ speaker: line.speaker, line: line.line }));
        if (say === null) {
          say = spoken[0]!.line; sayer = spoken[0]!.speaker; direction = false;
          rest = [...rest, ...spoken.slice(1)];
        } else rest = [...rest, ...spoken];
        if (target.openingOnce) openingOnceAdd = { [target.openingOnce]: true };
      }
    }

    // State changes apply on every selection, not only the first, so a
    // counter-style option keeps counting.
    const prefix = `dlg/${treeId}/${nodeId}/${option.id}`;
    const effects: DurableEffect[] = [
      { id: `${prefix}#taken`, kind: 'dialogueTaken', tree: treeId, node: nodeId, option: option.id },
      ...flagEffects(prefix, option.set, option.add),
      ...(openingOnceAdd ? flagEffects(`${prefix}#opening`, openingOnceAdd) : []),
      ...(closingAdd ? flagEffects(`${prefix}#closing`, undefined, closingAdd) : []),
      ...(option.universal && this.quietExit() === null && this.exitWording() !== null ? flagEffects(`${prefix}#exit`, undefined, { [EXIT_TURN]: 1 }) : []),
      // PUZZLE PROGRESS A ROW WRITES (doc 53): reserved with the rest, landed
      // after the exchange drains.
      ...Object.entries(option.puzzle ?? {}).map(([puzzle, status]) => ({
        id: `${prefix}#puzzle:${puzzle}`, kind: 'puzzleProgress' as const, puzzle, status,
      })),
    ];

    return {
      ...((selection === 1 || option.givesEachTime) && option.gives?.length ? { grants: option.gives } : {}),
      ...(selection === 1 && option.takes?.length ? { payments: option.takes } : {}),
      optionId: option.id,
      tree: treeId,
      node: nodeId,
      presentation: { say, sayer, rest, direction, ended: ends },
      goto,
      ends,
      effects,
      ...(duelStart ? { duelStart } : {}),
    };
  }

  /**
   * A counter chosen in a running duel. Its reply, the voice from the ring,
   * the notebook and the next boast (or the ending) are the presentation;
   * the duel's writes, present only on the choice that ends it, are its
   * effects. No dialogue count is kept: a counter is not a node's option.
   */
  private resolveDuelChoice(optionId: string): DialogueResolution {
    const duel = this.duel as DuelSession;
    const choice = duel.resolve(optionId);
    // A HELD BEAT IS NOT A LINE: when the choice opens on one (the pencil after
    // a right counter) everything goes in `rest`, so the beat is performed too.
    const opensOnBeat = choice.lines[0]?.rest !== undefined;
    const first = opensOnBeat ? undefined : choice.lines[0];
    const rest = opensOnBeat ? choice.lines : choice.lines.slice(1);
    const prefix = `assay/${duel.id}/${duel.snapshot().index}/${optionId}`;
    return {
      optionId,
      tree: (this.activeTree as DialogueFile).id,
      node: this.activeNodeId as string,
      presentation: {
        say: first?.line ?? null,
        sayer: first?.speaker ?? null,
        rest,
        direction: false,
        ended: false,
      },
      goto: null,
      ends: false,
      effects: [
        ...flagEffects(prefix, choice.sets, choice.adds),
        ...(choice.completes ? [{
          id: `${prefix}#puzzle:${choice.completes}`, kind: 'puzzleProgress' as const,
          puzzle: choice.completes, status: 'complete' as const,
        }] : []),
      ],
      duelChoice: optionId,
      duelPoint: choice.correct ? 'player' : 'opponent',
    };
  }

  /**
   * Resolves, reserves, and hands back the live exchange. Nothing durable has
   * happened when this returns.
   *
   * THE SEAM FOR STEP E. A caller that presents the echo, the reply and the
   * post-beat over time calls advance() as it goes and settle() when the queue
   * drains; select() below is the same thing with the drain collapsed to
   * nothing, for the callers that still present synchronously.
   */
  beginSelection(optionId: string): DialogueExchange {
    if (this.pending && !this.pending.settled) {
      throw new Error(`Exchange still open: ${this.pending.tx.id}`);
    }
    const resolution = this.resolveSelection(optionId);
    this.serial += 1;
    const id = `dlg:${resolution.tree}:${resolution.node}:${resolution.optionId}#${this.serial}`;
    const journal = this.journals.newJournal(id);
    const tx: DialogueTransaction = {
      id,
      tree: resolution.tree,
      phase: 'reserved',
      effects: journal.reserve(`${id}/bundle`, resolution.effects),
      journal,
    };
    const exchange = new DialogueExchange(this, resolution, tx);
    this.pending = exchange;
    return exchange;
  }

  /**
   * Selects an option and drains it immediately.
   *
   * The synchronous callers -- the scene's dialogue click, and the tests that
   * drive a tree without a screen -- present the reply the instant they are
   * handed it, so their drain is empty and the settle follows in the same
   * call. What changed underneath them is the ORDER: resolution no longer
   * writes, the writes are reserved, and they land after the line phase in
   * section 9.1's order rather than before it.
   */
  select(optionId: string): SelectionResult {
    const exchange = this.beginSelection(optionId);
    exchange.advance('echo');
    exchange.advance('reply');
    exchange.settle();
    return exchange.presentation;
  }

  /**
   * Applies a settled exchange. Called by DialogueExchange.settle() and by
   * nothing else.
   *
   * The world it commits into refuses five of the seven durable effects. Doc
   * 34 section 4.2: "A dialogue tree transaction owns dialogue counts/node
   * movement", and G1's collision -- "a puzzle response presented as dialogue
   * would have two commit owners" -- is exactly what a tree quietly writing
   * inventory would be.
   */
  applyExchange(exchange: DialogueExchange): void {
    this.dropPending(exchange);
    commitBundle(exchange.tx.effects, this.dialogueWorld(), exchange.tx.journal);

    const { resolution } = exchange;
    if (resolution.payments?.length) this.milestones.take?.([...resolution.payments]);
    if (resolution.grants?.length) this.milestones.grant?.([...resolution.grants]);
    if (resolution.duelChoice && this.duel) {
      const choice = this.duel.commit(resolution.duelChoice);
      if (choice.ended) {
        const called = this.assay?.file.duels[this.duel.id]?.calledByOpponent === true;
        this.duel = null;
        if (choice.yields.length) this.assay?.grant(choice.yields);
        // A DUEL HE CALLED HIMSELF ends the conversation it was: there was no
        // list before it to go back to (doc 03: Fanshawe walks back up the street).
        if (called) {
          this.activeTree = null;
          this.activeNodeId = null;
        }
      }
      return;
    }
    if (resolution.duelStart && this.assay) {
      this.duel = this.newDuel(resolution.duelStart);
    }
    if (resolution.ends) {
      this.activeTree = null;
      this.activeNodeId = null;
      return;
    }
    if (resolution.goto) this.activeNodeId = resolution.goto;
  }

  /** Forgets an exchange, settled or abandoned. Called by the exchange itself. */
  dropPending(exchange: DialogueExchange): void {
    if (this.pending === exchange) this.pending = null;
  }

  private dialogueWorld(): DurableWorld {
    const refuse = (kind: string) => (): never => {
      throw new Error(`Dialogue may not write ${kind}`);
    };
    return {
      setFlag: (flag, value) => { this.flags.set(flag, value); },
      addFlag: (flag, delta) => { this.flags.set(flag, this.flags.getNumber(flag) + delta); },
      markDialogueTaken: (tree, node, option) => { this.markTaken(tree, node, option); },
      // A ROW MAY MOVE A PUZZLE where doc 04 says so (WIN_B2: the assay is
      // granted, C6 pending). Doc 34's ownership rule keeps inventory, objects
      // and the room out of a tree; puzzle progress is state a conversation
      // is written to advance.
      setPuzzle: (puzzle, status) => { this.milestones.set(puzzle, status); },
      setObjectState: refuse('object state'),
      addInventory: refuse('inventory'),
      removeInventory: refuse('inventory'),
      enterRoom: refuse('the room'),
    };
  }

  /**
   * The deep snapshot assertion 7 compares. Flags, position and counts -- the
   * three things a tree can change and the three things its save carries.
   */
  private signature(): string {
    return JSON.stringify({
      // The same flags as `snapshot()`, as the string the store keeps until its next write (the check review, 2027-01-01).
      flags: this.flags.fingerprint(),
      tree: this.activeTree?.id ?? null,
      node: this.activeNodeId,
      counts: this.progressSnapshot(),
      duel: this.duelSnapshot(),
    });
  }

  private countOf(treeId: string, nodeId: string, optionId: string): number {
    return this.counts.get(treeId)?.get(`${nodeId}:${optionId}`) ?? 0;
  }

  /** One more selection, committed. The `dialogueTaken` effect lands here. */
  private markTaken(treeId: string, nodeId: string, optionId: string): void {
    let perTree = this.counts.get(treeId);
    if (!perTree) {
      perTree = new Map<string, number>();
      this.counts.set(treeId, perTree);
    }
    const key = `${nodeId}:${optionId}`;
    perTree.set(key, (perTree.get(key) ?? 0) + 1);
  }

  /** The keys taken at least once in one tree, sorted. DialogueTransaction.counts. */
  takenIn(treeId: string): readonly string[] {
    return [...(this.counts.get(treeId) ?? new Map<string, number>()).entries()]
      .filter(([, count]) => count > 0).map(([key]) => key).sort();
  }

  /** Where the conversation currently sits, for the save file. */
  positionSnapshot(): { tree: string | null; node: string | null } {
    return { tree: this.activeTree?.id ?? null, node: this.activeNodeId };
  }

  progressSnapshot(): DialogueProgress {
    const out: DialogueProgress = {};
    for (const [treeId, perTree] of this.counts) {
      const entries = [...perTree.entries()].filter(([, count]) => count > 0).sort(([a], [b]) => (a < b ? -1 : 1));
      if (entries.length) out[treeId] = Object.fromEntries(entries);
    }
    return out;
  }

  restore(progress: LegacyProgress, position: { tree: string | null; node: string | null },
    duel: DuelSnapshot | null = null): void {
    // A load abandons the unsaved live session whole. An exchange reserved
    // against the world being replaced is part of what is abandoned.
    this.pending?.abandon('sessionAbandoned');
    this.pending = null;
    this.duel = null;
    this.counts = new Map();
    for (const [treeId, taken] of Object.entries(progress)) {
      if (!this.trees.has(treeId)) continue;
      // A PRE-W1 SAVE LISTED TAKEN KEYS; each is one selection.
      const entries: [string, number][] = Array.isArray(taken)
        ? taken.map((key) => [key, 1])
        : Object.entries(taken).filter(([, count]) => typeof count === 'number' && count > 0);
      if (entries.length) this.counts.set(treeId, new Map(entries));
    }
    this.activeTree = position.tree ? (this.trees.get(position.tree) ?? null) : null;
    this.activeNodeId =
      this.activeTree && position.node && this.activeTree.nodes[position.node] ? position.node : null;
    if (this.activeTree && !this.activeNodeId) {
      this.activeTree = null;
    }
    // A DUEL SAVED MID-FIGHT RESUMES AT THE SAME BOAST. "Save/load restores
    // exact state including partial dialogue trees" (CLAUDE.md), and a duel
    // is a partial tree: dropping it would leave Duel One's option spent and
    // its writes unlanded -- a game that cannot be won.
    if (duel && this.activeTree && this.assay) {
      this.duel = new DuelSession(this.assay.file, duel.duel, new Set(duel.known), duel);
    }
  }
}

/**
 * The authored answer for a later selection: the last `repeats` entry at or
 * below the selection number, or the pre-W1 single `repeat` as the second
 * selection's line. Clamps at the last authored variant by construction --
 * there is nothing after the last entry to move on to.
 */
function repeatFor(option: DialogueOption, selection: number): DialogueRepeat | null {
  const authored = [...(option.repeats ?? [])].filter((r) => r.selection <= selection)
    .sort((a, b) => a.selection - b.selection);
  const last = authored.at(-1);
  if (last) return last;
  if (option.repeat) return { selection: 2, say: option.repeat };
  return null;
}

