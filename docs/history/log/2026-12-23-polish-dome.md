# The glass dome in the Polish hall

23 December 2026 · Poland, Monaco, Franche-Comté

Simon, 23 December 2026, on the Polish tower: "when you look at it from the inside up, it looks like it's actually incomplete and incoherent. Like not all of it is glass, some of it is just directly open to the sky."

## What was wrong

- The zinc slopes between the storeys of the tower were drawn from outside only. From the hall the sky stood open in 48 places.
- The leads of the glass were turned down on every pane seen from behind, which is right for the far side seen from the street and wrong for all of it seen from the hall.
- The tint of the panes changed in the middle of a lozenge instead of at the lead.

## What was there in 1925

La Construction moderne, 28 June 1925, pages 459 to 461 and plate 154 (study only, never in `public`). The hall had a ceiling of its own inside the tower: an eight-sided dome of small bevelled panes on a white frieze with long facets, with gilt strips and crystal cones over the columns. The lozenges of the tower showed through it. The camera of the plate was fitted to the pillars and the far wall: it stood in the front doorway, 4.7 m from the middle, field of view 73.5 degrees.

## Worked

- `dome()`, `facets()`, `cones()` and `impost()` in `src/cours/poland.ts`. The tower has undersides.
- `leadedGlass` tells the hall from the street, and draws the square panes of the dome by the same program.
- The gables of Monaco's roof light had the same fault, and a seam in the ceiling of Franche-Comté let daylight through. Austria, Britain, the Netherlands and Provence were looked up in and are whole.
- The river side row between the pavilions is a little narrower. A bough grew through the wall into the painted hall.

## Inferred

- The dome above its third row of bars, which the plate cuts off, and the ring at its top.
- The number and curl of the ribboned leaves. The article gives their kind, colour and the six cones.
- The frieze is 1.0 m high where the plate gives 1.1, because our ceiling stands half a metre too low.

## Open

- The hall's bounced light was baked before the dome. The ceiling should rise by half a metre.

## Did not work

- Judging the glass in a test renderer at a lower exposure. In the scene the hall is lit for its dark walls, and clear panes burned out to plain white, open sky all over again. Seen from the hall each sheet now holds back most of the sky.
- A fractional power of a sine just past half a turn is no number. One such point in a ribbon took every metal part of the pavilion out of the picture.

## Trap

A surface seen from both sides needs two sides. Look straight up in every room under glass.
