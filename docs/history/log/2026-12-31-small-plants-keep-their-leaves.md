# Small plants keep their leaves until they are a few dots wide

With one level at 0.75 of a dot, the grass in the joints of Moser's paving stood on the far side of the pool as single, almost black triangles, and the roses at the entrance had flat shards.

Every step of 80 kinds of plants was drawn at the distance where it comes in, from three sides and at up to twelve places between the dots, beside every leaf:

- Steps that come in while a plant is over 40 dots wide are right: cover within a few hundredths, off by 1.3 to 2.3 times what the card is off by itself, as `measure.ts` wants it.
- The last one or two are not. A low rose of 22 dots became 4 triangles that cover 1.84 times as much as its leaves, a standard rose 3 triangles and 2.16 times, joint grass 4 triangles and 1.23 times. They are off by three to six times what the card is.

The cause: under 24 dots a shape was not judged by its picture, and its steps were let in at half their error. `putRight` in `store.ts` multiplies those errors by 1.5 as a mass of leaves is taken in, so the last steps come in exactly where they did at 0.5 of a dot. No file is cut again, and all steps before them keep their gain.

Open: such a plant has steps between about 600 triangles and 5, but their errors lie so close together that they hardly get a distance of their own. The next cut should judge small shapes at many places between the dots, and then `putRight` goes.
