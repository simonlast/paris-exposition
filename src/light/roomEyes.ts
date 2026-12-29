import * as T from 'three'
import grid from '../baked/bounceGrid.json' with { type: 'json' }
import kept from '../baked/roomEyes.json' with { type: 'json' }

// How far the eye opens indoors. The place sets it and not what is in the frame, so that nothing gets brighter
// or darker while one looks around a room. Simon saw the walls of the stained glass hall flash between black and
// white on 27 December 2026: turned to a wall the eye opened fifty times as far as turned to a window.
// tools/light/roomEyes.py finds the places under a roof and measures a full turn in each (docs/light.md).

type Point = { x: number; y: number; z: number }

// The box of this room reaches over the covered walk behind it, on the side of the planted court. There one looks
// out, and the eye and the film of the dim hall left its paintings half as light as those of the walks beside it.
const lastPiers = { name: 'Vestibule of the Cour des Métiers', z: 530 }

/** The traced rooms around a point, and how far inside each it is, from 0 to 1. */
export function* roomsAround({ x, y, z }: Point) {
  for (const { name, at, turn, size } of grid.rooms) {
    const dx = x - at[0],
      dz = z - at[2]
    if (y < at[1] - 0.5 || y > at[1] + size[1]) continue
    const a = (turn * Math.PI) / 180
    const inset = Math.min(
      size[0] / 2 - Math.abs(Math.cos(a) * dx - Math.sin(a) * dz),
      size[2] / 2 - Math.abs(Math.sin(a) * dx + Math.cos(a) * dz),
    )
    const inside =
      name === lastPiers.name ? 1 - T.MathUtils.smoothstep(z, lastPiers.z - 2.1, lastPiers.z - 0.9) : 1
    if (inset > -0.5 && inside) yield { name, share: inside * T.MathUtils.smoothstep(inset, -0.5, 0.7) }
  }
}

// How much of a hall stands over a point, read between the metres of its plan.
function under({ x: x0, z: z0, floor, rows }: (typeof kept.halls)[number], { x, y, z }: Point) {
  const tall = 1 - T.MathUtils.smoothstep(y, floor + 2.8, floor + 3.4)
  if (!tall || y < floor - 0.5) return 0
  const i = Math.floor(x - x0),
    j = Math.floor(z - z0)
  const roof = (i: number, j: number) => +(rows[i]?.[j] === '#')
  const across = (i: number) => T.MathUtils.lerp(roof(i, j), roof(i, j + 1), z - z0 - j)
  return tall * T.MathUtils.lerp(across(i), across(i + 1), x - x0 - i)
}

/** How far the eye opens at a place indoors, and how much that counts there, from 0 out of doors to 1. */
export function roomEye(point: Point) {
  let most = 0,
    all = 0,
    sum = 0
  const add = (share: number, opened: number) => {
    most = Math.max(most, share)
    all += share
    sum += share * Math.log2(opened)
  }
  // Porches and covered walks have no number. One looks out from them, so the view sets the eye.
  const rooms: Record<string, number> = kept.rooms
  for (const { name, share } of roomsAround(point)) if (rooms[name]) add(share, rooms[name])
  for (const hall of kept.halls) add(under(hall, point), hall.opened)
  return { share: most, opened: all ? 2 ** (sum / all) : 1 }
}
