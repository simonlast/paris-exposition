# Pictures and numbers from where they stay a year

25 December 2026 · Open the scene faster as detail grows

The Mac mini's first visit after a quiet while took 15.5 s to the first step, the second 10.5: 103 of the opening's files were not in Cloudflare's store near it and 298 had expired. The site's own address sends every file with a life of four hours, whatever its name says, and GitHub's host sets that.

- All pictures and lists of numbers now come from the shapes' home, where a file lives a year: what scripts import (`renderBuiltUrl` in `vite.config.mjs`) and what lies in `public/` (`file()`). Both are laid out by `tools/home.mjs` and sent by `shapes.sh`. 798 files, 269 MB the first time, later only what changed.
- In a trial copy with two addresses all 542 such files of an opening came from the home.
- Scripts, their json and wasm (about 30 files) stay, as a worker must come from the page's own address. So do the photographs of the archive.
- A ktx2 has `.bin` behind its name there, as Cloudflare keeps only files of some kinds by itself.
- `away.txt` in the site lists all of them, and `warm.sh` fetches them after a release.

Not measured yet: a first visit after four quiet hours. If scripts still cost seconds then, a cache rule for `/assets/` at Cloudflare would end that, which is a setting and not code.
