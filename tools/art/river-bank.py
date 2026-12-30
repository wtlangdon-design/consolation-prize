"""THE NEAR BANK AT FIDDLER'S GULCH (errata 413). No image operation.

The mud met the river on a straight line down column 850, two pictures side by side. The edge now wanders as a bank does:
the water runs into the mud in places and the mud out into the water, each made of its own neighbour's pixels; the mud is
wet and dark along it, the water breaks pale against it, and stones already lying in this plate lie on it.

    python3 tools/art/river-bank.py <out.png>
"""
import os
import sys

import numpy as np
from PIL import Image
from scipy import ndimage as ndi

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
src = np.asarray(Image.open(os.path.join(ROOT, 'art/staging/river-bank/original.png')).convert('RGB')).astype(float)
H, W = src.shape[:2]
OLD, TOP, G = 856, 476, 4
rng = np.random.default_rng(53)
ys = np.arange(H)
# the edge: from the last stones of the upper bank out to the lower left, in long bends with small ones on them
knots = [(476, 852), (520, 838), (566, 872), (612, 884), (660, 850), (706, 806), (752, 790), (800, 762), (864, 700)]
edge = np.interp(ys, *zip(*knots))
jag = np.repeat(rng.integers(-2, 3, H // 8 + 1), 8)[:H] * G
edge = np.round((edge + jag) / G) * G
out = src.copy()
for y in range(TOP, H):
    e = int(edge[y])
    if e < OLD:                                                   # water where the mud was: the river a little further along
        n = OLD - e + 30
        out[y, e:OLD + 30] = src[y, OLD + 34:OLD + 34 + n]
        fade = np.repeat(rng.random(16), G)[:64] < np.linspace(0, 1, 64)        # no second seam where the borrowed water ends
        out[y, OLD + 30:OLD + 94] = np.where(fade[:, None], src[y, OLD + 30:OLD + 94], src[y, OLD + 34 + n:OLD + 98 + n])
    else:                                                         # mud where the water was
        n = e - OLD + 30
        out[y, OLD - 30:e] = src[y, OLD - 34 - n:OLD - 34]
x = np.arange(W)[None, :]
off = x - edge[:, None]
band = ys[:, None] >= TOP
tooth = np.repeat(np.repeat(rng.random((H // G + 1, W // G + 1)), G, 0), G, 1)[:H, :W]
out[band & (off < 0) & (off >= -8)] *= 0.50                        # the cut of the bank
out[band & (off < -8) & (off >= -28) & (tooth < 0.8)] *= 0.74      # wet mud
out[band & (off < -28) & (off >= -44) & (tooth < 0.4)] *= 0.84
foam = band & (off >= 0) & (off < 8) & (tooth < 0.5)
out[foam] = out[foam] * 0.45 + np.array([186, 168, 138]) * 0.55
out[band & (off >= 8) & (off < 20) & (tooth < 0.5)] *= 0.82         # its own shade on the water

# the stones, cut from this plate: (x, y, w, h) and the ground they lie on
STONES = [(776, 766, 66, 36), (798, 672, 42, 26), (770, 458, 44, 32), (810, 488, 40, 28)]
cut = []
for x0, y0, w, h in STONES:
    piece = src[y0:y0 + h, x0:x0 + w]
    yy, xx = np.mgrid[0:h, 0:w]
    round_ = ((xx - w / 2 + .5) / (w / 2)) ** 2 + ((yy - h / 2 + .5) / (h / 2)) ** 2 < 0.92
    cut.append((piece, round_))
# the stones that stood in the old edge's way go first, under the new water
PLACE = [(500, 1, -6), (530, 2, 4), (594, 0, 2), (612, 3, -26), (668, 2, 6), (740, 0, -4), (764, 3, 22), (842, 1, -12)]
for n, (y, which, dx) in enumerate(PLACE):
    piece, shape = cut[which]
    if n % 2:
        piece, shape = piece[:, ::-1], shape[:, ::-1]
    h, w = shape.shape
    top, left = y // G * G - h // 2, int(edge[y]) + dx - w // 2
    here = out[top:min(H, top + h), left:left + w]
    m = shape[:here.shape[0]]
    here[m] = piece[:here.shape[0]][m]
    foot = slice(min(H, top + h), min(H, top + h + 4))
    out[foot, left + 6:left + w - 6] *= 0.7
Image.fromarray(np.clip(out + 0.5, 0, 255).astype(np.uint8)).save(sys.argv[1])
