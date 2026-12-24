# Roads and gravel walks of real dust and stones

22 December 2026 · Ground · round the Sèvres arch, used on every road and walk

Simon: "sevres arch looks fake. and the ground and stone around it ... all feels a bit 3d and fake".

## Worked

- The cause: a flat dust colour covered up to 94 % of the scanned road, and heel marks, tyre lines and pale pebbles were airbrushed over it. Nothing on the ground was between 2 cm and several metres in size.
- Plate 753 (28 April 1925) laid flat at 160 pixels a metre shows what a road of the fair had: 2 to 4 % contrast at every size from 1 to 80 cm, drifts of loose stone between the wheel lines, pale broken streaks where tyres ran.
- `dusty` in `src/ground/dust.ts` joins two scans of real ground, packed dust (Ground079L) and bedded stones (Gravel030). They meet by the height of the stones, so where the ground is worn only the tops show. Each stone throws a short shadow. The slow layout only decides how much stone there is, never the colour of a patch.
- Walks use the same function at a finer scale and a little greyer. Road and walk now look like one place.
- Dust and grit lie on the kerb tops and thicken in the last 60 to 70 cm of road before the kerb. The dark strip at the foot is 8 to 34 cm wide.
- Blind judge on the scene: old road 3 of 10, new road 6. The slate-dark stones, smears far off and bare kerbs from that list were mended afterwards.
- The black specks by the bridge kerbs were loose stones whose colours had rounded to nought: `setColorAt` writes fractions, and the array held bytes. Use `instanceColor.setXYZ` there.
- Estimated frame time: 6 % more on the avenue, 1 % in the garden, with a similar spread between runs. Flicker at A45551 0.01 %.
- The north square has the same ground in the warm tone of A45534. Its old speckle, one size of grain everywhere, got 3.5 of 10 from a second blind judge while the road by the arch got 6 to 7.5.
- Wheel tracks have relief: `rut` tilts the ground, so one lip is lit and the other shaded.
- `kerbFoot` adds the round step of the Sèvres basin to the kerbs, so dust gathers there too.
- Banked lawns get two rows of small uneven tufts at the foot (`bankFoot` in `src/gardens.ts`). Whole tiles sank into the curve there and bared the painted ground, which made the lawn look like a swollen cushion.
- The pavement round the Sèvres garden is one smooth oval, up to 3 m from the halls, traced from the air photograph with its contrast raised: `sevresIsland` in `src/ground/layout.ts`. It had hard corners before. A47976 agrees within a metre in the north-west and lies 2 m farther out in the west.
- Scans at 1024 pixels look the same as at 2048 in the scene.

## Did not work

- The plain scan alone scored well close up, but repeats and has no wheel lines.
- A pattern made from the measured contrast of plate 753 looked like noise (3.5 of 10).
- Few large stones on soft dust looked pasted on. Many small ones that grade into the dust do not.
- Dark patches read as damp. Everything is dry, so the layout changes stone, not tone.
- Streaks along the road smear into brush strokes when seen across from far off. They fade with distance.
- Sharper filtering of the ground pictures (12 samples along the view, not 4) hardly changed the soft streaks in the middle distance, and the avenue took 25 % longer to draw. The streaks come from the slow layout seen at a low angle.

## Open

- Third blind judge: road close up 7.5, round the arch 6, lawns 5, north square 3.5. Its three worst faults are shadows. After those come soft streaks in the middle distance, and kerbs without chips or tone differences.
- Long shadow edges step, and shade on pale ground turns blue. Both belong to the light.
- The two scans add 3.2 MB to the ground pictures.
