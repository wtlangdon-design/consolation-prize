"""The Nugget's pianist, playing (errata 384). No image operation: every frame is one of his own four (op-1), leaned.

He is the thing in the Nugget that never stops, as the man on the chandelier is in Monkey Island's bar. A man thumping a
piano goes into it and comes back: his upper body is leaned about his seat, row by row in whole pixels, and the glass on
the lid stays where it is. The four drawn frames are kept as they are (0-3); 4 to 7 are made from them.

  4  into the keys   (rest, leaned in)      5  the arm up, thrown back
  6  the arm up, leaned in                  7  thrown back, hands on the keys

  python3 tools/art/nugget-pianist-plays.py
"""
import numpy as np
from PIL import Image

SHEET = 'art/actors/room-03-pianist.png'
W, H, SEAT, GLASS = 92, 160, 104, (3, 24, 20, 42)


def lean(cell, top):
    """Rows above the seat shifted sideways, `top` pixels at the crown and none at the seat; the glass left standing."""
    out = cell.copy()
    x0, y0, x1, y1 = GLASS
    glass = cell[y0:y1, x0:x1].copy()
    body = cell.copy()
    body[y0:y1, x0:x1] = 0
    out[:SEAT] = 0
    for y in range(SEAT):
        dx = round(top * (SEAT - y) / SEAT)
        src = body[y]
        if dx >= 0:
            out[y, dx:] = src[:W - dx]
        else:
            out[y, :W + dx] = src[-dx:]
    keep = glass[..., 3] > 0
    out[y0:y1, x0:x1][keep] = glass[keep]
    return out


def main():
    sheet = np.asarray(Image.open(SHEET).convert('RGBA'))
    cells = [sheet[2:2 + H, 2 + i * (W + 2):2 + i * (W + 2) + W].copy() for i in range(4)]
    cells += [lean(cells[0], -9), lean(cells[1], 7), lean(cells[1], -5), lean(cells[2], 6)]
    out = np.zeros((H + 4, 2 + len(cells) * (W + 2), 4), np.uint8)
    for i, cell in enumerate(cells):
        out[2:2 + H, 2 + i * (W + 2):2 + i * (W + 2) + W] = cell
    Image.fromarray(out).save(SHEET)
    print([[2 + i * (W + 2), 2, W, H] for i in range(len(cells))])


if __name__ == '__main__':
    main()
