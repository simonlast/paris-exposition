// Runs beside one version of the scene. Knows nothing of how it draws: a version
// has to offer world(canvas, , , opening) from src/world.ts, which returns
// draw(view, milliseconds). WebGL and WebGPU both work.
import * as T from 'three'
import { world } from '/src/world.ts'
import { finerScene } from './detail.js'
import { atRest, lightness, mean, median, patches } from './measure.js'

const canvas = document.querySelector('#view')
const query = new URLSearchParams(location.search)
// Asking a WebGPU canvas for WebGL makes three.js report an error that is none.
const gl = () => (window.renderProbe.over ? null : canvas.getContext('webgl2'))
const next = () => new Promise((done) => setTimeout(done))

// A version may hand its frame over in the promises that follow its call. They run
// before anything else does, so the picture is still there afterwards.
const handed = async () => {
  for (let i = 0; i < 20; i++) await undefined
}
// Returns once the card has finished. A page may use several cards' queues.
async function finished() {
  await handed()
  const context = window.proofDevices.length ? null : gl()
  if (context) context.readPixels(0, 0, 1, 1, context.RGBA, context.UNSIGNED_BYTE, new Uint8Array(4))
  else await Promise.all(window.proofDevices.map((d) => d.queue.onSubmittedWorkDone()))
}

// Only without a real card, where the page itself stays empty (see prepare).
async function readBack({ texture, set: { device, format } }) {
  const { width, height } = texture
  const bytesPerRow = Math.ceil(width / 64) * 256
  const buffer = device.createBuffer({
    size: bytesPerRow * height,
    usage: GPUBufferUsage.COPY_DST | GPUBufferUsage.MAP_READ,
  })
  const encoder = device.createCommandEncoder()
  encoder.copyTextureToBuffer({ texture }, { buffer, bytesPerRow }, [width, height])
  device.queue.submit([encoder.finish()])
  await buffer.mapAsync(GPUMapMode.READ)
  const from = new Uint8Array(buffer.getMappedRange())
  const image = new ImageData(width, height)
  const [r, b] = format.startsWith('bgra') ? [2, 0] : [0, 2]
  for (let y = 0, k = 0; y < height; y++)
    for (let x = 0, i = y * bytesPerRow; x < width; x++, i += 4, k += 4) {
      image.data[k] = from[i + r]
      image.data[k + 1] = from[i + 1]
      image.data[k + 2] = from[i + b]
      image.data[k + 3] = 255
    }
  buffer.destroy()
  return image
}

// The picture as shown. Has to be called in the same task as draw().
const flat = document.createElement('canvas').getContext('2d', { willReadFrequently: true })
async function pixels() {
  await handed()
  if (canvas.proofShown) return readBack(canvas.proofShown)
  const { width, height } = canvas
  if (flat.canvas.width !== width || flat.canvas.height !== height)
    Object.assign(flat.canvas, { width, height })
  flat.globalCompositeOperation = 'copy'
  flat.drawImage(canvas, 0, 0)
  return flat.getImageData(0, 0, width, height)
}
async function png(image) {
  const { width, height } = image
  if (flat.canvas.width !== width || flat.canvas.height !== height)
    Object.assign(flat.canvas, { width, height })
  flat.putImageData(image, 0, 0)
  const blob = await new Promise((done) => flat.canvas.toBlob(done, 'image/png'))
  const url = await new Promise((done) => {
    const reader = new FileReader()
    reader.onload = () => done(reader.result)
    reader.readAsDataURL(blob)
  })
  return url.split(',')[1]
}

// ---- The slow reference ----
// Many pictures of the same view, each moved by a part of a pixel, and their mean.
const shift = [0, 0]
const project = T.PerspectiveCamera.prototype.updateProjectionMatrix
T.PerspectiveCamera.prototype.updateProjectionMatrix = function () {
  project.call(this)
  this.projectionMatrix.elements[8] += (2 * shift[0]) / canvas.width
  this.projectionMatrix.elements[9] += (2 * shift[1]) / canvas.height
}
if (window.proofFiner > 1) {
  // Shapes that swap with distance do so as if the eye were nearer.
  const update = T.LOD.prototype.update
  T.LOD.prototype.update = function (camera) {
    const { zoom } = camera
    camera.zoom = zoom * window.proofFiner
    try {
      update.call(this, camera)
    } finally {
      camera.zoom = zoom
    }
  }
}
// Evenly spread over the pixel, in the same order every time.
const spread = (i, base) => {
  let f = 1,
    r = 0
  for (; i; i = Math.floor(i / base)) r += (f /= base) * (i % base)
  return r
}
let draw
// A version that brings shapes in piece by piece does so while it draws. Wait until
// the number of triangles in a frame has settled.
async function rest(view, time) {
  const quiet = window.proofQuiet ?? 60
  if (!draw.settled || !quiet) return 0
  const counts = []
  while (counts.length < 600 && !atRest(counts, quiet)) {
    draw(view, time)
    await finished()
    counts.push(window.meter.triangles)
    await next()
  }
  return counts.length
}

const cardName = (i) =>
  [i?.vendor, i?.architecture, i?.description, i?.isFallbackAdapter && 'swiftshader']
    .filter(Boolean)
    .join(' ')
// What waiting for the card takes by itself, when it has nothing to do. The two ways
// to wait differ, and this says by how much.
async function wait() {
  const list = []
  for (let i = 0; i < 15; i++) {
    const began = performance.now()
    await finished()
    list.push(performance.now() - began)
    await next()
  }
  return median(list)
}

window.proof = {
  async open(opening) {
    const began = performance.now()
    draw = await world(canvas, undefined, undefined, opening)
    const load = performance.now() - began
    draw(opening, 0)
    await finished()
    const first = performance.now() - began
    // A version may go on improving the picture after it opens. It says when it is done.
    await draw.settled?.()
    const settled = performance.now() - began
    const info = gl()?.getExtension('WEBGL_debug_renderer_info')
    return {
      load,
      first,
      settled,
      stages: window.proofStages,
      card: info
        ? gl().getParameter(info.UNMASKED_RENDERER_WEBGL)
        : 'WebGPU, ' + window.proofDevices.map((d) => cardName(d.adapterInfo)).join(', '),
      idle: await wait(),
      size: [canvas.width, canvas.height],
      detail: window.proofDetailMade,
    }
  },
  // One time for each frame: until our own code is done, and until the card is.
  async time({ frames, lead }) {
    const own = [],
      all = []
    await rest(frames[0], window.proofClock)
    for (const [i, view] of [...Array(lead).fill(frames[0]), ...frames].entries()) {
      const began = performance.now()
      draw(view, (window.proofClock += 33))
      const sent = performance.now()
      await finished()
      const done = performance.now()
      if (i < lead) continue
      own.push(sent - began)
      all.push(done - began)
    }
    // The same frames in a row. Our own code and the card then work side by side, as
    // they do for a visitor, and a version that keeps both busy gains by it.
    const row = frames.slice(0, 14)
    const began = performance.now()
    for (const view of row) {
      draw(view, (window.proofClock += 33))
      await handed()
    }
    await finished()
    const flow = (performance.now() - began) / row.length
    return { own, all, flow, calls: window.meter.calls, triangles: window.meter.triangles }
  },
  // The pace a visitor gets: every frame when the browser asks for it, and nothing
  // awaited, so that our own code and the card work side by side. The eye turns slowly
  // to and fro. The first second only settles.
  async pace({ view, seconds }) {
    await rest(view, window.proofClock)
    const gaps = [],
      own = []
    let last, began
    await new Promise((done, fail) => {
      const step = (now) => {
        try {
          began ??= now
          const past = (now - began) / 1000
          if (past > 1 && last !== undefined) gaps.push(now - last)
          last = now
          if (past > 1 + seconds) return done()
          const start = performance.now()
          draw(
            { ...view, yaw: view.yaw + 4 * Math.sin((past * 2 * Math.PI) / 10) },
            (window.proofClock += 33),
          )
          if (past > 1) own.push(performance.now() - start)
          requestAnimationFrame(step)
        } catch (e) {
          fail(e)
        }
      }
      requestAnimationFrame(step)
    })
    await finished()
    const slow = gaps.toSorted((a, b) => b - a).slice(0, Math.ceil(gaps.length / 20))
    return {
      usual: median(gaps),
      mean: mean(gaps),
      slow: mean(slow),
      longest: slow[0],
      own: median(own),
      frames: gaps.length,
    }
  },
  // What each kind of work costs in one view. Everything is measured in turn on the
  // same page, in a new order every round, so a machine that slows down harms all alike.
  // With `both`, the version draws as today and with its pieces by turns, so that the
  // two are compared a few seconds apart. Returns today's first.
  async cost({ view, seconds, least, frames, both }) {
    const sides = both ? [true, false] : [undefined]
    let turn = 0
    const one = async (without) => {
      window.costs.without = without
      const v = { ...view, yaw: view.yaw + (turn++ % 2 ? 0.04 : -0.04) }
      const began = performance.now()
      window.costs.start()
      draw(v, (window.proofClock += 33))
      const own = performance.now() - began
      const seen = window.costs.stop()
      await finished()
      return { all: performance.now() - began, own, seen }
    }
    // The first frames settle the change, with everything drawn.
    const swap = async (plain) => {
      if (plain !== undefined) window.renderProbe.plain = plain
      for (let i = 0; both && i < frames; i++) await one('')
    }
    const run = async (without) => {
      await one('')
      const list = []
      for (let i = 0; i < frames; i++) list.push(await one(without))
      window.costs.without = ''
      await next()
      return {
        all: mean(list.map((r) => r.all)),
        own: mean(list.map((r) => r.own)),
        seen: list.map((r) => r.seen),
      }
    }
    const passes = new Set()
    for (const plain of sides) {
      await swap(plain)
      await rest(view, window.proofClock)
      for (const s of (await run('')).seen) for (const k of Object.keys(s.draws)) passes.add(k)
    }
    const kinds = [
      '',
      'pixels',
      'draws',
      'nothing, sent twice',
      ...(window.proofDevices.length ? [] : ['pictures']),
      ...[...passes].map((p) => 'pass ' + p),
    ]
    const shuffled = (list) =>
      list
        .map((k) => [Math.random(), k])
        .sort((a, b) => a[0] - b[0])
        .map(([, k]) => k)
    const found = sides.map(() => ({ rounds: [], seen: [] }))
    const began = performance.now()
    while (found[0].rounds.length < least || performance.now() - began < seconds * 1000) {
      for (const k of shuffled([...sides.keys()])) {
        await swap(sides[k])
        const round = {}
        for (const kind of shuffled(kinds)) {
          const { all, own, seen } = await run(kind)
          round[kind] = { all, own }
          if (!kind) found[k].seen.push(...seen)
        }
        found[k].rounds.push(round)
      }
      if (performance.now() - began > seconds * 4000) break
    }
    const total = (list, of) => {
      const sum = {}
      for (const s of list)
        for (const [k, v] of Object.entries(of(s))) sum[k] = (sum[k] ?? 0) + v / list.length
      return sum
    }
    const result = []
    for (const [k, { rounds, seen }] of found.entries()) {
      await swap(sides[k])
      window.costs.start()
      const programs = window.pipelines(() => draw(view, (window.proofClock += 33)))
      const pipelines = window.costs.stop().pipelines || programs.reduce((n, rows) => n + rows.length, 0)
      await finished()
      const { triangles, calls } = window.meter
      const sums = Object.fromEntries(['own', 'draws', 'sent'].map((w) => [w, total(seen, (s) => s[w])]))
      result.push({ rounds, ...sums, triangles, calls, pipelines })
    }
    return result
  },
  // Every frame of a movement by itself: how long, and what our own code did in it.
  async journey({ frames, plain }) {
    if (plain !== undefined) window.renderProbe.plain = plain
    const list = []
    for (const [i, view] of [...Array(5).fill(frames[0]), ...frames].entries()) {
      const began = performance.now()
      window.costs.start()
      draw(view, (window.proofClock += 33))
      const own = performance.now() - began
      const seen = window.costs.stop()
      await finished()
      const { triangles, calls } = window.meter
      if (i >= 5)
        list.push({ ...seen, all: performance.now() - began, own, stages: seen.own, triangles, calls })
      await next()
    }
    return list
  },
  // The pictures of a movement. The first `lead` frames only settle.
  async film({ frames, lead }) {
    const list = []
    await rest(frames.at(-1), 0)
    await rest(frames[0], 0)
    for (const [i, view] of frames.entries()) {
      draw(view, i * 33)
      if (i >= lead) list.push(await png(await pixels()))
      else await finished()
      await next()
    }
    return list
  },
  // Stand still from the moment the finer shapes may come in, and look for the
  // largest change from one frame to the next in any patch of 32 pixels.
  async arrival({ view }) {
    let before
    const jumps = [],
      counts = []
    while (counts.length < 600 && !atRest(counts, 60)) {
      draw(view, 0)
      const now = await pixels()
      const light = lightness(now.data, now.width, now.height)
      if (before) {
        const map = light.map((v, k) => Math.abs(v - before[k]))
        jumps.push(patches(map, now.width, now.height)[0].value)
      }
      before = light
      counts.push(window.meter.triangles)
      await next()
    }
    // The first frames after a cut settle by themselves in every version.
    return {
      frames: jumps.length,
      first: Math.max(...jumps.slice(0, 5)),
      worst: Math.max(0, ...jumps.slice(5)),
    }
  },
  // The picture a visitor standing still ends up with: wait until it stops changing,
  // but for the last bits of a blend that goes on.
  async stand({ view, frames }) {
    let last,
      still = 0
    const own = []
    await rest(view, 0)
    for (let i = 0; i < frames || (still < 2 && i < frames + 40); i++) {
      const began = performance.now()
      draw(view, 0)
      own.push(performance.now() - began)
      const now = await pixels()
      if (i >= frames - 1) {
        const same = last && now.data.every((v, k) => Math.abs(v - last.data[k]) <= 2)
        still = same ? still + 1 : 0
        last = now
        await new Promise((done) => setTimeout(done, 100))
      } else await finished()
    }
    return {
      picture: await png(last),
      settled: still >= 2,
      own,
      calls: window.meter.calls,
      triangles: window.meter.triangles,
    }
  },
  /** What each camera draws, by object. Only for a version that joins its parts. */
  async census({ view, most }) {
    const { census } = await import('./census.js')
    return census(draw, view, { most, time: (window.proofClock += 33) })
  },
  // What the card spends on each kind of pass in a usual frame, where it can tell.
  async passes({ frames }) {
    if (!window.proofPasses) return
    const all = []
    for (const view of frames) {
      const passes = await window.proofPasses(async () => {
        draw(view, (window.proofClock += 33))
        await finished()
      })
      if (!passes) return
      const kinds = new Map()
      for (const p of passes) {
        const k = kinds.get(p.name) ?? { times: 0, draws: 0, own: 0, long: 0 }
        kinds.set(p.name, k)
        k.times++
        for (const n of ['draws', 'own', 'long']) k[n] += p[n]
      }
      all.push(kinds)
      await next()
    }
    const names = new Set(all.flatMap((kinds) => [...kinds.keys()]))
    // The mean, as some passes come only now and then.
    const mid = (name, n) => mean(all.map((kinds) => kinds.get(name)?.[n] ?? 0))
    return [...names].map((name) => ({
      name,
      times: +mid(name, 'times').toFixed(1),
      draws: Math.round(mid(name, 'draws')),
      own: mid(name, 'own'),
      long: mid(name, 'long'),
    }))
  },
  // A few frames from a place, so that it asks for what it needs.
  async visit(view) {
    for (let i = 0; i < (window.proofQuiet === 0 ? 1 : 3); i++) {
      draw(view, 0)
      await finished()
      await next()
    }
  },
  // Fine pieces are cut in the background and come over many frames. Waits until none is
  // missed, and a little more, as shadows are not drawn again in every frame. Says how
  // long that took and whether the room on the card was enough (a strain of 1).
  async complete({ view, most, more }) {
    const joined = window.renderProbe.joined
    if (!joined?.store?.()) return
    const began = performance.now()
    let frames = 0,
      calm = 0,
      there
    while (calm < more && frames < most) {
      draw(view, (window.proofClock += 33))
      await finished()
      await next()
      frames++
      const store = joined.store()
      const missing = store?.waits?.() || (joined.told?.()?.missed ?? 0) > 0
      calm = missing ? 0 : calm + 1
      if (!missing) there ??= performance.now() - began
    }
    return {
      frames,
      ms: there,
      missed: joined.told?.()?.missed,
      strain: joined.store()?.strain,
    }
  },
  async slowly({ view, time, samples }) {
    let sum, last
    for (let i = 0; i < samples; i++) {
      shift[0] = spread(i + 1, 2) - 0.5
      shift[1] = spread(i + 1, 3) - 0.5
      // Twice at first: the sun's shadow and the trees settle.
      if (!i) for (let k = window.proofQuiet === 0 ? 2 : 0; k < 3; k++) draw(view, time)
      draw(view, time)
      last = await pixels()
      sum ??= new Float32Array(last.data.length)
      for (let k = 0; k < sum.length; k++) sum[k] += last.data[k]
      await next()
    }
    shift[0] = shift[1] = 0
    for (let k = 0; k < sum.length; k++) last.data[k] = Math.round(sum[k] / samples)
    return png(last)
  },
  memory: () => window.meter.memory(),
}
window.proofClock = 0
window.proofDetail = (scene) => {
  const n = Number(query.get('proofDetail') ?? 1)
  const [x, z, reach] = (query.get('proofNear') ?? '').split(',').map(Number)
  if (n > 1) window.proofDetailMade = finerScene(scene, n, reach ? { x, z, reach } : undefined)
}
