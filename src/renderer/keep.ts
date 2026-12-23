// Pictures held at the size they are seen. A picture of 2048 pixels takes 22 MB on
// the card, and most of the fair is too far away to show a tenth of it. So a
// picture lets go of the sizes that no pixel of the screen can use, and gets them
// back before they are needed. The card would not have read the missing sizes, so
// what it draws stays the same.
//
// Large pictures also arrive that way: first a small version, and the full one from
// here, those in view first. Nothing needs to be told which pictures those are.
import * as T from 'three'
import { reads, slots } from './reads.ts'
import { cameFrom, originOf, picture, starting, sendTurn } from './pictures.ts'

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
  /** How long a stretch of the picture the card may read for one pixel. */
  slant: number
  /** Whether something reads it in a way that cannot be told. Then it stays whole. */
  whole: boolean
}
type Job = { kept: Kept; level: number; image: ImageBitmap; row: number; made?: WebGLTexture }

/** How fine a picture lies on a shape, a stretch of triangles at a time. */
export function stretches(g: T.BufferGeometry, channel: string, long = 512): Place[] | undefined {
  const at = g.attributes.position,
    uv = g.attributes[channel]
  if (!at || !uv) return
  const corner = (i: number) => (g.index ? g.index.getX(i) : i)
  const count = Math.floor((g.index ?? at).count / 3)
  const [a, b, c, d] = [0, 1, 2, 3].map(() => new T.Vector3())
  const list: Place[] = []
  for (let start = 0; start < count; start += long) {
    const box = new T.Box3()
    const found: [number, number, number][] = []
    let largest = 0
    for (let i = start; i < Math.min(count, start + long); i++) {
      const [p, q, r] = [corner(3 * i), corner(3 * i + 1), corner(3 * i + 2)]
      box.expandByPoint(a.fromBufferAttribute(at, p))
      box.expandByPoint(b.fromBufferAttribute(at, q))
      box.expandByPoint(c.fromBufferAttribute(at, r))
      b.sub(a)
      c.sub(a)
      const area = d.crossVectors(b, c).length()
      if (!area) continue
      largest = Math.max(largest, area)
      const crossing = [0, 1].map((k) => {
        const from = uv.getComponent(p, k)
        d.copy(c).multiplyScalar(uv.getComponent(q, k) - from)
        return d.addScaledVector(b, from - uv.getComponent(r, k)).length() / area
      })
      found.push([area, crossing[0], crossing[1]])
    }
    // Slivers show nothing.
    const wide = found.filter(([area]) => area > 1e-4 * largest)
    const least = (of: (one: [number, number, number]) => number) =>
      wide.reduce((low, one) => Math.min(low, of(one)), Infinity)
    if (wide.length)
      list.push({
        box,
        across: least((one) => one[1]),
        up: least((one) => one[2]),
        more: least((one) => Math.max(one[1], one[2])),
      })
  }
  return list
}

type Size = Pick<Kept, 'places' | 'width' | 'height' | 'most' | 'slant'>
/** How often a picture may be halved before a pixel of the screen misses something. */
export function levelFor(
  { places, width, height, most, slant }: Size,
  eyes: T.Vector3[],
  focal: number,
  ahead = 0,
) {
  let level = most
  for (const { box, across, up, more } of places) {
    // The card goes by the denser side, or with slanted reading by the other one.
    const fine = Math.max(
      Math.min(across * width, up * height),
      (more * Math.min(width, height)) / slant,
    )
    for (const eye of eyes) {
      const away = Math.max(0.3, box.distanceToPoint(eye) - ahead)
      level = Math.min(level, Math.floor(Math.log2((fine * away) / focal)))
    }
    if (level <= 0) return 0
  }
  return level
}

const one = new T.Matrix4()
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

// How much of a picture a frame may send, in pixels: 4 MB. A browser hands pictures
// over through a store of 16 MB. One of 2048 x 2048 fills it, and the page waits.
const portion = 1 << 20

export function keepPictures(renderer: T.WebGLRenderer, room = 350e6) {
  const gl = renderer.getContext() as WebGL2RenderingContext
  const { state, properties } = renderer
  const found = new Map<T.Texture['source'], Kept>()
  const known = new WeakSet<T.Material>()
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
      }
      found.set(map.source, kept)
    }
    kept.maps.add(map)
    return kept
  }

  /** Find out where each picture hangs. The shapes must still be there. */
  function look(root: T.Object3D) {
    const shapes = new Map<string, Place[] | undefined>()
    root.traverse((mesh) => {
      if (!(mesh instanceof T.Mesh)) return
      const filled = mesh instanceof T.InstancedMesh && mesh.instanceMatrix.usage !== T.StaticDrawUsage
      const material = mesh.material as T.MeshStandardMaterial | T.Material[]
      if (Array.isArray(material)) return material.forEach(leave)
      known.add(material)
      const told = reads(material)
      for (const map of told.others) keptOf(map).whole = true
      // Leaves let light through by the same picture, in ways of their own.
      const odd = filled || !mesh.frustumCulled || material.alphaTest > 0 || !!mesh.customDepthMaterial
      for (const slot of slots) {
        const map = material[slot]
        if (!map) continue
        const kept = keptOf(map)
        const list = kept.whole || odd || !originOf(map) ? undefined : told.how(slot)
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
    })
  }
  // Keep the pictures of a finish whole.
  function leave(material: T.Material) {
    if (known.has(material)) return
    known.add(material)
    for (const map of reads(material).others) keptOf(map).whole = true
    for (const slot of slots) {
      const map = (material as T.MeshStandardMaterial)[slot]
      if (map) keptOf(map).whole = true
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

  // Pictures that came small and are being fetched in full.
  const growing = new Set<T.Texture['source']>()
  // Put the full picture where the small one is, on the card or still on its way there.
  // It goes to the card at once, and a part a frame when visitors look. If it waited
  // for the first thing that draws it, all pictures of a place would go in the frame in
  // which a visitor first comes there.
  async function grow(map: T.Texture, opening: boolean) {
    const { source } = map
    const { url, flip, level } = originOf(map)!
    const image = await picture(url, flip).catch(async () => {
      await new Promise((resolve) => setTimeout(resolve, 3000))
      return picture(url, flip)
    })
    const hung = () => [...(found.get(source)?.maps ?? [map])]
    const parts =
      !opening && image.width * image.height > portion && hung().every(usual)
        ? await inParts(image, new Set(hung().map(formatOf)))
        : undefined
    if (!opening && !parts) await sendTurn()
    const maps = hung()
    // Another use may have come meanwhile, of a kind that was not sent.
    const sent = parts && maps.every((one) => usual(one) && parts.has(formatOf(one))) ? parts : undefined
    const small = source.data as ImageBitmap
    // The storage on the card has another size, so it cannot be used again.
    for (const one of maps) if (cardOf(one)) one.dispose()
    source.data = image
    source.dataReady = !sent
    source.needsUpdate = true
    small.close()
    cameFrom(map, url, flip, image)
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
    for (const one of maps) renderer.initTexture(one)
    if (sent) {
      // three.js has made the room. What was sent goes there within the card.
      const sizes = Math.floor(Math.log2(Math.max(image.width, image.height))) + 1
      const cards = new Map(maps.map((one) => [cardOf(one)!, formatOf(one)]))
      for (const [card, format] of cards) {
        copy(sent.get(format)!, 0, card, sizes, image.width, image.height)
        blurred.set(card, level)
      }
      source.dataReady = true
    }
    for (const whole of parts?.values() ?? []) gl.deleteTexture(whole)
    globalThis.dispatchEvent?.(new Event('picture'))
  }
  // The full picture on the card, once for each format, sent a part a frame.
  async function inParts(image: ImageBitmap, formats: Set<number>) {
    const { width, height } = image
    const made = new Map<number, WebGLTexture>()
    for (const format of formats) {
      const whole = storage({ width, height }, 0, format).made
      made.set(format, whole)
      for (let row = 0; row < height;) {
        await sendTurn()
        row += sendRows(whole, image, row)
      }
      gl.generateMipmap(gl.TEXTURE_2D)
    }
    return made
  }
  // For each picture that came small, whether that is enough for now. If not, the
  // full one is fetched, those that lack most first. `all` also decides on pictures
  // that hang nowhere yet. Those that come later get some time to be hung.
  function settle(eyes: T.Vector3[], focal: number, all: boolean) {
    const now = performance.now()
    const lacking: { map: T.Texture; lack: number; wait: boolean }[] = []
    for (const [source, { map, since, late }] of starting) {
      const kept = found.get(source)
      if (!kept && !all && now - since < 2e4) continue
      starting.delete(source)
      const { level, colour } = originOf(map)!
      const maps = [...(kept?.maps ?? [])]
      const alike = maps.every((one) => usual(one) && (one.colorSpace === T.SRGBColorSpace) === colour)
      let lack = level
      const judged = kept && !kept.whole && alike
      if (judged) {
        measure(kept)
        lack -= levelFor(kept, eyes, focal * Math.SQRT2, 5)
        if (lack <= 0) continue
      }
      lacking.push({ map, lack, wait: judged || !late })
    }
    lacking.sort((a, b) => b.lack - a.lack)
    const waited: Promise<void>[] = []
    for (const { map, wait } of lacking) {
      const { source } = map
      growing.add(source)
      const done = grow(map, all && wait)
        .catch((e) => console.warn(e))
        .finally(() => growing.delete(source))
      if (wait) waited.push(done)
    }
    return waited
  }
  /**
   * Before the first picture: fetch in full what the opening view can show, and all
   * that cannot be judged. `focal` is that of `step`, in pixels.
   */
  async function open(eye: T.Vector3, focal: number) {
    await Promise.all(settle([eye], focal, true))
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
    if (level < kept.level) for (const now of swapped.values()) blurred.set(now, kept.level - level)
    kept.level = level
  }

  const jobs = new Map<Kept, Job | undefined>()
  async function fetch(kept: Kept, level: number) {
    jobs.set(kept, undefined)
    try {
      const { url, flip } = originOf([...kept.maps][0])!
      jobs.set(kept, { kept, level, image: await picture(url, flip), row: 0 })
    } catch (e) {
      console.warn(e)
      jobs.delete(kept)
    }
    // A still view is drawn once, so ask for another frame.
    globalThis.dispatchEvent?.(new Event('picture'))
  }
  // Send the rows of a picture from `row` on, as many as a frame may, and say how many.
  function sendRows(card: WebGLTexture, image: ImageBitmap, row: number) {
    const { width, height } = image
    const rows = Math.min(height - row, Math.ceil(portion / width))
    state.bindTexture(gl.TEXTURE_2D, card)
    state.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false)
    state.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false)
    state.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE)
    state.pixelStorei(gl.UNPACK_ALIGNMENT, 4)
    state.pixelStorei(gl.UNPACK_SKIP_ROWS, row)
    gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, row, width, rows, gl.RGBA, gl.UNSIGNED_BYTE, image)
    state.pixelStorei(gl.UNPACK_SKIP_ROWS, 0)
    return rows
  }
  // Send a part of what has come. True once a picture is whole again.
  function send(job: Job) {
    const { kept, image } = job
    const { width, height } = kept
    // A picture that is read as colour and as numbers is on the card twice.
    const formats = new Set([...kept.maps].map(formatOf))
    if (formats.size > 1 || image.width !== width || image.height !== height) {
      kept.whole = true
      ready.delete(kept)
      return true
    }
    const [format] = formats
    job.made ??= storage(kept, 0, format).made
    job.row += sendRows(job.made, image, job.row)
    if (job.row < height) return false
    gl.generateMipmap(gl.TEXTURE_2D)
    const whole = job.made
    exchange(kept, () => cut(kept, whole, 0, job.level, format), job.level)
    gl.deleteTexture(whole)
    return true
  }

  const eye = new T.Vector3(),
    last = new T.Vector3(),
    soon = new T.Vector3()
  // Where a flight will land.
  let ahead: T.Vector3 | undefined
  let before = 0,
    drawn = 0,
    turn = 0,
    lacks = false
  const view = new T.Frustum(),
    across = new T.Matrix4()
  const told = { pictures: 0, whole: 0, bytes: 0, late: 0, waiting: 0 }
  /** Called for each frame, before it is drawn. */
  function step(camera: T.PerspectiveCamera, height: number, now = performance.now()) {
    eye.setFromMatrixPosition(camera.matrixWorld)
    for (const [kept, job] of jobs) {
      if (!job) continue
      if (send(job)) {
        job.image.close()
        jobs.delete(kept)
      }
      break
    }
    sharpen(Math.min(0.1, (now - drawn) / 1000))
    drawn = now
    if (jobs.size || blurred.size) globalThis.dispatchEvent?.(new Event('picture'))
    if (turn++ % 6) {
      // A still view is drawn once. Come back for what it lacks.
      if (lacks || starting.size || eye.distanceTo(last) > 0.01)
        globalThis.dispatchEvent?.(new Event('picture'))
      return
    }
    // Where the visitor will be in a second.
    const seconds = (now - before) / 1000
    soon.copy(eye)
    if (seconds > 0 && seconds < 1) soon.addScaledVector(last.negate().add(eye), 1 / seconds)
    last.copy(eye)
    before = now
    if (ahead && eye.distanceTo(ahead) < 3) ahead = undefined
    const eyes = ahead ? [eye, soon, ahead] : [eye, soon]
    const focal = (camera.projectionMatrix.elements[5] * height) / 2
    settle(eyes, focal, false)
    arrivals()
    let bytes = 0,
      late = 0
    const wanted: { kept: Kept; level: number; lack: number }[] = []
    const spare: { kept: Kept; level: number; saves: number }[] = []
    for (const kept of ready) {
      // Half a size more than needed, and five metres ahead.
      const level = Math.min(levelFor(kept, eyes, focal * Math.SQRT2, 5), kept.most)
      bytes += sizeOf(kept, kept.level)
      if (kept.level > levelFor(kept, [eye], focal)) late++
      if (jobs.has(kept)) continue
      if (level < kept.level) wanted.push({ kept, level, lack: kept.level - level })
      else if (level > kept.level)
        spare.push({ kept, level, saves: sizeOf(kept, kept.level) - sizeOf(kept, level) })
    }
    lacks = wanted.length > 0
    if (lacks) {
      // Those in view first, and of these the ones that lack most.
      view.setFromProjectionMatrix(
        across.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse),
      )
      const seen = new Set(
        wanted.filter(({ kept }) => kept.places.some(({ box }) => view.intersectsBox(box))),
      )
      wanted.sort((a, b) => +seen.has(b) - +seen.has(a) || b.lack - a.lack)
    }
    for (const { kept, level } of wanted) {
      if (jobs.size >= 6) break
      void fetch(kept, level)
    }
    spare.sort((a, b) => b.saves - a.saves)
    for (const { kept, level, saves } of spare.slice(0, 4)) {
      if (bytes <= keeper.room) break
      exchange(kept, (old, format) => cut(kept, old, kept.level, level, format), level)
      bytes -= saves
    }
    Object.assign(told, {
      pictures: ready.size,
      whole: [...found.values()].filter(({ whole }) => whole).length,
      bytes,
      late,
      waiting: jobs.size,
    })
  }
  /** Have the pictures ready before the visitor comes to a place. */
  const expect = (x: number, y: number, z: number) => void (ahead = new T.Vector3(x, y, z))
  const keeper = { expect, open, look, leave, step, told, found, room }
  return keeper
}
