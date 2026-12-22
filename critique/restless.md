# What flickers when you move

Release 13, 22 December 2026, on a hosted Mac. 287 short movements: past every pavilion, at every station of the walk, through every public room, and round the palaces, the bridge and the esplanade at 35 and 120 m. [How it is done](README.md#walking-the-site).

A solid patch of red means that two surfaces lie in one plane, or cut through each other at a slant. That is a fault of the model: move or cut one of them. A scatter of red dots means detail finer than a pixel. The steadier picture in `d9a806b7` should calm those, so measure again before working on them one by one.

Rank 1 stops you at once, rank 2 you notice when you look, rank 3 is small. Every link opens the live site at that spot. Places are x, height and z in metres.

| Rank | What flickers | Where to stand | Which spot | Owner | State |
|---:|---|---|---|---|---|
| 1 | Poland, painted hall: two floors lie at the same height, and both show through in shifting patches. Nothing else in the sweep comes near it. | [inside-76-66-floor](https://simonlast.org/paris-exposition/#0,201.73,-121.13,1.62,90,-25,0,-1,explore) · [inside-76-66](https://simonlast.org/paris-exposition/#0,201.73,-121.13,1.62,270,0,0,-1,explore) | 206, 0.4, -123 | Cours-la-Reine | Simon saw it too |
| 1 | Trees with the sun behind them: a whole patch of the crown jumps in brightness within one 2 cm step. The likely cause is `unveiled()` in `src/renderer/contact.ts`, which turns the glare on when the sun finds a gap between leaves. Read from the code. In release 12 it showed at plot 59, in release 13 at plot 131. | [place-127-131](https://simonlast.org/paris-exposition/#0,-269.71,-32.92,1.62,248.78,6.5,0,-1,explore) | the sun in the tree | Interface | Open |
| 1 | Central basin: a strip of paving inside the rim fights with the slab below it. | [inside-40-37b-floor](https://simonlast.org/paris-exposition/#0,-5.35,282.92,1.62,67.5,-25,0,-1,explore) | -3.4, 0.2, 283.6 | South esplanade | Open |
| 1 | Lawns by the Petit Palais glitter three times as much as before, because dark tufts now stand on near-white ground. The other lawns became calmer: by Sweden the crawl fell from 2.6 to 0.9 %. | [route-3](https://simonlast.org/paris-exposition/#0,168,-184,1.62,0,0,0,-1,explore) · [route-4](https://simonlast.org/paris-exposition/#0,272,-184,1.62,15,0,0,-1,explore) · [place-103-95](https://simonlast.org/paris-exposition/#0,146.55,-183.17,1.62,27.36,3.9,0,-1,explore) | all over the lawn | Ground | New |
| 2 | North doors of both southern wine towers: the bottom of the leaves lies in the same plane as the wall behind. | [place-11-6](https://simonlast.org/paris-exposition/#0,-49.19,277.23,1.62,190.06,19.18,0,-1,explore) · [place-6-6](https://simonlast.org/paris-exposition/#0,48.62,277.23,1.62,170.05,19.18,0,-1,explore) | -50, 0.2, 289.1 and 49, 0.2, 289.1 | South esplanade | Open |
| 2 | Quay below the wall: two wall faces overlap at the corner and show a chequered patch. A second corner like it, at -139, -5.5, 70.8, is now behind trees. | [place-57-54](https://simonlast.org/paris-exposition/#0,71.17,71.74,1.62,34.61,4.55,0,-1,explore) | 85.4, -5.6, 48.4 | Ground | Open |
| 2 | Roubaix et Tourcoing: the sides of the stepped gable fight with the blocks beside them. | [place-22-16](https://simonlast.org/paris-exposition/#0,22.25,332.54,1.62,176.17,5.85,0,-1,explore) | 15.9, 7.3, 351.2 | South esplanade | Open |
| 2 | La Maîtrise: the pleats behind the narrow window left of the door cut through the glass. | [place-42-40](https://simonlast.org/paris-exposition/#0,40.47,207.02,1.62,178.87,7.15,0,-1,explore) | 42, 2.8, 218.8 | Arcade | Open |
| 2 | Halte-relais: the corner of the red tiled wall has two faces in one plane. | [place-109-110](https://simonlast.org/paris-exposition/#0,-148.52,-160.04,1.62,330.27,8.32,0,-1,explore) | -149.9, 2.9, -182.4 | Italy | Open |
| 2 | Cour des Métiers, roof beside the wine tower: a pale strip along the lower edge flashes. So do the seams of the long roof in front. Both are thinner than a pixel from the air. | [air-esplanade-35-90](https://simonlast.org/paris-exposition/#0,90,380,35,270,-21.25,1,-1,explore) | left of the picture | South esplanade | Open |
| 2 | The small evergreens glitter far more than any other plant. | [place-23-17](https://simonlast.org/paris-exposition/#0,-21.81,333.65,1.62,183.74,6.3,0,-1,explore) · [inside-0-1](https://simonlast.org/paris-exposition/#0,0,531.5,1.62,0,0,0,-1,explore) | -16.7, 2.3, 341.5 | Trees | Open |
| 2 | Poland's glass spire: the bars between the panes are thinner than a pixel. | [route-10](https://simonlast.org/paris-exposition/#0,148,-124,1.62,75,0,0,-1,explore) | the spire in the middle | Cours-la-Reine | Simon saw it too |
| 3 | The Eiffel Tower crawls from everywhere, because its lattice is thinner than a pixel. | [air-esplanade-35-90](https://simonlast.org/paris-exposition/#0,90,380,35,270,-21.25,1,-1,explore) | on the horizon | River and city | Open |

Not faults: leaf edges and window bars always show a thin red line, and gravel at your feet a few dots. In a container without a graphics card gravel shows far more than on a Mac.

## Cured

- The foot of the Grand Palais roof, which Simon saw in release 12. In the closest view the crawl fell from 1.8 to 0.6 % and no solid patch is left.
- The slivers of paving beside the river wall. The wall has moved, and none show at the same station.
