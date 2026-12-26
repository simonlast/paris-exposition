# Zooming into a comparison only magnifies it

26 December 2026

Simon: "zooming into the lightbox has really weird effects. ideally it doesn't flash or change really, just lets you zoom into the view".

Each turn of the wheel was a new view for the scene. It counted as movement, so the picture fell to fewer dots and came back to all of them 150 ms later. The parts it now showed larger had their finer shapes still to come, so rough ones were drawn in full view.

- The picture that was complete last is magnified now, as the photograph beside it is (`src/archive/held.ts`). The scene is drawn behind it, live, once the wheel has rested for 140 ms, and fades in when nothing in it will get finer, or after four seconds. Round a part drawn before lies the whole picture, so zooming out shows no edge.
- The new renderer puts its picture on the page in a step of its own, after the page's work of that frame. A copy taken before that is black: the Mac mini's film showed it as a black rectangle on zooming out. So the copy is taken after that step, and an empty one is never shown; the last good one stays.
- A photograph is drawn with all dots of the screen from the first.
- Another part of a photograph is asked for until it is complete. Before, the count of pictures went on from the opening and could run out.
- The same picture stands in while the notes open or the window changes its size.

`node tools/proof/zoomed.mjs` films it and counts what changes once the wheel rests.
