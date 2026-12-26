// What the garden plants cost where it is found out which triangle each dot shows (`shows: bare`).
// Beds, hedges and lawns are one draw there, with one program. Its text is changed on the way to
// the card, only for that step. What is left out there isn't finished either, so go by the bare
// step alone. The pictures of these trials are wrong.
export const plantTrials = [
  // Every corner is given up before anything is looked up: what it costs to begin so many.
  'given up at once',
  // Blades of grass are given up as soon as it is known that they are some.
  'no grass',
  'only grass',
  // A blade asks no picture how high the tufts are and where grass grows.
  'grass without pictures',
  'no wind',
]

// Runs in the page before its own scripts.
export function installPlantTrial(trial) {
  window.partsCut = 0
  if (!trial || !window.GPUDevice) return
  const none = 'vec4<f32>(0f, 0f, 0f, 0f)'
  const swap = (text, from, to) =>
    text.replace(from, (...found) => {
      window.partsCut++
      return to(...found)
    })
  /** Gives up each corner of one sort, right where it is told whether it is grass. */
  const without = (code, is) => {
    const place = code.match(/(\w+\.gl_Position) = /)[1]
    return swap(
      code,
      /(low\w* = [^;]*;\s*let (\w+) = low\w*;\s*)(if \(\2 > 0\.5f\) \{)/,
      (_, before, low, then) =>
        `${before}if (${low} ${is} 0.5f) { ${place} = ${none}; return; }\n${then}`,
    )
  }
  const changes = {
    'given up at once': (code) => {
      const place = code.match(/(\w+\.gl_Position) = /)[1]
      return swap(
        code,
        /fn main_1\(\) \{/,
        (head) => `${head}\n if (true) { ${place} = ${none}; return; }`,
      )
    },
    'no grass': (code) => without(code, '>'),
    'only grass': (code) => without(code, '<='),
    'grass without pictures': (code) =>
      swap(code, /textureSampleLevel\((\w+),[^;]*;/g, (all, picture) => {
        // Level tufts, and a lawn everywhere.
        const told = picture.startsWith('cityPlan') ? '0.8f, 1f, 0f, 1f' : '0.5f, 0.5f, 0.5f, 0.5f'
        const rest = all.match(/0f\)(\.\w+)?;$/)?.[1] ?? ''
        return `vec4<f32>(${told})${rest};`
      }),
    'no wind': (code) => swap(code, /if \(\((\w+) > 0f\) && \((\w+) < 1f\)\) \{/, () => 'if (false) {'),
  }
  // The bare step hands on nothing but the place and the number of the triangle.
  const plants = (code) =>
    /\bfn tussock/.test(code) && /\bfn joinedLoad/.test(code) && /\btriangle = /.test(code)
  const make = GPUDevice.prototype.createShaderModule
  GPUDevice.prototype.createShaderModule = function (how) {
    const code = plants(how.code) ? changes[trial](how.code) : how.code
    return make.call(this, { ...how, code })
  }
}
