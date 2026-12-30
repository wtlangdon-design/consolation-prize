# THE LAST CLAIM IN CONSOLATION
## Dialogue Architecture & Character Trees — v1

*Companion to Bible v2, the Puzzle Graph, and the Liar's Assay. Eight full trees · ~40 topic flags · act-gated variation · every node carries a mechanically worthless option, on purpose.*

---

# PART ONE — THE SYSTEM

## Topic flags

Global boolean state. Learning a fact from one character opens options in another's tree — this is the entire mechanism by which the mystery unfolds, and it means the player assembles the truth in an order they chose.

**Act I**
`T_PIKE_DEAD` · `T_TUNES_PIANOS` · `T_SWINDLED` · `T_SURVEY_NEEDED` · `T_WARM_HOLE` · `T_BORDERS_MOTT` · `T_RACCOON_NAMED`

**Act II**
`T_VESSEL_LOCATION` · `T_GRIEVANCE_MOTT` · `T_ASSAY_QUEUE` · `T_QUEUE_PADDED` · `T_NO_MOTT_GOLD` · `T_SECOND_LEDGER` · `T_MOTT_FACE_UNKNOWN` · `T_PRATT_PAID` · `T_SHENG_HOLDS_PAPER` · `T_NINETY_DAYS` · `T_CLAIM1_BLANK` · `T_EXCAVATION_CLAUSE`

**Act III**
`T_NEED_TO_DIE` · `T_EXECUTOR_RULE` · `T_SOWERBY_PRICE` · `T_OBITUARY` · `T_HOB_KNOWS` · `T_HOB_HANDWRITING` · `T_HOB_IS_MOTT` · `T_NO_GOLD_EVER`

**Act IV**
`T_DRAUGHT` · `T_VOID` · `T_STRIKE_FOUND` · `T_FILING_OPTIONS`

**Counters** (integer state)
`ASSAY_PAIRS` 0–24 · `WAR_CONTRADICTIONS` 0–5 · `SOWERBY_ADJECTIVES` 0–∞ · `PRATT_OFFER` (escalating) · `MISSPELLINGS_SEEN` 0–9

## Node rules

**ERRATA 57 (R1, ruled): every option authors its aftermath.** The tag cell carries it —
`[PROGRESS · remove]`, `[COMIC · retain]`, `[TOPIC · counted-repeat]`, with `rephrase →` and
`replace →` naming their targets inline. No default exists; an option without an aftermath
fails the build. The spine tables below predate the ruling and are annotated as W1 grows each
tree to full branches.


Every conversation node obeys these. They are not stylistic preferences; they are the spec.

1. **Minimum three options, target four.**
2. **Minimum one `[COMIC]` option per node.** No state change, no information, no progress. It exists to be picked. In a full playthrough roughly 40% of all dialogue the player selects will be `[COMIC]`. **This is the product.** An implementation agent will identify these as dead code. They are not dead code.
3. **Options are tagged** `[PROGRESS]` `[TOPIC]` `[COMIC]` `[ASSAY]` `[EXIT]`.
4. **Exhausted `[TOPIC]` options grey out but remain visible and re-selectable.** Repeat responses differ from first responses.
5. **Every `[EXIT]` is a joke.** Never "Goodbye."
6. **Trees are act-gated.** Every character's root node has a different opening line per act. Characters who have watched Thad get humiliated reference it.
7. **Follow-ups wait for their question** *(Tyler, 2026-11-01)*. A tag cell marked `after N` offers the option only once option N of the same node has been asked, as Monkey Island did: a follow-up arrives after the answer that raises it. The list only grows.

## Universal exit lines

Rotating pool available at every node:

> "I should go."
> "I've taken enough of your time. I'll be taking more later."
> "I am going to leave now, in a dignified manner." *(Thad walks into the doorframe.)* *(Every time. It is never acknowledged.)*
> "Thank you. This has been clarifying." *(Available only when it has not been.)*

## Quiet exits

*Errata 225 (Tyler, 2026-11-09). The feel review found the comic goodbyes landing straight after the game's four most serious moments, where they read as wallpaper. Asked whether to trim them after the emotional scenes: "yes". Rule 5 above holds everywhere else. At these four, while the gate holds, the universal exit is this line instead of the pool's next joke, and the pool waits.*

| Tree | Node | While | Thad says |
|---|---|---|---|
| WINNIE | `WIN_C1` | `T_DEATH_CERTIFIED` | "Thank you, Miss Ledger." |
| HOB | `HOB_C1` | always | "I'll be quiet now." |
| HOB | `HOB_C2` | always | "Thank you for telling me." |
| WINNIE | `WIN_F1` | `T_ASSAY_RUN` | "I'll see you at the Registrar's." |

---

# PART TWO — THE TREES

---

# WINNIE LEDGER
### Acting Territorial Assayer

**Gates:** C1, C5, C6, E4. Signs the ending.
**Voice rule:** She never uses two words where one will do, and she never softens anything. She is not cold — she is *busy*, and Thad is the first person in nine years to interest her, which annoys her.
**Comic dead-ends:** she declines to engage, in increasingly specific ways.

## ACT I — Root: `WIN_A1`

> **WINNIE:** "If this concerns an assay, say so."
> **THAD:** "It might."
> **WINNIE:** "Then say it."

| # | Option | Tag | Response | State |
|---|---|---|---|---|
| 1 | "How do you do! I'd like to have some soil assayed, please." | `[PROGRESS · remove]` | "So would nine hundred men. Get in the book." | req `T_SWINDLED`; opens `WIN_A2` *(errata 317: he has no soil until he has a claim)* |
| 2 | "Forgive me. What is it you actually do here?" | `[TOPIC · retain]` | "Assays. A man brings me a sack of his claim and calls it gold. I test it, and I write down what it really is. Usually, dirt." *(second)* "Still assays. Dirt in, the truth out. You're standing between them." | — |
| 6 | "Do you know a man named Ezra Pike?" | `[TOPIC · retain]` | "Yes." *(beat)* "The undertaker has his paperwork. I'm not doing the undertaker's job." *(second)* "The undertaker. Down the lane. I don't do directions either." | unless `T_PIKE_DEAD` |
| 3 | "I tune pianos." | `[COMIC · counted-repeat]` | *(long pause)* "Congratulations." | req `T_TUNES_PIANOS` |
| 4 | "You knew Pike was dead." | `[TOPIC · retain]` | "I knew him. Then I certified him. Then I stopped." *(second)* "Certified. It's what I do. Nobody asked me to announce it." | req `T_PIKE_DEAD` |
| 7 | "Are you always this busy?" | `[COMIC · counted-repeat]` | "Yes." *(second)* "Still yes." *(third)* "Nine years, Mr. Grubb. Yes." | — |
| 5 | `[EXIT]` | | | |

*Errata 172, doc 99's rewrite: every question in her Act I nodes has a second answer (`*(second)*`). Option 6 is the town's Pike thread (doc 98): she won't say he's dead, because certifying is her job and announcing isn't. Option 4's text is now Thad's "You knew Pike was dead.", since it is only offered once he does. Option 7 is the over-familiar question doc 99 rule 3 asks for, answered at her length.*

**Repeat on option 3:** "Still congratulations."
**Third selection:** "Mr. Grubb, I have congratulated you twice. There is no third congratulation."


## ACT I — `WIN_A2`: the book *(W1 growth)*

The queue ledger, chained to the sill. *(Errata 75: getting in the book is not doc 02's A2, the hotel room; the old label is withdrawn.)*

| # | Option | Tag | Response | State |
|---|---|---|---|---|
| 1 | "Splendid! Where do I sign?" | `[PROGRESS · remove]` | "You don't sign. You print. I have to be able to read it." | enters the queue |
| 2 | "How long is the wait, honestly?" | `[TOPIC · rephrase]` | "Eight months." *(rephrases after C5 to "How long is the wait now?" → "Three weeks. It appears the queue has been on a diet.")* *(second)* "Eight months. Asking twice doesn't shorten it. I've watched men try." | — |
| 3 | "What number am I?" | `[COMIC · counted-repeat]` | "Nine hundred and six." *(second)* "Nine hundred and six." *(third)* "Mr. Grubb, the number does not refresh with enthusiasm." | — |
| 4 | `[EXIT · retain]` | | "Mind the window." *(It is ajar.)* | |

## ACT II — Root: `WIN_B1` (after `T_BORDERS_MOTT`)

> **WINNIE:** "You're the piano man with Claim Two."
> **THAD:** "Prosperity."
> **WINNIE:** "It's Claim Two."

| # | Option | Tag | Response | State |
|---|---|---|---|---|
| 1 | "I need a certified assay." | `[PROGRESS · remove]` | "You need to be in a queue. It's eight months long, and it got longer while you were asking." | sets `T_ASSAY_QUEUE` |
| 2 | "Eight months? Who's ahead of me?" | `[TOPIC · retain]` · after 1 | "The Improvement Company. Perpetually. Priority submissions." *(second)* "The Company. It hasn't moved since you asked. It never moves; that's how it stays ahead." | opens C2 path |
| 3 | "Has anyone ever brought in Mott gold?" | `[PROGRESS · remove]` | *(beat)* — *"You've stopped writing."* — "Ask me that again when you've got something to trade." | flags her interest; required for C5 |
| 4 | "You have very good handwriting." | `[COMIC · retain]` | "I know." *(beat)* "Nine years, and you're the first to mention it." *(second)* "Still legible." | — |
| 5 | "Would you like to hear about my raccoon?" | `[COMIC · counted-repeat]` | "No." | req `T_RACCOON_NAMED` |
| 6 | "Who keeps the Company's log of submissions?" | `[PROGRESS · remove]` · after 2 | "The Company. In the Colonel's office, in a drawer he sits in front of all day. I asked to see it once. He sent me a very kind note." | req `T_ASSAY_QUEUE`; sets `T_OFFICE_TOPIC` — C2 *(errata 75)* |

**Option 5, repeat:** "The answer has not changed and will not change. The raccoon is not an assayable substance."
**Option 5, fifth selection:** *(She puts down the pen.)* "What's its name." *(Thad tells her. She picks the pen back up.)* "That's a terrible name." — **This is the first crack, it costs the player nothing but persistence, and it is missable.**

## ACT II — `WIN_B2`: after the padded log (C5)

> **THAD:** "Your queue is padded. Two-thirds of these submissions are the same sample."
> **WINNIE:** *(reading)* "…Nine years."
> **THAD:** "I'm sorry."
> **WINNIE:** "Don't be sorry. Be quiet. I'm counting."

| # | Option | Tag | Response | State |
|---|---|---|---|---|
| 1 | "Will you run my assay?" | `[PROGRESS · remove]` | "I'll run your assay. I'd run your assay if it were a bucket of rain." *(beat)* "Done. Mud doesn't take long." | grants assay → C6, at once: WIN_B4's opening is said after the reply, Document B with it; once he has left the office, TALK TO opens WIN_B4 on its options *(errata 232)* |
| 2 | "Now can I ask about Mott gold?" | `[PROGRESS · remove]` | "No Mott gold has ever crossed this window. Not one flake. Not in nine years. Not one." | sets `T_NO_MOTT_GOLD` |
| 3 | "Has nobody ever noticed?" | `[PROGRESS · remove]` | "I noticed. I wrote it down. I've been writing it down since eighteen and forty-nine, in a book that is not this book." *(She produces it from under the floor.)* | sets `T_SECOND_LEDGER`; opens `WIN_B3` *(errata 181)* |
| 4 | "Are you all right?" | `[COMIC · retain]` | "I am professionally offended, Mr. Grubb. It is the worst kind." *(second)* "Still offended. I'll tell you when it stops. It won't." | — |

## ACT II — `WIN_B3`: the second ledger

Available only with `T_SECOND_LEDGER`. She produces it from under the floor. This is the scene where the game turns from comedy to mystery, and her tone does not change at all, which is why it works.

> **WINNIE:** "Nineteen names. Men who came to this window with a question about Claim One."
> **THAD:** "What happened to them?"
> **WINNIE:** "They stopped coming to the window."
> **THAD:** "That's all it says."
> **WINNIE:** "That's all I know. I write down what I know. It's the entire discipline."

`[COMIC]` option here — and it must exist, because the scene is too heavy without it:

| # | Option | Tag | Response |
|---|---|---|---|
| 1 | "Am I in the book?" | `[COMIC · retain]` | "You've been in the book since the day you came to the window." *(second)* "Since that day. I have it written down. Keep coming to the window, Mr. Grubb." |

*Built, errata 181 (Tyler, 2026-11-08: "Yes"): WIN_B2 option 3 opens it, so the scene plays the moment she says the book exists, and her retrieval is that row's direction (doc 95, class B until her pose and the lifted board are drawn). One row and the exit pool; doc 04 rules 1 and 2 are waived for it (errata 66 E). The second answer is new: she counts him, and says one word too many (doc 99).*

## ACT II — `WIN_B4`: the assay returns (C6) *(errata 75)*

Its opening is said straight after WIN_B2 option 1 *(errata 232, Tyler, 2026-11-09: no step exists only to make the player leave and come back)*: she runs it there and then. WIN_B2 stays her node until Thad leaves the office, so its other questions can still be asked; after that, TALK TO opens WIN_B4 on its options. The opening completes C6 and issues Document B. A save from before the change, with the assay asked and not returned, opens it on the next TALK TO as before.

> **WINNIE:** "Your assay."
> **THAD:** "And?"
> **WINNIE:** "Mud, rock, and a mineral I've recorded as disappointment. No gold. Not a color."
> **THAD:** "Then there's no Document B."
> **WINNIE:** *(stamping)* "The form requires an assay. It doesn't require a good one."

| # | Option | Tag | Response | State |
|---|---|---|---|---|
| 1 | "Teach me to answer a boast." | `[ASSAY · remove]` | "Sit." → **the Sparring** (doc 03), *played (errata 243)*: each of her five is a boast the player picks and she answers, flatly; the one doc 03's scene performs comes last, with that scene, and he can say them without apologizing | pairs 5–9 |
| 2 | "So my claim is worthless. For now, I mean." | `[TOPIC · retain]` | "Comprehensively. It's certified. It's the most certain thing you own." *(second)* "Certified worthless. Asking twice won't lower it. Nothing could." | — |
| 3 | "Thank you." | `[TOPIC · retain]` | "Don't thank me for a form. Thank me for something I chose." *(second)* "Still a form." | — |
| 4 | "Was it the raccoon?" | `[COMIC · retain]` | "The raccoon is not an assayable substance. I have told you this." *(second)* "I have told you this twice now. I'm keeping count." | — |
| 5 | "I need a death certified. Mine." | `[TOPIC · retain]` | "Then you'll want the funeral booked first, Mr. Grubb. I certify what has been arranged. I don't certify intentions." *(second)* "The undertaker, then me. That is the order people die in." | req `T_NEED_TO_DIE`, unless `T_FUNERAL_BOOKED` *(errata 352: she said nothing of it, and he was refused without a word)* |
| 6 | "Now can I ask about Mott gold?" | `[PROGRESS · remove]` | "No Mott gold has ever crossed this window. Not one flake. Not in nine years. Not one." | sets `T_NO_MOTT_GOLD`; unless `T_NO_MOTT_GOLD` *(errata 382: WIN_B2's rows 2 and 3, for a man who took his paper and left before asking)* |
| 7 | "Has nobody ever noticed?" | `[PROGRESS · remove]` | "I noticed. I wrote it down. I've been writing it down since eighteen and forty-nine, in a book that is not this book." | req `T_NO_MOTT_GOLD`; unless `T_SECOND_LEDGER`; sets `T_SECOND_LEDGER`; opens `WIN_B3` *(errata 382)* |

## ACT III — `WIN_C1`: the death certificate (E4)

The relationship scene. Six exchanges, and the correct path is not persuasion.

> **THAD:** "I need you to certify that I'm dead."
> **WINNIE:** "No."

| # | Option | Tag | Response | State |
|---|---|---|---|---|
| 1 | "It's the only way into the archive." | `[PROGRESS · retain]` | "I'm aware of the statute. The answer is no." *(second)* "Still aware. Still no." | unless `T_DEATH_CERTIFIED` *(errata 414)* |
| 2 | "It's just a form." | `[PROGRESS · retain]` | *(Wrong. Hard wrong.)* "It is never just a form. That is what this town is made of." *(second)* "Twice, now. It was wrong the first time." | unless `T_DEATH_CERTIFIED` *(errata 414)* |
| 3 | "Nineteen names, Miss Ledger." | `[PROGRESS · retain]` | *(Long silence.)* *(second)* "I know how many there are, Mr. Grubb. I wrote them down." | req `T_SECOND_LEDGER`, unless `T_DEATH_CERTIFIED` *(errata 382: he knows of them only if she told him; 414)* |
| 4 | "You're right. Forget it." | `[PROGRESS · remove] ✓` | "…Sit down, Mr. Grubb." | — |

**The correct answer is option 4.** Winnie cannot be argued into it. She can only be *stopped being argued at.* The one thing Thad has never done to anyone is drop it, and doing it here is the character beat. Options 1–3 are not failures — they can be exhausted freely — but only 4 advances.

Then:

> **WINNIE:** "If I sign this and you are wrong, I have ended my own office and killed you for nothing."
> **THAD:** "Yes."
> **WINNIE:** "You're not going to reassure me."
> **THAD:** "I don't think I can. I've checked."
> **WINNIE:** *(signing)* "That's the first honest transaction at this window in nine years."

## ACT III — `WIN_C2`: after the signing *(errata 354)*

Once she has signed. The Act III review found her refusing again, to a man with the certificate in his pocket. Said once; after it, the three questions.

> **WINNIE:** "You're dead, Mr. Grubb. I have it in my own hand. Don't make a liar of me in front of the window."

| # | Option | Tag | Response |
|---|---|---|---|
| 1 | "How does it feel, certifying a man you're looking at?" | `[TOPIC · remove]` | "Honest, for once. You are dead in every way this office can see." |
| 2 | "Will it hold?" | `[TOPIC · retain]` | "It's signed. Paper holds until somebody brings better paper." *(second)* "It'll hold. Stop asking. The dead don't fidget." |
| 3 | "Do I look natural?" | `[COMIC · retain]` | "You look like a man who owes the undertaker." *(second)* "Still owing. Very lifelike." |

## ACT IV — grown to nodes *(W1)*

**`WIN_F1` — after `T_STRIKE_FOUND` (F3):**

> **THAD:** "I need an assay certified."
> **WINNIE:** *(she looks at the sample for a long time)* "Where."
> **THAD:** "Claim Two."
> **WINNIE:** "…Get in the book." *(beat)* "You're the book."

| # | Option | Tag | Response |
|---|---|---|---|
| 1 | "Run it." | `[PROGRESS · remove]` | *(She runs it herself, at the window, in front of him. It is very good gold.)* *(The first assay the player ever watches happen.)* "Twenty-two hundred dollars to the ton." *(beat)* "Nine years I've waited to write down a number I believed." *(She writes it down.)* "File it. I'll be at the Registrar's when you do." — *"It's my find. I could sell the Colonel my silence and be the richest fool in the territory by supper."* — "You could." — *"And he'd bury it again before the ink was dry, and the town would go on living on a story. I'd rather Mott turned out to be right."* *(beat)* "Then put it in his name, Mr. Grubb. I'll sign whatever's true." *(sets `T_ASSAY_RUN`; errata 75. Errata 356: the gift is decided here, on the path, where the player hears it.)* |
| 2 | "You knew the nineteen names meant something." | `[TOPIC · retain]` | "I knew they meant something. Knowing what is your department. Mine is the book." *(second)* "Your department, Mr. Grubb. Go and be in it." |
| 3 | "Aren't you going to congratulate me?" | `[COMIC · counted-repeat]` | "No." *(second)* "Congratulations are for people the next clerk has to believe. I have written it down instead." |

**`WIN_F2` — the certification (F5)** is the scripted exchange above ("You're putting it in his name."), staged in doc 48's S6. No options; it plays as written.

Her final line, on being handed the filing:

> **WINNIE:** "You're putting it in his name."
> **THAD:** "Yes."
> **WINNIE:** "You understand you get nothing."
> **THAD:** "I get to stop lying. I've only just learned how and I'm already tired of it."
> **WINNIE:** *(stamping)* "…Certified."

---

# COLONEL ABSALOM FANSHAWE
### President, Consolation Improvement Company

**Gates:** A4, A10, E0b, F4.
**Voice rule:** warm, generous, expansive, unfailingly courteous. **He never refuses Thad anything.** He never raises his voice. He is genuinely good company. Every conversation, Thad leaves with less than he arrived with, and it takes the player three or four to notice.
**Comic dead-ends:** he is delighted by them. Delight costs him nothing.

## THE FANSHAWE RULE — implementation

Every Fanshawe node must satisfy: *the player receives something they asked for, and gives up something they did not know they were carrying.* Track it. If a node doesn't do both, rewrite it.

| Node | Thad receives | Thad gives up |
|---|---|---|
| `FAN_A1` (A4) | The Company map, free | His deed number, read aloud |
| `FAN_A2` (A10) | Dinner, wine, warmth | That he intends to work the claim |
| `FAN_B1` | Introduction to the Registrar | That he's pursuing contiguity |
| `FAN_B2` | A copy of Claim One's index card | Confirmation he's seen the sealed filing |
| `FAN_C1` (E0b) | A very large offer | Nothing — Thad finally gives nothing, and this is when it turns |

## ACT I — `FAN_A0`: before the swindle *(errata 75)*

FAN_A1's opening assumes Thad has been sold something. Until `T_SWINDLED`, TALK TO opens this instead. Thad receives a welcome; he gives up that he has come to town with money.

> **FANSHAWE:** "Mr. Grubb! Off the coach tonight, and in my office before you've unpacked. You'll want a claim. Everyone wants a claim."
> **THAD:** "I have come about a letter."
> **FANSHAWE:** "A letter! Then you'll want a claim to write home about."

| # | Option | Tag | Response |
|---|---|---|---|
| 1 | "I'm looking for Ezra Pike." | `[TOPIC · retain]` | "Dear Ezra. He has moved somewhere very quiet. The undertaker keeps his address." *(second)* "Very quiet, very settled. The undertaker will tell you all about the neighbourhood." → unless `T_PIKE_DEAD` |
| 5 | "You knew Pike was dead." | `[TOPIC · retain]` | "Knew it, Mr. Grubb? I sent flowers. I send flowers to everyone. It's cheaper than knowing them." *(second)* "Flowers. Every time. You'll get some yourself one day." → req `T_PIKE_DEAD` |
| 2 | "I don't want a claim." | `[TOPIC · retain]` | "Nobody does on the first day. On the second they've bought one, and on the third they come to me. I'll keep the chair warm." *(second)* "Of course not. The chair is warm, whenever you're ready." |
| 3 | "I have four dollars, and excellent prospects." | `[TOPIC · retain]` | "Then you are the best-capitalized man to arrive this week, and I congratulate you, and I would keep a hand on them in the Nugget." *(second)* "Still four? Splendid. Both hands, Mr. Grubb. Both hands." |
| 4 | "Is it always this warm in here?" | `[COMIC · retain]` | "Always. I keep a fire in every season. Warm men are generous men, Mr. Grubb, and so are warm offices." *(second)* "Always. A cold man counts his money, Mr. Grubb. I prefer them warm." |

*Errata 172, doc 99's rewrite: second answers for FAN_A0's questions; the Pike question only while Thad doesn't know, and "You knew Pike was dead." after. In FAN_A1, option 5 is the greedy question doc 99 rule 3 asks for. Fanshawe never refuses it; he sells it back to him. Neither changes the Fanshawe Rule ledger: nothing is received or given up in either.*

## ACT I — Root: `FAN_A1`

> **FANSHAWE:** "Mr. Grubb! Sit down, sit down. You've the look of a man who's been sold something."
> **THAD:** "I have been."
> **FANSHAWE:** "Everyone here has. It's how we get our start. Which claim?"

| # | Option | Tag | Response | State |
|---|---|---|---|---|
| 1 | "Number two. I've named her Prosperity." | `[PROGRESS · remove]` | "Prosperity! You've named it. Nobody names them. I like you enormously." *(beat)* "Take a map of the district, with my compliments." | **He now knows.** Gives map *(errata 228: the map arrives on screen, as it does in option 2)* |
| 2 | "I'd rather not say." | `[PROGRESS · remove]` | "Very wise. Very wise indeed." *(beat)* "Take a map of the district all the same." | Same outcome — **there is no way to withhold it, and the player will not notice until Act III** |
| 3 | "Were you really a colonel?" | `[TOPIC · remove]` | "Chapultepec, '47. Terrible business. Wonderful weather." | `WAR_CONTRADICTIONS` +1 |
| 4 | "You have a great many chairs." | `[COMIC · retain]` | "I do! I have found that a man will tell you anything if you sit him down. It's the standing ones you want to watch." *(second)* "Do sit, Mr. Grubb. You're standing again." | — |
| 5 | "Is there gold under Prosperity?" | `[TOPIC · retain]` | "There is gold under everything in Consolation, Mr. Grubb. It is simply a question of depth, patience and paperwork." *(beat)* "I sell all three." *(second)* "Depth, patience and paperwork. My door is open for all three." | — |

## THE WAR — five contradictions

Distributed across all Fanshawe nodes, all optional, all `[TOPIC]`. Only a player who keeps asking will collect them.

*Errata 184: where each is asked. Only 1 and 2 had a question until then, so the payoff could never be reached. 1 is `FAN_A1` option 3 and 2 is `FAN_B2` option 3, as written; 3 is `FAN_B1` option 4; 4 is `FAN_C1` option 6; 5 is said in `FAN_B1` option 5 and counted when Sheng is asked about it (`SHE_A1` option 4), which waits until Thad has heard it. Fanshawe's own age, which makes 3 a contradiction, is in 3's answer.*

1. "Chapultepec, '47."
2. "Buena Vista, of course — spring of '48." *(Thad: "I'd have said February of '47." Errata 313: the correction is his, said aloud, not printed.)*
3. "I took the rank at twenty-three." *(His stated age puts him at nineteen.)*
4. "Under Commodore Pelham, God rest him." *(Frame's archive: Pelham was Navy. There were no commodores at Chapultepec.)*
5. "The Eleventh Ohio Mounted." *(Sheng, dryly, on being asked: "There is no Eleventh Ohio Mounted. There is a Ninth. My brother was in it.")*

**Payoff — available in Act III with all five:**

> **THAD:** "You were never a colonel."
> **FANSHAWE:** *(long pause)* "No. I wasn't."
> **THAD:** "…"
> **FANSHAWE:** "Was there something else, Mr. Grubb?"

He does not deny it, does not explain it, and does not become hostile. It is far worse than a denial, and it is entirely optional content that most players will miss. That is correct.


## ACT I — `FAN_A2`: the dinner (A10) *(Batch C, doc 54)*

*Written 2026-10-31 at Tyler's instruction. Doc 48 S1 lists this tree as "written, doc 04"; it was not — only its row in the Fanshawe Rule table was. Doc 02 A10: "Six options, five of which sell the claim in language Thad doesn't recognise as a sale. Find the one that doesn't." Doc 04's rule table: Thad receives dinner, wine and warmth, and gives up that he intends to work the claim — so the one option that does not sell is the one that tells Fanshawe exactly that. Doc 04's FAN_C1 note governs the other five: Fanshawe never lets a sale complete, because a sale would move the claim to someone who might dig. Each is accepted with delight and deferred, a different way each time.*

> **FANSHAWE:** "You'll take wine. And you'll forgive an old man his curiosity: Claim One for a neighbor! That is a heavy thing for one man to carry, Mr. Grubb. I'd gladly take a corner of the weight." *(doc 48 S1, beat 1; errata 340: the Act I review found the dinner never said what the Colonel was after, so he says it, as a kindness)*

| # | Option | Tag | Response | Rule ledger |
|---|---|---|---|---|
| 1 | "I'd be glad of a partner in it." | `[TOPIC · retain]` | "Partners! Then we are partners. We'll do the paper when we're sober. I never do paper in drink. It's the only rule I keep." *(second)* "Partners still! The paper can wait. Paper always can; it's the great virtue of paper." | sells half; deferred |
| 2 | "You're welcome to the working of it while I learn the trade." | `[TOPIC · retain]` | "A lease! How modern of you. I'll have Sump draw something up." *(second)* "Sump will draw it up. I've made a note to write him a note." | leases it; deferred |
| 3 | "Whatever's in it, I'd sooner it went to someone who'd use it." | `[TOPIC · retain]` · after 1 | "Then we agree entirely, and that is the best foundation for anything. More wine?" *(second)* "Agreed again, and twice as entirely. Your glass, Mr. Grubb." | gives it away; deferred |
| 4 | "Put it down as a kindness, and I'll owe you." | `[TOPIC · retain]` · after 2 | "You owe me nothing at all, Mr. Grubb." *(beat)* "Yet." *(second)* "Nothing, Mr. Grubb. I'm keeping very careful count of it." | mortgages it; deferred |
| 5 | "I'd sign anything that came with a wine like this." | `[TOPIC · retain]` · after 3 | "Then you shall sign nothing tonight. I would never take advantage of a man at his dinner." *(second)* "Nothing tonight. There is always tomorrow night. I dine every night." | signs it away; deferred |
| 6 | "It's a great deal to take in." | `[PROGRESS · remove]` · after 2 | "Take it in slowly, Mr. Grubb." *(He refills Thad's glass.)* *(errata 340: the line that refuses him is said once, at the dish, when the cover goes back: doc 120 I-1. Here it was said and nothing came of it.)* | — |
| 7 | "This is very good wine." | `[COMIC · retain]` | "Isn't it! I have no idea what it is. I buy whatever costs most and let it explain itself." *(second)* "Still delicious, and still a mystery. In my experience the two go together." | — |

**Staged** *(Tyler, 2026-11-05: "You decide" -- the seven at once were too many)*: the dinner opens on 1, 2 and 7; each pitch Fanshawe defers brings the next (3 after 1, 4 after 2, 5 after 3), and the honest answer, 6, arrives once two pitches have been deferred (after 2). Rule 7; no line changed.

**Doc 48 S1 and doc 02 disagree**, and this node is written so either reading builds: doc 02 makes A10 a puzzle (find the one option that does not sell); S1 beat 3 says "whichever option" ends the dinner. Under doc 02, options 1–5 retain and grey and only 6 advances; under S1, every option advances. Reported for Tyler in doc 36 Q143.

## ACT II — `FAN_B1`: the introduction *(W1 growth)*

Per the Fanshawe Rule: Thad receives the Registrar introduction; gives up that he is pursuing contiguity.

> **FANSHAWE:** "Mr. Grubb! A man of property. Sit, sit. What can the Company do for you?"

*Opening, when `ACT` is 3:* "Mr. Grubb! The contract is where you left it, and so is my affection. Sit."

| # | Option | Tag | Response | Rule ledger |
|---|---|---|---|---|
| 1 | "I'm told a neighbor may see Claim One's filing." | `[PROGRESS · remove]` | "Are you! A *neighbor*. How very neighborly." *(beat)* "Sump is a dear friend. I shall send a note ahead; Sump respects notes the way other men respect weather." *(Errata 354: the boundary was settled in Act I; what Thad wants in Act II is the filing. The note is warm, correct, and mentions the neighbor. By Thursday the Company has filed three priority submissions on the parcels beside Claim One.)* | receives: the note. gives up: contiguity |
| 2 | "What do you want for it?" | `[TOPIC · retain]` | "Want? Mr. Grubb, a favor that costs something is a *transaction*. I deal only in favours." *(second)* "Nothing at all. I've written it down, so that neither of us forgets." | — |
| 3 | "Your clock is slow, Colonel. I've an ear for these things." | `[COMIC · retain]` | "It is eleven minutes slow, and it has made me the most punctual man in the territory. Everyone else trusts it." *(second)* "Eleven minutes, every day, without fail. Reliability is the whole of punctuality, Mr. Grubb." | — |
| 4 | "How does a man come to be a colonel?" | `[TOPIC · remove]` | "Young, Mr. Grubb. I took the rank at twenty-three. I'm thirty this spring, and I intend to stay there." | `WAR_CONTRADICTIONS` +1 |
| 5 | "Which regiment, Colonel?" | `[TOPIC · remove]` | "The Eleventh Ohio Mounted. Splendid men. I remember every one of their horses." | sets `T_ELEVENTH_OHIO` |
| 6 | "You were never a colonel." | `[TOPIC · remove]` | *(long pause)* "No. I wasn't." *"…"* "Was there something else, Mr. Grubb?" | the war's payoff: from Act III, with all five contradictions |
| 7 | "Is it still eleven thousand?" | `[TOPIC · retain]` | "It is still eleven thousand dollars. I find a figure like that grows on a man, if he sits near it." | in Act III *(errata 385: row 1 asks to see a filing he has read by then, and is gone once he has)* |
| 8 | "Buena Vista must have been something." | `[TOPIC · remove]` | "Buena Vista! Spring of '48. I shall never forget it." — *"I'd have said February of '47."* — "Then I remember it twice, Mr. Grubb." → `WAR_CONTRADICTIONS` +1 | FAN_B2's row 3, here once row 1 is gone, and only if it has not been said *(errata 385)* |

## ACT II — `FAN_B2`: the index card *(W1 growth)*

Thad receives a copy of Claim One's index card; gives up confirmation he has seen the sealed filing.

> **FANSHAWE:** "And while Sump considers it, remember the Company keeps a copy of everything. Ask."

*Errata 354: the opening answered a question nobody had asked. "The famous card!" moves into the answer, and the card is read.*

| # | Option | Tag | Response | Rule ledger |
|---|---|---|---|---|
| 1 | "I'd like to see Claim One's index card." | `[PROGRESS · remove]` | "The famous card! Take a copy. Take two. History belongs to everybody." *(beat)* "You'll find it agrees with the sealed filing in every particular." — *"Claim One. O. Mott. See filing."* — *"It tells me to see the one thing I can't."* | receives: the card. gives up: what he's seen |
| 2 | "Why does the Company keep copies of claim records?" | `[TOPIC · retain]` | "Because the courthouse could burn down, Mr. Grubb. Buildings do." *(second)* "Fire, Mr. Grubb. Flood. Sudden interest. One prepares." | — |
| 3 | "Buena Vista must have been something." | `[TOPIC · remove]` | "Buena Vista! Spring of '48. I shall never forget it." — *"I'd have said February of '47."* — "Then I remember it twice, Mr. Grubb." → `WAR_CONTRADICTIONS` +1 | — |
| 4 | "The chairs are new." | `[COMIC · retain]` | "They are! One must reinvest." *(second)* "Newer still. I had them reupholstered while you were looking." | — |

## ACT III — `FAN_D1`: the payoff of the war *(all five contradictions)*

The scripted exchange above ("You were never a colonel."). One node, no other options live while it plays, and afterward it is `remove` — a thing that can only be said once, and is.

*Errata 184: played as `FAN_B1` option 6's exchange, as PRA_D5 is played as an option of PRA_B1. It is offered from Act III once all five contradictions are counted, plays without a choice until Fanshawe has asked "Was there something else, Mr. Grubb?", and is removed.*

## ACT II — `FAN_C1`: the offer (E0b)

> **FANSHAWE:** "Eleven thousand dollars."
> **THAD:** "For forty feet of mud."
> **FANSHAWE:** "For forty feet of mud."

| # | Option | Tag | Response |
|---|---|---|---|
| 1 | "May I read the contract?" | `[PROGRESS · remove] ✓` | "Of course! Read every word. I *want* you to read every word." *(Clause 9: the holder shall not excavate, sink shaft, tunnel, or otherwise disturb the subsurface.)* → sets `T_EXCAVATION_CLAUSE` |
| 2 | "Yes." | `[PROGRESS · retain]` | "Splendid! Your pen." — *"There's no ink in it."* — "Ink! The one thing this office never has. Forgive me — I'll send for some." *(Not an ending. **Fanshawe will never actually let Thad sell — because a sale would transfer a claim someone might dig.** The player cannot fail here and will not understand why until Act III.)* *(second)* "Splendid! And the ink is on its way, I'm told. By whom, I couldn't say." |
| 3 | "No." | `[PROGRESS · counted-repeat]` | "Twelve thousand." *(second)* "Thirteen. I'm enjoying this." *(third)* "Fourteen, and you drive a very hard bargain for a man who isn't bargaining." |
| 4 | "Why does a worthless claim cost eleven thousand dollars?" | `[TOPIC · retain]` | "Because you'd like it to be worth more, and I'd like you to be happy." *(second)* "Because happiness is expensive, Mr. Grubb, and I never haggle over yours." |
| 5 | "I've named a raccoon after you." | `[COMIC · retain]` | "Have you! What a splendid animal it must be." — *"He isn't, particularly."* *(second)* "Still! You're very loyal, Mr. Grubb. I shall have to name something after you." |
| 6 | "Who did you serve under in the war?" | `[TOPIC · remove]` | "Under Commodore Pelham, God rest him. The best horseman the Navy ever had." → `WAR_CONTRADICTIONS` +1 |

**The turn:** on reading Clause 9, Thad reads it out, and then his aside *(errata 352: the clause was never shown)* — *"Clause nine. The holder shall not excavate, sink shaft, tunnel, or otherwise disturb the subsurface."* *"He doesn't want the claim. He wants it quiet."*

---

## ACT III — `FAN_E1`: the condolence *(errata 354)*

The first time Thad calls on the Colonel after the Clarion has printed him dead. The Act III review: the claimholder died and the Colonel never said a word. Said once; after it, his office is as it was.

> **FANSHAWE:** "Mr. Grubb! I read your obituary at breakfast. They spelled you in an entirely new way, which I took as a mark of respect."
> **THAD:** "I've had better notices."
> **FANSHAWE:** "But none so final. Sit. The dead are always welcome here; they so rarely object to anything."

| # | Option | Tag | Response | Rule ledger |
|---|---|---|---|---|
| 1 | "You don't seem surprised to see me." | `[TOPIC · remove]` | "In this town, Mr. Grubb, being dead has never stopped anyone doing business. I hold it against nobody." | — |
| 2 | "What becomes of Prosperity now?" | `[TOPIC · remove]` | "It passes to whomever you left it to, and the Company will make them an offer before the ground has settled. I had the letter drafted before the Clarion went to press." | — |
| 3 | "I'd hoped for a eulogy from you." | `[COMIC · remove]` | "I make it a rule never to speak well of a man before his estate is settled." | — |

# HOB
### Night watchman

**Gates:** E6, E8, E9, E10. Pair 21.
**Voice rule:** Acts I–II, **forty words total, across the entire game.** Every one is short, flat, and retroactively devastating. He never answers a question he is asked; he answers a different one, correctly.
**Comic dead-ends:** he does not respond. The `[COMIC]` option in a Hob node is the funniest thing in the tree precisely because nothing happens.

## ACT I–II — Root: `HOB_A1`

Six options. **Five produce no response at all** — Hob keeps walking, and Thad's aside supplies the joke.

| # | Option | Tag | Response |
|---|---|---|---|
| 1 | "Good evening." | `[TOPIC · retain]` | *(beat)* — Thad: "He kept walking. I'll take that as 'good evening.'" |
| 2 | "Do you know anything about Claim One?" | `[TOPIC · retain]` · req `T_BORDERS_MOTT` | *(beat)* |
| 3 | "Did you know Obadiah Mott?" | `[TOPIC · retain]` · req `T_MOTT_TOLD` | *(beat)* "No." *(long pause)* |
| 4 | "How long have you been in Consolation?" | `[TOPIC · retain]` | "Longer than it has." |
| 5 | "Do you ever sleep?" | `[COMIC · retain]` | *(beat)* |
| 6 | "I know where Mott's strike is." | `[ASSAY · retain]` · req `T_MOTT_TOLD` | "So does everybody. That's the town. Try again." → **pair 21** |

*Errata 310: options 3 and 6 are offered once the map seller has told Thad who Mott was, and option 2 once Sump has told him whose claim his borders. On the first night, before either, he could not have asked them.*

**Option 3 is the whole game.** A player who tries it in Act I gets a long pause from an NPC and nothing else, and will not think about it again for fifteen hours.

**Running:** every fourth night, unprompted, Hob says one of:
> "Wouldn't stand there." *(RULED, errata 60/R4: it is about the mud — a practical warning wearing gnomic clothes, paid off when the mud takes Thad's boot. It obligates nothing later.)* · "It'll rain." *(it does not)* · "That's not yours." *(about nothing identifiable)* · "You're the piano man." · "It's a bad claim." *(pause)* "They're all bad claims."

## ACT III — `HOB_E6`: the executor (E6) *(errata 75)*

The first real conversation with Hob. *(Errata 355: Sump issues the form blank when he records the death; Hob signs it.)* Open once `T_EXECUTOR_RULE` is set and until E6 is complete; he is on his rounds at night (Main Street, the back alley). Doc 02: every other candidate has an interest; nobody has ever thought about Hob.

> **THAD:** "I need an executor. Somebody with no interest in any claim in this town."
> **HOB:** "That's me."
> **THAD:** "…You haven't heard what it is."
> **HOB:** "Don't need to. Nobody's ever asked me for anything. I'd like to see how it goes."

| # | Option | Tag | Response | State |
|---|---|---|---|---|
| 1 | "You'd be executor of my estate. It's forty feet of mud." | `[PROGRESS · remove]` req `T_DECEASED` | "I know the mud." *(beat)* "Signed. Form 31-E." | signs THE EXECUTOR'S FORM |
| 2 | "Will you come to the archive with me?" | `[TOPIC · retain]` | "No." | — |
| 3 | "Have you ever been an executor before?" | `[TOPIC · retain]` | "No. I've buried a few things." | — |
| 4 | "Why would you do this for me?" | `[TOPIC · retain]` | "You asked." | — |
| 5 | "Do you ever sleep?" | `[COMIC · retain]` | *(nothing)* | — |

## ACT III — `HOB_C1`: after the coffin (E8)

He digs Thad out and speaks in complete sentences for the first time, and the effect should be genuinely disorienting.

> **HOB:** "You were down four minutes. I counted. I always count."
> **THAD:** "…You've done this before."
> **HOB:** "I've watched them do it. It's not the same."

| # | Option | Tag | Response |
|---|---|---|---|
| 1 | "How did you know I was in there?" | `[PROGRESS · remove]` | "I know where every hole in this town is. It's the job." |
| 2 | "You said you didn't know Mott." | `[PROGRESS · remove]` | "I said no. I didn't say I didn't know him." → `T_HOB_KNOWS` |
| 3 | "Who *are* you?" | `[PROGRESS · retain]` | "The night watchman." *(True. Also the most complete lie in the game.)* |
| 4 | "You have very neat handwriting." | `[COMIC · retain]` | "…Yes." → **secretly sets `T_HOB_HANDWRITING`.** The `[COMIC]` option is the one that solves the mystery. It is the only time this happens in the game and it happens here. |

## ACT III — `HOB_C2`: the confession (E10)

> **THAD:** "Claim One is in your hand."
> **HOB:** "Yes."
> **THAD:** "Where's the gold, Mr. Mott?"
> **HOB:** "There isn't any."
> **THAD:** "Where is it."
> **HOB:** "There *isn't any*, son. There never was. I made it up in a room in Boston to get three hundred dollars out of a man in a good coat, and I picked the spot off a map with my thumb."

| # | Option | Tag | Response |
|---|---|---|---|
| 1 | "Two thousand people live here." | `[PROGRESS · retain]` | "Two thousand and eleven. I count them too." |
| 2 | "Why didn't you leave?" | `[PROGRESS · retain]` | "Leaving proves it. Staying just looks like a man sweeping up." |
| 3 | "Twelve years." | `[PROGRESS · retain]` | "It's a long time to watch something you made." |
| 4 | "Did you ever think about telling them?" | `[PROGRESS · retain]` | "Every night. Then it gets light and there's a town there." |
| 5 | "You could have picked a better thumb." | `[COMIC · retain]` | "Ha." |
| 6 | "Grievance walked out after you, twelve years ago." | `[TOPIC · retain]` | "She wanted to see where I was going. I wasn't going anywhere. She's still waiting for me to start." *(req `T_GRIEVANCE_MOTT`; errata 75)* |
| 7 | "This photograph isn't you." | `[TOPIC · retain]` | "It's a collar. Frame bought the plate off a drummer in '51. Mine was never taken." *(req THE PHOTOGRAPH; errata 75)* |

---

# IGNATIUS FRAME
### Editor and sole employee, the *Consolation Clarion*

**Gates:** B1, E5.
**Voice rule:** enthusiastic, amoral, and permanently mid-sentence. He is not malicious; he simply cannot distinguish between a fact and a good line. He invented half the Mott legend and no longer knows which half.
**Comic dead-ends:** he asks Thad for a quote. Always. About anything.

## Root: `FRA_A1`

> **FRAME:** "You're new! Say something quotable."
> **THAD:** "I'd rather not."
> **FRAME:** *(writing)* "'I'd… rather… not,' says mystery man."

> **FRAME** *(every visit after the first; errata 225, Tyler, 2026-11-09: "proceed")*: "Mystery man! Say something quotable. I'll fix it later."

| # | Option | Tag | Response | State |
|---|---|---|---|---|
| 1 | "Where did Deke Vessel go?" | `[PROGRESS · remove]` | "I print the stage schedules! I know where everyone goes. Give me a story and I'll give you a coach." | opens B1 trade; req `T_SWINDLED` |
| 2 | "What do you know about Mott?" | `[TOPIC · retain]` | "Everything! I wrote most of it." *(beat)* "Some of it was told to me." *(beat)* "I'd have to check which." *(second)* "More than a minute ago! It keeps coming back to me. Some of it for the first time." | sets `T_MOTT_FACE_UNKNOWN` groundwork · req `T_MOTT_TOLD` *(errata 310: asked once he has heard of Mott)* |
| 3 | "Do you have a photograph of him?" | `[TOPIC · retain]` · after 2 | "I have *the* photograph of him." *(It is a stock portrait. Sheng has the same one in his window, advertising collars.)* *(second)* "THE photograph. I'd lend it to you, but then you'd have it." | |
| 8 | "Do you know Ezra Pike?" | `[TOPIC · retain]` | "PIKE!" "Old news, Mr. Grubbs. Very old. The undertaker has the current edition." *(second)* "The undertaker, Mr. Grubbe. He's got Pike on file." | unless `T_PIKE_DEAD` |
| 9 | "You knew Pike was dead." | `[TOPIC · retain]` | "I PRINTED it! Page six, under the livestock prices." *(beat)* "Nobody reads page six." *(second)* "Page six. Between a cow and a correction." | req `T_PIKE_DEAD` |
| 4 | "You've spelled my name wrong." | `[COMIC · counted-repeat]` | "Have I! Which way?" | `MISSPELLINGS_SEEN` +1 |
| 5 | "Does Fanshawe ever leave his office?" | `[PROGRESS · remove]` | "For funerals! Every one. Front pew, black gloves, a wreath the size of a cartwheel. I print the notices, and he's the only man in town who reads them." | req `T_OFFICE_TOPIC`; sets `T_FANSHAWE_FUNERALS` — C3 *(errata 75)* |
| 6 | "I need a funeral notice printed." | `[PROGRESS · retain]` | "A FUNERAL!" — *"For Mr. Ez—"* — "PIKE! Set already." "'MEMORIAL FOR E. PIKE, LATE. ALL WELCOME. REFRESHMENTS.' I've added refreshments. It doubles the turnout." *(second)* "It's SET! Every word in capitals, and REFRESHMENTS in bigger ones. People read the big ones." | req `T_MEMORIAL_BOOKED`; begins the funeral day — C3 *(errata 75)* |
| 7 | "Have you ever been in the Liar's Assay?" | `[ASSAY · remove]` | "Once! Fellow told me he'd found a nugget shaped exactly like the President, and I said—" *(beat)* "'So did four men this month. It is a popular shape.' I printed it. Front page. He moved to Sacramento." | pair 16 *(errata 75)* |

*Errata 172, doc 99's rewrite: second answers for his questions (`*(second)*`), and the town's Pike thread (doc 98), options 8 and 9. He misspells the name twice in two lines, and differently. Option 1 is now offered only after the swindle (`req T_SWINDLED`): before it, Vessel is still sitting in the Nugget, and the question is one Thad cannot have on his first night (doc 59 §11).*

**Option 4 responses rotate and never resolve:**
> "That's how it's spelled in Providence, is it? Extraordinary place."
> "I'll fix it in the next edition." *(He introduces a new error.)*
> "The type's worn. It's not my fault the letter B has opinions."


## `FRA_B1` — the trade *(W1 growth)*

Vessel's destination for a story. Frame does not want money; money is not printable.

> **FRAME:** "A story for a schedule. That's the rate. It's always been the rate."
> **THAD:** "I'd pay you instead, but Mr. Vessel has my four dollars."
> **FRAME:** "Money doesn't PRINT, Mr. Grubbe. Tell me something humiliating about yourself."

| # | Option | Tag | Response | State |
|---|---|---|---|---|
| 1 | "A piano tuner bought the worst claim in the district on purpose." | `[PROGRESS · remove]` | "ON PURPOSE! Is it true?" *(beat)* "Don't tell me. It's better not knowing." *(He prints it. The headline misspells Grubb. The story is oddly kind.)* | then: "Vessel was on the first coach to Fiddler's Gulch after you paid him. A long ride out, if the road holds, and the road never holds." → `T_VESSEL_LOCATION`; B1 *(errata 75)* |
| 2 | "There's a raccoon in my hole with a name." | `[PROGRESS · remove]` | "A NAMED raccoon. Sir, you are a *wellspring*." *(Also accepted. Also printed. Page one.)* | same grant and the same destination line — either story pays; req `T_RACCOON_NAMED` *(errata 382)* |
| 3 | "What did you print about Vessel leaving?" | `[TOPIC · retain]` | "'BELOVED CITIZEN ANSWERS CALL OF COMMERCE.' He owed me for six advertisements. The headline was cheaper than forgiving the debt." *(second)* "'BELOVED CITIZEN.' Six advertisements unpaid, and still the kindest thing I've printed all year." | — |
| 4 | "Print a correction: my name." | `[COMIC · counted-repeat]` | "A correction! We run those in the spring." *(second)* "It is not spring." *(third)* "Persistent AND punctual-minded. I may do a profile. How do you spell it?" *(He knows. He has never once used it.)* | — |
| 5 | "I've never done anything humiliating in my life." | `[COMIC · retain]` | "'NEWCOMER CLAIMS SPOTLESS RECORD.' Nobody'll believe it. It'll sell out by noon." *(second)* "'…AND STILL CLAIMS IT.' A continuing story! You're spoiling me." | — |

## `FRA_E1` — the obituary (E5) *(W1 growth)*

The one piece Frame gets right. He does not know why he is careful with it. He is careful with it.

> **FRAME:** "An obituary. For the piano man." *(He does not reach for the pun. It is the only pun he has ever declined.)*
> **THAD:** *(as a stranger, hat low)* "Did you know him?"
> **FRAME:** "Everyone knew him. He was—" *(a long pause, the first in his life)* "—he was the only man in town who fixed anything."

| # | Option | Tag | Response |
|---|---|---|---|
| 1 | "What will you write?" | `[PROGRESS · remove]` | "The truth. It's an obituary. There are *rules*." *(There have never been rules. There are now.)* → the printed obituary reads THADEUS GRUBBE — errata 9: the last wrong one, and the best; the grave marker is the one he gets right. Gives THE OBITUARY. E5 |
| 2 | "He owed you a quote." | `[TOPIC · retain]` | "He never gave me one worth having." *(beat)* "I invented better. He never complained. That was the quote, probably." *(second)* *(He does not write this one down.)* "He'd have said something about a piano. He always did." |
| 3 | "Spell it right." | `[COMIC · remove]` | *(He looks up. He looks at the stranger for a long moment.)* "…I always meant to." *(He writes the name on a separate slip, correctly, and puts it in his pocket. The obituary goes out wrong. The slip goes to the stonecutter. Errata 9: the gag pays off on the grave marker.)* |

## The misspelling gag — the full run

| Edition | Rendering |
|---|---|
*Errata 9 governs the run (nine renderings, the grave marker last and correct). The obituary is THADEUS GRUBBE.*

| Edition | Rendering |
|---|---|
| Act I, the swindle | **GRUBBS** |
| Act I, the raccoon | **GRUB** |
| Act I, the survey | **GRABB** |
| Act II, the first duel | **"a Mr. Grubbe of the East"** |
| Act II, Vessel rematch | **T. GRUB** |
| Act II, the padded log | **GRUBBE** |
| Act III, the funeral notice | **"the Piano Man"** |
| Act III, the obituary | **THADEUS GRUBBE** |
| Act III, **the grave marker** | **THADDEUS GRUBB** |

The last one is spelled correctly, on a headstone, for a man who is not in the grave. The gag pays off by stopping.

---

# NICKEL PRATT
### Claim jumper

**Gates:** D2, D5, D6. Six Assay pairs.
**Voice rule:** slow, dogged, no imagination whatsoever, and — it turns out — fundamentally decent. He is not stupid. He is *unhurried*, which everyone mistakes for stupid, including him.
**Comic dead-ends:** he repeats his offer at a new number.

## The offer — escalating

Every single conversation, regardless of topic, ends with Pratt making an offer. It never stops.

> "Nine dollars." · "Nine dollars and a hen." · "Eleven dollars, and I'll take the raccoon." · "Fourteen dollars, and you keep the raccoon." · "Twenty dollars." *(pause)* "That's my number. I've thought about it." · "Twenty dollars and the hen. The hen is back in."

## Root: `PRA_B1`

| # | Option | Tag | Response |
|---|---|---|---|
| 1 | "Why do you want my claim?" | `[PROGRESS · remove]` | "Told to." → `T_PRATT_PAID` |
| 2 | "Told by whom?" | `[PROGRESS · remove]` · after 1 | "Fella." |
| 3 | "Which fella?" | `[PROGRESS · remove]` · after 2 | "Didn't say. Paid, though. Regular." |
| 4 | "How much are they paying you?" | `[PROGRESS · remove]` · after 3 | "Two dollars a week." *(This is the puzzle. He is being paid two dollars a week to acquire something being offered eleven thousand.)* |
| 5 | "How's the bite?" | `[COMIC · retain]` | "Healing wrong." *(Every time, for the rest of the game, in every act, including the ending.)* |
| 6 | "Would you swear I've lived on my claim ninety days?" | `[PROGRESS · remove]` | "Nope." *(beat)* "Told not to." *(beat)* "Nine dollars." *(req `T_NINETY_DAYS`; D2; errata 75)* |
| 7 | "Do you know what the Company thinks my claim is worth?" | `[PROGRESS · remove]` | → **PRA_D5**, the turn *(req `T_PRATT_TRAIL`; D5; errata 75)* |


## `PRA_A1` — next door, Act I *(Batch C, doc 54; errata 68 A)*

Pratt on his own claim, beside Prosperity, raking. The node exists for A5's "send Pratt". It is the first meeting; PRA_D2 below is the first jump.

> **PRATT:** "Nine dollars." *(Nobody has asked him anything.)*

| # | Option | Tag | Response |
|---|---|---|---|
| 1 | "There's a raccoon in my hole. Would you get him out?" | `[PROGRESS · remove]` | "Raccoon." *(beat)* "Put my hand in there once." *(beat)* "He's in there." → `T_PRATT_BITTEN` *(errata 75: offered only while the raccoon is in the hole; errata 318: and once Thad has seen him there)* |
| 2 | "Nine dollars for what?" | `[TOPIC · retain]` | "Your claim." *(second)* "Your claim. Nine dollars and a hen." |
| 7 | "It isn't for sale. It's mine. I have the deed." | `[TOPIC · remove]` · after 2 | "Filed?" — *"Filed?"* — "Ain't yours till Sump writes it down. Till then it's anybody's who gets there first." "Nine dollars." *(unless `T_BORDERS_MOTT`; errata 339: the Act I review found nobody tells Thad a claim must be filed, or why he does not simply dig)* |
| 5 | "Do you know Ezra Pike?" | `[TOPIC · retain]` | "Yep." *(He rakes for a while.)* "Undertaker's got him." *(second)* "Undertaker's got him. Has had for a while." *(unless `T_PIKE_DEAD`)* |
| 6 | "You knew Pike was dead." | `[TOPIC · retain]` | "Yep." *(He rakes.)* "Said so." *(second)* "Said the undertaker had him. That's what that means." *(req `T_PIKE_DEAD`)* |
| 3 | "Lovely weather." | `[COMIC · retain]` | *(He looks up at the sky, checking.)* "Yep." *(second)* "Still is." |
| 4 | "How's the bite?" | `[COMIC · retain]` | "Healing wrong." *(req `T_PRATT_BITTEN`; errata 75 — the node keeps three options once option 1 is spent)* |

*Errata 172, doc 99's rewrite: a second answer to option 2, which is his offer gone up (doc 04: "he repeats his offer at a new number"), and the town's Pike thread (doc 98). Pratt is the only person in town who says it straight, and he doesn't know he has.*

## `PRA_D2` — the first encounter *(W1 growth)*

Pratt discovered on Prosperity with a stake and a mallet, mid-jump, unhurried about it.

> **THAD:** "You're standing on my claim."
> **PRATT:** "Yep." *(He continues standing on it.)*

| # | Option | Tag | Response |
|---|---|---|---|
| 1 | "Somebody's knocked my stake crooked." | `[PROGRESS · remove]` | "Was in the way." — *"Of what?"* — "The new stake." → D2 opens |
| 2 | "I'll fetch the law." | `[TOPIC · retain]` | "Sump closes at four." *(second)* "Still closes at four. Every day. Never seen it fail." |
| 3 | "We got off on the wrong foot." | `[COMIC · retain]` | *(He looks at his feet, checking.)* "Nope." *(second)* *(He checks again.)* "Still nope." |

## `PRA_D6` — after the signing *(W1 growth)*

The quitclaim signed, the arithmetic done, the offers continuing regardless.

| # | Option | Tag | Response |
|---|---|---|---|
| 1 | "Who was the second man who paid you?" | `[PROGRESS · remove]` | "Never saw him. Money came under the laundry door." *(beat)* "Sheng's door. Thursdays." → corroborates D3; the trail runs through the Thursday ledger |
| 2 | "What will you do now?" | `[TOPIC · retain]` | "Rake." — *"Rake what?"* — "Mine." *(beat)* "Then yours. Can't stand it." *(second)* "Rake. Somebody ought to." |
| 3 | "Twenty dollars and the hen." | `[COMIC · retain]` | *(long pause)* "…You're learning the market." *(second)* *(He considers it.)* "Hen's not for sale." |
| 4 | "Will you help me practice for the Assay?" | `[ASSAY · remove]` | → **the Sparring** (doc 03): "Try me." *Played (errata 243): the player picks each boast.* He answers every boast Thad has, without effort, and is astonished each time. *(pairs 10–15; errata 75)* |
| 5 | "Will you swear to the ninety days now?" | `[PROGRESS · remove]` | "Yep." *(He puts his hat on.)* "Sump closes at four." *(→ D6, in Room 7; errata 75)* |
| 6 | "I was buried, Mr. Pratt!" | `[COMIC · remove]` | "Yep. Went." — *"You came to my funeral?"* — "Ground was level." *(req `T_FUNERAL_DONE`; errata 385)* |

## `PRA_D5` — the turn

The solution is not persuasion. It is **arithmetic, done out loud, slowly, and the player must wait through it.**

> **THAD:** "The Company has my claim on its books at eleven thousand dollars."
> **PRATT:** "For the mud."
> **THAD:** "For the mud."
> **PRATT:** "…"
> **THAD:** "…"
> **PRATT:** "Two dollars a week is a hundred and four dollars a year."
> **THAD:** "It is."
> **PRATT:** *(long pause)* "That ain't the same number."

He signs. Then:

> **PRATT:** "Grubb."
> **THAD:** "Yes?"
> **PRATT:** "Eleven dollars for the claim."
> **THAD:** "…Still?"
> **PRATT:** "I like the claim."

---

# THE RACCOON

## `RAC_A1` — the naming *(Batch C, doc 54; errata 68 A)*

The bible: "Thad names it (full Christian name, chosen by the player from three equally poor options)." Opened by the first TALK TO the raccoon. The raccoon does not speak; every response is Thad's.

> **THAD:** "If we are going to be neighbors, you will need a name."

| # | Option | Tag | Response |
|---|---|---|---|
| 1 | "Absalom Crispin Thrupp." | `[PROGRESS · remove]` → node closes | *(The raccoon regards him.)* "Absalom. He looks like a man who owns a bank and has never been inside it." → `T_RACCOON_NAMED`, display name ABSALOM |
| 2 | "Ebenezer Augustine Vole." | `[PROGRESS · remove]` → node closes | "Ebenezer. He has accepted it the way he accepts weather: without comment, and with some resentment." → `T_RACCOON_NAMED`, display name EBENEZER |
| 3 | "Bartholomew Euphrates Dodd." | `[PROGRESS · remove]` → node closes | "Bartholomew. It is too much name for him, and he will grow into none of it." → `T_RACCOON_NAMED`, display name BARTHOLOMEW |
| 4 | "On reflection, he can name himself." | `[COMIC · retain]` | "He declines. It is the first thing we have agreed on." |

*FAN_C1 option 5, "I've named a raccoon after you", is a `[COMIC]` line Thad may say whichever name he chose. Only a player who picked Absalom will know it is true.*

# MADAME OZYMANDIA
### Diviner

**Gates:** A7. One Assay pair. Optional Act IV corroboration.
**Voice rule:** enormous theatrical authority deployed over total fraud, dropped instantly whenever money is discussed, then resumed mid-sentence.
**Comic dead-ends:** she charges for them.

## Root: `OZY_A1` *(id and opening added, errata 75)*

> **OZYMANDIA:** "The rod has been expecting you." *(It has not moved.)*

| # | Option | Tag | Response |
|---|---|---|---|
| 1 | "Madame! I need a boundary divined, and I'm told you're the finest in the territory." | `[PROGRESS · remove]` | "The *earth* will speak — two dollars — the earth will speak to me of *lines and limits* — in advance —" *(req `T_SURVEY_NEEDED`; then doc 57 A7: the fee, the map, the divining)* |
| 2 | "How does the rod work?" | `[TOPIC · retain]` | "It is drawn to the *hidden metal*." *(It is brass. Brass is not drawn to gold. She humphs when this is raised and does not address it.)* *(second)* "It is drawn to the hidden metal. Asking twice is a dollar." |
| 6 | "Could the rod find gold on my claim?" | `[TOPIC · retain]` | "The rod finds gold *everywhere*, darling. It is the digging that disappoints." *(second)* "Everywhere. Digging is extra." |
| 7 | "Do you know Ezra Pike?" | `[TOPIC · retain]` | "The spirits know Ezra Pike. *Intimately.* Two dollars and I shall ask them where he is." *(beat)* "Or the undertaker will tell you for nothing. He undercuts me terribly." *(second)* "The undertaker. Free, and no atmosphere whatsoever." *(unless `T_PIKE_DEAD`)* |
| 8 | "You knew Pike was dead." | `[TOPIC · retain]` | "The rod knew. The rod knows *everything*." *(beat)* "The rod also charges." *(second)* "The rod knows. The rod charges. These are its two qualities." *(req `T_PIKE_DEAD`)* |
| 3 | "Does it ever not work?" | `[COMIC · retain]` | "It has never not worked." *(beat)* "It has occasionally been *early*." *(second)* "Never. I am adding the question to your account." |
| 4 | "Do you ever hear anything?" | `[TOPIC · remove]` | "…Hear?" *(She has been reading ground resonance for eleven years and has never once considered that she is listening.)* → **the Act IV corroboration, planted here and never mentioned again** |
| 5 | "Have you ever been in the Liar's Assay, Madame?" | `[ASSAY · remove]` | "Once. A prospector told me he had panned a pound before breakfast, and the rod moved me to say—" *(she closes her eyes)* "'You have never seen breakfast.'" *(She opens them.)* "Two dollars." — *"For the story?"* — "For the counter. The story was free." *(pair 19; errata 75)* |
| 10 | "Madame, I've come back from the dead!" | `[COMIC · remove]` | "Not without an appointment, darling. Two dollars." — *"I walked in through the front."* — "They all say that." *(req `T_FUNERAL_DONE`; errata 385)* |

*Errata 172, doc 99's rewrite: second answers, and she charges for one. Option 6 is the greedy question doc 99 rule 3 asks for. Options 7 and 8 are the town's Pike thread (doc 98), in which the undertaker undercuts her. Nothing touches A7: the fee, the map and the divining are option 1's, as before.*

**Act IV:** if Thad returns after `T_VOID`, she is at Prosperity, holding the rod, staring at the ground, saying nothing. Her only line: *"…It's loud here."*

---

# AH-LAM SHENG
### Laundry; and, in practice, the bank

**Gates:** D3, D4, and E3's loan. One Assay pair. War contradiction #5.
**Voice rule:** precise, economical, and drier than anyone. He is the most competent person in Consolation after Winnie, and the town's total inability to notice is the joke — a joke made entirely at the town's expense, never at his. He is the only character who finds Thad genuinely funny, and shows it by correcting his arithmetic.

## Root: `SHE_A1` *(id added, errata 75)*

| # | Option | Tag | Response |
|---|---|---|---|
| 1 | "Who's paying Nickel Pratt?" | `[PROGRESS · remove]` | "A man who pays through a second man, so that he has paid nobody. It is a common arrangement here. I hold paper on both of them." *(req `T_PRATT_PAID`; sets `T_SHENG_HOLDS_PAPER`, which opens SHE_D1; errata 75)* |
| 2 | "You hold paper on the Improvement Company?" | `[TOPIC · retain]` | "On rather a lot of it. They come in on Thursdays. They are very warm to me on Thursdays." *(second)* "Thursdays, Mr. Grubb. Warm as toast, and every one of them in arrears." *(req `T_SHENG_HOLDS_PAPER`)* |
| 3 | "Why does nobody know this?" | `[TOPIC · retain]` | "Because I do laundry." *(He returns to doing laundry.)* *(second)* "Laundry, Mr. Grubb. It is the best disguise in the territory, and it pays." *(req `T_SHENG_HOLDS_PAPER`)* |
| 7 | "Do you know Ezra Pike?" | `[TOPIC · retain]` | "Mr. Pike's shirts are still here. Four of them, pressed." *(beat)* "He has not called for them in six years. The undertaker will tell you why." *(second)* "Four shirts. Pressed. The undertaker has the explanation, and I have the shirts." *(unless `T_PIKE_DEAD`)* |
| 8 | "You knew Pike was dead." | `[TOPIC · retain]` | "A man who leaves four good shirts for six years is dead or married, Mr. Grubb. I checked the register." *(second)* "Not married. I checked." *(req `T_PIKE_DEAD`)* |
| 4 | "Was the Colonel in the Eleventh Ohio Mounted?" | `[TOPIC · remove]` | "There is no Eleventh Ohio Mounted. There is a Ninth. My brother was in it." *(req `T_ELEVENTH_OHIO`; errata 184)* → `WAR_CONTRADICTIONS` +1 |
| 5 | "I'm good with money." | `[COMIC · counted-repeat]` | "You are not, Mr. Grubb. I have watched you. You are not a careful man, but you are an entertaining one." *(second)* "You are not. I would have heard." *(third)* "Mr. Grubb, I keep your accounts better than you do, and I do not keep your accounts." |
| 6 | "Have you ever been in the Liar's Assay?" | `[ASSAY · remove]` | "Once. A Company man told me, 'The Improvement Company came to me on their knees.' I said, 'The Company comes to everyone on their knees. It is how they get under the door.'" *(beat)* "He paid his account the next morning. In full." *(pair 18; errata 75)* |
| 9 | "You'll have heard I'm dead." | `[COMIC · remove]` | "I have closed your account and opened one for your estate, Mr. Grubb. Your estate is already behind." *(req `T_FUNERAL_DONE`; errata 385)* |


*Errata 172, doc 99's rewrite: options 2 and 3 now wait until he has said he holds paper (option 1 sets `T_SHENG_HOLDS_PAPER`). Before, Thad could ask about Sheng's paper on the Company on his first visit, before anyone had told him Sheng held any (doc 59 §11). Second answers throughout, and the town's Pike thread (doc 98) in Sheng's terms, which are accounts.*

## `SHE_D1` — the paper *(W1 growth: D3, D4)*

The bank that does laundry. The loan scene, and the only due diligence in the territory.

> **SHENG:** "You want money."
> **THAD:** "I want information."
> **SHENG:** "Information is money that has learned to read. Sit down."

| # | Option | Tag | Response | State |
|---|---|---|---|---|
| 1 | "Show me the Thursday ledger." | `[PROGRESS · remove]` | "I will read it to you, when you have done me a service. Reverend Sowerby owes me for nine funerals' linens. He pays only on funeral days, because only on funeral days does he have money. Collect it." | **Sheng's terms.** D3; sets `T_SHENG_TASK` *(errata 75)* |
| 1′ | "I have the Reverend's money." | `[PROGRESS · remove]` | *(He counts it, and the button, and returns the button.)* "Then I will read. A ledger leaves this room, my customers leave town." *(He reads. The second man's payments to Pratt trace, by amount and date, to a Company draft. Errata 352: the reading is said.)* "Two dollars, Thursdays, to Mr. Pratt, by the hand of a second man." "The second man is paid two dollars and a quarter, by a draft on the Improvement Company." "The Colonel spends a quarter a week so that he has paid nobody. It is the only money he spends carefully." "And on the Company's own books, a line you will want: Claim Two, contingent, eleven thousand dollars." | req THE LINEN MONEY, which he keeps; D4; sets `T_PRATT_TRAIL` *(errata 75)* |
| 2 | "I need four dollars." | `[PROGRESS · remove]` | "You need two dollars and sixty cents, and you will have it at ten per cent, and you will pay it back, because I have watched you and you are honest in the one way that matters: absently." | req `T_NEED_TO_DIE` and D4; gives SHENG'S LOAN — E3's money, "Sheng's goodwill" *(errata 75)* |
| 3 | "Why help me?" | `[TOPIC · retain]` | "You are the first customer in nine years whose collar and whose story got dirty in the same place. It suggests the story is true." *(second)* "I have told you: your collar. I stand by your collar, Mr. Grubb." | — |
| 4 | "What do you think is under Claim One?" | `[TOPIC · retain]` | "Nothing. What is under a story? More story." *(He is exactly right, one ridge to the left.)* *(second)* "More story. I do not lend against it." | — |
| 5 | "Do you ever take a day off?" | `[COMIC · retain]` | "On Sundays I do no laundry. I do only banking. It is very restful." *(second)* "On Sundays. Banking only. Nobody believes me, which is also restful." | — *(errata 75: the node had no [COMIC])* |

---

# REVEREND SOWERBY
### Charges by the adjective

**Gates:** C3, D4, E3. One Assay pair. Holds the pencil at every duel *(errata 4: Duel Four is Duel Three)*.
**Voice rule:** enormous feeling, deployed at industrial scale for men he has never met. He is not a hypocrite; he genuinely feels all of it, every time, for money.
**Mechanic:** `SOWERBY_ADJECTIVES` — a live price counter visible on screen during E3. Negotiating a cheap funeral is a dialogue puzzle where the player is trying to make Thad sound *worse*.

## `SOW_A1` — the root *(W1 growth)*

Available from Act I. He assumes every visitor is bereaved until corrected, and is slightly disappointed when corrected.

> **SOWERBY:** "My deepest— are you *well*?"
> **THAD:** "Quite well."
> **SOWERBY:** "…How wonderful," *(recovering)* "how wonderful for you."

| # | Option | Tag | Response |
|---|---|---|---|
| 1 | "Reverend, I couldn't help noticing your bell. Tell me about it." | `[PROGRESS · remove]` | "A half-step flat since the day it was hung, and it has been rung every morning for six years, and I will tell you a secret, Mr. Grubb: I have stopped hearing it." *(Load-bearing for the funeral theme and the man does not know it.)* |
| 2 | "What do your services cost?" | `[TOPIC · retain]` | "Feeling is free. *Articulated* feeling is priced by the adjective. The board is by the door." *(second)* "The feeling, free. The adjectives, on the board. 'Beloved' is the dear one." |
| 3 | "Do you believe in Mott's gold?" | `[TOPIC · retain]` | "I believe in what fills my pews, and Mr. Mott fills them better than I do. I try not to examine the arrangement." *(second)* "I believe it most on Sundays. So does the collection plate." *(req `T_MOTT_TOLD`; errata 310)* |
| 9 | "Do you know Ezra Pike?" | `[TOPIC · retain]` | "PIKE!" *(beat)* "A man of— a man of real—" *(beat)* "I never met him. The undertaker knew him best. Professionally." *(second)* "The undertaker. He knew Mr. Pike in a way I never had the privilege to." *(unless `T_PIKE_DEAD`)* |
| 10 | "You knew Pike was dead." | `[TOPIC · retain]` | "I grieve for Mr. Pike every Sunday, Mr. Grubb, out of habit." *(beat)* "Nobody has ever paid me to." *(second)* "Every Sunday. Unpaid. It is the purest grief I have." *(req `T_PIKE_DEAD`)* |
| 4 | "You have a fine speaking voice." | `[COMIC · counted-repeat]` | "I KNOW." *(second, softer)* "I know." *(third, to himself, genuinely moved)* "…thank you." |
| 5 | "I'd like to arrange a funeral." | `[PROGRESS · remove]` | "A funeral!" *(beat)* "A funeral. For whom?" — *"Ezra Pike."* — "Pike! Six years in the ground and never sung over. The undertaker did him on credit and nobody came." *(beat)* "Who speaks for the deceased?" *(req `T_PIKE_DEAD`, and either `T_FANSHAWE_FUNERALS` or `T_SHENG_TASK` (errata 351: Trial Three books its own funeral); then doc 57 C3: THE LETTER on Sowerby; errata 75)* |
| 6 | "Mr. Sheng says you owe him for linens." | `[TOPIC · retain]` | "I do, and I shall pay him on the next occasion of grief. I carry no money on ordinary days, Mr. Grubb. It would only come between me and the poor." *(second)* "On the next occasion of grief, Mr. Grubb. I pray for one daily, in general terms." *(req `T_SHENG_TASK`, not on a funeral day — D4; errata 75 — and not once it is paid; errata 414)* |
| 7 | "Could Mr. Pike have another service?" | `[TOPIC · retain]` | "An anniversary! Grief keeps whatever calendar it likes. Have Frame print it." *(second)* "Have Frame print it, and I shall be there. I am always there." *(req C3 complete and C4 or D4 not; books the memorial again, doc 57 C3; errata 75)* |
| 8 | "Have you ever won an Assay, Reverend?" | `[ASSAY · remove]` | "Once, God forgive me. A mourner told me at the graveside, 'My father died rich,' and I said, 'Your father died owing me two dollars, and I have chosen to regard it as a legacy.'" *(beat)* "The whole hill applauded. It was a very successful funeral." *(pair 17; errata 75)* |

*Errata 172, doc 99's rewrite: second answers for his two questions. Options 9 and 10 are the town's Pike thread (doc 98). He grieves Pike at full volume and has never met him, and the "unpaid" in option 10 is where C3's funeral is waiting.*

## `SOW_C1` — negotiating one's own funeral

> **SOWERBY:** "And how shall we remember the departed?"
> **THAD:** "Cheaply."

*Errata 75: grown to a full node. The counter shows the running total — ADJECTIVES and the price — from the opening until the negotiation ends; it starts at 0 and $0. Two dollars an adjective; the minimum rate is fifty cents (errata 385: Thad takes it, "He was present." and an amen, and Room 31 says so). The node is open once E2 is done.*

| # | Option | Tag | Response |
|---|---|---|---|
| 1 | "He was a beloved and industrious young man of rare promise." | `[TOPIC · retain]` | "Beloved! Industrious! Young! *Rare!* Four adjectives, eight dollars, and every one of them deserved." *(+4 adjectives, $8)* *(second)* "Beloved, industrious, young and rare, again! Grief gives no discount for repetition." |
| 2 | "He was a man." | `[TOPIC · retain]` | "That is not a eulogy, that is a census." *(+0)* *(second)* "Still a census. I have counted him once already." |
| 3 | "He was present." | `[PROGRESS · remove]` | *(long pause)* "Present. Three words, and one of them is 'was'. I shall add an 'amen' at no charge; I cannot send a man into the ground on three." *(Four words, fifty cents. The counter stops. Sets `T_SOWERBY_PRICE`.)* |
| 4 | "He tuned pianos." | `[COMIC · retain]` | "Oh!" "He tuned pianos. He brought order to the very instruments of praise, and asked nothing, and was paid less—" — *"I believe he will be some time."* *(+0, free, unprompted.)* *(second)* "He tuned pianos! Did I say? I shall say it again at the graveside. No charge." |

**Correct solution:** "He was present." The cheapest possible funeral in the history of the territory, and the sole reason Thad can afford to die. *(The money is Sheng's loan, paid at the undertaker's, who bills for the Reverend: doc 57 E3.)*

**At the graveside, Sowerby departs from the agreed text and eulogises for eleven minutes about a man he met on Tuesday.** He is not billed for it. It is the kindest thing anyone does in the entire game and Thad is in the box and cannot hear it.

---

# MINOR TREES — grown *(W1)*

## REGISTRAR CADWALLADER SUMP — four nodes, act-gated

**Voice:** every response is a citation. Never corrupt, never unhelpful, completely immovable. The one man in Consolation the paperwork actually protects.

**`SUM_A1` (Act I — the deed: A6, A7, A9):**

| # | Option | Tag | Response | State |
|---|---|---|---|---|
| 1 | "Good day! I need to file this deed. It's my first." | `[PROGRESS · remove]` | "Form 12-C requires a boundary by survey. Your deed says 'from the stake, thereabouts.'" *(He taps the word.)* "Thereabouts is not a unit, Mr. Grubb. I have checked." "With a boundary and two dollars, the office will file it." | *(errata 228: the fee, said before the money is called the filing fee)* sets `T_SURVEY_NEEDED` — **A6** *(errata 75: the refusal; the filing itself is doc 57 A9)* req `T_SWINDLED` *(errata 172: he has no deed before the swindle)* |
| 1′ | "Where would I find a surveyor?" | `[PROGRESS · remove]` | "The territory licenses surveyors. Consolation has none. The statute accepts a boundary 'attested in good form by any person holding a trade license from this office.'" *(beat)* "I have issued one license this year. It was to a diviner." | req `T_SURVEY_NEEDED`; points to Ozymandia — A7 *(errata 75)* |
| 1″ | "I have a survey." | `[PROGRESS · remove]` | "Then the deed, the survey and the fee. In that order. Money last, so nobody can say the filing was bought." | req THE SURVEY; doc 57 A9 *(errata 75)* |
| 2 | "The deed's drawn wrong side up." | `[TOPIC · retain]` | "Statute does not specify an orientation. You would be surprised how much statute does not specify. I would not. I have read it." *(second)* "It still does not specify. I have read it again since you asked." | req `T_SWINDLED` |
| 5 | "Do you know Ezra Pike?" | `[TOPIC · retain]` | "Pike, Ezra. Claim filed in forty-nine. Lapsed in fifty-two, on account of the claimant." *(beat)* "The undertaker holds the rest of the file." *(second)* "Lapsed. The undertaker has the remainder of the file." | unless `T_PIKE_DEAD` |
| 6 | "You knew Pike was dead." | `[TOPIC · retain]` | "Lapsed, Mr. Grubb. In this office we say lapsed." *(second)* "Lapsed. It is a perfectly good word. It has a form." | req `T_PIKE_DEAD` |
| 3 | "Is there a form for that?" | `[COMIC · counted-repeat]` | "There is a form for everything, Mr. Grubb. That is the *point* of forms." *(second)* "12-F. Requests, Facetious." *(He is not joking. It exists. He files it.)* | — |

*Errata 172, doc 99's rewrite: a second answer for option 2, and the town's Pike thread (doc 98) in Sump's own words. Pike's claim lapsed in 1852, the year the undertaker gives.*

**`SUM_B1` (Act II — the three documents):** the trials' paper spine. One option per document *(errata 75: no longer a rephrase chain)* — and the citation for why B can only be issued to the deceased, delivered without the slightest acknowledgement that this is remarkable.

*Grown to a node in Batch C (doc 54), 2026-10-31, at Tyler's instruction. The description names a citation "for why B can only be issued to the deceased"; nothing in doc 02 restricts Document B (the Assay of Record, C6) to the dead, and the only thing doc 02 gives the deceased is E2's archive access for an executor. Option 2 is written as that citation — the Act III loophole, planted in Act II and delivered as procedure. If the description meant something else, option 2 is the line to replace.*


*Errata 75: the four document options no longer unlock one another in a chain. The chain made D wait on B and B wait on A, and A (Duel Two) needs Pratt's six pairs from D5 — a deadlock (doc 56). A, B and D are offered together from the opening, so the three trials are pursuable in any order, as doc 02 promises; C waits only on all three.*

> **THAD:** "I'd like to see how Claim One was filed. We're neighbors now."
> **SUMP:** "Neighbors may view a sealed filing on a Certificate of Contiguity. Document C. It is issued on presentation of Documents A, B and D."
> **THAD:** "Not A, B and C?"
> **SUMP:** "C is the certificate. It cannot require itself. That would be circular, and this office is linear."

| # | Option | Tag | Response |
|---|---|---|---|
| 1 | "About Document A—" | `[TOPIC · retain]` | "The Affidavit of Original Sale. Sworn by the vendor. The office does not require the vendor to be found. It requires him to sign." *(second)* "Sworn by the vendor. Signed by the vendor. Found, optionally." |
| 1′ | "About Document B—" | `[TOPIC · retain]` | "The Assay of Record, from the Assay Office, on its own form. It need not find anything. It need only be issued." *(second)* "Issued, Mr. Grubb. Not found. Issued." |
| 1″ | "About Document D—" | `[PROGRESS · remove]` | "Proof of Continuous Occupancy. Ninety days, attested by a neighbor. The office accepts one neighbor. It does not inquire into his character. It has never found that useful." *(sets `T_NINETY_DAYS` — **D1**)* |
| 1‴ | "About Document C—" | `[PROGRESS · remove]` · *with A, B and D* | "Present A, B and D together and the office issues C, the Certificate of Contiguity. It is the only document that comes after D. I find that restful." → E0, doc 57 |
| 2 | "Who else may see a sealed filing?" | `[TOPIC · retain]` | "Sealed filings are open to the court, to the claimholder, and to the executor of a deceased claimholder. Section nineteen. You are none of these, Mr. Grubb, and only one of them is beyond your control." *(second)* "The court, the claimholder, the executor of a deceased claimholder. Section nineteen has not changed since you asked. It is not that kind of section." *(sets `T_SECTION_NINETEEN`; errata 224)* |
| 3 | "Do you ever stamp anything just for the pleasure of it?" | `[COMIC · retain]` | "Pleasure is not a ground. I stamp on grounds." *(second)* "Still not a ground. I have consulted the statute, in case." |

**`SUM_E1` (Act III — the loophole: E1, E2)** *(errata 75)*

Open from Act III (errata 75: ACT becomes 3 at E0b's turn).

> **SUMP:** "Mr. Grubb. You have the look of a man with a petition."

| # | Option | Tag | Response | State |
|---|---|---|---|---|
| 1 | "I'd like Obadiah Mott declared dead." | `[PROGRESS · remove]` | "Seven years' absence, which Mr. Mott has comfortably achieved, and a petitioner with standing: kin, or a creditor. Mr. Mott has no kin on file, and he owes nobody." *(beat)* "It is the most suspicious thing about him." — *"Then the one man left with standing to say he's dead is Mott."* | sets `T_MOTT_PETITIONED` *(errata 360: the séance goes on after this, so it has a reason)* — **E1**, blocked by design |
| 2′ | "Who else may see a sealed filing?" | `[TOPIC · remove]` | "Sealed filings are open to the court, to the claimholder, and to the executor of a deceased claimholder. Section nineteen. You are none of these, Mr. Grubb, and only one of them is beyond your control." | unless `T_SECTION_NINETEEN`; sets `T_SECTION_NINETEEN` *(errata 224: the Act II question, for a player who never asked it)* |
| 2 | "Section nineteen. The executor of a deceased claimholder." | `[PROGRESS · remove]` | "May open the archive. Correct." — *"I hold a claim."* — "You do." — *"If I were deceased—"* — "Your executor would have the archive, and you would have a plot." *(beat)* "An executor may hold no interest in any claim touching the estate. Sub-section two. It was written after a family in Placerville." *(beat)* "The office does not advise. It answers." | req E1; req `T_SECTION_NINETEEN` *(errata 224: he cites it only once he has heard it)*; sets `T_NEED_TO_DIE`, `T_EXECUTOR_RULE` — **E2** |
| 3 | "Is dying difficult here?" | `[COMIC · retain]` | "It is the only thing in Consolation that requires no form in advance. Afterward there are several." *(second)* "No form in advance. I have checked again. I find it a serious gap." | — |

**`SUM_C1` (Act III — accepting the death certificate):**

| # | Option | Tag | Response |
|---|---|---|---|
| 1 | "I have a death to record. Mine." | `[PROGRESS · remove]` | *(He examines it. He examines Thad. He stamps it.)* "The office does not require the deceased to be absent. An oversight, possibly. I do not correct statute. I administer it." *(beat)* "Form 31-E, Appointment of Executor. An estate must have one. Somebody with no interest in any claim in this town." *(beat)* "In my experience, Mr. Grubb, that person is never the first one asked." *(Errata 355: the blank form is his from here, so the five refusals can be heard before the answer is found.)* |
| 2 | "You know I'm not dead." | `[TOPIC · remove]` | "I know what is *certified*, Mr. Grubb. It is the only kind of knowing this window does." |
| 3 | "Is there a form for this?" | `[COMIC · retain]` | "Form 31-D. Notice of Decease, Self-Reported. Nobody has used it before. It was printed in hope." *(second)* "31-D. You are the first. I have made a note of it for the next printing." |

*Option 3 added in Batch C (doc 54), 2026-10-31, at Tyler's instruction: the node had two options and no `[COMIC]`, against node rules 1 and 2. It answers SUM_A1's "Is there a form for that?"*

**`SUM_F0` (Act IV — before the filing)** *(errata 352: at the last puzzle nothing said what the filing needs, and TALK TO opened Act III's petition)*. Open from the strike until the four are down.

> **THAD:** "Mr. Sump. I should like to move a claim."
> **SUMP:** "Amended location. Form 12-C. It is not a short form, Mr. Grubb, and it does not travel alone."

| # | Option | Tag | Response |
|---|---|---|---|
| 1 | "What does Form 12-C want with it?" | `[TOPIC · retain]` | "Four things, on this counter. That the filer is a living party. That he holds the adjoining claim. That he is entitled to file for a holder who is absent. And that there is mineral at the place described, sworn to by somebody who can count." *(second)* "Living. Adjoining. Entitled. Mineral. In any order. The counter does not mind." |
| 2 | "Who may file for an absent claimholder?" | `[TOPIC · retain]` | "Section nineteen has a sub-section four. I am not permitted to recommend reading." *(second)* "The book is on the counter, Mr. Grubb. It is not sealed." |
| 3 | "Is there a fee?" | `[COMIC · retain]` | "There is. It was waived in eighteen forty-six, for one claim, in a busy year. The office has not found the paper that un-waives it." *(second)* "Still waived. I have looked." |

**`SUM_F1` (Act IV — the filing)** is doc 48's S6. His one human moment is scripted there: *"…That's a very old claim number."* He stamps it. He does not look up. He knows exactly what he is doing.

*Grown to a node, errata 75: S6 beat 2, the name. Offered once the four documents are down (doc 57 F5).*

> **SUMP:** "Form 12-C, Amended. Location of Claim One. And the holder's name, in the holder's box."

| # | Option | Tag | Response |
|---|---|---|---|
| 1 | "Obadiah Mott." | `[PROGRESS · remove]` | *(Sump writes it. He does not look up.)* "…That's a very old claim number." → WIN_F2, then S6 beat 3 |
| 2 | "Thaddeus Grubb." | `[TOPIC · retain]` | *(His flattest look.)* "Claim One is Mr. Mott's. You may file on his behalf. Not in your favor." *(second)* "Still Mr. Mott's. The box does not take hopes." |
| 3 | "Winnie Ledger." | `[TOPIC · retain]` | **WINNIE:** "Don't you dare." *(second)* **WINNIE:** "I said don't." |
| 4 | "The raccoon." | `[COMIC · retain]` | "The raccoon holds no license from this office." *(second)* "Still unlicensed, Mr. Grubb. It has never applied." |

## DEKE VESSEL — three nodes and two duels

**Voice:** sunny, shameless, delighted by his own villainy — the only man in the game with no secret, because he tells everyone everything and they buy the claim anyway.

**`VES_A1` (Act I — the swindle, pre-departure):** *(Superseded by doc 27's DEKE VESSEL tree, which is built: the swindle is played, in the Nugget, by the player. Errata 75.)* The sale itself, staged in the opening's shadow: he is gone by the time the player can act, and this node exists as the *remembered* pitch, replayed at the coach stop hotspots. Not interactive; the con is already over. That is the joke of Act I.

**`VES_B1` (Act II — found again, Duel One):** *(Errata 73 B and 75: in Room 4 from B3 on. Its opening is doc 03's Duel One exchange — "Grubb! You came all this way." — and the duel itself begins on option 6 or 3.)*

*Fiddler's Gulch (errata 213): Vessel is found in the grog tent, and options 3 and 6, the replay and the challenge, are offered there (VES_G1), before G9; Duel One is fought on the bar. In Room 4 after the trip, VES_B1 opens on doc 109's greeting and has neither. Doc 109, DEKE VESSEL, has the differences.*

| # | Option | Tag | Response |
|---|---|---|---|
| 1 | "You sold me a worthless claim, Mr. Vessel, and I've come to say so, firmly." | `[PROGRESS · remove]` | "I sold you a *claim*. Worth is your department. Mine's volume." *(He is genuinely pleased to see Thad. He remembers him fondly, the way a fisherman remembers a good fish.)* |
| 2 | "I want my four dollars back." | `[TOPIC · counted-repeat]` | "They're working, son. Money *works* out here." *(second)* "They've been promoted." *(third)* "They're in hospitality now." |
| 3 | "Teach me to lie like that." | `[ASSAY · remove]` | "Can't teach it. Can *demonstrate* it." → **Duel One.** He teaches Tier 1 by beating Thad with it, cheerfully, twice if asked |
| 4 | "You'll answer for this someday, and I'll be there, and I'll be rich." | `[COMIC · retain]` | "I answer for it *constantly*. Nobody accepts the answer." *(second)* "Still answering, son. I've got the answer down very nice by now." |
| 5 | "I'd like a rematch." | `[ASSAY · counted-repeat]` | "Every man does, son. It's what keeps me in practice. Pull up the chair; the judges are getting bored." → **Duel Two** *(offered once Duel One is lost; errata 73 H. Counted-repeat, not greyed, while a rematch is still owed: errata 130 E)* |
| 6 | "I need you to sign an affidavit." | `[PROGRESS · remove]` | "Sign a paper saying I sold you mud under false pretenses? Son, that's a confession with a stamp on it." *(beat)* "Tell you what. We'll settle it the local way." *(He pulls out the chair.)* → **B4**; **Duel One** *(errata 75)* |

**`VES_F1` (Act IV — the hotel):** he has bought the hotel. With, he explains proudly, Thad's four dollars, "and some other fellows' several thousand." One option, `[COMIC · retain]`: "Was it worth it?" — "The four dollars? Son, your four dollars *built the mezzanine*."

*Grown to a node, errata 75: one option is below node rule 1. Built, errata 180 (Tyler, 2026-11-08: "Yes"): Vessel stands in the hotel lobby from Act IV, and this node is what TALK TO opens there. Option 3 asks about "my room", not "my old room": Act IV opens with Thad packed in it, and the coach is at noon (doc 57). Its answer was "Course it is.", one word from the pie woman's "Course you will.", which doc 99 gives to her alone.*

> **VESSEL:** "Grubb! You'll want a room. I've had the stairs done."

| # | Option | Tag | Response |
|---|---|---|---|
| 1 | "You bought the hotel." | `[TOPIC · retain]` | "With your four dollars, and some other fellows' several thousand. A man has to put his money somewhere, and I put mine where people sleep." *(second)* "Outright, son. First thing I ever bought that I meant to keep." |
| 2 | "Was it worth it?" | `[COMIC · retain]` | "The four dollars? Son, your four dollars *built the mezzanine*." *(second)* "Every cent. Every time you climb those stairs, son, you're walking on your own four dollars." |
| 3 | "Is my room still mine?" | `[TOPIC · retain]` | "Yours till the coach, son. I've put the rate up, on account of the history." *(second)* "Till the coach. After the coach it's a historic room, and those go for more." |
| 4 | "Did the clerk come with it?" | `[TOPIC · retain]` | "He came with the building. Like the damp. I've grown fond of them both." *(second)* "Like the damp. Neither of them takes instruction, and I've stopped asking." |

## THE LIVERY MAN — one node *(the second never existed; errata 75)*

**`LIV_A1`:**

*Opening, when `T_FANSHAWE_BEATEN`, once `T_LIVERY_DUEL_SAID`:* "Grievance heard. She looked round. I'd frame that, if I were you."

| # | Option | Tag | Response |
|---|---|---|---|
| 1 | "I'll need a mule for the diggings road." | `[PROGRESS · remove]` | "You don't hire Grievance. You *apply*. She'll look at you. Then we'll know." — *"She has looked at me. She has gone back to her hay."* — "…Well. Now we know." *(Errata 75: she will not move — B2's refusal. "D-travel" is withdrawn; travel is the map.)* |
| 2 | "Why 'Grievance'?" | `[TOPIC · retain]` | "Had a partner once. She took his side." *(second)* "She took his side. She'd take it again, given the chance." |
| 8 | "Do you know Ezra Pike?" | `[TOPIC · retain]` | "Grievance knew him. She'd tell you to ask the undertaker." *(beat)* "She's not a talker." *(second)* "The undertaker. Grievance has nothing to add." → unless `T_PIKE_DEAD` |
| 9 | "You knew Pike was dead." | `[TOPIC · retain]` | "She knew. She looked at me funny for a week." *(second)* "A whole week. Funny." → req `T_PIKE_DEAD` |
| 3 | "Is the mule all right?" | `[COMIC · retain]` | "She's fine. She's just got a view." *(second)* "Still the same view. She's loyal to it." |
| 4 | "What's that tune?" | `[TOPIC · remove]` | *(He hums the pitch. Badly. It is recognisably the town theme and recognisably wrong, and Thad's ear files it.)* "A tune a fella whistled in here once. Twelve years I've been getting it wrong." → req `T_HUM_HEARD` *(errata 68 F: B3 needs it; errata 75: the Assay pair is option 7; errata 278, doc 125: asked once he has been heard humming, which LISTEN TO THE LIVERY MAN does)* |
| 5 | "Could I borrow a blanket? I've got a guest who won't leave." | `[PROGRESS · remove]` | "Hers?" *(He looks at Grievance. Grievance looks at the blanket.)* "She's not using it. Bring it back before she notices." → THE LIVERY BLANKET; req `T_RACCOON_TRIED` *(errata 68 A; option added in Batch C, doc 54; errata 318: asked once he has seen the hole he wants it for; errata 340: and once he has tried something on the raccoon and failed, so the answer is not handed over before the puzzle is met)* |
| 6 | "Your board says she went out once. Twelve years ago, four days, and nobody wrote down where." | `[PROGRESS · remove]` | "Once. Twelve years back. Fella came in at night, whistled at her, and she walked out after him like she'd been waiting." *(beat)* "Never saw him again. Never saw her move again, either." *(beat)* "Hm, hm-hm. Hmm, hm-hmm…" → `T_GRIEVANCE_MOTT` — **B2** *(errata 75)*; req `T_BOARD_GRIEVANCE` *(errata 278, doc 125: asked from what the board of names says; was "Has she ever moved for anybody?")* |
| 10 | "Will anything in here take me as far as Fiddler's Gulch?" | `[TOPIC · retain]` | "That's a road for a mule, and there's one mule in here." *(beat)* "Whether she goes is between you and her." *(second)* "One mule. I don't speak for her." → req `T_VESSEL_LOCATION`, unless `T_GULCH_TRIP` *(errata 354: nothing in Act II said Grievance was the way to the Gulch)* |
| 7 | "Have you ever been in the Liar's Assay?" | `[ASSAY · remove]` | "Once. Fella told me, 'I once bought a saloon with a single nugget.' I said, 'I have been in it. You overpaid.'" *(beat)* "He's never forgiven me. Still owns the saloon." → pair 20 *(errata 75)* |
| 11 | "Did anyone here miss me when I died?" | `[COMIC · remove]` | "Grievance took it hard. She stopped at the gate and wouldn't go in." — *"She does that everywhere."* — "She meant it this time." → req `T_FUNERAL_DONE` *(errata 385)* |

*Errata 172, doc 99's rewrite: a second answer for option 2, and the town's Pike thread (doc 98) in the livery man's way, which is through the mule.*

## THE UNDERTAKER — two nodes

**`UND_A1` (Act I — the Pike news):** *(Superseded by doc 27's THE UNDERTAKER tree, which is built. Errata 75.)*

| # | Option | Tag | Response |
|---|---|---|---|
| 1 | "I'm looking for Ezra Pike." | `[PROGRESS · remove]` | "Plot eleven." *(beat, with total indifference)* "He's not receiving." → `T_PIKE_DEAD`, and the letter of introduction becomes what it remains: a letter to a man who is dead |
| 2 | "How did he die?" | `[TOPIC · retain]` | "Owing me." *(This is the complete answer, and the only eulogy Pike gets until Thad reads the headboard.)* |
| 3 | "My condolences." | `[COMIC · retain]` | "Accepted on his behalf. He'd have wanted the credit." |

**`UND_C1` (Act III — arrangements):** the coffin fitting. One `[PROGRESS · remove]` — "I'll need your best pine, handles, plate" — met with the measuring wall, the pencil, and no questions at all: *"Sizing's free. It's the only thing that is. Stand straight."* He is the only person in Act III who is completely unsurprised, because in his trade everyone lies down eventually and half of them get up in the night to check on things.

*Grown to a node in Batch C (doc 54), 2026-10-31, at Tyler's instruction — the description above had one option against node rules 1 and 2. Options 2 and 3 are new; option 1 is the description's.*

| # | Option | Tag | Response |
|---|---|---|---|
| 1 | "I'll need your best pine, handles, plate." | `[PROGRESS · remove]` | *(The measuring wall. The pencil. No questions at all.)* "Sizing's free. It's the only thing that is. Stand straight." |
| 2 | "You haven't asked who it's for." | `[TOPIC · retain]` | "It's for whoever fits." *(second)* "Still haven't." |
| 3 | "Could you make it roomy?" | `[COMIC · retain]` | "Everybody asks for roomy. Nobody's ever come back to complain." *(second)* "Roomy's extra. Nobody's ever come back for that either." |

**`UND_C2` (after the funeral):** *(Errata 385, approved by Tyler 2026-12-28. The fitting is over: the man he measured is standing in front of him, and he is no more surprised than he was.)*

| # | Option | Tag | Response |
|---|---|---|---|
| 1 | "Good afternoon. I'm Mr. Grubb." | `[TOPIC · remove]` | "I know. I measured you." |
| 2 | "You said the lid would stay loose." | `[TOPIC · remove]` | "Sowerby kept talking. My hands get restless." |
| 3 | "Could I have my money back? I'm not using it." | `[COMIC · remove]` | "It's been used. Once is used." |
| 4 | "Aren't you surprised to see me?" | `[TOPIC · remove]` | "I'm patient." |


---

# PART THREE — THE LETTERS HOME

A parallel choice system, available in Thad's hotel room in every act. Costs nothing, gates nothing, has no puzzle function.

Each act offers three versions of the letter to his mother: **honest**, **flattering**, and **flattering with a number in it**. The player picks freely. Nothing tracks it. Nothing depends on it.

- **Act I:** honest is easy. There is nothing to hide yet.
- **Act II:** honest requires admitting the swindle. Most players will not.
- **Act III:** he is legally dead and has to write around it.
- **Act IV:** **the honest version is the only one offered.** No choice. Four lines.

The player will notice, somewhere around Act III, that they have been doing at small scale exactly what Obadiah Mott did at large — inventing a strike to make a distant person proud. Nothing in the game ever says this.

## The letters, written (W7 pass, doc 47)

**ACT I — honest**
> "Dear Mother — I have arrived. Consolation is smaller than its advertisements and deeper in mud. I have bought forty feet of the territory with nearly everything I had, and I am told this was foolish, chiefly by the people who sold it to me. I have my fork, my ear, and four dollars. — Your Thaddeus."

**ACT I — flattering**
> "Dear Mother — I have arrived safely in Consolation, a rising town of two thousand souls and considerable prospects. I have already acquired property and made the acquaintance of the leading men of the district. The air is very healthful. — Your Thaddeus."

**ACT I — flattering, with a number in it**
> "Dear Mother — Consolation prospers, and I with it. My holding adjoins the richest ground in the district, and men of experience assess my prospects at no less than $40,000. The air is very healthful. — Your Thaddeus."

**ACT II — honest**
> "Dear Mother — I must correct my last. The property was worthless and was sold to me as a joke I did not hear in time. I tune pianos to eat, there being one piano. I am well, which surprises everyone, including the mud. — Your Thaddeus."

**ACT II — flattering**
> "Dear Mother — My affairs advance on several fronts, chiefly of paper. I am much in demand at the registrar's, the assay office, and the newspaper, where my name appears with remarkable frequency. The air remains healthful. — Your Thaddeus."

**ACT II — flattering, with a number in it**
> "Dear Mother — I am engaged upon a matter of documents which, when concluded, will interest parties to the extent of $12,000. My standing grows daily; I was only yesterday the subject of the Clarion's front page. — Your Thaddeus."

**ACT III — honest**
> "Dear Mother — There has been a development which I am not, in the strictest legal sense, in a position to describe. Do not believe everything you may read of me — or, ideally, anything. I am in good health. This is truer than the town knows. — Your Thaddeus."

**ACT III — flattering**
> "Dear Mother — I write in haste; my affairs have taken a most exclusive turn, and I move now in circles so elevated I am scarcely seen in town at all. I am widely mour— ADMIRED. Widely admired. The air is healthful. — Your Thaddeus."

**ACT III — flattering, with a number in it**
> "Dear Mother — My estate — my SITUATION — is valued by knowledgeable men at $30,000 or better, and the whole town turned out to honor me. I could not be more warmly regarded if I were dead. — Your Thaddeus."

**ACT IV — the only version offered. Four lines, entirely true.**
> "Dear Mother.
> I was robbed, and it was the making of me.
> The gold is real. The story is better. I will tell you both in the spring.
> — Your Thaddeus."

---

# PART FOUR — VOLUME

| Component | Estimate |
|---|---|
| 8 core trees, act-gated, all branches | ~1,400 lines — **W1: spines grown to full nodes; every option carries its errata-57 aftermath. Remaining depth is repeat-variant volume, written per errata 37's surviving obligation as rooms are built** |
| Minor characters (5) | ~250 — **W1: all grown to real nodes** |
| Liar's Assay (24 pairs × 4 options + mockery) | ~200 |
| Letters home (4 acts × 3 versions) | ~90 — **W7: written, all ten** |
| Barks, repeats, greetings, exits | ~300 |
| **Dialogue total** | **~2,250 lines** |
| Examine layer (separate document) | ~1,000 |
| **Written total** | **doc 05 Part Four is the count of record for the examine layer; this table owns dialogue only (~2,250)** |

## Implementation warnings

1. **The `[COMIC]` options are the product.** Roughly 40% of what the player selects does nothing. Any pass that "optimises dialogue" will delete them and the game will die.
2. **`HOB_C1` option 4 is a `[COMIC]` option that silently sets a critical flag.** It must not be tagged as progress in the data, because the player must not be able to tell.
3. **Repeat responses are not optional.** Winnie's raccoon refusals across five selections are a complete character arc delivered entirely through a player being annoying.
4. **Nothing in the letters home is ever tracked or referenced.** Resist every instinct to pay it off. The lack of payoff is the payoff.

## Next

- **Room-by-room examine script** — ~35 rooms × ~15 hotspots × LOOK and LISTEN. ~1,000 lines. The last large writing job.
- **Technical spec** — 2D, verb interface, hand-painted backgrounds, iMUSE-style dynamic score.
