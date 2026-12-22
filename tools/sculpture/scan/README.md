# A scan, with the sculptor's own fine carving

For a statue that exists as an open 3D scan. A scan has true proportions and a blank surface. Sharp photographs have the
carving and no shape. This joins them without drawing anything new. First used on Janniot's group.

Work in a folder of its own, outside the repository, with:

- `scan.npz`: the scan as v, f, uv, y up, in metres or near it. `tex.png`: its picture.
- `scanw.npz`: the same shape with double points joined.

Then, from that folder:

1. `views.py` picks close-up views that together see the whole skin square on, and draws them from the scan's colours into `t/`.
   About 110 with a frame of 60 cm, and 60 of 26 cm where the carving is fine.
2. `directions.py t/000.npy t/000.png …` reads which way the surface faces in each (Marigold, ST=2 to 4 steps, 15 to 30 seconds each).
3. Museum close-ups are sharper than any scan's picture. `colours.py` draws the scan with a grid. Pick about ten points by eye in
   the photograph and in that drawing, as in `janniot/cameras.py`, which then matches a few hundred more by itself.
   `janniot/closeups.py` cuts square views from them (`t/p00.png` …, masks `t/m00.png` …). Run `directions.py` on those too.
4. `EDGE=.0016 fuse.py scanw.npz out.npz` bends the scan to all of it. `CROSS` is the width above which the scan is trusted (8 cm).
   `BOX=x0,y0,z0,x1,y1,z1` does one part in 20 seconds: start with a face. The whole of a group 2 m high takes 4 minutes and 11 GB.
5. Repair by hand what the scan lost. `janniot/mend.py` has ringed horns, a fingertip and a slot cut through.
6. `tone.py` adds a tone where the stone was painted. `janniot/level.py` stands the group on its slab in metres.
7. `clay.py out.jpg out.npz 480 az,el,x,y,z,half … --bake` draws plain clay with a shadow. Look from 12 sides, then at faces, hands and feet.
8. `cast.py out.npz name` writes the files the walk loads. FACES and MAP set the size.

Photographs lent this way are sources: list each with its licence in `research/sources`.
