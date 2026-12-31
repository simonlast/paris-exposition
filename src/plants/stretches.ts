import * as T from 'three'
import type { Species } from './bedding.ts'
import { windowScale } from './opening.ts'
import type { Packed } from './tufts.ts'

// A hedge that is planted alike in several places. From some steps away it is drawn as tufts
// (tufts.ts) and its plants go. A worker makes them once the scene stands. Each tuft shows only
// at distances that fit its size, so near and far ends of a hedge are drawn with other steps.

export type Stretch = {
  kind: Species
  /** For each plant its place in the hedge's own space, its form and its shade. */
  places: Float32Array
  which: Uint8Array
  dim: Float32Array
}
/** From here on it is tufts, in metres as the walk's lens has them on the Mac mini. */
export const tuftedFrom = 16
/** How many metres off a cell of a metre would look as wide as one should: 2.8 dots of .65 mm in a metre. */
const looks = 550
export const step = 2 ** (1 / 3)
/** The width of the cells of each step. */
export const cells = Array.from({ length: 8 }, (_, k) => (tuftedFrom / looks) * step ** k)
// Plants stay a little longer, as leaves reach that far from their root.
const beside = 0.4
const sweep = 9 // metres a second at which it takes over once it has come

/**
 * How wide the lots are in which its plants go, in metres. A lot is a mesh of its own that shows or
 * not. A list of plants that is filled again would leave the core's choice of pieces (joined.ts).
 */
export const apart = 1.6
/** The lots of plants, by their places, each a list of numbers. */
export function lots(places: ArrayLike<number>, back = new T.Matrix4()): number[][] {
  const found = new Map<string, number[]>(),
    p = new T.Vector3()
  for (let i = 0; i < places.length / 16; i++) {
    p.set(places[16 * i + 12], places[16 * i + 13], places[16 * i + 14]).applyMatrix4(back)
    const key = `${Math.floor(p.x / apart)} ${Math.floor(p.z / apart)}`
    const lot = found.get(key)
    if (lot) lot.push(i)
    else found.set(key, [i])
  }
  return [...found.values()]
}

/** A lot of plants, and the box round their roots. */
type Plants = { mesh: T.InstancedMesh; roots: T.Box3 }
type Site = { of: string; place: T.Matrix4; plants: Plants[]; meshes: T.Mesh[]; ball: T.Sphere }

export function stretches(scene: T.Scene, material: T.Material) {
  const found = new Map<string, Stretch>()
  const sites: Site[] = []
  const eye = { value: new T.Vector4(0, 0, 0, 1) },
    edgeOf = { value: tuftedFrom }
  const root = new T.Vector3()
  let begun = false,
    // It begins far off and comes nearer, so no hedge changes all at once.
    from = Infinity,
    last = 0
  const shown = new T.Vector3(Infinity, 0, 0)
  let shownAt = 0
  function take(name: string, steps: Packed[]) {
    for (const [k, t] of steps.entries()) {
      const g = new T.InstancedBufferGeometry()
      g.instanceCount = 1
      // Three.js wants lists of these two names, and hands on only the first three numbers of each.
      // Without a normal it lights every triangle as it lies, which is towards the eye.
      const lies = new T.BufferAttribute(t.place, 4)
      g.setAttribute('position', lies)
      g.setAttribute('lies', lies)
      const face = new T.BufferAttribute(t.face, 4, true)
      g.setAttribute('normal', face)
      g.setAttribute('face', face)
      g.setAttribute('tone', new T.BufferAttribute(t.tone, 4, true))
      const band = [
        k ? tuftedFrom * step ** k : 0,
        k + 1 < steps.length ? tuftedFrom * step ** (k + 1) : 1e9,
      ]
      g.setAttribute('band', new T.InstancedBufferAttribute(new Float32Array(band), 2))
      const finish = material.clone() as T.MeshStandardMaterial
      finish.defines = { ...material.defines, TUFTS: '' }
      finish.customProgramCacheKey = material.customProgramCacheKey
      const compile = material.onBeforeCompile
      const box = { value: new T.Vector4(...t.low, t.wide) },
        most = { value: new T.Vector2(...t.most) }
      finish.onBeforeCompile = (shader, renderer) => {
        compile.call(material, shader, renderer)
        Object.assign(shader.uniforms, { tuftBox: box, tuftMost: most, tuftEye: eye, tuftFrom: edgeOf })
      }
      for (const site of sites) {
        if (site.of !== name) continue
        const mesh = new T.Mesh(g, finish)
        mesh.name = 'Tufts · ' + name
        mesh.applyMatrix4(site.place)
        mesh.updateMatrixWorld(true)
        mesh.frustumCulled = false
        mesh.receiveShadow = true
        mesh.userData.customFinish = true
        mesh.layers.mask = site.plants[0].mesh.layers.mask
        mesh.visible = false
        site.meshes.push(mesh)
        scene.add(mesh)
      }
    }
  }
  function begin() {
    begun = true
    if (typeof Worker === 'undefined' || !found.size) return
    const worker = new Worker(new URL('./nearShapes.worker.ts', import.meta.url), { type: 'module' })
    let left = found.size
    worker.onmessage = ({ data }: MessageEvent<{ name: string; steps: Packed[] }>) => {
      take(data.name, data.steps)
      if (--left) return
      worker.terminate()
      last = performance.now()
      from = 60
      dispatchEvent(new Event('picture'))
    }
    // Without them the hedges keep their plants.
    worker.onerror = () => console.warn('The hedges keep all their leaves')
    for (const [name, stretch] of found) worker.postMessage({ name, stretch })
  }
  return {
    /** A hedge like others of its name: the meshes of its plants, one or more for each lot. */
    add(
      of: string,
      place: T.Matrix4,
      stretch: () => Stretch,
      meshes: T.InstancedMesh[],
      ball: T.Sphere,
    ) {
      if (!found.has(of)) found.set(of, stretch())
      const plants = meshes.map((mesh) => {
        const roots = new T.Box3(),
          { array } = mesh.instanceMatrix
        for (let i = 0; i < mesh.count; i++) roots.expandByPoint(root.fromArray(array, 16 * i + 12))
        return { mesh, roots }
      })
      sites.push({ of, place, plants, meshes: [], ball })
    },
    begin: () => void (begun || begin()),
    /** Which plants and which tufts show. `zoom` is below 1 for a long lens. */
    show(at: T.Vector3, zoom: number) {
      if (from === Infinity) return
      const scale = zoom * windowScale()
      if (from > tuftedFrom) {
        const now = performance.now()
        from = Math.max(tuftedFrom, from - (sweep * Math.min(100, now - last)) / 1000)
        last = now
        dispatchEvent(new Event('picture'))
      } else if (shown.distanceToSquared(at) < 1e-4 && scale === shownAt) return
      shown.copy(at)
      shownAt = scale
      edgeOf.value = from
      eye.value.set(at.x, at.y, at.z, scale)
      const edge = from / scale + beside
      for (const { plants, meshes, ball } of sites) {
        const away = at.distanceTo(ball.center)
        const [near, far] = [away - ball.radius, away + ball.radius].map((d) => d * scale)
        for (const [k, mesh] of meshes.entries()) {
          const begins = k ? tuftedFrom * step ** k : 0,
            ends = k + 1 < meshes.length ? tuftedFrom * step ** (k + 1) : Infinity
          mesh.visible = far >= Math.max(begins, from) && near < ends
        }
        for (const { mesh, roots } of plants) mesh.visible = roots.distanceToPoint(at) < edge
      }
    },
  }
}
