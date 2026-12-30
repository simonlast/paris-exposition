# Guesses go out of date, 30 December

Release 55.71 drew each picture of a flight 1 ms later than the one before it: 51.3 a second for 54.0 on the Mac mini. A profile of the page showed why. Each picture laid in 45 % more, 1.67 MB for 1.15, and four fifths of what was fetched ahead had been on the card before. So the store went round: it threw out one thing for the next, and looking for what may go took three times as long.

What waits in the queue had been given two seconds, so that a slow page doesn't drop what a view still misses. That held for guesses as well, for what somebody might need where they go next (`ahead` and `course`). In fast flight two seconds are over 100 m, and by then most of it lies behind the visitor. Before, 45,000 such wishes were given up in one flight, then only 500 to 3,500.

Now guesses wait for thirty pictures, as they did, and what a view misses keeps its two seconds, also if it was only a guess at first (`guesses` in `src/marquetry/store.ts`). A test holds all three cases.

**Fetched last, too.** That alone brought it from 1.67 to 1.5 MB a picture, still not to 1.1. Since 55.71 each picture asks for things before it lays in what has come, or a slow page never got to ask. But a guess that is fetched has to be laid in as well, and before, a full picture had no time to ask for it. Now what a view misses is asked for first, then what has come is laid in, and guesses get only what is left of the picture's time. A second test holds that: a guess waits until a large file is in, and what a view misses goes with the first picture.
