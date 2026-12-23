// Runs in the page for draw.mjs. Draws a photograph's view and says of every
// pixel how far away it is and which kind of thing it shows.
import * as T from 'three'
import { kindOf, kinds } from './kinds.js'

// Finishes have no names, so remember which line of the source made each one.
// The constructor of three.js sets this mark on every material it makes.
const origins = new WeakMap()
const roots = new WeakMap()
Object.defineProperty(T.Material.prototype, 'isMaterial', {
  get: () => true,
  set() {
    const lines = new Error().stack.split('\n').filter((l) => l.includes('/src/'))
    origins.set(
      this,
      lines.map((l) => /\/src\/([\w./-]+)[^:]*:(\d+)/.exec(l)?.slice(1).join(':')),
    )
  },
})
const copy = T.Material.prototype.copy
T.Material.prototype.copy = function (source) {
  const from = origins.get(source)
  if (from) origins.set(this, from)
  roots.set(this, roots.get(source) ?? source)
  return copy.call(this, source)
}

export const table = []
/** draw.mjs has world.ts call this once every finish has its shader. */
window.toneKinds = (scene, finishes) => {
  const keys = new Map()
  const collect = (value, key, deep) => {
    if (value?.isMaterial && value.uuid) keys.set(value, key)
    else if (deep < 3 && value && Object.getPrototypeOf(value) === Object.prototype)
      for (const [name, inner] of Object.entries(value))
        collect(inner, key ? key + '.' + name : name, deep + 1)
  }
  collect(finishes, '', 0)
  const seen = new Map()
  scene.traverse((mesh) => {
    if (!mesh.isMesh) return
    for (const m of [mesh.material].flat()) {
      const known = seen.get(m)
      if (known) known.names.add(mesh.name)
      else seen.set(m, { names: new Set([mesh.name]) })
    }
  })
  for (const [m, { names }] of seen) {
    const from = origins.get(m) ?? []
    const facts = {
      name: m.name,
      finish: keys.get(m) ?? keys.get(roots.get(m)) ?? '',
      names: [...names].filter(Boolean),
      from,
      colour: m.color?.getHexString(),
      metal: m.metalness ?? 0,
      rough: m.roughness,
      cut: m.alphaTest,
      clear: m.transparent,
      type: m.type,
      key: m.customProgramCacheKey().slice(0, 40).replace(/\s+/g, ' '),
    }
    const kind = kindOf(facts)
    table.push({ kind: kinds[kind], ...facts })
    const before = m.onBeforeCompile
    const key = m.customProgramCacheKey()
    m.customProgramCacheKey = () => key + '-tone' + kind
    m.onBeforeCompile = function (shader, renderer) {
      before.call(m, shader, renderer)
      // A flag of the camera that nothing else here uses says which sheet is drawn.
      // The target has no room for the kind beside the paint, so they take turns from
      // pixel to pixel. What is blended cannot carry a kind: panes and water write pure
      // black, and anything else that is see-through leaves out.
      const opaque = !m.transparent || m.blending === T.NoBlending
      const pane = kinds[kind] === 'glass' || kinds[kind] === 'water'
      const paint = /\bdiffuseColor\b|<color_fragment>/.test(shader.fragmentShader)
        ? 'diffuseColor.rgb'
        : 'vec3( 0.0 )'
      const sheet = opaque
        ? `gl_FragColor = vec4( mod( floor( gl_FragCoord.x ) + floor( gl_FragCoord.y ), 2.0 ) < 0.5
            ? ${paint} : vec3( ${kind}.0, ${check(kind)}.0, 0.0 ), 1.0 );`
        : pane
          ? `gl_FragColor = vec4( 0.0, 0.0, 0.0, 1.0 );`
          : 'discard;'
      const text = shader.fragmentShader
      const last = text.includes('#include <dithering_fragment>')
        ? text.lastIndexOf('#include <dithering_fragment>') + '#include <dithering_fragment>'.length
        : text.lastIndexOf('}')
      shader.fragmentShader =
        text.slice(0, last) + `\nif ( isOrthographic ) { ${sheet} }\n` + text.slice(last)
    }
  }
}

// A second number for each kind. Where an edge mixes two kinds, the two no longer agree.
const check = (kind) => ((kind * 7) % 23) + 1

const bytes = (list) => {
  let s = ''
  for (let i = 0; i < list.length; i += 32768) s += String.fromCharCode(...list.subarray(i, i + 32768))
  return btoa(s)
}
export async function open(canvas) {
  const { start } = await import('../locatePage.js')
  const locate = await start(canvas)
  // The canvas keeps its picture only until the browser's next frame.
  let picture
  const look = (view, long) => {
    locate({ ...view, flat: true }, long)
    picture = canvas.toDataURL('image/png')
  }
  const sheet = () => {
    const eye = locate.eye()
    const at = new T.Vector3().setFromMatrixPosition(eye.matrixWorld)
    const [w, h] = [canvas.width, canvas.height]
    const sheets = [new Float32Array(w * h * 4), new Float32Array(w * h * 4)]
    const points = locate.points(...sheets)
    const kind = new Uint8Array(w * h),
      up = new Uint8Array(w * h),
      paint = new Uint8Array(w * h * 3),
      far = new Float32Array(w * h)
    // The card's rows run from the bottom up.
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        const from = 4 * ((h - 1 - y) * w + x),
          to = y * w + x
        const there = points[from + 3] > 0
        far[to] = there
          ? Math.hypot(points[from] - at.x, points[from + 1] - at.y, points[from + 2] - at.z)
          : 0
        // Which of the two drawings has the paint of this pixel, and which the kind.
        const turn = (x + h - 1 - y) % 2
        const [hue, mark] = [sheets[turn], sheets[1 - turn]]
        const [value, second] = [mark[from], mark[from + 1]]
        const pane = !value && !second && !mark[from + 2]
        kind[to] = !there ? 0 : pane ? kinds.indexOf('glass') : second === check(value) ? value : 0
        // How far the surface looks up: 200 for a floor, 100 for a wall, 0 for a ceiling.
        const right = from + 4 * (x < w - 1 ? 1 : -1),
          below = from + 4 * w * (y < h - 1 ? -1 : 1)
        const [a, b, c] = [0, 1, 2].map(
          (k) => (points[right + k] - points[from + k]) * (x < w - 1 ? 1 : -1),
        )
        const [d, e, f] = [0, 1, 2].map(
          (k) => (points[below + k] - points[from + k]) * (y < h - 1 ? 1 : -1),
        )
        const n = [b * f - c * e, c * d - a * f, a * e - b * d]
        up[to] = there ? 100 - 100 * (n[1] / (Math.hypot(...n) || 1)) : 100
        // The square root keeps the steps between dark paints.
        for (let k = 0; k < 3; k++)
          paint[3 * to + k] = 255 * Math.sqrt(Math.min(1, Math.max(0, hue[from + k])))
      }
    return {
      picture,
      kind: bytes(kind),
      paint: bytes(paint),
      up: bytes(up),
      far: bytes(new Uint8Array(far.buffer)),
      w,
      h,
    }
  }
  return { look, sheet }
}
