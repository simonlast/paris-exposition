"""Compare display tones on the two faces of the SW limestone capital.

Run on unmodified 751-candelabrum.jpg pairs from npm run compare -- --west.
Use luminance ratios to test the shadow shape, not to infer stone colour.
"""
import sys
from pathlib import Path

import numpy as np
from PIL import Image


def measure(path):
    data = np.array(Image.open(path).convert("L"))
    scale = 900 / 1220
    top = data.shape[0] - 16 - round(2100 * scale)
    if data.shape[1] != 1844 or not 40 < top < 60:
        raise ValueError("Expected both 900 px panels and the original title strip")

    for panel, name in [(16, "Rol"), (928, "model")]:
        def mean(x, y, w, h):
            # Offsets within (6510,2430) at scan resolution. The JPEG pair
            # starts at (6390,1040). Never move a probe with the candidate.
            i = int(panel + (x + 120) * scale)
            j = top + round((1390 + y) * scale)
            return data[j:j+round(h*scale), i:i+round(w*scale)].mean()

        print(path.parent.name, name,
              "right lip/sweep %.3f" % (mean(600, 159, 153, 31) / mean(600, 213, 153, 21)),
              "left lip/sweep %.3f" % (mean(362, 181, 153, 26) / mean(370, 223, 153, 19)),
              "pier/die %.3f" % (mean(641, 404, 32, 112) / mean(310, 365, 180, 165)))


if __name__ == "__main__":
    for folder in sys.argv[1:]:
        measure(Path(folder) / "751-candelabrum.jpg")
