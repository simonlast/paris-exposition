# Lists of the loader go as soon as they are read

The page's memory was highest some 45 s after the door, full of lists that nobody needed any more. The browser doesn't count what one worker hands another, so it swept too late: 13.3 GB in all on the Mac mini, 10.9 with a sweep every 5 s.

- A packed part of a file goes as soon as it is unpacked, an unpacked block when its place is taken, and the room of a joined request when its parts are out (`spent` in `handed.ts`).
- The one that fetches no longer keeps 96 MB of packed blocks. Those who read keep them unpacked, and the next visit has them on the disk.
- **Measured** with the loader alone, a fifth of all shapes and four readers as on a Mac: 1,150 MB at most for 1,360, in the same 17 to 18 s.
