# First visit to a place without a long frame

23 December 2026 · Open the scene faster as detail grows

## Worked

- On the Mac mini the first frames at the bridge's wall (-5.2, -4) took 350, 240, 141 and 96 ms, nearly all of it large pictures on their way to the card. A picture that came small and was then fetched in full waited until something drew it, so all pictures of the bridge went in the frame in which a visitor first came there. In release 39 those were 14 pictures.
- Why most took 29 ms and one of 2048 x 1536 only 1.7: Chrome hands pictures over through a store of 16 MB. One of 2048 x 2048 fills it, so the page waits. And colours (`SRGB8_ALPHA8`) are slow by themselves. On the mini a colour picture of 2048 x 2048 takes 28 to 43 ms, and in four parts still up to 36 for one part. The same picture as plain numbers takes at most 5 for a part.
- So a full picture now goes to the card as soon as it has come, as plain numbers, 4 MB a frame. The card makes colours of it with one draw of about 1 ms (`src/renderer/parts.ts`). In all sizes it is the same as before to the last bit, in both renderers. Until the last part is there the small version is drawn, then the full one sharpens gently.
- Pictures that come after the opening take turns in one row (`sendTurn` in `src/renderer/pictures.ts`), and one is finished before the next begins, so that few are on the card twice.
- What the opening fetches in full goes to the card behind the poster, each as it comes. Three large pictures of the bridge used to wait for the first visit there.

## Did not work

- Sending only one whole picture a frame. One alone still makes a frame of 30 to 40 ms.
- The first version read the size of a picture after the browser had closed it. The size is 0 then, and every late picture stayed black. The unit test missed it because its pictures kept their size. They lose it now, as real ones do.
- A late statue takes over the small picture that was brought for it, but only the brought texture was known here. When its turn in the row came late, the full picture was sent into the room of the small one and refused, and the statue stayed blurred. `takeOver` in `src/renderer/pictures.ts` now tells which texture is on the card.

## Good to know

- Code that sends a large picture itself should await `sendTurn()` first, and send no more than 4 MB in a frame.
- WebGL refuses a picture that does not fit its room without a word in the console. Ask `gl.getError()` in tests.

## Few pictures are unpacked at a time

In the first minutes of the new renderer the Mac mini ran out of memory for a while ("Array
buffer allocation failed", "Failed to fetch"). The messages named no file, and it did not
happen in a container, so the cause is not proven. What could pile up now has a limit, and what
fails is asked for again and named.

- Full pictures were all fetched and unpacked at once and then waited for their turn. One of
  2048 pixels takes 16 MB unpacked and a few hundred KB in its file. From the gate they came to
  327 MB at most, so this alone was not the cause.
- The worker that reads shapes, asked for 512 steps at a time, holds about 700 MB with or
  without a limit. The whole process came to 1.5 GB without it and 1.2 GB with it, once each.
- The squares of the sun's map are about 2 MB each and come four at a time: too little.
- **Worked:** a picture waits as its file and is unpacked when its turn is near: two at a time
  when visitors look, eight behind the poster (`few` in `src/arrive.ts`).
- **Worked:** unpacking is tried again as fetching is, for pictures and for ready-made shapes.
- **Worked:** the workers of Marquetry fetch at most twelve files of shapes and four squares of
  the sun's map at a time, ask again for one that failed, and name it (`src/marquetry/files.ts`).
- **Worked:** no more than 32 files are under way at a time for the whole page (`arrive` in
  `src/arrive.ts`), in the order they are asked for. The built page had 95 at once. Chrome
  refuses more once too much waits (`ERR_INSUFFICIENT_RESOURCES`), whatever the machine has.
  That was seen on the development server only.

## The page lets go of what only the card reads

At rest the page of the new renderer kept 1,241 MB of plain numbers, and now 920. Shapes in use are 0.2 GB of it, and the lists of the renderer about 0.3.

- **Worked:** pictures of plain numbers that never change (bounced light, sky light, facades,
  signs, leaves, the recorded flags) are dropped once they are on the card: `onlyOnCard` in
  `src/renderer/pictures.ts`. Use it for new ones that no code reads again. In the old renderer
  none of them was asked for a second time, at the gate or on the bridge.
- **Worked:** the city's shapes and the recordings of the flags are let go of once the scene is
  built (`leaveCity`, `leaveCloth`). A finish keeps everything that its function names: the
  paving of the streets named the whole city for its three pictures, and so kept 121 MB.
