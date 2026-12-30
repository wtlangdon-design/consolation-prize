"""THE COACH STOP AT DAWN, FROM THE NIGHT ROAD (errata 411), the next screen after tools/art/dawn-street.py and the last in
the game. No image operation: room-36 operation 3 already drew Room 1 at first light, and only its light was ever used, laid over
the night's pixels: every lit window of the town came out as a speck. This uses the picture itself, at the street's hour.

    python3 tools/art/dawn-coach-stop.py <out.png> [light]
"""
import os
import sys

import numpy as np
from PIL import Image
from scipy import ndimage as ndi

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
S = os.path.join(ROOT, 'art/staging/room-36/coach-stop-dawn')
LIGHT = float(sys.argv[2]) if len(sys.argv) > 2 else 0.76
TOP, ROWS, SHIFT = 166, 691, -4
night = np.asarray(Image.open(f'{S}/night-lettered.png').convert('RGB')).astype(float)
H, W = night.shape[:2]
small = np.asarray(Image.open(f'{S}/source.png').convert('RGB')).astype(float)
small = np.roll(small, SHIFT, axis=0)[TOP:TOP + ROWS]
lum = night @ [0.299, 0.587, 0.114]
yy = np.arange(H)[:, None]

# THE MORNING'S OWN DRAWING, in the game's grain. Operation 3's picture is nearly as large as the room (1536 across for
# 1920) and stands where the room stands, so it is not only light: it is laid in four-pixel squares, one colour each.
grain = Image.fromarray(small.astype(np.uint8)).resize((W // 4, H // 4), Image.BOX)
out = np.asarray(grain.resize((W, H), Image.NEAREST)).astype(float)

out[H - 8:] = out[H - 16:H - 8]                                    # the operation's frame ran a row over the bottom

# THE SIGN IS THE ROOM'S: its lettering was approved by eye, and a copy of a copy of it is not that. Its shapes from the
# night, its colour from the morning's board.
x0, y0, x1, y1 = 176, 372, 450, 494
board = lum[y0:y1, x0:x1]
colour = np.median(small[int(y0 * ROWS / H):int(y1 * ROWS / H), int(x0 / W * 1536):int(x1 / W * 1536)].reshape(-1, 3), axis=0)
near = ndi.gaussian_filter(board, 22)
out[y0:y1, x0:x1] = 0.86 * colour * np.clip((board + 4) / (near + 4), 0.42, 1.6)[..., None]

slum = ndi.uniform_filter(out.mean(2), 5)
cut = np.zeros(W)
for x in range(W):
    under = np.where(slum[:, x] < np.median(slum[:40, x]) - 34)[0]
    cut[x] = under[0] if len(under) else 200
sky = yy < (np.round(ndi.median_filter(cut, 9) / 4) * 4)[None, :]

BAYER = np.array([[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]]) / 16
gy, gx = np.mgrid[0:H, 0:W] // 4
east = gx * 4 / W - 0.5
stops = np.array([[118, 138, 172], [160, 164, 178], [214, 190, 172], [244, 208, 164]], float)
band = np.floor(gy * 4 / 6 + BAYER[gy % 4, gx % 4]) * 6
t = np.clip(band / 290, 0, 1) * 3
s = np.stack([np.interp(t, range(4), stops[:, i]) for i in range(3)], -1) * (1 + 0.08 * east)[..., None]
out *= (LIGHT * (1 + 0.08 * east))[..., None]
v = np.clip((out @ [0.299, 0.587, 0.114]) / 110, 0, 1)[..., None]
out = out * (np.array([0.90, 0.97, 1.16]) * (1 - v) + np.array([1.05, 1.0, 0.93]) * v)
out[sky] = (s * 0.94)[sky]
Image.fromarray(np.clip(out + 0.5, 0, 255).astype(np.uint8)).save(sys.argv[1])
print('mean', round(float(np.clip(out, 0, 255).mean()), 1))
