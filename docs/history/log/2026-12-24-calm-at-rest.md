# Calm at rest

In Moser's garden the page sent 16 to 40 MB a second for almost a minute while nobody moved (Mac mini,
batch D), and the distance up to which shapes around the eye are kept (`wide`) swung between 3.4 and 7.6.

## Worked

- What is hidden is decided with the depth of the picture before, so a view at rest gives two answers in
  turns, for ever: in the small valley 9.5 and 10.8 MB. Each change set the store's tries for more room
  back to the start. `chooser.ts` now counts the last two answers of a view at rest together, so what it
  needs comes to rest too.

## Did not work

- A store that remembers how much was needed when the room ran out, and tries for more at the same place only
  once a tenth less is needed. It stops views that take turns from filling it in vain. But the room can also
  seem too small because things came in a bad order, and then nothing put it right: "too little memory, one
  way" ended at a coarseness of 4.18 instead of 1.95 on a Mac's card, and in one of about six runs in
  software, which I had taken for passed after one run. Trying twice more at rest was not enough when a bad
  order was forced (`settle` 1 instead of 8). Taken out again.
- Settling sooner after a refusal (3 pictures instead of 8): the view with too little room came to rest at
  twice the coarseness, 3.4 % of its dots wrong instead of 2.0.

## Open

- A rule against filling in vain that also gets out of a bad order. Try it with `settle` at 1, several runs.
- That this is all of the sending in Moser's garden is likely, not shown. The mini stands there a minute.
