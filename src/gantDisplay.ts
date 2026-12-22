import * as T from 'three'
import { both, reliefTemplate } from './kit.ts'
import { places } from './model.ts'
import { painted } from './southKit.ts'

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

export async function loadDisplay() {
  const response = await fetch(new URL('./gantDisplay.bin', import.meta.url))
  if (!response.ok || !response.body) throw Error('Cannot load the Ganterie windows')
  const bytes = await new Response(
    response.body.pipeThrough(new DecompressionStream('gzip')),
  ).arrayBuffer()
  for (const [side, shape] of decodeDisplay(bytes)) reliefTemplate(displayKey(side), shape)
}

// One clear sheet to each window, thin enough to leave the display readable.
// The same surface as the panes of the quay hall, so it costs no new program.
export const pane = { width: 3, low: 0.85, high: 1.89, z: 0.117 }
export function gantPanes(scene: T.Scene) {
  const p = places.find((v) => v.ref === '46')!
  const panes = new T.InstancedMesh(
    new T.BoxGeometry(),
    new T.MeshStandardMaterial({
      // Pale, because it also mirrors the bright avenue.
      color: 0x8d979c,
      roughness: 0.08,
      metalness: 0.025,
      transparent: true,
      opacity: 0.15,
      depthWrite: false,
    }),
    4,
  )
  panes.name = 'Ganterie glass'
  panes.userData.customFinish = true
  panes.receiveShadow = true
  let i = 0
  for (const a of both)
    for (const b of both)
      panes.setMatrixAt(
        i++,
        new T.Matrix4()
          .makeScale(0.008, pane.high - pane.low, pane.width)
          .setPosition(p.x + a * (p.w / 2 + pane.z), (pane.high + pane.low) / 2, p.z + b * 2.943),
      )
  scene.add(panes)
}
