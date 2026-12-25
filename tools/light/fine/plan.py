"""Which squares of the fair are traced, and by which of several machines: python3 plan.py PARTS [PART] [mend]

Prints `x z` for each square of one machine, or the shares of all. The city around the fair is seen from
afar only and keeps the live light.

After a change to the scene, or a machine that was lost, `again.json` names a finished run and the
squares to trace anew: {"run": 123, "squares": [[14, 10]]}. The rest comes from that run. Without the
file everything is traced. What is mended then (heal.py) are all squares of 134 m that hold one of them.
"""
import json
import os
import sys

import numpy as np

from layers import BLOCK, ORIGIN, SIDE, WIDE

# The ground of the fair with its gates: x, z, x, z. The river between the quays is part of it.
GROUND = [-420.0, -260.0, 330.0, 520.0]
# The colonies along the Cours Albert, west of it.
WEST = [-660.0, -120.0, -420.0, 0.0]
AGAIN = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'again.json')


def squares(mend=False):
    if os.path.exists(AGAIN):
        with open(AGAIN) as file:
            again = [tuple(s) for s in json.load(file)['squares']]
        if mend:
            again = {(x // 2 * 2 + i, z // 2 * 2 + j) for x, z in again for i in (0, 1) for j in (0, 1)}
        return {s: 1e6 for s in sorted(again)}
    import common as C

    side = SIDE * 2 * BLOCK * WIDE
    corners = np.memmap(C.SRC + '/positions.bin', 'f4', 'r').reshape(-1, 3, 3)
    leaves = np.memmap(C.SRC + '/leaves.bin', 'u1', 'r')
    count = np.zeros((64, 64))
    for a in range(0, len(corners), 4_000_000):
        p = np.asarray(corners[a : a + 4_000_000, 0])[~np.isin(leaves[a : a + 4_000_000], (1, C.CITY))]
        at = np.floor((p[:, [0, 2]] - ORIGIN[[0, 2]]) / side)
        ok = np.isfinite(at).all(1) & (at >= 0).all(1) & (at < 64).all(1)
        np.add.at(count, tuple(at[ok].astype(int).T), 1)
    chosen = {}
    for ground in (GROUND, WEST):
        low = np.floor((np.array(ground[:2]) - ORIGIN[[0, 2]]) / side).astype(int)
        high = np.ceil((np.array(ground[2:]) - ORIGIN[[0, 2]]) / side).astype(int)
        for x in range(low[0], high[0]):
            for z in range(low[1], high[1]):
                if count[x, z] > 500:
                    chosen[x, z] = count[x, z]
    return chosen


def shares(parts, mend=False):
    """The largest first, each to whoever has least to do. Every square costs something of its own."""
    out = [[] for _ in range(parts)]
    load = np.zeros(parts)
    for at, count in sorted(squares(mend).items(), key=lambda s: -s[1]):
        i = int(load.argmin())
        out[i].append(at)
        load[i] += 60 + min(count, 1.5e6) / 1.5e6 * 500
    return out, load


if __name__ == '__main__':
    out, load = shares(int(sys.argv[1]), 'mend' in sys.argv)
    if len(sys.argv) > 2:
        print('\n'.join(f'{x} {z}' for x, z in out[int(sys.argv[2])]))
    else:
        print(sum(map(len, out)), 'squares', [len(s) for s in out], (load / 60).round(), 'minutes')
