# Leaves without blanks

A piece lists its triangles two by two, so that two that share an edge need four corners instead of six (`src/marquetry/pairs.ts`). A triangle that shares no edge gets a partner without any size. Far off a leaf of a crown is two slivers that only meet at their foot, so half of what the card was handed for trees was blank, and it worked out eight corners where six do.

The geometry of a crown now says `loose` in its `userData`, and lays its triangles one behind the other (`src/marquetry/loosely.ts`). Such a shape has to be drawn in an order in which every triangle begins with its own corner. So the mark and the list belong together: without the mark half of the leaves would be wrong. The pieces are the same as before, leaf by leaf, as they still go by the length with blanks, so the picture and what hides stay the same.

Counted for made-up crowns of 20,000 leaves, all levels together: 1.41 to 1.04 million triangles for form 0, 1.74 to .89 for form 5. What it saves on the card is not measured yet. `renderProbe.paired`, set before the page opens, brings back the blanks.
