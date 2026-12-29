# 121 · The not-done list, done (2026-11-10)

Tyler, 2026-11-10, on the morning note's list of what was not done: **"Do all the Not Done things."** Designed, written and built under that and under errata 245's mandate ("Yes, build it all"; "feel free to change the story too"). One voice, to doc 59. Every change to how a puzzle is solved is a row of `docs/119-what-changed-overnight.md`.

Nothing here touches a load-bearing line, HOB_C1, the letters home, Room 32, Act IV's dig or the ending.

## What changes for the player

| Row | Where | Before | Now |
|---|---|---|---|
| **N-1 · The drawer, shut** | The Colonel's office, the burglary | He takes the photograph and walks out with the drawer open | The door will not have it. He shuts the drawer behind him. CLOSE solves a second thing |
| **N-2 · The letter, delivered** | Boot Hill, after the memorial is booked | The letter of introduction is carried to the end | With a nail from the mercantile he fixes it to Mr. Pike's board, sealed. It leaves his pocket where it was always going |
| **N-3 · The raccoon, dressed** | The claims, Act III | The raccoon goes to Mr. Pratt in a coat | And, if the player has them, in Mr. Pike's collar, with a button out of the church's plate and the Colonel's parsley in his lapel. Three things used on another thing |
| **N-4 · Seven objects** | Seven rooms | — | A nail, a handful of oats, the parsley, a capital B, Mr. Pike's collar, a button, his room key. Each is taken by hand and each has one place it goes |
| **N-5 · Packed** | Act IV | He carries every paper to the end | Act IV opens with his case packed. The papers that are done with are in it: the executor's form, the photograph, the third copy |

**Verbs.** CLOSE: the cover over the contract, and now the drawer.
**Item on item.** The oats on the hen; the button, the collar and the parsley on the raccoon in his coat. With the four before, eight.
**No dead end.** None of the seven is needed for anything. The drawer is in the room whose door asks for it. The letter is nailed up only once the church has had its use of it.

---

## What each row needs built

### N-1 · The drawer, shut

- Opening the drawer (or taking from it) on the funeral day leaves it open (`T_DRAWER_OPEN`).
- The door, with the drawer open: his line, and he stays.
- CLOSE the drawer: shut, and the door is a door again.
- **Art (brief `reference/objects-second-pass`):** the plate draws the drawer open at all times. A patch draws it shut until he opens it and again once he has shut it. The patch is in (errata 254).

### N-2 · The letter, delivered

- THE NAILS at the mercantile give one nail, once.
- THE LETTER on PIKE'S MARKER (or A NAIL on it), with both in hand and the memorial booked: the letter is fixed to the board with the nail, driven with the tuning fork. Both leave.
- Before the memorial is booked, doc 120's lines hold: the church still wants the letter.
- **Art:** a small patch, the envelope on the board. It is in (errata 254), and hangs behind the Colonel's wreath when both are there.

### N-3 · The raccoon, dressed

- With THE RACCOON, IN MY COAT in hand: A BUTTON, MR. PIKE'S COLLAR and A SPRIG OF PARSLEY each go on him, either way round, once each. Each leaves.
- Mr. Pratt buys him as before, word for word.

### N-4 · Seven objects

| Object | Taken from | Goes |
|---|---|---|
| A NAIL | THE NAILS, the mercantile | Mr. Pike's board, through the letter |
| A HANDFUL OF OATS | GRIEVANCE'S FEED BIN, the livery | THE HEN |
| A SPRIG OF PARSLEY | THE CONTRACT, the dinner | the raccoon's lapel |
| A CAPITAL B | THE TYPE CASE, the Clarion | his own coffin |
| MR. PIKE'S COLLAR | THE COLLARS, the laundry | the raccoon's neck |
| A BUTTON | THE COLLECTION PLATE, the church | the raccoon's coat |
| MY ROOM KEY | THE KEY RACK, the hotel lobby, once he has a room | THE WARDROBE in his room |

Icons for all seven are asked for in the brief; until they are drawn the panel shows each one's labelled box.

### N-5 · Packed

- From Act IV, THE EXECUTOR'S FORM, THE PHOTOGRAPH and THE THIRD COPY are not in his pockets. Doc 57's opening line for the act already says where they are: "Packed. It didn't take long; there was less to pack than there was to leave."
- No new line.

---

## THE LINES

*Each item's LOOK and LISTEN rotate 1, 2, 3, then hold the last.*

### N-1 · The drawer: the lines

**THE STOCK PORTRAIT DRAWER** · *open, on the funeral day*
- CLOSE, *open* — "Home, with one finger. It shuts like a bank." "Thirty-nine Obadiah Motts, back in the dark. He will not count them. Nobody counts a thing he keeps forty of." → `T_DRAWER_OPEN` cleared
- CLOSE, *shut* — "It is shut. It was built shut. That is what the joinery was for."

**THE DOOR, THE DRAWER OPEN** — "Not with that drawer hanging out like a tongue. He knows this room to the inch, and that is nine of them."

### N-2 · The letter: the lines

**THE NAILS** · *the mercantile*
- PICK UP, *the first time* — "One nail, on my account. He weighed it. It came to nothing, and he has written the nothing down." → A NAIL
- PICK UP, *again* — "One nail is a purchase. Two is carpentry, and I have nothing to build."

**A NAIL** *(item)*
**LOOK** 1 "It's a nail. They were all mixed up in the keg, so I don't know what size it is. It doesn't know either." · 2 "It's on my account, under the eggs and the tonic. I'm building up quite a list." · 3 "You can't do a thing with a nail on its own. You want a board, and you want a reason."
**LISTEN** 1 "It's a nail. It's waiting to be hit. I know a few people like that." · 2 "It goes ting, on the fork. It's very high, and a bit cross." · 3 "It doesn't rattle. You need two."

**PIKE'S MARKER** · USE THE LETTER, *with a nail, the memorial booked*
- USE THE LETTER, *with a nail* — "A nail through the corner, tapped into Mr. Pike's board with the fork. Each tap is an A." "Delivered. Sealed, as my father sent it, by the hand of his son. It is only late." *"I shall not be wanting an introduction now. The town has met me."* → THE LETTER leaves inventory. A NAIL leaves inventory.

**PIKE'S MARKER** · USE A NAIL, *without the letter's leave*
- USE A NAIL — "Into a dead man's board, for nothing? I should want something to hang on it first."

**THE WRONG TRIES** · *with the nail*
- **THE POSTED NOTICES** · USE A NAIL — "They hold by habit. A nail would only encourage them."

### N-3 and N-4 · The objects: the lines

**GRIEVANCE'S FEED BIN** · *the livery*
- PICK UP, *the first time* — "One handful, off the top. Grievance watched it go, and then the level, and then me. It has been entered." → A HANDFUL OF OATS
- PICK UP, *again* — "She can count. I do not care to learn how high."

**A HANDFUL OF OATS** *(item)*
**LOOK** 1 "It's a handful of Grievance's oats. I've got them loose in my pocket, like a horse would." · 2 "They're very good oats. She eats better than I do, and she still complains." · 3 "There were more of these. I've got a hole in my pocket, and I've left a bit of a trail."
**LISTEN** 1 "They whisper, when I walk. I think they're talking about me." · 2 "I gave my pocket a pat, and it pattered. I'm raining, inside." · 3 "There's a few gone down the lining. They live there now."

**THE HEN** · USE A HANDFUL OF OATS
- USE A HANDFUL OF OATS — "She eats out of my hand, briskly, like a clerk stamping forms." "She has taken the lot, and looked at the hand afterwards as though it had come up short." → A HANDFUL OF OATS leaves inventory.

**THE CONTRACT** · PICK UP *(in place of doc 120's line)*
- PICK UP, *the first time* — "If you pick up a contract at this table, you've as good as signed it. So I've picked up the parsley." → A SPRIG OF PARSLEY
- PICK UP, *again* — "I've left it on its plate. I've had its parsley."

**A SPRIG OF PARSLEY** *(item)*
**LOOK** 1 "It's the parsley off the Colonel's contract. It's the only bit of that dinner I got out with." · 2 "It's fresh, and it's curly, and somebody grew it under glass, to sit next to a signature." · 3 "It hasn't wilted. I don't think he lets things."
**LISTEN** 1 "It was only there to look nice. Nobody asked it anything. I know how that feels." · 2 "It squeaked, when I pinched it." · 3 "It's still fresh. I think it's doing it on purpose."

**THE TYPE CASE** · *the Clarion*
- PICK UP, *the first time* — "The B is worn nearly flat, and my name has been spending it. I have taken one of the spent ones. I feel I have paid for it." → A CAPITAL B
- PICK UP, *again* — "One B is a keepsake. Two is how he spells me already."

**A CAPITAL B** *(item)*
**LOOK** 1 "It's a capital B, made of lead, and it's back to front. It's been in every paper I've been in." · 2 "You can't read it, this way on. You've got to hit a newspaper with it first." · 3 "It's lead. That's the heaviest thing anybody's ever said about me."
**LISTEN** 1 "I asked it a question. It said, 'B.'" · 2 "It goes clunk, on the fork. It isn't musical. It's more of a talker." · 3 "There's only the one of it. You can't start a rumor with one."

**THE COFFIN** · USE A CAPITAL B, *at the funeral*
- USE A CAPITAL B — "A B for the lid, beside the name plate." "My name has had more B's out of this town than it ever had from my family. I return one, with the rest of me." → A CAPITAL B leaves inventory.

**THE WRONG TRIES** · *with the B*
- **IGNATIUS FRAME** · USE A CAPITAL B — **FRAME:** "Keep it! I've a drawer of B's on order! You're the best thing that ever happened to the letter!"

**THE COLLARS** · *the laundry*
- PICK UP, *the first time* — "PIKE, E. At the back of the box, behind the important ones, starched, and never once collected. I am the nearest thing he has to a caller, so I have called for it." → MR. PIKE'S COLLAR
- PICK UP, *again* — "The other hundred and ninety-nine have owners with a pulse."

**MR. PIKE'S COLLAR** *(item)*
**LOOK** 1 "It's a collar, and it's starched so hard that you could eat off it. It says PIKE, E., inside, and then it says it again in Mr. Sheng's writing." · 2 "It's been in a box all this time, and there isn't a crease in it. Mr. Sheng starches a thing so that it'll keep." · 3 "They washed it for him, and he never came. It's the cleanest thing I've got, and it isn't mine."
**LISTEN** 1 "I flicked it, and it knocked. A collar oughtn't to knock." · 2 "It's standing to attention. I've straightened up a bit, myself." · 3 "It creaks if you bend it. I've stopped bending it."

**THE COLLECTION PLATE** · *the church*
- PICK UP, *the first time* — "It is bolted down, which I take to be doctrine informed by experience. The button in it is not. I have taken the button and left the doctrine." → A BUTTON
- PICK UP, *again* — "Bolted down, and empty now. We have each been relieved of something."

**A BUTTON** *(item)*
**LOOK** 1 "It's a black button, out of the church plate. It went in instead of a dime, and I expect the man looked just as holy." · 2 "It's got all its holes, and it hasn't got a coat. I should think it's been in and out of that plate for years." · 3 "In a bad light, you'd take it for money. That's what he was hoping."
**LISTEN** 1 "It won't say whose it is. It's being very good about it." · 2 "It goes click, on the fork. That's bone." · 3 "Somewhere there's a man holding his coat shut."

**THE KEY RACK** · *the hotel lobby, once he has a room*
- PICK UP, *the first time* — "Number nineteen. Mine, by arrangement with a piano. The clerk watched it leave the rack as if it might not come back, which shows how little he knows of my alternatives." → MY ROOM KEY
- PICK UP, *again* — "The other three belong to men I have never seen. I shall leave them their mystery."

**MY ROOM KEY** *(item)*
**LOOK** 1 "It's the key to number three, on a brass tag as big as a saucer. You couldn't steal it. You could hardly carry it." · 2 "I tried it in the wrong door, by mistake, and the door opened! It fits all of them. I haven't told a soul." · 3 "It's my key, to my room, with my things in it. I didn't think a key could do that to a man."
**LISTEN** 1 "It knocks on its tag when I walk. I sound expected." · 2 "Clunk. That's me, that is. That's the man in number three." · 3 "It rings, if you tap it with the fork. It's flat. It's still my favorite."

**THE WARDROBE** · USE MY ROOM KEY
- USE MY ROOM KEY, *the first time* — "It fits. It fits everything in this hotel; I have stopped being surprised." "Locked. It may check on somebody else tonight." → `T_WARDROBE_LOCKED`
- USE MY ROOM KEY, *again* — "It is locked. I heard it try the door a moment ago, from the inside, and give up."

**THE RACCOON, DRESSED** · *with THE RACCOON, IN MY COAT in hand*
- USE A BUTTON — "Into the empty top buttonhole. He permits it." "The coat has wanted that button since Sacramento. It took a raccoon to make me see to it." → A BUTTON leaves inventory.
- USE MR. PIKE'S COLLAR — "Round his neck. His expression has not changed, which in a collar is correct." "Mr. Pike's collar, on a caller at last. He has the neck for it." → MR. PIKE'S COLLAR leaves inventory.
- USE A SPRIG OF PARSLEY — "In the lapel." "A buttonhole. He came out of a hole in my claim, and he is now dressed for the Colonel's table." → A SPRIG OF PARSLEY leaves inventory.

---

## What is not built, and why

- **III-1, the archive searched.** Still withdrawn by its author, for Tyler to overrule in so many words. Room 8 already gives its three quiet clues, laying Hob's form beside the file is already the player's own act, and the room stands beside lines invariant 3 says must never be marked and the option invariant 7 says must never be seen to matter. Steps added there would point at them. Errata 250 gives the choice.
- **Anything in Act IV's dig,** which was never proposed.
