# The new renderer becomes the usual one

Simon, 23 December 2026, 20:33 UTC: "let's get this renderer sorted and shipped (then keep climbing)".

## Worked

- One line decides: `src/shapesHome.txt`, the address of the shapes. A site that is built with its
  shapes in pieces draws with Marquetry. An empty file gives a site that draws as before. It lies in
  `src` because a build is named after what lies there, so turning it gives a new build.
- `?core=old` shows the old way in the same build. Pages under development draw the old way until it
  is removed, because the whole fair can't be drawn in pieces in a cloud container yet.
- How to go back is in [publishing](../docs/publishing.md).

As long as the old way is in the build, a browser without WebGPU draws with it. One that has
WebGPU but gets no card goes on at `?core=old` by itself. An address that names a way
(`?gpu&core=new`) never falls back, so checks of the new way should use it: otherwise a
machine without WebGPU passes them with the old one. Tried with a page whose WebGPU was
taken away and one that gave no card.
