# L'Acropole, goods and painted glass

22 December 2026 · Bridge shops

Shop 23 had a blurred cut of the autochrome in all six lights and a few plain shapes on the shelves. A47195 has the colours and the goods. Maciet 309-20-39, a link only, shows the same front sharply in grey.

## Worked

- **Two photographs of one painting.** Each light of the sharp plate is laid over the autochrome. Every pen line is followed as a stroke with its width, and the colour comes from the autochrome without its grain. Lines stay sharp at any distance and nothing is made up. Only the strokes are stored.
- **Looking at both plates told us what the thing was.** The lights over the doors are not painted. They are iron birds on clear glass, now forged as shape, with twisted bars and tulips.
- **Statuettes from soft-joined solids.** `tools/storefront/figures.mjs` blends limbs, body and folds as one solid and skins it once, so an arm grows out of a shoulder instead of being stuck into it. A face needs cells of about a millimetre.
- **Goods placed by their pixel.** Each piece is given the point where its foot stands in A47195, and the camera finds the spot on the shelf. The test puts nine of them back into the photograph.

## Did not work

- Pieces placed only by their foot can lean through the slanting glass. They are now pushed back by their own radius, and a test checks every corner.
- Stripes from a texture coordinate that folds back on itself inside a cell came out mirrored. The grid needs a point at the fold.

## Left open

- Faces, fingers and the flowers of the wide skirt are smaller than the grain of the autochrome. They are inferred from the pose and the light.
- The outer left light is under glare in the only colour photograph.
- The pale shape behind the middle stile is still unread.

## Second look, 23 December

A critic saw only A47195 and failed it at 2.5. It did not have the Maciet plate, which does show the dancer, the couple, the white boxes and the leather case, so those stay.

- **The white figure was wrong.** Maciet shows a gathered blouse with loose sleeves, a band under the chest, a long tunic with one deep fold and a hem that hangs in a lobe over bare shins. It had a bare chest and a cylinder for a skirt.
- **Chairs** are now one upholstered shell with a rolled edge, piping, a deep front and short feet, as in Maciet x700 to 800. Their crests fall within 3 pixels of A47195. The desk is a closed one on two pedestals.
- **Shelves** are glass on clips and stop at their hangers.
- **Wallpaper** has thin reed-like sprigs, wide apart. The small sickles were a misreading.
- The blue jar has a soft pale collar, not one with cracks, the round pot is dark and glossy, and the gilt on the tall vase is a broken streak, because no leaf in it can be read.
- A test that compares two meshes with `assert.equal` prints both when it fails and fills the memory of the machine. Compare with `===` inside `assert.ok`.
