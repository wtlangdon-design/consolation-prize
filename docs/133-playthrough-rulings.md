# THE LAST CLAIM IN CONSOLATION
## 133 · Rulings from the playthrough (errata 317)

*Tyler, 2026-11-14, playing the full build. Each section is one thing he found or asked, what he ruled, and the lines it needed. New lines are his request in each case; the prose of each is the writer's, in the person's voice (doc 99).*

---

## THE STREET BEFORE THE DOORS

*Tyler: "I feel like maybe Thad shouldnt be able to go into any of the buildings on Main Street until he's talked to all three characters on the street? Especially if they give him exposition info? Like maybe if someone tries to open a door Thad says, I should see what I can learn from the people out here before I start poking around (don't treat that as exact dialogue though)."*

Doc 131's three voices on Main Street (the map seller, the pie woman, the man leaving tomorrow) each say what the town is from their own angle. Until Thad has asked each of them the question that is theirs ("Who's Mott?", "Is there money to be made in Consolation?", "I've only just arrived."), the street's doors refuse him with this line. The ways on to other streets (Lower Street, the lane) are not doors and stay open. It holds only until the swindle (`T_SWINDLED`): a man who has already been swindled in the Nugget has been through a door.

*Errata 339: the Act I review found a player who had talked to all three, with other questions, refused by one line that never said who was left. Any question put to the pie woman or the man with the bag now counts (the map seller's is still "Who's Mott?", since the town's other questions lean on his answer), and the refusal names whoever is left.*

**THE DOORS, THE MAP SELLER UNHEARD** *(WALK TO, OPEN or USE)* — "Not yet. I'd like to know what this town is digging for first, and the man selling maps is the one to ask."

**THE DOORS, THE PIE WOMAN UNHEARD** *(WALK TO, OPEN or USE)* — "Not yet. I haven't had a word with the pie woman, and she looks like she knows where the money goes."

**THE DOORS, THE MAN WITH THE BAG UNHEARD** *(WALK TO, OPEN or USE)* — "Not yet. I haven't had a word with the man with the bag. He's been here longer than I have."

## THE RECORDS ROOM

*Tyler: "should Winnie allow me to walk back into the records room with her standing there? Especially when it's the first time I've met her?" Shown that the room has no puzzle, that she sleeps there, and that it shows the nineteen names before she has told him of them, he chose: shut until she trusts him.*

Until she has shown him the second ledger (`T_SECOND_LEDGER`, WIN_B2 option 3), her back door refuses him, in her voice. After that it opens.

**THE RECORDS ROOM DOOR** *(WALK TO, OPEN or USE, until the second ledger)* — **WINNIE:** "That door is for staff, Mr. Grubb. I am the staff."

## THE ASSAY BEFORE THE CLAIM

*Tyler: "Does Thad's conversation with Winnie about getting soil assayed make sense before he's purchased the claim from Deke? If not, he shouldn't be able to have that conversation with her until after he gets the claim from Deke."*

It does not: he has no soil until he owns a claim. WIN_A1 option 1 ("I'd like to have some soil assayed, please.") waits for `T_SWINDLED` (doc 04). Before that her node keeps her other questions. Nothing on the way to the claim needs the queue.

## A LINE SAID IS A LINE GREYED

*Tyler: "The 'What number am I?' dialogue line isn't fading out after it's said. It's remaining the brighter color for unspoken lines."*

Errata 57 kept every `counted-repeat` row at full weight. Now a counted-repeat greys once said, like every other row the player has asked; asked again, it still gives its next answer. The exception is errata 130 E's: a counted-repeat that is the way on (a PROGRESS or ASSAY row, as the rematch is) stays bright, because a greyed row reads "already asked".

## THE CLICK DOES THE THING'S OWN VERB

*Tyler: "Everything is currently 'Walk to' by default. Did you say in MI2 that certain objects had certain default actions so that everything wasn't 'Walk to'. Now that I'm playing through, having to click 'Look at' for a majority of the items is cumbersome." Offered Monkey Island 2's right button, with left still walking, he chose: "Left click does it."*

Errata 283's MI1 walk is withdrawn. With no verb chosen, a click on a thing performs its own verb, and the sentence line names that verb while the thing is hovered. For most things the verb is LOOK AT; for doors and ways out, the walk through; for people, TALK TO. The right button does the same. A chosen verb wins, and the ground is walked.

## THE PIANO IN THE NUGGET

*Tyler: "Is the piano self playing? Should we make it so that Thad has to actually sit down and play it? Or establish that it's self playing?"* The Nugget's music has a piano in it and nobody at the piano. A player piano is an 1890s invention. Offered a pianist, the piano taken out of the room's music, or the piano left as score, he chose: **"Add a bad pianist."**

A patron sits at the upright and plays badly, with confidence. The figure needs one image operation (`reference/nugget-pianist/brief.md`), drawn in the session with the image key. When he is wired, Thad's piano lines that say nobody plays it are rewritten to match, and the piano heard in the Nugget is his.

**Wired (the hand-back, `reference/nugget-pianist/handback.md`).** He sits on the stool at the upright, plays (his rest and his two playing frames), and now and then drinks from the glass on the lid. The piano's lines that said nobody touches it now say what is on the screen (doc 05; doc 16):
- LOOK 1: "… Nobody here can play it, and one man is proving it nightly. I could make it worth playing. I'd only need asking."
- LOOK 2: "He hasn't stopped since I came in. He's hit it all over. I don't think there's any malice in it."
- LOOK 3: "There are rings all over the lid, from the glasses, and he's just made another one. I'm all right. I'm just going to face the wall for a bit."

He stands within the piano's own hotspot, so a click on him is a click on the piano, and he says nothing of his own. The LISTEN lines (C-sharp flat) were always true of a piano somebody plays.

## WHAT OPENS

*Tyler, 2026-11-14, told that the sealed letter was not the only thing in his pocket that answered OPEN with a line written for scenery ("It doesn't open. I keep hoping, though, with most things."): "Do all 5." Errata 318.*

Each of these is a thing a player would naturally try to open, and opens. Each answers OPEN in its own terms, in Thad's voice, true in every act he carries it. Read by `tools/extract-content.mjs` into the item's file.

- `clarion` — "I've read it. I've read page one a few times. It's about me!"
- `company_ledger` — "It's twelve months of numbers, and they all agree. I'd only get in the way."
- `company_ledger` *(until `T_LEDGER_CRACKED`)* — "It shuts itself as soon as I take my hand off. It's never been read, so it's never learned to stay open. It wants something heavy sitting on it."
- `company_map` — "There's the town, and there's the road, and there's Claim Two. The ring's still on it. I do check."
- `hymnal` — "They've written it for a big choir, and they've all got to be able to sing. I've heard what we've got."
- `invitation` — "It's only a card. There isn't an inside. I looked, in case there was more."
- `obituary` — "I've read it once. If I read it twice, I'll start to believe it."
- `padded_log` — "I've seen enough of it. It's one rock, and it's got more names than a duke."
- `watch` — "It says it's later than it is. That's my father's idea of being kind."
- `eggs` — "I opened it once, in the street, and the street cleared."
- `tonic` — "Not indoors! And not outdoors, if there's anybody I like."

## THE NUGGET'S BACK ROOM

*Tyler, 2026-11-14, asked whether the Nugget's back room should stay shut until there is a reason to go in: "You decide." Errata 318.*

The back room is where the town holds its Liar's Assay. In Act I nothing there is Thad's business, and on his first day in town it is somebody else's back room. From Act II it is the Assay's room, and the chalk Pratt's turn is written with lies in it. The trials run in any order (doc 02), so it may be needed before Vessel is back. So the door refuses him through Act I, once he has arrived by the road, and opens from Act II.

**THE BACK ROOM DOOR** *(WALK TO, OPEN or USE, in Act I)* — "Somebody's back room, on my first day in town. I'll wait to be asked."

## WHAT THAD MUST ALREADY KNOW

*Tyler: "Do all 5." The third was a read of every question that moves the story on (every PROGRESS row, act by act) for what Thad must already have, or have been told, for it to make sense. Errata 318.*

Two did not:
- **The livery man, "Could I borrow a blanket?"** It was offered before Thad had seen his claim, so he asked for a blanket for a raccoon he had never met. It now waits for `T_SEEN_PROSPERITY`, which arriving at Prosperity writes.
- **Pratt, "There's a raccoon in my hole. Would you get him out?"** The same gate.

The rest hold. The clerk's "Your piano is out of tune" stands: Thad has the ear, and the parlour piano's own LISTEN says every string answers a passing cart. The fifth item, a read for lines built to sound like sayings when no such saying exists (the driver's hat), found none.

## A TAP NAMES, A SECOND TAP DOES

*Tyler, 2026-11-14, testing on his phone: "Now when I click on an interactable item, it doesn't say what it is in the bottom menu. It just activates it." Errata 319.*

A finger has no hover, so the sentence line never got to say what a tap would do. Now, with no verb chosen and nothing held, the first tap on a thing or a person only names it ("Look at THE PORTRAIT"). The second tap on the same one does it. The ground and the ways out go at once, as a walk always has, and a chosen verb acts at once. With a mouse or a trackpad, nothing changes: pointing names a thing and one click does it. And with nothing under the pointer, the line now reads "Walk to", not "Look at".

## THE CLARION'S PHOTOGRAPH

*Tyler: "Thad talks about Mr. Sheng in the printing press room before visiting Sheng the first time."*

Doc 05's LOOK at the Clarion's photograph of Mott said he had seen it in Mr. Sheng's window, true only after the laundry. It now says only what the Clarion shows: "The only known likeness of Obadiah Mott. It has the look of a photograph that has done other work." The laundry's own collar advertisement makes the connection when he gets there. The line had also been cut in two after "Mr.", as "…in Mr." and "Sheng's window…". The compiler no longer cuts a line after a title.

## THE HORSES

*Tyler, told the horses at the rail were scenery because no document had written them a line: "I want them clickable." Errata 320.*

Room 2's `horses` hotspot is laid over the group; the figure still lets the pointer through to it. Variant 1 of LOOK and LISTEN is doc 05's, variants 2 and 3 and the refusals are doc 13's. At dawn the rail is empty and has no hotspot.

## THE SWITCH, ONCE

*Tyler: "I don't think I like the lines where Thad is about to say something sassy but catches himself mid sentence and says something nice instead. I could see him doing it once, but back and back in multiple conversations seems repetitive."*

Errata 293 put three on Main Street. The pie woman's stays ("Madam, that pie is a cr— a credit to the territory!"), because it is the cleanest. The other two are now said as the menu offers them, and answered:
- The man leaving tomorrow: "You're never leaving this town, are you?" → "Tomorrow."
- The map seller: "Your maps are a swindle, sir, and I'll tell the whole town so!" → "Tell them, sir! Every man in town owns one, and not one has asked for his money back."

Both keep their option ids (`tools/town-barks.json` `keepIds`), so saves and the walkthrough still find them.

## THE SIDE SHE FACES

*Tyler, with a screenshot: "Thad stands to the right of the pie lady when he talks to her but she's looking left." Errata 321.*

A conversation stands in front of the face (errata 304). That rule held only for a figure that said which way it faced. Now every talker says it, judged by eye from the figure as drawn:
- **Turned left:** the pie woman, the dog's owner, Hob, Pratt, the man leaving tomorrow, both boarders, the second boundary man.
- **Turned right:** the first boundary man, the message boy, Fanshawe at the duel.
- **Every other talker:** front, which leaves the side to the way Thad comes.

The pie woman and the dog's owner were the two talked to from behind. Both are moved.

## THADDEUS GRUBB, TO THE PIE WOMAN

*Tyler: "'Grubb. Pianos. You may have heard.' -- such a random line. Fix it."*

The pie woman's `[COMIC]` row is Thad introducing himself, as a man of reputation, to a woman who sells nickel pies. Its three fragments read as nothing. Now: "Thaddeus Grubb. Pianos are my profession. You may have heard the name." Her answer is unchanged: "I haven't." *(beat)* "Still a nickel." It is not doc 27's "I'm Thaddeus Grubb. You'll have heard of me.", which another conversation already uses.

## THE WAYS BACK DOWN

*Tyler: "Once you go into the Road to the Claims room, is there a way out? I couldn't figure it out and could only leave via the map." Errata 322.*

Six rooms out past town had their way back in a strip of scrub at the left edge, with nothing drawn to say "path": the Road to the Claims, Claim Row, the creek, Mott's site, the high ridge and Pratt's claim. Walking to the end of the floor and clicking there now leaves, in all six.

## FOUR DOLLARS, SPENT

*Tyler: "If thad buys the deed before getting a room, does that mean he no longer has money for a room?" Errata 322.*

The room was never for sale to Thad: the clerk trades it for the piano. The only thing wrong was the clerk's menu, which still had Thad offering four dollars he had given Deke. After the swindle he offers what he has:

**HOTEL CLERK** · option 3, *after A3* — "I have nothing. Could nothing be persuaded?" → "Then you have nothing and no room. Those are compatible."

## THE MERCANTILE'S DOORS

*Tyler: "There's a weird background sfx in the mercantile that doesn't seem to match anything seen in the store. Also the way things look from inside the mercantile looking out, doesn't match what's actually outside." Errata 323.*

The sound was the batwings' hinge, looped every twelve seconds beside doors that do not move. Now they swing once, as he comes through them, as the Nugget's do. The view through them is to be repainted as the street really is (`reference/mercantile-doorway/brief.md`).

## THE COMPANY'S CLERK

*Tyler, told that the clerk at the Improvement Company's desk could not be clicked (pointing at him found Fanshawe's portrait behind him) and that no document had written him a line, chose: clickable, says little. Errata 323.*

He can be clicked; a click talks to him. His LOOK and LISTEN are doc 05's and doc 54's, his refusals doc 49's. Talked to, he will not help, and he sends Thad to the Colonel, in every act:

> **THE CLERK** · TALK TO — "Excuse me. Who would I speak to, about anything?" — **CLERK:** "The Colonel." — "And who would I speak to about speaking to the Colonel?" — **CLERK:** "The Colonel."

## THE NUGGET'S BARMAN

*Tyler: "Do we need a bartender in the Nugget?" Told that nobody stands behind the bar while three lines speak of a barman (he pays for the tuning, he watches Thad consider the bar, he keeps the lamps trimmed), he chose: add a barman. Errata 323.*

He stands behind the bar, polishing, and says nothing of his own. One image operation (`reference/nugget-barman/brief.md`).
## THE TOWN, ONE NIGHT AT A TIME

*Tyler: "As I'm starting to play more, I'm wondering if maybe the town is too open to start with too much to potentially do? Which may leave the player feeling a bit aimless? I liked in MI that sometimes you couldn't also figure out where to go or what to do until you could, but I want there to also be some narrative structure where it feels like a story is progressing vs feeling haphazard." Shown that about twenty-five places were open on Thad's first evening and about half had no part in Act I, he chose: open places as the story reaches them. Errata 324.*

Night one is the town: Main Street, Lower Street, the Lane, and their doors, and the road to the claims, which he can see from the street (errata 30c: the map never opens with fewer than two places). Everyone in town has something to say about Ezra Pike, which is Act I's first errand. The rest opens when the story gets there:
- **Mott's site**, once Sump has told him Prosperity borders it (A9).
- **The creek, Claim Row, Sheng's laundry, the high ridge, the boarding house, the bakehouse and the schoolhouse**, from Act II. Until then they are not on the map.

**A new drawing** (Tyler, 2026-11-14: "Can we get a good, new bartender?"). The first barman was too sharp, too bright and too white, and squeezing his numbers to Thad's in the cut made him flat and grey (errata 325; Tyler: "This looks awful"). Nothing of him was shipped. `reference/nugget-barman/brief.md` is now the second brief: the drinkers he stands among are the style reference, his colours are theirs, the cloth is in his hand in every frame, and nothing is regraded in the cut. A miss is a second operation, shown the side-by-side.

**Drawn again** (errata 326): one new drawing and one correction, in the drinkers' colours. He polishes and looks along the bar, and Tyler sees him before he goes in.

### THE PIANIST

*Tyler, 2026-11-15: "TALK TO THE PIANIST has the tiniest little sliver of an interactable area. It needs to be much bigger so that a player knows they can actually interact with him." He stood inside the piano's hotspot, so only the edge of him outside it answered, and nothing was written for him to answer with. Now he answers wherever he is drawn in front of the piano (errata 330), with lines of his own. He still says nothing: he plays.*

**LOOK** 1 "He's so sure of himself! I wish the piano was." · 2 "He's got a drink on the lid, and he's got a song in his head. The drink's going down better." · 3 "He hit a wrong one, and he had a look at it, and he hit it again, harder. I couldn't do that."
**LISTEN** 1 "He plays every note with feeling. I think he's feeling for them." · 2 "He hums along, and he's a bit off the piano, and the piano's a bit off him. They've got most of the notes between them." · 3 "That chord had an extra finger in it. I don't know whose."

**THE TRIES**
- TALK TO — "I said hello, and he answered on the piano. He went on for quite a while. I don't know what key it was. I don't think he did."
- PICK UP — "I don't think he comes off the stool. I think that's all one piece."
- PUSH — "He'd only carry on from the floor."

## THE PIE WOMAN'S TASTE

*Tyler: "The insult Thad gives, and then corrects, with the pie lady still doesn't land well. He's just arrived in town, he doesn't actually try a pie, and he's ready to insult them? If she lets him sample it first, maybe? But then I think we'd have to create more animations." Errata 329.*

No new drawing: she already has a frame holding a pie out. Thad asks to try a little first. She holds out a pie ("Corner's free. Go on.") and asks "Well?", and only then can he give his verdict, and catch himself. Her two identical answers are now two: "Course you will." for "I'll take a pie.", and "Pie'll be here. So will you." for the goodbye.

## THE ACT ONE REVIEW: LINES THAT WAIT FOR THEIR MOMENT

*Errata 336 (Tyler, 2026-11-15, approved). The review team found lines true only after an event the player may not have reached. Each of these is said in the state named, and the line it stands in for is said after.*

**THE REGISTER** · *the hotel lobby, before he has given his name*
- LOOK — "It's the register, and there's a pen, all ready. There are forty-one people in there. I'm not one of them yet."

**THE MUD** · *Prosperity, before the deed is filed*
- USE — "I am using it. I'm standing in it. That's most of what it offers."

**THE PIANO** · *the Nugget, tuned this visit*
- LISTEN — "C-sharp, where it belongs. Nobody's noticed that either."

## THE ACT ONE REVIEW: A LOOK FOR EVERYBODY

*Errata 344 (Tyler, 2026-11-15, approved). The playtester found that LOOK AT on nearly everyone in Act I answered with the one line written for a person nobody had written for. Each of these is what the figure is drawn doing, and is said where the figure first stands. Errata 359 gives each a second and a third look, so a second click is not the first line again.*

**THE PIE WOMAN**
- LOOK — "She's got a basket of pies, and a look that says don't try it." *(second)* "She carries that basket as if it didn't weigh a thing. I expect it's the pies that've done that to her arm." "I could ask her how much. But she'd tell me, and then I'd know."

**THE MAP SELLER**
- LOOK — "He's holding that map up like a lantern. He's got a pencil behind his ear, in case the gold moves." *(second)* "He's turned the map so that I get the creek. I think everybody gets the creek." "He hasn't looked at his own map. Either he knows it by heart, or he's afraid to."

**THE MAN LEAVING TOMORROW**
- LOOK — "He's got his hands in his pockets, and he's got his bag by his feet. He looks as if there's a coach coming. The bag doesn't." *(second)* "It isn't a very big bag. I think most of what he brought's still in the ground." "Every so often, he has a look to see if the bag's still there. I think he's hoping it's gone without him."

**HOB**
- LOOK — "There's an old man with a lantern, and he's looking down that gap as if it owes him money." *(second)* "He's holding the lantern right down low. So it's something short." "I don't know what's in that gap, but he's been waiting for it a lot longer than I've been here."

**THE DOG'S OWNER**
- LOOK — "He's got a dog's leash, all coiled up, and he hasn't got a dog. He keeps looking up the alley." *(second)* "He's coiled it up so neatly. He's planning on needing it." "He's holding it just as high as a dog. I don't think he knows he's doing it."

**THE LETTER-WRITER**
- LOOK — "He's got a bowler hat, and he's got a writing case. He looks as if he charges by the word, and only knows long ones." *(second)* "He's holding on to that case very tightly. It's got everybody's secrets in it. He wrote them." "He's watching people go by, and he's working out how many words they'd be. I think I'm about forty."

**THE BELL-RINGER**
- LOOK — "He's got a bell, and he's got a mallet, and he's just standing there. I've never wanted to help a man so much." *(second)* "He's holding that mallet very loosely. It's the only thing he's got to hold!" "He isn't ringing it, and it isn't ringing. They seem very happy."

**THE MESSAGE BOY**
- LOOK — "He's got a note in one hand, and a penny in the other, and he's deciding which one to deliver." *(second)* "It's folded up tiny, so that nobody'll read it on the way. He's read it." "He's looked at that penny a lot more than he's looked at the note. I'd be the same."

**THE CARD SHARP**
- LOOK — "He's holding his cards very close. I could get at his drink." *(second)* "He hasn't looked at his cards at all. He's been looking at everybody else's." "He's smiling, and it isn't at anybody. I've checked my pockets."

**THE FIDDLER**
- LOOK — "He's trying to keep time with that piano. It's like walking a dog that's seen something." *(second)* "He's nodding along to himself. Well, somebody ought to." "I can't see who's paying him. I don't think he's noticed."

**THE ONE-STRIKE MAN**
- LOOK — "He was right about something once, and he's told everybody. I think he's still telling them." *(second)* "He leans on that bar as if he'd paid for it. He very nearly could have, for about a week." "He stands like a rich man. It's only the coat that lets on."

**THE MEN AT THE BAR**
- LOOK — "They've come here to forget something, and they're doing it properly." *(second)* "Nobody's turned round. A bottle never asks you if you've found anything." "That's three backs. I've been trying to work out which one's friendliest."
- TALK TO — "I said good evening to all three of them, and one of them nodded! I'm counting that."

**COLONEL FANSHAWE**
- LOOK — "He's all silver, and he's got his hands on his waistcoat, and he's delighted to see me! He was delighted before I came in." *(second)* "He smiles with all of his face, except the eyes. The eyes are adding up." "He's got more buttons than he needs. I count four that don't do a thing."

**THE COMPANY'S CLERK**
- LOOK — "He's got both hands flat on the desk, and there's nothing on it. He's guarding it." *(second)* "There isn't a thing on that desk to guard, and he's guarding it anyway. I call that dedication." "He's sitting up very straight. I think the chair came with a letter."

**IGNATIUS FRAME**
- LOOK — "He's very tall, and he's got a notebook, and he's got a pencil tucked over his ear. I don't think it gets much sleep." *(second)* "He looks at you as if you might be a headline. I stood up straighter." "He hasn't asked me anything yet. That's worse."

**REGISTRAR SUMP**
- LOOK — "There's a man back there, in spectacles, behind a very big book. He hasn't looked up. I don't think the book's finished with him." *(second)* "He's reading that ledger very slowly, as if it might turn out differently." "If I stand here much longer, he's going to file me."

**WINNIE LEDGER**
- LOOK — "She's writing, and I can see how neat it is from here. She hasn't looked up. I think she's decided not to." *(second)* "She hasn't crossed anything out! I can't get to the end of a page like that, and mine were mostly my name." "She knows I'm here. She's just letting the pen finish."

**THE LIVERY MAN**
- LOOK — "He's tipped right back, with his hat over his eyes. He might be asleep. I'm not sure he can tell." *(second)* "The chair's on two legs. I think the business is, too." "He isn't worried about a thing. If it matters, a horse'll tell him."

**MADAME OZYMANDIA**
- LOOK — "She's got her eyes shut, and her fingers on her head. It's either the spirits or it's a headache. I'd charge for both." *(second)* "She's keeping very still. It must be a long message." "It smells of incense in here. She knows just what she's doing with it."

**NICKEL PRATT**
- LOOK — "He rakes a bit, and he looks at the sky, and he rakes a bit more. I think he thinks it's up to something." *(second)* "He keeps stopping to see what he's raked up. It's gravel. He's being very good about it." "He's so patient! I expect he owes somebody."

**THE BOUNDARY MAN**
- LOOK — "He's got his arms folded, and he's standing right on the line. That's what he says, anyway." *(second)* "He won't look at the other man. That's how you can tell he can see him." "He isn't budging. If that line wants to move, it'll have to go round him."

**THE OTHER BOUNDARY MAN**
- LOOK — "He's got his hands on his hips, and he's standing right on the line. It's his line. It's a foot to the left of the other man's." *(second)* "He keeps looking at the other man's boots, in case they've moved." "He's got his chin out. He's all ready for a surveyor, and there isn't one."
## THE ACT ONE REVIEW: TRUE WHEN SAID

*Errata 342 (Tyler, 2026-11-15, approved). Two lines that are true in one state and not the other. Each is said in the state named; the line it stands beside is said in the other.*

*THE ROAD TO THE CLAIMS, once the deed is his, is in doc 134 since errata 404: all three of its looks change then.*

**THE LETTER** · *used on anything, before he knows Mr. Pike is dead (doc 24's pool line is said after)*
> *(until `T_PIKE_DEAD`)* "It's sealed, and it's for Mr. Pike. I'm not opening it for this."

## THE ACT ONE REVIEW: CLAIM ONE, KEPT BACK

*Errata 340 (Tyler, 2026-11-15, approved). The act turns on Sump reading out that Prosperity lies beside Claim One, and the review found three places that told the player first: the Colonel's map wall, the survey map, and the Registrar's ledger. Before the deed is filed the map wall says this; the survey map's Claim One and the ledger's second and third looks wait for the filing.*

**THE MAP WALL** · *the Colonel's office, before the deed is filed*
- LOOK — "Every claim in the district, pinned. Green pins for the Company, a great many. There's one red pin, and it isn't in the map. It's stuck in the frame."

## THE ACT ONE REVIEW: THE RACCOON

*Errata 340 (Tyler, 2026-11-15, approved). The review found the raccoon was never given a reason to matter: nothing said the hole was worth having. Said the first time Thad looks at the hole with the raccoon in it; the hole's own lines follow as they were.*

**THE HOLE** · *Prosperity, the first look, with the raccoon in it*
- LOOK — "A hole, on my claim, and something in it. If there's gold under this mud, that's the way down. And it's occupied."

## THE ACT ONE REVIEW: ARRIVING AT PROSPERITY

*Errata 339 (Tyler, 2026-11-15, approved). The review found the feeling in Act I sat in optional clicks: on the required path Thad said nothing on first seeing the mud he gave his father's watch for. Said once, the first time he walks onto the claim.*

**ARRIVING** · *the first time on Prosperity*
> "Forty feet of mud, a stake, and a hole. I gave my father's watch for this."
> "It's mine, though. Every wet inch."


## THE ACTS TWO TO FOUR REVIEW: THE NEXT THING IS SAID

*Errata 352. The reviewers found places where the player had done what was asked and nothing said what came next, or where the right try was refused without a reason. Each line below is said in a state the player is already in, and says what stands in the way, never the action that removes it (doc 94's rules).*

**NICKEL PRATT** · *on the claim*
- LOOK, *at first* — "That's Mr. Pratt, and he's on my claim! He's got his own stake. It's newer than mine, and it's in straighter."
- LOOK, *once he has said he is paid* — "Somebody's paying him two dollars a week to stand on my mud. If it's every week, it'll be written down. There's only one man in town who writes everything down, and he does the laundry."

**THE SEALED ARCHIVE DOOR**
- OPEN, *alive, once Sump has named section nineteen* — "It's locked. The book says it opens for a dead claimholder's executor. I don't know anybody dead who'd do. I'm certainly not."
- LOOK, *once I have been through it* — "It's locked again. I don't mind. I got what I went in for."
- OPEN, *dead on paper, with no executor* — "It's locked. It opens for a dead man's executor. Well, I'm the dead man. I haven't got the other one."
- OPEN, *with an executor and no obituary* — "It's locked. I've got an executor, and I haven't got an obituary. Nothing's happened in this town till the Clarion's spelled it wrong."
- OPEN, *with both, and no burial* — "It's locked. I'm dead on paper, and I'm dead in the paper, and I'm not in the ground yet. They're expecting me on Boot Hill. I'd hate to be late."

**THE STATUTE BOOK**
- OPEN, *once the strike is found* — "There's a sub-section four, in section nineteen. If you're a neighbor, and you've got a Certificate of Contiguity, you can file an amended location for a claimholder who isn't here." "I've got a certificate that says I'm a neighbor! I thought it only got me in to look at a page."

## THE ACTS TWO TO FOUR REVIEW: THE SOUND OF THINGS

*Errata 354. A room answers LISTEN with one bare "Nothing." at most (errata 343, settled by the Act I review); a silent thing gets a small real sound instead. Each line below replaces a bare "Nothing." at the click it names (the first answer is click 1, the first repeat click 2, and so on), and is true in every state the object is seen in. The room keeps its one "Nothing." where it has earned it. Three silences are designed and kept whole: the watchman's shack (doc 05: "the truest room in Consolation is the one that makes no sound"), Boot Hill's nineteen and claim row's markers (doc 08: "the same word, eleven times").*

- `archive` · `executors_ledger` · click 1 — "The binding ticked. Every one of them opened it just the once."
- `archive` · `dust` · click 1 — "A hiss, where my sleeve went by. That's the dust, putting itself back."
- `assay_records` · `register_of_assays` · click 2 — "I held my breath. It felt like that sort of a book."
- `back_alley` · `ash_pile` · click 1 — "It sank a bit, right down in the middle. It's lower every time I come by."
- `church` · `collection_plate` · click 2 — "It doesn't say anything till you give it something. I've known people like that."
- `church` · `window_glass` · click 2 — "There's a fly in here, and he's trying to get out by the light. I showed him the door. He's a window man."
- `church` · `pews` · click 2 — "There's a knot ticking, in the end of that one. It's a long way from home, too."
- `claims_registrar` · `ledger` · click 1 — "The ribbon's stirring in the draft. It's keeping today's page for them."
- `claims_registrar` · `sumps_pen` · click 1 — "The nib's drying, with a tick. It's going to outlast every one of us, and I think it's been told."
- `claims_registrar` · `map_of_claims` · click 1 — "There's one pin working its way out, and it's rattling. That's somebody's claim, that is."
- `claims_registrar` · `bench` · click 1 — "It creaked, and there's nobody on it. I think it was just going over old times."
- `claims_registrar` · `bench` · click 2 — "There's a slat that ticks. If you could hear waiting, that's what it'd be."
- `claims_registrar` · `counter` · click 1 — "It's worn hollow with elbows, so it gives you back a bit of the room. It's got quite a nice tone."
- `company_lobby` · `testimonials` · click 1 — "Four frames, tapping on the wall in the warm air. They nearly agree about the time."
- `company_lobby` · `subscription_book` · click 1 — "The ink's drying on the nib. You can feel it hoping."
- `company_lobby` · `map_wall` · click 1 — "The cord's creaking, behind that one. It's a lot of confidence to hang on a nail."
- `company_vault` · `unsold_deeds` · click 1 — "The ribbon's pulled so tight that it creaks. You'd think they might get away."
- `company_vault` · `original_subscription` · click 1 — "The paper crackles when the air moves. It's Boston paper. It's never settled out here."
- `company_vault` · `stock_portrait_boxes` · click 1 — "One of the lids lifted a bit in the draft, and went down again, as if he'd been about to speak."
- `company_vault` · `maps` · click 1 — "This one keeps curling up, and flattening out, and curling up. It can't make up its mind where it is, either."
- `creek` · `riffles` · click 2 — "Mostly water. If there's gold in it, it's keeping its voice down."
- `empty_storefront` · `sign` · click 1 — "It's got one thing to say, and it's only ever had an empty room to say it to."
- `funeral` · `headboard` · click 2 — "The board knocking against its stake whenever the wind pushes."
- `funeral` · `one_who_knows` · click 2 — "His hat brim, turning slowly in his hands. Round once, and again."
- `funeral` · `coffin` · click 2 — "The handles, knocking softly as somebody brushes past."
- `laundry` · `collar_advertisement` · click 2 — "The paper ticking against the door each time the boilers knock."
- `laundry` · `ledger` · click 1 — "The iron, setting down and lifting, and the book giving a small jump each time."
- `laundry` · `chair` · click 2 — "The rush crackling as it cools by the door."
- `livery` · `board_of_names` · click 1 — "One card's come loose, and it's tapping at its pin. It still wants to go somewhere."
- `livery` · `grievance_s_blanket` · click 2 — "A bit of straw, working its way out of the weave."
- `mercantile` · `catalogue` · click 2 — "It groaned when I leaned on it. It's got a lot to carry."
- `mercantile` · `credit_ledger` · click 2 — "The cover came open by itself. It knows its page."
- `mercantile` · `shovels` · click 1 — "The blades ring, very faintly, when a wagon goes by."
- `motts_site` · `offerings` · click 1 — "The wind, going over the coins. A little tin whisper, like change in a pocket a long way off."
- `motts_site` · `marker_stone` · click 1 — "A beetle, walking round inside the letters. It's taking its time over the O."
- `motts_site` · `pits` · click 1 — "The wind goes down this one, and it comes up out of that one."
- `nugget_back` · `judges_pencil` · click 2 — "It rolled over. That's all the chain'll let it do."
- `nugget_back` · `scoreboard` · click 2 — "It's knocking on its nail. It hangs a bit crooked. So do one or two of the scores, I'd think."
- `ozymandias_tent` · `price_list` · click 2 — "Canvas, breathing behind it. The tent moves. The two dollars doesn't."
- `ozymandias_tent` · `testimonial_board` · click 2 — "One's rustling louder than the others. I think that's William's."
- `pratts_claim` · `tally_post` · click 1 — "Wind across the notches. A dry little rattle of days."
- `pratts_claim` · `tool_rack` · click 2 — "The pick, ticking on its peg, waiting its turn."
- `pratts_claim` · `tailings_pile` · click 2 — "A pebble, rolling from the coarse side over to the fine. He'll have something to say about that."
- `schoolhouse` · `desks` · click 1 — "It's new wood. It's still ticking. It hasn't found out yet what it's for."
- `thads_room` · `tuning_fork_case` · click 3 — "The hinge squeaks, and it isn't in any key at all. My father never thought of the hinge."
- `thads_room` · `his_mother_s_letters` · click 2 — "Paper, folded and refolded until the creases do most of the talking."
- `thads_room` · `coat_on_the_door` · click 1 — "The hook's complaining. It's a heavy coat."
- `thads_room` · `coat_on_the_door` · click 2 — "The wool brushes on the door, when there's a draft from the hall."
- `thads_room` · `coat_on_the_door` · click 3 — "There's a button tapping. It's been loose for a year, and it won't fall off. I admire that."
- `thads_room` · `washstand` · click 3 — "When somebody comes up the stairs, the pitcher sings. It's very faint. I haven't told anybody. I think it's just for me."
- `thads_room` · `washstand` · click 4 — "There's that drip, a beat behind where I'd have put it."
- `thads_room` · `desk` · click 3 — "It rocked under my elbow. That's the claim notice, pushing back."
- `thads_room` · `bed` · click 2 — "The frame creaked. The whole building's just shifted over in its sleep."
- `thads_room` · `bed` · click 3 — "There's one spring that's still letting go of whoever was here before me."
- `thads_room` · `door` · click 4 — "The key just turned in the lock, a tiny bit, with nobody near it. I expect it was stretching."
- `undertaker` · `teeth` · click 3 — "There was a click. That was the lid. I've decided that was the lid."
- `undertaker` · `price_board` · click 2 — "It's knocking on its nail. There's no rush. It knows we'll all be in."
- `undertaker` · `price_board` · click 3 — "A bit of chalk just dropped off the bottom figure. It could drop a bit more."
- `undertaker` · `price_board` · click 4 — "It's said what it's got to say. It's all in dollars."
- `undertaker` · `tools` · click 1 — "One of them rang, just barely, when I stepped on that board. It's got a lovely edge on it."
- `undertaker` · `tools` · click 2 — "Steel, on wood. It's a very tidy sound."
- `undertaker` · `good_suit` · click 2 — "The hanger turned a bit, all by itself. I think it's heard there's work."
- `undertaker` · `good_suit` · click 3 — "It could be moths. It could be a sigh. I'd sigh."
- `undertaker` · `good_suit` · click 4 — "It's heard everything that's ever been said in here, and it won't tell me any of it. That's a gentleman's suit."
- `undertaker` · `ledger_of_accounts` · click 2 — "The pages, settling. They're all in there together, owing."
- `undertaker` · `ledger_of_accounts` · click 3 — "It creaks at the back, where the debts are."
- `undertaker` · `ledger_of_accounts` · click 4 — "I can almost hear him not asking for it."
- `undertaker` · `waiting_bench` · click 1 — "It creaked, and I hadn't sat down. I suppose it's used to people making up their minds."
- `undertaker` · `waiting_bench` · click 2 — "One slat, ticking. It's heard a lot of people not knowing what to say."
- `undertaker` · `viewing_table` · click 2 — "It's ticking as it dries. He's only just done it."
- `undertaker` · `viewing_table` · click 3 — "A drip, somewhere underneath, taking its time."
- `undertaker` · `viewing_table` · click 4 — "The legs creaked when I leaned on it. I stopped leaning on it."
- `undertaker` · `coffins` · click 3 — "A board, easing in the big one. It's only the board."
- `undertaker` · `back_to_street` · click 2 — "That was a wagon, and it didn't slow down. They never do, for this door."
- `undertaker` · `back_to_street` · click 3 — "The latch, lifting a bit in the wind, and changing its mind."

## THE ACTS TWO TO FOUR REVIEW: A LOOK FOR EVERYBODY

*Errata 354. The rest of the cast who answered LOOK AT with the line written for nobody ("A person! I've decided to be polite about it."), in Acts II to IV and the Lane, each in the place they stand.*

**AH-LAM SHENG** · *at his ironing board*
- LOOK — "That's Mr. Sheng. He does a collar the way you'd sign your name, once, and he means it."

**REVEREND SOWERBY** · *with the pencil*
- LOOK — "That's the Reverend, with the pencil. He's keeping the score. I hope he isn't charging for it."

**THE JUDGES** · *the first*
- LOOK — "He's a judge. He's sitting just where the lamp doesn't get to. I expect there's a rule."

**THE JUDGES** · *the second*
- LOOK — "That's the middle one. He hasn't blinked once. I've blinked for both of us."

**THE JUDGES** · *the third*
- LOOK — "That's the third one, right down in the dark. He isn't writing it down. He's just going to remember it."

**IGNATIUS FRAME** · *stood back from his press*
- LOOK — "He's standing back from his own press, with his arms folded, watching somebody else do it. He hates it."

**NICKEL PRATT** · *at the Registrar's counter*
- LOOK — "Mr. Pratt's in the queue, and he's brought his mallet. I'm sorry for the queue. He'll outlast it."

**WINNIE LEDGER** · *at the loose board*
- LOOK — "She's come out from behind the counter, and she's down on the floor! I'd never seen her below the elbows."

**WINNIE LEDGER** · *at the filing*
- LOOK — "There's Winnie, at the end of the counter, with her arms folded. She's come to sign something true, and she wants to do it before anybody argues."
- TALK TO — **WINNIE:** "Not now, Mr. Grubb. I came to sign one thing, and I'd like to do it before I think better of it."

**THE UNDERTAKER** · *at the coffin*
- LOOK — "There's the undertaker, next to my coffin. He knows how full it's going to be, and his face isn't telling anybody."
- TALK TO — "I can't talk to him now. He's working, and it's me he's working on."

**THE ONE WHO KNOWS** · *at my funeral, by the far stones*
- TALK TO — "Not here. Not with the whole town watching me be dead."

**MADAME OZYMANDIA** · *on Prosperity*
- LOOK — "That's Madame Ozymandia, on my claim, with the rod, and she's being quiet! That's usually extra."

**COLONEL FANSHAWE** · *in the street*
- LOOK — "There's the Colonel, out in the street, with everybody behind him. He looks as if somebody's already painted it."

**REVEREND SOWERBY** · *on the porch*
- LOOK — "The Reverend's got his pencil up, just the way he does indoors. I think it only goes at that height."

**THE BALD JUDGE**
- LOOK — "He's a judge! I've only known him behind a table. He's got legs."

**THE GAUNT JUDGE**
- LOOK — "That's the thin one. I thought it was the lamp that made him look like that. It wasn't."

**THE BEARDED JUDGE**
- LOOK — "That's the one with the beard. He's brought his indoor face out with him."

**THE TOWN** · *at the saloon end*
- LOOK — "That's half the town, up at the saloon end. They're on my side if I win."

**THE TOWN** · *at the road end*
- LOOK — "That's the other half of town. They've got the better view, and it's not so far to their beds."

**THE BARBER-DENTIST-SURGEON**
- LOOK — "He's the barber, and he's the dentist, and he's the surgeon. He's only got the one chair. You'd want to be very clear."

**THE PHOTOGRAPHER**
- LOOK — "He's standing as close as he can get to that camera. I don't think he trusts the rest of the room."

**THE BOARDING HOUSE WOMAN**
- LOOK — "She's one of the two who run the place. I don't think she's got any time for gold. She's got sheets."

**THE OTHER BOARDING HOUSE WOMAN**
- LOOK — "That's the other one. They've been here all this time, and they've never once gone out to look for gold. They've done very well."

**GRIEVANCE** · *out of her stall*
- LOOK — "Grievance, stepping out of her stall as if she'd only been waiting for somebody to get the note right."

**GRIEVANCE** · *at the washout*
- LOOK — "There's one patch of grass for a mile, and she's found it. She's making it last."


## THE ACTS TWO TO FOUR REVIEW: AN ITEM BEFORE IT IS FINISHED

*Errata 355. A LOOK said first while the flag named is unset; the item's own lines follow once it is set.*

- `executor_form` *(until `T_HOB_SIGNED`)* — "It's Form 31-E, and that's where my executor signs. It's got to be somebody who isn't after anybody's claim. In this town! That's hardly anyone." · "There's a gap for him to sign in, and Mr. Sump's written EXECUTOR next to it, and he's underlined it. I've never known him to get carried away." · "The rest's all filled in. It's got my name, and then it says DECEASED. It only wants a man who doesn't want anything from me."

## THE ACTS TWO TO FOUR REVIEW: THE LAST ACT, SAID WHERE IT IS PLAYED

*Errata 356. Act IV's lines that every player walks past, said where the act is played; and the room under Prosperity before the wall gives.*

**ON ARRIVAL, AFTER THE BREAKTHROUGH** — "The wall gave way, and I came round through the dark, and I was at the back of my own tunnel." then "And there's a seam, right across it, and the lamp won't look at anything else." then "Mott said it was here. He was right, and he never knew."

**ON ARRIVAL, AT DAWN** — "Morning, and not a pick going in the hills. The mud is where I left it. It held my boot the first night and the truth the whole time."

**THE WALLS** · *under Prosperity, before the wall gives*
- LOOK — "It's clay, and then it's rock, and then it's more rock."

**THE WAY BACK UP** · *before the wall gives*
- LOOK — "There's my rope, with some gray light at the top of it, about as big as a coin. They all think this claim's worthless, up there. Down here, I can see their point."
- LISTEN — "Somebody laughed, up there, ever so far off. It wasn't at me, for once."

**THE WINDOW** · *the watchman's shack, in Act IV*
- LOOK — "It looks straight at the Company. It always has. There's nobody standing at it now."

## THE ACTS TWO TO FOUR REVIEW: WHAT IS TRUE LATER

*Errata 357. Lines and names that were true when first met and went on being said after they stopped being true.*

- `filing_fee` *(once `T_BORDERS_MOTT`)* — TWO DOLLARS · "Two dollars"
- `boot_hill` · `to_funeral_closed` · LOOK — "My grave, up past the gate, with the procession stopped short of it. It can wait. It has nowhere else to be."
- `boot_hill` · `to_funeral_closed` · LISTEN — "The spade, ticking against the spoil heap whenever the wind finds it."
- `the_lane` · `to_barbers` · LOOK — "That's the barber's, next to the pole that doesn't turn."
- `the_lane` · `to_barbers` · LISTEN — "There's a pair of scissors going, and there's a man being agreed with."
- `the_lane` · `to_photographers_studio` · LOOK — "There's a lamp hung on the door, and there's a gentleman in the window. I feel expected."
- `the_lane` · `to_photographers_studio` · LISTEN — "That's a clamp being done up, and that's a man being told not to blink."
- `the_lane` · `to_empty_storefront` · LOOK — "They've boarded up the window, and they've left the door. I don't think there was anything left to keep in."
- `the_lane` · `to_empty_storefront` · LISTEN — "That's the wind, going round and round in there. It's very pleased with all the room."

**WINNIE LEDGER** · *at her window, once Act II has begun*
- LOOK — "That's Winnie, writing. It's all true, everything she puts down. In this town, that makes her dangerous."

**WINNIE LEDGER** · *at her window, once she has certified me*
- LOOK — "She's written me down as dead, and she hasn't treated me any differently. I do like that."

**EVERY ROCK SURFACE** · *in the listening chamber, once I have broken through*
- LOOK — "That's the hole I made. It comes out behind my own tunnel, where the seam is." *(second)* "Rock, and my hole in it."

**THE CLAIM MARKER** · *on Prosperity, the last morning, before the strike*
- LOOK — "It's still standing, and it's still mine. I've come to say goodbye. It's taking it better than I am."

**THE LAMP** · *on the stump under Prosperity, where I set it down*
- PICK UP — "Not yet. I put it there to see by, and I'm still looking."

**THE TUNING FORK** · *on the stump under Prosperity, where I set it down*
- PICK UP — "I'll have it when I want it. I know where it is."

**WINNIE LEDGER** · *at her window, once she has run my assay*
- LOOK — "She's written down a number, and she believes it. I've never seen her look like that. She looks as if somebody's finally paid her."
