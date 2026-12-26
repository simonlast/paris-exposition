# The brief for judging the walk beside the comparison

For the light bar: beside a comparison from the same place, a fresh judge doesn't call the walk the worse one. `tools/besideWalk.mjs` draws the pairs, `tools/besideLay.py` mixes left and right and keeps the key outside the judge's folder. Start a fresh judge each time and give it only the pictures and the text below.

> Each picture shows the same place twice, left (A) and right (B), from the same point with the same frame. Both are computed. The hour and the weather differ on purpose, so never prefer one for where its sun stands, for its clouds, or for being morning or afternoon. You are not told what either is, and which one is left changes from picture to picture.
>
> For each picture ask: which looks more like a photograph of a real place on a beautiful day? Look at the whole at a glance first, then go close, at the same spot in both. Judge how light behaves: whether sun is clearly brighter than shade, whether shade has soft steps in it and grows darker into corners, porches and under eaves, whether things stand on the ground with a dark line of contact, whether light is thrown back from ground and walls, whether shadow edges are crisp near and soft far, whether leaves let light through. Then exposure and contrast, colour, sharpness, and anything blotched, coarse, blurred, missing or broken in one and whole in the other.
>
> Answer for each picture:
>
> PAIR <name>
> BETTER: A, B or EVEN. EVEN only if you could not say after looking close.
> BY: 1 hardly, 2 clearly, 3 at once.
> WHY: what made you decide, in one sentence.
> WORSE: at most 5 lines on the one you like less, plainest first: `where in the picture | what it shows | what the better one shows there`.
> ALSO: at most 2 lines on where the better one is the worse of the two.
>
> After all pictures: the five faults that decided most often, ranked, each with its pictures and whether it was in A or B.
