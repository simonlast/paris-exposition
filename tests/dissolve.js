// The page's side of tests/dissolve.mjs.
import * as T from 'three'
import { arrivalsOf } from '/src/marquetry/arrivals.ts'
import { comers, steadyPass } from '/src/renderer/steady.ts'

const wide = 640,
  high = 400
const wall = 12,
  post = 4
const stems = [0.9, 1.3, 1.7]

/** What an eye at x sees: a post before a wall, both in stripes that stand still. */
function sight(eye, bright) {
  const [sx, sy] = [eye.projectionMatrix.elements[0], eye.projectionMatrix.elements[5]]
  const away = (i, w) => {
    const x = eye.position.x + ((((i + 0.5) / w) * 2 - 1) / sx) * post
    // A post, and beside it stems no wider than a dot or two.
    return Math.abs(x) < 0.4 || stems.some((at) => Math.abs(x - at) < 0.007) ? post : wall
  }
  const picture = (w, h, dot, filter = T.NearestFilter) => {
    const dots = new Float32Array(4 * w * h)
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) dots.set(dot(i, j), 4 * (j * w + i))
    const t = new T.DataTexture(dots, w, h, T.RGBAFormat, T.FloatType)
    t.minFilter = t.magFilter = filter
    t.needsUpdate = true
    return t
  }
  return {
    drawn: picture(
      wide,
      high,
      (i, j) => {
        const z = away(i, wide)
        const x = eye.position.x + ((((i + 0.5) / wide) * 2 - 1) / sx) * z,
          y = ((((j + 0.5) / high) * 2 - 1) / sy) * z
        const v = (z === wall ? bright : 0.9) * (1 + 0.08 * Math.sin(3 * x) * Math.cos(3 * y))
        return [v, v, v, 1]
      },
      T.LinearFilter,
    ),
    calm: picture(
      wide,
      high,
      (i) => [1, 1, 1 / Math.min(...[-1, 0, 1].map((k) => away(i + k, wide))), 1],
      T.LinearFilter,
    ),
  }
}

/**
 * Somebody stands or walks sideways past a post, and the wall behind it turns brighter in one picture, as
 * finer shapes do. Tells how bright its open part is in each picture after that, and what the post uncovers.
 */
export async function come(gpu, { step, reach, told = true, turns = true }) {
  const canvas = Object.assign(document.createElement('canvas'), { width: wide, height: high })
  const over =
    gpu && (await (await import('/src/marquetry/webgpu.ts')).openWebGPU(canvas, { show: false }))
  const renderer = new T.WebGLRenderer({ canvas, context: over ? over.gl : canvas.getContext('webgl2') })
  renderer.setSize(wide, high, false)
  const eye = new T.PerspectiveCamera(50, wide / high, 0.1, 1000)
  const uniforms = {
    drawn: { value: null },
    calm: { value: null },
    stood: { value: null },
    depth: { value: new T.Vector2() },
    pixels: { value: new T.Vector2(1 / wide, 1 / high) },
    gain: { value: 1 },
  }
  const pass = steadyPass(uniforms)
  const screen = new T.OrthographicCamera()
  const copy = new T.Mesh(
    new T.PlaneGeometry(2, 2),
    new T.ShaderMaterial({
      uniforms: { t: { value: null } },
      depthTest: false,
      vertexShader: 'void main(){gl_Position=vec4(position.xy,0.,1.);}',
      fragmentShader:
        'uniform sampler2D t;void main(){gl_FragColor=vec4(texelFetch(t,ivec2(gl_FragCoord.xy),0).rgb,1.);}',
    }),
  )
  copy.frustumCulled = false
  const read = async () => {
    if (over) return (await over.read()).rows
    const rows = new Uint8Array(4 * wide * high),
      gl = renderer.getContext()
    gl.readPixels(0, 0, wide, high, gl.RGBA, gl.UNSIGNED_BYTE, rows)
    // From the top, as the other.
    const out = new Uint8Array(rows.length)
    for (let j = 0; j < high; j++)
      out.set(rows.subarray(4 * wide * j, 4 * wide * (j + 1)), 4 * wide * (high - 1 - j))
    return out
  }
  const arrivals = arrivalsOf(),
    clip = new T.Matrix4()
  comers.ask = (_, now) => {
    const { elements: lens } = eye.projectionMatrix
    clip.multiplyMatrices(eye.projectionMatrix, eye.matrixWorldInverse)
    return told ? arrivals.show(clip.elements, [lens[0], lens[5]], now) : undefined
  }
  const [open, bare, beside] = [[], [], []]
  let time = 1e6,
    stood
  for (let n = 0; n < 12; n++) {
    time += 16
    const late = n >= 4
    if (n === 4) arrivals.mark(0, 0, reach.z, reach.wide, time)
    eye.position.x = -0.3 + step * n
    eye.updateMatrixWorld()
    const seen = sight(eye, late && turns ? 0.6 : 0.2)
    const m = eye.projectionMatrixInverse.elements
    uniforms.depth.value.set(2 * m[11], m[15] - m[11])
    uniforms.drawn.value = seen.drawn
    uniforms.calm.value = seen.calm
    uniforms.stood.value = stood ?? seen.calm
    stood = seen.calm
    copy.material.uniforms.t.value = pass.render(renderer, eye, wide, high, time)
    renderer.setRenderTarget(null)
    renderer.render(copy, screen)
    const dots = await read()
    // A strip well beside the post, and the one that it has just left.
    const edge = Math.floor(
      ((((0.4 - eye.position.x) / post) * eye.projectionMatrix.elements[0]) / 2 + 0.5) * wide,
    )
    const mean = (from, to) => {
      let sum = 0
      for (let j = 100; j < 300; j++) for (let i = from; i < to; i++) sum += dots[4 * (j * wide + i)]
      return sum / 255 / 200 / (to - from)
    }
    open.push(mean(20, 80))
    bare.push(mean(edge + 2, edge + 4))
    const from = edge + 8
    beside.push(Array.from({ length: 220 }, (_, i) => mean(from + i, from + i + 1)))
  }
  comers.ask = undefined
  return { open, bare, beside }
}
