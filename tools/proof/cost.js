// Where a frame goes. Runs in the page before the scene does, and can take one kind
// of work away: `window.costs.without = 'pixels'`. The scene's own code runs as
// always, so whatever a frame gets faster by is what that work cost.
// This function is sent to the page as text. It cannot use imports.
export function installCosts() {
  const gl = WebGL2RenderingContext.prototype
  // Pictures an eighth as wide and high: next to no pixels, the same triangles.
  const small = 8
  const asked = { viewport: [0, 0, 1, 1], scissor: [0, 0, 1, 1] }
  let context,
    without = '',
    stage = '',
    sent = { times: 0, bytes: 0 },
    own = {},
    began = 0,
    draws = {}
  const less = (level) => ({ pixels: 1, triangles: 2, draws: 3 })[without] >= level
  const real = {}
  for (const name of ['viewport', 'scissor']) {
    real[name] = gl[name]
    gl[name] = function (...a) {
      context = this
      asked[name] = a
      const shrunk = [a[0] / small, a[1] / small, a[2] / small, a[3] / small].map(Math.floor)
      return real[name].apply(
        this,
        less(1) ? [...shrunk.slice(0, 2), ...shrunk.slice(2).map((v) => Math.max(1, v))] : a,
      )
    }
  }
  // Pictures drawn into inside the scene's own stage: the shadow map is square.
  const pass = () => {
    const [, , w, h] = asked.viewport
    return stage === 'scene' && w === h ? 'sun shadow' : stage || 'other'
  }
  const skips = () => {
    const name = pass()
    draws[name] = (draws[name] ?? 0) + 1
    return less(3) || without === 'pass ' + name
  }
  const plain = { drawElements: 1, drawArrays: 2, drawElementsInstanced: 1, drawArraysInstanced: 2 }
  for (const [name, at] of Object.entries(plain)) {
    const draw = gl[name]
    gl[name] = function (...a) {
      if (skips()) return
      if (less(2)) {
        a[at] = Math.min(3, a[at])
        if (name.endsWith('Instanced')) a[a.length - 1] = Math.min(1, a.at(-1))
      }
      return draw.apply(this, a)
    }
  }
  // Many draws in one call: where the lists of counts stand among the arguments.
  const many = {
    multiDrawElementsWEBGL: [1],
    multiDrawArraysWEBGL: [3],
    multiDrawElementsInstancedWEBGL: [1, 6],
    multiDrawArraysInstancedWEBGL: [3, 5],
  }
  const extension = gl.getExtension
  gl.getExtension = function (name) {
    const found = extension.call(this, name)
    if (name !== 'WEBGL_multi_draw' || !found || found.costs) return found
    found.costs = true
    for (const [call, places] of Object.entries(many)) {
      const draw = found[call]
      const lists = places.map(() => new Int32Array(0))
      found[call] = (...a) => {
        if (skips()) return
        if (less(2))
          places.forEach((at, i) => {
            if (lists[i].length < a[at].length) lists[i] = new Int32Array(a[at].length)
            const most = i ? 1 : 3
            for (let k = 0; k < a[at].length; k++) lists[i][k] = Math.min(most, a[at][k])
            a[at] = lists[i]
          })
        return draw.apply(found, a)
      }
    }
    return found
  }
  // Data on its way to the card. Leaving it out would spoil the scene for good, so
  // send it twice instead: the frame then takes longer by what sending costs.
  for (const name of ['bufferData', 'bufferSubData', 'texSubImage2D', 'texImage2D']) {
    const send = gl[name]
    gl[name] = function (...a) {
      const data = a.findLast((v) => ArrayBuffer.isView(v))
      if (data) {
        const rows = name === 'bufferSubData' && a[4] ? a[4] * data.BYTES_PER_ELEMENT : data.byteLength
        sent.times++
        sent.bytes += rows
        if (without === 'nothing, sent twice') send.apply(this, a)
      }
      return send.apply(this, a)
    }
  }
  // The scene asks the card whether water shows. Without draws the answer would be no,
  // and the next frame would hold less work. Repeat the last honest answer.
  const answer = gl.getQueryParameter
  const honest = new Map()
  gl.getQueryParameter = function (query, what) {
    const said = answer.call(this, query, what)
    if (what !== this.QUERY_RESULT) return said
    if (!without) honest.set('last', said)
    return without ? (honest.get('last') ?? true) : said
  }
  const { begin, end } = window.renderProbe
  const note = (now) => (own[stage || 'other'] = (own[stage || 'other'] ?? 0) + now - began)
  window.renderProbe.begin = (name, ...rest) => {
    const now = performance.now()
    note(now)
    stage = name
    began = now
    begin(name, ...rest)
  }
  window.renderProbe.end = () => {
    const now = performance.now()
    note(now)
    stage = ''
    began = now
    end()
  }
  window.costs = {
    set without(kind) {
      without = kind
      // The scene does not repeat what it thinks is set already.
      for (const name of ['viewport', 'scissor']) if (context) context[name](...asked[name])
    },
    start() {
      sent = { times: 0, bytes: 0 }
      own = {}
      draws = {}
      began = performance.now()
    },
    stop() {
      note(performance.now())
      return { sent, own, draws }
    },
  }
}
