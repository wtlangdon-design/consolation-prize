"""MAIN STREET AT DAWN, FROM THE NIGHT STREET (errata 411). No image operation.

The shapes are the night street's own; the colours are the small first-light picture's (room-36 operation 1,
art/staging/room-36/dawn-01/source.png), which relit the whole street. What went wrong before was the arithmetic between
them: night times a ratio keeps the night's lamps, and they came out as green lanterns and orange pools on the mud.

  1. THE NIGHT'S LIGHT IS TAKEN OFF. Every pixel is kept as how much lighter or darker it is than its own neighbours, so
     a board is a board and a lamp's pool is nothing. A lit pane is put out: dark glass.
  2. THE MORNING'S COLOUR IS PUT ON, from the small picture, blurred past its own drawing.
  3. THE SKY is a gradient above the night's own ridge, found per column and cleaned of single-pixel teeth.

    python3 tools/art/dawn-street.py <out.png> [light]
"""
import os
import sys

import numpy as np
from PIL import Image
from scipy import ndimage as ndi

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
R = lambda p: os.path.join(ROOT, p)
LIGHT = float(sys.argv[2]) if len(sys.argv) > 2 else 0.80
TOP, ROWS, SHIFT = 332, 359, -1
night = np.asarray(Image.open(R('art/backgrounds/room-02-main-street.png')).convert('RGB')).astype(float)
H, W = night.shape[:2]
small = np.asarray(Image.open(R('art/staging/room-36/dawn-01/source.png')).convert('RGB')).astype(float)
small = np.roll(small, SHIFT, axis=0)[TOP:TOP + ROWS]
r, g, b = night[..., 0], night[..., 1], night[..., 2]
yy = np.arange(H)[:, None]

# WHAT IS BUILT: everything in front of the blue, less the hills' own stripes.
blue = (b > r + 18) & (r < 24) & (b > g * 1.35)
blue = ndi.median_filter(blue.astype(np.uint8), 5) > 0
front = ~blue | (yy > 470)
solid = ndi.binary_opening(front, np.ones((3, 3)), iterations=8)
solid = ndi.binary_propagation(ndi.binary_erosion(solid, iterations=2), mask=front & ndi.binary_dilation(solid, iterations=10))
built = ndi.binary_fill_holes(solid)
# THE STEEPLE is as blue as the hills behind it, so it is traced: the cone, where anything unlike the sky is spire, and
# under it the two ledges and the two storeys, down to the Company's roof.
xx = np.arange(W)[None, :]
spire = np.zeros((H, W), bool)
half = np.interp(np.arange(H), [38, 57, 58, 127], [4, 5, 11, 37])[:, None]
cone = (yy >= 38) & (yy < 127) & (np.abs(xx - 791.5) <= half + 2)
spire |= cone & ((b < 72) | (r > 10))
for x0, y0, x1, y1 in ((748, 127, 833, 141), (753, 141, 828, 192), (743, 192, 836, 203), (752, 203, 831, 246)):
    spire[y0:y1, x0:x1] = True
roof = (yy > 196) & (r > b + 2) & (ndi.uniform_filter(r - b, 5) > 2)
spire &= ~roof
spire[212:, :763] = False
spire[232:, 806:] = False
built[30:232, 735:845] &= roof[30:232, 735:845] | (yy[30:232] > 212) & ((xx[:, 735:845] < 763) | (yy[30:232] > 230) & (xx[:, 735:845] >= 805))
built |= spire

# THE RIDGE, column by column: the first row whose blue falls under the sky's own at that height, and stays under.
bb = ndi.median_filter(b, (7, 7))
sky_b = np.array([np.percentile(bb[y][~built[y]], 85) if (~built[y]).any() else 0 for y in range(H)])
sky_b = np.maximum.accumulate(ndi.gaussian_filter1d(sky_b, 4)[:260])
dark = (bb[:260] < sky_b[:, None] * 0.80) | built[:260]
run = ndi.minimum_filter1d(dark.astype(np.uint8), 11, axis=0, origin=-5) > 0
ridge = np.where(run.any(0), run.argmax(0), 260).astype(float)
ridge[735:846] = np.interp(np.arange(735, 846), [734, 846], [np.median(ridge[715:734]), np.median(ridge[848:868])])   # not off the steeple
own = np.array([built[int(min(259, ridge[x])), x] for x in range(W)])
hill = ridge.copy()
hill[own] = np.nan
idx = np.arange(W)
own[735:846] = False
hill[735:846] = ridge[735:846]
hill = np.interp(idx, idx[~own], hill[~own])
hill = np.round(ndi.median_filter(hill, 21) / 4) * 4
sky = (yy < hill[None, :]) & ~built

# 1. the night's light off
lum = night @ [0.299, 0.587, 0.114]
# THE PANES AND THE LANTERNS, by place: a lamp's light on a board is the same colour as the lamp, so colour alone cannot
# tell glass from wood. Everything outside these boxes is only ever levelled, never put out.
PANES = [(552, 420, 52, 92), (752, 420, 44, 92), (652, 420, 46, 60), (1352, 436, 44, 52), (1424, 440, 28, 40), (1556, 440, 38, 42),
         (1632, 436, 36, 44), (1702, 436, 34, 50), (1978, 424, 28, 54), (2018, 420, 24, 54), (2070, 420, 34, 54), (1848, 420, 40, 50), (1884, 420, 40, 50),
         (2228, 402, 66, 96), (2458, 402, 72, 100), (2322, 418, 82, 142), (2736, 232, 36, 66), (2842, 224, 42, 74),
         (2830, 440, 40, 72), (3144, 468, 32, 64), (3088, 462, 48, 26), (106, 440, 24, 60)]
LANTERNS = [(78, 458), (163, 468), (527, 440), (838, 440), (1352, 466), (2188, 440), (2432, 440), (3059, 492)]
box = np.zeros((H, W), bool)
for x, y, w, h in PANES:
    box[y:y + h, x:x + w] = True
lamp = np.zeros((H, W), bool)
for x, y in LANTERNS:
    lamp[y - 24:y + 24, x - 15:x + 16] = True
box &= ~lamp
bright = (r > 88) & (r - b > 50)
lit = bright & box
glow = bright & (g > 105) & lamp
lit |= glow
klass = np.where(sky, 0, np.where(built, 1, 2))


def local(a, sigma, k):
    m = ((klass == k) & ~lit).astype(float)
    return ndi.gaussian_filter(a * m, sigma) / np.maximum(ndi.gaussian_filter(m, sigma), 1e-3)


detail = np.ones((H, W))
for k, sigma in ((1, 13), (2, 13)):
    here = klass == k
    detail[here] = ((lum + 4) / (local(lum, sigma, k) + 4))[here]
detail = np.clip(detail, 0.30, 1.6)
detail[box & ~lit] = np.clip(detail[box & ~lit] * 1.5, 0.7, 1.15)      # the bars, now lighter than the glass
far = (klass == 2) & (yy < 470)
detail[far] = 1 + (detail[far] - 1) * 0.55

# 2. the morning's colour on
up = lambda a: np.stack([np.asarray(Image.fromarray(a[..., c].astype(np.float32), mode='F').resize((W, H), Image.BILINEAR)) for c in range(a.shape[2])], -1)
sm = small.copy()
smooth = np.zeros((H, W, 3))
def shrink(m):
    return np.asarray(Image.fromarray((m * 255).astype(np.uint8)).resize((small.shape[1], ROWS), Image.BOX)).astype(float) / 255
# the morning's own ground only: its ridge is not the night's, and its sky bled into the hilltops
slum = ndi.uniform_filter(small.mean(2), 3)
land = np.zeros(small.shape[:2], bool)
for x in range(small.shape[1]):
    under = np.where(slum[:, x] < np.median(slum[:8, x]) - 26)[0]
    land[(under[0] if len(under) else ROWS // 3) + 5:, x] = True
for k in (1, 2):
    m = shrink(klass == k) > 0.85
    m = (m & land).astype(float)
    s = 4.0
    c = np.stack([ndi.gaussian_filter(sm[..., i] * m, s) / np.maximum(ndi.gaussian_filter(m, s), 1e-3) for i in range(3)], -1)
    # where the morning has nothing of this kind near by, the nearest it has
    thin = ndi.gaussian_filter(m, s) < 0.12
    iy, ix = ndi.distance_transform_edt(thin, return_distances=False, return_indices=True)
    c = c[iy, ix]
    if k == 2:                                                     # and the range is one range: no seam where one patch met the next
        wide = np.stack([ndi.gaussian_filter(c[..., i], (3, 22)) for i in range(3)], -1)
        high = np.clip((170 - np.arange(ROWS)) / 60, 0, 1)[:, None, None]
        c = c * (1 - high) + wide * high
    big = up(c)
    smooth[klass == k] = big[klass == k]
smooth[spire] = [150, 156, 170]                                  # the steeple is painted white
board = np.zeros((H, W), bool)
board[472:504, 4:96] = True
smooth[board] = [150, 112, 76]                                   # and the Lane's sign is a board
detail[board] = np.clip((lum[board] + 4) / (np.median(lum[board]) + 4), 0.45, 1.7)
out = smooth * detail[..., None]

# glass at first light: dark, and only as uneven as the panes were; a lantern's glass is only glass
part = lit & box
inside = part.copy()                                              # the saloon's doorway is a room, not a pane
inside[:, :2322] = inside[:, 2404:] = False
out[part] = np.array([60, 65, 74.0]) * np.clip(lum[part] / 120, 0.72, 1.18)[:, None]
out[inside] = np.array([50, 43, 39.0]) * np.clip(lum[inside] / 120, 0.72, 1.18)[:, None]
out[glow] = np.array([128, 126, 118.0]) * np.clip(lum[glow] / 170, 0.7, 1.15)[:, None]

# puddles: the sky lying in them, not the night's blue
wet = (yy > 560) & (b > r + 14) & (b > 42)
wet &= ~built | (yy > 600)
mirror = np.array([176, 176, 190.0])
out[wet] = mirror * np.clip(lum[wet] / 40, 0.62, 1.05)[:, None]

# 3. the sky
stops = np.array([[118, 138, 172], [160, 164, 178], [214, 190, 172], [244, 208, 164]], float)
t = np.clip(np.arange(H) / 215, 0, 1) * 3
grad = np.stack([np.interp(t, range(4), stops[:, c]) for c in range(3)], -1)
# the trough holds a piece of the sky
water = wet.copy(); water[:] = False
water[556:596, 1915:2122] = (b > r + 14)[556:596, 1915:2122]
out[water] = np.array([88, 116, 158.0]) * np.clip(lum[water] / 30, 0.75, 1.25)[:, None]
BAYER = np.array([[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]]) / 16
gy, gx = np.mgrid[0:H, 0:W] // 4
east = (gx * 4 / W - 0.5)
lift = 1 + 0.10 * east
band = np.floor(gy * 4 / 6 + BAYER[gy % 4, gx % 4]) * 6
s = np.stack([np.interp(band, np.arange(H), grad[:, c]) for c in range(3)], -1) * lift[..., None]
s = np.stack([s[..., 0], s[..., 1], s[..., 2] * (1 - 0.08 * east)], -1)

ground_light = LIGHT * (1 + 0.10 * east)
out *= ground_light[..., None]
# cold in the shadows, as a street the sun has not reached is
v = np.clip((out @ [0.299, 0.587, 0.114]) / 110, 0, 1)[..., None]
out = out * (np.array([0.90, 0.97, 1.16]) * (1 - v) + np.array([1.05, 1.0, 0.93]) * v)
out[sky] = (s * 0.94)[sky]
Image.fromarray(np.clip(out + 0.5, 0, 255).astype(np.uint8)).save(sys.argv[1])
print('mean', round(float(np.clip(out, 0, 255).mean()), 1))
