# The core is told how long a metre is, 30 December

Marquetry chooses by what shows in the picture, which is the same at any size. But about twenty lengths go by whoever looks: what is a step and what a leap (20 m), what stands close (45 m), what lies in reach (80 m). They were plain numbers in metres, so a scene in millimetres or kilometres would have been drawn wrongly without anyone being told.

- **One setting, `joinParts(..., { metre })`,** 1 if not told. Every such length hangs on it. For the fair nothing changes.
- **`npm run test:renderer -- scale`** walks through a made-up scene twice, the second one 1,024 times larger. All that the card is told is the same but for its size. At rest both choose exactly the same. In motion the pictures differ in 0.06 % of the dots, as much as two walks of the same size do (0.05 %). Without the setting it is 0.78 %, and leaps are seen in every picture.
- **What is left:** cutting (`shape.ts`) keeps places to an eighth of a millimetre of the scene, or to a few thousandths of a shape where that is finer. In a very large scene that is finer than needed, never too coarse.
- **The check of names** (`tests/marquetry/general.test.mjs`) also finds peoples whose houses stood at the fair and certain places, such as "the river". A few comments named such things and now say what they mean for any scene.
- The length below which the eye's list isn't made shorter (50 million corners) was called enough for any place. It is a limit of memory, 200 MB, and says so now.
