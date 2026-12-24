# A list without the fair

24 December 2026

On the Mac the whole repository lay in a folder below `.test`. `tools/makeLibrary.mjs` writes down which files the shapes come from and left out every path with `.test` in it, so it left out the fair's own sources: 7 files of `src` instead of about 1,000.

## Worked

- **What followed.** A changed pavilion did not count as a change, and the build of batch C took older shapes ("The numbers of a shape are needed that stayed behind"). The kept shadow maps of releases 43 to 45 carry the same short list, so a build would have accepted them for a changed fair as well. They do fit: none of the shapes changed after each map was drawn.
- **Mend.** The path counts from the root of the repository. A list without `src/cours/index.ts` now stops the build.
- **Lesson.** Files that are made on the Mac are looked at for what they say about themselves too, not only for whether a build takes them.
