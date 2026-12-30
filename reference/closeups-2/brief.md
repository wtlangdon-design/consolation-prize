# Three close-ups: Winnie, Hob and Thad. For the session with the image key

Written 2026-12-30. **Authorized:** Tyler, 2026-12-30, "Music and close ups", to three close-ups at the big moments (Winnie signing the death certificate, Hob in his shack, Thad finding the gold), each shown to him before it goes in. The number of operations and the two ceilings are whatever his message in your session says; if it names none, ask him before spending anything.

**Draw them, show him, and stop.** Do not put any of them in the game: the scene work is another session's, after he approves.

## Read first

- `CLAUDE.md`, the character style gate. As with the Colonel (`reference/fanshawe-closeup/brief.md`), a close-up is the one place a figure is drawn larger and with more detail than Thad's look on purpose. It is a different shot, not a different game.
- **`the-colonels-close-up.png` is the standard.** Same size of pixel, same dark outline, same soft shading, same amount of detail in a face, same simple dark background. "Too sharp" and "too smooth" are the two misses.
- `tools/art/openai-image.mjs` and `tools/art/staging.mjs`: record every operation in `art/staging/ledger.json`, sources in `art/staging/closeup-<name>/`.
- `tools/art/derive.mjs`: 1536 x 1024 to 1920 x 864 (crop x 8, y 170, w 1520, h 684). **The face and hands must sit in the central 20:9 band**, with expendable picture above and below.

Never touch `wtlangdon-design/anchorage`.

## All three

- One frame each. Nobody is speaking in it, so no second frame with the mouth open.
- The face near the middle of the final frame, about x 960, y 380, because the camera creeps toward it.
- One warm light in the frame, and the rest of the picture dark: these play at night, beside rooms that are dark.
- No text, letters, numbers, signature, watermark or border. A page may have ruled lines and scribble that is not writing.
- The person is exactly the person in the attached game frame: age, hair, clothes and colours. If the drawing and the game disagree, the game is right.

## 1 · `closeup-winnie`: Winnie signs

**Images, in this order:** `the-colonels-close-up.png`, `winnie-x4.png`, `winnie-at-her-window-at-game-size.png`.

**The moment:** Thad has asked her to certify that he is dead so that he can open a sealed archive. She has refused three times and now she is doing it, knowing it could end her office. She does it properly, because she does everything properly.

**The shot:** WINNIE LEDGER, thirty-four, brown hair pinned up, a plain high-necked slate-grey dress. She is behind her counter, seen from the front and a little above, head bent to a single sheet of paper, pen in her right hand, just finishing her name. Her eyes are on the page. Her mouth is closed and level. She is composed; what it costs her is in how still she is. No tears, no smile, no pout, no glamour: she is a working official. The brass hanging lamp's light comes from above left and falls on her brow, her hand and the paper, which is the brightest thing in the frame. Behind her, dark and simple, the shelves of small glass bottles and a brass bar or two of the window.

## 2 · `closeup-hob`: Hob, found out

**Images, in this order:** `the-colonels-close-up.png`, `hob-x3.png`, `hob-in-his-shack-at-game-size.png`.

**The moment:** Thad has just said "Claim One is in your hand." The night watchman nobody ever looks at has been Obadiah Mott for twelve years, and somebody has finally looked. He says "Yes."

**The shot:** HOB, a weathered man in his sixties with a dark moustache, an old brown hat and a navy watchman's coat, chest up, turned slightly to the left and looking just past the camera at the man he is talking to. The tally marks he has scratched on the plank wall, one for every night, run off into the dark behind him: groups of four strokes and a bar, no other marks. A lantern below and to the left lights his face from under the hat's brim. His expression is relief more than guilt: tired, kind, unhurried, a man setting something down. No scowl, no menace, no tears.

## 3 · `closeup-thad`: Thad and the gold

**Images, in this order:** `the-colonels-close-up.png`, `thad-x3.png`, `thad-at-the-seam-at-game-size.png`.

**The moment:** in the dark under his own worthless claim, by listening, he has broken through to the gold that a liar pointed at by accident twelve years ago.

**The shot:** THADDEUS GRUBB, early thirties, short dark hair, clean-shaven, blue-grey overcoat over a brown waistcoat and white shirt, chest up, face three-quarters to the right, looking up and across at the seam. A band of rough gold ore climbs through black rock at the right of the frame, close to him, and catches the light. An oil lamp out of frame, low on the left, lights him; the gold gives a little of that light back onto his cheek and into his eyes. His mouth is a little open. It is wonder, not greed: he has forgotten to be funny. There is rock dust on his face and shoulders. No sparkles, no rays, no glow around the ore beyond what a lamp would do.

## Then

1. Derive each to 1920 x 864 in `art/staging/closeup-<name>/`, not `art/cutaways/`.
2. Make one sheet of the three with the Colonel's as the fourth, and look at it yourself first: the same hand should have drawn all four, and each should be recognisably the person in the game frame. One that misses gets its one correction, shown the side by side.
3. **Send Tyler the sheet and each picture on its own.** He approves art; you do not.
4. Commit the sources, the derived frames and the ledger and cap rows, and merge when the checks pass. The pull request says `Lesson: none -- art for Tyler to rule on, not in the game`.
