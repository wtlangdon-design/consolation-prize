"""THE COLONEL GETS HIS EYES BACK (errata 407; Tyler, 2026-12-29: "does the colonel not have eyes?"). No image operation.

He was cut from his approved drawing (art/staging/duel-and-caves-art/fanshawe-all/office-op-1.png, and office-turned-op-1.png
for the dinner), then brought down to the cast's art pixel, then enlarged 15% by drawing rows and columns twice
(errata 367). Three resamplings of a face twelve pixels wide averaged his eyes into his cheeks, dropped the watch out of
his hand, and left a sliver of coat in the air and yellow specks on his brow.

This cuts him ONCE, from the same drawings, straight to the size and the art pixel he already has in the room: the crown to
the desk's edge is as tall as it was, each pose stands on the same centre, and the grid is the cast's own (one-level.py's
4.09, anchored bottom-left). A block takes the middle colour of what it covers; a block in the eyes takes the darkest, so
an eye stays an eye. Only his largest piece and what he holds are kept.

    python3 tools/art/fanshawe-recut.py [--write]
"""
import json
import os
import sys

import numpy as np
from PIL import Image
from scipy import ndimage as ndi

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
R = lambda p: os.path.join(ROOT, p)
SRC = 'art/staging/duel-and-caves-art/fanshawe-all'
BLOCK = 4.09
rec = json.load(open(R('content/ambient/fanshawe.json')))
# sheet, its frames, the drawing, and which of the drawing's four poses each frame is (1 is the breath, made from rest)
JOBS = [
    ('art/actors/room-11-fanshawe.png', rec['sprite']['frames'], 'office-op-1.png', [0, 'breath', 1, 2, 3]),
    ('art/actors/room-11-fanshawe-turned.png', rec['spriteWhen'][0]['sprite']['frames'], 'office-turned-op-1.png', [0, 'breath', 1, 2]),
]
"""The eyes' band, as a share of the head from crown to chin: the darkest of a block is kept there."""
EYES = (0.40, 0.60)


def poses(name):
    src = np.asarray(Image.open(R(f'{SRC}/{name}')).convert('RGB')).astype(int)
    key = np.minimum(src[..., 0], src[..., 2]) - src[..., 1] < 70
    lab, n = ndi.label(key)
    size = ndi.sum(key, lab, range(1, n + 1))
    big = sorted((i + 1 for i, s in enumerate(size) if s > 9000), key=lambda i: np.where(lab == i)[1].min())
    out = []
    for i in big:
        m = ndi.binary_erosion(lab == i, iterations=1)
        _, (iy, ix) = ndi.distance_transform_edt(~m, return_indices=True)
        ys, xs = np.where(m)
        t, b, l, r = ys.min(), ys.max() + 1, xs.min(), xs.max() + 1
        out.append((src[iy, ix][t:b, l:r], m[t:b, l:r]))
    return out


def centre(mask):
    """The middle of the coat at the desk, which does not move between poses."""
    xs = np.where(mask[-14:].any(0))[0]
    return (xs.min() + xs.max()) / 2


def blocks(rgb, mask, scale):
    """One colour a block, the grid anchored on the bottom row and the coat's middle."""
    step = BLOCK / scale
    h, w = mask.shape
    mid = centre(mask)
    rows, half = int(np.ceil(h / step)), int(np.ceil(max(mid, w - mid) / step))
    out = np.zeros((rows, 2 * half, 4), np.uint8)
    lum = rgb.sum(2)
    head = 0.33 * h
    for r in range(rows):
        y0, y1 = h - (r + 1) * step, h - r * step
        a, b = max(0, int(round(y0))), int(round(y1))
        eyes = EYES[0] * head < (y0 + y1) / 2 < EYES[1] * head
        for c in range(2 * half):
            l, q = int(round(mid + (c - half) * step)), int(round(mid + (c - half + 1) * step))
            l0 = max(0, l)
            if q <= l0 or b <= a:
                continue
            m = mask[a:b, l0:q]
            if m.size == 0 or m.mean() < 0.5:
                continue
            px, v = rgb[a:b, l0:q][m], lum[a:b, l0:q][m]
            pick = np.argsort(v)
            chosen = px[pick[len(pick) // 6]] if eyes and v.min() < 260 else px[pick[len(pick) // 2]]
            out[rows - 1 - r, c] = [*np.clip(chosen, 0, 255), 255]
    return out


def despill(cell):
    c = cell[..., :3].astype(int)
    cast = (cell[..., 3] > 0) & ((c[..., 0] + c[..., 2]) / 2 - c[..., 1] > 30) & (c[..., 2] > c[..., 1])
    for k in (0, 2):
        cell[..., k] = np.where(cast, np.minimum(c[..., k], c[..., 1] + 18), c[..., k])
    return cell


def rim(cell):
    """The key's light on his outline -- green or pink where he met the magenta -- goes to the gray-brown of the same value."""
    on = cell[..., 3] > 0
    edge = on & ~ndi.binary_erosion(on, np.ones((3, 3)))
    c = cell[..., :3].astype(int)
    r, g, b = c[..., 0], c[..., 1], c[..., 2]
    off = edge & ((g > r + 3) | (b > g + 6))
    v = c.mean(2)
    for k, m in enumerate((1.06, 0.99, 0.88)):
        cell[..., k] = np.where(off, np.clip(v * m, 0, 255), c[..., k])
    return cell


def tidy(cell):
    lab, n = ndi.label(cell[..., 3] > 0, np.ones((3, 3)))
    if n > 1:
        size = ndi.sum(cell[..., 3] > 0, lab, range(1, n + 1))
        cell[lab != 1 + int(np.argmax(size))] = 0
    return cell


def breath(cell):
    """Rest, with his shoulders and chest one art pixel lower under a head that does not move: he settles."""
    out = cell.copy()
    neck, seam = int(cell.shape[0] * 0.34), int(cell.shape[0] * 0.62)
    out[neck + 1:seam] = cell[neck:seam - 1]
    return out


def draw(cell, w, h):
    """The block picture laid into a w x h frame, its bottom row on the frame's, its middle on the frame's. Drawn up in
    one piece from its own left edge, as one-level.py's snap is, so the grid does not drift across an outstretched arm."""
    on = cell[..., 3] > 0
    ys, xs = np.where(on)
    t, l, r = ys.min(), xs.min(), xs.max() + 1
    piece = cell[t:, l:r]
    H = int(round(piece.shape[0] * BLOCK))
    W = int(round(piece.shape[1] * H / piece.shape[0]))
    big = np.asarray(Image.fromarray(piece).resize((W, H), Image.NEAREST))
    x = int(round(w / 2 + (l - cell.shape[1] // 2) * BLOCK))
    out = np.zeros((h, w, 4), np.uint8)
    if H > h or x < 0 or x + W > w:
        print('  cut by its frame:', (W, H), 'at', x, 'in', (w, h))
    a, b = max(0, x), min(w, x + W)
    out[max(0, h - H):, a:b] = big[max(0, H - h):, a - x:b - x]
    return out


def main():
    for sheet, frames, name, order in JOBS:
        old = np.asarray(Image.open(R(sheet)).convert('RGBA'))
        x, y, w, h = frames[0]
        was = old[y:y + h, x:x + w, 3] > 0
        rows = np.where(was.any(1))[0]
        # whole art pixels only, so no crown is cut by the top of the frame
        tall = int((rows[-1] - rows[0] + 1) / BLOCK) * BLOCK
        figs = poses(name)
        assert len(figs) == max(p for p in order if p != 'breath') + 1, len(figs)
        scale = tall / figs[0][1].shape[0]
        cells = [rim(tidy(despill(blocks(*f, scale)))) for f in figs]
        # to the value he had in the room: the drawing is a shade brighter than the sheet that was graded into it
        lum = lambda a: float(a[a[..., 3] > 0][:, :3].mean())
        gain = lum(old[y:y + h, x:x + w]) / lum(cells[0])
        for c in cells:
            c[..., :3] = np.clip(c[..., :3] * gain, 0, 255)
        out = np.zeros_like(old)
        for (fx, fy, fw, fh), which in zip(frames, order):
            cell = breath(cells[0]) if which == 'breath' else cells[which]
            out[fy:fy + fh, fx:fx + fw] = draw(cell, fw, fh)
        print(sheet, 'crown to desk', int(tall), 'scale', round(scale, 3), 'gain', round(gain, 3))
        if '--write' in sys.argv:
            Image.fromarray(out).save(R(sheet))
        else:
            Image.fromarray(out).save('/tmp/' + os.path.basename(sheet))


if __name__ == '__main__':
    main()
