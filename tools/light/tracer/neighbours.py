"""Which leaves of a tree its neighbours leave it, as src/plants/neighbours.ts tells the page.

tools/fair.mjs writes the blocks of all trees to growth.bin, and the number of its block as the last
number of the place of each tree, 0 for one that stands alone. Behind the point it has the share of
its leaves that the tree keeps.
"""
import numpy as np

CELLS = (12, 14, 12)
PAST, LOW, HIGH, SPAN = 1.15, 2.4, 13.5, 0.5
# From where to where leaves grow from half to their full size. Below that there are none.
LEAFY = (-0.02, 0.04)
# From here down twigs of less than this radius are gone.
WOODY, TWIG = -0.09, 0.016


def told(p, growth, block, radius):
    """What a block holds for the places `p`, in the space of the tree before it bends."""
    long = np.prod(CELLS)
    cells = growth[(int(block) - 1) * long : int(block) * long].reshape(CELLS).astype('f4')
    wide = 2 * PAST * radius
    share = np.stack([p[:, 0] / wide + 0.5, (p[:, 1] - LOW) / (HIGH - LOW), p[:, 2] / wide + 0.5], 1)
    at = np.clip(share * CELLS - 0.5, 0, np.array(CELLS) - 1.001)
    i = at.astype('i4')
    t = at - i
    value = 0
    for a in (0, 1):
        for b in (0, 1):
            for c in (0, 1):
                part = np.prod(np.where([a, b, c], t, 1 - t), 1)
                value = value + part * cells[i[:, 0] + a, i[:, 1] + b, i[:, 2] + c]
    return (value / 255 - 0.5) * SPAN


def grows(p, growth, block, radius):
    """How large leaves grow that begin at `p`: from 0 to 1."""
    value = told(p, growth, block, radius)
    v = np.clip((value - LEAFY[0]) / (LEAFY[1] - LEAFY[0]), 0, 1)
    return np.where(value < LEAFY[0], 0, 0.5 + 0.5 * v * v * (3 - 2 * v)).astype('f4')


def holds(p, thick, growth, block, radius):
    """Whether the tree keeps its wood at `p`, of this radius there."""
    return (thick > TWIG) | (told(p, growth, block, radius) >= WOODY)
