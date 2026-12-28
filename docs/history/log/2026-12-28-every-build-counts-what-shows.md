# Every build counts which programs show at the gate

28 December 2026 · Open the scene faster as detail grows

- Since 25 December the door waits only for those of the card's programs that show at the gate. That saved a first visit 2.7 s. But the list named them by their text, was counted by hand on 54.1, and each shader that changed since fell out of it. By 55.48 none was left, and the door waited for all 248 again.
- Now the Mac counts whenever it lists what the first view needs. `tools/shown.mjs` asks the card for every draw at the gate how many dots passed, also within lists of draws. The list lies in `tools/shade/first.json` under `behind`, so `tools/behind.json` and `tools/makeBehind.mjs` are gone.
- What puts a dot on the open door's picture, in the windows of three laptops, is still waited for. So is all shade that was drawn before, because it is drawn only once.
- `node tests/marquetry/shown.mjs` hides a ball behind a wall: its two programs are found, and no dot of the picture changes by the counting.
- How much it saves today only the Mac can say.
