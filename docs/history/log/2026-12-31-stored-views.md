# Far things as cards with stored views

31 December 2026. The builder, its text for the card and its tests. The fair's [far trees](2026-12-31-far-trees.md) use the text, and draw their views on the visitor's card.

- **What.** `src/marquetry/storedViews.ts` turns any far shape into a card of two triangles that faces the eye. It stores colour, cover, facing, sky and depth from many directions over the upper half. The light is worked out when it is drawn.
- **Why.** Clumps still need about one triangle a dot. A chestnut takes 1,750 triangles today at 300 m and 5,800 at 150 m. One card at 300 m was judged far nearer to every leaf drawn, walking past and flying over. At 150 m it is noticed.
- **Sharp, not mixed.** Mixing the three nearest views blurs. Each dot takes one view by chance, mostly the nearest, always the same one for the same spot.
- **Depth matters.** Without moving each dot by its depth the likeness is a sixth worse. Two steps are enough.
- **Averages must stay true.** One direction a dot made dark specks and grew too bright from afar. The sheets hold the mean of normal times normal instead, which mipmaps average without a fault.
- **On the Mac mini**, 2,676 by 1,612 dots: 288 trees at 300 m take 0.26 ms, 1.20 as today's leaves, 1.59 as clumps, 0.83 as eight cards. 320 at 600 m take 0.13 for 0.39. Before the change above, which reads one sheet more.
- **Judge far leaves against many points a dot.** With 64 the truth is smooth. Today's far trees are twice as far off and too dark in their shade, the card is 3 % too bright.
- **Memory**, three bytes a dot once pressed: 1.8 MB a kind of tree, a third more with mipmaps.
- **Set aside.** Eight cards, one a bough: same look, three times the time. A whole grove as one card: poor when walking past, and its trees are only two triangles each.
