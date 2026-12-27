# Distant shop windows drawn at once

27 December 2026 · Make trees and walking faster

Simon, 27 December 2026: "perf sstill needs to better. smoother higher fps".

## Cause

The page itself needs 6 to 14 of the 16.7 ms a picture may take, and part of it goes to things drawn one by one. Every plane of shop windows was one, because each plane has settings for a mirror of its own. Most planes in sight are too far off to have a mirror. They look into the picture of the street that they share with their neighbours, and differ only in the spot from which that was taken.

## Built

- Windows too small for a mirror and large enough to show the street are drawn at once, one draw for each shape (`streetOnly` in `src/renderer/glass.ts`). Each pane carries its spot. Windows that are only a glint were already drawn so, and both use the same code now.
- The few planes in between, where the street fades in, stay as they were.

## Checked

Sixteen windows on several planes, from 14, 45, 90 and 160 m: not one value of the picture differs from before. This was a small scene in software. The time on the Mac mini is still to come.
