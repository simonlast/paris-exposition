# Painted and cut letters show again on every graphics card

22 December 2026 · Signs, found in a critique of A47136S

## Worked

- All painted and cut signs share one drawing, 2048 wide. With release 29 it grew to 8276 high. Many cards take nothing above 8192 and then draw no letters at all: BELGIQUE and the three signs of the Studium Louvre were gone from our comparison pictures. A recent Mac takes 16384.
- The drawing is now 4096 wide and half as high, at the same sharpness and size in memory.
- `tools/geometry.mjs` fails when it grows past 8192 again.

## Did not work

- Belgium lost a blind judging for this, 2.5 to 3. It is judged again on corrected pictures.
