"""Pick the triangles near a place: python3 near.py X Z RADIUS keep.npy

A triangle counts when its whole box comes near, not just a corner: the road is made of a few huge ones.
"""
import os
import sys

import numpy as np

here = np.array([float(sys.argv[1]), float(sys.argv[2])])
radius = float(sys.argv[3])
source = os.path.join(os.path.dirname(__file__), '../../../.test/bounce/positions.bin')
corners = np.memmap(source, 'f4', 'r').reshape(-1, 3, 3)
kept, step = [], 4_000_000
for start in range(0, len(corners), step):
    flat = np.asarray(corners[start : start + step])[:, :, [0, 2]]
    away = np.maximum(np.maximum(flat.min(1) - here, here - flat.max(1)), 0)
    kept.append(start + np.flatnonzero((away**2).sum(1) < radius**2))
kept = np.concatenate(kept)
np.save(sys.argv[4], kept)
print(len(kept), 'triangles')
