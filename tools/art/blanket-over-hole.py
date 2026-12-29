"""THE BLANKET OVER THE HOLE (errata 403; the first-time player, 2026-12-29: the blanket that solves the raccoon was
never seen). No image operation. Three frames added to the raccoon's sheet, in the blanket's own red and cream as
Thad holds it up (thad-blanket-back): the blanket hung over the hole; his nose out under its hem; him sat in front of
it, looking at Thad. Drawn on the raccoon's own grid of art pixels.

Usage: python3 tools/art/blanket-over-hole.py    rewrites art/actors/room-23-raccoon.png below its first rows, prints the frames
"""
import json, os
import numpy as np
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
SHEET = os.path.join(ROOT, 'art/actors/room-23-raccoon.png')
ROOM = json.load(open(os.path.join(ROOT, 'content/rooms/prosperity.json')))
B = ROOM['walkBoxes'][0]['scaleMode']['farHeight'] / 115       # an art pixel, in plate pixels
KEPT = 84                                                      # the rows of the sheet as it was
ROWS, COLS = 81, 106
RED, CREAM = np.array([122, 44, 42.]), np.array([146, 122, 98.])

sheet = np.asarray(Image.open(SHEET).convert('RGBA'))[:KEPT]


def art(rect):
    x, y, w, h = rect
    a = sheet[y:y + h, x:x + w]
    r, c = round(h / B), round(w / B)
    return a[np.ix_([min(h - 1, int((i + .5) * h / r)) for i in range(r)], [min(w - 1, int((i + .5) * w / c)) for i in range(c)])]


def cloth():
    out = np.zeros((ROWS, COLS, 4))
    for x in range(COLS):
        u = (x - COLS / 2) / (COLS / 2)                        # -1 at the left edge, 1 at the right
        top = 3 + 5 * (1 - (u / .86) ** 2) if abs(u) < .86 else None      # it sags between the two corners it hangs by
        if top is None: continue
        hem = ROWS - 4 + 1.6 * np.sin(x * .42) + 2.5 * abs(u)
        for y in range(int(top), min(ROWS, int(hem))):
            v = (y - top) / (ROWS - top)
            side = .78 + .08 * v                               # it widens a little as it falls
            if abs(u) > side: continue
            band = (y - top - 3 * np.sin(x * .13) * v) % 13     # broad red, narrow cream, bent by the folds
            color = CREAM if 8 <= band < 11.5 else RED
            fold = np.sin(x * .42 + 1.2 * u * v) * (.35 + .65 * v)       # folds deepen toward the hem
            over = 1 - .16 * max(0, 1 - ((x - COLS / 2) ** 2 + (y - 36) ** 2 * 1.3) / 700)   # it goes in where the hole is
            k = (.8 + .2 * fold) * over * (1.08 - .3 * v)
            out[y, x] = [*(color * np.round(k * 9) / 9), 255]
    solid = out[..., 3] > 0
    pad = np.pad(solid, 1)
    rim = solid & ~(pad[:-2, 1:-1] & pad[2:, 1:-1] & pad[1:-1, :-2] & pad[1:-1, 2:])
    out[rim, :3] *= .42
    return out


def put(under, top, x, y, rows=None):
    for j in range(rows or top.shape[0]):
        for i in range(top.shape[1]):
            if top[j, i, 3] > 128 and 0 <= y + j < ROWS and 0 <= x + i < COLS: under[y + j, x + i] = top[j, i]


hung = cloth()
look, rest = art([184, 2, 74, 80]), art([7, 2, 75, 80])
nose = hung.copy()
hx = COLS // 2 - look.shape[1] // 2
for x in range(COLS):                                         # the hem lifted in an arch over him
    lift = 11 * (1 - ((x - COLS // 2 + 1) / 13) ** 2)
    for y in range(int(ROWS - lift) if lift > 0 else ROWS, ROWS):
        if nose[y, x, 3]: nose[y, x] = [8, 8, 14, 255] if y > ROWS - lift + 1 else [*RED * .4, 255]
put(nose, rest, hx, ROWS - 10, 10)                             # his head, down to the chin, under the lifted hem
sat = hung.copy(); put(sat, look, hx, ROWS - look.shape[0])

H, W = round(ROWS * B), round(COLS * B)
ry = [int((i + .5) * ROWS / H) for i in range(H)]; rx = [int((i + .5) * COLS / W) for i in range(W)]
out = np.zeros((KEPT + H + 2, max(sheet.shape[1], 3 * (W + 2) + 2), 4), np.uint8)
out[:KEPT, :sheet.shape[1]] = sheet
frames = []
for n, cell in enumerate((hung, nose, sat)):
    x = 2 + n * (W + 2); out[KEPT:KEPT + H, x:x + W] = cell.astype(np.uint8)[np.ix_(ry, rx)]; frames.append([x, KEPT, W, H])
Image.fromarray(out).save(SHEET)
print(json.dumps(frames))
if os.environ.get('SHOW'):
    p = Image.open(os.path.join(ROOT, ROOM['background'])).convert('RGBA'); o = Image.new('RGB', (1500, 460))
    for n, (x, y, w, h) in enumerate(frames):
        q = p.copy(); f = Image.fromarray(out[y:y + h, x:x + w]); q.alpha_composite(f, (1180 - w // 2, 482 - h)); o.paste(q.convert('RGB').crop((940, 180, 1440, 640)), (n * 500, 0))
    o.save(os.environ['SHOW'])
