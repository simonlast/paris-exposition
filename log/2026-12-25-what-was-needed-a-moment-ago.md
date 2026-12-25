# What was needed a moment ago stays

The Mac mini counted 41.3 GB sent into a store of 1 GB on the last 1.8 km of the fast walk, only 1.7 of
them for the first time. Mirrors asked for 20.0 GB, `ahead` for 10.6, the eye for 5.7. There was
room for what was needed, but the store did not know what was: all shop windows share one camera,
each forgot what the one before had needed, and what came ahead counted for nothing.

A small walk past eight mirrors with one camera, in room for 17 MB where the view alone fills 15:

|                                          | Sent    | Of that twice | Too rough | Coarser by |
| ---------------------------------------- | ------- | ------------- | --------- | ---------- |
| Before                                   | 14.3 MB | 6.4           | 0.89 %    | 1.30       |
| Mirrors count like the eye               | 6.8     | 1.0           | 0.59 %    | 2.02       |
| What mirrors need stays if there is room | 12.2    | 5.6           | 1.10 %    | 1.21       |

With 20 MB nothing comes twice either way. The scene is too small to say more: its mirrors see all of
it. How much is saved with the size of the fair is not known before the Mac has walked.

## Worked

- The worker that counts needs also keeps the last answer in which each step was needed
  (`lately`). For 16 answers, about two seconds, it goes only after everything that nobody wanted.
  What has just come is treated the same, so what was fetched ahead is still there when one arrives.
- A camera that goes from window to window gathers what all of them need between two answers.
- `ahead` asks for what is missed most first, and for no more in those two seconds than fits beside
  what is needed.
- `store.bring(steps, true)` keeps steps until others are brought so, or `keepNone`: for the end of a
  flight.
- After a leap what a mirror lacks counts an eighth until the picture is there (`Look.weight`). On the leap
  to Moser's garden mirrors had asked for 1.03 of 1.60 GB, as early as the eye. Not timed yet.

## Did not work

- Counting what all mirrors need like what the eye needs: least is sent, but the picture itself got
  1.6 times coarser for their sake. `renderProbe.hardMirrors` still does it, for the Mac to try where
  there is room for both. `forgets` is the way before.
