import * as T from 'three'
import { packDepth } from '../marquetry/depth.ts'
import { depthFiles } from '../marquetry/depthPictures.ts'

// The walk's sun stands still, and so does all that it shines on. So the crisp shadows around a visitor
// are the same for everybody who comes there. This keeps each tile of that map (streetShadows in
// shadow.ts) as a picture of its depths: some twenty kilobytes, where the shapes that throw the shadow
// are many megabytes, come late and have to be drawn at every step.

/** So many tiles side by side lie in one file. */
export const block = 4
/** Of a tile: its nearest depth, and how much one step of its numbers is, both in metres along the light. */
type Range = [low: number, step: number]
/** For each file, by the first of its tiles, its address and the ranges of its tiles, row by row. */
export type NearFiles = Record<string, { url: string; tiles: (Range | null)[] }>

const nothing = 65535
const painting = `precision highp float;precision highp int;precision highp usampler2D;
  uniform usampler2D depths;uniform vec4 from;uniform vec2 range;out vec4 colour;
  void main(){
    uint v=texelFetch(depths,ivec2(gl_FragCoord.xy-from.xy+from.zw),0).r;
    gl_FragDepth=v==${nothing}u ? 1. : range.x+range.y*float(v);colour=vec4(1.);
  }`
const reading = `precision highp float;uniform highp sampler2D depths;out vec4 colour;
  void main(){
    float v=texelFetch(depths,ivec2(gl_FragCoord.xy),0).r;
    if(v>=1.){colour=vec4(1.);return;}
    v=min(floor(v*16777216.),16777214.);
    colour=vec4(mod(v,256.),mod(floor(v/256.),256.),floor(v/65536.),0.)/255.;
    colour.a=1.;
  }`
const quad = (uniforms: Record<string, T.IUniform>, fragmentShader: string) => {
  const mesh = new T.Mesh(
    new T.PlaneGeometry(2, 2),
    new T.RawShaderMaterial({
      glslVersion: T.GLSL3,
      uniforms,
      vertexShader: 'in vec3 position;void main(){gl_Position=vec4(position.xy,0.,1.);}',
      fragmentShader,
      depthFunc: T.AlwaysDepth,
      depthTest: true,
      depthWrite: true,
    }),
  )
  mesh.frustumCulled = false
  return new T.Scene().add(mesh)
}
const flat = new T.Camera()

type Held = { picture: T.DataTexture; ranges: (Range | null)[]; used: number }
export type NearShade = ReturnType<typeof nearShade>
/** `deep` is how many metres the whole depth of the map is. */
export function nearShade(files: NearFiles) {
  const names = Object.keys(files)
  const number = new Map(names.map((name, i) => [name, i]))
  const fetched = depthFiles(names.map((name) => files[name].url))
  const held = new Map<string, Held>()
  const coming = new Set<string>()
  const failed = new Set<string>()
  const most = 64
  let turn = 0
  const uniforms = {
    depths: { value: null as T.DataTexture | null },
    from: { value: new T.Vector4() },
    range: { value: new T.Vector2() },
  }
  const scene = quad(uniforms, painting)
  const [viewport, scissor] = [new T.Vector4(), new T.Vector4()]
  const of = (i: number, j: number) => {
    const [a, b] = [Math.floor(i / block), Math.floor(j / block)]
    return { name: `${a},${b}`, x: i - block * a, y: j - block * b }
  }
  const has = (i: number, j: number) => {
    const { name, x, y } = of(i, j)
    return !failed.has(name) && !!files[name]?.tiles[x + block * y]
  }
  /** Has the file come that holds this tile? If not it is on its way from now on. */
  function ask(i: number, j: number) {
    const { name } = of(i, j)
    const there = held.get(name)
    if (there) {
      there.used = ++turn
      return true
    }
    if (coming.has(name) || failed.has(name)) return false
    coming.add(name)
    fetched(number.get(name)!).then(
      (depths) => {
        coming.delete(name)
        const wide = Math.sqrt(depths.length)
        const picture = new T.DataTexture(depths, wide, wide, T.RedIntegerFormat, T.UnsignedShortType)
        picture.internalFormat = 'R16UI'
        picture.unpackAlignment = 2
        picture.needsUpdate = true
        held.set(name, { picture, ranges: files[name].tiles, used: ++turn })
        if (held.size > most) {
          const [[oldest, { picture }]] = [...held].sort(([, a], [, b]) => a.used - b.used)
          picture.dispose()
          held.delete(oldest)
        }
        globalThis.dispatchEvent?.(new Event('picture'))
      },
      // It is drawn from its shapes then, as ever.
      () => {
        coming.delete(name)
        failed.add(name)
        globalThis.dispatchEvent?.(new Event('picture'))
      },
    )
    return false
  }
  /** Writes a tile that has come into the map, whose square begins at dot x, y. */
  function paint(
    renderer: T.WebGLRenderer,
    map: T.WebGLRenderTarget,
    [i, j]: number[],
    [x, y]: number[],
    dots: number,
    near: number,
    deep: number,
  ) {
    const at = of(i, j)
    const { picture, ranges } = held.get(at.name)!
    const [low, step] = ranges[at.x + block * at.y]!
    uniforms.depths.value = picture
    uniforms.from.value.set(x, y, at.x * dots, at.y * dots)
    uniforms.range.value.set((low - near) / deep, step / deep)
    viewport.copy(map.viewport)
    scissor.copy(map.scissor)
    const { scissorTest } = map
    map.viewport.set(x, y, dots, dots)
    map.scissor.copy(map.viewport)
    map.scissorTest = true
    const before = renderer.getRenderTarget()
    renderer.setRenderTarget(map)
    renderer.render(scene, flat)
    renderer.setRenderTarget(before)
    map.viewport.copy(viewport)
    map.scissor.copy(scissor)
    map.scissorTest = scissorTest
  }
  return { has, ask, paint }
}

/** Reads tiles of the map, for the files above. */
export function nearReader(renderer: T.WebGLRenderer, dots: number) {
  // A shadow map only answers whether something is nearer, so its depths are copied first.
  const depth = new T.DepthTexture(dots, dots, T.UnsignedIntType)
  depth.minFilter = depth.magFilter = T.NearestFilter
  const plain = new T.WebGLRenderTarget(dots, dots, { format: T.RedFormat, depthTexture: depth })
  const bytes = new T.WebGLRenderTarget(dots, dots, { depthBuffer: false })
  const scene = quad({ depths: { value: depth } }, reading)
  const gl = renderer.getContext() as WebGL2RenderingContext
  renderer.initRenderTarget(plain)
  const frameOf = (target: T.WebGLRenderTarget) =>
    (renderer.properties.get(target) as { __webglFramebuffer: WebGLFramebuffer }).__webglFramebuffer
  return async (map: T.WebGLRenderTarget, [x, y]: number[], near: number, deep: number) => {
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, frameOf(map))
    gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, frameOf(plain))
    gl.disable(gl.SCISSOR_TEST)
    gl.blitFramebuffer(x, y, x + dots, y + dots, 0, 0, dots, dots, gl.DEPTH_BUFFER_BIT, gl.NEAREST)
    renderer.resetState()
    const before = renderer.getRenderTarget()
    renderer.setRenderTarget(bytes)
    renderer.render(scene, flat)
    renderer.setRenderTarget(before)
    const read = new Uint8Array(4 * dots * dots)
    await renderer.readRenderTargetPixelsAsync(bytes, 0, 0, dots, dots, read)
    const metres = Float64Array.from({ length: dots * dots }, (_, i) => {
      const v = read[4 * i] + 256 * read[4 * i + 1] + 65536 * read[4 * i + 2]
      return v === 0xffffff ? Infinity : near + (deep * v) / 0xffffff
    })
    let low = Infinity,
      high = -Infinity
    for (const v of metres) if (v < Infinity) [low, high] = [Math.min(low, v), Math.max(high, v)]
    if (high < low) [low, high] = [0, 1]
    // Half a millimetre, or as fine as sixteen bits allow.
    const step = Math.max(5e-4, (high - low) / (nothing - 1))
    const numbers = Uint16Array.from(metres, (v) =>
      v < Infinity ? Math.min(nothing - 1, Math.round((v - low) / step)) : nothing,
    )
    return { range: [low, step] as Range, numbers }
  }
}

/** The numbers of a file, not yet packed: each tile in its place, and nothing where one is missing. */
export function together(tiles: (Uint16Array | null)[], dots: number) {
  const wide = block * dots
  const all = new Uint16Array(wide * wide).fill(nothing)
  for (const [n, tile] of tiles.entries())
    for (let y = 0; tile && y < dots; y++)
      all.set(
        tile.subarray(y * dots, (y + 1) * dots),
        (Math.floor(n / block) * dots + y) * wide + (n % block) * dots,
      )
  return packDepth(all, wide)
}
