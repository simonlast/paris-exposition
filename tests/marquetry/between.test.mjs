import assert from 'node:assert/strict'
import test from 'node:test'
import * as T from 'three'
import { betweenOn, fromTo } from '../../src/marquetry/between.ts'

test('a place of the kept picture is found again for another eye, near by and far off', () => {
  const eye = new T.PerspectiveCamera(55, 1.6, 0.05, 6000)
  const seen = (x, yaw) => {
    eye.position.set(x, 1.6, 420)
    eye.rotation.set(-0.05, yaw, 0, 'YXZ')
    eye.updateMatrixWorld()
    return new T.Matrix4().multiplyMatrices(eye.projectionMatrix, eye.matrixWorldInverse)
  }
  const [a, b] = [seen(-3, 0.4), seen(-2.95, 0.42)]
  const to = new T.Matrix4().fromArray(fromTo(a.elements, b.elements))
  for (const far of [0.3, 4, 900]) {
    const place = new T.Vector3(-3 - 0.4 * far, 1.6, 420 - far)
    const p = place.clone().applyMatrix4(a).applyMatrix4(to),
      q = place.clone().applyMatrix4(b)
    // A tenth of a dot, on a screen of 4,000.
    assert.ok(p.distanceTo(q) < 5e-5, `${far} m: ${p.distanceTo(q)}`)
  }
})

/** A card that only notes what each step reads and writes, and hands over when it is told to. */
function noted() {
  globalThis.GPUTextureUsage ??= { TEXTURE_BINDING: 4, RENDER_ATTACHMENT: 16, COPY_DST: 2 }
  globalThis.GPUBufferUsage ??= { UNIFORM: 64, COPY_DST: 8 }
  const wrong = []
  const texture = ({ size: [width, height], format }, name = format) => {
    const own = { width, height, format, name, gone: false }
    return Object.assign(own, { destroy: () => (own.gone = true), createView: () => own })
  }
  const encoder = () => {
    const used = []
    return {
      copyTextureToTexture: (a, b) => used.push(a.texture, b.texture),
      beginRenderPass({ colorAttachments: [{ view }] }) {
        used.push(view)
        return { setPipeline() {}, setBindGroup: (_, all) => used.push(...all), draw() {}, end() {} }
      },
      finish: () => used,
    }
  }
  let to = encoder(),
    laters = []
  const waits = []
  const submit = (lists) => wrong.push(...lists.flat().filter((t) => t.gone))
  const made = []
  const device = {
    createShaderModule: () => ({}),
    createRenderPipeline: () => ({ getBindGroupLayout() {} }),
    createSampler: () => ({}),
    createBuffer: () => ({}),
    createBindGroup: ({ entries }) => entries.map((e) => e.resource).filter((r) => r.format),
    createTexture: (about) => (made.push(texture(about)), made.at(-1)),
    createCommandEncoder: encoder,
  }
  const shown = []
  const between = betweenOn({
    device,
    encoder: () => to,
    after: (go) => laters.push(go),
    way: {
      then: (go) => waits.push(go),
      now: { writeBuffer() {}, submit: (l) => (shown.push(l[0]), submit(l)) },
    },
    page: { format: 'bgra8unorm', next: () => texture({ size: [8, 8], format: 'bgra8unorm' }) },
  })
  return {
    between,
    wrong,
    rooms: () => made.filter((t) => !t.gone).length / 4,
    /** Draws a picture and leaves it on the way. */
    keep(dots) {
      const [colour, depth] = ['rgba8unorm', 'depth24plus'].map((format, i) =>
        texture({ size: i ? [dots, dots] : [64, 64], format }),
      )
      between.keep({ colour, depth, projection: new T.Matrix4().elements })
      const list = to.finish()
      to = encoder()
      waits.push(() => submit([list]))
      for (const go of laters.splice(0)) go()
    },
    show: () => between.show(new T.Matrix4().elements),
    lands: () => waits.splice(0, 2).forEach((go) => go()),
    last: () => shown.at(-1),
  }
}
test('what is shown is never thrown away or written over, however many pictures are under way', () => {
  for (const sizes of [
    [64, 64, 64, 64, 64, 64],
    [64, 48, 48, 64, 64, 48],
    [64, 64, 48, 48, 48, 64],
  ]) {
    const card = noted()
    card.keep(64)
    card.lands()
    for (let i = 0; i < sizes.length; i += 2) {
      card.keep(sizes[i])
      card.keep(sizes[i + 1])
      for (let k = 0; k < 2; k++) {
        assert.ok(card.show())
        card.lands()
      }
      card.show()
      // Two pictures, each with colour, depth and tiles of its own.
      assert.equal(new Set(card.last()).size, 7)
    }
    assert.deepEqual(card.wrong, [])
    assert.equal(card.rooms(), 2, 'and no more than two rooms are left')
    card.keep(64)
    card.between.forget()
    card.lands()
    assert.ok(card.show())
    assert.deepEqual(card.wrong, [])
  }
})
