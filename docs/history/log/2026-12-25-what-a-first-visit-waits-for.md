# What a first visit waits for: the card's programs

The Mac mini's second new visitor walks after 9 to 10 s, the very first one after 15 to 16. We took that for
cold stores on the way. Since 54.1 only 25 files are missing there, and the 6 s stayed.

**Cause:** macOS keeps a compiled program for the whole computer. A visitor on their own computer has none of
ours. With shaders changed in a far digit, one walks after 16.9 to 19.4 s, with known ones after 11.4 to 12.0
(from the mini's own disk). So the honest number of a first visit is the slow one.

Measured on 54 and 54.1, 260 ways to draw asked for ahead, each compiled alone: 120 s.

- 115 surface programs of over 50,000 characters: 90 s, the slowest 1.5 s each. 68 that only find out what
  shows: 15 s. An almost empty fragment stage still leaves 220 ms.
- Seven to 13 of 14 cores are busy from the first second on.

## Did not help

- **Asking for more at once:** 16, 64 and all end at the same time. All at once stops the page for a second.
- **Shorter texts:** a thousand variables less (numbers handed over as they are, not by address) saved 2 to
  3 % of each program and nothing for all together. Shorter names: nothing. The translator's wordiness is free.
- **Sun and stored light out of the surfaces:** would save 27 % of each, a fifth in all, and needs a pass of
  its own. Not started for this alone.

## Helps

- 99 of the 260 ways (41 s) show nothing while one stands at the gate. A door that waits only for the rest is
  being built (opening).
- Under test: equal texts for programs that only place a corner.
