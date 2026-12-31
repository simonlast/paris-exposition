import * as T from 'three'
import { projectPoint } from './camera.ts'
import { pose } from './metrics.ts'
import checks from '../../../research/measurements/checks.json' with { type: 'json' }
import { bridgeCandelabra, standard } from '../../places/bridge/bridgeCandelabrum.ts'
import { matches } from '../matches.ts'
import { reflectedCity } from '../../kit/kit.ts'
import { projectMesh } from './projection.ts'
export const plate = matches.find((m) => m.id === '751')!
export const crop = { width: 8470, height: 6167, x: 6710, y: 2010, w: 600, h: 590 }
export function casting() {
  const scene = new T.Scene()
  bridgeCandelabra(scene)
  const lamp = scene.children.find(
    (o) => !o.layers.isEnabled(reflectedCity) && o.position.x < 0 && o.position.z > 0,
  )!
  // The reviewers judged the middle casting, which is still made for the shadows of the smaller lamps.
  const judged = standard(true, 1, true)
  judged.applyMatrix4(lamp.matrix.compose(lamp.position, lamp.quaternion, lamp.scale))
  scene.add(judged)
  scene.updateMatrixWorld()
  const metal = judged.children[1] as T.Mesh
  const projection = projectMesh(metal, plate, crop)
  // Compare the same marked cross-sections in additional calibrated cameras.
  // The camera matrices already include the study-to-model height transform.
  const vertices = metal.geometry.getAttribute('position')
  const local = Object.fromEntries(
    Object.entries(metal.geometry.userData.marks as Record<string, [number, number]>).map(
      ([name, [start, count]]) => {
        const centre = new T.Vector3()
        const p = new T.Vector3()
        for (let i = start; i < start + count; i++) centre.add(p.fromBufferAttribute(vertices, i))
        return [name, centre.divideScalar(count).toArray()]
      },
    ),
  )
  const views = checks.map(({ id, source, url, role, matrix, marks }) => {
    const points = Object.entries(marks).map(([id, p]) => ({
      id,
      label: id,
      point: p as [number, number],
    }))
    const projected = Object.fromEntries(points.map(({ id }) => [id, projectPoint(matrix, local[id])]))
    return { id, source, url, role, fit: pose(points, projected, 12) }
  })
  return { ...projection, views }
}

// Annotations on the full Rol scan, relative to the rectangle above.
// The central post, figures and garland form one visible bronze mass.
// Stop just above the plinth. Exclude the hanging wire, backdrop and
// signboard. Occluded joints are deliberately not picked.
export const outline = `M289 0H372L370 32 391 49 404 72 393 112 362 142 403 138 433 129 455 122 450 92 461 65 483 52 514 57 541 87 535 124 505 152 486 166 475 195 540 199 561 222 559 253 543 271 569 307 536 365 508 389 496 426 521 414 551 427 565 481 587 502 584 528 110 528 136 505 170 488 132 455 124 433 148 388 154 348 127 321 123 272 142 246 94 234 93 209 122 206 143 183 171 177 144 155 122 116 118 94 151 72 181 72 212 87 210 121 188 159 217 154 241 125 273 151 293 149 293 71 260 66 265 39 286 38 Z
M471 241L511 244 545 233 541 250 513 270Z
M248 272L259 260 260 313 249 329 240 305Z
M187 405L200 377 203 410 198 419Z`
export const evidenceHeight = 528
export const landmarks = [
  ['2.head', 'Left head', 169, 116],
  ['3.head', 'Centre head', 351, 91],
  ['0.head', 'Right head', 495, 102],
  ['3.shoulder1', 'Centre left shoulder', 304, 177],
  ['3.shoulder-1', 'Centre right shoulder', 388, 167],
  ['3.hand1', 'Centre left hand', 224, 249],
  ['0.hand-1', 'Outer right hand', 546, 218],
  ['3.knee1', 'Centre left knee', 371, 379],
  ['3.knee-1', 'Centre right knee', 451, 378],
  ['3.ankle1', 'Centre left ankle', 372, 491],
  ['3.ankle-1', 'Centre right ankle', 463, 481],
].map(([id, label, x, y]) => ({
  id: String(id),
  label: String(label),
  point: [Number(x), Number(y)] as [number, number],
}))
