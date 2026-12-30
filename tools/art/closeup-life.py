"""The close-ups' moving parts (errata 417; Tyler, 2026-12-30: "They're still frames that slowly get zoomed in on? Is that
in line with how the close ups were utilized in Monkey Island?", then "Go" to faces that move under a camera that does not).

No picture is generated here. Each part is a small patch over one of the three approved drawings (art/cutaways/*-closeup.png),
made only of that drawing's own cells: a lid is the skin beside the eye, a lash line its own lash, the pen her own hand moved
along the line. Patches are transparent where nothing changes, so the drawing under them is never touched. The drawings are
big cells (Hob ~10.6 px, Thad 10, Winnie ~6.25), and every edit here is a whole number of those cells.

Usage: closeup-life.py   writes art/cutaways/<name>-<part>.png and prints where each is placed.
"""
import os
import cv2
import numpy as np
from PIL import Image
from scipy import ndimage as ndi

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
OUT = os.path.join(ROOT, 'art/cutaways')


def load(name):
    return np.asarray(Image.open(os.path.join(OUT, f'{name}-closeup.png')).convert('RGB')).copy()


def save(name, base, frame, box=None):
    """The changed pixels only, cropped to `box` (or to themselves)."""
    changed = np.abs(frame.astype(int) - base.astype(int)).sum(-1) > 0
    if box is None:
        ys, xs = np.nonzero(changed)
        box = (xs.min(), ys.min(), xs.max() + 1, ys.max() + 1)
    x0, y0, x1, y1 = (int(v) for v in box)
    rgba = np.dstack([frame, np.where(changed, 255, 0).astype(np.uint8)])[y0:y1, x0:x1]
    rgba[rgba[..., 3] == 0] = 0
    Image.fromarray(rgba, 'RGBA').save(os.path.join(OUT, f'{name}.png'), optimize=True)
    print(f'{name}: at [{x0}, {y0}], {x1 - x0} x {y1 - y0}')


def lid(frame, base, box, skin, cell, dim=0.9):
    """An eyelid: the skin measured at `skin` (x, y, w, h) laid over `box` in whole cells, a little darker toward the top."""
    x, y, w, h = box
    sx, sy, sw, sh = skin
    tone = np.median(base[sy:sy + sh, sx:sx + sw].reshape(-1, 3), axis=0)
    rng = np.random.default_rng(x * 7 + y)
    rows, cols = max(1, round(h / cell)), max(1, round(w / cell))
    for r in range(rows):
        for c in range(cols):
            shade = dim * (0.9 + 0.1 * r / max(1, rows - 1)) * (1 + rng.uniform(-0.05, 0.05))
            frame[y + round(r * h / rows):y + round((r + 1) * h / rows), x + round(c * w / cols):x + round((c + 1) * w / cols)] = tone * shade


def lash(frame, box, ink, soft):
    """The lashes, closed: a line one cell deep, softer in its end cells."""
    x, y, w, h = box
    frame[y:y + h, x:x + w] = soft
    frame[y:y + h, x + h:x + w - h] = ink


# ---- HOB: cells of ~10.6 px. Boxes measured on the drawing.
hob = load('hob')
f = hob.copy()
lid(f, hob, (857, 239, 43, 22), (867, 230, 30, 7), 10.6)   # his right eye: the lid down over it
lid(f, hob, (889, 250, 21, 11), (867, 230, 30, 7), 10.6, 0.8)
lash(f, (857, 261, 53, 10), (40, 18, 8), (92, 44, 16))      # and its lashes, at the bottom of it
lid(f, hob, (1007, 261, 54, 21), (1018, 252, 38, 7), 10.6)  # his left eye
lid(f, hob, (996, 272, 11, 10), (1018, 252, 38, 7), 10.6, 0.7)
lash(f, (1007, 282, 64, 11), (40, 18, 8), (92, 44, 16))
save('hob-closeup-blink', hob, f)
# HIS MOUTH, under the moustache: the lower lip and the shadow under it go down, and the dark between shows. The
# moustache itself stays put: each column starts where it ends (measured on the drawing).
for part, drop in (('talk-half', 1), ('talk-open', 2)):
    f = hob.copy()
    d = drop * 11
    for x in range(868, 972):
        start = 444 if x < 900 else 455
        end = 512
        f[start + d:end, x] = hob[start:end - d, x]
        f[start:start + d, x] = (36, 13, 7)
        if x < 868 + 11 or x >= 972 - 11:                   # the corners close
            f[start:start + d, x] = hob[start + 2, x]
        elif drop == 2 and (x < 868 + 22 or x >= 972 - 22):
            f[start + 11:start + d, x] = hob[start + 2, x]
    save(f'hob-closeup-{part}', hob, f)

# ---- WINNIE'S LEDGER (Tyler, 2026-12-30: "Winnie's book looks different in the closeup than the still frame"). In the room
# she writes at her big ledger, open on the counter; the drawing had only a loose sheet and the closed blue book. The open
# ledger is laid here under the sheet, in the drawing's own cells, on the counter's own slope, lit as the counter is lit:
# worn cream pages, their edges, and the brown boards of the one in the room. Her hands, sleeves, pen and sheet stay in front.
CELL = 6.25


def quad(points):
    """From a point on the counter to (across, toward her) in the quad's own 0-1 square."""
    src = np.array(points, np.float32)
    return cv2.getPerspectiveTransform(src, np.array([[0, 0], [1, 0], [1, 1], [0, 1]], np.float32))


def ledger(drawing):
    out = drawing.copy()
    h, w = drawing.shape[:2]
    rgb = drawing.astype(int)
    skin = (rgb[..., 0] > 95) & (rgb[..., 0] - rgb[..., 2] > 55)
    skin[:, 1200:] = skin[:, :745] = False
    skin[772:] = False
    skin = ndi.binary_dilation(ndi.binary_opening(skin, iterations=3), iterations=4)
    sheet = np.zeros((h, w), np.uint8)
    cv2.fillPoly(sheet, [np.array([[780, 688], [860, 692], [1000, 716], [1092, 732], [1018, 846], [645, 806]])], 1)
    front = skin | (sheet > 0)
    pages = quad([[586, 782], [1226, 848], [1296, 724], [708, 676]])     # near left, near right, far right, far left
    boards = quad([[570, 792], [1238, 862], [1314, 722], [700, 668]])
    at = lambda m, x, y: (lambda v: (v[0] / v[2], v[1] / v[2]))(m @ np.array([x, y, 1.0]))
    rng = np.random.default_rng(5)
    for row in range(int(690 / CELL), int(np.ceil(h / CELL))):
        for col in range(int(530 / CELL), int(1300 / CELL)):
            y0, y1, x0, x1 = round(row * CELL), min(h, round((row + 1) * CELL)), round(col * CELL), round((col + 1) * CELL)
            cx, cy = (x0 + x1) / 2, (y0 + y1) / 2
            light = float(np.clip(1.0 - (cx - 640) / 1050, 0.42, 1.0)) * (1 + rng.uniform(-0.05, 0.05))
            u, v = at(pages, cx, cy)
            below = at(pages, cx, cy - 2.2 * CELL)[1]
            bu, bv = at(boards, cx, cy)
            if 0 <= u <= 1 and 0 <= v <= 1:
                tone = np.array([204.0, 160.0, 106.0])
                gutter = abs(u - 0.5)
                if gutter < 0.012: tone = np.array([52.0, 34.0, 18.0])
                elif gutter < 0.045: tone = tone * (0.55 + 8 * (gutter - 0.012))                  # the pages turning down into the spine
                else:
                    line, along = (v * 11) % 1, u * 60
                    inked = line < 0.42 and 0.08 < v < 0.93 and 0.05 < (u * 2) % 1 < 0.92 and (int(along) * 7 + int(v * 11) * 5) % 11 < 7
                    if inked: tone = tone * 0.7
                    if u > 0.965 or u < 0.035: tone = tone * 0.86
            elif 0 <= u <= 1 and v < 0 and below >= 0:                 # the edges of the pages, toward us
                tone = np.array([116.0, 88.0, 54.0]) * (0.8 if row % 2 else 1.0)
                if abs(u - 0.5) < 0.02: tone = tone * 0.5
            elif 0 <= bu <= 1 and -0.04 <= bv <= 1:
                tone = np.array([92.0, 50.0, 24.0])
            elif -0.02 <= bu <= 1.03 and -0.2 <= bv <= 1.02:
                out[y0:y1, x0:x1] = np.where(front[y0:y1, x0:x1, None], out[y0:y1, x0:x1], out[y0:y1, x0:x1] * 0.55)
                continue
            else:
                continue
            # The shade of her hands and of the sheet, just past their edges.
            near = front[max(0, y0 - 14):y1, max(0, x0 - 10):x1].any()
            block = (tone * light * (0.78 if near else 1.0)).astype(np.uint8)
            keep = front[y0:y1, x0:x1, None]
            sleeve = cy < 725 and (rgb[y0:y1, x0:x1, 0] - rgb[y0:y1, x0:x1, 2]).mean() < 7    # grey, where the wood is brown
            if not sleeve:
                out[y0:y1, x0:x1] = np.where(keep, out[y0:y1, x0:x1], block)
    return out


drawing = np.asarray(Image.open(os.path.join(ROOT, 'art/staging/closeup-winnie/closeup-op-2.png')).convert('RGB'))
Image.fromarray(ledger(drawing)).save(os.path.join(OUT, 'winnie-closeup.png'), optimize=True)

# ---- WINNIE: cells of ~6.25 px. She is already looking down; a blink is the iris covered and the lashes a cell lower.
winnie = load('winnie')
f = winnie.copy()
for x, w in ((933, 26), (1003, 38)):
    lid(f, winnie, (x, 272, w, 13), (946, 266, 10, 5) if x < 1000 else (1016, 266, 10, 5), 6.25, 0.95)
    lash(f, (x, 285, w, 6), (30, 14, 6), (96, 50, 18))
save('winnie-closeup-blink', winnie, f)
# HER HAND, WRITING. The hand and the pen, cut from the drawing and set down again a few cells along the line. What they
# uncover is filled from just beside it on the same row.
H, W = winnie.shape[:2]
hand = np.zeros((H, W), bool)
x0, y0, x1, y1 = 752, 612, 858, 720
r, g, b = (winnie[y0:y1, x0:x1, i].astype(int) for i in range(3))
hand[y0:y1, x0:x1] = (r > 95) & (r - b > 55)
hand = ndi.binary_opening(ndi.binary_closing(hand, iterations=3), iterations=3)      # both sides of the pen
hand = ndi.binary_dilation(ndi.binary_fill_holes(hand), iterations=4)
hand[717:] = False
# The pen: from its gold cap to its nib, a slanted band.
yy, xx = np.mgrid[0:H, 0:W]
line = 772 + (yy - 545) * (860 - 778) / (745 - 545)
hand |= (yy >= 538) & (yy < 750) & (xx > line - 9) & (xx < line + 15)
STEPS = [(0, 0), (6, -6), (6, 0), (12, 0), (12, -6), (18, 0), (18, -6)]
box = (740, 530, 900, 762)
# What is behind the hand, as far as a few cells: carried in from its edges, then set back into the drawing's own cells.
behind = winnie.copy()
small = cv2.resize(winnie[500:780, 700:940], (38, 45), interpolation=cv2.INTER_AREA)
hole = cv2.resize((ndi.binary_dilation(hand, iterations=4)[500:780, 700:940] * 255).astype(np.uint8), (38, 45), interpolation=cv2.INTER_AREA) > 20
blank = small.copy()
for cy in range(45):
    for cx in np.nonzero(hole[cy])[0]:
        left = cx
        while hole[cy, left]:
            left -= 1
        right = cx
        while hole[cy, right]:
            right += 1
        # Mirrored about the nearer side, so her sleeve's own weave carries on under the pen.
        source = left - (cx - left - 1) % 4 if cx - left <= right - cx + 3 else right + (right - cx - 1) % 4
        small[cy, cx] = blank[cy, source] if not hole[cy, source] else blank[cy, left]
small[:35][hole[:35]] = small[:35][hole[:35]] * 0.72        # in the pen's shadow, on her sleeve
behind[500:780, 700:940] = cv2.resize(small, (240, 280), interpolation=cv2.INTER_NEAREST)
for index, (dx, dy) in enumerate(STEPS):
    if (dx, dy) == (0, 0):
        continue
    f = winnie.copy()
    f[hand] = behind[hand]
    ys, xs = np.nonzero(hand)
    # The pen turns about its cap: the cap stays where it is, and the hand and the nib go the whole way.
    lean = np.clip((ys - 540) / 90, 0, 1)
    f[ys + np.round(dy * lean / 6).astype(int) * 6, xs + np.round(dx * lean / 6).astype(int) * 6] = winnie[ys, xs]
    save(f'winnie-closeup-write-{index}', winnie, f, box)

# ---- THAD: cells of 10 px.
thad = load('thad')
f = thad.copy()
lid(f, thad, (930, 149, 51, 31), (930, 139, 20, 28), 10, 0.92)
lid(f, thad, (950, 139, 31, 10), (930, 139, 20, 28), 10, 0.72)
lash(f, (930, 180, 51, 10), (34, 16, 6), (92, 46, 14))
save('thad-closeup-blink', thad, f)
# THE GOLD. Every bright cell of the seam belongs to one of six frames, and in its own frame it catches the light.
hsv = np.asarray(Image.fromarray(thad).convert('HSV')).astype(int)
gold = (hsv[..., 0] > 18) & (hsv[..., 0] < 40) & (hsv[..., 1] > 120) & (hsv[..., 2] > 120)
gold[:, :1330] = False
rng = np.random.default_rng(417)
cells = [(cy, cx) for cy in range(0, H // 10) for cx in range(133, W // 10) if gold[cy * 10:cy * 10 + 10, cx * 10:cx * 10 + 10].mean() > 0.6]
rng.shuffle(cells)
box = (min(c for _, c in cells) * 10, 0, max(c for _, c in cells) * 10 + 10, H)
for index in range(6):
    f = thad.copy()
    for k, (cy, cx) in enumerate(cells):
        s = np.s_[cy * 10:cy * 10 + 10, cx * 10:cx * 10 + 10]
        if k % 6 == index and k % 3 != 2:
            glint = np.array([255, 236, 150]) if k % 12 == index else np.array([255, 204, 84])
            f[s] = (thad[s] * 0.35 + glint * 0.65).astype(np.uint8)
        elif (k + 3) % 6 == index:
            f[s] = (thad[s] * 0.72).astype(np.uint8)
    save(f'thad-closeup-gold-{index}', thad, f, box)
