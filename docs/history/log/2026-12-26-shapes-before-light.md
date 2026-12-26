# Finer shapes no longer wait behind the stored light

26 December 2026 · Draw extreme detail everywhere efficiently

On release 54.2 Simon found the scene "very low res" while walking and zooming, and that it "takes way too long to load up". The four workers that read finer shapes also find which samples of the stored light the corners of a shape mix. Each shape had its own loop for that, all of them at once, each for up to 8 ms at a time. A step of a shape takes several messages (its head, its blocks), and each of them waited for a round of all those loops.

- All of it now takes turns in one line in each worker (`src/marquetry/aside.ts`).
- While a step is being read that somebody waits for, it gets 2 ms in every 80. The rest of the time it goes on as before.
- It never stops altogether, so whoever keeps walking gets the light too, only later.

Joined with ff9c095e4, which passes over all that nothing new touches. Not yet timed on the Mac mini.
