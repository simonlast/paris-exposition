# Large shapes open light

23 December 2026 · Loading

## Worked

- The build gives every large ready-made shape a light version and puts the full one in a file by place (`tools/light.mjs`): 776 shapes. The site opens with the light ones, takes in full what the opening view would show too coarsely, and fetches the rest by view, through the same queue as late statues and plants.
- Nothing names any building or object. The measure is the same for all: a light version may stray 5 cm, or 11 cm if it stands more than 150 m from the main gate, and takes over only from as far away as that is under a pixel. A new building needs no word about it.
- Joined drawing keeps room on the card for each full shape. It arrives a megabyte at a time and takes over between two frames, so nothing is joined or compiled again.
- `npm run check:ready` now puts the fair together with the full shapes too: all 24,918 parts are the same to the last bit as without any files.

| Main gate, before the first picture | Before | Now |
|---|---|---|
| Ready-made shapes that every visit needs | 221 MB | 81 MB |
| Shapes sent to the card | 1,767 MB | 1,106 MB |
| Triangles in the first frame | 22.4 million | 19.8 million |

- Two old faults came up on the way. Shapes with loose normals or colours lost them in their simpler versions, so 48 of them were black from far away on the live site. Those are repaired in `src/renderer/tiers.ts`.

## Did not work

- Simplifying by place alone. Walls with many small colour patches barely got lighter. Colour and direction now count as part of the distance, and corners may move across seams.
- Letting many small things go together. A lattice or a row of balusters vanished as a whole, though each part was small enough. A light version must keep four fifths of the surface, or a stricter one is tried.
- Stopping at the first empty piece. A shape drawn in several places lost all but the first of them until its full form came, which took parts of the main gate out of the first picture. There is a test for that now.

## Open

- About 20 MB of large shapes still come whole, because a builder changes them after unpacking.
- The time on a Mac. Drawing in software in a container takes 137 to 200 s with either version and says nothing about it.
