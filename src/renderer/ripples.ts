import * as T from 'three'
import { froth } from './froth.ts'
import type { Loop } from './rippleLoop.ts'
import { pace, steepest, type Swell } from './swell.ts'

// The moving water of a basin under jets, as pictures of its slopes: a loop of the small rings
// of single drops (rippleLoop.ts), and the waves that cross the whole basin and come back from
// its walls (swell.ts), and the foam where they land (froth.ts). A worker works them out once. Until they are there the water is flat.
export type Ripples = { small: Loop; swell: Swell }

const none = (channels: number, format: T.PixelFormat) => {
  const t = new T.DataArrayTexture(new Uint8Array(channels).fill(128), 1, 1, 1)
  t.format = format
  t.needsUpdate = true
  return t
}
const bare = new T.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1)
bare.needsUpdate = true
export const rippleUniforms = {
  foam: { value: bare },
  ripples: { value: none(2, T.RGFormat) },
  swell: { value: none(4, T.RGBAFormat) },
}
// Slopes of the small rings run from -reach to reach in the picture.
export const reach = 0.8

export const packRipples = (slopes: Float32Array) =>
  Uint8Array.from(slopes, (v) => Math.min(1, Math.max(0, 0.5 + v / (2 * reach))) * 255 + 0.5)

export function keepRipples(
  { small, swell }: Ripples,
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
  ) => {
    const t = new T.DataArrayTexture(bytes, size, size, bytes.length / (size * size * channels))
    t.format = format
    t.wrapS = t.wrapT = wrap
    t.magFilter = T.LinearFilter
    t.minFilter = T.LinearMipmapLinearFilter
    t.anisotropy = 4
    t.generateMipmaps = true
    t.needsUpdate = true
    return t
  }
  rippleUniforms.ripples.value = picture(rings, small.size, T.RGFormat, 2, T.RepeatWrapping)
  rippleUniforms.swell.value = picture(waves, swell.size, T.RGBAFormat, 4, T.ClampToEdgeWrapping)
  const foam = new T.DataTexture(raft, froth.size, froth.size)
  foam.wrapS = foam.wrapT = T.RepeatWrapping
  foam.magFilter = T.LinearFilter
  foam.minFilter = T.LinearMipmapLinearFilter
  foam.anisotropy = 4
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
/** Slopes of the small rings at `p` metres, at `t` seconds. */
const ringsGLSL = ({ wide, seconds, frames }: Loop) => `
  vec2 ripple(vec2 p,float t,vec2 dx,vec2 dy){
    vec2 at=p*${f(1 / wide)};dx*=${f(0.6 / wide)};dy*=${f(0.6 / wide)};
    float now=fract(t*${f(1 / seconds)})*${f(frames)},first=floor(now);
    vec2 a=textureGrad(ripples,vec3(at,first),dx,dy).xy;
    vec2 b=textureGrad(ripples,vec3(at,mod(first+1.,${f(frames)})),dx,dy).xy;
    return (mix(a,b,now-first)-.50196)*${f(2 * reach)};
  }`
/**
 * `swellSlope` gives the slope of the waves of the whole basin, `p` metres from its middle, and
 * `swellBend` how much the water is domed there (below 0) or hollow, in 1/metres.
 */
const swellGLSL = ({ wide, waves }: Swell) => {
  // The jets never press quite evenly, so every wave swells and sinks in its own time.
  const clock = ({ long }: Swell['waves'][number], i: number) =>
    `(1.+.3*sin(t*${f(0.37 + 0.11 * ((i * 3) % 7))}+${f(i * 1.9)}))*vec2(cos(t*${f(pace(long))}),sin(t*${f(pace(long))}))`
  const layer = (i: number) =>
    `(textureGrad(swell,vec3(at,${f(i)}),dx,dy)-.50196)*${f((2 * steepest * 255) / 254)}`
  const start = `vec2 at=p*${f(1 / wide)}+.5,turn;dx*=${f(0.6 / wide)};dy*=${f(0.6 / wide)};vec4 a;`
  return `
  vec2 swellSlope(vec2 p,float t,vec2 dx,vec2 dy){
    ${start}vec2 slope=vec2(0.);
    ${waves
      .map(
        (wave, i) => `turn=${clock(wave, i)};a=${layer(i)};slope+=vec2(dot(a.xy,turn),dot(a.zw,turn));`,
      )
      .join('\n    ')}
    return slope;
  }
  float swellBend(vec2 p,float t,vec2 dx,vec2 dy){
    ${start}float bend=0.;
    ${waves
      .map((wave, i) => {
        const read = i % 2 ? '' : `a=${layer(waves.length + i / 2)};`
        return `${read}turn=${clock(wave, i)};bend-=${f((2 * Math.PI) / wave.long)}*dot(a.${i % 2 ? 'zw' : 'xy'},turn);`
      })
      .join('\n    ')}
    return bend;
  }`
}
export const rippleGLSL = ({ small, swell }: Ripples) =>
  `uniform mediump sampler2DArray ripples;uniform mediump sampler2DArray swell;uniform sampler2D foam;
  ${ringsGLSL(small)}${swellGLSL(swell)}`
