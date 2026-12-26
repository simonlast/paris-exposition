# The first view's list takes what is asked, not what was needed

26 December 2026 · Open the scene faster as detail grows

- **Seen** in the mini's visits of 55.18: the first view stands at 15.3 s, and the door waits until 17.1 s for some 140 of 32,700 pieces. Meanwhile 22.7 MB come in 539 parts of the library's files.
- **Read** by looking up each part in the library: 11.4 MB of that are pieces the visitor already had from the first view's file. The library hands out whole blocks, and each holds what lies beside the piece as well.
- **Why the list lacked them:** its second round asked the card every 150 ms what the views need. The card tells that only once every view has answered, which was at 17.1 s. The mini counted: nothing missing at
  every look before the door, though 162 pieces were.
- **Now** the second round writes down each piece as it is asked for on the way to the door (`tools/firstPage.js`).
- **Expected:** about 1 s sooner, and 12 MB or more less on the line. Neither made nor timed yet, as only a Mac's card can make the list.
- **Watch for** `steps wanted on the way to the door` in the list's own words: it should be some thousands, and the file grow by no more than 12 MB.
