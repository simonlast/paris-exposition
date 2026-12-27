# How the trees are made

December 2026. Replaces the photographed twig cards of the first grown trees.

## What was tried

| | A, chosen | B |
|---|---|---|
| Idea | Every leaf is a small opaque shape | Boughs photographed from 16 sides and turned to the eye |
| Close | Crisp leaves, real gaps, limbs show between them | Smears into moss within about 15 m |
| Far | Fewer, larger leaves from the same tree | Full and heavy, good |
| Cost | No cutout, so hidden leaves cost no shading | Large cutout squares overlap many times |

B lives only in this note. A won because visitors stand under these trees.

## Recipe

1. `node tools/plants/grow.mjs` grows four trees and writes `src/plants/trees.bin`
   (`--check` compares). Buds compete for light in a shade grid, so the clear
   trunk, the few limbs, the layered boughs and the holes are results, not
   drawings. Method: Palubicki et al. 2009, "Self-organizing tree models for
   image synthesis".
2. Each tree keeps 24,000 leaves with a leaf area of about 540 m². Fewer than
   about 10,000, or leaves under 25 cm across, and the limbs and the sky
   show through as they never do in the plates.
3. Every leaf stores the sky it sees and the sun that reaches it from four
   sides, measured through the leaf mass and a hedge of neighbours. That is
   what makes the inside of the crown almost black.
4. `src/plants/treeCrown.ts` draws sixteen leaves per instance and reads their
   places from a texture. Leaves come in an order whose every prefix covers the
   crown, with hidden leaves last. A distant tree draws the first few and
   enlarges them. Method: Cook et al. 2007, "Stochastic simplification of
   aggregate detail".
5. From the ground, trees inside a grove use the count of a tree up to five
   times further away. Their neighbours hide them.

## Against the photographs

- Trunk 45 cm thick and nearly black: A45403, A45526, A45677.
- Base of the crown ragged, at about a third of the height: A45526.
- Rows close into one mass: A45677, A45415.
- Esplanade groves: rows 5.35 m apart and the holes between them are read
  from the vertical air photograph of 24 May 1925 (IGN, A-145_0002). The 7 m
  spacing along a row is estimated.

## Known gaps

- Four forms are grown. Each tree bends its form its own way (`treeHabit` in `src/plants/treeMaterial.ts`: trunk, longer and shorter sides, uneven skirt). The branching pattern itself still repeats. Trees fitted to a photograph keep the form as grown (`exact`). The elm grows by the same rules and differs in outline and leaf.
- From below, chestnut leaflets show a midrib and veins on one triangle each. Within 1.2 m they are folded, with a rim and a stalk. Thick boughs still kink at the joints from an arm's length.
