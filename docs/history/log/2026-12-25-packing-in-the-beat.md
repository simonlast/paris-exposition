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
