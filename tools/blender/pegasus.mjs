import * as T from 'three'
import { readFile } from 'node:fs/promises'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { decodeGilding } from '../../src/kit/gilding.ts'
import { pylon } from '../../src/places/bridge/pylon.ts'
import { lens } from '../lens.mjs'
const bytes = await readFile(new URL('../../src/kit/gilding.bin', import.meta.url))
const scene = new T.Scene()
pylon(
  scene,
  new T.MeshStandardMaterial(),
  decodeGilding(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.length)),
)
scene.updateMatrixWorld()
const lod = scene.getObjectByName('La Renommée de la Guerre')
const model = lod.matrixWorld.clone().scale(new T.Vector3(0.2, 0.2, 0.2)) // packed coordinates use 5 m units
const mat = lod.levels[0].object.material
const camera = lens('A73764X')
const source = new URL('../../research/bridge-survey/southwest/pegasus36000.glb', import.meta.url)
async function mesh(path) {
  const buf = await readFile(path)
  const gltf = await new GLTFLoader().parseAsync(
    buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.length),
    '',
  )
  const meshes = []
  gltf.scene.updateMatrixWorld()
  gltf.scene.traverse((obj) => {
    if (obj.isMesh) meshes.push(obj)
  })
  if (meshes.length !== 1) throw Error('Expected one casting')
  return meshes[0]
}
if (!process.argv[2]) {
  console.log(
    JSON.stringify({
      model: model.toArray(),
      color: mat.color.toArray(),
      roughness: mat.roughness,
      metalness: mat.metalness,
    }),
  )
} else {
  // Blender may split vertices on normal seams and remove duplicate faces.
  // Compare directed triangles by local position, independent of index order.
  const input = await mesh(source)
  const exported = await mesh(process.argv[2])
  function edges(obj, frame) {
    const {
      attributes: { position: p, normal: n },
      index,
    } = obj.geometry
    const points = [],
      pixels = [],
      normals = []
    for (let i = 0; i < p.count; i++) {
      const v = new T.Vector3().fromBufferAttribute(p, i)
      points.push(v.toArray().join(','))
      pixels.push(
        v
          .applyMatrix4(frame)
          .project(camera)
          .multiply(new T.Vector3(1280, 949.5, 0)),
      )
      normals.push(new T.Vector3().fromBufferAttribute(n, i).transformDirection(frame))
    }
    const faces = new Map()
    let zero = 0
    for (let i = 0; i < index.count; i += 3) {
      const r = [index.getX(i), index.getX(i + 1), index.getX(i + 2)]
      if (new Set(r.map((j) => points[j])).size < 3) {
        zero++
        continue
      }
      const min = r.map((j) => points[j]).sort()[0]
      while (points[r[0]] !== min) r.push(r.shift())
      faces.set(r.map((j) => points[j]).join('/'), r)
    }
    console.log({ vertices: p.count, triangles: index.count / 3, zero, unique: faces.size })
    return { faces, pixels, normals }
  }
  const a = edges(input, model),
    b = edges(exported, exported.matrixWorld)
  let pixel = 0,
    normal = 0,
    missing = 0,
    reversed = 0
  for (const [key, face] of a.faces) {
    const other = b.faces.get(key)
    if (!other) {
      const [i, j, k] = key.split('/')
      if (b.faces.has([i, k, j].join('/'))) reversed++
      else missing++
      continue
    }
    for (let i = 0; i < 3; i++) {
      pixel = Math.max(pixel, a.pixels[face[i]].distanceTo(b.pixels[other[i]]))
      normal = Math.max(normal, (a.normals[face[i]].angleTo(b.normals[other[i]]) * 180) / Math.PI)
    }
  }
  console.log({ pixel, normal, missing, reversed })
}
