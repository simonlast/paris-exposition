# Siégel and Paul Dumas, third round

23 December 2026 · Bridge shops

One fresh critic for each, shown only the plate, our picture and the brief. Siégel had failed at 3, Dumas at 2.5.

## Worked

- **A print traced from its own repeats.** The flowered cloth of Dumas hangs flat in the dark gown and repeats every 130 by 161 pixels of the plate, up to three times. `tools/storefront/dumas_trace.py` takes out the broad lights of the glass, lays the repeats over one another, slides each to the mean, and keeps the outlines of eight tones. Grain and reflections differ from repeat to repeat and fall away; the roses, the hanging amaranth and the sprays stay. No picture from the plate is kept. This replaces forty flowers that were drawn by hand and looked like stickers. Use it for any cloth, paper or frieze that repeats.
- **Hidden parts from the same print.** One seventh of the repeat is behind a skirt in every copy. It is filled from another part of the same print, and the trace lists where.
- **Print scale across a skirt.** Count what is seen from the front, not the depth of the hollows. Otherwise the print is squeezed into streaks.
- **Which way a relief goes.** Dumas' sheet is beaten into hollows. Where only soft light reaches it, under the fringe, the plate shows dark cells in a paler net. Bosses would show the opposite. It is dull and one even dark tone (`beaten` in `src/dumas.ts`).
- **Boards by their edges in the plate.** Siégel has nine boards a side, not eleven. Each edge was found in pixels and turned into metres through the plate's camera, both sides together.

## Did not work

- Round bosses with a lit side each, on a pale sheet. They read as shiny gold pebbles, as Simon saw at once, and the letters drowned in them. That version was made after the critic asked for more relief, without first asking the plate which way it goes.
- The critic asked for a striped garment behind the flowered gown. The stripes are a reflection: they run across two pieces and end on one level line.

## Inferred

- All colours of both windows. The grey tones follow the plates.

## Open

- The glass reflects the row opposite more strongly than in either plate. That belongs to the shared glass, [glass](../docs/glass.md).
- The foot of the skirts at Dumas is still more regular than the crushed cloth in the plate.
- Siégel's mannequin: the parting and the wave of the hair are flatter than in the plate.
