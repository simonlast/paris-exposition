# Shadows stay while they are drawn anew, and flecks of sun are round

27 December 2026

Simon: "was walking and just saw shadows on the bridge disappear an dreappear quickly", and of a shaded wall under a tree: "what's with the radial white shadow highlights here? looks kinda fake, like there's a bug with our shadow rendering?" Both were faults, and they have nothing to do with each other.

**Shadows that blink.** The sun's map is drawn anew, a quarter at a time and right over the good one, whenever finer shapes have come. The card chooses what belongs in it into a list. That list is given back after ten seconds without use, and the next one is only as long as what was drawn since the last rest: often one strip at the rim, a hundredth of a quarter. So the next redraw found no room for most of its shapes, and what finds no room throws no shadow until the card has told so and all is drawn once more.

- A part that goes over a good one is now tried first: the card chooses for it and nothing is drawn (`shadeFits` in `src/marquetry/joined.ts`). Once the list is long enough, that same choice is drawn. It takes about two pictures more, and nobody sees them.
- `node tests/marquetry/redrawn.mjs` stands, walks and stands again with a short list. Drawn at once, a fifth of all shadows was gone for six pictures. Tried first, none is.

**Flecks with torn edges.** Behind a crown a shadow is spread over a disc of 20 cm. 48 samples were strewn over it, and where the first ones met no sun the rest were not taken. A gap between leaves is often one dot of the map wide. Some pixels hit it and others missed it, so its fleck was flat and had the outline of the strewn samples.

- The disc now lies over the dots of the map themselves. Every look falls on a corner between four dots, so none is left out or counted twice, and its weight sinks to nothing at the rim of the disc. That is some 22 looks in place of 48, and no pixel differs from the next by chance.
- The disc is wider by √1.5, which spreads an edge exactly as far as the even one did.
- Ground seen at a slant, where one pixel covers a strip, and glass roofs keep the strewn samples.
