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

/**
 * Round a basin with a pillar in it, like that in the garden court of the Cour des Métiers. Walks
 * by, walks up to it and looks aside, and tells for each picture how much of the water is wrong
 * and how much of what is wrong came with that very picture: a mirror that was swapped in view.
 */
export async function roundPool(gpu) {
  await import('/src/renderer/water.ts')
  const { addWater, aroundGLSL, aroundUniforms, poolPictures } = await import('/src/renderer/around.ts')
  const { renderer, read, canvas } = await easel(gpu)
  const scene = new T.Scene()
  const box = boxesIn(scene)
  const sky = new T.Mesh(
    new T.SphereGeometry(900, 32, 16),
    new T.MeshBasicMaterial({ color: new T.Color(0.35, 0.5, 0.75), side: T.BackSide }),
  )
  sky.renderOrder = -1
  scene.add(sky)
  box(0, -0.3, 0, 60, 0.1, 60, 0.45)
  // The pillar on its foot, urns at the rim, the colonnade round the court and what shines through it.
  box(0, 0.25, 0, 0.9, 0.5, 0.9, 0.6)
  box(0, 1.5, 0, 0.65, 2.2, 0.65, 0.7, 0.68, 0.6)
  for (const [x, z] of [
    [-2.6, -2.6],
    [2.6, -2.6],
    [2.6, 2.6],
    [-2.6, 2.6],
  ])
    box(x, 0.45, z, 0.35, 0.9, 0.35, 0.3, 0.22, 0.15)
  for (const [way, across] of [
    [0, 1],
    [1, 0],
  ])
    for (const side of [-1, 1]) {
      const put = (along, y, out, l, h, d, ...light) =>
        way ? box(side * out, y, along, d, h, l, ...light) : box(along, y, side * out, l, h, d, ...light)
      for (let i = -3; i <= 3; i++) put(5 * i, 2, 15, 0.8, 4, 0.8, 0.55)
      put(0, 4.8, 15.5, 34, 1.6, 2, 0.65)
      put(0, 2, 22, 40, 4, 0.5, 0.05 + 0.03 * across)
      for (let i = -4; i <= 4; i++) put(4.3 * i + 1, 2, 21.7, 1.6, 2.6, 0.1, 0.8)
    }
  const water = new T.CircleGeometry(2.9, 8).rotateX(-Math.PI / 2)
  addWater(water, new T.Matrix4(), true)
  const sheet = new T.Mesh(
    water,
    new T.ShaderMaterial({
      uniforms: aroundUniforms,
      vertexShader:
        'varying vec3 at;void main(){at=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(at,1.);}',
      fragmentShader: `varying vec3 at;${aroundGLSL}
        void main(){ vec3 l=normalize(at-cameraPosition),s; float k=poolMirror(at,vec3(l.x,-l.y,l.z),s);
          gl_FragColor=vec4(mix(vec3(.6,0.,.6),s,k),1.);
          #include <colorspace_fragment>
        }`,
    }),
  )
  sheet.layers.set(7)
  scene.add(sheet)
  // Which dots of the screen are water.
  const white = new T.MeshBasicMaterial()
  scene.updateMatrixWorld(true)
  const pools = poolPictures(scene)
  const eye = new T.PerspectiveCamera(55, wide / high, 0.1, 2000)
  eye.layers.enable(7)
  const stand = ([x, z, yaw, pitch]) => {
    eye.position.set(x, 1.62, z)
    eye.rotation.set(pitch, yaw, 0, 'YXZ')
    eye.updateMatrixWorld()
  }
  const draw = async (place, still = false) => {
    stand(place)
    const frustum = new T.Frustum().setFromProjectionMatrix(
      new T.Matrix4().multiplyMatrices(eye.projectionMatrix, eye.matrixWorldInverse),
    )
    pools.step({
      ...{ renderer, scene, eye, frustum, still },
      ...{ light: 'day', busy: false, full: true, hidden: () => false, plant() {} },
    })
    renderer.setRenderTarget(null)
    renderer.render(scene, eye)
    return read()
  }
  // Dots of the sheet that nothing hides.
  const wet = async (place) => {
    stand(place)
    const own = sheet.material
    sheet.material = white
    scene.overrideMaterial = null
    const was = await (renderer.render(scene, eye), read())
    white.color.set(0x000000)
    const now = await (renderer.render(scene, eye), read())
    white.color.set(0xffffff)
    sheet.material = own
    const dots = []
    for (let k = 0; k < was.length; k += 4) if (Math.abs(was[k] - now[k]) > 200) dots.push(k)
    return dots
  }
  const up = -0.28
  // Walking pace is 3 cm a picture.
  const ways = {
    'walking past': Array.from({ length: 72 }, (_, i) => [-1 + 0.03 * i, 7.5, 0, up]),
    'walking up to it': Array.from({ length: 72 }, (_, i) => [0.9, 7.6 - 0.03 * i, 0.1, up - 0.002 * i]),
    'walking round it': Array.from({ length: 72 }, (_, i) => {
      const a = 0.005 * i
      return [6.5 * Math.sin(a), 6.5 * Math.cos(a), a, up]
    }),
    'looking aside': Array.from({ length: 72 }, (_, i) => [
      0.6,
      7,
      0.5 * Math.sin((Math.PI * i) / 36),
      up,
    ]),
  }
  const pictures = {},
    told = []
  for (const [name, way] of Object.entries(ways)) {
    for (let i = 0; i < 60; i++) await draw(way[0])
    const walked = []
    for (const place of way) walked.push((await draw(place)).slice())
    let last
    const wrong = [],
      came = []
    for (const [n, place] of way.entries()) {
      const truth = (await draw(place, true)).slice(),
        dots = await wet(place)
      const off = new Map()
      let strays = 0,
        fresh = 0,
        both = 0
      for (const k of dots) {
        const by = [0, 1, 2].map((c) => (walked[n][k + c] - truth[k + c]) / 255)
        off.set(k, by[1])
        if (Math.max(...by.map(Math.abs)) > 0.08) strays++
        if (!last?.has(k)) continue
        both++
        if (Math.abs(by[1] - last.get(k)) > 0.08) fresh++
      }
      last = off
      wrong.push(strays / Math.max(1, dots.length))
      if (both) came.push(fresh / both)
      if (!gpu && n % 8 === 4) {
        pictures[`${name} ${n}`] = await jpegOf(walked[n])
        pictures[`${name} ${n} true`] = await jpegOf(truth)
      }
    }
    told.push({ name, wrong, came })
  }
  canvas.remove()
  return { ways: told, pictures }
}
async function jpegOf(rows) {
  const flat = new OffscreenCanvas(wide, high),
    paint = flat.getContext('2d'),
    dots = paint.createImageData(wide, high)
  for (let y = 0; y < high; y++)
    dots.data.set(rows.subarray(4 * wide * (high - 1 - y), 4 * wide * (high - y)), 4 * wide * y)
  for (let k = 3; k < dots.data.length; k += 4) dots.data[k] = 255
  paint.putImageData(dots, 0, 0)
  const bytes = new Uint8Array(await (await flat.convertToBlob({ type: 'image/jpeg' })).arrayBuffer())
  let text = ''
  for (const byte of bytes) text += String.fromCharCode(byte)
  return btoa(text)
}
