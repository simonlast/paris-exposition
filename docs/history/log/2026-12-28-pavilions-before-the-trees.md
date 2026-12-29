# Pavilions are built while the trees are on their way

28 December 2026 · Stop surfaces changing shade while walking

- **Read** in the mini's records: the street stands after 3.6 s, then the page waits for the trees until 4.2 s, on the live site for about a second, and builds everything else only after that. With fewer files before the door this building is what holds it up.
- **Only the gardens need trees.** Pavilions, bridges, Cours-la-Reine, Pomone and the furniture need no more than the painted leaves (`leafAtlas`, 0.3 MB), and take 0.9 s on the mini.
- **Now** `pavilions` in `places/district.ts` ends with the furniture, and `planted` does the rest once the trees are there. The order of building is the same, so every seed is.
- **Tried** in a container on the live page of 55.54 with these lines swapped in: with the trees three seconds late all 31,187 things of the finished scene are the same, in name, place, shape and number. With the trees 2 s late in both, all is built 5.5 and 5.8 s after the street instead of 7.1 and 7.4.
- With the trees there in time nothing changes.
