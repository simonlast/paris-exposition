# The log keeps frame rates, 29 December

Frame rates were known from one computer only. The page's log (`src/app/logbook.ts`, shown by `log.html`) now also counts how fast pictures follow each other while one moves, for each 15 m of ground, on foot and in the air apart. The slowest place stands first.

- For each place: pictures a second, how long half and 95 of 100 took at most, how many were late (over 21 ms) and why, and how long the page and the card worked on each.
- Why a picture was late: **card** if the page had to wait for it before it could begin (`src/app/ahead.ts` lets one picture wait at most), or if the card took over 16 ms for the last one it finished, **page** if its own work took over 16 ms, **other** for all else, such as work between pictures.
- The size of the picture, and what share of its dots the scene was drawn with.
- Only pictures that follow each other while the view changes count. At rest the page draws more seldom on purpose.
- Thirty places stay, the ones visited last. Written down after every 200 pictures. Nothing is sent anywhere.

Two sums a picture and one line of text each few seconds, so it costs nothing that can be felt. Unit tests only; the first real numbers come from the Mac mini.
