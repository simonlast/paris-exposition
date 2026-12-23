// Counts what the page keeps on the graphics card, in bytes, by watching what it asks
// the card for and gives back. Mip levels, depth and several samples are counted; what
// the driver adds of its own is not. In the page: cardMemory() → { shapes, pictures, targets }.
// cardPictures() → the kinds of picture that take the most, with their size and number.
export const cardMemory = (page) =>
  page.addInitScript(() => {
    const gl = WebGL2RenderingContext.prototype
    const held = { shapes: new Map(), pictures: new Map(), targets: new Map() }
    const bound = new Map()
    let unit = 0
    const after = (name, see) => {
      const real = gl[name]
      gl[name] = function (...a) {
        const out = real.apply(this, a)
        see(a, this)
        return out
      }
    }
    // Bytes of one pixel. What is not listed takes four.
    const bytes = {}
    const sized = (n, names) => names.split(' ').forEach((k) => (bytes[gl[k]] = n))
    sized(1, 'R8 RED LUMINANCE ALPHA R8UI STENCIL_INDEX8')
    sized(2, 'RG8 RG R16F DEPTH_COMPONENT16 RGB565 RGBA4 RGB5_A1 R16UI LUMINANCE_ALPHA')
    sized(8, 'RGBA16F RG32F RGBA16UI RG32UI RGB16F DEPTH32F_STENCIL8')
    sized(16, 'RGBA32F RGBA32UI RGB32F RGB32UI')
    const pixel = (format) => bytes[format] ?? 4
    // Compressed: 4 by 4 pixels take 8 bytes in BC1, BC4 and ETC2 without alpha, else 16.
    const block = (format) =>
      /^(83f0|83f1|8c4c|8c4d|8dbb|8dbc|9270|9274|9275)$/.test(format.toString(16)) ? 8 : 16
    const slot = (target) => {
      const cube = target >= 0x8515 && target <= 0x851a
      return unit + ':' + (cube ? 0x8513 : target)
    }
    const looks = new WeakMap()
    const level = (target, at, size, look) => {
      const t = bound.get(slot(target))
      if (!t) return
      if (/(^|\/)0$/.test(String(at))) looks.set(t, look)
      const levels = held.pictures.get(t) ?? new Map()
      levels.set(at, size)
      held.pictures.set(t, levels)
    }
    const faces = (target) => (target === 0x8513 ? 6 : 1)
    const stored = (target, levels, format, w, h, d, flat) => {
      let n = 0
      for (let i = 0; i < levels; i++)
        n += Math.max(1, w >> i) * Math.max(1, h >> i) * (flat ? d : Math.max(1, d >> i)) * pixel(format)
      const t = bound.get(slot(target))
      if (!t) return
      held.pictures.set(t, new Map([['all', n * faces(target)]]))
      looks.set(t, `${w}x${h}x${d} ${format.toString(16)}`)
    }
    after('activeTexture', (a) => (unit = a[0]))
    after('bindTexture', (a) => bound.set(slot(a[0]), a[1]))
    after('bindBuffer', (a) => bound.set('b' + a[0], a[1]))
    after('bindRenderbuffer', (a) => bound.set('r', a[1]))
    after('bufferData', ([target, data, , from = 0, length]) => {
      const b = bound.get('b' + target)
      const size =
        typeof data === 'number'
          ? data
          : (length || (data?.length ?? data?.byteLength ?? 0) - from) * (data?.BYTES_PER_ELEMENT ?? 1)
      if (b) held.shapes.set(b, size)
    })
    after('texStorage2D', (a) => stored(a[0], a[1], a[2], a[3], a[4], 1, true))
    after('texStorage3D', (a) => stored(a[0], a[1], a[2], a[3], a[4], a[5], a[0] === 0x8c1a))
    after('texImage2D', (a) => {
      const image = a.length > 6 ? { width: a[3], height: a[4] } : a[5]
      const w = image?.videoWidth ?? image?.naturalWidth ?? image?.width ?? 0
      const h = image?.videoHeight ?? image?.naturalHeight ?? image?.height ?? 0
      level(a[0], a[0] + '/' + a[1], w * h * pixel(a[2]), `${w}x${h} ${a[2].toString(16)}`)
    })
    after('texImage3D', (a) =>
      level(
        a[0],
        a[1],
        a[3] * a[4] * a[5] * pixel(a[2]),
        `${a[3]}x${a[4]}x${a[5]} ${a[2].toString(16)}`,
      ),
    )
    const squares = (w, h, d, format) => Math.ceil(w / 4) * Math.ceil(h / 4) * d * block(format)
    after('compressedTexImage2D', (a) =>
      level(
        a[0],
        a[0] + '/' + a[1],
        squares(a[3], a[4], 1, a[2]),
        `${a[3]}x${a[4]} ${a[2].toString(16)}`,
      ),
    )
    after('compressedTexImage3D', (a) =>
      level(a[0], a[1], squares(a[3], a[4], a[5], a[2]), `${a[3]}x${a[4]}x${a[5]} ${a[2].toString(16)}`),
    )
    after('generateMipmap', (a) => {
      const levels = held.pictures.get(bound.get(slot(a[0])))
      if (!levels || levels.has('all')) return
      let n = 0
      for (const [at, size] of levels) if (/(^|\/)0$/.test(String(at))) n += size
      levels.set('smaller', n / 3)
    })
    after('renderbufferStorage', (a) => held.targets.set(bound.get('r'), a[2] * a[3] * pixel(a[1])))
    after('renderbufferStorageMultisample', (a) =>
      held.targets.set(bound.get('r'), Math.max(1, a[1]) * a[3] * a[4] * pixel(a[2])),
    )
    after('deleteBuffer', (a) => held.shapes.delete(a[0]))
    after('deleteTexture', (a) => held.pictures.delete(a[0]))
    after('deleteRenderbuffer', (a) => held.targets.delete(a[0]))
    const sum = (list) => {
      let n = 0
      for (const x of list) n += typeof x === 'number' ? x : sum(x.values())
      return n
    }
    window.cardPictures = (most = 25) => {
      const kinds = {}
      for (const [t, levels] of held.pictures) {
        const kind = (kinds[looks.get(t)] ??= [0, 0])
        kind[0] += sum(levels.values()) / 1e6
        kind[1]++
      }
      return Object.entries(kinds)
        .sort((a, b) => b[1][0] - a[1][0])
        .slice(0, most)
        .map(([look, [mb, n]]) => `${Math.round(mb)} MB in ${n} of ${look}`)
    }
    window.cardMemory = () => {
      return Object.fromEntries(Object.entries(held).map(([k, m]) => [k, sum(m.values())]))
    }
  })
