import { closeupImages } from './Closeups.ts';
import type { ContentBundle, RoomFile, SequenceFile } from './types.ts';
import { segmentsOf } from './Opening.ts';

/**
 * What must exist before the first frame, and what may arrive after it.
 *
 * THE GAME WAS BLACK FOR FIFTEEN SECONDS ON LOCALHOST because boot awaited
 * every declared asset -- 170 files, 70 MB -- before starting the scene. Half
 * of that was the art being six times the size anything draws it at, and the
 * rig has since fixed it. This is the other half, and it is the half that
 * would have come back: the wait grows with every character added, and none of
 * them is in the first frame.
 *
 * TWO LISTS, AND THEY PARTITION. Every declared image is in exactly one of
 * them -- not both, and never neither. That is asserted by
 * `tools/check-boot-assets.mjs`, and it exists because of the third failure
 * this session produced: Hob's record parsed, his art was on disk, the clip
 * check passed, and he drew nothing, because the loader only ever asked for
 * the protagonist's frames. Present, valid, declared, and never loaded is a
 * category nothing could see. A partition makes it visible by construction --
 * an asset in neither list is a check failure rather than a character who
 * silently does not appear.
 *
 * IT IS A PLAIN MODULE ON PURPOSE. Phaser cannot be imported under node, so a
 * check that reasoned about BootScene's own code could only grep it. This is
 * the same function both scenes call, so what the check asserts is what the
 * game does.
 *
 * IT CARRIES TEXTURE KEYS, not just paths, for the same reason. Room images
 * are keyed by room -- `bg:stage-road` -- and everything else by its own
 * content path, because the renderer asks for a sheet by the string the
 * content used to name it. Splitting the load across two scenes with the
 * naming rule written out twice is how the halves drift; it is written once,
 * here.
 */
export interface BootAsset {
  /** The texture key the renderer will ask for. */
  key: string;
  /** The file, as content names it. */
  path: string;
}

export interface BootPlan {
  /** Awaited before `GameScene` starts. The first frame needs these. */
  required: BootAsset[];
  /** Loaded after the scene is up, without blocking it. */
  deferred: BootAsset[];
}

/**
 * The protagonist's clips that can play before anything has happened.
 *
 * He is standing when the scene starts, he breathes while he stands, and the
 * first thing the opening or the player does is move him. Everything else
 * needs time or an event first: an idle break needs seconds of stillness by
 * definition, and a recoil needs a beat or an interaction.
 *
 * That distinction is worth 5 MB, which is not a rounding error -- idle-break
 * is the single heaviest clip he owns at 3.68 MB, larger than stand, idle and
 * walk together, and it cannot possibly be on screen at second zero.
 */
export const FIRST_FRAME_CLIPS = ['stand', 'idle', 'walk'];

/**
 * Everyone the opening puts on screen BEFORE IT ASKS THE PLAYER FOR ANYTHING,
 * AND EVERY CLIP IT NAMES FOR THEM.
 *
 * The protagonist is not the only thing in the first frame, and assuming he
 * was put a black rectangle beside him: the coach became a mover staged in
 * beat 2, its frames were in the deferred half, and for the second or two
 * before they landed a stagecoach drew as a graybox at half a second into a
 * new game. Working exactly as designed, and wrong.
 *
 * THE LINE IS THE FIRST PLAYER-CONTROL BEAT, not "everything the opening
 * stages". Hob is placed in beat 7, which is on the far side of the driver's
 * entire conversation -- a player-paced event of no fixed length, and always
 * at least one interaction away. There is time for him to arrive. There is
 * none for the coach, and no way to tell them apart by counting seconds,
 * because the only thing known statically is what happens before the player
 * is first asked to do something.
 *
 * Read from the manifest's named opening, like `beginOpening` does, so a
 * sequence belonging to some other room cannot drag its cast into boot.
 */
function firstFrameStaging(bundle: ContentBundle): Map<string, Set<string>> {
  const cast = new Map<string, Set<string>>();
  const id = bundle.manifest.openingSequence;
  const file: SequenceFile | undefined = id ? bundle.sequences.get(id) : undefined;
  if (!file) return cast;

  for (const segment of segmentsOf(file)) {
    if (segment.kind === 'menu') continue;
    if (segment.kind !== 'automatic') break;
    for (const beat of segment.beats) {
      for (const staged of beat.staging ?? []) {
        if (!('actor' in staged)) continue;
        const clips = cast.get(staged.actor) ?? new Set<string>();
        // A CHORE NAMES ITS OWN CLIP, so the list does not have to guess.
        // `aboard-coach` and `alight-coach` play a tenth of a second in and
        // were in the deferred half: the record declared them, `frameCount`
        // answered 5, `draw` returned false because the frame had not
        // arrived, and the protagonist was a placeholder for the whole of
        // beat 2 -- unthrottled, with the cache disabled, textureLoaded=false
        // at the moment each one played.
        if (staged.do === 'chore') clips.add(staged.clip);
        cast.set(staged.actor, clips);
      }
    }
  }
  return cast;
}

function roomImages(room: RoomFile): BootAsset[] {
  const out: BootAsset[] = [];
  if (room.background) out.push({ key: `bg:${room.id}`, path: room.background });
  // Errata 157: the sky the opening's pan starts in, keyed by its path.
  if (room.sky) out.push({ key: room.sky, path: room.sky });
  // Whole-plate animation frames, keyed by index. Same half of the boot split
  // as the plate they belong to: a room that arrives one frame at a time would
  // stutter on entry, which is worse than arriving a moment later.
  (room.backgroundFrames ?? []).forEach((path, index) => {
    out.push({ key: `bgf:${room.id}:${index}`, path });
  });
  // Errata 70 G: a timeline room's whole-frame plates, keyed by name.
  for (const [name, path] of Object.entries(room.plates ?? {})) {
    out.push({ key: `plate:${room.id}:${name}`, path });
  }
  if (room.foreground) out.push({ key: `fg:${room.id}`, path: room.foreground });
  // Errata 163: the map's Thad, keyed by its path like a character's sheet.
  if (room.mapToken) out.push({ key: room.mapToken.sheet, path: room.mapToken.sheet });
  // Furniture drawn in depth order, keyed by path like a character's sheet.
  for (const prop of room.props ?? []) {
    out.push({ key: prop.sheet, path: prop.sheet });
    // And what it looks like while a figure holds part of it (RoomProp.heldBy; errata 307).
    for (const sheet of Object.values(prop.heldBy?.sheets ?? {})) out.push({ key: sheet, path: sheet });
  }
  if (room.idles?.sheet) out.push({ key: `idle:${room.id}`, path: room.idles.sheet });
  // Occlusion masks are keyed by their content path, like character sheets,
  // because the renderer asks for one by the string the plane used to name it.
  for (const plane of room.occlusionPlanes ?? []) out.push({ key: plane.mask, path: plane.mask });
  // Doc 22 item 9's per-state images, keyed by content path like the rest.
  for (const target of [...room.hotspots, ...room.exits]) {
    for (const shown of Object.values(target.states ?? {})) {
      if (shown.image) out.push({ key: shown.image, path: shown.image });
      // AND EVERY VISUAL-STATE VARIANT: the night board is an asset of the
      // room whether or not it is night. Loaded by its own path, as the day one is.
      for (const alt of Object.values(shown.imageByState ?? {})) out.push({ key: alt, path: alt });
    }
  }
  return out;
}

/**
 * REQUIRED is the smallest set that draws the opening frame correctly: the
 * room the game starts in, and everyone standing in it before the player is
 * asked for anything.
 *
 * "Everyone" was "the protagonist" and that was an assumption, not a fact. The
 * coach is staged in beat 2 and drew as a black rectangle beside him for the
 * second its frames took to arrive.
 *
 * Everything else waits. Other rooms are not on screen. Hob is placed in beat
 * 7, on the far side of the driver's whole conversation, so his 27 frames
 * blocking the first frame buy nothing. Item icons draw in a panel that is
 * hidden until the opening hands over control.
 *
 * A deferred frame asked for before it arrives draws the graybox placeholder
 * the renderer already falls back to when a texture is absent, which is a
 * visible stand-in rather than a substituted clip -- Q20's distinction, and
 * the reason that fallback exists.
 */
/** Doc 17 beat 11's wordmark. Named here and in Renderer, which draws it. */
const TITLE_LOGO = 'art/ui/title-logo.png';

export function planBoot(bundle: ContentBundle, opening: string = bundle.manifest.startRoom): BootPlan {
  const required = new Map<string, BootAsset>();
  const deferred = new Map<string, BootAsset>();

  // THE ROOM THE SESSION OPENS IN, which is not always the start room: a save,
  // a playtest fixture or a `?room=` warp opens somewhere else, and booting the
  // stage road and its coach for a player about to stand in the Nugget made
  // him wait for 47 MB he would never see -- and then for his own room, which
  // was file 581 in the deferred queue (Tyler, 2026-11-05: a black screen).
  const openingRoom = bundle.rooms.get(opening) ?? bundle.rooms.get(bundle.manifest.startRoom);
  const atStart = openingRoom?.id === bundle.manifest.startRoom;
  for (const asset of openingRoom ? roomImages(openingRoom) : []) required.set(asset.key, asset);

  // DOC 17 BEAT 11'S TITLE, deferred rather than required: it is wanted at the
  // very end of the opening, so making the first frame wait for it would delay
  // the thing the player is looking at for the sake of the thing they are not.
  // Its key is its path, which is what Renderer asks the sheet loader for.
  deferred.set(TITLE_LOGO, { key: TITLE_LOGO, path: TITLE_LOGO });
  // And the stamp that may come down on it (TitleFile.stamp; errata 259): with the title, never before the first frame.
  const stamp = bundle.title?.stamp?.sheet;
  if (stamp) deferred.set(stamp, { key: stamp, path: stamp });

  // The protagonist, and anyone else standing beside him before the player is
  // asked for anything -- plus every clip the staging NAMES for them, which is
  // derived rather than authored. `FIRST_FRAME_CLIPS` covers what can play
  // with nothing having happened; a staged chore is something that WILL play,
  // and the staging already says which and when.
  //
  // `pickup-low` stays deferred, correctly: beat 6 is on the far side of the
  // driver's whole conversation. And the idle-break argument is untouched,
  // because nothing stages an idle break -- it is a thing that happens when
  // nothing else is.
  const staged = atStart ? firstFrameStaging(bundle) : new Map<string, Set<string>>();
  const cast = new Map<string, Set<string>>([[bundle.actor.id, new Set()], ...staged]);
  for (const [who, extra] of cast) {
    const record = bundle.actors.get(who);
    if (!record) continue;
    for (const clip of record.clips) {
      if (!FIRST_FRAME_CLIPS.includes(clip.id) && !extra.has(clip.id)) continue;
      for (const frame of clip.frames) required.set(frame, { key: frame, path: frame });
    }
  }

  // A HEAD OVERLAY IS REQUIRED IF ITS BODY IS. The driver rides in on the
  // coach in beat 2; a head that arrives late is a stagecoach whose driver
  // appears a second after the coach does, which is worse than one who was
  // never drawn -- the second reads as unfinished and the first as broken.
  //
  // Every state, not just the default: they swap on a spoken line, which is
  // beat 3, and a state fetched at the moment it is first needed is a state
  // that is not there when it is needed.
  for (const overlay of bundle.overlays.values()) {
    if (!cast.has(overlay.over)) continue;
    for (const state of Object.values(overlay.states)) {
      required.set(state.image, { key: state.image, path: state.image });
    }
  }

  const later = (asset: BootAsset) => {
    if (!required.has(asset.key)) deferred.set(asset.key, asset);
  };
  for (const room of bundle.rooms.values()) {
    for (const asset of roomImages(room)) later(asset);
  }
  for (const record of bundle.actors.values()) {
    for (const clip of record.clips) {
      for (const frame of clip.frames) later({ key: frame, path: frame });
    }
  }
  // AMBIENT SHEETS ARE REQUIRED, NOT DEFERRED, AND THE ARITHMETIC SETTLES IT.
  // Deferred, they sat at the back of a 206-file queue behind roughly two
  // hundred actor frames, so a room's people did not appear for tens of
  // seconds after arriving in it -- and on a `?room=` warp, which skips the
  // opening entirely, the street was simply empty. It looked like a content
  // fault and was a queue position.
  //
  // Every ambient sheet in the game is 206 KB against an art tree of 86 MB.
  // That is a rounding error paid once at boot to make every populated room
  // populated the moment it is entered.
  for (const npc of bundle.ambient.values()) {
    // A CHARACTER'S OWN SHEET, AND EVERY PER-ROOM SHEET THAT REPLACES IT.
    // Phase 2A recast Main Street's three humans against the accepted
    // candidate plate and left the shipping street its original art, so one
    // character has two sheets and only one of them is on the file's own
    // `sprite`. Boot has to carry both, or entering the room the placement
    // belongs to draws the graybox and nothing says why.
    const sprites = [npc.sprite,
      ...Object.values(npc.placements ?? {}).map((placed) => placed.sprite),
      // AND A SHEET DRAWN WHILE A CONDITION HOLDS (spriteWhen, errata 197): Fanshawe turned to his guest.
      ...(npc.spriteWhen ?? []).map((variant) => variant.sprite.sheet ? { ...npc.sprite!, ...variant.sprite } : undefined)];
    for (const sprite of sprites) {
      if (!sprite) continue;
      required.set(sprite.sheet, { key: sprite.sheet, path: sprite.sheet });
      // A prop sheet is a few hundred bytes and belongs with the figure it sits beside.
      for (const prop of sprite.props ?? []) required.set(prop.sheet, { key: prop.sheet, path: prop.sheet });
    }
    // AND HIS WALK OUT (AmbientFile.exit). The walker is drawn the moment his
    // condition stops holding, with no time for a deferred queue to reach
    // it; left off this list, the first walk-out's proof showed the man standing
    // at the deal's last line and gone the next frame, the thing the walk exists to
    // prevent, because his walk sheet had never been asked for.
    if (npc.exit) required.set(npc.exit.sheet, { key: npc.exit.sheet, path: npc.exit.sheet });
    // AND HIS WALK IN (AmbientFile.arrive), for the same reason: he is walking the moment his condition holds. Left
    // off, the press's replay drew nothing where the editor should have been walking (errata 253).
    if (npc.arrive?.sheet) required.set(npc.arrive.sheet, { key: npc.arrive.sheet, path: npc.arrive.sheet });
    // And the door he goes out by, open: drawn the moment he nears it.
    if (npc.exit?.door) required.set(npc.exit.door.sheet, { key: npc.exit.door.sheet, path: npc.exit.door.sheet });
    // AND HIS LOOP (AmbientFile.loop): a walker is drawn walking from the first
    // frame in his room, so his walk sheet is wanted as the figure's is.
    if (npc.loop) required.set(npc.loop.sheet, { key: npc.loop.sheet, path: npc.loop.sheet });
    if (npc.rounds) required.set(npc.rounds.sheet, { key: npc.rounds.sheet, path: npc.rounds.sheet });
  }
  for (const overlay of bundle.overlays.values()) {
    for (const state of Object.values(overlay.states)) {
      later({ key: state.image, path: state.image });
    }
  }
  // THE ITEM ICONS ARE REQUIRED. Deferred, a 1 KB sheet sat behind some two
  // hundred actor frames, and a game started from a save or a playtest
  // fixture -- inventory full from the first frame -- drew every item as its
  // fallback label box until the queue reached it: on a phone, three boxes
  // reading "THE" (Tyler, Room 4's fixture, 2026-11-01).
  // And the panel's own picture (errata 407), which is on screen the moment there is a panel.
  const skin = bundle.panel.skin?.sheet;
  if (skin) required.set(skin, { key: skin, path: skin });
  required.set(bundle.itemIcons.sheet, { key: bundle.itemIcons.sheet, path: bundle.itemIcons.sheet });
  // DEFERRED, because nobody carries a lamp in the first frame. Hob is placed
  // at beat 7 and the pool simply does not draw until its sprite arrives --
  // which is the right failure for a light: the road is unlit for a moment
  // rather than a black square appearing where the glow should be.
  if (bundle.carriedLight) {
    later({ key: bundle.carriedLight.sprite, path: bundle.carriedLight.sprite });
  }

  return { required: [...required.values()], deferred: [...deferred.values()] };
}

/**
 * WHAT A ROOM NEEDS NEAR IT, IN THE ORDER IT NEEDS IT.
 *
 * Everything boot did not wait for used to be queued at once, the whole game
 * -- 263 files, 141 MB, and growing by a room's worth with every room built --
 * in no order at all. On a Chromebook the room the player had just warped to
 * drew black until its plate came up in that queue, and every plate in the
 * game then sat in graphics memory at once (Tyler, 2026-11-05: "I'm just
 * getting a black screen").
 *
 * So the scene loads by room. On every entry it asks for this list -- the room
 * itself first, then whoever stands in it, then the rooms its exits lead to
 * -- and lets go of the room art that has fallen out of it. The protagonist,
 * the lamp and the title belong everywhere and are always on it, so they are
 * never let go.
 *
 * `tools/check-boot-assets.mjs` asserts that every deferred asset is on this
 * list for SOME room: an asset that no room ever asks for is the
 * declared-and-never-loaded category again, one level up.
 */
/**
 * WHAT ONE ROOM NEEDS TO BE SEEN WHOLE (errata 157): its own pictures, its
 * cast's frames and the player's -- not its neighbours'. A room is not shown
 * until every one of these has arrived (or failed), so it never appears in
 * pieces, which is what Tyler saw on the way out of the title.
 */
export function planRoom(bundle: ContentBundle, roomId: string): BootAsset[] {
  const out = new Map<string, BootAsset>();
  const here = bundle.rooms.get(roomId);
  if (here) {
    for (const asset of roomImages(here)) if (!out.has(asset.key)) out.set(asset.key, asset);
    for (const id of castOf(bundle, here)) for (const asset of actorFrames(bundle, id)) if (!out.has(asset.key)) out.set(asset.key, asset);
  }
  for (const asset of actorFrames(bundle, bundle.actor.id)) if (!out.has(asset.key)) out.set(asset.key, asset);
  return [...out.values()];
}

/**
 * THE ROOMS A ROOM HANDS ON TO WITHOUT AN EXIT: a `goto` in its own file (the
 * funeral into the coffin, the registrar's filing into the dawn) or in an item
 * pair used in it (the fork on Grievance, the ride to the Gulch). Read from
 * the data, as `castOf` is. They are next door as surely as an exit's room is,
 * and were never asked for until the player was already standing in them: the
 * full playthrough in the real build (2026-11-09) drew the Washout without its
 * signpost on arrival.
 */
export function gotoRooms(bundle: ContentBundle, roomId: string): string[] {
  const here = bundle.rooms.get(roomId);
  if (!here) return [];
  const text = JSON.stringify(here)
    + JSON.stringify((bundle.combinations?.pairs ?? []).filter((pair) => pair.room === roomId));
  const out = new Set<string>();
  for (const match of text.matchAll(/"goto":"([^"]+)"/g)) {
    const to = match[1]!;
    if (to !== roomId && bundle.rooms.has(to)) out.add(to);
  }
  return [...out];
}

/**
 * `heading`: a room the player has already chosen and is on his way to -- the
 * town map's place, clicked, while the map's Thad walks the roads there
 * (errata 163). The map has no exits, so nothing on it was next door, and every
 * room reached by the map was first asked for on arrival and drawn in pieces
 * (the full playthrough, 2026-11-09: the Claims Road's cabin, Prosperity's
 * stake, Pratt's sign). The walk is seconds long; the room is fetched during it.
 */
export function planNear(bundle: ContentBundle, roomId: string, heading: string | null = null): BootAsset[] {
  const out = new Map<string, BootAsset>();
  const add = (asset: BootAsset) => { if (!out.has(asset.key)) out.set(asset.key, asset); };
  const here = bundle.rooms.get(roomId);
  const neighbours = [...new Set([
    ...(heading ? [heading] : []),
    ...(here?.exits ?? []).map((exit) => exit.to),
    ...gotoRooms(bundle, roomId),
  ])]
    .filter((id) => id !== roomId)
    .map((id) => bundle.rooms.get(id))
    .filter((room): room is RoomFile => room !== undefined);

  const withCast = (room: RoomFile) => {
    for (const asset of roomImages(room)) add(asset);
    for (const id of castOf(bundle, room)) actorFrames(bundle, id).forEach(add);
  };
  if (here) withCast(here);
  for (const asset of actorFrames(bundle, bundle.actor.id)) add(asset);
  for (const room of neighbours) withCast(room);
  // ERRATA 417: the close-ups drawn for lines said here and next door, after the rooms themselves. Not in `planRoom`:
  // a room is never held black for a picture that may be hours of play away, and a line without its picture is said.
  for (const room of here ? [here, ...neighbours] : neighbours) {
    for (const one of bundle.closeups ?? []) if (one.room === room.id) for (const path of closeupImages(one)) add({ key: path, path });
  }
  add({ key: TITLE_LOGO, path: TITLE_LOGO });
  const stamp = bundle.title?.stamp?.sheet;
  if (stamp) add({ key: stamp, path: stamp });
  if (bundle.carriedLight) add({ key: bundle.carriedLight.sprite, path: bundle.carriedLight.sprite });
  return [...out.values()];
}

/**
 * WHAT IS KEPT WHILE THE GAME CUTS AWAY (errata 242): the room cut to and its neighbours, as ever, AND the room he
 * is standing in. A cut-away used to ask only for the first, so the room he had not left fell off the list and was
 * let go, and was fetched all over again on the way back -- and where the fetch ran past the black's limit, it came
 * back in pieces (the whole game played, 2026-11-09: two props drawn a moment late, each straight after
 * a cut-away). `home` is null when the game is not cut away, and this is then `planNear`.
 */
export function planCut(bundle: ContentBundle, roomId: string, home: string | null, heading: string | null = null): BootAsset[] {
  const out = new Map<string, BootAsset>();
  for (const asset of planNear(bundle, roomId, heading)) if (!out.has(asset.key)) out.set(asset.key, asset);
  if (home && home !== roomId) for (const asset of planRoom(bundle, home)) if (!out.has(asset.key)) out.set(asset.key, asset);
  return [...out.values()];
}

/** Every frame of one actor, and every state of a head drawn over him. */
function actorFrames(bundle: ContentBundle, actorId: string): BootAsset[] {
  const out: BootAsset[] = [];
  for (const clip of bundle.actors.get(actorId)?.clips ?? []) {
    for (const frame of clip.frames) out.push({ key: frame, path: frame });
  }
  for (const overlay of bundle.overlays.values()) {
    if (overlay.over !== actorId) continue;
    for (const state of Object.values(overlay.states)) out.push({ key: state.image, path: state.image });
  }
  return out;
}

/**
 * The actors a room puts on screen, other than the protagonist: any actor the
 * room's own file names, and, for the start room, anyone its opening stages.
 * Read from the data rather than listed, so a new actor staged in a new room
 * is loaded there without anyone remembering to say so.
 */
function castOf(bundle: ContentBundle, room: RoomFile): string[] {
  const text = JSON.stringify(room);
  const opening = room.id === bundle.manifest.startRoom && bundle.manifest.openingSequence
    ? JSON.stringify(bundle.sequences.get(bundle.manifest.openingSequence) ?? {}) : '';
  return [...bundle.actors.keys()].filter((id) => id !== bundle.actor.id
    && (text.includes(`"${id}"`) || opening.includes(`"${id}"`)));
}
