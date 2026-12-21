import * as T from 'three'
import { closeCity, reflectedCity } from './kit.ts'
import { rad } from './model.ts'

// The eye and river share each group's position and normal buffers.
// The offline packer puts both groups in one request.
export function decodeGilding(data: ArrayBuffer) {
  let offset = 0
  function decode(tag: number, label: string, vertices: number, faces: number) {
    if (offset + 16 > data.byteLength) throw Error('Invalid ' + label + ' gilded sculpture')
    const [magic, count, near, far] = new Uint32Array(data, offset, 4)
    const end = offset + 16 + 9 * count + 2 * (near + far)
    if (
      magic !== tag ||
      count !== vertices ||
      near !== 3 * faces ||
      !far ||
      far % 3 ||
      end > data.byteLength
    )
      throw Error('Invalid ' + label + ' gilded sculpture')
    offset += 16
    const position = new T.BufferAttribute(new Int16Array(data, offset, 3 * count), 3, true)
    const normal = new T.BufferAttribute(new Int8Array(data, offset + 6 * count, 3 * count), 3, true)
    offset += 9 * count
    function mesh(length: number) {
      const geometry = new T.BufferGeometry()
      geometry.setAttribute('position', position)
      geometry.setAttribute('normal', normal)
      geometry.setIndex(new T.BufferAttribute(new Uint16Array(data, offset, length), 1))
      offset += 2 * length
      return geometry
    }
    return { main: mesh(near), reduced: mesh(far) }
  }
  const southwest = decode(0x31475753, 'southwest', 19212, 36000)
  const northwest = decode(0x3147574e, 'northwest', 26596, 47924)
  if (offset !== data.byteLength) throw Error('Trailing bytes in gilded sculpture')
  return { southwest, northwest }
}

export type Gilding = ReturnType<typeof decodeGilding>

let load: Promise<Gilding> | undefined
export function loadGilding() {
  return (load ??= fetch(new URL('./gilding.bin', import.meta.url)).then(async (response) => {
    if (!response.ok) throw Error('Cannot load gilded sculptures')
    return decodeGilding(await response.arrayBuffer())
  }))
}

// research/bridge-survey/{southwest,northwest}. Both fits use the common
// survey frame. NW is authored directly in bridge axes at the seat origin.
export function gildedGroup(scene: T.Scene, x: number, y: number, z: number, geometry: Gilding) {
  const material = new T.MeshStandardMaterial({ color: 0xe9af55, metalness: 0.89, roughness: 0.31 })
  function sculpture(g: T.BufferGeometry) {
    const mesh = new T.Mesh(g, material)
    mesh.castShadow = mesh.receiveShadow = true
    mesh.layers.set(closeCity)
    return mesh
  }
  const { main, reduced } = z < 0 ? geometry.northwest : geometry.southwest
  let figure: T.Object3D
  if (z < 0) {
    // The fine ribs flash across the whole wing at a distance switch.
    // Keep the full casting in the eye and reserve the small one for the river.
    figure = sculpture(main)
    figure.name = 'La Renommée des Sciences'
    figure.position.set(x, y, z)
    figure.scale.setScalar(5.25)
  } else {
    const lod = new T.LOD()
    lod.name = 'La Renommée de la Guerre'
    lod.position.set(x - 0.076, y, z + 0.035)
    lod.rotation.y = 5.203 * rad
    lod.scale.setScalar(5 * 1.1012)
    lod.layers.set(closeCity)
    lod.addLevel(sculpture(main), 0)
    lod.addLevel(sculpture(reduced), 84, 0.08)
    figure = lod
  }
  const mirror = new T.Mesh(reduced, material)
  mirror.receiveShadow = true
  mirror.position.copy(figure.position)
  mirror.rotation.copy(figure.rotation)
  mirror.scale.copy(figure.scale)
  mirror.layers.set(reflectedCity)
  scene.add(figure, mirror)
}
