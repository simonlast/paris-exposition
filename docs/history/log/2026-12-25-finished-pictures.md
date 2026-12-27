# The finished picture that wasn't finished

`node tools/proof.mjs arriving` compares each picture of a fixed flight with the same one fully
loaded. For release 54 two finished pictures differed by 0.52 %, more than the flight itself (0.22 %).

- **Cause:** the tool finished the view of six frames earlier and played up to the one wanted. In a
  fast turn those six frames bring things into view that nobody had asked for yet. The largest pair
  (2.83 %) never came back, so it is the likely cause and not a proven one.
- **Not the scene:** at all 26 places nothing changes while one stands still with the clock held.
- **Mend:** the wanted view is finished first, then the earlier one. Two finished pictures now differ
  by 0.01 % in flight and 0 walking. In the turn at second 16 up to 0.3 % is still uncertain.
- **Release 54** reads 0.16 % in flight and 0.06 % walking with it, 0.22 and 0.09 without. Releases
  48 to 50 were measured without, so compare only 0.22 and 0.09 with them.
