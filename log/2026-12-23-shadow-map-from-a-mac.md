# The large shadow map comes from a Mac

23 December 2026 · Renderer

- **Found.** The site builds its large shadow map from 64 squares. A hosted Linux machine without a graphics card gets
  squares 0 to 26 right. From 27 on each lacks shapes even after 40 drawings: 28 of the 64 are more than 3 % off
  the Mac's, some half as large. Fewer or more tries (8, 40, waiting for all) did not change that.

## Worked

- `tools/shade` holds the squares, shaders and ways of drawing that the Mac mini made. A build takes them if they were
  made from the same shapes and by the same code, told by the digest of every file that went into them (`takeShade` in
  `tools/library.mjs`). A hosted build stops if they don't fit, rather than publish a wrong map.
- After a change to shapes or shaders, on a Mac: `MARQUETRY=1 npm run build`, then `node tools/keepShade.mjs`, and commit.

## Open

- Why the squares from 27 on never get all their shapes without a graphics card, and those from 48 on not on a Mac either.
- 28 MB in the repository at each change. Cloudflare R2 would be the better place.
