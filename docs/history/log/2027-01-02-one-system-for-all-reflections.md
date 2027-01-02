# One system for all reflections

2 January 2027. Simon: "reflection should use one system", and of the page a day before: "reflections are wrong, there's some vertical bars and blurring".

- **River, pools, shop windows, silvered letters and bent glass** are one kind of thing now, in [reflections.ts](../../../src/renderer/reflections.ts): a plane that sends light back. The two that send most of a picture's light to the eye get a true mirror, drawn for this very picture, all others the soft light of their place. How it works: [glass](../../glass.md#one-system-for-all-reflections).
- **Gone, some 5,900 lines:** mirrors kept and followed from picture to picture, round pictures of pools, pictures of the street for each bay, cubes for bent windows, the workflow that made pictures ahead and its lists of files, the order in which mirrors waited for each other, and layers that only mirrors saw.
- **A test that takes four seconds** holds a pool, a window and a door against what really stands there (`npm run test:mirrors`). It found both faults of the first try: a sheet without room for its softer copies, and clear panes that read the softest one.
- **Drawn old beside new** from the river, Moser's canal, the bridge and the spot of Simon's picture of 1 January: the same things in the same places, as crisp. Small panes beside a large one show soft light where they showed a picture of the street.
- **Still to come over:** house windows, Pomone's door and the metal of Delza's sign.

Measured on the Mac mini afterwards: in Moser's garden a far pool that fills 0.1 % of the picture took the second mirror, a whole pass through the fair, and turning there fell from 97 to 87 % of the screen's beats. A plane now has to send 0.1 % of the picture's light before its mirror comes in, twice as much as before, and Moser is back at 97 %. One plane only was tried and dropped: where two send nearly the same, as the two pools of a court, neither got its mirror.
