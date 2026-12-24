# Rooms and bounced light under the sun of 21 June, half past nine

24 December 2026 · Light

## Worked
- The hall of the coloured windows traced again (`python3 tools/vitrail.py light`, 40 seconds): the patches of sun now fall through the panes on the other side.
- The bounced light of the site and its rooms traced again for this sun (`[trace light]`).

## Nothing to change
- Delza's stored daylight holds only which part of the sky each point sees, not the sun.
- Italy's hall works its patches of sun out from the sun itself. In the morning the sun stands before the front, so no patch falls through the lights at the back.
- The vault over the quay takes its thrown back sun only from a sun in the west (`westSun` in `src/renderer/vault.ts`). In the morning the quay under it lies in shade, so it stays darker.
