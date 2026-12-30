"""THE PANEL IS A PIECE OF FURNITURE (errata 407; Tyler, 2026-12-29: "Is there anything that would elevate the look of the
game?", and of the wood and brass, "Go"). No image operation: drawn here, block by block, on the play area's own 4-pixel grain.

The panel was flat boxes on flat brown, on screen for the whole game under fifty painted rooms. It is now a bar top: planks,
a brass rail along the room's bottom edge, a let-in plate for every verb and a dark well for every thing Thad carries. All
the geometry is read from content/ui/panel.json, so the picture and the hit boxes cannot disagree; no word is painted.

Writes art/ui/panel.png and the `skin` rects in content/ui/panel.json:
  base    the panel, 1920 x 216
  plain   the same bar with nothing on it: under a conversation's choices
  verb    a verb's plate when it is the one chosen
  well    a well when what is in it is in his hand
  shrink  the corner button when the game fills the screen (base shows it growing)
"""
import json
import os

import numpy as np
from PIL import Image
from scipy import ndimage as ndi

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
P = os.path.join(ROOT, 'content/ui/panel.json')
panel = json.load(open(P))
B, W, H, TOP = 4, 1920, 216, 864
rng = np.random.default_rng(1858)
gw, gh = W // B, H // B


def wood(tone, planks=18, cuts=((0, 306), (1, 96), (2, 402))):
    """Planks lying along the bar: a long grain, a knot here and there, a dark seam with a lit lower lip."""
    img = np.zeros((gh, gw, 3))
    grain = ndi.gaussian_filter(rng.random((gh * 3, gw + 400)), (0.5, 15))
    grain = (grain - grain.min()) / (grain.max() - grain.min())
    fine = ndi.gaussian_filter(rng.random((gh, gw)), (0.3, 3))
    fine = (fine - fine.min()) / (fine.max() - fine.min())
    for y in range(gh):
        p = y // planks
        shade = 0.92 + 0.10 * ((p * 37) % 5) / 4
        row = grain[y + p * gh % (2 * gh), (p * 131) % 390:(p * 131) % 390 + gw]
        v = shade * (0.68 + 0.42 * np.floor(row * 7) / 7 + 0.10 * np.floor(fine[y] * 4) / 4)
        if y % planks == 0:
            v = v * 0.42
        elif y % planks == 1:
            v = v * 1.22
        img[y] = v[:, None] * np.array(tone)
    for p, cut in cuts:                                   # where one board ends and the next begins
        a, b = p * planks + 1, min(gh, (p + 1) * planks)
        img[a:b, cut] *= 0.45
        img[a:b, cut + 1] *= 1.18
    return img


def rect(img, x0, y0, x1, y1, colour):
    img[max(0, y0):y1, max(0, x0):x1] = colour


def let_in(img, x0, y0, x1, y1, fill, lip, dark, glow=None):
    """A plate set into the wood: dark above and to the left, a lit lip below and to the right."""
    rect(img, x0 - 1, y0 - 1, x1 + 1, y1 + 1, dark)
    rect(img, x0, y1, x1 + 1, y1 + 1, lip)
    rect(img, x1, y0, x1 + 1, y1 + 1, lip)
    rect(img, x0, y0, x1, y1, fill)
    if glow is not None:
        rect(img, x0, y0, x1, y0 + 1, glow)


def grained(img, x0, y0, x1, y1, amount):
    n = np.floor(ndi.gaussian_filter(rng.random((y1 - y0, x1 - x0)), (0.4, 6)) * 40) % 3 - 1
    img[y0:y1, x0:x1] *= (1 + amount * n)[..., None]


BRASS = [(66, 40, 18), (232, 186, 104), (196, 142, 66), (140, 94, 40), (74, 46, 20), (16, 10, 7)]


def rail(img):
    rows = [(20, 12, 8), *BRASS[1:4], BRASS[4], BRASS[5]]
    for y, c in enumerate(rows[:4]):
        img[y] = c
    img[4] = np.array(img[4]) * 0.35
    img[5] = np.array(img[5]) * 0.7
    for x in range(14, gw, 60):                                                    # the pins that hold it down
        rect(img, x, 1, x + 3, 4, (96, 60, 26))
        rect(img, x, 1, x + 2, 2, (250, 220, 150))


FILL, LIP, DARK = (34, 22, 15), (112, 76, 44), (15, 9, 6)
WELL, WELL_LIP = (22, 15, 11), (104, 70, 41)


def cells(rect_px):
    x, y, w, h = rect_px
    return x // B, (y - TOP) // B, (x + w) // B, (y - TOP + h) // B


def corners(img, box, grow, colour):
    """Four brackets: outward to fill the screen, inward to come back."""
    x0, y0, x1, y1 = box
    cx, cy = (x0 + x1) // 2, (y0 + y1) // 2
    a, b = (4, 3) if grow else (2, 2)
    for sx in (-1, 1):
        for sy in (-1, 1):
            px, py = cx + sx * a - (sx > 0), cy + sy * b - (sy > 0)
            for k in range(3):
                d = -k if grow else k
                img[py, px + sx * d] = colour
                if k < 2:
                    img[py + sy * d, px] = colour



def geometry(p):
    """What the picture was drawn from; tests/panel-skin.test.ts holds it to what the file says now."""
    v, i = p['verbs'], p['inventory']
    return {'cols': v['cols'], 'rows': v['rows'], 'verb': [v['width'], v['height']],
            'tray': [i['x'], i['y'], i['cols'], i['rows'], *i['cell']],
            'up': i['arrows']['up'], 'down': i['arrows']['down'], 'fullscreen': p['fullscreenButton']['rect']}


verbs, inv = panel['verbs'], panel['inventory']
base = wood((66, 42, 27))
rail(base)
plain = wood((40, 26, 18), cuts=((0, 446), (1, 426), (2, 440)))        # the choices are written on it: no joint under a word
rail(plain)
# ONE PANEL FOR ALL OF THEM, as the tray is one tray (Tyler, 2026-12-29, errata 408)
vx, vy = verbs['cols'][0], verbs['rows'][0] - 4
x0, y0, x1, y1 = cells((vx, vy, verbs['cols'][-1] + verbs['width'] - vx, verbs['rows'][-1] + verbs['height'] + 4 - vy))
let_in(base, x0, y0, x1, y1, FILL, LIP, DARK)
grained(base, x0, y0, x1, y1, 0.06)
cw, ch = inv['cell']
# ONE OPEN TRAY, not a box for each thing (Tyler, 2026-12-29, errata 408)
x0, y0, x1, y1 = cells((inv['x'], inv['y'], inv['cols'] * cw, inv['rows'] * ch))
let_in(base, x0, y0, x1, y1, WELL, WELL_LIP, DARK)
rect(base, x0, y0, x1, y0 + 2, (14, 9, 7))                                         # the shade of its own edge
rect(base, x0, y0, x0 + 1, y1, (14, 9, 7))
for r in (inv['arrows']['up'], inv['arrows']['down'], panel['fullscreenButton']['rect']):
    x0, y0, x1, y1 = cells(r)
    let_in(base, x0, y0, x1, y1, FILL, LIP, DARK)
full = cells(panel['fullscreenButton']['rect'])
corners(base, full, True, (214, 170, 104))

vw, vh = verbs['width'] // B, verbs['height'] // B
active = np.zeros((vh, vw, 3))
active[:] = (122, 82, 38)
active[0] = (222, 172, 92)
active[-1] = (78, 50, 24)
grained(active, 0, 0, vw, vh, 0.05)
held = np.zeros((ch // B - 2, cw // B - 2, 3))
held[:] = (74, 48, 25)
held[0] = held[-1] = (222, 172, 92)
held[:, 0] = held[:, -1] = (222, 172, 92)
fw, fh = full[2] - full[0], full[3] - full[1]
shrink = np.zeros((fh, fw, 3))
shrink[:] = FILL
corners(shrink, (0, 0, fw, fh), False, (214, 170, 104))

out = np.zeros((2 * gh + 1 + max(vh, held.shape[0], fh), gw, 3))
out[0:gh], out[gh:2 * gh] = base, plain
y = 2 * gh + 1
at = {'base': (0, 0, gw, gh), 'plain': (0, gh, gw, gh)}
x = 0
for name, cell in (('verb', active), ('well', held), ('shrink', shrink)):
    h, w = cell.shape[:2]
    out[y:y + h, x:x + w] = cell
    at[name] = (x, y, w, h)
    x += w + 1
img = np.repeat(np.repeat(np.clip(out, 0, 255).astype(np.uint8), B, 0), B, 1)
Image.fromarray(img).save(os.path.join(ROOT, 'art/ui/panel.png'), optimize=True)
panel['skin'].update({k: [int(v * B) for v in r] for k, r in at.items()})
panel['skin']['drawnFrom'] = geometry(panel)
json.dump(panel, open(P, 'w'), ensure_ascii=False, indent=2)
open(P, 'a').write('\n')
print(img.shape, panel['skin'])
