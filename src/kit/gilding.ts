import * as T from 'three'
import { closeCity, inMirrors } from './kit.ts'
import { rad } from '../world/model.ts'
import { agedMetal, agedSlope } from '../renderer/agedMetal.ts'
import { siteOf } from '../renderer/site.ts'
import { arrive } from '../loading/arrive.ts'
import { shapesOf } from '../loading/workshop/arrivals.ts'

// The offline packer puts the bridge groups in one request.
export function decodeGilding(data: ArrayBuffer) {
  let offset = 0
  function decode(tag: number, label: string, vertices: number, faces: number) {
    if (offset + 16 > data.byteLength) throw Error('Invalid ' + label + ' gilded sculpture')
    const [magic, count, near, far] = new Uint32Array(data, offset, 4)
    const end = offset + 16 + 10 * count + 2 * (near + far)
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
    const exposure = new T.BufferAttribute(new Uint8Array(data, end - count, count), 1, true)
    const geometry = new T.BufferGeometry()
    geometry.setAttribute('position', position)
    geometry.setAttribute('normal', normal)
    geometry.setAttribute('exposure', exposure)
    // The file also holds a lighter list of triangles, which nothing draws any more.
    geometry.setIndex(new T.BufferAttribute(new Uint16Array(data, offset, near), 1))
    offset = end
    return geometry
  }
  const southwest = decode(0x31475753, 'southwest', 19212, 36000)
  const northwest = decode(0x3147574e, 'northwest', 26596, 47924)
  const northeast = decode(0x3147454e, 'northeast', 21116, 40696)
  const southeast = decode(0x31474553, 'southeast', 20752, 39998)
  const nymphs = decode(0x314d594e, 'nymphs', 18508, 36000)
  if (offset !== data.byteLength) throw Error('Trailing bytes in gilded sculpture')
  return { southwest, northwest, northeast, southeast, nymphs }
}

export type Gilding = ReturnType<typeof decodeGilding>

let load: Promise<Gilding> | undefined
export function loadGilding() {
  return (load ??= shapesOf('gilded groups', async () => {
    const response = await arrive(new URL('./gilding.bin', import.meta.url))
    if (!response.ok) throw Error('Cannot load gilded sculptures')
    const groups = Object.entries(decodeGilding(await response.arrayBuffer()))
    return {
      shapes: groups.map(([, shape]) => shape),
      rest: groups.map(([name]) => name),
    }
  }).then(
    ({ shapes, rest }) => Object.fromEntries(rest!.map((name, i) => [name, shapes[i]])) as Gilding,
  ))
}

// All but the southwest casting are in bridge axes at the seat origin.
// The unit below is the range of the signed positions in each packed mesh.
export function gildedGroup(scene: T.Scene, x: number, y: number, z: number, geometry: Gilding) {
  // The leaf of 1900 was dull in 1925. The bright gold of today is a later gilding.
  const material = new T.MeshStandardMaterial({ color: 0xffffff, envMapIntensity: 2.4 })
  material.name = 'old gilding'
  material.userData.albedo = [0.5, 0.42, 0.29]
  // The survey volume cannot resolve the gaps between feathers. Local
  // visibility attenuates the environment, leaving direct sunlight live.
  material.onBeforeCompile = (shader) => {
    const common = 'centroid varying float giltAccess; varying vec3 giltSite;\n'
    shader.vertexShader =
      common +
      'attribute float exposure;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>${siteOf('giltSite')}giltAccess=exposure;`,
      )
    shader.fragmentShader =
      common +
      agedMetal +
      shader.fragmentShader
        .replace(
          '#include <color_fragment>',
          `#include <color_fragment>
          AgedMetal aged=agedGilt(giltSite,giltAccess,(normalize(vNormal)*mat3(viewMatrix)).y,length(fwidth(giltSite)));
          diffuseColor.rgb=aged.colour;`,
        )
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=aged.rough;')
        .replace('#include <metalnessmap_fragment>', 'float metalnessFactor=aged.metal;')
        .replace(
          '#include <normal_fragment_maps>',
          '#include <normal_fragment_maps>\n' + agedSlope('aged.relief'),
        )
        .replace(
          '#include <aomap_fragment>',
          `
        #include <aomap_fragment>
        reflectedLight.indirectDiffuse*=giltAccess;
        reflectedLight.indirectSpecular*=computeSpecularOcclusion(
          saturate(dot(geometryNormal,geometryViewDir)),giltAccess,material.roughness);
      `,
        )
  }
  function sculpture(g: T.BufferGeometry) {
    const mesh = new T.Mesh(g, material)
    mesh.castShadow = mesh.receiveShadow = true
    mesh.layers.set(closeCity)
    inMirrors(mesh)
    return mesh
  }
  const north = z < 0
  const east = x > 0
  const shape = east
    ? north
      ? geometry.northeast
      : geometry.southeast
    : north
      ? geometry.northwest
      : geometry.southwest
  const figure = sculpture(shape)
  if (north || east) {
    figure.name = north
      ? east
        ? 'La Renommée des Arts'
        : 'La Renommée des Sciences'
      : 'La Renommée au Combat'
    figure.position.set(x, y, z)
    figure.scale.setScalar(north ? 5.25 : 5.5)
  } else {
    figure.name = 'La Renommée de la Guerre'
    figure.position.set(x - 0.076, y, z + 0.035)
    figure.rotation.y = 5.203 * rad
    figure.scale.setScalar(5 * 1.1012)
  }
  scene.add(figure)
}
