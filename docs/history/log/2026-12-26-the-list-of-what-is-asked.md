# The first view's list takes what is asked, not what was needed

26 December 2026 · Open the scene faster as detail grows

- **Seen** in the mini's visits of 55.18: the first view stands at 15.3 s, and the door waits until 17.1 s for some 140 of 32,700 pieces. Meanwhile 22.7 MB come in 539 parts of the library's files.
- **Read** by looking up each part in the library: 11.4 MB of that are pieces the visitor already had from the first view's file. The library hands out whole blocks, and each holds what lies beside the piece as well.
- **Why the list lacked them:** its second round asked the card every 150 ms what the views need. The card tells that only once every view has answered, which was at 17.1 s. The mini counted: nothing missing at
  every look before the door, though 162 pieces were.
- **Now** the second round writes down each piece as it is asked for on the way to the door (`tools/firstPage.js`).
- **On the mini:** the door after 17.2 s in both visits instead of 17.5, 197.6 MB before it instead of 201, and 8.1 s instead of 8.6 on a second visit. The surroundings took 1.2 s, not 1.8. What was left of
  that: 20 MB for the sun came first, and only then what is in view. The sun is to ask for nothing before the door, but the first pictures were drawn a moment before the large map had its squares, and in
  those it did. In the visits of 55.18 it happened not to.
- **Then** it asks for nothing in those either, for 2.5 s at most (world.ts). Expected 0.5 s. Not timed.
