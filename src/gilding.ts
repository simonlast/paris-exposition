import * as T from 'three'
import { closeCity, reflectedCity } from './kit.ts'
import { rad } from './model.ts'

// The eye and river share each group's position and normal buffers.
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
    function mesh(length: number) {
      const geometry = new T.BufferGeometry()
      geometry.setAttribute('position', position)
      geometry.setAttribute('normal', normal)
      geometry.setAttribute('exposure', exposure)
      geometry.setIndex(new T.BufferAttribute(new Uint16Array(data, offset, length), 1))
      offset += 2 * length
      return geometry
    }
    const pair = { main: mesh(near), reduced: mesh(far) }
    offset = end
    return pair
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
  return (load ??= fetch(new URL('./gilding.bin', import.meta.url)).then(async (response) => {
    if (!response.ok) throw Error('Cannot load gilded sculptures')
    return decodeGilding(await response.arrayBuffer())
  }))
}

export const tarnished = new T.Color(0xb0a27f)

// All but the southwest casting are in bridge axes at the seat origin.
// The unit below is the range of the signed positions in each packed mesh.
export function gildedGroup(scene: T.Scene, x: number, y: number, z: number, geometry: Gilding) {
  // The leaf of 1900 was dull in 1925: khaki in the sun (A73764X, blue over red
  // 0.78 against the sky), brown in shade (A73765X, A47957S, A45522S). The bright
  // gold of today is a later gilding.
  const material = new T.MeshStandardMaterial({ color: tarnished, metalness: 0.5, roughness: 0.38, envMapIntensity: 1.5 })
  // The survey volume cannot resolve the gaps between feathers. Local
  // visibility attenuates the environment, leaving direct sunlight live.
  material.onBeforeCompile = (shader) => {
    const common = 'centroid varying float giltAccess; varying vec3 giltSite;\n'
    shader.vertexShader =
      common +
      'attribute float exposure;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\ngiltAccess=exposure;giltSite=mat3(modelMatrix)*position;',
      )
    shader.fragmentShader =
      common +
      `
        float giltNoise(vec2 p) {
          vec2 a=floor(p), f=fract(p);
          f=f*f*(3.-2.*f);
          vec4 n=dot(a,vec2(1.,157.))+vec4(0.,1.,157.,158.);
          n=fract(n*.1031);
          n*=n+33.33;
          n=fract(n*(n+n));
          return mix(mix(n.x,n.y,f.x),mix(n.z,n.w,f.x),f.y)-.5;
        }
      ` +
      shader.fragmentShader
        .replace(
          '#include <roughnessmap_fragment>',
          `
        #include <roughnessmap_fragment>
        // Broad changes in polish survive on foot. Filter finer surface
        // slopes in physical units as their projected support disappears.
        float footprint=max(length(dFdx(giltSite)),length(dFdy(giltSite)));
        float polish=giltNoise(6.*(giltSite.xy+.63*giltSite.z))*(1.-smoothstep(.03,.12,footprint));
        float grain=giltNoise(19.*(giltSite.yz-.77*giltSite.x))*(1.-smoothstep(.009,.037,footprint));
        float leaf=giltNoise(57.*(giltSite.zx+.41*giltSite.y))*(1.-smoothstep(.003,.013,footprint));
        // Soot of twenty-five years stays wherever rain does not reach.
        diffuseColor.rgb*=mix(vec3(.42,.39,.36),vec3(1.08),smoothstep(.25,.8,giltAccess+.5*polish));
        roughnessFactor+=.12*polish+.12*grain+.09*(1.-giltAccess);
      `,
        )
        .replace(
          '#include <normal_fragment_maps>',
          `
        #include <normal_fragment_maps>
        vec3 slope=vec3(polish,grain,leaf)*vec3(.06,.095,.12);
        normal=normalize(normal+mat3(viewMatrix)*slope);
      `,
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
    return mesh
  }
  const north = z < 0
  const east = x > 0
  const { main, reduced } = east
    ? north
      ? geometry.northeast
      : geometry.southeast
    : north
      ? geometry.northwest
      : geometry.southwest
  let figure: T.Object3D
  if (north || east) {
    // The fine ribs flash across the whole wing at a distance switch.
    // Keep the full casting in the eye and reserve the small one for the river.
    figure = sculpture(main)
    figure.name = north
      ? east
        ? 'La Renommée des Arts'
        : 'La Renommée des Sciences'
      : 'La Renommée au Combat'
    figure.position.set(x, y, z)
    figure.scale.setScalar(north ? 5.25 : 5.5)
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
