# The Cours made to look photographed, first round

23 December 2026 · Cours-la-Reine · branch 0ccfr3

## Worked

- Japanese house, beside A45712S at the same crop. The bark on the end wall runs on from bay to bay in sheets of uneven height; it was a grid of red-brown squares with white gaps. Narrower boards in the herringbone, from pale to nearly black. Wicker that stands in upright zigzags. Canes as thick as in the plate, in ones and twos, with rails of the same cane, on a taller fence. Young thin-stemmed trees (`sapling` in `bedding.ts`), a looser spruce and lower bamboo.
- The west side of the Pavillon de l'Élégance, from the ministry's photograph 00159555: iron grille of swinging bars in the door, bowed balcony, open upper bays, dark windows, fluted corners. The camera came from the round kiosk before it, whose place and size are on plan VII.
- Sweden's porch from three metres. The bowls carried an invented net of beads; the 2000 pixel scan of A45691 shows a smooth egg on an open foot, thin climbing vines and flower heads at the rim. The steps are separate long blocks with rubbed edges and dull risers. The columns have twelve broad flutes, not sixteen deep ones, and the capital is one plain slab rolled under at both ends.
- Dejean's Welcome hung in the air 8 m from her block. The gate had been moved and enlarged, her place is written in `sculptureSites.ts` and stayed. A test in `tests/cours.test.mjs` now ties the two.
- Belgium's front frieze is the older one again, nine figures in robes. In a blind judging of A47136S the cut from A48040S and A48041S lost clearly: smooth bodies, melted faces and laps.
- Limoges after a split judging of A45563S. The walls take the shared plaster; the lime wash showed streaks like marble. The rows of yellow edging were projected from the plate on to the lawn: a metre apart, straight in the middle, bent forward by 60 cm at both kerbs, and half as thick as ours.
- Bright hairlines on every bevelled edge of that wall in the morning. They were sunlight: the shadow is cast by the faces turned away from the sun, here the outer face itself, so an edge that stands 4 cm out and tilts up is lit. A lining inside the wall casts the shadow from further back.
- The photograph of Belgium (A47136S) was taken with more light from the sky than ours had. Measured on front and side of the wall, then set in `parisLight.ts`.
- Sweden's basin mirrored leaves the size of doors. The mirror draws the chestnuts above it from 2800 leaves a crown, each swollen to fill the crown. Now 9000, in the shape of a hand of leaflets.
- The ring of pillars of the Alpes-Maritimes, after the judging of A45538: roses wind up the shafts in three shoots, tall shrubs shut the view behind the ring, ivy stands round the trunk, the rope sags, and no grass grows out of the kerb.
- The Polish dome from inside had pure white patches that read as holes to the sky. Dulling the zinc undersides changed nothing. Shooting rays through the model at those pixels showed what they were: through a fold of the tower one sees the sunny outside of the next fold. The shader makes a sheet struck by the sun nearly solid white, which is right from the court, and those sheets are drawn after the dome, so they covered its panes. With the eye inside the hall they now stay faint (`underTower` in `glazing.ts`).
- The dark box at the right of A45563S is the kiosk R 42b of plan VI, an octagon. The corner between two walls faces the lens; its width on the plan and in the plate give 24 m, a few metres east of where the plan has it, midway between two trunks. Its wall of sample tiles is copied tile by tile (`tools/limogesKiosk.py`).
- Belgium's flags hung like curtains, 1 m wide. The 2560 px copy of A47136S shows a strip half as wide that almost reaches its block (`stretch` of the limp flag).
- Le Clos-Normand had a flat top. The new air photograph D-117_0024 looks from the west, A-144_0025 from the south-west. One roof was fitted to 26 marks on both at once, each camera allowed a small shift: nearly all fall within 2 pixels. It is a steep hip, 7 m high above a terrace that runs round the whole ground floor, with a flat-topped dormer on each long side, a small one to the west, and a lower roof with four white chimneys to the east (`closRoof.ts`). The upper windows of the east wing were an earlier guess and are gone.
- Belgium's sizes held when its boxes were laid over three air photographs from three sides (A-144_0025, D-117_0024, D-117_0035): about a metre at worst. Its sides did not. Plate 86 of La Construction moderne, enlarged, shows five tall lights behind the bare tree on the south side of the rear block, over a long ledge; the block stands on the ground and the low gallery ends at its front. The pieces between hall and block are higher and both have pierced rows. The north gallery has four single windows. The north side of the rear block has the same tall lights.
- The stand for visits of Paris beside Belgium stood too far north-west and a third too large, so a chestnut grew through its roof. Its mast now falls on the mast in A-144_0025 within 2 pixels, at plan size.
- Sweden's hall was 1.6 m too short and stepped out 1.2 m towards the river. Laid over two air photographs, the eaves, the caps of the bites and both roof lights fit within a pixel with a straight wall and the longer hall. A73813X, taken during the demolition, had shown that straight wall all along. The lesson: a second air photograph from another side finds in minutes what one leaves open.
- The long hall of the Alpes-Maritimes had only its front wall. From the garden one saw under its roof and out the other side. It has four walls now. A flood fill of the ground plan at 1.5 m found no other pavilion of ours like that.
- `tools/airCast.mjs` draws the pavilions from the place of an air photograph without a browser. Monaco, Limoges, Ringuet, Japan and the Élégance agree with D-117_0024 this way.
- Sweden's porch again, from the 2000 pixel scans. The camera of A45691 turned points of the plate into places, and its left edge gave a landing, a lamp and a row of hoops that we had as bare ground. The capitals are open scrolls with a thin lip, narrower in the middle, where they had a square notch. The ceiling is blue. The rolls on the clay tub were round cords lying on the wall; they are low now and follow the plate one by one. Grass no longer grows through the treads, and the steps are solid seen from the side.
- The edge of the shade on Sweden's back wall is a sundial. The eave and the inner corner of the pier throw it, so one corner in the plate gives the height and the bearing of the sun. A45691: 50.9 and 115.5 degrees, which is 9:30 on 8 July within 0.3 degrees. We had 8:36. A45526: 33.0 and 88.3 degrees, 7:30 in the middle of June, where we had 8:36. Any plate that shows such a corner can be dated the same way.
- The side walls of that porch stand 20 cm further out than the inner faces of the piers. The two cameras could not agree on the place of the funnel lamps until the walls moved; then the lamps, both corners and the hidden left lamp of A45691 all fell into place.
- The bright dotted line on the walls is no fault of the scene. It showed again on Sweden's blue wall. Taking pieces of the scene away by halves, then writing the number of the vertex into the picture, named the triangle: a strut of the Porte de Latour-Maubourg, hundreds of metres behind the wall and seen exactly edge on. SwiftShader, which draws without a graphics card, works out the depth of so thin a triangle far outside its own range and so paints it over what stands before it. The line in the Polish hall looks the same but was not traced. We have not looked for it on a real card.
- Test pictures came out black after release 38: the picture process ran out of 16 GB. Letting the page clear its memory (`--js-flags=--expose-gc`, then `gc()` after loading and after each picture) keeps 4 GB free.

## Inferred

- How far Sweden's landing and hoops reach towards the river, and the three sides of the tub that face away from A45526.

- Le Clos-Normand: flat tiles as the covering, the lights of the north dormer, the plain gables to the east. The dark row in the south dormer is counted as six lights; the shafts of the chimneys may be round.
- The other walls of the kiosk repeat the one panel. Its openings stay shut. What it sold is not known.

- The kind of the tall shrubs behind the ring, and their line round the east side. The plate shows only dark leaves.

- The kind of flowers on the Swedish bowls (they show as clusters of round lumps) and the back of the bowls.
- The southern half of the Élégance's west side, hidden by the kiosk, repeats the northern half. Its colours. Doors stay shut.
- Where each young tree stands in the Japanese garden, beyond those that A45712S shows.

## Open

- An iron seat with a stepped openwork back on Sweden's landing. A45691 shows only its right half, through haze.
- Low figures round the Swedish urn. A45526 shows that they are there, not what they do.

- D-117_0024 shows two dark round shapes, 1.3 m wide and 2.4 m apart, before the west side of the Alpes-Maritimes' hall. They are clipped trees or round windows; nothing was built.
- Shadows of far trees on the piers of the Concorde gate are squares 30 cm wide in A47212S.
- The row of folding chairs before the paling in A45712S. They stand where our fence and the plan put the garden, so the end of the fence there needs another look.
- A47212S: a far spire over the trees and the piers of the ring do not fit one camera. The piers alone fit; with the spire the gate would have to turn by 5 degrees, and plan VI allows one.
