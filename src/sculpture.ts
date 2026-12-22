import * as T from 'three'
import { closeCity, reflectedCity } from './kit.ts'
import { file } from './files.ts'
import { rad } from './model.ts'
import { Pictures } from './renderer/pictures.ts'
import { sites, stuffs, type Site, type Stuff } from './sculptureSites.ts'

// Statues rebuilt from photographs or scans by tools/sculpture. Each one is a
// reduced shape, with the carving it lost held in an object-space normal map.
export type Cast = { near: T.BufferGeometry; far: T.BufferGeometry }

export function decodeCast(data: ArrayBuffer, name = 'sculpture'): Cast {
  const view = new DataView(data)
  if (view.getUint32(0) !== 0x53435532) throw Error('Invalid ' + name)
  const unit = view.getFloat32(4, true)
  const [count, faces, farCount, farFaces] = [8, 12, 16, 20].map((i) => view.getUint32(i, true))
  let at = 24
  const step = (bytes: number) => {
    const from = at
    at += (bytes + 3) & ~3
    if (at > data.byteLength) throw Error('Short ' + name)
    return from
  }
  function shape(n: number, length: number, charted: boolean) {
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.BufferAttribute(new Int16Array(data, step(6 * n), 3 * n), 3, true))
    if (charted)
      g.setAttribute('uv', new T.BufferAttribute(new Uint16Array(data, step(4 * n), 2 * n), 2, true))
    g.setAttribute('normal', new T.BufferAttribute(new Int8Array(data, step(3 * n), 3 * n), 3, true))
    const wide = n > 65535
    const from = step(length * (wide ? 4 : 2))
    g.setIndex(
      new T.BufferAttribute(
        wide ? new Uint32Array(data, from, length) : new Uint16Array(data, from, length),
        1,
      ),
    )
    g.userData.unit = unit
    return g
  }
  const cast = { near: shape(count, faces, true), far: shape(farCount, farFaces, false) }
  if (at !== data.byteLength) throw Error('Trailing bytes in ' + name)
  return cast
}

type Stock = Map<string, Cast & { normals: T.Texture; shade: T.Texture }>
let load: Promise<Stock> | undefined
export function loadSculpture(pictures = new Pictures()): Promise<Stock> {
  const map = async (url: string) => {
    const t = await pictures.loadAsync(url, undefined, false)
    t.anisotropy = 4
    return t
  }
  return (load ??= Promise.all(
    [...new Set(sites.map((s) => s.cast))].map(async (name) => {
      const path = './sculpture/' + name
      const [response, normals, shade] = await Promise.all([
        fetch(file(path + '.bin')),
        map(path + '-normal.webp'),
        map(path + '-shade.webp'),
      ])
      if (!response.ok) throw Error('Cannot load ' + name)
      return [name, { ...decodeCast(await response.arrayBuffer(), name), normals, shade }] as const
    }),
  ).then((all) => new Map(all)))
}

// Weather collects in the hollows and runs down from the upper faces. The
// occlusion map says where the hollows are.
function weathered(kind: Stuff, maps?: { normals: T.Texture; shade: T.Texture }) {
  const s = stuffs[kind]
  const m = new T.MeshStandardMaterial({
    color: s.colour,
    roughness: s.roughness,
    metalness: s.metalness,
  })
  if (maps) {
    m.normalMap = maps.normals
    m.normalMapType = T.ObjectSpaceNormalMap
    m.aoMap = maps.shade
  }
  const hollow = new T.Color(s.hollow),
    bloom = new T.Color(s.bloom)
  m.onBeforeCompile = (shader) => {
    shader.uniforms.weathering = { value: s.weather }
    shader.uniforms.glazeRuns = { value: 'runs' in s ? s.runs : 0 }
    shader.uniforms.hollowTone = { value: hollow }
    shader.uniforms.bloomTone = { value: bloom }
    shader.vertexShader =
      'varying vec3 castSite;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\ncastSite=(modelMatrix*vec4(position,1.)).xyz;',
      )
    shader.fragmentShader =
      `varying vec3 castSite;
      uniform vec3 hollowTone, bloomTone; uniform float weathering, glazeRuns;
      float castHash(vec3 p){ p=fract(p*.1031); p+=dot(p,p.zyx+31.32); return fract((p.x+p.y)*p.z); }
      float castNoise(vec3 p){
        vec3 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
        vec4 a=vec4(castHash(i),castHash(i+vec3(1,0,0)),castHash(i+vec3(0,1,0)),castHash(i+vec3(1,1,0)));
        vec4 b=vec4(castHash(i+vec3(0,0,1)),castHash(i+vec3(1,0,1)),castHash(i+vec3(0,1,1)),castHash(i+vec3(1,1,1)));
        vec4 c=mix(a,b,f.z); vec2 d=mix(c.xy,c.zw,f.y); return mix(d.x,d.y,f.x);
      }
      float castBloom;
      ` +
      shader.fragmentShader
        .replace(
          '#include <color_fragment>',
          `#include <color_fragment>
          float open=1.;
          #ifdef USE_AOMAP
            open=texture2D(aoMap,vAoMapUv).r;
          #endif
          float castWidth=length(fwidth(castSite));
          float broad=castNoise(castSite*2.7), runs=castNoise(castSite*vec3(17.,2.3,17.));
          float fine=mix(.5,castNoise(castSite*61.),1.-smoothstep(.004,.016,castWidth));
          float up=normalize(vNormal*mat3(viewMatrix)).y;
          castBloom=clamp(weathering*(.45+.4*up+.7*(broad-.5)+.8*(runs-.5)+.3*(fine-.5)),0.,1.);
          if(glazeRuns>0.){
            // Thick glaze: narrow pale threads that ran down over a dark coat.
            vec3 bend=castSite+.012*(castNoise(castSite*9.)-.5);
            float near=1.-smoothstep(.003,.012,castWidth);
            float thread=mix(.5,castNoise(bend*vec3(210.,11.,210.)),near)*.55+castNoise(bend*vec3(85.,6.,85.)+7.)*.45;
            float pool=castNoise(castSite*vec3(14.,9.,14.)+3.);
            castBloom=glazeRuns*smoothstep(.34,.72,thread+.32*(pool-.5)+.2*up);
          }
          diffuseColor.rgb=mix(diffuseColor.rgb,bloomTone,castBloom);
          diffuseColor.rgb=mix(hollowTone,diffuseColor.rgb,smoothstep(.12,.72,open+.12*(fine-.5)));`,
        )
        .replace(
          '#include <roughnessmap_fragment>',
          `#include <roughnessmap_fragment>
          roughnessFactor=clamp(roughnessFactor+.25*castBloom+.1*(fine-.5),.05,1.);`,
        )
        .replace(
          '#include <metalnessmap_fragment>',
          `#include <metalnessmap_fragment>
          metalnessFactor*=1.-.8*castBloom;`,
        )
  }
  m.customProgramCacheKey = () => 'sculpture'
  m.name = 'sculpture ' + kind
  return m
}

export function sculpture(scene: T.Scene, stock: Stock) {
  const plain = new Map<Stuff, T.Material>()
  const dressed = new Map<string, T.Material>()
  for (const site of sites) {
    const cast = stock.get(site.cast)
    if (!cast) throw Error('Missing ' + site.cast)
    const key = site.cast + site.stuff
    const near = dressed.get(key) ?? weathered(site.stuff, cast)
    dressed.set(key, near)
    const far = plain.get(site.stuff) ?? weathered(site.stuff)
    plain.set(site.stuff, far)
    place(scene, site, cast, near, far)
  }
}

function place(scene: T.Scene, site: Site, cast: Cast, near: T.Material, far: T.Material) {
  const unit = cast.near.userData.unit * (site.scale ?? 1)
  const lod = new T.LOD()
  lod.name = site.name
  lod.position.set(site.x, site.y, site.z)
  lod.rotation.y = site.facing * rad
  lod.scale.set(unit * (site.wide ?? 1), unit, unit)
  lod.layers.set(closeCity)
  for (const [g, m, from] of [
    [cast.near, near, 0],
    [cast.far, far, site.reach ?? 55],
  ] as const) {
    const mesh = new T.Mesh(g, m)
    mesh.castShadow = mesh.receiveShadow = true
    mesh.layers.set(closeCity)
    lod.addLevel(mesh, from, 0.08)
  }
  const mirror = new T.Mesh(cast.far, far)
  mirror.position.copy(lod.position)
  mirror.rotation.copy(lod.rotation)
  mirror.scale.copy(lod.scale)
  mirror.receiveShadow = true
  mirror.layers.set(reflectedCity)
  scene.add(lod, mirror)
}
