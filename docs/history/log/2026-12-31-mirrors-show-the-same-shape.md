# Mirrors and shadows show the very shape the visitor sees

The river, pools, shop glass and the sun each had shapes of their own: plainer pylons and gilded groups, flat plates for the
bridge iron, simpler forms for whatever is painted. Marquetry chooses triangles for each eye by how large they are in its
picture, so a second shape made by hand saves nothing and can only differ. They are gone.

- `inMirrors(mesh)` in `src/kit/kit.ts` puts a mesh into every mirror. One layer serves all of them, where there were six.
- `src/renderer/tiers.ts` is gone. Traced light still works with rough masses, made where it is computed: `tools/light/masses.ts`.
- `gilding.bin` still holds the lighter lists. Nothing reads them.
- 83 places with a rule of their own became 75.

Found on the way: the test that seats the cartouche of the west arch in the iron had met the plate for the mirror. The six
pointed flower below it really hung 6 cm in front of the web. Its back now stands in the iron (inferred, as no photograph shows
behind it).
