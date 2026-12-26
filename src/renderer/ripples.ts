import * as T from 'three'
import type { Loop } from './rippleLoop.ts'

// The moving water of a basin under jets, as pictures of its slopes: a loop of small rings that
// repeats every few steps, and one of the waves of the whole basin. A worker works both out
// once (rippleLoop.ts). Until they are there the water is flat.
export type Ripples = { small: Loop; whole: Loop }

const flat = new T.DataArrayTexture(new Uint8Array([128, 128, 128, 128]), 1, 1, 1)
flat.needsUpdate = true
export const rippleUniforms = { ripples: { value: flat } }
// Slopes run from -reach to reach in the picture.
export const reach = 0.8

export function packRipples({ small, whole }: Ripples, slopes: Float32Array[]) {
  const bytes = new Uint8Array(small.size ** 2 * small.frames * 4)
  if (whole.size !== small.size || whole.frames !== small.frames) throw Error('Ripples differ in size')
  slopes.forEach((from, k) => {
    for (let q = 0; q < from.length / 2; q++)
      for (const e of [0, 1])
        bytes[4 * q + 2 * k + e] =
          Math.min(1, Math.max(0, 0.5 + from[2 * q + e] / (2 * reach))) * 255 + 0.5
  })
  return bytes
}
export function keepRipples({ small }: Ripples, bytes: Uint8Array) {
  const picture = new T.DataArrayTexture(bytes, small.size, small.size, small.frames)
  picture.name = 'ripples'
  picture.wrapS = picture.wrapT = T.RepeatWrapping
  picture.magFilter = T.LinearFilter
  picture.minFilter = T.LinearMipmapLinearFilter
  picture.anisotropy = 4
  picture.generateMipmaps = true
  picture.needsUpdate = true
  rippleUniforms.ripples.value = picture
}
export function prepareRipples(of: Ripples) {
  const worker = new Worker(new URL('./ripples.worker.ts', import.meta.url), { type: 'module' })
  worker.onmessage = ({ data }: MessageEvent<Uint8Array>) => {
    keepRipples(of, data)
    worker.terminate()
  }
  // Without them the water lies flat.
  worker.onerror = () => worker.terminate()
  worker.postMessage(of)
}

const f = (x: number) => x.toFixed(4)
/** `ripple(p,seconds,dx,dz)` gives the slope of the small rings, `rippleWhole` that of the basin. */
export const rippleGLSL = ({ small, whole }: Ripples) => {
  const one = (name: string, { wide, seconds, frames }: Loop, part: string, middle: number) => `
  vec2 ${name}(vec2 p,float t,vec2 dx,vec2 dy){
    vec2 at=p*${f(1 / wide)}+${f(middle)};dx*=${f(0.6 / wide)};dy*=${f(0.6 / wide)};
    float now=fract(t*${f(1 / seconds)})*${f(frames)},first=floor(now);
    vec2 a=textureGrad(ripples,vec3(at,first),dx,dy).${part};
    vec2 b=textureGrad(ripples,vec3(at,mod(first+1.,${f(frames)})),dx,dy).${part};
    return (mix(a,b,now-first)-.50196)*${f(2 * reach)};
  }`
  return `uniform mediump sampler2DArray ripples;${one('ripple', small, 'xy', 0)}${one('rippleWhole', whole, 'zw', 0.5)}`
}
