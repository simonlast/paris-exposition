import * as T from 'three'
import { froth } from './froth.ts'
import type { Loop } from './rippleLoop.ts'
import { pace, steepest, type Swell } from './swell.ts'

// The moving water of a basin under jets: a loop of the small rings of single drops
// (rippleLoop.ts), the waves that cross the whole basin and come back from its walls (swell.ts),
// and the foam where jets land (froth.ts). A worker works their pictures out once. Until they are
// there the water is flat.
//
// The waves are a sum of many pictures. They are added up once a frame, into one small picture of
// the basin as it is at that moment (`stirWaves`), so a dot of water reads only that.
export type Ripples = {
  small: Loop
  swell: Swell
  // The middle of the basin in the scene, at the height of its water.
  at: [number, number, number]
}

const none = (channels: number, format: T.PixelFormat) => {
  const t = new T.DataArrayTexture(new Uint8Array(channels).fill(128), 1, 1, 1)
  t.format = format
  t.needsUpdate = true
  return t
}
// Water without waves.
const flat = new T.DataTexture(new Uint16Array(4), 1, 1, T.RGBAFormat, T.HalfFloatType)
flat.needsUpdate = true
const bare = new T.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1)
bare.needsUpdate = true
export const rippleUniforms = {
  foam: { value: bare },
  ripples: { value: none(2, T.RGFormat) },
  waves: { value: flat as T.Texture },
  // How far the water has come into motion: from 0 to 1 once its pictures are there.
  stirred: { value: 0 },
}
// Slopes of the small rings run from -reach to reach in the picture.
export const reach = 0.8

export const packRipples = (slopes: Float32Array) =>
  Uint8Array.from(slopes, (v) => Math.min(1, Math.max(0, 0.5 + v / (2 * reach))) * 255 + 0.5)

export function keepRipples(
  { small, swell, at }: Ripples,
  rings: Uint8Array,
  waves: Uint8Array,
  raft: Uint8Array,
) {
  const picture = (
    bytes: Uint8Array,
    size: number,
    format: T.PixelFormat,
    channels: number,
    wrap: T.Wrapping,
    mips: boolean,
  ) => {
    const t = new T.DataArrayTexture(bytes, size, size, bytes.length / (size * size * channels))
    t.format = format
    t.wrapS = t.wrapT = wrap
    t.magFilter = T.LinearFilter
    t.minFilter = mips ? T.LinearMipmapLinearFilter : T.LinearFilter
    t.anisotropy = mips ? 2 : 1
    t.generateMipmaps = mips
    t.needsUpdate = true
    return t
  }
  rippleUniforms.ripples.value = picture(rings, small.size, T.RGFormat, 2, T.RepeatWrapping, true)
  basin = basinOf(swell, at, picture(waves, swell.size, T.RGBAFormat, 4, T.ClampToEdgeWrapping, false))
  const foam = new T.DataTexture(raft, froth.size, froth.size)
  foam.wrapS = foam.wrapT = T.RepeatWrapping
  foam.magFilter = T.LinearFilter
  foam.minFilter = T.LinearMipmapLinearFilter
  foam.anisotropy = 2
  foam.generateMipmaps = true
  foam.needsUpdate = true
  rippleUniforms.foam.value = foam
}
export function prepareRipples(of: Ripples) {
  const worker = new Worker(new URL('./ripples.worker.ts', import.meta.url), { type: 'module' })
  worker.onmessage = ({ data }: MessageEvent<[Uint8Array, Uint8Array, Uint8Array]>) => {
    keepRipples(of, ...data)
    worker.terminate()
  }
  // Without them the water lies flat.
  worker.onerror = () => worker.terminate()
  worker.postMessage(of)
}

const f = (x: number) => x.toFixed(4)

// The one basin whose waves are worked out, and the sheet that adds them up.
type Basin = {
  box: T.Box3
  target: T.WebGLRenderTarget
  sheet: T.Mesh
  turn: (seconds: number, stirred: number) => void
}
let basin: Basin | undefined
let drawn: number | undefined
let since: number | undefined
const lens = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1)

function basinOf({ size, wide, waves }: Swell, at: Ripples['at'], swell: T.Texture): Basin {
  const target = new T.WebGLRenderTarget(size, size, {
    type: T.HalfFloatType,
    depthBuffer: false,
    generateMipmaps: true,
    magFilter: T.LinearFilter,
    minFilter: T.LinearMipmapLinearFilter,
    anisotropy: 2,
  })
  const turns = waves.map(() => new T.Vector2())
  const look = (i: number) => `texelFetch(swell,ivec3(at,${i}),0)-${(128 / 255).toFixed(7)}`
  const most = f((steepest * 255) / 127)
  const sheet = new T.Mesh(
    new T.PlaneGeometry(2, 2),
    new T.ShaderMaterial({
      name: 'waves of a basin',
      depthTest: false,
      depthWrite: false,
      uniforms: { swell: { value: swell }, turns: { value: turns } },
      vertexShader: 'void main(){gl_Position=vec4(position.xy,0.,1.);}',
      // The slope, how much the water is domed (below 0) or hollow in 1/metres, and the square of
      // the slope: smaller copies then still know how rough the water is that they made smooth.
      fragmentShader: `uniform mediump sampler2DArray swell;uniform vec2 turns[${waves.length}];
      void main(){
        ivec2 at=ivec2(gl_FragCoord.xy);
        vec2 slope=vec2(0.);float bend=0.;vec4 a;
        ${waves.map((_, i) => `a=${look(i)};slope+=vec2(dot(a.xy,turns[${i}]),dot(a.zw,turns[${i}]));`).join('\n        ')}
        ${waves
          .map(({ long }, i) => {
            const read = i % 2 ? '' : `a=${look(waves.length + i / 2)};`
            return `${read}bend-=${f((2 * Math.PI) / long)}*dot(a.${i % 2 ? 'zw' : 'xy'},turns[${i}]);`
          })
          .join('\n        ')}
        slope*=${most};
        gl_FragColor=vec4(slope,bend*${most},dot(slope,slope));
      }`,
    }),
  )
  sheet.frustumCulled = false
  const [x, y, z] = at
  return {
    box: new T.Box3(
      new T.Vector3(x - wide / 2, y - 0.1, z - wide / 2),
      new T.Vector3(x + wide / 2, y + 0.1, z + wide / 2),
    ),
    target,
    sheet,
    // The jets never press quite evenly, so every wave swells and sinks in its own time.
    turn: (t, stirred) =>
      waves.forEach(({ long }, i) => {
        const much = stirred * (1 + 0.3 * Math.sin(t * (0.37 + 0.11 * ((i * 3) % 7)) + i * 1.9)),
          a = t * pace(long)
        turns[i].set(much * Math.cos(a), much * Math.sin(a))
      }),
  }
}

/** How many dots high something flat and `wide` metres across lies on a screen `high` dots high. */
export function dotsHigh(wide: number, middle: T.Vector3, camera: T.PerspectiveCamera, high: number) {
  const { x, y, z } = camera.position,
    away = Math.max(0.01, Math.hypot(middle.x - x, middle.y - y, middle.z - z))
  return (wide * Math.abs(middle.y - y) * camera.projectionMatrix.elements[5] * high) / 2 / away ** 2
}
// Below `rests` dots nobody sees the water of a whole basin move, so its waves stay as they are.
// Below `slows` thirty pictures of them a second are enough.
const rests = 6,
  slows = 60
const middle = new T.Vector3()

let asked = false
/** Adds the waves up for this moment, if their basin is in sight. Call it before the frame is drawn. */
export function stirWaves(
  renderer: T.WebGLRenderer,
  seconds: number,
  camera: T.PerspectiveCamera,
  frustum: T.Frustum,
  still = false,
  hidden?: (box: T.Box3) => boolean,
) {
  const whole = rippleUniforms.stirred.value === 1
  if (!basin || (whole && drawn === seconds) || !frustum.intersectsBox(basin.box) || hidden?.(basin.box))
    return
  const { box, target, sheet, turn } = basin
  if (whole && !still) {
    const dots = dotsHigh(
      box.max.x - box.min.x,
      box.getCenter(middle),
      camera,
      renderer.domElement.height,
    )
    if (dots < rests || (dots < slows && Math.abs(seconds - drawn!) < 0.025)) return
  }
  const bound = renderer.getRenderTarget()
  if (drawn === undefined) {
    // Its program is made beside the walk, and the water lies flat until then.
    if (!asked) {
      asked = true
      renderer.setRenderTarget(target)
      const ready = renderer.compileAsync(sheet, lens)
      renderer.setRenderTarget(bound)
      void ready.then(() => (drawn = NaN))
    }
    return
  }
  // It begins to move within a second and doesn't jump.
  // In a photograph time stands still, so there it moves at once.
  const now = performance.now()
  since ??= now
  rippleUniforms.stirred.value = still ? 1 : Math.min(1, 0.05 + (now - since) / 1000)
  turn(seconds, rippleUniforms.stirred.value)
  renderer.setRenderTarget(target)
  renderer.render(sheet, lens)
  renderer.setRenderTarget(bound)
  rippleUniforms.waves.value = target.texture
  drawn = seconds
}

/** The waves `p` metres from the middle of the basin: slope, bend, and the square of the slope. */
const wavesGLSL = ({ wide }: Swell) => `
  vec4 wavesAt(vec2 p,vec2 dx,vec2 dy){
    return textureGrad(waves,p*${f(1 / wide)}+.5,dx*${f(0.6 / wide)},dy*${f(0.6 / wide)});
  }`
/** Slopes of the small rings at `p` metres, at `t` seconds. */
const ringsGLSL = ({ wide, seconds, frames }: Loop) => `
  vec2 ripple(vec2 p,float t,vec2 dx,vec2 dy){
    vec2 at=p*${f(1 / wide)};dx*=${f(0.6 / wide)};dy*=${f(0.6 / wide)};
    float now=fract(t*${f(1 / seconds)})*${f(frames)},first=floor(now);
    vec2 a=textureGrad(ripples,vec3(at,first),dx,dy).xy;
    vec2 b=textureGrad(ripples,vec3(at,mod(first+1.,${f(frames)})),dx,dy).xy;
    return (mix(a,b,now-first)-.50196)*${f(2 * reach)};
  }`
export const rippleGLSL = ({ small, swell }: Ripples) =>
  `uniform mediump sampler2DArray ripples;uniform sampler2D waves;uniform sampler2D foam;uniform float stirred;
  ${ringsGLSL(small)}${wavesGLSL(swell)}`
