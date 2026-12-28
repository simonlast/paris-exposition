# Parts next to each other travel in one request

28 December 2026 · Open the scene faster as detail grows

- A comparison opened right after the first visit's door waited 11 s for its shapes and then showed at its limit of 12 s, though the line was half empty. The recording from the Mac mini has 2,700 requests of 25 KB, always 96 under way, each a third of a second to a second long.
- Whoever's turn it is now takes along those who wait for what lies next to it in the same file, up to 400 KB (`fetcher` in `src/marquetry/files.ts`). Not one byte more is sent. With the recorded requests that makes 1,650 out of 2,700, and by calculation 3 s less.
