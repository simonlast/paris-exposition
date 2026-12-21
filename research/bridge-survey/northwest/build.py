"""Generate the metric, closed pieces and the distant wing sections. Offline only."""

import os
from pathlib import Path
import sys

os.environ["STEP"] = ".017"
os.environ.pop("WINGS", None)
from anatomy import steed, wings, fame, base
from form import V, F, names, save

if __name__ == "__main__":
    target = Path(sys.argv[1])
    steed()
    wings()
    fame()
    base()
    save(str(target / "master"))
    V.clear()
    F.clear()
    names.clear()
    os.environ["WINGS"] = "1"
    wings()
    save(str(target / "wings"))
