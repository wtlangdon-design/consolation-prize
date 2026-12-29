"""THE UNDERTAKER STANDS BEHIND HIS TABLE (errata 401; Tyler, 2026-12-29: "The undertaker here has no legs and looks
small and super ghostly"). No image operation: his own waist-up frames, his own trousers and shoes from the funeral
sheet, the apron carried down between them, and the whole of him lit by the room's lamp. Built in art pixels, four
plate pixels each (errata 112's one level), so every part sits on one grid.

He is drawn whole. The table is drawn in front of him by the room's plane 1 (his record's clipPlane), a mask read off
the plate: its back edge and the lower edge of its front rail, column by column, each the strongest step within 4 rows
of a guide line. Below the rail nothing is masked, so his legs show in the open space under the table.

Usage: python3 tools/art/undertaker-stands.py   writes the sheet and art/masks/room-13-plane-1.png, prints the frames
"""
import json, os
import numpy as np
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
P = lambda p: os.path.join(ROOT, p)
BUSTS, LEGS = 'art/actors/room-13-undertaker-master.png', 'art/actors/room-31-undertaker-master.png'
PLATE, OUT = 'art/backgrounds/room-13-undertakers.png', 'art/actors/room-13-undertaker-standing.png'
MASK = 'art/masks/room-13-plane-1.png'
PX = 4                                  # plate pixels to an art pixel
ROWS, COLS = 114, 42                    # a man of 456: the room's man is 462
BUST = [[2, 2, 166, 192], [170, 2, 166, 192], [338, 2, 166, 192], [506, 2, 166, 192], [674, 2, 166, 192]]
LEG, LEG_PX = [2, 2, 129, 400], 400 / 115
SHIN, HEM = 34, 84                      # art rows of trouser and shoe kept; the row the apron ends at
LAMP = np.array([1.0, 0.86, 0.64])      # the room's light on him


def art(sheet, rect, px):
    """A frame at one sample per art pixel, taken at the pixel's centre."""
    x, y, w, h = rect
    a = sheet[y:y + h, x:x + w]
    r = [min(h - 1, int((i + 0.5) * px)) for i in range(round(h / px))]
    c = [min(w - 1, int((i + 0.5) * px)) for i in range(round(w / px))]
    return a[np.ix_(r, c)].astype(float)


def grade(rgb, k=1.0):
    f = rgb / 255
    lum = (f * [0.3, 0.59, 0.11]).sum(-1, keepdims=True)
    f = np.clip((f - 0.5) * 1.12 + 0.46, 0, 1)                 # the washed-out pass, undone: contrast back
    cold = f[..., 2:3] > f[..., 0:1] + 0.03                    # blue in his hair and mustache is gray
    f = np.where(cold, lum, lum + (f - lum) * 1.15)
    return np.clip(f * LAMP * k * 255, 0, 255)


def solid_of(a):
    f = a[..., :3]
    return (a[..., 3] > 128) & ~((f[..., 1] > f[..., 0] + 5) & (f[..., 1] > f[..., 2] + 5))   # key left at the elbow


busts = np.asarray(Image.open(P(BUSTS)).convert('RGBA'))
legs = np.asarray(Image.open(P(LEGS)).convert('RGBA'))
shin = art(legs, LEG, LEG_PX)[-SHIN:]
on = shin[..., 3] > 128
foot = np.nonzero(on[:6].any(0))[0]                            # his legs at the knee, not his toes
shin[..., :3] = grade(shin[..., :3], 1.35)
cloth = art(busts, BUST[2], PX)[35:41]                         # the pose that shows the apron clear: its own cloth
mid = np.nonzero((cloth[..., 3] > 128).all(0))[0]; mid = int(mid.min() + mid.max()) // 2
cloth = grade(cloth[:, mid - 3:mid + 3, :3])

cells, ox = [], None
for rect in BUST:
    cell = np.zeros((ROWS, COLS, 4))
    # trousers and shoes
    sx = COLS // 2 - (foot.min() + foot.max()) // 2
    part = cell[ROWS - SHIN:, sx:sx + shin.shape[1]]
    keep = on[:, :part.shape[1]]
    part[keep, :3] = shin[:, :part.shape[1], :3][keep]; part[keep, 3] = 255
    # the bust, its rim dark
    src = art(busts, rect, PX)
    solid = solid_of(src)
    pad = np.pad(solid, 1)
    rim = solid & ~(pad[:-2, 1:-1] & pad[2:, 1:-1] & pad[1:-1, :-2] & pad[1:-1, 2:])
    rgb = grade(src[..., :3]); rgb[rim] *= 0.62
    if ox is None:                                             # the busts are already registered: one offset for all
        waist = np.nonzero(solid[45:46].all(0))[0]
        ox = COLS // 2 - (waist.min() + waist.max()) // 2
    for y in range(min(44, src.shape[0])):
        for x in range(src.shape[1]):
            if solid[y, x] and 0 <= x + ox < COLS: cell[y, x + ox] = [*rgb[y, x], 255]
    # the apron carried down in its own cloth, with its own dark edge and hem
    a, b = COLS // 2 - 12, COLS // 2 + 12
    for y in range(35, HEM):
        for x in range(a, b):
            if y < 44 and cell[y, x, 3]: continue
            # shaded round, a fold down each side of the middle, darker away from the lamp
            k = (0.42 if x in (a, b - 1) or y == HEM - 1 else 0.62 if x >= b - 4 or x == a + 1
                 else 0.7 if x in (a + 8, b - 9) and y > 46 else 0.84)
            k *= 0.7 if 43 <= y <= 45 else 1                   # his forearms' shadow
            cell[y, x] = [*(cloth[y % 6, x % 6] * k), 255]
    cells.append(np.repeat(np.repeat(cell.astype(np.uint8), PX, 0), PX, 1))

W, H = COLS * PX, ROWS * PX
sheet = np.zeros((H + 4, len(cells) * (W + 2) + 2, 4), np.uint8)
frames = []
for i, c in enumerate(cells):
    x = 2 + i * (W + 2); sheet[2:2 + H, x:x + W] = c; frames.append([x, 2, W, H])
Image.fromarray(sheet).save(P(OUT))

plate = np.asarray(Image.open(P(PLATE)).convert('RGB')).astype(int).sum(2)


def edge(x, a, b):
    g = int(round(a[1] + (x - a[0]) * (b[1] - a[1]) / (b[0] - a[0])))
    steps = [abs(plate[y + 2, x] - plate[y, x]) for y in range(g - 4, g + 5)]
    return g - 4 + int(np.argmax(steps)) + 1


mask = np.zeros(plate.shape + (4,), np.uint8)
for x in range(1300, 1532):
    mask[edge(x, (1285, 478), (1712, 522)):edge(x, (1205, 565), (1532, 610)), x] = 255
Image.fromarray(mask).save(P(MASK))
print(json.dumps({'frames': frames, 'height': H}))
