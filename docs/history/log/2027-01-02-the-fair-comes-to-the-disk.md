# Most of the fair on the visitor's disk: tried, no gain, 90 m stays

Simon on the live page, 2 January: "progressive loading is too slow". The line is full after a jump, so a place can only be whole sooner if it needs fewer bytes, or has them already.

Counted over the 289 places with a list, in MB of shapes (middle, and nine in ten):

| On the disk before                     | Left to fetch | Comes to |
| -------------------------------------- | ------------- | -------- |
| nothing                                | 34, 49        |          |
| what is needed from 90 m on, as before | 7, 16         | 160      |
| from 30 m on                           | 3.2, 7.7      | 300      |
| from 10 m on, now                      | 0.8, 3.7      | 560      |

- While nobody misses anything the line goes on fetching, the roughest first, until what is needed from 10 m on is there (`ahead` in `quality.ts`). At 100 Mbit/s that takes some 45 s. It has the lowest rank in the one line, so it waits for everything else. Whoever asked their browser to save data gets none of it.
- It was so before, on 24 December, in whole files and without an order.
- The loader alone, a jump to Moser's garden at 100 Mbit/s: 29.6 MB on the line with 90 m ahead, and 5.4 with 10 m. In a container with one reader all is there after 2.7 and 2.5 s, as unpacking takes that long there. A Mac has four readers, not timed yet.
- Smaller files for the same shapes: what the numbers of a shape cost was measured on 120 shapes. Packing them better would save 15 % at most, for a new cut of everything. Not done.

Measured on the Mac mini, a jump after a minute of looking about at the court, 100 Mbit/s: with 90, 45, 20 and 10 m the picture is under 2 % wrong after 1.5, 1.4, 1.3 and 1.3 s at Moser, and after 0.8 s at the avenue with each. In all 617, 634, 824 and 891 MB had come. So bytes are not what such a jump waits for, and the one number `from` does for both again.
