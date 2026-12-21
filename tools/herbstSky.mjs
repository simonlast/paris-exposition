import * as T from 'three'
import { herbstFloor, herbstShell, herbstZ } from '../src/herbstShell.ts'
import { herbstDisplay } from '../src/herbstDisplay.ts'
import { floorSky } from './floorSky.mjs'

// Assemble the room and stock together. Exclude glass and the receiver.
// In particular, the two opaque curtains and jambs cast in this pass.
const room = new T.Group()
room.position.set(8.5, herbstFloor.y - 0.285, herbstZ)
room.rotation.y = -Math.PI / 2
const pane = new T.MeshBasicMaterial()
const materials = { herbstFloor: pane, secondaryGlass: pane, herbstVeil: pane }
const put = (g, mat, tint, x, y, z, w, h, d, rx = 0, rz = 0, ry = 0) => {
  if (mat === pane) return
  const o = new T.Mesh(g, pane)
  o.position.set(x, y, z)
  o.rotation.set(rx, ry, rz)
  o.scale.set(w, h, d)
  room.add(o)
}
const cube = new T.BoxGeometry()
herbstShell(put, materials, cube, new T.PlaneGeometry())
herbstDisplay(put, materials, cube)
floorSky(room, herbstFloor, 'src/herbst-sky.png', 96)
