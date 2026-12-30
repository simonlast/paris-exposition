// Shop windows in a made-up street, for tests/marquetry/webgpu.mjs: a near one with a mirror of
// its own, and far ones that share pictures of the street, drawn there or from files. Silvered at
// first, so that all shows.
import * as T from 'three'
import { shopWindows, windowMirrors, silver } from '/src/renderer/glass.ts'
import * as street from '/src/renderer/opposite.ts'
import { renderStatic } from '/src/renderer/staticBatches.ts'

const wide = 320,
  high = 200

export async function drawWindows(canvas, context, read) {
  const renderer = new T.WebGLRenderer({ canvas, context })
  renderer.setSize(wide, high, false)
  const scene = new T.Scene()
  scene.background = new T.Color(0x88aacc)
  const box = (x, y, z, w, h, d, color) => {
    const mesh = new T.Mesh(new T.BoxGeometry(w, h, d), new T.MeshBasicMaterial({ color }))
    mesh.position.set(x, y, z)
    scene.add(mesh)
  }
  // The street, and across it fronts of many colours and heights.
  box(0, -0.05, 0, 200, 0.1, 60, 0x9a8f7a)
  for (let i = -8; i <= 8; i++)
    box(6 * i, 2 + (i & 3), 14, 5, 4 + 2 * (i & 3), 3, new T.Color().setHSL((i + 8) / 17, 0.8, 0.45))
  // Behind the glass it is dark.
  box(0, 2, -9, 120, 4, 1, 0x101418)
  const plane = new T.PlaneGeometry()
  silver(plane, { middle: 0.65, grey: 0.75, gentle: 0.4, blur: 0.004 })
  const glass = new T.MeshBasicMaterial()
  const row = new T.InstancedMesh(plane, glass, 16)
  for (let i = 0; i < 16; i++)
    row.setMatrixAt(
      i,
      new T.Matrix4().makeScale(3, 3, 1).setPosition(4 * i - 30, 2, -8 + 0.65 * (i & 1)),
    )
  scene.add(row)
  scene.updateMatrixWorld()
  const white = new T.DataTexture(new Uint8Array(4).fill(255), 1, 1)
  white.needsUpdate = true
  const daylight = new T.Color(0.4, 0.45, 0.5)
  const reflect = windowMirrors(scene, shopWindows(scene, glass, white, daylight))
  const eye = new T.PerspectiveCamera(55, wide / high, 0.1, 500)
  eye.layers.enable(3)
  const pictures = {}
  const look = async (name, from, at, still, mirrors = reflect) => {
    eye.position.set(...from)
    eye.lookAt(...at)
    eye.updateMatrixWorld()
    const frustum = new T.Frustum().setFromProjectionMatrix(
      new T.Matrix4().multiplyMatrices(eye.projectionMatrix, eye.matrixWorldInverse),
    )
    for (let i = 0, more = true; more; i++) {
      if (i > 600) throw Error('The windows never come to rest')
      const update = { renderer, scene, eye, frustum, light: 'walk', still, plant() {} }
      mirrors.plan(update)
      more = mirrors(update)
      // Files come from beside the page.
      if (i % 8 === 7) await new Promise((done) => setTimeout(done, 20))
    }
    renderStatic(renderer, scene, eye)
    pictures[name] = Array.from(await read(wide, high))
  }
  const along = [[-34, 1.7, -3], [0, 1.7, -8.5], false],
    across = [[4, 1.7, 9], [3, 1.7, -8], false]
  await look('windows along a street', ...along)
  await look('windows across a street', ...across)
  await look('windows with true mirrors', [4, 1.7, 9], [3, 1.7, -8], true)

  // The same row of clear glass, whose street comes from the files a build would have made.
  scene.remove(...scene.children.filter((o) => o.name === 'shop window'))
  const clear = new T.InstancedMesh(new T.PlaneGeometry(), glass, row.count)
  clear.instanceMatrix = row.instanceMatrix
  scene.add(clear)
  const seen = windowMirrors(scene, shopWindows(scene, glass, white, daylight))
  await look('clear windows, their street drawn', ...across, seen)
  const streets = []
  for (const [n, { at, normal }] of seen.spots.entries()) {
    const sides = []
    for (const k of [0, 1]) {
      const { atlas, x, y } = seen.take(renderer, () => {}, 2 * n + k)
      const dots = new Uint8Array(4 * street.wide * street.high)
      await renderer.readRenderTargetPixelsAsync(atlas, x, y, street.wide, street.high, dots)
      sides.push(URL.createObjectURL(await png(dots, street.wide, street.high)))
    }
    const angle = Math.atan2(normal.z, normal.x)
    streets.push({ seat: [at.x, at.y, at.z, angle], light: 'walk', sides })
  }
  scene.remove(...scene.children.filter((o) => o.name === 'shop window'))
  scene.add(clear)
  const sheets = shopWindows(scene, glass, white, daylight, streets)
  // A window close by draws its own mirror. Only drawings of the street count.
  const { draw } = sheets.street
  let drawn = 0
  sheets.street.draw = (...how) => (drawn++, draw(...how))
  await look('clear windows, their street from files', ...across, windowMirrors(scene, sheets))
  if (drawn) console.error(`The street was drawn ${drawn} times for windows that have their files`)
  const [a, b] = ['drawn', 'from files'].map((how) => pictures[`clear windows, their street ${how}`])
  const off = a.filter((v, i) => Math.abs(v - b[i]) > 2).length
  if (off) console.error(`${off} numbers differ between a street that is drawn and one from files`)
  return pictures
}

// A canvas would round numbers that share a dot with a low fourth one, so the file is written here.
async function png(dots, wide, high) {
  const rows = new Uint8Array((4 * wide + 1) * high)
  for (let y = 0; y < high; y++)
    rows.set(dots.subarray(4 * wide * y, 4 * wide * (y + 1)), (4 * wide + 1) * y + 1)
  const packed = new Response(new Blob([rows]).stream().pipeThrough(new CompressionStream('deflate')))
  const part = (name, bytes) => {
    const all = new Uint8Array(12 + bytes.length),
      view = new DataView(all.buffer)
    view.setUint32(0, bytes.length)
    all.set(new TextEncoder().encode(name), 4)
    all.set(bytes, 8)
    let sum = -1
    for (const byte of all.subarray(4, -4)) {
      sum ^= byte
      for (let k = 0; k < 8; k++) sum = sum & 1 ? (sum >>> 1) ^ 0xedb88320 : sum >>> 1
    }
    view.setUint32(all.length - 4, ~sum)
    return all
  }
  const head = new Uint8Array([0, 0, 0, 0, 0, 0, 0, 0, 8, 6, 0, 0, 0])
  new DataView(head.buffer).setUint32(0, wide)
  new DataView(head.buffer).setUint32(4, high)
  const data = new Uint8Array(await packed.arrayBuffer())
  const start = new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10])
  return new Blob([start, part('IHDR', head), part('IDAT', data), part('IEND', new Uint8Array())])
}
