# A link always leads there

Once, on the Mac mini, a jump into flight never happened: the scene stayed at the bridge (1 January, in live).

- **Cause:** half a second after the last movement the page writes where one stands into the address. The browser tells of a new address
  only a moment after it is set. When the writing fell between the two, the old place was written over the new one, and the page then
  read the old one. Anybody who follows a link half a second after standing still could stay where they were.
- **Mend:** `save` in `src/app/main.ts` leaves an address alone that isn't the one last read or written there.
- **Test:** `tests/browser.mjs` lets both happen at the same moment.
