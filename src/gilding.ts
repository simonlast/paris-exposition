import * as T from 'three'
import { closeCity, reflectedCity } from './kit.ts'
import { rad } from './model.ts'

// tools/gilding.mjs packs the exact southwest study and a reduced index list.
// Reuse the same attribute objects for both levels and the river reflection.
export function decodeGilding(data: ArrayBuffer) {
  const [magic, count, near, far] = new Uint32Array(data, 0, 4)
  if (
    magic !== 0x31475753 ||
    count !== 19212 ||
    near !== 108000 ||
    !far ||
    far % 3 ||
    data.byteLength !== 16 + 9 * count + 2 * (near + far)
  )
    throw Error('Invalid southwest gilded sculpture')
  const position = new T.BufferAttribute(new Int16Array(data, 16, 3 * count), 3, true)
  const normal = new T.BufferAttribute(new Int8Array(data, 16 + 6 * count, 3 * count), 3, true)
  let start = 16 + 9 * count
  return [near, far].map((length) => {
    const geometry = new T.BufferGeometry()
    geometry.setAttribute('position', position)
    geometry.setAttribute('normal', normal)
    geometry.setIndex(new T.BufferAttribute(new Uint16Array(data, start, length), 1))
    start += 2 * length
    return geometry
  })
}

let load: Promise<T.BufferGeometry[]> | undefined
export function loadGilding() {
  return (load ??= fetch(new URL('./gilding.bin', import.meta.url)).then(async (response) => {
    if (!response.ok) throw Error('Cannot load southwest gilded sculpture')
    return decodeGilding(await response.arrayBuffer())
  }))
}

// research/bridge-survey/southwest. The local fit begins 1 cm above the
// four-cap height datum. Yaw is in the common survey frame, not the pier's.
export function southwestGroup(
  scene: T.Scene,
  x: number,
  y: number,
  z: number,
  geometry: T.BufferGeometry[],
) {
  const material = new T.MeshStandardMaterial({ color: 0xe9af55, metalness: 0.89, roughness: 0.31 })
  const lod = new T.LOD()
  lod.name = 'La Renommée de la Guerre'
  lod.position.set(x - 0.076, y, z + 0.035)
  lod.rotation.y = 5.203 * rad
  lod.scale.setScalar(5 * 1.1012)
  lod.layers.set(closeCity)
  for (const [i, g] of geometry.entries()) {
    const mesh = new T.Mesh(g, material)
    mesh.castShadow = mesh.receiveShadow = true
    mesh.layers.set(closeCity)
    lod.addLevel(mesh, i === 0 ? 0 : 84, 0.08)
  }
  const mirror = new T.Mesh(geometry[1], material)
  mirror.receiveShadow = true
  mirror.position.copy(lod.position)
  mirror.rotation.copy(lod.rotation)
  mirror.scale.copy(lod.scale)
  mirror.layers.set(reflectedCity)
  scene.add(lod, mirror)
}
