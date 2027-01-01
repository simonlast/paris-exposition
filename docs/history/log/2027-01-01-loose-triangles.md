# Loose triangles go without blanks

To find out what shows, every piece is drawn by one list of numbers in which two triangles share an edge. A
triangle that shares none is followed by an empty one. The leaves of a crown hardly share any, so half of what
was listed for them was empty, and a leaf of two slivers took eight corners where six do. A shape that says
`userData.loose` now goes to groups of its own, and those are numbered in a second order without sharing
(`looseOrder` in loosely.ts). Its lists may then lie without blanks. They would be wrong in the old order, so the
mark and such a list come together.

The first times said that this loses a millisecond. They were taken against `renderProbe.paired`, which only the
page knew, while a worker lays out the crowns. So the old way drew about half of the far leaves. Now the worker is told.
