# What each dot of the scene needs is found once

27 December 2026 · Make trees and walking faster

On the Mac mini the picture that fills the whole screen in motion was slower than the one it replaced: Moser's garden 30 ms a picture for 25, though a third fewer dots of the scene were drawn. Every step after the scene ran over all 5.9 million dots of the screen, and each dot read the pictures before it about 95 times.

## Changed

- The smoothed contact shade, the small shadows of far fronts and the nearest depth around are the same for all dots of the screen that lie in one dot of the scene. They are now found once for that (`calming` in `src/renderer/contact.ts`), at 1.6 to 2.4 million dots.
- Steadying asks for the neighbours' colours only where something of the pictures before is kept.
- The wide veil of light took 16 reads for each dot, for a soft picture that weighs 0.6 percent out of doors. It is made with one dot in eight each way.
- Laying the scene out over the screen passes over samples that lie too far off.

About 35 reads are left for a dot of the screen, and 40 for a dot of the scene.

## The same picture

Example garden, walking, 1.57 and 1.93 dots of the screen to one drawn: 0.3 percent of the dots differ by more than 4 of 255, single specks in flowers and grass. At rest no dot differs by more than 1.

## Open

- What it costs on the Mac mini.
