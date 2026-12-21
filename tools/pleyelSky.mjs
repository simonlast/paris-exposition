import * as T from 'three'
import { pleyelFrame, stageChart, pleyelDisplay } from '../src/pleyelDisplay.ts'
import { floorSky } from './floorSky.mjs'

const room = new T.Group()
const { x, y, z, scale } = pleyelFrame
room.position.set(x, y, z)
room.rotation.y = Math.PI / 2
room.scale.x = scale
const stage = new T.MeshBasicMaterial()
const put = (g, m, tint, x, y, z, w, h, d, rx = 0, rz = 0, ry = 0) => {
  if (m === stage || h <= 0.002) return // Exclude the receiver and loose paper.
  const obj = new T.Mesh(g, stage)
  obj.position.set(x, y, z)
  obj.scale.set(w, h, d)
  obj.rotation.set(rx, ry, rz)
  room.add(obj)
}
pleyelDisplay(put, { stage }, new T.BoxGeometry())
floorSky(room, stageChart, 'src/pleyel-sky.png', 128)
