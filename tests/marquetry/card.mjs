// Stands in for a card: keeps what is sent and tells the corners of every triangle
// that is drawn, in the world.
export function card() {
  const told = {},
    calls = []
  const units = {}
  let elements,
    unit = 0
  const read = (list, from, count) => Array.from(list.subarray(from, from + count))
  const gl = new Proxy(
    {
      getExtension: (name) =>
        // No card that chooses by itself.
        name === 'MARQUETRY_card'
          ? null
          : {
              multiDrawElementsInstancedWEBGL(_, counts, at, _type, starts, _at, copies, _to, many) {
                for (let i = 0; i < many; i++)
                  if (counts[at + i])
                    calls.push({
                      ...told,
                      id: i,
                      sheet: units[told.joinedCorners],
                      list: read(elements.data, starts[at + i] / 4, counts[at + i]),
                    })
              },
            },
      getUniformLocation: (_, name) => name,
      uniform1i: (name, value) => void (told[name] = value),
      TEXTURE0: 0,
      getParameter: () => 32,
      createBuffer: () => ({}),
      createTexture: () => ({}),
      bindBuffer: (target, buffer) => target === 'ELEMENT_ARRAY_BUFFER' && (elements = buffer),
      bufferData: (_, data) =>
        void (elements.data = typeof data === 'number' ? new Uint32Array(data / 4) : data.slice()),
      bufferSubData: (_, at, data, from, count) =>
        void elements.data.set(data.subarray(from, from + count), at / 4),
      texStorage2D(_t, _l, format, width, height) {
        const image = units[unit]
        image.width = width
        image.data = new (format === 'RGBA32F' ? Float32Array : Uint32Array)(4 * width * height)
      },
      texImage2D: (target, level, format, width, height) =>
        gl.texStorage2D(target, level, format, width, height),
      texSubImage2D(_t, _l, x, y, width, height, _f, _k, data, from) {
        const image = units[unit]
        image.data.set(data.subarray(from, from + 4 * width * height), 4 * (image.width * y + x))
      },
      drawElements: (_, count) =>
        calls.push({
          ...told,
          sheet: units[told.joinedCorners],
          slots: units[told.joinedSlots],
          list: read(elements.data, 0, count),
        }),
      deleteBuffer: (buffer) => void (buffer.data = undefined),
    },
    // Anything else is a name or does nothing.
    { get: (own, name) => own[name] ?? (/^[A-Z_\d]+$/.test(name) ? name : () => {}) },
  )
  return {
    calls,
    getContext: () => gl,
    initTexture() {},
    getRenderTarget: () => null,
    state: {
      enable() {},
      disable() {},
      pixelStorei() {},
      activeTexture: (to) => void (unit = to),
      // As three does it, which goes to a unit only if something else is bound there.
      bindTexture(_, texture, to = unit) {
        if (units[to] === texture) return
        unit = to
        units[unit] = texture
      },
    },
    info: { render: { calls: 0, triangles: 0 } },
    properties: { get: () => ({ currentProgram: { program: gl } }) },
    bind: (buffer) => (elements = buffer),
  }
}
