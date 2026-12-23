// Hard cases for tests/marquetry/hard.mjs. Each does the same thing twice, once with
// Marquetry and once with three.js alone, and the pictures must agree.
import * as T from 'three'
import { ground, house, look, valley } from '/examples/marquetry/valley.ts'
import { movesAlone, stage } from '/examples/marquetry/stage.ts'
import { cutShape } from '/src/marquetry/shape.ts'

const wide = 480,
  high = 300
const wait = () => new Promise((next) => setTimeout(next))

async function open(plain, size = {}, canvas = document.createElement('canvas'), again) {
  const world = again ?? valley({ trees: 30, grass: 800, houses: 3, walkers: 60, ...size })
  const shown = await stage(canvas, world, { plain, show: false, cut: (job) => cutShape(job) })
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
          joined && (k < 24 || joined.recast() || joined.store()?.waits() || joined.store()?.sent > from)
        if (short) renderer.shadowMap.needsUpdate ||= k % 8 === 0
        still = short ? 0 : still + 1
        if (still > (joined?.store()?.full() ? 60 : 2)) return { frames: k, rested: true }
      }
    },
    async picture() {
      shown.draw()
      // A picture without new shadows takes the fast way, once its draws were written down.
      for (let k = 0; k < 3 && joined && !shown.repeated(); k++) shown.draw()
      if (joined && !shown.repeated()) throw Error('Nothing was repeated')
      const picture = Array.from(await shown.read())
      if (joined && window.renderProbe?.bare) {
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
    pictures[name] = await it.picture()
  }
  return pictures
}

/** The bytes that the store may take, and how far a picture may then be off, in percent. */
export const settings = {
  'too little memory': { room: 12 * 2 ** 20, most: 3 },
  'walking with too little memory': { room: 12 * 2 ** 20, most: 6 },
  'far too little memory': { room: 8 * 2 ** 20, most: 6 },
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
      told[name] = await it.rest()
      pictures[name] = await it.picture()
    }
    return pictures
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
  'too little memory': (plain, told) => crowded(plain, told),
  'far too little memory': (plain, told) => crowded(plain, told),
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
        told[name] = { strain: it.joined?.store().strain }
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
}
