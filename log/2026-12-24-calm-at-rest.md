# Calm at rest

In Moser's garden the page sent 16 to 40 MB a second for almost a minute while nobody moved (Mac mini,
batch D), and the distance up to which shapes around the eye are kept (`wide`) swung between 3.4 and 7.6.

## Worked

- What is hidden is decided with the depth of the picture before, so a view at rest gives two answers in
  turns, for ever: in the small valley 9.5 and 10.8 MB. Each change set the store's tries for more room
  back to the start. `chooser.ts` now counts the last two answers of a view at rest together, so what it
  needs comes to rest too.
- `store.ts` remembers how much was needed when the room ran out. At the same place (within a metre) it
  tries for more only once a tenth less is needed. After a step it tries at once, as before.
- `store.test.mjs` has views that take turns in a store that is too small: walking, the store tries again
  and again (1.5 MB in 800 pictures, for a store of 1 MB); standing, it sends nothing.
- The hard case "too little memory" looks the same as before and sends 12 and 9 % less.

## Did not work

- Settling sooner after a refusal (3 pictures instead of 8): the view with too little room came to rest at
  twice the coarseness, 3.4 % of its dots wrong instead of 2.0.

## Open

- That this is all of the sending in Moser's garden is likely, not shown. The mini stands there a minute.
