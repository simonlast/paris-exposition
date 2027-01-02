# The gate's file leaves out what nobody sees there

28 December 2026 · Open the scene faster as detail grows

- The file that the door waits for held 1,254 shapes, 47 MB. Of 515 of them, 16.3 MB, not one dot shows from the entrance, whichever way one turns: mostly houses of Paris behind other houses. The page had asked for them because it hides in rough boxes, and to be safe.
- `node tools/makeFirst.mjs --covered` now takes them out of the list, and so does every build on a Mac. `tools/coveredPage.js` asks the card for each mesh of the fair from the entrance, from 1.5 m to each side and to all four sides. 18,264 of 26,471 neither show nor stand within 100 m.
- A shape that hides may still throw its shadow where one looks. So the same page notes every dot that shows, looks from the sun, and keeps whatever stands in a ray to one of those dots. That is 88 more.
- What was left out is there in its simplest form from the first, and comes finer once it shows, as everything away from the gate.
- `tools/unseenPage.js` finds the shapes of a mesh by where it stands. Plants that stand everywhere count as well.
- A container's store of shapes can be a mixture of several versions. Counts of bytes have to use the first file of the Mac's own build.
