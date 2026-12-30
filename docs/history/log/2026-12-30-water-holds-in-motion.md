# Water keeps its detail in motion

30 December 2026. Asked by Simon: "reflections in the water look really terrible when you move. It's like blurry or something."

- **Seen** through the walk's own last steps, with 0.6 of the dots across, on a made-up pool before a hedge: walking past, the water kept 29 % of its detail, the hedge above it 76 %. The older test drew without those steps, so it was blind to this.
- **Why, pools:** three quarters of each dot come from the last pictures, looked up as if the reflection were painted on the water. Its image stands far behind the surface and moves otherwise. That is as old as drawing with fewer dots in motion. The calmer pools of release 55.82 only made it softer still.
- **Why, river:** its waves run by themselves, up to several dots a picture, so the last pictures blurred them. And its finish measured itself by the fewer dots, so the finest waves went missing.
- **Now** each water says what it shows (`src/renderer/images.ts`): how far off its image is, or that it stirs. Pool 80 to 88 %, river 52 % for 43 %, where still waves come to 62 %. Sunk basins look as closely as every other finish (`grain.ts`).
- **Tried and left:** looking the river up by its image as well. Worse, 14 % for 20 %, as its waves break the image up.
- **River, a closer look at its waves:** 60 %, but the first version cost about 1 ms more from the quay (19.2 and 19.1 ms for 17.6 and 18.2). Taken out as the likely cause.
- **Cost:** no pass and no picture more. Water in view is drawn a second time as one number a dot, and water behind something stops after one look. Times have to come from the Mac mini.
- **Left:** a pool's mirror has 1,000 rows for a whole view, half of a large screen's, moving and standing alike. Finer ones make the mirror itself dearer.
- `npm run test:mirrors -- --webgpu --only=moving` fails without the change.
- In the built site the first two tries stood black behind the door. The water is drawn once more outside the scene, whose shapes let go of their numbers once they are joined, and the build had left out lists that nobody seemed to read. Now it has a small shape of its own, with corners and places only. `tests/opens.mjs` opens the built site and finds such a fault in seconds; tests from the sources can't.
