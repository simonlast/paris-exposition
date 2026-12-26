# A statue computed from its photographs

Used for the mother and child of the Lambert garden (Auguste Guénot). **Unfinished and not used by the site yet**: the statue on the site is unchanged.

These are working scripts. They expect the solved cameras, the photographs, the model weights and the shapes, which are not in the repository: the photographs are link-only. The full state, the order of steps and what is left to do are in `STATE.md` beside the shapes, in the project's shared folder under `sculpture/mother-work/pixal`.

1. `edge.py` moves the outline to the true edge in the print. Do this first and with care: straight sides in the cut-out come back as flat facets on the bronze.
2. `views.py`, `soft.py`: the print re-aimed at the figure, its tones.
3. `guided.py`, `swap.py`, `cellsof.py`: the coarse shape in the pose that all photographs agree on.
4. `pixal.py`: the skin (Pixal3D, MIT), at 512 for body and face, at 1024 for hands and feet.
5. `join3.py`, `legfix.py`, `hip.py`: the sides no photograph shows, continued plainly. These are inferred.
6. `final.py`, `drawj.py`: the fine skins laid on the closed figure.
7. `fitmask.py`, `eight.py`, `hq.py`: overlap with the outlines, eight sides, close views.
