# The toy village

The Village du jouet, plan I.127 of the official report, stood on the west side of the esplanade between the Porte d'Honneur and the Porte de Latour-Maubourg. About thirty small shops ring an oval garden with a mill, two round stands and a glazed pavilion for the doll makers. It is walkable. The way in is the arch on the east side.

## Evidence

- Fifteen colour plates by Auguste Léon at the Musée Albert-Kahn, all CC0. Two show the street front on 8 July 1925, and thirteen the inside between 12 and 16 October.
- Plate I of the [official plans](https://cnum.cnam.fr/pgi/redir.php?ident=GDFOLXAE11&onglet=c) draws every shop, column and lamp. Measure and link only.
- Eight plates were solved together on that plan. The lens covered 39 degrees over the short side of the plate, not the 30 used for other Léon plates. The median miss is 2 to 11 pixels in 2,000.

Everything is laid out in the village's own frame, in `src/places/jouet/plan.ts`: u runs along the oval, v across it, and the frame stands at x −175, z 132.5, turned by −6.2 degrees.

## Settled

| Part             | Size or place                                                                                      | From                      |
| ---------------- | -------------------------------------------------------------------------------------------------- | ------------------------- |
| Shops, south row | 3.08 m apart                                                                                       | Plan                      |
| Shops, north row | Two pairs wall to wall, ridges 2.65 m apart, others 3.3 to 3.6 m (`pairs` in `plan.ts`)            | A47188S, A47198S          |
| All shops        | Ridge 4.43 m, awning lip 2.3 m, window 1.95 m wide                                                 | A47188S, A47198S          |
| Arches           | 6.6 m wide, 5.9 m high, two steps deep                                                             | A47245S laid flat         |
| Lamps            | Mast 5.5 m, four lanterns                                                                          | Five plates               |
| Pavilion         | Platform 0.29 m, stained cement in two steps (`cement` in `court.ts`), canopy 3.44 m, four columns | A47198S, A47186S, A47224S |
| Mill             | Cap 12.5 m high, 3.4 m wide, bands 7.2 to 8.1 m                                                    | A47247                    |

- The flowers on the arches, the oval paintings and the window displays are copied from the plates, see [paintings](../../research/paintings.md).
- The mill's sails follow the October plates. In July they stood at 45 degrees.
- Four shop names can be read: Marga Vasquez, Louxel, Mme Consuelo Fould with Mme Deverin, and Fédération. The other name plates stay blank.

- The show case was measured again on A47186S and A47224S together (`tools/toyCase.py`). Its end is only 1.5 m wide and stands between two banded piers. The long cases reach 0.6 m further out on both sides, with a small green box on the narrow wall between. The four columns stand 4.4 m apart across the pavilion, not 5.2 m, and are 1.06 m thick.
- On its long sides it reads SOCIÉTÉ FRANÇAISE DES BÉBÉS ET JOUETS. The end reads BÉBÉ JUMEAU, SOCIÉTÉ Fse DE Fon DE BÉBÉS ET JOUETS, 8 RUE PASTOURELLE 8. The museum's 2,000 pixel copies show every letter.
- The painted board trees are two shapes, a dark cone with a blunt tip and a green leaf, both with long shallow scallops (A45675S). South of the mill stand three, north of it another set (A47247, A47196S).
- Twelve trees stand where the official plan marks trunks. Estimated trees inside the ring were removed.
- The walkable edge passes east of the camera of A45693S, at (168, 78) in `src/world/fair.ts`.

- The café La Pergola stands left of the way in, in `src/places/jouet/pergola.ts`. Plan I gives its walls to a few centimetres. A45675S and A45676S give the heights: slats 4.2 m, piers 5.2 m, urns 6.4 m. The illuminated name is traced from A45675S, letter by letter.
- The wall's name, the gate plates and the shop plates are in `src/kit/signs/jouet.ts`, measured on A45675S and A47198S. Two shop plates carry another word that cannot be read; it is left out.
- The dark foot of the east arch in A45675S, with its notched edge, is the shadow of the café's slats. The arch has one tone.
- The mill's house stands behind four steps 3.1 m wide, between two corners of turf (A47247, A47224S).
- By the mill: a boarded door, a cream fence to the corner of the shop, the dark rail before it, an arched window and the oval sign LE JOUET DE PARIS (A47196S). The roof stands 0.35 m higher over the shop than over its porch.
- Toys and dolls are left out of the picture beyond 60 to 80 m, see `goodsReach`.

## Inferred

- The east half of the café repeats the west. The word La is inferred. Both plates show the hall in shadow, so it is empty and the rooms behind are shut.

- Which goods stand where on the front shelves. A47188S shows small dressed figures and a few boxes; the other shops repeat those two kinds and nothing else.
- Three of the oval paintings are soft, because the plates show them at 40 to 90 pixels. The other shops repeat the five that can be seen.
- The west end of the show case, a plain wall of the same boards.
- The back of the ring, the west end of the oval and the roof of the south round stand.

## Open

- The street before the café slopes down about 0.15 m in the plates. Ours is level, so its step is lower.
- From the critic, still true: the glass hardly reflects, the gravel is smoother than in the plates.
