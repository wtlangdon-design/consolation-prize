"""Room 20's Hob, walking his rounds (errata 383). No image operation.

His own walk (art/actors/hob-walk-right, cast-unify 44, the walk Tyler passed), laid in one row for the alley and
written with his path into content/ambient/hob.json. The figureHeight is the frame's, hat and all, as his standing
sheet here is (tools/art/room20-hob.py), so he does not change size as he sets off; the stride is the funeral
walk's, measured from these same frames, over that height. Then snap it:

    python3 tools/art/room20-hob-rounds.py && python3 tools/art/one-level.py --resnap --only art/actors/room-20-hob-walk.png
"""
import json
import os

from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
R = lambda p: os.path.join(ROOT, p)
SHEET = 'art/actors/room-20-hob-walk.png'
W, H, GAP = 356, 668, 2

out = Image.new('RGBA', (6 * (W + GAP) + GAP, H + 2 * GAP), (0, 0, 0, 0))
rects = []
for i in range(6):
    x = GAP + i * (W + GAP)
    out.paste(Image.open(R(f'art/actors/hob-walk-right/walk-{i:02d}.png')).convert('RGBA'), (x, GAP))
    rects.append([x, GAP, W, H])
out.save(R(SHEET))
path = R('content/ambient/hob.json')
npc = json.load(open(path, encoding='utf8'))
npc['rounds'] = {
    'path': [[1330, 812], [1780, 830]],
    'every': 18, 'clearOf': 260,
    'speed': 180, 'pace': 0.558,
    'sheet': SHEET, 'frames': rects, 'fps': 6, 'strideRatio': 0.681,
    'drawnFacing': 'right', 'figureHeight': H,
    'note': "HIS ROUNDS (errata 383; Tyler, 2026-12-28: \"you decide on movement\"). Doc 04 HOB_A1 has Thad say of him \"He kept walking.\" and doc 10 \"I have never once seen him stand still.\", and he stood still. From the Company's side door along the barrels to the way to his shack, and back. His pace is his own (134 / 240 of his height a second in Room 1). tools/art/room20-hob-rounds.py.",
}
json.dump(npc, open(path, 'w', encoding='utf8'), indent=1, ensure_ascii=False)
open(path, 'a').write('\n')
