# Packing that made its own lateness usual

Between seconds 5 and 15 after opening, standing at the start of the esplanade took 21 to 24 ms a
picture on the Mac mini, and 17 without packing (release 54, two runs each). By pass: 3.5 to 3.9 ms of
packing on a card that just fits into the screen's 16.7.

- **Cause:** a picture counted as late against the mean of the last ones. The packing's own late
  pictures raised that mean to 24 ms, and then 33 no longer was late.
- **Change:** late is measured against the quickest quarter of the last 32 pictures, the smallest part
  is half as large, and parts grow by 1 % a picture instead of 20, so that they don't reach the edge
  four times a second.
- **Costs:** packing takes longer beside a visitor, so the memory it gives back comes later.
- Measured walks "at rest" fell into these ten seconds. Measure rest from second 20 on.

## Second round

Measured with the first change: 19.2 ms in seconds 5 to 10 (21.7 before), 22.7 in 10 to 15 (24.2), memory after
the walk the same, all packed after 94 seconds of walking instead of 74. Two things were left:

- The smallest part is a whole strip, a millisecond, and this card had none to spare. After a late picture
  it now gets nothing for a quarter of a second if the part was already the smallest.
- At rest only the clouds are drawn, ten times a second, and one part went with each. Half was still
  unpacked after two minutes. The time between two such pictures is now used as well.

Measured with it, two runs each: all packed after 77 s of standing (release 54: not after 120), 4.45 instead
of 5.20 GB on the card after two minutes. Seconds 5 to 15 still took 19.8 and 22.2 ms (21.5 and 23.9). So
now nothing is packed beside a picture that stands still, as it soon rests and all goes into the time
between; only where it never rests, as beside moving water, the packing begins after 20 seconds.
