import * as T from 'three'
import type { Answer, Ask } from './poolFiles.worker.ts'

// Pictures of what stands round a pool, taken when the site was built (tools/makePools.mjs), so
// that a walk past it draws nothing for its mirror. One holds the light, one the distances. Both
// come in strips, and each frame puts one of them on the card. src/pools.json names the files,
// which lie at the home of the shapes. A file is named by what is in it.

export type TakenPool = {
  /** The point just above the water from which they were taken. */
  seat: [x: number, y: number, z: number]
  /** The daylight they show. */
  light: string
  sight: string
  far: string
}
export type Strips = { sight: ImageBitmap; far: ImageBitmap }[]

/** What src/pools.json says, for a page of this address. */
export function poolsFrom({
  home,
  pools,
}: {
  home: string
  pools: { seat: number[]; light: string; sight: string; far: string }[]
}): TakenPool[] {
  // The home answers only to the site's own address. Elsewhere tools/lightHome.mjs hands them on.
  const away = /^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname)
  const from = (name: string) =>
    new URL(name + '.webp', new URL(away ? './pools/home/' : home, location.href)).href
  return pools.map(({ seat, light, sight, far }) => ({
    seat: seat as TakenPool['seat'],
    light,
    sight: from(sight),
    far: from(far),
  }))
}

/** Rows of a strip. */
export const strip = 128

const f = (x: number) => x.toFixed(5)
// Light from 0 to 400 in 256 steps, about 2 % apart where most of it lies.
const bright = 2,
  curve = 2.2
// Distances in 2047 steps of 0.6 %, and 0 for the sky. A ray takes what is within 1.2 % of it as met.
const least = 0.02,
  most = 4000,
  steps = 2046
const octaves = Math.log2(most / least)

/** Between the light and distance of a dot and the two dots of the files. */
export const poolCode = `
  vec4 poolSight(vec4 c){ vec3 l=max(c.rgb,vec3(0.)); return vec4(pow(l/(l+${f(bright)}),vec3(${f(1 / curve)})),1.); }
  vec4 poolFar(vec4 c){
    float n=c.a>${f(most)}?0.:1.+floor(clamp(log2(max(c.a,${f(least)})/${f(least)})/${f(octaves)},0.,1.)*${f(steps)}+.5);
    return vec4(floor(n/256.),mod(n,256.),0.,255.)/255.;
  }
  vec4 poolDot(vec4 sight,vec4 far){
    vec3 v=min(pow(sight.rgb,vec3(${f(curve)})),vec3(.995));
    vec2 k=floor(far.rg*255.+.5); float n=k.x*256.+k.y;
    return vec4(${f(bright)}*v/(1.-v),n<.5?60000.:${f(least)}*exp2((n-1.)*${f(octaves / steps)}));
  }`

/** Fetches and unpacks them beside the page. */
export function poolFiles() {
  let worker: Worker | undefined,
    asked = 0
  const waiting = new Map<number, (strips?: Strips) => void>()
  return ({ sight, far }: TakenPool) =>
    new Promise<Strips>((done, fail) => {
      if (!worker) {
        worker = new Worker(new URL('./poolFiles.worker.ts', import.meta.url), { type: 'module' })
        worker.onmessage = ({ data: { id, strips } }: MessageEvent<Answer>) => {
          waiting.get(id)?.(strips)
          waiting.delete(id)
        }
      }
      const id = asked++
      waiting.set(id, (strips) =>
        strips ? done(strips) : fail(Error('The pictures of a pool are missing')),
      )
      const from = (url: string) => new URL(url, location.href).href
      worker.postMessage({ id, sight: from(sight), far: from(far), strip } satisfies Ask)
    })
}

/** Puts strips on the card and copies them to where the water reads them. */
export function stripCopier(shape: T.BufferGeometry) {
  // Both keep their room on the card from one strip to the next.
  const picture = () => {
    const map = new T.Texture()
    map.colorSpace = T.NoColorSpace
    map.generateMipmaps = map.flipY = false
    map.minFilter = map.magFilter = T.NearestFilter
    return map
  }
  let maps: { sight: T.Texture; far: T.Texture } | undefined
  const quad = new T.Mesh(
    shape,
    new T.ShaderMaterial({
      name: 'strip of a round picture',
      depthTest: false,
      depthWrite: false,
      uniforms: { sight: { value: null }, far: { value: null }, first: { value: new T.Vector2() } },
      vertexShader: 'void main(){gl_Position=vec4(position.xy,0.,1.);}',
      fragmentShader: `uniform sampler2D sight,far;uniform vec2 first;${poolCode}
        void main(){ ivec2 k=ivec2(gl_FragCoord.xy-first); gl_FragColor=poolDot(texelFetch(sight,k,0),texelFetch(far,k,0)); }`,
    }),
  )
  quad.frustumCulled = false
  return {
    /** Has the card make what it needs, on a dot that nobody sees. */
    ready(renderer: T.WebGLRenderer, target: T.WebGLRenderTarget, eye: T.Camera) {
      const { uniforms } = quad.material
      const dot = new T.DataTexture(new Uint8Array(4), 1, 1)
      dot.needsUpdate = true
      uniforms.sight.value = uniforms.far.value = dot
      target.viewport.set(0, 0, 1, 1)
      target.scissor.copy(target.viewport)
      renderer.setRenderTarget(target)
      renderer.render(quad, eye)
      renderer.setRenderTarget(null)
      dot.dispose()
    },
    /** The first row of the target that this strip fills is `y`. */
    copy(
      renderer: T.WebGLRenderer,
      target: T.WebGLRenderTarget,
      y: number,
      from: Strips[0],
      eye: T.Camera,
    ) {
      const { uniforms } = quad.material
      maps ??= { sight: picture(), far: picture() }
      for (const name of ['sight', 'far'] as const) {
        maps[name].image = from[name]
        maps[name].needsUpdate = true
        uniforms[name].value = maps[name]
      }
      uniforms.first.value.set(0, y)
      target.viewport.set(0, y, from.sight.width, from.sight.height)
      target.scissor.copy(target.viewport)
      const clears = renderer.autoClear
      renderer.autoClear = false
      renderer.setRenderTarget(target)
      renderer.render(quad, eye)
      renderer.setRenderTarget(null)
      renderer.autoClear = clears
      from.sight.close()
      from.far.close()
    },
    /** Lets go of them until the next pool. */
    rest() {
      maps?.sight.dispose()
      maps?.far.dispose()
      maps = undefined
    },
  }
}
