# 115 · Act II, the three papers, to standard (2026-11-09)

Doc 114's rows **II-1, II-2, II-3 and II-5**, approved by Tyler ("All", errata 243). II-4 is built (errata 243). This document is those four rows' design and their lines, written by one voice to doc 59 under that ruling, and it covers these rows and nothing else.

Nothing here changes a flag the rest of the game reads, a puzzle's answer outside these rows, or a load-bearing line. Every line that is said in these places today is still said, in the place noted.

## What changes for the player

| Row | Where | Today | Now |
|---|---|---|---|
| **II-5 · The wreath** | Main Street, the funeral day | The street is empty and the office is simply empty | The Colonel is stuck in his own doorway behind his wreath. Thad PUSHES him through, is thanked for it, and goes in to rob him |
| **II-3 · The double, earned** | Fanshawe's office, empty | A ledger off the shelf, laid where the log lay | The ledger has a gilt date and has never been opened; both have to be put right before it will pass. One of them is done with the Colonel's own handkerchief |
| **II-2 · Pratt stays** | Prosperity | "That's my stake" sends him home, and the rest is said at his own claim | He stays on Thad's claim until he is turned. Everything he says before that he says standing on it, and the stake is there for every player |
| **II-1 · The collection** | Boot Hill | Arriving collects the money | The Reverend will not make change at the gate while the town watches. Thad gets into the line, ends up holding the plate, and does not let go |

**Verbs:** PUSH solves the wreath and PULL solves the plate (doc 114 X-1). The handkerchief on the ledger is the game's first item used on an item (X-2). CLOSE is left for the archive (III-1), where a drawer can honestly be shut.

**Order of play is unchanged:** the notice (C3) → the street → the office (C4) → the hill (D4) → Sheng → Winnie and Pratt.

---

## What each row needs built

### II-5 · The wreath

- On the funeral day, until he is pushed through (`T_COLONEL_OUT`), Fanshawe stands in the Company's doorway on Main Street with the wreath, and the way into the lobby is him.
- PUSH on him sets `T_COLONEL_OUT`: he goes up the street and out of the room. The office is empty from then, as it is today for the whole day.
- Doc 57's street line ("The street's quieter than usual…") is said first, as now; the new arrival line follows it.
- **Art (image session, brief below):** Fanshawe in the doorway behind the wreath. One operation; two if the wreath alone is wanted as a prop.

### II-3 · The double, earned

- The swap (errata 242) now needs the ledger made ready: `T_LEDGER_PLAIN` (the gilt rubbed off, the handkerchief used on the ledger) and `T_LEDGER_CRACKED` (its spine broken in, the ledger used on THE CHAIRS). Either order.
- Until both hold, the ledger on the log is refused, and the refusal says what is wrong with it.
- **Art:** none. The plate's green book is the log before and the ledger after, as errata 242 has it.

### II-2 · Pratt stays

- PRA_D2 option 1 no longer sends him home. From then until he is turned (`T_PRATT_TURNED`, D5), he is on Prosperity, and TALK TO opens doc 04's PRA_B1 there, every line as written, the turn among them.
- Turned, he walks home. PRA_D6 (the sparring, the swearing, the hat) is said at his own claim, as now; then the Registrar's, as now.
- His own claim is empty in Act II until then. Its sign and its LOOK lines stand. There used to be two of him, one on each claim.
- The cut-away "Still on it?" — "Yep." is cut to Prosperity, where he is in fact still on it.
- The stake (doc 113 B) holds for the whole of that time.
- **No new line.** Doc 57's notes on where he stands are corrected.
- **Art:** none.

### II-1 · The collection

- On the hill on the funeral day, with Sheng's task open: the Reverend is at the gate, and the plate is in the line of mourners (errata 242's town), going round a second time.
- TALK TO the Reverend: doc 57's three lines, then his refusal (`T_LINEN_ASKED`).
- USE the town, after that: Thad joins the end of the line and the plate stops with him (`T_HOLDS_PLATE`). The Reverend comes and takes hold of it.
- PULL the plate: the scene, ending in doc 57's own direction and line, the linen money, and `T_LINEN_COLLECTED`.
- **The day lasts until the plate is settled** (errata 246; it used to end on arriving). A player who goes back for the hymnal finds the town still on the hill. With no plate business open, the day ends on arriving, as before.
- **Art (brief below):** the Reverend with the plate; the plate in Thad's hands (a clip of Thad holding it); Fanshawe hat in hand, which the arrival line has always said. Three operations.

---

## THE LINES

*Each hotspot's LOOK and LISTEN rotate 1, 2, 3, then hold the last.*

### II-5 · The wreath: the lines

*Main Street on the funeral day, until the Colonel is through his door.*

**ARRIVING** · *Main Street, the funeral day, after the street's own line*
> "Not quite everybody. The Colonel's stuck in his own doorway, behind a wreath as big as a cartwheel. The door's only as big as a door."

**THE COMPANY'S DOOR** *(while the Colonel is in it: WALK TO, OPEN or USE)* — "The door is full of Colonel."

### THE COLONEL, IN HIS DOORWAY

**LOOK** 1 "That's a black hat, and black gloves, and about an acre of lilies. He's got most of it out of the door, and he hasn't got any of himself out." · 2 "He's pushing from the inside, ever so politely. The wreath's doing its best. It's the door." · 3 "It says SINCERELY, across the front, in gold. The end of it's still indoors."
**LISTEN** 1 "That's lilies, creaking, and there's a man in there saying sorry to a door." · 2 "He said, 'After you,' to the wreath. It didn't go." · 3 "That's the wire, straining. I think he paid by the lily."

**THE TRIES**
- TALK TO — **FANSHAWE:** "Mr. Grubb! A sad day. Pike was — I am told Pike was a great many things. You'll forgive my not shaking hands." *(second)* **FANSHAWE:** "No hurry, no hurry. They never start without me. I have seen to that."
- PULL — "If I pull, I'll get the wreath, and then I'll get the Colonel. I want them to go the other way."
- PICK UP — "It took three people to get that here. There's only me."
- USE — "I put a hand on it, so I'd look helpful. I learned that from him."
- PUSH — "I got my shoulder to it, and—" **FANSHAWE:** "Obliged, Mr. Grubb! You are the only man in Consolation who has ever helped me out of my own office." *"There he goes, with it over his arm, like a wheel he's taking to be mended."* *"I've just helped a man out of the house so that I can rob it, and he said thank you."* → `T_COLONEL_OUT`

### II-3 · The double, earned

*Fanshawe's office on the funeral day, with A COMPANY LEDGER in hand.*

**THE SWAP, REFUSED** · USE A COMPANY LEDGER *on THE SUBMISSION LOG, before the ledger is ready*
- *with the gilt on it and the spine whole* — "It's got a year on the back, in gold, and that'd be facing his chair. And it's never been opened. He'd spot it from the door."
- *with the gilt gone and the spine whole* — "It's plain enough now. But his falls open at one place, like a hymnal at the good one. This one doesn't fall open at all."
- *with the spine broken and the gilt on it* — "It lies open just like his. But it's got its year on its back, in gold, and his hasn't."

**THE GILT** · USE THE HANDKERCHIEF *on A COMPANY LEDGER*
- USE THE HANDKERCHIEF — "The year has come away on the Colonel's handkerchief." "It's that sort of gold. There's a lot of it about." → `T_LEDGER_PLAIN`
- USE THE HANDKERCHIEF, *again* — "There isn't any more year to take off. It's all on the handkerchief. I've finally left a mark on something of his."

**THE SPINE** · USE A COMPANY LEDGER *on THE CHAIRS*
- USE A COMPANY LEDGER — "I opened it on a chair, and I sat on it, like somebody waiting to be seen." "He's got eleven chairs, and I've got some good out of one at last! The back's gone, in just the one place, like his." → `T_LEDGER_CRACKED`
- USE A COMPANY LEDGER, *again* — "If I sit on it again, it'll look as if somebody's studied it. Nobody'd believe that."

**THE WRONG TRIES**
- **THE SABRE** · USE A COMPANY LEDGER — "I don't think it's ever cut anything. I'm not starting it on books."
- **THE DECANTER** · USE A COMPANY LEDGER — "Whisky'd shift the gold, but it'd leave a ring. He'd know which bottle."
- **THE PORTRAIT** · USE A COMPANY LEDGER — "I held it up, so he could see. The painting didn't know what it was, either."

### II-1 · The collection: the lines

*Boot Hill on the funeral day, Sheng's task open, the town coming down and the plate going along it. The day now lasts until the plate is settled (errata 246): a player who goes back for something finds the town still on the hill.*

**THE COLLECTION PLATE** · *in the line*
**LOOK** 1 "A pewter plate, going down the line hand to hand for the second time. The Reverend wasn't satisfied with the first." · 2 "It's heavier at every pair of hands. Nobody here knew Mr. Pike, and they're paying for him anyway. I've decided to be proud of them." · 3 "Silver, mostly, and one button. There's always one button."
**LISTEN** 1 "A coin, and a pause, and the next coin. The pause is somebody looking in the plate." · 2 "Somebody making change out of it, quietly, and being watched." · 3 "It rings lower each time it's passed. That's a very comfortable note, a full plate."

**MR. PIKE'S COLLECTION** · *in Thad's hands, the Reverend's hand on it*
**LOOK** 1 "Mr. Pike's collection, in my hands, with the Reverend's thumb on the rim. I can see my face in it, between a dollar and the button." · 2 "He holds it the way a man holds a hymn he means to finish. So do I." · 3 "Nine funerals of linen are in here somewhere. I can very nearly count them."
**LISTEN** 1 "The coins, shifting toward whichever of us is winning." · 2 "That's the Reverend, breathing through his nose. I think that's him swearing." · 3 "A hill full of people being quiet so as not to miss anything."

**THE PLATE, IN THE LINE**
- PICK UP — "A widow's got it. I wouldn't like to try."
- USE THE TUNING FORK — "I rang it as it went by. It gave a full, round note. An empty one rings higher, and the Reverend has the ear for that."

**THE REVEREND, AT THE GATE**
- TALK TO, *the asking* — "Reverend. Mr. Sheng's linens." **SOWERBY:** "Today? Today of all days?" *"It's the only day you have it."* **SOWERBY:** "And the only day I am watched, Mr. Grubb. A minister cannot be seen making change out of the plate. It would look like commerce." → `T_LINEN_ASKED`
- TALK TO, *asked again* — **SOWERBY:** "After, sir. There is always an after." *(second)* **SOWERBY:** "After. I have built a ministry on it."
- TALK TO, *his hand on the plate* — **SOWERBY:** "Let go, Mr. Grubb, and we shall discuss it after." *"There is always an after."*
- TALK TO, *the plate his again* — **SOWERBY:** "Good day, Mr. Grubb. I shall pray for Mr. Sheng. It is cheaper."

The asking is doc 57 D4's three lines, word for word, then his.

**THE LINE**
- USE, *before the Reverend is asked* — "If I stand in that line, they'll hand me a plate, and they'll want me to put something in it."
- USE, *after* — "I stood at the end of the line, and I looked at my boots. The plate came along, hand to hand, and it stopped at me." "I'm holding Mr. Pike's collection! I haven't touched this much money since Providence, and there isn't an eye on this hill that thinks it's mine." **SOWERBY:** "Mr. Grubb. The plate." "I have the rim." → `T_HOLDS_PLATE`

**THE PLATE, HELD**
- PUSH — "If I push, he's got it. I've only ever won one thing by pushing, and that was this morning, and that was a wreath."
- USE — "I can't use it. It isn't mine. That's what I keep telling him about it."
- PICK UP — "I've got it. So's he. That's what all this is about."
- PULL — **SOWERBY:** *(He does not let go. Neither does Thad.)* "Mr. Grubb." *"Reverend. The whole town is watching two men hold a plate."* *"Nine funerals of linen."* **SOWERBY:** "Not in front of the bereaved." *"They are not bereaved. They never met him."* **SOWERBY:** *(long pause)* "I shall count it with my eyes shut. It is more respectful." "Nine funerals of linen. He starches with feeling." → THE LINEN MONEY, `T_LINEN_COLLECTED`

PULL ends in doc 57 D4's own direction and line, word for word.

**THE GATE** *(while he holds the plate)* — "The Reverend has the other side of it. Where I go, he goes, and the collection with us."

### COLONEL FANSHAWE, HAT IN HAND

**LOOK** 1 "There he is, right at the front, with his hat off, being sad beautifully. He's put the wreath where you can see it from the road." · 2 "He put a coin in the plate, and he dropped it from high up, so that we'd all hear." · 3 "He's been out of his office for an hour. I'm the only one up here who's been counting."
**LISTEN** 1 "'A great loss,' he's saying. The other man's just asked him who Pike was." · 2 "That's his watch chain. He's looked at his watch twice, and then he's looked at the town." · 3 "He isn't making any noise at all. He's just being looked at."

**THE COLONEL'S TRIES**
- TALK TO — **FANSHAWE:** "A beautiful service, Mr. Grubb. I wept. I always do. It is very good for the Company." *(second)* **FANSHAWE:** "Walk down with me! No? Another time. My door is always open."

---

## The art briefs

Written to `reference/act2-papers/brief.md` for the image session. In short, four pictures, every figure generated against a frame of Thad in the room it stands in (CLAUDE.md, the character style gate):

1. **Fanshawe in the Company's doorway on Main Street, behind the wreath** (night, the street's lamps): rest, a breath, pushing, and the wreath through.
2. **Fanshawe on Boot Hill, hat in hand** (the hill's night): rest, a breath, the watch looked at.
3. **The Reverend at the gate with the plate held out,** and **with his hand on the plate's rim:** rest, a breath, the hand out.
4. **Thad holding the plate,** front, two frames, for his clip while the scene is said.

II-3 and II-2 need no picture and are built first.
