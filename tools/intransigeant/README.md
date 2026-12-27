# The tower of L'Intransigeant from its prints

Prints PH1985:0164 (`cca361423.jpg`, the whole tower) and 0166 (`cca361425.jpg`, the door) of the Canadian Centre for Architecture may be measured, not published. Put copies in a folder `prints` in a scratch folder with these scripts, make a folder `out`, and run them there in this order.

| Script                   | What it does                                                                                                                      |
| ------------------------ | --------------------------------------------------------------------------------------------------------------------------------- |
| `fit.py`                 | Solves the camera of the whole print from the edges of the tower. The width comes from plan VII                                   |
| `rect.py`                | Lays a wall flat through that camera                                                                                              |
| `lat.py`                 | The big wall repeats one stack of newspapers. Averages its twelve sheets, so that one clean sheet is left                         |
| `carve.py`               | Tools for raised edges and planes, and the wide wall: sheets that lie over each other, with their edges                           |
| `strip.py`               | Lays the cut corner flat from the print of the door, which stands closer. Here the runner and the reader can be read              |
| `corner.py`              | The corner traced over that strip                                                                                                 |
| `wall.py`                | The wide wall with the same two figures between its sheets                                                                        |
| `bands.py`, `bandcut.py` | The three bands with the paper's name                                                                                             |
| `outlines.py`, `men.py`  | The men over the door, every form traced by hand on the panel laid flat. Still soft: see the log of 23 December 2026              |
| `pack.py`                | Makes the casts with `tools/sculpture/panel.py`. Copy `out` to `public/sculpture`. Two or three at a time, or 15 GB is not enough |
| `fit208.py`, `camera.py` | Camera of colour plate A46208, first on the body alone, then with door and steps                                                  |

Lengths in the first scripts are in units of the print. `grown` in `src/places/intransigeant/plan.ts` turns them into metres.
