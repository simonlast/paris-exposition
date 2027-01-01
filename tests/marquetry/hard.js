// Hard cases for tests/marquetry/hard.mjs. Each does the same thing twice, once with
// Marquetry and once with three.js alone, and the pictures must agree.
import * as T from 'three'
import { ground, house, look, valley } from '/examples/marquetry/valley.ts'
import { movesAlone, stage } from '/examples/marquetry/stage.ts'
import { cutShape } from '/src/marquetry/shape.ts'
import { depthReader } from '/src/marquetry/depthPictures.ts'
import { byParts, renderWith } from '/src/marquetry/joined.ts'
import { grow } from '/src/marquetry/grown.ts'
import { loosely } from '/src/marquetry/loosely.ts'
import { grownShape } from '/src/marquetry/plain.ts'
import { aboutOf } from '/src/marquetry/ready.ts'
import { sheetOf } from '/src/marquetry/sheet.ts'

const wide = 480,
  high = 300
/** So many leaves in a ball, each of two slivers: as three.js takes them, or as a shape that brings its own level. */
function slivers(many, plain) {
  let seed = 7
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647 - 0.5
  const at = [],
    corners = [],
    balls = new Float32Array(4 * many)
  for (let i = 0; i < many; i++) {
    let [x, y, z] = [3, 3, 3]
    while (Math.hypot(x, y, z) > 1.5) [x, y, z] = [3 * random(), 3 * random(), 3 * random()]
    at.push(x, y, z)
    for (let k = 0; k < 4; k++) at.push(x + 0.2 * random(), y + 0.2 * random(), z + 0.2 * random())
    corners.push(...[0, 1, 2, 0, 3, 4].map((c) => 5 * i + c))
    balls.set([x, y, z, 0.18], 4 * i)
  }
  const whole = new T.BufferGeometry()
  whole.setAttribute('position', new T.Float32BufferAttribute(at, 3))
  whole.setAttribute(
    'normal',
    new T.Int8BufferAttribute(
      Array(5 * many)
        .fill([0, 127, 0, 0])
        .flat(),
      4,
      true,
    ),
  )
  whole.setIndex(corners)
  if (plain) return whole
  const { data, layout } = sheetOf(whole)
  const stride = 16 * layout.texels,
    bytes = new Uint8Array(data.buffer),
    list = loosely(Uint16Array.of(0, 1, 2, 0, 3, 4))
  const levels = [
    { corners: list.length, vertices: 5, parts: many, error: 0 },
    { corners: list.length, vertices: 5, parts: 1, error: 1 },
  ]
  const { shape } = grownShape(
    grow({ balls, levels, stride }),
    levels,
    (_, parts, buffer, corner) =>
      parts.forEach((part, k) => {
        new Uint8Array(buffer).set(
          bytes.subarray(5 * stride * part, 5 * stride * (part + 1)),
          5 * stride * k,
        )
        list.forEach((c, i) => (corner[list.length * k + i] = c + 5 * k))
      }),
    aboutOf(whole),
  )
  shape.userData.loose = true
  return shape
}
const wait = () => new Promise((next) => setTimeout(next))

export { open as openForTest }
async function open(plain, size = {}, canvas = document.createElement('canvas'), again, cut, join) {
  const world = again ?? valley({ trees: 30, grass: 800, houses: 3, walkers: 60, ...size })
  const shown = await stage(canvas, world, {
    plain,
    show: false,
    join,
    cut: cut ?? ((job) => cutShape(job)),
  })
  shown.size(wide, high)
  const { joined, renderer } = shown
  // The card has drawn it and told what it lacks, or the next frame knows nothing new.
  const turn = async () => {
    await shown.over?.idle()
    await wait()
  }
  const all = {
    ...shown,
    world,
    canvas,
    turn,
    /** Draws until no finer piece is on its way. Tells how many frames that took. */
    async rest(most = 900) {
      for (let k = 0, still = 0; ; k++) {
        if (k >= most) return { frames: k, rested: false }
        const from = joined?.store()?.sent
        if (k < 2) renderer.shadowMap.needsUpdate = true
        shown.draw()
        await turn()
        const short =
          joined &&
          (k < 24 ||
            joined.recast() ||
            joined.sunBehind() ||
            joined.store()?.waits() ||
            joined.store()?.sent > from)
        if (short) renderer.shadowMap.needsUpdate ||= k % 8 === 0
        still = short ? 0 : still + 1
        // With little room left the card may still have more to say.
        if (still > (joined?.store()?.crowded() ? 60 : 2)) return { frames: k, rested: true }
      }
    },
    async picture() {
      shown.draw()
      // A picture without new shadows takes the fast way, once its draws were written down.
      for (let k = 0; k < 3 && joined && !shown.repeated(); k++) shown.draw()
      if (joined && !shown.repeated()) throw Error('Nothing was repeated')
      const picture = Array.from(await shown.read())
      if (joined) {
        await turn()
        if (!joined.told().showing) throw Error('Nothing was drawn bare first')
      }
      return picture
    },
    close() {
      renderer.dispose()
      shown.over?.device.destroy()
    },
  }
  return all
}

// Groups that the card chooses from have a number.
const drawnWhole = ({ groups }, which) =>
  groups.some(({ number, items }) => number === undefined && items.some(which))

// Looks one way and then the other, with a store that cannot hold all of it.
async function crowded(plain, told) {
  const it = await open(plain, { trees: 90, grass: 3000, houses: 8 })
  await it.ready
  const pictures = {}
  for (const [name, z, yaw] of [
    ['one way', 9, 0],
    ['the other way', -9, 3.1],
  ]) {
    look(it.world.camera, 0, z, yaw)
    const rest = await it.rest()
    const store = it.joined?.store()
    told[name] = { ...rest, held: store?.used, sent: store?.sent, strain: store?.strain }
    if (store) Object.assign(told[name], { rough: it.joined.told().rough, full: store.full() })
    pictures[name] = await it.picture()
  }
  return pictures
}

// Two places far apart in the valley: x, z and where one looks.
const there = [44, -40, 2.4],
  elsewhere = [-46, 38, -0.8]
// Each has houses like no others, or near ones would bring all that is needed there.
function spread(size = {}) {
  const world = valley({ trees: 90, grass: 3000, houses: 8, walkers: 60, ...size })
  const { finishes, scene } = world
  ;[there, elsewhere].forEach(([x, z, yaw], place) => {
    for (let k = 0; k < 6; k++) {
      const one = house(finishes, 500 + 10 * place + k)
      const [side, away] = [(k % 3) * 4 - 4, 5 + 5 * Math.floor(k / 3)]
      const at = [
        x + side * Math.cos(yaw) - away * Math.sin(yaw),
        z - side * Math.sin(yaw) - away * Math.cos(yaw),
      ]
      one.position.set(at[0], ground(...at), at[1])
      one.rotation.y = yaw + k
      one.scale.setScalar(0.35)
      scene.add(one)
    }
  })
  return world
}

/** The bytes that the store may take, and how far a picture may then be off, in percent. */
export const settings = {
  // Slivers thinner than a dot, half of them seen from behind.
  'leaves of two slivers': { most: 0.1 },
  'too little memory': { room: 12 * 2 ** 20, most: 3 },
  'walking with too little memory': { room: 12 * 2 ** 20, most: 6 },
  'mirrors with too little memory': { room: 12 * 2 ** 20, most: 3 },
  'a map of the sun for good, with too little memory': { room: 14 * 2 ** 20 },
  'far too little memory': { room: 8 * 2 ** 20, most: 6 },
  // Straight there it is as far off: so many houses need more room.
  'a leap after a long walk with too little memory': { room: 12 * 2 ** 20, most: 8 },
}
/** Every case gives pictures by name, and may say more in `told`. */
export const cases = {
  async 'the valley'(plain, told) {
    const it = await open(plain)
    await it.ready
    const pictures = {}
    for (const [name, x, z, yaw, rise, pitch] of [
      ['on the green', 0, 9, 0, 1.7, 0],
      ['by a house', 13, 6, -1.3, 1.7, 0],
      ['from above', 0, 60, 0, 30, -0.45],
    ]) {
      look(it.world.camera, x, z, yaw, rise, pitch)
      const askers = it.joined?.chooser()?.askers
      askers?.()
      told[name] = await it.rest()
      pictures[name] = await it.picture()
      if (!askers) continue
      // Each view tells how much it needs, and the eye and the sun always need something.
      const needs = Object.fromEntries(askers().map(({ called, bytes }) => [called, bytes]))
      if (!needs.eye || !needs.sun) throw Error('Nobody asked: ' + JSON.stringify(askers()))
      told[name].needs = needs
    }
    return pictures
  },
  // A place whose shapes came without the coarser pieces that finer ones replace there. It looks the
  // same, also from elsewhere, and what was left out comes once nobody waits for anything.
  async 'only the pieces that a place draws'(plain, told) {
    const world = { trees: 60, grass: 3000, houses: 8 }
    const places = [
      [0, 9, 0],
      [30, 60, 0.2],
      [-3, 7, 2.5],
    ]
    let known
    if (!plain) {
      const it = await open(false, world)
      await it.ready
      look(it.world.camera, ...places[0])
      await it.rest()
      known = it.joined
        .store()
        .present()
        .map(({ steps }) => steps)
      it.joined.dispose?.()
    }
    const it = await open(plain, world)
    await it.ready
    const { camera } = it.world
    const { joined } = it
    look(camera, ...places[0])
    if (joined) {
      // Nothing may be on its way when they come, or it would bring the rest of them.
      const store = joined.store()
      store.deaf.has = () => true
      it.draw()
      await it.turn()
      const early = store.present().some(({ shape, steps }) => steps.length || shape.state.includes(1))
      if (early) throw Error('Something came before')
      let [came, all] = [0, 0]
      for (const [n, { shape }] of store.present().entries()) {
        const needs = new Set(known[n])
        if (!needs.size) continue
        const lots = []
        for (const step of needs) {
          const which = []
          const { begin } = shape
          for (let i = begin[step]; i < begin[step + 1]; i++)
            if (!needs.has(shape.step[i])) which.push(i)
          const pieces = await shape.read(step)
          lots.push({ which, pieces: which.map((i) => pieces[i - begin[step]]) })
          came += which.length
          all += begin[step + 1] - begin[step]
        }
        if (!store.fill(shape, [...needs], lots)) throw Error('It does not fit')
      }
      window.renderProbe.gaps = true
      delete store.deaf.has
      Object.assign(told, { came, all, gaps: store.gaps() })
      if (!store.gaps()) throw Error('Nothing was left out')
    }
    const pictures = {}
    for (const [k, place] of places.entries()) {
      look(camera, ...place)
      // The first ones are drawn with the gaps.
      if (k < 2) window.renderProbe.gaps = !plain
      await it.rest()
      told[`triangles ${k}`] = joined?.told().triangles
      pictures[['at once', 'elsewhere', 'mended'][k]] = await it.picture()
      if (joined && k === 1 && !joined.store().gaps()) throw Error('The gaps are gone too early')
      window.renderProbe.gaps = false
    }
    look(camera, ...places[0])
    await it.rest()
    for (let n = 0; joined?.store().gaps(); n++) {
      if (n > 600) throw Error('Something never came')
      it.draw()
      await it.turn()
    }
    await it.rest()
    if (joined) told.last = joined.told().triangles
    pictures['back again'] = await it.picture()
    return pictures
  },
  // The card packs a picture that hangs in many places. Draws that are written down go on with what it was
  // until their turn comes, and nothing may read it once it is gone.
  async 'a picture in many places is packed'(plain, told) {
    const world = valley({ trees: 2, grass: 0, houses: 1, walkers: 0 })
    const sheet = Object.assign(document.createElement('canvas'), { width: 512, height: 512 })
    const c = sheet.getContext('2d')
    const sky = c.createLinearGradient(0, 0, 512, 512)
    sky.addColorStop(0, '#d94')
    sky.addColorStop(1, '#249')
    c.fillStyle = sky
    c.fillRect(0, 0, 512, 512)
    const map = new T.CanvasTexture(sheet)
    map.colorSpace = T.SRGBColorSpace
    const many = 30
    for (let i = 0; i < many; i++) {
      const finish = new T.MeshStandardMaterial({ map })
      // Each is a program of its own, so each is drawn by itself.
      finish.customProgramCacheKey = () => 'panel ' + i
      const panel = new T.Mesh(new T.BoxGeometry(0.8, 0.8, 0.1), finish)
      const [x, z] = [(i % 6) - 2.5, 2]
      panel.position.set(x, ground(x, z) + 0.6 + 0.9 * Math.floor(i / 6), z)
      world.scene.add(panel)
    }
    const it = await open(plain, {}, undefined, world)
    await it.ready
    look(world.camera, 0, 9, 0)
    await it.rest()
    const { over, joined } = it
    if (over) {
      await over.pack.ready
      const made = () => joined.repeats(world.camera).made
      const draws = async (times) => {
        let most = 0
        for (let k = 0; k < times; k++) {
          const before = made()
          it.draw()
          most = Math.max(most, made() - before)
          await it.turn()
        }
        return most
      }
      const begun = performance.now()
      await draws(100)
      told.ms = (performance.now() - begun) / 100
      const before = over.pack.told.pictures
      for (let k = 0; k < 300 && (over.pack(1e6, 0) || k < 5); k++) await over.idle()
      await over.idle()
      if (over.pack.told.pictures === before) throw Error('Nothing was packed')
      if (!over.pack.told.old) throw Error('What it was is gone already')
      told.most = await draws(100)
      if (told.most > many / 3) throw Error(`${told.most} groups of draws were written anew at once`)
      for (told.more = 0; over.pack.told.old; told.more += 10) await draws(10)
    }
    return { packed: await it.picture() }
  },
  // A mirror may ask for a shape before the eye does, and can wait far longer for it.
  async 'the eye misses what waits for a mirror'(plain, told) {
    const it = await open(plain)
    await it.ready
    look(it.world.camera, 0, 9, 0)
    const store = it.joined?.store()
    if (store) {
      const { load, feed, ask } = store
      // Nothing comes meanwhile, as on a slow line.
      store.load = store.feed = () => {}
      for (const { shape } of store.present())
        shape.state.forEach((_, step) => store.ask(shape, step, 1.5, 'mirror'))
      told.sooner = 0
      store.ask = (shape, step, by, who) => {
        if (who === 'eye' && shape.state[step] === 1 && by > 3) told.sooner++
        ask(shape, step, by, who)
      }
      for (let k = 0; k < 12; k++) {
        it.draw()
        await it.turn()
      }
      if (!told.sooner) throw Error('The eye never said so')
      const first = told.sooner
      for (let k = 0; k < 12; k++) {
        it.draw()
        await it.turn()
      }
      told.again = told.sooner - first
      Object.assign(store, { load, feed, ask })
    }
    await it.rest()
    return { whole: await it.picture() }
  },
  // Half see-through things that lie on something, in any order, go in pieces too. What they lie
  // on has to show through.
  async 'stains on the ground'(plain, told) {
    const it = await open(
      plain,
      {},
      undefined,
      (() => {
        const world = valley({ trees: 30, grass: 0, houses: 3, walkers: 0 })
        const stain = new T.MeshStandardMaterial({
          color: 0xff2010,
          transparent: true,
          opacity: 0.5,
          depthWrite: false,
        })
        const stains = new T.InstancedMesh(
          new T.CircleGeometry(0.45, 24).rotateX(-Math.PI / 2),
          stain,
          600,
        )
        const m = new T.Matrix4()
        for (let i = 0; i < 600; i++) {
          const x = ((i % 30) - 15) * 1.3,
            z = (Math.floor(i / 30) - 12) * 1.3
          stains.setMatrixAt(i, m.makeTranslation(x, ground(x, z) + 0.15, z))
        }
        stains.computeBoundingSphere()
        stains.name = 'stains'
        stains.receiveShadow = true
        stains.userData.anyOrder = true
        world.scene.add(stains)
        return world
      })(),
    )
    await it.ready
    look(it.world.camera, 0, 12, 0, 2.5, -0.3)
    told.rest = await it.rest()
    if (it.joined && drawnWhole(it.joined, ({ mesh }) => mesh?.name === 'stains'))
      throw Error('The stains are drawn whole')
    if (it.joined?.apart().some(({ mesh }) => mesh.name === 'stains'))
      throw Error('The stains are drawn by themselves')
    return { stains: await it.picture() }
  },
  // Leaves of two slivers that meet at their foot share no edge, and their lists have no blanks (`userData.loose`).
  async 'leaves of two slivers'(plain, told) {
    const it = await open(
      plain,
      {},
      undefined,
      (() => {
        const world = valley({ trees: 30, grass: 0, houses: 3, walkers: 0 })
        const green = new T.MeshStandardMaterial({ color: 0x508030 })
        const crown = new T.InstancedMesh(slivers(4000, plain), green, 5)
        const m = new T.Matrix4()
        for (let i = 0; i < 5; i++) {
          const x = 4 * i - 8,
            z = -6 - 2 * (i % 2)
          crown.setMatrixAt(i, m.makeTranslation(x, ground(x, z) + 2, z))
        }
        crown.computeBoundingSphere()
        crown.name = 'slivers'
        crown.castShadow = crown.receiveShadow = true
        world.scene.add(crown)
        return world
      })(),
    )
    await it.ready
    look(it.world.camera, 0, 6, 0, 2.5, -0.1)
    told.rest = await it.rest()
    if (it.joined?.apart().some(({ mesh }) => mesh.name === 'slivers'))
      throw Error('The leaves are drawn by themselves')
    return { slivers: await it.picture() }
  },
  // At rest a picture gets all the dots of the screen, and fewer again once one moves.
  async 'more dots at rest'(plain, told) {
    const pixels = []
    if (!plain) {
      const make = GPUDevice.prototype.createTexture
      GPUDevice.prototype.createTexture = function (what) {
        const [w, h] = what.size
        const drawn = what.usage & GPUTextureUsage.RENDER_ATTACHMENT
        if (drawn && w * h > 0.5 * wide * high) pixels[pixels.length - 1] += w * h
        return make.call(this, what)
      }
      pixels.push(0)
    }
    const it = await open(plain)
    await it.ready
    const { camera } = it.world
    const pictures = {}
    look(camera, 0, 9, 0)
    await it.rest()
    for (const [name, by, x] of [
      ['at rest', 1.6, 0],
      ['moving again', 1, 1],
      ['at rest again', 1.6, 1],
      ['moving once more', 1, 0],
    ]) {
      look(camera, x, 9, 0)
      it.draw()
      await it.turn()
      const before = it.joined?.told().triangles
      pixels.push(0)
      it.size(wide * by, high * by)
      const drawn = []
      for (let k = 0; k < 3; k++) {
        it.draw()
        await it.turn()
        drawn.push(it.joined?.told().triangles)
      }
      pictures[name] = await it.picture()
      // What is hidden is known from the picture before, whatever its size. With more dots leaves come in
      // finer levels, which are drawn whole until it is known what shows of them. But never more than that.
      window.renderProbe.turns = 1
      await it.rest()
      const whole = it.joined?.told().triangles
      delete window.renderProbe.turns
      if (Math.max(...drawn) > 1.2 * whole) throw Error(`${drawn} triangles of ${whole}`)
      // Whoever sets off gets fewer dots. What is known of the leaves stays true.
      if (by === 1 && Math.max(...drawn) > 1.2 * before)
        throw Error(`${drawn} triangles after ${before}: all was forgotten`)
      await it.rest()
      told[name] = { before, drawn, whole }
    }
    told.pixels = pixels
    // Each size has been there by then, and the card has room for both.
    if (pixels[3] || pixels[4])
      throw Error(`Pictures are made anew for a size that was there: ${pixels}`)
    return pictures
  },
  // Half of all shapes are gaps at first. Those who have them already must not notice, and once
  // the rest has come, all is as if it had been there from the first: what stands, what moves, what
  // was taken out meanwhile, and every shadow.
  async 'half of the shapes come later'(plain, told) {
    let n = 0
    const cut = async (job) => {
      const made = await cutShape(job)
      if (!made || n++ % 2) return made
      return { ...made, head: new Uint32Array(0), later: () => made.head }
    }
    const it = await open(plain, {}, undefined, undefined, cut)
    await it.ready
    look(it.world.camera, 0, 9, 0)
    if (!plain) {
      await it.rest()
      told.before = it.joined.told().seen
    }
    const gone = it.world.scene.children.find((one) => one.isGroup)
    it.remove(gone)
    if (!plain) {
      await it.joined.fillIn()
      it.renderer.shadowMap.needsUpdate = true
      told.rest = await it.rest()
      told.after = it.joined.told().seen
      if (!(told.after > 1.2 * told.before)) throw Error('Nothing came later: ' + JSON.stringify(told))
    }
    const near = await it.picture()
    look(it.world.camera, 0, 60, 0, 30, -0.45)
    await it.rest()
    return { near, 'from above': await it.picture() }
  },
  async 'things added while others load'(plain, told) {
    const it = await open(plain)
    const { finishes } = it.world
    // It draws from the first moment, long before every shape is in pieces.
    const come = []
    for (let k = 0; k < 6; k++) {
      const one = house(finishes, 300 + k)
      const [x, z] = [-7.5 + 3 * k, -4 - 2 * k]
      one.position.set(x, ground(x, z), z)
      one.scale.setScalar(0.35)
      come.push(it.add(one))
      it.draw()
      await it.turn()
    }
    await Promise.all([...come, it.ready])
    told['all there'] = await it.rest()
    return { 'all there': await it.picture() }
  },
  // All shapes are there before the first picture, as when a list brought them. It doesn't know
  // yet what is hidden, and must not draw far more than any later one.
  async 'the first pictures of a page'(plain, told) {
    const it = await open(plain, { trees: 200, grass: 6000, houses: 20 })
    await it.ready
    const { joined } = it
    look(it.world.camera, 0, 9, 0)
    if (joined) {
      const steps = new Map()
      joined
        .store()
        .present()
        .forEach(({ shape }, i) => {
          shape.source.where = [i]
          steps.set(i, [...shape.here.keys()])
        })
      await joined.bring({ steps })
      joined.unseen(true)
      const drawn = []
      let whole
      for (let k = 0; k < 30; k++) {
        it.draw()
        await it.turn()
        const { triangles, plain: missing } = joined.told()
        drawn.push(triangles)
        if (missing) whole = undefined
        else whole ??= k + 1
      }
      joined.unseen(false)
      Object.assign(told, { most: Math.max(...drawn), last: drawn.at(-1), 'whole after': whole })
      if (told.most > 1.2 * told.last) throw Error(`${told.most} triangles at once, ${told.last} later`)
      if (!(whole < 20)) throw Error('The first view is not whole soon')
    }
    return { 'first view': await it.picture() }
  },
  'too little memory': (plain, told) => crowded(plain, told),
  'a map of the sun for good, with too little memory': { room: 14 * 2 ** 20 },
  'far too little memory': (plain, told) => crowded(plain, told),
  // Windows that mirror what is behind the eye keep their pictures, and are drawn again when
  // something finer has come. With little room that must not push out what others need, and
  // then bring it back, for ever.
  async 'mirrors with too little memory'(plain, told) {
    const it = await open(plain, { trees: 90, grass: 3000, houses: 8 })
    await it.ready
    const { camera, scene } = it.world
    look(camera, 0, 9, 0)
    const { renderer, joined } = it
    // One camera goes from window to window, as in the fair.
    const eye = new T.PerspectiveCamera(50, 1, 0.1, 400)
    const mirrors = Array.from({ length: 20 }, (_, k) => ({
      at: [12 * Math.cos(k), 1.7 + ground(0, 9), 9 + 12 * Math.sin(k), 0.4 * k],
      target: new T.WebGLRenderTarget(97, 97),
      stale: true,
    }))
    const store = joined?.store()
    let drawn = 0
    const some = async (frames) => {
      const [from, before] = [store?.sent, drawn]
      let last = 0
      for (let k = 0; k < frames; k++) {
        if (joined?.mirrorsLate()) for (const one of mirrors) one.stale = true
        const next = mirrors.find(({ stale }) => stale)
        if (next) {
          next.stale = false
          drawn++
          eye.position.fromArray(next.at)
          eye.rotation.y = next.at[3]
          renderer.setRenderTarget(next.target)
          renderer.render(scene, eye)
          renderer.setRenderTarget(null)
        }
        const had = store?.sent
        it.draw()
        await it.turn()
        if (store?.sent > had) last = k
      }
      return { MB: (store?.sent - from) / 1e6, mirrors: drawn - before, last, strain: store?.strain }
    }
    if (joined) {
      const parts = []
      for (let k = 0; k < 5; k++) parts.push(await some(300))
      told['at rest'] = { rested: !parts.at(-1).MB, crowded: store.crowded(), parts }
    }
    return { 'at rest': await it.picture() }
  },
  // Twenty windows, each with a camera of its own. Only so many cameras are known at a time, and each
  // but the first begins with the draws that another one knows. To draw all of them the usual way for
  // each would make one late picture after another.
  async 'mirrors one after another'(plain, told) {
    const rooms = [],
      bytes = []
    let room = 0,
      made = 0
    if (!plain) {
      const make = GPUDevice.prototype.createTexture
      GPUDevice.prototype.createTexture = function (what) {
        if (what.format === 'rgba32float' && what.usage & GPUTextureUsage.STORAGE_BINDING) room++
        return make.call(this, what)
      }
      const { createBuffer } = GPUDevice.prototype
      GPUDevice.prototype.createBuffer = function (what) {
        if (what.usage & GPUBufferUsage.INDEX && what.usage & GPUBufferUsage.STORAGE) made += what.size
        return createBuffer.call(this, what)
      }
    }
    const it = await open(plain, { trees: 12, grass: 2000, houses: 8 })
    await it.ready
    const { camera, scene } = it.world
    const { renderer, joined } = it
    look(camera, 0, 9, 0)
    await it.rest()
    const target = new T.WebGLRenderTarget(wide, high, { samples: 4 })
    const usual = [],
      anew = []
    // The first one begins with far too little room for what it sees. Whoever comes later should know.
    window.renderProbe.pieces = 1000
    // Views that nobody chooses for soon give their room back, and a new one must not count as such.
    window.renderProbe.rest = 40
    const pictures = {}
    // One of a few dots goes before, as behind a door. After that none is the first of its kind.
    if (joined) {
      const eye = new T.PerspectiveCamera(50, 1, 0.1, 400),
        small = new T.WebGLRenderTarget(2, 2, { samples: 4 })
      eye.position.set(0, 2 + ground(0, 9), 9)
      renderer.setRenderTarget(small)
      renderer.clear()
      // More than once, as a mirror of several parts, or there are no numbers of its own yet. The last
      // picture is not handed over when the camera ends.
      for (let n = 0; n < 3; n++) {
        joined.prepare(eye, () => false, false)
        renderer.render(scene, eye)
        joined.done()
      }
      renderer.setRenderTarget(null)
      joined.ended(eye)
      await it.turn()
    }
    for (let k = 0; k < 20; k++) {
      const eye = new T.PerspectiveCamera(50, wide / high, 0.1, 400)
      eye.position.set(12 * Math.cos(k), 1.7 + ground(0, 9), 9 + 12 * Math.sin(k))
      eye.rotation.y = 0.4 * k
      let most = 0,
        first = 0,
        written = 0
      room = made = 0
      for (let n = 0; n < (plain ? 1 : 8); n++) {
        renderer.setRenderTarget(target)
        renderer.clear()
        joined?.prepare(eye, () => false, false)
        renderer.render(scene, eye)
        joined?.done()
        renderer.setRenderTarget(null)
        const { usual = 0, repeated = 0, ...now } = joined?.repeats(eye) ?? {}
        written = now.made
        if (!n) first = written
        most = Math.max(most, usual / (usual + repeated))
        await it.turn()
      }
      usual.push(+most.toFixed(2))
      anew.push(written - first)
      rooms.push(room)
      bytes.push(made)
      if (k !== 3 && k !== 19) continue
      const picture = new Uint8Array(4 * wide * high)
      await renderer.readRenderTargetPixelsAsync(target, 0, 0, wide, high, picture)
      pictures['mirror ' + k] = Array.from(picture)
    }
    if (joined) {
      Object.assign(told, { usual, anew, rooms, bytes })
      // Twelve are known at a time. From then on each gets the lists of the one that was let go.
      if (Math.max(...rooms.slice(13), ...bytes.slice(13))) throw Error(`Lists are made anew: ${bytes}`)
      if (rooms.slice(1).some((n) => n > 1)) throw Error('Room is made twice for one mirror: ' + rooms)
      if (usual.some((share) => share > 0.6)) throw Error('All drawn the usual way: ' + usual)
      // The first one finds out how much room it takes, and all others together write less anew.
      if (anew.slice(1).reduce((sum, n) => sum + n, 0) > anew[0])
        throw Error('Each writes all down again as its room grows: ' + anew)
    }
    return pictures
  },
  // A pane in the view gives back what was drawn for the same picture, with an eye that moves. Only the
  // colours of the view need that, so the card finds out first what the view shows.
  async 'a mirror behind the view'(plain, told) {
    const sent = []
    if (!plain) {
      const jobs = new WeakMap()
      const { beginRenderPass, beginComputePass, finish } = GPUCommandEncoder.prototype
      const notes = (encoder, what) => jobs.set(encoder, [...(jobs.get(encoder) ?? []), what])
      Object.assign(GPUCommandEncoder.prototype, {
        beginComputePass(how) {
          if (how?.label?.startsWith('pieces: ')) notes(this, 'chooses')
          return beginComputePass.call(this, how)
        },
        beginRenderPass(how) {
          if (how.label?.startsWith('shows: bare')) notes(this, 'finds')
          else if (this.mirrors !== undefined) notes(this, this.mirrors ? 'mirror' : 'view')
          return beginRenderPass.call(this, how)
        },
        finish(how) {
          const made = finish.call(this, how)
          jobs.set(made, jobs.get(this) ?? [])
          return made
        },
      })
      const { createCommandEncoder } = GPUDevice.prototype
      GPUDevice.prototype.createCommandEncoder = function (how) {
        return Object.assign(createCommandEncoder.call(this, how), { mirrors: drawing })
      }
      const { submit } = GPUQueue.prototype
      GPUQueue.prototype.submit = function (list) {
        const all = [...list]
        for (const one of all)
          for (const what of jobs.get(one) ?? []) if (sent.at(-1) !== what) sent.push(what)
        return submit.call(this, all)
      }
    }
    let drawing
    const it = await open(plain, { trees: 12, grass: 800, houses: 8 })
    await it.ready
    const { camera, scene } = it.world
    const { renderer, joined, over } = it
    const card = over?.gl.getExtension('MARQUETRY_card')
    const target = new T.WebGLRenderTarget(240, 150, { samples: 4 }),
      eye = new T.PerspectiveCamera(50, 1.6, 0.1, 400)
    const pane = new T.Mesh(
      new T.PlaneGeometry(1.2, 0.75),
      new T.MeshBasicMaterial({ map: target.texture, toneMapped: false }),
    )
    // Its corners are others in every picture, as of something that flies. No mirror has it.
    const flies = new T.Mesh(
      new T.PlaneGeometry(0.3, 0.3),
      new T.MeshBasicMaterial({ color: '#c03020' }),
    )
    flies.position.set(-1, 0.5, 0.01)
    pane.add(flies)
    scene.add(pane)
    const draw = (k) => {
      look(camera, 0.04 * k, 9, 0.02 * k)
      camera.updateMatrixWorld()
      pane.position.set(0.4, -0.3, -2).applyMatrix4(camera.matrixWorld)
      pane.quaternion.copy(camera.quaternion)
      pane.updateMatrixWorld()
      const { position } = flies.geometry.attributes
      position.setX(0, 0.01 * k - 0.5)
      position.needsUpdate = true
      eye.position.copy(camera.position)
      eye.quaternion.copy(camera.quaternion)
      eye.rotateY(2)
      eye.updateMatrixWorld()
      const mirror = () => {
        drawing = true
        pane.visible = false
        renderer.setRenderTarget(target)
        renderer.clear()
        joined?.prepare(eye, () => false, false)
        renderer.render(scene, eye)
        joined?.done()
        renderer.setRenderTarget(null)
        pane.visible = true
        drawing = false
      }
      sent.length = 0
      if (card) card.trails(mirror)
      else mirror()
      it.draw()
      drawing = undefined
    }
    const pictures = {},
      orders = {}
    // Whoever is drawn first is the visitor.
    look(camera, 0, 9, 0)
    it.draw()
    for (let k = 0; k <= 60; k++) {
      draw(k)
      // Read in the same turn, before anything is put right.
      const picture = k % 20 ? undefined : it.read()
      if (k > 30 && !plain) {
        await Promise.resolve()
        orders[sent.join(', ')] = (orders[sent.join(', ')] ?? 0) + 1
      }
      if (k > 20 && picture) pictures['step ' + k] = Array.from(await picture)
      await it.turn()
    }
    if (!plain) {
      Object.assign(told, { orders })
      // What may be needed next is asked for behind the mirror.
      const right = Object.keys(orders).filter((order) => order.startsWith('chooses, finds, mirror'))
      if (right.reduce((sum, order) => sum + orders[order], 0) < 25)
        throw Error('The card got it in another order: ' + JSON.stringify(orders))
    }
    return pictures
  },
  // A small map of one house from the sun, drawn once with one finish for all. It is drawn again
  // only while something that it lacked comes, and mirrors don't wait for it.
  async 'a small map that stays'(plain, told) {
    const it = await open(plain, { trees: 12, grass: 200 })
    await it.ready
    const { renderer, joined } = it
    const { scene, camera } = it.world
    look(camera, 0, 9, 0)
    const target = new T.WebGLRenderTarget(wide, high)
    const sun = new T.OrthographicCamera(-16, 16, 10, -10, 0.1, 80)
    sun.position.set(20, 30, 25)
    sun.lookAt(0, 1, 0)
    sun.updateMatrixWorld()
    const finish = new T.MeshNormalMaterial()
    const drawMap = () => {
      renderer.setRenderTarget(target)
      renderer.clear()
      renderWith(renderer, scene, sun, finish)
      renderer.setRenderTarget(null)
    }
    // The first camera that draws is the visitor's.
    it.draw()
    await it.turn()
    drawMap()
    if (joined) {
      const again = []
      let mirrors = 0
      for (let k = 0; k < 300; k++) {
        if (joined.mapLate(sun)) {
          again.push(k)
          drawMap()
        }
        if (joined.mirrorsLate()) mirrors++
        // Turns all the time, so that other shapes come and go.
        look(camera, 0, 9, 0.02 * k)
        it.draw()
        await it.turn()
      }
      Object.assign(told, { again, mirrors })
      if (!again.length || again.length > 12) throw Error(`Drawn again ${again.length} times`)
      if (again.at(-1) > 240) throw Error('Still drawn again after ' + again.at(-1) + ' pictures')
      if (mirrors) throw Error('It had the mirrors drawn again')
    }
    const picture = new Uint8Array(4 * wide * high)
    await renderer.readRenderTargetPixelsAsync(target, 0, 0, wide, high, picture)
    return { 'the map': Array.from(picture) }
  },
  async 'walking with too little memory'(plain, told) {
    const it = await open(plain, { trees: 90, grass: 3000, houses: 8 })
    await it.ready
    const { camera } = it.world
    const pictures = {}
    // Round the green, always looking somewhere new, and never waiting for anything.
    for (let k = 0; k <= 320; k++) {
      const a = 0.013 * k
      look(camera, 9 * Math.cos(a), 9 * Math.sin(a), 2.5 * a)
      if (plain && k % 160) continue
      it.draw()
      await it.turn()
      if (k && k % 160 === 0) {
        const name = `after ${k} frames`
        pictures[name] = await it.picture()
        told[name] = { strain: it.joined?.store().strain, rough: it.joined?.told().rough }
      }
    }
    return pictures
  },
  // A leap to a far place that was told of before, and one that was not. What the eye needs
  // there has come on the way, though nothing of it was in view.
  async 'a leap to a far place'(plain, told) {
    const it = await open(plain, {}, undefined, spread())
    await it.ready
    const { camera } = it.world
    const pictures = {}
    const here = [0, 9, 0]
    for (const [name, [x, z, yaw], known] of [
      ['told before', there, true],
      ['not told', elsewhere, false],
    ]) {
      look(camera, ...here)
      await it.rest()
      if (known) it.joined?.expect(x, ground(x, z) + 1.7, z)
      // However long the way is, there is time until nothing is on its way any more. The card asks
      // in rounds and answers some pictures later, so for a moment between two nothing waits.
      for (let k = 0, quiet = 0; !plain && k < 600 && (k < 60 || quiet < 20); k++) {
        it.draw()
        await it.turn()
        quiet = it.joined.store().waits() ? 0 : quiet + 1
      }
      look(camera, x, z, yaw)
      const sent = it.joined?.store().sent
      // The very first picture, before the card can ask for anything.
      it.renderer.shadowMap.needsUpdate = true
      it.draw()
      await it.turn()
      const { rough, seen } = it.joined?.told() ?? {}
      told[name] = {
        rough: +((100 * rough) / seen).toFixed(2),
        held: it.joined?.store().used,
        forgotten: it.joined?.store().forgotten,
        ...(known ? { mostRough: 1 } : {}),
      }
      if (known) pictures[name] = await it.picture()
      else {
        // How much comes until the picture is as fine as it should be, and how much in all.
        for (let k = 0; !plain && k < 600; k++) {
          it.draw()
          await it.turn()
          const { rough, seen } = it.joined.told()
          if (k < 5 || rough > 0.005 * seen) continue
          told[name].finished = { pictures: k, sent: (it.joined.store().sent - sent) / 1e6 }
          break
        }
        await it.rest()
        if (!plain) told[name].sent = (it.joined.store().sent - sent) / 1e6
      }
    }
    return pictures
  },
  // With a full store the sun's map is drawn ever more seldom while one goes on. A leap ends that: the new
  // place shows the shadows of the little that was there until its map is drawn again.
  async 'a leap after a long walk with too little memory'(plain, told) {
    const it = await open(plain, {}, undefined, spread({ trees: 20, grass: 500, houses: 2 }))
    await it.ready
    const { camera } = it.world
    if (!plain) {
      const { recast } = it.joined
      let drawn = 0
      it.joined.recast = () => {
        const again = recast()
        drawn += +again
        return again
      }
      const [x, z] = elsewhere
      let longest = 0
      for (let k = 0, last = 0; k < 400; k++) {
        look(camera, x + 0.1 * (k % 100), z, k / 40)
        const before = drawn
        it.draw()
        await it.turn()
        if (drawn > before) last = k
        longest = Math.max(longest, k - last)
      }
      told.walk = { crowded: it.joined.store().crowded(), drawn, longest }
      look(camera, ...there)
      it.renderer.shadowMap.needsUpdate = true
      // How many pictures it waits for what has come already. How soon that comes is another matter.
      const waits = []
      let owed = 0
      for (let k = 0; k < 200 && waits.length < 2; k++) {
        const before = drawn
        owed += +it.joined.sunBehind()
        it.draw()
        await it.turn()
        if (drawn === before) continue
        waits.push(owed)
        owed = 0
      }
      told.leap = { waits, owed }
      if (!told.walk.crowded || longest < 45)
        throw Error('The walk was too easy: ' + JSON.stringify(told))
      if (!waits.length || Math.max(...waits, owed) > 20)
        throw Error('The sun came late: ' + JSON.stringify(told))
    } else look(camera, ...there)
    told.rest = await it.rest()
    if (it.joined) {
      const { rough, seen } = it.joined.told(),
        { used, strain } = it.joined.store()
      Object.assign(told.rest, { rough, seen, used, strain, crowded: it.joined.store().crowded() })
    }
    return { there: await it.picture() }
  },
  // Over the whole valley in two seconds, low enough to see leaves.
  async 'a fast flight'(plain, told) {
    const it = await open(plain, {}, undefined, spread())
    await it.ready
    const { camera } = it.world
    const pictures = {}
    const path = (k) => look(camera, -50 + 0.8 * k, 50 - 0.8 * k, -0.785 + 0.004 * k, 5, -0.1)
    path(0)
    await it.rest()
    let rough = 0,
      seen = 0,
      worst = 0
    for (let k = 0; k <= 120; k++) {
      if (plain && k % 60) continue
      path(k)
      it.renderer.shadowMap.needsUpdate ||= k % 6 === 0
      it.draw()
      await it.turn()
      if (!plain) {
        const now = it.joined.told()
        rough += now.rough
        seen += now.seen
        worst = Math.max(worst, now.rough / now.seen)
      }
      if (k && k % 60 === 0) {
        const name = `after ${k} frames`
        pictures[name] = await it.picture()
        const share = (n) => +(100 * n).toFixed(2)
        told[name] = { rough: share(rough / seen), mostRough: 1, worst: share(worst) }
      }
    }
    return pictures
  },
  async 'the card is lost'(plain, told) {
    const it = await open(plain)
    await it.ready
    await it.rest()
    const { canvas } = it
    if (plain) return { 'after it': await it.picture() }
    let heard = 0
    canvas.addEventListener('webglcontextlost', () => heard++)
    it.over.device.destroy()
    canvas.dispatchEvent(new Event('webglcontextlost', { cancelable: true }))
    // A page may go on drawing for a while.
    for (let k = 0; k < 3; k++) {
      it.draw()
      await it.turn()
    }
    // Then it opens again on the same canvas, with the same scene.
    it.end()
    const next = await open(plain, {}, canvas, it.world)
    await next.ready
    told['after it'] = { heard, ...(await next.rest()) }
    return { 'after it': await next.picture() }
  },
  async 'thousands that move'(plain, told) {
    const it = await open(plain, { walkers: 6000 })
    await it.ready
    await it.rest()
    const { world } = it
    let ms = 0
    for (let k = 0; k < 40; k++) {
      world.step(0.2 * k)
      it.renderer.shadowMap.needsUpdate = true
      const from = performance.now()
      it.draw()
      ms += performance.now() - from
      await it.turn()
    }
    told['while they walk'] = { ms: +(ms / 40).toFixed(1) }
    const pictures = { 'while they walk': await it.picture() }
    if (it.joined && drawnWhole(it.joined, ({ mesh }) => mesh.isInstancedMesh && mesh.count === 6000))
      throw Error('The crowd is drawn whole')
    // Half of them leave, and some come back.
    for (const [name, count] of [
      ['half are gone', 3000],
      ['some are back', 4500],
    ]) {
      world.people.set.count = count
      told[name] = await it.rest()
      it.renderer.shadowMap.needsUpdate = true
      pictures[name] = await it.picture()
    }
    return pictures
  },
  async 'added, moved and removed in every frame'(plain, told) {
    const it = await open(plain)
    await it.ready
    await it.rest()
    const { finishes } = it.world
    const box = new T.BoxGeometry(0.8, 0.8, 0.8, 4, 4, 4)
    const here = []
    for (let k = 0; k < 60; k++) {
      const one = new T.Group()
      const mesh = new T.Mesh(box, k % 2 ? finishes.tile : finishes.stone)
      mesh.castShadow = mesh.receiveShadow = true
      one.add(mesh)
      movesAlone(one)
      await it.add(one)
      here.push(one)
      here.forEach((o, i) => {
        const x = -6 + 1.2 * (i % 11)
        o.position.set(x, ground(x, -1) + 0.6 + 0.1 * ((k + i) % 9), -1 - i / 11)
        o.rotation.y = 0.1 * k
        o.updateMatrixWorld()
      })
      if (k % 3 === 2) it.remove(here.shift())
      it.renderer.shadowMap.needsUpdate = true
      it.draw()
      await it.turn()
    }
    const mid = await it.picture()
    for (const one of here.splice(0)) it.remove(one)
    it.renderer.shadowMap.needsUpdate = true
    told['all gone'] = await it.rest()
    return { 'forty of them': mid, 'all gone': await it.picture() }
  },
  // The card is told where the sails are and has to choose finer steps as they come.
  async 'moving in pieces'(plain, told) {
    const it = await open(plain)
    await it.ready
    const { world } = it
    const [sails] = world.moving
    const home = sails.position.clone()
    const pictures = {}
    for (const [name, x, y, z, turn] of [
      ['at home', 0, 0, 0, 3],
      ['before the eye', 9.6, -5.2, 6.5, 4.1],
      ['half gone', 13, -4, 5, 9.7],
      ['home again', 0, 0, 0, 5.2],
    ]) {
      sails.position.set(home.x + x, home.y + y, home.z + z)
      world.step(turn)
      told[name] = await it.rest()
      it.renderer.shadowMap.needsUpdate = true
      pictures[name] = await it.picture()
    }
    if (it.joined && drawnWhole(it.joined, ({ chain }) => chain.includes(sails)))
      throw Error('The sails are drawn whole')
    return pictures
  },
  async 'the window changes'(plain, told) {
    const it = await open(plain)
    await it.ready
    const pictures = {}
    const sizes = [
      [640, 200],
      [1, 1],
      [0, 0],
      [200, 400],
      [479, 301],
      [wide, high],
    ]
    for (const [w, h] of sizes) {
      it.size(w, h)
      for (let k = 0; k < 3; k++) {
        it.draw()
        await it.turn()
      }
    }
    told['at its first size'] = await it.rest()
    pictures['at its first size'] = await it.picture()
    // A hidden tab draws nothing for a long time, and then somewhere else.
    await new Promise((next) => setTimeout(next, 3000))
    look(it.world.camera, 13, 6, -1.3)
    it.world.step(500)
    told['after a rest'] = await it.rest()
    pictures['after a rest'] = await it.picture()
    return pictures
  },
  // The shadow map is drawn once, and then a part at a time, each until it lacks nothing.
  async 'a kept shadow in parts'(plain, told) {
    const it = await open(plain, { trees: 90, grass: 3000, houses: 8 })
    const { sun, joined, renderer } = it
    const { shadow } = sun
    const { camera } = shadow
    if (joined) byParts.add(camera)
    await it.ready
    look(it.world.camera, 0, 9, 0)
    told.view = await it.rest()
    if (joined) {
      const across = 4
      const [viewport, { map }] = [shadow.getViewport(0), shadow]
      const { left, right, bottom, top } = camera
      map.scissorTest = true
      const part = (x, y, wide, seen = true) => {
        viewport.set(x * wide, y * wide, wide, wide)
        map.scissor.set(viewport.x, viewport.y, seen ? wide : 0, seen ? wide : 0)
        map.scissor.multiplyScalar(map.width)
        camera.left = left + x * wide * (right - left)
        camera.right = camera.left + wide * (right - left)
        camera.bottom = bottom + y * wide * (top - bottom)
        camera.top = camera.bottom + wide * (top - bottom)
        camera.updateProjectionMatrix()
        renderer.shadowMap.needsUpdate = true
        it.draw()
      }
      let asks = 0,
        most = 0
      for (let k = 0; k < across ** 2; k++) {
        const at = [k % across, Math.floor(k / across), 1 / across]
        for (let tries = 0; ; tries++) {
          if (tries > 20) throw Error(`Part ${k} never has all it needs`)
          part(...at, false)
          asks++
          let state
          for (let n = 0; n < 200; n++) {
            await it.turn()
            state = joined.partOf(camera)
            if (state.whole || (state.known && state.came)) break
            joined.store().load(16e6)
          }
          if (state.whole) break
        }
        part(...at)
        most = Math.max(most, joined.store().used)
      }
      Object.assign(told.view, { asks, held: most })
      // The visitor's picture looks the whole map up.
      Object.assign(camera, { left, right, bottom, top })
      camera.updateProjectionMatrix()
      shadow.updateMatrices(sun)
      renderer.shadowMap.needsUpdate = false
    }
    return { view: await it.picture() }
  },
  // As above, but nobody else needs anything any more, and what does not fit is drawn in quarters.
  // Held against the same map with room for all of it, which is drawn at once.
  async 'a map of the sun for good, with too little memory'(plain, told) {
    if (plain) window.renderProbe.room = 256 * 2 ** 20
    const it = await open(false, { trees: 90, grass: 3000, houses: 8 })
    const { sun, joined, renderer } = it
    const { shadow } = sun
    const { camera } = shadow
    byParts.add(camera)
    // Two bytes deep, as the reader wants it.
    const depth = new T.DepthTexture(shadow.mapSize.x, shadow.mapSize.y, T.UnsignedShortType)
    depth.compareFunction = T.LessEqualCompare
    shadow.map = new T.WebGLRenderTarget(shadow.mapSize.x, shadow.mapSize.y, { depthTexture: depth })
    await it.ready
    look(it.world.camera, 0, 9, 0)
    await it.rest()
    joined.onlyParts()
    const viewport = shadow.getViewport(0)
    const { left, right, bottom, top } = camera
    const { map } = shadow
    map.scissorTest = true
    const draw = (x, y, wide, seen) => {
      viewport.set(x, y, wide, wide)
      map.scissor.set(x, y, seen ? wide : 0, seen ? wide : 0).multiplyScalar(map.width)
      camera.left = left + x * (right - left)
      camera.right = camera.left + wide * (right - left)
      camera.bottom = bottom + y * (top - bottom)
      camera.top = camera.bottom + wide * (top - bottom)
      camera.updateProjectionMatrix()
      renderer.shadowMap.needsUpdate = true
      it.draw()
    }
    let [parts, split, asks] = [0, 0, 0]
    const todo = [[0, 0, 1]]
    while (todo.length) {
      const [x, y, wide] = todo.shift()
      let state
      for (let n = 0; n < 400; n++) {
        if (n % 4 === 0) (draw(x, y, wide, false), asks++)
        joined.store().load(16e6)
        await it.turn()
        state = joined.partOf(camera)
        if (state.known && ((state.whole && state.exact) || (n > 60 && !state.exact))) break
      }
      if (state.whole && state.exact) {
        draw(x, y, wide, true)
        parts++
        continue
      }
      if (plain) throw Error('There is room for all of it')
      if (wide < 1 / 32) throw Error('A part never has all it needs')
      const half = wide / 2
      todo.unshift(...[0, 1, 2, 3].map((k) => [x + (k & 1) * half, y + (k >> 1) * half, half]))
      split++
    }
    told.map = { parts, split, asks, held: joined.store().used }
    Object.assign(camera, { left, right, bottom, top })
    camera.updateProjectionMatrix()
    const { width } = shadow.map
    const depths = await depthReader(renderer, width)(shadow.map, { x: 0, y: 0 })
    // Grey goes up and down several times over the whole depth, so that a wall shows.
    const grey = (v) => Math.abs((((v / 65535) * 8) % 2) - 1) * 255
    const picture = []
    for (let j = 0; j < 300; j++)
      for (let i = 0; i < 480; i++) {
        const at = Math.floor(((j + 0.5) * width) / 300) * width + Math.floor(((i + 0.5) * width) / 480)
        const g = grey(depths[at])
        picture.push(g, g, g, 255)
      }
    return { map: picture }
  },
}
