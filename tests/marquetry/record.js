/**
 * Writes down what a page asks of a WebGL context: every program with its text and the numbers
 * it was last given. Call it before three.js gets the context.
 */
export function writeDown(gl) {
  const programs = new Map(),
    texts = new WeakMap(),
    names = new WeakMap()
  let now
  const beside = (name, look) => {
    const was = gl[name].bind(gl)
    gl[name] = (...a) => {
      const out = was(...a)
      look(a, out)
      return out
    }
  }
  beside('shaderSource', ([shader, text]) => texts.set(shader, text))
  beside('attachShader', ([program, shader]) => {
    if (!programs.has(program)) programs.set(program, { texts: [], values: {} })
    programs.get(program).texts.push(texts.get(shader))
  })
  beside('useProgram', ([program]) => (now = programs.get(program)))
  beside('getUniformLocation', ([, name], place) => place && names.set(place, name))
  for (const name of [1, 2, 3, 4].flatMap((n) =>
    ['f', 'i', 'ui']
      .flatMap((t) => [`uniform${n}${t}`, `uniform${n}${t}v`])
      .concat(n > 1 ? `uniformMatrix${n}fv` : []),
  ))
    beside(name, ([place, ...a]) => {
      if (!place || !now) return
      const v = name.includes('Matrix') ? a[1] : name.endsWith('v') ? a[0] : a
      now.values[names.get(place)] = Array.from(v)
    })
  return programs
}

// Whether a text says a colour, not how far away something is or a number in two halves.
const colours = (text) =>
  !/SHADER_TYPE RawShaderMaterial/.test(text) &&
  (/gl_FragColor/.test(text.replace(/#define gl_FragColor.*/, '')) ||
    /\bout\s+(?:(?:high|medium|low)p\s+)?\w+\s+(?!pc_fragColor)\w+\s*;/.test(text))

/** The finishes of these programs, each line of their text only once. */
export function finishesOf(programs) {
  const known = new Map(),
    met = new Set(),
    finishes = []
  const numberOf = (line) => {
    if (!known.has(line)) known.set(line, known.size)
    return known.get(line)
  }
  const short = (v) => (Number.isFinite(v) ? +v.toPrecision(7) : 0)
  for (const { texts, values } of programs.values()) {
    const fragment = texts.find((text) => !/gl_Position/.test(text) && colours(text))
    if (!fragment || met.has(fragment)) continue
    met.add(fragment)
    const said = (what) => fragment.match(new RegExp(`#define SHADER_${what} (.*)`))?.[1].trim()
    const name = said('NAME') || said('TYPE') || 'unnamed'
    finishes.push({
      name: `${finishes.length} ${name}`,
      text: fragment.split('\n').map(numberOf),
      values: Object.fromEntries(
        Object.entries(values)
          .filter(([key]) => fragment.includes(key.match(/^\w+/)[0]))
          .map(([key, v]) => [key, v.map(short)]),
      ),
    })
  }
  return { lines: [...known.keys()], finishes }
}
