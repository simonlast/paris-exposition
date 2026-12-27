# Pavillon des Renseignements et du Tourisme, plot 106

Robert Mallet-Stevens, architect. Ch. Garrus, engineer. Model in `src/places/outer/tourism.ts`, words in `src/kit/signs/tourism.ts`, camera of the plate in `src/archive/surveys/generalSurvey.ts`.

## Main evidence

- [Report, vol. II, plate VI](https://cnum.cnam.fr/pgi/sresrech.php?4XAE94.2/0097) (CNAM-II-6), the best photograph: the whole tower, the platforms, the board of services and the coach stand.
- Report, plan VII, G. 64: floor plan of the pavilion at 12.74 pixels a metre in the scan. It gives every wall, the four feet of the tower, the five doors of the lean-to and the bed beside the porch. For measuring only.
- [Air photograph A-144_0025](../sources/README.md), 24 May 1925: the roofs, the parapet that hides the skylight, the round ventilators.
- The architect's perspective (740 below) for the red and for how the platforms meet the wall. Its board says AVIATION where the built one says CHANGE and BANQUE. The plate decides.

## Older evidence

- [Agence Rol, 100132, 21 April 1925](https://gallica.bnf.fr/ark:/12148/btv1b53145086f), BnF, public domain. Inspect x650–887 y1730–2140 on the 8470 × 6167 image. The pale dial occupies about x701–805 from y1930. Its centre is near (751,1979), with a ring of faint dots, four short returns on each side near y1973, 2010, 2048 and 2086, and a thin upright near x798. The tiled roof hides the bottom.
- [Porte d'Honneur, Rijksmuseum RP-F-2012-96-155](https://hdl.handle.net/10934/RM0001.COLLECT.557616), [full image 738](https://commons.wikimedia.org/wiki/File:Gezicht_op_de_Erepoort_van_het_terrein_van_de_Wereldtentoonstelling_1925_in_Parijs_Exposition_des_Arts_D%C3%A9coratifs_La_Porte_d%27Honneur_%28titel_op_object%29%2C_RP-F-2012-96-155.jpg), ca. April–October 1925, CC0. This high view establishes the open space between the upper shelves, second group of four short platforms lower down, intersecting vertical fins, and clock on the reverse. The hands in this later exposure guide both faces. They are uncertain in April.
- [Salvany stereo pair, Biblioteca de Catalunya, 739](https://commons.wikimedia.org/wiki/File:Palau_petit_i_vista_general_de_l_%27_exposici%C3%B3_d_%27_art_decoratiu_de_Par%C3%ADs.jpeg), public domain mark. The two halves describe one scene. The entrance has three wide horizontal projections with slim intervening supports, a dark opening, a lower projecting left canopy and a small high sign. No lettering reproduced. [Mallet-Stevens presentation drawing, photographed by Jean-Pierre Dalbéra in 2018, 740](https://commons.wikimedia.org/wiki/File:Pavillon_du_tourisme_de_Robert_Mallet-Stevens_%28UAM%2C_Centre_Pompidou%2C_Paris%29_%2843200558625%29.jpg), photo CC BY 2.0, suggests the muted red end wall and dark red dial. The drawing and [later model 737](https://commons.wikimedia.org/wiki/File:1925_pavillon_tourisme_campanile_Mallet-Stevens.jpg) are supporting evidence for shape only. No modern image is used as texture.
- [La Science et la vie, May 1925, n°95](https://cnum.cnam.fr/pgi/redir.php?ident=SCVIE.095&onglet=c) gives a 9 × 22 m hall, thin concrete and 35 m tower. [Cité de l’architecture, Paris 1925, p.12](https://www.citedelarchitecture.fr/sites/default/files/documents/2025-11/dossieraccomp_relaischampsohandicap_paris1925.pdf#page=12) describes the crossed walls, skylight, glass band and a 36 m tower. The unseen back remains an estimate.

## Size and place

The plate and the air photograph were solved together, with the walls of the plan as known points. They agree to about 2 pixels.

- The axis of the tower stands at x −33.9, z −162.0. The hall runs north from it, x −39.7 to −29.7, z −190.1 to −167.4.
- The top of the clock is 29.1 m above the ground. Published accounts say 35 or 36 m. The plate, the air photograph and Rol's view of 21 April all contradict that, each from a different side, so we keep 29.1 m.
- Arms of the cross: 2.17 m east and west, 2.5 m north and south, 0.2 m thick. The clock slabs are 2.48 m wide and the ring of studs has a radius of 0.95 m.
- Platforms over the entrance have their upper sides at 2.8, 3.78 and 4.74 m. The board stands on the highest, 2.14 m wide and 3.1 m high.

## The booking hall

Code in `src/places/outer/tourismHall.ts`, lengths in `room`. It was public, so you walk in under the tower and through the east pair of doors, which stands open. The west pair is shut, as in the prints.

Three prints of the Canadian Centre for Architecture show it, for measuring only: [5055](https://www.cca.qc.ca/en/search/details/collection/object/5055) and [507090](https://www.cca.qc.ca/en/search/details/collection/object/507090) towards the doors, [507091](https://www.cca.qc.ca/en/search/details/collection/object/507091) square to the far end. [507088](https://www.cca.qc.ca/en/search/details/collection/object/507088) shows the porch. The three cameras were solved together, with the width of the high middle and the two ends of the hall from plan VII. Most corners meet within 5 cm. The panes of the skylight and the tiles of the floor come out square, which checks the width against the length. No picture of theirs is in this repository.

| Part | Metres, from the floor of the hall |
|---|---|
| Side walls apart, high middle, between the counters | 9.84, 5.25, 4.71 |
| Doors to far counter, far glass | 21.3, 23.5 |
| Low ceiling, high ceiling | 3.11, 5.26 |
| Skylight | 3.6 by 17.6, seven panes across, 0.48 square |
| Counters | 1.17 high, plywood with rivets every 0.11, seams about every 2 |
| Glass frieze | 0.52 high, sill at 2.49 |
| Letters | 0.2 high, 0.07 proud, lines at 3.16 and 3.42 |
| Lamps of three bent leaves | every 2.03, 0.4 high |
| Door leaves | 1.0 by 3.05, five panes over a foot of 0.57 |
| Floor tiles | 0.163 square |

- The frieze is by Barillet, Le Chevallier and Hanssen. Its outlines were traced from the prints, laid flat (`src/places/outer/tourismGlass.json`). The far panel, with the sights of Paris, is sharp. The side panels are sharp near the camera and blur towards the doors.
- The floor lies in large sharp planes of a few greys that cut through the tiles, read from the floors of the three prints.
- Lettering read on the west wall: TOURISME, COMPAGNIES DE NAVIGATION MARITIME, STATIONS THERMALES ET CLIMATIQUES, GRANDS R… On the east wall: COMPAGNIE FRANÇAISE DU TOURISME, … DE FER, BANQUE NATIONALE FRANÇAISE DU CO…

### Open: how tall is it?

Porch and hall say that the pavilion is taller than we build it. With the widths of plan VII, print 507088 puts the lowest platform of the porch at 3.47 m, not 2.8, and the others at 4.6 and 5.7. The doors of the hall are 3.05 m high, taller than our porch. People in CNAM-II-6 say the same. A factor of 1.2 would make the tower 35 m high, as books of 1925 give it. Against that stand CNAM-II-6 as solved, the gate seen from the Petit Palais (`pc-esplanade-gate`) and Rol's view of April, which want 29 m. Nothing was changed. The top of the doors is hidden from outside by the platform.

### Open: does it stand 0.75 m too far north-west?

The postcard RP-F-2012-96-155, solved on eighteen points of the main gate (see [Italy and the outer pavilions](../../docs/places/italy-and-outer.md)), and A46137S both see the clock tower about 0.75 m to the side of ours, so that ours hides the Eiffel Tower. An axis near x −34.5, z −160.6 fits, and so does 1 m south alone: one direction of view cannot tell. Both cameras hang on the gate, while our place comes from CNAM-II-6 and the air photograph, which agree to 0.4 m. So either gate or tower may be off. Not moved: it needs a view across theirs, from the west or the river, with gate and tower in one picture. The postcard reads the top 8 pixels lower than ours, so it does not ask for a taller tower either.

## Inferred

- All colours of the hall: the prints are black and white.
- The lettering beyond the edge of the prints: ÉSEAUX DE CHEMINS DE FER on the west wall (its last letter is seen), CHEMINS before DE FER, MMERCE EXTÉRIEUR after CO.
- The glass that no print shows, west beyond z −16 and east beyond −14, has only the slanting beams that run through all the panels.
- Tiles at the seam between two prints, z −20 to −21.
- The small rooms at both sides of the far recess.

## Left out

- Both reliefs by Jan and Joël Martel over the ends of the hall: biplane and liner at the far end, motor car and engine over the doors. The walls are plain until they can be carved well.
- What stood in the rack on the west wall and on the desks behind the east counter.
- The words on the glass sheet in the porch and on the letter box. They cannot be read.

- The four low reflectors on the lower platforms are only outlines in the plate.
- The size of the doors in the lean-to and the glazing bars of the skylight.
- The direction post stands before the entrance in the plate. Its boards cannot be read, so they are plain.
- The bush in the bed: a planted bed is on the plan and a bush in the perspective, but no photograph shows the kind.

## Checks

`node --test tests/tourism.test.mjs` compares corners of the model with corners read on the plate, and walks through the porch and down the hall. For close views use `tourismDoor`, `tourismClock` and `tourismReturn` in `tests/snapshots.mjs`.

## A flag in October

The air photograph of 9 October (D-117_0024) shows a flag on a pole of 4 to 6 m on the clock tower. A46137S shows the tower without it, and no photograph tells its colours, so it is left out.
