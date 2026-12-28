"""The pink key fringe taken off the map seller (errata 382). No image operation.

His sheet was cut from a magenta screen, and a column of it stayed on his outline: bright pink (255, 132, 136) down the
outside of a tan leg. A pixel within two of the outside that is that pink (bright, its blue level with or over its green, and
its red far over both; nothing he wears is) takes the colour of the nearest of the sheet's own pixels that is not.
No pixel is added or removed. A second run finds nothing.

    python3 tools/art/map-seller-fringe.py [--dry]
"""
import os
import sys

import numpy as np
from PIL import Image
from scipy import ndimage

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
SHEET = 'art/actors/ambient-map-seller-master.png'


def pink(px):
    r, g, b = [px[..., k].astype(int) for k in range(3)]
    return (r > 90) & (b >= g - 12) & (b > 38) & (r - b > 34)


def main():
    path = os.path.join(ROOT, SHEET)
    px = np.asarray(Image.open(path).convert('RGBA')).copy()
    opaque = px[..., 3] > 0
    edge = opaque & ~ndimage.binary_erosion(opaque, structure=np.ones((3, 3)), iterations=2)
    bad = edge & pink(px)
    _, (iy, ix) = ndimage.distance_transform_edt(~(opaque & ~pink(px)), return_indices=True)
    ys, xs = np.nonzero(bad)
    px[ys, xs, :3] = px[iy[ys, xs], ix[ys, xs], :3]
    print(SHEET, int(bad.sum()), 'fringe pixels')
    if '--dry' not in sys.argv:
        Image.fromarray(px, 'RGBA').save(path)


if __name__ == '__main__':
    main()
