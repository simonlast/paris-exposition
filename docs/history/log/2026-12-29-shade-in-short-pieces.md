# New shade comes in short pieces

29 December 2026 · Make trees and walking faster

The crisp shadow map moves along with the visitor, every 4.5 m, and draws the strip that is new. In Moser's garden about one strip in three was late by itself: 9 to 14 ms for the old trees in it, or 10 ms to sort their corners, on top of 20 ms for the picture (lists of passes from the Mac mini, 55.57 to 55.61).

A strip is 96 m long and lies 48 m away, where the map of the whole fair still has all the weight. So nothing is seen of it for the next 2.5 m, and it now comes in pieces of 24 m, one a picture. If somebody is so fast that a piece is needed at once, all of them are drawn at once as before (`src/renderer/shadow.ts`, `draw`).

A test walks for 20 seconds at 6 m a second and looks at every picture: the circle of 38 m that is seen never lacks a square, and no picture draws more than one piece. No shader text changes. Card time: open, only the Mac mini can tell.
