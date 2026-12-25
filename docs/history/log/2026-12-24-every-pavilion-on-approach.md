# Every pavilion on approach, and a black picture

24 December 2026 · Marquetry, Cours-la-Reine

## Worked

- `node tests/marquetry/walkUp.mjs --pavilions` builds each form of the Cours in plain paint and holds it at 82, 58, 36 and 18 m against its whole shape with as many dots. About 25 s each in a container. It shows what the simpler shapes do, without the finish. **Of its 316 forms 315 passed: no tone jumps, and few are further off their whole shape than 3 of 255** (Tisserand inside 6.3, the Austrian wares 4.9). 'Ecole inside' did not: seen from behind through its thin inner walls, the skirting shows through at 36 and 18 m. In the fair the school's outer walls stand before it, so it was left. So what still flickers on approach there does not come from the shapes. Look at the finish, at what is switched at a set distance, and at what arrives late.
- **It found a fault of the renderer.** Where nothing drawn has a finer step, the lists of what is missed stayed at the 16 bytes they start with, and those could not be copied or cleared (`needs` and `past` in chooser.ts). The card then refused the whole frame: shadows were missing, or the picture was black. In the fair there are always finer steps, so nobody has seen it there. `check:walkup -- panes` fails without the mend.
- The shadow comes up to thirty frames after the shapes that cast it (`recast`), so a test has to wait for `sunBehind()` as well.
