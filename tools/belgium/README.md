# The front frieze of the Belgian pavilion

Eight figures on a rock, 7.7 m wide, by Pierre Braecke. Lost. They stand free before a dark recess, so they are cut as one field of heights, closed at the back, in five pieces.

Plates: A48040S and A48041S, 24 November 1925, 2,000 pixels wide, taken almost square on while the pavilion was being pulled down. Fetch them from the museum's page into an empty working folder and run everything there.

1. `flat.py` lays both plates flat at the opening's true size, 440 pixels to the metre, aligns and averages them (match 0.977). `mean.png` is the plain average, `clear.png` the cleaned one.
2. `ground.py` puts the figures on a dark ground and takes out lintel, walls, loose boards and a rope. Its outlines are drawn by hand. `parts.py` cuts it into pictures of one or two figures.
3. FLUX.2-klein (`tools/sculpture/paint.py`) redraws each picture as clean plaster at STR .62. At that strength the outlines stay on the plate. `over.py` draws our outline over the plate: always look. It showed a skull, two extra hands and a third leg that no plate has. Each was drawn again.
4. **Where sun and shadow cut a body in two, the image model guesses the limbs.** That happened to the seated man and to the woman with the boy. For those, mark the joints on the plate, find the human body behind them with [fit_plate.py](../sculpture/body/README.md) (`seat.json`, `wave.json`, `boy.json`, 30 seconds each), and let `compose.py` draw that body with hair and rock as the start (`draw.sh`, STR .72). A sketch of plain capsules in the same pose came out as a jointed doll, so it has to be a real body.
5. `nor.py` reads the facing of each picture. `join.py` blends all of them on one canvas and solves one field of heights in metres (`build.py`). The lower edge of the rock is held to one line.
6. `pieces.py` cuts it into five casts, turns the outlines round over the last 5 cm and gives each a rounded back. Then, for each: `python ../sculpture/panel.py p-NAME.npz ../../public/sculpture/belgian-front-NAME --cut --faces 40000 --far 5000`.

Three things made the edges look carved instead of cut out of card: the back meets the front in a thin edge that follows the outline's own depth, the facing turns outward over the last 5 cm, and the stored shade is carried over the edge from inside.

Seen: every pose, outline and size, the pole, the cloth, the second head behind the bearded man, the slab at the right. Inferred: faces, fingers, toes, the depth, all backs, and the round thing under the old man's hand, given as a plain stone.
