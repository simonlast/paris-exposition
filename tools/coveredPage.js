// Opens the fair as for a visitor, stops before the first picture, and tells which of the full
// pictures that the door would wait for (and of `needed`, by name) hang only on what nobody sees from the entrance. All that
// surely lets no light through is drawn first. Then the card says for each mesh with such a
// picture whether a single dot of it still passes, from where one stands and from a step to each side.
// With `all` it asks for every mesh, and tells where those stand that neither show nor are near nor
// cast a shadow on anything that shows.
import * as T from 'three'
import { entrance } from '/src/app/flight.ts'
import { askedFirst, nameOf, originOf } from '/src/renderer/pictures.ts'
import { reads, slots } from '/src/renderer/reads.ts'
import { eyeLevel } from '/src/world/model.ts'
import { boxOf, wordsFor } from './meshBox.js'

// The widest window, as in src/renderer/keep.ts, and somewhat higher than any.
const wide = 2048,
  high = 1024,
  angle = 75
// Then all round from the middle, by so many degrees.
const sides = [
  [0, 0, 90],
  [0, 0, 180],
  [0, 0, 270],
]
const steps = [
  [0, 0],
  [1.5, 0],
  [-1.5, 0],
  [0, 1.5],
  [0, -1.5],
]
// Whoever turns or walks has what stands so close at once, and its shadow.
const close = 100
const none = () => {}
// The large picture that the sun sees, and how far its dots reach for a shadow at their edge.
const sunlit = 4096
const reach = 1.5

export async function handOver() {
  const scene = await fair()
  scene.updateMatrixWorld(true)
  const wanted = new Set([...askedFirst, ...window.needed])
  const all = []
  scene.traverseVisible((mesh) => {
    if (!mesh.isMesh || Array.isArray(mesh.material)) return
    const { material } = mesh,
      { moves, holes } = shapeOf(material)
    const names = namesOf(material).filter((name) => wanted.has(name))
    all.push({ mesh, material, names, moves, solid: !holes && full(material), box: boxOf(mesh) })
  })
  const near = new T.Vector3(entrance.x, eyeLevel(entrance), entrance.z)
  const shows = new Set(all.filter(({ box }) => !box || box.distanceToPoint(near) < close))
  // What a shader moves isn't where its shape says, so it counts as seen.
  const seen = new Set(all.filter(({ moves }) => moves).flatMap(({ names }) => names))
  const hung = new Set(all.flatMap(({ names }) => names))
  const waits = (one, all = window.all) =>
    (all && !shows.has(one)) || one.names.some((name) => !seen.has(name))
  const hiding = all.filter(({ solid }) => solid)
  console.info(
    `covered: ${all.length} meshes, ${hiding.length} hide others, ${all.filter((one) => waits(one)).length} to ask for`,
  )

  const canvas = document.createElement('canvas'),
    renderer = new T.WebGLRenderer({ canvas })
  renderer.setSize(wide, high, false)
  renderer.autoClear = false
  renderer.shadowMap.enabled = false
  const walls = [T.FrontSide, T.BackSide, T.DoubleSide].map((side) => new T.MeshBasicMaterial({ side }))
  const ghost = new T.MeshBasicMaterial({ side: T.DoubleSide, colorWrite: false, depthWrite: false })
  for (const { mesh } of all) mesh.onBeforeRender = mesh.onAfterRender = none
  const stage = new T.Scene()
  stage.matrixWorldAutoUpdate = false
  const camera = new T.PerspectiveCamera(angle, wide / high, 0.1, 5000)
  camera.rotation.set((entrance.pitch * Math.PI) / 180, (-entrance.yaw * Math.PI) / 180, 0, 'YXZ')
  const sun = window.all && fromTheSun(renderer, scene, all)
  // Every mesh from one place, all round, as whoever only turns has to have them too.
  for (const [x, z, turned = 0] of [...steps, ...(window.all ? sides : [])]) {
    camera.rotation.y = ((turned - entrance.yaw) * Math.PI) / 180
    camera.position.set(entrance.x + x, eyeLevel(entrance), entrance.z + z)
    camera.updateMatrixWorld(true)
    renderer.clear()
    // Only what this eye sees may hide. What serves mirrors or shadows is on other layers.
    camera.layers.set(0)
    for (const { mesh, material } of hiding)
      mesh.material = walls.find(({ side }) => side === material.side)
    stage.children = hiding.map(({ mesh }) => mesh)
    renderer.render(stage, camera)
    if (!x && !z) sun?.note(camera)
    camera.layers.enableAll()
    const left = all.filter((one) => waits(one, window.all && !x && !z))
    for (const one of await passing(renderer, left, ghost, camera)) {
      shows.add(one)
      if (!turned) for (const name of one.names) seen.add(name)
    }
    console.info(`covered: ${[...hung].filter((name) => !seen.has(name)).length} of ${hung.size}`)
  }
  // One that hangs nowhere yet can't be judged, and the door waits for it as before.
  const covered = [...hung].filter((name) => !seen.has(name)).sort()
  if (sun) {
    console.info(`covered: ${all.length - shows.size} meshes neither show nor stand near`)
    for (const one of await sun.casting(all.filter((one) => !shows.has(one)))) shows.add(one)
    console.info(`covered: ${all.length - shows.size} of them cast no shadow that shows either`)
  }
  // Two that stand in the same place are told apart by nobody.
  const there = new Set([...shows].flatMap(({ box }) => (box ? [wordsFor(box)] : [])))
  const hidden = new Set(all.filter((one) => !shows.has(one)).map(({ box }) => wordsFor(box)))
  return { covered, hidden: window.all ? [...hidden].filter((words) => !there.has(words)) : [] }
}

/** Those of which a single dot passes, each drawn with `material`. */
async function passing(renderer, some, material, camera) {
  const gl = renderer.getContext()
  const questions = []
  for (const one of some) {
    const { mesh } = one
    mesh.material = material
    mesh.onBeforeRender = () => {
      const question = gl.createQuery()
      gl.beginQuery(gl.ANY_SAMPLES_PASSED, question)
      questions.push([one, question])
    }
    mesh.onAfterRender = () => gl.endQuery(gl.ANY_SAMPLES_PASSED)
  }
  const stage = new T.Scene()
  stage.matrixWorldAutoUpdate = false
  stage.children = some.map(({ mesh }) => mesh)
  renderer.render(stage, camera)
  for (const { mesh } of some) mesh.onBeforeRender = mesh.onAfterRender = none
  gl.flush()
  const found = new Set()
  for (const [one, question] of questions) {
    while (!gl.getQueryParameter(question, gl.QUERY_RESULT_AVAILABLE))
      await new Promise((done) => setTimeout(done, 5))
    if (gl.getQueryParameter(question, gl.QUERY_RESULT)) found.add(one)
    gl.deleteQuery(question)
  }
  return found
}

/**
 * Whose shadow falls where someone looks: `note` keeps how far down the sun's rays the dots lie that a
 * camera sees, and `casting` finds the meshes that stand in one of these rays.
 */
function fromTheSun(renderer, scene, all) {
  let light
  scene.traverse((one) => {
    if (one.isDirectionalLight && !(light?.intensity >= one.intensity)) light = one
  })
  if (!light) throw Error('There is no sun')
  const from = light
    .getWorldPosition(new T.Vector3())
    .sub(light.target.getWorldPosition(new T.Vector3()))
  const whole = new T.Box3()
  for (const { box } of all) if (box && box.getSize(new T.Vector3()).length() < 6000) whole.union(box)
  const middle = whole.getCenter(new T.Vector3()),
    far = whole.getSize(new T.Vector3()).length() / 2
  console.info(`covered: the sun's picture is ${Math.round(2 * far)} m wide`)
  const eye = new T.OrthographicCamera(-far, far, far, -far, 0, 2 * far)
  eye.position.copy(middle).addScaledVector(from.normalize(), far)
  eye.lookAt(middle)
  eye.updateMatrixWorld(true)
  eye.layers.enableAll()
  const deepest = new Float32Array(sunlit * sunlit)
  const place = new T.ShaderMaterial({
    side: T.DoubleSide,
    vertexShader: `varying vec3 at;
      void main() {
        vec4 p = vec4(position, 1.);
        #ifdef USE_INSTANCING
          p = instanceMatrix * p;
        #endif
        p = modelMatrix * p;
        at = p.xyz;
        gl_Position = projectionMatrix * viewMatrix * p;
      }`,
    fragmentShader: `varying vec3 at;
      void main() { gl_FragColor = vec4(at, 1.); }`,
  })
  const target = new T.WebGLRenderTarget(wide, high, { type: T.FloatType, magFilter: T.NearestFilter })
  const dots = new Float32Array(4 * wide * high),
    at = new T.Vector3()
  const note = (camera) => {
    // With and without what lets light through, as a shadow shows on both.
    for (const some of [all, all.filter(({ solid }) => solid)]) {
      const kept = some.map(({ mesh }) => mesh.material)
      const stage = new T.Scene()
      stage.matrixWorldAutoUpdate = false
      for (const { mesh } of some) mesh.material = place
      stage.children = some.map(({ mesh }) => mesh)
      renderer.setRenderTarget(target)
      renderer.setClearColor(0, 0)
      renderer.clear()
      renderer.render(stage, camera)
      renderer.readRenderTargetPixels(target, 0, 0, wide, high, dots)
      renderer.setRenderTarget(null)
      some.forEach(({ mesh }, i) => (mesh.material = kept[i]))
      for (let i = 0; i < dots.length; i += 4) {
        if (!dots[i + 3]) continue
        at.fromArray(dots, i).project(eye)
        const x = Math.floor(((at.x + 1) / 2) * sunlit),
          y = Math.floor(((at.y + 1) / 2) * sunlit)
        if (x < 1 || y < 1 || x > sunlit - 2 || y > sunlit - 2) continue
        // One dot further to every side, so that nothing slips through between two.
        for (let b = -1; b < 2; b++)
          for (let a = -1; a < 2; a++) {
            const n = (y + b) * sunlit + x + a
            deepest[n] = Math.max(deepest[n], (at.z + 1) / 2)
          }
      }
    }
  }
  const casting = async (some) => {
    const map = new T.DataTexture(deepest, sunlit, sunlit, T.RedFormat, T.FloatType)
    map.needsUpdate = true
    const ray = place.clone()
    Object.assign(ray, { colorWrite: false, depthWrite: false, depthTest: false })
    ray.uniforms = { map: { value: map } }
    ray.fragmentShader = `uniform highp sampler2D map;
      void main() {
        float deep = texelFetch(map, ivec2(gl_FragCoord.xy), 0).r;
        if (deep <= gl_FragCoord.z + ${(reach / (2 * far)).toFixed(8)}) discard;
        gl_FragColor = vec4(1.);
      }`
    renderer.setSize(sunlit, sunlit, false)
    return passing(renderer, some, ray, eye)
  }
  return { note, casting }
}

/** The whole fair, as it stands before the first picture. */
async function fair() {
  const scenes = new Set(),
    { add } = T.Object3D.prototype
  T.Object3D.prototype.add = function (...some) {
    if (this.isScene) scenes.add(this)
    return add.apply(this, some)
  }
  await new Promise((done, failed) => {
    window.renderProbe = {
      begin(stage) {
        if (stage !== 'shader preparation') return
        done()
        throw Error('That is enough')
      },
      ...{ end: none, frame: none, present: none },
      // Every mesh keeps a shape of its own.
      ...{ unseen: true, apart: true },
    }
    import('/src/app/world.ts')
      .then(({ world }) => world(document.querySelector('#view'), undefined, undefined, entrance))
      .catch(failed)
  })
  T.Object3D.prototype.add = add
  const size = (scene) => {
    let n = 0
    scene.traverse(() => n++)
    return n
  }
  return [...scenes].sort((a, b) => size(b) - size(a))[0]
}

const namesOf = (material) =>
  [...reads(material).others.keys(), ...slots.map((slot) => material[slot])]
    .map((map) => map && originOf(map))
    .filter(Boolean)
    .map(({ url }) => nameOf(url))
const full = (material) =>
  !material.transparent &&
  !(material.alphaTest > 0) &&
  !material.alphaToCoverage &&
  !material.alphaHash &&
  material.depthWrite &&
  material.colorWrite

const shapes = new Map()
/** Whether a finish `moves` its shape or may leave `holes` in it. */
function shapeOf(material) {
  if (material.isShaderMaterial) return { moves: true, holes: true }
  if (!shapes.has(material)) {
    const { vertexShader, fragmentShader } = T.ShaderLib.standard
    const text = { vertexShader, fragmentShader, uniforms: {}, defines: {} }
    let moves = false
    try {
      material.onBeforeCompile(text, undefined)
    } catch {
      moves = true
    }
    moves ||=
      /\b(transformed|mvPosition|gl_Position)\b[\w.[\]]*\s*[-+*/]?=[^=]/.test(text.vertexShader) ||
      ['begin_vertex', 'project_vertex'].some(
        (part) => !text.vertexShader.includes(`#include <${part}>`),
      )
    shapes.set(material, { moves, holes: moves || /\bdiscard\b/.test(text.fragmentShader) })
  }
  return shapes.get(material)
}
