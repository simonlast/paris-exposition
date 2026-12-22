import * as T from 'three'
import { muralPanel, murals } from './murals.ts'
import { uvSpan, type Finish } from './form.ts'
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
// Diamond leading. Alpha keeps the bars dense while the panes stay clear.
function leading() {
  const size = 256,
    data = new Uint8Array(size * size * 4)
  for (let j = 0; j < size; j++)
    for (let i = 0; i < size; i++) {
      const u = (i + 0.5) / size,
        v = (j + 0.5) / size
      const d = (t: number) => Math.abs((((t % 1) + 1) % 1) - 0.5) * 2
      const bar = Math.max(d(u + v), d(u - v))
      const lead = Math.min(1, Math.max(0, (bar - 0.87) / 0.05))
      const k = 4 * (j * size + i)
      data[k] = data[k + 1] = 255
      data[k + 2] = 255 * lead
      data[k + 3] = 255 * (0.27 + 0.7 * lead)
    }
  return texture(data, size)
}
// Blade tips on a half-metre tile. Each blade is a leaning cone whose height
// falls away from its root, so slices at rising levels read as cut grass.
function turf() {
  const size = 512,
    data = new Uint8Array(size * size * 4),
    blades = 5200
  for (let b = 0; b < blades; b++) {
    const x = hash(b, 1) * size,
      y = hash(b, 2) * size,
      tall = 0.45 + 0.55 * hash(b, 3),
      tone = hash(b, 4)
    const a = hash(b, 5) * 6.283,
      reach = 5 + 9 * hash(b, 6)
    const [dx, dy] = [Math.cos(a), Math.sin(a)]
    for (let s = 0; s <= 1; s += 0.06)
      for (const side of [-0.6, 0, 0.6]) {
        const wide = 1.7 * (1 - s)
        const i = ((Math.round(x + dx * s * reach - dy * side * wide) % size) + size) % size,
          j = ((Math.round(y + dy * s * reach + dx * side * wide) % size) + size) % size
        const k = 4 * (j * size + i),
          h = 255 * tall * (0.35 + 0.65 * s)
        if (h > data[k]) {
          data[k] = h
          data[k + 1] = 255 * tone
        }
        data[k + 3] = 255
      }
  }
  return texture(data, size)
}

// The murals are the slowest drawing here. The workshop may ink them first.
let inked: Uint8Array<ArrayBuffer> | undefined
export const keepMurals = (data: Uint8Array<ArrayBuffer>) => void (inked = data)

export const lawnDepth = 0.045
// Restore the compact attributes that Form.geometry writes. Each finish keys
// its own program, because several share one patch with different constants.
function packed<M extends Record<Finish, T.MeshStandardMaterial>>(materials: M) {
  for (const [name, material] of Object.entries(materials)) {
    const patch = material.onBeforeCompile
    material.customProgramCacheKey = () => 'cours-' + name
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
export type CoursMaterials = Record<Finish, T.Material>
// Reflections stay as bright on thin glass as on thick.
const thinGlass = `float gleam=min(1.,dot(totalSpecular,vec3(.3,.5,.2)));
  float cover=diffuseColor.a+(1.-diffuseColor.a)*gleam;
  outgoingLight=(totalDiffuse*diffuseColor.a+totalSpecular)/max(cover,.02);
  diffuseColor.a=cover;
  #include <opaque_fragment>`
export function coursMaterials(finishes: Finishes): CoursMaterials {
  // Lime finish shared with the street, sampled in metres. The scan averages
  // .245 in linear light, so subtract it before applying the local paint.
  const render = (scale: number, mottling: number, strength: number, roughness: number) => {
    const m = new T.MeshStandardMaterial({
      vertexColors: true,
      map: finishes.stucco.map,
      normalMap: finishes.stucco.normalMap,
      normalScale: new T.Vector2(strength, strength),
      roughness,
    })
    m.color.setScalar(0.8)
    m.onBeforeCompile = (s) => {
      s.uniforms.weather = { value: finishes.smudge }
      s.vertexShader =
        'varying vec3 vSite;varying float vUp;\n' +
        s.vertexShader
          .replace(
            '#include <uv_vertex>',
            `#include <uv_vertex>
            vMapUv=uv*${scale.toFixed(3)};vNormalMapUv=vMapUv;`,
          )
          .replace(
            '#include <begin_vertex>',
            '#include <begin_vertex>\nvSite=(modelMatrix*vec4(position,1.)).xyz;vUp=abs(normal.y);',
          )
      s.fragmentShader =
        'uniform sampler2D weather;varying vec3 vSite;varying float vUp;\n' +
        s.fragmentShader.replace(
          '#include <map_fragment>',
          `
          float lime=texture2D(map,vMapUv).g-.245;
          float broad=texture2D(map,vMapUv*.171+.37).g-.245;
          float run=texture2D(weather,vec2((vSite.x+vSite.z*1.31)*.9,vSite.y*.055)).r;
          float cloud=texture2D(weather,vec2(vSite.x-vSite.z*.83,vSite.y*.8)*.13).r;
          // Exhibition plaster of one season. Faint runs below the copings
          // and a thin splash line, never the grime of a standing street.
          float wall=1.-smoothstep(.4,.8,vUp);
          float splash=wall*(1.-smoothstep(0.,.42+.3*cloud,vSite.y));
          diffuseColor.rgb*=1.+${mottling.toFixed(2)}*(lime+.7*broad)-.13*wall*(run-.35)-.09*(cloud-.35);
          diffuseColor.rgb*=mix(vec3(1.),vec3(.8,.765,.7),splash*.75);
          `,
        )
    }
    return m
  }
  const plaster = render(1.05, 0.62, 0.34, 0.93)
  const stone = render(1.7, 1.15, 0.55, 0.86)
  const toned = (
    map: T.Texture,
    scale: [number, number],
    bump: number,
    roughness: number,
    span: [number, number],
  ) => {
    const m = new T.MeshStandardMaterial({
      vertexColors: true,
      map,
      bumpMap: map,
      bumpScale: bump,
      roughness,
    })
    m.onBeforeCompile = (s) => {
      s.vertexShader = s.vertexShader.replace(
        '#include <uv_vertex>',
        `#include <uv_vertex>
        vMapUv=uv*vec2(${scale.map((v) => v.toFixed(3)).join()});vBumpMapUv=vMapUv;`,
      )
      s.fragmentShader = s.fragmentShader
        .replace(
          '#include <map_fragment>',
          `diffuseColor.rgb*=${span[0].toFixed(2)}+${span[1].toFixed(2)}*texture2D(map,vMapUv).r;`,
        )
        .replace(
          '#include <bumpmap_pars_fragment>',
          T.ShaderChunk.bumpmap_pars_fragment.replaceAll(').x', ').g'),
        )
    }
    return m
  }
  const wood = toned(grain(), [0.625, 2.5], 1.1, 0.82, [0.32, 1.25])
  const weave = toned(wicker(), [2.1, 2.1], 1.6, 0.78, [0.2, 1.35])
  const tile = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.52, metalness: 0.02 })
  tile.map = finishes.stucco.map
  tile.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace(
      '#include <uv_vertex>',
      '#include <uv_vertex>\nvMapUv=uv*2.3;',
    )
    s.fragmentShader = s.fragmentShader.replace(
      '#include <map_fragment>',
      `float ash=texture2D(map,vMapUv).g-.245;
       float kiln=texture2D(map,vMapUv*.21).g-.245;
       diffuseColor.rgb*=1.+1.1*ash+.8*kiln;`,
    )
  }
  const metal = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, metalness: 0.35 })
  // Weathered zinc: a dull grey bloom, darker where water runs down the
  // slope (uv.x) and lighter carbonate where it dries.
  const zinc = new T.MeshStandardMaterial({
    vertexColors: true,
    map: finishes.stucco.map,
    roughness: 0.7,
    metalness: 0.4,
  })
  zinc.onBeforeCompile = (s) => {
    s.uniforms.weather = { value: finishes.smudge }
    s.vertexShader = s.vertexShader.replace('#include <uv_vertex>', '#include <uv_vertex>\nvMapUv=uv;')
    s.fragmentShader =
      'uniform sampler2D weather;\n' +
      s.fragmentShader
        .replace(
          '#include <map_fragment>',
          `float spangle=texture2D(map,vMapUv*1.9).g-.245;
           float bloom=texture2D(weather,vMapUv*vec2(.31,.37)+.13).r-.35;
           float runs=texture2D(weather,vMapUv*vec2(.09,1.7)).r-.35;
           diffuseColor.rgb*=1.+.5*spangle+.55*bloom-.42*runs;
           diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.40,.41,.40),clamp(.9*bloom+.12,0.,.4));`,
        )
        .replace(
          '#include <roughnessmap_fragment>',
          '#include <roughnessmap_fragment>\nroughnessFactor=clamp(roughnessFactor+.4*bloom+.3*spangle,.56,.9);',
        )
  }
  const glass = new T.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.07,
    metalness: 0,
    envMapIntensity: 1.5,
  })
  const lattice = new T.MeshStandardMaterial({
    vertexColors: true,
    map: leading(),
    roughness: 0.16,
    metalness: 0,
    envMapIntensity: 1.25,
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    forceSinglePass: true,
  })
  lattice.onBeforeCompile = (s) => {
    // Every lozenge is a separate sheet of blown glass, bedded a degree or so
    // out of true, so neighbours catch different parts of the sky. The leads
    // between them are rounded.
    s.fragmentShader = s.fragmentShader
      .replace(
        '#include <map_fragment>',
        `vec4 cell=texture2D(map,vMapUv);
         vec2 lozenge=vec2(vMapUv.x+vMapUv.y,vMapUv.x-vMapUv.y);
         vec2 pane=floor(lozenge);
         vec3 chance=fract(sin(vec3(dot(pane,vec2(127.1,311.7)),dot(pane,vec2(269.5,183.3)),dot(pane,vec2(419.2,371.9))))*43758.5453);
         diffuseColor.rgb*=mix(vec3(.72,.80,.76),vec3(1.08,1.06,.98),chance.z);
         diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.018,.022,.022),cell.b);
         diffuseColor.a=mix(cell.a*mix(.62,1.25,chance.x),cell.a,cell.b);`,
      )
      .replace(
        '#include <normal_fragment_maps>',
        `{
           vec3 px=dFdx(vViewPosition),py=dFdy(vViewPosition);
           vec2 ux=dFdx(vMapUv),uy=dFdy(vMapUv);
           vec3 a=cross(py,normal),b=cross(normal,px);
           vec3 along=normalize(a*ux.x+b*uy.x+1e-9),rise=normalize(a*ux.y+b*uy.y+1e-9);
           float fine=1.-smoothstep(.12,.5,max(length(ux),length(uy)));
           vec2 f=fract(lozenge)-.5;
           vec2 wave=sin(lozenge*vec2(5.1,4.3)+chance.xy*6.3)*.010;
           vec2 tilt=(chance.xy-.5)*.075+wave;
           vec2 round=sign(f)*smoothstep(.43,.5,abs(f))*vec2(.75);
           vec2 lead=vec2(round.x+round.y,(round.x-round.y)*.57);
           normal=normalize(normal-(along*mix(tilt.x,lead.x,cell.b)+rise*mix(tilt.y,lead.y,cell.b))*mix(.35,1.,fine));
         }`,
      )
      .replace('#include <opaque_fragment>', thinGlass)
      .replace(
        '#include <roughnessmap_fragment>',
        '#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor,.6,cell.b);',
      )
  }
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
  pane.onBeforeCompile = (s) => {
    s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', thinGlass)
  }
  const leaf = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.62, side: T.DoubleSide })
  const lawn = new T.MeshStandardMaterial({
    vertexColors: true,
    map: turf(),
    roughness: 0.75,
    side: T.FrontSide,
  })
  // As for the basin: keep the bank's 3 km slab from surfacing in the grass.
  lawn.polygonOffset = true
  lawn.polygonOffsetFactor = -1
  lawn.polygonOffsetUnits = -1000
  lawn.onBeforeCompile = (s) => {
    s.uniforms.weather = { value: finishes.smudge }
    s.vertexShader = s.vertexShader.replace('#include <uv_vertex>', '#include <uv_vertex>\nvMapUv=uv;')
    // uv.x carries metres plus nothing else; the slice level rides in red.
    s.fragmentShader =
      'uniform sampler2D weather;\n' +
      s.fragmentShader
        .replace(
          '#include <map_fragment>',
          `float level=vColor.r;
         vec2 plot=vMapUv;
         vec4 blade=texture2D(map,plot*2.03);
         float patches=texture2D(weather,plot*.11).r-.35;
         float worn=texture2D(weather,plot*.43+.3).r-.35;
         if(level>.01&&blade.r<level+.1*worn)discard;
         vec3 cool=vec3(.078,.115,.032),warm=vec3(.21,.235,.075);
         diffuseColor.rgb=mix(cool,warm,clamp(blade.g*.75+.5*patches+.1,0.,1.));
         diffuseColor.rgb*=mix(.4,1.18,level)*(1.+.5*patches);`,
        )
        .replace('#include <color_fragment>', '')
  }
  const lines = new T.DataTexture(
    inked ?? murals(),
    muralPanel.width * muralPanel.count,
    muralPanel.height,
    T.RedFormat,
  )
  lines.magFilter = T.LinearFilter
  lines.minFilter = T.LinearMipmapLinearFilter
  lines.generateMipmaps = true
  lines.anisotropy = 8
  lines.unpackAlignment = 1
  lines.needsUpdate = true
  const mural = new T.MeshStandardMaterial({ vertexColors: true, map: lines, roughness: 0.9 })
  mural.onBeforeCompile = (s) => {
    s.uniforms.lime = { value: finishes.stucco.map }
    s.fragmentShader =
      'uniform sampler2D lime;\n' +
      s.fragmentShader.replace('#include <map_fragment>', '').replace(
        '#include <color_fragment>',
        `#include <color_fragment>
           float ink=texture2D(map,vMapUv).r;
           float skin=texture2D(lime,vMapUv*vec2(6.8,3.5)).g-.245;
           diffuseColor.rgb=mix(diffuseColor.rgb*(.8+.5*skin),vec3(.085,.105,.13)*(1.+skin),.93*ink);`,
      )
  }
  return packed({
    plaster,
    stone,
    wood,
    weave,
    tile,
    metal,
    zinc,
    glass,
    lattice,
    pane,
    leaf,
    lawn,
    mural,
  })
}
