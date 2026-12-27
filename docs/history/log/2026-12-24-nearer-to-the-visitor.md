# Files near the visitor, and shorter lists

24 December 2026 · Open the scene faster as detail grows

Release 47 over the internet, on the Mac mini: a new visitor enters after 11.5 to 12.5 s, a returning one after 10.4 s. The very first after the release waited 76 s, with holes of 29, 20 and 10 s in which nothing arrived.

## Worked

- **Publishing fetches every file of a release once** (`tools/publish/warm.sh`), as the last step and without any say over the release. The copies near the visitor are empty after a release, and the first who asks waits for all of them. That this was the cause is likely, not proven: a hiccup of the line would look the same.
- **The places of copies grow in one list of plain numbers** (`take` in `src/marquetry/joined.ts`). Some hundred thousand copies were pushed number by number into a list that three times over had to be copied and cleared away.
- **Shapes that nobody uses any more** were looked for among everything shown, once for each kind of finish. Now only where one is left over, which is seldom.
- Two small lists for each piece of a shape are no longer made while the chooser hears of it (`learn` in `src/marquetry/chooser.ts`).
- **Ground cut into triangles** (`sheet` in `src/gardens.ts`): each triangle is measured once and not in every round, and corners are found by number and not by text. 400 outlines, 1.6 million triangles: the same to the last bit, in two fifths of the time.

## Did not work

- Measuring the sides of a triangle without `Math.hypot` would be quicker still, but rounds otherwise. Where two sides are equally long another one could be cut, and the lawns would change.

## Open

- Each region keeps files of its own. The step helps most near GitHub's machine, so somebody near the visitor should open the page once as well.
- Of 11.9 s at a first visit: the city 2.1, joining 1.7, the first view 2.2 and its surroundings 0.6.
