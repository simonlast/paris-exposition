# Sound made ready behind the poster

On the Mac mini the first moment after the click on the poster held one gap of about 185 ms. A trace showed 145 to
147 ms of it in the function of `src/app/sounds.ts` that makes the `AudioContext`; nothing in the drawing took part.
The context is made while the poster still hangs now, and kept suspended. The press only resumes it.
`tests/soundsReady.test.mjs` holds that: nothing is made at the press, and nothing sounds before it.

Open: the gap after the click has to be measured anew on the mini.
