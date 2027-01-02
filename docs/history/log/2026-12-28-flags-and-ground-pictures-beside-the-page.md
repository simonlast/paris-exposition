# Flags in three hands, ground pictures enlarged beside the page

28 December 2026 · Open the scene faster as detail grows

- **Read** in the mini's second visit of 55.43: one worker unpacks how flags and curtains move for 1.1 s, and the page has nothing else to do for the last 0.3 s of it. The page itself takes 0.18 s to enlarge the two small pictures of the ground.
- **Now** three workers share the kinds of cloth, the largest first (`cloth.ts`). The file is fetched once, by the page. A test compares their work with one worker's.
- The ground pictures are enlarged in a worker (`enlarge.ts`), dot for dot the same as before: compared in Chromium on the picture of the colours.
- **Tried:** working on 64 lines of the flags' numbers at a time, so that numbers far apart are fetched once. No faster (2.4 s for 2.5 in a container), left out.
