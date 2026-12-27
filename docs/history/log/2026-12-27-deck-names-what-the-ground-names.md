# The bridge's deck names all that the ground names

27 December 2026

The new setts before Italy read `south_y`, which only the open ground of both banks declares. The deck of the bridge has a list of its own in `mineral.ts` (`deckDust`) and lacked it, so its program didn't translate, and the build on the Mac mini stopped while it drew the shade. Types and unit tests can't see that. It is 0 on the deck, where nothing depends on it.
