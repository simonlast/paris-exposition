import * as T from 'three'
import { closeCity, reflectedCity } from './kit.ts'
import { file } from '../loading/files.ts'
import { lampShadow } from '../places/bridge/bridgeLights.ts'
import { rad } from '../world/model.ts'
import { movesAlone } from '../renderer/joined.ts'
import type { Late as LateShape } from '../renderer/late.ts'
import { Pictures, sendTurn, takeOver } from '../renderer/pictures.ts'
import { probe } from '../renderer/profiling.ts'
import { broughtShapes, expectsShapes, handShapes } from '../loading/workshop/arrivals.ts'
import { unzip } from '../loading/workshop/stored.ts'
import { sites, stuffs, type Site, type Stuff, toned } from './sculptureSites.ts'
import { siteOf } from '../renderer/site.ts'
import { arrive } from '../loading/arrive.ts'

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
// `late` when only the light shape is there yet, or all shapes but no maps. The maps are
// then still empty.
type Stock = Map<string, Cast & Maps & { late?: 'shape' | 'maps' }>
const reachOf = (site: Site) => site.reach ?? 55
const painted = (name: string) => 'painted' in stuffs[sites.find((s) => s.cast === name)!.stuff]

const pathOf = (name: string) => './sculpture/' + name
async function fetchShape(name: string) {
  const response = await arrive(file(pathOf(name) + '.bin'))
  if (!response.ok) throw Error('Cannot load ' + name)
  return decodeCast(await response.arrayBuffer(), name)
}
async function fetchMaps(name: string, pictures: Pictures): Promise<Maps> {
  const map = async (url: string) => {
    const t = await pictures.loadAsync(url, undefined, false)
    t.anisotropy = 4
    return t
  }
  const path = pathOf(name)
  const [normals, shade, tone, colour] = await Promise.all([
    map(path + '-normal.webp'),
    map(path + '-shade.webp'),
    toned.has(name) ? map(path + '-tone.webp') : undefined,
    painted(name) ? map(path + '-colour.webp') : undefined,
  ])
  if (colour) colour.colorSpace = T.SRGBColorSpace
  return { normals, shade, tone, colour }
}
const fetchCast = async (name: string, pictures: Pictures): Promise<Cast & Maps> =>
  Object.assign({}, ...(await Promise.all([fetchShape(name), fetchMaps(name, pictures)])))

// All shapes of statues as one job of the workshop, for a build that keeps their numbers
// apart (tools/makeLibrary.mjs).
type Units = { name: string; unit: number }[]
const key = 'statues'
function handOn(stock: Stock) {
  if (!probe?.unpacked) return
  const casts = [...stock]
  const shapes = casts.flatMap(([, { near, far, core }]) => [near, far, core])
  const rest: Units = casts.map(([name, { near }]) => ({ name, unit: near.userData.unit }))
  handShapes({ shapes, rest }, key)
}
async function fromWorkshop() {
  const { shapes, rest } = (await broughtShapes<Units>(key)) ?? {}
  if (!shapes || !rest) return
  return new Map(
    rest.map(({ name, unit }, i) => {
      const [near, far, core] = shapes.slice(3 * i, 3 * i + 3)
      for (const g of [near, far, core]) g.userData.unit = unit
      return [name, { near, far, core }]
    }),
  )
}

// The file of tools/statues.mjs: for each statue the lengths of its name and of
// its data, then both.
export function lightCasts(file: Uint8Array) {
  const words = new DataView(file.buffer, file.byteOffset, file.byteLength)
  const casts = new Map<string, Cast>()
  for (let at = 0; at < file.length;) {
    const long = words.getUint32(at, true),
      size = words.getUint32(at + 4, true)
    at += 8
    const name = new TextDecoder().decode(file.subarray(at, at + long)).replace(/\0+$/, '')
    at += long
    const data = file.slice(at, at + size)
    casts.set(name, decodeCast(data.buffer, name))
    at += size
  }
  return casts
}

// With `opening`, a statue that is seen from there beyond its reach comes in its
// light version, which is what is drawn at that distance anyway. The rest of it
// follows through `lateStatues`.
export async function loadSculpture(
  opening?: { x: number; z: number },
  light = '',
  pictures = new Pictures(),
): Promise<Stock> {
  const near = (site: Site) =>
    !opening || Math.hypot(site.x - opening.x, site.z - opening.z) < 1.25 * reachOf(site)
  const names = new Set(sites.map((s) => s.cast))
  const full = light || expectsShapes() ? new Set(sites.filter(near).map((s) => s.cast)) : names
  const made = fromWorkshop()
  const shapeOf = async (name: string) => (await made)?.get(name) ?? (await fetchShape(name))
  const [casts, ...whole] = await Promise.all([
    full.size < names.size ? ((await made) ?? unzip(light).then(lightCasts)) : undefined,
    ...[...full].map(async (name) => {
      const [shape, maps] = await Promise.all([shapeOf(name), fetchMaps(name, pictures)])
      return [name, { ...shape, ...maps }] as const
    }),
  ])
  const stock: Stock = new Map(whole)
  const late = (await made) ? 'maps' : 'shape'
  for (const name of names) {
    if (full.has(name)) continue
    const cast = casts?.get(name)
    if (!cast) throw Error('Missing ' + name)
    const empty = () => Object.assign(new T.Texture(), { flipY: false, anisotropy: 4 })
    const tone = toned.has(name) ? empty() : undefined
    const colour = painted(name) ? empty() : undefined
    if (colour) colour.colorSpace = T.SRGBColorSpace
    stock.set(name, { ...cast, normals: empty(), shade: empty(), tone, colour, late })
  }
  handOn(stock)
  return stock
}

// The tone map's middle value, for casts without one.
const untouched = new T.DataTexture(new Uint8Array([204, 204, 204, 255]), 1, 1)
untouched.needsUpdate = true

// Pieces made for the fair stood a season at most. Rain had not yet drawn threads
// down them (A47154, A47195), nor down a new bronze (A45593S). Old stone and marble keep theirs.
const unrained = new Set<Stuff>([
  'limestone',
  'warmStone',
  'ochreStone',
  'coated',
  'terracotta',
  'staff',
  'render',
  'clubRender',
  'gatePanel',
  'hallStaff',
  'faience',
  'carvedLime',
  'galleryMarble',
  'tousTile',
  'white',
  'courtGilt',
  'arcadePlaster',
  'gilt',
  'giltRed',
  'buff',
  'limewash',
  'frieze',
  'limePlate',
  'mud',
  'patina',
  'leafGold',
])

// Weather collects in the hollows and runs down from the upper faces. The
// occlusion map says where the hollows are.
function weathered(kind: Stuff, unit: number, maps?: Maps) {
  const s = stuffs[kind]
  const m = new T.MeshStandardMaterial({
    color: s.colour,
    roughness: s.roughness,
    metalness: s.metalness,
  })
  m.defines = { ...m.defines, SUN_TAPS: 16, SUN_CARVED: '' }
  if (maps) {
    m.normalMap = maps.normals
    m.normalMapType = T.ObjectSpaceNormalMap
    m.aoMap = maps.shade
    if (maps.colour) {
      m.map = maps.colour
      m.color.set('dye' in s ? s.dye : 0xffffff)
    }
  }
  const hollow = new T.Color(s.hollow),
    bloom = new T.Color(s.bloom)
  // One program serves every near cast: stuff and tone are uniforms.
  m.onBeforeCompile = (shader) => {
    if (maps) shader.uniforms.plateTone = { value: maps.tone ?? untouched }
    shader.uniforms.castWeather = { value: s.weather }
    shader.uniforms.castRain = { value: unrained.has(kind) ? 0 : 1 }
    // Leaf lies smooth: no grain breaks up its gleam.
    shader.uniforms.castGrain = { value: kind === 'leafGold' ? 0 : 1 }
    shader.uniforms.castMirror = { value: kind === 'leafGold' || kind === 'patina' ? 1 : 0 }
    shader.uniforms.glazeRuns = { value: 'runs' in s ? s.runs : 0 }
    shader.uniforms.castTooth = { value: 'tooth' in s ? s.tooth : 0 }
    shader.uniforms.hollowTone = { value: hollow }
    // Some castings are painted another colour below a height.
    const low: { under: number; colour: number; hollow?: number } | undefined =
      'low' in s ? s.low : undefined
    shader.uniforms.lowPaint = { value: new T.Color(low?.colour) }
    // Old gold in its hollows, or else a darker shade of itself.
    const seat = low?.hollow ? new T.Color(low.hollow) : new T.Color(low?.colour).multiplyScalar(0.22)
    shader.uniforms.lowHollow = { value: seat }
    shader.uniforms.lowEdge = { value: low ? low.under / unit : -9 }
    // A relief can stand on a darker ground: all that rises less than this from its back.
    const ground = 'ground' in s && s.ground ? s.ground.map((rise) => rise / unit) : [-9, -8]
    shader.uniforms.groundRise = { value: ground }
    shader.uniforms.bloomTone = { value: bloom }
    shader.vertexShader =
      'varying vec3 castSite; varying float castLow, castRise; uniform float lowEdge; uniform vec2 groundRise;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>${siteOf('castSite')}castLow=step(position.y,lowEdge);castRise=smoothstep(groundRise.x,groundRise.y,position.z);`,
      )
    shader.fragmentShader =
      `#define OWN_METAL
      varying vec3 castSite; varying float castLow, castRise;
      uniform vec3 hollowTone, bloomTone, lowPaint, lowHollow;
      uniform float castWeather, castRain, castGrain, castMirror, glazeRuns, castTooth;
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
          float broad=castNoise(castSite*2.7), runs=mix(.5,castNoise(castSite*vec3(17.,2.3,17.)),castRain);
          // Turned off the axes, and in two sizes, so that flat faces show stains and not squares.
          vec3 askew=mat3(.36,.48,-.8,-.8,.6,0.,.48,.64,.6)*castSite;
          float fine=mix(.5,castNoise(askew*61.),castGrain*(1.-smoothstep(.004,.016,castWidth)));
          float mottle=mix(.5,.62*castNoise(askew*21.)+.38*castNoise(askew.zxy*47.+7.),1.-smoothstep(.01,.04,castWidth));
          // Pits and grain of a weathered casting, seen only from close to.
          float grit=mix(.5,castNoise(askew.zxy*330.),castGrain*(1.-smoothstep(.0008,.0026,castWidth)));
          // Glazed pieces keep their smooth coat.
          // Bronze is cast smooth: no pits and little grain.
          float stone=glazeRuns>0.?0.:1.-smoothstep(.2,.5,metalness);
          float dust=mix(.5,castNoise(askew*870.),castGrain*(1.-smoothstep(.0004,.0013,castWidth)));
          // Round pits, one at most in each small cell, of every size and in clusters.
          vec3 pitAt=askew.yzx*210., pitCell=floor(pitAt);
          vec3 pitMid=vec3(castHash(pitCell),castHash(pitCell+7.),castHash(pitCell+13.))*.5+.25;
          float pitSize=.30*pow(castHash(pitCell+29.),2.5)*smoothstep(.25,.8,mottle+.2);
          float pores=(1.-smoothstep(pitSize*.55,pitSize+.02,length(fract(pitAt)-pitMid)))*step(.05,pitSize)*(1.-smoothstep(.0008,.0026,castWidth))*stone;
          // Thin tears that rain has drawn down the sides, broken where the form turns away.
          float tears=castRain*smoothstep(.62,.88,castNoise(castSite*vec3(74.,3.1,74.)))*smoothstep(.35,.7,broad)*(1.-smoothstep(.004,.016,castWidth));
          castRelief=stone*(.0002*grit+.00009*dust)-.00025*pores;
          // The dry, combed face of plaster: grains of one to two centimetres, seen from some steps away.
          if(castTooth>0.) castRelief+=castTooth*(mix(.5,castNoise(askew*58.),1.-smoothstep(.006,.014,castWidth))+.5*mix(.5,castNoise(askew.yzx*137.),1.-smoothstep(.0026,.006,castWidth)));
          float up=normalize(vNormal*mat3(viewMatrix)).y;
          // New bronze is one even skin: clouds would make it look like painted plaster.
          float clouds=mix(.15,1.,castRain);
          castBloom=clamp(castWeather*(.45+.4*up+.7*clouds*(broad-.5)+.8*(runs-.5)+clouds*(.12*(mottle-.5)+.2*(fine-.5))-.22*tears*(1.-abs(up))),0.,1.);
          if(glazeRuns>0.){
            // Thick glaze: narrow pale threads that ran down over a dark coat.
            vec3 bend=castSite+.012*(castNoise(castSite*9.)-.5);
            float near=1.-smoothstep(.003,.012,castWidth);
            float thread=mix(.5,castNoise(bend*vec3(410.,9.,410.)),near)*.4+mix(.5,castNoise(bend*vec3(190.,5.,190.)+7.),1.-smoothstep(.006,.02,castWidth))*.4+castNoise(bend*vec3(70.,4.,70.)+13.)*.2;
            float pool=castNoise(castSite*vec3(14.,9.,14.)+3.);
            castBloom=glazeRuns*smoothstep(.22,.86,thread+.3*(pool-.5)+.22*up);
          }
          diffuseColor.rgb=mix(diffuseColor.rgb,bloomTone,castBloom);
          diffuseColor.rgb=mix(diffuseColor.rgb,lowPaint*(.9+.25*castBloom),castLow);
          diffuseColor.rgb=mix(mix(hollowTone,lowHollow,castLow),diffuseColor.rgb,castRise*smoothstep(.12,.72,open+.12*(fine-.5)));
          diffuseColor.rgb*=(.82+.36*mix(mix(.5,mix(grit,dust,.4),.3+.7*stone),fine,.18))*(1.-.24*pores)*(1.-.10*min(1.,castWeather*20.+glazeRuns*2000.)*tears*(1.-abs(up)));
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
          roughnessFactor=clamp(roughnessFactor+.25*castBloom+.1*(fine-.5)+.3*(grit-.5),.05,1.);
          if(castTooth>0.) roughnessFactor=1.;`,
        )
        .replace(
          '#include <metalnessmap_fragment>',
          `#include <metalnessmap_fragment>
          metalnessFactor*=1.-.8*castBloom;`,
        )
        .replace(
          '#include <lights_physical_fragment>',
          `#include <lights_physical_fragment>
          // Bronze and leaf gold send back what they face: bright sky from above, dark trees all round,
          // lit paving from below. The shade falls on diffuseColor here (OWN_METAL in shelter.ts).
          if(castMirror>.5){
            float gaze=(reflect(-normalize(vViewPosition),normal)*mat3(viewMatrix)).y;
            vec3 faced=mix(vec3(.68,.6,.42),mix(vec3(.38,.37,.33),vec3(2.1,2.04,1.96),smoothstep(-.25,.78,gaze)),smoothstep(-.85,-.2,gaze));
            material.diffuseColor=mix(material.diffuseContribution,material.diffuseColor,faced);
          } else material.diffuseColor=material.diffuseContribution;`,
        )
  }
  m.customProgramCacheKey = () => 'sculpture'
  m.name = 'sculpture ' + kind
  return m
}

type Late = { site: Site; lod: T.LOD; near: T.Mesh; far: T.Mesh }
// Returns the statues that still wait for their full shape.
export function sculpture(scene: T.Scene, stock: Stock) {
  const plain = new Map<Stuff, T.Material>()
  const dressed = new Map<string, T.Material>()
  const waiting: Late[] = []
  for (const site of sites) {
    const cast = stock.get(site.cast)
    if (!cast) throw Error('Missing ' + site.cast)
    const key = site.cast + site.stuff
    const near = dressed.get(key) ?? weathered(site.stuff, cast.near.userData.unit, cast)
    dressed.set(key, near)
    const far = plain.get(site.stuff) ?? weathered(site.stuff, cast.near.userData.unit)
    plain.set(site.stuff, far)
    const late = place(scene, site, cast, near, far)
    if (cast.late) waiting.push(late)
  }
  return { waiting, stock }
}

function place(
  scene: T.Scene,
  site: Site,
  cast: Cast & Pick<Stock extends Map<string, infer S> ? S : never, 'late'>,
  nearFinish: T.Material,
  farFinish: T.Material,
): Late {
  const unit = cast.far.userData.unit * (site.scale ?? 1)
  const lod = new T.LOD()
  lod.name = site.name
  lod.position.set(site.x, site.y, site.z)
  lod.rotation.y = site.facing * rad
  lod.scale.set((site.mirrored ? -unit : unit) * (site.wide ?? 1), unit, unit)
  lod.layers.set(closeCity)
  const level = (g: T.BufferGeometry, m: T.Material) => {
    const mesh = new T.Mesh(g, m)
    mesh.receiveShadow = true
    mesh.layers.set(closeCity)
    return mesh
  }
  const far = level(cast.far, farFinish)
  if (!cast.far.boundingSphere) cast.far.computeBoundingSphere()
  let near: T.Mesh
  if (cast.late) {
    // Its finish is set up with all others. Until its shape comes it borrows the
    // light one, is not a level yet and is never drawn.
    const g = new T.BufferGeometry()
    for (const [name, a] of Object.entries(cast.far.attributes)) g.setAttribute(name, a)
    g.setIndex(cast.far.index)
    near = level(cast.late === 'maps' ? cast.near : g, nearFinish)
    near.visible = false
    near.userData.late = true
    if (cast.late === 'shape') movesAlone(near)
    lod.add(near)
    lod.addLevel(far, 0, 0.08)
  } else {
    near = level(cast.near, nearFinish)
    lod.addLevel(near, 0, 0.08)
    lod.addLevel(far, reachOf(site), 0.08)
  }
  const caster = new T.Mesh(cast.core, farFinish)
  caster.position.copy(lod.position)
  caster.rotation.copy(lod.rotation)
  caster.scale.copy(lod.scale)
  caster.castShadow = true
  caster.layers.set(lampShadow)
  const mirror = new T.Mesh(cast.far, farFinish)
  mirror.position.copy(lod.position)
  mirror.rotation.copy(lod.rotation)
  mirror.scale.copy(lod.scale)
  mirror.receiveShadow = true
  mirror.layers.set(reflectedCity)
  scene.add(lod, caster, mirror)
  return { site, lod, near, far }
}

// The full statues, for the queue of late shapes. `prepare` has the shader ready, and
// `kept` holds pictures at the size they are seen.
export function lateStatues(
  { waiting, stock }: ReturnType<typeof sculpture>,
  renderer: T.WebGLRenderer,
  prepare: (mesh: T.Mesh) => Promise<unknown>,
  kept?: { look(root: T.Object3D): void },
  pictures = new Pictures(),
): LateShape[] {
  const bring = async (name: string) => {
    const own = stock.get(name)!
    const get = (): Promise<Maps & Partial<Cast>> =>
      (own.late === 'maps' ? fetchMaps : fetchCast)(name, pictures)
    const cast = await get().catch(async () => {
      await new Promise((resolve) => setTimeout(resolve, 5000))
      return get()
    })
    // Drawing by itself asks for both.
    cast.near?.computeBoundingBox()
    cast.near?.computeBoundingSphere()
    for (const key of ['normals', 'shade', 'tone', 'colour'] as const) {
      const [to, from] = [own[key], cast[key]]
      if (!to || !from) continue
      takeOver(to, from)
      await sendTurn()
      renderer.initTexture(to)
    }
    for (const { site, near } of waiting) {
      // One that has its shape was joined with all others.
      if (site.cast !== name || !cast.near) continue
      near.geometry = cast.near
      kept?.look(near)
      await prepare(near)
    }
  }
  const once = new Map([...stock.keys()].map((name) => [name, () => bring(name)]))
  return waiting.map(({ site, lod, near, far }) => ({
    balls: [far.geometry.boundingSphere!.clone().applyMatrix4(far.matrixWorld)],
    reach: reachOf(site),
    patience: 2,
    ready: once.get(site.cast)!,
    show() {
      lod.levels.find(({ object }) => object === far)!.distance = reachOf(site)
      // The set only has to choose it. One that was joined left the scene, as others draw it,
      // and `addLevel` would put it back.
      if (near.parent) lod.addLevel(near, 0, 0.08)
      else lod.levels.unshift({ object: near, distance: 0, hysteresis: 0.08 })
    },
  }))
}
