# Expert areas

One page per craft, so that every statue, painting, dress and tree is made the best way anyone here has found, and each attempt starts from the last one.

| Area | Covers |
|---|---|
| [Statues and carvings](statues.md) | Figures, reliefs, friezes, cast panels |
| [Paintings and frescoes](paintings.md) | Murals, canvases, sgraffito, posters |
| [Signs and lettering](lettering.md) | Every shop name, inscription, painted board and notice |
| [Clothes and shop goods](shop-goods.md) | Garments, mannequins, shoes, bags, cloth, window displays |
| [Trees and planting](planting.md) | Trees, hedges, beds, climbers, pots |
| [Flags and banners](flags.md) | Every flag, pennant and banner, with its pole and ropes |

## Before you make something

1. Read the page for its craft. Use the method under **Best method**. Do not repeat what is under **Tried and dropped** unless you know why it would work now.
2. Find the real thing first: a surviving object, an open scan, a larger photograph. The [source catalogue](../../research/sources/README.md) lists what we have.

## When you find a better way

A method is judged on the test pieces, which stay the same from one attempt to the next.

1. Draw the test piece from its usual camera, and add the picture:

       python3 tools/crafts/version.py statues acropole shot.png \
         --quad "53,65 613,40 620,402 55,410" --method "What you did, in one line"

   The corners go top left, top right, bottom right, bottom left. The tool lays the picture on the same frame as the photograph.
2. Look at the photograph, the best version and yours side by side. Judge these separately, because a gain in one can hide a loss in another:
   - **Shape.** Are the pose, proportions and arrangement right?
   - **Detail.** Are the small things the real ones, in the right places?
   - **Crispness.** Are edges as sharp as the real edges, and are separate things separate?
3. In the craft's `.json` list, mark yours `best` and the old one `beaten`, or mark yours `beaten`. Say why in one or two sentences. Keep the losers. They stop the next person from trying the same thing.
4. If the best version is worse than an earlier one in some way, list that in `lost`. It is the next thing to fix.
5. Rewrite **Best method** so that it describes the winner, then run `npm run bake -- crafts`.

Three pieces at most need redrawing for one trial. If a method only works on one piece, say so on the page.

## What the numbers mean

`version.py` compares each picture with the photograph after dividing out uneven light.

- **shape** is how well broad forms agree, from 0 to 1.
- **detail** is the same for marks about two pixels wide.
- **crisp** is the strength of fine marks against broad ones. It says nothing about whether they are right.

Compare numbers only between versions of the same piece. They cannot be compared between pieces, and film grain keeps `detail` well below 1. A sharp invention scores high on `crisp` and low on `detail`. A blurred likeness does the reverse.

The first trial, on the carving over L’Acropole, matched what Simon saw. The new version drew it far better (shape 0.62 to 0.88) but looked sanded down (crisp 1.03 to 0.74). For planting the numbers were useless: a garden that is plainly better by eye scored no higher. That area is judged by eye.

The numbers find losses. They do not choose the winner. Simon's judgement comes first, then a close look, then the numbers.

## What Simon said

Each page quotes Simon's comments on that craft, with the date and only the spelling tidied. A comment stays until Simon says that it is settled. Add new ones the day they arrive.

## Who keeps a page

The thread doing the craft writes its page. Anyone who uses a method elsewhere adds what they learned. `node tools/crafts.mjs --check` fails when a page lacks a section, a table is out of date, a picture is missing, or a new best version is worse than an earlier one and nobody says so.

To add a craft, copy a page and its `.json` list, and pick two or three hard pieces with a good photograph. Do that once a second person needs the method, not before.
