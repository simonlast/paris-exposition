# A file waits as long as the line is alive

28 December 2026 · Open the scene faster as detail grows

- On the live page 48 parts of shapes were given up in one visit with 20 jumps, though nothing was wrong with them: a jump asks for 22 to 101 MB, and what stood behind the rest took over 20 s. What had come of it was thrown away and fetched again.
- **Now** a part is given up after 20 s in which no byte of any file came, or 60 s without one of its own (`src/marquetry/files.ts`). One that breaks off keeps what it has and asks for the rest only. The same after a jump, which has everything else wait.
- In another visit the gate's own file broke off once, and all the rest of it came step by step: the door opened after 17 s. The large files now go on from where they stopped, up to three times (`lasting` in `src/marquetry/wholeFile.ts`).
