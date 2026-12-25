# First pieces of the realism push

21 December 2026 · light, ground, surfaces, checks · PRs 1, 3 to 7, 10, 11 and 14

## Worked
- Scanned plaster, stone, timber and metal on the pavilions, and rooms behind flat window panels. No extra triangles.
- Scanned gravel, sand, setts and asphalt, with roads, kerbs and gutters read from Plumet's 1925 plan.
- Traced bounced light, one sun shadow map for the whole site and a photographic tone.
- Every photo orb opens the same viewer. Eleven shop cameras were solved for it.
- `npm run perf:check` estimates frame time in a container, so nobody waits for a real Mac. Browser checks moved to GitHub's Mac runners, and a merge reaches the site in minutes.

## Did not work
- The first building surfaces took 1.4 to 1.8 times as long to draw. They were timed after the merge, not before. PR 6 brought that to 0.9 to 1.3 by sharing one texture read and skipping it where a pixel is too large to show grain.
- The geometry ceiling of 63 MB looked like a memory limit, and work was being thinned to fit it. It was only an old regression check. It is now 300 MB, and load time is guarded instead.
- Streaming detail in chunks was planned and then paused. Measuring showed that the wait came from building shapes on the main thread, not from their size ([notes](../../../research/dense-geometry.md)).
- Three scenes at once ran the hosted Mac out of memory and gave false failures. It now compares with M95 only.
- Nine shop photographs lost their orbs, because the Musée des Arts décoratifs does not allow reuse.

## Open
- The sky toward the sun was flat. Release 2 replaced it.
