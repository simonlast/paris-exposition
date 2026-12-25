# Five rooms of the Austrian pavilion can be walked

22 December 2026 · Plot 63, Cours-la-Reine · no PR

## Worked
- The door AUSTRIA stands open. Behind it are Hoffmann's reception room and the long hall of black glass cases painted with white leaves.
- The brushwork is traced leaf by leaf from three photographs, so posts, rails and desk ends carry the real drawing.
- The west end and the bays with hung cloths follow one photograph piece by piece. The prints were read from it, squared up, and drawn again clean.
- Light and shade of the frieze, squared up, served directly as its relief.

- The show halls and the room of papers follow, down a ramp and out by the covered way. One coloured slide gave the paint of every bar and the order of papers, spines and stripes on the end wall.
- A white cloth ceiling under a glass roof has to shine by itself. With about a third of the daylight above it, the long hall looks as it does in the photograph.

## Did not work
- A ceiling 8 cm thick. Sun slipped in along its edge and lit the frieze from above. It is 35 cm now.
- Tracing the hung cloths by threshold. At 5 mm a pixel the shapes ran together. Only the traces of posts and desks, five times finer, were good enough to use.
- One tent of stripes for the silks. They are separate lengths with their own prints that fall from one ring.
- Evenly mixed pots in bright checks looked like toys. The photographs show glasses in rows, china crowded together and many plain dark pots.
- A door with two leaves turned into the room. The photograph shows four narrow leaves, which fold back into the depth of the wall.

## Open
- The rooms by the river, the figures, and a bake of the light in all five rooms.

For that bake, add these to `rooms` in `src/bounceGrid.json`. Without the bake they spoil the picture, so they are not in yet:

```json
{"name": "Austria long hall", "at": [88.09, 0.74, -103.93], "turn": 5.9, "size": [19.4, 4.4, 5.8], "slices": 20, "lift": 3},
{"name": "Austria reception", "at": [101.52, 0.74, -105.31], "turn": 5.9, "size": [7.2, 4.2, 5.3], "slices": 18, "lift": 3},
{"name": "Austria show halls", "at": [88.5, 0.33, -97.96], "turn": 5.9, "size": [15.6, 3.4, 6.1], "slices": 24, "lift": 3},
{"name": "Austria papers", "at": [97.6, 0.33, -97.44], "turn": 5.9, "size": [2.3, 2.9, 2.9], "slices": 10, "lift": 3}
```
