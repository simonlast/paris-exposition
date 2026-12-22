# No more dark circles, and wheel lines on the roads

22 December 2026 · Ground

Simon, 22 December: "you added some like darker circles on the road next to the Grand Palais near the entrance. That looks kind of fake from the aerial view. We should eliminate kind of like obvious repeating patterns."

## Worked
- The circles were painted shade in the city's ground picture. The trees of the avenue outside the gate had been cleared to match postcard 696, but their shade stayed behind, one equal disc per tree. It is gone.
- Trees that do stand there keep painted shade, now with a ragged crown of its own for each (`tools/treeShade.py`, which `tools/parisCity.py` calls).
- The street noise outside the site ran in squares. Each layer is now turned another way. The road stains of the site came round every 46 m, and now mix two layers of unlike length.
- Wheel lines follow the kerbs and curve round the basin, as in the air photograph of 24 May 1925.

## Did not work
- Breaking the wheel lines with noise stretched north to south. Round the basin it cut them into short, even combs, a new repeat of our own. The noise is now as long as it is wide, and the tyres differ in width and weight.
- Leaving out all painted tree shade. Trees outside the site cast no real shadow, so they seemed to float.

## Open
- The picture was cleaned by filling each old disc from its edges, because the survey download was not at hand. Running `tools/parisCity.py` again would give the same result cleanly.
- Smooth ground a few metres from the eye still lacks stones and patches (753, A45594S).
