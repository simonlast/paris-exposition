# Light kept by the surfaces themselves

Simon, 24 December 2026: "are we using a sota strategy for light tracing? let's not do hacks, do this properly. remember: goal is to pre bake crazy photorealism". This is how the walk's light is kept. It takes the place of the cubes of [stored light](baked-walk-light.md), which get no more mends.

## Why the cubes had to go

The old store cuts space in cubes and keeps a small picture for each way a face can look. A dot on the screen guesses which picture is its own from where it is. Every fault we chased came from that guess: two faces in one cube, narrow rims with the light of what lies behind them, pictures side by side that disagree. The narrower a thing, the worse, and shop fronts are made of narrow things.

## The new way

A surface knows its own light. Nothing is guessed.

1. **Each copy of a shape has samples of light on its surface,** 5 cm apart where people come close and farther apart elsewhere. A corner mixes the three samples nearest to it that look its way. So light grows with the surface and not with the number of triangles: more detail in a shape costs no more light. Shapes are shared by many copies, light is not: each copy has its own numbers.
2. **Large flat faces have a light picture as well**, as their corners lie too far apart. The picture lies in the face's own plane, and its first and last spots lie exactly on the face's edges. A corner knows its place in it. Paving that rises by millimetres still counts as one face: the spots lie on the real surface. One box can be a lath in one place and a house in another, so each copy has pictures of its own size. Where two faces meet in one plane, such as the boards of a fence, a corner lies on both, and the triangle it belongs to tells which is meant. Before that, every other board had only its coarse samples.
3. **What bends without an edge and has few corners has a picture too**: a road over a crest, a flute, a column, a long moulding. Its light between two corners a metre apart is not what lies halfway between them; without a picture the edge of a shadow on the road was smeared over metres. What leans by less than 25 degrees is seen from above. What was drawn along a straight line is rolled out. No plane tells which corners such a face has, so the page gets a name for each, made from its place to two millimetres, and how far round it lies (`bent.py`). These lists come in parts, each with the first tile that needs it, as the fair's ground alone has hundreds of thousands of such corners. Near the bridge this leaves 52 of 50,000 m² that have long triangles and no picture.
4. **The sun is not kept. Its shadows are drawn live.** The first light that went out had them stored, a spot each 1.25 cm. Until those had come, the coarse light answered: the shadow of an arch was a smear, and within 8 m of the visitor the live shadows showed, so a circle of them walked along (Simon, 26 December 2026: "sometimes i see a circular shadown that follows me around?", and "it looks very low res and takes way too long to load up"). They were also half of all bytes under trees. What is stored is the light of the shade, which changes slowly, so it is asked for only a third as far out.

A triangle whose three corners name the same picture reads the picture, any other one its corners. If the picture has not come yet, the corners answer. So there is always light, and it only gets finer.

Marquetry's simpler steps move no corner, and a corner finds the same samples in whatever piece it lies. So pieces meet without a seam, in all steps, and nothing further is needed. A lightmap in the usual sense breaks there: a simpler step runs across the seams of its picture (which is what happens in Unreal with Nanite).

## What a spot holds

The light on the plain face, how much of the sun it sees, and the way the rest comes from, which relief in shade needs. A sample takes 8 bytes: 12 bits of brightness over twelve stops, twice 10 for its colour, three times 8 for the way and 8 for the sun. A spot of a picture has the same with 8 bits each, and a grain that hides the steps.

The unit stays: ground of paint 1 under the open sky. Sun, sky with thrown back light, and the sun's own thrown back light come apart from the tracer.

## Levels

Samples lie in patches of 256, in an order in which every 4, 16, 64 and 256 in a row are neighbours. So a patch has five levels, each a quarter of the one before, and the last is one number for the whole patch. That one stays for the whole fair, and comes in neighbourhoods of 128 m, the nearest first. What is larger than 40 m comes with the first of them. Until then a copy keeps the live light. The first file only says which shapes there are and where the files begin; with all copies in it it was fourteen times as large. Pictures are cut in tiles of 64 x 64 spots, each level half as fine as the last, and small tiles share a page.

What is needed how finely follows from how near a visitor can come (`REACH` in `tools/light/surfaces/demand.py`): 5 cm up to 8 m, then 10, 20, 40 and 80 cm. Files hold the light of one neighbourhood at one fineness, and `src/light/surfaces.ts` fetches them around the visitor and lets them go again. All of the fair is within reach of the 80 cm, and at first they alone filled the card four times over (16,000 pages for one place, 280 MB), so the bridge kept a smear for a shadow. Now `afar.py` gives 80 cm only up to 160 m, and faces from 24 m on a picture of 160 cm for all that is farther. One of the fullest places (0, 150) needs 5,100 of the 6,144 pages. If there is no room, what is needed here goes before what is only near.

The files of the shapes stay as they are. Whoever unpacks a piece, beside the page, finds the samples of its corners (`src/marquetry/samples.ts`) and writes them behind the corners. When finer samples come, the pieces on the card are looked through again (`mixes.ts`). `src/marquetry/coats.ts` keeps the light of the copies on the card in a fixed room.

## Making it

    CHROME_PATH=... node tools/fair.mjs                                    the fair for the tracer
    CUT=no HAND=<shapes> node tools/makeLibrary.mjs                        its shapes for the spots
    node tools/light/surfaces/eyes.mjs <layout>                            where visitors can stand
    python3 tools/light/surfaces/layout.py <shapes> <layout>/eyes.npy <layout>
    python3 tools/light/surfaces/squares.py <layout>/eyes.npy 60           the squares, and for each of them:
        python3 tools/light/surfaces/plan.py <layout> <folder> --square=<x,z,side>
        python3 tools/light/surfaces/trace.py <layout> <folder> --square=<x,z,side>
        python3 tools/light/surfaces/pack.py <layout> <folder>
    python3 tools/light/surfaces/join.py <layout> public/light/surfaces/<name> <folder> ...

GitHub's machines do all of it for the whole fair (`.github/workflows/surfaces.yml`), and its head tells which words in the message of a commit start what: tracing, going on after a stop, joining what is there so far, and drawing 42 random places with the new light and with today's (`look.mjs`). Those are drawn in software, ten minutes a picture, as the whole fair is more than the card of a hosted Mac holds. Look at every one of them before a release: numbers and chosen views have passed while a whole shadow was missing elsewhere. The whole light is some 8 GB, and the bucket is paid by its size, so sending it is a step of its own that needs a yes.

The page draws with it at `?surfaces=<name>`.

- **The samples and pictures of a shape are laid out once for the whole fair.** So squares that know nothing of each other agree on them. A square traces what has its middle in it, and the tiles beside that, so that no seam shows where two meet.
- **Light is asked densely only where it changes fast.** That is as far as the things round a spot are near: 12 short rays tell. In the open, a spot is mixed from the coarser picture, and neighbouring samples share their light. A tile that says no more than the coarser one, and has no edge of the sun, is left out.
- **What nobody can see is not asked.**
- **A point inside another body**, such as the foot of a pillar in its base, is black. It counts by how far it can look, and takes the light of its neighbours if that is hardly at all. Nothing is traced there: under the slabs of a path lies as much ground as beside them, and paths in such gaps never end. So does one that mostly sees the backs of things, as the hollow of a large body is wide and still dark.
- **A picture lies along the edge with which it is smallest.** Along the longest edge it lay across the diagonal of every wall. That is twice as large, and a copy that is stretched skews it until spots lie side by side by the thousand.
- **Trees near a square share four crowns of each form.** With one for each tree, 127 of them filled the memory. The leaves of a crown are one list, as a ray looks through each list that spans the crown: with the page's 19 it took four times as long.
- **Light meets only as many leaves as a real grove has**, about 5 m² over each m² of ground (`leafy` in `tools/light/tracer/fair.py`). Each of our crowns looks right by itself, but in the groves two or three of them lie over each other, and 19 to 24 m² hang over the ground. With half of them the shade was still nearly black (0.02 to 0.04 of the open sky). Held against A46192S from its own camera, with all leaves the shaded ground came out at 57 of 255 and the wall at 29, with 5 m² at 78 and 51, and in the photograph they have 85 and 49.
- **Leaves have their light in a block for each tree**, 8 × 6 × 8 cells round its crown (`tools/light/surfaces/crowns.py`, `src/light/crowns.ts`). A cell keeps the light on the leaves in it, without the sun that falls on them straight, and how much sun gets past what stands beyond the crown. The leaf in the page keeps its own sun, shine and shade of its neighbours, and takes only the light around it from the block. That is about a kilobyte for a tree, in one file that comes after the opening. Trunks and boughs still have live light.
- **Rays go by the number and not by the point.** A coarse spot is the mean of up to eight points, and they share the rays of one.
- **A sheet has two sides** with a light each.
- **Grain** goes with Open Image Denoise in pictures. Samples are evened out with their neighbours as far as chance explains their difference.

Three ways were left out. A number for each corner of each copy came to 6 billion numbers, as ornament has far more corners than its light has shapes. Light inside the vertices of a shape would be simplest, but needs a shape for each copy, and shapes stand dozens of times. Light in the pieces, a block for each copy, would load the light of all copies wherever one of them is near.

## Shapes ahead of their light

Simon, 26 December 2026: shapes may go live before their light is traced. A copy is known by its form and by where it stands, to 2 cm. What the stored light does not know, new or moved, wears the live light of before, and never that of something else. Shadows of the sun are live anyway. Only the soft light beside a change waits for its trace.

`[trace surfaces since SCENE SHARES]` in a commit message lays out the shapes of that commit, traces only the squares near a change, and gives all other parts today's numbers (`carry.py`). The log of `scene` prints how many squares it takes. A large shape such as the fair's ground is one: change a corner of it, and all of it waits for new light and has to be traced again.

## Proof before building

On the bridge at (3, -5), a view that failed twice with the cubes, 1.62 m high, both ways of keeping light are held against 2,048 paths for each dot of the picture (its own grain: 0.03 stops). See the table below.

| what holds the light             | off by over half a stop, within 8 m | whole view | 99 of 100 dots within |
| -------------------------------- | ----------------------------------- | ---------- | --------------------- |
| cubes, three layers from 5 cm on | 1.30 %                              | 3.29 %     | 0.97 stops            |
| surfaces, a spot each 2.5 cm     | not measured                        | 0.51 %     | 0.35                  |
| **surfaces, a spot each 5 cm**   | **0.17 %**                          | **0.82 %** | **0.42**              |
| surfaces, a spot each 10 cm      | not measured                        | 1.49 %     | 0.68                  |

Spots get coarser with the distance in all rows, so the whole view tells more about edges far off than about their size up close. With 128 paths a point the result is nearly the same as with 1,024 (0.89 % and 0.82 %).

### Samples or a value on every corner

The same view, only what lies on curved or small shapes (32,575 corners), against the same long trace:

| what a corner says          | samples | off by over half a stop | 99 of 100 dots within |
| --------------------------- | ------- | ----------------------- | --------------------- |
| a value of its own          | 32,575  | 1.75 %                  | 0.73 stops            |
| the nearest sample, 2.5 cm  | 28,931  | 1.75 %                  | 0.72                  |
| three samples mixed, 2.5 cm | 28,931  | 1.88 %                  | 0.78                  |
| three samples mixed, 5 cm   | 22,973  | 2.18 %                  | 0.79                  |
| three samples mixed, 10 cm  | 15,181  | 2.70 %                  | 0.87                  |

Mixing costs a hair here and is needed all the same: with only the nearest one, a smooth body such as a statue shows a patchwork.
