// Opens two versions in turns and writes what gate.json asks for: { runs: [{ side, place, values, faults }] }.
//   node tools/gate/run.mjs <live url> <new url> <folder>
//     --openings=live,new,new,live   --set='{"every":0}' switches of renderProbe for the new one
//     --places=court  the hands only there, to settle one number   --only=hands,motion,leaps,glides,memory,without   --with=runs.json adds runs of before (live needn't run again)
// What couldn't be measured is left out, never written as 0. Then: node tools/gate/verdict.mjs <folder>/runs.json
import { chromium } from 'playwright'
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { installPasses } from '../proof/passes.js'
import { follows, mouse, trackpad, wheel } from './hand.mjs'
import { memoryOf } from './memory.mjs'
import { spreadOf } from './verdict.mjs'

const [live, fresh, out] = process.argv.slice(2).filter((a) => !a.startsWith('--'))
const option = (name, or) =>
  process.argv
    .find((a) => a.startsWith(`--${name}=`))
    ?.split('=')
    .slice(1)
    .join('=') ?? or
const openings = option('openings', 'live,new,new,live').split(',')
const set = JSON.parse(option('set', '{}'))
const only = option('only', 'hands,motion,leaps,glides,memory,without').split(',')
const places = option('places', 'court,Moser,flight').split(',')
const before = option('with') ? JSON.parse(readFileSync(option('with'), 'utf8')).runs : []
mkdirSync(out, { recursive: true })

const screen = { width: 1512, height: 982 }
const wait = (ms) => new Promise((ok) => setTimeout(ok, ms))
const middle = (list, part = 0.5) =>
  [...list].sort((a, b) => a - b)[Math.floor(part * (list.length - 1))]
const walks = {
  court: '0,-1.15,533.8,1.62,180,-12,1,-1',
  Moser: '0,183.6,-182.9,1.62,268,-6,1,-1',
  flight: '0,0.4,-300,45,180,-14,1,-1',
}
const slowed = ['court', 'Moser']
const pool = '0,183.6,-182.9,1.62,268,-12,1,-1'
// Where one jumps to: four photographs, Lalique's fountain and the bridge.
const leaps = {
  A73796X: '0,-235.843,55.848,2.7,249.84,0,1,-1',
  'CNAM-II-4': '0,-0.055,114.483,1.62,92.938,0.066,1,-1',
  'CNAM-II-80': '0,10.004,-94.566,1.72,-61.861,0.482,1,-1',
  'CNAM-XI-21': '0,4.175,29.877,1.72,101.671,0.235,1,-1',
  Lalique: '0,-1.15,502.5,1.62,0,-4,1,-1',
  bridge: '0,0,14,1.72,180,4,1,-1',
}
const glides = ['A47104S', 'A-144_0047']
const flags = ['--mute-audio', '--use-angle=metal', '--ignore-gpu-blocklist']

/** Runs in the page before its scripts. Notes each picture with the view it shows and when the card was through. */
function watch({ probe, load }) {
  const none = () => {}
  const view = (v) => ({ x: v.x, y: v.y, z: v.z, yaw: v.yaw })
  const g = (window.gate = { pics: [], turns: [], hand: 0, slow: false, lost: 0, triangles: 0 })
  window.renderProbe = { asVisited: true, begin: none, end: none, frame: none, mark: none, ...probe }
  renderProbe.present = (_, triangles) => (g.triangles = triangles)
  let last, canvas, card
  g.drawn = (wanted, look) => {
    g.wanted = wanted
    last = {
      at: performance.now(),
      drawn: true,
      ...view(wanted),
      fov: look?.at.fov,
      rise: look?.at.rise,
      triangles: g.triangles,
    }
  }
  g.moved = (shown) => (last = { at: performance.now(), drawn: false, ...view(shown) })
  // Told by what the page has heard of the hand when a turn of the screen begins.
  let held
  addEventListener('pointerdown', (e) => (held = e.clientX), true)
  addEventListener('pointerup', () => (held = undefined), true)
  addEventListener(
    'pointermove',
    (e) => {
      if (held !== undefined) {
        g.hand += e.clientX - held
        held = e.clientX
      }
    },
    true,
  )
  const turn = () => {
    if (g.wanted) g.turns.push({ at: performance.now(), hand: g.hand, ...view(g.wanted) })
    requestAnimationFrame(turn)
  }
  requestAnimationFrame(turn)
  if (!window.GPUAdapter) return
  const ask = GPUAdapter.prototype.requestDevice
  GPUAdapter.prototype.requestDevice = async function (...a) {
    const device = await ask.apply(this, a)
    device.lost.then(() => g.lost++)
    card ??= window.gateLoad(device)
    return device
  }
  const take = GPUCanvasContext.prototype.getCurrentTexture
  GPUCanvasContext.prototype.getCurrentTexture = function () {
    canvas = this.canvas
    return take.call(this)
  }
  const { submit } = GPUQueue.prototype
  GPUQueue.prototype.submit = function (list) {
    submit.call(this, list)
    if (!canvas) return
    const one = last ?? { at: performance.now() }
    if (g.slow && one.drawn) submit.call(this, [card(load)])
    if (g.grab) g.grab(createImageBitmap(canvas))
    canvas = last = undefined
    g.pics.push(one)
    this.onSubmittedWorkDone().then(() => (one.done = performance.now()))
  }
  /** The picture as it is shown next, small: brightness of 252 x 164 dots, or of all of them. */
  g.look = async (width = 252, height = 164) => {
    const bitmap = await Promise.race([
      new Promise((ok) => (g.grab = ok)),
      new Promise((ok) => setTimeout(ok, 400)),
    ])
    g.grab = undefined
    // At rest nothing new may be drawn. Then the canvas still has the last picture.
    const from = bitmap ?? document.querySelector('#view')
    const small = new OffscreenCanvas(width || from.width, height || from.height)
    const pen = small.getContext('2d', { willReadFrequently: true })
    pen.imageSmoothingQuality = 'high'
    pen.drawImage(from, 0, 0, small.width, small.height)
    const { data } = pen.getImageData(0, 0, small.width, small.height)
    const grey = new Uint8Array(small.width * small.height)
    for (let i = 0; i < grey.length; i++)
      grey[i] = 0.2126 * data[4 * i] + 0.7152 * data[4 * i + 1] + 0.0722 * data[4 * i + 2]
    return { at: performance.now(), grey, width: small.width }
  }
  /** How much detail a picture holds: how far each dot lies from those around it. */
  g.detail = async () => {
    const { grey, width } = await g.look(1512, 982)
    let sum = 0
    for (let i = width + 1; i < grey.length - width - 1; i++)
      sum += Math.abs(4 * grey[i] - grey[i - 1] - grey[i + 1] - grey[i - width] - grey[i + width])
    return sum / grey.length
  }
}
/** Makes work for the card: a square of 1024 dots whose every dot counts so many times. */
function loader() {
  window.gateLoad = (device) => {
    const code = `@group(0) @binding(0) var<uniform> n:vec4u;
      @vertex fn v(@builtin(vertex_index) i:u32)->@builtin(position) vec4f{return vec4f(f32(i&1)*4-1,f32(i>>1)*4-1,0,1);}
      @fragment fn f(@builtin(position) p:vec4f)->@location(0) vec4f{var a=p.x;for(var i=0u;i<n.x;i++){a=fract(sin(a+p.y)*43758.5);}return vec4f(a);}`
    const module = device.createShaderModule({ code })
    const pipeline = device.createRenderPipeline({
      layout: 'auto',
      vertex: { module },
      fragment: { module, targets: [{ format: 'rgba8unorm' }] },
    })
    const target = device
      .createTexture({ size: [1024, 1024], format: 'rgba8unorm', usage: 16 })
      .createView()
    const buffer = device.createBuffer({ size: 16, usage: 72 })
    const group = device.createBindGroup({
      layout: pipeline.getBindGroupLayout(0),
      entries: [{ binding: 0, resource: { buffer } }],
    })
    return (times) => {
      device.queue.writeBuffer(buffer, 0, new Uint32Array([times, 0, 0, 0]))
      const encoder = device.createCommandEncoder()
      const pass = encoder.beginRenderPass({
        colorAttachments: [{ view: target, loadOp: 'clear', storeOp: 'store' }],
      })
      pass.setPipeline(pipeline)
      pass.setBindGroup(0, group)
      pass.draw(3)
      pass.end()
      return encoder.finish()
    }
  }
}

async function browser(more) {
  const folder = mkdtempSync(join(tmpdir(), 'gate-'))
  const context = await chromium.launchPersistentContext(folder, {
    channel: 'chromium',
    args: [...flags, ...more],
    viewport: screen,
    deviceScaleFactor: 2,
  })
  const page = context.pages()[0] ?? (await context.newPage())
  page.setDefaultTimeout(60000)
  return {
    page,
    folder,
    close: async () => {
      await context.close()
      rmSync(folder, { recursive: true, force: true })
    },
  }
}

/** How many turns of the loader's loop take the card so many ms. Once for all openings, so that both sides carry the same. */
async function weigh(url, ms) {
  const { page, close } = await browser(['--enable-unsafe-webgpu'])
  await page.addInitScript(loader)
  await page.goto(url + 'robots.txt')
  const load = await page.evaluate(async (ms) => {
    const device = await (
      await navigator.gpu.requestAdapter({ powerPreference: 'high-performance' })
    ).requestDevice()
    const work = gateLoad(device)
    let times = 200
    // An idle card runs slowly, so it is kept at work for a while.
    for (let i = 0; i < 16; i++) {
      const from = performance.now()
      for (let k = 0; k < 12; k++) device.queue.submit([work(times)])
      await device.queue.onSubmittedWorkDone()
      times = Math.max(
        10,
        Math.round(times * Math.min(2, Math.max(0.5, ms / ((performance.now() - from) / 12)))),
      )
    }
    return times
  }, ms)
  await close()
  return load
}

/** What the numbers of one hand say: [asked, shown] for every turn of the screen, and the pictures that came. */
function hand(told, name) {
  const pics = told.pics.filter((p) => p.done).sort((a, b) => a.done - b.done)
  const drawn = pics.filter((p) => p.drawn)
  const result = {
    gaps: drawn.slice(1).map((p, i) => p.done - drawn[i].done),
    triangles: drawn.map((p) => p.triangles),
  }
  if (name === 'walk' || told.swaps < 1 || drawn.length < 10) return result
  let k = -1
  const pairs = []
  for (const turn of told.turns) {
    while (pics[k + 1]?.done <= turn.at) k++
    if (k >= 0) pairs.push([turn, pics[k]])
  }
  if (name !== 'mouse')
    return Object.assign(
      result,
      follows(
        pairs.map(([t]) => t.y),
        pairs.map(([, p]) => p.y),
      ),
      { off: undefined },
    )
  // The mouse is held against its own way. How far a dot turns the view, the page's own view tells.
  const round = (list) =>
    list.reduce(
      (all, v) => (
        all.push(all.length ? all.at(-1) + ((((v - all.at(-1)) % 360) + 540) % 360) - 180 : v),
        all
      ),
      [],
    )
  const yaw = round(pairs.map(([t]) => t.yaw)),
    seen = round(pairs.map(([, p]) => p.yaw)),
    moved = pairs.map(([t]) => t.hand)
  const mean = (l) => l.reduce((a, b) => a + b, 0) / l.length,
    [mh, my] = [mean(moved), mean(yaw)]
  const each =
    moved.reduce((s, h, i) => s + (h - mh) * (yaw[i] - my), 0) /
    moved.reduce((s, h) => s + (h - mh) ** 2, 0)
  const start = yaw[0] - each * moved[0]
  return Object.assign(
    result,
    follows(
      moved.map((h) => start + each * h),
      seen,
    ),
    { each },
  )
}

const apart = (a, b, i) => Math.abs(a[i] - b[i]) > 10
/** What the stills after a jump say, beside the one after twelve seconds. Water that runs is left out. */
function settled(stills, t0) {
  const end = stills.at(-1).grey,
    late = stills.filter((s) => s.at - t0 > 8000)
  const wide = stills[0].width,
    near = [0, 1, 2, 3].flatMap((n) => [n, -n, n * wide, -n * wide])
  const moved = Array.from(end, (_, i) => late.some((s) => apart(s.grey, end, i)))
  const runs = moved.map((_, i) => near.some((n) => moved[i + n]))
  const count = runs.reduce((n, r) => n + !r, 0)
  const share = (s) =>
    (100 * end.reduce((n, _, i) => n + (!runs[i] && apart(s.grey, end, i)), 0)) / count
  const all = stills.map((s) => ({ s: (s.at - t0) / 1000, share: share(s) }))
  const last = all.findLastIndex((a) => a.share > 0.5)
  return {
    right: all[last + 1]?.s ?? all.at(-1).s,
    changes: Math.max(0, ...all.filter((a) => a.s >= 1).map((a) => a.share)),
    all,
  }
}
/** Mean brightness of twelve by eight fields. */
function fields({ grey, width }) {
  const height = grey.length / width,
    sum = Array(96).fill(0),
    n = Array(96).fill(0)
  grey.forEach((v, i) => {
    const f =
      12 * Math.floor((8 * Math.floor(i / width)) / height) + Math.floor((12 * (i % width)) / width)
    sum[f] += v
    n[f]++
  })
  return sum.map((s, f) => s / n[f])
}
const unlike = (a, b) => Math.max(...a.map((v, i) => Math.abs(v - b[i]) / Math.max(24, b[i])))
/** Pictures of a film after which the next differs far more than those around: something leaps or flashes. */
function snaps(film) {
  const unlike = (a, b) => a.grey.reduce((s, v, i) => s + Math.abs(v - b.grey[i]), 0) / a.grey.length
  // A screen shows the same picture twice where none is new, or hardly another.
  const steps = film.slice(1).map((p, i) => unlike(p, film[i])),
    kept = film.slice(0, 1)
  const same = Math.max(0.12, 0.1 * middle(steps, 0.85))
  for (const p of film) if (unlike(p, kept.at(-1)) > same) kept.push(p)
  const far = kept.slice(1).map((p, i) => unlike(p, kept[i])),
    fast = far.map((d, i) => d / Math.max(16, kept[i + 1].at - kept[i].at))
  const found = []
  for (let i = 1; i < fast.length - 1; i++) {
    const times = (list, none) =>
      list[i] /
      (none + Math.max(middle(list.slice(Math.max(0, i - 4), i)), middle(list.slice(i + 1, i + 5))))
    // Large beside its neighbours, and not only because it came late or early.
    const much = Math.min(times(far, 0.4), times(fast, 0.012))
    if (far[i] > 4 && much > 2.5)
      found.push({ at: Math.round(kept[i + 1].at), far: +far[i].toFixed(1), times: +much.toFixed(1) })
  }
  return found
}
/** A visit that is only weighed, as weighing would disturb the times: the page loads, then the places that take most. */
async function weight(side, number) {
  const { page, folder, close } = await browser(['--enable-unsafe-webgpu'])
  const memory = memoryOf(folder)
  let failed
  try {
    await page.goto(side === 'live' ? live : fresh)
    await page.waitForSelector('#poster.ready')
    await wait(8000)
    await page.click('#poster')
    await page.waitForSelector('#outlook', { state: 'detached' })
    for (const [place, h] of Object.entries({
      court: walks.court,
      Moser: walks.Moser,
      bridge: leaps.bridge,
      Lalique: leaps.Lalique,
      'court again': walks.court,
    })) {
      memory.at(place)
      await page.evaluate((h) => (location.hash = `#${h},explore`), h)
      await wait(8000)
    }
  } catch (e) {
    failed = e.message.slice(0, 200)
  }
  const read = await memory.stop()
  await close()
  console.log(side, 'memory', JSON.stringify(read), failed ?? '')
  // Half a visit has no highest memory.
  const values = failed || read.peak === undefined ? {} : { memory: read.peak }
  return {
    side,
    runs: [{ side, opening: number, place: 'visit', values, read, failed }],
    pictures: {},
    gpu: true,
    weighed: true,
  }
}

/** One visit with a browser of its own. */
async function visit(side, number, load, gpu = true) {
  const began = Date.now(),
    url = side === 'live' ? live : fresh
  const { page, close } = await browser(
    gpu
      ? ['--enable-unsafe-webgpu', '--enable-dawn-features=allow_unsafe_apis']
      : ['--disable-features=WebGPU,WebGPUService'],
  )
  const faults = {},
    said = [],
    runs = [],
    notes = {},
    black = [],
    pictures = {}
  let swaps = 0
  const put = (place, values, more = {}) =>
    runs.push({
      side,
      opening: number,
      place,
      values: Object.fromEntries(Object.entries(values).filter(([, v]) => Number.isFinite(v))),
      ...more,
    })
  page.on('console', (m) => ['error', 'warning'].includes(m.type()) && said.push(m.text().slice(0, 300)))
  page.on('pageerror', (e) => said.push(e.message.slice(0, 300)))
  page.on('crash', () => (faults.lost = 1))
  // The page doesn't tell which view a picture shows, so its built script is made to: where it draws, and where it moves one.
  await page.route(/\.js(\?|$)/, async (route) => {
    const response = await route.fetch(),
      I = '[\\w$]+'
    const body = (await response.text())
      .replace(
        new RegExp(
          `if\\((${I})\\((${I}),(${I})\\?Math\\.max\\(0,e-(${I})\\):0,(${I}),\\5&&(${I})\\.crop\\(\\),(${I}),(${I})\\?\\.at\\),(${I})\\)`,
        ),
        (all, a, wanted, c, d, e, f, g, look) => (
          swaps++,
          all.replace('if(', `if(globalThis.gate?.drawn(${wanted},${look}),`)
        ),
      )
      .replace(
        new RegExp(`,(${I})=(${I})\\?(${I})\\((${I}),\\2,(${I})\\):\\4;`),
        (all, shown) => `${all}globalThis.gate?.moved(${shown});`,
      )
    await route.fulfill({ response, body })
  })
  if (gpu) {
    await page.addInitScript(installPasses)
    await page.addInitScript(loader)
  } else
    await page.addInitScript(() =>
      Object.defineProperty(Navigator.prototype, 'gpu', { get: () => undefined }),
    )
  await page.addInitScript(watch, { probe: side === 'new' ? set : {}, load })
  const devtools = await page.context().newCDPSession(page)
  await page.goto(url)
  await page.waitForSelector('#poster.ready')
  await page.click('#poster')
  await page.waitForSelector('#outlook', { state: 'detached' })
  await wait(2000)
  const go = (h) =>
    page.evaluate((h) => {
      location.hash = `#${h},explore`
    }, h)
  const arrive = async (h) => {
    await go(h === leaps.bridge ? walks.flight : leaps.bridge)
    await wait(500)
    await go(h)
  }
  const part = async (name, work) => {
    if (!gpu || !only.includes(name)) return
    const from = Date.now()
    // One part that fails must not take the others along.
    await work().catch((e) => ((notes.failed ??= {})[name] = e.message.slice(0, 200)))
    ;(notes.seconds ??= {})[name] = Math.round((Date.now() - from) / 1000)
  }
  const look = async () => {
    const l = await page.evaluate(async () => {
      const { at, grey, width } = await gate.look()
      let s = ''
      for (const v of grey) s += String.fromCharCode(v)
      return { at, width, grey: btoa(s) }
    })
    l.grey = new Uint8Array(Buffer.from(l.grey, 'base64'))
    black.push(l.grey.reduce((n, v) => n + (v < 6), 0) / l.grey.length)
    return l
  }
  const still = async (name) => {
    const l = await look()
    pictures[name] = fields(l)
    await page.screenshot({
      path: join(out, `${number}-${side}${gpu ? '' : '-without'}-${name}.jpg`),
      type: 'jpeg',
      quality: 88,
    })
  }

  const events = async (list, send) => {
    const t0 = performance.now()
    const sent = []
    for (const [t, by] of list) {
      const left = t0 + t - performance.now()
      if (left > 1) await wait(left)
      sent.push(send(by).catch(() => {}))
    }
    await Promise.all(sent)
  }
  const inputs = {
    mouse: async () => {
      let x = 110
      await page.mouse.move(x, 480)
      await page.mouse.down()
      await events(mouse({ speed: 120 / 0.19, ms: 4000 }), (by) => page.mouse.move((x += by), 480))
      await page.mouse.up()
    },
    trackpad: () => events(trackpad(), (by) => page.mouse.wheel(0, by)),
    wheel: () => events(wheel({ notches: 12 }), (by) => page.mouse.wheel(0, by)),
    walk: async () => {
      await page.keyboard.down('a')
      await wait(1300)
      await page.keyboard.up('a')
      await page.keyboard.down('d')
      await wait(1300)
      await page.keyboard.up('d')
    },
  }
  async function hands(place, slow) {
    await page.evaluate((slow) => (gate.slow = slow), slow)
    await page.mouse.move(756, 480)
    const all = {}
    for (const [name, move] of Object.entries(inputs)) {
      if (slow && name === 'wheel') continue
      await page.evaluate(() => {
        gate.pics = []
        gate.turns = []
        gate.hand = 0
      })
      await move()
      await wait(150)
      all[name] = hand(
        { ...(await page.evaluate(() => ({ pics: gate.pics, turns: gate.turns }))), swaps },
        name,
      )
    }
    await page.evaluate(() => (gate.slow = false))
    const gaps = Object.values(all).flatMap((h) => h.gaps),
      worst = (k) =>
        Math.max(
          ...Object.values(all)
            .map((h) => h[k])
            .filter(Number.isFinite),
        )
    const values =
      swaps && gaps.length
        ? {
            off: all.mouse.off,
            held: 100 * worst('held'),
            uneven: worst('uneven'),
            drawn: (1000 * gaps.length) / gaps.reduce((a, b) => a + b, 0),
            late: (100 * gaps.filter((g) => g > 34).length) / gaps.length,
            longest: Math.max(...gaps),
          }
        : {}
    const hands = Object.fromEntries(
      Object.entries(all).map(([k, { gaps, triangles, ...h }]) => [k, { ...h, pictures: gaps.length }]),
    )
    return { values, hands, triangles: middle(Object.values(all).flatMap((h) => h.triangles)) / 1e6 }
  }
  /** The card's time for a drawn picture while the view turns a little to and fro. */
  async function card() {
    let on = true
    await page.mouse.move(756, 420)
    await page.mouse.down()
    const turning = (async () => {
      for (let t = 0; on; t += 8) {
        await page.mouse.move(756 + 22 * Math.sin(t / 350), 420)
        await wait(8)
      }
    })()
    await wait(300)
    const sums = await page.evaluate(async () => {
      const list = [],
        turn = () => new Promise((ok) => requestAnimationFrame(ok))
      for (const from = performance.now(); performance.now() - from < 2500; await turn()) {
        const passes = await proofPasses?.(turn)
        // A picture that is only moved has next to no draws.
        if (passes?.reduce((n, p) => n + p.draws, 0) > 60)
          list.push(passes.reduce((s, p) => s + p.own, 0))
      }
      return list
    })
    on = false
    await turning
    await page.mouse.up()
    return sums.length > 9 ? middle(sums) : undefined
  }

  await part('hands', async () => {
    for (const [place, h] of Object.entries(walks)) {
      if (!places.includes(place)) continue
      await arrive(h)
      await wait(6000)
      const shapes = (await page.evaluate(() => gate.triangles)) / 1e6
      await still(place)
      const { values, hands: each, triangles } = await hands(place, false)
      put(place, { ...values, card: await card(), shapes: shapes || undefined }, { hands: each })
      put(`${place}, moving`, { shapes: triangles })
      if (!slowed.includes(place)) continue
      const slow = await hands(place, true)
      put(`${place}, slowed`, slow.values, { hands: slow.hands, triangles: slow.triangles })
    }
  })
  await part('motion', async () => {
    for (const [place, h] of [
      ["Moser's pool", pool],
      ['court', walks.court],
    ]) {
      await arrive(h)
      await wait(5000)
      const kept = []
      for (const key of ['a', 'd']) {
        await page.keyboard.down(key)
        await wait(900)
        const moving = []
        for (let i = 0; i < 3; i++) moving.push(await page.evaluate(() => gate.detail()))
        await page.keyboard.up(key)
        // The same place at rest, so that nothing else is in the picture.
        await wait(1800)
        kept.push((100 * middle(moving)) / (await page.evaluate(() => gate.detail())))
      }
      put(place, { motion: (kept[0] + kept[1]) / 2 })
    }
  })
  await part('leaps', async () => {
    for (const [place, h] of Object.entries(leaps)) {
      if (place === 'bridge') {
        await go(walks.flight)
        await wait(1000)
      }
      const t0 = await page.evaluate((h) => {
        location.hash = `#${h},explore`
        return performance.now()
      }, h)
      const stills = []
      for (let t = 300; t <= 12000; t = t < 3000 ? t + 250 : t + 1000) {
        await wait(Math.max(0, t - (await page.evaluate((t0) => performance.now() - t0, t0))))
        stills.push(await look())
      }
      const { all, ...values } = settled(stills, t0),
        end = fields(stills.at(-1))
      const dark = stills.filter((s) => s.at - t0 > 2900).map((s) => unlike(fields(s), end))
      pictures[place] = end
      await page.screenshot({
        path: join(out, `${number}-${side}-${place}.jpg`),
        type: 'jpeg',
        quality: 88,
      })
      // Water that falls changes a field by a few percent of itself.
      put(place, values, {
        faults: { dark: Math.max(...dark) > 0.12 ? 1 : 0 },
        stills: all,
        dark: Math.max(...dark),
      })
    }
  })
  await part('glides', async () => {
    for (const id of glides) {
      await go(leaps.bridge)
      await wait(700)
      await page.evaluate(() => {
        location.hash = '#archive'
      })
      await page
        .locator('nav >> text=Archive')
        .first()
        .click({ timeout: 3000 })
        .catch(() => {})
      await wait(1500)
      const tile = page.locator(`.tile[data-photo="${id}"]`)
      await page.mouse.move(756, 600)
      // Tiles come as one scrolls.
      for (let i = 0; i < 60 && !(await tile.count()); i++) {
        await page.mouse.wheel(0, 3000)
        await wait(150)
      }
      await tile.scrollIntoViewIfNeeded({ timeout: 5000 })
      await tile.click()
      await page.waitForFunction(() =>
        document.querySelector('dialog[open]')?.className.includes('live'),
      )
      await wait(1000)
      await page.evaluate(() => {
        gate.pics = []
      })
      // Filmed from the screen: the page may lay the canvas out wrongly, too.
      const cast = [],
        hear = (e) => {
          cast.push([1000 * e.metadata.timestamp, e.data])
          devtools.send('Page.screencastFrameAck', { sessionId: e.sessionId }).catch(() => {})
        }
      devtools.on('Page.screencastFrame', hear)
      await page.locator('#stepIn').click()
      await devtools.send('Page.startScreencast', {
        format: 'jpeg',
        quality: 80,
        maxWidth: 756,
        maxHeight: 491,
        everyNthFrame: 1,
      })
      await wait(2600)
      await devtools.send('Page.stopScreencast')
      devtools.off('Page.screencastFrame', hear)
      const film = await page.evaluate(async (cast) => {
        const pen = new OffscreenCanvas(252, 164).getContext('2d', { willReadFrequently: true }),
          all = []
        for (const [at, data] of cast) {
          pen.drawImage(
            await createImageBitmap(await (await fetch('data:image/jpeg;base64,' + data)).blob(), {
              resizeWidth: 252,
              resizeHeight: 164,
              resizeQuality: 'high',
            }),
            0,
            0,
          )
          const { data: d } = pen.getImageData(0, 24, 252, 116)
          let s = ''
          for (let i = 0; i < d.length; i += 4)
            s += String.fromCharCode(0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2])
          all.push({ at, grey: btoa(s) })
        }
        return all
      }, cast)
      for (const f of film) {
        f.grey = new Uint8Array(Buffer.from(f.grey, 'base64'))
        black.push(f.grey.reduce((n, v) => n + (v < 6), 0) / f.grey.length)
      }
      const t0 = film[0]?.at
      for (const f of film) f.at -= t0
      const pics = await page.evaluate(() => gate.pics),
        way = pics.filter((p) => p.at - pics[0]?.at < 2500 && p.drawn && p.x !== undefined)
      if (!swaps || way.length < 5) throw Error('no glide seen into ' + id)
      const gaps = way.slice(1).map((p, i) => p.done - way[i].done),
        jumps = snaps(film)
      put(
        'glide into ' + id,
        {
          drawn: (1000 * gaps.length) / (way.at(-1).done - way[0].done),
          late: (100 * gaps.filter((g) => g > 34).length) / gaps.length,
          longest: Math.max(...gaps),
          shapes: middle(way.map((p) => p.triangles)) / 1e6,
        },
        { faults: { snaps: jumps.length }, jumps, filmed: film.length },
      )
      await wait(500)
    }
  })
  if (!gpu)
    for (const [place, h] of [
      ...Object.entries(walks),
      ['Lalique', leaps.Lalique],
      ['bridge', leaps.bridge],
    ]) {
      await arrive(h)
      await wait(7000)
      await still(place)
    }
  // Whatever a page says while it is being closed doesn't count.
  const heard = [...said],
    lost = (faults.lost ?? 0) + (await page.evaluate(() => gate.lost).catch(() => 1))
  await close()
  notes.black = Math.max(0, ...black)
  // Without the switch for shown views these numbers mean nothing.
  put(
    'all',
    {},
    {
      faults: { console: heard.length, lost, black: black.filter((b) => b > 0.85).length },
      said: [...new Set(heard)].slice(0, 8),
      swaps,
      notes,
      seconds: Math.round((Date.now() - began) / 1000),
    },
  )
  console.log(
    side,
    gpu ? '' : 'without WebGPU',
    Math.round((Date.now() - began) / 1000),
    's',
    JSON.stringify(notes),
    heard.length ? [...new Set(heard)].slice(0, 3) : 'console empty',
    `views told ${swaps}`,
  )
  return { side, runs, pictures, gpu }
}

const began = Date.now(),
  visits = []
const load = before.find((r) => r.load)?.load ?? (await weigh(fresh, 24))
console.log('the slowed card counts', load, 'times more for each picture')
const save = () => {
  const runs = structuredClone([...before, ...visits.flatMap((v) => v.runs)])
  // Finished pictures of the same place: the new version's beside live's, and each beside others of its own side.
  const found = [
    ...before
      .filter((r) => r.fields)
      .map((r) => ({ side: r.side, gpu: true, pictures: r.fields, old: true })),
    ...visits.filter((v) => !v.weighed),
  ]
  const mean = (l) => l.reduce((a, b) => a + b, 0) / l.length
  for (const v of found) {
    if (!v.gpu) {
      const own = found.find((o) => o.gpu && o.side === v.side)
      const missing = own
        ? Object.entries(v.pictures)
            .filter(
              ([p, f]) =>
                own.pictures[p] &&
                f.filter(
                  (x, i) => Math.abs(x - own.pictures[p][i]) > 0.25 * Math.max(24, own.pictures[p][i]),
                ).length > 4,
            )
            .map(([p]) => p)
        : undefined
      runs.push({
        side: v.side,
        place: 'without',
        values: {},
        faults: missing ? { without: missing.length } : {},
        missing,
      })
      continue
    }
    if (v.old) continue
    runs.push({ side: v.side, place: 'fields', values: {}, fields: v.pictures, load })
    for (const [place, f] of Object.entries(v.pictures)) {
      const others = found.filter((o) => o !== v && o.gpu && o.pictures[place]),
        lives = others.filter((o) => o.side === 'live'),
        same = others.filter((o) => o.side === v.side)
      const run = { side: v.side, place, values: {}, faults: {} }
      if (lives.length)
        run.values.still = 100 * Math.abs(mean(f) / mean(lives.map((o) => mean(o.pictures[place]))) - 1)
      if (same.length) {
        run.apart = Math.max(...same.map((o) => unlike(f, o.pictures[place])))
        run.faults.dark = run.apart > 0.12 ? 1 : 0
      }
      runs.push(run)
    }
  }
  writeFileSync(
    join(out, 'runs.json'),
    JSON.stringify(
      {
        runs, // One and the same build on both sides: every opening tells of chance.
        spread: spreadOf(live === fresh ? runs.map((r) => ({ ...r, side: 'live' })) : runs),
        minutes: (Date.now() - began) / 60000,
      },
      null,
      1,
    ),
  )
}
for (const [i, side] of openings.entries()) {
  if (only.some((part) => part !== 'memory' && part !== 'without'))
    visits.push(await visit(side, i + 1, load))
  if (only.includes('memory')) visits.push(await weight(side, i + 1))
  save()
}
if (only.includes('without'))
  for (const side of new Set(openings)) {
    visits.push(await visit(side, 0, load, false))
    save()
  }
console.log('minutes', ((Date.now() - began) / 60000).toFixed(1))
process.exit(0)
