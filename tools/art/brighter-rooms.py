"""THREE MURKY ROOMS, LIT (errata 410; Tyler, 2026-12-29: "Go", to brightening the schoolhouse, the archive and the empty
storefront). No image operation: the light that is painted in each room is made to reach further, on the same drawing.

Each pixel is multiplied, never blended with a colour: a room-wide lift, and the room's own light (its lamp, its window)
falling off from where it is painted, in that light's colour. An outline that is nearly black stays nearly black, so
nothing goes to fog; what is already bright is not raised. The falling-off is in four-pixel squares and flat steps,
dithered, as the shadows on the floor are (engine/render/Grounding.ts): nothing is smoothed.

The plates as they were are in art/staging/brighter-rooms/, ungraded; this always starts from those. A room with a colour
of its own (reference/room-grades.json) is lit under it: the lit plate becomes room-grade.py's original, and that tool
makes the one the game shows. Run it after this.

    python3 tools/art/brighter-rooms.py [--write] && python3 tools/art/room-grade.py
"""
import os
import sys

import numpy as np
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
GRAIN, STEP = 4, 0.06
BAYER = np.array([[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]]) / 16
ROOMS = {
    # the lamp by the door; the far stacks stay the darkest thing in the room (doc 08)
    'room-08-archive': dict(lift=1.42, lights=[((395, 265), (1350, 1050), 0.75, (1.0, 0.80, 0.55))]),
    # daylight through the boards, and where it lands on the floor
    'room-40-empty-storefront': dict(lift=1.38, lights=[((470, 260), (950, 700), 0.55, (1.0, 0.90, 0.72)),
                                                       ((760, 720), (900, 330), 0.60, (1.0, 0.88, 0.68))]),
    # the night at the window, and the floor it falls across
    'room-41-schoolhouse': dict(lift=1.40, lights=[((630, 220), (900, 620), 0.50, (0.78, 0.90, 1.0)),
                                                  ((860, 760), (1150, 380), 0.45, (0.92, 0.94, 1.0))]),
}


def stepped(gain):
    h, w = gain.shape
    t = np.tile(BAYER, (h // 4 + 1, w // 4 + 1))[:h, :w]
    return np.floor(gain / STEP + t) * STEP


def lit(name, lift, lights):
    src = np.asarray(Image.open(os.path.join(ROOT, 'art/staging/brighter-rooms', name + '.png')).convert('RGB')).astype(float)
    h, w = src.shape[:2]
    rows, cols = -(-h // GRAIN), -(-w // GRAIN)
    y, x = np.mgrid[0:rows, 0:cols] * GRAIN + GRAIN / 2
    gain = np.full((rows, cols, 3), lift)
    for (cx, cy), (rx, ry), amount, colour in lights:
        near = np.clip(1 - np.hypot((x - cx) / rx, (y - cy) / ry), 0, 1) ** 1.2
        for k in range(3):
            gain[..., k] += stepped(near * amount) * colour[k]
    gain = np.repeat(np.repeat(gain, GRAIN, 0), GRAIN, 1)[:h, :w]
    lum = src @ np.array([0.299, 0.587, 0.114])
    keep = np.clip((lum - 5) / 14, 0, 1) * np.clip((165 - lum) / 90, 0, 1)
    out = src * (1 + (gain - 1) * keep[..., None])
    return np.clip(out + 0.5, 0, 255).astype(np.uint8)


for name, how in ROOMS.items():
    out = lit(name, **how)
    was = np.asarray(Image.open(os.path.join(ROOT, 'art/staging/brighter-rooms', name + '.png')).convert('RGB'))
    print(name, 'mean', round(float(was.mean()), 1), '->', round(float(out.mean()), 1))
    kept = os.path.join(ROOT, 'reference/room-grade/originals', f'art__backgrounds__{name}.png')
    home = kept if os.path.exists(kept) else os.path.join(ROOT, 'art/backgrounds', name + '.png')
    Image.fromarray(out).save(home if '--write' in sys.argv else f'/tmp/{name}.png')
