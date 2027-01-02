# Two small shadow maps are drawn when something came for them

29 December 2026 · Make trees and walking faster

The shop DELZA on the bridge and the quay's passage have small shadow maps of their own (`src/renderer/sunlight.ts`). The Mac mini's lists show them drawn again up to eight times in a second on the bridge, and two or three times even in Moser's garden, 170 m away: 3 to 8 ms in each of those pictures.

They were drawn again whenever anything finer had come for the sun's large map or for any mirror. And as each drawing counted as a mirror that still lacks something, it asked for the next, for them and for all mirrors.

Now each is asked by itself whether it lacked something that has come since (`mapLate` in `src/marquetry/joined.ts`), only from less than 120 m, and mirrors no longer wait for them. A comparison looks from any distance.

A test in software draws such a map once, looks around for 300 pictures and compares it with three.js alone. Card time: open.

The test found an old fault on the way: with a colour behind the scene, three.js cleared such a map before each kind of shape, and only the last kind stayed. The fair has no such colour, so nothing was wrong there.
