// Opens the fair as for a visitor, stops before the first picture, and tells which of the full
// pictures that the door would wait for (and of `needed`, by name) hang only on what nobody sees from the entrance. All that
// surely lets no light through is drawn first. Then the card says for each mesh with such a
// picture whether a single dot of it still passes, from where one stands and from a step to each side.
import * as T from 'three'
import { entrance } from '/src/app/flight.ts'
import { askedFirst, nameOf, originOf } from '/src/renderer/pictures.ts'
import { reads, slots } from '/src/renderer/reads.ts'
import { eyeLevel } from '/src/world/model.ts'

// The widest window, as in src/renderer/keep.ts, and somewhat higher than any.
const wide = 2048,
  high = 1024,
  angle = 75
const steps = [
  [0, 0],
  [1.5, 0],
  [-1.5, 0],
  [0, 1.5],
  [0, -1.5],
]
const none = () => {}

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
    all.push({ mesh, material, names, moves, solid: !holes && full(material) })
  })
  // What a shader moves isn't where its shape says, so it counts as seen.
  const seen = new Set(all.filter(({ moves }) => moves).flatMap(({ names }) => names))
  const hung = new Set(all.flatMap(({ names }) => names))
  const asked = all.filter(({ names }) => names.some((name) => !seen.has(name)))
  const hiding = all.filter(({ solid }) => solid)
  console.info(`covered: ${all.length} meshes, ${hiding.length} hide others, ${asked.length} to ask for`)

  const canvas = document.createElement('canvas'),
    renderer = new T.WebGLRenderer({ canvas })
  const gl = renderer.getContext()
  renderer.setSize(wide, high, false)
  renderer.autoClear = false
  renderer.shadowMap.enabled = false
  const sides = [T.FrontSide, T.BackSide, T.DoubleSide].map((side) => new T.MeshBasicMaterial({ side }))
  const ghost = new T.MeshBasicMaterial({ side: T.DoubleSide, colorWrite: false, depthWrite: false })
  for (const { mesh } of all) mesh.onBeforeRender = mesh.onAfterRender = none
  const stage = new T.Scene()
  stage.matrixWorldAutoUpdate = false
  const camera = new T.PerspectiveCamera(angle, wide / high, 0.1, 5000)
  camera.rotation.set((entrance.pitch * Math.PI) / 180, (-entrance.yaw * Math.PI) / 180, 0, 'YXZ')
  for (const [x, z] of steps) {
    camera.position.set(entrance.x + x, eyeLevel(entrance), entrance.z + z)
    camera.updateMatrixWorld(true)
    renderer.clear()
    // Only what this eye sees may hide. What serves mirrors or shadows is on other layers.
    camera.layers.set(0)
    for (const { mesh, material } of hiding)
      mesh.material = sides.find(({ side }) => side === material.side)
    stage.children = hiding.map(({ mesh }) => mesh)
    renderer.render(stage, camera)
    camera.layers.enableAll()
    const left = asked.filter(({ names }) => names.some((name) => !seen.has(name)))
    const questions = []
    for (const { mesh, names } of left) {
      mesh.material = ghost
      mesh.onBeforeRender = () => {
        const question = gl.createQuery()
        gl.beginQuery(gl.ANY_SAMPLES_PASSED, question)
        questions.push([names, question])
      }
      mesh.onAfterRender = () => gl.endQuery(gl.ANY_SAMPLES_PASSED)
    }
    stage.children = left.map(({ mesh }) => mesh)
    renderer.render(stage, camera)
    for (const { mesh } of left) mesh.onBeforeRender = mesh.onAfterRender = none
    gl.flush()
    for (const [names, question] of questions) {
      while (!gl.getQueryParameter(question, gl.QUERY_RESULT_AVAILABLE))
        await new Promise((done) => setTimeout(done, 5))
      if (gl.getQueryParameter(question, gl.QUERY_RESULT)) for (const name of names) seen.add(name)
      gl.deleteQuery(question)
    }
    console.info(`covered: ${[...hung].filter((name) => !seen.has(name)).length} of ${hung.size}`)
  }
  // One that hangs nowhere yet can't be judged, and the door waits for it as before.
  return [...hung].filter((name) => !seen.has(name)).sort()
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
