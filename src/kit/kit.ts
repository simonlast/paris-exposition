import { atOnce } from '../marquetry/turns.ts'
import { loftLight, pressedGlass } from '../places/south/laliqueGlass.ts'
import { staticBatches } from '../renderer/staticBatches.ts'
import { Tiers } from '../renderer/tiers.ts'
import * as T from 'three'
import { houseWindow } from '../renderer/houseGlass.ts'
import { pondWater } from '../places/south/pondWater.ts'
import { basinAt } from '../places/south/fountainWater.ts'
import { addWater } from '../renderer/around.ts'
import { rad } from '../world/model.ts'
import { recordRelief } from '../loading/workshop/made.ts'
import { quayStone } from '../places/city/quayStone.ts'
import { flagstones, slabForm } from '../ground/masonry.ts'
import { classify, tag, type Finish } from './finishes.ts'

export const cream = 0xf3e6cd,
  stone = 0xe3cba8,
  trim = 0xfff1d8,
  dark = 0x263e40,
  gold = 0xd69938,
  glass = 0x385259,
  zinc = 0x526570
let seed = 1925
export function rnd() {
  seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
  return seed / 4294967296
}
export const pick = <A>(a: A[]) => a[Math.floor(rnd() * a.length)]
export const both = [-1, 1]
const paints = new Map<string, T.BufferGeometry>()
// Shapes whose maker drew from the seeded sequence. Building one elsewhere
// would shift every later draw here, so these always stay in place.
const seeded = new Set<string>()
// A workshop worker builds one share of the reliefs and stands an empty shape
// in for the rest.
let share: ((key: string) => boolean) | undefined
const blank = new T.BufferGeometry()
// Register a prebuilt relief, or read the original after offline assembly.
export function reliefTemplate(key: string, shape?: T.BufferGeometry) {
  const id = 'relief:' + key
  if (shape) paints.set(id, shape)
  const form = paints.get(id)
  if (!form) throw Error('Missing relief ' + key)
  return form
}
const base = new T.MeshStandardMaterial({ roughness: 0.88 })
base.userData.bankShadow = true
const metal = new T.MeshStandardMaterial({ roughness: 0.35, metalness: 0.23 })
// These two carry a finish in each instance colour. See finishes.ts.
base.userData.finishes = metal.userData.finishes = true
// Backed glazing. The shader works out what it mirrors, with no second camera,
// transparency pass or depth sorting.
const glazing = houseWindow(new T.MeshStandardMaterial({ roughness: 0.08 }), 'house glass')
const quay = quayStone()
const flags = flagstones()
// Finishes that the later material pass must leave alone.
const own = new Set<T.Material>([glazing, quay, flags])
// Templates with their own vertex paint. A name beginning 'glazed' puts the
// painted curtain or room behind a polished surface.
const paint = new T.MeshStandardMaterial({ roughness: 0.88, vertexColors: true })
paint.userData.bankShadow = true
// A name beginning 'jointed' has joints between its pieces. See southKit.ts.
const paintedJoints = paint.clone()
paintedJoints.userData.jointed = true
// A shape whose name begins 'coursed' is a roof of slates laid one by one. Where a course is
// finer than a pixel it melts into the mean of its paint instead of breaking into rings.
const paintedCourses = paint.clone()
paintedCourses.userData.coursed = { tall: 0.12, mean: 0x7f838a }
// A name beginning 'indoors' is smooth plaster or cloth in a room, which no
// weather has touched, so it keeps its paint as it is.
const paintedRoom = new T.MeshStandardMaterial({ roughness: 0.92, vertexColors: true })
paintedRoom.userData.smooth = true
// 'indoors walls' and 'indoors ceiling' are plain plaster, 'glazed floor' is polished stone.
// See roomFinish.ts for what they get.
const roomPlaster = paintedRoom.clone()
roomPlaster.userData = { room: 'plaster' }
const roomStone = new T.MeshStandardMaterial({ roughness: 0.14, vertexColors: true })
roomStone.userData.room = 'stone'
// 'indoors glasslit' is plaster round a pane of glass. The light grid is far too
// coarse for it, so its vertex alpha says how much of the pane a point sees, and
// it returns that much of the light that the pane gives.
const glasslit = new T.MeshStandardMaterial({ roughness: 0.92, vertexColors: true })
glasslit.userData.smooth = true
glasslit.onBeforeCompile = (s) => {
  s.vertexShader = s.vertexShader
    .replace('#include <common>', '#include <common>\nvarying vec3 vCast;')
    .replace('#include <begin_vertex>', '#include <begin_vertex>\nvCast = position;')
  s.fragmentShader = s.fragmentShader
    .replace(
      '#include <common>',
      `#include <common>
      varying vec3 vCast;
      float castAt(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
      float castCloud(vec3 p){
        vec3 i=floor(p),f=fract(p);f*=f*(3.-2.*f);
        return mix(mix(mix(castAt(i),castAt(i+vec3(1,0,0)),f.x),mix(castAt(i+vec3(0,1,0)),castAt(i+vec3(1,1,0)),f.x),f.y),
          mix(mix(castAt(i+vec3(0,0,1)),castAt(i+vec3(1,0,1)),f.x),mix(castAt(i+vec3(0,1,1)),castAt(i+vec3(1,1,1)),f.x),f.y),f.z);
      }`,
    )
    // Cast plaster is never one tone: soft clouds, and a grain that fades out
    // before it is finer than a pixel.
    .replace(
      '#include <color_fragment>',
      `#include <color_fragment>
      float castGrain=length(fwidth(vCast));
      diffuseColor.rgb*=1.+.1*(castCloud(vCast*9.)-.5)+.12*(castCloud(vCast*47.)-.5)*(1.-smoothstep(.006,.02,castGrain))
        +.16*(castCloud(vCast*210.)-.5)*(1.-smoothstep(.0014,.005,castGrain));`,
    )
    .replace(
      '#include <emissivemap_fragment>',
      `#include <emissivemap_fragment>
      totalEmissiveRadiance += diffuseColor.rgb*(1.-vColor.a)*vec3(${(0.5 * loftLight).toFixed(4)},${(0.44 * loftLight).toFixed(4)},${(0.33 * loftLight).toFixed(4)});
      diffuseColor.a = 1.;`,
    )
    // Ground glass scatters the day, so no ray of the sun comes whole to the plaster
    // under it. The shadow map cannot tell: the panes lie a hand's breadth behind.
    .replace(
      '#include <lights_fragment_end>',
      `#include <lights_fragment_end>
      reflectedLight.directDiffuse=vec3(0.);reflectedLight.directSpecular=vec3(0.);`,
    )
}
glasslit.customProgramCacheKey = () => 'glasslit'
const pressed = pressedGlass()
const paintedGlass = new T.MeshStandardMaterial({ roughness: 0.14, vertexColors: true })
// Panes with their dark room painted on them.
const paintedWindow = houseWindow(
  new T.MeshStandardMaterial({ roughness: 0.08, vertexColors: true }),
  'painted house glass',
)
// Silk satin: a broad sheen along every fold.
const satin = new T.MeshStandardMaterial({ roughness: 0.42, vertexColors: true })
// A name beginning 'cast' is bronze: dark, with small hard lights on it.
const paintedMetal = new T.MeshStandardMaterial({ roughness: 0.36, metalness: 0.3, vertexColors: true })
paintedMetal.userData.bankShadow = true
const pond = pondWater()
// Black lacquer shows what stands before it and next to nothing of its own, so
// its vertex paint is the strength of the mirror.
const lacquered = new T.MeshStandardMaterial({ roughness: 0.13, metalness: 0.88, vertexColors: true })
// Pressed or ground glass with the day behind it, drawn as bright as its paint.
// For the light bake it lets about half of the day through.
const paintedLight = new T.MeshBasicMaterial({ vertexColors: true })
paintedLight.userData = { sheer: true, albedo: [0.62, 0.52, 1] }
// 'lit both' is a net that shows on the street as well as in its room.
const paintedBoth = paintedLight.clone()
paintedBoth.side = T.DoubleSide
paintedBoth.userData = paintedLight.userData
const paintedLoft = paintedLight.clone()
paintedLoft.color.setScalar(loftLight)
paintedLoft.userData = paintedLight.userData
// Net before a window in the shade: no brighter than the shaded garden and the lower
// sky make it, or the eye closes and the room turns black.
const paintedNet = paintedLight.clone()
paintedNet.color.setScalar(0.4)
paintedNet.userData = paintedLight.userData
// Lamps that burn in the photographs. The trace takes them for lights, as bright as drawn.
const paintedLamp = new T.MeshBasicMaterial({ vertexColors: true })
paintedLamp.userData.lamp = true
const paintedLustre = paintedLamp.clone()
paintedLustre.color.setScalar(0.25)
paintedLustre.userData = paintedLamp.userData
// The sun's stand-in layer, shared with the bridge lamps.
const lampShadow = 11
type Bin = {
  shape: T.BufferGeometry
  ground: boolean
  finish: T.Material
  matrix: T.Matrix4[]
  colors: T.Color[]
  finishes: Finish[]
}
const bins = new Map<string, Bin>()
let root = new T.Matrix4()
let chosen: Finish | undefined
// Where a constructor currently stands, for parts drawn outside the batches.
export const placement = () => root.clone()
// Adopt a frame from a constructor that keeps its own matrices.
export function within(frame: T.Matrix4, fn: () => void) {
  const prev = root
  root = frame
  fn()
  root = prev
}
// Name the material of everything placed inside, where its colour alone
// would suggest another. For example a cream timber screen.
export const chosenFinish = () => chosen
export function finish(kind: Finish, fn: () => void) {
  const prev = chosen
  chosen = kind
  fn()
  chosen = prev
}
const obj = new T.Object3D()
const palette = new Map<number, T.Color>()
export function group(x: number, y: number, z: number, bearing: number, fn: () => void) {
  const prev = root
  root = root.clone().multiply(new T.Matrix4().makeRotationY(-bearing * rad).setPosition(x, y, z))
  fn()
  root = prev
}
// Scale everything placed inside, for a building whose fit fixes its
// proportions and another source its size. `rise` is the scale of its heights
// and `deep` that of its extent from north to south.
export function sized(scale: number, fn: () => void, rise = scale, deep = scale) {
  const prev = root
  root = root.clone().scale(new T.Vector3(scale, rise, deep))
  fn()
  root = prev
}
function place(
  key: string,
  make: () => T.BufferGeometry,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  d: number,
  color: number,
  rx = 0,
  ry = 0,
  rz = 0,
  rise = 0,
) {
  if (rx === 0 && ry === 0 && rz === 0) obj.matrix.makeScale(w, h, d).setPosition(x, y, z)
  else {
    obj.position.set(x, y, z)
    obj.scale.set(w, h, d)
    obj.rotation.set(rx, ry, rz, 'YXZ')
    obj.updateMatrix()
  }
  // A local incline keeps the cross members upright on a sloping span.
  if (rise) obj.matrix.elements[1] += rise
  const m = new T.Matrix4().multiplyMatrices(root, obj.matrix)
  const region = Math.floor((m.elements[12] + 50) / 100) + ',' + Math.floor((m.elements[14] + 50) / 100)
  const shiny = color === gold
  const id = region + key + shiny
  if (!bins.has(id)) {
    if (!paints.has(key)) {
      const before = seed
      paints.set(key, share && !share(key) ? blank : make())
      if (seed !== before) seeded.add(key)
      else if (key.startsWith('relief:')) recordRelief(key.slice(7), paints.get(key)!)
    }
    bins.set(id, {
      shape: paints.get(key)!,
      ground: key.startsWith('ground'),
      finish:
        key === 'pane'
          ? glazing
          : key === 'quay' || key.startsWith('quay:')
            ? quay
            : key === 'flag' || key.startsWith('relief:flag-')
              ? flags
              : shiny
                ? metal
                : base,
      matrix: [],
      colors: [],
      finishes: [],
    })
  }
  const bin = bins.get(id)!
  bin.matrix.push(m)
  let tone = palette.get(color)
  if (!tone) {
    tone = new T.Color(color)
    palette.set(color, tone)
  }
  bin.colors.push(tone)
  bin.finishes.push(chosen ?? classify(color))
}
// A sculpted part uses the centre defined by its geometry.
export function relief(
  key: string,
  make: () => T.BufferGeometry,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  d: number,
  c: number,
  bearing = 0,
  rise = 0,
) {
  place('relief:' + key, make, x, y, z, w, h, d, c, 0, -bearing * rad, 0, rise)
}
// All helpers below take elevation of base, not centre.
export function box(
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  d: number,
  c: number,
  ry = 0,
  rx = 0,
  rz = 0,
) {
  place('b', () => new T.BoxGeometry(), x, y + h / 2, z, w, h, d, c, rx, -ry * rad, rz)
}
export function backedPane(
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  d: number,
  color: number,
) {
  place('pane', () => new T.BoxGeometry(), x, y + h / 2, z, w, h, d, color)
}
// Coursed embankment walls. See backdrop/quayStone.ts.
export function quayBox(
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  d: number,
  c: number,
  ry = 0,
) {
  place('quay', () => new T.BoxGeometry(), x, y + h / 2, z, w, h, d, c, 0, -ry * rad)
}
// Quay stone of any other shape, in the axes of the current group.
export function quayForm(name: string, make: () => T.BufferGeometry, c: number) {
  place('quay:' + name, make, 0, 0, 0, 1, 1, 1, c)
}
// One stone of a pavement. Leave a few millimetres between neighbours. A
// relief whose name begins 'flag-' is drawn in the same stone.
export function flagstone(
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  d: number,
  c: number,
  ry = 0,
  // Fall along its length, in radians.
  fall = 0,
) {
  place('flag', slabForm, x, y + h / 2, z, w, h, d, c, 0, -ry * rad, fall)
}
export function groundBox(x: number, y: number, z: number, w: number, h: number, d: number, c: number) {
  place('ground', () => new T.BoxGeometry(), x, y + h / 2, z, w, h, d, c)
}
// Only the upper face of such ground. Pieces may lap over each other without
// the side of one showing as a pale line on the next.
export function groundSheet(x: number, y: number, z: number, w: number, d: number, c: number) {
  place('groundSheet', () => new T.PlaneGeometry().rotateX(-Math.PI / 2), x, y, z, w, 1, d, c)
}
// Ground that is not flat, in the axes of the current group.
export function groundForm(name: string, make: () => T.BufferGeometry, c: number) {
  place('ground:' + name, make, 0, 0, 0, 1, 1, 1, c)
}
export function drum(
  x: number,
  y: number,
  z: number,
  r: number,
  h: number,
  c: number,
  sides = 12,
  taper = 1,
) {
  place(
    'd' + sides + ':' + taper,
    () => new T.CylinderGeometry(taper, 1, 1, sides),
    x,
    y + h / 2,
    z,
    r,
    h,
    r,
    c,
    0,
    Math.PI / sides,
  )
}
// A drum whose sides stay flat, with a crisp edge between them.
export function prism(
  x: number,
  y: number,
  z: number,
  r: number,
  h: number,
  c: number,
  sides = 8,
  taper = 1,
) {
  const shape = () => {
    const g = new T.CylinderGeometry(taper, 1, 1, sides).toNonIndexed()
    g.computeVertexNormals()
    return g
  }
  place('f' + sides + ':' + taper, shape, x, y + h / 2, z, r, h, r, c, 0, Math.PI / sides)
}
export function oval(
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  d: number,
  c: number,
  rz = 0,
  rx = 0,
) {
  place('o', () => new T.SphereGeometry(0.5, 12, 8), x, y + h / 2, z, w, h, d, c, rx, 0, rz)
}
export function clump(x: number, y: number, z: number, w: number, h: number, d: number, c: number) {
  place('t', () => new T.DodecahedronGeometry(0.5, 0), x, y + h / 2, z, w, h, d, c, rnd(), rnd(), rnd())
}
export function beam(
  x: number,
  y: number,
  z: number,
  X: number,
  Y: number,
  Z: number,
  w: number,
  d: number,
  c: number,
) {
  const dx = X - x,
    dy = Y - y,
    dz = Z - z
  place(
    'b',
    () => new T.BoxGeometry(),
    (x + X) / 2,
    (y + Y) / 2,
    (z + Z) / 2,
    w,
    Math.hypot(dx, dy, dz),
    d,
    c,
    Math.atan2(Math.hypot(dx, dz), dy),
    Math.atan2(dx, dz),
  )
}
// Build a share of the reliefs that fn places, without a scene. Returns each
// new shape with the size it is drawn at, which its distance tiers depend on.
export function harvest(mine: (key: string) => boolean, fn: () => void) {
  share = mine
  try {
    fn()
    const sizes = new Map<T.BufferGeometry, T.Vector3>()
    const scale = new T.Vector3()
    for (const bin of bins.values()) {
      if (!tiered(bin)) continue
      const size = sizes.get(bin.shape) ?? new T.Vector3()
      for (const m of bin.matrix) size.max(scale.setFromMatrixScale(m))
      sizes.set(bin.shape, size)
    }
    return [...paints]
      .filter(([key, shape]) => key.startsWith('relief:') && shape !== blank && !seeded.has(key))
      .map(([key, shape]) => ({
        key: key.slice(7),
        shape,
        size: sizes.get(shape),
      }))
  } finally {
    share = undefined
    // The shapes are about to leave this thread. A later share starts afresh.
    for (const key of paints.keys())
      if (key.startsWith('relief:') || paints.get(key) === blank) paints.delete(key)
    bins.clear()
    palette.clear()
  }
}
const tiered = ({ finish, shape: g }: Bin) =>
  finish === base && g.hasAttribute('color') && !g.hasAttribute('uv') && !!g.index
// Lamps and sculpture recur in many reflection passes. The smaller
// targets only need the low-frequency silhouette. Share the instance buffers.
export const closeCity = 8,
  reflectedCity = 9,
  // Leaves and boughs as they are, for the mirrors in glass. The visitor sees them on `closeCity`.
  leavesInGlass = 12,
  // Trees and beds as rough masses, for the river, whose waves break up what they mirror, and for
  // pictures that are blurred anyway.
  roughPlants = 14,
  // Houses and trees of the city as the sun sees them: always whole, whatever
  // the eye has put away.
  cityShade = 23
const distantOval = new T.SphereGeometry(0.5, 7, 5)
export const flush = (scene: T.Scene, ground: T.Material) => atOnce(flushing(scene, ground))
export function* flushing(scene: T.Scene, ground: T.Material) {
  const bounds = staticBatches()
  // Painted forms are pooled over the whole ground and drawn by distance.
  // Forms with a chart or a name of their own are finished in district.ts.
  const pools = new Map<T.BufferGeometry, Bin>()
  for (const [id, bin] of bins) {
    const g = bin.shape
    if (!tiered(bin)) continue
    const pool = pools.get(g)
    if (pool) {
      pool.matrix.push(...bin.matrix)
      pool.colors.push(...bin.colors)
    } else pools.set(g, bin)
    bins.delete(id)
  }
  if (pools.size) {
    const tiers = new Tiers(closeCity)
    for (const { shape, matrix, colors } of pools.values()) {
      yield
      if (shape.name.startsWith('glazed-water') && !shape.name.includes('leaves'))
        for (const place of matrix) {
          const stirred = basinAt(place.elements[12], place.elements[14])
          addWater(
            shape,
            place,
            shape.name.includes('pillar'),
            false,
            0,
            undefined,
            false,
            false,
            stirred,
          )
        }
      const material =
        shape.name === 'glazed lacquer'
          ? lacquered
          : shape.name.startsWith('glazed-water')
            ? pond
            : shape.name.startsWith('glazed window')
              ? paintedWindow
              : shape.name === 'glazed floor'
                ? roomStone
                : shape.name === 'glazed press'
                  ? pressed
                  : shape.name === 'satin'
                    ? satin
                    : shape.name.startsWith('glazed')
                      ? paintedGlass
                      : shape.name.startsWith('cast')
                        ? paintedMetal
                        : shape.name.startsWith('jointed')
                          ? paintedJoints
                          : shape.name.startsWith('coursed')
                            ? paintedCourses
                            : shape.name === 'lit ceiling'
                              ? paintedLoft
                              : shape.name === 'lit both'
                                ? paintedBoth
                                : ['lit net', 'lit high net'].includes(shape.name)
                                  ? paintedNet
                                  : shape.name === 'lit crystal'
                                    ? paintedLustre
                                    : ['lit shades', 'lit pleats'].includes(shape.name)
                                      ? paintedLamp
                                      : shape.name.startsWith('lit')
                                        ? paintedLight
                                        : shape.name.startsWith('indoors glasslit')
                                          ? glasslit
                                          : ['indoors walls', 'indoors ceiling'].includes(shape.name)
                                            ? roomPlaster
                                            : shape.name.startsWith('indoors')
                                              ? paintedRoom
                                              : paint
      tiers.pool(scene, shape, material, matrix, colors, lampShadow, reflectedCity)
    }
    scene.add(tiers)
  }
  for (const bin of bins.values()) {
    yield
    const mesh = new T.InstancedMesh(bin.shape, bin.ground ? ground : bin.finish, bin.matrix.length)
    // A local diffuse field needs its own program even when the finish is shared.
    if (bin.shape.hasAttribute('skyDiffuse')) mesh.material = bin.finish.clone()
    if (own.has(bin.finish)) mesh.userData.customFinish = true
    bin.matrix.forEach((m, i) => {
      mesh.setMatrixAt(i, m)
      const color = bin.colors[i]
      mesh.setColorAt(i, color)
      if (!own.has(bin.finish) && !bin.ground)
        mesh.instanceColor!.setX(i, tag(color.r, bin.finishes[i], bin.shape instanceof T.BoxGeometry))
    })
    bounds(mesh)
    mesh.castShadow = true
    mesh.receiveShadow = true
    // Cloth behind a window, which shades nothing and lets the day through.
    if (bin.shape.name.endsWith(' sheer')) mesh.userData.sheer = true
    if (bin.shape === paints.get('o')) {
      const small = new T.InstancedMesh(distantOval, mesh.material, mesh.count)
      small.instanceMatrix = mesh.instanceMatrix
      small.instanceColor = mesh.instanceColor
      small.receiveShadow = true
      mesh.layers.set(closeCity)
      small.layers.set(reflectedCity)
      bounds(small)
      scene.add(small)
    }
    scene.add(mesh)
  }
  bins.clear()
  palette.clear()
}
