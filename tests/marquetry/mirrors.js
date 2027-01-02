// What is flat and shiny, held against the truth: a made-up street drawn once more on the far side of each plane,
// seen through it as through a hole. For tests/mirrors.mjs and tests/marquetry/webgpu.mjs.
import * as T from 'three'
import { shopGlass, shopWindows, silver } from '/src/renderer/glass.ts'
import { mirrors, mirrorUniforms, reflections } from '/src/renderer/reflections.ts'
import { renderStatic } from '/src/renderer/staticBatches.ts'

const wide = 320,
  high = 200
// A pool, a window and one that stands across.
const planes = [
  { name: 'pool', size: [7, 9], at: [0, 0.2, -1], turn: [-Math.PI / 2, 0] },
  { name: 'window', size: [4, 2.6], at: [-5, 1.9, -3], turn: [0, Math.PI / 2] },
  { name: 'door', size: [5, 2.6], at: [0, 1.9, -6], turn: [0, 0] },
]
const looks = {
  'from the middle': [
    [2, 1.7, 5],
    [-1.5, 1, -4],
  ],
  'from close by': [
    [-3.4, 1.6, -1],
    [-5, 1.8, -3.6],
  ],
  'from above': [
    [1, 7, 7],
    [-0.5, 0, -2],
  ],
}

export async function drawMirrors(canvas, context, read) {
  const renderer = new T.WebGLRenderer({ canvas, context })
  renderer.setSize(wide, high, false)
  const sky = new T.Color(0x88aacc)
  const boxes = []
  const box = (x, y, z, w, h, d, color) =>
    boxes.push({ place: new T.Matrix4().makeTranslation(x, y, z), size: [w, h, d], color })
  // Houses on all sides, and posts.
  const hue = (i, k) => new T.Color().setHSL((i * 0.37 + k) % 1, 0.8, 0.45)
  for (let i = 0; i < 12; i++) {
    const along = 4 * i - 22,
      tall = 4 + 3 * (i % 4)
    box(14, tall / 2, along, 3, tall, 2.6, hue(i, 0))
    box(along, tall / 2, 17, 2.5, tall, 2, hue(i, 0.5))
    box(-14, tall, along, 3, 2 * tall, 3, hue(i, 0.2))
    box(along, tall, -18, 3, 2 * tall, 2, hue(i, 0.7))
  }
  box(-3.9, 1.5, 2.5, 0.12, 2.6, 0.12, new T.Color(0x181818))
  box(3.9, 1.5, 2.5, 0.12, 2.6, 0.12, new T.Color(0x181818))
  const world = (into, turned = new T.Matrix4()) => {
    for (const { place, size, color } of boxes) {
      const mesh = new T.Mesh(new T.BoxGeometry(...size), new T.MeshBasicMaterial({ color }))
      mesh.applyMatrix4(new T.Matrix4().multiplyMatrices(turned, place))
      into.add(mesh)
    }
  }
  const sheet = ({ size, at, turn: [x, y] }, material) => {
    const mesh = new T.Mesh(new T.PlaneGeometry(...size), material)
    mesh.position.set(...at)
    mesh.rotation.set(x, y, 0)
    mesh.updateMatrixWorld()
    return mesh
  }
  const scene = new T.Scene()
  scene.background = sky
  world(scene)
  // Sends everything back, so that all of a mirror shows.
  const perfect = mirrors(
    new T.ShaderMaterial({
      vertexShader: `varying vec3 at,face;void main(){
        vec4 p=modelMatrix*vec4(position,1.);at=p.xyz;face=mat3(modelMatrix)*normal;gl_Position=projectionMatrix*viewMatrix*p;}`,
      fragmentShader: `varying vec3 at,face;void main(){
        vec3 n=normalize(face);gl_FragColor=vec4(mirrorOn(at,n,reflect(normalize(at-cameraPosition),n),0.),1.);
        #include <colorspace_fragment>
      }`,
    }),
  )
  const shiny = planes.map((one) => {
    const mesh = sheet(one, perfect)
    mesh.layers.set(3)
    scene.add(mesh)
    const normal = new T.Vector3(0, 0, 1).transformDirection(mesh.matrixWorld)
    const { position } = mesh.geometry.attributes
    const pieces = [
      [0, 1, 3, 2].map((i) =>
        new T.Vector3().fromBufferAttribute(position, i).applyMatrix4(mesh.matrixWorld),
      ),
    ]
    return { normal, offset: pieces[0][0].dot(normal), pieces, stepped: 0.05, sends: 1, astray: 0 }
  })
  scene.updateMatrixWorld()
  const eye = new T.PerspectiveCamera(60, wide / high, 0.1, 500)
  eye.layers.enable(3)
  const pictures = {}
  const look = async (name, [from, at], mirrored) => {
    eye.position.set(...from)
    eye.lookAt(...at)
    eye.updateMatrixWorld()
    const view = new T.Frustum().setFromProjectionMatrix(
      new T.Matrix4().multiplyMatrices(eye.projectionMatrix, eye.matrixWorldInverse),
    )
    mirrored.draw({ renderer, scene, eye, view })
    renderStatic(renderer, scene, eye)
    return (pictures[name] = Array.from(await read(wide, high)))
  }
  // The world behind each plane, and where the plane is the one that the eye sees.
  const truth = async (one, { normal, offset }) => {
    const { x, y, z } = normal
    const turned = new T.Matrix4()
      .makeScale(1 - 2 * x * x, 1 - 2 * y * y, 1 - 2 * z * z)
      .setPosition(2 * offset * x, 2 * offset * y, 2 * offset * z)
    const beyond = new T.Scene(),
      holes = new T.Scene()
    beyond.background = sky
    world(beyond, turned)
    for (const other of planes)
      holes.add(sheet(other, new T.MeshBasicMaterial({ color: other === one ? 0xffffff : 0 })))
    world(holes)
    for (const o of holes.children.slice(planes.length))
      o.material = new T.MeshBasicMaterial({ color: 0 })
    // What stands behind the plane is none of the mirror's.
    const seen = []
    for (const own of [beyond, holes]) {
      renderer.clippingPlanes = own === beyond ? [new T.Plane(normal.clone().negate(), offset)] : []
      renderer.render(own, eye)
      seen.push(Array.from(await read(wide, high)))
    }
    renderer.clippingPlanes = []
    return seen
  }
  const told = []
  const mirrored = reflections(shiny, [])
  for (const [how, where] of Object.entries(looks)) {
    const got = await look(`mirrors ${how}`, where, mirrored)
    for (const [i, one] of planes.entries()) {
      // The others show the soft light of the place, in whole or in part.
      const { mirrorPlane, mirrorHas } = mirrorUniforms
      const own = mirrorPlane.value.findIndex(
        ({ x, y, z }, k) => mirrorHas.value[k].x === 1 && shiny[i].normal.distanceTo({ x, y, z }) < 1e-6,
      )
      if (own < 0) continue
      const [right, hole] = await truth(one, shiny[i])
      let all = 0,
        wrong = 0
      for (let y = 1; y < high - 1; y++)
        for (let x = 1; x < wide - 1; x++) {
          const at = (dx, dy) => 4 * ((y + dy) * wide + x + dx)
          const around = [-1, 0, 1].flatMap((dy) => [-1, 0, 1].map((dx) => at(dx, dy)))
          if (around.some((k) => hole[k] < 250)) continue
          all++
          // An edge may fall a dot beside where it is, or between two dots.
          const same = [0, 1, 2].every((c) => {
            const near = around.map((k) => right[k + c]),
              own = got[at(0, 0) + c]
            return own > Math.min(...near) - 8 && own < Math.max(...near) + 8
          })
          if (!same) wrong++
        }
      if (all > 200) told.push({ name: `${one.name} ${how}`, share: wrong / all, all })
    }
  }

  // The same places as panes of real glass, clear and silvered, and bent.
  scene.remove(...scene.children.filter((o) => o.material === perfect))
  const glass = new T.MeshBasicMaterial()
  const coated = silver(new T.PlaneGeometry(), { middle: 0.65, grey: 0.75, gentle: 0.4, blur: 0.004 })
  for (const [i, { size, at, turn }] of planes.slice(1).entries()) {
    const row = new T.InstancedMesh(i ? coated : new T.PlaneGeometry(), glass, 1)
    row.setMatrixAt(
      0,
      new T.Matrix4()
        .makeRotationY(turn[1])
        .scale(new T.Vector3(...size, 1))
        .setPosition(...at),
    )
    scene.add(row)
  }
  scene.updateMatrixWorld()
  const white = new T.DataTexture(new Uint8Array(4).fill(255), 1, 1)
  white.needsUpdate = true
  const panes = shopWindows(scene, glass, shopGlass(white, new T.Color(0.4, 0.45, 0.5)))
  const glazed = reflections(panes, [])
  // A clear pane is as sharp as the street. Nothing stands behind it, so that only what it mirrors shows.
  for (const o of scene.children.slice())
    if (o.isMesh && !o.isInstancedMesh && o.position.x < -12) scene.remove(o)
  const clear = await look('windows', looks['from close by'], glazed)
  let steps = 0
  for (let k = 4; k < 4 * wide * high; k += 4) if (Math.abs(clear[k] - clear[k - 4]) > 3) steps++
  if (steps < 1300) console.error(`A clear pane mirrors no more than ${steps} edges`)
  console.info(`edges in a clear pane: ${steps}`)
  await look('two windows', looks['from the middle'], glazed)
  const shown = mirrorUniforms.mirrorHas.value.filter(({ x }) => x > 0).length
  if (shown !== 2) console.error(`${shown} of two panes have a mirror`)
  return { pictures, told }
}
