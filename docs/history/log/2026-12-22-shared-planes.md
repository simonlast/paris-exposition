# No more faces in one plane, and fine detail stays sharp in motion

22 December 2026 · Interface

## Worked
- `node tools/sharedPlanes.mjs x,y,z` lists the faces that lie in one plane near a flickering spot, with their corners, so the line in the source is quick to find. It takes about 20 seconds.
- With it, from the ranked list of the flicker sweep: the plinth of the southern wine towers ran through the feet of the doors and now stops at them; the threshold in the arches of the central basin met two steps at one height; the backs of the gable stones of Roubaix et Tourcoing; two walls at the corner of the Halte-relais; both ends of the quay wall.
- La Maîtrise's pleats and the slivers by the river wall no longer show since release 13.
- The Eiffel Tower needs no change. The steady picture brings it from 323 restless pixels to 4 seen from the air, and from 135 to 4 from the Cours-la-Reine.
- Walking slowly, paintings, letters and carving were 2 to 5% softer than the same view drawn finer. A little more sharpening where contrast is low brings them within about 1%, and leaves grass alone.
- The glare of the sun behind leaves (`cd74506f`, sky thread) is joined with the steady picture in `contact.ts`.

## Did not work
- Sharpening everything more. Grass sparkles again.
- Comparing with a finer drawing right after a jump. The sharpening of the frame before carried over and made the reference look sharper than it is. It now starts from zero after every cut.
