# Only the tiles where something comes

On the Mac mini the pass that joins each picture with the ones before still took 0.4 to 0.5 ms more than on the live site while walking and flying (1.10 for 0.70 ms at Moser's garden, 1.14 for 0.66 in flight). It has two programs, and the one that passes over what has come late drew the whole picture as soon as anything came anywhere, which is nearly always while one moves. Now the picture is laid out in its 64 by 40 tiles, and each program draws only those that are its own (`src/renderer/steady.ts`).

In software, in WebGL and WebGPU, standing and walking past a post, the pictures are the same as before to one step of 255, in at most 99 of 256,000 dots. What it saves on the card is still to be measured.
