# Right proportions before detail

Simon, 22 December 2026: "The head is like way too small. I think you need to dig deeper on like how you're preserving like proportions and scale and like perspective across these statues."

The head of the woman with the garland came out a fifth too small because the shaping model guessed its own camera, here 7 degrees too high, and because critics who see only our shape do not notice wrong proportions. So the body is measured first, through the plate's real camera, and the carving is made to fit it.

## Steps

1. **Mark the plate.** Enlarge the figure and write the pixels of crown, chin, nose, shoulders, elbows, wrists, navel, hips, knees, ankles, toes, and the outline where a limb shows its edge. Ten marks are enough to start. Leave out what you can't see. Example: `garland.json`.
2. **Find the body.** `python fit_plate.py garland.json out.npz`, half a minute. A jointed human body ([Anny](https://github.com/naver/anny), Apache 2.0, `pip install anny`) is posed, sized and turned until its points meet the marks through the survey's camera. Bones keep their lengths, both sides stay equal, soles stay level, and hidden limbs stay plain. Look at `out.jpg`: the outline must follow the plate, and the body must stand well from the front and from the side. A shadow on a wall or a second plate settles what one view leaves open.
3. **Read the numbers** in `out.ratios.json`, in percent of the standing height. `headAgainstBody` says how far the artist went from nature. Keep that. An average body is not the aim.
4. **Give the carving that body.** Either pose and size the parts before they are joined, or carry a finished carving over: fit the body to the carving as well, then bend space from the one body to the other (thin plate spline over some 400 points). Move head, hands and feet as whole stiff pieces, never bend them. Pull a wrong outline by moving the joint in step 1, not by pushing the skin: that leaves dents.
5. **Limbs the plate shows only from one side** come out flat or melted together. Take them from the fitted body, sunk into the stone behind. That is what gave her two legs from the front.
6. **Look through the plate's camera.** `node tools/sculpture/inplate.mjs CAST PLATE-ID x0,y0,x1,y1 out.jpg` draws plate, ours and our outline at one scale. Measure head and head width on it for `ratios` in `docs/critique/statues/rounds.json`, and put the picture beside the sheet as `N-plate.jpg` for the critic.
7. Only then the all-round sheet and the critic.

For a draped figure mark the joints you can place under the cloth and give them more doubt (`loose`). For a child or an animal this body does not serve.
