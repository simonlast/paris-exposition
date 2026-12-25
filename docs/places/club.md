# Club des architectes diplômés

Plot 97, by Pierre Tournon: a six-sided hall behind a front of three arched doors that bends round a terrace, with a gabled porch on either side. It is R44 on plan VI of the official report.

## Evidence

- **Place.** Plan VI, fitted on the bridge and the two palaces (see [Outline](outline.md)). The middle of the hall is at x 135.98, z -211.7 and its axis points 68.5 degrees left of ours. Our old plot stood 33 m away, near the river end of the garden.
- **Plan.** Plan VI and the plan in La Construction moderne of 29 November 1925 (`cm-club`, link only). They agree to about 0.3 m for the hall. Where they differ over the terrace, the camera of A45607S decides.
- **Front.** A45607S and A45608S, taken from nearly the same place. The camera was solved on both plans. It gives every height: 5.4 m to the coping, 9.1 m to the eaves of the hall.
- **Porch.** A45586 and A45609 look through the left porch. The camera and the measures of the porch were solved together: an oval room 3.9 m wide, a way through the wall 1.5 m deep, a fountain 1.36 m high. Every point lies within 1.5 % of the height of the plate.
- **Rear and hall.** Photographs in the article. They fix the court door, its canopy and lettering, the piers, the drum with its hanging panels and the ironwork by Subes.

## What is copied and how

- **Three carved panels by Silvestre** over the doors, Les Éléments, a figure with lions, and La Flore. The article's photographs may not be published, so they gave only the shape: each leaf, cloud and limb traced on the straightened plate (`tools/club_shapes.py`) and laid over the next (`tools/club_forms.py`), broad heights from `tools/sculpture/relief.py --fine --wide`, the arch cut to our door. The upper left of the storm is stained on the plate and is kept plain. The figure with lions is built but rests until it passes ([log](../history/log/2026-12-22-club-reliefs-form-by-form.md)). Colour and grain are our plaster.
- **Palms and mosaics.** `tools/club.py surfaces` draws the palms from A45586 laid flat on the oval wall, two groups of three columns to a repeat, and lays the mosaics stone by stone, with the sizes, gaps and shares of colour counted on the plate.
- **Forked tree.** The chestnut on the terrace is its own form in `tools/plants/grow.mjs` (`forked`). Trunk and limbs were read off A45607S in metres, and twigs grow into the room that its leaves fill on the plate.
- **The drum.** Plate 35 of the article shows it round, over the six arches: a fluted band, three hanging panels of leaded glass before each window, seven rings and a white cap. `tools/club.py opal` draws the glass of the panels in the lines of the plate. Its pieces are ours.
- **Light of the hall.** The hall has its own light volume, "Architects' club" in `src/baked/bounceGrid.json`. Its box also covers the front and part of the left porch, so it carries the outline of the hall, `inside`, taken from `lining` in `src/places/outer/clubPlan.ts`. Change both together. Plate 35 shows a dim hall under a bright white cap. It has no `gain`: Simon wants rooms lit by real daylight only, darker if need be.
- **Gruber's window**, `tools/club.py window`, from the 2048 pixel scans of A47655S and A47656S. The camera of A47655S has the lens of the plates in the Pavillon du Vitrail, by the same hand. At the distance it gives, 5.5 m, the radiator comes out at its measured height. Gruber died in 1936. The hall's arch hides its two upper corners, so their slant is ours.
- **Walks.** Today's lawn lies where the terrace and walks were. `tools/club.py walks` cuts them out of `ground.webp`. Run it again after `tools/parisCity.py`. `walks` in `src/places/outer/clubPlan.ts` lays the pale gravel.

## The garden by Ploquin

Between the club, Moser and the Ville de Paris lies a garden of two eight-sided lawns, plot 97b here, without a number on plan VI. `src/places/outer/ploquin.ts`, measures in `ploquinPlan.ts`. Found on 23 December 2026.

- **Which garden it is.** Plate L of the report's volume XI ([Cnum](https://cnum.cnam.fr/pgi/fpage.php?4XAE94.11), link only) names it: composed by Ploquin, with Beaucantin and Le Morvan, flowers by Cayeux et Le Clerc, roses by Lévêque, lattice by "Pour les jardins". The building at the end is the club: three arched doors, the window with six sides, the wide arch of the right porch. The same outline is on plan VI, on the axis of the terrace.
- **Camera.** Solved on the lawns of the plan, the paths, the terrace and the club's front: eight points within 15 pixels of a picture 968 wide. The eye stood 1.4 m above the gravel, 15 m east of the middle.
- **From the plate.** The southern pair of arbours (3.1 m wide, 2.75 m to the eave), the benches with lattice backs, the urns, picket baskets, rose hoops, slab, wire hoops and the cut edge of the turf.
- **From plan VI.** All outlines, the northern benches, the flags. The northern arbours repeat the southern ones: the plate shows the edge of one.
- **Behind Moser's bank.** The "glazed kiosk" that A45406S shows over the rhododendrons is the southern arbour: posts with lattice, eave and bent rafters, 26 m from the camera. It gives the paint, a dull blue-green, and proves that the bank ended before the arbour. The photograph has the eave half a metre higher than its camera gave on level ground: Moser's garden was sunk, see below. It also has the arbour 0.95 m further north, which is open.
- **Plants.** White gladioli in the strips, round bushes with palm-sized leaves, dark beds with a pale edging, heaped baskets and urns, and roses on the shoulders of the arbours, all after plate L. Colours are inferred. [How they were made](../history/log/2026-12-23-ploquin-planting.md). The turf stands 4 cm above the gravel. At 7.5 cm its cut edge read as a black kerb.
- **Inferred.** Every other colour, since the plate is black and white. Lattice and urns have the tone they have beside the club's wall, and only the lattice has a colour photograph. The cells at the ends are drawn 1.24 m wide, between the plan (1.9) and the plate (1.1).

## Neighbours

- The round basin R46 beside the terrace is known from plan VI only, plot 95b here. Plot 95, the fountain by Roux-Spitz, was taken for it until 23 December 2026. It is R48, see [Ville de Paris](ville-de-paris.md#the-fountain-by-roux-spitz).
- Plot 96, Morancé and Corcellet, is R48A, "Un Casin" on plan VI, by Joseph Marrast. `src/places/outer/morance.ts`, measures in `morancePlan.ts`. The cameras of A45711S and A48038 were solved together on the plan, with the ministry's 00159137 as a check. Use the frame of plan VI in [positions](positions.md), not `plate-controls.json`. From photographs: both gables, the front with everything on it, the west side with its long window and shingled roof, the way out under the low eave. From the plan only, so plain and shut: the shape of the hall and its basin, the court, kitchen, annexe and pergola. The steps from the hall up to the court are ours.
- The garden of Moser et fils is number 43 of plan VI, plot 43m here. `src/places/outer/moser.ts`, measures in `moserPlan.ts`. A45406S gives everything east of the pebble round. The plan alone gives the ends of the ring and the lawn by the avenue. It draws steps on both wings of the ring, where the photograph shows beds of marigolds: the photograph wins. Plate LVI of the report's volume XI shows the whole garden from the south-west, sharper than the colour plate: designed by Joseph Marrast, plants by Moser, the child by Sylvestre, the pebbles by Mazzioli. It confirms the pebble pattern all round, which was read from its far third, and gives the cement border under the tubs and the water lilies. The large slabs with grass in their joints and the clipped bush beside the southern end of the ring come from it too. It was taken in high summer, so A45406S wins wherever both show a plant. Its jet in the middle of the round is left out: in A45406S it would stand right before the camera, and it is not there. **It was sunk** by about 55 cm: in A45406S the arbour, the clipped hedge, a man on a chair and the fountain by Roux-Spitz all stand that much higher than level ground allows, and the pebble floor at the west end, half a metre over the slabs, is then flush with the fair. `level()` in `moserPlan.ts` has the slopes. Their width is judged from the lawn at the right of the photograph, and the trodden way out through the hedge is inferred to be a slope without steps. The fence, the hoop and the bench behind the hedge are on both photographs, their distance is good to 2 m. The firm's sign reads MOSER ET FILS, VERSAILLES, and a street of which only "UE ST SYMPHORIEN" is on the plate.

## Open

- Sarrabezolles' gilded Minerva, « La Danse triomphale », stood on the plinth to the right. A45607S and A45608S show it from one side only. Sarrabezolles died in 1971, so the rights need a decision too.
- A small white statue stood across the court on a stepped base, at x -22.4, z -14 in the club's frame (A45586). Its maker is not known.
- The right porch is the left one seen in a mirror. Only its front is on a plate.
- The court door is 40 cm lower than the hall by the steps of the plates. The landing and two steps inside it are inferred.
- The pictures and dioramas on the walls of the hall. Plate 35 shows that they hung there, not what they were.
- The colours of the hall. No colour plate shows more of it than the wall round Gruber's window.
- Checked on 22 December against the rule on made-up things: every carved, painted and glazed work here is on a plate. Nothing had to go.
- The commemorative plaque by Expert and Sarrabezolles at the back of the gallery.
- Ploquin's garden: The west slab and hoops were not on the plate, so only the east end has them. The four square things in the bites of the northern flags (plan VI) are not known and left out, and so are the gardener's barrow and the lamp post wound with leaves near the club's right porch, whose foot is hidden. The southern flags of the plan lie where A45406S shows Moser's bank, which wins.
