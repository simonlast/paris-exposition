// Runs in the page before anything else. Notes who made each long list of numbers.
// `pageMemory()` then lists what is still held, the largest first.
;(() => {
  const least = 32768
  const alive = new Map()
  const seen = new WeakSet()
  let next = 0
  const gone = new FinalizationRegistry((id) => alive.delete(id))
  const note = (buffer, by) => {
    if (!(buffer instanceof ArrayBuffer) || buffer.byteLength < least || seen.has(buffer)) return
    seen.add(buffer)
    const id = next++
    alive.set(id, { bytes: buffer.byteLength, by })
    gone.register(buffer, id)
  }
  const stack = () =>
    new Error().stack
      .split('\n')
      .slice(3, 9)
      .map((line) => line.trim().replace(/^at |https?:\/\/[^/]*\/assets\//g, ''))
      .join(' < ')
  const kinds = 'Float32 Float64 Uint32 Int32 Uint16 Int16 Uint8 Int8'.split(' ').map((k) => k + 'Array')
  for (const name of [...kinds, 'Uint8ClampedArray', 'ArrayBuffer']) {
    const old = window[name]
    const proxy = new Proxy(old, {
      construct(target, args, as) {
        const made = Reflect.construct(target, args, as === proxy ? target : as)
        if (made.byteLength >= least) note(made.buffer ?? made, stack())
        return made
      },
    })
    old.prototype.constructor = proxy
    window[name] = proxy
    if (name === 'ArrayBuffer') continue
    for (const way of ['slice', 'map', 'filter']) {
      const as = Object.getPrototypeOf(old.prototype)[way]
      old.prototype[way] = function (...args) {
        const made = as.apply(this, args)
        if (made.byteLength >= least) note(made.buffer, stack())
        return made
      }
    }
  }
  const whole = Response.prototype.arrayBuffer
  Response.prototype.arrayBuffer = async function () {
    const made = await whole.call(this)
    note(made, 'file ' + this.url.replace(/.*\//, '').replace(/^[0-9a-f]{16}-.*/, 'of shapes'))
    return made
  }
  // Which worker sent it, and the way to the list within what it sent.
  const files = new WeakMap()
  window.Worker = new Proxy(Worker, {
    construct(target, args, as) {
      const made = Reflect.construct(target, args, as)
      files.set(
        made,
        String(args[0])
          .replace(/.*\//, '')
          .replace(/[-.].*/, ''),
      )
      return made
    },
  })
  const { get } = Object.getOwnPropertyDescriptor(MessageEvent.prototype, 'data')
  Object.defineProperty(MessageEvent.prototype, 'data', {
    get() {
      const data = get.call(this)
      const by = files.get(this.target) ?? 'port'
      const walk = (x, deep, path = '') => {
        if (!x || typeof x !== 'object') return
        if (x instanceof ArrayBuffer) return note(x, `from worker ${by}${path}`)
        if (ArrayBuffer.isView(x)) return note(x.buffer, `from worker ${by}${path}`)
        if (deep < 6)
          for (const [k, y] of Object.entries(x))
            walk(y, deep + 1, /^\d+$/.test(k) ? path : `${path}.${k}`)
      }
      if (!seen.has(this)) {
        seen.add(this)
        walk(data, 0)
      }
      return data
    },
  })
  // Pictures that the page draws on or unpacked: four bytes a dot, for as long as they live.
  const pictures = []
  const picture = (x) => (pictures.push({ x: new WeakRef(x), by: stack() }), x)
  const { createElement } = Document.prototype
  Document.prototype.createElement = function (name, ...rest) {
    const made = createElement.call(this, name, ...rest)
    return /^canvas$/i.test(name) ? picture(made) : made
  }
  const Off = window.OffscreenCanvas
  window.OffscreenCanvas = new Proxy(Off, { construct: (to, args) => picture(new to(...args)) })
  const bitmap = window.createImageBitmap
  window.createImageBitmap = async (...args) => {
    const by = stack()
    const made = await bitmap.apply(window, args)
    pictures.push({ x: new WeakRef(made), by: 'bitmap ' + by })
    return made
  }
  const drawn = () => {
    const by = new Map()
    let sum = 0
    for (const { x, by: from } of pictures) {
      const { width = 0, height = 0 } = x.deref() ?? {}
      const mb = (4 * width * height) / 1048576
      const line = by.get(from) ?? { mb: 0, number: 0, from }
      line.mb += mb
      if (mb) line.number++
      sum += mb
      by.set(from, line)
    }
    return { sum, held: [...by.values()].sort((a, b) => b.mb - a.mb) }
  }
  window.pageMemory = (lines = 40) => {
    const by = new Map()
    let sum = 0
    for (const { bytes, by: from } of alive.values()) {
      const line = by.get(from) ?? { mb: 0, number: 0, from }
      line.mb += bytes / 1048576
      line.number++
      sum += bytes / 1048576
      by.set(from, line)
    }
    return {
      sum,
      held: [...by.values()].sort((a, b) => b.mb - a.mb).slice(0, lines),
      pictures: { ...drawn(), held: drawn().held.slice(0, lines) },
    }
  }
})()
