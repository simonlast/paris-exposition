# Pavillon des Renseignements et du Tourisme, plot 106

Robert Mallet-Stevens, architect. Ch. Garrus, engineer. Model in `src/outer/tourism.ts`, words in `src/signs/tourism.ts`, camera of the plate in `src/generalSurvey.ts`.

## Main evidence

- [Report, vol. II, plate VI](https://cnum.cnam.fr/pgi/sresrech.php?4XAE94.2/0097) (CNAM-II-6), the best photograph: the whole tower, the platforms, the board of services and the coach stand.
- Report, plan VII, G. 64: floor plan of the pavilion at 12.74 pixels a metre in the scan. It gives every wall, the four feet of the tower, the five doors of the lean-to and the bed beside the porch. For measuring only.
- [Air photograph A-144_0025](../../research/sources/README.md), 24 May 1925: the roofs, the parapet that hides the skylight, the round ventilators.
- The architect's perspective (740 below) for the red and for how the platforms meet the wall. Its board says AVIATION where the built one says CHANGE and BANQUE. The plate decides.

## Older evidence

- [Agence Rol, 100132, 21 April 1925](https://gallica.bnf.fr/ark:/12148/btv1b53145086f), BnF, public domain. Inspect x650–887 y1730–2140 on the 8470 × 6167 image. The pale dial occupies about x701–805 from y1930. Its centre is near (751,1979), with a ring of faint dots, four short returns on each side near y1973, 2010, 2048 and 2086, and a thin upright near x798. The tiled roof hides the bottom.
- [Porte d'Honneur, Rijksmuseum RP-F-2012-96-155](https://hdl.handle.net/10934/RM0001.COLLECT.557616), [full image 738](https://commons.wikimedia.org/wiki/File:Gezicht_op_de_Erepoort_van_het_terrein_van_de_Wereldtentoonstelling_1925_in_Parijs_Exposition_des_Arts_D%C3%A9coratifs_La_Porte_d%27Honneur_%28titel_op_object%29%2C_RP-F-2012-96-155.jpg), ca. April–October 1925, CC0. This high view establishes the open space between the upper shelves, second group of four short platforms lower down, intersecting vertical fins, and clock on the reverse. The hands in this later exposure guide both faces. They are uncertain in April.
- [Salvany stereo pair, Biblioteca de Catalunya, 739](https://commons.wikimedia.org/wiki/File:Palau_petit_i_vista_general_de_l_%27_exposici%C3%B3_d_%27_art_decoratiu_de_Par%C3%ADs.jpeg), public domain mark. The two halves describe one scene. The entrance has three wide horizontal projections with slim intervening supports, a dark opening, a lower projecting left canopy and a small high sign. No lettering reproduced. [Mallet-Stevens presentation drawing, photographed by Jean-Pierre Dalbéra in 2018, 740](https://commons.wikimedia.org/wiki/File:Pavillon_du_tourisme_de_Robert_Mallet-Stevens_%28UAM%2C_Centre_Pompidou%2C_Paris%29_%2843200558625%29.jpg), photo CC BY 2.0, suggests the muted red end wall and dark red dial. The drawing and [later model 737](https://commons.wikimedia.org/wiki/File:1925_pavillon_tourisme_campanile_Mallet-Stevens.jpg) are supporting evidence for shape only. No modern image is used as texture.
- [La Science et la vie, May 1925, n°95](https://cnum.cnam.fr/pgi/redir.php?ident=SCVIE.095&onglet=c) gives a 9 × 22 m hall, thin concrete and 35 m tower. [Cité de l’architecture, Paris 1925, p.12](https://www.citedelarchitecture.fr/sites/default/files/documents/2025-11/dossieraccomp_relaischampsohandicap_paris1925.pdf#page=12) describes the crossed walls, skylight, glass band and a 36 m tower. The pane subdivisions, height of the low hall and unseen back remain estimates. The glazing is backed. No unobserved interior scenes have been added.

## Size and place

The plate and the air photograph were solved together, with the walls of the plan as known points. They agree to about 2 pixels.

- The axis of the tower stands at x −33.9, z −162.0. The hall runs north from it, x −39.7 to −29.7, z −190.1 to −167.4.
- The top of the clock is 29.1 m above the ground. Published accounts say 35 or 36 m. The plate, the air photograph and Rol's view of 21 April all contradict that, each from a different side, so we keep 29.1 m.
- Arms of the cross: 2.17 m east and west, 2.5 m north and south, 0.2 m thick. The clock slabs are 2.48 m wide and the ring of studs has a radius of 0.95 m.
- Platforms over the entrance have their upper sides at 2.8, 3.78 and 4.74 m. The board stands on the highest, 2.14 m wide and 3.1 m high.

## The booking hall

It was public, so you can walk in under the tower through the middle pair of doors.

- From the plan: the room itself, a long counter on each side with a flap near the door, the vestibule, the lean-to and the far lobby.
- From written accounts: the skylight that ran the length of the hall, and the band of glass.

## Inferred

- Inside the hall: the fronts of the counters, the slim posts, the slabs of the floor and the colours. The photographs we know of are links only and we have not copied anything from them.

- The frieze of glass by Barillet, Le Chevallier and Hanssen is plain leaded glass here. None of the pictures that we can see shows its subjects. The [interior and the relief by the Martels](https://www.cca.qc.ca/en/search/details/collection/object/5055) are at the Canadian Centre for Architecture, as links only.
- The four low reflectors on the lower platforms are only outlines in the plate.
- The size of the doors in the lean-to and the glazing bars of the skylight.
- The direction post stands before the entrance in the plate. Its boards cannot be read, so they are plain.
- The bush in the bed: a planted bed is on the plan and a bush in the perspective, but no photograph shows the kind.

## Checks

`node --test tests/tourism.test.mjs` compares corners of the model with corners read on the plate, and walks through the porch and down the hall. For close views use `tourismDoor`, `tourismClock` and `tourismReturn` in `tests/snapshots.mjs`.
