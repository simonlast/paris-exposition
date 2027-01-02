import * as T from 'three'
import { file } from '../loading/files.ts'
import { again, arrive, few } from '../loading/arrive.ts'
import type { Line, Wanted } from '../marquetry/queue.ts'
import { hasBlocks } from './keptBlocks.ts'
import { quality } from './quality.ts'

// Where a picture came from, so that it can be had again. One that is still on its
// way has no size yet. `level` says how often the version that arrived was halved,
// and `colour` whether that was done as the card does for colours.
type Size = { width: number; height: number; level?: number; colour?: boolean; cut?: number }
type Origin = Size & { url: string; flip: boolean; level: number; cut: number }
const origins = new WeakMap<T.Texture['source'], Origin>()
export const originOf = (map: T.Texture) => origins.get(map.source)
export const cameFrom = (
  map: T.Texture,
  url: string,
  flip: boolean,
  { width, height, level = 0, colour, cut = 0 }: Size = { width: 0, height: 0 },
) => void origins.set(map.source, { url, flip, width, height, level, colour, cut })
/**
 * What is taken for the full size of a picture that came small, where none is to be longer than `most` dots:
 * `cut` says how often what lies in the file is halved for it, before all else. Its sides come out in fours,
 * or the card can't pack it.
 */
export function asShown(size: Size, most = quality.picture ?? Infinity): Size {
  const { width, height, level = 0, cut = 0 } = size
  const times = Math.min(level, Math.max(0, Math.ceil(Math.log2(Math.max(width, height) / most))))
  if (!times) return { ...size, level, cut }
  const [w, h] = [width, height].map((n) => Math.max(4, 4 * Math.round(n / 2 ** times / 4)))
  return { ...size, width: w, height: h, level: level - times, cut: cut + times }
}

// Small versions of all large pictures, in one file. See tools/smallPictures.mjs. Of those that all
// hang far from the gate it has tiny ones, and a second file has the small ones: where that lies there,
// how long it is and how often it was halved.
type Places = Record<string, number[]>
type Slice = (at: number, length: number) => Promise<Blob | undefined>
let small: { slice: Slice; places: Places; more?: () => Slice; tiny: boolean } | undefined
/** Pictures that came small, until it is settled whether that is enough. */
type Start = {
  map: T.Texture
  since: number
  /** Whether the scene may open before it is known how this one is read. */
  late?: boolean
  /** What hung in its place before it came. */
  before?: T.Texture['source']
}
export const starting = new Map<T.Texture['source'], Start>()
/**
 * Let a texture that is in use show what another one brought. A full picture that comes
 * later has to know which of the two is on the card.
 */
export function takeOver(to: T.Texture, from: T.Texture) {
  const before = to.source
  to.source = from.source
  to.onUpdate = () => {
    to.onUpdate = null
    ;(to.image as ImageBitmap).close()
  }
  to.needsUpdate = true
  const start = starting.get(from.source)
  if (!start) return
  start.map = to
  start.before = before
}
/**
 * From here on pictures arrive small. Only for a scene with a `keepPictures`. `more` has the second file,
 * which is fetched once somebody asks for it (`betweenOf`, `bringMore`). Without `tiny` that is at once:
 * whoever begins elsewhere than at the gate has other things close by.
 */
export function openSmall(url: string, places: Places, more = '', tiny = true) {
  if (!url) return
  let second: Slice | undefined
  small = {
    ...{ slice: asItComes(url), places, tiny },
    more: more ? () => (second ??= asItComes(more)) : undefined,
  }
}
/** Fetches the second file, so that whoever walks on finds it here. */
export const bringMore = () => void small?.more?.()
/** The small version of a picture that came tiny, if so many times halved is enough. */
export async function betweenOf(url: string, flip: boolean, enough: number) {
  const [, , , width, height, , at, length, level] = small?.places[nameOf(url)] ?? []
  if (!small?.more || at === undefined || level > enough) return
  const file = await small.more()(at, length)
  const image = file && (await decoded(file, flip))
  if (image?.width === width >> level && image.height === height >> level) return { image, level }
  image?.close()
}
/** How large a picture is where none is longer than `most` dots, or nothing for one that never comes small. */
export function sizeUpTo(url: string, most: number) {
  const [, , , width, height] = small?.places[nameOf(url)] ?? []
  return width ? asShown({ width, height, level: 16 }, most) : undefined
}
/** Hands out what lies in a file as soon as it is there. A file that broke off is fetched again. */
function asItComes(url: string): Slice {
  const parts: { from: number; bytes: Uint8Array<ArrayBuffer> }[] = []
  let long = 0
  let waiting: { end: number; done: () => void }[] = []
  const heard = (whole = false) => {
    const now = waiting.filter(({ end }) => whole || end <= long)
    waiting = waiting.filter((one) => !now.includes(one))
    for (const { done } of now) done()
  }
  let again: Promise<Blob | undefined> | undefined
  const come = (async () => {
    const { ok, body } = await fetch(url)
    if (!ok || !body) throw Error('Cannot load ' + url)
    const reader = body.getReader()
    for (let next = await reader.read(); !next.done; next = await reader.read()) {
      parts.push({ from: long, bytes: next.value })
      long += next.value.length
      heard()
    }
  })()
  come.then(
    () => heard(true),
    () => heard(true),
  )
  return async (at, length) => {
    const end = at + length
    if (end > long) await new Promise<void>((done) => void waiting.push({ end, done }))
    if (end <= long) {
      const held = parts.filter(({ from, bytes }) => from < end && from + bytes.length > at)
      return new Blob(
        held.map(({ from, bytes }) => bytes.subarray(Math.max(at - from, 0), end - from)),
        { type: 'image/webp' },
      )
    }
    again ??= arrive(url).then(
      (response) => (response.ok ? response.blob() : undefined),
      () => undefined,
    )
    return (await again)?.slice(at, end, 'image/webp')
  }
}
/**
 * For a picture of plain numbers that only the card reads, and that never changes. The page
 * lets go of them once they are there. A lost card starts the page anew (src/app/main.ts).
 */
export function onlyOnCard<M extends T.DataTexture | T.Data3DTexture | T.DataArrayTexture>(map: M) {
  map.onUpdate = () => {
    map.onUpdate = null
    map.image.data = null
  }
  return map
}
// A build gives files in src an address of their own that ends in their name.
export const nameOf = (url: string) =>
  url
    .replace(/^\.\//, '')
    .replace(/[?#].*/, '')
    // While developing they stand under their folder.
    .replace(/^(?:https?:\/\/[^/]+)?\/src\/(?:.*\/)?/, '')
    .replace(/^.*\/assets\/(.*)-[\w-]{8}(\.\w+)$|^assets\/(.*)-[\w-]{8}(\.\w+)$/, '$1$2$3$4')
// The first view needs some pictures in full, but which can only be judged once the fair stands.
// By then the line has been idle for seconds. So a build tells their names (tools/makeFirst.mjs),
// and they come while the page builds, after all that it builds from. A name too many or too few
// does no harm: every picture is still judged.
let expected: { names: Set<string>; after: Promise<unknown> } | undefined
const early = new Map<string, Promise<Blob | undefined>>()
const aFew = few(8)
/** Says which pictures the first view will need, and what has to come before them. */
export function expectPictures(names: string[], after: Promise<unknown>) {
  expected = { names: new Set(names), after: after.catch(() => {}) }
}
/** What the first view did ask for in full, by name. */
export const askedFirst = new Set<string>()
/** How often each picture that can be judged could be halved for it. */
export const halvedFirst = new Map<string, number>()
/** The first view has all it needs, so what came for nothing can go. */
export function opened() {
  expected = undefined
  early.clear()
}
/** The full file of a picture, which may be here already. */
export async function full(url: string, by?: number, hear?: (wanted: Wanted) => void) {
  const name = nameOf(url)
  const came = await early.get(name)
  early.delete(name)
  return came ?? packed(url, by, hear)
}
/**
 * The small version of a picture and what it stands for, if there is one. `full` is for whoever needs the size in the
 * file, also where no picture is shown that large (`asShown`).
 */
export async function smallOf(url: string, flip: boolean, full = false) {
  const place = small?.places[nameOf(url)]
  if (!place) return
  const [, , , width, height, colour, ...second] = place
  const later = !small!.tiny && small!.more && second.length > 0
  const [at, length, level] = later ? second : place
  const file = await (later ? small!.more!() : small!.slice)(at, length)
  if (!file) return
  const size: Size = { width, height, level, colour: !!colour }
  const shown = full ? size : asShown(size)
  const name = nameOf(url)
  if (expected?.names.has(name) && !early.has(name)) {
    // One that an earlier visit packed isn't fetched again.
    const { width, height, cut } = shown
    const shownSize = { width, height, cut }
    const kept = async () => {
      for (const colour of [true, false])
        if (await hasBlocks({ url, flip, colour, ...shownSize })) return true
    }
    early.set(
      name,
      expected.after
        .then(() => aFew(async () => ((await kept()) ? undefined : packed(url))))
        .catch(() => undefined),
    )
  }
  const image = await decoded(file, flip)
  return { image, ...shown }
}

// A drop-in TextureLoader that decodes away from the main thread. An <img>
// is decoded inside the first draw that uses it, which holds up that frame.
// The rows are flipped while decoding, so the texture arrives with flipY off.
export class Pictures extends T.TextureLoader {
  // Pass false for a picture whose first row belongs at v = 0. Pass `whole` when code
  // reads the picture, or it may arrive in a small version first.
  async loadAsync(
    url: string,
    _progress?: (event: ProgressEvent) => void,
    flip = true,
    whole = false,
  ): Promise<T.Texture<any>> {
    // Tests load no pictures. A bitmap cannot be made from an SVG file.
    if (typeof createImageBitmap === 'undefined' || /\.svg|^data:image\/svg/.test(url)) {
      const map = await again(() => super.loadAsync(url))
      map.flipY = flip
      return map
    }
    const first = whole ? undefined : await smallOf(url, flip)
    const image = first?.image ?? (await picture(url, flip))
    const map = new T.Texture(image)
    cameFrom(map, url, flip, first ?? image)
    if (first) starting.set(map.source, { map, since: performance.now() })
    map.flipY = false
    map.needsUpdate = true
    // The decoded copy is several times the size of the file.
    map.onUpdate = () => {
      map.onUpdate = null
      ;(map.image as ImageBitmap).close()
    }
    return map
  }
}
// One large picture takes most of a frame to send, so they take turns.
let last: Promise<void> = Promise.resolve()
const nextFrame = () =>
  new Promise<void>((resolve) => {
    if (typeof requestAnimationFrame === 'undefined') setTimeout(resolve)
    else requestAnimationFrame(() => resolve())
  })
// While somebody walks a frame sends so many bytes of pictures, which takes it up to 5 ms. Who stands
// still doesn't notice a longer frame, but does see what is blurred.
const aFrame = 4 << 20
let still = false,
  spent = Infinity
/** Tell whether the eye rests. */
export const eyeRests = (rests: boolean) => void (still = rests)
/** How many bytes of pictures a frame may send by now. */
const perFrame = () => (still ? 2 : 1) * aFrame
// The browser gives all that runs for one frame the same time.
let when: unknown
/** Tell that a frame may have begun. All that sends pictures in it shares its room. */
export function frameBegins() {
  const now = globalThis.document?.timeline?.currentTime
  if (now != null && now === when) return
  when = now
  spent = 0
}
/** Whether this frame has room for so many bytes. It takes them. One that is too large goes alone. */
export function takeRoom(bytes: number) {
  if (spent && spent + bytes > perFrame()) return false
  spent += bytes
  return true
}
/** Wait for a frame that has room for so many bytes. Small pictures share one. */
export const roomInFrame = (bytes: number) =>
  (last = last.then(async () => {
    // Pictures that change their size (keep.ts) may be first in a frame, but not for ever.
    for (let tries = 0; tries < 3 && spent && spent + bytes > perFrame(); tries++) {
      await nextFrame()
      frameBegins()
    }
    spent += bytes
  }))
/** Wait for room for a picture as large as a frame sends while somebody walks. */
export const sendTurn = () => roomInFrame(aFrame)
/**
 * Sends what nobody sees yet from the room that a frame leaves, for `most` milliseconds at a time.
 * Whatever is in view goes first: it takes its room while a frame is drawn, and this comes after.
 * For a dozen frames at most, or an eye that always asks for more would keep all others away.
 */
export async function sendBeside<Item>(
  items: Iterable<Item>,
  bytesOf: (item: Item) => number,
  send: (item: Item) => void,
  most = 3,
) {
  let until = -Infinity,
    waited = 0
  for (const item of items) {
    while (performance.now() >= until || !(takeRoom(bytesOf(item)) || waited > 12)) {
      await nextFrame()
      frameBegins()
      await soon()
      until = performance.now() + most
      waited++
    }
    waited = 0
    send(item)
  }
}
// The browser needs room for all that is on its way to a WebGPU card, in the page and beside
// the card, and never gives it back. All pictures of the fair in one go took a gigabyte for
// good. So a portion goes at a time, and the card has to be done with it before the next.
export const atOnce = 32 << 20
let done: (() => Promise<unknown>) | undefined
let under = 0
let line: Promise<void> = Promise.resolve()
const soon = () => new Promise<void>((resolve) => setTimeout(resolve))
/** Tell how to wait for the card. Without it there is always room. */
export const sendBy = (idle: typeof done) => void (done = idle)
/** Wait until so many bytes can go to the card. Send them without waiting for more. */
export const roomToSend = (bytes: number) =>
  (line = line.then(async () => {
    if (!done) return
    if (under && under + bytes > atOnce) {
      // Whoever had the last turn sends now.
      await soon()
      await done()
      // Room is only free once the page has heard of it.
      await soon()
      under = 0
    }
    under += bytes
  }))
export const picture = async (url: string, flip = false) => decoded(await packed(url), flip)
let online: Line | undefined
/** The line that all else on the page is fetched in. Without one each picture comes as it is asked for. */
export const picturesIn = (line?: Line) => void (online = line)
/**
 * A picture as it lies in its file. Unpacked it takes up to twenty times as much. `by` is how much it is missed, and
 * `hear` gets what it takes to tell how much by now.
 */
export async function packed(url: string, by = 1000, hear?: (wanted: Wanted) => void) {
  if (online) {
    const wanted = online.ask(new URL(file(url), document.baseURI).href, by)
    hear?.(wanted)
    return new Blob([await wanted.bytes], { type: 'image/webp' })
  }
  const response = await arrive(file(url))
  if (!response.ok) throw Error('Cannot load ' + url)
  return response.blob()
}
/** Unpacks a picture, to another size than it has if one is told. */
export const decoded = (data: Blob, flip: boolean, size?: { width: number; height: number }) =>
  createImageBitmap(data, {
    ...(size && { resizeWidth: size.width, resizeHeight: size.height, resizeQuality: 'high' }),
    imageOrientation: flip ? 'flipY' : 'from-image',
    premultiplyAlpha: 'none',
    colorSpaceConversion: 'none',
  })
