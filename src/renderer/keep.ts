// Pictures held at the size they are seen. A picture of 2048 pixels takes 22 MB on
// the card, and most of the fair is too far away to show a tenth of it. So a
// picture lets go of the sizes that no pixel of the screen can use, and gets them
// back before they are needed. The card would not have read the missing sizes, so
// what it draws stays the same.
//
// Large pictures also arrive that way: first a small version, and the full one from
// here, those in view first. Nothing needs to be told which pictures those are.
import { halvedBeside } from './halvedBeside.ts'
import type { Plain } from './halved.ts'
import { atOnce as inOneGo } from '../marquetry/turns.ts'
import * as T from 'three'
import { boxRound, plainNumbers } from '../geometry/numbers.ts'
import { isEmptied, toldOf } from '../marquetry/apart.ts'
import { makeRoom } from './emptyRoom.ts'
import type { Wanted } from '../marquetry/queue.ts'
import { inTurn } from './inTurn.ts'
import { carrier, portion, type Load } from './parts.ts'
import { forgetTexts, reads, slots } from './reads.ts'
import { again, few } from '../loading/arrive.ts'
import type { Card, Lay } from '../marquetry/gl.ts'
import { blocksOf, hasBlocks, putBlocks } from './keptBlocks.ts'
import {
  askedFirst,
  betweenOf,
  cameFrom,
  decoded,
  frameBegins,
  full,
  halvedFirst,
  nameOf,
  opened,
  originOf,
  packed,
  eyeRests,
  roomInFrame,
  roomToSend,
  sizeUpTo,
  starting,
  takeRoom,
} from './pictures.ts'

/**
 * Something a picture hangs on, and how often its width and height fit in a metre
 * where it is stretched most. `more` is the same for the denser side of the two.
 */
export type Place = { box: T.Box3; across: number; up: number; more: number }
type Kept = {
  maps: Set<T.Texture>
  places: Place[]
  width: number
  height: number
  /** How often the picture is halved now, and how often it may be. */
  level: number
  most: number
  /**
   * How many metres wide it hangs at most. Goods in a shop take a single tone from ten dots of a picture, spread
   * over all of them as if it were a mile wide, and would ask for more dots of it from the other bank.
   */
  widest?: number
  /** How long a stretch of the picture the card may read for one pixel. */
  slant: number
  /** Whether something reads it in a way that cannot be told. Then it stays whole. */
  whole: boolean
  /** What was last found out about how sharp it has to be. */
  judged?: Judged
  /** What reads it: `slope` for the light alone, or something else too. */
  read?: 'slope' | 'more'
  /** What it hangs on, until its spots are known or the first view is there. */
  on: Set<T.Mesh>
  /** Where that is, for one whose size can't be judged. */
  spots?: number[]
  /** The size it can have for whoever comes close. Nothing, once it is measured by that, or if there is none. */
  larger?: Larger | null
  /** How often it is halved for all others. */
  usual: number
}
type Larger = Size & { judged?: Judged; cut: number }
/** The coarsest size up to `level` whose sides are whole blocks of four: a packed picture can't begin at others. */
export function wholeBlocks(width: number, height: number, level: number) {
  while (level > 0 && ((width >> level) % 4 || (height >> level) % 4)) level--
  return level
}
/** `held` says how often what came was halved before. */
type Job = { kept: Kept; level: number; load?: Load } & (
  { image: ImageBitmap | Plain; held: number } | { lay: Lay }
)

/** How fine a picture lies on a shape, a stretch of triangles at a time. */
export function stretches(g: T.BufferGeometry, channel: string, long = 512): Place[] | undefined {
  const at = g.attributes.position,
    uv = g.attributes[channel]
  if (!at || !uv) return
  if ([at, uv, g.index].some((a) => a instanceof T.BufferAttribute && isEmptied(a))) {
    const told = toldOf(at, g.index, uv) as number[] | undefined
    return told && fromNumbers(told)
  }
  const index = g.index?.array
  const count = Math.floor((g.index ?? at).count / 3)
  const list: Place[] = []
  // Where a corner lies, and which part of the picture it shows. Three asks for each number
  // how it is kept, which takes far longer than the sums.
  const placed = plainNumbers(at),
    shown = plainNumbers(uv)
  const reads = (a: typeof at, plain: typeof placed) =>
    plain?.step === 1
      ? (i: number, k: number) => plain.array[i * plain.size + k]
      : (i: number, k: number) => a.getComponent(i, k)
  const place = reads(at, placed),
    show = reads(uv, shown)
  // Of every triangle its size and how fine the picture lies across and up, `many` so far.
  const found = new Float64Array(3 * Math.min(long, count))
  for (let start = 0; start < count; start += long) {
    const box = new T.Box3()
    let many = 0,
      largest = 0
    const end = Math.min(count, start + long)
    const corners = new Uint32Array(3 * (end - start))
    for (let i = 0; i < corners.length; i++) corners[i] = index ? index[3 * start + i] : 3 * start + i
    boxRound(box, at, corners)
    for (let i = 0; i < corners.length; i += 3) {
      const p = corners[i],
        q = corners[i + 1],
        r = corners[i + 2]
      const x = place(p, 0),
        y = place(p, 1),
        z = place(p, 2)
      const bx = place(q, 0) - x,
        by = place(q, 1) - y,
        bz = place(q, 2) - z
      const cx = place(r, 0) - x,
        cy = place(r, 1) - y,
        cz = place(r, 2) - z
      const nx = by * cz - bz * cy,
        ny = bz * cx - bx * cz,
        nz = bx * cy - by * cx
      const area = Math.sqrt(nx * nx + ny * ny + nz * nz)
      if (!area) continue
      largest = Math.max(largest, area)
      found[many] = area
      for (let k = 0; k < 2; k++) {
        const from = show(p, k)
        const s = show(q, k) - from,
          t = from - show(r, k)
        const dx = cx * s + bx * t,
          dy = cy * s + by * t,
          dz = cz * s + bz * t
        found[many + 1 + k] = Math.sqrt(dx * dx + dy * dy + dz * dz) / area
      }
      many += 3
    }
    let across = Infinity,
      up = Infinity,
      more = Infinity,
      any = false,
      dotted = false
    for (let i = 0; i < many; i += 3) {
      // Slivers show nothing.
      if (!(found[i] > 1e-4 * largest)) continue
      // One that shows a single dot of the picture all over says nothing about how fine its
      // neighbours have to be. As a picture drawn endlessly wide it kept that whole from anywhere.
      if (!(Math.max(found[i + 1], found[i + 2]) > 1e-6)) {
        dotted = true
        continue
      }
      any = true
      across = Math.min(across, found[i + 1])
      up = Math.min(up, found[i + 2])
      more = Math.min(more, Math.max(found[i + 1], found[i + 2]))
    }
    if (any) list.push({ box, across, up, more })
    // Where nothing else hangs, nobody knows what lies round that dot, and the picture stays whole.
    else if (dotted) list.push({ box, across: 0, up: 0, more: 0 })
  }
  return list
}

// As plain numbers, for shapes that come without their own. All visitors wait for these, a million of
// them, so they have few digits: the box up to a hundredth of its length larger, the picture up to a
// hundredth wider apart. Both ways a picture may come a little finer than it has to, and never coarser.
export const toNumbers = (list: Place[]) =>
  list.flatMap(({ box: { min, max }, across, up, more }) => {
    const long = Math.max(max.x - min.x, max.y - min.y, max.z - min.z)
    return [
      ...min.toArray().map((n) => inSteps(n, long, Math.floor)),
      ...max.toArray().map((n) => inSteps(n, long, Math.ceil)),
      ...[across, up, more].map((n) => inSteps(n, n, Math.floor)),
    ]
  })
/** Rounded one way, to a power of ten that is at most a hundredth of `size`. */
function inSteps(n: number, size: number, round: (n: number) => number) {
  if (!(size > 0 && size < Infinity)) return +n.toPrecision(7)
  const digits = 2 - Math.floor(Math.log10(size))
  // What a product is off by in its last digits doesn't count as a step, and as text a tenth stays short.
  return +`${round(+(n * 10 ** digits).toPrecision(12))}e${-digits}`
}
function fromNumbers(told: number[]) {
  const list: Place[] = []
  for (let i = 0; i < told.length; i += 9) {
    const [across, up, more] = told.slice(i + 6)
    const [min, max] = [0, 3].map((k) => new T.Vector3().fromArray(told, i + k))
    list.push({ box: new T.Box3(min, max), across, up, more })
  }
  return list
}

type Size = Pick<Kept, 'places' | 'width' | 'height' | 'most' | 'slant' | 'widest'>
/** How often it may be halved, for which eyes, and how far each of them may go until that changes. */
type Judged = Omit<Size, 'places'> & {
  many: number
  eyes: T.Vector3[]
  focal: number
  level: number
  free: number
}
/** How far the eyes of the last answer of `levelFor` may go, in metres, with the same answer. */
let free = 0
/** How often a picture may be halved before a pixel of the screen misses something. */
export function levelFor(
  { places, width, height, most, slant, widest }: Size,
  eyes: T.Vector3[],
  focal: number,
  ahead = 0,
) {
  free = Infinity
  if (most <= 0) return most
  // This runs for thousands of places in every picture, so it goes by plain numbers, and works
  // out the level once, for the place where the dots lie widest apart.
  let least = Infinity,
    // Of the place that decides, and of the one where a step of the eye changes most.
    its = 1,
    finest = 0
  for (let i = 0; i < places.length; i++) {
    const {
      box: { min, max },
      across,
      up,
      more,
    } = places[i]
    // The card goes by the denser side, or with slanted reading by the other one.
    const fine = Math.max(
      Math.min(across * width, up * height),
      (more * Math.min(width, height)) / slant,
      widest ? Math.max(width, height) / widest : 0,
    )
    if (fine > finest) finest = fine
    for (let k = 0; k < eyes.length; k++) {
      const { x, y, z } = eyes[k]
      const a = x < min.x ? min.x - x : x > max.x ? x - max.x : 0,
        b = y < min.y ? min.y - y : y > max.y ? y - max.y : 0,
        c = z < min.z ? min.z - z : z > max.z ? z - max.z : 0
      const away = Math.max(0.3, Math.sqrt(a * a + b * b + c * c) - ahead)
      const one = (fine * away) / focal
      if (one < least) [least, its] = [one, fine]
    }
    if (least < 2) {
      free = ((2 - least) * focal) / its
      return 0
    }
  }
  const level = Math.min(most, Math.floor(Math.log2(least)))
  if (finest)
    free = Math.min(
      ((least - 2 ** level) * focal) / finest,
      level < most ? ((2 ** (level + 1) - least) * focal) / its : Infinity,
    )
  return level
}
/**
 * The same for a picture that was asked about before. Most of them hang so far away that a few
 * metres change nothing, and asking all of them anew held up one picture in six.
 */
export function levelAgain(
  kept: Size & { judged?: Judged },
  eyes: T.Vector3[],
  focal: number,
  ahead: number,
) {
  const { places, width, height, most, slant, judged: was } = kept
  if (
    was &&
    was.focal === focal &&
    was.many === places.length &&
    was.width === width &&
    was.height === height &&
    was.most === most &&
    was.slant === slant &&
    was.eyes.length === eyes.length &&
    // A hair less, as the numbers are rounded.
    eyes.every((eye, i) => eye.distanceTo(was.eyes[i]) < 0.999 * was.free - 0.001)
  )
    return was.level
  const level = levelFor(kept, eyes, focal, ahead)
  kept.judged = {
    ...{ many: places.length, width, height, most, slant, focal, level, free },
    eyes: eyes.map((eye) => eye.clone()),
  }
  return level
}

const one = new T.Matrix4()
const side = new T.Vector3()
// Half of what the widest window shows across, and ten degrees more.
const widest = Math.PI / 3
function* placesOf(mesh: T.Mesh, shape: Place[]): Generator<Place> {
  const { matrixWorld } = mesh
  const at = ({ box, across, up, more }: Place, matrix: T.Matrix4) => {
    const s = new T.Vector3().setFromMatrixScale(matrix)
    // A copy without a size is not there.
    if (Math.min(s.x, s.y, s.z) < 1e-6) return
    const by = 1 / Math.max(s.x, s.y, s.z)
    return { box: box.clone().applyMatrix4(matrix), across: across * by, up: up * by, more: more * by }
  }
  if (!(mesh instanceof T.InstancedMesh)) {
    for (const stretch of shape) {
      const place = at(stretch, matrixWorld)
      if (place) yield place
    }
    return
  }
  const whole = shape.reduce(together, undefined)
  if (!whole) return
  // Neighbours are taken together.
  let held: Place | undefined
  const { array } = mesh.instanceMatrix
  const count = Math.min(mesh.count, array.length / 16)
  for (let i = 0; i < count; i++) {
    const place = at(whole, one.fromArray(array, i * 16).premultiply(matrixWorld))
    if (place) held = together(held, place)
    if (held && (i % 8 === 7 || i === count - 1)) {
      yield held
      held = undefined
    }
  }
}
const together = (a: Place | undefined, b: Place): Place => ({
  box: b.box.clone().union(a?.box ?? b.box),
  across: Math.min(a?.across ?? Infinity, b.across),
  up: Math.min(a?.up ?? Infinity, b.up),
  more: Math.min(a?.more ?? Infinity, b.more),
})

/**
 * With `lasting` each picture gets all its dots for good: what the first view needs before that (`open`), all
 * others one after the other behind it, and then nothing changes on the card any more, wherever the eye goes.
 * Only where they all fit there at once. With `close` a picture may have more dots than that, `most` at its
 * longer side, for as long as somebody is so close that it would look blurred, and until `room` is full of such.
 */
export function keepPictures(
  renderer: T.WebGLRenderer,
  room = 350e6,
  lasting = false,
  close?: { most: number; room: number },
) {
  const gl = renderer.getContext() as WebGL2RenderingContext
  const { state, properties } = renderer
  const parts = carrier(renderer)
  const { blocks } = (gl.getExtension('MARQUETRY_card') as Card | null) ?? {}
  const found = new Map<T.Texture['source'], Kept>()
  const known = new WeakSet<T.Material>()
  function hang(kept: Kept, mesh: T.Mesh) {
    kept.on.add(mesh)
    kept.spots = undefined
  }
  const keptOf = (map: T.Texture) => {
    let kept = found.get(map.source)
    if (!kept) {
      kept = {
        maps: new Set(),
        places: [],
        width: 0,
        height: 0,
        level: 0,
        most: 0,
        slant: 1,
        whole: false,
        usual: 0,
        on: new Set(),
      }
      found.set(map.source, kept)
    }
    kept.maps.add(map)
    return kept
  }

  /** Find out where each picture hangs. The shapes must still be there. */
  function* looking(root: T.Object3D) {
    const shapes = new Map<string, Place[] | undefined>()
    const meshes: T.Mesh[] = []
    root.traverse((o) => {
      if (o instanceof T.Mesh) meshes.push(o)
    })
    for (const mesh of meshes) {
      yield
      const filled = mesh instanceof T.InstancedMesh && mesh.instanceMatrix.usage !== T.StaticDrawUsage
      const material = mesh.material as T.MeshStandardMaterial | T.Material[]
      if (Array.isArray(material)) {
        for (const one of material) leave(one, mesh)
        continue
      }
      known.add(material)
      const told = reads(material)
      // Leaves let light through by the same picture, in ways of their own.
      const odd = filled || !mesh.frustumCulled || material.alphaTest > 0 || !!mesh.customDepthMaterial
      const all = [...told.others, ...slots.map((slot) => [material[slot], slot] as const)]
      for (const [map, name] of all) {
        if (!map) continue
        const kept = keptOf(map)
        kept.read = name === 'normalMap' && kept.read !== 'more' ? 'slope' : 'more'
        hang(kept, mesh)
        // One without an image waits for its picture (`takeOver`).
        const known = name && !kept.whole && !odd && (originOf(map) || !map.image)
        const list = known ? told.how(name) : undefined
        if (!list) {
          kept.whole = true
          continue
        }
        for (const { by, times } of list) {
          const guide = material[by] ?? map
          const channel = guide.channel ? 'uv' + guide.channel : 'uv'
          const key = mesh.geometry.uuid + channel
          if (!shapes.has(key)) shapes.set(key, stretches(mesh.geometry, channel))
          const dense = shapes.get(key)
          if (!dense) {
            kept.whole = true
            break
          }
          if (guide.matrixAutoUpdate) guide.updateMatrix()
          const [a, turned, , askew, b] = guide.matrix.elements.map((n) => Math.abs(n * times))
          if (turned > 1e-6 || askew > 1e-6) kept.whole = true
          const laid = dense.map(({ box, across, up, more }) => ({
            box,
            across: a * across,
            up: b * up,
            more: Math.min(a, b) * more,
          }))
          kept.places.push(...placesOf(mesh, laid))
        }
      }
    }
    forgetTexts()
  }
  // Keep the pictures of a finish whole.
  function leave(material: T.Material, mesh?: T.Mesh) {
    if (known.has(material) && !mesh) return
    known.add(material)
    const { others } = reads(material)
    const own = slots.map((slot) => (material as T.MeshStandardMaterial)[slot])
    const { normalMap } = material as T.MeshStandardMaterial
    for (const map of [...others.keys(), ...own]) {
      if (!map) continue
      const kept = keptOf(map)
      kept.whole = true
      kept.read = map === normalMap && !others.has(map) && kept.read !== 'more' ? 'slope' : 'more'
      if (mesh) hang(kept, mesh)
    }
  }

  const cardOf = (map: T.Texture) =>
    (properties.get(map) as { __webglTexture?: WebGLTexture }).__webglTexture
  const formatOf = (map: T.Texture) => (map.colorSpace === T.SRGBColorSpace ? gl.SRGB8_ALPHA8 : gl.RGBA8)
  // Pictures that are on the card, all their sizes included.
  const ready = new Set<Kept>()
  const usual = (map: T.Texture) =>
    map.format === T.RGBAFormat &&
    map.type === T.UnsignedByteType &&
    map.generateMipmaps &&
    !map.mipmaps?.length &&
    !map.internalFormat &&
    !map.premultiplyAlpha &&
    map.minFilter === T.LinearMipmapLinearFilter
  // Fill in how large a picture is and how far it may be halved.
  function measure(kept: Kept) {
    const maps = [...kept.maps]
    const { width, height, level } = originOf(maps[0])!
    // Nothing smaller than 64 pixels. It would save nothing.
    const most = Math.max(0, Math.floor(Math.log2(Math.max(width, height) / 64)))
    const slant = Math.max(...maps.map((map) => map.anisotropy))
    Object.assign(kept, { width, height, level, most, slant })
  }
  function arrivals() {
    for (const kept of found.values()) {
      if (kept.whole || ready.has(kept)) continue
      const maps = [...kept.maps]
      if (starting.has(maps[0].source) || growing.has(maps[0].source)) continue
      if (!maps.every((map) => cardOf(map) && !map.onUpdate && originOf(map)?.width)) continue
      if (!maps.every(usual)) kept.whole = true
      else {
        measure(kept)
        ready.add(kept)
      }
    }
  }

  // Somebody may walk before all pictures of the first view are there. Then the rest go to the
  // card a part a frame, as all later ones do.
  let walked = false
  let unlock = () => {}
  const door = new Promise<void>((done) => (unlock = done))
  // What hung beside or behind the first view. Whoever turns to one of them waits no longer.
  const outside = new Set<Kept>()
  // Pictures that came small and are being fetched in full.
  type Comes = {
    /** Its file, while that is on its way in the line of the page (queue.ts), and how much it was missed last. */
    wanted?: Wanted
    by?: number
    /** What came, or nothing if it lies here in blocks. */
    file?: Blob
    here?: boolean
  }
  const growing = new Map<T.Texture['source'], Comes & { map: T.Texture }>()
  // How much a picture is missed, in the measure of the line: twice as much with each time that it is halved too
  // often. What is in view goes first, then what is where a flight ends. One that is out of reach comes once
  // nothing else does, or waits until it is not.
  const inSight = 30,
    landing = 20,
    around = 0.1,
    someday = 0.05
  const wantedBy = (source: T.Texture['source']) => {
    const kept = found.get(source)
    if (!kept || kept.whole || !kept.width) return someday
    const lack = kept.level - levelFor(kept, [eye, soon], near * Math.SQRT2, 5)
    const there = ahead ? kept.level - levelFor(kept, [ahead], near * Math.SQRT2, 5) : 0
    if (lack <= 0 && there <= 0) return lasting ? someday : undefined
    if (lack > 0 && kept.places.some(({ box }) => view.intersectsBox(box))) return inSight * 2 ** lack
    return there > 0 ? landing * 2 ** there : around * 2 ** lack
  }
  const back = (source: T.Texture['source']) => {
    const { map, wanted } = growing.get(source)!
    growing.delete(source)
    wanted?.drop()
    starting.set(source, { map, since: performance.now() })
  }
  // Only so many are unpacked and sent at a time, of those whose files are here.
  const hands = inTurn<T.Texture['source']>(12, wantedBy, back)
  /** Has the file of a picture come, unless what it holds lies here in blocks since an earlier visit. */
  async function bring(map: T.Texture, by: number, one: Comes) {
    const which = kindOf([...(found.get(map.source)?.maps ?? [map])])
    one.by = by
    if (!which || !(await hasBlocks(which)))
      one.file = await full(originOf(map)!.url, one.by, (wanted) => (one.wanted = wanted))
    one.wanted = undefined
    one.here = true
  }
  const rank = (one: Comes, by: number) => {
    if (one.by === by) return
    one.by = by
    one.wanted?.rank(by)
  }
  // An unpacked picture of 2048 pixels takes 16 MB. A hundred can come at once, so only a
  // few are unpacked: behind the poster, and later one that is sent and those that are next.
  const behindPoster = few(8),
    later = few(4)
  // One picture is sent to its end before the next, so that few are on the card twice.
  const alone = few(1)
  // As many bytes in blocks as a frame sends of a picture that comes the usual way.
  const aFrame = 4 * portion
  // The size to unpack a picture to, where that isn't the one in its file.
  const sizeIn = (map: T.Texture) => {
    const { width, height, cut } = originOf(map)!
    return cut ? { width, height } : undefined
  }
  // Put the full picture where the small one is, on the card or still on its way there.
  // It goes to the card at once, and a part a frame when visitors look. If it waited
  // for the first thing that draws it, all pictures of a place would go in the frame in
  // which a visitor first comes there.
  async function grow(map: T.Texture, opening: boolean, came?: Blob) {
    const { url, flip } = originOf(map)!
    const known = blocks && (await blocksFor([...(found.get(map.source)?.maps ?? [map])]))
    if (known instanceof Uint8Array && (await layInstead(map, known, opening && !walked))) return
    const file = came ?? (await full(url).catch(() => packed(url)))
    const hidden = opening && !walked
    await (hidden ? behindPoster : later)(async () =>
      replace(map, await again(() => decoded(file, flip, sizeIn(map))), hidden),
    )
    if (known === 'no') for (const one of found.get(map.source)?.maps ?? [map]) never(one)
  }
  // Pictures that were packed on an earlier visit. One that is read both as colour and as
  // numbers comes the usual way.
  const kindOf = (maps: T.Texture[]) => {
    const kinds = new Set(maps.map(formatOf))
    const { url, flip, width, height, cut } = originOf(maps[0])!
    if (!blocks || kinds.size > 1 || !maps.every(usual) || !width) return
    return { url, flip, width, height, cut, colour: kinds.has(gl.SRGB8_ALPHA8) }
  }
  async function blocksFor(maps: T.Texture[]) {
    const which = kindOf(maps)
    return which && blocksOf(which)
  }
  const never = (map: T.Texture) => {
    const card = cardOf(map)
    if (card) blocks?.never(card)
  }
  const keptOn = (card: WebGLTexture) =>
    [...found.values()].find(({ maps }) => [...maps].some((map) => cardOf(map) === card))
  blocks?.kept(
    (card, w, h, read) => {
      const maps = [...(keptOn(card)?.maps ?? [])]
      const which = maps[0] && originOf(maps[0]) && kindOf(maps)
      // Smaller versions are cut from the full one when they are needed.
      if (which?.width !== w || which.height !== h) return
      if (read) void read().then((blocks) => putBlocks(which, blocks))
      else putBlocks(which, 'no')
    },
    (card) => keptOn(card)?.read === 'slope',
  )
  // As `replace`, but the picture comes in blocks. What three.js holds stays the same.
  async function layInstead(map: T.Texture, bytes: Uint8Array<ArrayBuffer>, opening: boolean) {
    const hung = () => [...(found.get(map.source)?.maps ?? [map])]
    const { url, flip, width, height, cut, colour } = kindOf(hung())!
    const { level } = originOf(map)!
    // The small version goes first if it is still on its way. The blocks take its place.
    const small = map.source.data as ImageBitmap
    const cardNow = () => {
      const maps = hung()
      const late = maps.filter((one) => !cardOf(one) || one.onUpdate)
      if (late.length) {
        if (!small.width) return
        for (const one of late) one.onUpdate = null
        for (const one of late) renderer.initTexture(one)
      }
      return kindOf(maps)?.colour === colour ? oneCard(maps) : undefined
    }
    const card = cardNow()
    if (!card) return false
    const lay = blocks!.lay(bytes, width, height, colour)
    if (opening) {
      await roomToSend(bytes.length)
      lay.step(Infinity)
    } else
      await alone(async () => {
        do await roomInFrame(Math.min(aFrame, bytes.length))
        while (!lay.step(aFrame))
      })
    // Another use may have come meanwhile, for which there are no blocks.
    if (cardNow() !== card) {
      lay.end()
      return false
    }
    small.close()
    lay.place(card)
    cameFrom(map, url, flip, { width, height, cut })
    if (!opening) soften(card, level)
    globalThis.dispatchEvent?.(new Event('picture'))
    return true
  }
  // What a picture is on the card, if all its uses share it.
  const oneCard = (maps: Iterable<T.Texture>) => {
    const [card, ...more] = new Set([...maps].map(cardOf))
    return more.length ? undefined : card
  }
  async function replace(map: T.Texture, image: ImageBitmap, opening: boolean) {
    const { source } = map
    const { url, flip, level, cut } = originOf(map)!
    // A closed picture has no size any more.
    const { width, height } = image
    const hung = () => [...(found.get(source)?.maps ?? [map])]
    const loads = new Map<number, Load>()
    if (!opening && (lasting || width * height > portion) && hung().every(usual))
      await alone(async () => {
        for (const format of new Set(hung().map(formatOf))) {
          await roomInFrame(aFrame)
          const load = parts.start(image, format === gl.SRGB8_ALPHA8)
          loads.set(format, load)
          while (!parts.send(load)) await roomInFrame(aFrame)
        }
      })
    else if (!opening) await roomInFrame(4 * width * height * new Set(hung().map(formatOf)).size)
    else await roomToSend(4 * width * height * new Set(hung().map(formatOf)).size)
    const maps = hung()
    // Another use may have come meanwhile, of a kind that was not sent.
    const sent = loads.size > 0 && maps.every((one) => usual(one) && loads.has(formatOf(one)))
    const small = source.data as ImageBitmap
    const there = new Map(maps.map((one) => [one.onUpdate ? undefined : cardOf(one), formatOf(one)]))
    if (sent && lasting && blocks && there.size && !there.has(undefined)) {
      // As in `exchange`. What three.js holds stays the same.
      const sizes = Math.floor(Math.log2(Math.max(width, height))) + 1
      for (const [format, load] of loads)
        parts.whole(load, (whole) => {
          for (const [card, kind] of there) {
            if (kind !== format) continue
            const { made } = storage({ width, height }, 0, kind)
            copy(whole, 0, made, sizes, width, height)
            blocks.take(card!, made)
            gl.deleteTexture(made)
          }
        })
      small.close()
      image.close()
      cameFrom(map, url, flip, { width, height, cut })
      globalThis.dispatchEvent?.(new Event('picture'))
      return
    }
    // The storage on the card has another size, so it cannot be used again.
    for (const one of maps) if (cardOf(one)) one.dispose()
    source.data = image
    source.dataReady = !sent
    source.needsUpdate = true
    small.close()
    cameFrom(map, url, flip, { width, height, cut })
    // Those of one kind share what is on the card, and only the first of them is told.
    const kinds = new Set(maps.map(formatOf))
    for (const one of maps) {
      one.needsUpdate = true
      one.onUpdate = () => {
        const kind = formatOf(one)
        for (const other of maps) if (formatOf(other) === kind) other.onUpdate = null
        kinds.delete(kind)
        if (!kinds.size) image.close()
      }
    }
    for (const one of maps)
      if (sent) makeRoom(renderer, one)
      else renderer.initTexture(one)
    if (sent) {
      // three.js has made the room. What was sent goes there within the card.
      const sizes = Math.floor(Math.log2(Math.max(width, height))) + 1
      const cards = new Map(maps.map((one) => [cardOf(one)!, formatOf(one)]))
      for (const [format, load] of loads)
        parts.whole(load, (whole) => {
          for (const [card, kind] of cards)
            if (kind === format) copy(whole, 0, card, sizes, width, height)
        })
      for (const card of cards.keys()) soften(card, level)
      source.dataReady = true
    } else for (const { plain } of loads.values()) plain.dispose()
    globalThis.dispatchEvent?.(new Event('picture'))
  }
  // Whether all that a picture hangs on is so far away that its small version, 256 dots long,
  // does. On a screen of 1,300 lines that is 100 m: a dot of the screen covers 7 cm there, as much
  // as a dot of the small version if it is spread over 18 m. A longer lens or a finer screen
  // needs the full one from farther off.
  const ball = new T.Sphere()
  const roundOf = (shape: T.BufferGeometry) => {
    const { boundingSphere, boundingBox } = shape
    if (boundingSphere) return boundingSphere
    if (boundingBox) return boundingBox.getBoundingSphere(new T.Sphere())
    const at = shape.attributes.position
    // One without its numbers can't be measured.
    if (!(at instanceof T.BufferAttribute) || isEmptied(at)) return
    shape.computeBoundingSphere()
    return shape.boundingSphere!
  }
  // The middle and the reach of all it hangs on, one after the other, if that can be told.
  function spotsOf({ on }: Kept) {
    const spots: number[] = []
    const add = (round: T.Sphere, matrix: T.Matrix4) => {
      const { center, radius } = ball.copy(round).applyMatrix4(matrix)
      spots.push(center.x, center.y, center.z, radius)
    }
    for (const mesh of on) {
      const { geometry, matrixWorld } = mesh
      // What a shader moves about may be anywhere.
      if (!mesh.frustumCulled) return
      const round = roundOf(geometry)
      if (!round) return
      if (mesh instanceof T.InstancedMesh) {
        if (mesh.instanceMatrix.usage !== T.StaticDrawUsage || !mesh.count) return
        const { array } = mesh.instanceMatrix
        for (let i = 0; i < Math.min(mesh.count, array.length / 16); i++)
          add(round, one.fromArray(array, 16 * i).premultiply(matrixWorld))
      } else add(round, matrixWorld)
    }
    return spots
  }
  const distant = (kept: Kept, eyes: T.Vector3[], focal: number, dots: number) => {
    // A tiny one does only from farther off.
    const enough = 0.08 * focal * Math.max(1, 128 / dots)
    const spots = (kept.spots ??= spotsOf(kept) ?? [])
    for (let i = 0; i < spots.length; i += 4)
      for (const { x, y, z } of eyes)
        if (Math.hypot(spots[i] - x, spots[i + 1] - y, spots[i + 2] - z) - spots[i + 3] <= enough)
          return false
    return spots.length > 0
  }
  // Whether all that a picture hangs on lies to the side of the gaze or behind it, beyond the edge of
  // the widest window. Whoever turns there takes a moment, and by then it is on its way.
  const aside = (kept: Kept, { x, y, z }: T.Vector3, gaze: T.Vector3) => {
    const spots = (kept.spots ??= spotsOf(kept) ?? [])
    for (let i = 0; i < spots.length; i += 4) {
      const to = side.set(spots[i] - x, spots[i + 1] - y, spots[i + 2] - z)
      const far = to.length(),
        reach = spots[i + 3]
      if (far <= reach || to.angleTo(gaze) - Math.asin(reach / far) < widest) return false
    }
    return spots.length > 0
  }
  const shows = ({ spots = [] }: Kept) => {
    for (let i = 0; i < spots.length; i += 4) {
      ball.center.fromArray(spots, i)
      ball.radius = spots[i + 3]
      if (view.intersectsSphere(ball)) return true
    }
    return false
  }
  // How many pictures stay small because all they hang on is far away.
  let remote = 0
  // For each picture that came small, whether that is enough for now. If not, the
  // full one is fetched, those that lack most first. `all` also decides on pictures
  // that hang nowhere yet. Those that come later get some time to be hung.
  function settle(
    eyes: T.Vector3[],
    focal: number,
    all: boolean,
    gaze?: T.Vector3,
    covered?: Set<string>,
  ) {
    const now = performance.now()
    remote = 0
    const lacking: { map: T.Texture; lack: number; wait: boolean }[] = []
    for (const [source, { map, since, late, before }] of starting) {
      // It hangs where the empty one hung whose place it took.
      const waited = !found.has(source) && before && found.get(before)
      if (waited) {
        found.delete(before)
        found.set(source, waited)
      }
      const kept = found.get(source)
      if (!kept && !all && now - since < 2e4) continue
      const { level, colour, width, height } = originOf(map)!
      const maps = [...(kept?.maps ?? [])]
      const alike = maps.every((one) => usual(one) && (one.colorSpace === T.SRGBColorSpace) === colour)
      let lack = level
      const judged = kept && !kept.whole && alike
      // One that can't be judged stays small while it is far away, and doesn't hold up the door.
      if (
        (all || !lasting) &&
        kept &&
        !judged &&
        distant(kept, eyes, focal, Math.max(width, height) >> level)
      ) {
        remote++
        continue
      }
      starting.delete(source)
      if (judged) {
        measure(kept)
        const needed = levelFor(kept, eyes, focal * Math.SQRT2, 5)
        lack -= needed
        // With room for a window half as tall again as the one it is counted in.
        if (all)
          halvedFirst.set(nameOf(originOf(map)!.url), levelFor(kept, eyes, 1.5 * focal * Math.SQRT2, 5))
        if (lack <= 0) continue
        // A size between the two comes as for any picture that is on the card (`fetch`).
        if (needed > 0 && !all) continue
      }
      // The door doesn't wait for what nobody sees through it.
      const beside = all && !!gaze && !!kept && aside(kept, eyes[0], gaze)
      if (beside) outside.add(kept)
      const hidden = beside || !!covered?.has(nameOf(originOf(map)!.url))
      lacking.push({ map, lack, wait: !hidden && (judged || !late) })
    }
    lacking.sort((a, b) => b.lack - a.lack)
    const waited: Promise<void>[] = []
    const fetch = (map: T.Texture, opening: boolean, after?: Promise<unknown>) => {
      const { source } = map
      const one: Comes & { map: T.Texture } = { map }
      growing.set(source, one)
      const start = () =>
        grow(map, opening, one.file)
          .catch((e) => console.warn(e))
          .finally(() => growing.delete(source))
      if (opening) return start()
      void bring(map, wantedBy(source) ?? 0, one)
        // It is asked for once more as it grows.
        .catch(() => {})
        .then(() => after)
        .then(() => {
          if (growing.get(source) === one) hands.add(source, wantedBy(source) ?? 0, start)
        })
      return Promise.resolve()
    }
    for (const { map, wait } of lacking) {
      if (!wait) continue
      if (all) askedFirst.add(nameOf(originOf(map)!.url))
      waited.push(fetch(map, all))
    }
    // What nobody waits for is unpacked behind what somebody does, and after the door.
    const first = all ? door : waited.length ? Promise.all(waited) : undefined
    for (const { map, wait } of lacking) if (!wait) void fetch(map, false, first)
    return waited
  }
  /**
   * Before the first picture: fetch in full what the opening view can show, and all
   * that cannot be judged. `focal` is that of `step`, in pixels. With a `gaze`, what is far
   * to the side of it or behind comes once the door is open, and so do those that are `covered`.
   */
  async function open(eye: T.Vector3, focal: number, gaze?: T.Vector3, covered?: Set<string>) {
    const waited = settle([eye], focal, true, gaze, covered)
    // Those that stay small for now have been measured. The rest is there.
    for (const { on } of found.values()) on.clear()
    parts.prepare()
    await Promise.all(waited)
    opened()
  }
  const sizeOf = ({ width, height, maps }: Kept, level: number) => {
    const cards = new Set([...maps].map(cardOf)).size
    return (cards * width * height * 4 * 4) / 3 / 4 ** level
  }

  const settings = [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER, gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]
  const sharp = gl.getExtension('EXT_texture_filter_anisotropic')
  function storage(kept: Pick<Kept, 'width' | 'height'>, level: number, format: number) {
    const [w, h] = [kept.width, kept.height].map((n) => Math.max(1, n >> level))
    const made = gl.createTexture()!
    state.bindTexture(gl.TEXTURE_2D, made)
    const sizes = Math.floor(Math.log2(Math.max(w, h))) + 1
    gl.texStorage2D(gl.TEXTURE_2D, sizes, format, w, h)
    return { made, sizes, w, h }
  }
  const frame = gl.createFramebuffer()
  // The same picture from one size on. The sizes are copied, so they are the same
  // to the last bit.
  function cut(kept: Kept, from: WebGLTexture, held: number, level: number, format: number) {
    const { made, sizes, w, h } = storage(kept, level, format)
    copy(from, level - held, made, sizes, w, h)
    return made
  }
  // Copy a picture from its size `first` on to one that has room for it.
  function copy(
    from: WebGLTexture,
    first: number,
    to: WebGLTexture,
    sizes: number,
    w: number,
    h: number,
  ) {
    state.bindTexture(gl.TEXTURE_2D, to)
    state.bindFramebuffer(gl.READ_FRAMEBUFFER, frame)
    for (let i = 0; i < sizes; i++) {
      const size = first + i
      gl.framebufferTexture2D(gl.READ_FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, from, size)
      gl.copyTexSubImage2D(gl.TEXTURE_2D, i, 0, 0, 0, 0, Math.max(1, w >> i), Math.max(1, h >> i))
    }
    gl.framebufferTexture2D(gl.READ_FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, null, 0)
    state.bindFramebuffer(gl.READ_FRAMEBUFFER, null)
  }
  // How many of its finest sizes a picture still keeps back.
  const blurred = new Map<WebGLTexture, number>()
  // Each step of that is another way to read it, for which all that is written down with it changes. What comes
  // for good comes at once.
  const soften = (card: WebGLTexture, sizes: number) => void (lasting || blurred.set(card, sizes))
  function sharpen(seconds: number) {
    for (const [card, sizes] of blurred) {
      const left = Math.max(0, sizes - 5 * seconds)
      if (gl.isTexture(card)) {
        state.bindTexture(gl.TEXTURE_2D, card)
        gl.texParameterf(gl.TEXTURE_2D, gl.TEXTURE_MIN_LOD, left)
      }
      if (left && gl.isTexture(card)) blurred.set(card, left)
      else blurred.delete(card)
    }
  }
  // Put another picture in the place of one that is on the card.
  function exchange(
    kept: Kept,
    make: (old: WebGLTexture, format: number) => WebGLTexture,
    level: number,
  ) {
    const swapped = new Map<WebGLTexture, WebGLTexture>()
    if (lasting && blocks) {
      // What is written down with the old one goes on with it until its turn comes.
      for (const old of new Map([...kept.maps].map((map) => [cardOf(map)!, formatOf(map)]))) {
        const made = make(...old)
        blocks.take(old[0], made)
        gl.deleteTexture(made)
      }
      kept.level = level
      return
    }
    for (const map of kept.maps) {
      const old = cardOf(map)!
      let now = swapped.get(old)
      if (!now) {
        now = make(old, formatOf(map))
        state.bindTexture(gl.TEXTURE_2D, old)
        const all = settings.map((name) => gl.getTexParameter(gl.TEXTURE_2D, name))
        const steps = sharp && gl.getTexParameter(gl.TEXTURE_2D, sharp.TEXTURE_MAX_ANISOTROPY_EXT)
        state.bindTexture(gl.TEXTURE_2D, now)
        settings.forEach((name, i) => gl.texParameteri(gl.TEXTURE_2D, name, all[i]))
        if (sharp) gl.texParameterf(gl.TEXTURE_2D, sharp.TEXTURE_MAX_ANISOTROPY_EXT, steps)
        swapped.set(old, now)
      }
      ;(properties.get(map) as { __webglTexture?: WebGLTexture }).__webglTexture = now
    }
    for (const old of swapped.keys()) gl.deleteTexture(old)
    // What came too late sharpens gently. In time, nobody sees this.
    if (level < kept.level) for (const now of swapped.values()) soften(now, kept.level - level)
    kept.level = level
  }

  // How many may be on their way at once. Most of the time each waits for its file.
  const mostJobs = 16
  // No picture of the fair is hung or painted wider than that.
  const hung = 16
  const jobs = new Map<Kept, Job | undefined>()
  // Files for those on the card that are to be finer.
  const asks = new Map<Kept, Comes>()
  async function fetch(kept: Kept, level: number, came?: Blob, by?: number) {
    jobs.set(kept, undefined)
    try {
      const { url, flip, cut } = originOf([...kept.maps][0])!
      const known = blocks && (await blocksFor([...kept.maps]))
      let between: Awaited<ReturnType<typeof betweenOf>>
      if (known instanceof Uint8Array) {
        const { width, height, colour } = kindOf([...kept.maps])!
        const whole = wholeBlocks(width, height, level)
        jobs.set(kept, {
          kept,
          level: whole,
          lay: blocks!.lay(known, width, height, colour, whole),
        })
      } else if ((between = await betweenOf(url, flip, level + cut))) {
        // One that came tiny does with the small version.
        const { image, level: held } = between
        jobs.set(kept, { kept, level, image, held: held - cut })
      } else {
        const file = came ?? (await packed(url, by))
        const colour = formatOf([...kept.maps][0]) === gl.SRGB8_ALPHA8
        // A side of an odd number of dots is halved in another way on the card.
        const even = [kept.width, kept.height].every((n) => n % 2 ** level === 0)
        const less =
          level + cut > 0 && even && (await halvedBeside({ file, flip, times: level + cut, colour }))
        // What was halved beside the page begins at the size that is wanted.
        jobs.set(kept, {
          ...{ kept, level, held: less ? level : 0 },
          image: less || (await decoded(file, flip, sizeIn([...kept.maps][0]))),
        })
      }
    } catch (e) {
      console.warn(e)
      jobs.delete(kept)
    }
    // A still view is drawn once, so ask for another frame.
    globalThis.dispatchEvent?.(new Event('picture'))
  }
  // Send a part of what has come. True once a picture is whole again.
  function send(job: Job) {
    if ('lay' in job) return sendBlocks(job.kept, job.level, job.lay)
    const { kept, image, held } = job
    const { width, height } = kept
    // A picture that is read as colour and as numbers is on the card twice.
    const formats = new Set([...kept.maps].map(formatOf))
    if (formats.size > 1 || image.width !== width >> held || image.height !== height >> held) {
      kept.whole = true
      ready.delete(kept)
      return true
    }
    const [format] = formats
    job.load ??= parts.start(image, format === gl.SRGB8_ALPHA8)
    if (!parts.send(job.load)) return false
    parts.whole(job.load, (whole) =>
      exchange(kept, () => cut(kept, whole, held, job.level, format), job.level),
    )
    return true
  }

  // What goes to the card for it, which for a picture that comes whole is more than stays there.
  const bytesOf = (job: Job) =>
    'lay' in job ? sizeOf(job.kept, job.level) / 4 : 4 * job.image.width * job.image.height

  function sendBlocks(kept: Kept, level: number, lay: Lay) {
    if (!lay.step(aFrame)) return false
    const card = oneCard(kept.maps)
    if (card) {
      lay.place(card)
      if (level < kept.level) soften(card, kept.level - level)
      kept.level = level
    } else {
      kept.whole = true
      ready.delete(kept)
      lay.end()
    }
    return true
  }

  const eye = new T.Vector3(),
    last = new T.Vector3(),
    soon = new T.Vector3(),
    stood = new T.Vector3()
  // Where a flight will land.
  let ahead: T.Vector3 | undefined
  let before = 0,
    drawn = 0,
    turn = 0,
    // Whether a job has ended since the last look.
    freed = false,
    landed = -Infinity,
    moved = -Infinity,
    // The lens for which it was last judged what is lacking, in pixels.
    near = 0,
    lacks = false,
    // Whether any of that would be seen from here.
    short = false
  const view = new T.Frustum(),
    across = new T.Matrix4()
  const told = {
    pictures: 0,
    whole: 0,
    bytes: 0,
    waiting: 0,
    /** How many are not as sharp as the last look needed them. */
    get late() {
      return [...ready].filter((kept) => kept.level > levelFor(kept, [last], near)).length
    },
  }
  function shrink(kept: Kept, level: number) {
    // One in blocks stays so.
    const card = oneCard(kept.maps)
    if (card && blocks?.shrink(card, level - kept.level)) kept.level = level
    else exchange(kept, (old, format) => cut(kept, old, kept.level, level, format), level)
  }

  // What looks blurred from here although it has all the dots of the usual size. It comes behind all that is in
  // view and not there yet, and when the room is full, what one has gone away from becomes usual again.
  function closer({ most, room }: { most: number; room: number }, eyes: T.Vector3[], focal: number) {
    const calm = !wantsMore(growing.keys())
    const wanted: { kept: Kept; level: number; seen: boolean }[] = []
    const spare: { kept: Kept; level: number; saves: number }[] = []
    let bytes = 0
    for (const kept of ready) {
      if (jobs.has(kept)) continue
      if (!kept.usual && (kept.level || !calm || !enlarge(kept, most, eyes, focal))) continue
      const level = Math.min(kept.usual, levelAgain(kept, eyes, focal, 5))
      const more = (at: number) => sizeOf(kept, at) - sizeOf(kept, kept.usual)
      bytes += more(kept.level)
      if (level < kept.level)
        wanted.push({ kept, level, seen: kept.places.some(({ box }) => view.intersectsBox(box)) })
      else if (level > kept.level) spare.push({ kept, level, saves: more(kept.level) - more(level) })
    }
    wanted.sort((a, b) => +b.seen - +a.seen)
    // One at a time for the next look, as the page unpacks each at its full size.
    if (calm && wanted[0] && jobs.size < 4) {
      const { kept, level } = wanted[0]
      if (bytes + sizeOf(kept, level) <= room) void fetch(kept, level, undefined, around)
      else if (spare.length) {
        spare.sort((a, b) => b.saves - a.saves)
        shrink(spare[0].kept, spare[0].level)
      }
      globalThis.dispatchEvent?.(new Event('picture'))
    }
  }
  const wantsMore = (sources: Iterable<T.Texture['source']>) =>
    [...sources].some((source) => wantedBy(source)! >= inSight)
  // Whether one that has all its dots for good needs more here. From now on it counts as a larger picture that is
  // halved, and comes and goes as such.
  function enlarge(kept: Kept, most: number, eyes: T.Vector3[], focal: number) {
    const [map] = kept.maps
    const { url, flip, cut, colour } = originOf(map)!
    if (kept.larger === undefined) {
      const size = cut ? sizeUpTo(url, most) : undefined
      const { places, slant } = kept
      const larger = size && size.cut! < cut!
      kept.larger = larger ? { ...size, cut: size.cut!, places, slant, most: cut!, widest: hung } : null
    }
    const { larger } = kept
    if (!larger || levelAgain(larger, eyes, focal, 5) >= cut! - larger.cut) return false
    const { width, height } = larger
    cameFrom(map, url, flip, { width, height, colour, level: cut! - larger.cut, cut: larger.cut })
    measure(kept)
    Object.assign(kept, { usual: kept.level, larger: null, widest: hung })
    return true
  }

  /** Called for each frame, before it is drawn. `unseen` says that nobody sees it, so all may go at once. */
  function step(camera: T.PerspectiveCamera, height: number, now = performance.now(), unseen = false) {
    eye.setFromMatrixPosition(camera.matrixWorld)
    // Small ones share a frame, and what somebody looks at while standing still may take longer.
    frameBegins()
    for (const [kept, job] of jobs) {
      if (!job) continue
      const bytes = Math.min(aFrame, bytesOf(job))
      if (!unseen && !takeRoom(bytes)) break
      let whole = send(job)
      while (!whole && (unseen || takeRoom(bytes))) whole = send(job)
      if (whole) {
        if ('image' in job && 'close' in job.image) job.image.close()
        jobs.delete(kept)
        freed = true
      }
    }
    // Where one has just come down nothing was sharp before, so nothing needs to change gently. But
    // whoever lands looks about, so those pictures have to be on time as well.
    const step = eye.distanceTo(stood)
    if (step > 20) landed = now
    if (step > 0.002) moved = now
    stood.copy(eye)
    eyeRests(now - moved > 100 && now - landed > 1500)
    const gently = !unseen && now - landed > 1500
    sharpen(gently ? Math.min(0.1, (now - drawn) / 1000) : Infinity)
    drawn = now
    // One that is still on its way asks once it is there. Until then nothing changes.
    if (blurred.size || [...jobs.values()].some(Boolean))
      globalThis.dispatchEvent?.(new Event('picture'))
    const focal = (camera.projectionMatrix.elements[5] * height) / 2
    // A look goes through all pictures, so there is one now and then, and when a place is free.
    if (turn++ % (freed ? 2 : 6) && !unseen) {
      // A still view is drawn once. Come back for what it lacks, also after a closer look.
      if (
        (jobs.size < mostJobs && [...asks.values()].some(({ here }) => here)) ||
        starting.size > remote ||
        eye.distanceTo(last) > 0.01 ||
        focal > 1.01 * near
      )
        globalThis.dispatchEvent?.(new Event('picture'))
      return
    }
    // Where the visitor will be in a second.
    const seconds = (now - before) / 1000
    soon.copy(eye)
    if (seconds > 0 && seconds < 1) soon.addScaledVector(last.negate().add(eye), 1 / seconds)
    last.copy(eye)
    before = now
    freed = false
    if (ahead && eye.distanceTo(ahead) < 3) ahead = undefined
    near = focal
    view.setFromProjectionMatrix(
      across.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse),
    )
    const eyes = ahead ? [eye, soon, ahead] : [eye, soon]
    if ([...outside].some(shows)) {
      outside.clear()
      unlock()
    }
    settle(eyes, focal, false)
    for (const [source, one] of growing) {
      const by = wantedBy(source)
      if (by !== undefined) rank(one, by)
      // One that is here already is judged by `hands`.
      else if (one.wanted) back(source)
    }
    hands.judged()
    arrivals()
    let bytes = 0
    const wanted: { kept: Kept; level: number; lack: number }[] = []
    const spare: { kept: Kept; level: number; saves: number }[] = []
    short = false
    for (const kept of ready) {
      // Half a size more than needed, and five metres ahead.
      // One that has all its dots for good is only looked at by `closer`.
      if (kept.usual) continue
      const needed = lasting && !kept.level ? 0 : levelAgain(kept, eyes, focal * Math.SQRT2, 5)
      const level = lasting ? 0 : needed
      bytes += sizeOf(kept, kept.level)
      short ||= needed < kept.level
      if (jobs.has(kept)) continue
      if (level < kept.level) wanted.push({ kept, level, lack: kept.level - needed })
      else if (level > kept.level)
        spare.push({ kept, level, saves: sizeOf(kept, kept.level) - sizeOf(kept, level) })
    }
    lacks = wanted.length > 0
    for (const [kept, { wanted: file }] of asks)
      if (!wanted.some((one) => one.kept === kept)) {
        file?.drop()
        asks.delete(kept)
      }
    const byOf = ({ kept, lack }: (typeof wanted)[number]) =>
      (kept.places.some(({ box }) => view.intersectsBox(box)) ? inSight : around) * 2 ** lack
    for (const { kept, level, by } of wanted
      .map((one) => ({ ...one, by: byOf(one) }))
      .sort((a, b) => b.by - a.by)) {
      let one = asks.get(kept)
      if (one) rank(one, by)
      else {
        const mine: Comes = (one = {})
        asks.set(kept, mine)
        // A smaller size may need no file of its own (`betweenOf`).
        if (level) mine.here = true
        else
          void bring([...kept.maps][0], by, mine)
            .catch(() => asks.delete(kept))
            .finally(() => globalThis.dispatchEvent?.(new Event('picture')))
      }
      if (!one.here || jobs.size >= mostJobs) continue
      asks.delete(kept)
      void fetch(kept, level, one.file, by)
    }
    spare.sort((a, b) => b.saves - a.saves)
    for (const { kept, level, saves } of spare.slice(0, 4)) {
      if (bytes <= keeper.room || lasting) break
      shrink(kept, level)
      bytes -= saves
    }
    // A leap would put `soon` anywhere, so what is large goes by where one is or will land.
    if (close && lasting) closer(close, ahead ? [eye, ahead] : [eye], focal * Math.SQRT2)
    Object.assign(told, {
      pictures: ready.size,
      whole: [...found.values()].filter(({ whole }) => whole).length,
      bytes,
      waiting: jobs.size,
    })
  }
  /** Have the pictures ready before the visitor comes to a place. */
  const expect = (x: number, y: number, z: number) => {
    ahead = new T.Vector3(x, y, z)
    // All that is on its way is missed less after a leap, so each says anew how much it is.
    for (const one of [...growing.values(), ...asks.values()]) one.by = undefined
  }
  /** Whether the view of the last frame has every picture as sharp as it needs. */
  const sharpest = () => (lasting ? !short : !lacks && !jobs.size && !blurred.size && !growing.size)
  const keeper = {
    expect,
    open,
    walked() {
      walked = true
      outside.clear()
      unlock()
    },
    look: (root: T.Object3D) => inOneGo(looking(root)),
    looking,
    leave,
    step,
    told,
    found,
    room,
    sharpest,
  }
  return keeper
}
