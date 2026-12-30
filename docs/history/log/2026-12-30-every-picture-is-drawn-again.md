# Every picture is drawn again, 30 December 2026

Simon, on the live version of the afternoon: looking around is really jittery, so is going up and down, and reflections in water look blurry in motion.

Since the morning about every second picture was the last one moved along with the eye (`a-picture-for-every-turn.md`). It was tested with an even hand only. Replayed with an uneven one, the shown view falls behind the hand, stands still and jumps on: it may go at most 1.15 degrees beyond the last drawn pictures, and it is foreseen from the last two turns alone. A moved picture also carries what water mirrors along with the water's surface, though that lies far behind it.

So the page draws every picture again (`paceOf` in `src/app/world.ts` is told that none can be moved). Fewer pictures come where the card is slow. The code stays, and a trial can still ask for it with `renderProbe.every`. Before it comes back it has to follow an uneven hand as evenly as the hand itself goes, and to leave water alone or move it rightly.
