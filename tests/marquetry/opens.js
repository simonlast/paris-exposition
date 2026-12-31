// The first pictures of a scene, for tests/marquetry/opens.mjs.
import { look } from '/examples/marquetry/valley.ts'
import { stage } from '/examples/marquetry/stage.ts'
import { cutters } from '/src/marquetry/shape.ts'
import { bed, fair } from '/tests/marquetry/motion.js'

/**
 * Has each pass of the card tell how many draws it was given that count their triangles themselves, and
 * how many of all its triangles there were. `picture` is the one that is being drawn.
 */
export function counts() {
  const told = [],
    draws = new WeakMap(),
    labels = new WeakMap(),
    passes = new WeakMap(),
    names = new WeakMap(),
    devices = new WeakMap()
  const state = { picture: 0, told }
  const over = (of, name, make) => (of.prototype[name] = make(of.prototype[name]))
  const of = (pass) => {
    if (!draws.has(pass)) draws.set(pass, { plain: 0, list: [] })
    return draws.get(pass)
  }
  over(
    GPUDevice,
    'createBuffer',
    (own) =>
      function (how) {
        const { INDIRECT, COPY_SRC, MAP_READ, MAP_WRITE } = GPUBufferUsage
        const more = how.usage & INDIRECT && !(how.usage & (MAP_READ | MAP_WRITE)) ? COPY_SRC : 0
        return own.call(this, { ...how, usage: how.usage | more })
      },
  )
  over(
    GPUDevice,
    'createCommandEncoder',
    (own) =>
      function (...how) {
        const encoder = own.apply(this, how)
        devices.set(encoder, this)
        return encoder
      },
  )
  for (const kind of [GPURenderPassEncoder, GPURenderBundleEncoder]) {
    for (const name of ['draw', 'drawIndexed'])
      over(
        kind,
        name,
        (own) =>
          function (corners, copies = 1, ...rest) {
            of(this).plain += (corners * copies) / 3
            return own.call(this, corners, copies, ...rest)
          },
      )
    for (const name of ['drawIndirect', 'drawIndexedIndirect'])
      over(
        kind,
        name,
        (own) =>
          function (from, at) {
            of(this).list.push([from, at])
            return own.call(this, from, at)
          },
      )
  }
  over(
    GPURenderBundleEncoder,
    'finish',
    (own) =>
      function (...how) {
        const bundle = own.apply(this, how)
        draws.set(bundle, of(this))
        return bundle
      },
  )
  over(
    GPURenderPassEncoder,
    'executeBundles',
    (own) =>
      function (bundles) {
        const all = [...bundles]
        for (const { plain, list } of all.map(of)) {
          of(this).plain += plain
          of(this).list.push(...list)
        }
        return own.call(this, all)
      },
  )
  over(
    GPUCommandEncoder,
    'beginRenderPass',
    (own) =>
      function (how) {
        const pass = own.call(this, how)
        labels.set(pass, how.label ?? '')
        names.set(pass, this)
        return pass
      },
  )
  over(
    GPURenderPassEncoder,
    'end',
    (own) =>
      function () {
        own.call(this)
        const encoder = names.get(this),
          { plain, list } = of(this)
        if (!list.length) return
        const { COPY_DST, MAP_READ } = GPUBufferUsage
        const to = devices
          .get(encoder)
          .createBuffer({ size: 8 * list.length, usage: COPY_DST | MAP_READ })
        list.forEach(([from, at], i) => encoder.copyBufferToBuffer(from, at, to, 8 * i, 8))
        if (!passes.has(encoder)) passes.set(encoder, [])
        passes.get(encoder).push({ label: labels.get(this), plain, to })
      },
  )
  over(
    GPUCommandEncoder,
    'finish',
    (own) =>
      function (...how) {
        const done = own.apply(this, how)
        if (passes.has(this)) passes.set(done, passes.get(this))
        return done
      },
  )
  over(
    GPUQueue,
    'submit',
    (own) =>
      function (list) {
        const all = [...list],
          { picture } = state
        own.call(this, all)
        for (const { label, plain, to } of all.flatMap((one) => passes.get(one) ?? []))
          void to.mapAsync(GPUMapMode.READ).then(() => {
            const n = new Uint32Array(to.getMappedRange())
            let triangles = plain
            for (let i = 0; i < n.length; i += 2) triangles += (n[i] * n[i + 1]) / 3
            told.push({ picture, label, triangles, draws: n.length / 2 })
            to.destroy()
          })
      },
  )
  return state
}

export async function run(pictures) {
  const state = counts()
  const world = fair()
  bed(world)
  const canvas = document.createElement('canvas')
  const s = await stage(canvas, world, { show: false, cut: cutters().cut })
  s.size(480, 300)
  look(world.camera, -3, 6, 0, 2.2, -0.15)
  await s.ready
  // As the page does before its door opens. The fair draws its shadows before the picture.
  s.joined.unseen(true)
  s.renderer.shadowMap.needsUpdate = false
  for (state.picture = 1; state.picture <= pictures + 1; state.picture++) {
    s.draw()
    await s.over.idle()
    await new Promise((next) => setTimeout(next, 5))
  }
  await new Promise((next) => setTimeout(next, 300))
  return state.told
}
