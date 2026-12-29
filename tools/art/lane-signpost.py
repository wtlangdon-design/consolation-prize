"""THE WAY INTO THE LANE, SHOWN (errata 403; the first-time player, 2026-12-29: three people send you down the Lane and
its way in is a dark strip at the street's end). No image operation: a post with a lit lantern and a board pointing out
of frame, THE LANE, standing at Main Street's west end, and its light on the mud. The post's wood and the lantern are
the street's own, cut from the plate (the mercantile's porch post and lantern); the words are the exit's name.

It is painted into the two plates, so the lantern burns with the street's others (the motion layer draws on the plate).
What was under it is kept in reference/room-02/lane-under-*.png and put back first, so a second run is the same.

Usage: python3 tools/art/lane-signpost.py
"""
import importlib.util, os, random
import numpy as np
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
P = lambda p: os.path.join(ROOT, p)
spec = importlib.util.spec_from_file_location('lettering', P('tools/art/sign-lettering.py'))
lettering = importlib.util.module_from_spec(spec); spec.loader.exec_module(lettering)
plate = np.asarray(Image.open(P('art/backgrounds/room-02-main-street.png')).convert('RGB')).astype(float)
W, H = 104, 200
POST_X, LAMP, BOARD = 46, (68, 18), (3, 52, 92, 26)            # post's left edge; lantern's corner; the board
rng = random.Random(403)


def post(cell):
    wood = np.concatenate([plate[405:545, 180:192], plate[470:470 + H - 146, 180:192]])
    cell[6:H, POST_X:POST_X + 12, :3] = wood; cell[6:H, POST_X:POST_X + 12, 3] = 255
    cell[2:6, POST_X - 2:POST_X + 14] = [64, 46, 34, 255]                       # its cap
    cell[10:15, POST_X + 12:LAMP[0] + 15] = [58, 42, 32, 255]                   # the arm the lantern hangs from
    cell[14:16, POST_X + 12:LAMP[0] + 15] = [24, 18, 18, 255]


def lantern(cell, lit):
    x0, y0, w, h = 152, 437, 26, 58
    src = plate[y0:y0 + h, x0:x0 + w].copy()
    keep = np.zeros((h, w), bool)
    keep[13:52, 0:26] = True; keep[0:13, 9:15] = True; keep[52:58, 9:15] = True  # the case, its hook, its foot
    keep[13:21, 0:3] = keep[13:21, 22:] = False; keep[49:52, 0:3] = False
    keep[24:, 25:] = False; keep[:24, 0:2] = False
    if not lit: src = src.mean(-1, keepdims=True) * [.62, .66, .78]
    y, x = LAMP[1] - 6, LAMP[0]
    part = cell[y:y + 44, x:x + w]; s, k = src[8:52], keep[8:52]
    part[k, :3] = s[k]; part[k, 3] = 255


def board(cell):
    x, y, w, h = BOARD
    for j in range(h):
        point = int(abs(j - h / 2 + .5) * .75)                                  # cut to a point at the left, where it sends you
        for i in range(point, w):
            grain = (hash((j // 4, (i + (j // 4) * 7) // 16)) % 9) - 4
            edge = j < 2 or j >= h - 2 or i < point + 3 or i >= w - 2
            cell[y + j, x + i] = [*(np.array([112, 80, 52.]) + grain * 3) * (.45 if edge else 1), 255]


def letter(cell):
    im = Image.fromarray(cell[..., :3].clip(0, 255).astype(np.uint8)); px = im.load()
    lettering.paint(px, 'THE LANE', BOARD[0] + 18, BOARD[1] + 8, 2, (226, 208, 160), rng, jitter=6)
    cell[..., :3] = np.asarray(im)


def light(cell):
    ys, xs = np.mgrid[0:H, 0:W]
    d = np.hypot(xs - (LAMP[0] + 12), (ys - (LAMP[1] + 22)) * .8)
    k = .62 + .75 * np.clip(1 - d / 95, 0, 1) ** 1.4
    warm = np.array([1.06, .96, .78])
    lamp = (xs >= LAMP[0]) & (ys >= LAMP[1] - 6) & (ys < LAMP[1] + 40)
    out = cell[..., :3] * (np.round(k * 10) / 10)[..., None] * warm
    cell[..., :3] = np.where(lamp[..., None] & (cell[..., 3:] > 0), cell[..., :3], out)


night = np.zeros((H, W, 4)); post(night); board(night); letter(night); light(night); lantern(night, True)
dawn = np.zeros((H, W, 4)); post(dawn); board(dawn); letter(dawn); lantern(dawn, False)
dawn[..., :3] *= [.58, .64, .74]
LW, LH = 220, 92                                                               # its light on the mud, in four-pixel blocks
pool = np.zeros((LH, LW, 4), np.uint8)
for y in range(LH):
    for x in range(LW):
        bx, by = x // 4 * 4 + 2, y // 4 * 4 + 2
        r = np.hypot((bx - LW / 2) / (LW / 2), (by - LH / 2) / (LH / 2))
        a = max(0, 1 - r) ** 1.3 * 105 * (.72 + .28 * ((hash((bx // 16, by // 4)) % 7) / 6))
        pool[y, x] = [214, 124, 36, int(a)]
BOX = (0, 410, 170, 720)
for name, path, sign, lit in (('night', 'art/backgrounds/room-02-main-street.png', night, True),
                              ('dawn', 'art/backgrounds/room-36-main-street-dawn.png', dawn, False)):
    im = Image.open(P(path)); under = P(f'reference/room-02/lane-under-{name}.png')
    if not os.path.exists(under): im.crop(BOX).save(under)
    q = im.convert('RGBA'); q.paste(Image.open(under).convert('RGBA'), BOX[:2])
    if lit: q.alpha_composite(Image.fromarray(pool).crop((LW // 2 - 52, 0, LW, LH)), (0, 676 - LH))
    q.alpha_composite(Image.fromarray(sign.clip(0, 255).astype(np.uint8)), (0, 622 - H))
    q.convert(im.mode).save(P(path))
