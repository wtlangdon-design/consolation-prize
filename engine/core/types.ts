import type { AssayFile } from './Assay.ts';
/**
 * Content schema types. The engine knows these shapes and nothing else --
 * no room ids, no verb ids, no character names are named in code.
 */

export type FlagValue = boolean | number;

export interface FlagDefinition {
  id: string;
  type: 'boolean' | 'integer';
  initial: FlagValue;
  /** Provenance, used by the flag-order validator. Not read at runtime. */
  writtenBy?: string[];
}

export interface FlagsFile {
  schema: number;
  flags: FlagDefinition[];
}

/** A numeric comparison against an integer flag. */
export interface NumericTest {
  atLeast?: number;
  atMost?: number;
  equals?: number;
}

export type ConditionValue = boolean | number | NumericTest;

/** Every key must pass for the condition to hold. An absent condition holds. */
export type Condition = Record<string, ConditionValue>;

export type FlagWrites = Record<string, FlagValue>;
export type FlagAdds = Record<string, number>;

/** One branch of a verb response. The first branch whose `when` holds is used. */
export interface ResponseRule {
  /** Errata 351: this rule is the same answer as the one before it with the named flag unset; one line differs. */
  otherHalf?: string;
  /**
   * HOW MANY OF THE CHAIN'S LINES A SCENE SAID FIRST (doc 109, THE WATCH: its first LOOK is THE FIND). This rule goes on
   * from there; the chain is whole (tools/check-written-content.mjs counts them).
   */
  chainFrom?: number;
  when?: Condition;
  /**
   * Move this object to a named state. Doc 22 item 9: a state change drives
   * both what is drawn and what occludes, so it is one field rather than a
   * second overlapping hotspot with the opposite gate.
   */
  setState?: string;
  /**
   * Ownership passes to the actor -- doc 22's `owner`. Taking an item is an
   * ownership change, not a hotspot swap: the object stops being in the room
   * and its `item` appears in the inventory.
   */
  take?: boolean;
  /**
   * A CONTAINER's contents. `take` alone transfers the hotspot's own `item`,
   * which is one item and is right for an object that IS the thing picked up.
   * Room 1's case is not: doc 17 and its own hotspot note say the case is a
   * container, its contents enter the inventory, and Thad never carries it
   * around town. Three items, one pickup, no fourth item for the case itself.
   *
   * This existed in the content before it existed here. case_mud has carried
   * `items` since it was written and nothing read it, so PICK UP granted
   * nothing -- masked entirely by letter, tuning_fork and four_dollars each
   * ALSO carrying startsHeld, which put them in the inventory before the case
   * was lifted. ec553ef removed the duplicate on the strength of the grant
   * existing in the content, without checking anything consumed it, and the
   * inventory went empty. R5o: the grant was written and nothing reached it.
   */
  items?: string[];
  /**
   * Items GIVEN while the object stays in the room (errata 85 F): one jar off
   * a shelf of them, one photograph from a drawer of forty. `items` treats the
   * object as a container that is itself taken.
   */
  grants?: string[];
  say?: string;
  /**
   * Further utterances, spoken one after another after `say`.
   *
   * DOC 30 SECTION 5: a line that would wrap past three lines should "split
   * the writing into two utterances at a rhetorical break". It is also the
   * 1990 rhythm the whole presentation borrows -- the setup, a beat, then the
   * punchline. "Somebody carried this here on purpose" lands twice as hard
   * after a pause as it does trailing off the end of a paragraph.
   *
   * Not `repeat`, which is a different question: repeat is what he says the
   * SECOND time you look, and this is the rest of what he says the first.
   * A line with a speaker is theirs (doc 57 E9: Sump at the archive door).
   */
  then?: SpokenLine[];
  /**
   * HIS PICTURE WHILE THE LINES ARE SAID (doc 48 S1 beat 4: "Thad on the porch, holding the deed wrong
   * side up"; errata 197): a clip of his, the nth frame held over the nth line (`say` first, then
   * each of `then`), the last held for any lines beyond.
   */
  holds?: { clip: string; frames: number[]; note?: string };
  /** Who speaks `say`, when it is not Thad (doc 57 E9's archive door: Sump). */
  by?: string;
  /**
   * `say` IS A STAGE DIRECTION, not speech (doc 58, errata 100 D): performed in
   * parentheses in the quieter ink. Doc 54's third swing at Room 33's void is
   * all direction -- "(Thad holds the head on with one hand ...)" -- and no word.
   */
  direction?: boolean;
  /** After the last repeat the lines start again from the first (errata 414): a paper whose words are directions. */
  comesRound?: boolean;
  /** The canonical puzzle this response completes (doc 57 E9: THE MOTT FILE, LOOK). */
  completes?: string;
  /**
   * ANSWERS ONLY ONCE THESE PUZZLES ARE COMPLETE. Doc 57's running gag: the
   * Clarion's headline board carries an edition "after A3", "after C5" -- and
   * C5's completion is puzzle progress, not a flag (errata 66 B).
   */
  afterPuzzles?: string[];
  /**
   * ANSWERS ONLY UNTIL ANY OF THESE PUZZLES IS COMPLETE (errata 84 G). Doc 57
   * C4: the drawer gives THE PHOTOGRAPH once; its flag, T_MOTT_FACE_UNKNOWN,
   * is also Frame's groundwork and cannot mark the taking.
   */
  untilPuzzles?: string[];
  /**
   * Lines for repeat selections, cycled in order. Doc 05 requires three
   * variants minimum on Room 2 hotspots -- the player will read them
   * hundreds of times and a hotspot that answers identically forever is the
   * fastest way to make a room feel like a menu.
   */
  repeat?: string[];
  /**
   * READ AGAIN, EVERY TIME (errata 330; Tyler, 2026-11-15, of the Nugget's handbill: "a player should be able to
   * click through all the rules again if they want to later"). A thing that is read, not just looked at: every
   * selection says `say` and all of `then` again, a screen at a time, and a repeat variant, if any, follows as the
   * last screen from the second look on, so Thad's comments still rotate.
   */
  readsAgain?: boolean;
  set?: FlagWrites;
  add?: FlagAdds;
  dialogue?: string;
  goto?: string;
  /**
   * A DOOR'S SCENE THAT KEEPS HIM IN THE ROOM. A `transitScene` rule is
   * spoken at the door and the room changes when it has been read; with this
   * set, it is spoken and he stays. Doc 57 E7: "During the funeral, Room 31's
   * exits are refused."
   */
  stays?: boolean;
  /**
   * AN EXIT'S BEAT PLAYED WHERE IT GOES (errata 121 B). Doc 48 S7 beat 3 is
   * "at the coach stop": the room changes first and the lines are said there,
   * the first of them `pause` seconds after he arrives.
   */
  arrives?: boolean;
  pause?: number;
}

/**
 * What a hotspot does under a foot. See `Interactable.step`.
 *
 * THE TREAD IS THE WOOD, NOT THE HOTSPOT RECT: the rect is generous
 * interaction geometry (ruling 32) and the tread is the plank the artist
 * drew, measured on the plate. The feet baseline -- the actor's own (x, y)
 * -- is swept from where it was to where it is, so a fast crossing that never
 * lands a frame inside the tread still counts, and standing on it counts
 * exactly once until the foot leaves.
 */
export interface StepTrigger {
  /** Room-coordinate rectangle the feet baseline must cross: x, y, w, h. */
  tread: [number, number, number, number];
  /** The state shown while the board is loaded, and the state it returns to. */
  pressed: string;
  rest: string;
  /** How long `pressed` holds after the foot lands, in milliseconds. */
  holdMs: number;
  /** A world caption drawn at `captionAt` when it fires, and its hold. Content, from the room. */
  caption?: string;
  captionMs?: number;
  captionAt?: [number, number];
  /** The doc 45 cue this fires. Playback belongs to the audio layer when there is one. */
  cue?: string;
  note?: string;
}

export interface Interactable {
  id: string;
  name: string;
  rect: [number, number, number, number];
  colour: number;
  /**
   * THE FIGURE WHO CARRIES IT, by mover id (errata 129): a click on him is a
   * click on this. Room 1's lamp, carried by Hob, who has no rect of his own.
   */
  heldBy?: string;
  /**
   * WHY HE STANDS IN FRONT OF IT TO LOOK (errata 330). By default he examines a thing from beside it, so the player
   * can see what he describes (engine/core/LookAside.ts). A thing that names a reason here keeps the stand it has:
   * the Nugget's mirror, where he must stand facing it to see himself in it.
   */
  inFrontWhy?: string;
  /** Worked on from in front with these items in his hand (errata 403): he tunes a piano at its keys, not beside it. */
  inFrontWith?: string[];
  /**
   * WHAT THAT TARGET NEEDS IN HAND to be there at all, by item id: true, held;
   * false, not held. Doc 57 A4: "Room 22 offers the way to it, only while Thad
   * holds the map" (errata 95 F). Absent means either.
   */
  holding?: Record<string, boolean>;
  /**
   * WHAT IT IS CALLED, when that depends on the state (errata 96 E): the first
   * entry whose condition holds names it; otherwise `name`. Doc 04 RAC_A1:
   * "display name ABSALOM".
   */
  names?: { when: Condition; name: string }[];
  /**
   * When this target exists at all. An absent condition means always.
   *
   * Errata ruling 19a: an object whose state changes during a scene carries a
   * full line set per state, and "a hotspot that does not exist yet is not a
   * hotspot". The lamp in Room 1 is the case that forced this -- there is no
   * lamp on that road until Hob walks onto it, and a hotspot answering
   * questions about a man who has not arrived is worse than no hotspot.
   *
   * A state CHANGE is two targets over the same rect with opposite gates,
   * because the name changes too: the coach becomes THE ROAD WEST OUT once
   * it has gone, and one target cannot carry two names.
   */
  when?: Condition;
  /**
   * AND AT LEAST ONE OF THESE HOLDS as well (doc 111, C): the raccoon is in the hole in Act I until the eviction, and
   * again after E3.1 until he is in the coat -- one subject, two states that one condition cannot say.
   */
  whenAny?: Condition[];
  /**
   * The verb a player would try first. Errata 28b: every object declares one,
   * and it fires on a left click with nothing selected and on any right
   * click. Most are LOOK AT; doors are OPEN and roads are WALK TO.
   *
   * An authoring decision per object rather than an engine default, because
   * "what would you try first" is a question about the object.
   */
  defaultVerb?: string;
  /**
   * Where the actor stands to interact with this, and which way he looks.
   * Doc 22 section 6: the object already knows, which is what makes the
   * interaction staged instead of performed wherever the player happened to
   * be standing.
   */
  walkTo?: { x: number; y: number; facing: Facing };
  /**
   * The states in which `walkTo` is where he stands. Outside them he answers from where he is: the print shop's
   * press is walked to only while its printer has stood back from it, since he is otherwise standing there.
   */
  walkToWhen?: Condition;
  responses?: Record<string, ResponseRule[]>;
  /**
   * Object-specific line for a verb this object has no written response to.
   * Fires the SAME line every time for that verb-object pair -- deliberately
   * unlike the global pools, which rotate. Doc 13 note 4.
   */
  overrides?: Record<string, string>;
  /** Per-object rotating pool. Rarely used; the global pools cover most cases. */
  fallback?: string[];
  /**
   * Doc 22 item 9. The object's current state, and what each state looks like.
   *
   * A state carries its own image, its own bounds, and the clip levels it
   * occludes -- so opening a door changes the picture, the hit area and the
   * depth behaviour together, which is what errata 27 says duplicate
   * overlapping hotspots are the wrong tool for.
   *
   * THE DUPLICATE-HOTSPOT PATTERN STAYS where semantic identity genuinely
   * changes. The coach becoming THE ROAD WEST OUT is two objects because the
   * NAME changes, and one object cannot carry two names. A door that opens is
   * the same door.
   */
  state?: string;
  states?: Record<string, {
    note?: string;
    /** Drawn over the background while this state holds. */
    image?: string;
    /**
     * The same picture under another VISUAL STATE of the room -- the night
     * derivation of a floorboard lifted out of the night plate. Keyed by the
     * room's visual state name (errata 64d: authored, never a clock; selected
     * today by the dev-only `?state=` beside `?candidate=`, by Q26's mechanism
     * when it exists), exactly as a lamp's `amountByState` is. Absent, or the
     * state unnamed, `image` draws. Tyler's Room 5 review (2026-09-05): a day
     * board over the night plate read as a bright insert because the night
     * picture rode a URL candidate that was easy to lose; a picture that
     * belongs to a state is declared with it.
     */
    imageByState?: Record<string, string>;
    /**
     * This picture is ONE prop in every visual state of the room -- the
     * hanging work lamp, whose fixture is the same by day and by night and
     * only its runtime light differs. Declared, so `tools/check-state-images`
     * can tell a decision from an oversight: an image with no companion for a
     * state the room answers to is the floorboard defect unless it says this.
     */
    sameInAllStates?: boolean;
    /** Replaces `rect` for hit-testing while this state holds. */
    bounds?: [number, number, number, number];
    /** Clip levels this state's image masks. Doc 22 section 5, step 5. */
    occludes?: number[];
  }>;
  /**
   * A board that answers a foot. Doc 25's proud floorboard, Tyler's Room 5
   * playtest (2026-09-05): the writing says the board sits proud and is
   * loose, so the room advertises the physical fact by BEHAVIOUR -- Thad's
   * feet cross the tread, the board's state flips to `pressed` for a moment,
   * a world caption and a doc 45 cue fire once, and the board returns to
   * `rest`. Data, because which board, how long, and what it says are facts
   * about a room and not about the engine; the engine only knows how to
   * sweep a foot across a rectangle (engine/core/StepTriggers.ts).
   */
  step?: StepTrigger;
  /** The inventory item this object becomes when taken. */
  item?: string;
  /** State to move to when an exit is transited. */
  stateOnTransit?: string;
  /**
   * Verb id to the id of an actor clip played when that verb lands here.
   *
   * Separate from the line rather than part of it, because the line is
   * written content and the animation is not: a reaction may be re-tuned or
   * dropped without touching a word of the script.
   */
  reactions?: Record<string, string>;
  /**
   * Walking closer to this is meaningless -- the town below, the mountains,
   * the sky. The approach radius does not apply and the verb answers from
   * wherever he stands. Without it a distance rule sends him trudging at the
   * horizon to stop at an arbitrary spot.
   */
  distant?: boolean;
}

export interface Exit extends Interactable {
  to: string;
  /** A destination that exists but has no written examine layer yet. */
  stub?: boolean;
  /**
   * Flags written when this exit is TAKEN, not when it is asked about.
   *
   * DOC 14'S OWN ARGUMENT, EXTENDED TO A DIFFERENT KIND OF CONSEQUENCE.
   * `stateOnTransit` exists because "a door that has been gone through is a
   * door that is open", and it is reserved in the transit branch rather than
   * through a response rule because transit produces NO LINE and a state
   * change is not a line. A FLAG WRITE IS NOT A LINE EITHER.
   *
   * Without it an exit can write nothing at all: the transit branch returns
   * before the response resolves, with `effects: []`, so `set` on a response
   * never fires for the verb that actually goes through the door.
   */
  setOnTransit?: Record<string, boolean | number>;
  /**
   * `setOnTransit` is written only while this holds. Room 4's door writes
   * T_ASSAY_ADJOURNED only once Duel Two is won, so the judges and Sowerby,
   * who have no walk to leave by, are there until Thad walks out and gone
   * when he comes back -- never vanishing in front of him (Tyler, 2026-11-01:
   * "it would bother me immensely to have a character just disappear").
   */
  setOnTransitWhen?: Condition;
  /**
   * THE PUZZLE TAKING THIS WAY COMPLETES, when `setOnTransitWhen` holds or is absent. Doc 107's G2: the first crossing
   * of the mine is the way through, and nothing else marks it (Room 49's right passage).
   */
  completesOnTransit?: string;
  /**
   * A BEAT PLAYED AT THE DOOR (errata 84 E). The first rule whose `when` holds
   * is spoken as he goes through -- `say`, `then`, `by` -- its `set` is
   * written, and the room changes once the last line is read. Doc 57 A10's
   * beat 4 at Fanshawe's door is the case. Absent, transit is silent (doc 14).
   */
  transitScene?: ResponseRule[];
  /**
   * This exit does not travel when it is taken. Something else says when.
   *
   * NAMED FOR WHAT IT MEANS. Doc 17's ending is a departure the player
   * WATCHES -- he walks through the gap in the fence and up the road while
   * the title comes up over the mountains -- and an exit that moves you the
   * instant you touch it cannot also be a departure. Taking it writes its
   * flag, the beat that flag releases plays, and the travel happens at the
   * end of the beat through a staged `interact`.
   *
   * THE DESTINATION STAYS HERE, with the exit that goes there. An exit that
   * dropped its `to` and named the room in a beat instead would be the same
   * fact in two files, which is the shape that produced doc 43's stale tables
   * and a rect authored for a coach that had moved.
   */
  travelWhenTold?: boolean;
}

/**
 * Doc 21 gap 7. A named arrival point, one per incoming exit.
 *
 * Without this the actor is placed at the centre of the last walkable
 * rectangle on every room change, so walking out of the Nugget's front door
 * put Thad in the middle of the road with his back to the building he had
 * just left. `from` is the room he arrived out of; `at` is where he stands
 * and `facing` is which way he is looking when the screen appears.
 *
 * It is also doc 20 rule 1's stated route in, which is why an entrance with
 * no coordinates is still legal: thirteen rooms arrive through the town map,
 * which is a screen rather than a doorway, and declaring the route is the
 * point of those.
 */
export interface Entrance {
  from: string;
  note?: string;
  at?: [number, number];
  facing?: Facing;
}

export type Facing = 'front' | 'back' | 'left' | 'right';

export interface Point {
  x: number;
  y: number;
}

/**
 * How an actor's drawn height behaves inside a walk box. Doc 22 section 3,
 * and the field errata 28a insists is built WITH the boxes rather than after.
 *
 * `fixed` pins a box to one drawn size -- the boardwalk is the far sprite and
 * only the far sprite. `curve` interpolates between two rows, which is ruling
 * 24's continuous decimation expressed per box instead of per room.
 */
export type ScaleMode =
  | { kind: 'fixed'; height: number }
  /**
   * `beyondY`/`beyondHeight` are a third sample ABOVE the band, for ground the
   * walk box does not cover. A staged mover may leave the box -- errata 38's
   * own case -- and without them the curve CLAMPS, so a man walking away up a
   * hill holds `farHeight` exactly and never shrinks at all. Optional: a box
   * that has not been asked about ground it does not cover should not invent
   * an answer for it.
   */
  | { kind: 'curve'; farY: number; farHeight: number; nearY: number; nearHeight: number;
      beyondY?: number; beyondHeight?: number;
      /**
       * EXTRA POINTS BETWEEN far AND near, [y, height], for a room whose
       * painting does not recede at one rate. Tyler, 2026-10-31, in the
       * Nugget: a straight line through his two rulings (slightly shorter
       * than the standing drinker at the front, small at the card table)
       * made a man standing at the bar's near end the same height as a man
       * SITTING on the stool beside him. The back of that room recedes
       * steeply and its middle hardly at all, so the curve bends. Heights
       * between points are linear; far and near stay the ends.
       */
      samples?: [number, number][] };

/** A convex quadrilateral of floor, with adjacency, scale and clip level. */
export interface WalkBox {
  id: string;
  note?: string;
  points: [Point, Point, Point, Point];
  neighbours: string[];
  /**
   * Which foreground plane masks an actor standing here. Carried now and read
   * by nothing yet: per-plane masks and Y-sorting are doc 22 items 4 and 6,
   * deferred until there are several actors at several depths to sort. The
   * field is here because authoring boxes twice is the thing errata 28a is
   * specifically avoiding.
   */
  clipPlane: number;
  scaleMode: ScaleMode;
  /** Walk cycle and standing sink, as WalkableRegion carried it. */
  surface?: string;
  enabledWhen?: Condition;
}

/**
 * Errata ruling 23. A named position a character is placed at for a scripted
 * beat, declared at graybox rather than discovered during a cutscene.
 *
 * The dossier lists these and we did not have them. They exist so step 4 of
 * ruling 22 -- character placement and reach -- has something to check, and
 * the validator asserts every one of them is on floor a person can stand on.
 */
export interface StagingMark {
  id: string;
  note?: string;
  at: [number, number];
  facing?: Facing;
}

export interface AmbientFile {
  schema: number;
  id: string;
  name: string;
  room: string;
  x: number;
  y: number;
  zone: number;
  approachRadius: number;
  /**
   * WHAT THE FIGURE IS, for the scale check (tests/scale.test.ts). Every
   * visible ambient in a shipping room declares one, so a new character cannot
   * slip past it: `standing` figures must be drawn within 5% of the room
   * curve's man at their feet. The rest say why they are exempt: `seated`,
   * `band` (a strip of several people over furniture), `identity` (an
   * invisible frame over a painted man), `animal`, `behind-counter` (a
   * half-figure). Tyler, 2026-10-31: "Make sure matching scales are written
   * into the system of checks."
   */
  posture?: 'standing' | 'seated' | 'band' | 'identity' | 'animal' | 'behind-counter' | 'child';
  /**
   * WHERE A SEATED FIGURE SITS: the plate row of the top of his seat, which is the plate's (a barrel, a keg, a stump),
   * never his. His lap is drawn on it (tests/lessons.test.ts). Room 52's rule-keeper was drawn at a chair's height on a
   * barrel half a man tall, and sat halfway down it (Tyler, 2026-11-09).
   */
  seat?: { y: number; note?: string };
  /**
   * SCENERY, NOT A PERSON (errata 187): a figure drawn and moving but answering
   * nothing yet -- the pointer passes through it to the hotspot or ground under
   * it, as if it were painted into the plate. Main Street's hitching horses,
   * until their LOOK and LISTEN lines are written and a hotspot laid over them.
   */
  scenery?: boolean;
  sceneryNote?: string;
  /**
   * WHY THIS VISIBLE FIGURE IS ALLOWED TO BE STILL, quoting the ruling.
   * Errata 77: every visible character in a shipping room moves, deliberately,
   * and tests/movement.test.mjs measures it from the frames; this is the only
   * way past that check, and it has to say whose decision it was.
   */
  movementException?: string;
  /**
   * WHEN THE PERSON IS THERE. Absent means always. Errata 73 B: Vessel is in
   * the Nugget's back room from B3's completion, and the judges sit with him
   * while the Assay is convened (errata 76 B). A placement may carry its own.
   */
  when?: Condition;
  /**
   * AND ANY ONE OF THESE, for a person who is there in more than one state
   * (errata 101 A: Hob on his rounds in Acts I-II, and again in Act III while
   * the executor is wanted). Read with `when`, never instead of it: `when`
   * stays a condition that holds in every case, so whatever reads it alone
   * still knows when he is certainly gone. A placement's own `when` replaces
   * both, as it replaces `when`.
   */
  whenAny?: Condition[];
  /**
   * PUT THERE BY WHAT THE PLAYER DID, so there the moment `when` holds, even while Thad watches (errata 238). Nobody
   * pops in (see AmbientLayer.present): a figure whose condition starts holding in front of him is there next visit.
   * The hen Thad sets at the hole's mouth is the exception that rule is not about -- she is seen being set down, by
   * the line that sets her flag -- and saying why is the field's value.
   */
  setDown?: string;
  /**
   * THE SAME PERSON, SOMEWHERE ELSE IN THE ROOM (errata 270). While this figure is here, or on her way in, the one
   * named is not drawn: Winnie at the loose board is Winnie, and there is nobody behind the counter while she is.
   * The one swap this makes in view is a turn on the spot: her walk begins where the other stood.
   */
  standsInFor?: string;
  /**
   * HOW HE LEAVES, when `when` stops holding while Thad is in the room. Tyler,
   * 2026-11-01: a character must never just disappear. Without this he is
   * simply absent; with it he walks the path and is gone at its end.
   */
  exit?: AmbientExit;
  /**
   * HOW HE LEAVES WHEN THERE IS NO WALK TO LEAVE BY (errata 131 F): when `when`
   * stops holding while Thad is in the room, he fades out over `fade` seconds
   * rather than vanishing, and `cue` (a doc 45 cue id) sounds once he has gone
   * -- Fanshawe's office door closing, off the frame. Doc 03: "He walks back up
   * the street to his office, and for the first time in twelve years, he
   * closes the door." Duel Three's cast has no walk cycle (errata 99 N).
   */
  leaves?: { fade: number; cue?: string; note?: string };
  /**
   * WHOSE WORDS THIS FIGURE SPEAKS, when they are written under another id
   * (errata 131 C). Duel Three's Fanshawe and Sowerby are their own figures on
   * Main Street (`duel_fanshawe`, `duel_sowerby`), and the assay speaks as
   * `fanshawe` and `sowerby`: their lines hung over the other rooms' records,
   * off the left edge of the street.
   */
  speaksAs?: string;
  /**
   * CUES THIS FIGURE STIRS ON (errata 131 E): for a few seconds after one
   * fires, the figure plays its break frames. Doc 03's "The street erupts."
   */
  stirsOn?: string[];
  /**
   * WALKING, NOT STANDING (errata 95 E; Tyler, 2026-11-05: the road's two
   * crowds "walk the road"). The figure walks `path` again and again, drawn on
   * the room's curve like a departure, and between walks is off the frame for
   * `pause` seconds. Both ends of the path are off the frame, so it is never
   * seen to appear or vanish (tests/movement.test.mjs). `offset` shifts it in
   * its cycle so two walkers do not start together. A walking figure is
   * examined through the hotspot over its road, not by clicking it.
   */
  /** What the figure is called, by state (Interactable.names). */
  names?: { when: Condition; name: string }[];
  /**
   * HOW HE COMES IN, when `when` starts holding while Thad is in the room
   * (errata 96 G): the path from off the frame to where he stands, walked, so
   * he is never seen to pop in. Doc 54 A5: "Three more raccoons arrive."
   */
  arrive?: AmbientExit;
  /**
   * A MAN WITH ROUNDS (errata 383). He stands at his place, and every `every` seconds walks `path` to its end and back
   * to it. Doc 04 has Thad say of the watchman "He kept walking."; doc 10, "I have never once seen him stand still."
   * He does not set off while anything is being said or done, or while the player stands near him; spoken to on the
   * way, he turns and comes back to his place, and the conversation opens when he is there. He is always in the
   * room, always clickable where he is drawn, and what he does conveys nothing (invariant 9).
   */
  rounds?: AmbientExit & { every: number; clearOf: number };
  loop?: AmbientExit & {
    pause?: number;
    offset?: number;
    /**
     * The drawn height of a man at each point of `path`, interpolated along
     * the walk. A road that climbs into the distance leaves the room's depth
     * curve, which holds only across the walk band; without these a man far up
     * the road would be drawn at the band's far-edge size.
     */
    heights?: number[];
  };
  /** The dialogue tree TALK TO opens. Empty for a person who has none. */
  tree: string;
  /**
   * OPENS EVERY CONVERSATION WITH HIS BARK. Tyler, 2026-10-31: the one-strike
   * man's tree starts on Thad's "Tell me about it." -- a reply to the
   * remark he calls out on approach, which shows once, briefly, and never on
   * a second visit, so the reply answered nothing. With this set, TALK TO
   * has him say the bark for Thad's current reputation before the options
   * appear, and the approach bark is not shown separately. His own written
   * line, staged; nothing is added.
   */
  greetsWithBark?: boolean;
  /**
   * Where Thad stands to talk to this person, when the floor beside them is
   * not where a conversation happens. Absent, he walks to a conversational
   * gap beside them on their own baseline -- right for a map seller on the
   * street, wrong for a clerk BEHIND A COUNTER: her baseline is behind the
   * furniture, the walk snapped to the nearest floor, and Thad stood pressed
   * against the counter over her ledger (Tyler's Room 5 playthrough,
   * 2026-09-04). Staging, in the file that stages her, like a hotspot's own
   * `walkTo`; he turns to face her on arrival either way.
   */
  walkTo?: { x: number; y: number; facing?: Facing };
  /**
   * WHERE HE STANDS IN PARTICULAR STATES (errata 330): the first entry whose condition holds is the stand, over
   * `walkTo`. The one-strike man is talked to from his left once Deke, who stands there, has gone.
   */
  walkToWhen?: { when: Condition; walkTo: { x: number; y: number; facing?: Facing } }[];
  /**
   * Where the figure must look, held to its rest frame by tests/faces.test.mjs. Also, since errata 304, the side a
   * conversation with no authored stand stands on: in front of the face. "front", or absent, and he stands on the
   * side he came from.
   */
  faces?: 'left' | 'right' | 'front';
  walkToNote?: string;
  /**
   * Where this character stands in a room other than `room`, by room id. A
   * replacement plate compiled beside its shipping room (doc 36 Q116) lists
   * the same ambient cast, and a position read off the old plate lands
   * wrong on the new one: Main Street's dog, at the shipping x,y, lay on
   * top of the candidate's east hitching rail (Tyler, Phase 1.5). The
   * placement is data, per room, and the shipping room's own x,y is
   * untouched by it.
   */
  placements?: Record<string, {
    x: number; y: number; zone?: number;
    /** When the person stands HERE (see `when`). */
    when?: Condition;
    /** Posture in this room, where it differs (see `posture`). */
    posture?: AmbientFile['posture'];
    /** Where a conversation with this person stands IN THIS ROOM (see `walkTo`). */
    walkTo?: AmbientFile['walkTo'];
    /**
     * The plane that masks her IN THIS ROOM. Phase 1.5I: Main Street's
     * candidate has no walk box behind its east hitching rail any more --
     * Thad may not go there -- so the box rule would fall back to the
     * nearest box, the boardwalk at plane 0, and draw the pie woman OVER
     * the rail she is standing behind. Same case as Room 5's Winnie
     * behind her counter, and the same answer, but per room, because her
     * shipping position is somewhere else entirely.
     */
    clipPlane?: number;
    /**
     * The sheet this character is drawn from IN THIS ROOM, replacing the
     * file's own. Phase 2A recast Main Street's three humans against the
     * ACCEPTED candidate plate; the shipping street still ships and still
     * wants the sheets it was built with. One character, two plates, two
     * pieces of art -- the same reason the position is per room.
     */
    sprite?: AmbientFile['sprite'];
    /**
     * The tree TALK TO opens IN THIS ROOM. Room 17: Sowerby judges in Room 4's
     * back room with no tree of his own there, and is talked to in his church
     * (doc 04 SOW_A1, SOW_C1).
     */
    tree?: string;
    /**
     * The barks this person has IN THIS ROOM, replacing the file's own; `{}`
     * is none. Doc 07 #18: once found, the dog's owner stands on Main Street
     * with Bill "and has no bark at all" (errata 110).
     */
    barks?: Record<string, string>;
    /** Where he sits IN THIS ROOM (see `seat`): Room 53's stump, Room 52's keg (tests/lessons.test.ts). */
    seat?: AmbientFile['seat'];
    note?: string;
  }>;
  barks: Record<string, string>;
  /**
   * Written and placed, waiting on an image operation (errata 110): the room
   * compiler casts no one who carries this, so a figure is never a voice with
   * no body. The value names the asset and its brief.
   */
  awaitingArt?: string;
  /**
   * A BARK THAT IS PLAYED, NOT SAID: a sound cue (content/audio/sounds.json)
   * fired on approach in that reputation state, once, as a bark is. Doc 07 #11:
   * the fiddler's barks are "mostly just playing" (errata 116).
   */
  barkCues?: Record<string, string>;
  /**
   * A BARK SAID BY TWO PEOPLE, one line each in turn over each speaker's head
   * (doc 07 #2 and #3, the boundary men, whose bark table is written as an
   * exchange: **A:** "Borders Claim One!" **B:** "So does the sky, Clement.").
   * Keyed by reputation state like `barks`, which it is used instead of; each
   * line names the ambient id that says it. Carried by one of the two.
   */
  barkExchange?: Record<string, { speaker: string; line: string }[]>;
  /**
   * LINES SAID UNPROMPTED, IN TURN, ONE A VISIT, EACH ONCE (errata 184): a man
   * whose remarks are not about Thad's reputation but come one at a time on
   * his rounds. On approach, when he has no reputation bark to say, he says the
   * next line not yet said -- one per visit to the room -- and `counter`, a
   * declared number flag, counts them, so a save keeps its place and nothing is
   * said twice. Each entry is one bark, of one or more lines in order. `when`
   * gates the whole run.
   */
  barkRun?: { counter: string; when?: Condition; lines: { speaker: string; line: string }[][] };
  /**
   * BARKS SAID IN TURN, ONE A VISIT, THE SAME IN EVERY REPUTATION STATE (doc 109, Fiddler's Gulch: "Each person's
   * barks are said on approach, one a visit, in turn"; the news from Consolation has not reached the Gulch). The
   * first set whose `when` holds answers, with its lines in order and round again; `counter`, a declared number flag
   * per set, keeps the place so a save does too. Used instead of `barks`, which such a person leaves `{}`.
   */
  barkTurns?: {
    counter: string; when?: Condition; lines: string[]; source?: string;
    /**
     * SAID ON HIS SPEAKING BREAKS, NOT ON APPROACH (doc 110, THE PRAYER: "Sowerby's barks while `T_HILL_PRAYER`
     * holds, in turn, then round again"; errata 233). A man at his prayer is not waiting to be walked up to: each
     * speaking break (`sprite.breaksThatSpeak`) says the next line, round again, on the same counter.
     */
    onBreaks?: boolean;
  }[];
  /**
   * The occlusion plane that masks this figure, when it stands where no walk
   * box is. Room 5's Winnie stands BEHIND the counter: no box exists there
   * (Thad may never reach it), so `clipPlaneAt` would fall back to the
   * nearest box -- Thad's floor, plane 0 -- and draw her over the counter.
   * An ambient that declares its own plane is masked by that plane and not
   * by whatever box happens to be nearest. Absent means the box rule.
   */
  clipPlane?: number;
  /**
   * Ruling 20's two-frame idle, for a character who is a sprite rather than
   * part of a drawn crowd. Rate is full cycles per second and phase offsets
   * it, so no two people on a street move on the same beat.
   */
  /**
   * ANOTHER SHEET WHILE A CONDITION HOLDS (errata 197; Tyler, of the dinner: "is the guy he's with not looking
   * at him at all?"): the first entry whose `when` holds replaces the sprite's sheet and frames (and whatever
   * else it names) for as long as it holds.
   */
  spriteWhen?: { when: Condition; note?: string; sprite: Partial<NonNullable<AmbientFile['sprite']>> }[];
  sprite?: {
    sheet: string;
    rate: number;
    phase?: number;
    frames: [number, number, number, number][];
    /**
     * THE DRAWN HEIGHT OF A STANDING FIGURE IN THIS SHEET, and what puts an
     * ambient on the room's own depth curve instead of on nothing.
     *
     * Until Phase 2A every ambient was blitted at 1:1 -- source rect to
     * destination rect, same width, same height -- so a sheet drawn 157 px
     * tall stayed 157 px tall in a street where a man at that depth is 231.
     * The pie woman was two thirds of Thad's height and read as a child, and
     * the same sheet in another room would have been wrong differently.
     *
     * With this declared, the renderer scales the frame the way it scales
     * Thad: the room says how tall a man is where her feet are, `stature`
     * says how much of a man this character is, and the sheet is drawn to
     * that. Absent, the 1:1 blit is kept, so a sheet that has not been
     * measured behaves exactly as it did.
     */
    figureHeight?: number;
    /**
     * This character's height as a fraction of the room's man at their feet.
     * 1.0 is a man of average height; a shorter woman is about 0.93; the
     * street dog is 0.45. It carries ordinary human variation -- sex, age,
     * build -- without every ambient needing their own curve, and it is the
     * one place a character's size is written down.
     */
    stature?: number;
    /** Frames with nothing drawn on them (he is somewhere else, or not yet out): no shadow is cast from one (errata 409). */
    emptyFrames?: number[];
    /**
     * THE ROW OF THE FRAME THE FIGURE STANDS ON, where that is not the frame's
     * last row (errata 201). The engine puts this row on the figure's `y`, so
     * the depth it scales and sorts the figure by is where its feet are, and
     * what is drawn below them -- the hay under Main Street's grazing horse --
     * is drawn below `y`. Main Street's horses were anchored on the foot of
     * their hay, 16 rows under their hooves, and measured against a man there.
     * Absent: the last row, as every other figure.
     */
    footRow?: number;
    /**
     * HOW FAR DOWN THE DRAWN FIGURE ITS FACES REACH, as a share of its drawn height from the top (errata 359): where
     * nobody's line may be drawn across it (Renderer.clearOfFaces). Absent: the top fifth, a standing figure's head.
     * A group cut as one figure -- the séance's sitters round their table -- has faces lower down than one man's.
     */
    faceBand?: number;
    /**
     * THE MAN THIS SHEET WAS SNAPPED TO ONE LEVEL AT (errata 112 G), when it is
     * now drawn at another (errata 234: redrawn at Thad's height by its data,
     * its pixels not re-snapped). Read by tests/one-level.test.mjs only, which
     * checks the sheet's grid at this man and holds the drift to 5%; the engine
     * never reads it.
     */
    levelMan?: number;
    /**
     * Idle BREAKS: separate one-off actions, each leaving the idle, doing one
     * thing, and returning to it.
     *
     * SEPARATE, AND THAT IS THE WHOLE POINT. The first version of this was a
     * single animation that played every pose in order, so the pie woman
     * resettled her basket, looked down the street and called out, in that
     * sequence, forever. A routine performed identically is worse than
     * standing still, because repetition is what the eye catches. SCUMM's
     * idle breaks are a POOL: one is chosen when a break fires, and the next
     * time it is a different one.
     *
     * Each entry indexes `frames`. Index 0 is the idle pose, so a break that
     * begins and ends there returns without a jump.
     */
    breaks?: number[][];
    /**
     * THE PEOPLE IN ONE CUT-OUT, each by the box of the frame he sits in (errata 238: the séance, six people round one
     * table, drawn and cut as one picture). Errata 77's deliberate action is measured against the person who makes it
     * (tests/movement.test.mjs): a glance is a third of the woman who glances and a fortieth of the table. The engine
     * never reads it.
     */
    members?: { who: string; rect: [number, number, number, number] }[];
    membersNote?: string;
    /**
     * The frame held while this character's own tree is open. Doc 32 section
     * 8.2: stillness is a performance state, and a woman mid-scribble when
     * Thad speaks to her is a woman who has not noticed him. Absent means
     * frame 0 -- the rest pose -- which is what the sway returns to anyway.
     */
    talkFrame?: number;
    /** Errata 273: the idle sway is not a breath (the fiddler's bow), so tests/movement.test.mjs does not hold it to a breath's pace. Why, in words. */
    idleIsNotBreath?: string;
    /**
     * THE FRAME HELD WHILE THE JUDGES WRITE A POINT DOWN (errata 131 B): the
     * holder of the pencil lowers it to mark the score (doc 45 U-ASSAY-PENCIL).
     */
    markFrame?: number;
    /**
     * STAGE DIRECTIONS THIS FIGURE PERFORMS INSTEAD OF HAVING THEM PRINTED
     * (doc 58; errata 131 B), keyed by the direction's words as the document
     * writes them: the frame held, for how many seconds, with nothing shown.
     * Duel Three's "(He puts on his hat.)" was printed over Fanshawe as text.
     */
    performs?: Record<string, PerformedDirection>;
    /**
     * PROPS THAT STAY PUT WHILE THE FIGURE ANIMATES. Room 5's ink stand: a
     * counter object, drawn at ONE room coordinate, whose picture depends on
     * what the character is doing -- the pen is in the stand while she rests
     * and in her hand while she writes. Cut into her frames it hopped a few
     * pixels every time her pose changed, because each pose was generated
     * separately. Here it is drawn once, after her, at `x`,`y` (bottom-centre,
     * like the figure), in the frame `byFrame` maps her current frame index
     * to, or frame 0 when unmapped. Masked by her plane, since it stands
     * where she stands.
     */
    props?: {
      sheet: string;
      x: number;
      y: number;
      frames: [number, number, number, number][];
      /** Her frame index (as a string key) to this prop's frame index. */
      byFrame?: Record<string, number>;
      note?: string;
    }[];
    /**
     * Which breaks SPEAK, by index into `breaks`.
     *
     * Tyler, on the pie woman calling out: without a line it just looks odd.
     * He is right -- a mouth open and a raised hand is a person shouting, and
     * a person shouting in silence reads as a fault rather than as a pie
     * seller. The words already exist in doc 07, with a variant for every
     * reputation state she can meet him in, and they stay there.
     *
     * The bark fires once as the break begins, not per frame, and it goes
     * through the same showBark the approach uses -- one place where an
     * ambient character speaks, whatever prompted it.
     */
    breaksThatSpeak?: number[];
    /**
     * Which breaks SOUND, by index into `breaks` (as a string key): the sound
     * cue fired as that break begins. The bell-ringer's strike sounds the
     * flat bell (doc 07 #4; errata 161) -- a blow in silence reads as a fault,
     * as the pie woman's silent shout did.
     */
    breakCues?: Record<string, string>;
    /**
     * A BEAT instead of a loop: hold frame 0, show the rest briefly, hold again.
     *
     * Tyler, on a four-frame cycle: the motion is right but playing it on a
     * loop is not -- each movement should happen independently, on its own
     * beat, with two people coinciding only occasionally. `rate` cycles evenly
     * through every frame, which is exactly the loop he rejected.
     *
     * With `beatEvery` set, the figure sits on frame 0 and every `beatEvery`
     * seconds runs frames 1..n once, taking `beatSeconds` over it. Give each
     * figure a different interval and they drift in and out of coincidence on
     * their own, which is what a room of people looks like.
     */
    beatEvery?: number;
    beatSeconds?: number;
    /** Seconds between breaks, before the per-character jitter. */
    breakEvery?: number;
    /**
     * KEEPS TIME WITH THE ROOM'S MUSIC (doc 22: "fiddler idles in time with
     * the musical bar grid"; errata 118). The sway and the breaks are read
     * from the playing bed's own position instead of the scene clock, at the
     * bed's `tempo`: the idle's two frames alternate once a beat, and a break
     * cycle starts on a bar line when `breakEvery` is a whole number of bars.
     * With no bed sounding (locked audio, a missing file) he keeps the same
     * tempo on the scene clock. `rate` is still written as tempo / 120, so a
     * reader of the file sees the speed he moves at.
     */
    keepsTime?: 'music';
    /**
     * A MAN WHO NEVER STOPS (errata 384): the frames he goes through, in order, round and round, instead of an idle
     * with breaks -- the Nugget's pianist, as Monkey Island's bar has its man on the chandelier. One frame every half
     * cycle of `rate`, or, when he keeps time with the music, `perBeat` of them a beat.
     */
    plays?: number[];
    perBeat?: number;
    /** With `plays`: the pace of frames 0 and 1 while he is talked to, in cycles a second. A breath, 0.3, unless it says. */
    restRate?: number;
    /**
     * ONCE, ON HIS ARRIVAL (errata 121 B): `frames` played `at` seconds after
     * Thad comes into the room, `frameSeconds` each. Doc 48 S7 beat 3's man on
     * the ladder "who nods" -- at Thad, so the nod is timed from Thad.
     */
    onArrival?: { at: number; frames: number[]; frameSeconds?: number };
  };
}

/**
 * A light that breathes: doc 18's intent, by a mechanism that survives errata 54.
 *
 * Palette cycling cannot animate a generated plate -- it recovers indices by
 * matching exact band colours and errata 54's plates carry none (doc 36 Q13).
 * This does the same job from the other side: a small additive glow over a
 * lamp that is ALREADY PAINTED IN the plate, rising and falling a few per cent.
 *
 * IT MODULATES LIGHT RATHER THAN CREATING IT, which is the whole difference
 * between this and the additive glow that failed on Room 2's doorways. That
 * one tried to make a dark doorway look lit and read as fog, because a lit
 * interior needs CONTENT. Here the lamp is drawn, the fire is drawn, and the
 * glow only makes them flicker.
 */
/** One thing in a room that moves by itself. See RoomFile.motion and engine/render/MotionLayer.ts. */
export interface RoomMotion {
  id: string;
  kind: 'smoke' | 'shimmer' | 'twinkle' | 'sway' | 'motes' | 'scroll' | 'glow' | 'fire' | 'moth';
  /** Room pixels: smoke rises from the top of it; the others move inside it. */
  rect: [number, number, number, number];
  /** Cycles per second (smoke: puffs' lives per second). */
  rate?: number;
  /** How much: puffs or motes or stars counted; shimmer in whole pixels of the room's level; sway, the swing at its
   * bottom row in screen pixels (its top row is the hook and does not move). */
  amount?: number;
  /** The square's size in screen pixels; the room's level when absent (its man over 115). */
  block?: number;
  colour?: [number, number, number];
  alpha?: number;
  /** Smoke: how high it rises, and how far it drifts sideways, over a puff's life. */
  rise?: number;
  drift?: number;
  /** Sway: the edge it hangs from. Scroll: 'top' runs downward (falling water); otherwise it runs up. */
  hinge?: 'top' | 'bottom';
  seed?: number;
  /** Glow: a flame (a lantern, a lamp in a window) flickers on top of its slow swell; a window lit from inside only
   * swells. `halo` is the radius, in room pixels, of a soft light laid round it at the swell's height. */
  flame?: boolean;
  halo?: number;
  /** Fire (errata 384): the radius, in room pixels, of the light it throws on the plate round it, jumping as it jumps,
   * and how strong that light is at its height, 0-1. */
  cast?: number;
  castAmount?: number;
  /** Fire: the id of the `sway` it hangs in, whose swing it goes with (errata 387): a lantern's flame, in the lantern. */
  on?: string;
  /** Only while the room shows one of these pictures (the plate's own path). Absent: always. */
  plates?: string[];
  note?: string;
}

export interface RoomLamp {
  id: string;
  /** Centre, in room coordinates. */
  at: [number, number];
  radius: number;
  /** Peak added brightness, 0-1. Small: a flame in still air, not a beacon. */
  amount: number;
  /** Cycles per second, and an offset so no two lamps breathe together. */
  rate: number;
  phase?: number;
  /**
   * When this light exists at all.
   *
   * A lamp bolted to a building is always there; one hanging on a coach leaves
   * with the coach. Without this, Room 1's coach lantern would go on glowing
   * over an empty road for the rest of the act.
   */
  when?: Condition;
  /**
   * The lamp is live only while each named object is in the named state --
   * the Nugget's stove pool while the stove is `lit` (doc 36 Q117): a fire
   * that has gone out breathes no light on the floor and lights nobody.
   */
  whenObject?: Record<string, string>;
  /**
   * The amount under a named VISUAL STATE of the room -- errata 64d's
   * authored time-of-day state, not a clock. Room 5's hanging work lamp is
   * negligible by day and the principal work light by night: the fixture is
   * the same object in both, only its light differs. Absent, or no state
   * named, means `amount`. The state is selected by whatever selects the
   * room's visual state; until Q26 wires that to canon it is the dev-only
   * `?state=` parameter the proofs use beside `?candidate=`.
   */
  amountByState?: Record<string, number>;
  /**
   * THE LIGHT ON THE PEOPLE. The pool above breathes over the plate; this
   * declares what the same lamp does to a MOVER standing in it: a flat tint
   * toward `colour` (the pool's warm by default) at `strength` times a square
   * falloff from `at` over `radius` (the lamp's, unless the field declares its
   * own), measured at the feet. `reach` divides the vertical distance, so a
   * lamp hung high still reaches the floor under it. Absent, the lamp lights
   * the plate exactly as it always did and touches nobody -- a room that
   * declares no fields is unchanged to the pixel. engine/render/LightFields.ts;
   * opening-set retrofit, doc 36 Q116.
   */
  movers?: {
    strength: number;
    strengthByState?: Record<string, number>;
    colour?: [number, number, number];
    radius?: number;
    reach?: number;
  };
  note?: string;
}

export interface VerbFallbacksFile {
  schema: number;
  pools: Record<string, string[]>;
  /** Things that are read: `verb` with no line of its own there answers as the verb `as` (errata 414). `room/target`. */
  readings?: { verb: string; as: string; targets: string[]; note?: string };
  /**
   * Doc 07: verbs other than TALK TO, pointed at a PERSON.
   *
   * The object pools are written for objects -- "It does not move" -- which is
   * the wrong answer for a human being. These are Thad's own lines and are
   * shared across everyone in the game, because "I am not going to push a
   * stranger" is the same sentiment whichever stranger it is. Keyed by verb;
   * `note` is prose and is not a verb.
   */
  people?: Record<string, string[] | string>;
}

export interface ReputationFile {
  schema: number;
  states: string[];
  /**
   * THE PROPAGATION ENGINE (doc 06: "Frame's headlines"): the puzzle whose
   * headline moves the town to each state. Thad's reputation is the furthest
   * state, in `states` order, whose puzzle is complete -- so it can only rise,
   * and it reads from the save's puzzle progress rather than a number of its
   * own. Extracted from doc 06's table by tools/extract-content.mjs (errata 116).
   */
  setBy?: Record<string, string>;
}

/** One region of floor. Errata ruling 15: a region without a zone fails the build. */
export interface WalkableRegion {
  id: string;
  zone: number;
  rect: [number, number, number, number];
  /**
   * Which walk cycle and standing sink this floor uses. Named in content, not
   * in code: mud and boards are not the same walk and there will be more than
   * two before the game is finished. Absent means the actor sheet's first
   * declared surface.
   */
  surface?: string;
}

export interface ScalingZone {
  index: number;
  name: string;
  height: number;
}

export interface ScalingFile {
  schema: number;
  /**
   * SCHEMA 3, Q9 as ruled. `drawn` and `threshold` are gone: they were ruling
   * 24's two-tier table and the decimation switch between them, and errata 54
   * replaced decimation with filtered resampling, which has nothing to choose.
   *
   * What is left is the depth-zone table the room schema samples by index.
   * Every zone currently holds the same height, which is a placeholder for
   * Q6's per-room scale curve rather than a curve -- see the file's own
   * `provisional` note.
   */
  zones: ScalingZone[];
  provisional?: string;
}

/**
 * One animation, as ONE DIRECTORY OF FRAMES. Schema 2, Q9 and Q14 as ruled.
 *
 * The old shape was a row index and a cell stride into a single sheet, which
 * could not name `art/actors/thad-recoil-left/` at all -- the blocking half
 * of Q14. Frames are now individual RGBA files, listed by path so that
 * check-asset-paths validates every one of the 124 rather than the two sheets
 * that used to stand for them.
 */
export interface ActorClip {
  id: string;
  facing: Facing;
  /** Frame image paths, in play order. */
  frames: string[];
  /**
   * The figure's own height in source pixels, shared by every clip of one
   * facing. Scaling is taken against THIS and never against the canvas or a
   * per-frame bounding box: the canvas carries padding for a swinging limb,
   * and a bounding box changes shape every frame, so either would resize him
   * as he walked.
   */
  figureHeight: number;
  /**
   * Where the soles and the centre line sit on the padded canvas, [x, y].
   * Measured by the rig, not inferred: the figure's top is canvas row 0, its
   * soles are at `figureHeight`, and there are 65 rows below them and 260
   * columns either side that a walk frame genuinely uses.
   */
  anchor: [number, number];
  /**
   * ERRATA-RULED: read from the clip's own rig.json rather than inferred from
   * the facing. Present on walk clips only. A validator checks the two agree;
   * nothing derives one from the other.
   */
  walkDx?: number;
  /**
   * THE FRAME A REACTION LANDS ON, when its line should not wait for the
   * whole clip. A verb's reaction plays before its line, and the line is what
   * fires the verb's sound -- so a clip that ends in recovery (a pull's let-go
   * and straighten) would put the bell after he has let go. With this set, the
   * sequence moves on to the line, and its sound, when the clip reaches this
   * frame, and the clip plays out underneath. Room 17's bell rope: the toll
   * comes on the downstroke. Absent: the line waits for the clip, as always.
   */
  landsAt?: number;
  /**
   * WHERE THE LANTERN IS, ONE POINT PER FRAME, in the same padded-canvas space
   * as `anchor`.
   *
   * PER CLIP, WHICH Q81 RULED BEFORE THE GLOW WAS BUILT. Hob's stand holds the
   * lamp at his side and his walk holds it FORWARD, because a man carrying a
   * lamp holds it out to see by. A single anchor per character would pin the
   * light pool to one of those positions and let the lamp walk out of its own
   * light.
   *
   * WRITTEN BY HAND INTO THE RIG, NOT FOUND IN THE PIXELS. The lamp is drawn
   * UNLIT -- there is no bright spot to detect -- so this is the one measurement
   * in the pipeline that cannot be re-derived from the art, which is exactly
   * why it is recorded per frame rather than approximated from one.
   *
   * It is the HANDLE, not the flame. The glow sprite carries its own
   * `flame_anchor` a third of the way down its height, which absorbs the
   * difference: a lantern body is about 5% of the pool's width.
   */
  lanternAnchor?: [number, number][];
  /**
   * WHICH STATE OF THE OBJECT THIS CLIP DRAWS. Q38, as ruled.
   *
   * The same shape as `surface` below and resolved by the same
   * exact-match-then-fall-back lookup, so this adds no mechanism: it adds a
   * second discriminator to a lookup that already discriminates. A clip with
   * no state is what every character has today and what every mover without
   * states resolves to.
   *
   * IT EXISTS BECAUSE THE COACH NEEDS BOTH HALVES OF THE ENGINE. It must MOVE,
   * which made it a mover, and it must show a shut door in beats 1-2 and an
   * open one in 3-6, which is object STATE -- doc 22 item 9's mechanism, which
   * it used while it was a hotspot. `Actor.clip` chooses between walk and idle
   * by whether the thing is moving and nothing selects between two idles.
   *
   * The state itself is not stored here or on the mover: it is read from
   * `objectStates`, keyed "room/object", which is already saved and already
   * the one place object state lives. A resting-clip override on `Actor` would
   * have made a second one.
   */
  state?: string;
  /** Q10's mud and boardwalk variants, if they survive errata 54 at all. */
  surface?: string;
}

/**
 * One authored item-on-target pair. Doc 24 tier 1.
 *
 * A pair with no `say` is a RULE 4 VIOLATION, not a pair that falls through:
 * doc 24 note 4 is explicit that a combination which should do something and
 * has no line is reported as unwritten. check-combinations fails the build on
 * one, and the resolver deliberately returns nothing rather than reaching for
 * a pool -- a pool line standing in for a missing pair is a gap dressed as
 * content.
 */
export interface CombinationPair {
  item: string;
  /**
   * Errata 282: the carry verbs this pair answers. USE when unnamed; a hand-over is GIVE, as Monkey Island's were
   * (docs/127-give.md). A pair answers only the verbs it names; any other falls to the pools.
   */
  verbs?: string[];
  room: string;
  target: string;
  /** The state this combination moves the target to. Doc 22 item 9. */
  setState?: string;
  /** The doc 02 puzzle this serves, where it serves one. */
  puzzle?: string;
  say?: string;
  /** Why the target does not resolve yet. Reported, never failed. */
  targetPending?: string;
  set?: FlagWrites;
  /** Canonical puzzles that must be complete before the pair fires; otherwise the pools answer. */
  requiresPuzzles?: string[];
  /** Flags that must hold their values before the pair fires (errata 124: C5 waits on the log Thad was sent for, not on a drawer). */
  requiresFlags?: Record<string, boolean>;
  /** The canonical puzzle this pair completes. Fires once: complete already, the pools answer. */
  completes?: string;
  /** The tree the action opens on completion, its opening performed by the action (errata 66 C). */
  opens?: string;
  opensNode?: string;
  note?: string;
  /**
   * A PAIR THAT ANSWERS DIFFERENTLY BY CIRCUMSTANCE. Doc 57's A8: the Nugget
   * piano pays the first time, pays with a different line the second and
   * after, tunes for nothing while the fee is still in his pocket, and is
   * still in tune if he has done it this visit. The first rule whose
   * condition holds answers; with none, `say` does. Extracted from doc 57.
   */
  rules?: PairRule[];
  /**
   * `pool`: the pair is only its cases (doc 57 F5's counter). When none holds
   * it says nothing of its own and the item's pool answers (doc 24 tier 2).
   */
  otherwise?: 'pool';
}

/** A line in an exchange: Thad's as a bare string, anyone else's with their speaker id. */
/**
 * A spoken line: a bare string is Thad's. `overBlack` plays it over a black
 * screen, which stays until the room changes (doc 57 B3's ride, "over black").
 */
export type SpokenLine = string | { speaker: string; line: string; overBlack?: boolean; direction?: boolean };

/** One circumstance of a pair. See CombinationPair.rules. */
export interface PairRule {
  /** The document's own label for the case, kept for the reader. */
  case?: string;
  when?: Condition;
  /** Items he must be carrying for this case to answer. */
  holds?: string[];
  /** The case answers only once these puzzles are complete, and only until those are: as ResponseRule's. */
  afterPuzzles?: string[];
  untilPuzzles?: string[];
  say: string;
  /**
   * WHO SAYS `say`, when it is not Thad. Doc 57 A9: USE THE SURVEY on the
   * counter before the deed is answered by SUMP ("The deed first. The order is
   * in the statute."), and the speaker is the document's, carried as an id.
   */
  by?: string;
  /** `say` is a stage direction (doc 58): see ResponseRule.direction. */
  direction?: boolean;
  /**
   * The rest of the exchange, in order: a bare string is Thad's line, an
   * object names its speaker (doc 57 A9's read-back: Sump, Thad, Sump).
   */
  then?: SpokenLine[];
  /** Items this case puts in the inventory. */
  items?: string[];
  /**
   * Items this case takes OUT of the inventory: lodged, spent or handed over.
   * Doc 57 A9: "The survey is lodged; it leaves inventory", and the fee is
   * paid. Never an item doc 02's ledger says cannot be lost.
   */
  takes?: string[];
  set?: FlagWrites;
  add?: FlagAdds;
  /** The canonical puzzle this case completes. */
  completes?: string;
  /**
   * A room this case ends in, once its lines are read (doc 57 B3: after the
   * ride, Thad is placed in the Nugget, errata 73 B).
   */
  goto?: string;
}

/** content/combinations.json -- doc 06's table, written by doc 24. */
export interface CombinationsFile {
  /**
   * THE SAME ANSWER AT ANOTHER PLACE (errata 336). The Act I review found right ideas refused by a stock line because
   * they were aimed at the thing beside the thing: the blanket on the raccoon sitting in the hole's mouth, the fee
   * laid on Sump's counter instead of handed to him. An item used at `at` with no answer of its own there is
   * answered as if at `as`. `items` limits it to those items; `verbs` says which carry verbs at `at` count (all when
   * unnamed), since a hand-over to a person stays GIVE (errata 282) and a thing takes USE.
   */
  alsoAt?: { room: string; at: string; as: string; items?: string[]; verbs?: string[] }[];
  schema: number;
  note?: string;
  rule4?: string;
  pairs: CombinationPair[];
  /** Item id to its own rotating pool. Doc 24 tier 2. */
  itemPools: Record<string, string[]>;
  itemPoolNote?: string;
  /**
   * An item's pool until a flag is true (errata 342): the lines said in its place before something is known. Once the
   * flag holds, `itemPools` answers.
   */
  itemPoolsUntil?: Record<string, { until: string; lines: string[] }>;
  /**
   * An item's lines for a place: after a pair, before the item's own pool, rotated in turn across every room the
   * place has (doc 108: the brass rod and the fork, "anywhere in" the mine).
   */
  areaPools?: { id: string; item: string; rooms: string[]; lines: string[]; source?: string }[];
  /**
   * ANY OTHER ITEM, TO ONE PERSON OR THING (doc 109: THE LOOKOUT · GIVE anything else -- "He wants proof I own
   * nothing. Handing him things isn't helping."). After a pair, before the item's own pool; `except` is the items
   * whose pairs answer for themselves. Said in turn when there is more than one line.
   */
  targetPools?: { room: string; target: string; verb?: string; lines: string[]; except?: string[]; source?: string }[];
  /** Anything on anything unhandled. Doc 24 tier 3. */
  globalPool: string[];
  /**
   * Errata 282: GIVE with nothing written for it -- to a person (`people`), or to a thing that is not one (`things`).
   * Doc 127. The USE pools after a pair are about using a thing on a thing and are not said for GIVE.
   */
  givePools?: { people: string[]; things: string[];
    /** One item's own lines when it is held out to a person with no answer of theirs, until a flag (errata 415). */
    items?: Record<string, { until: string; lines: string[] }> };
}

/** content/ui/item-icons.json -- errata 29's sheet, and where each icon sits in it. */
export interface ItemIconsFile {
  schema: number;
  note?: string;
  sheet: string;
  cell: [number, number];
  icons: Record<string, [number, number, number, number]>;
}

/** content/ui/panel.json -- errata ruling 26's geometry, read by engine and tools. */
export interface PanelFile {
  schema: number;
  note?: string;
  sentence: { x: number; y: number };
  verbs: { cols: number[]; rows: number[]; width: number; height: number; note?: string };
  menuButton: { col: number; row: number };
  /** Doc 20 rule 2. Optional so a panel without one still loads. */
  mapButton?: { note?: string; col: number; row: number };
  /**
   * ERRATA 39's fullscreen toggle. Optional for the same reason the map is,
   * and it takes the verb grid's LAST free cell -- nine verbs fill three rows
   * of three, and the fourth row now holds MENU, MAP and this.
   */
  /** Errata 282: at a rect of its own (the sentence line's right end) once the verbs fill the grid. */
  fullscreenButton?: { note?: string; icon?: boolean; col?: number; row?: number; rect?: [number, number, number, number] };
  inventory: {
    note?: string;
    x: number;
    y: number;
    /** Errata 29: a grid of icons, not a list of rows. */
    cell: [number, number];
    cols: number;
    rows: number;
    /** `up` and `down` place each arrow (errata 407); omitted, they halve the grid's height between them. */
    arrows: { x: number; width: number; note?: string; up?: [number, number, number, number]; down?: [number, number, number, number] };
  };
  /** The panel's picture and its words' colours (errata 407). Omitted: flat boxes in the palette's roles. */
  skin?: PanelSkin;
}

type SkinRect = [number, number, number, number];

/** Rects in `sheet`, written by tools/art/panel-skin.py from this file's geometry. */
export interface PanelSkin {
  note?: string;
  sheet: string;
  base: SkinRect;
  plain: SkinRect;
  verb: SkinRect;
  well: SkinRect;
  shrink: SkinRect;
  ink: string;
  inkBright: string;
  inkDim: string;
  shade: string;
  brass: string;
  /** The geometry the picture was drawn from (tools/art/panel-skin.py); a test holds it to the file. */
  drawnFrom?: unknown;
}

/** content/actors/*.json -- where a character's frames are, never how they look. */
export interface ActorFile {
  schema: number;
  id: string;
  note?: string;
  /**
   * ONE DRAWN SIZE. Errata 54 replaced decimation with ordinary filtered
   * resampling, so `threshold` and the near/far pair it switched between are
   * gone rather than migrated -- there is nothing left for a threshold to
   * choose. Q9, as ruled.
   *
   * This is an ANCHOR at one depth and not a fixed height; Q6's per-room
   * scale curve is what will turn it into one. Until that exists he is drawn
   * at this height everywhere. The record's own `heightNote` carries why.
   */
  height: number;
  heightNote?: string;
  /**
   * Whether the room's depth curve governs this mover's drawn height.
   *
   * Absent means yes, because everything that walks is a person until it says
   * otherwise. The coach says otherwise: 389 is its own art at the scale the
   * room was measured for, and the curve -- 222 to 263 -- describes how tall a
   * MAN is at a depth. Handing a coach to it drew it at 590 x 240 with its
   * roof at head height.
   *
   * IT HAS TO BE IN THE RECORD. `tools/build-actor-record.mjs` knew the coach
   * was not a person and the engine could not tell: the generator wrote 389
   * into a field the renderer never consulted for an unrouted mover, and the
   * right value sat there unreachable. A fact about a character belongs to the
   * character, not to the tool that wrote him down.
   */
  scalesWithDepth?: boolean;
  /**
   * The facings this character is DRAWN in, and no others.
   *
   * Hob is right-facing only -- he crosses the road once and never comes back,
   * so four clips is the art being right rather than the art being short.
   * Declared so that asking for a facing he has not got is answered by DATA
   * instead of by a guard firing. Q20 still holds underneath: no silent
   * substitution. A facing he does not have draws nothing; a clip he should
   * have and does not is still named.
   */
  facings?: Facing[];
  ratesNote?: string;
  /** Walk-cycle frames per second. */
  walkRate: number;
  /**
   * How far one full walk cycle carries him, in DRAWN pixels at this record's
   * own `height`. Scaled with the drawn height at use, like everything else.
   *
   * MEASURED FROM THE FRAMES, not chosen: the widest separation between the
   * two ground contacts across the cycle, which is one step heel to heel.
   * Absent keeps the old clock-driven advance, which is right for anything
   * with no gait -- the coach's walk is a single frame.
   */
  strideLength?: number;
  strideNote?: string;
  /**
   * How fast he walks, in pixels per SECOND, on screen.
   *
   * A pace and a stride have to agree or the feet lie about the speed:
   * `walkSpeed / strideLength` is how many strides a second he takes, and a
   * person walks about two. The engine's default was 323 px/s against a
   * measured 102px stride -- 3.2 strides a second, a sprint, invisible only
   * because the gait used to run on a clock.
   *
   * Absent keeps the engine default, so a character nobody has timed walks as
   * everything did before.
   */
  walkSpeed?: number;
  walkSpeedNote?: string;
  /** Reaction frames per second. */
  reactRate: number;
  /** Errata 35b: the idle cycle's rate. Slower than the walk, on purpose. */
  idleRate?: number;
  /** Doc 40's idle-break: played on a timer, never looped, back to stand. */
  idleBreakRate?: number;
  idleBreakNote?: string;
  clips: ActorClip[];
  /**
   * DOC 95'S ACTED DIRECTIONS THAT HE PERFORMS (errata 148), put here by the
   * loader from the table's A rows that name him -- never written in the
   * record. Each plays its clip's frames on him (`PerformedDirection.clip`).
   */
  performs?: Record<string, PerformedDirection>;
}

/**
 * One inventory item. Doc 06: an array of ids, LOOK and LISTEN per item, and
 * combination as a lookup table of pairs.
 *
 * `responses` is the same shape a hotspot carries, because an item in the
 * inventory is examined by exactly the same route as a thing in the room --
 * one verb system, one response resolver, no second path to maintain.
 */
export interface ItemFile {
  schema: number;
  id: string;
  name: string;
  note?: string;
  /**
   * Panel name, when the full name will not fit. Errata ruling 26 point 2.
   *
   * AUTHORED, never computed. Form 12-C, Form 12-C (Amended) and Form 12-C
   * (Amended, Void) are three separate items and the joke in Act II is that
   * they are TELLABLE APART; a truncation rule renders the second and third
   * identically at the panel width and kills the gag. So the rule is: if the
   * name does not fit, the item carries a short one somebody wrote, and
   * check-item-names fails the build if two items would draw the same row.
   */
  short?: string;
  /**
   * WHAT IT IS CALLED, BY STATE (errata 357): the first entry whose `when` holds names it in the panel (and, with
   * `name`, in full). Act II's two dollars were still THE FILING FEE, a fee spent in Act I.
   */
  shortWhen?: { when: Condition; short: string; name?: string }[];
  /** In the inventory from a new game. The fork never leaves it. */
  startsHeld?: boolean;
  /**
   * ITEMS FOLLOW THE FLAG (doc 36 Q141 route 1, ruled; doc 57 A3). A tree may
   * not write inventory, so a trade made in conversation is a flag, and the
   * items read it: carried while `heldWhen` holds, whether or not anything
   * granted it, and never carried while `lostWhen` holds, whatever did.
   * The swindle: the watch and the four dollars until T_SWINDLED, the deed
   * after it. A later grant (the watch at B6) is ordinary inventory.
   */
  heldWhen?: Condition;
  lostWhen?: Condition;
  heldNote?: string;
  /** No LOOK or LISTEN written yet. Doc 15 lists ~40 of these as unwritten. */
  linesPending?: boolean;
  /**
   * NO ICON DRAWN YET, AND WHY (errata 237: the estate sale's hen, raccoon and money, whose icons are
   * act3-estate-sale's to draw). The panel draws the item's labelled box (Renderer.drawInventory) until a cell
   * is cut into content/ui/item-icons.json; the reason says whose art it waits on.
   */
  iconPending?: string;
  responses?: Record<string, ResponseRule[]>;
  overrides?: Record<string, string>;
}

/**
 * One background element that animates by palette cycling. Doc 18.
 *
 * The band is family-relative so a room never names an absolute palette
 * index, and `bounds` is the reservation: those indices may be drawn only
 * inside that rectangle. tools/pixelart/cycling.py enforces it at composition
 * time, because a lamp's band reused on a window frame makes the window
 * frame flicker.
 */
export interface CyclingElement {
  id: string;
  note?: string;
  mode: 'rotate' | 'pingpong' | 'pulse';
  /** Steps per second. Doc 18 discipline rule 4: nothing above about 4 Hz. */
  rate: number;
  /** Offset in whole states, so two elements on one ramp are not in lockstep. */
  phase?: number;
  ramp: { family: string; start: number; count: number };
  bounds: [number, number, number, number];
  /**
   * DECLARED, KNOWN NOT TO ANIMATE, AND SAID SO IN THE CONTENT.
   *
   * Errata 54 retired the locked palette, so index recovery from a graded RGB
   * plate finds nothing and every element in the game is in this state. Both
   * of Room 1's are marked, by name in the ruling.
   *
   * IT WAS METADATA THE ENGINE IGNORED, WHICH IS WORSE THAN NOT HAVING IT.
   * `check-cycling-lands` read it and skipped; the runtime did not, so it
   * still built a CyclingBackground for Room 1, scanned the whole 1920x864
   * plate for reserved bands, found `puddles`' single accidental match in the
   * sky, and cycled that one pixel -- forcing a full redraw each time the
   * mapping changed, on a machine that has to hold 60fps. A field one half of
   * the project honours and the other half does not is a disagreement wearing
   * a name.
   */
  dormant?: boolean;
  dormantNote?: string;
}

/**
 * One two-frame idle sprite in a drawn crowd. Errata ruling 20.
 *
 * `at` is the figure's feet, centred. `frames` are source rects in the room's
 * idle sheet -- declared rather than computed, so the sheet builder and the
 * engine read the same numbers and cannot disagree about where a frame is.
 */
export interface IdleFigure {
  id: string;
  note?: string;
  at: [number, number];
  height: number;
  kind: 'standing' | 'seated';
  /** Full cycles per second. Ruling 20: roughly 0.3-0.8, varied per figure. */
  rate: number;
  /** Offset in cycles, so no two figures move on the same beat. */
  phase?: number;
  glass?: boolean;
  frames: [number, number, number, number][];
}

/**
 * One clickable destination on the town map. Doc 20.
 *
 * `label` is a LAST RESORT and only legitimate while `unbuilt` is set: the
 * name a location draws is its destination room's own `name`, so doc 20's
 * requirement that nothing needs redrawing when a name changes holds without
 * anyone having to remember it. A built room with a label on its location is
 * two names for one place waiting to disagree, and the build refuses it.
 */
export interface MapLocation {
  id: string;
  room: string;
  at: [number, number];
  label?: string;
  unbuilt?: boolean;
  when?: Condition;
  /** What must be in hand for it to be on the map (Interactable.holding; doc 57 A4). */
  holding?: Record<string, boolean>;
  /** Errata 163: where the place is on the map's `roads`, for the token to walk to. */
  node?: string;
  note?: string;
}

/**
 * A REGION OF THE FRAME WHERE A WALK DESTINATION RESOLVES TO THE FRONT.
 *
 * Main Street's east hitching rail, Phase 1.5I. Tyler's ruling is that Thad
 * walks only in FRONT of that rail, so the ground behind it is carved out of
 * the room's boxes and does not exist. Carving alone is not enough for the
 * pointer: a click on the bar, on a post, or on the mud behind them is a click
 * on no box, and `nearest` answers with whatever box is closest in pixels --
 * which, behind a rail standing just below the town's boardwalk, is the
 * BOARDWALK. Clicking the fence would send him round the block to the far
 * pavement, which is not what a player asked for.
 *
 * So a room may declare that inside `rect` a destination resolves only among
 * boxes whose top edge is at or below `resolveBelowY`: the ground in FRONT of
 * the thing. It changes WHERE A CLICK LANDS and nothing else -- adjacency,
 * routing between boxes, and the depth a figure is drawn at are all untouched,
 * which is why an ambient standing behind the rail is still masked by it.
 */
export interface FrontOnlyRegion {
  id: string;
  /** The region that is not player ground: [x, y, width, height]. */
  rect: [number, number, number, number];
  /** A destination inside `rect` resolves to boxes starting at or below this row. */
  resolveBelowY: number;
  /** Ground in front of the thing, for a test to walk to. */
  frontY?: number;
  span?: [number, number];
  minPostClearance?: number;
  posts?: { id: string; x: [number, number]; base: number; safetyObstacle?: string }[];
  note?: string;
}

export interface RoomNavigation {
  frontOnly?: FrontOnlyRegion[];
  note?: string;
}

export interface RoomFile {
  /**
   * The room's whole size in play-area pixels. Absent means the window's, and
   * a room without it behaves exactly as it did before this field existed.
   *
   * MAIN STREET IS 3700 WIDE. The engine asserted a 1920x864 play area
   * everywhere -- validators, hit-testing, the renderer's plate -- so a room
   * bigger than the window could not be expressed, let alone drawn. This is
   * what the camera scrolls across, and what the rect checks measure against
   * instead of the constant: a rect outside the ROOM is still a failure, and
   * still a loud one.
   */
  size?: [number, number];
  /**
   * THE CAMERA'S ZOOM, for a room drawn at a smaller scale than the rest (errata 312; Tyler, 2026-11-14, of Main
   * Street: "It seems so zoomed out right now, which make it kind of feel impersonal"). The view shows
   * 1920/zoom x 864/zoom of the plate, drawn up to the play area nearest-neighbour, and follows him up and down as
   * well as along. Absent is 1: every room that fits draws exactly as it did.
   */
  zoom?: number;
  /**
   * A row of a zoomed room that the view always reaches down to (errata 348): the lowest thing in it a player must
   * be able to see and click from anywhere he stands. Main Street's dog. Absent, the view follows his feet alone.
   */
  viewFloor?: number;
  schema: number;
  id: string;
  name: string;
  note?: string;
  /**
   * `map` is Room 0 and nothing else: no floor, no actor, no hotspots, and
   * exempt from every check that reasons about somewhere a person stands.
   * Absent means an ordinary room, which is the only other kind there is.
   */
  kind?: 'map';
  /** Doc 20's travel destinations. Only a `map` room has these. */
  locations?: MapLocation[];
  /**
   * ERRATA 163: THE MAP'S THAD. A small Thad who walks the `roads` to the
   * place clicked (engine/core/MapWalk.ts). `frames` are [x, y, w, h] in
   * `sheet`, facing right; `walk` and `rest` index them.
   */
  mapToken?: {
    sheet: string;
    frames: [number, number, number, number][];
    walk: number[];
    rest: number;
    fps?: number;
    /** Pixels a second along the road. */
    speed: number;
    /** No walk lasts longer: a long one is walked faster. */
    maxSeconds?: number;
    /** A room with no place of its own: the place he stands at when the map is opened from it. */
    homes?: Record<string, string>;
    note?: string;
  };
  /** Errata 163: the district's roads, nodes at the bends and the places. */
  roads?: { nodes: Record<string, [number, number]>; edges: [string, string][]; note?: string };
  /**
   * Flags set the first time the player stands in this room.
   *
   * Errata 31c is the case that needs it: everything visible from Main
   * Street goes on the map the first time Thad is on Main Street, and
   * "being here" is not something a hotspot response can observe. Applied
   * on entry and idempotent -- a flag already true stays true, so walking
   * in and out does not re-fire anything downstream.
   */
  /** Doc 18's flicker, by a mechanism that works on a generated plate. */
  lamps?: RoomLamp[];
  /**
   * THE ROOM'S OWN SMALL MOTION (errata 273; engine/render/MotionLayer.ts): smoke, water, a swinging sign, stars,
   * dust in a light. Made from the plate's own pixels. It may wait on which picture of the room is shown and on
   * nothing else (invariant 9).
   */
  motion?: RoomMotion[];
  /**
   * WHERE A VOICE WITH NO FIGURE SPEAKS FROM, by speaker id (errata 131 A).
   * Doc 30 section 3.1: "a speaker who is offscreen must use an explicit fixed
   * anchor or be staged onscreen. Do not silently fall back to top-centre." The
   * ring's mutter (errata 73 F, "a voice from the ring of chairs, unnamed") sits
   * over the chairs; its words end just above (`x`, `y`).
   */
  voices?: Record<string, { x: number; y: number; note?: string }>;
  /**
   * THE SLATE THE SCORE IS CHALKED ON, during a duel (errata 136 A; Tyler,
   * 2026-11-06, "Chalk score on the slate": tally marks show the score, with no
   * words). `rows` are where each side's marks start, the player's first: a
   * group of four upright strokes and a fifth across them, in `colour`, built of
   * `block`-pixel squares, `height` tall and `step` apart.
   */
  tally?: { rows: [[number, number], [number, number]]; height: number; step: number; block: number; colour: string; note?: string };
  /**
   * THE ROOM'S LIGHT ON THE FIGURES THAT DO NOT CARRY IT (Tyler, 2026-11-01:
   * Thad and Deke "look different from the rest of the characters in the
   * room… the other characters all seem to have more detail and are a little
   * darker"). Thad's sprites are drawn in even, neutral light so they can go
   * in every room; a figure painted for a room carries that room's light.
   * This grades the named figures into the room: a warm multiply for the
   * light's colour, then brightness, contrast and saturation. Data, per room,
   * per figure -- nothing is graded that is not named here.
   */
  figureLight?: FigureLight;
  /** Shadows on the floor and the lamp's side of a figure (errata 407). Omitted: neither, as before. */
  grounding?: Grounding;
  /**
   * THE ROOM'S LIGHT ON ITS FIGURES, BY STATE (errata 239; Tyler, 2026-11-09, on the tent's dark not reaching Thad:
   * "Fix all the things that are rough"). A room whose picture changes with the story (`plateWhen`) changes its
   * figures' light with it: the first entry whose condition holds is the room's grade while it holds, in place of
   * `figureLight`; none holding, `figureLight` is, as before. Each entry is a whole grade and names its own figures,
   * so a figure whose sheet is already painted for the state (a `spriteWhen` sheet) is simply not named.
   * Renderer.roomFigureLight resolves it, and tools/check-figure-light.mjs measures each state.
   */
  figureLightWhen?: { when: Condition; light: FigureLight; note?: string }[];
  /**
   * WHAT HE HOLDS WHILE A CONDITION HOLDS (doc 115 II-1; errata 246). A rule's `holds` shows a clip of his over its own
   * lines and lets go with the last; a thing that stays in his hands until the player does something about it needs a
   * picture that stays too. While the first entry whose `when` holds does, and he stands still with nothing else
   * holding a frame of his, he is drawn in `frames` of `clip`, taken in turn `rate` times a second (a rest and a
   * breath). `rooted`: he does not walk while it holds -- somebody has the other side of what he is holding.
   */
  actorPoses?: { when: Condition; clip: string; frames: number[]; rate?: number; rooted?: boolean; note?: string }[];
  /**
   * THE PLAYER IS NOT DRAWN, AND DOES NOT WALK, WHILE THIS HOLDS (errata 239). He is somewhere the room's picture
   * cannot show him: under a table's cloth, with no art of him there. He stays where he stood when it began, so he is
   * standing there again when it ends. While it holds a click does not walk him or take him through a door; a verb on
   * a subject is answered from where he is (GameState.playerHidden, engine/core/Standing.ts hiddenClick). `actor:
   * 'hidden'` is the whole-room form, for a timeline room; this is the form for a state of an ordinary one.
   */
  actorHiddenWhen?: {
    when: Condition;
    /** Other states that hide him the same way: he is hidden while `when` holds or any of these does. */
    whenAny?: Condition[];
    /**
     * While this holds, what hides him is laid over the whole room: a map unrolled to fill the frame. The people
     * under it are not pointed at or clicked, so only what is drawn on it answers.
     */
    covers?: Condition;
    note?: string;
  };
  /**
   * FURNITURE A PERSON CAN STAND IN FRONT OF OR BEHIND. Tyler, 2026-11-01:
   * a whiskey barrel beside Deke so he is not standing in an empty floor. A
   * thing painted into the plate is always behind Thad; a prop is drawn in
   * the figures' feet-Y order at its own base line, so he passes behind it
   * and in front of it as he should. Set dressing only: it is not a hotspot
   * (no document writes lines for it) and clicks go through it. The floor it
   * stands on is carved out of the walk boxes by an annotation `obstacle`.
   */
  props?: RoomProp[];
  /**
   * Extra whole-plate frames, cycled with `background` as frame zero.
   *
   * TYLER'S ANSWER TO A PROBLEM I SPENT HOURS ON. The Nugget's seven men are
   * fused to furniture, and every attempt to animate them by compositing --
   * subtracting the furniture, patching one man, deriving motion inside a box
   * -- failed on the same rock: two drawings of the same furniture are two
   * different drawings.
   *
   * Replacing the WHOLE PICTURE per frame has no such problem, because nothing
   * is composited. It is safe here for a specific reason and not in general:
   * everything that moves in this room is always BEHIND Thad. The floor's
   * right edge follows the bar front and the card table sits above the floor's
   * back edge, so he never passes in front of either, and baking them into the
   * plate cannot break depth sorting.
   *
   * A room whose animated furniture he can walk in front of must NOT use this.
   */
  backgroundFrames?: string[];
  /** Whole-plate cycles per second. */
  backgroundRate?: number;
  /**
   * THE ROOM IS OVER BLACK WHILE THIS HOLDS (errata 121 B). The close ends over
   * black, and a game loaded after it finds the coach stop black, not a picture
   * with nothing left to do in it.
   */
  blackWhen?: Condition;
  /**
   * THE GAME ENDS HERE (errata 128): once the room's lines have been said,
   * the letter's page holds, fades, and the title returns. The bed is let
   * finish rather than cut.
   */
  endsGame?: boolean;
  onEnter?: {
    note?: string;
    set?: FlagWrites;
    /**
     * Writes made on entering only while `when` holds, each rule on its own.
     * Doc 57 C6: WIN_B4 opens "once Thad has left the office and come back" --
     * the asking writes one flag, and coming back in writes the next.
     */
    setWhen?: { when: Condition; set: FlagWrites }[];
    /**
     * Somewhere to walk to on arriving, once he is standing in the room.
     *
     * ARRIVING ALREADY STANDING THERE IS THE PROBLEM IT SOLVES. Thad walks out
     * of Room 1 between two buildings and then appears in Main Street at the
     * top of the road with the barren hills behind him, which reads as having
     * come down out of the mountains rather than along the road into town.
     * Tyler: he should walk in from stage right.
     *
     * With this he is placed at the street's edge and walks in, so the first
     * thing the player sees is a man arriving rather than a man already here.
     */
    walkTo?: [number, number];
    /**
     * Lines Thad speaks on arriving, once, the first time only.
     *
     * A room can be worth remarking on, and Main Street is the case that
     * proves it: he has come eleven hundred miles, been swindled without
     * knowing it, and this is the town. Arriving in silence spends that.
     *
     * Gated by `sayOnce`, which names a flag that onEnter itself sets, so the
     * lines play before the flag lands and never again after.
     */
    say?: string[];
    sayOnce?: string;
    /**
     * The lines play only while this holds, and playing them writes `sayOnce`
     * (errata 84 G). Doc 54's empty office: "On first entering it" while the
     * funeral runs -- not on the first entry ever.
     */
    sayWhen?: Condition;
    /**
     * Written when the lines play, not on every entry (errata 87 C). Doc 57
     * C3: walking up Boot Hill on the funeral day ENDS the day -- the line is
     * said and `T_FUNERAL_DAY` clears. `set` lands before the lines are read,
     * so clearing the day there would leave `sayWhen` nothing to hold on.
     */
    saySet?: FlagWrites;
    /**
     * ARRIVAL SCENES WITH OTHER VOICES IN THEM, each on its own condition,
     * tested as he walks in (before `saySet` lands). Doc 57 D6: "the next time
     * Thad enters the Registrar's, Pratt is at the counter", and Sump, Pratt
     * and Thad speak in turn; doc 57 D4: on the funeral day the Reverend at the
     * gate with the plate. Read from the document by the compiler. The lines
     * run on their own, after `say`; `after` is what the scene does once every
     * line has been read, not before -- its writes (a figure in it may then
     * walk out), the items it hands over, the puzzle it completes.
     */
    scenes?: {
      when: Condition;
      lines: { speaker: string; line: string; direction?: boolean }[];
      after?: { set?: FlagWrites; gives?: string[]; completes?: string };
      note?: string;
    }[];
    /**
     * A CHARACTER WHO ACCOSTS THE PLAYER. Doc 27: Deke Vessel "opens. Thad
     * does not approach him." Doc 35 ("VESSEL'S AUTO-OPEN") specifies it:
     * when the condition holds on entering, wait, then the character's tree
     * opens where Thad stands -- its opening line is the greeting -- and the
     * flags in `set` are written so it happens once. TALK TO still reaches
     * the same tree; this is how he finds Thad, not the only way in. "This
     * is the pattern for every character who accosts the player."
     */
    accost?: {
      npc: string; when?: Condition; whenAny?: Condition[]; afterSeconds?: number; set?: FlagWrites; note?: string;
      /**
       * THE ACCOST IS THE ACTION THAT COMPLETES A PUZZLE (doc 57 E10, errata 94
       * E): entering the shack after E9 IS the confession. It fires only while
       * the puzzle is incomplete, completes it as a timeline's dialogue step
       * does, and its tree's puzzle-gated entry performs its opening once.
       */
      completes?: string;
      /**
       * THE ACCOST IS A DUEL HE CALLS (doc 57 F4): its challenge and first
       * boast are the greeting, and the duel is running when the list opens.
       */
      duel?: string;
      /**
       * HE COMES TO FACE THE ONE WHO CALLS HIM (Tyler, 2026-11-06, of Duel
       * Three: "The main street scene is a MESS" -- Thad stayed in the assay
       * office doorway, high on the porch, while Fanshawe called him out from
       * the street). Thad walks to the caller's declared stand (`walkTo`)
       * before the greeting; the conversation opens when he arrives.
       */
      approach?: boolean;
      /**
       * HE SITS DOWN TO IT (doc 48 S1 beat 1, "Thad seated; the table laid absurdly well"; errata 197).
       * While `when` holds, he walks to this point instead, turns to `facing`, and takes the mover
       * state `state` (his seated clips) as the conversation opens; it is cleared when it ends.
       */
      seat?: { x: number; y: number; facing: Facing; state: string; when?: Condition; note?: string;
        /**
         * HE KEEPS HIS SEAT WHILE THIS HOLDS (doc 120 I-1; errata 248): the conversation closing does not stand him up.
         * He stays in the chair, in his seated clips, and does not walk, so what is on the table can be tried from
         * it; he rises when this stops holding, or goes by the door.
         */
        keepWhile?: Condition;
        /** Where he is drawn once seated, when the chair is off the floor he walks (at a table's end). */
        sitAt?: { x: number; y: number } };
    };
  };
  /** Destinations doc 20 names but whose appearance rule nobody has stated. */
  pendingLocations?: { room: number | null; name: string; doc: string; missing: string }[];
  /**
   * ERRATA 70 G. A room that hides the verb panel and runs as its own
   * cutscene: Room 32, inside the coffin. `interface: 'none'` draws no panel
   * and ignores the pointer until a timeline step brings the panel back;
   * `actor: 'hidden'` draws nobody, because the player is lying in the dark
   * he is looking at. Both are fenced to timeline rooms by the content check.
   */
  interface?: 'none';
  actor?: 'hidden';
  /**
   * Whole-frame pictures a timeline may switch between -- the seam of light
   * narrowing as the dirt lands, then the lantern. Keyed by name; the first
   * shown is `background`.
   */
  plates?: Record<string, string>;
  /**
   * The bed's playhead is carried silently while the room is up (doc 45
   * R32-MUTE): a hard stop, not a fade, and no other bed starts.
   */
  music?: 'suspend';
  /**
   * WHICH WHOLE-FRAME PLATE THE ROOM SHOWS, BY STATE (Room 31: the hill at
   * night once Thad has lain down in his coffin, doc 57 E8). The first entry
   * whose condition holds names one of `plates`; none holding shows
   * `background`. A timeline's own plate step wins over these.
   */
  plateWhen?: { when: Condition; plate: string }[];
  /** Errata 70 G: timed events against active, unpaused time. See RoomTimeline. */
  timeline?: RoomTimelineStep[];
  /**
   * WHERE A TIMELINE ROOM HANDS ON TO, once it is over. Doc 57 E8: "When
   * HOB_C1 ends, Thad is in Room 31 at night beside the open grave." When the
   * timeline has run out, the conversation it opened has closed and no line
   * is up, the room changes to `goto` -- while `when` holds, if it is given.
   */
  afterTimeline?: {
    goto: string; when?: Condition; note?: string;
    /** Fade to black, hold, and fade up on the next room (doc 48 S7 beat 1; errata 133). */
    fade?: boolean;
  };
  /** Room 33's listening (F2). See ListeningRoom and engine/core/Listening.ts. */
  listening?: ListeningRoom;
  colours: { sky: number; ground: number };
  horizon: number;
  hotspots: Interactable[];
  exits: Exit[];
  /** Floor regions, each carrying a depth zone. Absent in rooms with no floor. */
  walkable?: WalkableRegion[];
  /**
   * Errata 28a item 1. Where a room declares these they REPLACE `walkable`:
   * the boxes carry their own scale behaviour, so the zone table does not
   * apply. Main Street is converted; the rest convert when they are
   * re-blocked at ruling 22 step 2, and until then both models are live.
   */
  walkBoxes?: WalkBox[];
  /**
   * ROOM-LEVEL NAVIGATION RULINGS: things about this room's floor that its
   * boxes alone cannot say. Data, not code -- the engine reads it, the room
   * declares it, and a room that declares none behaves exactly as before.
   */
  navigation?: RoomNavigation;
  /** Composed background, relative to the manifest. */
  background?: string;
  /** Errata 157: a screen of sky above the plate, for a `pan` step's first shot. Same width as the plate. */
  sky?: string;
  /**
   * Errata 157, 165: stars in `sky` that twinkle while it is on screen, as [x, y, rx, ry, r, g, b] -- centre and
   * half-extent in sky pixels, and the night's colour around the star (what a dimmed star fades to). Written by
   * tools/pixelart/room01_sky_stars.py. Decorative only.
   */
  skyStars?: number[][];
  /**
   * Ruling 21a's near plane: an RGBA overlay drawn after the actor. Kept for
   * rooms not yet converted to z-planes; a room declaring `occlusionPlanes`
   * does not use it.
   */
  foreground?: string;
  /**
   * Doc 22 section 5. One 1-bit mask per clip level, and an actor is masked
   * by ITS OWN plane rather than by a union of every plane -- so each plane
   * carries everything nearer than the actors assigned to it, and plane 2
   * contains plane 1.
   *
   * The masks are not drawn. That geometry is already in the background; a
   * plane only says which of those pixels are in front of an actor at that
   * level. `clipPlane: 0` on a walk box means masked by nothing.
   */
  /**
   * THINGS STANDING ON THE FLOOR THAT A FIGURE CAN BE BEHIND, each a rect of the plate and the row it stands on
   * (errata 302: Main Street's porch posts; Tyler, 2026-11-13: "make sure Thad isn't walking in front of posts on the
   * porch when he should be walking behind them"). A figure whose feet are above `baseY` is behind the thing, and the
   * rect is cut out of him; at or below it he is in front of it. A plane is one decision per walk box; a post on a
   * porch is in front of a man at the back of the deck and behind a man at its edge, which a box cannot say.
   */
  occluders?: { id: string; rect: [number, number, number, number]; baseY: number; note?: string }[];
  occlusionPlanes?: {
    level: number;
    note?: string;
    mask: string;
    /**
     * THE MASK DOES NOT DESCRIBE THIS PLATE, AND THE RENDERER SKIPS THE PLANE.
     *
     * Same shape as a cycling element's `dormant`, and for the same reason: a
     * declaration that is right in intention and wrong in its art is better
     * marked than deleted, and much better marked than left to run. Main
     * Street's plane 2 is authored against an earlier, narrower street -- its
     * mask draws a hitching rail the current plate does not contain -- so
     * activating it would erase an actor in mid-street from the knees down.
     *
     * Skipping it draws straight through, which is exactly what the room did
     * while every walk box named a plane that did not exist, so nothing
     * regresses while the mask is regenerated. Doc 36 Q14.
     */
    maskPending?: boolean;
    maskPendingNote?: string;
  }[];
  /**
   * EVERYONE THE ROOM CONTAINS, INCLUDING THE ONES WHO ARE PAINT.
   *
   * A room may ship people inside its background art rather than as runtime
   * actors -- a group whose poses depend on furniture is one composition, and
   * cutting it into sprites to place them back where they already were buys
   * nothing. Such a person is in no ambient file, so the room's population
   * cannot be counted from `ambient` and a check that counts it there is
   * counting something else while looking correct.
   *
   * This is the declaration instead: every person, their group, what kind of
   * thing they are, their box in the plate and their contact point. The engine
   * never reads it. It exists so a count, a staging rule or a visual proof can
   * be checked against the room rather than against a path spelled out
   * somewhere else.
   *
   * THERE ARE THREE KINDS AND THE THIRD IS NOT A HALFWAY HOUSE. Tyler's Option
   * A ruling on the Nugget: the seven furniture-dependent patrons stay painted,
   * and two of them are named characters who speak. `Interactable` carries no
   * `tree` field, so a dialogue tree opens only from `AmbientFile.tree` -- a
   * painted man who talks still needs an ambient, one whose sprite is a frame
   * of pure transparency at his painted dimensions. He is not "half an actor":
   * every pixel of him is still the plate's.
   *
   *   baked  painted, and carrying no runtime object at all
   *   voice  painted TOO, plus an invisible interaction identity, whose ambient
   *          id is named in `identity`
   *   actor  drawn at runtime
   *
   * THE INVARIANT IS THE VISIBLE COUNT, `people.length`, and it is no longer
   * the ambient count -- the Nugget asks for four ambients and two of them draw
   * nothing. A check that equates the two would now fail for being right.
   */
  population?: {
    note?: string;
    plate?: string;
    people: {
      id: string;
      group: string;
      kind: 'baked' | 'voice' | 'actor';
      /** The ambient that carries this painted character. `voice` only. */
      identity?: string;
      box: number[];
      seat: number[];
      what?: string;
    }[];
    expect: Record<string, number>;
    emptyFifthPlace?: number[];
    emptyFifthPlaceNote?: string;
    pianoNote?: string;
  };
  /**
   * Authored points a room proof stands the actor on, with the plane each is
   * meant to be masked by. Ruling: gate 8C's argument one level down -- the
   * depths a test uses are the author's, not the testing agent's.
   */
  occlusionProofs?: { at: [number, number]; expect: number; box?: string; note?: string }[];
  /**
   * The band names the compiler asked the annotation for a clip plane for.
   *
   * PUBLISHED SO NOTHING HAS TO GUESS THEM. A carved piece is `mud_far_0` and
   * a band can itself be `floor_5`, so no suffix rule tells the two apart --
   * the annotator would need a second copy of the carving logic to show one
   * row per band, and it would disagree with the first the day either moved.
   */
  occlusionBands?: string[];
  /** A replacement-plate candidate compiled beside its shipping room: the id of that room (doc 36 Q116). */
  candidateOf?: string;
  /**
   * Ruling 20: a drawn crowd of four or more needs at least three animated
   * members. The rest stay painted into the background and the eye gives them
   * the credit.
   */
  idles?: { note?: string; sheet: string; figures: IdleFigure[] };
  /** Background elements that cycle. At most two, per doc 18. */
  cycling?: CyclingElement[];
  /**
   * Arrival points, one per incoming exit, and doc 20 rule 1's stated routes
   * in. An entrance carrying `at` places the actor; one carrying only `from`
   * still declares the route, which is what check-room-entries reads.
   */
  entrances?: Entrance[];
  /** Ruling 23's named positions for scripted beats. */
  staging?: StagingMark[];
  /** Ambient NPC ids placed in this room. */
  ambient?: string[];
  /**
   * WHAT A PERSON IN THIS ROOM ANSWERS TO A VERB, by ambient id then verb.
   * Doc 54 writes per-room overrides for people -- "DEKE VESSEL · PICK UP, in
   * a duel", "THE JUDGES · USE" -- and the lines belong to the room, not to the
   * character's file. Generated by tools/compile-room.mjs from the room's
   * writing; read before the person's own examine layer and the people pool.
   */
  peopleResponses?: Record<string, Record<string, ResponseRule[]>>;
  /** An engine test fixture rather than shipped content. */
  fixture?: boolean;
  /** A destination that exists so an exit works, with its content pending. */
  stub?: boolean;
}

export type OptionTag = 'PROGRESS' | 'TOPIC' | 'COMIC' | 'ASSAY' | 'EXIT';

export interface DialogueOption {
  id: string;
  text: string;
  tag: OptionTag;
  /** One of doc 04's universal exits: its wording is the pool's next line, not `text` (errata 167). */
  universal?: boolean;
  when?: Condition;
  /**
   * At least one of these must hold as well (doc 04 SOW_A1 option 7: "req C3
   * complete and C4 or D4 not" -- the "or" a single condition cannot say).
   */
  whenAny?: Condition[];
  /**
   * WHAT THAD SAYS FOR THIS CHOICE, when it is not the option's wording. Doc
   * 30 section 6.2: "enqueue a Thad utterance using option.echo when present,
   * otherwise option.text." The letters home (doc 04 Part Three) list each
   * version by its name and speak the letter itself.
   */
  echo?: string;
  say?: string;
  /**
   * A response with more than one speaker in it, in order.
   *
   * Doc 17 v3.1's second option is "Hotel's five." — "I have four." — "You've
   * all got four.", three lines across two people. The v2 file carried that
   * as one `say` with dashes standing in for the speaker changes, which reads
   * on screen as one man saying all of it and loses the joke's timing. An
   * option has either `say` or `exchange`, never both.
   */
  exchange?: { speaker: string; line: string; direction?: boolean; sound?: LineSound }[];
  /**
   * Shown instead of `say` once the option has already been taken. The
   * pre-W1 shape: one string, the second selection's line, kept for the
   * trees whose documents write one repeat. `repeats` is the authored form.
   */
  repeat?: string;
  /**
   * WHAT THE OPTION ANSWERS ON ITS LATER SELECTIONS, BY SELECTION NUMBER.
   * Doc 30 section 7 and errata 45: selection counts, and repeat exchanges
   * that clamp at the last authored variant. Each entry is the line (or
   * exchange) for the given selection and every later one until the next
   * entry; a selection before the first entry answers with the first
   * exchange again. Sorted by `selection`, all of them at 2 or above.
   */
  repeats?: DialogueRepeat[];
  /**
   * ERRATA 57: THE OPTION'S OWN AFTERMATH, AUTHORED. `retain` stays and
   * greys; `remove` is gone after its first selection; `counted-repeat`
   * stays at full weight and counts; `rephrase` changes its wording once
   * `rephrase.after` is reached; `replace` gives way to `replaceWith`.
   * Absent on the trees whose documents predate the ruling, which behave as
   * `retain` (errata 57's interim); the check is strict on trees that
   * declare `aftermathAuthored`.
   */
  afterUse?: AfterUse;
  /** The wording and answer this option takes once a canonical milestone is reached. */
  rephrase?: { after: string; text: string; say: string; echo?: string };
  /** The option shown in this one's place after its first selection (`afterUse: replace`). */
  replaceWith?: DialogueOption;
  /**
   * OFFERED ONLY ONCE THESE HAVE BEEN ASKED (Tyler, 2026-11-01: "one thing
   * about Monkey Island was that certain dialogue options didn't appear until
   * other ones were clicked first"). Option ids in the same node. A follow-up
   * question -- "Getting out of what?" -- arrives after the answer that raises
   * it, so the list never asks about something nobody has mentioned. The list
   * only ever grows: an option once offered is never taken back by this.
   */
  after?: string[];
  /**
   * OFFERED ONCE ANY ONE OF THESE HAS BEEN ASKED: `after` where either of two questions raises it. Doc 111: SUM_E1's
   * section nineteen follows the petition (option 1) or the séance's front page (row 1‴), whichever the player brought.
   */
  afterAny?: string[];
  /**
   * WITHDRAWN ONCE ANY OF THESE HAS BEEN ASKED (errata 403): two ways of saying the same thing that hand over the same
   * thing. Having named his claim he cannot go on to say he'd rather not. Written by the extractor, from `gives`.
   */
  notAfter?: string[];
  /**
   * The option's response is a SCENE, not a line, and the scene is not built.
   *
   * Doc 27 writes Vessel's sixth option as "(The swindle. Four dollars and
   * the watch for the deed.)" -- a stage direction with no speech in it,
   * because nobody says anything: four dollars and a watch go one way and a
   * deed comes back. The direction is carried here verbatim rather than
   * dropped, and check-content-schema lists every one of these on every run.
   *
   * SHOWN AS WRITTEN (Tyler, 2026-10-31, option A): the runner presents the
   * direction itself, over the character, in the dim ink, in parentheses. It
   * had shown nothing, which played as a broken reply. Nothing is ever
   * invented to fill it; a performed version (a chore, a staged scene) can
   * replace the text later where art exists.
   */
  beat?: string;
  /**
   * THE DUEL THIS OPTION STARTS (content/assay/assay.json), played after the
   * option's own reply. Doc 04's VES_B1 options 3 and 5: "-> Duel One",
   * "-> Duel Two". The runner presents the duel's counters as the list
   * until it ends, then the conversation carries on where it was.
   */
  duel?: string;
  set?: FlagWrites;
  add?: FlagAdds;
  /**
   * OFFERED ONLY WHILE HE CARRIES THESE. Doc 04's SUM_A1 option 1'' is "req
   * THE SURVEY": a question about a paper is asked holding the paper. Read
   * through the runner's MilestoneStore, which answers from the game state; a
   * tree still never writes inventory (doc 34).
   */
  holds?: string[];
  /**
   * ITEMS THE OPTION HANDS OVER, on its first selection. Doc 04's FRA_E1
   * option 1: "Gives THE OBITUARY." A tree never writes inventory (doc 34); the
   * game state takes these when the exchange settles, as it takes a won duel's
   * yields (errata 76 A).
   */
  gives?: string[];
  /**
   * `gives` ON EVERY SELECTION, not only the first (errata 331): the barman pays for each tuning, across the bar,
   * when told (doc 27 THE BARMAN row 3, doc 57 A8). The option is offered only while he owes, so it cannot be farmed.
   */
  givesEachTime?: boolean;
  /**
   * ITEMS THE OPTION TAKES, on its first selection: what is paid for what it `gives` (doc 109, G1: the rod hired
   * "with two dollars" -- THE FILING FEE the piano pays, A8, which can be earned again).
   */
  takes?: string[];
  /**
   * OFFERED ONLY WHILE HE DOES NOT CARRY THESE: the other side of a `holds` row. Doc 109, G1: "*(without:)* Two
   * dollars, darling. The rod does not extend credit."
   */
  lacks?: string[];
  /** Puzzle progress the option writes (doc 53): WIN_B2's first row makes C6 pending. */
  puzzle?: Record<string, PuzzleStatus>;
  goto?: string;
  /**
   * The conversation closes when this option's exchange is over, as an EXIT's
   * does, without the option being an EXIT. Doc 27 `ends`: Vessel's option 6,
   * after which he leaves the Nugget (doc 57, A3).
   */
  ends?: boolean;
  /**
   * Marks an option that changes state without presenting as progress.
   * Invariant 7: the player must not be able to tell. Purely documentary --
   * the runner treats it identically to any other option.
   */
  silentState?: boolean;
}

export type AfterUse = 'retain' | 'remove' | 'counted-repeat' | 'rephrase' | 'replace';

/**
 * A SOUND A PERFORMED LINE MAKES (doc 48 S6 beat 3: "The county seal comes down.
 * One stamp. It is the loudest sound in the game and the score rests under it").
 * Played when the line is shown; with `rest`, the score stops for that many
 * seconds and picks up where it stopped.
 */
export interface LineSound {
  src: string;
  gain?: number;
  rest?: number;
}

/** One later selection's answer: from `selection` on, until the next entry. */
export interface DialogueRepeat {
  selection: number;
  say?: string;
  exchange?: { speaker: string; line: string; direction?: boolean; sound?: LineSound }[];
}

/**
 * A RUNNING TOTAL SHOWN WHILE A NODE IS OPEN (doc 04 SOW_C1's counter; errata 75, 189):
 * a number counter, and a price read from it at `perUnit` each. Once `stopsOn` is set the
 * negotiation is settled and the price stops at `minimum`. The figures come from the
 * documents (the extractor reads them); the labels and placement are content/ui/ui.json's.
 */
export interface NodeCounter {
  counter: string;
  perUnit: number;
  minimum: number;
  stopsOn: string;
  note?: string;
}

export interface DialogueNode {
  /**
   * THE GOODBYE AFTER AN EMOTIONAL SCENE (errata 225). While `when` holds, the node's universal exit is said as
   * `text` -- one quiet line written for the moment -- instead of the next comic goodbye in the pool.
   */
  quietExit?: { when?: Condition; text: string };
  /** Doc 04 SOW_C1: a running total on screen while the node is open. */
  counter?: NodeCounter;
  /**
   * What the other party says before the options are offered.
   *
   * Optional, and its absence must be declared. Doc 17 v3.1's driver has no
   * opening line of his own -- beat 3 is automatic and the tree opens on what
   * the player asks next -- and a node with neither a prompt nor a
   * declaration used to reach the font as `undefined` and take the frame down
   * with it. `noPrompt` makes silence a thing somebody chose.
   */
  prompt?: string;
  noPrompt?: boolean;
  /**
   * The exchange that PLAYS when the tree opens on this node, before the
   * options are offered -- doc 04 writes each act root as a short spoken
   * greeting, `> **WINNIE:** ... > **THAD:** ... > **WINNIE:** ...`, and the
   * extractor has always carried it. Until Tyler's Room 5 playthrough
   * (2026-09-04) nothing played it: the last line stood as the `prompt`
   * caption over the list and the exchange never reached the screen. Now it
   * is spoken line by line on arrival, by the speaker each line names, and
   * the list opens when it is over. `prompt` remains the caption.
   */
  opening?: { speaker: string; line: string; direction?: boolean }[];
  /**
   * The flag that records this node's opening has been played, when it is
   * played on the first conversation only (doc 57 B4). Set by the runner when
   * the node opens.
   */
  openingOnce?: string;
  /**
   * WHAT THE OPENING BECOMES once `openingOnce` is set (errata 225): Frame's "You're new!" was said on every visit
   * through three acts. Absent, a heard opening is simply not said again.
   */
  returnOpening?: { speaker: string; line: string }[];
  /**
   * WHAT THE OPENING BECOMES IN A STATE (errata 385): the first whose condition holds, in place of the node's own; one
   * with `once` until that flag, which the runner sets, says it has been heard. The Colonel in Act III, with the
   * contract between them; the barman, once, after the duel.
   */
  openingWhen?: { when: Condition; once?: string; opening: { speaker: string; line: string }[] }[];
  /**
   * WHAT THE OPENING DOES, once, with `openingOnce`. Doc 04 WIN_B4: "The
   * opening completes C6 and issues Document B." Performed when the tree
   * first opens on this node; `openingOnce` records it, so it never repeats.
   */
  onOpen?: { set?: FlagWrites; puzzle?: Record<string, PuzzleStatus>; gives?: string[] };
  options: DialogueOption[];
}

export interface DialogueFile {
  schema: number;
  id: string;
  note?: string;
  /**
   * The character's own examine layer, in the hotspot response shape, keyed
   * by verb. Doc 27: "Each character is a hotspot in their room like anything
   * else." A verb other than TALK TO pointed at him reads these first -- with
   * the same repeat counting as any object -- and falls back to doc 07's
   * people pool only for a verb he has no lines for.
   */
  examine?: Record<string, ResponseRule[]>;
  /**
   * Who answers, by speaker id.
   *
   * An option's `exchange` names a speaker per line and an option's own `say`
   * or `repeat` does not -- so those reported null, and null meant BOTH
   * "nobody said this" and "the speaker is the tree's owner". Two different
   * facts down one wire: every line in the driver's tree drew as though Thad
   * had said it, because the fallback ink is the colour Thad speaks in.
   */
  speaker?: string;
  /**
   * The document this tree comes from carries errata 57's aftermath on every
   * option, so `afterUse` is required here and its absence is a build
   * failure. Set by the extractor; false or absent on the trees whose
   * documents predate the ruling.
   */
  aftermathAuthored?: boolean;
  start: string;
  /**
   * WHERE THE TREE OPENS, BY STATE. Doc 04 writes every principal's tree
   * with a root per act -- "ACT II -- Root: WIN_B1 (after T_BORDERS_MOTT)" --
   * and a single `start` cannot say that. The first entry whose `when`
   * holds is the node the conversation opens on; none holding falls back
   * to `start`. Authored in order of precedence, latest act first, because
   * a later root's condition usually implies an earlier one's.
   */
  /**
   * WHERE THE TREE OPENS, BY STATE: the first entry whose gate holds. A gate
   * is flags (`when`) and, since C5, may be a canonical puzzle that must be
   * complete (`puzzle`). An opening reached through a puzzle-gated entry
   * belongs to the action that completed the puzzle: it performs once, at
   * the action, and an ordinary TALK TO afterwards opens the node's list
   * without replaying it (errata 66 C, doc 36 Q113).
   */
  entries?: { when?: Condition; puzzle?: string; node: string }[];
  /**
   * WHAT EVERY CONVERSATION ENDS WITH. Doc 04, Nickel Pratt: "Every single
   * conversation, regardless of topic, ends with Pratt making an offer. It
   * never stops." The owner says offer `lines[n]` (one or more lines) as any
   * ending option closes the conversation, where n is the numeric flag
   * `counter`, which then rises by one; past the last offer, the last again.
   */
  closing?: { lines: string[][]; counter: string;
    /** Offer `line` is not said while Thad carries `item`: that once he closes with nothing (errata 414). */
    notWhile?: { line: number; item: string } };
  nodes: Record<string, DialogueNode>;
}

/** A canonical puzzle's progress. Doc 53: puzzle state is not a topic flag. */
export type PuzzleStatus = 'pending' | 'complete';

export interface VerbDefinition {
  id: string;
  label: string;
  col: number;
  row: number;
  /**
   * The key that selects this verb, as a click on its button does (errata 252). One letter. The panel's nine are laid
   * out on the keyboard as they are on the panel, which is how the first Monkey Island did it.
   */
  key?: string;
}

export interface VerbsFile {
  schema: number;
  walkVerb: { id: string; label: string };
  /**
   * Verbs that walk the player through an exit instead of examining it, and
   * deliberately produce no line. Doc 14 engine note: OPEN and USE on a
   * doorway are ways of going through it, not questions about it.
   */
  transitVerbs?: string[];
  /** Verbs that ask about a held item rather than picking it up to use with. */
  examineVerbs?: string[];
  /**
   * How close he must get before a verb answers, IN HIS OWN BODY HEIGHTS.
   *
   * Body heights rather than pixels because a pixel is a third of an inch at
   * the front of the walkable band and nearly an inch at the back of it. A
   * fixed radius would mean arm's reach near the camera and across the yard up
   * the road. Stride already scales this way.
   */
  approach?: {
    /** LOOK AT, LISTEN TO and the conversation verbs. About eleven feet. */
    examineHeights: number;
    /** Everything hands-on. About three feet -- arm's reach. */
    handsOnHeights: number;
    /** Verbs that want a talking distance rather than a touching one. */
    conversationVerbs?: string[];
  };
  approachNote?: string;
  /** Verbs that pick an item up to use on something else. Doc 24's USE. */
  /** Errata 283: what a click with no verb chosen does to a thing or a person -- WALK_TO, as the first Monkey Island. */
  bareClick?: string;
  bareClickNote?: string;
  carryVerbs?: string[];
  carryVerbsNote?: string;
  /** What a click on an ambient character performs. */
  npcVerb?: string;
  defaultVerb: string;
  grid: { cols: number; rows: number };
  verbs: VerbDefinition[];
}

export interface UiFile {
  schema: number;
  sentence: {
    template: string;
    verbOnly: string;
    walkTemplate: string;
    /** With an item held: verb, item, target. */
    itemTemplate: string;
    /** Errata 282: a verb's own connective where it is not 'on' (GIVE X TO Y). */
    itemTemplates?: Record<string, string>;
    /** With an item held and nothing under the pointer. */
    itemOnly: string;
  };
  dialogue: {
    optionPrefix: string;
    optionPrefixSelected: string;
    exhaustedPrefix: string;
  };
  notices: Record<string, string>;
  keys: Record<string, string>;
  hud: { hintTemplate: string };
  /** How a node's running total is drawn (NodeCounter): its two labels, the currency mark, and where. */
  nodeCounter?: { note?: string; countLabel: string; priceLabel: string; currency: string; at: [number, number] };
  /** Doc 20's map screen. Interface grammar, of a class with the templates. */
  map?: { note?: string; button: string; back: string; travelTemplate: string };
  /**
   * ERRATA 39's fullscreen toggle. Two words rather than one because the
   * button says which way it goes -- FULL while windowed, WINDOW while full --
   * and a control that only names itself leaves the player guessing which
   * state they are in.
   */
  fullscreen?: { note?: string; button: string; back: string };
  /**
   * ERRATA 223: the words over a black that is waiting on its room, and how
   * long it waits before they come up (Tyler, 2026-11-09: "is it possible to
   * have it say "Loading..." On the screen if it's waiting for it to load a
   * room?"). Optional: a bundle without it holds the black and says nothing.
   */
  loading?: { note?: string; label: string; afterSeconds?: number };
  /**
   * How long a line stays up. Not written content and not in any document:
   * doc 17 states seconds for BEATS, and a line's duration is a property of
   * the line rather than of the beat that contains it.
   */
  timing?: {
    note?: string;
    actCardExtraSeconds: number;
    actCardNote?: string;
    /**
     * Doc 30 section 4.1's binding formula, and THE ONLY READING HOLD:
     * `clamp(1.8s, 8.0s, 0.45s + visibleGlyphs x 0.055s)`.
     *
     * `lineSecondsPerGlyph` and `lineSecondsMinimum` are gone. They were the
     * scripted line's own `max(1.6, glyphs x 0.045)`, and errata 61 recorded
     * the split as deliberate while naming its price -- "a retune of the
     * opening, watched, not a refactor". Merged, the opening's speech runs a
     * fifth longer. Doc 30 section 4.1 wants one timing service owning
     * scripted, dialogue and bark alike, and these four are it.
     *
     * Optional so a bundle without them performs at the defaults rather than
     * failing to load -- but they are declared in `content/ui/ui.json`, and
     * the note there says why they are content: the unbuilt "Text speed"
     * option scales exactly these.
     */
    holdBaseSeconds?: number;
    holdPerGlyphSeconds?: number;
    holdMinimumSeconds?: number;
    holdMaximumSeconds?: number;
    holdNote?: string;
    /**
     * TEXT SPEED (errata 154 A; doc 30 table 2, doc 33 table 6), keyed by the
     * value ids of menu.json's `textSpeed` row. `multiplier` scales the reading
     * hold before it is clamped again (doc 30 section 4.1); `waitsForClick`
     * is Manual: every line waits for its click.
     */
    textSpeeds?: Record<string, { multiplier: number; waitsForClick?: boolean }>;
    textSpeedsNote?: string;
    /** A bark's hold at Normal text speed, in seconds (was GameScene's BARK_MS). */
    barkSeconds?: number;
    barkNote?: string;
    /**
     * A CONVERSATION LINE STAYS UNTIL IT IS CLICKED (Tyler, 2026-11-01: "some
     * of it disappears before I have a chance to read it… it shouldn't
     * disappear until I click the screen"). Applies to a conversation's lines
     * and its greeting; examine lines and barks keep their reading holds.
     */
    conversationWaitsForClick?: boolean;
    /** The close (errata 128): the letter's page held, its fade, and the black before the title. */
    endingHoldSeconds?: number;
    /** A room handing on by a fade (errata 133): out, held black, and up. */
    roomFadeOutSeconds?: number;
    roomFadeHoldSeconds?: number;
    roomFadeInSeconds?: number;
    endingFadeSeconds?: number;
    endingBlackSeconds?: number;
    conversationNote?: string;
    /** Errata 157: NEW GAME's title fades to black over this, and the opening fades up over the next. */
    newGameFadeOutSeconds?: number;
    newGameFadeInSeconds?: number;
    /** Errata 157: the longest a room is held in black waiting to arrive whole, so a stalled load never strands the player. */
    roomReadyLimitSeconds?: number;
    /** A second click on the same place while he walks there: his walk at this many times its speed (errata 260). */
    hurry?: number;
    hurryNote?: string;
  };
}

export interface FontFile {
  id: string;
  width: number;
  height: number;
  advance: number;
  spaceAdvance: number;
  on: string;
  glyphs: Record<string, string[]>;
  /** Per-glyph advance overrides, for dashes and the ellipsis. */
  advances?: Record<string, number>;
}

export interface PaletteFile {
  schema: number;
  id: string;
  /** The locked palette may not be edited. The engine refuses an unlocked one. */
  locked: boolean;
  channelBits: number;
  families: Record<string, { start: number; count: number }>;
  /** Named interface colours, so no .ts file hard-codes a palette index. */
  roles: Record<string, number>;
  colours: string[];
}

export interface ManifestFile {
  menu: string;
  /** The act cards shown after the opening, by the ACT they announce. Optional. */
  actCards?: string;
  /** Errata 158: Monkey Island's cut-aways, extracted from doc 96. */
  cutaways?: string;
  /** Errata 218: content/save-migrations.json, the rules that bring an older save forward. */
  saveMigrations?: string;
  schema: number;
  font: string;
  scaling: string;
  reputation: string;
  verbFallbacks: string;
  ambient: string[];
  palette: string;
  ui: string;
  verbs: string;
  flags: string;
  startRoom: string;
  rooms: string[];
  dialogue: string[];
  puzzles: string[];
  /** Doc 17's opening and anything else authored as beats rather than a tree. */
  sequences: string[];
  /**
   * Playtest FIXTURES: named, validated game states a URL can start from
   * (`?fixture=<id>`), for reviewing a room's later-act material without
   * playing the game up to it. Data, never content: flags, counters, the
   * inventory, object states, a room. Doc 36 Q111.
   */
  fixtures?: string[];
  /** Which sequence plays on a new game, by id. */
  openingSequence?: string;
  /** The player character's sheet and clip table. */
  actor: string;
  /** Every actor record, named explicitly. Never discovered from a directory. */
  actors?: string[];
  actorsNote?: string;
  /** Head overlays -- a head composited over a body that never swaps. */
  overlays?: string[];
  /** Traced walk paths, named so a `path` step can ask for one. */
  paths?: string[];
  /**
   * Light a mover carries and leaves with, drawn on the ground beneath it.
   *
   * Named here rather than discovered, like every other record. Optional: a
   * game with no glow declared draws no glow, which is what it did before this
   * existed.
   */
  carriedLight?: string;
  /** Doc 45's everyday sounds: cues, footsteps, room ambience (errata 105). */
  sounds?: string;
  /** Doc 95's acted directions (errata 141), extracted to content/acted-directions.json. */
  actedDirections?: string;
  /** Doc 04's universal exit lines, rotated (errata 167), extracted to content/dialogue/exit-pool.json. */
  exitPool?: string;
  actedDirectionsNote?: string;
  /** A colour per speaker for spoken lines. Absent draws in the default ink. */
  speechColours?: string;
  /** The title screen's content (content/ui/title.json). */
  title?: string;
  /** Doc 03's Liar's Assay, as content/assay/assay.json. Optional so a manifest without duels still loads. */
  assay?: string;
  speechColoursNote?: string;
  items: string[];
  /** Verb panel and inventory geometry. Errata ruling 26. */
  panel: string;
  /** Doc 24's item combination table. */
  combinations: string;
  /** Errata 29's inventory icon sheet. */
  itemIcons: string;
  /**
   * Doc 45's music beds. `title` is O-01-M; `rooms` maps a room id to its
   * own bed. Absent or unnamed is silence, not an error -- no music has been
   * written yet, and the game has to run without it.
   */
  music?: {
    title?: { src: string; gain?: number };
    /**
     * A room's bed, with its layers and its states (errata 103). `null` is
     * deliberate SILENCE -- the undertaker's (doc 28: "No stems ... nothing
     * says why") -- which is not the same as a room with no entry: those
     * play the title bed until doc 28 or Tyler gives them their own.
     */
    rooms?: Record<string, RoomMusic | null>;
    /**
     * THE FLAG THAT SAYS THE SCORE IS IN TUNE (invariant 5, doc 45 R33-TUNE):
     * every bed is rendered at -35 cents, and once this is set they play at 0
     * "for the rest of the game". Room 33's ninety seconds write it.
     */
    tunedFlag?: string;
    /**
     * The bed while a Liar's Assay duel is on (doc 45 R04-DUEL, U-FINAL-DUEL;
     * errata 109): by duel id, else `default`. Back to the room's when it ends.
     */
    duels?: Record<string, { src: string; gain?: number; why?: string }>;
  };
  musicNote?: string;
}

/** One file in a cue, `at` seconds after the cue fires. */
export interface SoundRef { src: string; gain?: number; at?: number }

/**
 * DOC 45'S EVERYDAY SOUNDS (errata 105). Which sound plays when is content:
 * the engine knows a cue id, a verb on a target, a doorway between two rooms,
 * a foot coming down, a room's background -- and nothing about Consolation.
 */
export interface SoundsFile {
  about?: string;
  /**
   * Doc 45 cue id to what it does: one-shots to `play`, and a `bed` -- a
   * held sound such as the standing team -- started (or, when null, stopped)
   * on the cue bed, which also ends when the room does (errata 106).
   */
  cues: Record<string, { why?: string; play?: SoundRef[]; bed?: SoundRef | null;
    /** The music dips under this sound: to `to` of its level, for `seconds` (errata 107: the bell). */
    duck?: { to: number; seconds: number; attack?: number; release?: number };
    /** For a cue fired by a line rather than a verb: the room whose music it is measured against. */
    room?: string }>;
  /** A line put on screen fires a cue: a direction such as "stamping" (U-STAMP). Matched exactly. */
  lines?: { line: string; cue: string }[];
  /** A room's own scripted sounds (a timeline's, a puzzle's) all scaled by one number (errata 106). */
  roomGain?: Record<string, number>;
  /** Engine events to the cue they fire: `duelMark`, a point written down in an Assay duel (U-ASSAY-PENCIL). */
  events?: { duelMark?: string };
  /** A verb on a target fires a cue: optionally only on some written lines, or in some states. */
  /**
   * `when` and `item` are read BEFORE the verb runs (errata 109): a sound for
   * the moment a thing first happens -- the fork on Grievance, a piano tuned --
   * must not fire again on the repeat that the same write makes true.
   * `variants` is read after, from the line that was spoken.
   */
  verbs: { room: string; target: string; verb: string; item?: string; variants?: number[];
    when?: Record<string, boolean | number>; cue: string }[];
  /** Walking between two rooms, either way, fires a cue (a door). */
  transits: { between: [string, string]; cue: string }[];
  footsteps: {
    gain: number;
    /** Surface to its takes; consecutive steps never repeat a take. */
    surfaces: Record<string, string[]>;
    /** Walk-box surfaces that are also footstep surfaces (a boardwalk); any other box walks on the room's floor. */
    walkBoxSurfaces: string[];
    /** Room id to the floor its footsteps sound on. A room not listed is silent underfoot. */
    rooms: Record<string, string>;
  };
  /**
   * Room id to the background it carries (doc 45's `-A` beds). Never detuned:
   * it is not the score. A layer with `whenPresent` plays only while that
   * character is in the room (R02-A: the dog's breathing, while the dog is there).
   * `duringDuel: 'silent'` stops the whole bed while an Assay duel is sounding
   * (doc 45, Every room's bed, row 4: the back room hears nothing in a duel but
   * the duel's own cues). See engine/core/Ambience.ts.
   */
  ambience: Record<string, AmbienceBed>;
  /**
   * ERRATA 215: doc 45's bed plan as room ids, held to the doc by
   * tools/check-room-beds.mjs. The engine never reads it.
   */
  bedPlan?: { rows: Record<string, string[]>; silent: Record<string, string>;
    hole: { room: string; targets: string[]; below: string } };
}

/** A room's background (doc 45's `-A` beds; errata 105, 215). */
export interface AmbienceBed extends SoundRef {
  why?: string;
  layers?: (SoundRef & { whenPresent?: string })[];
  duringDuel?: 'silent';
}

/** A loop under a room's bed (RoomMusic.layers). */
export interface MusicLayer { src: string; gain?: number; whenPresent?: string }

/** A room's music: a bed with layers, and states that swap it (errata 103). */
export interface RoomMusic {
  src: string;
  gain?: number;
  /**
   * Loops played with the bed. One with `whenPresent` plays only while that
   * person is in the room: the Nugget's fiddle is the fiddler's, and with no
   * fiddler drawn there is no fiddle (doc 07 #11; errata 116).
   */
  layers?: MusicLayer[];
  /** First match wins: the Nugget's piano once T_NUGGET_PIANO_TUNED is set. */
  variants?: { when: Record<string, boolean>; src: string; gain?: number; layers?: MusicLayer[]; tempo?: number }[];
  /** Why this room has this music -- doc 28's line, or the ruling. Not read by the engine. */
  why?: string;
  /**
   * The bed's tempo, beats a minute: the bar grid a figure that `keepsTime`
   * reads (errata 118). A variant without its own plays at the entry's.
   */
  tempo?: number;
}

/** Everything the engine needs, resolved from the manifest. */
/**
 * content/actors/<id>-head.json -- A HEAD COMPOSITED OVER A BODY THAT DOES NOT
 * MOVE. Doc 43 part two's draw order step 4, and Q55.
 *
 * IT IS NOT A MOVER AND MUST NOT BECOME ONE. The stage driver is drawn inside
 * the coach's own frames: only 55% of him separates, and below 27% of the
 * assembly he is fused into the seat, footboard and reins. Splitting him out
 * as a character would put a seam down the harness, which is errata 31d's
 * ruling about the team and holds for him for the same reason.
 *
 * IT IS NOT A CLIP EITHER, and `tools/check-actor-clips.mjs` exists to keep
 * the two apart: an overlay carries a `figure` because the rig records the
 * body it belongs to, and a record that declared it as a body clip would scale
 * it to that figure and draw a sprite four to eight pixels tall. Absurd,
 * silent, and produced by code that did nothing obviously wrong.
 */
export interface OverlayState {
  image: string;
  /**
   * The speaker that selects this state, if one does.
   *
   * DOC 43 LINE 97 IS CONTENT, NOT A RULE IN THE ENGINE: `looking-down` while
   * Thad speaks up at him, `speaking` on the driver's own lines, `neutral`
   * otherwise. A fact about one character in one scene, and nothing general
   * follows from it -- so it is authored per state rather than inferred from
   * who is talking to whom.
   */
  whenSpeaker?: string;
}

/**
 * A light one mover carries: an additive sprite on the ground, under its flame.
 *
 * ERRATA D8. It is drawn AFTER the plate and BEFORE the characters, and it is
 * neither baked into the carrier's sprite nor painted into the plate. Baked in,
 * it would travel as a hard-edged patch of lit ground moving with him; painted
 * into the plate, it would stay after he had gone. **Light that belongs to a
 * mover leaves with the mover.**
 */
export interface CarriedLightFile {
  /** The additive sprite. RGB carries the intensity; alpha stays 255. */
  sprite: string;
  /** Its own pixel size, which is what `flameAnchor` is measured against. */
  size: [number, number];
  /**
   * Where the flame sits IN THE SPRITE. The pool hangs below it, so this is
   * well above the sprite's centre and the rest falls on the ground.
   */
  flameAnchor: [number, number];
  /** Pool width as a multiple of the carrier's DRAWN height. */
  widthPerHeight: number;
  /** 0..1 multiplier on the additive blend. Doc's own value is a judgement. */
  intensity: number;
  note?: string;
}

/**
 * A path traced by eye against the plate, for a mover to walk. Doc 17 beat 11.
 *
 * THE HEIGHTS ARE THE POINT. The room's depth curve is calibrated for the
 * walkable band and this path goes far above it, where the curve's third
 * sample is provisional and nobody has ruled on it -- so the recession is
 * traced rather than computed, and the trace is what the engine follows.
 */
export interface PathFile {
  room: string;
  beat: number;
  playArea: [number, number];
  /** Sets the rate AND the length of the title. One clock, both. */
  beatSeconds: number;
  waypoints: { x: number; y: number; figureHeight: number }[];
  /**
   * The waypoint index at which the derived far-distance clip takes over, or
   * -1 when this trace never gets small enough to need it. Not a threshold the
   * engine may apply on its own: whether a figure becomes a dot is a look
   * decision.
   */
  farClipHandoff?: number;
  note?: string;
}

export interface OverlayFile {
  schema: number;
  /** The overlay's own name, which is what the probe and the gauntlet call it. */
  id: string;
  /** The mover whose body it composites onto. */
  over: string;
  note?: string;
  rectNote?: string;
  statesNote?: string;
  /** [x, y, w, h] in the BODY FRAME'S OWN PIXELS, scaled with the drawn height. */
  rect: [number, number, number, number];
  /**
   * The body clips this overlay composites onto. Absent means all of them.
   *
   * SOME CLIPS ALREADY CARRY THE HEAD. The coach's `walk` frame is one drawn
   * picture of a departing coach WITH ITS DRIVER IN IT, so compositing over it
   * paints a second head on a man who has one -- reported as the driver's head
   * reappearing and stuttering as he drove off. Whether a piece of art already
   * contains the thing an overlay draws is not a question code can ask, so it
   * is declared.
   */
  clips?: string[];
  /**
   * A rect for a particular body clip, keyed `clip` or `clip/state`.
   *
   * ONE RECT CANNOT SERVE EVERY FRAME. The coach's door-open frame is a
   * separate generation, not the same picture with a door swapped -- it
   * differs from the plain idle on 162,227 pixels across the whole 956x389
   * canvas -- and its driver sits twelve pixels right and nine pixels up. The
   * overlay drew at the shut-door position over the open-door art for the
   * whole of beats 2 to 6, which is the entire conversation, and that is two
   * heads side by side.
   *
   * Resolved `clip/state` first, then `clip`, then `rect` -- the same
   * exact-match-then-fall-back `clipOf` uses, for the same reason.
   */
  rectFor?: Record<string, [number, number, number, number]>;
  /** The body's figure height, so the rect scales exactly as the body does. */
  /**
   * VOID. Removed from the data and read by nothing. A body's figure height
   * is PER CLIP -- the coach is 447 standing and 224 walking -- so a single
   * number here could never follow it, and four separate fixes were computed
   * inside it before that was noticed. drawOverlays uses the drawn clip's own
   * scale. Kept optional so an old file still loads.
   */
  figureHeight?: number;
  /** The state drawn when no speaker selects another. */
  default: string;
  states: Record<string, OverlayState>;
}

/**
 * content/ui/speech-colours.json -- who is speaking, in colour.
 *
 * FULL RGB, NOT A PALETTE INDEX. Errata 54 removed the locked palette and
 * `art/palette/consolation-256.json` is reference only, so a speaker's colour
 * is the colour and not a number that has to be looked up in a table nobody
 * is bound by any more.
 *
 * NOT KEYED BY NAME. A name is content and changes; an id is structure and
 * does not, and the same id already identifies a speaker in the sequence's
 * table and in a dialogue exchange.
 */
export interface SpeechColoursFile {
  schema: number;
  note?: string;
  whyNotInTheSpeakersTable?: string;
  keyedBy?: string;
  fallback?: string;
  provisional?: string;
  speakers: Record<string, { colour: string; note?: string }>;
}

/**
 * A STAGE DIRECTION A FIGURE ACTS (doc 95; errata 131 B, 141): his frames,
 * played in order across `seconds`, with nothing printed. `frame` is the
 * single-frame form errata 131 wrote. `holds` is the frame he keeps while he
 * goes on speaking in the same exchange; `cue` sounds on the frame it names
 * (counted from 1).
 */
export interface PerformedDirection {
  frame?: number;
  frames?: number[];
  seconds: number;
  holds?: number;
  cue?: { id: string; frame: number };
  /**
   * THE PROTAGONIST'S ACTS ARE A CLIP, not frames of a sheet (errata 148): doc 95
   * names him `thad:pick-fit`, and his frames are that clip's, played on the
   * actor in the facing it is drawn in. Absent for every ambient figure.
   */
  clip?: string;
  facing?: Facing;
  /**
   * AND THEN HE GOES SOMEWHERE (doc 54 A5: "Thad retreats, coughing, as far as the claim
   * marker"): the protagonist, his clip played, walks to this hotspot's stand in the room,
   * and the beat lasts until he is there. Doc 95 writes it `thad:<clip>@<hotspot>`.
   */
  walkTo?: string;
}

/** content/acted-directions.json: doc 95's table, as extracted. */
export interface ActedDirectionsFile {
  schema: number;
  note?: string;
  directions: {
    n: number;
    class: 'A' | 'B' | 'C';
    speaker: string;
    words: string;
    where: string;
    performedBy?: string[];
    frames?: number[];
    /** Each figure's own frames, in the order `performedBy` names them, when they act differently. */
    framesBy?: number[][];
    /** Each figure's own held frame, in the same order. */
    holdsBy?: number[];
    seconds?: number;
    holds?: number;
    cue?: { id: string; frame: number };
  }[];
}

export interface ContentBundle {
  /** Doc 95's table, or null when the manifest names none. Its A rows are already on the figures' `performs`. */
  actedDirections: ActedDirectionsFile | null;
  /** Doc 04's universal exit lines (errata 167), or empty when the manifest names none. */
  exitPool: string[];
  menu: MenuFile;
  manifest: ManifestFile;
  font: FontFile;
  palette: PaletteFile;
  ui: UiFile;
  verbs: VerbsFile;
  flags: FlagsFile;
  scaling: ScalingFile;
  reputation: ReputationFile;
  verbFallbacks: VerbFallbacksFile;
  ambient: Map<string, AmbientFile>;
  rooms: Map<string, RoomFile>;
  dialogue: Map<string, DialogueFile>;
  actor: ActorFile;
  /** Every declared record by id, the protagonist among them. */
  actors: Map<string, ActorFile>;
  items: Map<string, ItemFile>;
  /** Playtest fixtures by id. Empty unless the manifest lists any. */
  fixtures: Map<string, PlaytestFixture>;
  panel: PanelFile;
  combinations: CombinationsFile;
  itemIcons: ItemIconsFile;
  sequences: Map<string, SequenceFile>;
  /**
   * THE ACT CARDS AFTER THE OPENING, by the ACT value each announces (errata
   * 84 C). Extracted from doc 57. Empty when the manifest declares none.
   */
  actCards: Map<number, string>;
  /** Errata 158: the cut-aways, in doc 96's order. Empty when the manifest names none. */
  cutaways: Cutaway[];
  /** Errata 417: the close-ups inside a room's own lines. */
  closeups: RoomCloseup[];
  /** Errata 218: what loading a save written under an earlier version rewrites. Empty when the manifest names none. */
  saveMigrations: SaveMigration[];
  /** Act openings, by act (ActCardsFile.openings). */
  actOpenings: Map<number, ActOpening>;
  /** Head overlays by id. Empty until something declares one. */
  overlays: Map<string, OverlayFile>;
  /** The lamp's ground light, or null when the manifest declares none. */
  carriedLight: CarriedLightFile | null;
  sounds: SoundsFile | null;
  /** Traced paths, keyed by the content path that names them. */
  paths: Map<string, PathFile>;
  /** A colour per speaker, or null where none is declared. */
  speechColours: SpeechColoursFile | null;
  /** The Liar's Assay, or null when the manifest names none. */
  assay: AssayFile | null;
  /** The title screen (content/ui/title.json), or null when the manifest names none. */
  title: TitleFile | null;
}

/**
 * THE TITLE SCREEN (doc 36 Q59; doc 33 table 5; errata 128). Every word on it
 * is here. `lines` are the title in the game's face, drawn when the logo has
 * not loaded; `background` is the plate behind it.
 */
export interface TitleFile {
  schema: number;
  note?: string;
  title: { note?: string; lines: { text: string; size: 'small' | 'huge' }[] };
  menu: { items: { id: string; label: string }[] };
  background: string;
  logo?: string;
  musicCue?: string;
  /** Under the drawn title when the title is reached through the close (Tyler, 2026-11-06). */
  theEnd?: string;
  /** Errata 155: the words alone on black before a plain boot's first click. */
  begin?: string;
  /**
   * THE TITLE, STAMPED (errata 259; doc 122 P7). Clean the first time. Once the cue `after` has been heard in play (the
   * Registrar's stamp coming down), the title is stamped too: `at` seconds after it shows, `sheet` is drawn at `x`,
   * `y` and stays, and `cue` sounds so that its thump (`strike` seconds into its file) lands with the picture.
   * Remembered with the machine's settings, never in a save. `word` and `by` are what the sheet was drawn from.
   */
  stamp?: { word: string; by?: string; sheet: string; x: number; y: number; after: string; cue?: string; at: number;
    strike?: number; note?: string };
}

/**
 * content/sequences/*.json -- a scene authored as beats rather than as a
 * dialogue tree, extracted from the doc that writes it.
 *
 * Deliberately NOT the same shape as errata 28a's SequenceStep. That runner
 * has five step kinds and no timed wait, and doc 17's beats are timed; a beat
 * is what the document says happens, and lowering it into steps the runner
 * can execute is a separate job that has not been done. Loading them now
 * means the lines are content the validators can see rather than prose in a
 * markdown file that nothing checks.
 */
export interface SequenceFile {
  schema: number;
  id: string;
  note?: string;
  /** Rulings applied to the document on the way in. */
  corrections?: string[];
  /** The flag set when this sequence hands over control. */
  doneFlag?: string;
  /** Lines the doc carries that have no home in content yet. */
  unwritten?: string[];
  speakers: Record<string, { name: string; note?: string }>;
  beats: SequenceBeat[];
}

export interface SequenceBeat {
  /**
   * The beat's id, as the DOCUMENT writes it -- a string, because doc 17's
   * beat 6b exists. It was a number, and the extractor's row pattern demanded
   * digits, so the beat the player audit asked for was dropped in silence.
   */
  beat: string;
  description: string;
  /** 'menu' is the title screen, 'none' is a cutscene, 'player' has control. */
  control: 'menu' | 'none' | 'player';
  seconds?: number;
  note?: string;
  actCard?: string;
  lines?: { speaker: string; line: string }[];
  set?: Record<string, boolean | number>;
  /** The dialogue tree that carries this beat's lines. Errata 30b. */
  carriedBy?: string;
  /**
   * WHAT THE BEAT DOES, as opposed to what it says. Issue X4 defect 2.
   *
   * A beat's `description` is prose out of doc 17 -- "The coach arrives and
   * halts with Thad visibly aboard" -- and prose does not execute. Before
   * this field existed the lowering emitted `say` and `wait` and nothing
   * else, so the runtime held for eight seconds while a beat announced an
   * arrival and not one thing on screen moved.
   *
   * THIS IS DECLARED, NEVER PARSED. Reading a mark out of an English sentence
   * would be guessing at the geometry, and Q4 has already ruled that Room 1's
   * numbers are not a specification until they are re-derived from the new
   * plate. So the marks are data an author supplies, the engine lowers them,
   * and a beat that declares none stages nothing -- visibly, rather than by
   * appearing to work.
   */
  staging?: SequenceStagingStep[];
  /**
   * A flag this beat waits for before it begins.
   *
   * Doc 17 beat 9 is Hob's exchange. He no longer crosses the road saying it
   * at whoever is standing there: he waits at the roadside and speaks when he
   * is SPOKEN TO, so the beat is a response rather than a moment on a clock.
   *
   * ONLY THE CARRIER HONOURS THIS, and only it can: an automatic segment plays
   * instead of the player, so a cutscene beat waiting on a player action would
   * wait forever with no way to act. The carrier plays ALONGSIDE the player,
   * after control has been handed over, which is the only place a beat can
   * sensibly wait for one.
   */
  awaitFlag?: string;
}

/**
 * One staged action inside a beat. Lowered by `Opening.stepsFor` into the
 * runner's own step kinds, in doc 22 section 6's order.
 *
 * The vocabulary is deliberately the runner's and nothing more: errata 28a
 * cut the step kinds to five, 30a added `wait` and 38 added `move`, and
 * anything outside that set would be a seventh kind arriving through a side
 * door. `walk` and `move` are followed by a `waitForActor` when they are
 * lowered, so an author never writes the wait and can never forget it.
 */
export type SequenceStagingStep =
  /** Routed across the room's walk boxes, like a click. Characters only. */
  | { do: 'walk'; actor: string; to: [number, number] }
  | { do: 'face'; actor: string; facing: Facing }
  /**
   * A named one-shot clip. There is NO fallback for a clip that does not
   * exist: doc 34 step C removes the last one, and a substitution here would
   * hide missing coverage behind something that looks like it works.
   */
  | { do: 'chore'; actor: string; clip: string }
  /**
   * ERRATA 28a's STRUCK `setObjectState`, BACK AS AN EIGHTH KIND. Doc 22 item
   * 9's state, changed by a cutscene rather than by a verb. `state` absent
   * means back to the declared default -- shut, for the coach's door.
   */
  | { do: 'setState'; object: string; state?: string }
  /** A doc 45 cue, fired as the beat reaches it (errata 106). Takes no time. */
  | { do: 'cue'; cue: string }
  /**
   * Doc 17 beat 11. Walk a mover along a TRACED path over its own duration.
   *
   * A NINTH KIND, and it earns one for the reason `setState` did: nothing in
   * the existing vocabulary can say it. A `walk` is routed across the room's
   * boxes and this leaves them; a `move` is a straight glide at a constant
   * rate in SCREEN pixels, and a receding figure moved at a constant screen
   * rate reads as accelerating away.
   *
   * It names a FILE. The waypoints and their drawn heights were traced by eye
   * against the plate, so re-tracing must not need an engine change -- and the
   * duration comes from the trace too, because the title is keyed to the same
   * number.
   */
  | { do: 'path'; actor: string; path: string }
  /**
   * The travel an exit declined to do for itself, when the beat says so.
   *
   * `travelWhenTold` exists so a departure can be WATCHED, and something has
   * to do the travelling at the end. This used to be `interact <exit> WALK_TO`,
   * which resolves the verb where it stands and therefore walks him to the
   * exit's own `walkTo` first -- back down the road the beat had just spent
   * forty seconds taking him up.
   *
   * Names the exit rather than the room: where it goes is on the exit, and a
   * destination repeated in the staging is a second copy that can disagree.
   */
  | { do: 'travel'; through: string }
  /**
   * Where the view looks, in a room wider than the window.
   *
   * ERRATA 27c STRUCK THIS STEP, AND ERRATA 58 UNSTRUCK ITS SUBJECT. The
   * strike's whole reason was "this game has no camera -- rooms are fixed
   * single-screen views at 320x144", and both halves of that are now false:
   * the frame is 1920x864 and Main Street is authored 3700 wide with the view
   * following. Doc 34's audit says the same thing conditionally -- "dormant
   * schema until a specifically approved wider-than-viewport room exists" --
   * and that room exists and is signed off.
   *
   * TWO FORMS AND NO THIRD. `to` looks at a world x and holds there; `follow`
   * gives the view back to a named mover. There is no pan, no tween and no
   * duration: a moving camera that is not following somebody is a camera move,
   * which is direction this game has never asked for, and doc 31 forbids the
   * one use it would otherwise find -- "future relevance never creates a
   * glint, bob, outline, special animation, cursor, sound sting, or camera
   * emphasis."
   *
   * LEGAL IN ANY BEAT, unlike `wait`, `move` and `setState`. Those three are
   * fenced to `control: none` because in ordinary play the verb owns the
   * change. Nothing about where the view is belongs to a verb, and a beat that
   * plays alongside the player -- beat 9's carrier, say -- may legitimately
   * want it somewhere. It cannot strand him either: `follow` is restored on
   * every room entry, so the worst a missing hand-back can do is hold the view
   * still until he leaves the room.
   */
  | { do: 'camera'; to?: number; follow?: string }
  /** Errata 157: the view glides down from the room's `sky` onto the room, over `seconds`. Holds the beat. */
  | { do: 'pan'; seconds: number }
  /** Errata 157: the view held at the top of the room's sky until a `pan`. Instant. */
  | { do: 'sky' }
  /**
   * A verb applied to a target, from a beat. NOT A NEW STEP KIND.
   *
   * `SequenceStep.say` has carried `interact` since errata 28a -- "a line, or
   * the interaction that produces one" -- and `saySequenceStep` resolves it
   * through the ordinary interaction path, effects and room change included.
   * THE RUNNER COULD ALWAYS TRAVEL; the staging vocabulary could not reach it,
   * because `do: 'say'` takes a line index and nothing else.
   *
   * This exposes a capability rather than adding one, which is the third time
   * that has been the answer -- `state` on ActorClip, `setState`, and now
   * this. Worth noticing as a pattern: the engine is usually further along
   * than the vocabulary that addresses it.
   */
  | { do: 'interact'; target: string; verb: string }
  /**
   * A PAUSE BETWEEN TWO STEPS OF ONE BEAT, distinct from the beats own
   * stated seconds -- that is one duration for the whole beat, and this is a
   * gap inside it. Doc 17 beat 3 wants a moment after Thad says who he is
   * before he crosses to the driver.
   *
   * Fenced exactly as the beats own wait is: errata 30a excluded it to stop
   * a bare timed sleep replacing waitForActor in ordinary interaction, and
   * that reasoning holds there and not in a cutscene where the duration IS
   * the content. stepsFor is reached only for automatic segments.
   *
   * ADDED AFTER IT WAS ALREADY IN USE. It was authored into beat 3; the
   * drawer check caught that nothing DREW it; nothing caught that nothing
   * LOWERED it. It fell through stepsFor default branch to chore, became a
   * chore with an undefined actor, and killed the opening at beat 3 with a
   * missing-mover error about a step that never named one.
   */
  | { do: 'wait'; seconds: number }
  /**
   * ERRATA 38. "`move` translates a named object from one position to another
   * over a duration" -- the coach's departure, and the reason the ruling
   * exists. Legal only inside a beat whose control is `none`, the same fence
   * `wait` carries and for the same reason.
   *
   * `from` places the mover before it travels, which is how anything that is
   * not the player gets into the room at all: a coach arriving starts off
   * frame and a coach departing starts on its mark.
   */
  | { do: 'move'; actor: string; from?: [number, number]; to: [number, number]; seconds: number }
  /**
   * ONE OF THE BEAT'S OWN LINES, BY INDEX. It carries no text.
   *
   * NOT A NEW STEP KIND. `SequenceStep` has had `say` since it was written;
   * this exposes it to authors. Errata 28a cut the kinds to five, 30a added
   * `wait`, 38 added `move` -- this adds none. What it adds is the ability to
   * PLACE one, which is the gap: doc 22 section 6's chain is
   * `walk -> waitForActor -> face -> waitForActor -> chore -> say`, and a
   * line was the only thing in it an author could not put anywhere. A beat's
   * lines were appended after all of its staging, so "walk here, speak, walk
   * on" was inexpressible -- Hob touched his mark for one tick and spoke his
   * three lines 180px past the right edge of the frame.
   *
   * THE INDEX IS THE WHOLE POINT. A `say` carrying a string would put
   * dialogue in `tools/extract-content.mjs`, where the staging table lives so
   * that no `.ts` holds a coordinate and no prose document holds a pixel. The
   * words stay in doc 17; this says only WHEN one of them lands. An index with
   * no line behind it fails at extraction, which is checkable in a way a
   * string is not.
   *
   * A beat that places any of its lines places ALL of them: its lines are no
   * longer appended, so a beat cannot half-schedule itself and play the
   * remainder twice.
   */
  | { do: 'say'; line: number };


/**
 * A row on the OPTIONS page. Every one DOES something (errata 154 B): a
 * toggle flips, a choice moves one value on. A row with neither is the inert
 * row doc 33 section 8.3 removed, and `tests/options.test.ts` refuses it.
 */
export type MenuOptionItem =
  | { id: string; label: string; type: 'toggle'; on: string; off: string; default?: boolean }
  | {
      id: string;
      label: string;
      type: 'choice';
      /** The value ids in the order a click cycles through them, with their labels. */
      values: { id: string; label: string }[];
      default: string;
      /** The machine-settings field it is kept in (doc 33 section 7.3), apart from every save. */
      setting?: string;
    };

/** content/ui/menu.json -- every string the pause menu can draw. */
export interface MenuFile {
  schema: number;
  button: { label: string };
  /** Errata 71 B: the panel-less timeline room's reveal-on-intent controls. */
  sceneControls?: { skip: string };
  root: { title: string; items: { id: string; label: string }[] };
  save: { title: string; back: string };
  load: { title: string; back: string };
  options: {
    title: string;
    back: string;
    /** How a toggle draws its label and its current value. */
    valueTemplate: string;
    items: MenuOptionItem[];
    textSpeedNote?: string;
    musicNote?: string;
  };
  slots: {
    count: number;
    nameTemplate: string;
    emptyLabel: string;
    usedTemplate: string;
    overwriteNote: string;
    time: { justNow: string; minutes: string; hours: string; days: string };
  };
  notices: { saved: string; restored: string; noSave: string };
}

/**
 * A PLAYTEST FIXTURE: a game state a review URL starts from. Applied through
 * the same path a saved game is restored through, so it can only express
 * what a save can, and validated by tools/check-fixtures.mjs against the
 * declared flags, items, rooms and the documented prerequisites. It carries
 * no words of the fiction; `derivedFrom` points at the documents.
 */
export interface PlaytestFixture {
  id: string;
  /** A short label for the person choosing it. Developer text. */
  label: string;
  /** The room to start in. */
  room: string;
  /** Flags and counters, by id. Undeclared ids are refused by the check. */
  flags: Record<string, FlagValue>;
  /** Item ids held. The fork is always held and need not be listed. */
  inventory?: string[];
  /** Doc 22 item 9 object states, keyed "room/object". */
  objectStates?: Record<string, string>;
  /**
   * Dialogue selection counts, tree -> "node:option" -> count, only where a
   * state genuinely needs them (a W1 proof state). Validated like the rest.
   */
  dialogueCounts?: Record<string, Record<string, number>>;
  /** Puzzle progress by canonical id (doc 53). */
  puzzles?: Record<string, PuzzleStatus>;
  /** Where the documents put this state, and what the build has not built yet. */
  derivedFrom?: string[];
  notBuilt?: string[];
  /**
   * What the state must show, for the proof: the dialogue node the named
   * tree opens on, and interactables that must exist in the room.
   */
  expect?: { tree?: string; opensOn?: string; interactables?: string[] };
  note?: string;
}

/**
 * One event on a room's timeline (errata 70 G). `at` is seconds of active,
 * unpaused time from entering the room.
 */
/** A walk out of the room. See AmbientFile.exit and engine/core/Departure.ts. */
export interface AmbientExit {
  /** Floor points from where he stands (not repeated) to the door, in room pixels. */
  path: [number, number][];
  /**
   * As `arrive` only: he does not start until the lines being said are over. The printer says his piece at his press
   * and then steps away from it (errata 253); without this he would set off as he began to speak.
   */
  afterLines?: boolean;
  /**
   * As `arrive` only: SHE COMES OUT WHEN HER DIRECTION IS REACHED (errata 270). Winnie says her line at her counter,
   * and only then comes round it to the loose board. A figure with this waits in the wings: a direction she acts
   * (doc 95) can be hers before she is in the room, and when its beat comes up she is called, walks in, and the beat
   * (and every line after it) waits until she is there. Flags land when an exchange has drained, which is too late
   * to send anybody anywhere in the middle of one.
   */
  onAct?: boolean;
  /**
   * The first `legs` legs of the path are walked BEHIND something: the walker is drawn through the room's occlusion
   * plane of this level for those legs, and plainly after. Winnie's first leg is behind her own counter.
   */
  behind?: { plane: number; legs: number };
  /** Pixels per second along the path. */
  speed: number;
  sheet: string;
  /** The walk cycle, in order. */
  frames: [number, number, number, number][];
  fps: number;
  /**
   * ONE WALK CYCLE'S LENGTH AS A FRACTION OF HIS DRAWN HEIGHT. Present, the
   * cycle advances with the distance he has walked, as Thad's does, so his feet
   * hold the ground; absent, it runs at `fps` whatever his speed. Tyler,
   * 2026-11-06, of the walks recorded in the game: "Pratt is horrible" -- his
   * cycle ran at six frames a second at 80 px/s, a full cycle every 53 px on a
   * man nearly 400 px tall, legs pumping four times too fast for the ground
   * he covered; Deke's ran at two a second and he glided.
   */
  strideRatio?: number;
  /**
   * HIS PACE, IN HIS OWN HEIGHTS A SECOND. Present, it replaces `speed`: he
   * covers the ground at this share of his drawn height at each point, so a
   * man walking up a road into the distance slows on the screen as he shrinks.
   * Tyler, 2026-11-06, of the claims road's miners: "awful" -- at a fixed
   * 55 px/s they crawled at an eighth of their height a second near the
   * camera, where they are 440 px tall, and raced at one and a half heights a
   * second far up the road, where they are 36.
   */
  pace?: number;
  /**
   * How the sheet sees him: in profile (the default), from behind walking `away`, or from the front walking
   * `toward` the camera. A walk that goes mostly into or out of the picture is drawn `away` or `toward`:
   * the claims road's miners, drawn in profile, slid up the hill sideways (Tyler, 2026-11-06). A walk that
   * goes into the picture AND across it is drawn at three-quarters, turned the way it crosses
   * (`away-right`: from behind, turned to the right): drawn straight on, the miners' legs pointed up the
   * screen while they travelled across it ("They need to be fully oriented in the direction they're
   * walking", Tyler, 2026-11-06).
   */
  view?: 'profile' | 'away' | 'toward' | 'away-right' | 'away-left' | 'toward-right' | 'toward-left';
  /** A walk that leaves the room's depth curve: a man's drawn height at each point of `path`. */
  heights?: number[];
  /**
   * THE DOOR HE GOES OUT BY, drawn open while he goes through it (Tyler, 2026-11-06: "Does Pratt just
   * disappear through a closed door?"; he chose "Door opens for him"). `sheet` and `frame` are the open
   * doorway, drawn over the plate at `x`,`y` (its top-left, room pixels) as room geometry, before the
   * people. It opens when he is `within` pixels of the path's end, and shuts `linger` seconds after he
   * is through.
   */
  door?: { sheet: string; frame: [number, number, number, number]; x: number; y: number; within: number; linger: number };
  /** Which way the sheet draws him walking; the other way is mirrored. */
  drawnFacing: 'left' | 'right';
  /** The sheet's figure height, so he is drawn on the room's curve. */
  figureHeight: number;
  note?: string;
}

/** One piece of furniture drawn in depth order. See RoomFile.props. */
export interface RoomProp {
  id: string;
  sheet: string;
  /** Centre of its base, in room pixels. */
  x: number;
  /** Its base line: where it meets the floor, and its place in the depth order. */
  y: number;
  /** Source rect in `sheet`, drawn 1:1 with its bottom row on `y`. */
  frame: [number, number, number, number];
  /** Drawn only while this holds: two props for one object's two states. */
  when?: Condition;
  /**
   * WHAT A FIGURE PICKS UP OFF IT (errata 307). While the named figure is drawn in one of these frames, the prop is
   * drawn from that frame's sheet instead: the glass in his hand is the glass off the barrel, so the barrel is drawn
   * without it, and the glass he puts back is drawn as he left it. Keys are the figure's frame indices.
   */
  heldBy?: { figure: string; sheets: Record<string, string> };
  note?: string;
}

/**
 * WHERE FIGURES MEET THE ROOM (errata 407). See engine/render/Grounding.ts. The light is the room's own `lamps`, the ones
 * live now; a room lit by the sky names its side and strength instead.
 */
export interface Grounding {
  /** How dark a shadow is where a sole meets the floor, 0-1. */
  shadow: number;
  /** How far the lamp's side and the far side of a figure part, 0-1. 0: shadows only. */
  side: number;
  /** How far a lamp's light carries to a figure, in play-area pixels. Omitted: twice the lamp's own radius. */
  reach?: number;
  /** Light from no lamp: the moon, the morning. Used where it is stronger than any lamp. */
  sky?: { side: number; strength: number; colour?: [number, number, number] };
  /**
   * Lights the plate paints and nothing breathes: a window, a mine's mouth, a campfire (errata 409). Not `lamps`, which
   * add a glow to the picture; these only say where the light on a figure comes from. `reach` as above, the light's own.
   */
  from?: { id: string; at: [number, number]; reach: number; colour?: [number, number, number]; when?: Condition }[];
  /** Figures the room's light leaves alone altogether. */
  except?: string[];
  /** Figures lit but casting nothing on the floor: behind a rail or a stall door, in water, on a doorstep (errata 409). */
  noShadow?: string[];
  note?: string;
}

/** A room's grade for the figures it names. See RoomFile.figureLight. */
export interface FigureLight {
  /** Mover ids (the player is `thad`) and ambient ids the grade applies to. */
  figures: string[];
  /**
   * SHEETS the grade applies to, whoever is drawn from them (errata 238). A figure with another sheet while a
   * condition holds (AmbientFile.spriteWhen) can carry two pictures painted in different light: Prosperity's raccoon
   * sits in a sheet painted into the night, and comes halfway out in one that is not. Naming the sheet grades the one
   * picture and leaves the other as it was painted. `perFigure` may key a sheet's own adjustments by its path.
   */
  sheets?: string[];
  /** The light's colour as a multiply, each channel 0-1. Omitted: white. */
  light?: [number, number, number];
  brightness?: number;
  contrast?: number;
  saturate?: number;
  /**
   * A figure whose own drawing is flatter or brighter than the room's other
   * figures takes its own brightness, contrast or saturation here, on top of
   * the shared light (Deke's shadows are shallower than Thad's).
   */
  perFigure?: Record<string, { brightness?: number; contrast?: number; saturate?: number;
    /** His own light in place of the room's (errata 260: the map seller keeps the lantern's warmth in a cool street). */
    light?: [number, number, number] }>;
  note?: string;
}

export type RoomTimelineStep = {
  at: number;
  note?: string;
  /**
   * ERRATA 71 B (doc 34's coffin contract, adopted by errata 52): the one
   * point WATCH and SKIP SCENE both land on. Skipping applies every earlier
   * step's state silently and then this one; a room entered with this step's
   * puzzle already complete starts here.
   */
  checkpoint?: true;
} & (
  | { do: 'plate'; plate: string }
  | { do: 'sound'; src: string; gain?: number }
  | { do: 'panel'; show: boolean }
  /** Doc 45 R32-RETURN: the suspended bed comes back mid-phrase, hard. */
  | { do: 'music'; resume: true }
  /**
   * Opens a conversation, as an accost does. With `completes`, this step IS
   * the action that completes that puzzle (errata 66 C's sense): the puzzle
   * completes through a journal, and the tree's puzzle-gated entry performs
   * its opening once. Room 32's lid: E8, into HOB_C1 (errata 71 C).
   */
  | { do: 'dialogue'; tree: string; completes?: string }
);

/**
 * A CUT-AWAY (errata 158; doc 96): the screen leaves Thad and shows `room`,
 * where `lines` are said by the people there (or by a voice nobody sees),
 * then comes back exactly where it was. It plays once, when `when` holds and
 * `done` does not, at the first quiet moment with Thad in another room.
 * Watching it writes `done` and nothing else.
 */
export interface Cutaway {
  id: string;
  room: string;
  when: Condition;
  done: string;
  lines: { speaker: string; line: string }[];
  /**
   * ERRATA 159: a close-up drawn for the scene, Monkey Island's way, shown
   * over the room: `frames[0]` at rest, `frames[1]` mid-word, swapped while
   * a line is said. Shown only if both have arrived; otherwise the scene
   * plays in the room as it did before the drawings existed.
   */
  closeup?: CutawayCloseup;
  /**
   * ERRATA 160: a shot BEFORE the scene, Monkey Island's ghost ship before
   * LeChuck: `image` (a room's plate) from `x`, held `seconds` while the view
   * creeps in toward `focus`, then a hard cut to the scene.
   */
  establishing?: { image: string; x: number; seconds: number; push: number; focus: [number, number] };
  /** Errata 160: the scene's own music, in place of its room's bed while it plays. */
  music?: { src: string; gain?: number; rate?: number };
}

/**
 * Errata 159-160: the close-up. `frames` are rest, mid-word and (optional)
 * blink. The view creeps in by `push` (0.06 = six per cent) toward `focus`
 * over `pushSeconds`; `lamp` breathes a warm light at that point.
 */
export interface CutawayCloseup {
  frames: string[];
  push?: number;
  pushSeconds?: number;
  focus?: [number, number];
  lamp?: { x: number; y: number; radius: number; strength: number };
}

/**
 * Errata 417: a close-up inside the room he is in (engine/core/Closeups.ts),
 * the way Monkey Island did it: a hard cut to a face, a camera that does not
 * move, and a face that does. `lead` is the silent beat before the first of
 * `lines`. A line with a `say` (its centre and top, in the play area) is said
 * over the picture; one without is said back in the room.
 */
export interface RoomCloseup {
  id: string;
  room: string;
  lines: { speaker: string; line: string; say?: [number, number] }[];
  image: string;
  /**
   * Where the picture is the first thing seen of a room he has been carried
   * into: from which room, how long the screen is black between the two, and
   * how many of his steps are heard in it. Without it the cut would put him,
   * in one frame, somewhere he was not standing.
   */
  through?: { from: string; black: number; steps: number;
    /** Where he is standing, and which way he looks, when the view goes back to the room: as he was in the picture. */
    stand?: { x: number; y: number; facing: Facing } };
  lead: number;
  cue?: string;
  parts: CloseupPart[];
  lamp?: { x: number; y: number; radius: number; strength: number };
}

/**
 * What moves in the picture: a patch laid over it at `at`. `blink` shows its
 * frame for a moment, first at `first` seconds and then every `every`; `talk`
 * swaps through its frames, and none, while `who` is speaking; `loop` goes
 * round its frames for as long as the picture is up. '' is the bare picture.
 */
export interface CloseupPart {
  kind: 'blink' | 'talk' | 'loop';
  at: [number, number];
  frames: string[];
  /** Seconds a frame (talk, loop), or how long the lids are down (blink). */
  hold: number;
  first?: number;
  every?: number;
  who?: string;
}

/**
 * ONE REWRITE OF AN OLD SAVE (errata 218): when every condition holds for the
 * save as it stands -- its flags (`when`, as any condition), its puzzles, the
 * items it holds and lacks -- its writes are applied. Rules apply in order.
 */
export interface SaveMigrationRule {
  id: string;
  note?: string;
  when?: Condition;
  /** Each puzzle complete, or not complete. */
  puzzles?: Record<string, 'complete' | 'incomplete'>;
  holds?: string[];
  lacks?: string[];
  set?: FlagWrites;
  /** Puzzles whose completion the save loses, to be earned again under the design as it now is. */
  withdraws?: string[];
  gives?: string[];
  /** The save opens with no conversation and no duel in progress. */
  closesDialogue?: boolean;
}

/** The rules that take a save written under version `from` to `to`. */
export interface SaveMigration {
  from: number;
  to: number;
  source: string;
  note?: string;
  rules: SaveMigrationRule[];
}

export interface SaveMigrationsFile {
  schema: number;
  note?: string;
  migrations: SaveMigration[];
}

export interface CutawaysFile {
  schema: number;
  note?: string;
  cutaways: Cutaway[];
  closeups?: RoomCloseup[];
}

/** content/act-cards.json: the card shown when ACT rises to a key in play. */
export interface ActCardsFile {
  schema: number;
  note?: string;
  cards: Record<string, string>;
  /** Where an act opens, by act (errata 101 B; see ActOpening). */
  openings?: Record<string, ActOpening>;
}

/**
 * AN ACT THAT OPENS SOMEWHERE (errata 101 B, doc 57: "Act IV opens in Room 19").
 * Once the act's card is down, while `due` holds, he is cut to `room` and says
 * `say`; doing so clears `due`, so it happens once and a load does not replay it.
 */
export interface ActOpening {
  room: string;
  say: string[];
  due: string;
}

/**
 * ROOM 33, THE LISTENING (doc 28 Part Five, doc 45 R33-TAP/RIPPLE/VOID/TUNE,
 * errata 70 C-F and 71 E). A LISTEN on `surface` is a tap: where it lands
 * picks the sound and the ripple, and on the void the void's line is said once
 * and the score's ninety seconds begin, with control away (doc 48 S5 beat 3)
 * and the room's lamps slowing to stillness on the same clock (invariant 8).
 */
export interface ListeningRoom {
  /** The hotspot every tap is made on: EVERY ROCK SURFACE. */
  surface: string;
  /** Where the void is, never drawn; inside `radius` a tap is the void, out to `reach` the tail falls away. */
  void: { at: [number, number]; radius: number; reach: number; note?: string };
  /** Rendered taps, far rock first, each with its audible tail in seconds. */
  taps: { src: string; tail: number }[];
  voidSound: { src: string; tail: number };
  /** The void's line and what finding it writes. Said the first time only. */
  found: ResponseRule;
  /** Set by `found`: the void has been found. */
  foundFlag: string;
  /** R33-TUNE: its length, and the flag written when it is over (the manifest's music.tunedFlag). */
  tune: {
    seconds: number;
    doneFlag: string;
    /**
     * A sound the arc plays on its own clock, once: doc 07 #11's fiddler, who
     * "in F2, twenty seconds into the tuning arc, stops mid-phrase, tunes his
     * A, and continues" -- the first in the town to notice (errata 116). Its
     * cue is not on the music bus, so it is in tune while the score is not.
     */
    cues?: { at: number; cue: string }[];
  };
  /** Doc 48 S5 beat 1: the fork, struck once on the first entry. */
  fork?: { src: string; onceFlag: string };
  /** Errata 351: an item that, used on the surface, taps it exactly as a LISTEN does. */
  tapItem?: string;
  note?: string;
}
