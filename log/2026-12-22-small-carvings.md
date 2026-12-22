# Carvings too small for the plate

22 December 2026 · Statues and paintings · branch claude/project-thread-0x0cpd

Nine carvings of the Indochina and Colonial Art pavilions had failed the look from every side: crumpled foil, melted lumps. On the plates they are 60 to 180 pixels wide. Only one could be saved.

- **Colonial Art's gable** is new and passes (2 on the critic's scale of 0 flawless to 4 broken; the approved mother and child got 1.5 in the same sitting).
- **Indochina's three porch panels and the dragon beside each door** are plain glazed panels now. The dragon's border of studs and bosses is measured on four plates, so it stays.
- **Colonial Art's two roof lions**, 36 cm high, are left out. The plate shows a lump.
- **Indochina's two beasts** stay as they were and still fail.

## Worked

- Calling a carving what it is at that size: a picture. The averaged plates give its colours (`painted` in `src/sculptureSites.ts`), and the surface only leans with the light, 2 to 5 cm deep (`calm` in `tools/asie.py`). The gable passes that way.
- Laying five plates over each other and looking before carving. The porch panels then show a man under a pointed hat with a buffalo, a bird with a tall neck and a rider, and an animal with a long tail.

## Did not work

- The same for the porch, the dragon and the beasts. Seen blind against the old ones all six were less bad (3.5 to 2.5, 4 to 3, 3.5 to 2, 3.5 to 2.5, 2.5 to 2 twice), but they still failed beside the mother and child (3 to 4), so they are not in the scene. `tools/asie.py` still makes them.
- Heights guessed steeply from tone. Grain and glaze highlights became holes and lumps.
- Marigold normals on pictures this coarse: it sees a flat board.
- Bodies drawn by hand from ellipses and tubes. They looked like sausages stuck on the wall.

## Open

- A sharper plate of the Indochina porch and dragon would allow real carving. The ministry's copies are 340 pixels wide.
- West Africa was done the same way here, but another rebuild with real relief had reached main first and passed, so that one stays.
