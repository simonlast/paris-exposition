# A packed picture waits for its turn

The card packs pictures beside the frames to save memory (`packSome` in `src/marquetry/gl.ts`). The old storage was let go in that very moment, so every group of draws that had been written down with it was void and had to be written anew in the next frame. In a test where one picture hangs on 30 things that were 90 groups at once, now at most 6.

Now the old storage stays for 600 turns of the card. What is written down goes on with it, as both look the same, and takes the new one when its turn comes, which it does within 72 frames anyway. Then it goes, and whoever had no turn finds out before the next play. A picture that somebody writes into shows that at once, as before.

`npm run test:renderer -- hard 'a picture in many places is packed'` guards both: how many groups are written at once, and that nothing reads what is gone.
