// Runs in the page before anything else. Notes every buffer and picture made on the graphics
// card, and who made it. `cardMemory()` then lists what is alive, the largest first.
;(() => {
  const alive = new Map()
  let next = 0,
    now = 0,
    most = 0,
    atMost = []
  const bits = (format) =>
    ({ rgb9e5ufloat: 32, rg11b10ufloat: 32, rgb10a2unorm: 32, depth24plus: 32, depth32float: 32 })[
      format
    ] ??
    (/^bc(1|4)|^etc2-rgb8unorm|^eac-r11/.test(format)
      ? 4
      : /^(bc|astc-4x4|etc2|eac)/.test(format)
        ? 8
        : (/^rgba|^bgra/.test(format) ? 4 : /^rg/.test(format) ? 2 : 1) *
          +(/(8|16|32)/.exec(format)?.[1] ?? 32))
  function sizeOf({ size, format, mipLevelCount = 1, sampleCount = 1, dimension }) {
    const [w, h = 1, d = 1] = Array.isArray(size)
      ? size
      : [size.width, size.height, size.depthOrArrayLayers]
    let sum = 0
    for (let i = 0; i < mipLevelCount; i++)
      sum += Math.max(1, w >> i) * Math.max(1, h >> i) * (dimension === '3d' ? Math.max(1, d >> i) : d)
    return {
      bytes: (sum * bits(format) * sampleCount) / 8,
      about: `${w}x${h}x${d} ${format} x${sampleCount}`,
    }
  }
  const made = (thing, kind, bytes, about) => {
    const by = new Error().stack
      .split('\n')
      .slice(3, 8)
      .map((line) => line.trim().replace(/^at |https?:\/\/[^/]*\//g, ''))
      .join(' < ')
    const id = next++
    alive.set(id, { kind, bytes, about, by })
    now += bytes
    if (now > most * 1.02) {
      most = now
      atMost = [...alive.values()]
    }
    const gone = () => {
      if (alive.delete(id)) now -= bytes
    }
    const destroy = thing.destroy
    thing.destroy = () => {
      gone()
      destroy.call(thing)
    }
    return thing
  }
  const { createBuffer, createTexture } = GPUDevice.prototype
  GPUDevice.prototype.createBuffer = function (d) {
    return made(createBuffer.call(this, d), 'buffer', d.size, 'usage ' + d.usage)
  }
  GPUDevice.prototype.createTexture = function (d) {
    const { bytes, about } = sizeOf(d)
    return made(createTexture.call(this, d), 'picture', bytes, about)
  }
  const list = (things, lines) => {
    const by = new Map()
    for (const { kind, bytes, about, by: from } of things) {
      const key = kind + ' ' + (kind === 'picture' ? about + ' ' : '') + from
      const line = by.get(key) ?? { mb: 0, number: 0, key }
      line.mb += bytes / 1048576
      line.number++
      by.set(key, line)
    }
    return [...by.values()].sort((a, b) => b.mb - a.mb).slice(0, lines)
  }
  // What was given up without destroy() still counts here, though the browser may free it.
  window.cardMemory = (lines = 40) => ({
    now: now / 1048576,
    most: most / 1048576,
    alive: list(alive.values(), lines),
    atMost: list(atMost, lines),
  })
})()
// And everything that is sent to the card, by who sends it and in which second. The browser
// keeps as much room for sending as was ever under way at once, and does not give it back.
;(() => {
  const sent = []
  const note = (bytes) =>
    sent.push({
      at: performance.now() / 1000,
      bytes,
      by: new Error().stack
        .split('\n')
        .slice(3, 13)
        .map((line) => line.trim().replace(/^at |https?:\/\/[^/]*\//g, ''))
        .join(' < '),
    })
  const { onSubmittedWorkDone } = GPUQueue.prototype
  GPUQueue.prototype.onSubmittedWorkDone = async function () {
    const at = performance.now()
    await onSubmittedWorkDone.call(this)
    sent.push({
      at: performance.now() / 1000,
      bytes: 1e6 + 1,
      by: ' < waited ' + Math.round(performance.now() - at),
    })
  }
  const { writeBuffer, writeTexture } = GPUQueue.prototype
  GPUQueue.prototype.writeBuffer = function (to, at, data, from = 0, count) {
    const each = data.BYTES_PER_ELEMENT ?? 1
    note(count === undefined ? data.byteLength - from * each : count * each)
    return writeBuffer.apply(this, arguments)
  }
  GPUQueue.prototype.writeTexture = function (to, data, { bytesPerRow = 0, rowsPerImage } = {}, size) {
    const [, h = 1, d = 1] = Array.isArray(size) ? size : [0, size.height, size.depthOrArrayLayers]
    note(bytesPerRow * (rowsPerImage ?? h) * d || data.byteLength)
    return writeTexture.apply(this, arguments)
  }
  const { copyExternalImageToTexture } = GPUQueue.prototype
  GPUQueue.prototype.copyExternalImageToTexture = function (from, to, size) {
    const [w, h = 1] = Array.isArray(size) ? size : [size.width, size.height]
    note(4 * w * h)
    return copyExternalImageToTexture.apply(this, arguments)
  }
  const { createBuffer } = GPUDevice.prototype
  GPUDevice.prototype.createBuffer = function (d) {
    if (d.mappedAtCreation) note(d.size)
    return createBuffer.apply(this, arguments)
  }
  window.cardSent = (lines = 30) => {
    const sums = (key) => {
      const by = new Map()
      for (const x of sent) by.set(key(x), (by.get(key(x)) ?? 0) + x.bytes / 1048576)
      return [...by]
    }
    return {
      // As it went: between two waits of the page for the card.
      list: sent
        .filter((x) => x.bytes > 1e6)
        .map((x) => [
          +x.at.toFixed(2),
          Math.round(x.bytes / 1048576),
          x.by.split(' < ').slice(1, 7).join(' < '),
        ]),
      seconds: sums((x) => Math.floor(x.at)),
      by: sums((x) => x.by)
        .sort((a, b) => b[1] - a[1])
        .slice(0, lines),
    }
  }
})()
