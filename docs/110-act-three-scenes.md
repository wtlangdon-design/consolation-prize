# 110 · ACT III: FEWER COUNTERS, MORE SCENES

*Tyler, 2026-11-09. The feel review of the full playthrough (errata 221) found that Act III goes across a counter at 11 of its 17 destinations, five of them the Registrar's. Tyler asked for A, B and C together, with the paperwork condensed: "different, unique scenes vs in/out of the same rooms exchanging papers is soooo much more fun and interesting." He approved the plan, "Consolation: fewer counters, more scenes", with "I approve all of your decisions", and left Sheng to the builder. Errata 231 records the ruling.*

**The rule.** Every stretch of the game is a run of different scenes, and paperwork is the seasoning, not the meal. No step exists only to make the player leave a room and come back.

---

## 1 · The new order

| # | Step | Where | Today | After |
|---|---|---|---|---|
| 1 | Fanshawe's offer (E0b) | Room 11 | | Kept |
| 2 | The petition and the statute (E1, E2) | Room 7 | One visit already | Kept |
| 3 | The eulogy's price (E3.1) | Room 17 | | Kept |
| 4 | **C · The estate sale** | Pratt's claim | Sheng's loan, at his counter (E3.2) | New scene; replaces the loan |
| 5 | The undertaker (E3.3) | Room 13 | | Kept |
| 6 | Winnie signs (E4) | Room 5 | | Kept |
| 7 | Hob, at night (E6.1) | The back alley | | Kept |
| 8 | Death and executor recorded (E5.1, E6.2) | Room 7 | Two visits | One visit: the certificate and the form together |
| 9 | **B · The séance** | Ozymandia's tent, at night | Frame's obituary, at his desk (E5.2) | New scene; replaces the obituary |
| 10 | **A · The hearse won't go** | Room 14, Boot Hill | — | New puzzle |
| 11 | The coffin (E7, E8) | Rooms 31, 32 | | Kept |
| 12 | The archive (E9) | Rooms 7, 8 | | Kept |
| 13 | The confession (E10) | Room 21 | | Kept |

**Sheng** leaves Act III's main path. He is in his laundry for anyone who visits, and his Act II favour still pays off where it already does, in turning Pratt (D5). His Act III loan row stays in the tree for a save already past it, and is not offered to anyone else.

**The two merges** need no new lines. Row 8 is order: Hob's form can be had before the death is recorded, so the walkthrough takes both to Sump in one visit, and SUM_C1 and the executor's form already answer in one conversation.

**Untouched:** every load-bearing line, every invariant (Room 32 still has no interface; HOB_C1 option 4 is still unmarked; the three LISTEN lines are still indistinguishable), and every emotional beat: the offer, Winnie's signature, the coffin, the confession.

---

## 2 · Scene A · The hearse won't go

**Status: approved (Tyler, 2026-11-09: "Go"). The lines are below, under THE LINES (errata 233).**

### What the game already says

- Grievance has moved for nobody in twelve years, except a man who whistled at her, and Thad's corrected whistle in Act II (B3: "She heard it. She doesn't want it again.").
- The hearse harness "is cut for Grievance and nobody else. She knows the road to Boot Hill … and does not stop at the gate unless asked." (doc 09)
- At the funeral: "She keeps her head turned a little toward the coffin. I do not think she is fooled." (Room 31, GRIEVANCE, IN BLACK)

**The scene is built on that last line.** Grievance is not fooled: she won't pull an empty coffin up Boot Hill. So the dead man has to be in it.

### The situation

Funeral day, after the séance. The procession has reached the foot of Boot Hill (Room 14) and stopped there. Grievance is in her black harness and won't take a step. The town stands about in its black coats, and the undertaker is embarrassed. Thad, hat low, is just another mourner. The examine layer gets a new state of Room 14: the hearse at the gate, the mourners, Sowerby, the undertaker, the coffin, Grievance.

### The puzzle

1. **Why she won't go.**
   - LOOK at Grievance gives her head turned toward the coffin.
   - The undertaker, asked, says she has never pulled an empty box and he doesn't know how she can tell.
   - Thad knows exactly how she can tell.
2. **The obvious answer is in front of the whole town.** USE THE COFFIN while the mourners are watching is refused. A man can't be seen climbing into his own coffin at his own funeral.
3. **Everyone has to look away at once.** Thad asks Sowerby, as a stranger, whether a hill can be blessed.
   - Sowerby has a rate for that.
   - The town bows its heads and shuts its eyes, and Sowerby begins, at length, with feeling.
   - **While the prayer runs, USE THE COFFIN works.** Thad climbs in, and Grievance sets off up the hill at once, mid-prayer.
4. **Over black: the ride up**, a few lines, the way the Gulch ride is told.
   - The town opens its eyes to an empty road and hurries after.
   - Inside the box, Thad notes that it's a smoother ride than the stagecoach.
5. **Room 31, beat 1, rewritten as staging.** The hearse is already at the grave when the town arrives out of breath. Thad has slipped out the back and is standing at the rear, hat low. From there the funeral plays exactly as written (S2 beats 2–4).

### The wrong tries

| Try | Answer, in short (lines to be written) |
|---|---|
| THE TUNING FORK on Grievance | The existing line: she has heard it, and doesn't need to hear it twice |
| PUSH the hearse | The deceased does not push |
| PULL Grievance | She considers the request and declines it |
| USE THE COFFIN, with the town watching | Not in front of everyone |
| TALK TO a mourner | Each of them has one remark about the late Mr. Grubb, and none recognizes him |
| Sowerby, before the hill's blessing is asked | He has his eulogy, priced, and won't start early |
| GRIEVANCE, after the climb | She is working (the existing PICK UP line) |

### States and flags

- The new puzzle, **E6b · The hearse**, comes between E6 and E7. The count goes from 52 to 53.
- `T_PROCESSION_STALLED`: set on the funeral day, by the séance's end once B is built. Until then, it is set by the first entry to Boot Hill after E6.
- `T_HILL_PRAYER`: Sowerby's prayer is running. He is paid by the foot and does not stop, so it runs until the climb. If Thad leaves and comes back, it is still running.
- `T_RODE_UP`: Thad has ridden up, so E6b is complete.
- **No dead end:** the prayer can always be asked again, and nothing is spent.

### Art and sound

- **Room 14 in its procession state:** the hearse at the gate, with Grievance in black, the undertaker, Sowerby and the mourners. These are the funeral's own figures from Room 31 (`funeral_*`), placed at the gate, so the sample needs no new image. `act3-hearse`'s four operations are held for anything the staging can't do with them.
- **Grievance's balk and walk** use her existing frames, plus one pose if the walk needs it.
- **Sound:** Sowerby's prayer is lines, not sound. Grievance's hooves on the climb are the R45 hooves already owed.

### THE LINES

*Written by one voice under errata 225's pass and doc 59, for Tyler's "Go" (2026-11-09). Thad narrates. Each hotspot's LOOK and LISTEN rotate 1, 2, 3, then hold the last. In this state, the coffin is inside the hearse, behind its glass.*

**ARRIVING** · *the first entry while the procession is stalled*
> "They've all stopped at the gate. Everybody's looking at the mule, and the mule's looking at my coffin."

**THE WAY ON** · *walk through, while stalled* — "They're all waiting for the mule. I'm waiting, too, and I'm in a hurry."

**THE HEARSE**
**LOOK** 1 "My coffin's inside, behind the glass. The curtains are drawn, out of respect for a man who isn't there." · 2 "Black lacquer, brass lamps, a plume! I've never traveled in such style. I'm not traveling now, either." · 3 "The back shuts on a latch. It's the kind of latch that assumes nobody inside will want out."
**LISTEN** 1 "The coffin shifts an inch every time the wind leans on it. It weighs nothing, and she knows it." · 2 "The brass lamps, creaking on their brackets." · 3 "Not a sound out of the coffin. That's the whole trouble."

**GRIEVANCE, AT THE GATE**
**LOOK** 1 "Grievance, in black, standing at the gate as if it were a wall. She's looking at the hearse." · 2 "She's carried every coffin in Consolation up this hill, and she's never once been fooled. She doesn't mean to start with mine." · 3 "Her ears are flat. The livery man would call that professional."
**LISTEN** 1 "A long breath out through the nose, aimed at the coffin." · 2 "Her harness creaks. She's shifted her weight, and she's shifted it away from the hill." · 3 "Not a breath. She's said what she's got to say."

**THE MOURNERS**
**LOOK** 1 "Half the town, in black, at the gate. They've never buried me before, and they want to get it right." · 2 "They're standing the way people stand by a stopped coach, politely, looking at their watches." · 3 "Not one of them's looked at me twice. A funeral's the one place nobody looks anybody in the face."
**LISTEN** 1 "Somebody says I was a quiet sort of fellow. Somebody else says I was new. They agree that'll be it." · 2 "A watch being wound, and then a second watch, to keep it company." · 3 "Somebody asks if the mule always does this. The undertaker says never. Everybody looks at the coffin."

**THE UNDERTAKER**
**LOOK** 1 "The undertaker, at Grievance's head, in his good apron. He's the only man here who knows that box is empty, and he's sweating enough for both of us." · 2 "He keeps not looking at me. He's doing it so hard that people are going to notice." · 3 "He's got a hand on her bridle. She allows it, the way she allows weather."
**LISTEN** 1 "He's murmuring to the mule. It sounds like an apology." · 2 "His boots, shifting on the gravel." · 3 "He's stopped murmuring. I don't think it was working."

**REVEREND SOWERBY, AT THE GATE**
**LOOK** 1 "The Reverend, book open at the place, ready to see me off. He looks as if he's looking forward to it." · 2 "There's a pencil behind his ear. That'll be for the counting." · 3 "He hasn't looked at me once. He's here for my soul, and I'm keeping it well under my hat."
**LISTEN** 1 "Pages, turning. He's lost his place, and found it, and lost it." · 2 "He's humming the start of a hymn, to see if it still fits him. It's a third too high." · 3 "A breath in, and held. He's saving it."

**TALK TO THE UNDERTAKER** · *while stalled*
> **UNDERTAKER:** "She's never carried an empty box up this hill. I don't know how she can tell."
> **THAD:** "I know exactly how she can tell."
> *(second)* **UNDERTAKER:** "Nine years, sir, and she has never once stopped at this gate."

**TALK TO THE MOURNERS** · *while stalled*
> "One of them says it's a shame about the piano man, and did I know him? I said, not well."
> *(second)* "Another one says he was very quiet. I said yes, he was. He is."

**TALK TO GRIEVANCE** · *while stalled* — "I told her, very quietly, that I'm not in there. She knows."

**TALK TO REVEREND SOWERBY** · *while stalled, before the prayer*
> **THAD:** "Reverend. Can a hill be blessed?"
> **SOWERBY:** "A hill? Anything can be blessed, sir. There is a rate."
> **SOWERBY:** *(beat)* "Hills are by the foot."
> **THAD:** "It's a short hill."
> **SOWERBY:** "It is a long foot."
> **SOWERBY:** "Let us bow our heads." → `T_HILL_PRAYER`. The mourners bow their heads and shut their eyes.

**THE PRAYER** · *Sowerby's barks while `T_HILL_PRAYER` holds, in turn, then round again*
1. "O Lord, who made the hills, and saw fit to set this one at an incline…"
2. "…look down upon this creature, who has borne so many of our brothers upward…"
3. "…and give her strength to bear one more, though he weighs, by every account, very little…"
4. "…and her mother before her, who was also a mule, and also of firm opinions…"
5. "…the amen will be along shortly. I am paid to the foot."

**TALK TO REVEREND SOWERBY** · *while the prayer runs* — "He's halfway through a prayer, and his eyes are shut, and so are everybody else's. I could do anything! I'd better be quick."

**THE HEARSE** · USE, *or* OPEN
- *while stalled, before the prayer* — "I can't, not with half the town looking. If you climb into your own coffin, you draw a crowd, and I've already got one."
- *while the prayer runs* — **THAD:** "I got in the back, and I got in the box." "Ahead of schedule." → `T_RODE_UP`, **E6b**, and the ride.

**THE RIDE** · *over black*
1. "Grievance was through that gate before he'd got to amen."
2. "The Reverend was asking the Lord to look kindly on this creature, and he opened his eyes, and there wasn't a creature."
3. "It was a lovely ride. It beat the coach! I'd tell anybody to try it, when they've finished."

**ARRIVING AT THE GRAVE** · *Room 31, the first entry after the ride*
> "When they'd all caught up, the coffin was on its trestles, and I was at the back with my head down, puffing like the rest of them."

**THE WRONG TRIES** · *while stalled*
- **GRIEVANCE, AT THE GATE** · USE THE TUNING FORK — the existing line: "She heard it. She doesn't want it again."
- **THE HEARSE** · PUSH — "The deceased doesn't push. It'd look keen."
- **THE HEARSE** · PULL — "It's attached to the mule, and the mule's attached to the ground."
- **GRIEVANCE, AT THE GATE** · PULL — "She thought about it, and it was no. She's gone back to looking at the coffin."
- **GRIEVANCE, AT THE GATE** · PUSH — "From behind? At a funeral? I'd be the second thing they buried."
- **GRIEVANCE, AT THE GATE** · PICK UP — "She's in harness, and in no mood."
- **THE MOURNERS** · PICK UP — "They've come to carry me. If I start carrying them, we'll be here all night."
- **THE UNDERTAKER** · PICK UP — "He's holding the mule. Somebody has to."
- **REVEREND SOWERBY, AT THE GATE** · PICK UP — "He'd charge for it."
- **THE HEARSE** · PICK UP — "With what's in it, I very nearly could."

---

## 3 · Scenes B and C (outline; designed after Tyler rules on A)

**B · The séance.** Ozymandia sells the town a séance to reach "the late Mr. Grubb". Thad, under the table in a low hat, has to be his own ghost convincingly enough that the town is sure he's dead. Frame attends with his pencil, so the obituary still goes to print. Its puzzle and lines come after A has been played.

**C · The estate sale.** Pratt buys "the effects of the late Mr. Grubb" in advance, to pay for the funeral. The effects are the raccoon, and his price moves the way it always does. Its puzzle and lines come after A has been played.

---

## 4 · What stays out

- No new room plates. Every scene happens in a room already built, in a new state.
- No hint system, and nothing marked.
- No change to Act IV.
- The second Act II trim (Sowerby sending Pike's notice himself) is held back. The second trip to Frame is where "I've added refreshments. It doubles the turnout." lands (errata 232). It is Tyler's to rule on again.
