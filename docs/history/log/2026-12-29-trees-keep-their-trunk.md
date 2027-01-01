# Trees keep their trunk and throw no blocks, 29 December

Simon, at the entrance on a laptop: the shadows of the two cedars were a few huge triangles, and the trunk vanished on coming closer and was back after some seconds. Both were filmed on the Mac mini on every first walk: the wood was gone for 0.6 s, and for 7 s on a page three times slower.

**The trunk.** The wood of a tree is not one shape with steps but a separate one for each distance. At 32, 20, 12 and 7 m the tree went from one to the next in a single picture, and nobody asked for the next before it was drawn. Of the wood that is due from 12 to 20 m the simplest pieces hold no trunk at all. Now a tree keeps the wood it has until the next can be drawn to within three times of what one can see (`src/renderer/standIns.ts`). The next one is asked for ahead, from one and a half times its distance. Whoever leaps there gets the nearest wood that is good. The two simplest woods of each form come early and stay, so there always is one.

**The shadows.** The crisp shadows close to the visitor opened after 8 s, whatever was missing. Until then the large map, drawn ahead from the finest shapes, has the shade. Now they stay shut as long as anything close by, or any form of tree, lacks its outline, and as long as anything is on its way where the large map has the shade. After a leap the same holds.

`node tests/marquetry/trunk.mjs` walks up to three trees while their shapes come late. Before, 4 % of the cedar's wood was left. Now it is never under 60 %, which is what two woods of different fineness share.
