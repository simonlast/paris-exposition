"""What the tools beside this share: the tracer, the colours of the walk's day, and how light is packed."""
import json
import os
import subprocess
import sys

import numpy as np

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '../tracer'))
import photo  # noqa: E402  chooses the kind of Mitsuba

import fair  # noqa: E402
import light  # noqa: E402
from points import SAY  # noqa: E402
from sky import sky  # noqa: E402

LUMA = np.array([.2126, .7152, .0722])
# The colour of the walk's own sun (`walkSun`) at the brightness `dayLight` in src/light/look.ts gives it, and its sky.
SUN, SKY = np.array([4.981, 4.679, 4.263]), np.array([.909, 1., 1.172])


def coloured(at_sky, at_sun):
    """What ground and walls throw back keeps half of its colour, as on the plates of 1925."""
    back = at_sun * SUN
    return at_sky * SKY + (back + (back @ LUMA)[..., None]) / 2


def around(eyes, x, z, side, reach):
    """The fair as it stands around a square, and the sun. Finely only within `reach` of where anybody walks."""
    from scipy.spatial import cKDTree

    walk = json.loads(subprocess.check_output(['node', '--input-type=module', '-e', SAY]))
    middle, half = [x + side / 2, 1.6, z + side / 2], side / 2 ** .5
    beside = cKDTree(eyes[:, [0, 2]]).query([middle[0], middle[2]])[0] < half + reach
    near = half + 15 if beside and side < 100 else 0
    far = max(near, half)
    solid, panes, store = fair.load(middle, near=near, mid=far + 60, whole=far + 90, bends=4)
    return light.Place(solid, panes, store, sky(walk['sun'], walk['cloud']), walk['sun'], np.radians(.2666)), np.asarray(walk['sun'])
