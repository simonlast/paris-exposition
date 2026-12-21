// Camera census of visible shop faces, not an assignment of occupants.
// Axes are those of model.ts. Count the two faces of through galleries
// separately so a missing back window cannot pass on the front alone.
import { galleryAt, redfernSite, places, walkingEye, walkable } from '../src/model.ts'

export function shopViews() {
  const views = {}
  function add(name, x, z, yaw, pitch = 6) {
    z = +z.toFixed(4)
    if (views[name] || !walkable(x, z)) throw Error('Bad shop viewpoint ' + [name, x, z])
    views[name] = [1, x, z, walkingEye, yaw, pitch, 0, -1, 'explore'].join(',')
  }
  for (const p of places.filter((p) => p.kind === 'shops')) {
    const x = Math.sign(p.x),
      s = Math.sign(p.z)
    const id = (x < 0 ? 'W' : 'E') + (s < 0 ? 'N' : 'S')
    const { piers, edges } = galleryAt(p.z, p.x)
    const long = p.d > 20
    const start = long ? 0 : 2
    for (const side of [-1, 1]) {
      const i = start + (side === 1 ? 1 : 0)
      const z = s * edges[i],
        direction = s * side
      const distance = i === 1 || i === 2 ? Math.min(3.97, (edges[2] - edges[1]) * 0.65) : 3.97
      if (id === 'WS' && i === 3) {
        add('WSEnd4', redfernSite.x, z + 6.39, 0, 11)
      } else add(id + 'End' + (i + 1), p.x, z + direction * distance, direction === 1 ? 0 : 180)
    }
    for (const avenue of [true, false]) {
      const face = id + (avenue ? 'Street' : 'River'),
        eye = x * (avenue ? 4.52 : 17.38)
      const yaw = x * (avenue ? 90 : -90)
      if (long) {
        for (let i = 0; i < 6; i++) {
          const j = Math.floor(i / 2),
            t = i % 2 ? 0.75 : 0.25
          add(face + (i + 1), eye, s * (piers[j] * (1 - t) + piers[j + 1] * t), yaw)
        }
      } else if (id === 'WS') {
        add(face + '7', eye, (redfernSite.sideStart + redfernSite.sideEnd) / 2, yaw)
      } else {
        add(face + 7, eye, s < 0 ? p.z : (piers[4] + piers[5]) / 2, yaw)
      }
    }
  }
  return views
}
