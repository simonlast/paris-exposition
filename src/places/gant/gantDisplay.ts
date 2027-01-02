import * as T from 'three'
import { both, reliefTemplate } from '../../kit/kit.ts'
import { places } from '../../world/model.ts'
import { painted } from '../../kit/southKit.ts'
import { arrive } from '../../loading/arrive.ts'
import { shapesOf } from '../../loading/workshop/arrivals.ts'

// What stands in the two shop windows of the Ganterie, and the animals carved
// above them, modelled and coloured from A47967S by tools/storefront/gant.mjs.
const sides = ['south', 'north', 'leap', 'ridge'] as const
export type Side = (typeof sides)[number]
export const displayKey = (side: Side) => 'gant-display-' + side

export function decodeDisplay(data: ArrayBuffer) {
  if (new Uint32Array(data, 0, 1)[0] !== 0x444e4147) throw Error('Unknown display pack')
  let at = 4
  return sides.map((side) => {
    const [n, count] = new Uint32Array(data, at, 2)
    at += 8
    const place = new Int16Array(data, at, n * 4),
      normal = new Int8Array(data, at + n * 8, n * 4),
      color = new Uint8Array(data, at + n * 12, n * 4)
    const index = new Uint32Array(data, at + n * 16, count)
    at += n * 16 + count * 4
    const g = new T.BufferGeometry()
    g.setAttribute(
      'position',
      new T.BufferAttribute(
        new Float32Array(n * 3).map((_, i) => place[((i / 3) | 0) * 4 + (i % 3)] / 8192),
        3,
      ),
    )
    g.setAttribute(
      'normal',
      new T.BufferAttribute(
        new Float32Array(n * 3).map((_, i) => normal[((i / 3) | 0) * 4 + (i % 3)] / 127),
        3,
      ),
    )
    // No alpha: nothing in the window weathers. See gantTile.ts. The carved
    // panels are part of the wall and do.
    if (side === 'leap' || side === 'ridge') for (let i = 3; i < color.length; i += 4) color[i] = 255
    g.setAttribute('color', new T.BufferAttribute(color, 4, true))
    g.setIndex(new T.BufferAttribute(index, 1))
    return [side, painted(g)] as const
  })
}

// The pack is loaded before the district is built. Without it, as in the unit
// tests, a window holds only its floor and the panel is plain.
export const bareDisplay = (side: Side) => {
  const g =
    side === 'leap' || side === 'ridge'
      ? new T.PlaneGeometry(4.065, 2.196).translate(0, 0.916, 0)
      : new T.PlaneGeometry(3, 0.6).rotateX(-Math.PI / 2).translate(0, 0.85, -0.3)
  g.deleteAttribute('uv')
  g.setAttribute('color', new T.BufferAttribute(new Uint8Array(16).fill(120), 4, true))
  return painted(g)
}

// The two windows on the garden side. No photograph shows them, so they hold
// nothing: the grey curtain that hangs at the back of the street windows is
// drawn across behind the glass. Hem and heading lie behind the frame.
export function drawnCurtain() {
  const across = 560,
    down = 14,
    wide = 3.9
  const at = (i: number, j: number) => {
    const x = (i / across - 0.5) * wide,
      v = j / down
    // Pleats gather at the top and open a little on the way down.
    const run = x + 0.012 * v * Math.sin(x * 5.3 + 0.8)
    const fold =
      Math.sin(run * 46 + 1.3 * Math.sin(run * 9)) +
      0.35 * Math.sin(run * 101 + 1.6 * v + Math.sin(run * 4))
    return [x, 1.96 - 1.11 * v, -0.075 + (0.017 + 0.007 * v) * fold, fold]
  }
  const place: number[] = [],
    color: number[] = [],
    index: number[] = []
  for (let j = 0; j <= down; j++)
    for (let i = 0; i <= across; i++) {
      const [x, y, z, fold] = at(i, j)
      place.push(x, y, z)
      // Little light reaches the bottom of a pleat.
      const deep = 13 + 5.5 * Math.min(1, Math.max(-1, fold))
      color.push(deep, deep * 0.98, deep * 1.1, 0)
      if (!i || !j) continue
      const b = j * (across + 1) + i,
        a = b - across - 1
      index.push(a - 1, b - 1, a, a, b - 1, b)
    }
  // The board of the window, from under the hem to the frame.
  const n = place.length / 3
  for (const [x, z] of [
    [-1.95, -0.14],
    [-1.95, 0.13],
    [1.95, -0.14],
    [1.95, 0.13],
  ]) {
    place.push(x, 0.851, z)
    color.push(82, 74, 64, 0)
  }
  index.push(n, n + 1, n + 2, n + 2, n + 1, n + 3)
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(place, 3))
  g.setAttribute('color', new T.BufferAttribute(Uint8Array.from(color, Math.round), 4, true))
  g.setIndex(index)
  return painted(g)
}

const readDisplay = async () => {
  const response = await arrive(new URL('./gantDisplay.bin', import.meta.url))
  if (!response.ok || !response.body) throw Error('Cannot load the Ganterie windows')
  const bytes = await new Response(
    response.body.pipeThrough(new DecompressionStream('gzip')),
  ).arrayBuffer()
  return { shapes: decodeDisplay(bytes).map(([, shape]) => shape) }
}
export async function loadDisplay() {
  const { shapes } = await shapesOf('windows of the Ganterie', readDisplay)
  sides.forEach((side, i) => reliefTemplate(displayKey(side), shapes[i]))
}

// One clear sheet to each window, facing the avenue or the garden.
export const pane = { width: 3, low: 0.85, high: 1.89, z: 0.117 }
export function gantPanes(scene: T.Scene) {
  const p = places.find((v) => v.ref === '46')!
  const panes = new T.InstancedMesh(new T.PlaneGeometry(), new T.MeshBasicMaterial(), 4)
  panes.name = 'Ganterie glass'
  panes.userData.shopGlass = true
  let i = 0
  for (const a of both)
    for (const b of both)
      panes.setMatrixAt(
        i++,
        new T.Matrix4()
          .makeRotationY((a * Math.PI) / 2)
          .scale(new T.Vector3(pane.width, pane.high - pane.low, 1))
          .setPosition(p.x + a * (p.w / 2 + pane.z), (pane.high + pane.low) / 2, p.z + b * 2.943),
      )
  scene.add(panes)
}
