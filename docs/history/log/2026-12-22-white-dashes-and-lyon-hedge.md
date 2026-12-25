# White dashes under the trees, and the hedge at Lyon

From the walk through release 28, views 44, 95 and 46.

## Worked

- The dotted white line at eye height was the kerb of the central avenue, 95 to 150 m away. A straight kerb was one triangle up to a hundred metres long. Seen edge-on it is thinner than a pixel, its depth comes out wrong, and it shows through trunks. `src/ground/border.ts` now cuts kerbs into runs of 12 m, and `leaveOutSlivers` takes a distance from which level faces of narrow strips are left out. Upright faces stay, so the line of the kerb does too.
- Finding it with arithmetic. The rows and columns of the dashes, the height of the eye and the ground give a place for each dash, and all lay on x 8. Do that first.
- The hedge west of the Lyon pavilion, and those of the sculpture court, are leafy to the ground (A45488, A45415). Side shoots in two ranks fill the foot in `src/south/lyon.ts` and `src/south/longGallery.ts`.
- Shade inside a grove. The openness baked into a crown is that of a tree standing alone, so leaves in the middle of the quincunx glowed as if sky stood behind them. `clearing` in `src/treeCrown.ts` reads the light of the place itself (0.6 to 1.2 in a grove, more by a street) and dims both.

## Did not work

- Hiding half of the scene after another. Taking parts away changes the sunlight and which shapes are drawn together, so the count of white pixels means little.
- Raising the rule for thin strips without cutting the kerbs. One corner near the visitor keeps the whole triangle.

## Open

- The rows by the Vacherot garden also use bare `quickset`. A45578S shows some stems there, so they stay.
