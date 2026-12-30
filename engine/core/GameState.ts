import type { ActOpening, Condition, FlagValue, FlagWrites,
  ContentBundle, Entrance, Exit, Interactable, MapLocation, Point, RoomFile, WalkableRegion, PlaytestFixture, PuzzleStatus, CombinationPair,
  SpokenLine,
} from './types.ts';
import { cameraAt, cameraFollow, cameraYFor, roomWidth } from './Camera.ts';
import { NATIVE_WIDTH, PLAY_HEIGHT as PLAY_HEIGHT_WORLD } from '../render/Screen.ts';
import { heightIn, WalkBoxes, type Route } from './WalkBoxes.ts';
import { FlagStore } from './FlagStore.ts';
import { DialogueRunner } from './DialogueRunner.ts';
import { CARRY_VERBS, VerbSystem, type ResolvedAction } from './VerbSystem.ts';
import { SAVE_VERSION, SaveManager, type SaveFile, type StorageLike } from './SaveManager.ts';
import { migrateSave } from './SaveMigration.ts';
import { MenuSystem } from './MenuSystem.ts';
import { MachineSettings } from './MachineSettings.ts';
import { pureResolution } from './Assertions.ts';

/** A point that declares no surface has none. Not a name, and not anybody's. */
const NO_SURFACE = '';
import { commitBundle, flagEffects, localJournals, type DurableWorld, type JournalSource } from './Commit.ts';
import type { ActionTransaction, DurableEffect, FinishReason } from './runtime-types.ts';

export interface InteractionResult {
  say: string | null;
  /** Doc 30 §5: further utterances after `say`, first selection only. */
  then?: SpokenLine[];
  /** Who speaks `say`, when it is not the actor. */
  by?: string;
  /** His clip's frames held over the lines, one a line (ResponseRule.holds). */
  holds?: { clip: string; frames: number[] };
  /** `say` is a stage direction (doc 58). */
  direction?: boolean;
  /** Where the scene leads once its lines have been read; the room has not changed yet. */
  goesTo?: string;
  /** The room HAS changed and the lines are said there, the first `pause` seconds after (errata 121 B). */
  arrives?: boolean;
  pause?: number;
  enteredDialogue: boolean;
  /**
   * THE TREE THIS RESPONSE OPENS, ONCE ITS LINES HAVE BEEN READ (errata 239). Absent when the tree is already open:
   * a response that says nothing of its own opens its tree at once, as before. See GameState.owesTree.
   */
  opens?: string;
  changedRoom: boolean;
  /** Which written line `say` was (ResolvedAction.variant), for the sounds doc 45 ties to one. */
  variant?: number;
  /** The room it was resolved in, captured before any room change. */
  room?: string;
}

/**
 * What a verb on a target WOULD do. Produced without touching anything.
 *
 * Doc 34 section 1.2's third defect: "Object state/take/room change occurs
 * before the response line finishes." Everything that used to happen inside
 * interact() before the line is described here instead.
 */
export interface InteractionResolution {
  readonly target: Interactable;
  readonly verb: string;
  /** The room the interaction was resolved in. Effect keys are scoped to it. */
  readonly room: string;
  /** The room key of the target, captured before any room change. */
  readonly objectKey: string;
  readonly action: ResolvedAction;
  /** True when this is a doorway being walked through rather than asked about. */
  readonly transit: boolean;
  /** Where the player ends up, from transit or from the response's goto. */
  readonly destination: string | null;
  /** The tree this response opens once it has finished performing. */
  readonly dialogue: string | null;
  readonly say: string | null;
  readonly by?: string;
  /** His clip's frames over the lines (ResponseRule.holds). */
  readonly holds?: { clip: string; frames: number[] };
  /** `say` is a stage direction (doc 58). */
  readonly direction?: boolean;
  readonly then?: SpokenLine[];
  /** Where the scene leads once its lines have been read (see resolveInteraction). */
  readonly goesTo?: string;
  /** The scene is played where the exit goes, after arriving (errata 121 B). */
  readonly arrives?: boolean;
  readonly pause?: number;
  readonly effects: readonly DurableEffect[];
}

/**
 * One interaction, from reservation to settle.
 *
 * ERRATA 48, which is what this class exists for: "The build writes flags
 * inside resolution and applies object state and inventory BEFORE the line
 * finishes. A puzzle is therefore mechanically solved before it has been
 * performed, and the player sees consequence before cause. Canonical order,
 * binding: stage · chore · sound · line · object state · flags · inventory ·
 * settle."
 *
 * Staging, chore and sound belong to the scene and to step C; the four this
 * owns are line, object state, flags and inventory, and it owns them in that
 * order because the journal will not let it emit them in any other.
 */
export class Interaction {
  readonly resolution: InteractionResolution;
  readonly tx: ActionTransaction;

  private readonly state: GameState;
  private finished: FinishReason | null = null;

  constructor(state: GameState, resolution: InteractionResolution, tx: ActionTransaction) {
    this.state = state;
    this.resolution = resolution;
    this.tx = tx;
  }

  get settled(): boolean {
    return this.finished === 'settled';
  }

  /**
   * Hands the response line to the presentation and marks the line phase.
   *
   * Returns the line rather than drawing it: nothing in engine/core may know
   * what a screen is. A silent action -- a doorway walked through, a
   * combination with no written pair -- has no line and marks no line phase.
   */
  presentLine(): string | null {
    if (this.resolution.say !== null && !this.tx.journal.has('line')) {
      this.tx.journal.mark('line');
      this.tx.phase = 'line';
    }
    return this.resolution.say;
  }

  /** The line is over, by reading or by skip. Section 9.1's sixth marker. */
  lineSettled(): void {
    if (this.tx.journal.has('line') && !this.tx.journal.has('lineSettle')) {
      this.tx.journal.mark('lineSettle');
    }
  }

  /**
   * Applies the reserved bundle in phase order and releases the transaction.
   *
   * Doc 31 section 5.1's settle step: "apply downstream availability, clear
   * the transaction, persist at the stable state, then return control."
   * Skipping the line "commits steps 5-8 exactly once; it never cancels or
   * doubles the result" -- which here is free, because the journal refuses a
   * second worldState marker.
   */
  settle(): InteractionResult {
    if (this.finished !== null) throw new Error(`Interaction already finished: ${this.tx.id}`);
    this.lineSettled();
    this.state.applyInteraction(this);
    this.tx.phase = 'settling';
    this.tx.journal.mark('stable');
    this.tx.journal.release();
    this.finished = 'settled';
    return {
      say: this.resolution.say,
      ...(this.resolution.by ? { by: this.resolution.by } : {}),
      ...(this.resolution.direction ? { direction: true } : {}),
      ...(this.resolution.holds ? { holds: this.resolution.holds } : {}),
      then: this.resolution.then,
      ...(this.resolution.goesTo ? { goesTo: this.resolution.goesTo } : {}),
      ...(this.resolution.arrives ? { arrives: true, ...(this.resolution.pause ? { pause: this.resolution.pause } : {}) } : {}),
      enteredDialogue: this.resolution.dialogue !== null,
      ...(this.resolution.dialogue !== null && this.state.owesTree(this.resolution) ? { opens: this.resolution.dialogue } : {}),
      changedRoom: this.resolution.destination !== null,
      ...(this.resolution.action.variant ? { variant: this.resolution.action.variant } : {}),
      room: this.resolution.room,
    };
  }

  /** Drops the interaction without applying it, and hands its ids back. */
  abandon(reason: FinishReason): void {
    if (this.finished) return;
    this.tx.journal.release();
    this.finished = reason;
  }

  finishedWith(): FinishReason | null {
    return this.finished;
  }
}

/**
 * Ties the flag store, verb system, dialogue runner, room loader and save
 * system together. Deliberately free of Phaser so it can be driven headlessly
 * by the validation harness.
 */
export class GameState {
  readonly flags: FlagStore;
  readonly verbs: VerbSystem;
  readonly dialogue: DialogueRunner;
  readonly saves: SaveManager;
  readonly menu: MenuSystem;
  /** The machine's settings: kept apart from every save (doc 33 section 7.3). The title's stamp is one (errata 259). */
  readonly machine: MachineSettings;
  readonly content: ContentBundle;

  private currentRoomId: string;
  private inventory: string[] = [];
  private reputation = 0;
  /** The room walked out of, so the arrival point can be chosen. Doc 21 gap 7. */
  private cameFrom: string | null = null;
  /**
   * The room the map was opened FROM, while it is open or was last closed.
   * Closing the map back onto that room is a return; travelling on the map to
   * any OTHER room is an arrival, even one he has stood in before
   * (resumeStanding). Not saved: a load forgets where he stood anyway, so a
   * map reached through a load has no room to return to.
   */
  private mapOpenedFrom: string | null = null;
  /** The flags as they stood as he walked into the current room, before its onEnter writes (arrivalOf). */
  private enteredWith: { room: string; flags: ReturnType<FlagStore['snapshot']> } | null = null;
  /** The item the next verb applies WITH, not the item it applies TO. */
  private held: string | null = null;
  /**
   * THE TARGETS `itemTarget` MADE, so an item is told from a room object by
   * what it IS rather than by its id. Room 34's THE TUNING FORK and Room 11's
   * THE HANDKERCHIEF are hotspots whose ids are item ids; keyed by id alone
   * they shared the item's line cursor and state (the items audit, errata 140).
   */
  private readonly itemTargets = new WeakSet<Interactable>();
  /** First visible inventory row. Errata ruling 26's scrollable list. */
  private scroll = 0;
  private boxCache: WalkBoxes | null = null;
  private boxesFor: string | null = null;
  /** Which gated boxes were enabled when the cache was built. */
  private boxFloor = '';
  /** Doc 22 item 9: runtime object state, keyed room/object. Saved. */
  private objectStates = new Map<string, string>();
  /** Objects whose ownership has passed to the actor. Saved. */
  private taken = new Set<string>();
  /**
   * PUZZLE PROGRESS, by canonical id. The milestone a dialogue `rephrase`
   * waits on (WIN_A2's wait question after C5) and the state a later scene
   * will read. No writer exists yet: doc 36 Q112 records the contract.
   */
  private puzzles = new Map<string, PuzzleStatus>();
  /**
   * Where transactions get their journals, and therefore which EffectOwnership
   * registry they claim into.
   *
   * One per GameState by default. Step D hands the live RuntimeCoordinator in
   * here instead -- it satisfies JournalSource structurally -- and every
   * journal in the session then shares the coordinator's one registry, which
   * is what doc 34 section 4.6's second assertion needs to be able to fire
   * across systems rather than only within one.
   */
  private readonly journals: JournalSource;
  private serial = 0;

  constructor(content: ContentBundle, storage: StorageLike, journals?: JournalSource, saveKey?: string) {
    this.content = content;
    this.journals = journals ?? localJournals();
    this.flags = new FlagStore(content.flags);
    this.verbs = new VerbSystem(content.verbs, this.flags, content.verbFallbacks,
      content.combinations);
    this.verbs.reached = (puzzle) => this.puzzles.get(puzzle) === 'complete';
    this.dialogue = new DialogueRunner(content.dialogue, this.flags, this.journals, {
      reached: (puzzle) => this.puzzles.get(puzzle) === 'complete',
      set: (puzzle, status) => { this.puzzles.set(puzzle, status); },
      holds: (item) => this.carried.includes(item),
      grant: (items) => { for (const item of items) if (!this.inventory.includes(item)) this.inventory.push(item); },
      take: (items) => { this.inventory = this.inventory.filter((item) => !items.includes(item)); },
    }, content.assay ? {
      file: content.assay,
      // A WON DUEL'S YIELDS (doc 03: Document A and the watch). The tree may
      // not write inventory, so the game state takes them, once each.
      grant: (items) => {
        for (const item of items) if (!this.inventory.includes(item)) this.inventory.push(item);
      },
    } : undefined);
    this.dialogue.exitPool = content.exitPool ?? [];
    // A PLAYTEST FIXTURE SAVES UNDER ITS OWN KEY, so a review session's
    // autosaves never overwrite the player's real game.
    this.saves = saveKey ? new SaveManager(storage, saveKey) : new SaveManager(storage);
    // THE MACHINE'S SETTINGS ARE NOT THE GAME'S (doc 33 section 7.3; errata
    // 154 A): text speed is kept under its own key in the same storage, and
    // nothing in save, load or reset below touches it.
    this.machine = new MachineSettings(storage);
    this.menu = new MenuSystem(content.menu, this.saves,
      (id) => content.rooms.get(id)?.name ?? id, this.machine);
    this.currentRoomId = content.manifest.startRoom;
    this.inventory = this.startingInventory();
  }

  /** Doc 01: the fork is his one tool and never leaves the inventory. */
  private startingInventory(): string[] {
    return [...this.content.items.values()]
      .filter((item) => item.startsHeld)
      .map((item) => item.id);
  }

  /**
   * What he is carrying: the inventory, less anything whose `lostWhen` now
   * holds, plus anything whose `heldWhen` does (ItemFile.heldWhen). Derived
   * every time from the flags, so a save restores it by restoring them.
   */
  get carried(): string[] {
    const items = this.content.items;
    const lost = (id: string) => {
      const rule = items.get(id)?.lostWhen;
      return rule !== undefined && this.flags.test(rule);
    };
    const out = this.inventory.filter((id) => !lost(id));
    for (const item of items.values()) {
      if (item.heldWhen && this.flags.test(item.heldWhen) && !out.includes(item.id) && !lost(item.id)) {
        out.push(item.id);
      }
    }
    return out;
  }

  get heldItem(): string | null {
    return this.held;
  }

  /**
   * Picks an item up as the thing the next verb is applied WITH.
   *
   * Clicking the same item again puts it down, which is the only way back out
   * of a held state with a mouse and no second button.
   */
  holdItem(id: string | null): void {
    this.held = this.held === id ? null : id;
  }

  itemNamed(id: string): string {
    const item = this.content.items.get(id);
    const by = item?.shortWhen?.find((one) => this.flags.test(one.when));
    return by?.name ?? item?.name ?? id;
  }

  /**
   * What the panel draws for an item. Errata ruling 26 point 2.
   *
   * The short name if one is authored, the full name otherwise. Never a
   * computed truncation: three of the Act II items differ only in their
   * parenthetical, and cutting them to the panel width would render two of
   * them identically and quietly delete a running gag. check-item-names
   * fails the build if a name does not fit or if two rows would draw the
   * same, which is the part that actually protects it.
   */
  itemLabel(id: string): string {
    const item = this.content.items.get(id);
    const by = item?.shortWhen?.find((one) => this.flags.test(one.when));
    return by?.short ?? item?.short ?? item?.name ?? id;
  }

  get inventoryScroll(): number {
    return this.scroll;
  }

  /**
   * Moves the inventory window, clamped to what is actually carried.
   *
   * BY WHOLE ROWS when the panel says how wide a row is (`perRow`). The grid
   * is four across (errata 29), and moving it one item at a time slid every
   * icon one cell along and wrapped the first of each row onto the row above,
   * so nothing stayed where the player had just seen it (the items audit,
   * errata 140). A row at a time, the bottom row comes up to the top.
   */
  scrollInventory(by: number, visible: number, perRow = 1): void {
    const rows = Math.ceil(Math.max(0, this.carried.length - visible) / perRow);
    const last = rows * perRow;
    const row = Math.round(this.scroll / perRow) * perRow;
    this.scroll = Math.max(0, Math.min(last, row + by * perRow));
  }

  /**
   * An inventory item as a verb target.
   *
   * Items carry the same `responses`/`overrides` shape a hotspot carries, so
   * they resolve through the same verb system. There is deliberately no
   * second resolver: two paths to a line is two places for a line to differ
   * from what was written.
   */
  itemTarget(id: string): Interactable | undefined {
    const item = this.content.items.get(id);
    if (!item) return undefined;
    const target: Interactable = {
      id: item.id,
      name: item.name,
      rect: [0, 0, 0, 0],
      colour: 0,
      responses: item.responses,
      overrides: item.overrides,
    };
    this.itemTargets.add(target);
    return target;
  }

  /**
   * WHAT A CLICK ON AN INVENTORY ITEM DOES, decided here so a test can hold it
   * (GameScene.onInventoryClick performs it). A verb that does not carry
   * answers about the item where it is. With USE selected and a DIFFERENT
   * item already in hand, the click finishes the sentence the line has been
   * reading out -- "Use THE TUNING FORK on THE LETTER" -- through doc 24's
   * tiers (doc 22: "item-to-item sentences"). It used to swap the held item,
   * so that sentence was never performed (the items audit, errata 140).
   * Otherwise the item is picked up, or put down if it is the one in hand.
   */
  inventoryClick(id: string): 'answer' | 'apply' | 'hold' {
    const verb = this.verbs.selectedVerb;
    if (verb && !this.verbs.carries(verb)) return 'answer';
    if (verb && this.held !== null && this.held !== id) return 'apply';
    return 'hold';
  }

  /** True for a target `itemTarget` made: an inventory item, not a room object that shares its id. */
  isItemTarget(target: Interactable): boolean {
    return this.itemTargets.has(target);
  }

  /** The declared arrival point for entering `roomId` out of `from`. */
  entranceInto(roomId: string, from: string | null): Entrance | undefined {
    const entrances = this.content.rooms.get(roomId)?.entrances ?? [];
    return entrances.find((entrance) => entrance.from === from && entrance.at)
      ?? entrances.find((entrance) => entrance.at !== undefined && entrance.from === 'default');
  }

  get previousRoomId(): string | null {
    return this.cameFrom;
  }

  /**
   * THAD'S REPUTATION: the furthest state in doc 07's order whose headline
   * puzzle (doc 06's propagation table, `reputation.setBy`) is complete.
   * Errata 116: it was a number nothing ever raised, so every townsperson
   * said his R_NOBODY line for the whole game.
   */
  get reputationIndex(): number {
    const { states, setBy } = this.content.reputation;
    if (!setBy) return this.reputation;
    let index = 0;
    states.forEach((state, at) => {
      const puzzle = setBy[state];
      if (puzzle && this.puzzles.get(puzzle) === 'complete') index = Math.max(index, at);
    });
    return index;
  }

  get roomId(): string {
    return this.currentRoomId;
  }

  get room(): RoomFile {
    const room = this.content.rooms.get(this.currentRoomId);
    if (!room) {
      throw new Error(`Unknown room: ${this.currentRoomId}`);
    }
    return room;
  }

  /**
   * Hotspots and exits together, in the order they should hit-test.
   *
   * Exits first. A doorway is a small, specific target that sits inside a
   * large piece of scenery -- all three of Room 2's doors fall within THE
   * FALSE FRONTS, and the road to the claims falls within THE MUD. Testing
   * scenery first made every exit in the room unclickable.
   *
   * Targets whose `when` does not hold are not here at all, per ruling 19a.
   * Filtered rather than hidden: a target that fails its gate must not be
   * findable, hit-testable, or countable, because the two halves of a state
   * change share a rect and the wrong half would answer first.
   */
  get targets(): Interactable[] {
    const room = this.room;
    // Under a paper that fills the frame (actorHiddenWhen.covers) the ways out are not pointed at either.
    return [...(this.roomCovered ? [] : room.exits), ...room.hotspots].filter(
      // An object the actor owns is not in the room. Doc 22 item 9: taking
      // something is an ownership change, so it leaves the room the same way
      // a gated hotspot does -- filtered out entirely, not drawn dim.
      (target) => this.flags.test(target.when)
        && (!target.whenAny?.length || target.whenAny.some((one) => this.flags.test(one)))
        && !this.taken.has(this.key(target.id))
        && Object.entries(target.holding ?? {}).every(([item, held]) => this.carried.includes(item) === held),
    );
  }

  /**
   * THE MAP IS A WAY OUT OF THE ROOM, and it is no way round a door that will not let him go (errata 414). Where every
   * way out open now refuses him (`transitScene` with `stays`), the map button gets the first one's refusal: the exit
   * is returned for the scene to try. Otherwise null, and the map opens.
   */
  get wayOutRefused(): Exit | null {
    const ways = this.room.exits.filter((exit) => this.targets.includes(exit));
    const refusing = ways.filter((exit) => exit.transitScene?.find((rule) => this.flags.test(rule.when))?.stays === true);
    return ways.length > 0 && refusing.length === ways.length ? refusing[0]! : null;
  }

  /**
   * NO MAP WHERE THERE IS NOWHERE TO GO (errata 414): a room with no way out of it at all, and the last room before
   * the one the game ends in. The button is not drawn and does nothing.
   */
  get mapShut(): boolean {
    const exits = this.room.exits;
    return !this.isMap && exits.every((exit) => this.content.rooms.get(exit.to)?.endsGame === true);
  }

  private key(objectId: string, item = false): string {
    return `${this.scopeOf(item)}/${objectId}`;
  }

  /** A target's key: an item's in the inventory's scope, anything else in the room's. */
  private keyOf(target: Interactable): string {
    return this.key(target.id, this.isItemTarget(target));
  }

  /**
   * Which scope an object's keys belong to: the room, or the inventory.
   *
   * AN ITEM IS NOT IN A ROOM. Its response index, its taken-once record and
   * its state all belong to the item, so keying them to wherever the player
   * happened to be standing would reset a letter's repeat lines every time he
   * walked through a door -- and would give one letter as many independent
   * histories as there are rooms.
   *
   * AND A ROOM OBJECT IS NOT AN ITEM BECAUSE IT SHARES AN ID WITH ONE. This
   * once asked `content.items.has(id)`, so Room 34's THE TUNING FORK -- a
   * hotspot -- was keyed into the inventory, and the response cursor that
   * should have been the item's was the ROOM's: the letter's repeat lines
   * started again in every room (the items audit, errata 140).
   */
  private scopeOf(item: boolean): string {
    return item ? 'inventory' : this.currentRoomId;
  }

  /** The object's current state, or its declared initial one. */
  stateOf(target: Interactable): string | undefined {
    return this.objectStates.get(this.keyOf(target)) ?? target.state;
  }

  /**
   * The state of a MOVER, from the same store a hotspot's comes from.
   *
   * Q38: the coach must show a shut door and an open one, and a mover has
   * clips rather than states. This is the seam -- `objectStates` is keyed
   * "room/object", is already saved, and is doc 22 item 9's mechanism; the
   * clip lookup consults it and nothing new stores anything.
   *
   * A mover with no entry answers undefined, which is what every character
   * answers and what a clip with no `state` matches.
   */
  moverState(moverId: string): string | undefined {
    return this.objectStates.get(this.key(moverId));
  }

  /** The named object's current state in this room, by id; undefined when no such object. */
  objectStateById(id: string): string | undefined {
    const target = this.targets.find((candidate) => candidate.id === id);
    return target ? this.stateOf(target) : undefined;
  }

  /** What this object looks like and covers right now. */
  presentation(target: Interactable) {
    const state = this.stateOf(target);
    return (state && target.states?.[state]) || undefined;
  }

  setState(target: Interactable, state: string): void {
    this.objectStates.set(this.keyOf(target), state);
  }

  /**
   * The same store, keyed by a MOVER id rather than by a target.
   *
   * A mover has no rect and is not an Interactable, so it cannot go through
   * `setState` above -- but it is the same fact in the same map under the same
   * key, which is what makes it save and restore for free.
   *
   * `undefined` CLEARS it, which is how the coach's door shuts: back to the
   * declared default rather than to a state called "shut" that no clip
   * declares. `clipOf` is exact-match-then-fall-back, so a cleared state
   * resolves to the plain clip exactly as a mover that never had one does.
   */
  setMoverState(moverId: string, state: string | undefined): void {
    if (state === undefined) this.objectStates.delete(this.key(moverId));
    else this.objectStates.set(this.key(moverId), state);
  }

  /** Every object in the current room that draws something for its state. */
  get statefulTargets(): Interactable[] {
    return this.targets.filter((target) => this.presentation(target)?.image);
  }

  /** What a target or a figure is called right now (Interactable.names). */
  nameOf(target: { name: string; names?: { when: Condition; name: string }[] }): string {
    return target.names?.find((one) => this.flags.test(one.when))?.name ?? target.name;
  }

  findTarget(id: string): Interactable | undefined {
    return this.targets.find((target) => target.id === id);
  }

  /** True on Room 0, which is a menu that looks like a place. Doc 20 rule 5. */
  get isMap(): boolean {
    return this.room.kind === 'map';
  }

  /**
   * Where he is standing, per room, so a RETURN is not an arrival.
   *
   * OPENING A MENU SHOULD NOT BE A MOVE, and it was one. The map is a room --
   * doc 20 rule 5's "a menu that looks like a place" -- so closing it
   * re-entered the road, and room entry places him at the entrance. He walked
   * to x691 and came back at x960. Doc 20 rule 2 makes the map always
   * reachable, so under that bug CHECKING WHERE YOU ARE RELOCATED YOU.
   *
   * Loading a save did the same thing for the same reason: the payload had
   * eight fields and not one of them was where he was standing.
   */
  private standing = new Map<string, [number, number]>();
  /** How far the view has scrolled in the current room. Always 0 if it fits. */
  private camera = 0;
  /** How far the view has scrolled DOWN, in a zoomed room (RoomFile.zoom). Always 0 in any other. */
  private cameraYNow = 0;
  /** Where the view is easing to, up and down (errata 312). */
  private cameraYWanted = 0;
  /**
   * Who the view is tracking, or null for nobody.
   *
   * NULL IS A PINNED VIEW, not a broken one: `{ do: 'camera', to: x }` sets
   * it, and the view then stays where it was put until something hands it
   * back. The player's id is the default and is restored on every room entry,
   * so a beat that forgets to hand it back cannot strand a later room.
   */
  private cameraFollows: string | null = null;
  /**
   * ERRATA 158: the room a cut-away left, and the view there, while one is
   * showing. A cut-away is NOT AN ARRIVAL: `cutTo` changes which room is
   * drawn and nothing else -- no `onEnter` writes, no first-sight lines, no
   * autosave -- and `cutBack` puts the room and the view back as they were.
   */
  private cutawayFrom: { room: string; camera: number; follows: string | null } | null = null;

  /**
   * Where the followed mover is standing, once a tick.
   *
   * SEPARATE FROM `rememberStanding` BECAUSE THEY ARE DIFFERENT FACTS. Where
   * the PLAYER stands is saved and restored; what the VIEW tracks may be the
   * coach, and a coach's position is not a resumed standing position.
   */
  followCamera(actor: string, x: number, y?: number, lookingUp = false): void {
    if (this.isMap || this.cutawayFrom || this.cameraFollows !== actor) return;
    this.camera = cameraFollow(x, this.roomWidth, this.camera, this.viewWidth);
    // UP AND DOWN, EASED (errata 312): a zoomed street follows him up a porch's steps and back, a few pixels a frame
    // rather than at once, so a step up does not jolt the whole street; and it looks up while the player points high.
    if (y !== undefined) this.cameraYWanted = cameraYFor(y, PLAY_HEIGHT_WORLD, this.viewHeight, lookingUp, this.room.viewFloor ?? 0);
    const gap = this.cameraYWanted - this.cameraYNow;
    this.cameraYNow = Math.abs(gap) <= 2 ? this.cameraYWanted : Math.round(this.cameraYNow + gap * 0.12);
  }

  /** On entering or loading: the view up and down where he will stand, at once, not eased (errata 312). */
  private cameraYSnapTo(feetY: number): void {
    this.cameraYWanted = cameraYFor(feetY, PLAY_HEIGHT_WORLD, this.viewHeight, false, this.room.viewFloor ?? 0);
    this.cameraYNow = this.cameraYWanted;
  }

  /** The room's zoom (RoomFile.zoom): 1 unless the room says otherwise. */
  get zoom(): number {
    return this.isMap ? 1 : this.room.zoom ?? 1;
  }

  /** How much of the room the view shows across, in room pixels. */
  get viewWidth(): number {
    return NATIVE_WIDTH / this.zoom;
  }

  /** And up and down. */
  get viewHeight(): number {
    return PLAY_HEIGHT_WORLD / this.zoom;
  }

  /** How far the view has scrolled down. Always 0 in a room that is not zoomed. */
  get cameraY(): number {
    return this.zoom === 1 ? 0 : this.cameraYNow;
  }

  /**
   * A point in the room, as a point on the screen: the inverse of toWorld (errata 312). What is drawn after the
   * world pass -- speech over a head, a bark -- is placed with it.
   */
  toScreen(worldX: number, worldY: number): { x: number; y: number } {
    return { x: (worldX - this.camera) * this.zoom, y: (worldY - this.cameraY) * this.zoom };
  }

  /** A point on the screen, as a point in the room, both coordinates (errata 312; toWorld is x alone). */
  toWorldPoint(screenX: number, screenY: number): { x: number; y: number } {
    return { x: screenX / this.zoom + this.camera, y: screenY / this.zoom + this.cameraY };
  }

  /** Whether a cut-away is showing (errata 158). */
  /** The room a cut-away left and will come back to (errata 158); null when not cut away. */
  get cutawayHome(): string | null {
    return this.cutawayFrom?.room ?? null;
  }

  get inCutaway(): boolean {
    return this.cutawayFrom !== null;
  }

  /**
   * ERRATA 158: shows `roomId` without arriving in it, the view at its middle.
   * The player is not there; the scene draws nobody of his.
   */
  cutTo(roomId: string): void {
    if (!this.content.rooms.has(roomId)) throw new Error(`Unknown room: ${roomId}`);
    if (this.cutawayFrom) return;
    this.cutawayFrom = { room: this.currentRoomId, camera: this.camera, follows: this.cameraFollows };
    this.currentRoomId = roomId;
    this.boxCache = null;
    this.cameraFollows = null;
    const width = roomWidth(this.content.rooms.get(roomId)?.size);
    this.camera = cameraAt(width / 2, width);
  }

  /** Errata 158: back to the room the cut-away left, and the view as it was. */
  cutBack(): void {
    const from = this.cutawayFrom;
    if (!from) return;
    this.cutawayFrom = null;
    this.currentRoomId = from.room;
    this.boxCache = null;
    this.camera = from.camera;
    this.cameraFollows = from.follows;
  }

  /** Who the view is tracking. The scene reads it to know whose x to send. */
  get cameraFollowing(): string | null {
    return this.cameraFollows;
  }

  /** Called every frame by the scene. Never while the map is up. */
  rememberStanding(x: number, y: number): void {
    // He is not in a cut-away's room, so where he stands is not its fact.
    if (this.isMap || this.cutawayFrom) return;
    this.standing.set(this.currentRoomId, [Math.round(x), Math.round(y)]);
  }

  /** The room's whole width. Absent `size` means the window's. */
  get roomWidth(): number {
    return roomWidth(this.room.size);
  }

  /** How far the view has scrolled. Always 0 in a room that fits. */
  get cameraX(): number {
    return this.camera;
  }

  /**
   * A point on the screen, as a point in the room.
   *
   * THE ONE PLACE THE TWO SPACES MEET. Everything drawn in the world pass is
   * shifted by `-cameraX`, so everything hit-tested against the world has to
   * be shifted back by `+cameraX`, and a hotspot is clickable exactly where it
   * is drawn. y is untouched: the view scrolls sideways only.
   *
   * It lives here rather than in the scene because the renderer and the hit
   * test must not each keep their own idea of where the view is -- that is
   * R5i, two mechanisms agreeing until one of them changes.
   */
  toWorld(screenX: number): number {
    return screenX / this.zoom + this.camera;
  }

  /**
   * Doc 22 line 414's `camera` step, as the fenced minimum.
   *
   * `to` LOOKS AT a world x -- centred and then clamped, the same arithmetic
   * an entry uses -- and stops the view following. `follow` gives it to a
   * named mover. A beat that wants the view somewhere must be able to say so
   * and then hand it back, or the next walk snaps it.
   *
   * BOTH TOGETHER ARE LEGAL and mean "look here, then track him from there",
   * which is the only sensible reading. `to` is applied first, so the follow
   * starts its dead zone from where the cut put it.
   */
  moveCamera(to: number | undefined, follow: string | undefined): void {
    if (to !== undefined) {
      this.cameraFollows = null;
      this.camera = cameraAt(to, this.roomWidth, this.viewWidth);
    }
    if (follow !== undefined) this.cameraFollows = follow;
  }

  /**
   * Where to put him on entering, when this is a RETURN rather than an
   * arrival: the map closed back onto the room it was opened from, or a load.
   * Walking through a door is an arrival and still uses the entrance, because
   * coming in through a door is exactly what an entrance is for.
   *
   * TRAVELLING BY THE MAP TO ANOTHER ROOM IS AN ARRIVAL, even to one he has
   * stood in before. The rule used to be "anything off the map is a return",
   * and every map-only room he had visited once then skipped its arrival
   * lines, scenes and accosts for the rest of the session: Pratt at the
   * registrar's counter (doc 57 D6) could never play, and Boot Hill on the
   * funeral day never ended the day (D4). Opening and closing the map is not a
   * move; going somewhere on it is.
   *
   * The map is recognised by its own `kind`, so no `.ts` file names Room 0.
   */
  resumeStanding(from: string | null): [number, number] | undefined {
    const fromMap = from !== null && this.content.rooms.get(from)?.kind === 'map';
    const returning = from === null || (fromMap && this.mapOpenedFrom === this.currentRoomId);
    return returning ? this.standing.get(this.currentRoomId) : undefined;
  }

  /**
   * WHAT THE ROOM HE HAS JUST WALKED INTO SAYS: whether its own lines are held
   * (`sayOnce` already true, or `sayWhen` not holding) and which arrival scenes
   * play -- decided against the flags AS THEY STOOD AS HE WALKED IN, before
   * the room's onEnter writes landed.
   *
   * `sayOnce` names a flag onEnter itself sets ("the lines play before the
   * flag lands and never again after"), and GameScene used to read it after
   * the writes: Main Street's first-sight lines were held on the very first
   * visit and never played. Found by the continuous playthrough.
   *
   * After a load or a fixture nothing was written on the way in, so the flags
   * as they are now are the flags he walked in with.
   */
  arrivalOf(): { held: boolean; scenes: NonNullable<NonNullable<RoomFile['onEnter']>['scenes']> } {
    const entry = this.room.onEnter;
    let test = (condition?: Condition) => this.flags.test(condition);
    if (this.enteredWith?.room === this.currentRoomId) {
      const before = new FlagStore(this.content.flags);
      before.restore(this.enteredWith.flags);
      test = (condition?: Condition) => before.test(condition);
    }
    const held = Boolean(entry?.sayOnce && test({ [entry.sayOnce]: true }))
      || (entry?.sayWhen !== undefined && !test(entry.sayWhen));
    return { held, scenes: (entry?.scenes ?? []).filter((scene) => test(scene.when)) };
  }

  /**
   * Map destinations Thad currently knows about.
   *
   * A location whose room is not in the manifest still appears: doc 20 rule 3
   * says the map records what Thad has learned, and what we have got round to
   * building is not something he knows about. It draws dim and does not
   * travel, which is honest on screen and in the build output both.
   */
  get mapLocations(): { location: MapLocation; label: string; built: boolean }[] {
    return (this.room.locations ?? [])
      .filter((location) => this.flags.test(location.when)
        && Object.entries(location.holding ?? {}).every(([item, held]) => this.carried.includes(item) === held))
      .map((location) => {
        const room = this.content.rooms.get(location.room);
        return {
          location,
          label: room?.name ?? location.label ?? location.id,
          built: room !== undefined,
        };
      });
  }

  /** Doc 20 rule 5: travel is instant. Nothing walks anywhere. */
  travelTo(location: MapLocation): boolean {
    if (!this.content.rooms.has(location.room)) return false;
    this.enterRoom(location.room);
    return true;
  }

  targetAt(x: number, y: number): Interactable | undefined {
    return this.targets.find((target) => {
      // Per-state bounds, per doc 22. An open door is a different shape from
      // a shut one, and hit-testing the shut one's rect after it opens is the
      // kind of wrongness nobody reports because it nearly works.
      const [tx, ty, tw, th] = this.presentation(target)?.bounds ?? target.rect;
      return x >= tx && x < tx + tw && y >= ty && y < ty + th;
    });
  }

  /**
   * Walks into a room and saves on arrival.
   *
   * The autosave here is doc 34 section 1.2's FOURTH defect -- "enterRoom()
   * applies onEnter and autosaves immediately", where D29/D33 permit an
   * autosave only after destination ingress settles. That is step D's, and it
   * is left exactly as it was found. What step B does change is that an
   * interaction no longer arrives through this door: it arrives through
   * `arrive()` and saves once at its own settle, so a save can no longer land
   * between a response's room change and its flags.
   */
  enterRoom(roomId: string): void {
    this.arrive(roomId);
    this.autosave();
  }

  private arrive(roomId: string): void {
    if (!this.content.rooms.has(roomId)) {
      throw new Error(`Unknown room: ${roomId}`);
    }
    this.cameFrom = this.currentRoomId;
    if (this.content.rooms.get(roomId)?.kind === 'map' && this.content.rooms.get(this.cameFrom)?.kind !== 'map') {
      this.mapOpenedFrom = this.cameFrom;
    }
    this.currentRoomId = roomId;
    this.boxCache = null;
    // THE VIEW GOES BACK TO HIM ON EVERY ENTRY. A beat that pinned the camera
    // and never handed it back can hold the view still for the rest of its own
    // room, which is visible and recoverable; carrying that across a door is
    // neither, and it would be a save-game state that looks like a dead engine.
    this.cameraFollows = this.content.actor.id;
    // CLAMPED BEFORE THE FIRST FRAME DRAWS, not after. Arriving at x=3200 with
    // the camera still at 0 and correcting on frame two is a visible jolt on
    // every entry, and it would look like the plate loading late.
    //
    // Wherever he will be standing: the resumed position if this is a return,
    // else the entrance, else the middle. The scene places him from the same
    // three, so the view starts where he does.
    const resumed = this.resumeStanding(this.cameFrom);
    const entrance = this.entranceInto(roomId, this.cameFrom)?.at;
    const width = roomWidth(this.content.rooms.get(roomId)?.size);
    const entryX = resumed?.[0] ?? entrance?.[0] ?? width / 2;
    this.camera = cameraAt(entryX, width, NATIVE_WIDTH / (this.content.rooms.get(this.currentRoomId)?.zoom ?? 1));
    this.cameraYSnapTo(resumed?.[1] ?? entrance?.[1] ?? PLAY_HEIGHT_WORLD);
    // WHAT THE ROOM SAYS IS DECIDED AGAINST THE FLAGS AS HE WALKED IN, so it is
    // taken before the writes below land (arrivalOf).
    this.enteredWith = { room: roomId, flags: this.flags.snapshot() };
    // Errata 31c: standing somewhere is a thing that can happen to a player,
    // and no hotspot response can observe it. Applied before the autosave so
    // a save taken on arrival already knows where he has been.
    this.flags.applyWrites(this.content.rooms.get(roomId)?.onEnter?.set);
    // WRITTEN ON ENTERING, ONLY WHILE A CONDITION HOLDS (doc 57 C6: "once Thad
    // has left the office and come back"). Read after `set`, against the state
    // as he walks in.
    for (const rule of this.content.rooms.get(roomId)?.onEnter?.setWhen ?? []) {
      if (this.flags.test(rule.when)) this.flags.applyWrites(rule.set);
    }
  }

  /**
   * What a verb on a target would do, without doing any of it.
   *
   * Wrapped in pureResolution over the whole durable world -- flags, room,
   * objects, inventory, ownership and dialogue counts, which is doc 34
   * section 9.1's list -- so assertion 7 runs against real content on every
   * interaction in a dev build.
   *
   * The verb is passed IN rather than read from the selection, because errata
   * 28b's table decides it: the selection, or the object's own defaultVerb, or
   * the object's default regardless of selection on a right click. One place
   * works that out and this is not it.
   */
  resolveInteraction(target: Interactable, verb: string): InteractionResolution {
    return pureResolution(() => this.signature(), () => this.resolvePure(target, verb));
  }

  private resolvePure(target: Interactable, asked: string): InteractionResolution {
    const room = this.currentRoomId;
    // OPENING A BOOK IS READING IT (errata 414): a thing listed as read, with no line of its own for the verb, answers
    // with the line it has for the other, where the pool said it had no way in.
    const readings = this.content.verbFallbacks.readings;
    const verb = readings && asked === readings.verb && readings.targets.includes(`${room}/${target.id}`)
      && !target.responses?.[asked] && !target.overrides?.[asked] ? readings.as : asked;
    const item = this.isItemTarget(target);
    const objectKey = this.keyOf(target);

    // Going through a door is not a question about the door. Checked before
    // the verb resolves, so no line is produced and no pool is consumed --
    // otherwise OPEN on an exit would spend a fallback line on its way out.
    const transit = this.transitDestination(target, verb);
    if (transit) {
      const exit = target as Partial<Exit>;
      // A door that has been gone through is a door that is open. Reserved
      // here rather than through a response rule because doc 14 is explicit
      // that transit produces no line -- and a state change is not a line.
      const effects: DurableEffect[] = [];
      if (target.stateOnTransit) {
        effects.push({
          id: `act/${objectKey}/${verb}#transit:state`,
          kind: 'objectState',
          object: objectKey,
          state: target.stateOnTransit,
        });
      }
      // DOC 14: TRANSIT PRODUCES NO LINE, and a flag write is not a line --
      // the same argument `stateOnTransit` above is made from. Without this an
      // exit can write nothing at all: this branch returns before the response
      // resolves, so `set` on a response never fires for the verb that
      // actually goes through the door.
      const writes = exit.setOnTransitWhen === undefined || this.flags.test(exit.setOnTransitWhen)
        ? exit.setOnTransit ?? {} : {};
      for (const [flag, value] of Object.entries(writes)) {
        effects.push({
          id: `act/${objectKey}/${verb}#transit:flag:${flag}`, kind: 'flag', flag, value,
        });
      }
      if (exit.completesOnTransit && (exit.setOnTransitWhen === undefined || this.flags.test(exit.setOnTransitWhen))) {
        effects.push({ id: `act/${objectKey}/${verb}#transit:complete:${exit.completesOnTransit}`, kind: 'puzzleProgress',
          puzzle: exit.completesOnTransit, status: 'complete' });
      }
      // A DOOR THAT IS A BEAT (errata 84 E). Doc 57 A10's beat 4 "plays at the
      // office door as Thad leaves": the first `transitScene` rule whose
      // condition holds is spoken where he stands, its flags are written, and
      // the room changes once its last line has been read -- the archive
      // door's `goesTo`, for an exit. Doc 14's "transit produces no line" is
      // the rule for every other crossing.
      const scene = exit.transitScene?.find((rule) => this.flags.test(rule.when));
      if (scene && !exit.travelWhenTold) {
        for (const [flag, value] of Object.entries(scene.set ?? {})) {
          effects.push({ id: `act/${objectKey}/${verb}#scene:flag:${flag}`, kind: 'flag', flag, value });
        }
        // A BEAT PLAYED WHERE THE EXIT GOES (errata 121 B, doc 48 S7 beat 3 "at the coach stop"):
        // the room changes now, and its lines are said there once he has arrived.
        if (scene.arrives) {
          effects.push({ id: `act/${objectKey}/${verb}#transit:room`, kind: 'room', room: transit });
        }
        return {
          target, verb, room, objectKey,
          action: { say: scene.say ?? null, dialogue: null, goto: null, effects: [] },
          transit: true,
          destination: scene.arrives ? transit : null,
          ...(scene.arrives ? { arrives: true, ...(scene.pause ? { pause: scene.pause } : {}) } : {}),
          dialogue: null,
          say: scene.say ?? null,
          ...(scene.by ? { by: scene.by } : {}),
          ...(scene.holds ? { holds: scene.holds } : {}),
          then: scene.then,
          ...(scene.stays || scene.arrives ? {} : { goesTo: transit }),
          effects,
        };
      }
      // AN EXIT THAT TRAVELS WHEN TOLD DOES NOT TRAVEL NOW. Doc 17's ending is
      // a departure the player watches; an exit that moves you the instant you
      // touch it cannot also be one. The flag above releases the beat, and the
      // beat travels when it ends.
      if (!exit.travelWhenTold) {
        effects.push({ id: `act/${objectKey}/${verb}#transit:room`, kind: 'room', room: transit });
      }
      return {
        target, verb, room, objectKey,
        action: { say: null, dialogue: null, goto: null, effects: [] },
        transit: true,
        // NOT REPORTED WHEN THE TRAVEL IS HELD. `destination` is what the
        // caller reads to know the room changed -- it drives the autosave and
        // the scene's own room-change bookkeeping -- and claiming a
        // destination nobody went to would autosave a move that did not
        // happen.
        destination: exit.travelWhenTold ? null : transit,
        dialogue: null,
        say: null,
        effects,
      };
    }

    // WITH AN ITEM HELD, ONLY A CARRY VERB APPLIES IT. Doc 24's USE X ON Y is
    // the two-click sentence; LOOK AT, OPEN, PULL and the rest are questions
    // about the target and were never about what he happens to be holding.
    //
    // Without the `carries` test every verb went down the WITH path while
    // anything was held, so LOOK AT on the letter while holding the letter
    // resolved as LOOK AT THE LETTER ON THE LETTER -- a pair nobody authored,
    // which fell through to a pool and then to nothing. Reported as the
    // sentence repeating twice and doing nothing.
    //
    // VerbSystem.carries() already existed for exactly this distinction and
    // its own comment names the inverted question -- "the small set is the one
    // that CARRIES, not the one that answers" -- but only VerbSystem asked it.
    // R5o: the predicate was written, correct, and unreached by the branch it
    // was written for.
    const action = this.held && this.verbs.carries(verb)
      ? this.verbs.resolveWith(verb, this.held, target, room, this.carried, this.content.ambient.has(target.id))
      // An item's lines are the item's wherever he stands: its cursor is in
      // the inventory's scope, so its repeat variants do not start over in
      // every room, and a room object that shares its id keeps its own.
      : this.verbs.resolve(verb, target, item ? 'inventory' : room);

    // World state first, then flags, then inventory -- errata 48's order, as
    // the order the bundle is built in. Commit.ts groups by phase, so this is
    // legibility rather than mechanism, but the two agreeing is the point.
    const effects: DurableEffect[] = [];
    if (action.state) {
      effects.push({
        id: `act/${objectKey}/${verb}#state`,
        kind: 'objectState',
        object: objectKey,
        state: action.state,
      });
    }
    // A SCENE THAT LEADS SOMEWHERE IS SPOKEN WHERE IT IS SAID. Doc 57 E9's
    // archive door: the clerk's exchange, then the archive. Moved at once, the
    // first line hung over the archive and the rest were cancelled by the room
    // change (found building Room 8). A response with lines and a `goto`
    // reports the destination as `goesTo`; the scene moves once the last line
    // has been read. A bare `goto` still moves at once.
    const spoken = Boolean(action.say) || Boolean(action.then?.length);
    const goesTo = action.goto && spoken ? action.goto : null;
    const destination = goesTo ? null : action.goto ?? null;
    if (destination) {
      effects.push({ id: `act/${objectKey}/${verb}#room`, kind: 'room', room: destination });
    }
    effects.push(...action.effects);
    // A container's contents. Distinct from the ownership transfer below:
    // nothing about the hotspot itself enters the inventory, so this does not
    // require target.item and does not conflict with it.
    for (const [n, item] of (action.items ?? []).entries()) {
      effects.push({ id: `act/${objectKey}/${verb}#take${n}`, kind: 'inventoryAdd', item });
    }
    for (const [n, item] of (action.grants ?? []).entries()) {
      effects.push({ id: `act/${objectKey}/${verb}#grant${n}`, kind: 'inventoryAdd', item, keepsSource: true });
    }
    if (action.take && target.item) {
      // Doc 22 item 9's ownership half. It rides on the inventory effect
      // rather than on a second one because DurableEffect has no ownership
      // member: the object leaving the room and the item arriving in the
      // inventory are one transfer, and doc 31 groups ownership with pickup.
      effects.push({ id: `act/${objectKey}/${verb}#take`, kind: 'inventoryAdd', item: target.item });
    }

    return {
      target, verb, room, objectKey, action,
      transit: false,
      destination,
      dialogue: action.dialogue,
      say: action.say,
      ...(action.by ? { by: action.by } : {}),
      ...(action.direction ? { direction: true } : {}),
      // HIS PICTURE OVER A HOTSPOT'S OWN LINES (ResponseRule.holds; errata 238). It was carried only for a door's
      // scene (errata 197's deed on the porch), so a rule's `holds` on any other target was read and dropped.
      ...(action.holds ? { holds: action.holds } : {}),
      then: action.then,
      ...(goesTo ? { goesTo } : {}),
      effects,
    };
  }

  /**
   * Resolves and reserves. Nothing durable has happened when this returns.
   *
   * THE SEAM FOR STEP E. The integrated proof presents the chore, the sound
   * and the line between this call and settle(); interact() below is the same
   * sequence with the performance collapsed to nothing.
   */
  beginInteraction(target: Interactable, verb: string): Interaction {
    const resolution = this.resolveInteraction(target, verb);
    this.serial += 1;
    const id = `act:${resolution.room}:${target.id}:${verb}#${this.serial}`;
    const journal = this.journals.newJournal(id);
    const tx: ActionTransaction = {
      id,
      phase: 'reserved',
      effects: journal.reserve(`${id}/bundle`, resolution.effects),
      journal,
    };
    return new Interaction(this, resolution, tx);
  }

  /**
   * Applies a verb to a target: resolve, reserve, perform, commit.
   *
   * The performance is empty for a caller that draws the line itself the
   * moment it is handed one, which every current caller does. What changed is
   * that the object no longer opens, the item no longer arrives and the room
   * no longer changes before the line exists.
   */
  interact(target: Interactable, verb: string): InteractionResult {
    const used = this.held !== null && this.verbs.carries(verb);
    const interaction = this.beginInteraction(target, verb);
    interaction.presentLine();
    const result = interaction.settle();
    // AND THE ITEM IN THE SENTENCE IS PUT DOWN WITH IT (the items audit,
    // errata 140). "Use THE TUNING FORK on THE COUNTER" is one sentence; the
    // verb cleared when it finished and the fork stayed in hand, so the next
    // hover read "Look at THE TUNING FORK on THE COUNTER", a sentence no click
    // would perform, and USE on another item then carried the stale one.
    // AND WITH ANY OTHER VERB TOO (errata 348; the Act I playtest). Only a verb that carries an item put it down, so
    // LOOK AT a thing with the fork in hand left the fork there, and the sentence line went on reading "Look at THE
    // TUNING FORK on ..." for every hover after it. Any finished action puts the item down.
    void used;
    this.held = null;
    // ERRATA 28b AS AMENDED (Q74): A VERB CLEARS ON USE.
    //
    // 28b used to say "a selected verb persists until another is chosen. It is
    // not cleared by use". That sentence is void. Persisting is what made the
    // mud problem permanent: `resetToDefault` ran only on a new game and no
    // deselect existed, so the no-verb state could be left exactly once per
    // playthrough and never returned to -- taking a third of 28b's own table
    // with it, and with that every object's `defaultVerb`, "the verb a player
    // would try first", live for one click each.
    //
    // HERE, AND NOT IN THE SCENE. It was written in `GameScene` first, where
    // it worked and where NO TEST COULD REACH IT: 132 tests passed without one
    // of them being able to see a change to how every click in the game
    // behaves. A rule about what the game does when a verb is used belongs to
    // the game.
    //
    // A BARE WALK STILL CONSUMES NOTHING -- 28b row 1, untouched. A click on
    // ground never reaches here.
    //
    // AND THE TWO-CLICK SENTENCE SURVIVES: USE on an inventory item HOLDS it
    // rather than resolving it (`carryVerbs`, doc 24's USE X ON Y), and that
    // path returns before this one. The verb clears when the sentence
    // finishes, not halfway through.
    this.verbs.resetToDefault();
    return result;
  }

  /**
   * Commits a settled interaction. Called by Interaction.settle() and by
   * nothing else.
   */
  applyInteraction(interaction: Interaction): void {
    const { resolution } = interaction;
    commitBundle(interaction.tx.effects, this.interactionWorld(resolution), interaction.tx.journal);

    // A response that opens a tree hands control over AFTER its own line and
    // its own writes, never during them.
    // (Errata 239: where there is something to read first, the tree is OWED, and whoever shows the lines opens it
    // when the last has been read. See owesTree.)
    if (resolution.dialogue && !this.owesTree(resolution)) this.dialogue.start(resolution.dialogue);
    // One save, at the stable state, carrying the whole result. Doc 31
    // section 5.1's settle step -- "persist at the stable state".
    if (resolution.destination) this.autosave();
  }

  /**
   * WHETHER A RESPONSE'S TREE WAITS FOR ITS LINES (errata 239; Tyler, 2026-11-09: "Fix all the things that are rough").
   *
   * "A response that opens a tree hands control over AFTER its own line" has been the rule since doc 34, and the tree
   * was started in the same breath as the line was handed over: the séance's ten lines were queued and SEA_E1's list
   * was already up underneath them (errata 238 D). The list is now owed, not open, while there is something to read
   * before it:
   *
   *   - the response's own words (`say`, `then`), or
   *   - an opening the tree's node says once and has not yet said (`openingOnce`): a scene, heard before its choice.
   *
   * The result names the tree (`InteractionResult.opens`); the scene says the lines, then the node's opening, and
   * starts the tree when the last is read, as it does for a greeting (GameScene.pendingTree). A response with nothing
   * to say opens its tree at once, as before.
   */
  owesTree(resolution: Pick<InteractionResolution, 'dialogue' | 'say' | 'then'>): boolean {
    if (!resolution.dialogue) return false;
    if (resolution.say !== null || (resolution.then?.length ?? 0) > 0) return true;
    return this.dialogue.opensOnce(resolution.dialogue);
  }

  /**
   * THE PLAYER IS HIDDEN (RoomFile.actor 'hidden', or actorHiddenWhen while its condition holds; errata 239): not
   * drawn, and not walked. See engine/core/Standing.ts hiddenClick.
   */
  get playerHidden(): boolean {
    const room = this.room;
    return room.actor === 'hidden' || this.playerStays;
  }

  /** He is hidden by a state of the room, and stays where he is until it ends (RoomFile.actorHiddenWhen). */
  get playerStays(): boolean {
    const hidden = this.room.actorHiddenWhen;
    if (hidden === undefined) return false;
    return this.flags.test(hidden.when) || (hidden.whenAny ?? []).some((one) => this.flags.test(one));
  }

  /**
   * What hides him is laid over the whole room (RoomFile.actorHiddenWhen.covers): a paper filling the frame. The
   * people under it are not pointed at, and only what is on it is.
   */
  get roomCovered(): boolean {
    const covers = this.room.actorHiddenWhen?.covers;
    return covers !== undefined && this.flags.test(covers);
  }

  /**
   * The world a reserved bundle is applied into, bound to the interaction
   * that reserved it.
   *
   * `objectKey` is captured at resolution and used here, so an interaction
   * that changes both an object's state and the room writes the state against
   * the room it happened in rather than the room it ended in.
   */
  private interactionWorld(resolution: InteractionResolution): DurableWorld {
    return this.worldFor(resolution.objectKey);
  }

  /** The world a durable bundle applies into, bound to the object it happened on. */
  private worldFor(objectKey: string): DurableWorld {
    return {
      setFlag: (flag, value) => { this.flags.set(flag, value); },
      addFlag: (flag, delta) => { this.flags.set(flag, this.flags.getNumber(flag) + delta); },
      setObjectState: (object, state) => { this.objectStates.set(object, state); },
      setPuzzle: (puzzle, status) => { this.puzzles.set(puzzle, status); },
      enterRoom: (room) => { this.arrive(room); },
      addInventory: (item, keepsSource) => {
        // A container emptied or an object picked up leaves the room; a thing
        // that PAYS (the Nugget piano's fee, doc 57 A8) stays where it is.
        if (!keepsSource) this.taken.add(objectKey);
        if (!this.inventory.includes(item)) this.inventory.push(item);
      },
      removeInventory: (item) => {
        this.inventory = this.inventory.filter((carried) => carried !== item);
      },
      markDialogueTaken: () => {
        throw new Error('An action may not write dialogue counts');
      },
    };
  }

  /**
   * The deep state snapshot doc 34 section 4.6 row 7 compares before and
   * after a resolution. Section 9.1 names its members: flags, room, objects,
   * inventory, ownership and dialogue counts.
   */
  private signature(): string {
    return JSON.stringify({
      room: this.currentRoomId,
      inventory: this.inventory,
      ownership: [...this.taken].sort(),
      objects: [...this.objectStates].sort(),
      flags: this.flags.snapshot(),
      counts: this.dialogue.progressSnapshot(),
      position: this.dialogue.positionSnapshot(),
      puzzles: this.puzzleProgress(),
      reputation: this.reputation,
    });
  }

  /**
   * Would this verb on this target simply take him to another room, now: an exit, a verb that travels, no beat at the
   * door in this state (`transitScene`) and no travel held for a scene (`travelWhenTold`). What a second click on a
   * way out needs to know before it cuts the walk (engine/core/Standing.ts secondExitClick; errata 256).
   */
  leavesAtOnce(target: Interactable, verb: string): boolean {
    if (!this.transitDestination(target, verb)) return false;
    const exit = target as Partial<Exit>;
    if (exit.travelWhenTold) return false;
    return !exit.transitScene?.some((rule) => this.flags.test(rule.when));
  }

  /**
   * An exit transits only on a transit verb. Every other verb examines it in
   * place, so LOOK AT on a doorway describes the doorway rather than
   * teleporting the player through it mid-sentence.
   */
  private transitDestination(target: Interactable, verb: string): string | null {
    const exit = target as Partial<Exit>;
    if (!exit.to) return null;
    // AN ITEM USED ON A WAY IS A QUESTION ABOUT THE ITEM, NOT A WALK (doc 107: "an item used on an exit (new)").
    // USE is a transit verb, so USE THE BRASS ROD on the line's passage walked him down it; with something held,
    // the carry verb resolves the item instead -- its pair, its area's lines or its pool -- as it does anywhere else.
    if (this.held && this.verbs.carries(verb)) return null;
    return this.verbs.isTransit(verb) ? exit.to : null;
  }

  /**
   * The walkable region under a point, or undefined if it is not floor.
   * Regions are tested in declaration order, so a room may overlap them and
   * rely on the first match.
   */
  /**
   * The current room's walk boxes, or undefined if it still uses the zone
   * model. Rebuilt per room rather than cached across rooms, because a box's
   * `enabledWhen` is evaluated against live flags.
   */
  get boxes(): WalkBoxes | undefined {
    const declared = this.room.walkBoxes;
    if (!declared) return undefined;
    // AND REBUILT WHEN THE FLOOR CHANGES UNDER HIM (errata 271): a box's `enabledWhen` was read once, on entering,
    // so a floor that changes while he stands in the room -- the loose board lifted in front of him -- did not.
    const gated = declared.some((box) => box.enabledWhen);
    const floor = gated ? declared.map((box) => (box.enabledWhen && !this.flags.test(box.enabledWhen) ? '0' : '1')).join('') : '';
    if (this.boxesFor !== this.currentRoomId || !this.boxCache || floor !== this.boxFloor) {
      this.boxCache = new WalkBoxes(declared, (when) => this.flags.test(when),
        this.room.navigation?.frontOnly ?? []);
      this.boxesFor = this.currentRoomId;
      this.boxFloor = floor;
    }
    return this.boxCache;
  }

  /** A route across the boxes, or undefined in a room without them. */
  routeTo(fromX: number, fromY: number, toX: number, toY: number): Route | undefined {
    return this.boxes?.route(fromX, fromY, toX, toY);
  }

  /**
   * The occlusion level for a figure standing at a point. Doc 22 section 5.
   *
   * Falls back to the NEAREST box rather than to zero, because a figure whose
   * feet are a pixel outside a box -- standing on a seam, or mid-turn -- would
   * otherwise flip to unmasked for a frame and pop out from behind whatever
   * was covering him.
   */
  clipPlaneAt(x: number, y: number): number {
    const boxes = this.boxes;
    if (!boxes) return 0;
    return (boxes.boxAt(x, y) ?? boxes.nearest(x, y)?.box)?.clipPlane ?? 0;
  }

  /**
   * Nearest standable point. Doc 22 step 1 -- a click is snapped, not refused.
   *
   * THROUGH `target`, so a room's own navigation ruling applies to a
   * destination the ENGINE chose as well as one the player clicked: the
   * approach point for LOOK AT on something behind Main Street's hitching rail
   * is resolved by the same rule as the click that asked for it.
   */
  nearestFloor(x: number, y: number): Point | undefined {
    return this.boxes?.target(x, y)?.point;
  }

  regionAt(x: number, y: number): WalkableRegion | undefined {
    return (this.room.walkable ?? []).find((region) => {
      const [rx, ry, rw, rh] = region.rect;
      return x >= rx && x < rx + rw && y >= ry && y < ry + rh;
    });
  }

  isWalkable(x: number, y: number): boolean {
    const boxes = this.boxes;
    if (boxes) return boxes.contains(x, y);
    return this.regionAt(x, y) !== undefined;
  }

  /**
   * The surface a point stands on, for the walk cycle and the standing sink.
   *
   * A POINT WITH NO DECLARED SURFACE HAS NO SURFACE. This used to fall back to
   * `content.actor.clips[0]?.surface` -- the protagonist's first clip -- to
   * avoid writing a surface name in a `.ts`, and it is the same defect as the
   * coach's height one indirection along: a question about the GROUND answered
   * out of a CHARACTER's record. It happened to be harmless only because no
   * clip declares a surface today, so it evaluated to the empty string anyway.
   *
   * NO_SURFACE keeps what that fallback was really for -- no .ts file gets to
   * know that mud is called mud -- without borrowing anybody's data to do it.
   * An empty string names nothing, which is the honest answer here.
   */
  surfaceAt(x: number, y: number): string {
    const boxes = this.boxes;
    if (boxes) return boxes.boxAt(x, y)?.surface ?? NO_SURFACE;
    return this.regionAt(x, y)?.surface ?? NO_SURFACE;
  }

  /**
   * Drawn height for an actor standing at a point.
   *
   * ERRATA RULING 24 replaced ruling 15's snapping here. The zone heights are
   * depth SAMPLES, not drawn sizes: each walkable band contributes one
   * (row, height) point at its vertical centre and the height between two
   * bands is interpolated. Crossing from the mid band to the near band is now
   * a one-row change every few rows of walk instead of an eight-row jump.
   *
   * What is drawn at that height is ActorSprite's problem, and the one place
   * a snap survives is its threshold.
   */
  actorHeightAt(x: number, y: number): number | null {
    return this.heightAt(x, y, false);
  }

  /**
   * The same curve, for a mover whose path is NOT confined to a walk box.
   *
   * A staged crossing deliberately leaves the boxes -- Hob enters at x-260 and
   * exits at 2100 against a box of 256 to 1629 -- and the box's x extent is a
   * statement about where a player may WALK, not about where the ground is.
   * The curve itself is a function of Y alone. Asking `actorHeightAt` would
   * have returned null for two thirds of his crossing and left him holding
   * whatever height he had, so he would have stepped from 240 to 224 at x256
   * in full view.
   *
   * `actorHeightAt` is deliberately NOT changed to do this. Its null means
   * "there is no floor here", which is a true and useful answer for the
   * routed player and is asserted as such.
   */
  stagedHeightAt(x: number, y: number): number | null {
    return this.heightAt(x, y, true);
  }

  private heightAt(x: number, y: number, staged: boolean): number | null {
    // A room with boxes gets its height from the box the actor is in. That is
    // errata 28a's whole point: the boardwalk is `fixed` at the far drawn
    // size and the mud is a `curve` starting above the threshold, so the
    // sprite swap happens at the lip rather than in open mud.
    const boxes = this.boxes;
    if (boxes) {
      const box = boxes.boxAt(x, y) ?? (staged ? boxes.nearest(x, y)?.box : undefined);
      return box ? heightIn(box, y) : null;
    }
    if (!staged && !this.isWalkable(x, y)) return null;
    const samples = this.depthSamples();
    if (samples.length === 0) return null;
    if (samples.length === 1) return (samples[0] as [number, number])[1];

    const first = samples[0] as [number, number];
    const last = samples[samples.length - 1] as [number, number];
    if (y <= first[0]) return Math.round(first[1]);
    if (y >= last[0]) return Math.round(last[1]);
    for (let index = 1; index < samples.length; index += 1) {
      const [aboveY, aboveH] = samples[index - 1] as [number, number];
      const [belowY, belowH] = samples[index] as [number, number];
      if (y <= belowY) {
        const walk = (y - aboveY) / Math.max(1, belowY - aboveY);
        return Math.round(aboveH + (belowH - aboveH) * walk);
      }
    }
    return Math.round(last[1]);
  }

  /**
   * (row, height) pairs from the room's walkable bands, far to near.
   *
   * The sample sits at each band's vertical centre rather than at its edge,
   * so a band is its declared height in the middle and blends at its seams --
   * which is what stops the interpolation putting a visible kink exactly on
   * the line where two rectangles meet.
   */
  private depthSamples(): [number, number][] {
    // One sample per REGION, not per zone. Room 2 puts the boardwalk and the
    // far mud both in zone 2 at different rows; sampling by zone would give
    // the pair one row between them and make the far mud interpolate away
    // from the height it declares.
    return (this.room.walkable ?? [])
      .map((region): [number, number] => {
        const [, ry, , rh] = region.rect;
        return [ry + rh / 2, this.heightForZone(region.zone)];
      })
      .sort((a, b) => a[0] - b[0]);
  }

  heightForZone(zone: number): number {
    const found = this.content.scaling.zones.find((candidate) => candidate.index === zone);
    if (!found) {
      throw new Error(`Undeclared depth zone: ${zone}`);
    }
    return found.height;
  }

  save(slot: number | null = null): void {
    // A SAVE NEVER LANDS IN A CUT-AWAY (errata 158): he was never there.
    const room = this.cutawayFrom?.room ?? this.currentRoomId;
    this.saves.write({
      room,
      inventory: [...this.inventory],
      reputation: this.reputation,
      objectStates: Object.fromEntries(this.objectStates),
      taken: [...this.taken].sort(),
      flags: this.flags.snapshot(),
      puzzles: Object.fromEntries(this.puzzles),
      dialogueProgress: this.dialogue.progressSnapshot(),
      dialoguePosition: this.dialogue.positionSnapshot(),
      duel: this.dialogue.duelSnapshot(),
      position: this.standing.get(room),
    }, slot);
  }

  autosave(): void {
    this.save();
  }

  /** Returns false when there is no save, or the save is unreadable. */
  load(slot: number | null = null): boolean {
    const save = slot === null ? this.saves.read() : this.saves.readSlot(slot);
    if (!save) return false;
    // A SAVE FROM AN EARLIER VERSION IS BROUGHT FORWARD FIRST (errata 218). One
    // at the current version is restored exactly as written.
    return this.restoreFrom(migrateSave(save, this.content.saveMigrations, this.content.flags, SAVE_VERSION));
  }

  /**
   * A PLAYTEST FIXTURE IS RESTORED EXACTLY AS A SAVE IS. It is turned into a
   * save file first -- the fork held, the declared initial value of every
   * flag it does not name, no dialogue in progress, no standing position --
   * and goes through `restoreFrom`, so a fixture can only express what a
   * save can express and lands in the same state a load would. Undeclared
   * flags are dropped by `FlagStore.restore`; `tools/check-fixtures.mjs`
   * refuses them, and the documented prerequisites, at build time.
   */
  applyFixture(fixture: PlaytestFixture): boolean {
    const held = new Set([...this.startingInventory(), ...(fixture.inventory ?? [])]);
    // A FIXTURE IS A GAME ALREADY UNDER WAY (errata 161): a cut-away whose
    // moment is in its past has played, as it would have on the way there.
    // Without this, every fixture past the swindle opened on the Clarion's
    // press -- the vault's proof photographed the Clarion. A fixture that
    // wants one to play says so by setting its `done` flag false.
    const flags: Record<string, FlagValue> = { ...fixture.flags };
    const declared = new Set(this.content.flags.flags.map((flag) => flag.id));
    const store = new FlagStore(this.content.flags);
    store.applyWrites(Object.fromEntries(Object.entries(flags).filter(([id]) => declared.has(id))));
    for (const one of this.content.cutaways) {
      if (one.done in flags) continue;
      if (store.test(one.when)) flags[one.done] = true;
    }
    return this.restoreFrom({
      version: 1,
      room: fixture.room,
      inventory: [...held].filter((id) => this.content.items.has(id)),
      reputation: 0,
      objectStates: fixture.objectStates ?? {},
      taken: [],
      flags,
      puzzles: fixture.puzzles ?? {},
      dialogueProgress: fixture.dialogueCounts ?? {},
      dialoguePosition: { tree: null, node: null },
    });
  }

  /** Whether a canonical puzzle has been completed. Read by the probe and by tests. */
  puzzleComplete(id: string): boolean {
    return this.puzzles.get(id) === 'complete';
  }

  /** Every puzzle held complete, sorted. For the probe. */
  puzzlesComplete(): string[] {
    return [...this.puzzles.entries()].filter(([, status]) => status === 'complete').map(([id]) => id).sort();
  }

  /** Every puzzle with progress, by id. For the probe and the save. */
  puzzleProgress(): Record<string, PuzzleStatus> {
    return Object.fromEntries([...this.puzzles.entries()].sort(([a], [b]) => (a < b ? -1 : 1)));
  }

  /**
   * THE PAIR AN ITEM HAS WITH A PERSON IN THIS ROOM, if it is live. Errata 66
   * A-C: showing the submission log to Winnie is C5. Doc 24's table names
   * the pair; this asks whether it fires now -- the puzzles it needs are
   * complete and the one it completes is not -- and answers null otherwise,
   * so the caller falls through to the ordinary pools exactly as an item on
   * scenery does. It fires once by construction.
   */
  evidencePairFor(itemId: string, npcId: string, verb = 'USE'): CombinationPair | null {
    const pair = (this.content.combinations?.pairs ?? []).find((one) => one.item === itemId
      && one.room === this.currentRoomId && one.target === npcId && one.opens && (one.completes || one.opensNode)
      // Errata 282: the verb the pair answers (GIVE, for the log handed to Winnie).
      // Errata 338: either carry verb finds it.
      && ((one.verbs ?? ['USE']).includes(verb) || CARRY_VERBS.includes(verb)));
    if (!pair) return null;
    if ((pair.requiresPuzzles ?? []).some((id) => this.puzzles.get(id) !== 'complete')) return null;
    if (Object.entries(pair.requiresFlags ?? {}).some(([flag, value]) => (this.flags.get(flag) === true) !== value)) return null;
    // A PAIR THAT ONLY OPENS (errata 274: the death certificate on Frame opens FRA_E1, whose own option completes E5)
    // is live while its flags say so, and completes nothing itself.
    if (pair.completes && this.puzzles.get(pair.completes) === 'complete') return null;
    return pair;
  }

  /**
   * THE EVIDENCE ACTION LANDS: the pair's puzzle completes and its flags
   * write, through a journal like every other durable change, and the game
   * autosaves at the decision point. The item is not consumed (errata 66 A).
   * Called by the scene at contact, after the walk and the beat, and never
   * before -- a cancelled approach reaches this for nothing.
   */
  commitEvidence(pair: CombinationPair): void {
    if (!pair.completes && !pair.opensNode) throw new Error(`the pair ${pair.item} on ${pair.target} completes nothing and opens nothing`);
    this.serial += 1;
    const id = `with:${this.currentRoomId}:${pair.target}:${pair.item}#${this.serial}`;
    const prefix = `with/${this.currentRoomId}/${pair.target}/${pair.item}`;
    const journal = this.journals.newJournal(id);
    const bundle = journal.reserve(`${id}/bundle`, [
      ...(pair.completes ? [{ id: `${prefix}#${pair.completes}`, kind: 'puzzleProgress' as const, puzzle: pair.completes, status: 'complete' as const }] : []),
      ...flagEffects(prefix, pair.set),
    ]);
    journal.mark('line');
    journal.mark('lineSettle');
    commitBundle(bundle, this.worldFor(`${this.currentRoomId}/${pair.target}`), journal);
    journal.mark('stable');
    journal.release();
    this.autosave();
  }

  /**
   * A TIMELINE STEP THAT IS THE ACTION (errata 71 C): Room 32's lid opening
   * completes E8 the way an evidence pair completes its puzzle -- through a
   * journal, then an autosave at the checkpoint -- and nothing else. Already
   * complete is a no-op, so a skip and a watch cannot complete it twice.
   */
  /**
   * AN ARRIVAL SCENE'S OUTCOME, once its lines are read (onEnter.sayAfter;
   * doc 57 D6): its writes, what it hands over, and the puzzle it completes.
   */
  afterArrival(done: { set?: FlagWrites; gives?: string[]; completes?: string }): void {
    this.flags.applyWrites(done.set);
    for (const item of done.gives ?? []) if (!this.inventory.includes(item)) this.inventory.push(item);
    if (done.completes) this.completeByTimeline(done.completes);
    else this.autosave();
  }

  /**
   * THE ACT OPENING OWED, if one is (errata 101 B): an act whose opening's
   * `due` flag the act turn wrote and nothing has cleared yet. The scene asks
   * once the act's card is down and nothing is being said, walked or chosen.
   */
  get actOpeningDue(): ActOpening | null {
    for (const [, opening] of [...this.content.actOpenings].sort(([a], [b]) => a - b)) {
      if (this.flags.get(opening.due) === true && this.content.rooms.has(opening.room)) return opening;
    }
    return null;
  }

  /**
   * THE CUT (errata 101 B: "the game cuts to Room 19 and Thad says doc 57's
   * line once"). Clears `due` first, so the save the room change takes no
   * longer owes it, then enters the room. Returns the lines he says there.
   */
  openAct(): string[] {
    const opening = this.actOpeningDue;
    if (!opening) return [];
    this.flags.set(opening.due, false);
    this.enterRoom(opening.room);
    return [...opening.say];
  }

  completeByTimeline(puzzle: string): void {
    if (this.puzzles.get(puzzle) === 'complete') return;
    this.serial += 1;
    const id = `timeline:${this.currentRoomId}:${puzzle}#${this.serial}`;
    const journal = this.journals.newJournal(id);
    const bundle = journal.reserve(`${id}/bundle`, [
      { id: `timeline/${this.currentRoomId}#${puzzle}`, kind: 'puzzleProgress', puzzle, status: 'complete' },
    ]);
    journal.mark('line');
    journal.mark('lineSettle');
    commitBundle(bundle, this.worldFor(`${this.currentRoomId}/timeline`), journal);
    journal.mark('stable');
    journal.release();
    this.autosave();
  }

  private restoreFrom(save: SaveFile): boolean {
    this.cutawayFrom = null;
    if (!this.content.rooms.has(save.room)) return false;

    this.flags.restore(save.flags);
    this.puzzles = new Map(Object.entries(save.puzzles ?? {})
      .filter(([, v]) => v === 'pending' || v === 'complete') as [string, PuzzleStatus][]);
    this.dialogue.restore(save.dialogueProgress, save.dialoguePosition, save.duel ?? null);
    this.currentRoomId = save.room;
    this.inventory = [...save.inventory];
    this.reputation = save.reputation;
    this.held = null;
    this.cameFrom = null;
    this.mapOpenedFrom = null;
    this.enteredWith = null;
    this.scroll = 0;
    this.objectStates = new Map(Object.entries(save.objectStates ?? {}));
    this.taken = new Set(save.taken ?? []);
    // Only the saved room's position survives a load. Anywhere else he stood
    // this session belongs to a game that is being put away.
    this.standing.clear();
    if (save.position) this.standing.set(save.room, save.position);
    // THE VIEW GOES TO HIM ON A LOAD TOO, as `arrive` does on every entry. A
    // load set the room and left the camera where it was and following nobody,
    // so a save (or a fixture) on a street wider than the window opened on its
    // west end with him off the frame, and the view never caught him up --
    // found building Room 36, whose fixture starts at Main Street's east edge.
    this.cameraFollows = this.content.actor.id;
    const width = roomWidth(this.content.rooms.get(save.room)?.size);
    const entryX = save.position?.[0] ?? this.entranceInto(save.room, null)?.at?.[0] ?? width / 2;
    this.camera = cameraAt(entryX, width, NATIVE_WIDTH / (this.content.rooms.get(this.currentRoomId)?.zoom ?? 1));
    this.cameraYSnapTo(save.position?.[1] ?? this.entranceInto(save.room, null)?.at?.[1] ?? PLAY_HEIGHT_WORLD);
    return true;
  }

  /**
   * A ROOM THAT IS OVER HANDS ON (RoomFile.afterTimeline; errata 133): the
   * held item is put down and the verb cleared, so nothing of the last room's
   * sentence carries into the next, and the room changes. (The filing's
   * documents leave by their own `lostWhen`, T_FILED.)
   */
  handOn(after: { goto: string }): void {
    this.held = null;
    this.verbs.resetToDefault();
    this.enterRoom(after.goto);
  }

  /**
   * WHETHER THE TITLE'S CONTINUE HAS A GAME TO GO BACK TO (errata 128): the
   * newest save exists, and was not taken after the close. A save in a room
   * that is over once its `blackWhen` holds is a finished game -- continuing
   * it would open on black with nothing left to do.
   */
  get canContinue(): boolean {
    const save = this.saves.read();
    if (!save) return false;
    const over = this.content.rooms.get(save.room)?.blackWhen;
    if (!over) return true;
    const flags = new FlagStore(this.content.flags);
    flags.restore(save.flags ?? {});
    return !flags.test(over);
  }

  reset(): void {
    this.cutawayFrom = null;
    this.standing.clear();
    this.flags.reset();
    this.puzzles = new Map();
    this.dialogue.restore({}, { tree: null, node: null });
    this.currentRoomId = this.content.manifest.startRoom;
    this.inventory = this.startingInventory();
    this.reputation = 0;
    this.held = null;
    this.cameFrom = null;
    this.mapOpenedFrom = null;
    this.enteredWith = null;
    this.scroll = 0;
    this.objectStates.clear();
    this.taken.clear();
    this.verbs.resetToDefault();
    this.saves.clear();
  }
}
