# One shop is drawn like all the rest

While one rose over the entrance, the page handed 244 things to the card one by one in each picture, besides 780 that are written down once and repeated. 140 of the 244 were shapes of the DELZA shop on the bridge. Its light is stored corner by corner, and the shader found it by the number of the corner. Marquetry had a rule for this one list (`runsOn`): such shapes could not be cut, so the page chose and drew them by itself, in the view and again in each mirror.

Now the light is a list of the shape's own corners (`data`, [daylight.ts](../../../src/renderer/daylight.ts)). For that each copy that keeps its own light has a shape to itself: 177 meshes, each standing once. The stored light was made again and is the same to the byte, and the shop drawn by three.js alone from four sides is the same picture as before. The rule in Marquetry is gone.

Also gone: in every picture `outlineAll` in [store.ts](../../../src/marquetry/store.ts) went through all shapes that were still to come, even when it might ask for no more. In the first minute after the door that took 1 ms in a container.

Measured in a container on a build without this change. What it saves on the Mac mini is not known yet.
