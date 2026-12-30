"""THE SALOON IN THE GAME'S OWN GRAIN, AND ITS NIGHT IN THE TOWN'S (errata 413). No image operation.

Two things set this plate apart from every other room. Its art pixel was three across and speckled, a bright dot every few
pixels over floor and wall; and the night in its door and windows was a pure blue no other window in Consolation shows.
The dots are taken out, the picture is laid in the four-pixel squares the rest of the game is drawn in, and the blue is
brought to the blue of the Assay office's window.

    python3 tools/art/nugget-grain.py <out.png>
"""
import os
import sys

import numpy as np
from PIL import Image
from scipy import ndimage as ndi

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
src = np.asarray(Image.open(os.path.join(ROOT, 'art/staging/nugget-grain/original.png')).convert('RGB')).astype(float)
H, W = src.shape[:2]

# THE DOTS: a pixel a good deal brighter than the middle of what is round it, unless it is a flame's or a lit pane's.
lum = src @ [0.299, 0.587, 0.114]
mid = np.stack([ndi.median_filter(src[..., i], 7) for i in range(3)], -1)
midlum = mid @ [0.299, 0.587, 0.114]
flame = ndi.binary_dilation(ndi.median_filter(lum, 5) > 150, iterations=10)
dot = (lum > midlum * 1.25 + 6) & ~flame
soft = np.stack([ndi.median_filter(src[..., i], 3) for i in range(3)], -1)
out = np.where(dot[..., None], mid, soft)
# a glint kept, at a quarter of its strength, so metal and glass still catch the light
out = out + np.where(dot[..., None], (src - mid) * 0.25, 0)

# THE STARS are dots too, and stay
r, g, b = src[..., 0], src[..., 1], src[..., 2]
nightish = ndi.median_filter(src[..., 2], 9) > 1.6 * np.maximum(ndi.median_filter(src[..., 0], 9), ndi.median_filter(src[..., 1], 9)) + 20
star = dot & nightish & (lum > midlum + 34) & (np.arange(H)[:, None] < 178) & (np.arange(W)[None, :] < 236)
# THE NIGHT
r, g, b = out[..., 0], out[..., 1], out[..., 2]
night = np.clip((b - 1.35 * np.maximum(r, g)) / 26, 0, 1)
# and where it falls in at the door, on the boards
sill = (np.arange(H)[:, None] > 440) & (np.arange(W)[None, :] < 420)
night = np.where(sill, np.clip((b - 1.05 * np.maximum(r, g)) / 30, 0, 1) * 0.85, night)
value = np.clip((0.55 * b + 0.45 * (g + r)) / 120, 0, 1.4)
town = np.stack([4 + 20 * value, 10 + 36 * value, 34 + 74 * value], -1)
out = out * (1 - night[..., None]) + town * night[..., None]

small = out[:H // 4 * 4, :W // 4 * 4].reshape(H // 4, 4, W // 4, 4, 3)
grain = small.mean((1, 3))
# laid in squares it goes soft: each square a little further from its neighbours
near = np.stack([ndi.gaussian_filter(grain[..., i], 1.0) for i in range(3)], -1)
grain = grain + (grain - near) * 0.7
lit = star[:H // 4 * 4, :W // 4 * 4].reshape(H // 4, 4, W // 4, 4).any((1, 3))
grain[lit] = grain[lit] * 0.5 + np.array([150, 170, 205]) * 0.5
out = np.repeat(np.repeat(grain, 4, 0), 4, 1)
# THE CARD TABLE'S lower half is the plate's and its men their own sheets, finely cut together: it stays as it was.
out[376:512, 704:1040] = src[376:512, 704:1040]
Image.fromarray(np.clip(out + 0.5, 0, 255).astype(np.uint8)).save(sys.argv[1])
