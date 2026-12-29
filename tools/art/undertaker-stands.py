"""THE UNDERTAKER STANDS BEHIND HIS TABLE (errata 401; Tyler, 2026-12-29: "The undertaker here has no legs and looks
small and super ghostly"). No image operation: his own waist-up frames, his apron's skirt, trousers and shoes from
the first full-length drawing of him, and the whole of him lit by the room's lamp. Built in art pixels, four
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
BUSTS, LEGS = 'art/actors/room-13-undertaker-master.png', 'art/staging/room-13/undertaker-01/sheet.png'
PLATE, OUT = 'art/backgrounds/room-13-undertakers.png', 'art/actors/room-13-undertaker-standing.png'
MASK = 'art/masks/room-13-plane-1.png'
PX = 4                                  # plate pixels to an art pixel
ROWS, COLS = 114, 42                    # a man of 456: the room's man is 462
BUST = [[2, 2, 166, 192], [170, 2, 166, 192], [338, 2, 166, 192], [506, 2, 166, 192], [674, 2, 166, 192]]
TOP, HEM = 42, 84                       # the rows his lower half starts at, and his trousers below the apron
WHOLE_X, SKIRT = 300, (65, 82)           # the first figure of the sheet, and the rows of its apron below the hands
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
# HIS LOWER HALF, from the first full-length drawing of him: skirt of the apron below his hands, trousers and shoes.
im = legs.astype(float)[:, :WHOLE_X]
key = (im[..., 0] > im[..., 1] + 70) & (im[..., 2] > im[..., 1] + 70)
ys, xs = np.nonzero(~key)
im[..., 3] = np.where(key, 0, 255); im[key, :3] = 0
one = im[ys.min():ys.max() + 1, xs.min():xs.max() + 1]
size = (round(one.shape[1] * ROWS / one.shape[0]), ROWS)
rgbx = [np.asarray(Image.fromarray(one[..., c].astype(np.float32)).resize(size, Image.BOX)) for c in range(4)]
full = np.stack([np.where(rgbx[3] > 0, rgbx[c] / np.maximum(rgbx[3], 1) * 255, 0) for c in range(3)] + [rgbx[3]], -1)
if os.environ.get('SHOW'): Image.fromarray(full.clip(0, 255).astype(np.uint8)).resize((size[0] * 8, ROWS * 8), 0).save(os.environ['SHOW'])
skirt = full[SKIRT[0]:SKIRT[1]].copy()
bib = art(busts, BUST[2], PX)[34:42, 14:24]                    # the bib's own cloth, nothing else: the skirt takes its color
on = bib[..., 3] > 128
cloth = (skirt[..., 0] > 110) & (skirt[..., 3] > 128)
for _ in range(6):                                             # matched as the eye sees it, after the room's light
    skirt[cloth, :3] *= np.median(grade(bib[on][:, :3]), 0) / np.median(grade(skirt[cloth][:, :3]), 0)
hidden = np.repeat(skirt[-1:], HEM - TOP - len(skirt), 0)       # behind the table: never seen
LOWER = np.concatenate([skirt, hidden, full[HEM:]])
cols = np.nonzero(cloth.any(0))[0]; MID = int(cols.min() + cols.max() + 1) // 2

UNDER = lambda y: np.array([0.66, 0.78, 0.95]) if y >= HEM else 1.0   # the lamp does not reach under the table
cells, ox = [], None
for rect in BUST:
    cell = np.zeros((ROWS, COLS, 4))
    src = art(busts, rect, PX)
    solid = solid_of(src)
    if ox is None:                                             # the busts are already registered: one offset for all
        waist = np.nonzero(solid[45:46].all(0))[0]
        ox = COLS // 2 - (waist.min() + waist.max()) // 2
    # his own lower half, then the bust over it
    for y, row in enumerate(LOWER):
        for x in range(row.shape[0]):
            if row[x, 3] > 128: cell[TOP + y, x + COLS // 2 - MID] = [*grade(row[None, x, :3])[0] * UNDER(TOP + y), 255]
    rgb = grade(src[..., :3])
    low = np.nonzero(solid[43])[0]                             # no wider than his waist where it starts, then out
    for y in range(TOP, TOP + 8):
        out = max(0, y - 43) // 2
        cell[y, :max(0, low.min() + ox - out)] = 0; cell[y, low.max() + ox + out + 1:] = 0
    for y in range(46):
        for x in range(src.shape[1]):
            if solid[y, x] and 0 <= x + ox < COLS: cell[y, x + ox] = [*rgb[y, x], 255]
    # one dark outline where he meets the room
    solid = cell[..., 3] > 128
    pad = np.pad(solid, 1)
    rim = solid & ~(pad[:-2, 1:-1] & pad[2:, 1:-1] & pad[1:-1, :-2] & pad[1:-1, 2:])
    rim[84:] = False
    cell[rim, :3] *= 0.62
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
