// A garden that every turn of the screen shows anew, drawn for each turn or only for every second or third
// and moved in between (src/marquetry/between.ts). For tests/marquetry/between.mjs.
import { within } from '../../src/app/moved.ts'
import * as T from 'three'
import { betweenOn } from '/src/marquetry/between.ts'
import { beatsOn, follows, lastOf } from '/src/marquetry/beats.ts'
import { openWebGPU } from '/src/marquetry/webgpu.ts'

/** What moving gets wrong first: thin bars, leaves, posts close by with much behind them, and water. */
function garden() {
  const scene = new T.Scene()
  scene.background = new T.Color(0.55, 0.7, 0.9)
  const sun = new T.DirectionalLight(0xfff0dd, 3)
  sun.position.set(4, 7, 3)
  scene.add(new T.HemisphereLight(0xcfe0ff, 0x605040, 1.6), sun)
  let seed = 1
  const chance = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  const plain = (color, more) => new T.MeshStandardMaterial({ color, ...more })
  const put = (shape, finish, x, y, z) => {
    const mesh = new T.Mesh(shape, finish)
    mesh.position.set(x, y, z)
    scene.add(mesh)
    return mesh
  }
  const box = (w, h, d, x, y, z, color) => put(new T.BoxGeometry(w, h, d), plain(color), x, y, z)
  // Gravel, so that anything soft or swimming shows.
  const size = 512,
    grain = new Uint8Array(4 * size * size).fill(255)
  for (let i = 0; i < grain.length; i += 4) grain.fill(130 + 100 * chance(), i, i + 3)
  const gravel = new T.DataTexture(grain, size, size)
  Object.assign(gravel, {
    ...{ wrapS: T.RepeatWrapping, wrapT: T.RepeatWrapping, colorSpace: T.SRGBColorSpace },
    ...{ minFilter: T.LinearMipmapLinearFilter, magFilter: T.LinearFilter },
    ...{ generateMipmaps: true, anisotropy: 8, needsUpdate: true },
  })
  gravel.repeat.set(20, 20)
  put(new T.PlaneGeometry(120, 120), plain(0xd8c8a8, { map: gravel }), 0, 0, 0).rotation.x = -Math.PI / 2
  box(40, 12, 1, 0, 6, -26, 0xe8dcc4)
  for (let i = -9; i < 10; i++) {
    box(0.5, 11, 0.4, i * 2.1, 5.5, -25.3, 0xf5ecd8)
    for (let k = 0; k < 3; k++) box(1, 1.9, 0.1, i * 2.1 + 1.05, 2 + k * 3.4, -25.45, 0x30404a)
  }
  for (let i = 0; i < 9; i++) {
    const [x, z] = [((i % 3) - 1) * 2.2 + 0.4, -1.5 - Math.floor(i / 3) * 3]
    put(new T.CylinderGeometry(0.09, 0.11, 1.75, 24), plain(0x7a4a2a), x, 0.87, z)
    put(new T.SphereGeometry(0.16, 24, 16), plain(0xc9a13a), x, 1.85, z)
  }
  const at = new T.Matrix4()
  const many = (shape, finish, count, place) => {
    const mesh = new T.InstancedMesh(shape, finish, count)
    for (let i = 0; i < count; i++) mesh.setMatrixAt(i, place(i))
    mesh.frustumCulled = false
    scene.add(mesh)
    return mesh
  }
  many(new T.CylinderGeometry(0.009, 0.009, 1, 6), plain(0x202522), 180, (i) =>
    at.makeTranslation(-9 + i * 0.1, 0.5, -4.2),
  )
  // A wall of large stones and a hedge with gaps right behind the posts. Where these uncover them nothing even
  // is there that would hide a streak.
  const stones = new Uint8Array(4 * 64 * 64).fill(255)
  for (let i = 0; i < stones.length; i += 4)
    stones.set([60 + 180 * chance(), 60 + 160 * chance(), 40 + 120 * chance()], i)
  // Its picture comes from outside, and anew with each one that is drawn, while the way to the card is held.
  const painted = Object.assign(document.createElement('canvas'), { width: 64, height: 64 })
  painted.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(stones), 64, 64), 0, 0)
  const wall = new T.CanvasTexture(painted)
  wall.colorSpace = T.SRGBColorSpace
  put(new T.PlaneGeometry(5, 2.2), plain(0xffffff, { map: wall }), 2.6, 1.1, -8.4)
  for (const y of [0.1, 1]) box(18, 0.03, 0.03, 0, y, -4.2, 0x202522)
  const crowns = [
    [-5, 2.6, -7, 1.4],
    [-1.2, 3, -10, 1.8],
    [3.2, 2.4, -6.5, 1.3],
    [6, 3, -9, 1.6],
    [1, 0.45, -3.2, 0.4],
  ]
  const turn = new T.Quaternion(),
    one = new T.Vector3(1, 1, 1)
  many(new T.CircleGeometry(0.05, 5), plain(0x5f8f3a, { side: T.DoubleSide }), 14000, (i) => {
    const [x, y, z, r] = crowns[i % 5]
    const off = new T.Vector3()
    do off.set(...[0, 0, 0].map(() => chance() * 2 - 1))
    while (off.length() > 1)
    turn.setFromEuler(new T.Euler(...[0, 0, 0].map(() => 6 * chance())))
    return at.compose(new T.Vector3(x, y, z).addScaledVector(off, r), turn, one)
  })
  for (const [x, , z, r] of crowns) if (r > 1) box(0.16, 2.6, 0.16, x, 1.3, z, 0x4a3526)
  const drops = Array.from({ length: 2500 }, () => [chance(), chance() * 6.28, chance()])
  const water = many(new T.SphereGeometry(0.018, 6, 4), plain(0xffffff), drops.length, () => at)
  return {
    scene,
    pours(seconds) {
      wall.needsUpdate = true
      drops.forEach(([from, way, wide], i) => {
        const u = ((seconds / 1.3 + from) % 1) * 1.3,
          r = (0.35 + 0.25 * wide) * u
        const high = 0.3 + 4.6 * (0.8 + 0.2 * wide) * u - 4.9 * u * u
        at.makeTranslation(-2.6 + Math.cos(way) * r, high, -5.6 + Math.sin(way) * r)
        water.setMatrixAt(i, at)
      })
      water.instanceMatrix.needsUpdate = true
    },
  }
}

const stop = 0.4
/** Where one is and looks after so many seconds: x, z and the turn. */
export const ways = {
  sideways: (t) => [1.45 * t - 1, 3, 0],
  quick: (t) => [4 * t - 1.5, 3, 0],
  forward: (t) => [0.9, 4 - 4 * t, 0],
  turning: (t) => [0, 2.5, 2.1 * t - 0.8],
  // Sets off, stops and turns back, so what was foreseen is wrong.
  // Stops, and has all dots of the screen from then on.
  stops: (t) => [2 * Math.min(t, stop) - 1, 2.5, 1.2 * Math.min(t, stop)],
  astray: (t) => [Math.sin(5 * t) - 0.3, 2.5, 0.5 * Math.sin(7 * t)],
  // A flick of the mouse out of rest: 90 degrees in a third of a second.
  flick: (t) => [0, 2.5, 1.57 * T.MathUtils.smoothstep(t, 0.33, 0.66) - 0.8],
  // One walks on at once where one has just leapt to.
  leapt: (t) => [4 * t - 2, 3, 0.6 * t],
  // As sideways, but the page misses some turns.
  uneven: (t) => [1.45 * t - 1, 3, 0],
}
/** When a turn is, in turns that all come. */
const when = { uneven: (k) => k + Math.floor(k / 3) + 2 * Math.floor(k / 5) }
/** After which turns the page is late. */
const late = { uneven: (k) => k % 3 === 0 }
/** How many pictures come before the first that is looked at. */
const settled = { leapt: 0 }

/** How far from the edge the dots are that count. What is nearer is drawn, but nobody sees it. */
const margin = 0.02

export async function open(wide, high) {
  const canvas = document.createElement('canvas')
  const over = await openWebGPU(canvas, { show: false })
  await over.prepared
  const renderer = new T.WebGLRenderer({ canvas, context: over.gl })
  renderer.setSize(wide, high, false)
  renderer.toneMapping = T.ACESFilmicToneMapping
  const { scene, pours } = garden()
  const eye = new T.PerspectiveCamera(55, wide / high, 0.1, 200)
  const drawn = new T.WebGLRenderTarget(wide, high, {
    samples: 4,
    depthTexture: new T.DepthTexture(wide, high),
  })
  const film = new T.Mesh(
    new T.PlaneGeometry(2, 2),
    new T.ShaderMaterial({
      uniforms: { drawn: { value: drawn.texture } },
      vertexShader: 'void main(){gl_Position=vec4(position.xy,0.,1.);}',
      fragmentShader: `uniform sampler2D drawn;void main(){
        vec3 c=texture(drawn,gl_FragCoord.xy/vec2(${wide},${high})).rgb;
        gl_FragColor=vec4(pow(c/(.6+c),vec3(1./2.2)),1.);}`,
      ...{ depthTest: false, depthWrite: false },
    }),
  )
  film.frustumCulled = false
  const card = over.gl.getExtension('MARQUETRY_card')
  const { device, way } = card
  const shown = device.createTexture({
    size: [wide, high],
    format: 'bgra8unorm',
    usage: GPUTextureUsage.RENDER_ATTACHMENT | GPUTextureUsage.COPY_SRC,
  })
  const between = betweenOn({ ...card, page: { next: () => shown, format: 'bgra8unorm' } })
  card.withholds(true)
  const stands = (place) => {
    const [x, z, turn] = place
    eye.position.set(x, 1.62, z)
    eye.rotation.set(-0.06, -turn, 0, 'YXZ')
    eye.updateMatrixWorld()
    return new T.Matrix4().multiplyMatrices(eye.projectionMatrix, eye.matrixWorldInverse).elements
  }
  function draw(name, place, seconds, parts) {
    const projection = stands(place)
    pours(seconds)
    const dots =
      (name === 'stops' && seconds < stop) || (name === 'uneven' && seconds % 0.2 < 0.1) ? 0.75 : 1
    drawn.setSize(wide * dots, high * dots)
    renderer.setRenderTarget(drawn)
    renderer.render(scene, eye)
    card.submit()
    if (parts > 1) way.part()
    renderer.setRenderTarget(null)
    renderer.render(film, eye)
    between.keep({
      colour: card.sheet(),
      depth: card.textureOf(renderer.properties.get(drawn.depthTexture).__webglTexture),
      projection,
    })
    card.submit()
  }
  const line = Math.ceil((4 * wide) / 256) * 256
  /** What is on the page now, past all that waits. */
  async function read() {
    const back = device.createBuffer({ size: line * high, usage: 9 })
    const to = device.createCommandEncoder()
    to.copyTextureToBuffer({ texture: shown }, { buffer: back, bytesPerRow: line }, [wide, high])
    way.now.submit([to.finish()])
    // Its answer must not wait either.
    await GPUBuffer.prototype.mapAsync.call(back, GPUMapMode.READ)
    const all = new Uint8Array(back.getMappedRange())
    const rows = new Uint8Array(4 * wide * high)
    for (let y = 0; y < high; y++) rows.set(all.subarray(y * line, y * line + 4 * wide), 4 * wide * y)
    back.unmap()
    back.destroy()
    return rows
  }
  const from = 0.3
  const viewOf = ([x, z, turn]) => ({ x, z, y: 1.62, yaw: (turn * 180) / Math.PI, pitch: 0 }),
    placeOf = (v) => [v.x, v.z, (v.yaw * Math.PI) / 180]
  const secondsOf = (name, k) => from + (when[name]?.(k) ?? k) / 60
  /**
   * So many turns of the screen, as the page takes them. A new picture is begun every so many, for the eye that
   * is foreseen for the last turn it is shown in, and handed over in as many parts. `held` shows it unmoved.
   * Also tells where the eye was let go in each.
   */
  async function run(name, turns, every, held = false) {
    // What comes after a turn is on its way to the screen.
    let after
    const beats = beatsOn(way, between, (go) => (after = go))
    beats.stop()
    const goes = follows()
    const pictures = [],
      places = []
    let kept, before
    const first = -every * (settled[name] ?? 3)
    for (let k = first; k < turns; k++) {
      const seconds = secondsOf(name, k),
        place = ways[name](seconds),
        whole = k === first
      goes.now(place, 1000 * seconds)
      const ms = whole ? 0 : goes.lasts(lastOf(every))
      const next = goes.ahead(ms)
      const shown =
        kept && !held ? placeOf(within(viewOf(place), viewOf(kept), before && viewOf(before))) : place
      beats.turn(stands(held && kept ? kept : shown), {
        whole,
        draw: beats.free()
          ? () => {
              draw(name, next, seconds + ms / 1000, every)
              way.then(() => ([before, kept] = [kept, next]))
            }
          : undefined,
      })
      if (k >= 0) {
        pictures.push(await read())
        places.push(shown)
      }
      // A page that is late begins the next turn before the last one is done with.
      if (late[name]?.(k)) continue
      const go = after
      after = undefined
      go?.()
    }
    beats.stop()
    return { pictures, places }
  }
  /** What should show there. */
  async function drawnAt(name, places) {
    const pictures = []
    for (const [k, place] of places.entries()) {
      way.release()
      between.forget()
      draw(name, place, secondsOf(name, k), 1)
      between.show(stands(place))
      pictures.push(await read())
    }
    return pictures
  }
  const grey = (rows, i) => 0.1 * rows[i] + 0.6 * rows[i + 1] + 0.3 * rows[i + 2]
  /** So many dots at the left and right are also looked at by themselves. */
  const strip = 32
  const [edgeX, edgeY] = [wide, high].map((n) => Math.ceil(n * margin))
  /** Mean difference to a picture drawn for each turn, the share of dots far off, and how much that flickers. */
  async function judge(name, turns, every, held) {
    const { pictures: mine, places } = await run(name, turns, every, held)
    // Shapes wait as long as too much lies before the card, so all that it was handed has to be told as read.
    await card.device.queue.onSubmittedWorkDone()
    await new Promise((done) => setTimeout(done))
    const unread = card.behind()
    const right = await drawnAt(name, places)
    let [sum, far, flicker, count, edge] = [0, 0, 0, 0, 0]
    for (let k = 0; k < turns; k++) {
      const strips = [0, 0]
      for (let y = edgeY; y < high - edgeY; y++)
        for (let x = edgeX; x < wide - edgeX; x++) {
          const i = 4 * (y * wide + x)
          const off = grey(mine[k], i) - grey(right[k], i)
          sum += Math.abs(off)
          if (x < edgeX + strip) strips[0] += Math.abs(off)
          if (x >= wide - edgeX - strip) strips[1] += Math.abs(off)
          if (Math.abs(off) > 24) far++
          if (k) flicker += Math.abs(off - grey(mine[k - 1], i) + grey(right[k - 1], i))
          count++
        }
      edge = Math.max(edge, ...strips.map((sum) => sum / strip / (high - 2 * edgeY)))
    }
    const png = (rows) => {
      const c = Object.assign(document.createElement('canvas'), { width: wide, height: high })
      const all = new Uint8ClampedArray(rows)
      for (let i = 0; i < all.length; i += 4) {
        ;[all[i], all[i + 2]] = [all[i + 2], all[i]]
        all[i + 3] = 255
      }
      c.getContext('2d').putImageData(new ImageData(all, wide, high), 0, 0)
      return c.toDataURL('image/png')
    }
    /** How far the eye is held back at most, in metres and as an angle. */
    const back = places.map((place, k) => {
      const wished = ways[name](secondsOf(name, k))
      return Math.hypot(...place.map((n, i) => n - wished[i]))
    })
    return {
      unread,
      back: Math.max(...back),
      mean: sum / count,
      far: (100 * far) / count,
      flicker: flicker / count,
      edge,
      pictures: [turns - 2, turns - 1].flatMap((k) => [png(right[k]), png(mine[k])]),
    }
  }
  return { judge }
}

/**
 * A picture that is withheld must not reach the page before it is laid there, and then it is the same to the last
 * dot as one that is shown at once. Tells how many dots differ each time (src/app/onTheBeat.ts).
 */
export async function laid(wide, high) {
  const canvas = document.createElement('canvas')
  // A page of its own, as nobody can read a real one.
  let about, page
  canvas.getContext = () => ({
    canvas,
    configure: (how) => (about = how),
    unconfigure() {},
    getConfiguration: () => about,
    getCurrentTexture: () =>
      page?.width === canvas.width && page.height === canvas.height
        ? page
        : (page = about.device.createTexture({
            size: [canvas.width, canvas.height],
            format: about.format,
            usage: GPUTextureUsage.RENDER_ATTACHMENT | GPUTextureUsage.COPY_SRC,
          })),
  })
  const over = await openWebGPU(canvas, { show: true })
  await over.prepared
  const renderer = new T.WebGLRenderer({ canvas, context: over.gl })
  renderer.setSize(wide, high, false)
  const { scene } = garden()
  const eye = new T.PerspectiveCamera(55, wide / high, 0.1, 200)
  const card = over.gl.getExtension('MARQUETRY_card')
  const { device } = card
  const draw = (x) => {
    eye.position.set(x, 1.62, 3)
    renderer.render(scene, eye)
  }
  const turn = () => new Promise((next) => requestAnimationFrame(() => setTimeout(next)))
  const line = Math.ceil((4 * wide) / 256) * 256
  async function read() {
    const back = device.createBuffer({ size: line * high, usage: 9 })
    const to = device.createCommandEncoder()
    to.copyTextureToBuffer({ texture: page }, { buffer: back, bytesPerRow: line }, [wide, high])
    device.queue.submit([to.finish()])
    await back.mapAsync(GPUMapMode.READ)
    return new Uint32Array(back.getMappedRange().slice(0))
  }
  const off = (a, b) => a.reduce((n, v, i) => n + (v !== b[i]), 0)
  for (let k = 0; k < 4; k++) (draw(1), await turn())
  const other = await read()
  for (let k = 0; k < 4; k++) (draw(0), await turn())
  const first = await read()
  card.withholds(true)
  draw(1)
  await turn()
  const kept = await read()
  card.lays()
  const shown = await read()
  // The next one is drawn into the same place, and the page keeps what it has.
  draw(0)
  await turn()
  const next = await read()
  return {
    moved: off(first, other),
    before: off(first, kept),
    laid: off(other, shown),
    after: off(shown, next),
  }
}
