#!/usr/bin/env node
/**
 * DOC 46'S ROOM COMPILER. Reads what the writing passes already produced and
 * emits a room's content file, so a line exists in exactly one place: the
 * document a person wrote it in.
 *
 *   doc 05   the hotspot roster, LOOK and LISTEN, act variants (Part Two-B)
 *   doc 13   Room 2's verb overrides and repeat variants (doc 49 for others)
 *   doc 49   every other room's wrong-answer layer
 *   the annotation   every rect, the walk box, the depth samples, the arrival
 *
 * THE THREE RULES, INHERITED FROM extract-content.mjs AND NOT NEGOTIABLE:
 *
 * 1. THE WORDS STAY IN THE DOCS. This file contains no line of the fiction and
 *    never will. It carries text; it does not hold it.
 * 2. REFUSE LOUDLY, NEVER GUESS. A hotspot doc 05 names but the annotation has
 *    no rect for is a build failure naming the hotspot. An annotation rect for
 *    a hotspot doc 05 never wrote is the same. The alternative -- inferring --
 *    is how a wrong line ships.
 * 3. THE OUTPUT SAYS IT IS GENERATED, so nobody edits it and loses the edit on
 *    the next run.
 *
 * Usage: node tools/compile-room.mjs <room number> [--write|--check]
 * Without --write it prints a reconciliation against the live file and touches
 * nothing, which is how it was built and how it should be run first. --check
 * is the registered-generator mode: build, compare, print `stale: <path>` and
 * exit non-zero, never write.
 *
 * IT IS NOT THE ONLY WRITER OF ITS OUTPUT. `extract-content.mjs` carries doc
 * 14's assay-office exit into the same room file, and the two compose because
 * each preserves what it does not own -- and because they serialise the same
 * way, which is a fact this file has to keep true rather than one it can
 * assume. See the write at the bottom.
 */
import { readFileSync, writeFileSync, existsSync, readdirSync } from 'node:fs';
import { roomWidth } from './lib/content.mjs';

const room = process.argv[2];
// --check OUTRANKS --write, so the registered command can carry both. It is
// how `check-generated` runs every generator: it appends --check to whatever
// the registration says, and a tool that wrote anyway would make a validation
// pass unsafe to run on a dirty branch.
const CHECKING = process.argv.includes('--check');
const WRITE = process.argv.includes('--write') && !CHECKING;
if (!room) {
  console.error('usage: compile-room.mjs <room number> [--write|--check]');
  process.exit(2);
}

const read = (p) => (existsSync(p) ? readFileSync(p, 'utf8') : '');
const fail = (msg) => { console.error(`\ncompile-room ${room}: ${msg}\n`); process.exit(1); };

/**
 * The content file the manifest already loads for this room id.
 *
 * REFUSES RATHER THAN GUESSES. A room the manifest does not list is one the
 * engine will not load, so compiling to a slugged filename beside it would
 * produce a file that passes every check and is read by nothing -- R5l, the
 * shape this project keeps finding. The refusal says to add it to the
 * manifest, which is a decision somebody makes once.
 */
function roomFileFor(id) {
  if (!id) {
    fail('the annotation declares no `room` id, so there is nothing to compile it into.');
  }
  const manifest = JSON.parse(read('content/manifest.json'));
  const found = manifest.rooms.find((path) => JSON.parse(read(path) || '{}').id === id);
  if (!found) {
    fail(`the annotation is for room "${id}" and content/manifest.json loads no room with `
      + `that id. Add its file to the manifest first: a room the engine does not load is a `
      + `room every check will happily validate and nobody will ever see.`);
  }
  return found;
}

/** A doc's section for one room: its heading to the next room heading. */
function section(text, n) {
  const m = new RegExp(`^## ROOM ${n}\\b[^\\n]*$`, 'mi').exec(text);
  if (!m) return '';
  const rest = text.slice(m.index + m[0].length);
  const next = /^## ROOM \d/mi.exec(rest);
  return next ? rest.slice(0, next.index) : rest;
}

const VERBS = {
  'LOOK': 'LOOK_AT', 'LOOK AT': 'LOOK_AT', 'LISTEN': 'LISTEN_TO', 'LISTEN TO': 'LISTEN_TO',
  'PICK UP': 'PICK_UP', 'TALK TO': 'TALK_TO', 'USE': 'USE', 'OPEN': 'OPEN',
  'CLOSE': 'CLOSE', 'PUSH': 'PUSH', 'PULL': 'PULL',
};

/** Doc 05: bolded name, then quoted LOOK/LISTEN lines. */
function examineLayer(body) {
  const out = new Map();
  const blocks = body.split(/^\*\*/m).slice(1);
  for (const b of blocks) {
    const name = b.slice(0, b.indexOf('**')).trim();
    if (!name) continue;
    const entry = { name, responses: {} };
    for (const m of b.matchAll(/^>\s*\*\*(LOOK|LISTEN):\*\*\s*"([\s\S]*?)"\s*$/gm)) {
      entry.responses[VERBS[m[1]]] = [{ say: m[2].replace(/\s*\n\s*/g, ' ') }];
    }
    // A LINE MAY SIT ON THE LINE BELOW ITS MARKER. Doc 05 writes THE
    // HANDBILL's LOOK as `> **LOOK:** *(full text)*` with the rules quoted
    // underneath, because it is long enough to want its own line. The pattern
    // above requires the quote on the marker's own line, so the handbill
    // compiled with a LISTEN and no LOOK -- the one hotspot in Room 3 that
    // doc 02 calls critical, silent on the verb that matters.
    for (const m of b.matchAll(
      /^>\s*\*\*(LOOK|LISTEN):\*\*\s*\*\([^)]*\)\*\s*\n>\s*"([\s\S]*?)"\s*$/gm)) {
      const verb = VERBS[m[1]];
      if (!entry.responses[verb]) {
        entry.responses[verb] = [{ say: m[2].replace(/\s*\n\s*/g, ' ') }];
      }
    }
    if (Object.keys(entry.responses).length) out.set(name, entry);
  }
  return out;
}

/** Doc 13/49: `> VERB — "line"` or `**NAME** · VERB — "line"`. */
function verbOverrides(text) {
  const out = new Map();
  let current = null;
  for (const line of text.split('\n')) {
    const head = /^\*\*([^*]+)\*\*\s*$/.exec(line);
    if (head) { current = head[1].trim(); continue; }
    const inline = /^\*\*([^*]+)\*\*\s*·\s*([A-Z_]+)\s*—\s*"([\s\S]*?)"/.exec(line);
    if (inline) {
      const verb = inline[2];
      if (!out.has(inline[1].trim())) out.set(inline[1].trim(), {});
      out.get(inline[1].trim())[verb] = inline[3];
      continue;
    }
    // Doc 25's form: a quoted line naming the subject, then one or more
    // `VERB — "line"` pairs separated by ` · `.
    const quotedInline = /^>\s*\*\*([^*]+)\*\*\s*·\s*(.+)$/.exec(line);
    if (quotedInline) {
      const name = quotedInline[1].trim();
      for (const pair of quotedInline[2].split(' · ')) {
        const split = /^(PICK UP|TALK TO|LOOK AT|LISTEN TO|USE|OPEN|CLOSE|PUSH|PULL)\s*—\s*"([\s\S]*?)"\s*$/.exec(pair.trim());
        if (!split) continue;
        if (!out.has(name)) out.set(name, {});
        out.get(name)[VERBS[split[1]]] = split[2];
      }
      continue;
    }
    const row = /^>\s*(PICK UP|TALK TO|LOOK AT|LISTEN TO|USE|OPEN|CLOSE|PUSH|PULL)\s*—\s*"([\s\S]*?)"/.exec(line);
    if (row && current) {
      if (!out.has(current)) out.set(current, {});
      out.get(current)[VERBS[row[1]]] = row[2];
    }
  }
  return out;
}

/**
 * Doc 13 Part Three: `**LOOK** — 1 ... · 2 "x" · 3 "y"`.
 *
 * VARIANT 1 IS THE FIRST LOOK, NOT A REPEAT, and it is numbered alongside the
 * repeats because a reader counting clicks does not care where the engine
 * keeps them. Doc 13 writes it two ways: `1 *(existing)*` when doc 05 already
 * has it, and spelled out when doc 13 is REPLACING it -- which THE MUD says in
 * as many words, "Reordered — supersedes doc 05's Room 2 mud entry", because
 * doc 05's Room 2 mud opens "The same mud" and Main Street may now be the
 * first mud a player sees.
 *
 * READING ALL THREE AS REPEATS PUT THE SECOND CLICK'S LINE ON THE FIRST. The
 * old parser took every quoted string in the row and left the base line as doc
 * 05's, so THE MUD answered a first look with "The same mud. I have begun to
 * recognise individual portions of it." -- about mud he had not yet seen --
 * and the joke, which is that the second look is wearier than the first,
 * played backwards. No line was missing. Every one was present, in the wrong
 * order, which is the failure this project keeps saying is the expensive one.
 *
 * Returns `{ first, rest }` per verb: `first` is variant 1's text when it was
 * spelled out and null when it was `*(existing)*`, `rest` is variants 2..N.
 */
function repeatVariants(text) {
  const out = new Map();
  // FOUND BY ITS HEADING, NOT ITS NUMBER. Doc 13 puts repeat variants in PART
  // THREE and doc 16 puts them in PART TWO, because the two documents have
  // different things to say and numbered their sections independently.
  // Hardcoding the number meant Room 3's twenty repeat lines were read as
  // object overrides or not at all.
  const heading = /^#\s+PART [A-Z]+\s*—\s*REPEAT VARIANTS.*$/mi.exec(text);
  const from = heading ? heading.index : text.indexOf('# PART THREE');
  const after = text.slice(from + 1).search(/^#\s+PART /mi);
  const part = after < 0 ? text.slice(from) : text.slice(from, from + 1 + after);
  let current = null;
  for (const line of part.split('\n')) {
    const head = /^##\s+(.+?)\s*$/.exec(line);
    if (head) { current = head[1].trim(); continue; }
    // The dash is optional: doc 13 writes `**LOOK** — 2 "..."` and doc 16
    // writes `**LOOK** 2 "..."`. Requiring it dropped every one of Room 3's
    // twenty repeat lines on the floor, and the content check caught it as
    // "20 lines, not yet in /docs" -- which was wrong about the cause. They
    // were in the docs. They were unreadable to this.
    const row = /^\*\*(LOOK|LISTEN)\*\*\s*(?:—\s*)?(.+)$/.exec(line);
    if (!row || !current) continue;
    // Numbered, so variant 1 is identifiable whichever form it took. Splitting
    // on the separator would break on a line containing one.
    const numbered = [...row[2].matchAll(/(\d+)\s*(?:"([^"]*)"|\*\(existing\)\*)/g)]
      .map((m) => ({ n: Number(m[1]), say: m[2] ?? null }));
    if (!numbered.length) continue;
    if (!out.has(current)) out.set(current, {});
    out.get(current)[VERBS[row[1]]] = {
      first: numbered.find((v) => v.n === 1)?.say ?? null,
      rest: numbered.filter((v) => v.n > 1).map((v) => v.say).filter((say) => say !== null),
    };
  }
  return out;
}

/**
 * Hotspots a room document writes IN FULL, which doc 05 only names.
 *
 * repeatVariants reads from `# PART THREE` and wants `**LOOK** — 1 "..."`,
 * because its job is variants for hotspots doc 05 has already written. Doc
 * 16's PART ONE is a different thing in a different shape -- `**LOOK** 1
 * "..." · 2 "..."` -- and is where Room 3's six unwritten hotspots and THE
 * HAND OF CARDS actually live. Parsed here rather than by loosening that
 * function, because the two sections mean different things: one completes doc
 * 05, the other decorates it.
 */
function roomDocHotspots(text) {
  const out = new Map();
  // DOC 25's SHAPE: `# ROOM N · NAME`, then `### THE THING` blocks whose
  // LOOK and LISTEN runs are numbered `1 "..." · 2 "..." · 3 "..."`, and a
  // `## Repeat variants` block of `**THE THING** — LOOK 2 "..." | LISTEN 2
  // "..."` for the subjects doc 05 already wrote variant 1 of. Read only the
  // section for THIS room; Room 7 shares the file.
  const ranged = new RegExp(`^# ROOM ${room} · `, 'm').exec(text);
  if (ranged) {
    const rest = text.slice(ranged.index + ranged[0].length);
    const next = /^# ROOM \d+ · /m.exec(rest);
    const body = next ? rest.slice(0, next.index) : rest;
    let current = null;
    for (const line of body.split('\n')) {
      const head = /^###\s+(.+?)\s*$/.exec(line);
      if (head) { current = head[1].trim(); continue; }
      // ANY OTHER HEADING OR BOLD SUBJECT LINE ENDS THE CURRENT SUBJECT. The
      // exits block writes `**THE RECORDS ROOM DOOR → Room 6**` and then its
      // own LOOK and LISTEN runs; without this reset those runs landed on the
      // last ### subject, and THE STOVE compiled with the back door's lines.
      if (/^##\s/.test(line) || /^\*\*[^*]+\*\*\s*$/.test(line)) { current = null; continue; }
      const row = /^\*\*(LOOK|LISTEN)\*\*\s+(.+)$/.exec(line);
      if (row && current) {
        const numbered = [...row[2].matchAll(/(\d+)\s*"([^"]*)"/g)]
          .map((m) => ({ n: Number(m[1]), say: m[2] }));
        if (!numbered.length) continue;
        if (!out.has(current)) out.set(current, {});
        out.get(current)[VERBS[row[1]]] = {
          first: numbered.find((v) => v.n === 1)?.say ?? null,
          rest: numbered.filter((v) => v.n > 1).map((v) => v.say),
        };
        continue;
      }
      // Repeat lines for doc 05's own subjects: variant 1 is doc 05's.
      const repeat = /^\*\*(.+?)\*\* — LOOK (.+?) \| LISTEN (.+?)$/.exec(line);
      if (repeat) {
        const name = repeat[1].trim();
        if (!out.has(name)) out.set(name, {});
        for (const [verb, run] of [['LOOK', repeat[2]], ['LISTEN', repeat[3]]]) {
          const numbered = [...run.matchAll(/(\d+)\s*"([^"]*)"/g)]
            .map((m) => ({ n: Number(m[1]), say: m[2] }));
          out.get(name)[VERBS[verb]] = { first: null, rest: numbered.filter((v) => v.n > 1).map((v) => v.say) };
        }
      }
    }
    return out;
  }
  const start = text.indexOf('# PART ONE');
  if (start < 0) return out;
  const end = text.indexOf('# PART TWO');
  let current = null;
  for (const line of text.slice(start, end < 0 ? undefined : end).split('\n')) {
    const head = /^##\s+(THE [A-Z' ]+?)(?:\s*\*|\s*$)/.exec(line);
    if (head) { current = head[1].trim(); continue; }
    const row = /^\*\*(LOOK|LISTEN)\*\*\s+(.+)$/.exec(line);
    if (!row || !current) continue;
    const numbered = [...row[2].matchAll(/(\d+)\s*"([^"]*)"/g)]
      .map((m) => ({ n: Number(m[1]), say: m[2] }));
    if (!numbered.length) continue;
    if (!out.has(current)) out.set(current, {});
    out.get(current)[VERBS[row[1]]] = {
      first: numbered.find((v) => v.n === 1)?.say ?? null,
      rest: numbered.filter((v) => v.n > 1).map((v) => v.say),
    };
  }
  return out;
}

/**
 * A ROOM DOC'S EXITS. Doc 16's PART FOUR writes `## THE FRONT DOORS → Room 2`
 * and then the same numbered LOOK and LISTEN runs its hotspots use. Nothing
 * read them: exits passed through the compiler from the live file untouched,
 * so the Nugget's front doors kept saying "Daylight past them" a day after
 * Tyler reworded the line in the document (doc 36 Q26, Q115). The words stay
 * in the doc; the exit carries them from here.
 */
function roomDocExits(text) {
  const out = new Map();
  const start = text.indexOf('# PART FOUR');
  if (start < 0) return out;
  let current = null;
  for (const line of text.slice(start).split('\n')) {
    if (/^# /.test(line) && !/^# PART FOUR/.test(line)) break;
    const head = /^##\s+(THE [A-Z' ]+?)\s*(?:→|->)\s*Room\s+\d+\s*$/.exec(line);
    if (head) { current = head[1].trim(); continue; }
    if (/^##\s/.test(line)) { current = null; continue; }
    // AND ITS OVERRIDES. Doc 16 writes them as `> BACK ROOM DOOR · PUSH — "..."`
    // under the exit's own heading. Nothing read them either, so the door's
    // PUSH kept the live file's words after the doc was rewritten (errata 100's
    // Room 3 pass). A row with no quoted line -- `OPEN — *(walks through)*` --
    // is staging, not words, and is left as it was.
    const override = /^>\s*[^·]+·.*?\b(OPEN|CLOSE|PUSH|PULL|USE|PICK UP|TALK TO)\s+—\s+"([^"]*)"\s*$/.exec(line);
    if (override && current) {
      if (!out.has(current)) out.set(current, {});
      const entry = out.get(current);
      entry.overrides = { ...(entry.overrides ?? {}), [VERBS[override[1]]]: override[2] };
      continue;
    }
    const row = /^\*\*(LOOK|LISTEN)\*\*\s+(.+)$/.exec(line);
    if (!row || !current) continue;
    const numbered = [...row[2].matchAll(/(\d+)\s*"([^"]*)"/g)]
      .map((m) => ({ n: Number(m[1]), say: m[2] }));
    if (!numbered.length) continue;
    if (!out.has(current)) out.set(current, {});
    out.get(current)[VERBS[row[1]]] = {
      first: numbered.find((v) => v.n === 1)?.say ?? null,
      rest: numbered.filter((v) => v.n > 1).map((v) => v.say),
    };
  }
  return out;
}

/** How many lines a spoken block wraps to, at doc 30 section 5's block width. */
const GLYPH_W = 8 * 6;
const BLOCK = Math.round(1920 * (240 / 320));
function wraps(line) {
  let width = 0;
  let count = 1;
  for (const word of line.split(/\s+/)) {
    const add = (word.length + (width ? 1 : 0)) * GLYPH_W;
    if (width + add > BLOCK) { count += 1; width = word.length * GLYPH_W; }
    else width += add;
  }
  return count;
}

/**
 * DOC 30 SECTION 5, PERFORMED RATHER THAN ASKED FOR: "If wrapping would exceed
 * three lines, fail the content check and split the writing into two utterances
 * at a rhetorical break."
 *
 * The writing is not too wordy -- the median spoken line in the game is EIGHT
 * words. It is that sixty-one lines are ONE utterance where they should be two,
 * and every one has a period with a punchline after it. "Somebody carried this
 * here on purpose" lands twice as hard after a beat as it does trailing off the
 * end of a paragraph, and that beat is the rhythm the whole presentation is
 * borrowed from.
 *
 * The split changes NO WORDS: cut at the sentence break that leaves both halves
 * inside the ceiling, preferring the shortest tail, because the shortest tail
 * is the punchline. A line with no such break is left alone and REPORTED --
 * those want editing, which is a person's job.
 */
function splitUtterance(line) {
  if (wraps(line) <= 3) return null;
  // Never after a title (errata 319: the Clarion's "…in Mr." / "Sheng's window" was cut there, as two lines).
  const parts = line.split(/(?<=[.!?])\s+/).reduce((out, part) => {
    const last = out[out.length - 1];
    if (last !== undefined && /(?:^|\s)(?:Mr|Mrs|Ms|Dr|Rev|Col|Capt|Messrs|St|Jr|Sr)\.$/.test(last)) out[out.length - 1] = `${last} ${part}`;
    else out.push(part);
    return out;
  }, []);
  if (parts.length < 2) return null;
  let best = null;
  for (let i = 1; i < parts.length; i += 1) {
    const head = parts.slice(0, i).join(' ');
    const tail = parts.slice(i).join(' ');
    if (wraps(head) > 3 || wraps(tail) > 3) continue;
    const score = tail.split(/\s+/).length;
    if (!best || score < best.score) best = { head, tail, score };
  }
  return best ? { say: best.head, then: [best.tail] } : null;
}

/** A merged room's subjects in examineLayer's shape: variant 1 of each verb. */
// THE FACE HAS NO ITALIC. A document's `*Clarion*` is emphasis in prose; on
// screen the asterisks would be drawn. Dropped here, as the tree extractors drop
// it, and nowhere else: the merged file keeps the document's words exactly.
const plainLine = (line) => line.replace(/\*([^*\s][^*]*?)\*/g, '$1');
// A SUBJECT WRITTEN ONLY IN ONE ACT (Room 14's MY OWN PLOT, act "3-4", doc
// 05 Part Two-B with doc 54's repeats) has no lines of its own: its act's
// lines ARE its lines, and the act gates the hotspot (errata 87 E).
const actOnlyLines = (s) => (!s.LOOK_AT?.length && !s.LISTEN_TO?.length && s.acts?.length === 1 ? s.acts[0] : null);
function mergedSubjects(file) {
  const out = new Map();
  for (const s of file.subjects) {
    const own = actOnlyLines(s) ?? s;
    const responses = {};
    for (const verb of ['LOOK_AT', 'LISTEN_TO']) if (own[verb]?.length) responses[verb] = [{ say: plainLine(own[verb][0]) }];
    out.set(s.name, { name: s.name, responses, ...(own !== s ? { actOnly: own.act, fromActs: true } : {}) });
  }
  return out;
}
/** A merged room's repeats in repeatVariants' shape. */
function mergedRepeats(file) {
  const out = new Map();
  for (const s0 of file.subjects) {
    const s = actOnlyLines(s0) ?? s0;
    const verbs = {};
    for (const verb of ['LOOK_AT', 'LISTEN_TO']) {
      if (s[verb]?.length) verbs[verb] = { first: plainLine(s[verb][0]), rest: s[verb].slice(1).map(plainLine) };
    }
    out.set(s0.name, verbs);
  }
  return out;
}
/** A merged room's wrong-verb overrides in verbOverrides' shape. */
function mergedOverrides(file) {
  return new Map(file.subjects.filter((s) => s.overrides).map((s) => [s.name, { ...s.overrides }]));
}

let splits = 0;
const unsplit = [];

// ---- load ------------------------------------------------------------------
const examineWhole = read('docs/05-examine-layer.md');
// A ROOM WHOSE WRITING IS MERGED (errata 67, doc 54) READS IT FROM
// content/examine/room-NN.json -- tools/extract-examine.mjs's stitching of doc
// 05, the batch doc, the repeats and doc 49, in errata 67's order. Doc 55
// section 3 step 2: "the room's content/examine/room-NN.json already exists;
// wire it." The words stay where they are; this reads them from the one file
// that already assembled them, rather than assembling them a second way.
const MERGED_PATH = `content/examine/room-${String(room).padStart(2, '0')}.json`;
const MERGED = existsSync(MERGED_PATH) ? JSON.parse(read(MERGED_PATH)) : null;
const examine = MERGED ? '' : section(examineWhole, room);
if (!MERGED && !examine) fail('doc 05 has no scripted section. Run the writing pass first.');

// A ROOM'S OWN CONTENT DOCUMENT, WHERE ONE EXISTS. Room 3 had one -- doc 16,
// which completes doc 05's six unwritten hotspots and adds THE HAND OF CARDS
// -- and this map did not know it, so the compiler reported the six as
// missing and I wrote worse duplicates of finished lines into doc 05 rather
// than looking for the document that already had them.
//
// FOUND BY THE ROOM'S OWN NUMBER, NOT BY A TABLE OF TWO. `{2: ..., 3: ...}`
// answered for the only two rooms that had ever been compiled and returned
// `undefined` for every other, which then fell through to doc 49's section --
// silently, with the room's real content document sitting unread beside it.
// Doc 46's factory is meant to take a room number as a parameter; a two-entry
// literal is a parameter that has been answered in advance.
//
// The naming rule is the documents' own: `NN-room-NN-...`. Discovered by
// listing docs/ rather than by constructing a filename, so a document whose
// title nobody predicted is still found, and a room with none gets doc 49's
// section as it always did.
const ROOM_DOCS = readdirSync('docs')
  .filter((name) => {
    if (new RegExp(`^\\d+-room-0*${room}\\b`, 'i').test(name)) return true;
    // A DOCUMENT MAY COVER A RANGE: `25-rooms-05-07.md` holds Rooms 5 and 7
    // in full, under `# ROOM N ·` headings. The singular rule above could not
    // see it, so Room 5 compiled as though its four doc-25 hotspots were
    // never written, and the annotation's rects for them were "orphans".
    const range = /^\d+-rooms-0*(\d+)-0*(\d+)\b/i.exec(name);
    return Boolean(range) && Number(room) >= Number(range[1]) && Number(room) <= Number(range[2]);
  })
  .map((name) => `docs/${name}`)
  .sort();
// A ROOM MAY HAVE SEVERAL DOCUMENTS AND ONLY ONE OF THEM HOLDS ITS LINES.
// Room 2 has both `13-room-02-content` and `14-room-02-exits`, and taking the
// first alphabetically happens to be right -- which is luck, not a rule, and
// the next room to acquire a second document would find out the hard way.
// `-content` is the convention the documents already follow; anything else
// ambiguous is refused with both names rather than resolved by sorting.
const ROOM_DOC = ROOM_DOCS.find((path) => /-content\.md$/.test(path))
  ?? (ROOM_DOCS.length <= 1 ? ROOM_DOCS[0] : undefined);
if (ROOM_DOCS.length > 1 && !ROOM_DOC) {
  fail(`several documents name room ${room} and none is a "-content" one: `
    + `${ROOM_DOCS.join(', ')}. Which holds its written lines is a fact about the writing, `
    + 'not something a sort order should decide.');
}
// A RANGE DOCUMENT IS READ FOR THIS ROOM ONLY. `25-rooms-05-07.md` holds
// Room 7's hotspots, overrides and repeats under their own `# ROOM 7 ·`
// heading; parsed whole, Room 7's THE LEDGER and THE COUNTER would arrive in
// Room 5's override table and be reported as lines doc 05 never names.
const ROOM_DOC_IS_RANGE = Boolean(ROOM_DOC) && /-rooms-\d+-\d+\.md$/.test(ROOM_DOC);
const ROOM_DOC_TEXT = !ROOM_DOC ? '' : !ROOM_DOC_IS_RANGE ? read(ROOM_DOC) : (() => {
  const whole = read(ROOM_DOC);
  const at = new RegExp(`^# ROOM ${room} · `, 'm').exec(whole);
  // A MERGED ROOM (doc 54) carries its writing in content/examine/room-NN.json,
  // so a range document with no section for it has nothing to give it: Room 6
  // sits in doc 25's 05-07 range and doc 25 writes only Room 5's door to it.
  if (!at && MERGED) return '';
  if (!at) fail(`${ROOM_DOC} covers this room's number range and has no "# ROOM ${room} ·" heading`);
  const rest = whole.slice(at.index);
  const next = /^# ROOM \d+ · /m.exec(rest.slice(at[0].length));
  return next ? rest.slice(0, at[0].length + next.index) : rest;
})();
// A range room doc (doc 25) carries no wrong-answer layer of its own; doc
// 49's section for the room is that layer, exactly as for a room with no
// document at all. A dedicated room doc (doc 13, doc 16) carries its own.
const wrongDoc = ROOM_DOC && !ROOM_DOC_IS_RANGE
  ? ROOM_DOC_TEXT : section(read('docs/49-wrong-answers.md'), room);
// TWO DIGITS, NOT ONE. `room-0${room}` cannot express room 13, and the rooms
// after 9 are most of the game.
// A CANDIDATE ROOM COMPILES FROM ITS OWN ANNOTATION. `--annotation <path>`
// names it; the docs are the same room's, the room id is the annotation's,
// and the manifest must list a room file with that id (the refusal below).
// This is how a replacement plate is played live, with its own geometry,
// beside the shipping room and without touching it (doc 36 Q116).
const annFlag = process.argv.indexOf('--annotation');
const annPath = annFlag > 0 && process.argv[annFlag + 1]
  ? process.argv[annFlag + 1]
  : `reference/room-${String(room).padStart(2, '0')}/annotation.json`;
if (!existsSync(annPath)) fail(`no annotation at ${annPath}. Run tools/annotate/room.html first.`);
const ann = JSON.parse(readFileSync(annPath, 'utf8'));

const hotspots = MERGED ? mergedSubjects(MERGED) : examineLayer(examine);
// A SUBJECT A LATER DOCUMENT REWROTE WHOLE. Doc 19 section 2 replaces doc 05's
// THE TWO LINES for Room 7 ("THE TWO LINES is rewritten and needs no
// figures"), three LOOK and three LISTEN on `> **LOOK** 1 "..." · 2 ...` lines.
// The annotation names the section (`supersededBy`), so the room says which
// document wins and the compiler reads the words from there; a name doc 05
// does not write, or a section with no such runs, is refused.
for (const [name, ref] of Object.entries(ann.supersededBy ?? {})) {
  if (!hotspots.has(name)) fail(`supersededBy names "${name}", which doc 05 does not write for this room`);
  const [path, heading] = ref.split('::');
  const text = read(path);
  const at = text.indexOf(heading);
  if (at < 0) fail(`supersededBy: ${path} has no section "${heading}"`);
  const rest = text.slice(at);
  const body = rest.slice(0, (/\n---\n|\n# /.exec(rest.slice(heading.length)) ?? { index: rest.length }).index + heading.length);
  const responses = {};
  for (const [label, verb] of [['LOOK', 'LOOK_AT'], ['LISTEN', 'LISTEN_TO']]) {
    const run = new RegExp(`\\*\\*${label}\\*\\* (.+)$`, 'm').exec(body);
    if (!run) fail(`supersededBy: ${ref} has no ${label} run for "${name}"`);
    const lines = [...run[1].matchAll(/\d "([^"]+)"/g)].map((m) => m[1]);
    responses[verb] = [lines.length > 1 ? { say: lines[0], repeat: lines.slice(1) } : { say: lines[0] }];
  }
  hotspots.set(name, { ...hotspots.get(name), responses, supersededBy: ref });
}
// DOC 05 NAMES A ROOM MORE THAN ONCE: its act-variant block, 1200 lines
// below the examine layer, repeats the heading and writes subjects `*(act:
// "2-4")*`. A subject that appears ONLY there is an act-gated hotspot; one
// that also appears above gains an act-gated variant, which is Part Two-B
// work this compiler does not yet do and says so.
const actSections = [];
{
  const re = new RegExp(`^## ROOM ${room}\\b[^\\n]*$`, 'mig');
  let m; let first = true;
  while ((m = re.exec(examineWhole))) {
    if (first) { first = false; continue; }
    const rest = examineWhole.slice(m.index + m[0].length);
    const next = /^## ROOM \d/mi.exec(rest);
    actSections.push(next ? rest.slice(0, next.index) : rest);
  }
}
// WHAT THE ROOM DOC WRITES IN FULL, read before the act block: a subject doc 05
// only NAMES in its roster ("THE COUNTER ... *(working script)*") and writes in
// its act block is still a subject the room has, once doc 25 writes its first
// line (doc 25's Newly written). One doc 25 writes only repeats for -- Room 5's
// QUEUE BENCH -- stays the act-only subject it was.
// Read after, Room 7's counter took its Act III line as its first LOOK.
const written = ROOM_DOC ? roomDocHotspots(ROOM_DOC_TEXT) : new Map();
const actOnly = new Map();
// ACT VARIANTS ON A SUBJECT THE ROOM ALREADY HAS (Part Two-B): THE PIANO's
// act 2 and act 4 lines, THE BAR's act 3. Compiled as guarded rules ahead of
// the subject's own, so the act's line answers in its act and the ordinary
// chain everywhere else. Name to [{ atLeast, atMost, act, responses }].
const actVariants = new Map();
const actSpan = (spec) => {
  const span = /^(\d)(?:-(\d))?$/.exec(String(spec));
  if (!span) fail(`act "${spec}" is not N or N-M`);
  return { atLeast: Number(span[1]), atMost: Number(span[2] ?? span[1]) };
};
// A MERGED SUBJECT'S OWN ACT LINES (doc 54's merge carries Part Two-B's lines
// in `acts`): guarded rules ahead of its chain, as an act block's are. Never
// read until Room 30, so THE SITE's Act IV line -- and Room 23's CLAIM MARKER
// and HOLE act lines -- compiled to nothing (errata 99 F).
for (const s of MERGED?.subjects ?? []) {
  if (!s.acts?.length || actOnlyLines(s)) continue;
  actVariants.set(s.name, s.acts.map((a) => {
    const responses = {};
    for (const verb of ['LOOK_AT', 'LISTEN_TO']) if (a[verb]?.length) responses[verb] = [{ say: plainLine(a[verb][0]) }];
    return { act: String(a.act), ...actSpan(a.act), responses };
  }));
}
for (const block of actSections) {
  for (let [name, entry] of examineLayer(block)) {
    const act = new RegExp(`\\*\\*${name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\*\\*\\s*\\*\\(act:\\s*"?([^)"]+)"?\\)\\*`).exec(block);
    const writtenWhole = Object.values(written.get(name) ?? {}).some((variants) => variants?.first);
    // Already read from its act block, repeats and all (actOnlyLines).
    if (hotspots.get(name)?.fromActs) continue;
    // A NAME DOC 54 MERGED INTO ANOTHER (errata 96 B): THE CLAIM MARKER (MINE)
    // "is this stake". Its act's lines are the merged subject's: read from the
    // merged subject's `acts` above when the merge carries them, folded onto it
    // under the merged name when it does not (errata 99 F).
    const mergedInto = MERGED?.subjects.find((one) => (one.aliases ?? []).includes(name));
    if (mergedInto) {
      if (mergedInto.acts?.length || actVariants.has(mergedInto.name)) continue;
      name = mergedInto.name;
    }
    if (hotspots.has(name) || writtenWhole || mergedInto) {
      // ONE ENTRY PER OCCURRENCE, NOT PER NAME. THE PIANO appears twice in
      // Room 3's block (acts 2 and 4); read by name, the second's lines
      // overwrote the first's under the first's act.
      if (actVariants.has(name)) continue;
      const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const heads = [...block.matchAll(new RegExp(`^\\*\\*${escaped}\\*\\*\\s*\\*\\(act:\\s*"?([^)"]+)"?\\)\\*.*$`, 'gm'))];
      if (!heads.length) fail(`doc 05 repeats "${name}" in an act block without an act`);
      actVariants.set(name, heads.map((head) => {
        const rest = block.slice(head.index + head[0].length);
        const end = /^\*\*[^*]+\*\*/m.exec(rest);
        const chunk = end ? rest.slice(0, end.index) : rest;
        const responses = {};
        for (const [label, verb] of [['LOOK', 'LOOK_AT'], ['LISTEN', 'LISTEN_TO']]) {
          const line = new RegExp(`^>\\s*\\*\\*${label}:\\*\\*\\s*"([\\s\\S]*?)"\\s*$`, 'm').exec(chunk);
          if (line) responses[verb] = [{ say: line[1] }];
        }
        return { act: head[1], ...actSpan(head[1]), responses };
      }));
      continue;
    }
    hotspots.set(name, { ...entry, actOnly: act?.[1] ?? null });
    actOnly.set(name, act?.[1] ?? null);
  }
}

const overrides = MERGED ? mergedOverrides(MERGED) : verbOverrides(wrongDoc);
const repeats = MERGED ? mergedRepeats(MERGED) : repeatVariants(wrongDoc);

// A ROOM DOCUMENT MAY WRITE HOTSPOTS DOC 05 ONLY NAMES. Doc 05 lists Room 3's
// six unwritten ones on a single line and says the full lines live elsewhere;
// doc 16 is elsewhere, and adds THE HAND OF CARDS besides. Reconciling rects
// against doc 05 alone therefore called nine of Room 3's twelve orphans.
//
// The room doc supplies a name and the lines; doc 05 stays the authority for
// any hotspot it writes in full, which is why these are added rather than
// merged over.
if (ROOM_DOC) {
  for (const line of ROOM_DOC_TEXT.split('\n')) {
    const heading = /^##\s+(THE [A-Z' ]+?)(?:\s*\*|\s*$)/.exec(line)
      ?? /^###\s+([A-Z][A-Z' ]+?)\s*$/.exec(line);
    if (heading && !hotspots.has(heading[1].trim())) {
      // Its LINES come from the room doc too. repeatVariants has already
      // parsed them: variant 1 is what he says the first time, the rest are
      // what he says on looking again.
      const name = heading[1].trim();
      const parsed = written.get(name) ?? {};
      const responses = {};
      for (const [verb, variants] of Object.entries(parsed)) {
        if (!variants.first) continue;
        responses[verb] = variants.rest.length
          ? [{ say: variants.first, repeat: variants.rest }]
          : [{ say: variants.first }];
      }
      if (Object.keys(responses).length) hotspots.set(name, { responses, fromRoomDoc: true });
    }
  }
}
// A ROOM DOC MAY CARRY OVERRIDES TOO (doc 25's `## Overrides`), on top of doc
// 49's. Merged per verb; a verb both write is a conflict and says so.
if (ROOM_DOC) {
  // A ROOM DOC SHORTENS NAMES THE WAY PEOPLE DO -- THE CERTIFICATE for THE
  // CERTIFICATE ON THE WALL -- and the extractor already tolerates a UNIQUE
  // prefix. A prefix matching two subjects is refused by name.
  //
  // AND IT DROPS THE ARTICLE. Doc 16 writes `**PIANO** · USE`, `**BAR** · PUSH`,
  // `**STOVE** · OPEN` for doc 05's THE PIANO, THE BAR, THE STOVE, and a
  // prefix test on the full name refused all nine (doc 36 Q115): the Nugget
  // had no live writer and carried a stale line for it. A short name now
  // matches a subject by unique prefix WITH OR WITHOUT the subject's leading
  // THE; two candidates are still refused by name, and a short name that is
  // no prefix of anything is left to the stray-name refusal below. The one
  // Nugget name that is not a prefix at all (CARDS for THE HAND OF CARDS) is
  // declared in the annotation's `overrideAliases`, per room, and an alias
  // whose target doc 05 does not name is a build failure -- the table cannot
  // grow silently.
  const aliases = ann.overrideAliases ?? {};
  for (const [short, full] of Object.entries(aliases)) {
    if (!hotspots.has(full)) fail(`overrideAliases maps "${short}" to "${full}", which doc 05 does not name`);
  }
  const resolveName = (short) => {
    if (hotspots.has(short)) return short;
    if (aliases[short]) return aliases[short];
    const bare = (name) => name.replace(/^THE\s+/, '');
    const near = [...hotspots.keys()]
      .filter((full) => full.startsWith(short) || bare(full).startsWith(short));
    if (near.length === 1) return near[0];
    if (near.length > 1) fail(`"${short}" in ${ROOM_DOC} matches ${near.length} subjects: ${near.join(', ')}`);
    return short;
  };
  for (const [short, verbs] of verbOverrides(ROOM_DOC_TEXT)) {
    const name = resolveName(short);
    // THE SAME LINES WERE READ ONCE ALREADY under their short key, when the
    // room doc stood in for doc 49 above; once they are housed under the
    // subject's full name the short key is a duplicate that the stray-name
    // refusal would report as dropped.
    if (name !== short && overrides.has(short)) overrides.delete(short);
    const into = overrides.get(name) ?? {};
    for (const [verb, line] of Object.entries(verbs)) {
      if (into[verb] && into[verb] !== line) {
        fail(`"${name}" ${verb} is written by both ${ROOM_DOC} and doc 49 and they differ.`);
      }
      into[verb] = line;
    }
    overrides.set(name, into);
  }
  // And a room doc's numbered runs supply repeats for doc 05's subjects
  // exactly as doc 13's PART THREE does.
  for (const [name, verbs] of roomDocHotspots(ROOM_DOC_TEXT)) {
    if (!repeats.has(name)) repeats.set(name, verbs);
  }

  // DOC 49 STILL WRITES FOR A ROOM THAT HAS ITS OWN DOCUMENT. Its Room 2
  // section says so outright -- "This section contributes only what doc 13
  // lacks" -- and its Room 3 section writes THE PIANO's PUSH and TALK TO,
  // THE BAR's OPEN and THE STOVE PIPE's PULL, none of which doc 16 has. With
  // the room doc standing in for doc 49 above, those lines were never read
  // (Tyler, 2026-11-01: "make sure the piano is actually interactable").
  // A verb only doc 49 writes is added; a verb both write keeps the room
  // doc's line unless doc 49 marks its own `*(supersedes ...)*`. A name that
  // is no hotspot here (THE RACCOON, a character not yet in the room) is
  // reported and left for the room that houses it.
  if (!ROOM_DOC_IS_RANGE) {
    const fortyNine = section(read('docs/49-wrong-answers.md'), room);
    const superseding = new Set();
    for (const line of fortyNine.split('\n')) {
      const m = /^\*\*([^*]+)\*\*\s*·\s*([A-Z_]+)\s*—.*\*\(supersedes/.exec(line);
      if (m) superseding.add(`${m[1].trim()}|${m[2]}`);
    }
    for (const [short, verbs] of verbOverrides(fortyNine)) {
      const name = resolveName(short);
      if (!hotspots.has(name)) {
        process.stderr.write(`  doc 49 "${short}" is no hotspot in this room; its lines wait for whoever houses it\n`);
        continue;
      }
      const into = overrides.get(name) ?? {};
      for (const [verb, line] of Object.entries(verbs)) {
        if (!into[verb] || superseding.has(`${short}|${verb}`)) into[verb] = line;
        else if (into[verb] !== line) {
          process.stderr.write(`  doc 49 "${short}" ${verb} differs from ${ROOM_DOC} and does not supersede it; ${ROOM_DOC}'s stands\n`);
        }
      }
      overrides.set(name, into);
    }
  }
}

// THE ROOM'S OWN LIVE FILE, WHICH WAS HARDCODED TO ROOM 2'S. Compiling Room 3
// would have taken its id-for-name pairs from Main Street, so every Nugget
// hotspot whose name Room 2 does not share would have fallen back to the slug
// rule -- and the whole point of reading the live file is that a person chose
// those ids.
//
// THE MANIFEST NAMES THE OUTPUT FILE, and the annotation names which room it
// is. Another two-entry literal, and the more dangerous of the two: an
// unlisted room compiled to `content/rooms/undefined.json`, which is a path
// that writes cleanly and is loaded by nothing.
//
// `ann.room` is the room id the annotator recorded, so the annotation and the
// manifest have to agree before anything is written -- and if they do not, the
// refusal names both rather than picking one.
const ROOM_FILE = roomFileFor(ann.room);
const live0 = JSON.parse(read(ROOM_FILE) || '{}');
const live = live0;

// ---- reconcile: names in the docs against ids in the annotation -------------
// AN ACCENTED LETTER IS ITS LETTER (doc 111: THE SÉANCE TABLE is `seance_table`, not `s_ance_table`).
const slug = (name) => name.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/^(the|a)\s+/, '')
  .replace(/[^a-z]+/g, '_').replace(/^_|_$/g, '');

// THE LIVE FILE IS THE AUTHORITY ON IDS, NOT A SLUG RULE. It already pairs
// every doc name with the id the engine, the annotation and the flags all
// use, and those ids were chosen by a person: THE IMPROVEMENT COMPANY SIGN is
// `company_sign`, which no mechanical slug of that name will ever produce.
// Slugging is the fallback for a hotspot the live file has never seen.
// A WAY'S CLOSED STAND-IN (errata 91 E) carries its way's name and is the compiler's own: never a subject's id. Room
// 14's plot is PIKE'S NEIGHBOR and, while the procession is stalled, the closed way up under the same name (errata 233).
const liveIdByName = new Map((live0.hotspots ?? []).filter((h) => !h.stateOf).map((h) => [h.name, h.id]));
const byId = new Map();
for (const [name, entry] of hotspots) {
  // An exit that is ALSO the thing itself (Room 14's open plot: looked at
  // until the funeral is arranged, then the way to it) stays a hotspot too.
  if (MERGED && ann.exitSubjects?.[name] && !ann.exitSubjects[name].alsoHotspot) continue;
  // ROOM 33's VOID IS NEVER A HOTSPOT: a hotspot is named on hover, and the
  // void is found by ear alone (doc 54). Its line goes to the room's listening.
  if (ann.listening?.voidSubject === name) continue;
  byId.set(liveIdByName.get(name) ?? slug(name), { ...entry, docName: name });
}

const annIds = Object.keys(ann.hotspots);
const missingRect = [...byId.keys()].filter((id) => !annIds.includes(id));
const orphanRect = annIds.filter((id) => !byId.has(id));
if (missingRect.length) {
  fail(`doc 05 writes ${missingRect.length} hotspot(s) the annotation has no rect for: `
    + `${missingRect.join(', ')}. Draw them, or strike the lines.`);
}
if (orphanRect.length) {
  fail(`the annotation has rect(s) for ${orphanRect.join(', ')}, which doc 05 never writes. `
    + 'A rect with no lines is a hotspot that says nothing when clicked.');
}

// A NAME THAT MATCHES NOTHING IS A DROPPED LINE, AND SILENCE IS THE WORST
// OUTCOME. Doc 05 writes "A DOG"; doc 13 writes "THE DOG". Without this check
// the compiler carried two verbs for the dog instead of five and said nothing
// -- three authored lines gone, invisible in a green build. The documents must
// agree on the name or the build stops naming both.
const docNames = new Set([...hotspots.keys()]);
// DOC 49'S OBJECT UNDER ANOTHER NAME (errata 68 E; errata 184). "A refusal
// whose object is a placed object under another name attaches to it." Room
// 7's THE CHAINED PEN is SUMP'S PEN, which doc 05 describes as "a pen,
// chained to the counter". The annotation declares each such name; a verb the
// subject already answers keeps its own line, the rest are added.
for (const [short, full] of Object.entries(ann.wrongVerbAliases ?? {})) {
  if (!hotspots.has(full)) fail(`wrongVerbAliases maps "${short}" to "${full}", which doc 05 does not name`);
  const from = overrides.get(short);
  if (!from) fail(`wrongVerbAliases names "${short}", for which doc 49 writes nothing in this room`);
  const into = overrides.get(full) ?? {};
  for (const [verb, line] of Object.entries(from)) {
    if (!into[verb]) into[verb] = line;
    else if (into[verb] !== line) process.stderr.write(`  doc 49 "${short}" ${verb}: ${full} answers it already, and its own line stands\n`);
  }
  overrides.set(full, into);
  overrides.delete(short);
}
const unhoused = ann.unhoused ?? {};
for (const [name, issue] of Object.entries(unhoused)) {
  process.stderr.write(`  UNHOUSED: doc 49 writes lines for "${name}" and doc 05 gives it no LOOK or `
    + `LISTEN, so it cannot be a hotspot. Its lines are carried nowhere. Owned by ${issue}\n`);
}
const strayNames = [...new Set([...overrides.keys(), ...repeats.keys()])]
  .filter((n) => !docNames.has(n) && !/^PART|^ROOM/i.test(n) && !(n in unhoused));
if (strayNames.length) {
  fail(`${ROOM_DOC ?? 'doc 49'} writes lines for ${strayNames.map((n) => `"${n}"`).join(', ')}, `
    + `which doc 05 does not name. doc 05 has: ${[...docNames].map((n) => `"${n}"`).join(', ')}. `
    + 'Those lines would be dropped in silence. Make the names agree.');
}

// ---- build -----------------------------------------------------------------

const built = { ...live };
// A FIGURE WHOSE LINES THE ANNOTATION WRITES (`peopleExamine`, a docBullet's `person`) starts with none: `live` is the
// file this tool wrote last time, and lines added to what was carried would be said twice, the old wording after the
// new (errata 246: the Colonel in his doorway had three of everything by his third compile).
{
  const written = new Set([...Object.keys(ann.peopleExamine ?? {}), ...(ann.docBullets ?? []).map((one) => one.person).filter(Boolean)]);
  if (written.size && built.peopleResponses) {
    built.peopleResponses = Object.fromEntries(Object.entries(built.peopleResponses).filter(([id]) => !written.has(id)));
  }
}
// THE ROOM IS AS BIG AS ITS PLATE, and it is the annotation that knows how big
// that is -- every rect below was drawn in the same coordinates. A room that
// declared no size was assumed to be the window's 1920, which for Main Street
// is not a smaller room but the same room squashed into half its width.
if (Array.isArray(ann.plateSize)) built.size = ann.plateSize;
built.generated = {
  by: 'tools/compile-room.mjs',
  from: MERGED ? [MERGED_PATH, annPath] : ['docs/05-examine-layer.md', ROOM_DOC ?? 'docs/49-wrong-answers.md', annPath],
  note: 'GENERATED. Edit the documents or the annotation, never this file.',
};
// THE WALK BOX IS BANDS, NOT A POLYGON. The engine wants zoned rects, and
// the zones are the game's, not this room's: near/mid/far are fixed drawn
// heights every room shares. The annotation's polygon is the human-readable
// truth; this turns it into the bands the engine walks, by slicing the
// polygon's vertical span into the zones the scaling samples imply.
{
  const ys = ann.walkable.map((p) => p[1]);
  const top = Math.min(...ys), bottom = Math.max(...ys);
  const xs = ann.walkable.map((p) => p[0]);
  const left = Math.min(...xs), right = Math.max(...xs);
  const cuts = [top, top + (bottom - top) * 0.34, top + (bottom - top) * 0.67, bottom];
  // PHASE 1.5H: THE ROOM'S NAVIGATION CONTRACTS, carried through as data.
  // A barrier is not a second obstacle -- the obstacles above are what the
  // router actually obeys -- it is the STATEMENT of what the obstacles are
  // for, so a test can drive the live room and assert it. See
  // tools/gauntlet/rail-front-only.mjs.
  if (ann.navigation) built.navigation = ann.navigation;
  built.walkable = [
    { id: 'mud_far', zone: 2, surface: 'mud', rect: [left, Math.round(cuts[0]), right - left, Math.round(cuts[1] - cuts[0])] },
    { id: 'mud_mid', zone: 1, surface: 'mud', rect: [left, Math.round(cuts[1]), right - left, Math.round(cuts[2] - cuts[1])] },
    { id: 'mud_near', zone: 0, surface: 'mud', rect: [left, Math.round(cuts[2]), right - left, Math.round(cuts[3] - cuts[2])] },
  ];
  built.walkableOutline = ann.walkable;
}
built.entrance = ann.entrance;

// ---- geometry the live file was carrying for a DIFFERENT ROOM ---------------
//
// EVERY COORDINATE IN THE OLD FILE WAS DRAWN AGAINST A 1920-WIDE MAIN STREET,
// and the plate is 3700. `outside_nugget` sits at x786; the Nugget's door is at
// x2268. That is not a mark six pixels out of place, it is a mark in front of a
// different building -- and four of the six per-door arrivals were the same.
//
// THE ONES THAT SURVIVE A FLOOR TEST ARE THE DANGEROUS ONES. Five of these
// stand on the new walk box by y and would have shipped: `street_east` at
// x1836 is the middle of a 3700 street, and its own name says where it is
// supposed to be. A validator that only asks "is it on the floor" cannot see
// that, which is why the rule here is about PROVENANCE and not position.
//
// So the compiler carries none of it, and names all of it. Refusing to carry
// geometry it cannot source is the same rule as refusing a hotspot the
// annotation has no rect for -- the alternative is a room that looks composed
// and puts the player in front of the wrong door.
//
// WHERE THEY COME BACK FROM: the annotator, into the annotation, as
// `staging` and `entrances`. Read here the moment they exist.
const staleGeometry = [];
/** Every `walkTo` dropped for the same reason, collected as the hotspots build. */
const staleWalkTo = [];
/** The live file's approach points by id, judged once the compiled ones exist. */
const oldWalkTo = new Map();
if (ann.staging) {
  built.staging = ann.staging;
} else if ((live.staging ?? []).length) {
  staleGeometry.push(`  ${live.staging.length} staging mark(s): `
    + live.staging.map((m) => `${m.id}@${m.at.join(',')}`).join(', '));
  delete built.staging;
}
if (ann.entrances) {
  built.entrances = ann.entrances;
} else if ((live.entrances ?? []).length) {
  staleGeometry.push(`  ${live.entrances.length} per-source arrival(s): `
    + live.entrances.map((e) => `from ${e.from}@${e.at.join(',')}`).join(', '));
  delete built.entrances;
}

// THE ROOM'S AMBIENT CAST IS WHOEVER DECLARES THEMSELVES IN IT. Reading it
// from content/ambient rather than restating it in the room file means a
// character who exists is a character who appears -- which the dog was not.
// He was cut as a sprite, composited into a picture by hand, shown, and never
// connected to anything: the file existed, the room never mentioned him, and
// he did not appear in the game for several hours while everyone believed he
// had. R5k -- the list is derived from the thing it describes.
{
  const dir = 'content/ambient';
  const cast = existsSync(dir)
    ? readdirSync(dir).map((file) => JSON.parse(readFileSync(`${dir}/${file}`, 'utf8')))
      // EXCEPT ONE WHOSE PICTURE IS NOT YET DRAWN (errata 110): a figure
      // written, placed and waiting on its image operation says so in its
      // own file (`awaitingArt`), and is cast the day the art is cut and the
      // field removed -- not before, when he would be a voice with no body.
      .filter((npc) => !npc.awaitingArt)
      .filter((npc) => npc.room === built.id || npc.placements?.[built.id]).map((npc) => npc.id).sort()
    : [];
  if (cast.length) built.ambient = cast;
}

built.hotspots = [...byId.entries()].map(([id, entry]) => {
  const responses = {};
  for (const [verb, lines] of Object.entries(entry.responses)) {
    // REPEATS ARE A FIELD INSIDE THE FIRST RULE, NOT LATER RULES. Emitting
    // them as siblings put an unguarded rule at index 0 and made every
    // variant unreachable -- the engine takes the first match, so a second
    // rule with no `when` is dead content the validator names on sight.
    const variants = repeats.get(entry.docName)?.[verb];
    // A SPELLED-OUT VARIANT 1 REPLACES DOC 05'S LINE, and doc 05's must then
    // still be reachable. Superseding is what doc 13 says it is doing; DROPPING
    // is what it would be doing if the line it replaced appeared nowhere in the
    // chain, and that is a line the writing pass would never see gone -- the
    // hotspot still answers, in one fewer voice.
    const chain = variants ? [variants.first, ...variants.rest].filter(Boolean) : [];
    if (variants?.first && !chain.includes(lines[0].say)) {
      fail(`"${entry.docName}" ${verb}: ${ROOM_DOC ?? 'doc 49'} replaces variant 1 and doc 05's `
        + 'line survives nowhere in the chain.\n'
        + `  doc 05: ${lines[0].say}\n`
        + `  ${ROOM_DOC ?? 'doc 49'}: ${chain.map((s, i) => `${i + 1} ${s}`).join('\n              ')}\n`
        + '  Carry it as a later variant, or strike it from doc 05.');
    }
    // Variant 1 is the base; everything after it repeats. `lines[0]` keeps any
    // fields doc 05 put on the response beyond the words themselves.
    const base = variants?.first ? { ...lines[0], say: variants.first } : lines[0];
    const whole = variants?.rest.length ? { ...base, repeat: variants.rest } : base;
    // A THING THAT IS READ (errata 330; annotation `readsAsScreens`): one sentence a screen, and read again on every
    // look, so the Nugget's handbill can be read rule by rule as often as the player likes.
    const screens = verb === 'LOOK_AT' && ann.readsAsScreens?.[id] ? (whole.say ?? '').split(/(?<=[.!?])\s+/) : null;
    const split = screens && screens.length > 1 ? { say: screens[0], then: screens.slice(1), readsAgain: true } : splitUtterance(whole.say ?? '');
    responses[verb] = [split ? { ...whole, ...split } : whole];
    // The subject's act variants answer first, each in its own act.
    for (const variant of [...(actVariants.get(entry.docName) ?? [])].reverse()) {
      const said = variant.responses[verb]?.[0]?.say;
      if (said) responses[verb].unshift({ when: { ACT: { atLeast: variant.atLeast, atMost: variant.atMost } }, say: said });
    }
    if (split) splits += 1;
    else if (wraps(whole.say ?? '') > 3) unsplit.push(`${entry.docName}/${verb}`);
  }
  // DOC 13'S VERB ROWS ARE `overrides`, AND THEY ARE NOT `responses`. Doc 13
  // note 4 draws the line itself: "Global pools rotate; object overrides do
  // not. An override fires every time for that verb-object pair." A response
  // goes through `nextLine`, which advances through repeat variants and then
  // holds; an override is one line, forever, and `resolveWith` deliberately
  // never falls back to it for a USE-with-item.
  //
  // WRITING THEM AS RESPONSES LOST BOTH HALVES AT ONCE. USE THE MUD became a
  // rotating response, and `overrides` vanished from the file entirely -- so
  // doc 24's rule that "On what." is not the answer to USE THE TUNING FORK ON
  // THE MUD had nothing left to be true of. One field name, two mechanisms.
  const objectOverrides = { ...(overrides.get(entry.docName) ?? {}) };
  // A CASE IS NOT A VERB (errata 84 G). Doc 54 writes Room 11's funeral-day
  // lines as `· PICK UP, *empty office*`, and the examine extraction carries
  // them as overrides keyed "PICK_UP (empty office)", which no verb can ever
  // reach. The annotation's sceneLines play them by their case; an override
  // key that is not a verb is dropped only when a scene line on this hotspot
  // reads it, and is a build failure otherwise.
  for (const key of Object.keys(objectOverrides)) {
    if (/^[A-Z_]+$/.test(key)) continue;
    // ...or a combination pair on this hotspot plays it, by the same case label
    // (doc 54's GRIEVANCE · USE THE TUNING FORK cases are B3's pair, errata 88 E).
    const pairs = JSON.parse(read('content/combinations.json')).pairs ?? [];
    const read_ = (ann.sceneLines ?? []).some((spec) => spec.hotspot === id && key.includes(spec.case))
      || pairs.some((pair) => pair.room === ann.room && pair.target === id
        && (pair.rules ?? []).some((rule) => rule.case && key.includes(rule.case)));
    if (!read_) fail(`${id}: override "${key}" is a case, not a verb, and no sceneLines entry or combination pair plays it`);
    delete objectOverrides[key];
  }
  // A DOCUMENT THAT FIXES AN OVERRIDE (errata 86 C). Doc 26 writes THE
  // COFFINS · USE as "Not yet." and forbids a variant; doc 49 writes another
  // line for the same verb. The annotation's `overrideFrom.<id>.<VERB>` names
  // the section whose `> **NAME** · VERB — "..."` line wins, and the words are
  // read from it; the line it replaces is reported, never dropped in silence.
  for (const [verb, ref] of Object.entries(ann.overrideFrom?.[id] ?? {})) {
    const [path, heading] = ref.split('::');
    const text = read(path);
    const at = text.indexOf(heading);
    if (at < 0) fail(`overrideFrom: ${path} has no section "${heading}"`);
    const esc = (v) => v.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const spoken = verb.replace('_', ' ');
    const m = new RegExp(`^> \\*\\*${esc(entry.docName)}\\*\\* · ${esc(spoken)} — "([^"]+)"`, 'm').exec(text.slice(at));
    if (!m) fail(`overrideFrom: ${ref} writes no "${entry.docName} · ${spoken}" line`);
    if (objectOverrides[verb] && objectOverrides[verb] !== m[1]) {
      console.log(`  ${id} ${verb}: ${ref} wins over "${objectOverrides[verb].slice(0, 60)}..."`);
    }
    objectOverrides[verb] = m[1];
  }
  const old = (live.hotspots ?? []).find((h) => h.id === id);
  // THE DEFAULT VERB CARRIES OVER, FOR THE SAME REASON THE ID DOES. It is not
  // in doc 05 and it is not in the annotation -- errata 28b makes it the verb
  // a bare click resolves to, and a person chose it per hotspot: THE MUD is
  // WALK_TO so clicking the road walks, everything else is LOOK_AT. Dropped,
  // every hotspot in the room falls back to the global default and the street
  // stops being walkable by clicking it, which is not a line of dialogue
  // changing and so nothing about the writing pass would have caught it.
  // `walkTo` DOES NOT CARRY OVER. See the stale-geometry block above: it is a
  // coordinate, drawn against the old width, and doc 22's staged chain prefers
  // an authored one over the fallback -- so a wrong one is used in preference
  // to the right answer. Without it the object answers where the player
  // stands, which is the documented fallback and is never in front of the
  // wrong building.
  // REPORTED ONLY IF NOTHING RE-SOURCES IT. The compiler derives every floor
  // object's approach point from the annotation's walk box and depth curve
  // further down, and for a room whose annotation carries them all, the old
  // points are replaced, not dropped. The first version pushed every old
  // point here and printed all twelve of Room 5's as DROPPED on every run,
  // under a heading that named Main Street -- a true report about Room 2 in
  // 2026-08, copied onto a room it was false for. A report that is wrong on
  // a correct build teaches the reader to skip it (R5j).
  if (old?.walkTo) oldWalkTo.set(id, old.walkTo);
  // ERRATA 60's SUGAR. `acts.<id>: "2-4"` in the annotation, or a subject
  // doc 05 writes only in its act block, compiles to a numeric ACT gate.
  const actSpec = ann.acts?.[id] ?? entry.actOnly ?? null;
  let actGate = {};
  if (actSpec !== null) {
    const span = /^(\d)(?:-(\d))?$/.exec(String(actSpec));
    if (!span) fail(`act "${actSpec}" on ${id} is not N or N-M`);
    const atLeast = Number(span[1]);
    const atMost = span[2] ? Number(span[2]) : atLeast;
    actGate = { when: { ACT: { atLeast, atMost } }, act: String(actSpec) };
  }
  // A SUBJECT THAT IS THERE UNTIL SOMETHING HAPPENS (errata 84 G): the
  // annotation's `hotspotWhen.<id>` joins any act gate. Doc 57 A10: "Room 11's
  // own handkerchief hotspot is not drawn from now on."
  if (ann.hotspotWhen?.[id]) actGate = { ...actGate, when: { ...(actGate.when ?? {}), ...ann.hotspotWhen[id] } };
  // A SUBJECT THAT IS THERE IN EITHER OF TWO STATES (doc 111, C: the raccoon in the hole in Act I until the eviction,
  // and again after E3.1 until he is in the coat): `hotspotWhenAny.<id>`, at least one of which holds.
  if (ann.hotspotWhenAny?.[id]) actGate = { ...actGate, whenAny: ann.hotspotWhenAny[id] };
  return {
    id,
    name: entry.docName,
    rect: ann.hotspots[id],
    ...actGate,
    ...(old?.colour ? { colour: old.colour } : {}),
    // ERRATA 28b: every object declares what a bare click does. The live
    // file's choice stands; a hotspot the live file has never seen takes the
    // annotation's `defaultVerbs.<id>`, and one with neither is refused --
    // a compiler that picked one would be choosing an interaction.
    ...(old?.defaultVerb ? { defaultVerb: old.defaultVerb }
      : ann.defaultVerbs?.[id] ? { defaultVerb: ann.defaultVerbs[id] }
        : fail(`${id} has no defaultVerb in the live file and none in the annotation's defaultVerbs`)),
    // WHY HE STANDS IN FRONT OF IT TO LOOK (errata 330): by default he examines from beside a thing; one the
    // annotation names in `inFront` keeps its stand, with the reason.
    ...(ann.inFront?.[id] ? { inFrontWhy: ann.inFront[id] } : {}),
    ...(ann.inFrontWith?.[id] ? { inFrontWith: ann.inFrontWith[id] } : {}),
    // ACT VARIANTS THAT REPAINT SOMETHING ARE OBJECT STATES, NOT CONDITIONS.
    // presentation() picks a state from objectStates or the declared default
    // and nothing evaluates a `when` there -- and errata 60 is why that is
    // right. ACT is written at exactly four places, so an act turn SETS these
    // rather than the room asking every frame. Doc 48's S2, the funeral, sets
    // both of Room 2's: the Company's gilt is repainted because the search
    // just outlived its most annoying obstacle, and the notice board carries
    // Thad's own funeral notice.
    ...(ann.hotspotStates?.[id]
      ? { state: ann.hotspotStates[id].default, states: ann.hotspotStates[id].states,
          // A BOARD THAT ANSWERS A FOOT (Tyler's Room 5 playtest, 2026-09-05):
          // the tread, the two states, the hold, the caption and the doc 45
          // cue travel with the hotspot's states, from the annotation, as
          // data. See engine/core/StepTriggers.ts.
          ...(ann.hotspotStates[id].step ? { step: ann.hotspotStates[id].step } : {}) }
      : {}),
    // A VERB'S ANIMATION travels with the hotspot, from the annotation's
    // `reactions.<id>` (verb -> clip id). Without this a compile dropped one
    // silently: Room 17's bell rope pulls with Thad's `reach`.
    ...(ann.reactions?.[id] ? { reactions: ann.reactions[id] } : {}),
    responses,
    ...(Object.keys(objectOverrides).length ? { overrides: objectOverrides } : {}),
  };
});

// DOC 57'S SCENE LINES ON A ROOM'S OWN SUBJECTS. Doc 57 writes a puzzle's
// moments as `> **SUBJECT** · VERB, *case* — words` lines: THE ARCHIVE DOOR ·
// OPEN, *with `T_EXECUTOR_NAMED`* (E9), THE MOTT FILE · LOOK, *with
// `T_HOB_HANDWRITING`* (E9). The annotation's `sceneLines` names each one
// by its section, subject, verb and case, and says what it does (`when`,
// `set`, `items`, `completes`, `goto`); the WORDS and who speaks them are read from the
// document here. A segment led by `**NAME:**` is that speaker's (the speaker
// map is the annotation's); any other quoted segment is Thad's. Italic
// directions are staging and are reported, not spoken. A line the document
// does not write is a build failure naming it.
function sceneLine(spec) {
  const [path, headingRef] = spec.ref.split('::');
  const text = read(path);
  // `A >> B`: section B, the first one after heading A. Doc 54 has an
  // `## Overrides` under most rooms; Room 31's is the one after its own title.
  const [within, heading] = headingRef.includes(' >> ') ? headingRef.split(' >> ') : [null, headingRef];
  const from = within === null ? 0 : text.indexOf(within);
  if (from < 0) fail(`sceneLines: ${path} has no section "${within}"`);
  const at = text.indexOf(heading, from);
  if (at < 0) fail(`sceneLines: ${path} has no section "${heading}"`);
  const rest = text.slice(at + heading.length);
  const next = /\n## /.exec(rest);
  const body = rest.slice(0, next ? next.index : rest.length);
  const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  // A line with no case (`> **THE PICKLE JAR** · PICK UP — "..."`, doc 54) is
  // read when the annotation names none (errata 85 D).
  const re = spec.case
    ? new RegExp(`^> \\*\\*${esc(spec.subject)}\\*\\* · ${esc(spec.verbText)}, \\*${esc(spec.case)}\\* — (.+)$`, 'm')
    : new RegExp(`^> \\*\\*${esc(spec.subject)}\\*\\* · ${esc(spec.verbText)} — (.+)$`, 'm');
  const m = re.exec(body);
  if (!m) fail(`sceneLines: ${spec.ref} writes no "${spec.subject} · ${spec.verbText}, ${spec.case}" line`);
  const [spoken] = m[1].split('→');
  const lines = [];
  // A speaker's line can follow another's with no dash between them (doc 57
  // E7: Thad's line, then **UNDERTAKER:** in the same breath), so a segment
  // also starts at each `**NAME:**`.
  for (const segment of spoken.split(/\s—\s|(?=\*\*[A-Z' -]+:\*\*)/)) {
    const who = /^\s*\*\*([A-Z' -]+):\*\*/.exec(segment);
    const speaker = who ? (spec.speakers ?? {})[who[1]] : 'thad';
    if (who && !speaker) fail(`sceneLines: "${who[1]}" speaks in ${spec.ref} and the annotation's speakers do not name them`);
    for (const q of segment.matchAll(/"([^"]+)"/g)) lines.push({ speaker, line: q[1].replace(/\*/g, '') });
  }
  if (!lines.length) fail(`sceneLines: ${spec.subject} · ${spec.verbText}, ${spec.case} has no spoken line`);
  const [first, ...more] = lines;
  return {
    ...(spec.when ? { when: spec.when } : {}),
    ...(spec.untilPuzzles ? { untilPuzzles: spec.untilPuzzles } : {}),
    say: first.line,
    ...(first.speaker !== 'thad' ? { by: first.speaker } : {}),
    ...(more.length ? { then: more.map((l) => (l.speaker === 'thad' ? l.line : l)) } : {}),
    ...(spec.set ? { set: spec.set } : {}),
    ...(spec.items ? { items: spec.items } : {}),
    ...(spec.grants ? { grants: spec.grants } : {}),
    ...(spec.completes ? { completes: spec.completes } : {}),
    ...(spec.goto ? { goto: spec.goto } : {}),
    sceneLine: `${spec.ref} · ${spec.case ?? 'first'}`,
  };
}

// A SCENE A SUBJECT'S VERB PLAYS (doc 109, ### THE FIND: "G4. LOOK AT THE WATCH, the first time."). The annotation's
// `scenes` names the hotspot, the verb, the condition and the block (`path::### HEADING`); the scene leads with the
// subject's own first line for that verb, then the block's `> **NAME:**` lines in order (quotes by the annotation's
// speakers, italic brackets as directions, *(beat)* dropped), and where a line of the block names `extracted.marker`,
// the lines the extraction already wrote at `extracted.file` / `extracted.path` (doc 03's Duel One opening, said here).
// With `subjectFrom`, the subject's ordinary rule for that verb then starts at that line: the first was the scene's.
function sceneBlock(spec, hotspot) {
  const [path, heading] = spec.ref.split('::');
  const text = read(path);
  const at = text.indexOf(`\n${heading}\n`);
  if (at < 0) fail(`scenes: ${path} has no "${heading}"`);
  const rest = text.slice(at + heading.length + 2);
  const body = rest.slice(0, (/^#{2,3} |^---$/m.exec(rest) ?? { index: rest.length }).index);
  const lines = [];
  for (const raw of body.split('\n').filter((one) => one.startsWith('> '))) {
    if (spec.extracted && raw.includes(spec.extracted.marker)) {
      let from = JSON.parse(read(spec.extracted.file));
      for (const key of spec.extracted.path.split('.')) from = from?.[key];
      if (!Array.isArray(from) || !from.length) fail(`scenes: ${spec.extracted.file} has nothing at ${spec.extracted.path}`);
      for (const one of from) lines.push({ speaker: spec.extracted.speakers?.[one.speaker] ?? one.speaker, line: one.line });
      continue;
    }
    const who = /^> \*\*([A-Z' -]+):\*\* (.+)$/.exec(raw);
    if (!who) fail(`scenes: ${spec.ref} has a line this reader does not know: ${raw}`);
    const speaker = spec.speakers?.[who[1]];
    if (!speaker) fail(`scenes: "${who[1]}" speaks in ${spec.ref} and the annotation's speakers do not name them`);
    for (const m of who[2].matchAll(/"([^"]+)"|\*\(([^)]+)\)\*/g)) {
      if (m[1]) lines.push({ speaker, line: m[1] });
      else if (/^(pause|long pause)$/i.test(m[2].trim())) lines.push({ speaker, line: '…' });
      else if (!/^beat$/i.test(m[2].trim())) lines.push({ speaker, line: m[2].trim(), direction: true });
    }
  }
  const own = hotspot.responses[spec.verb]?.find((rule) => !rule.when);
  if (!own) fail(`scenes: ${hotspot.id} has no ${spec.verb} line to lead the scene with`);
  // The subject's first line whole: a long first line is carried as `say` and the rest of it as `then`.
  const lead = own.say;
  const leadRest = own.then ?? [];
  if (spec.subjectFrom) {
    const all = [own.say, ...(own.repeat ?? [])];
    own.say = all[spec.subjectFrom];
    own.repeat = all.slice(spec.subjectFrom + 1);
    if (!own.repeat.length) delete own.repeat;
    delete own.then;
    // The chain's first lines were said by the scene: the chain is still whole (check-written-content counts them).
    own.chainFrom = spec.subjectFrom;
  }
  return {
    ...(spec.when ? { when: spec.when } : {}), say: lead,
    then: [...leadRest, ...lines.map((one) => (one.speaker === 'thad' && !one.direction ? one.line : one))],
    ...(spec.set ? { set: spec.set } : {}), ...(spec.completes ? { completes: spec.completes } : {}),
    sceneLine: spec.ref,
  };
}
// A LINE FOR A STATE, WRITTEN INSIDE A LONGER LINE (doc 109: `**PICK UP** — *before the find:* "..." · *after:* "..."`;
// `*After G5:* **LOOK** "..." · **LISTEN** "..."`; `**THE NAIL** *(after G9...)* — **LOOK** "..."`). The annotation's
// `docRules` names the section, the document line by how it starts, the label the quote follows, and the condition;
// the quote is placed ahead of the hotspot's ordinary rules for that verb. Read from the document, never typed here.
for (const spec of ann.docRules ?? []) {
  const hotspot = built.hotspots.find((one) => one.id === spec.hotspot);
  if (!hotspot) fail(`docRules: no hotspot "${spec.hotspot}" in this room`);
  const body = sectionBody(spec.ref, 'docRules');
  const line = body.split('\n').find((one) => one.startsWith(spec.startsWith));
  if (!line) fail(`docRules: ${spec.ref} has no line starting ${spec.startsWith}`);
  const at = line.indexOf(spec.label);
  if (at < 0) fail(`docRules: "${spec.label}" is not in ${spec.ref}'s line ${spec.startsWith}`);
  const said = /"([^"]+)"/.exec(line.slice(at + spec.label.length))?.[1];
  if (!said) fail(`docRules: no quote after "${spec.label}" in ${spec.ref}`);
  (hotspot.responses[spec.verb] ??= []).unshift({ ...(spec.when ? { when: spec.when } : {}), say: said,
    sceneLine: `${spec.ref} · ${spec.startsWith} ${spec.label}` });
}
// A WAY HOME WRITTEN AS ONE LINE (doc 109, GOING HOME: `**GRIEVANCE** · USE, *after G9* — *(direction)* Then **the
// ride**, over black: "..." → placed`). The annotation's `departures` names the section, the line by how it starts,
// the condition, the flags it writes and where he is placed; the direction is performed, the ride is his over black,
// and then he travels. Read from the document, never typed here.
for (const spec of ann.departures ?? []) {
  const hotspot = built.hotspots.find((one) => one.id === spec.hotspot);
  if (!hotspot) fail(`departures: no hotspot "${spec.hotspot}" in this room`);
  if (!spec.goto) fail(`departures: ${spec.hotspot} ${spec.verb} names nowhere to go`);
  const body = sectionBody(spec.ref, 'departures');
  const line = body.split('\n').find((one) => one.startsWith(spec.startsWith));
  if (!line) fail(`departures: ${spec.ref} has no line starting ${spec.startsWith}`);
  // Before the ride: a line Thad says ("Home, Grievance."), or a direction. A spoken line, since doc 130: nothing printed.
  const before = line.slice(spec.startsWith.length).split(/Then \*\*the ride\*\*/)[0];
  const spoken = /"([^"]+)"/.exec(before)?.[1];
  const direction = spoken ? undefined : /\*\(([^)]+)\)\*/.exec(before)?.[1];
  const ride = /over black: "([^"]+)"/.exec(line)?.[1];
  if (!(spoken || direction) || !ride) fail(`departures: ${spec.ref}'s line ${spec.startsWith} has no line or direction, or no ride over black`);
  (hotspot.responses[spec.verb] ??= []).unshift({
    ...(spec.when ? { when: spec.when } : {}), say: spoken ?? direction, ...(spoken ? {} : { direction: true }),
    then: [{ speaker: 'thad', line: ride, overBlack: true }],
    ...(spec.set ? { set: spec.set } : {}), ...(spec.completes ? { completes: spec.completes } : {}),
    goto: spec.goto, sceneLine: `${spec.ref} · ${spec.startsWith}`,
  });
}
for (const spec of ann.scenes ?? []) {
  const hotspot = built.hotspots.find((one) => one.id === spec.hotspot);
  if (!hotspot) fail(`scenes: no hotspot "${spec.hotspot}" in this room`);
  (hotspot.responses[spec.verb] ??= []).unshift(sceneBlock(spec, hotspot));
}

// THE WORDS OF ONE DOCUMENT BLOCK, in order (doc 110, THE LINES). `**NAME:**` names the speaker (the annotation's
// `speakers`; none is Thad), `*(...)*` is a direction by whoever speaks next or last, `*(beat)*` is the speaker's "…"
// (doc 58 rule 2), `*(second)*` begins the words for the second time, and an arrow ends the words: what follows it is
// what the moment does, which the annotation says. Read from the document, never typed here.
function blockWords(texts, spec, what) {
  const first = [];
  const second = [];
  for (const text of texts) {
    let speaker = 'thad';
    let into = first;
    const [spoken] = text.split('→');
    const tokens = [...spoken.matchAll(/\*\*([A-Z' -]+):\*\*|\*\(([^)]+)\)\*|"([^"]+)"/g)];
    // A direction is its speaker's: the name that follows it on the line, or the one before it.
    for (let n = 0; n < tokens.length; n += 1) {
      const [, who, note, quote] = tokens[n];
      if (who !== undefined) {
        speaker = spec.speakers?.[who];
        if (!speaker) fail(`${what}: "${who}" speaks in ${spec.ref} and the annotation's speakers do not name them`);
      } else if (note !== undefined) {
        if (/^second$/i.test(note.trim())) { into = second; continue; }
        const nextWho = tokens.slice(n + 1).find((t) => t[1] !== undefined || t[3] !== undefined);
        const by = nextWho?.[1] !== undefined ? (spec.speakers?.[nextWho[1]] ?? speaker) : speaker;
        if (/^(beat|pause|long pause)$/i.test(note.trim())) into.push({ speaker: by, line: '…' });
        else into.push({ speaker: by, line: note.trim(), direction: true });
      } else into.push({ speaker, line: quote });
    }
  }
  if (!first.length) fail(`${what}: ${spec.ref} "${spec.head}" has no words`);
  return { first, second };
}

// A VERB'S ANSWER WRITTEN AS A LABELLED BLOCK (doc 110, THE LINES): `**TALK TO THE UNDERTAKER** · *while stalled*` and
// the `> ` lines under it, or its words after a dash on the same line; or a label with cases as bullets under it,
// `**THE HEARSE** · USE, *or* OPEN` then `- *while the prayer runs* — ...`. The annotation's `docBlocks` names the
// section, the line the block starts with (`head`), the case where the label has several, the verbs, the condition,
// and what it does (`set`, `completes`, `goto`); `rideFrom` names a bold label whose numbered lines follow over black
// (doc 110's THE RIDE, told as the Gulch ride is). The words are read here, in order, from the document.
function docBlock(spec) {
  const body = sectionBody(spec.ref, 'docBlocks');
  const lines = body.split('\n');
  const heads = lines.map((one, n) => [one, n]).filter(([one]) => one.startsWith(spec.head)
    && (!spec.case || spec.caseIsBullet || one.includes(`*${spec.case}*`)));
  if (heads.length !== 1) fail(`docBlocks: ${spec.ref} has ${heads.length} lines starting ${spec.head}${spec.case ? ` with *${spec.case}*` : ''}`);
  const [headLine, at] = heads[0];
  let texts;
  if (spec.caseIsBullet) {
    const bullet = lines.slice(at + 1).find((one, n, rest) => one.startsWith(`- *${spec.case}*`)
      && rest.slice(0, n).every((before) => before.startsWith('- ')));
    if (!bullet) fail(`docBlocks: ${spec.head} has no bullet "- *${spec.case}*"`);
    texts = [bullet.split(' — ').slice(1).join(' — ')];
  } else if (/ — /.test(headLine) && /"/.test(headLine.split(' — ').slice(1).join(' — '))) {
    texts = [headLine.split(' — ').slice(1).join(' — ')];
  } else {
    texts = [];
    for (const one of lines.slice(at + 1)) {
      if (!one.startsWith('> ')) break;
      texts.push(one.slice(2));
    }
  }
  const { first, second } = blockWords(texts, spec, 'docBlocks');
  if (second.some((one) => one.speaker !== first[0].speaker || one.direction)) {
    fail(`docBlocks: ${spec.head}'s second time is not one speaker's words, as its first line's: it cannot be a repeat`);
  }
  const ride = [];
  if (spec.rideFrom) {
    const start = lines.findIndex((one) => one.startsWith(`**${spec.rideFrom}**`));
    if (start < 0) fail(`docBlocks: ${spec.ref} has no **${spec.rideFrom}**`);
    for (const one of lines.slice(start + 1)) {
      const item = /^\d+\. "([^"]+)"\s*$/.exec(one);
      if (item) ride.push({ speaker: 'thad', line: item[1], overBlack: true });
      else if (one.trim() && ride.length) break;
    }
    if (!ride.length) fail(`docBlocks: **${spec.rideFrom}** has no numbered lines`);
  }
  const [lead, ...rest] = first;
  const then = [...rest.map((one) => (one.speaker === 'thad' && !one.direction ? one.line : one)), ...ride];
  return {
    ...(spec.when ? { when: spec.when } : {}),
    say: lead.line, ...(lead.speaker !== 'thad' ? { by: lead.speaker } : {}), ...(lead.direction ? { direction: true } : {}),
    ...(then.length ? { then } : {}),
    ...(second.length ? { repeat: second.map((one) => one.line) } : {}),
    ...(spec.set ? { set: spec.set } : {}), ...(spec.completes ? { completes: spec.completes } : {}),
    ...(spec.goto ? { goto: spec.goto } : {}),
    sceneLine: `${spec.ref} · ${spec.head}${spec.case ? `, ${spec.case}` : ''}`,
  };
}
for (const spec of [...(ann.docBlocks ?? [])].reverse()) {
  const hotspot = built.hotspots.find((one) => one.id === spec.hotspot);
  if (!hotspot) fail(`docBlocks: no hotspot "${spec.hotspot}" in this room`);
  const rule = docBlock(spec);
  for (const verb of spec.verbs) (hotspot.responses[verb] ??= []).unshift({ ...rule });
}

// The annotation's scene lines, each placed ahead of its subject's ordinary
// lines for that verb: the first rule whose condition holds answers.
for (const spec of ann.sceneLines ?? []) {
  const hotspot = built.hotspots.find((one) => one.id === spec.hotspot);
  if (!hotspot) fail(`sceneLines: no hotspot "${spec.hotspot}" in this room`);
  const rule = sceneLine(spec);
  (hotspot.responses[spec.verb] ??= []).unshift(rule);
}

// ROOM 33's LISTENING (doc 28 Part Five, doc 45; errata 70, 71 E). The void's
// position, radius and reach are the annotation's tuning (doc 57 F2: "tuning
// for the builder, judged by Tyler's ear"); the taps are the rendered files and
// their measured tails; the void's one line is read from the documents, never
// carried in the annotation.
if (ann.listening) {
  const spec = ann.listening;
  const voidSubject = MERGED?.subjects.find((one) => one.name === spec.voidSubject);
  const line = voidSubject?.LISTEN_TO?.[0];
  if (!line) fail(`listening: ${MERGED_PATH} writes no LISTEN for "${spec.voidSubject}"`);
  if (!built.hotspots.some((one) => one.id === spec.surface)) fail(`listening: no hotspot "${spec.surface}" in this room`);
  const taps = JSON.parse(read(spec.tapsFrom));
  built.listening = {
    surface: spec.surface, void: spec.void, taps: taps.taps, voidSound: taps.void,
    found: { say: line, set: { [spec.foundFlag]: true, ...(spec.foundSet ?? {}) },
      ...(spec.completes ? { completes: spec.completes } : {}) },
    foundFlag: spec.foundFlag, tune: spec.tune,
    ...(spec.fork ? { fork: { src: taps.fork.src, onceFlag: spec.fork.onceFlag } } : {}),
    ...(spec.tapItem ? { tapItem: spec.tapItem } : {}),
    note: spec.note,
  };
}

// A BEAT ON A REPEATED LOOK (doc 48 S2 beat 3, doc 54: "S2's beat 3 fires
// on the second LOOK at the grave, so THE GRAVE's LOOK 2 below plays and then
// Hob speaks"). The subject's ordinary rule records the first look
// (`firstFlag`); the second plays the subject's own second line, then the
// beat's words, read from the script table's row, by the beat's speaker.
for (const spec of ann.beatOnRepeat ?? []) {
  const hotspot = built.hotspots.find((one) => one.id === spec.hotspot);
  if (!hotspot) fail(`beatOnRepeat: no hotspot "${spec.hotspot}" in this room`);
  const rules = hotspot.responses[spec.verb] ?? [];
  const ordinary = rules.find((rule) => rule.repeat?.length && !rule.when);
  if (!ordinary) fail(`beatOnRepeat: ${spec.hotspot} ${spec.verb} has no ordinary rule with a second line`);
  const words = beatQuotes(spec, sectionBody(spec.ref, 'beatOnRepeat'), 'beatOnRepeat');
  ordinary.set = { ...(ordinary.set ?? {}), [spec.firstFlag]: true };
  rules.unshift({ when: { ...(spec.when ?? {}), [spec.firstFlag]: true }, say: ordinary.repeat[0],
    then: words.map((line) => ({ speaker: spec.speaker, line })), ...(spec.set ? { set: spec.set } : {}),
    sceneLine: `${spec.ref} · beat ${spec.row}` });
  hotspot.responses[spec.verb] = rules;
}

// A BARK A SCRIPT WRITES (doc 48 S2 beat 2: "Sowerby's eulogy loops as
// ambient bark"). The quoted words of the row are the figure's bark in every
// reputation state -- a eulogy does not change with what the town thinks of
// the deceased -- written into its ambient file, never typed there.
if (WRITE) for (const spec of ann.ambientBarks ?? []) {
  const words = beatQuotes(spec, sectionBody(spec.ref, 'ambientBarks'), 'ambientBarks');
  const npc = JSON.parse(read(spec.file));
  const states = JSON.parse(read('content/reputation.json')).states;
  npc.barks = Object.fromEntries(states.map((state) => [state, words[0]]));
  npc.barksNote = `Read by tools/compile-room.mjs from ${spec.ref}, beat ${spec.row}: the same words in every state.`;
  writeFileSync(spec.file, `${JSON.stringify(npc, null, 1)}\n`);
}

// A SUBJECT THAT OPENS A CHOICE (errata 92 E). Doc 04 Part Three's letters
// home are "available in Thad's hotel room in every act": the annotation's
// `opensTree.<id>` names the verb, the tree and the acts it opens in, and the
// response is the tree itself -- no line, nothing set. `lastLetter` names the
// act the tree has no node for ("the only version offered. No choice.") and
// the field of the extracted tree file its lines are read from; the first is
// the response, the rest follow it. A tree the file does not hold, or an act
// span that is not N-M, is a build failure.
for (const [id, spec] of Object.entries(ann.opensTree ?? {})) {
  const hotspot = built.hotspots.find((one) => one.id === id);
  if (!hotspot) fail(`opensTree: no hotspot "${id}" in this room`);
  const tree = JSON.parse(read(spec.file));
  if (tree.id !== spec.tree) fail(`opensTree: ${spec.file} holds ${tree.id}, not ${spec.tree}`);
  const span = /^(\d)-(\d)$/.exec(String(spec.acts));
  if (!span) fail(`opensTree: acts "${spec.acts}" on ${id} is not N-M`);
  const rules = [{ when: { ACT: { atLeast: Number(span[1]), atMost: Number(span[2]) } }, dialogue: spec.tree }];
  if (spec.lastLetter) {
    const lines = tree[spec.lastLetter.field];
    if (!Array.isArray(lines) || !lines.length) fail(`opensTree: ${spec.file} has no ${spec.lastLetter.field} lines`);
    // ERRATA 124 (the bookends audit): the Act IV letter says "The gold is
    // real", and Act IV opens here before any gold is found, so a player who
    // had used the letters in every act read the ending in its first minute.
    // `until` holds it back to the state that makes it true; before that, the
    // subject answers with one of its own LOOK lines (`before`), never a new one.
    const until = spec.lastLetter.until ?? {};
    rules.push({ when: { ACT: spec.lastLetter.act, ...until }, say: lines[0], ...(lines.length > 1 ? { then: lines.slice(1) } : {}) });
    if (spec.lastLetter.before) {
      const own = hotspot.responses[spec.lastLetter.before.verb]?.find((rule) => !rule.when);
      const said = own ? [own.say, ...(own.repeat ?? [])][spec.lastLetter.before.line] : undefined;
      if (!said) fail(`opensTree: ${id} has no ${spec.lastLetter.before.verb} line ${spec.lastLetter.before.line} to answer with before the last letter`);
      rules.push({ when: { ACT: spec.lastLetter.act }, say: said });
    }
  }
  hotspot.responses[spec.verb] = [...rules, ...(hotspot.responses[spec.verb] ?? [])];
}

// A VERB'S ANSWER WRITTEN AS A BULLET (doc 111, THE LINES). Doc 111 writes a subject's cases under a bold label --
// `**THE SÉANCE TABLE** · USE`, then `- *while the lamp is lit* — "..."` and `- *in the dark* — *(...)* "..." → ...`;
// `**THE RACCOON** · *in the hole, ...*`, then `- PICK UP, *or* USE — "..."` -- and its wrong tries as bullets of their
// own (`- **MR. FRAME, AT THE TABLE** · TALK TO — **FRAME:** "..." — *"..."* — ...`). The annotation's `docBullets`
// names the section, the label the bullets follow (`head`, or none for a bullet that stands alone), how the bullet
// starts (`bullet`), the verbs, the condition, and what it does (`set`, `grants`, `completes`, `dialogue`); `thenBlock`
// names a bold label whose `> ` lines follow it (doc 111's THE SÉANCE, heard from under the table). The words are read
// in order: `**NAME:**` is the annotation's speaker (none is Thad), `*"..."*` is Thad inside another's line,
// `*(beat)*` and `*(pause)*` are the speaker's "…", any other `*(...)*` is a direction by whoever speaks next on the
// line, `*(second)*` begins the words for the second time, and an arrow ends the words. Never typed here.
function bulletWords(text, spec, what) {
  const first = [];
  const second = [];
  let into = first;
  let speaker = 'thad';
  const [spoken] = text.split('→');
  const tokens = [...spoken.matchAll(/\*\*([A-Z][A-Z.' -]*):\*\*|\*"([^"]+)"\*|\*\(([^)]+)\)\*|"([^"]+)"/g)];
  for (let n = 0; n < tokens.length; n += 1) {
    const [, who, italic, note, quote] = tokens[n];
    if (who !== undefined) {
      speaker = spec.speakers?.[who];
      if (!speaker) fail(`${what}: "${who}" speaks in ${spec.ref} and the annotation's speakers do not name them`);
    } else if (italic !== undefined) {
      into.push({ speaker: 'thad', line: italic });
    } else if (note !== undefined) {
      if (/^second$/i.test(note.trim())) { into = second; continue; }
      const next = tokens.slice(n + 1).find((t) => t[1] !== undefined || t[2] !== undefined || t[4] !== undefined);
      const by = next?.[1] !== undefined ? (spec.speakers?.[next[1]] ?? speaker) : next?.[2] !== undefined ? 'thad' : speaker;
      if (/^(beat|pause|long pause)$/i.test(note.trim())) into.push({ speaker: by, line: '…' });
      else into.push({ speaker: by, line: note.trim(), direction: true });
    } else into.push({ speaker, line: quote });
  }
  if (!first.length) fail(`${what}: ${spec.ref} "${spec.bullet}" has no words`);
  return { first, second };
}
function docBullet(spec) {
  const body = sectionBody(spec.ref, 'docBullets');
  const lines = body.split('\n');
  let from = 0;
  if (spec.head) {
    const heads = lines.map((one, n) => [one, n]).filter(([one]) => one.startsWith(spec.head));
    if (heads.length !== 1) fail(`docBullets: ${spec.ref} has ${heads.length} lines starting ${spec.head}`);
    from = heads[0][1] + 1;
  }
  // Under a label, its own bullets only: the run of `- ` lines that follows it.
  const run = [];
  for (const one of lines.slice(from)) {
    if (one.startsWith('- ')) run.push(one);
    else if (spec.head && (one.trim() || run.length)) break;
  }
  const found = run.filter((one) => one.startsWith(spec.bullet));
  if (found.length !== 1) fail(`docBullets: ${spec.ref} has ${found.length} bullets starting ${spec.bullet}${spec.head ? ` under ${spec.head}` : ''}`);
  const words = found[0].slice(spec.bullet.length);
  const dash = words.indexOf(' — ');
  if (dash < 0) fail(`docBullets: ${spec.bullet} has no " — " before its words`);
  const { first, second } = bulletWords(words.slice(dash + 3), spec, 'docBullets');
  const after = [];
  if (spec.thenBlock) {
    const at = lines.findIndex((one) => one.startsWith(`**${spec.thenBlock}**`));
    if (at < 0) fail(`docBullets: ${spec.ref} has no **${spec.thenBlock}**`);
    // A line that is only a direction is the last speaker's (doc 111: "*(A silence is held.)*" after her call).
    let last = 'thad';
    for (const one of lines.slice(at + 1)) {
      if (!one.startsWith('> ')) { if (after.length) break; continue; }
      const said = bulletWords(one.slice(2), spec, 'docBullets thenBlock').first;
      const named = /^\*\*[A-Z][A-Z.' -]*:\*\*/.test(one.slice(2));
      const quoted = /"/.test(one.replace(/\*\([^)]*\)\*/g, ''));
      for (const word of said) after.push(!named && !quoted && word.direction ? { ...word, speaker: last } : word);
      if (named) last = said.at(-1).speaker;
    }
    if (!after.length) fail(`docBullets: **${spec.thenBlock}** has no lines`);
  }
  if (second.some((one) => one.speaker !== first[0].speaker || one.direction)) {
    fail(`docBullets: ${spec.bullet}'s second time is not its first speaker's words: it cannot be a repeat`);
  }
  const [lead, ...rest] = first;
  const then = [...rest, ...after].map((one) => (one.speaker === 'thad' && !one.direction ? one.line : one));
  return {
    ...(spec.when ? { when: spec.when } : {}),
    say: lead.line, ...(lead.speaker !== 'thad' ? { by: lead.speaker } : {}), ...(lead.direction ? { direction: true } : {}),
    ...(then.length ? { then } : {}),
    ...(second.length ? { repeat: second.map((one) => one.line) } : {}),
    ...(spec.set ? { set: spec.set } : {}), ...(spec.grants ? { grants: spec.grants } : {}),
    ...(spec.completes ? { completes: spec.completes } : {}), ...(spec.dialogue ? { dialogue: spec.dialogue } : {}),
    // HIS PICTURE WHILE THE LINES ARE SAID (ResponseRule.holds; errata 238): doc 111's coat dropped over the raccoon,
    // Thad holding the bundle, a frame of his clip a line.
    ...(spec.holds ? { holds: spec.holds } : {}),
    sceneLine: `${spec.ref} · ${spec.head ? `${spec.head} ` : ''}${spec.bullet}`,
  };
}
// A BULLET MAY ANSWER FOR A PERSON (doc 113, B: `**NICKEL PRATT** · *on the claim*`): `person` names the ambient figure
// instead of a hotspot, and the rule goes ahead of that figure's own lines (peopleResponses), which are gathered
// further down; so these are kept and laid in once they exist.
const personBullets = [];
const chainEnds = [];
for (const spec of [...(ann.docBullets ?? [])].reverse()) {
  if (spec.person) {
    if (!(ann.ambient ?? built.ambient ?? []).includes(spec.person)) fail(`docBullets: no figure "${spec.person}" in this room`);
    personBullets.push([spec, docBullet(spec)]);
    continue;
  }
  const hotspot = built.hotspots.find((one) => one.id === spec.hotspot);
  if (!hotspot && !spec.endsChain) fail(`docBullets: no hotspot "${spec.hotspot}" in this room`);
  const rule = docBullet(spec);
  if (spec.endsChain) { chainEnds.push([spec, rule]); continue; }
  for (const verb of spec.verbs) (hotspot.responses[verb] ??= []).unshift({ ...rule });
}

// RULES THAT ANSWER A VERB IN A STATE (errata 96 F). The annotation's
// `verbRules` lists them in the order they are tried, each ahead of the
// subject's ordinary lines: a `dialogue` to open (RAC_A1, on the first TALK
// TO), or words read from a document line -- `ref` and `startsWith` find the
// line; its first quoted segment is the line and the rest are its repeats
// (doc 57 A5's "TALK TO, *named*", three times). `verbs: "ALL"` is every verb
// (doc 54's fumes: "any verb on THE HOLE or THE RACCOON").
const ALL_VERBS = JSON.parse(read('content/ui/verbs.json')).verbs.map((verb) => verb.id).filter((id) => id !== 'WALK_TO');
for (const spec of [...(ann.verbRules ?? [])].reverse()) {
  const hotspot = built.hotspots.find((one) => one.id === spec.hotspot);
  if (!hotspot) fail(`verbRules: no hotspot "${spec.hotspot}" in this room`);
  let rule;
  if (spec.dialogue) {
    // It may write as it opens (errata 239: back under the table's cloth, with nothing said).
    rule = { when: spec.when, dialogue: spec.dialogue, ...(spec.set ? { set: spec.set } : {}) };
  } else {
    const [path, heading] = spec.ref.split('::');
    const text = read(path);
    const at = text.indexOf(heading);
    if (at < 0) fail(`verbRules: ${path} has no section "${heading}"`);
    const line = text.slice(at).split('\n').find((one) => one.startsWith(spec.startsWith));
    if (!line) fail(`verbRules: no line starting "${spec.startsWith}" in ${spec.ref}`);
    // `**X** · VERB — "..."`, or doc 108's numbered run under a subject, `**TALK TO** 1 "..." · 2 "..."` (errata 199).
    const said = line.includes(' — ') ? line.split(' — ').slice(1).join(' — ') : line.slice(spec.startsWith.length);
    const words = [...said.replace(/\*\([^)]*\)\*/g, '').matchAll(/"([^"]+)"/g)].map((m) => m[1]);
    if (!words.length) fail(`verbRules: "${spec.startsWith}" has no quoted line`);
    // ONE LINE WRITTEN FOR ONE STATE is a scene line, as doc 57's are: the
    // three-variant rule is the subject's ordinary chain's, which follows it.
    rule = { when: spec.when, say: words[0], ...(words.length > 1 ? { repeat: words.slice(1) } : { sceneLine: true }) };
  }
  const verbs = spec.verbs === 'ALL' ? ALL_VERBS : spec.verbs;
  for (const verb of verbs) (hotspot.responses[verb] ??= []).unshift({ ...rule });
}
// WHAT AN ORDINARY LOOK WRITES (errata 278). The annotation's
// `verbSets.<hotspot>.<VERB>` puts a `set` on the subject's own written
// chain -- the entry with no condition -- so the line read is the line it
// always was, its repeats follow as before, and reading it is remembered:
// the livery's board of names, whose first LOOK says somebody took Grievance
// out twelve years ago, opens the question asked from it (doc 125).
for (const [id, verbs] of Object.entries(ann.verbSets ?? {})) {
  const hotspot = built.hotspots.find((one) => one.id === id);
  if (!hotspot) fail(`verbSets: no hotspot "${id}" in this room`);
  for (const [verb, set] of Object.entries(verbs)) {
    const own = (hotspot.responses[verb] ?? []).filter((rule) => !rule.when && !rule.afterPuzzles && !rule.untilPuzzles && rule.say);
    if (own.length !== 1) fail(`verbSets: ${id} ${verb} has ${own.length} unconditioned written entries, not one`);
    own[0].set = { ...(own[0].set ?? {}), ...set };
  }
}
// AN OVERRIDE THAT HOLDS ONLY IN A STATE (errata 96 F). Errata 68 E: doc 49's
// THE RACCOON'S FORMER RESIDENCE · OPEN "is THE HOLE after A5". The
// annotation's `overrideWhen.<id>.<VERB>` moves that override into a rule
// with its condition; before it, the verb's ordinary refusal answers.
for (const [id, verbs] of Object.entries(ann.overrideWhen ?? {})) {
  const hotspot = built.hotspots.find((one) => one.id === id);
  if (!hotspot) fail(`overrideWhen: no hotspot "${id}" in this room`);
  for (const [verb, when] of Object.entries(verbs)) {
    const line = hotspot.overrides?.[verb];
    if (!line) fail(`overrideWhen: ${id} has no ${verb} override to gate`);
    delete hotspot.overrides[verb];
    (hotspot.responses[verb] ??= []).unshift({ when, say: line });
  }
  if (hotspot.overrides && !Object.keys(hotspot.overrides).length) delete hotspot.overrides;
}
// A CHAIN WHOSE LATER LINES WAIT (errata 340). `chainWaits.<id>.<VERB>` is the state in which only the chain's first
// line is said: the Registrar's ledger, whose second and third looks are about Claim One, before the filing that tells
// Thad what Claim One is to him. No line is written for it; the first is the first, and the rest follow once it lifts.
for (const [id, verbs] of Object.entries(ann.chainWaits ?? {})) {
  const hotspot = built.hotspots.find((one) => one.id === id);
  if (!hotspot) fail(`chainWaits: no hotspot "${id}" in this room`);
  for (const [verb, when] of Object.entries(verbs)) {
    const own = (hotspot.responses[verb] ?? []).filter((rule) => !rule.when && rule.say && rule.repeat?.length);
    if (own.length !== 1) fail(`chainWaits: ${id} ${verb} has ${own.length} unconditioned chains, not one`);
    hotspot.responses[verb].unshift({ when, say: own[0].say, sceneLine: true });
  }
}
// AN OVERRIDE THAT IS REMEMBERED (errata 340). `overrideSets.<id>.<VERB>` moves the override into the verb's last,
// unconditioned rule with a `set`: the line is the line it was, and having tried it is recorded. Prosperity's raccoon:
// a failed try at shifting him is what opens the livery man's blanket question.
for (const [id, verbs] of Object.entries(ann.overrideSets ?? {})) {
  const hotspot = built.hotspots.find((one) => one.id === id);
  if (!hotspot) fail(`overrideSets: no hotspot "${id}" in this room`);
  for (const [verb, set] of Object.entries(verbs)) {
    const line = hotspot.overrides?.[verb];
    if (!line) fail(`overrideSets: ${id} has no ${verb} override to remember`);
    delete hotspot.overrides[verb];
    (hotspot.responses[verb] ??= []).push({ say: line, set });
  }
  if (hotspot.overrides && !Object.keys(hotspot.overrides).length) delete hotspot.overrides;
}
// A SUBJECT'S OTHER NAME IN A LATER STATE, WRITTEN AS A BOLD SUBJECT OF ITS SECTION (doc 109: `**THE NAIL** *(after G9,
// when the watch has gone with Vessel)*` under THE WATCH). `hotspotNames` gives the condition and the name, and the name
// must stand in bold in the cited section, so it is read, never invented.
for (const [id, list] of Object.entries(ann.hotspotNames ?? {})) {
  const hotspot = built.hotspots.find((one) => one.id === id);
  if (!hotspot) fail(`hotspotNames: no hotspot "${id}" in this room`);
  hotspot.names = list.map((one) => {
    if (!sectionBody(one.ref, 'hotspotNames').includes(`**${one.name}**`)) fail(`hotspotNames: ${one.ref} writes no **${one.name}**`);
    return { when: one.when, name: one.name };
  });
}
// WHAT A SUBJECT IS CALLED, BY STATE (errata 96 E): `namesFrom` reads a tree's
// naming options (`displayName`) and the counter they set.
for (const spec of ann.namesFrom ?? []) {
  const hotspot = built.hotspots.find((one) => one.id === spec.hotspot);
  if (!hotspot) fail(`namesFrom: no hotspot "${spec.hotspot}" in this room`);
  const tree = JSON.parse(read(spec.tree));
  const names = Object.values(tree.nodes).flatMap((node) => node.options)
    .filter((option) => option.displayName && option.set?.[spec.counter] !== undefined)
    .map((option) => ({ when: { [spec.counter]: option.set[spec.counter] }, name: option.displayName }));
  if (!names.length) fail(`namesFrom: ${spec.tree} names nothing by ${spec.counter}`);
  hotspot.names = names;
}

// DOC 57'S RUNNING GAG ON A ROOM'S BOARD. "After each event below, its next
// LOOK is that edition's line (then its ordinary lines resume), and
// MISSPELLINGS_SEEN counts it." The annotation's `headlines` names the board,
// the section and the counter; the editions are read from the document, each
// `*after A3* — "..."` line in order. Each becomes a LOOK rule gated on its
// event's completion and on not yet having been seen; the latest event's
// edition is tried first, and seeing it marks it and every older one seen, so
// a stale edition never surfaces later. Thad reads them: his lines.
if (ann.headlines) {
  const spec = ann.headlines;
  const hotspot = built.hotspots.find((one) => one.id === spec.hotspot);
  if (!hotspot) fail(`headlines: no hotspot "${spec.hotspot}" in this room`);
  const [path, heading] = spec.ref.split('::');
  const text = read(path);
  const at = text.indexOf(heading);
  if (at < 0) fail(`headlines: ${path} has no section "${heading}"`);
  const rest = text.slice(at + heading.length);
  const body = rest.slice(0, (/\n---\n/.exec(rest) ?? { index: rest.length }).index);
  const editions = [...body.matchAll(/^> (?:\*\*[^*]+\*\* · LOOK, )?\*after ([A-F]\d+)\* — "([^"]+)"/gm)]
    .map((m) => ({ event: m[1], line: m[2] }));
  if (editions.length < 2) fail(`headlines: ${spec.ref} gives ${editions.length} edition(s)`);
  const seen = (event) => `${spec.seenPrefix}${event}_SEEN`;
  const rules = editions.map((edition, index) => ({
    afterPuzzles: [edition.event],
    when: { [seen(edition.event)]: false },
    say: edition.line,
    set: Object.fromEntries(editions.slice(0, index + 1).map((one) => [seen(one.event), true])),
    add: { [spec.counter]: 1 },
    sceneLine: `${spec.ref} · after ${edition.event}`,
  })).reverse();
  (hotspot.responses.LOOK_AT ??= []).unshift(...rules);
}

// SMALLEST RECT FIRST, because resolution takes the first hit and the writing
// gives no order at all. false_fronts is 3040x290 and covers the sign, the
// steeple and the notices; listed before them it swallows all three and the
// sign becomes unclickable -- which is exactly what the first compile did.
// Area order is not a preference, it is the only order that lets a small
// hotspot inside a large one ever be reached.
built.hotspots.sort((a, b) => (a.rect[2] * a.rect[3]) - (b.rect[2] * b.rect[3]));

// A RANGE DOCUMENT WRITES ITS EXITS TOO (doc 25's `## Exits`, a bold
// `**THE STREET DOOR → Room 2**` and numbered runs under it). Nothing read
// them, so Rooms 5 and 7 kept their doors' words from the live file, and
// errata 100's rewrite of doc 25 did not reach them; check-room-lines-sourced
// said so.
function rangeDocExits(text) {
  const out = new Map();
  const at = text.search(/^## Exits?\s*$/m);
  if (at < 0) return out;
  let current = null;
  for (const line of text.slice(at).split('\n').slice(1)) {
    if (/^#{1,2} /.test(line)) break;
    const head = /^\*\*(THE [A-Z' ]+?)\s*(?:→|->)\s*Room\s+\d+\*\*\s*$/.exec(line);
    if (head) { current = head[1].trim(); out.set(current, {}); continue; }
    const row = /^\*\*(LOOK|LISTEN)\*\*\s+(.+)$/.exec(line);
    if (!row || !current) continue;
    const numbered = [...row[2].matchAll(/(\d+)\s*"([^"]*)"/g)].map((m) => ({ n: Number(m[1]), say: m[2] }));
    if (!numbered.length) continue;
    out.get(current)[VERBS[row[1]]] = {
      first: numbered.find((v) => v.n === 1)?.say ?? null,
      rest: numbered.filter((v) => v.n > 1).map((v) => v.say),
    };
  }
  return out;
}
const exitLines = !ROOM_DOC ? new Map() : ROOM_DOC_IS_RANGE ? rangeDocExits(ROOM_DOC_TEXT) : roomDocExits(ROOM_DOC_TEXT);
// A MERGED ROOM'S EXIT IS ONE OF ITS SUBJECTS (the annotation's `exitSubjects`):
// doc 54 writes THE DOOR TO THE BAR with three LOOK and three LISTEN like the
// table beside it, and doc 20 makes it the way out. Compiled as the exit with
// those lines and its doc 49 overrides; never also a hotspot.
// A BEAT PLAYED AT A DOOR (errata 84 E): the annotation names a document's
// bullet (`- **Beat 4** ...`) and what it does; the WORDS are the bullet's
// quoted lines before its "Then", Thad's unless a `**NAME:**` leads them.
function transitBeat(spec) {
  const [path, heading] = spec.ref.split('::');
  const text = read(path);
  const at = text.indexOf(heading);
  if (at < 0) fail(`transitScene: ${path} has no section "${heading}"`);
  const rest = text.slice(at + heading.length);
  const body = rest.slice(0, (/\n## |\n---\n/.exec(rest) ?? { index: rest.length }).index);
  // ONE OF A NUMBERED RUN (doc 109, STOPPED BY THE LOOKOUT: `**LOOKOUT:** 1 "..." · 2 "..." · 3 "..."`, said one a
  // time, in order): `pick` is the run's number, and only that line is the beat.
  const quotes = beatQuotes(spec, body, 'transitScene');
  if (spec.pick !== undefined && !quotes[spec.pick - 1]) fail(`transitScene: ${spec.ref} has no line ${spec.pick}`);
  const [first, ...more] = spec.pick !== undefined ? [quotes[spec.pick - 1]] : quotes;
  const by = spec.speaker && spec.speaker !== 'thad' ? spec.speaker : null;
  // LINES THAT FOLLOW FROM AN EXTRACTED FILE (doc 48 S7 beat 4: "The letter,
  // Act IV, over black"): the field of the file the extraction wrote, each line
  // Thad's, over black when the spec says so. Never typed here.
  const after = spec.thenFrom ? (() => {
    const lines = JSON.parse(read(spec.thenFrom.file))[spec.thenFrom.field];
    if (!Array.isArray(lines) || !lines.length) fail(`transitScene: ${spec.thenFrom.file} has no ${spec.thenFrom.field} lines`);
    return lines.map((line) => ({ speaker: 'thad', line, ...(spec.thenFrom.overBlack ? { overBlack: true } : {}) }));
  })() : [];
  const following = [...(by ? more.map((line) => ({ speaker: by, line })) : more), ...after];
  // THE BEAT'S OWN PICTURE, PERFORMED (doc 48 S7 beat 3, errata 99 P): the
  // table row's description up to `directionUntil` is played first as a stage
  // direction, and the line follows it. For a beat whose picture is not drawn.
  if (spec.directionUntil) {
    const row = new RegExp(`^\\| ${spec.row} \\| ([^|]+) \\|`, 'm').exec(body);
    if (!row) fail(`transitScene: ${spec.ref} has no row ${spec.row}`);
    const cut = row[1].indexOf(spec.directionUntil);
    if (cut < 0) fail(`transitScene: row ${spec.row} has no "${spec.directionUntil}"`);
    const picture = row[1].slice(0, cut).trim();
    return { ...(spec.when ? { when: spec.when } : {}), say: picture, direction: true,
      then: [{ speaker: by ?? 'thad', line: first }, ...following],
      ...(spec.set ? { set: spec.set } : {}), ...(spec.stays ? { stays: true } : {}),
      sceneLine: `${spec.ref} · ${spec.bullet ?? `beat ${spec.row}`}` };
  }
  // A BEAT PLAYED WHERE THE EXIT GOES (errata 121 B): doc 48 S7 beat 3 is "at the coach stop", so its
  // picture is that room's and its words are said there, `pause` seconds after he arrives.
  const arrival = spec.arrives ? { arrives: true, ...(spec.pause ? { pause: spec.pause } : {}) } : {};
  return { ...arrival, ...(spec.when ? { when: spec.when } : {}), say: first, ...(by ? { by } : {}),
    ...(following.length ? { then: following } : {}),
    ...(spec.set ? { set: spec.set } : {}), ...(spec.stays ? { stays: true } : {}),
    // HIS PICTURE WHILE HE SAYS IT (doc 48 S1 beat 4, "holding the deed wrong side up"): a clip of his,
    // one frame per line in order (errata 197).
    ...(spec.holds ? { holds: spec.holds } : {}),
    sceneLine: `${spec.ref} · ${spec.bullet ?? (spec.bold && spec.pick !== undefined ? `${spec.bold} ${spec.pick}` : spec.bold) ?? (spec.item !== undefined ? `item ${spec.item}` : `beat ${spec.row}`)}` };
}

// THE QUOTED WORDS OF ONE BEAT, read three ways: a bold bullet (`- **Beat 4**
// ...`, the words before its "Then"), a plain bullet named by how it starts
// (doc 57 E7: `- During the funeral, Room 31's exits are refused: "..."`), or
// a script table's row by its beat number (doc 48 S2: `| 3 | ... "Good
// turnout." Beat. "Better than mine." ... |`). Every quote is one line, in
// order, all by one speaker (the spec's).
function beatQuotes(spec, body, what) {
  const esc = (v) => v.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  let m;
  if (spec.row !== undefined) {
    m = new RegExp(`^\\| ${esc(String(spec.row))} \\| (.+)$`, 'm').exec(body);
    if (!m) fail(`${what}: ${spec.ref} has no table row ${spec.row}`);
  } else if (spec.item !== undefined) {
    // A NUMBERED LIST'S ITEM (doc 108, THE MINE · BACK WHERE HE STARTED: `1. "Ah. I've been here."`).
    m = new RegExp(`^${esc(String(spec.item))}\\. (.+)$`, 'm').exec(body);
    if (!m) fail(`${what}: ${spec.ref} has no item ${spec.item}`);
  } else if (spec.bold !== undefined) {
    // A BOLD-LABELLED LINE (doc 108: `**THE WAY THROUGH** *(when it is said)* — "..."`); its note is not a line.
    m = new RegExp(`^\\*\\*${esc(spec.bold)}\\*\\*(.+)$`, 'm').exec(body);
    if (!m) fail(`${what}: ${spec.ref} has no **${spec.bold}** line`);
    m = [m[0], m[1].replace(/\*\([^)]*\)\*/g, '')];
  } else {
    m = new RegExp(`^- \\*\\*${esc(spec.bullet)}\\*\\* (.+)$`, 'm').exec(body)
      ?? new RegExp(`^- (${esc(spec.bullet)}.+)$`, 'm').exec(body);
    if (!m) fail(`${what}: ${spec.ref} has no "- **${spec.bullet}**" bullet`);
  }
  // A beat's own words may hold a "Then" (the Colonel's "Already? Then come back when you're hungry."): `whole`
  // reads the line entire, where the default cuts a table row at its "Then the act card".
  const [spoken] = spec.whole ? [m[1]] : m[1].split(/\sThen\s/);
  const lines = [...spoken.matchAll(/"([^"]+)"/g)].map((q) => q[1].replace(/\*/g, ''));
  if (!lines.length) fail(`${what}: ${spec.ref} "${spec.bullet ?? spec.row}" has no spoken line`);
  return lines;
}

function sectionBody(ref, what) {
  const [path, heading] = ref.split('::');
  const text = read(path);
  // A HEADING AT THE START OF A LINE, AND THE WHOLE OF IT (doc 109: "## THE GROG TENT" is also inside Room 51's
  // "### THE GROG TENT *(the way in)*", which comes first); the plain first match only where no line starts with it.
  const esc = heading.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const whole = new RegExp(`(^|\\n)${esc}(?=\\n| \\*|$)`).exec(text);
  const at = whole ? whole.index + whole[1].length : text.indexOf(heading);
  if (at < 0) fail(`${what}: ${path} has no section "${heading}"`);
  const rest = text.slice(at + heading.length);
  return rest.slice(0, (/\n## |\n---\n/.exec(rest) ?? { index: rest.length }).index);
}

// A WAY WHOSE WORDS ARE IN A PUZZLE'S SECTION, not an examine pass (doc 57 F1:
// `> **THE GAP** — LOOK 1 "..." · 2 "..." · 3 "..." | LISTEN 1 "..." · ...`).
function linesFrom(ref, name) {
  const body = sectionBody(ref, `exitSubjects ${name}`);
  const esc = (v) => v.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const m = new RegExp(`^> \\*\\*${esc(name)}\\*\\* — (.+)$`, 'm').exec(body);
  if (!m) fail(`exitSubjects ${name}: ${ref} writes no "> **${name}** — LOOK ... | LISTEN ..." line`);
  const out = { name };
  for (const half of m[1].split(' | ')) {
    const verb = /^LOOK\b/.test(half) ? 'LOOK_AT' : /^LISTEN\b/.test(half) ? 'LISTEN_TO' : null;
    if (!verb) fail(`exitSubjects ${name}: "${half.slice(0, 20)}" is neither LOOK nor LISTEN`);
    out[verb] = [...half.matchAll(/"([^"]+)"/g)].map((q) => q[1]);
  }
  return out;
}

const subjectExits = MERGED ? Object.entries(ann.exitSubjects ?? {}).map(([key, spec]) => {
  // ONE WAY, TWO DESTINATIONS (doc 107: after the first crossing THE OLD MINE goes straight to the ledge). A second
  // spec for the same way is keyed "NAME#2"; it is the same subject, `stateOf` the first, never live with it.
  const name = key.replace(/#\w+$/, '');
  // An exit with no LOOK or LISTEN of its own and only doc 49's refusal is
  // filed under `exitsAndUnplaced` (Room 14's THE GATE, errata 87 E).
  // A way whose words are another document's keeps the refusals doc 49 wrote for
  // it (errata 189: Boot Hill's gate and its CLOSE).
  const fromLines = spec.linesFrom ? linesFrom(spec.linesFrom, name) : undefined;
  const refusals = MERGED.exitsAndUnplaced?.[name] ?? MERGED.subjects.find((s) => s.name === name)?.overrides;
  if (fromLines && refusals) fromLines.overrides = refusals;
  const subject = fromLines
    ?? MERGED.subjects.find((s) => s.name === name)
    ?? (MERGED.exitsAndUnplaced?.[name] ? { name, overrides: MERGED.exitsAndUnplaced[name] } : undefined)
    // A way no examine pass writes, whose only words are a puzzle's (doc 57
    // A4's "Room 22's way up to the claims"): a stub, by its declared name.
    ?? (spec.stub || spec.pending ? { name } : undefined);
  if (!subject) fail(`exitSubjects names "${name}", which ${MERGED_PATH} does not write`);
  const responses = {};
  // An exit that is also a hotspot (alsoHotspot) leaves the subject's words to
  // the hotspot, which carries them: the same line in two places is a duplicate.
  for (const verb of spec.alsoHotspot ? [] : ['LOOK_AT', 'LISTEN_TO']) {
    const lines = subject[verb] ?? [];
    if (lines.length) responses[verb] = [lines.length > 1 ? { say: lines[0], repeat: lines.slice(1) } : { say: lines[0] }];
  }
  return { id: spec.id, name, rect: ann.exits[spec.id], colour: 0, to: spec.to, responses,
    ...(subject.overrides && !spec.alsoHotspot ? { overrides: subject.overrides } : {}), fallback: [],
    defaultVerb: spec.defaultVerb ?? 'WALK_TO',
    ...(spec.setOnTransit ? { setOnTransit: spec.setOnTransit } : {}),
    ...(spec.setOnTransitWhen ? { setOnTransitWhen: spec.setOnTransitWhen } : {}),
    ...(spec.completesOnTransit ? { completesOnTransit: spec.completesOnTransit } : {}),
    ...(spec.transitScene ? { transitScene: spec.transitScene.map(transitBeat) } : {}),
    ...(spec.note ? { note: spec.note } : {}),
    ...(spec.stateOf ? { stateOf: spec.stateOf } : {}),
    // A door no document gives a LOOK or LISTEN (errata 72 F; Room 14's gate).
    ...(spec.stub ? { stub: true } : {}),
    // A way that opens later (Room 18's stairs, after A2).
    ...(spec.when ? { when: spec.when } : {}),
    // A way open only with something in hand (doc 57 A4: the map).
    ...(spec.holding ? { holding: spec.holding } : {}),
    ...(ann.exitWalkTo?.[spec.id] ? { walkTo: ann.exitWalkTo[spec.id] } : {}) };
}) : [];
// A WAY WHOSE DESTINATION IS NOT BUILT YET (errata 95 F): only its closed
// stand-in is built, below; the exit itself comes with the room it leads to.
const pendingExits = subjectExits.filter((exit) => Object.values(ann.exitSubjects ?? {}).some((spec) => spec.id === exit.id && spec.pending));
const openExits = subjectExits.filter((exit) => !pendingExits.includes(exit));
built.exits = [...openExits, ...(live.exits ?? []).filter((e) => !subjectExits.some((s) => s.id === e.id)).map((e) => {
  const { walkTo, ...rest } = e;
  if (walkTo) oldWalkTo.set(e.id, walkTo);
  // ITS LINES FROM THE ROOM DOC, where the doc writes them (PART FOUR). An
  // exit the doc does not write keeps what the live file carries, as before.
  const written = exitLines.get(e.name);
  const responses = written ? Object.fromEntries(Object.entries(written)
    .filter(([verb, v]) => verb !== 'overrides' && v.first)
    .map(([verb, v]) => [verb, v.rest.length ? [{ say: v.first, repeat: v.rest }] : [{ say: v.first }]]))
    : null;
  return {
    ...rest,
    ...(responses && Object.keys(responses).length ? { responses: { ...(rest.responses ?? {}), ...responses } } : {}),
    ...(written?.overrides ? { overrides: { ...(rest.overrides ?? {}), ...written.overrides } } : {}),
    ...(ann.exits[e.id] ? { rect: ann.exits[e.id] } : {}),
    ...(ann.exitWalkTo?.[e.id] ? { walkTo: ann.exitWalkTo[e.id] } : {}),
  };
})];
// THE CHAIN'S LAST LINE, IN A STATE (errata 342; a docBullet with `endsChain`): the subject's own chain is said as
// written, and in the state named its last line is the bullet's. Main Street's road to the claims: "any man fool
// enough to buy it" is Thad, once he has bought it. Done here, once the exits and their written lines exist.
for (const [spec, rule] of chainEnds) {
  const subject = [...built.hotspots, ...built.exits].find((one) => one.id === spec.hotspot);
  if (!subject) fail(`docBullets endsChain: no hotspot or exit "${spec.hotspot}" in this room`);
  for (const verb of spec.verbs) {
    const own = (subject.responses?.[verb] ?? []).filter((one) => !one.when && one.say && one.repeat?.length);
    if (own.length !== 1 || !spec.when) fail(`docBullets endsChain: ${spec.hotspot} ${verb} needs one unconditioned chain and a state`);
    subject.responses[verb] = [{ when: spec.when, say: own[0].say, repeat: [...own[0].repeat.slice(0, -1), rule.say] }, ...subject.responses[verb].filter((one) => JSON.stringify(one.when) !== JSON.stringify(spec.when))];
  }
}
// A WAY NOT YET OPEN (errata 91 E). An exit subject with `closed` is, while
// `closed.when` holds, a hotspot in the exit's place: the subject's own LOOK and
// LISTEN, and walking, USE and OPEN answered by the line the document writes
// for it (Room 18's stairs before A2: the clerk's "The stairs come with a room").
for (const [name, spec] of Object.entries(ann.exitSubjects ?? {})) {
  if (!spec.closed) continue;
  const [path, heading] = spec.closed.fromRef.split('::');
  const text = read(path);
  const at = text.indexOf(heading);
  if (at < 0) fail(`exitSubjects ${name} closed: ${path} has no section "${heading}"`);
  const body = text.slice(at, text.indexOf('\n## ', at + heading.length));
  const line = body.split('\n').find((one) => one.startsWith(spec.closed.line));
  const said = line && /"([^"]+)"/.exec(line.split('—').slice(1).join('—'))?.[1];
  if (!said) fail(`exitSubjects ${name} closed: no line starting "${spec.closed.line}" in ${spec.closed.fromRef}`);
  const exit = built.exits.find((one) => one.id === spec.id) ?? pendingExits.find((one) => one.id === spec.id);
  const answer = [{ ...(spec.closed.by ? { by: spec.closed.by } : {}), say: said }];
  built.hotspots.push({
    id: `${spec.id}_closed`, stateOf: spec.id, name, rect: exit.rect, colour: 0,
    ...(spec.closed.when ? { when: spec.closed.when } : {}),
    ...(spec.closed.holding ? { holding: spec.closed.holding } : {}),
    // A way no examine pass writes is a stub in its closed state too: its
    // only words are the line it refuses with.
    ...(exit.stub ? { stub: true } : {}),
    defaultVerb: 'WALK_TO',
    responses: { ...exit.responses, WALK_TO: answer, USE: answer, OPEN: answer },
    ...(exit.walkTo ? { walkTo: exit.walkTo } : {}),
    note: `Errata 91 E: ${name} before it opens -- ${spec.closed.fromRef}.`,
  });
}
// SMALLEST FIRST AGAIN, now the stand-ins are in (ruling 32): a way's closed
// stand-in at the edge of a road must not sit under the road's own rect.
built.hotspots.sort((a, b) => (a.rect[2] * a.rect[3]) - (b.rect[2] * b.rect[3]));
// DOC 54'S OVERRIDES FOR PEOPLE, by the ambient ids that draw them. A verb
// written "(in a duel)" carries the annotation's `peopleWhen` for that phrase;
// a qualifier the annotation does not define is a build failure, not a guess.
if (MERGED) {
  const people = {};
  for (const [name, verbs] of Object.entries(MERGED.exitsAndUnplaced ?? {})) {
    if (ann.exitSubjects?.[name]) continue;
    const ids = ann.people?.[name];
    if (!ids) fail(`${MERGED_PATH} writes lines for "${name}" and the annotation's \`people\` names no figure for it`);
    for (const [key, line] of Object.entries(verbs)) {
      const parsed = /^([A-Z_]+)(?:\s*\((.+)\))?$/.exec(key);
      if (!parsed) fail(`unreadable people override "${key}" for "${name}"`);
      const [, verb, qualifier] = parsed;
      // A REPEAT, NOT A CONDITION (errata 192). Doc 54 writes a person's TALK TO "(second time)" and "(third time
      // and after)": selection counts, which an object's `say` and `repeat` already are -- the first line, then each
      // repeat in order, the last holding. So they join the verb's unconditioned rule as its `repeat`, in the order
      // written, rather than asking `peopleWhen` for a flag nobody sets.
      if (qualifier && /^(second|third|fourth|fifth) time( and after)?$/.test(qualifier)) {
        for (const id of ids) {
          const rule = (((people[id] ??= {})[verb] ??= [])).find((one) => !one.when);
          if (!rule) fail(`"${name}" ${verb} is written "(${qualifier})" before any first line for it`);
          (rule.repeat ??= []).push(line);
        }
        continue;
      }
      const when = qualifier ? ann.peopleWhen?.[qualifier] : undefined;
      if (qualifier && !when) fail(`"${name}" ${verb} is written "(${qualifier})" and the annotation's peopleWhen does not define it`);
      for (const id of ids) {
        ((people[id] ??= {})[verb] ??= []).push({ ...(when ? { when } : {}), say: line });
      }
    }
  }
  if (Object.keys(people).length) built.peopleResponses = people;
}
// A PERSON'S OWN LOOK AND LISTEN (doc 109, THE PEOPLE: `### THE LOOKOUT` then `**LOOK** 1 "..." · 2 "..." · 3 "..."`):
// the annotation's `peopleExamine` names the section by the ambient id that draws the person, and the three lines are
// the first answer and its repeats, the third holding. Read from the document, never typed here.
// An entry may also be a list of `{ ref, when, verbs }`: the Deacon's LOOK is DEKE VESSEL's once he is found (doc 109,
// "*LISTEN as before he was found.*"), so the later one is listed first, for LOOK only, with its condition.
const examineEntries = Object.entries(ann.peopleExamine ?? {})
  .flatMap(([id, value]) => (Array.isArray(value) ? value : [{ ref: value }]).map((one) => [id, one]));
for (const [id, entry] of examineEntries) {
  const ref = entry.ref;
  const [path, heading] = ref.split('::');
  const text = read(path);
  const at = text.indexOf(`\n${heading}\n`);
  if (at < 0) fail(`peopleExamine: ${path} has no "${heading}"`);
  const rest = text.slice(at + heading.length + 2);
  const body = rest.slice(0, (/^#{2,3} |^---$/m.exec(rest) ?? { index: rest.length }).index);
  for (const [verb, label] of [['LOOK_AT', 'LOOK'], ['LISTEN_TO', 'LISTEN']].filter(([v]) => !entry.verbs || entry.verbs.includes(v))) {
    const run = new RegExp(`^\\*\\*${label}\\*\\* (.+)$`, 'm').exec(body);
    if (!run) fail(`peopleExamine: ${ref} has no **${label}** run`);
    const lines = [...run[1].matchAll(/\d "([^"]+)"/g)].map((m) => m[1]);
    if (lines.length !== 3) fail(`peopleExamine: ${ref} ${label} has ${lines.length} lines, not 3`);
    // And what hearing it writes (errata 278: the livery man's hum, T_HUM_HEARD), unmarked.
    (((built.peopleResponses ??= {})[id] ??= {})[verb] ??= []).push({ ...(entry.when ? { when: entry.when } : {}), say: lines[0], repeat: lines.slice(1), ...(entry.set && (!entry.setVerbs || entry.setVerbs.includes(verb)) ? { set: entry.set } : {}) });
  }
}
for (const [spec, rule] of personBullets) {
  for (const verb of spec.verbs) ((((built.peopleResponses ??= {})[spec.person] ??= {})[verb] ??= [])).unshift({ ...rule });
}
// THE FLOOR, THE APPROACH POINTS, AND WHY THE HEIGHTS ARE THE CANON ONES.
//
// The live walk boxes stopped at x1925 -- a 3700 street with floor under half
// of it, and an arrival at 3477 standing on nothing. These span the annotation
// polygon's full width as levelled quads, because boxes are quads by rule.
//
// FIGURE HEIGHTS COME FROM THE ANNOTATION, WHICH COMES FROM THE PLATE.
//
// These were errata 54's shared 222/240/263 while doc 36 Q10 was open, on
// purpose: emitting the room's own smaller numbers would have made it
// internally consistent and quietly different from every other room, hiding
// the question instead of asking it. Q10 is ruled now.
//
// The ruling is that Room 2 is not a half-scale room but a DEEPER one. Two
// measurements of the plate agree to the pixel -- the saloon porch deck is
// 40px for about 0.6m, its batwing doorway 134px for about 2.0m -- and both
// put a man at 117px at the building line. So he arrives small at the far end
// and grows to 206 at the front of frame, against Room 1's 222 near, and beat
// 11's seam is 222 to 206 rather than 222 to 120.
{
  const pts = ann.walkable;
  const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]);
  const L = Math.min(...xs), R = Math.max(...xs);
  const T = Math.min(...ys), B = Math.max(...ys);
  // THE POLYGON'S OWN WIDTH AT A DEPTH, NOT THE BOUNDING BOX'S.
  //
  // Room 2's floor is 3630 pixels wide at every depth -- it is a street -- so
  // taking L and R from the bounding box was right there and wrong the moment
  // a room's floor was any other shape. The Nugget's floor runs from 1011
  // wide at the back to 1546 at the front, because the bar cuts across it
  // diagonally, and full-width bands would have let Thad walk through the bar.
  //
  // A band is still a quad. It is just clipped to the floor it belongs to,
  // which for a street returns exactly the bounding box and changes nothing.
  const spanAt = (y) => {
    const xs = [];
    for (let i = 0; i < pts.length; i += 1) {
      const [x1, y1] = pts[i];
      const [x2, y2] = pts[(i + 1) % pts.length];
      if ((y1 <= y && y < y2) || (y2 <= y && y < y1)) {
        xs.push(x1 + ((y - y1) * (x2 - x1)) / (y2 - y1));
      }
    }
    return xs.length ? [Math.min(...xs), Math.max(...xs)] : null;
  };
  // The NARROWEST span the band covers, so a quad never reaches outside the
  // floor at any depth within it -- a box that fits at its middle but overhangs
  // at its far edge is a box he can stand outside the room in.
  // OPT-IN, BECAUSE IT IS WRONG FOR A STREET. Clipping takes a band's
  // NARROWEST span so no quad reaches outside the floor -- correct for the
  // Nugget, whose floor narrows evenly against the bar. Room 2's floor is full
  // width everywhere except a sloping top edge, so its topmost band's
  // narrowest row is nearly a point and clipping collapsed mud_far from 3630
  // wide to 51, cutting the street in half.
  //
  // A room declares `walkModel: "clipped"` when its floor is not a rectangle.
  // Doing it by measurement instead would be guessing at which of two correct
  // behaviours a room wants.
  const clipped = ann.walkModel === 'clipped';
  const bandSpan = (y0, y1) => {
    if (!clipped) return null;
    let left = -Infinity;
    let right = Infinity;
    for (let y = y0; y <= y1; y += 2) {
      const span = spanAt(y);
      // A DEGENERATE ROW IS NOT A NARROW FLOOR. The topmost band contains the
      // polygon's apex, where the span is a single point; taking that as the
      // band's narrowest made the whole band collapse and fall back to the
      // bounding box -- the one band that most needed clipping got none.
      if (!span || span[1] - span[0] < 8) continue;
      left = Math.max(left, span[0]);
      right = Math.min(right, span[1]);
    }
    return Number.isFinite(left) && right > left
      ? [Math.round(left), Math.round(right)] : null;
  };
  const quad = (y0, y1) => {
    const span = bandSpan(y0, y1) ?? [L, R];
    return [{ x: span[0], y: y0 }, { x: span[1], y: y0 },
      { x: span[1], y: y1 }, { x: span[0], y: y1 }];
  };
  const c1 = Math.round(T + (B - T) * 0.34), c2 = Math.round(T + (B - T) * 0.67);
  const scale = {
    kind: 'curve',
    farY: ann.scaling.far.y, farHeight: ann.scaling.far.height,
    nearY: ann.scaling.near.y, nearHeight: ann.scaling.near.height,
    // A BENT CURVE, where the annotation says the painting needs one.
    ...(ann.scaling.samples ? { samples: ann.scaling.samples.map((s) => [s.y, s.height]) } : {}),
  };
  // THE THIRD SAMPLE, ABOVE THE BAND. heightIn CLAMPS above farY unless the
  // curve says what happens up there, and a clamp means a staged character
  // standing at the back of the room is drawn at the size of one standing at
  // the front of it. Room 1 has carried these fields by hand since errata 38;
  // a room whose boxes are generated could not have them at all until now.
  // Declared in the annotation, because it is a statement about the painting.
  if (ann.scaling.beyond) {
    scale.beyondY = ann.scaling.beyond.y;
    scale.beyondHeight = ann.scaling.beyond.height;
    if (ann.scaling.beyond.note) scale.beyondNote = ann.scaling.beyond.note;
  }
  // HOW MANY BANDS: three for a floor of constant width, more where it
  // narrows, because each band is a rectangle and a rectangle can only follow
  // a slanted edge in steps. Measured from the floor itself rather than
  // declared, so a street gets three and the Nugget gets enough.
  // MEASURED BY PERCENTILE, because a polygon tapers to a point at its
  // topmost vertex and that taper is not variation a player can stand in.
  // Room 2's floor is 3630 wide at every depth that matters and 0 at the apex;
  // taking the raw range gave it twelve bands for a straight street. The
  // middle eighty per cent ignores the taper at both ends and answers the
  // question actually being asked -- does this floor change width as it comes
  // toward the camera.
  const widths = [];
  for (let y = T; y <= B; y += 4) {
    const span = spanAt(y);
    if (span) widths.push(span[1] - span[0]);
  }
  widths.sort((a, b) => a - b);
  const at = (q) => widths[Math.min(widths.length - 1, Math.floor(widths.length * q))] ?? 0;
  // MEDIAN TO p90, not p10 to p90. The taper at a polygon's apex covers about
  // a seventh of Room 2's rows, so p10 still landed inside it and the street
  // measured a spread of 1811 on a floor that never changes width. From the
  // median upward there is no taper to fall into: Room 2 measures 0 and the
  // Nugget measures 370, which is the difference the count should turn on.
  const spread = widths.length ? at(0.9) - at(0.5) : 0;
  const count = (!clipped || spread < 40) ? 3 : Math.min(12, 3 + Math.ceil(spread / 120));
  const bands = [];
  for (let i = 0; i < count; i += 1) {
    const y0 = i === 0 ? T : Math.round(T + ((B - T) * i) / count);
    const y1 = i === count - 1 ? B : Math.round(T + ((B - T) * (i + 1)) / count);
    const zone = count === 3 ? 2 - i : Math.min(2, Math.floor(((count - 1 - i) * 3) / count));
    bands.push([count === 3 ? ['mud_far', 'mud_mid', 'mud_near'][i] : `floor_${i}`, y0, y1, zone]);
  }
  /** Every band name asked about, so the room file can publish the list. */
  const askedBands = new Set();

  /**
   * The occlusion plane the ANNOTATION gives this band. Doc 36 Q14.
   *
   * REFUSES RATHER THAN GUESSING, and that is the whole ruling. The previous
   * version wrote `12` into every box -- one number, no room's, naming no
   * plane -- so `Renderer.masked()` resolved it against Main Street's levels
   * 1 and 2, found neither, and drew straight through. Two masks loaded and
   * occluded nobody for as long as the room has existed.
   *
   * A DEFAULT HERE WOULD BE THE SAME MISTAKE IN A NEW SUIT. Every room's
   * occlusion geometry is its own reading of its own picture: which band is
   * in front of the trough is not derivable from a band's name or its depth
   * index. So a band with no authored value is a build failure that names the
   * band, and the fix is one line in the annotation.
   */
  const authoredPlane = (band) => {
    askedBands.add(band);
    const table = ann.occlusion?.clipPlane;
    if (!table) {
      fail('the annotation declares no `occlusion.clipPlane`. Every walk box needs the plane '
        + 'that masks an actor standing in it, authored per band -- boardwalk, mud_far, '
        + 'mud_mid, mud_near. 0 means masked by nothing. Doc 36 Q14.');
    }
    // BY BAND, NOT BY CARVED PIECE, and this is only ever called with a band
    // name. `mud_far` becomes mud_far_0..2 around the trough and every piece
    // is at the same depth, so the band is where the decision belongs and the
    // pieces inherit it.
    //
    // NAMED EXACTLY, WITH NO STRIPPING RULE. A first version fell back to the
    // band name minus a trailing `_N`, which is right for `mud_far_0` and
    // WRONG for the Nugget, whose bands are themselves `floor_0`..`floor_6` --
    // it would have read `floor` for all seven and matched one entry to seven
    // different depths. A convenience that cannot tell a band from a piece is
    // a convenience that will eventually answer for the wrong one.
    const found = table[band];
    if (found === undefined) {
      fail(`the annotation's occlusion.clipPlane has no entry for the band "${band}". `
        + `It names: ${Object.keys(table).join(', ')}. A band with no authored plane is a `
        + 'band whose occlusion nobody has decided, and a default would decide it silently.');
    }
    if (!Number.isInteger(found) || found < 0) {
      fail(`occlusion.clipPlane.${key} is ${JSON.stringify(found)}; it must be a plane level, `
        + 'or 0 for masked by nothing.');
    }
    return found;
  };

  // NO LIP WHERE THE PICTURE HAS NO CONTINUOUS BOARDWALK (errata 300; Tyler, 2026-11-13: "Thad can walk partway up
  // the side of a building. And he just randomly walks up the edge of the porch instead of going up the stairs."). The
  // lip is one strip the width of the room, from the street as first drawn. The redrawn street has a porch to each
  // building, at its own depth, with gaps between, and the strip ran across the gaps and up every porch's edge. A room
  // that says `boardwalkLip: false` builds none, and its ground meets each porch at the porch's foot.
  const lip = ann.boardwalkLip === false ? undefined : (live.walkBoxes ?? []).find((w) => w.id === 'boardwalk');
  // OBSTACLES CARVE THE BANDS. A band is a quad by rule, so a thing standing on
  // the floor cannot be a hole in one -- it has to become several quads around
  // the gap. Thad walked straight through the water trough because nothing in
  // a full-width band says a trough is there.
  //
  // Each obstacle splits any band it intrudes into: the piece left of it, the
  // piece right of it, and -- where the obstacle stops short of the band's
  // bottom -- the strip underneath, which is the mud in FRONT of the trough
  // and is genuinely walkable. The rect is the trough's own hotspot rect, so
  // the thing you can click and the thing you cannot walk through are one
  // truth and not two.
  //
  // AND, WHERE THE OBSTACLE SAYS SO, THE STRIP ABOVE IT. Phase 1.5G: an
  // obstacle that sits on an object's own base line -- the trough's, the
  // rail's -- has walkable ground BEHIND it as well as in front, and dropping
  // that ground was how the street ended up with nowhere to stand behind the
  // rail. It stays opt-in (`keepsGroundAbove`) because the general case is a
  // thing standing against a wall, where the strip above is the wall.
  // AN OBSTACLE THAT IS THERE ONLY IN A STATE (errata 233: the hearse and Grievance at Boot Hill's gate, while the
  // procession is stalled). Its `when` is one boolean flag. The floor is then built twice: once without it, enabled
  // while the flag does not hold, and once carved round it, enabled while it does (WalkBox.enabledWhen, which the
  // engine reads against the live flags). The two sets are never neighbours of each other.
  const gatedObstacles = (ann.obstacles ?? []).filter((one) => one.when);
  const steadyObstacles = (ann.obstacles ?? []).filter((one) => !one.when);
  const gate = gatedObstacles.length ? Object.entries(gatedObstacles[0].when) : null;
  if (gate && (gate.length < 1 || gate.some(([, value]) => typeof value !== 'boolean')
    || gatedObstacles.some((one) => JSON.stringify(one.when) !== JSON.stringify(gatedObstacles[0].when)))) {
    fail('obstacles: a gated obstacle\'s `when` is boolean flags, the same for every gated obstacle');
  }
  // MORE THAN ONE FLAG (errata 271: Room 5's loose board is up while T_SECOND_LEDGER holds and T_LEDGER_ON_COUNTER
  // does not). A condition is flags that all hold, so "not all of them" is one floor for each way of failing: the
  // first flag wrong; the first right and the second wrong; and so on. Exactly one floor is enabled in any state.
  const floorSets = gate
    ? [...gate.map(([flag, value], index) => ({
      obstacles: steadyObstacles, suffix: index === 0 ? '' : `_not_${flag.toLowerCase()}`,
      enabledWhen: { ...Object.fromEntries(gate.slice(0, index)), [flag]: !value },
    })),
    { obstacles: ann.obstacles, suffix: `_${gate[0][0].toLowerCase()}`, enabledWhen: Object.fromEntries(gate) }]
    : [{ obstacles: ann.obstacles ?? [], suffix: '', enabledWhen: undefined }];
  // WHAT IS DRAWN, AND HIS BOOTS PAST IT (errata 316, 318). A walk box says where his centre may stand, and his feet
  // reach past it: about a tenth of his height to the right and two-thirds of that to the left (the barrel's 43 and 29
  // at a man of 426). An obstacle's rect is what is DRAWN, and with `reach` the carve is that plus his reach at its
  // base row, at that row's own height. Tyler walked through the case and the spittoon, both carved at their own width.
  const heightAtRow = (y) => {
    const points = [[scale.farY, scale.farHeight], ...(scale.samples ?? []), [scale.nearY, scale.nearHeight]]
      .sort((a, b) => a[0] - b[0]);
    const at = Math.max(points[0][0], Math.min(points[points.length - 1][0], y));
    for (let i = 0; i + 1 < points.length; i += 1) {
      const [y0, h0] = points[i];
      const [y1, h1] = points[i + 1];
      if (at <= y1) return y1 === y0 ? h0 : h0 + (h1 - h0) * ((at - y0) / (y1 - y0));
    }
    return points[points.length - 1][1];
  };
  const carvedRect = (obstacle) => {
    if (!obstacle.reach) return obstacle.rect;
    const [x, y, w, h] = obstacle.rect;
    const tall = heightAtRow(y + h);
    const left = Math.ceil(tall * (43 / 426));
    const right = Math.ceil(tall * (29 / 426));
    return [x - left, y, w + left + right, h];
  };
  const carve = (band, obstacles = steadyObstacles) => {
    let pieces = [band];
    for (const obstacle of obstacles) {
      const [ox, oy, ow, oh] = carvedRect(obstacle);
      const next = [];
      for (const piece of pieces) {
        const [px, py, pw, ph] = piece;
        const hits = ox < px + pw && ox + ow > px && oy < py + ph && oy + oh > py;
        if (!hits) { next.push(piece); continue; }
        if (ox > px) next.push([px, py, ox - px, ph]);
        if (ox + ow < px + pw) next.push([ox + ow, py, px + pw - (ox + ow), ph]);
        if (oy + oh < py + ph) {
          const left = Math.max(px, ox);
          const right = Math.min(px + pw, ox + ow);
          next.push([left, oy + oh, right - left, py + ph - (oy + oh)]);
        }
        if (obstacle.keepsGroundAbove && oy > py) {
          const left = Math.max(px, ox);
          const right = Math.min(px + pw, ox + ow);
          next.push([left, py, right - left, oy - py]);
        }
      }
      pieces = next;
    }
    return pieces;
  };

  built.walkBoxes = [
    // ERRATA 28a: THE LIP IS FIXED AT THE FAR DRAWN SIZE, and 'far' is now
    // 222, not the 240 it carried. It sits ABOVE mud_far, so a lip taller
    // than the mud below it makes stepping down off the boardwalk -- moving
    // NEARER -- shrink him, which is the one thing the floor may never do.
    // THE LIP IS CARVED TOO, and was not. The trough spans y543 to 605 and
    // the boardwalk band is 532 to 582, so the half of the trough standing in
    // the lip was never cut out -- Tyler clicked LOOK AT and Thad walked into
    // the water. Carving only the mud bands carved only half the obstacle.
    ...(lip ? carve([L, T - 52, R - L, 50]).map((piece, index) => ({
      ...lip,
      id: index === 0 ? 'boardwalk' : `boardwalk_${index}`,
      // AUTHORED, NOT INHERITED FROM THE LIVE BOX. Spreading `...lip` carried
      // whatever clipPlane the previous compile had written, which is how a
      // constant nobody chose survived every regeneration.
      clipPlane: authoredPlane('boardwalk'),
      points: [{ x: piece[0], y: piece[1] }, { x: piece[0] + piece[2], y: piece[1] },
        { x: piece[0] + piece[2], y: piece[1] + piece[3] },
        { x: piece[0], y: piece[1] + piece[3] }],
      // NAMED AFTER CARVING, AND MUTUALLY. Carving mud_far into pieces around
      // the trough left the lip pointing at a box that no longer existed, and
      // the router requires neighbours to name each other both ways -- a
      // one-way link is a floor he can leave and not return to.
      neighbours: [],
      // The lip is fixed at the FAR drawn size, errata 28a -- and 'far' is
      // now this room's own far, not the shared zones'. It sits above
      // mud_far, so a lip taller than the mud below it would shrink him for
      // stepping down off the boardwalk, which a floor may never do.
      scaleMode: { kind: 'fixed', height: ann.scaling.far.height },
    })) : []),
    ...floorSets.flatMap((set) => bands.flatMap(([id, y0, y1], n) => {
      const near = [n === 0 ? 'boardwalk' : bands[n - 1][0], bands[n + 1]?.[0]].filter(Boolean);
      // FROM THE FLOOR'S OWN SPAN AT THIS DEPTH, not the bounding box. This
      // line is where the polygon clipping was being thrown away: quad() was
      // taught to clip and then the bands never called it, so the Nugget's
      // middle bands came out 1690 wide across a floor 1120 wide and Thad
      // could walk through the bar after all.
      const span = bandSpan(y0, y1) ?? [L, R];
      const pieces = carve([span[0], y0, span[1] - span[0], y1 - y0], set.obstacles);
      const name = (index) => `${pieces.length === 1 ? id : `${id}_${index}`}${set.suffix}`;
      return pieces.map((piece, index) => ({
        id: name(index),
        ...(set.enabledWhen ? { enabledWhen: set.enabledWhen } : {}),
        points: [{ x: piece[0], y: piece[1] }, { x: piece[0] + piece[2], y: piece[1] },
          { x: piece[0] + piece[2], y: piece[1] + piece[3] },
          { x: piece[0], y: piece[1] + piece[3] }],
        surface: 'mud',
        clipPlane: authoredPlane(id),
        scaleMode: scale,
        neighbours: [...near, ...pieces.map((_, other) => (other === index ? null : name(other)))]
          .filter(Boolean),
      }));
    })),
  ];
  if (gate && lip) fail('obstacles: a gated obstacle in a room with a boardwalk lip is not built');
  // AUTHORED BOXES, WHERE THE FLOOR IS NOT ONE SPAN A BAND (doc 109, THE RIVER: a gravel bar mid-stream, reached by a
  // ford across the near channel). A band is one span, so a floor in two pieces joined by a strip at one depth cannot
  // be sliced into bands; the pieces the bands cannot hold are declared as rects (`walkBoxesExtra`), each with its own
  // plane from the same `occlusion.clipPlane` table by its id, and joined to the bands by the geometry below, as every
  // box is. Room 53's ford is one of them: level, so the water at his knees is one band of rows (plane 1).
  // HAND-LAID FLOOR IS CARVED TOO (errata 318): Main Street's ground is laid as rects up to the trough's and the dog's
  // edges, so his boots reached into them; the obstacles' reach is cut out of these as out of the bands.
  for (const laid of ann.walkBoxesExtra ?? []) for (const [index, piece] of carve(laid.rect).entries()) {
    const extra = { ...laid, id: index === 0 ? laid.id : `${laid.id}_${index}` };
    const [x, y, w, h] = piece;
    built.walkBoxes.push({
      id: extra.id,
      points: [{ x, y }, { x: x + w, y }, { x: x + w, y: y + h }, { x, y: y + h }],
      surface: extra.surface ?? 'mud',
      clipPlane: authoredPlane(laid.id),
      // A RAISED FLOOR (errata 301: Main Street's porches and their stairs). A man on a porch stands at the depth of
      // the ground at its foot, raised; the curve read at the deck's own rows would shrink him for climbing three
      // steps. `fixedAt` is the row of that foot, and the box is drawn at the curve's height there.
      scaleMode: extra.fixedAt === undefined ? scale : (() => {
        if (ann.scaling.samples) fail(`walkBoxesExtra ${extra.id}: fixedAt on a bent curve is not built`);
        const { far, near } = ann.scaling;
        // Floored, and never above the far row: a porch is never drawn larger than the ground in front of it, nor smaller
        // than the room's far size.
        const y = Math.max(extra.fixedAt, far.y);
        return { kind: 'fixed', height: Math.floor(far.height + ((y - far.y) * (near.height - far.height)) / (near.y - far.y)) };
      })(),
      neighbours: [],
    });
  }
  // NEIGHBOURS ARE DERIVED FROM THE GEOMETRY, NOT LISTED BY HAND.
  //
  // Carving broke the hand-written lists twice over: the lip named a mud_far
  // that no longer existed, and the piece in front of the trough named the lip
  // back across a trough. Two boxes are neighbours when their rectangles
  // actually touch along an edge with real overlap -- which is symmetric by
  // construction, so the router's requirement that a link be two-way cannot be
  // violated by an edit.
  {
    const box = (each) => {
      const xs = each.points.map((point) => point.x);
      const ys = each.points.map((point) => point.y);
      return [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)];
    };
    const TOUCH = 6;
    for (const one of built.walkBoxes) one.neighbours = [];
    for (let a = 0; a < built.walkBoxes.length; a += 1) {
      for (let b = a + 1; b < built.walkBoxes.length; b += 1) {
        // Two floors for two states are never joined (a gated obstacle's sets above).
        const [ea, eb] = [built.walkBoxes[a].enabledWhen, built.walkBoxes[b].enabledWhen];
        if (ea && eb && JSON.stringify(ea) !== JSON.stringify(eb)) continue;
        const [ax0, ay0, ax1, ay1] = box(built.walkBoxes[a]);
        const [bx0, by0, bx1, by1] = box(built.walkBoxes[b]);
        const overlapX = Math.min(ax1, bx1) - Math.max(ax0, bx0);
        const overlapY = Math.min(ay1, by1) - Math.max(ay0, by0);
        // BOTH DIRECTIONS. Testing only a's right edge against b's left made
        // adjacency depend on the order the boxes happen to be generated in:
        // the strip below the Nugget's spittoon touches the strip beside it
        // exactly at x1454, and was called unreachable because it came second
        // in the list. Carving is what exposed it -- before obstacles, bands
        // were always emitted left to right.
        const sideBySide = overlapY > TOUCH
          && (Math.abs(ax1 - bx0) <= TOUCH || Math.abs(bx1 - ax0) <= TOUCH);
        const stacked = overlapX > TOUCH
          && (Math.abs(ay1 - by0) <= TOUCH || Math.abs(by1 - ay0) <= TOUCH);
        if (!sideBySide && !stacked && !(overlapX > TOUCH && overlapY > TOUCH)) continue;
        built.walkBoxes[a].neighbours.push(built.walkBoxes[b].id);
        built.walkBoxes[b].neighbours.push(built.walkBoxes[a].id);
      }
    }
  }

  // WHERE HE STANDS TO EXAMINE A THING, which no hotspot had.
  //
  // Tyler clicked LOOK AT on the water trough and Thad walked INTO it. Two
  // faults met: the lip was uncarved, and no object carried an approach point,
  // so the walk resolved to the target itself. Doc 22's staged chain wants a
  // point to walk to and none was ever compiled.
  //
  // The point is directly below the rect, on the first walk box that actually
  // contains it -- in FRONT of the thing, never on it, and never inside an
  // obstacle, because the boxes have already had the obstacles cut out of
  // them. A hotspot high on a wall gets the nearest floor beneath it, which
  // is where a man stands to look up at a sign.
  {
    const inside = (x, y) => built.walkBoxes.some((box) => {
      const xs = box.points.map((point) => point.x);
      const ys = box.points.map((point) => point.y);
      return x >= Math.min(...xs) && x <= Math.max(...xs)
        && y >= Math.min(...ys) && y <= Math.max(...ys);
    });
    const floorBelow = (x, fromY) => {
      for (let y = Math.max(fromY, T); y <= B; y += 4) if (inside(x, y)) return y;
      return null;
    };
    for (const hotspot of built.hotspots) {
      // A POINT THE ANNOTATION CHOOSES, where the one below the thing lands on a person: Room 42's price board
      // hangs just left of where the barber stands, and the point under it put Thad on top of him (errata 183).
      if (ann.hotspotWalkTo?.[hotspot.id]) {
        const { when, ...stand } = ann.hotspotWalkTo[hotspot.id];
        hotspot.walkTo = stand;
        // A stand for some states only (Interactable.walkToWhen).
        if (when) hotspot.walkToWhen = when; else delete hotspot.walkToWhen;
        continue;
      }
      const [hx, hy, hw, hh] = hotspot.rect;
      const centre = Math.round(hx + hw / 2);
      // Try the centre, then either side, for a thing standing on the floor.
      const candidates = [centre, Math.round(hx - 40), Math.round(hx + hw + 40)];
      for (const x of candidates) {
        if (x < L || x > R) continue;
        // A THING ON LEGS STANDS WHERE ITS LEGS DO (Tyler, 2026-11-07: at the posted notices "Thad goes up and
        // pretty much stands with his nose against it"). The hotspot is the board, and the board stands on posts
        // forty pixels below it, so the floor "below the rect" was under the board itself. An annotation `bases`
        // entry gives the row the thing actually stands on.
        const first = floorBelow(x, (ann.bases?.[hotspot.id] ?? hy + hh) + 8);
        if (first === null) continue;
        // AND HE STANDS BACK FROM IT, for the same reason he stands back from
        // a person: the first walkable row below a thing is flush against it,
        // and a man examining a trough does not have his boots in it. A third
        // of his own drawn height at that depth is about half a metre, and it
        // scales with the room's curve. Clamped to a row that is still floor.
        const curve = ann.scaling;
        const at = (y) => curve.far.height
          + ((y - curve.far.y) / (curve.near.y - curve.far.y))
          * (curve.near.height - curve.far.height);
        let y = first;
        const wanted = first + Math.round(at(first) * 0.34);
        for (let step = wanted; step > first; step -= 4) {
          if (inside(x, step)) { y = step; break; }
        }
        hotspot.walkTo = { x, y, facing: 'back' };
        break;
      }
    }
  }

  // THE ZONE BANDS ARE CLIPPED TOO, and were not. They kept the bounding box
  // while the walk boxes learned the floor's real shape, so the Nugget's
  // topmost zone band ran x40-1690 across a floor 115 wide at that depth and
  // its own centre was not walkable. Two descriptions of one floor have to
  // agree, or a check that asks either of them is asking the wrong one.
  // AND A BAND THE OBSTACLES ATE IS NOT A BAND. Room 3's rebuilt card table
  // is bigger and nearer than the plate's was and its footprint covers the
  // whole of floor_0, so carve() left that band no pieces at all -- while the
  // summary went on declaring 720,506,410x51 of walkable floor that no walk
  // box backs. Same failure as the clipping above, one step further on: the
  // summary has to describe what the boxes actually are.
  built.walkable = bands.flatMap(([id, y0, y1, zone]) => {
    const span = bandSpan(y0, y1) ?? [L, R];
    const rect = [span[0], y0, span[1] - span[0], y1 - y0];
    if (!carve(rect).length) return [];
    return [{ id, zone, surface: 'mud', rect }];
  });
  for (const extra of ann.walkBoxesExtra ?? []) {
    const zone = Math.min(2, Math.max(0, Math.floor(((B - (extra.rect[1] + extra.rect[3] / 2)) * 3) / Math.max(1, B - T))));
    built.walkable.push({ id: extra.id, zone, surface: extra.surface ?? 'mud', rect: extra.rect });
  }
  built.walkableOutline = ann.walkable;
  // ENTRANCES, PLURAL, WHICH IS WHAT THE ENGINE READS. The compiler wrote a
  // bare `entrance: [x, y]` and GameState.entranceInto looks for a list of
  // { from, at, facing } -- so the field was ignored and Thad appeared
  // wherever the previous room had left him. Tyler saw it as arriving in the
  // middle of Main Street with his back to the camera instead of walking in
  // off the road.
  built.entrances = ann.entrances ?? [];
  // THE PLATE IS THE ANNOTATION'S, NOT A FIELD KEPT BY HAND. The Room 3
  // rebuild pointed its annotation at a new plate, recompiled, and the room
  // file went on naming the old one -- because `background` was simply
  // whatever the previous compile had left there. Two lists that must agree,
  // kept separately, which is the failure this file already has three notes
  // about. Every other annotation's `plate` already equals its room's
  // `background`; this makes that true by construction.
  if (ann.plate) built.background = ann.plate;
  // A PLATE CHOSEN BY STATE, where the annotation declares one (errata 119:
  // Room 19's Act IV morning). A room whose annotation declares none keeps
  // whatever its file already had, as Rooms 31 and 34 do.
  if (ann.plates) built.plates = ann.plates;
  if (ann.plateWhen) built.plateWhen = ann.plateWhen;
  // WHO IS IN THE ROOM, INCLUDING THE ONES WHO ARE PAINT. A room whose
  // furniture-dependent people ship inside the background art cannot have its
  // population counted from the ambient files, and counting them there would
  // go on passing while saying nothing. The annotation declares all of them --
  // painted and runtime alike -- and the room file carries that declaration,
  // so the count is checkable beside the room it describes rather than from a
  // path spelled out in a test.
  if (ann.population) built.population = ann.population;
  else delete built.population;
  // Doc 18's flicker, by the mechanism that works on a generated plate.
  if (ann.lamps) built.lamps = ann.lamps;
  // The room's own small motion (errata 273; RoomFile.motion).
  if (ann.motion) built.motion = ann.motion;
  // Where a voice with no figure speaks from (errata 131 A: the ring of chairs).
  if (ann.voices) built.voices = ann.voices;
  else delete built.voices;
  // The slate a duel's score is chalked on (errata 136 A).
  if (ann.tally) built.tally = ann.tally;
  else delete built.tally;
  // Tyler, 2026-11-01: the room's light on the figures drawn apart from it.
  if (ann.figureLight) built.figureLight = ann.figureLight;
  if (ann.grounding) built.grounding = ann.grounding;
  // WHAT HE HOLDS WHILE A CONDITION HOLDS (Room.actorPoses; errata 246): the annotation's own, passed through.
  if (ann.actorPoses) built.actorPoses = ann.actorPoses;
  // A LINE AT A WAY THAT IS NOT OPEN JUST NOW (doc 115: the Company's door "is full of Colonel"; Boot Hill's gate while
  // the Reverend has the other side of the plate): `exitTransitScenes` names the exit and its beats, read from the
  // document as any transitScene is (transitBeat). For a room whose ways are not `exitSubjects`.
  for (const [id, specs] of Object.entries(ann.exitTransitScenes ?? {})) {
    const exit = built.exits.find((one) => one.id === id);
    if (!exit) fail(`exitTransitScenes: no exit "${id}" in this room`);
    exit.transitScene = specs.map(transitBeat);
  }
  // The figures' light by state, and the player hidden while a state holds (errata 239).
  if (ann.figureLightWhen) built.figureLightWhen = ann.figureLightWhen;
  if (ann.actorHiddenWhen) built.actorHiddenWhen = ann.actorHiddenWhen;
  if (ann.props) built.props = ann.props;
  // THE CAMERA'S ZOOM (RoomFile.zoom; errata 312).
  if (ann.zoom) built.zoom = ann.zoom;
  // And the row its view always reaches down to (RoomFile.viewFloor; errata 348).
  if (ann.viewFloor) built.viewFloor = ann.viewFloor;
  // Whole-plate animation, where a room declares it.
  if (ann.backgroundFrames) {
    built.backgroundFrames = ann.backgroundFrames;
    built.backgroundRate = ann.backgroundRate ?? 0.5;
  } else {
    // Cleared when the annotation stops declaring them, or a room that has
    // moved to sprites keeps animating a plate it no longer has.
    delete built.backgroundFrames;
    delete built.backgroundRate;
  }
  // Cleared when the annotation stops declaring one, for the same reason as
  // backgroundFrames: a room that has moved on should not keep loading a file
  // its previous shape needed.
  if (ann.foreground) built.foreground = ann.foreground;
  else delete built.foreground;
  if (ann.onEnterWalkTo) {
    built.onEnter = { ...(built.onEnter ?? {}), walkTo: ann.onEnterWalkTo };
  }
  // A CHARACTER WHO OPENS ON THE PLAYER (doc 35's auto-open), declared in the
  // annotation because it is staging in this room.
  if (ann.onEnterSet) {
    built.onEnter = { ...(built.onEnter ?? {}), set: { ...(built.onEnter?.set ?? {}), ...ann.onEnterSet } };
  }
  // Writes made on entering only while a condition holds (onEnter.setWhen).
  // A ROOM THAT IS OVER HANDS ON (RoomFile.afterTimeline): Room 7 once filed.
  if (ann.afterTimeline) built.afterTimeline = ann.afterTimeline;
  if (ann.onEnterSetWhen) {
    built.onEnter = { ...(built.onEnter ?? {}), setWhen: ann.onEnterSetWhen };
  }
  if (ann.onEnterAccost) {
    built.onEnter = { ...(built.onEnter ?? {}), accost: ann.onEnterAccost };
  }
  if (ann.onEnterSay) {
    // `fromRef` reads the lines from a document section's quoted `> "..."`
    // lines rather than carrying them in the annotation (errata 84 G).
    const { fromRef, bold, ...rest } = ann.onEnterSay;
    let said = rest.say;
    if (fromRef) {
      const body = sectionBody(fromRef, 'onEnterSay');
      // An indented quote is a bullet's (doc 57 C3's Room 14 line); it counts.
      // A line that ends in what it writes (doc 57 E8: `> "Out. ..." → T_FUNERAL_DONE`) counts.
      // Doc 108's forms (errata 199): `**ON FIRST ARRIVAL** — "..."`, named by `bold`, or a section that is one bare
      // quoted line (THE MINE · ON FIRST ENTERING).
      const labelled = bold ? new RegExp(`^\\*\\*${bold}\\*\\*[^"]*"([^"]+)"`, 'm').exec(body) : null;
      if (bold && !labelled) fail(`onEnterSay: ${fromRef} has no **${bold}** line`);
      const first = labelled ?? /^\s*> "([^"]+)"(?:\s*→.*)?$/m.exec(body) ?? /^"([^"]+)"\s*$/m.exec(body);
      if (!first) fail(`onEnterSay: ${fromRef} has no quoted line`);
      said = [first[1]];
      // `"..." then "..."`: the lines after it, one at a time (errata 417).
      let after = labelled ? body.slice(labelled.index + labelled[0].length) : '';
      for (let next = /^ then "([^"]+)"/.exec(after); next; next = /^ then "([^"]+)"/.exec(after)) {
        said.push(next[1]);
        after = after.slice(next[0].length);
      }
    }
    built.onEnter = { ...(built.onEnter ?? {}), ...rest, ...(said ? { say: said } : {}) };
  }
  // ARRIVAL SCENES, READ FROM THE DOCUMENT (doc 57 D6, D4). `fromRef` names a
  // section; every `> **NAME:** ...` line in it is spoken by `speakers[NAME]`,
  // its italic directions performed in parentheses (doc 58) and its quoted
  // words said. `when` gates it as he walks in; `after` is what it does once
  // read (onEnter.scenes).
  const scenes = [];
  for (const scene of ann.onEnterScenes ?? []) {
    const { fromRef, speakers, when, after, note } = scene;
    const [path, heading] = fromRef.split('::');
    const text = read(path);
    const at = text.indexOf(heading);
    if (at < 0) fail(`onEnterScene: ${path} has no section "${heading}"`);
    const after_ = text.slice(at + heading.length);
    const body = after_.slice(0, (/\n## |\n---\n/.exec(after_) ?? { index: after_.length }).index);
    // ONE LINE OF THAD'S, FROM A BULLET (errata 189; doc 57 C3: "- **Main Street**, first entry that day:
    // "..."").  `bullet` names the bold words the bullet starts with; its quoted words are his.
    if (scene.bullet) {
      const row = body.split('\n').find((one) => one.startsWith(`- **${scene.bullet}**`));
      const said = row ? [...row.matchAll(/"([^"]+)"/g)].map((q) => q[1]) : [];
      if (!said.length) fail(`onEnterScene: ${fromRef} has no "- **${scene.bullet}**" bullet with a quoted line`);
      scenes.push({ when, lines: said.map((line) => ({ speaker: 'thad', line })), ...(after ? { after } : {}), ...(note ? { note } : {}) });
      continue;
    }
    // THAD'S LINES UNDER A BOLD LABEL (doc 110: `**ARRIVING** · *the first entry while the procession is stalled*`,
    // then `> "..."`). `bold` names the label; the quoted `> ` lines under it are his.
    if (scene.bold) {
      const rows = body.split('\n');
      const at = rows.findIndex((one) => one.startsWith(`**${scene.bold}**`));
      const said = [];
      for (const row of at < 0 ? [] : rows.slice(at + 1)) {
        if (!row.startsWith('> ')) break;
        said.push(...[...row.matchAll(/"([^"]+)"/g)].map((q) => q[1]));
      }
      if (!said.length) fail(`onEnterScene: ${fromRef} has no **${scene.bold}** with quoted lines under it`);
      scenes.push({ when, lines: said.map((line) => ({ speaker: 'thad', line })), ...(after ? { after } : {}), ...(note ? { note } : {}) });
      continue;
    }
    const lines = [];
    for (const m of body.matchAll(/^> \*\*([A-Z]+):\*\* (.+)$/gm)) {
      const speaker = speakers[m[1]];
      if (!speaker) fail(`onEnterScene: ${fromRef} has a speaker ${m[1]} the annotation does not name`);
      for (const span of m[2].matchAll(/\*\(([^)]+)\)\*|"([^"]+)"/g)) {
        if (span[1] !== undefined) {
          if (/^(beat|pause|long pause)$/i.test(span[1].trim())) lines.push({ speaker, line: '…' });
          else lines.push({ speaker, line: span[1].trim(), direction: true });
        } else lines.push({ speaker, line: span[2] });
      }
    }
    if (lines.length < 2) fail(`onEnterScene: ${fromRef} has no exchange`);
    scenes.push({ when, lines, ...(after ? { after } : {}), ...(note ? { note } : {}) });
  }
  if (scenes.length) built.onEnter = { ...(built.onEnter ?? {}), scenes };
  // OCCLUSION PLANES, WHERE THE ANNOTATION AUTHORS THEM. Geometry read off the
  // plate belongs with the rest of the geometry, and a room file this tool
  // rewrites is not a place a hand edit survives. A room whose annotation
  // declares none keeps whatever it already had, so nothing is lost by not
  // having been converted yet.
  if (ann.occlusion?.planes) built.occlusionPlanes = ann.occlusion.planes;
  // Things on the floor a figure can be behind, each with the row it stands on (RoomFile.occluders, errata 302).
  if (ann.occluders) built.occluders = ann.occluders; else delete built.occluders;
  // The authored points a proof stands the actor on, and the plane each is
  // meant to be masked by. Carried so `check-occlusion` and the room proof
  // read ONE set of numbers a person wrote down rather than each deriving its
  // own convenient ones -- gate 8C's whole argument, one level down.
  if (ann.occlusion?.proofPoints) built.occlusionProofs = ann.occlusion.proofPoints;
  // THE EXACT KEYS `authoredPlane` ASKED FOR, published so nothing has to
  // guess them. The annotator needs this list to show a row per band, and it
  // cannot derive it: a carved piece is `mud_far_0` and a band can itself be
  // `floor_5`, so no suffix rule tells the two apart. Deriving it there would
  // be a second copy of the carving logic, disagreeing with this one the first
  // time either moved -- and the disagreement would show up as Tyler authoring
  // a plane for a band the compiler never asks about.
  built.occlusionBands = [...askedBands].sort();
  // A CANDIDATE ROOM SAYS WHOSE CANDIDATE IT IS. Its lines are the shipping
  // room's by construction, so the game-wide duplicate check reads this and
  // does not count them twice (doc 36 Q116).
  if (ann.candidate?.of) built.candidateOf = ann.candidate.of;
  else delete built.candidateOf;

  built.walkBoxNote = `GENERATED by tools/compile-room.mjs from ${annPath}. `
    + 'Heights come from that annotation\u2019s own depth curve, which each room derives from '
    + 'its own architecture -- doc 36 Q10.';
}

const exitsMissing = built.exits.filter((e) => !ann.exits[e.id]).map((e) => e.id);
if (exitsMissing.length) fail(`no rect for exit(s): ${exitsMissing.join(', ')}.`);
// An old approach point the compiled room no longer carries is a drop; one
// the annotation re-sourced is not, whatever its coordinates were.
for (const [id, at] of oldWalkTo) {
  const now = [...built.hotspots, ...built.exits].find((one) => one.id === id);
  if (!now?.walkTo) staleWalkTo.push(`${id}@${at.x},${at.y}`);
}
if (staleWalkTo.length) {
  staleGeometry.push(`  ${staleWalkTo.length} staged approach point(s): ${staleWalkTo.join(', ')}`);
}

// ---- report ----------------------------------------------------------------
// COUNT THE OVERRIDES TOO, or the tally silently halves the moment they move
// into their own field -- which is exactly what happened, and 38 became 18
// with no line lost. A number that only counts one of two places words live is
// a number that reports a correct build as a regression and a real loss as
// nothing at all.
const verbsOn = (h) => Object.keys(h.responses).length + Object.keys(h.overrides ?? {}).length;
const counts = built.hotspots.map((h) => `${h.id}:${verbsOn(h)}`);
console.log(`\nROOM ${room} compiled from the documents\n`);
console.log(`  ${built.hotspots.length} hotspots, verbs each: ${counts.join('  ')}`);
console.log(`  ${built.exits.length} exits, all with rects`);
console.log(`  walk box ${ann.walkable.length} points · depth ${ann.scaling.far.height}`
  + `→${ann.scaling.near.height}px · arrival `
  + `${(ann.entrances?.find((e) => e.at)?.at ?? ann.entrance ?? ['?']).join(',')}`);
// AND COUNT THE REPEATS, which are a FIELD ON a rule and not rules of their
// own. `Object.values(responses)` yields rule ARRAYS, so reading `.repeat` off
// one is reading it off an array: undefined, every time, silently. Half the
// words in the room -- 36 of 74 -- were invisible to the tally that exists to
// notice words going missing.
let totalLines = 0;
for (const h of built.hotspots) {
  for (const rules of Object.values(h.responses)) {
    for (const rule of rules) totalLines += 1 + (rule.repeat?.length ?? 0);
  }
  totalLines += Object.keys(h.overrides ?? {}).length;
}
console.log(`  ${totalLines} authored lines carried\n`);

// SAID EVERY RUN, NOT ONCE. A drop reported at the moment it happened and
// never again is a drop nobody remembers by the time it matters, and this one
// costs the player the ability to come out of a door in the right place.
if (staleGeometry.length) {
  // ROOM-NEUTRAL WORDING. The first version named Main Street and
  // `street_east` in every room's output, because it was written the night
  // Room 2's old geometry was found to describe a 1920 street on a 3700
  // plate. The reasoning is kept in the comment above the stale block; the
  // report names THIS room's numbers and nothing from another.
  console.log(`  DROPPED — geometry the live file carried that the annotation does not source `
    + `(live room width ${roomWidth(live)}, plate ${ann.plateSize?.[0] ?? '?'}):\n`);
  for (const line of staleGeometry) console.log(line);
  console.log('\n  A coordinate with no source in the annotation is not carried, whether or not'
    + '\n  it still lands on the walk box: a point that passes a floor test can still stand'
    + '\n  in front of the wrong building, and no floor test can say so.'
    + '\n\n  Re-draw them in tools/annotate/room.html as `staging` and `entrances`, and this'
    + '\n  reads them instead. Until then the room has one arrival -- the annotation\'s --'
    + '\n  and objects are approached from wherever the player is standing.\n');
}

// TWO SPACES, BECAUSE THIS FILE HAS A SECOND WRITER. `extract-content.mjs`
// carries doc 14's assay-office exit into the same room file and serialises at
// two, so a compiler emitting one would leave the two generators permanently
// disagreeing about a file neither had anything wrong with -- each rewriting
// the other's whitespace, and `check-generated` calling both stale forever.
// THE ROOM'S OWN OUTPUT PATH, AND THIS WAS HARDCODED. Compiling Room 3 wrote
// the Nugget over content/rooms/main-street.json -- Main Street lost its
// hotspots, its cast, its lamps and its walk boxes in one command, and 104
// tests failed at once.
//
// It was loud, which is the only good thing about it: a silent version of this
// would have been a room quietly replaced by another room. The lesson is the
// one the live-file read taught eight lines up -- a compiler parameterised by
// room number must be parameterised EVERYWHERE, and I changed the paths I
// happened to trip over rather than looking for all of them.
// WHEN AN ACT'S LINE BECOMES TRUE (errata 350; reference/act-line-gates.json). An act variant is gated on its act alone,
// and many say something true only later in it ("My own funeral notice", from the act's first minute). The table names
// a line by a piece of its text and the flags it also needs; the rule keeps its act and gains them, or is removed.
{
  const table = JSON.parse(read('reference/act-line-gates.json')).rooms[built.id] ?? [];
  const lists = [];
  for (const target of [...built.hotspots, ...(built.exits ?? [])]) for (const rules of Object.values(target.responses ?? {})) lists.push(rules);
  for (const verbs of Object.values(built.peopleResponses ?? {})) for (const rules of Object.values(verbs)) lists.push(rules);
  for (const entry of table) {
    let found = 0;
    for (const rules of lists) {
      for (let n = rules.length - 1; n >= 0; n -= 1) {
        const rule = rules[n];
        const said = [rule.say, ...(rule.repeat ?? []), ...(rule.then ?? []).map((one) => (typeof one === 'string' ? one : one.line))].join(' ');
        if (rule.when?.ACT === undefined || !said.includes(entry.says)) continue;
        found += 1;
        if (entry.remove) rules.splice(n, 1);
        else rule.when = { ...rule.when, ...entry.when };
      }
    }
    if (found !== 1) fail(`act-line-gates: "${entry.says}" matches ${found} act-gated lines in ${built.id}, not one`);
  }
}
// A LINE WITH TWO HALVES (errata 351). The examine documents write a few lines as "if resolved ... if not ...", and the
// extraction kept the resolved half alone, so the dawn said the lost dog was found whether or not he was. The table's
// `halves` name the line by a piece of its text, the flag that makes it true, and the other half, which must be in the
// named document word for word. The rule is said as written with the flag set, and with the other half without it.
{
  const table = JSON.parse(read('reference/act-line-gates.json')).halves?.[built.id] ?? [];
  for (const entry of table) {
    if (!read(entry.doc).includes(`"${entry.otherwise}"`)) fail(`act-line-gates halves: ${entry.doc} does not write "${entry.otherwise}"`);
    let found = 0;
    const lists = [];
    for (const target of [...built.hotspots, ...(built.exits ?? [])]) for (const rules of Object.values(target.responses ?? {})) lists.push(rules);
    for (const verbs of Object.values(built.peopleResponses ?? {})) for (const rules of Object.values(verbs)) lists.push(rules);
    for (const rules of lists) {
      for (let n = rules.length - 1; n >= 0; n -= 1) {
        const rule = rules[n];
        const swap = (line) => (typeof line === 'string' ? line.replace(entry.says, entry.otherwise) : line);
        if (![rule.say, ...(rule.repeat ?? [])].some((line) => line.includes(entry.says))) continue;
        found += 1;
        const without = { ...rule, say: swap(rule.say), ...(rule.repeat ? { repeat: rule.repeat.map(swap) } : {}) };
        rules.splice(n, 1, { ...rule, when: { ...rule.when, [entry.flag]: true } }, { ...without, otherHalf: entry.flag });
      }
    }
    if (found !== 1) fail(`act-line-gates halves: "${entry.says}" matches ${found} lines in ${built.id}, not one`);
  }
}
// ONLY WHAT IS STILL TRUE (errata 382; the same table). `states` picks, from a thing's own lines, the ones true in a
// state, and says them ahead of its chain.
{
  const table = JSON.parse(read('reference/act-line-gates.json'));
  for (const entry of table.states?.[built.id] ?? []) {
    // A way out's are laid on by tools/extract-content.mjs, which writes its lines (errata 404).
    if (built.exits?.some((one) => one.id === entry.target)) continue;
    const rules = entry.person ? (((built.peopleResponses ??= {})[entry.person] ??= {})[entry.verb] ??= [])
      : built.hotspots.find((one) => one.id === entry.target)?.responses?.[entry.verb];
    if (!rules) fail(`act-line-gates states: ${built.id} ${entry.target} does not answer ${entry.verb}`);
    // A long first line is carried in two beats (`say` and `then`); the table quotes it whole, and it is split again here.
    const own = rules.flatMap((rule) => [rule.say, [rule.say, ...(rule.then ?? []).filter((one) => typeof one === 'string')].join(' '), ...(rule.repeat ?? [])]);
    const written = entry.doc ? read(entry.doc) : '';
    for (const line of entry.lines) {
      if (!own.includes(line) && !written.includes(`"${line}"`)) fail(`act-line-gates states: "${line}" is not a line of ${built.id} ${entry.target ?? entry.person}${entry.doc ? `, nor in ${entry.doc}` : ''}`);
    }
    const [say, ...repeat] = entry.lines;
    rules.unshift({ ...(entry.when ? { when: entry.when } : {}), sceneLine: true, ...(rules.some((rule) => rule.then?.length && !rule.when) ? { say, ...splitUtterance(say) } : { say }), ...(repeat.length ? { repeat } : {}) });
  }
}
// A PERSON'S LINES, MOST PARTICULAR FIRST (errata 357). The engine says the first rule whose condition holds, so an
// unconditioned look written earlier hid every act's look written after it (Winnie at her window said her first
// meeting's line in Act IV). Unconditioned rules go last; the order among the rest is kept.
for (const verbs of Object.values(built.peopleResponses ?? {})) {
  for (const [verb, rules] of Object.entries(verbs)) verbs[verb] = [...rules.filter((one) => one.when), ...rules.filter((one) => !one.when)];
}
// A WAY WITH NOTHING TO SAY (errata 357). An exit whose LOOK or LISTEN answered with silence: doc 133 writes it, by
// room, exit and verb, and the build fails if the exit has the verb already (a line moved under it).
{
  const section = read('docs/133-playthrough-rulings.md').split('## THE ACTS TWO TO FOUR REVIEW: WHAT IS TRUE LATER')[1]?.split(/\n## /)[0] ?? '';
  for (const m of section.matchAll(/^- `([a-z0-9_]+)` · `([a-z0-9_]+)` · (LOOK|LISTEN) — "([^"]+)"$/gm)) {
    const [, roomId, exitId, verb, line] = m;
    if (roomId !== built.id) continue;
    const exit = [...(built.exits ?? []), ...built.hotspots].find((one) => one.id === exitId);
    if (!exit) fail(`doc 133 WHAT IS TRUE LATER: no exit "${exitId}" in ${roomId}`);
    const key = verb === 'LOOK' ? 'LOOK_AT' : 'LISTEN_TO';
    if (exit.responses?.[key]?.length) fail(`doc 133 WHAT IS TRUE LATER: ${roomId} ${exitId} already answers ${key}`);
    (exit.responses ??= {})[key] = [{ say: line }];
  }
}
// THE SOUND OF THINGS (errata 354). Doc 133 lists, by room, object and click, the small real sounds that replace a bare
// "Nothing." (a room keeps one, errata 343). Each entry must find "Nothing." exactly where it says, or the build fails:
// a line that moved under it is a line somebody must look at again.
{
  const section = read('docs/133-playthrough-rulings.md').split('## THE ACTS TWO TO FOUR REVIEW: THE SOUND OF THINGS')[1]?.split(/\n## /)[0] ?? '';
  for (const m of section.matchAll(/^- `([a-z0-9_]+)` · `([a-z0-9_]+)` · click (\d+) — "([^"]+)"$/gm)) {
    const [, roomId, targetId, click, line] = m;
    if (roomId !== built.id) continue;
    const target = [...built.hotspots, ...(built.exits ?? [])].find((one) => one.id === targetId);
    if (!target) fail(`doc 133 THE SOUND OF THINGS: no "${targetId}" in ${roomId}`);
    const n = Number(click) - 1;
    const rule = (target.responses?.LISTEN_TO ?? []).find((one) => [one.say, ...(one.repeat ?? [])][n] === 'Nothing.');
    if (!rule) fail(`doc 133 THE SOUND OF THINGS: ${roomId} ${targetId} click ${click} is not "Nothing."`);
    if (n === 0) rule.say = line;
    else rule.repeat[n - 1] = line;
  }
}
const OUT = ROOM_FILE;
const wanted = `${JSON.stringify(built, null, 2)}\n`;

if (CHECKING) {
  if (read(OUT) !== wanted) {
    console.log(`stale: ${OUT}`);
    process.exit(1);
  }
  console.log(`  ${OUT} is current\n`);
} else if (WRITE) {
  writeFileSync(OUT, wanted);
  console.log(`  written to ${OUT}\n`);
} else {
  console.log('  (dry run — pass --write to emit)\n');
}
