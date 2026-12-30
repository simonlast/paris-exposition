# An even beat, 30 December

With only drawn pictures again, the Mac mini still showed them in pairs, about 10 and then 40 ms apart, 46 to 52 a second. The page began the next picture as soon as the card had room, at no turn of the screen, and each was drawn for the moment it was begun and not for the turn that showed it. A hand that turns evenly was followed in uneven steps.

**Now** a picture is begun at a turn of the screen, stays a whole number of turns, and the next is laid onto the page on that beat, though the card may have been through with it earlier. The number follows from what the last pictures took. It rises when three of twelve came late, and falls only when nearly all of forty would have fitted into a turn less, each time more cautiously after a wrong try. Places where the card keeps up with the screen have no beat: there the page writes the next picture while the card draws, and a beat would halve the rate.

**What it costs.** Fewer pictures: 30 a second on a screen of 60 turns where the card needs 17 to 28 ms. On one of 120 turns the steps are finer, so 40 where it needs 19 ms. In a model with an even hand and a card of 19 ms the wrong part of each step falls from 3.6 ms to none, and the picture lags 58 ms behind the hand for 47.

**Tried in the same model and left out**

- Beginning only at turns, without waiting for a beat: 117 of 340 steps off by more than 8 ms, for 48.
- Aiming each picture at the turn that will show it, by how long the last ones took: no better than today as soon as the card's times vary by a tenth.

**Tests**: `tests/onTheBeat.test.mjs` walks an even hand over uneven cards and asks for equal steps. `node tests/marquetry/between.mjs laid` draws for real and compares what is laid down with what is shown at once: no dot differs, and none reaches the page before.
