# Limbs that bend are looked for where they are

No two trees stand alike: `bent` in `treeMaterial.ts` turns every limb by the habit of its tree. What is out of view or hidden is found by a ball round each piece of 128 triangles, and those balls were of the tree before it bends.

## Worked

- **How far off.** Over the pieces of two trees with their finest limbs, 72 to 91 % stand partly outside their ball once bent, by 1.6 m at most and 0.14 or 0.39 m on average. The simplest limbs are off by a few centimetres.
- **What it could do.** A piece that shows only because it is bent can be left out, behind something or at the edge of the picture. In a made-up scene with shapes carried 1.64 aside, 737 dots were wrong on arriving at a place ([boxes for what bends](2026-12-24-boxes-for-what-bends.md)). In the fair itself no missing limb has been seen. A piece that seemed to hang in the air at the Cours (turns-46) is a whole branch of the chestnut at (163, -127.3), with leaves in front of both ends: the joints in the tree's data lie on it, and from two other places it is joined to its trunk. The balls are as old as the pieces of trees, so the live site has this too.
- **Mend.** `geometry.userData.bends` tells for any ball in the shape how far the shader bends it at most. The balls get that much more room, once, on the processor. How rough a piece may be is still told from the shape as it is.
- **For trees** `bendsAtMost` in `treeCrown.ts` is the bound of `bent` over all habits, plus 0.1 m for the wind and for limbs kept round. A test holds it against 200,000 points of random habit.
- **Cost.** Limbs hide a little less well. Following the bend itself on the card would leave balls 0.9 m too small at most instead of 1.6, but needs the shader's own words in the choice of pieces.

Not switched on in release 46: at the Cours it draws 1.71 instead of 1.30 million triangles bare, and no missing limb has been seen in the fair. `bendsAtMost` waits in `src/treeCrown.ts` until it is cheaper. A formula that fits exactly would save 30 % of the room. The real cure is to work out each tree's own bend while pieces are chosen.
