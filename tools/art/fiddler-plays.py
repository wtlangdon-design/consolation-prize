"""The Nugget's fiddler, dancing as he plays (errata 384). No image operation: every frame is one of his own drawn ones.

In Monkey Island's bar one man swings on the chandelier and never stops; everybody else hardly moves. The fiddler is
ours. His drawn frames 0-4 stay as they are. The new ones swing him from his boots, further the higher up he is, and
drop him at the knees on the beat, so his whole outline changes every time and not only his bow. In whole art pixels.

  5  over to the left, down, bow out     6  coming up on the left, bow across
  7  over to the right, down, bow out    8  coming up on the right, mid-stroke
  9  straight, down                     10  right back on his heels

  python3 tools/art/fiddler-plays.py
"""
import numpy as np
from PIL import Image

SHEET = 'art/actors/fiddler.png'
W, H, PAD = 128, 288, 8
LEVEL = H / 115  # one art pixel: a man is 115 of them tall (errata 112)
WIDE = 168
ROWS, COLS = 115, int(np.ceil(W / LEVEL)) + 1
KNEES = (150, 262)


def art_of(cell):
    """The drawing in its own art pixels, row 0 his soles: read at the middle of each, on the grid one-level.py laid
    over it, which is fitted to the figure's own box and so differs a little from frame to frame."""
    on = cell[..., 3] > 128
    ys, xs = np.where(on.any(1))[0], np.where(on.any(0))[0]
    top, sole, left = ys[0], ys[-1] + 1, xs[0]
    rows = int(np.floor((sole - top) / LEVEL + 0.5))
    size = (sole - top) / rows
    cols = int(np.ceil((W - left) / size))
    y = sole - 1 - ((np.arange(rows) + 0.5) * size).astype(int)
    x = np.minimum(left + ((np.arange(cols) + 0.5) * size).astype(int), W - 1)
    art = np.zeros((ROWS, COLS, 4), np.uint8)
    at = int(np.floor(left / LEVEL + 0.5))
    n = min(cols, COLS - at)
    art[:rows, at:at + n] = cell[y][:, x[:n]]
    return art


def pose(cell, top, dip):
    """In art pixels: the crown carried `top` sideways about the boots, all of him above the knees `dip` lower."""
    rows, cols = ROWS, COLS
    art = art_of(cell)
    if dip:
        gone = np.linspace(round((H - KNEES[1]) / LEVEL), round((H - KNEES[0]) / LEVEL), dip).round().astype(int)
        kept = np.delete(art, gone, axis=0)
        art = np.concatenate([kept, np.zeros((rows - len(kept), cols, 4), np.uint8)])
    wide = np.zeros((rows, cols + 2 * PAD, 4), np.uint8)
    for r in range(rows):
        dx = PAD + round(top * (r / (rows - 1)) ** 1.35)
        wide[r, dx:dx + cols] = art[r]
    ys = np.minimum(((np.arange(H) + 0.5) / LEVEL).astype(int), rows - 1)[::-1]
    xs = np.minimum(((np.arange(WIDE) + 0.5) / LEVEL).astype(int), wide.shape[1] - 1)
    return wide[ys][:, xs]


def unkey(row):
    """The one green square of the key screen left on his bow takes the bow's own colour."""
    p = row.astype(int)
    green = (p[..., 3] > 0) & (p[..., 1] > 170) & (p[..., 1] - p[..., 0] > 40)
    row[green, :3] = (96, 46, 28)
    return int(green.sum())


def main():
    sheet = np.asarray(Image.open(SHEET).convert('RGBA'))
    row = sheet[:H + 4].copy()
    print('green squares', unkey(row))
    drawn = [row[2:2 + H, 2 + i * (W + 2):2 + i * (W + 2) + W] for i in range(5)]
    made = [pose(drawn[0], -7, 4), pose(drawn[1], -4, 0), pose(drawn[0], 7, 4), pose(drawn[2], 4, 0),
            pose(drawn[1], 0, 5), pose(drawn[2], -8, 0)]
    wide = WIDE
    out = np.zeros((2 * (H + 2) + 2, max(row.shape[1], 2 + len(made) * (wide + 2)), 4), np.uint8)
    out[:H + 2, :row.shape[1]] = row[:H + 2]
    rects = [[2 + i * (W + 2), 2, W, H] for i in range(5)]
    for i, cell in enumerate(made):
        x, y = 2 + i * (wide + 2), 4 + H
        out[y:y + H, x:x + wide] = cell
        rects.append([x, y, wide, H])
    Image.fromarray(out).save(SHEET)
    print(rects)


if __name__ == '__main__':
    main()
