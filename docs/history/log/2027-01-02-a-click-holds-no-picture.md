# A click holds no picture

2 January 2027. One in five clicks held the picture, the worst for a second.

- **Timed first:** 500 random clicks, on foot and from the air. Where to land took 46 ms at worst but for a few courts. The long part was the way there on foot (`route.ts`), searched in one go, and longest where there is none.
- The search goes on for 6 ms with each picture, and the view waits where it is. Scrolling or walking off ends it (`seek` and `think` in `main.ts`).
- A step between two spots of the grid is only looked at if it would be taken, and only once. Nothing searches past 3,000 steps: of 351 walks found none took more than 2,700.
- Whether a spot is open asks less: fences and the fair's outline by squares of 16 m, turned buildings with their turn worked out once. All 940,000 spots of a fine grid answer as before. All clicks together take half as long.
