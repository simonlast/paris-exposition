"""Divides the fair into squares: small ones where people walk, large ones for what they see from afar.

    python3 tools/light/surfaces/squares.py <eyes.npy> <shares>   one a line, for --square of plan.py and trace.py

Neighbours follow each other, and the shares (as many lines each) start in the middle of the fair. So the first
machines that finish already make a district one can look at.
"""
import sys

import numpy as np
from scipy.spatial import cKDTree

from demand import REACH

# A machine with 16 GB holds a square of 32 m in the thick of the fair.
LEAST, MOST = 32, 256


def squares(eyes):
    tree = cKDTree(eyes[:, [0, 2]])
    low, high = eyes[:, [0, 2]].min(0) - REACH[-1], eyes[:, [0, 2]].max(0) + REACH[-1]
    low = np.floor(low / MOST) * MOST
    side = np.ceil((high - low).max() / MOST) * MOST
    out = [f'round:{low[0]:.0f},{low[1]:.0f},{side:.0f}']
    todo = [(low[0] + i * MOST, low[1] + j * MOST, MOST) for i in range(int(side / MOST)) for j in range(int(side / MOST))]
    while todo:
        x, z, side = todo.pop()
        far = tree.query([x + side / 2, z + side / 2])[0]
        half = side / 2 ** .5
        if side > LEAST and far < half + REACH[1]:
            half = side / 2
            todo += [(x + i * half, z + j * half, half) for i in (0, 1) for j in (0, 1)]
        else:
            out.append(f'{x:.0f},{z:.0f},{side:.0f}')
    return out


def shared(squares, shares):
    def far(share):
        at = np.array([one.split(':')[-1].split(',') for one in share], float)
        return np.hypot(*(at[:, :2] + at[:, 2:] / 2).T).mean()

    return sorted((list(part) for part in np.array_split(squares, shares)), key=far)


if __name__ == '__main__':
    print('\n'.join(sum(shared(squares(np.load(sys.argv[1])), int(sys.argv[2])), [])))
