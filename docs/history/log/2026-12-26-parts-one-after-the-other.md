# Parts of a file came one after the other

26 December 2026 · Open the scene faster as detail grows

- **Seen:** the live page opened after 24.9 and 26.6 s, the same build from the mini's own server after 20.5. The line isn't the reason: 40 live files at once fill 100 Mbit/s, from a container and from the mini.
- **Read** from live visits: 16 parts of the stored light in the air, 1.9 MB, were asked for after 3 s and ended one after the other until 7.7 s.
- A browser that keeps the parts of a file itself lets only one request at a time write to it. Each part then takes a journey to the server. In a container 300 parts of 60 KB from the live server took 13 to 14 s that way, and 1.9 s
  past the browser's store (measured by "Prove the new renderer is better"). The shapes have gone past it for long (`src/marquetry/files.ts`), the light in the air did not.
- **Now** `arrivePart` in `src/loading/arrive.ts` brings such parts past that store and keeps them in one of the page's own, so a later visit still finds them. Not yet timed on the live page.
- **Rule:** never ask for a part of a file with a plain `fetch` or `arrive`.
