// Runs in the page before its own scripts: how long the card works on each pass.
// Only for WebGPU, where a card that can says when a pass began and ended.
export function installPasses() {
  if (!window.GPUAdapter) return
  const most = 2048
  const cards = new Map(),
    pictures = new WeakMap()
  let list
  const ask = GPUAdapter.prototype.requestDevice
  GPUAdapter.prototype.requestDevice = async function (how = {}) {
    const able = this.features.has('timestamp-query')
    const device = await ask.call(this, {
      ...how,
      requiredFeatures: [...(how.requiredFeatures ?? []), ...(able ? ['timestamp-query'] : [])],
    })
    if (able)
      cards.set(device, {
        times: device.createQuerySet({ type: 'timestamp', count: 2 * most }),
        answers: device.createBuffer({
          size: 16 * most,
          usage: GPUBufferUsage.QUERY_RESOLVE | GPUBufferUsage.COPY_SRC,
        }),
      })
    return device
  }
  const encoders = new WeakMap()
  const encode = GPUDevice.prototype.createCommandEncoder
  GPUDevice.prototype.createCommandEncoder = function (...a) {
    const encoder = encode.apply(this, a)
    encoders.set(encoder, this)
    return encoder
  }
  const look = GPUTexture.prototype.createView
  GPUTexture.prototype.createView = function (how) {
    const view = look.call(this, how)
    const level = how?.baseMipLevel ?? 0
    const size = `${Math.max(1, this.width >> level)}×${Math.max(1, this.height >> level)}`
    pictures.set(view, `${size} ${this.format}${this.sampleCount > 1 ? ' ×' + this.sampleCount : ''}`)
    return view
  }
  const nameOf = (kind, d) => {
    if (d?.label) return d.label
    if (kind === 'beginComputePass') return 'computing'
    const colors = [...d.colorAttachments].filter((c) => c).map((c) => pictures.get(c.view))
    return colors.length ? colors.join(' + ') : 'depth ' + pictures.get(d.depthStencilAttachment.view)
  }
  for (const kind of ['beginRenderPass', 'beginComputePass']) {
    const begin = GPUCommandEncoder.prototype[kind]
    GPUCommandEncoder.prototype[kind] = function (d = {}) {
      const card = list && list.length < most && !d.timestampWrites && cards.get(encoders.get(this))
      if (!card) return begin.call(this, d)
      const at = 2 * list.length
      const pass = begin.call(this, {
        ...d,
        timestampWrites: {
          querySet: card.times,
          beginningOfPassWriteIndex: at,
          endOfPassWriteIndex: at + 1,
        },
      })
      const one = { name: [window.proofStage?.(), nameOf(kind, d)].filter(Boolean).join(', '), draws: 0 }
      list.push(one)
      for (const call of ['draw', 'drawIndexed', 'drawIndirect', 'drawIndexedIndirect'])
        if (pass[call]) {
          const go = pass[call]
          pass[call] = (...a) => {
            one.draws++
            return go.apply(pass, a)
          }
        }
      return pass
    }
  }
  /** Takes what `draw` does apart. Its passes in order, in ms, or nothing if the card can't. */
  window.proofPasses = async (draw) => {
    const [device, card] = [...cards][0] ?? []
    if (!device) return
    list = []
    await draw()
    const passes = list
    list = undefined
    if (!passes.length) return passes
    const bytes = 16 * passes.length
    const back = device.createBuffer({
      size: bytes,
      usage: GPUBufferUsage.COPY_DST | GPUBufferUsage.MAP_READ,
    })
    const encoder = encode.call(device)
    encoder.resolveQuerySet(card.times, 0, 2 * passes.length, card.answers, 0)
    encoder.copyBufferToBuffer(card.answers, 0, back, 0, bytes)
    device.queue.submit([encoder.finish()])
    await back.mapAsync(GPUMapMode.READ)
    const times = [...new BigUint64Array(back.getMappedRange())]
    back.destroy()
    const ms = (a, b) => Number(b - a) / 1e6
    // A card may begin a pass while it still works on the last. Only what a pass adds
    // to the end of all before it counts as its own. Before means as the card came to them:
    // work that was handed over ahead of a pass that was already open is told of after it.
    const order = passes.map((_, i) => i).sort((a, b) => Number(times[2 * a] - times[2 * b]))
    let done = times[2 * order[0]]
    const all = []
    for (const i of order) {
      const [from, to] = [times[2 * i], times[2 * i + 1]]
      const own = to > done ? ms(from > done ? from : done, to) : 0
      if (to > done) done = to
      all.push({ ...passes[i], own, long: to > from ? ms(from, to) : 0 })
    }
    return all
  }
}
