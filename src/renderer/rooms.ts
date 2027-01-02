import * as T from 'three'

// A closed room that shows from outside only through its doors. What stands in it is left out of a
// picture when no straight line from the eye goes through an open door to it.

export type Door = {
  /** The corners of the opening, in order round it. */
  corners: T.Vector3[]
  /** Out of the room. */
  out: T.Vector3
}
export type Room = { box: T.Box3; doors: Door[] }

const rooms = new WeakMap<T.Object3D, Room>()
/** Say of a mesh that it stands in a room, all of it and at all times. */
export const standsIn = (mesh: T.Object3D, room: Room) => void rooms.set(mesh, room)

const side = new T.Plane(),
  middle = new T.Vector3()
/** Whether a line from the eye through the door may meet a box. */
function through({ corners, out }: Door, eye: T.Vector3, { min, max }: T.Box3) {
  if (out.dot(eye) <= out.dot(corners[0])) return false
  middle.set(0, 0, 0)
  for (const c of corners) middle.addScaledVector(c, 1 / corners.length)
  return corners.every((c, i) => {
    side.setFromCoplanarPoints(eye, c, corners[(i + 1) % corners.length])
    const { normal: n, constant } = side
    const turn = side.distanceToPoint(middle) < 0 ? -1 : 1
    // The corner of the box that lies farthest to the inner side.
    const far =
      n.x * (n.x * turn > 0 ? max.x : min.x) +
      n.y * (n.y * turn > 0 ? max.y : min.y) +
      n.z * (n.z * turn > 0 ? max.z : min.z)
    return (far + constant) * turn >= 0
  })
}

/** Whether a mesh stands in a room into which this eye doesn't see as far as `bounds`. */
export function shutAway(mesh: T.Object3D, eye: T.Vector3, bounds: T.Box3) {
  const room = rooms.get(mesh)
  return !!room && !room.box.containsPoint(eye) && !room.doors.some((door) => through(door, eye, bounds))
}
