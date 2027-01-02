// A dark room beside a bright street with a wall of 10 cm between them, lit by cells of half a metre. For
// tests/mirrors.mjs.
import * as T from 'three'
import { airUniforms, airWalk, loadAir, softUnit } from '/src/light/air.ts'
import { mirrorsFor } from '/src/renderer/reflections.ts'

export const light = { room: 2 ** -5, street: 2 ** -1 }
const steps = [255, 63, 63, 1, 63, 63, 63, 63]
/** Cells as `bytes_of` in tools/light/air/air.py writes them, with light that changes along x alone. */
function cells(wide, high, bright) {
  const of = (number, x) => {
    const share = number ? [, 0.4, 0.4, 1, 0.5, 0.5, 0.5, 0.5][number] : (Math.log2(bright(x)) + 9) / 12
    return Math.round(share * steps[number])
  }
  const out = new Uint8Array(8 * wide * wide * high)
  let at = 0
  for (let number = 0; number < 8; number++)
    for (let z = 0; z < wide; z++)
      for (let y = 0; y < high; y++)
        for (let x = 0; x < wide; x++) {
          const own = of(number, x)
          const before = [x ? of(number, x - 1) : 0, y ? own : 0, z ? own : 0].sort((a, b) => a - b)
          out[at++] = own - before[1]
        }
  return out
}
const zip = async (bytes) =>
  new Uint8Array(
    await new Response(
      new Blob([bytes]).stream().pipeThrough(new CompressionStream('gzip')),
    ).arrayBuffer(),
  )
/** The two files of the light. Only the finest cells know of the room, as in the fair. */
export async function storeOfLight() {
  const packed = [],
    blocks = []
  let from = 0
  for (const x of [-1, 0]) {
    const one = await zip(cells(32, 32, () => (x < 0 ? light.room : light.street)))
    for (const z of [-1, 0]) {
      packed.push(one)
      blocks.push([0, x, z, from, (from += one.length)])
    }
  }
  const head = new TextEncoder().encode(
    JSON.stringify({ cells: [0.5, 1, 2, 8], low: -8, file: 'store', blocks }),
  )
  const long = new Uint8Array(4)
  new DataView(long.buffer).setUint32(0, head.length, true)
  const start = await zip(await new Blob([long, head, cells(160, 32, () => light.street)]).arrayBuffer())
  return { start, store: new Uint8Array(await new Blob(packed).arrayBuffer()) }
}

/** What faces on both sides of the wall, and the floor beside it, are told. */
export async function besideThinWall(canvas, context, read) {
  const renderer = new T.WebGLRenderer({ canvas, context })
  renderer.setSize(8, 8, false)
  renderer.outputColorSpace = T.LinearSRGBColorSpace
  await loadAir({ x: 0, z: 0 })
  const walk = airWalk(renderer)
  for (let i = 0; i < 200; i++) {
    walk.follow([0, 1.6, 0], true)
    if (!walk.waits() && airUniforms.airReach.value[0].y === 1) break
    await new Promise((done) => setTimeout(done, 20))
  }
  const material = new T.ShaderMaterial({
    uniforms: { at: { value: new T.Vector3() }, face: { value: new T.Vector3() }, mirror: { value: 0 } },
    vertexShader: 'void main(){gl_Position=vec4(position.xy*2.,0.,1.);}',
    fragmentShader: `uniform vec3 at,face;uniform float mirror;void main(){
      vec4 got;softLight(at,face,got);
      // A white wall, and a mirror that looks the same way.
      vec3 seen=mirror>0. ? mirrorOn(at,face,face,0.) : got.rgb/3.14159;
      gl_FragColor=vec4(vec3(dot(seen,vec3(.2126,.7152,.0722))*2.),1.);}`,
  })
  material.onBeforeCompile = (shader) => {
    shader.fragmentShader = mirrorsFor(shader) + shader.fragmentShader
  }
  const scene = new T.Scene().add(new T.Mesh(new T.PlaneGeometry(), material))
  const ask = async (at, face, mirror = 0) => {
    material.uniforms.at.value.set(...at)
    material.uniforms.face.value.set(...face)
    material.uniforms.mirror.value = mirror
    renderer.render(scene, new T.Camera())
    return ((await read(8, 8))[0] / 510) * (Math.PI / softUnit)
  }
  return {
    inner: await ask([0.2, 1.5, 0.3], [-1, 0, 0]),
    outer: await ask([0.3, 1.5, 0.3], [1, 0, 0]),
    white: await ask([6, 1.5, 0.3], [0, 1, 0]),
    mirror: await ask([6, 1.5, 0.3], [0, 1, 0], 1),
  }
}
