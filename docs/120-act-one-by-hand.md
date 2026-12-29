# 120 · Act I, by hand (2026-11-10)

Doc 114's rows **I-1, I-2 and I-3**, and three small things doc 116's yardstick asked for, designed and written under Tyler's overnight mandate (errata 245: "Yes, build it all"; "feel free to change the story too"). One voice, to doc 59. Every change to how a puzzle is solved is listed in `docs/119-what-changed-overnight.md`.

Nothing here touches a load-bearing line, HOB_C1, the letters home, or the ending.

## What changes for the player

| Row | Where | Today | Now |
|---|---|---|---|
| **I-2 · Pike's grave** | Boot Hill, Act I | He arrives in silence. The reason he came is two LOOK lines | He says why he came as he arrives, and can hold the letter out to the board. It is the last thing he does as a man with an errand |
| **I-1 · The dinner, played** | Fanshawe's office | A list of things to say; one of them ends it | He is at the table and the table can be tried. Under the silver cover is the contract, served. He ends the dinner by putting the cover back on it |
| **I-3 · The boundary, walked** | Madame Ozymandia's tent | She divines from the map while he watches | She hands him the rod. He walks the boundary on the map, leg by leg, and she takes the credit for each (errata 251) |
| **The eggs, improved** | Prosperity, Act I | Two things to try on the raccoon | A third: the tonic on the eggs, and the raccoon's opinion of it |
| **The card** | Act III | The wreath goes on his coffin bare | The obituary goes under its ribbon first, where a card goes, and leaves his pocket with it |
| **The invitation** | Act I | Carried to the end of the game | Left on the Colonel's table |

**Verbs.** CLOSE solves the dinner (doc 114 X-1): the cover goes back on the contract. OPEN finds it.
**Item on item.** The tonic on the eggs is the third; the obituary on the wreath the fourth (doc 114 X-2 asks five).

---

## What each row needs built

### I-2 · Pike's grave

- The first entry to Boot Hill says two lines (once).
- THE LETTER on PIKE'S MARKER: a beat, nothing written, nothing taken. The letter stays; it is wanted at the church in Act II.
- **Art:** none.

### I-1 · The dinner, played

- He is seated as now, and FAN_A2 opens as now. Leaving the conversation no longer leaves the table: he stays in his chair until the dinner is over (`T_DINED`) or he goes to the door.
- **The door, from the table:** the Colonel's own line for leaving ("Already? But you haven't looked under your cover! Come back when you're hungry. The table will keep."), and he goes. The dinner starts again on the next entry, as now.
- **On the table, for the dinner only:** MY GLASS, THE BOTTLE, THE COVERED DISH.
- OPEN the dish: the contract is under it (`T_CONTRACT_SERVED`). The dish is THE CONTRACT from then on.
- **CLOSE the contract: the dinner ends.** Thad's own line ("I mean to work it myself."), the Colonel's ("Of course you do."), and doc 57 A10's beat 3, word for word: the glass, the handkerchief, `T_DINED`.
- FAN_A2's option 6 no longer ends it, and since errata 340 it no longer says the line that does: it is "It's a great deal to take in.", and the Colonel tells him to take it in slowly.
- Everything else in FAN_A2 is as written. Five options still sell the claim in words Thad does not hear as a sale, and nothing is sold.
- **Art (brief below):** the dish uncovered, the contract on the plate. Until it is drawn the uncovering is told.

### I-3 · The boundary, walked

*Built 2026-11-10 (errata 251), on Tyler's "Do all the Not Done things." The first design here had the player draw any line and Sump record it faithfully. That was wrong: the survey's words are fixed (doc 57 A7), Sump reads them at A9, the third copy quotes them, and doc 108's mine is walked by them. So the player walks that boundary, and no other.*

- THE COMPANY MAP on Madame Ozymandia, once she is paid: she unrolls it (doc 57's own direction), hums, and the rod does not move. She gives Thad the rod. The map fills the view (`T_SURVEYING`).
- He points the rod at things on the map, and she announces each leg as the earth's: **the stake; uphill; the larger of the two rocks; along the line the rod preferred; home.** Each of her lines cues the next. A wrong place gets her answer and nothing else.
- The line is drawn on the map as he goes.
- Home: doc 57 A7's three lines, word for word, the form, THE SURVEY, **A7**.
- He cannot leave the table mid-survey, and there is nothing to get wrong for good.
- It is the first time the player walks "stake, uphill, big rock, the still one." The second is in the dark, in Act II, with nobody announcing it (doc 108).
- **Art:** the map large is in (`art/backgrounds/room-16-company-map.png`). The line is drawn by script (`tools/art/survey-line.py`).

### The small things

- **The eggs, improved:** DR. PURVIS'S TONIC on THE PICKLED EGGS, either way round. The tonic is not spent. The eggs on the hole then have their own answer, and are spent.
- **The card:** THE OBITUARY on THE COLONEL'S WREATH, either way round. The obituary leaves with it. Laid on the coffin, the undertaker has a second line.
- **The invitation** leaves when the dinner is over.

---

## THE LINES

*Each hotspot's LOOK and LISTEN rotate 1, 2, 3, then hold the last.*

### I-2 · Pike's grave: the lines

**ARRIVING** · *Boot Hill, the first time*
> "Boot Hill. Mr. Pike's board is at the back, where they put a man who is not expected to have callers."
> "A coach, four dollars, and my father's best handwriting. I had better at least knock."

**PIKE'S MARKER** · USE THE LETTER
- USE THE LETTER, *the first time* — "I am holding a letter out to a plank, as one would to a butler." "'To Mr. Ezra Pike, by the hand of my son.' I am the hand. I regret to say he is the late." *"I cannot leave it with him. The wind would have it at the Improvement Company by morning, and I may want an introduction yet."*
- USE THE LETTER, *again* — "He has been introduced to me once. I will not press the acquaintance."

### I-1 · The dinner: the lines

*Fanshawe's office, the dinner, from his chair.*

**MY GLASS**
**LOOK** 1 "My glass! Real crystal! I'm trying to hold it as if I did this every Tuesday. It was full when I sat down, and it's been full ever since, and I've been drinking it." · 2 "The wine's always at the same line. It's like a tide that likes me." · 3 "I haven't seen him pour once. I've only seen him put the bottle down."
**LISTEN** 1 "One small, clear note, when the bottle touches the rim. That's an E. He plays it beautifully." · 2 "Wine, going in. It doesn't glug. I don't think he'd have it in the house if it glugged." · 3 "A full glass doesn't ring. He'll never let me hear this one."

**THE GLASS, TRIED**
- USE — "It was full again before I had set it down." "One glass, by my count. By the glass's count, none." *(second)* "Two. I am keeping the tally on my fingers, under the table, where he cannot refill them." "I have stopped counting. The glass never started."
- PICK UP — "I have it. So has he, in every way that signifies."
- PUSH — "I moved it away. He moved it back, with the air of a man returning my hat."

**THE BOTTLE**
**LOOK** 1 "The label's in French. I can't read French, so I'm nodding at it. I think it's gone well so far." · 2 "It never gets any emptier. I'm beginning to think there are two of them, taking turns." · 3 "There's a château on the label. It's got more windows than the whole of Consolation."
**LISTEN** 1 "It's just standing there, waiting for him to need it." · 2 "A cork, somewhere down under the table, being dealt with." · 3 "The glass, starting to ring a little. It knows what's coming."

**THE BOTTLE, TRIED**
- PICK UP — "He has it before I do. He has had it since before I thought of it."
- USE — "I don't pour at this table. I've looked for the chance."
- CLOSE — "It has no cork that I can find. I do not believe he has ever needed one."

**THE COVERED DISH**
**LOOK** 1 "There's a silver cover on it the size of a saddle! Whatever's under there, somebody's been keeping it warm for me." · 2 "I can see the whole table in it, all bent, with the Colonel where it bends most. I'm down at the edge, waving." · 3 "He's offered me everything on this table twice. He hasn't said one word about that."
**LISTEN** 1 "Whatever it is, it isn't sizzling." · 2 "A tick, as the silver cools. It's in no hurry. He isn't, either." · 3 "It's the only quiet thing on the table. I don't trust it."

**THE DISH, TRIED**
- OPEN — "Under the cover, on a warmed plate, with a sprig of parsley: a contract." **FANSHAWE:** "Ah! You've found the fish. Take your time with it, Mr. Grubb. I never hurry a man at his fish." → `T_CONTRACT_SERVED`
- PICK UP — "It is the size of a saddle and it is his. I should need a horse and a reason."
- PUSH — "It does not slide. It has been set down by a man who meant it to stay."
- CLOSE — "It's closed. That's the difficulty with it."

**THE CONTRACT**
**LOOK** 1 "'The undersigned, being of sound mind and well dined.' And there's my name, and it's spelled right! In this town, that ought to worry me." · 2 "It's very short, and it's very warm, and that's fresh parsley. He went to less trouble over the soup." · 3 "There's a line at the bottom with nothing on it. I think the whole dinner's been walking me toward that line. It's been a lovely walk."
**LISTEN** 1 "Paper, settling down on hot china. It sounds very comfortable there." · 2 "It's said all it wants to say, in very small type." · 3 "The Colonel's not mentioning it. He's doing it so loudly that I can't taste the soup."

**THE CONTRACT, TRIED**
- USE — "He has not asked me to sign. He has only made it extremely convenient."
- PUSH — "I pushed it an inch away. He passed me the salt, and now it is two inches nearer." "It is nearer than when I began. I shall stop helping."
- OPEN — "It is one page. There is nothing to open. It took him one page."
- CLOSE — "I mean to work it myself." **FANSHAWE:** "Of course you do." → doc 57 A10, beat 3; `T_DINED`

*(PICK UP on the contract is doc 121's: the parsley.)*

**BEAT 3** *(doc 57 A10, word for word; said after the CLOSE)*
> **FANSHAWE:** "Steady! Not a drop on the cloth. Take my handkerchief." "Keep it. I have dozens."

**`FAN_A2` option 6**, *"It's a great deal to take in."* — **FANSHAWE:** "Take it in slowly, Mr. Grubb." **FANSHAWE:** "The fish will keep." *(second)* **FANSHAWE:** "Of course. Of course. Do try the fish."

**`FAN_A2`, leaving the conversation** — **FANSHAWE:** "Eat, eat! There's something under that cover I had made up specially for you."

**THE DOOR** *(from the table, before the dinner is over)* — doc 04's line for leaving, with the cover named (errata 404): "Already? But you haven't looked under your cover! Come back when you're hungry. The table will keep."

### I-3 · The boundary: the lines

*Madame Ozymandia's tent, the map unrolled and filling the view, the rod in Thad's hand.*

**MADAME OZYMANDIA** · USE THE COMPANY MAP, *once she is paid* — doc 57 A7's direction as far as "The rod does not move.", then:
> **OZYMANDIA:** "Claim Two. Somebody has circled it already. How thoughtful." *(beat)* "Mmmmmmmmmmm." *(long pause)*
> **OZYMANDIA:** "The earth is shy today, darling. Take the rod. It only wants walking round the property."
> **THAD:** "I am to do the divining."
> **OZYMANDIA:** "You are to hold the stick. I shall do the divining. Commence."

**THE MAP, AGAIN**
- USE THE COMPANY MAP, *the survey drawn* — **OZYMANDIA:** "The earth has spoken once, darling. It does not repeat itself for the same two dollars."

**THE STAKE**
**LOOK** 1 "A post with a dot on top, at the corner of my claim. My claim! On paper, it's the most definite thing I've ever owned." · 2 "Somebody drew it in one stroke and left it at that. I've had haircuts like that." · 3 "The stake. Everything I've got starts there, give or take a foot."
**LISTEN** 1 "The tip of the rod on the paper. A dry little scratch." · 2 "She's humming, all on one note, and it's nearly an A. I'm being very brave about the nearly." · 3 "The stake's got no more to say. It's made its point."

**THE STAKE, WITH THE ROD**
- USE, *commencing* — "The tip of the rod, on the stake." **OZYMANDIA:** "Commencing at the stake. Thereabouts. The earth is not a pedant, darling. Now: which way does it go?"
- USE, *home* — **OZYMANDIA:** "Thence home." "The earth has spoken. The earth was brief." *"Is that a Form 12-C?"* **OZYMANDIA:** "The earth prefers them." → THE SURVEY, **A7**
- USE, *too soon* — **OZYMANDIA:** "Not home yet, darling. Nobody goes home from the doorstep."

**THE SLOPE**
**LOOK** 1 "Little strokes, to show it going up. Whoever drew it got tired about halfway. I expect the hill does, too." · 2 "That's uphill of my claim, in pencil. It looks steep enough just drawn." · 3 "A lot of slope, with not a thing on it. The Company calls that prospect. So do I, on a good day."
**LISTEN** 1 "The tip of the rod, going over the strokes. It ticks on each one, like a stick along a fence!" · 2 "Her bracelets, when she leans in. The earth's voice turns out to be mostly brass." · 3 "A drawn hill's a very quiet hill. I can't vouch for the real one."

**THE SLOPE, WITH THE ROD**
- USE, *uphill* — **OZYMANDIA:** "Thence uphill! With feeling, darling. More feeling than that." *"I am pushing a stick up a map."* **OZYMANDIA:** "And it shows."
- USE, *the line the rod preferred* — **OZYMANDIA:** "Mmmmmmmm." "There. Some forty feet." *"Forty feet of what?"* **OZYMANDIA:** "Of preference, darling. Thence home."
- USE, *out of turn* — **OZYMANDIA:** "Not the hill just now, darling. The earth keeps to an order. It is nearly the only thing here that does."

**THE LARGER ROCK**
**LOOK** 1 "The larger of the two rocks, and somebody's shaded it in! The other one didn't get any shading. That's favoritism." · 2 "Anywhere else there'd be a proper monument there. Here they've used a rock. It's got a nice shape, though." · 3 "It's the only thing above my claim that's got a shadow. I'm going to call it a landmark. I've never had a landmark."
**LISTEN** 1 "It's a drawing, and it's a rock. I wasn't expecting conversation." · 2 "The lantern, ticking overhead. The rock's letting it talk." · 3 "She hums a bit higher when the rod gets near it. I think she likes this one."

**THE LARGER ROCK, WITH THE ROD**
- USE, *to the rock* — **OZYMANDIA:** "To the larger of the two rocks. The earth has always had taste. And thence, hum with me, darling, along whatever line the rod prefers."
- USE, *out of turn* — **OZYMANDIA:** "In its turn, darling. A rock will wait. It is their whole gift."

**THE SMALLER ROCK**
**LOOK** 1 "The smaller rock. It's sitting a bit apart, as if it hadn't been asked to dance." · 2 "It hasn't been given any shading. Whoever drew this had a favorite, and I feel for the other one." · 3 "It's hardly a rock. Well, I'm hardly a prospector. We could start a club."
**LISTEN** 1 "Not a peep. I tried to look encouraging." · 2 "Her humming drops right off when the rod goes over it. Even the earth can't spare it a minute." · 3 "Still quiet. It's taking it very well."

**THE SMALLER ROCK, WITH THE ROD**
- USE — **OZYMANDIA:** "Not that one. Nobody surveys to the smaller rock. It would only get ideas."

**CLAIM ONE**
**LOOK** 1 "Claim One. It's next door to mine, and exactly the same size, and nobody's put a circle round it." · 2 "A square with a 1 in it. It got here first. That's most of the law, out here." · 3 "It shares a line with mine. I've looked and looked for the difference, and there isn't one on the map."
**LISTEN** 1 "A number, in a box. Not talkative." · 2 "The rod goes quiet over it. Or she does. I can't always tell which." · 3 "Whatever people say about Claim One, they haven't said it on this map."

**CLAIM ONE, WITH THE ROD**
- USE — **OZYMANDIA:** "The rod declines to trespass, darling. It is the only thing in the district with the scruple."

**CLAIM TWO**
**LOOK** 1 "Claim Two, with a red circle round it. Somebody did that before I ever got here. I'd love to know if it's a welcome or a target." · 2 "A square with a 2 in it. That numeral cost me four dollars and a watch, so I'm going to enjoy it." · 3 "Prosperity, from above! It looks a good deal drier."
**LISTEN** 1 "The red ink's got a ridge to it. The rod catches, right on my claim." · 2 "She's humming, straight over my property. I'm paying for that hum." · 3 "At this size I can't hear the mud at all. It's a big improvement."

**CLAIM TWO, WITH THE ROD**
- USE — **OZYMANDIA:** "One does not survey the middle, darling. One surveys the edge, and trusts the middle to follow."

**THE CREEK**
**LOOK** 1 "The creek, in three wobbly lines. It's the best drawing on the sheet, and it's leaving." · 2 "It runs right along the bottom of both claims, and it doesn't stop for either of us." · 3 "A creek, and past it, a road. Somebody's drawn both ways out of the district very, very carefully."
**LISTEN** 1 "She doesn't hum over water. She says it interferes." · 2 "The rod, going across the lines. Three ticks, like a customer checking the change." · 3 "It's only a drawing of a creek. I still had to listen."

**THE CREEK, WITH THE ROD**
- USE — **OZYMANDIA:** "Not downhill. Water goes downhill. The earth has more self-respect."

### The eggs, improved

**DR. PURVIS'S TONIC** · USE *on THE PICKLED EGGS*
- USE DR. PURVIS'S TONIC — "A drop of Dr. Purvis." *(beat)* "The brine has gone the color of a bruise. The eggs have been restored. I could not say to what, and I notice the label does not either." → the eggs, improved; the tonic is not spent.

**THE HOLE** · USE THE PICKLED EGGS, *improved, with the raccoon in*
- USE THE PICKLED EGGS, *improved* — "An egg at the entrance, with Dr. Purvis's compliments." *(beat)* *(Thad ducks.)* "He has sent it back, at speed. I did not know they could throw."

### The card

**THE OBITUARY** · USE *on THE COLONEL'S WREATH*
- USE THE OBITUARY — "Folded, and tucked under the ribbon." "Every wreath wants a card. This one says THADEUS GRUBBE, twice wrong, and SINCERELY, which I shall take on trust." → THE OBITUARY leaves inventory.

**THE COFFIN** · USE THE COLONEL'S WREATH, *with the card in it* — doc 118's exchange, then:
> **THE UNDERTAKER:** "Card's spelled wrong."
> **THAD:** "It is the correct wrong spelling."

---

## The art brief

Written to `reference/act1-dinner/brief.md` for the image session: one prop for the dinner (the dish uncovered, the contract on its plate), and the map large for I-3. Both are in.
