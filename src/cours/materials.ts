import * as T from 'three'
import { uvSpan, type Finish } from './form.ts'
import { leadedGlass, plateGlass, windowGlass } from './glazing.ts'
import { fetchPicture, standIn } from '../paintings.ts'
import type { Finishes } from '../streetMaterials.ts'

// Repeating height fields drawn in code. Red is relative albedo, green the
// height used for shading. Nothing here is traced from a photograph.
function field(size: number, at: (u: number, v: number) => [number, number]) {
  const data = new Uint8Array(size * size * 4)
  for (let j = 0; j < size; j++)
    for (let i = 0; i < size; i++) {
      const [tone, height] = at(i / size, j / size)
      const k = 4 * (j * size + i)
      data[k] = 255 * Math.min(1, Math.max(0, tone))
      data[k + 1] = 255 * Math.min(1, Math.max(0, height))
      data[k + 3] = 255
    }
  return texture(data, size)
}
function texture(data: Uint8Array<ArrayBuffer>, size: number) {
  const map = new T.DataTexture(data, size, size)
  map.wrapS = map.wrapT = T.RepeatWrapping
  map.magFilter = T.LinearFilter
  map.minFilter = T.LinearMipmapLinearFilter
  map.generateMipmaps = true
  map.anisotropy = 8
  map.needsUpdate = true
  return map
}
// Periodic value noise.
const hash = (x: number, y: number) => {
  let h = (Math.imul(x, 374761393) + Math.imul(y, 668265263)) | 0
  h = Math.imul(h ^ (h >>> 13), 1274126177)
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296
}
function noise(u: number, v: number, nx: number, ny: number, salt = 0) {
  const x = u * nx,
    y = v * ny,
    i = Math.floor(x),
    j = Math.floor(y)
  const s = (t: number) => t * t * (3 - 2 * t)
  const fx = s(x - i),
    fy = s(y - j)
  const g = (a: number, b: number) =>
    hash((((i + a) % nx) + nx) % nx, ((((j + b) % ny) + ny) % ny) + salt * 131)
  return (g(0, 0) * (1 - fx) + g(1, 0) * fx) * (1 - fy) + (g(0, 1) * (1 - fx) + g(1, 1) * fx) * fy
}
// Grain runs along u. One repeat covers 1.6 m by 0.4 m.
const grain = () =>
  field(512, (u, v) => {
    const wander = 0.035 * (noise(u, v, 3, 4, 1) - 0.5)
    const y = (((v + wander) % 1) + 1) % 1
    const ring = 0.5 + 0.5 * Math.sin(2 * Math.PI * (9 * y + 1.6 * noise(u, y, 2, 5, 2)))
    const fibre = noise(u, y, 14, 190, 3)
    const pore = Math.max(0, noise(u, y, 40, 240, 4) - 0.72) * 2.4
    const tone = 0.4 + 0.19 * ring + 0.22 * fibre - 0.3 * pore
    return [tone, 0.5 + 0.25 * fibre + 0.12 * ring - 0.6 * pore]
  })
// Split bamboo in a two-over-two twill. One repeat is four strips each way.
const wicker = () =>
  field(256, (u, v) => {
    const n = 8
    const i = Math.floor(u * n),
      j = Math.floor(v * n)
    const over = (i + j) % 4 < 2
    const across = over ? v * n - j : u * n - i
    const along = over ? u * n : v * n
    const edge = Math.min(1, 7 * Math.min(across, 1 - across))
    const crown = Math.sin(Math.PI * across)
    const fibre = noise(over ? u : v, over ? v : u, 12, 96, 5)
    const tone = (over ? 0.58 : 0.4) + 0.2 * fibre
    return [tone * (0.45 + 0.55 * edge) + 0.03 * Math.sin(along), edge * (0.35 + 0.6 * crown)]
  })
// Lime mortar with gravel in it, thrown at the wall and left. One repeat is 90 cm. Clots
// of three sizes lie over one another, thick in some places and thin in others, and
// their edges are torn. Between them shows the sandy coat below.
const pebbles = () =>
  field(512, (u, v) => {
    const tear = 0.016 * (noise(u, v, 61, 61, 6) - 0.5) + 0.007 * (noise(u, v, 149, 149, 5) - 0.5)
    const rip = 0.016 * (noise(u, v, 61, 61, 7) - 0.5) + 0.007 * (noise(u, v, 149, 149, 4) - 0.5)
    const cover = noise(u, v, 7, 7, 11)
    let height = 0,
      tint = 0.5
    for (const [n, share, tall, salt] of clots) {
      const x = (u + tear) * n,
        y = (v + rip) * n
      const [i, j] = [Math.floor(x), Math.floor(y)]
      for (let b = -1; b <= 1; b++)
        for (let a = -1; a <= 1; a++) {
          const p = ((i + a + n) % n) + salt,
            q = (j + b + n) % n
          if (hash(p, q + 300) > share * (0.5 + cover)) continue
          const r = 0.34 + 0.6 * hash(p, q + 700) ** 2
          const turn = 3.14 * hash(p, q + 400),
            [c, s] = [Math.cos(turn), Math.sin(turn)]
          const dx = x - i - a - hash(p, q + 500),
            dy = y - j - b - hash(p, q + 600)
          const d = Math.hypot(dx * c + dy * s, (dy * c - dx * s) * 1.5) / r
          if (d > 1) continue
          const h = tall * (1 - d ** 3) * (0.55 + 0.45 * hash(p, q + 800)) * (0.8 + 0.4 * (dx * s + dy * c))
          if (h > height) [height, tint] = [h, hash(p, q + 900)]
        }
    }
    const sand = noise(u, v, 210, 210, 8),
      crust = noise(u, v, 88, 88, 3)
    const relief = 0.14 + 0.6 * height + 0.13 * sand + 0.17 * crust
    return [0.27 + 0.22 * height + 0.2 * (tint - 0.5) + 0.16 * sand + 0.14 * crust + 0.14 * (cover - 0.5), relief]
  })
// Cells in one repeat, share of them that are filled, height, and the start of the dice.
const clots = [
  [23, 0.4, 1, 0],
  [47, 0.55, 0.62, 3000],
  [96, 0.6, 0.36, 7000],
] as const
// Diamond leading, in blue.
function leading() {
  const size = 256,
    data = new Uint8Array(size * size * 4)
  for (let j = 0; j < size; j++)
    for (let i = 0; i < size; i++) {
      const u = (i + 0.5) / size,
        v = (j + 0.5) / size
      const d = (t: number) => Math.abs((((t % 1) + 1) % 1) - 0.5) * 2
      const bar = Math.max(d(u + v), d(u - v))
      const lead = Math.min(1, Math.max(0, (bar - 0.8) / 0.06))
      const k = 4 * (j * size + i)
      data[k] = data[k + 1] = 255
      data[k + 2] = 255 * lead
      data[k + 3] = 255
    }
  return texture(data, size)
}

// Restore the compact attributes that Form.geometry writes. Finishes that need
// a program of their own are named after it. The others share one below.
function packed<M extends Record<Finish, T.MeshStandardMaterial>>(materials: M) {
  for (const [name, material] of Object.entries(materials)) {
    const patch = material.onBeforeCompile
    if (material.userData.program !== shared) material.customProgramCacheKey = () => 'cours-' + name
    material.onBeforeCompile = (s, renderer) => {
      patch.call(material, s, renderer)
      // The macro goes after the shader library, whose functions have uv parameters.
      s.vertexShader = s.vertexShader
        .replace('void main() {', `#define uv (uv*${uvSpan}.)\nvoid main() {`)
        .replace('#include <color_vertex>', '#include <color_vertex>\nvColor.rgb=color.rgb*color.rgb;')
    }
  }
  return materials
}
const shared = 'cours'
// What each finish does to the paint, in the order of its uniform.
const shades = `
  float bloom=0.,spangle=0.;
  if(finish==1){
    float lime=texture2D(map,vMapUv).g-.245;
    float broad=texture2D(map,vMapUv*.171+.37).g-.245;
    float run=texture2D(weather,vec2((vSite.x+vSite.z*1.31)*.9,vSite.y*.055)).r;
    float cloud=texture2D(weather,vec2(vSite.x-vSite.z*.83,vSite.y*.8)*.13).r;
    // Exhibition plaster of one season. Faint runs below the copings
    // and a thin splash line, never the grime of a standing street.
    float wall=1.-smoothstep(.4,.8,vUp);
    float splash=wall*(1.-smoothstep(0.,.42+.3*cloud,vSite.y));
    diffuseColor.rgb*=1.+tone.x*(lime+.7*broad)-.13*wall*(run-.35)-.09*(cloud-.35);
    diffuseColor.rgb*=mix(vec3(1.),vec3(.8,.765,.7),splash*.75);
  }
  if(finish==2) diffuseColor.rgb*=tone.x+tone.y*texture2D(map,vMapUv).r;
  // Thrown mortar dries in patches, washes out below the eaves and takes up
  // earth at the foot of the wall.
  if(finish==6){
    float coat=mix(texture2D(map,vMapUv).r,texture2D(map,vMapUv.yx*.43+.31).r,.3);
    float damp=texture2D(weather,vec2(vSite.x-vSite.z*.83,vSite.y)*.21).r;
    float run=texture2D(weather,vec2((vSite.x+vSite.z*1.31)*.7,vSite.y*.06)).r;
    float foot=1.-smoothstep(.05,.55+.9*damp,vSite.y);
    diffuseColor.rgb*=tone.x+tone.y*coat;
    // Deep coats hold shade between the clots, even under a grey sky.
    float pit=smoothstep(.62,.24,texture2D(map,vMapUv).g);
    diffuseColor.rgb*=1.-.62*pit*clamp(relief-1.2,0.,1.);
    float blotch=texture2D(weather,vec2(vSite.x+vSite.z*.79,vSite.y*1.1)*.83).r+.6*texture2D(weather,vec2(vSite.z-vSite.x*.71,vSite.y)*2.3).r;
    diffuseColor.rgb*=1.-.34*(damp-.35)-.26*(run-.35)-.3*(blotch-.56);
    diffuseColor.rgb*=mix(vec3(1.),vec3(.76,.7,.61),foot*.8);
  }
  if(finish==5) diffuseColor.rgb*=texture2D(map,vMapUv).rgb;
  if(finish==3){
    float ash=texture2D(map,vMapUv).g-.245;
    float kiln=texture2D(map,vMapUv*.21).g-.245;
    diffuseColor.rgb*=1.+1.1*ash+.8*kiln;
  }
  // Weathered zinc: a dull grey bloom, darker where water runs down the
  // slope (uv.x) and lighter carbonate where it dries.
  if(finish==4){
    spangle=texture2D(map,vMapUv*1.9).g-.245;
    bloom=texture2D(weather,vMapUv*vec2(.31,.37)+.13).r-.35;
    float runs=texture2D(weather,vMapUv*vec2(.09,1.7)).r-.35;
    diffuseColor.rgb*=1.+.5*spangle+.55*bloom-.42*runs;
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.40,.41,.40),clamp(.9*bloom+.12,0.,.4));
  }`
export type CoursMaterials = Record<Finish, T.Material>
export function coursMaterials(finishes: Finishes): CoursMaterials {
  // One program for most finishes, with the finish chosen by a uniform. Chrome on
  // a Mac keeps only so many programs ready, so they are shared where they can be.
  type Look = {
    kind: 'plain' | 'lime' | 'toned' | 'tile' | 'zinc' | 'print' | 'thrown'
    map?: T.Texture
    // Repeats of the map in a metre, and how its tone and relief are applied.
    scale?: [number, number]
    tone?: [number, number]
    relief?: number
  }
  const kinds: Look['kind'][] = ['plain', 'lime', 'toned', 'tile', 'zinc', 'print', 'thrown']
  const finish = (
    { kind, map = finishes.stucco.map!, scale = [1, 1], tone = [0, 0], relief = 0 }: Look,
    options: T.MeshStandardMaterialParameters,
  ) => {
    const m = new T.MeshStandardMaterial({
      vertexColors: true,
      map,
      normalMap: finishes.stucco.normalMap,
      normalScale: new T.Vector2(0, 0),
      ...options,
    })
    m.userData.program = shared
    m.customProgramCacheKey = () => shared
    m.onBeforeCompile = (s) => {
      s.uniforms.weather = { value: finishes.smudge }
      s.uniforms.finish = { value: kinds.indexOf(kind) }
      s.uniforms.repeats = { value: new T.Vector2(...scale) }
      s.uniforms.tone = { value: new T.Vector2(...tone) }
      s.uniforms.relief = { value: relief }
      s.vertexShader =
        'uniform vec2 repeats;varying vec3 vSite;varying float vUp;\n' +
        s.vertexShader
          .replace(
            '#include <uv_vertex>',
            '#include <uv_vertex>\nvMapUv=uv*repeats;vNormalMapUv=vMapUv;',
          )
          .replace(
            '#include <begin_vertex>',
            '#include <begin_vertex>\nvSite=(modelMatrix*vec4(position,1.)).xyz;vUp=abs(normal.y);',
          )
      s.fragmentShader =
        'uniform sampler2D weather;uniform int finish;uniform vec2 tone;uniform float relief;varying vec3 vSite;varying float vUp;\n' +
        s.fragmentShader
          .replace(
            'void main() {',
            T.ShaderChunk.bumpmap_pars_fragment
              .replace('#ifdef USE_BUMPMAP', '#if 1')
              .replace('uniform sampler2D bumpMap;', '')
              .replace('uniform float bumpScale;', '')
              .replaceAll('bumpMap', 'map')
              .replaceAll('vBumpMapUv', 'vMapUv')
              .replaceAll('bumpScale', 'relief')
              .replaceAll(').x', ').g') + '\nvoid main() {',
          )
          .replace('#include <map_fragment>', shades)
          .replace(
            '#include <normal_fragment_maps>',
            `#include <normal_fragment_maps>
            if(finish==2||finish==6) normal=perturbNormalArb(-vViewPosition,normal,dHdxy_fwd(),faceDirection);`,
          )
          .replace(
            '#include <roughnessmap_fragment>',
            `#include <roughnessmap_fragment>
            if(finish==4) roughnessFactor=clamp(roughnessFactor+.4*bloom+.3*spangle,.56,.9);`,
          )
    }
    return m
  }
  // Lime finish shared with the street, sampled in metres. The scan averages
  // .245 in linear light, so subtract it before applying the local paint.
  const render = (scale: number, mottling: number, strength: number, roughness: number) => {
    const m = finish(
      { kind: 'lime', scale: [scale, scale], tone: [mottling, 0] },
      { normalScale: new T.Vector2(strength, strength), roughness },
    )
    m.color.setScalar(0.8)
    return m
  }
  const plaster = render(1.05, 0.62, 0.34, 0.93)
  const roughcast = finish(
    { kind: 'thrown', map: pebbles(), scale: [1.11, 1.11], tone: [0.56, 0.92], relief: 1.05 },
    { roughness: 0.95 },
  )
  // Whitewashed roughcast with a finer grain, as on the Spanish pavilion.
  const stucco = finish(
    { kind: 'thrown', map: pebbles(), scale: [2.1, 2.1], tone: [0.78, 0.9], relief: 0.62 },
    { roughness: 0.95 },
  )
  // Lime thrown on by hand in thick clots, with dark pits between them, as on the village church.
  const spatter = finish(
    { kind: 'thrown', map: pebbles(), scale: [1.1, 1.1], tone: [0.5, 0.98], relief: 2.2 },
    { roughness: 0.96 },
  )
  const stone = render(1.7, 1.15, 0.55, 0.86)
  const wood = finish(
    { kind: 'toned', map: grain(), scale: [0.625, 2.5], tone: [0.32, 1.25], relief: 1.1 },
    { roughness: 0.82 },
  )
  const weave = finish(
    { kind: 'toned', map: wicker(), scale: [2.1, 2.1], tone: [0.2, 1.35], relief: 1.6 },
    { roughness: 0.78 },
  )
  const tile = finish({ kind: 'tile', scale: [2.3, 2.3] }, { roughness: 0.52, metalness: 0.02 })
  // Thick wet-looking glaze that ran down in the kiln, on columns and glazed figures.
  const glaze = finish({ kind: 'tile', scale: [6.5, 0.7] }, { roughness: 0.17, metalness: 0.02 })
  const metal = finish({ kind: 'plain' }, { roughness: 0.55, metalness: 0.35 })
  const zinc = finish({ kind: 'zinc' }, { roughness: 0.7, metalness: 0.4 })
  const glass = new T.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.07,
    metalness: 0,
    envMapIntensity: 1.5,
  })
  const lattice = new T.MeshStandardMaterial({
    vertexColors: true,
    map: leading(),
    roughness: 0.1,
    metalness: 0,
    envMapIntensity: 1.7,
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    // The far facets first, then the near ones, or the far side would be
    // painted over the bright facets in front.
    forceSinglePass: false,
  })
  lattice.onBeforeCompile = leadedGlass
  glass.onBeforeCompile = windowGlass
  // Old window glass, almost clear, faintly rippled.
  const pane = new T.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.05,
    metalness: 0,
    envMapIntensity: 1.2,
    transparent: true,
    opacity: 0.1,
    depthWrite: false,
    side: T.DoubleSide,
    forceSinglePass: true,
  })
  pane.onBeforeCompile = plateGlass
  const leaf = finish({ kind: 'plain' }, { roughness: 0.62, side: T.DoubleSide })
  // Hung cloths, all on one picture. See tools/britain_cloth.py.
  const prints = new T.Texture(standIn(0x8a7a66))
  prints.colorSpace = T.SRGBColorSpace
  prints.anisotropy = 8
  prints.needsUpdate = !!prints.image
  if (prints.image)
    void fetchPicture(prints, './paintings/britain-cloth.webp').catch((e) => console.warn(e))
  const cloth = finish({ kind: 'print', map: prints }, { roughness: 0.96, side: T.DoubleSide })
  return packed({
    plaster,
    roughcast,
    stucco,
    spatter,
    stone,
    wood,
    weave,
    tile,
    glaze,
    metal,
    zinc,
    glass,
    lattice,
    pane,
    leaf,
    cloth,
  })
}
