import * as T from 'three'
import { closeCity, reflectedCity } from './kit.ts'
import { file } from './files.ts'
import { lampShadow } from './bridgeLights.ts'
import { rad } from './model.ts'
import { Pictures } from './renderer/pictures.ts'
import { sites, stuffs, type Site, type Stuff, toned } from './sculptureSites.ts'

// Statues rebuilt from photographs or scans by tools/sculpture. Each one is a
// reduced shape, with the carving it lost held in an object-space normal map.
export type Cast = { near: T.BufferGeometry; far: T.BufferGeometry; core: T.BufferGeometry }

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
  const near = shape(count, faces, true),
    far = shape(farCount, farFaces, false)
  if (at !== data.byteLength) throw Error('Trailing bytes in ' + name)
  return { near, far, core: core(far) }
}

// The body a statue casts its shadow with, a little inside its skin. With the
// skin itself, rounded forms shade themselves in a fine weave.
function core(skin: T.BufferGeometry) {
  const g = skin.clone()
  const p = g.attributes.position,
    n = g.attributes.normal,
    inward = 0.012 / skin.userData.unit
  for (let i = 0; i < p.count; i++)
    p.setXYZ(
      i,
      p.getX(i) - n.getX(i) * inward,
      p.getY(i) - n.getY(i) * inward,
      p.getZ(i) - n.getZ(i) * inward,
    )
  return g
}

// `colour` is the photograph's own evened colour, for painted and glazed ware.
type Maps = { normals: T.Texture; shade: T.Texture; tone?: T.Texture; colour?: T.Texture }
type Stock = Map<string, Cast & Maps>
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
      const [response, normals, shade, tone, colour] = await Promise.all([
        fetch(file(path + '.bin')),
        map(path + '-normal.webp'),
        map(path + '-shade.webp'),
        toned.has(name) ? map(path + '-tone.webp') : undefined,
        'painted' in stuffs[sites.find((s) => s.cast === name)!.stuff] ? map(path + '-colour.webp') : undefined,
      ])
      if (!response.ok) throw Error('Cannot load ' + name)
      if (colour) colour.colorSpace = T.SRGBColorSpace
      return [name, { ...decodeCast(await response.arrayBuffer(), name), normals, shade, tone, colour }] as const
    }),
  ).then((all) => new Map(all)))
}

// The tone map's middle value, for casts without one.
const untouched = new T.DataTexture(new Uint8Array([204, 204, 204, 255]), 1, 1)
untouched.needsUpdate = true

// Weather collects in the hollows and runs down from the upper faces. The
// occlusion map says where the hollows are.
function weathered(kind: Stuff, unit: number, maps?: Maps) {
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
    if (maps.colour) {
      m.map = maps.colour
      m.color.set(0xffffff)
    }
  }
  const hollow = new T.Color(s.hollow),
    bloom = new T.Color(s.bloom)
  // One program serves every near cast: stuff and tone are uniforms.
  m.onBeforeCompile = (shader) => {
    if (maps) shader.uniforms.plateTone = { value: maps.tone ?? untouched }
    shader.uniforms.castWeather = { value: s.weather }
    shader.uniforms.glazeRuns = { value: 'runs' in s ? s.runs : 0 }
    shader.uniforms.hollowTone = { value: hollow }
    // Some castings are painted another colour below a height.
    const low = 'low' in s ? s.low : undefined
    shader.uniforms.lowPaint = { value: new T.Color(low?.colour) }
    shader.uniforms.lowEdge = { value: low ? low.under / unit : -9 }
    shader.uniforms.bloomTone = { value: bloom }
    shader.vertexShader =
      'varying vec3 castSite; varying float castLow; uniform float lowEdge;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\ncastSite=(modelMatrix*vec4(position,1.)).xyz;\ncastLow=step(position.y,lowEdge);',
      )
    shader.fragmentShader =
      `varying vec3 castSite; varying float castLow;
      uniform vec3 hollowTone, bloomTone, lowPaint;
      uniform float castWeather, glazeRuns;
      ${maps ? 'uniform sampler2D plateTone;' : ''}
      float castHash(vec3 p){ p=fract(p*.1031); p+=dot(p,p.zyx+31.32); return fract((p.x+p.y)*p.z); }
      float castNoise(vec3 p){
        vec3 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
        vec4 a=vec4(castHash(i),castHash(i+vec3(1,0,0)),castHash(i+vec3(0,1,0)),castHash(i+vec3(1,1,0)));
        vec4 b=vec4(castHash(i+vec3(0,0,1)),castHash(i+vec3(1,0,1)),castHash(i+vec3(0,1,1)),castHash(i+vec3(1,1,1)));
        vec4 c=mix(a,b,f.z); vec2 d=mix(c.xy,c.zw,f.y); return mix(d.x,d.y,f.x);
      }
      float castBloom, castRelief;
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
          // Turned off the axes, and in two sizes, so that flat faces show stains and not squares.
          vec3 askew=mat3(.36,.48,-.8,-.8,.6,0.,.48,.64,.6)*castSite;
          float fine=mix(.5,castNoise(askew*61.),1.-smoothstep(.004,.016,castWidth));
          float mottle=mix(.5,.62*castNoise(askew*21.)+.38*castNoise(askew.zxy*47.+7.),1.-smoothstep(.01,.04,castWidth));
          // Pits and grain of a weathered casting, seen only from close to.
          float grit=mix(.5,castNoise(askew.zxy*330.),1.-smoothstep(.0008,.0026,castWidth));
          // Glazed pieces keep their smooth coat.
          // Bronze is cast smooth: no pits and little grain.
          float stone=glazeRuns>0.?0.:1.-smoothstep(.2,.5,metalness);
          float dust=mix(.5,castNoise(askew*870.),1.-smoothstep(.0004,.0013,castWidth));
          // Round pits, one at most in each small cell, of every size and in clusters.
          vec3 pitAt=askew.yzx*210., pitCell=floor(pitAt);
          vec3 pitMid=vec3(castHash(pitCell),castHash(pitCell+7.),castHash(pitCell+13.))*.5+.25;
          float pitSize=.30*pow(castHash(pitCell+29.),2.5)*smoothstep(.25,.8,mottle+.2);
          float pores=(1.-smoothstep(pitSize*.55,pitSize+.02,length(fract(pitAt)-pitMid)))*step(.05,pitSize)*(1.-smoothstep(.0008,.0026,castWidth))*stone;
          // Thin tears that rain has drawn down the sides, broken where the form turns away.
          float tears=smoothstep(.62,.88,castNoise(castSite*vec3(74.,3.1,74.)))*smoothstep(.35,.7,broad)*(1.-smoothstep(.004,.016,castWidth));
          castRelief=stone*(.0002*grit+.00009*dust)-.00025*pores;
          float up=normalize(vNormal*mat3(viewMatrix)).y;
          castBloom=clamp(castWeather*(.45+.4*up+.7*(broad-.5)+.8*(runs-.5)+.12*(mottle-.5)+.2*(fine-.5)-.22*tears*(1.-abs(up))),0.,1.);
          if(glazeRuns>0.){
            // Thick glaze: narrow pale threads that ran down over a dark coat.
            vec3 bend=castSite+.012*(castNoise(castSite*9.)-.5);
            float near=1.-smoothstep(.003,.012,castWidth);
            float thread=mix(.5,castNoise(bend*vec3(210.,11.,210.)),near)*.55+castNoise(bend*vec3(85.,6.,85.)+7.)*.45;
            float pool=castNoise(castSite*vec3(14.,9.,14.)+3.);
            castBloom=glazeRuns*smoothstep(.34,.72,thread+.32*(pool-.5)+.2*up);
          }
          diffuseColor.rgb=mix(diffuseColor.rgb,bloomTone,castBloom);
          diffuseColor.rgb=mix(diffuseColor.rgb,lowPaint*(.9+.25*castBloom),castLow);
          diffuseColor.rgb=mix(mix(hollowTone,lowPaint*.22,castLow),diffuseColor.rgb,smoothstep(.12,.72,open+.12*(fine-.5)));
          diffuseColor.rgb*=(.82+.36*mix(mix(.5,mix(grit,dust,.4),.3+.7*stone),fine,.18))*(1.-.24*pores)*(1.-.10*tears*(1.-abs(up)));
          ${maps ? 'diffuseColor.rgb*=texture2D(plateTone,vNormalMapUv).r*1.25;' : ''}`,
        )
        .replace(
          '#include <normal_fragment_maps>',
          `#include <normal_fragment_maps>
          // Grain and pits catch the sun as real hollows.
          vec3 castX=dFdx(-vViewPosition), castY=dFdy(-vViewPosition);
          vec3 castU=cross(castY,normal), castV=cross(normal,castX);
          float castDet=dot(castX,castU);
          normal=normalize(abs(castDet)*normal-sign(castDet)*(dFdx(castRelief)*castU+dFdy(castRelief)*castV));`,
        )
        .replace(
          '#include <roughnessmap_fragment>',
          `#include <roughnessmap_fragment>
          roughnessFactor=clamp(roughnessFactor+.25*castBloom+.1*(fine-.5)+.3*(grit-.5),.05,1.);`,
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
    const near = dressed.get(key) ?? weathered(site.stuff, cast.near.userData.unit, cast)
    dressed.set(key, near)
    const far = plain.get(site.stuff) ?? weathered(site.stuff, cast.near.userData.unit)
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
  lod.scale.setScalar(unit)
  lod.layers.set(closeCity)
  for (const [g, m, from] of [
    [cast.near, near, 0],
    [cast.far, far, site.reach ?? 55],
  ] as const) {
    const mesh = new T.Mesh(g, m)
    mesh.receiveShadow = true
    mesh.layers.set(closeCity)
    lod.addLevel(mesh, from, 0.08)
  }
  const caster = new T.Mesh(cast.core, far)
  caster.position.copy(lod.position)
  caster.rotation.copy(lod.rotation)
  caster.scale.copy(lod.scale)
  caster.castShadow = true
  caster.layers.set(lampShadow)
  const mirror = new T.Mesh(cast.far, far)
  mirror.position.copy(lod.position)
  mirror.rotation.copy(lod.rotation)
  mirror.scale.copy(lod.scale)
  mirror.receiveShadow = true
  mirror.layers.set(reflectedCity)
  scene.add(lod, caster, mirror)
}
