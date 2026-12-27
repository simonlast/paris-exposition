# One way of moving, and click to go anywhere

22 December 2026 · Interface

## Worked
- Walking and flying are no longer separate modes. The same keys work at every height, and speed grows evenly with it.
- Anything taller than the eye stops you, also from low in the air. You used to pass through buildings at 10 m.
- A click goes to that spot and keeps the heading. In front of a wall, a roof or the river it goes to the nearest open ground and turns to face it.
- Walking is a third faster.

## Did not work
- Landing at the period photographer's spot after a click on a building. It was often far from the click and turned the view.
- A 1.5 m search grid for the way around buildings. It could take a second in a container. A 2 m grid halves that.

## Open
- Far trips with no short way on foot rise over the roofs instead.
- `tests/motion.mjs` and the other timed walks were tuned to the old walking speed and have not been run.
