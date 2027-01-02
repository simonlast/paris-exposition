# Italy's carved front

Makes `src/places/italy/reliefs.bin` from A47919S and A45523S. Run in an empty working
folder with the Python described in `tools/sculpture/README.md`:

    python -P solve.py al    # fine surface of both medallions (two plates, one height field)
    python -P disc.py        # medallions: lit bodies, that surface, and the plates' own tone
    python -P glory.py       # Victories: outlines read off both plates, depth inferred
    python -P lion.py        # lion head: features placed from the plates, mane inferred
    python -P pack.py        # reduces all five panels and writes the file
    python -P shade.py       # once: the dark ground between the children of the medallions

`ortho.py` straightens any box of the front from the solved cameras. `solve.py`
needs `relief.py` from `tools/sculpture`. The Victories in the scene are
newer, see `victories/README.md`. What is documented and what is
inferred: `research/atlas/italy.md`.
