// The page's side of tests/mirrors.mjs.
import * as T from 'three'
import { shopWindows, windowMirrors, silver } from '/src/renderer/glass.ts'

const wide = 720,
  high = 480

async function easel(gpu) {
  const canvas = Object.assign(document.createElement('canvas'), { width: wide, height: high })
  document.body.append(canvas)
  const over =
    gpu && (await (await import('/src/marquetry/webgpu.ts')).openWebGPU(canvas, { show: false }))
  const renderer = new T.WebGLRenderer({ canvas, context: over ? over.gl : canvas.getContext('webgl2') })
  renderer.setSize(wide, high, false)
  const read = async () => {
    if (over) return (await over.read()).rows
    const rows = new Uint8Array(4 * wide * high),
      gl = renderer.getContext()
    gl.readPixels(0, 0, wide, high, gl.RGBA, gl.UNSIGNED_BYTE, rows)
    return rows
  }
  return { renderer, read, canvas }
}
const boxesIn =
  (scene) =>
  (x, y, z, w, h, d, r, g = r, b = r) => {
    const mesh = new T.Mesh(
      new T.BoxGeometry(w, h, d),
      new T.MeshBasicMaterial({ color: new T.Color(r, g, b) }),
    )
    mesh.position.set(x, y, z)
    scene.add(mesh)
  }

/**
 * Walks sideways past panes: a large silvered one and a clear one near by, or, as `front`, the small
 * folded windows of a shop across the street, which share mirrors, or, as `folds`, L'Acropole from four
 * metres: two doors side by side, each between two narrow panes that stand aslant.
 */
export async function walkPast(gpu, kind = 'large') {
  const front = kind === 'front',
    folds = kind === 'folds'
  const { renderer, read, canvas } = await easel(gpu)
  const daylight = new T.Color(0.48, 0.5, 0.52)
  const scene = new T.Scene()
  scene.background = daylight.clone().multiplyScalar(1.6)
  const box = boxesIn(scene)
  // Dark houses 18 m off with a gap of sky, lit windows in them, a lamp post, a kiosk and leaves.
  box(-14, 5, -9, 4, 10, 12, 0.04)
  box(-14, 4, 12, 4, 8, 9, 0.35, 0.16, 0.1)
  box(-3, -0.05, 0, 40, 0.1, 60, 0.25)
  box(-4, 2.5, 2, 0.15, 5, 0.15, 0.03, 0.05, 0.03)
  box(-6, 1.2, -1, 0.8, 2.4, 0.8, 0.5, 0.4, 0.03)
  for (let i = 0; i < 9; i++)
    for (let j = 0; j < 5; j++)
      box(-11.95, 1.5 + 1.8 * j, -13.6 + 1.1 * i, 0.06, 1.1, 0.5, 0.2, 0.25, 0.3)
  const at = (i) => Math.abs(Math.sin(i * 127.1) * 43758.5) % 1
  for (let i = 0; i < 500; i++)
    box(-9 + 3 * at(i), 2 + 3.5 * at(i + 0.3), 5 + 4 * at(i + 0.6), 0.2, 0.12, 0.12, 0.03, 0.07, 0.02)
  // The wall that holds the panes is the frosted glass of the sign.
  const frosted = daylight.clone().multiplyScalar(0.7)
  box(6.1, 2, 0, 0.1, 6, 14, frosted.r, frosted.g, frosted.b)
  const glass = new T.MeshBasicMaterial()
  // The first bay is the neighbour's, out of view. Once all within twelve metres looked into one picture,
  // taken from there.
  const panes = folds
    ? [0, 1.76].flatMap((z) => [
        {
          name: 'a fold',
          turn: 0.65,
          wide: 0.56,
          high: 1.55,
          middle: new T.Vector3(5.8, 1.75, z - 1.54),
        },
        { name: 'a door', turn: 0, wide: 0.7, high: 1.96, middle: new T.Vector3(6, 1.75, z - 0.92) },
        {
          name: 'a fold',
          turn: -0.67,
          wide: 0.56,
          high: 1.55,
          middle: new T.Vector3(5.8, 1.75, z - 0.3),
        },
      ])
    : front
      ? [-9.4, -1.4, 0.6].flatMap((z, bay) =>
          [-0.6, 0, 0.6].map((turn, i) => ({
            ...{ name: bay ? 'a small front' : 'the neighbour', turn, wide: 0.45, high: 0.8 },
            middle: new T.Vector3(turn ? 5.75 : 5.6, 1.6, z + 0.42 * (i - 1)),
          })),
        )
      : ['silvered', 'clear'].map((name, i) => ({
          ...{ name, turn: 0, wide: 1.7, high: 1.5 },
          middle: new T.Vector3(6, 1.75, 1.9 * i - 0.95),
        }))
  for (const { name, turn, wide, high, middle } of panes) {
    const plane = new T.PlaneGeometry(wide, high)
    if (name === 'silvered') silver(plane, { middle: 0.65, grey: 0.75, gentle: 0.4, blur: 0.004 })
    const pane = new T.InstancedMesh(plane, glass, 1)
    pane.setMatrixAt(0, new T.Matrix4().makeRotationY(turn - Math.PI / 2).setPosition(middle))
    scene.add(pane)
  }
  scene.updateMatrixWorld(true)
  const clean = new T.DataTexture(new Uint8Array([8, 8, 8, 255]), 1, 1)
  clean.needsUpdate = true
  const mirrors = windowMirrors(scene, shopWindows(scene, glass, clean, daylight))
  const eye = new T.PerspectiveCamera(50, wide / high, 0.05, 3000)
  eye.layers.enableAll()
  const draw = (z, still) => {
    eye.position.set(front ? -3.5 : folds ? 1.5 : 1.8, 1.62, z)
    eye.rotation.set(0, -Math.PI / 2, 0, 'YXZ')
    eye.updateMatrixWorld()
    const frustum = new T.Frustum().setFromProjectionMatrix(
      new T.Matrix4().multiplyMatrices(eye.projectionMatrix, eye.matrixWorldInverse),
    )
    const update = { renderer, scene, eye, frustum, light: 'walk', still, plant() {} }
    mirrors.plan(update)
    mirrors(update)
    renderer.setRenderTarget(null)
    renderer.render(scene, eye)
  }
  // What lies within a pane on the screen, a little in from its rim.
  const within = ({ middle, turn, wide: across, high: up }, rows) => {
    const [a, b] = [-1, 1].map((k) =>
      new T.Vector3(
        0.46 * k * across * Math.sin(turn),
        0.45 * k * up,
        0.46 * k * across * Math.cos(turn),
      )
        .add(middle)
        .project(eye),
    )
    const [x0, x1, y0, y1] = [a.x, b.x, a.y, b.y].map((v, i) =>
      Math.round((v / 2 + 0.5) * (i < 2 ? wide : high)),
    )
    const dots = []
    for (let y = Math.max(0, y0); y < Math.min(high, y1); y++)
      for (let x = Math.max(0, x0); x < Math.min(wide, x1); x++) {
        const k = 4 * (y * wide + x)
        dots.push((0.21 * rows[k] + 0.72 * rows[k + 1] + 0.07 * rows[k + 2]) / 255)
      }
    return dots
  }
  const pictures = {}
  const keep = (name) => (pictures[name] = canvas.toDataURL('image/jpeg', 0.9).split(',')[1])
  const told = [...new Set(panes.map((p) => p.name))]
    .filter((name) => name !== 'the neighbour')
    .map((name) => ({
      ...{ name, strays: [], dark: 9, pale: 0 },
      own: panes.filter((p) => p.name === name),
    }))
  const ground = new T.Color().copy(frosted).convertLinearToSRGB().g
  for (let i = 0; i < 40; i++) draw(-0.6, false)
  // Steps of 5 cm, as at 3 m a second. The mirrors get no more time than while walking.
  const way = Array.from({ length: folds ? 40 : 25 }, (_, n) => -0.6 + 0.05 * n),
    walked = []
  for (const [n, z] of way.entries()) {
    draw(z, false)
    const rows = await read()
    if (!gpu && n % 6 === 0) keep(`${front ? 'front' : folds ? 'folds' : 'step'}-${n}`)
    walked.push(told.map(({ own }) => own.flatMap((p) => within(p, rows))))
  }
  // Only then the truth, as it draws every mirror anew, one for each pane. Clear glass sends back a sixteenth.
  for (const [n, z] of way.entries()) {
    draw(z, true)
    const rows = await read()
    if (!gpu && n % 6 === 0) keep(`${front ? 'front' : folds ? 'folds' : 'step'}-${n}-true`)
    told.forEach(({ own, name, strays }, i) => {
      const truth = own.flatMap((p) => within(p, rows))
      const much = name === 'silvered' ? 0.12 : folds ? 0.008 : 0.02
      const off = truth.filter((v, k) => Math.abs(v - walked[n][i][k]) > much)
      strays.push(off.length / truth.length)
    })
  }
  for (const seen of walked)
    seen.forEach((dots, i) => {
      const sorted = dots.toSorted((a, b) => a - b)
      told[i].dark = Math.min(told[i].dark, sorted[Math.floor(0.03 * sorted.length)] / ground)
      told[i].pale = Math.max(told[i].pale, sorted[Math.floor(0.97 * sorted.length)] / ground)
    })
  canvas.remove()
  return { panes: told.map(({ own, ...rest }) => rest), pictures }
}
