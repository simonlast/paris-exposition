// Whether each copy shows what it has for itself: a light that changes from place to place, once read
// from the samples of each copy and once worked out for every dot. On a floor and a wall it changes much faster
// than their corners lie, so there it comes from pictures.
import * as T from 'three'
import { joinParts } from '../../src/marquetry/joined.ts'
import { cutShape } from '../../src/marquetry/shape.ts'

const wide = 480,
  high = 320
// Places on the surface at least so many metres apart, among those that look the same way.
export function strewn(g, space, size) {
  const { position, normal } = g.attributes
  const places = [],
    ways = []
  const cells = new Map()
  const p = new T.Vector3(),
    n = new T.Vector3(),
    q = new T.Vector3()
  for (let i = 0; i < position.count; i++) {
    p.fromBufferAttribute(position, i)
    n.fromBufferAttribute(normal, i).normalize()
    const cell = [0, 1, 2].map((k) => Math.floor((p.getComponent(k) * size) / space))
    let free = true
    for (let k = 0; k < 27 && free; k++)
      for (const other of cells.get(
        [0, 1, 2].map((a) => cell[a] + (Math.floor(k / 3 ** a) % 3) - 1).join(),
      ) ?? []) {
        const there = q.fromArray(places, 3 * other).distanceTo(p) * size < space
        if (there && q.fromArray(ways, 3 * other).dot(n) > 0.8) free = false
      }
    if (!free) continue
    const name = cell.join()
    cells.set(name, [...(cells.get(name) ?? []), places.length / 3])
    places.push(...p.toArray())
    ways.push(...n.toArray())
  }
  return { places: Float32Array.from(places), ways: Float32Array.from(ways), space }
}
const lightAt = (p, n) => 0.45 + 0.25 * Math.sin(0.9 * p.x + 0.4 * p.z) * Math.cos(0.7 * p.y) + 0.2 * n.y
const lightGLSL = `
  float lightAt(vec3 p,vec3 n){return .45+.25*sin(.9*p.x+.4*p.z)*cos(.7*p.y)+.2*n.y;}
  float flatAt(vec3 p){return .4+.2*sin(3.*p.x+p.y)*cos(2.5*p.z);}
  float sunAt(vec3 p){return step(0.,sin(1.1*p.x+.6*p.z+.8*p.y));}`
const flatAt = (p) => 0.4 + 0.2 * Math.sin(3 * p.x + p.y) * Math.cos(2.5 * p.z)
const sunAt = (p) => (Math.sin(1.1 * p.x + 0.6 * p.z + 0.8 * p.y) > 0 ? 1 : 0)

/** Tells what share of the dots is off by more than a few steps of 255, near and rough. */
export async function drawCoats(canvas, context, read, wait) {
  const renderer = new T.WebGLRenderer({ canvas, context })
  renderer.setSize(wide, high, false)
  renderer.outputColorSpace = T.LinearSRGBColorSpace
  const scene = new T.Scene()
  scene.background = new T.Color(0, 0, 0)
  const camera = new T.PerspectiveCamera(50, wide / high, 0.1, 300)
  camera.layers.enable(3)
  const sampled = { value: 1 }
  const paintOf = (flats) => {
    const paint = new T.MeshStandardMaterial({ color: 0, roughness: 1 })
    paint.onBeforeCompile = (shader) => {
      shader.uniforms.sampled = sampled
      shader.uniforms.flats = { value: flats }
      shader.vertexShader =
        `varying float vCoat;varying vec3 vAt,vWay;varying vec2 vSpot,vSame;flat varying vec2 vFirst;flat varying int vFace;\n` +
        shader.vertexShader.replace(
          '#include <begin_vertex>',
          `#include <begin_vertex>
        vAt=(modelMatrix*vec4(position,1.)).xyz;
        vWay=normalize(mat3(modelMatrix)*normal);
        vCoat=-1.;vSpot=vec2(0.);vFace=-1;vSame=vec2(-1.);
        #ifdef JOINED_SAMPLES
          uvec2 one,two,three;vec3 share;
          if(joinedSamples(one,two,three,share))
            vCoat=dot(share,vec3(uintBitsToFloat(one.x),uintBitsToFloat(two.x),uintBitsToFloat(three.x)));
          vSpot=joinedSpot(position);
          vFace=joinedFace;
          if(vFace>=0) vSame=vec2(vFace&1023,(vFace*337)&1023);
        #endif
        vFirst=vSame;`,
        )
      shader.fragmentShader =
        `uniform float sampled,flats;varying float vCoat;varying vec3 vAt,vWay;varying vec2 vSpot,vSame;flat varying vec2 vFirst;flat varying int vFace;${lightGLSL}\n` +
        shader.fragmentShader.replace(
          '#include <opaque_fragment>',
          `outgoingLight=sampled>.5 ? vec3(vCoat<0. ? 1. : vCoat,vCoat<0. ? 0. : vCoat,0.) : vec3(lightAt(vAt,normalize(vWay)));
        if(sampled<.5&&flats>.5) outgoingLight=vec3(flatAt(vAt),0.,sunAt(vAt));
        #ifdef JOINED_PAGES
          if(sampled>.5&&flats>.5){
            vec4 one,two;float mask;
            if(vFace>=0&&vFirst.x>=0.&&all(lessThan(abs(vSame-vFirst),vec2(.01)))&&joinedPage(vFace,vSpot,one,two,mask))
              outgoingLight=vec3(one.r,0.,mask<0. ? two.b : mask);
            else outgoingLight=vec3(0.,1.,0.);
          }
        #endif
        #include <opaque_fragment>`,
        )
    }
    paint.customProgramCacheKey = () => 'coat' + flats
    return paint
  }
  const paint = paintOf(0)
  const knot = new T.TorusKnotGeometry(1, 0.35, 700, 60)
  const size = 0.8
  const near = strewn(knot, 0.05, size),
    rough = strewn(knot, 0.2, size)
  let onlyRough = false
  const coat = {
    near,
    rough,
    size: [size, size, size],
    of(matrix) {
      const m = new T.Matrix4().fromArray(matrix)
      const list = ({ places, ways }) => {
        const out = new Float32Array((2 * places.length) / 3)
        const p = new T.Vector3(),
          n = new T.Vector3()
        for (let i = 0; i < places.length / 3; i++)
          out[2 * i] = lightAt(
            p.fromArray(places, 3 * i).applyMatrix4(m),
            n.fromArray(ways, 3 * i).transformDirection(m),
          )
        return new Uint32Array(out.buffer)
      }
      // Copies at the back have rough lists only, as they would in a large scene.
      return { near: onlyRough || m.elements[14] < -7 ? undefined : list(near), rough: list(rough) }
    },
  }
  for (let i = 0; i < 24; i++) {
    const mesh = new T.Mesh(knot, paint)
    mesh.position.set((i % 6) * 3.2 - 8, Math.floor(i / 12) * 2.6 - 1.3, -5 * (Math.floor(i / 6) % 2))
    mesh.rotation.set(i, 2 * i, 0)
    mesh.scale.setScalar(size)
    scene.add(mesh)
  }
  // A slab with pictures on its sides, 20 spots a metre. It stands twice, once as a wall.
  const slab = new T.BoxGeometry(16, 0.4, 7, 12, 2, 8)
  const each = 20
  const flats = new Float32Array(14 * 6)
  const sides = [
    [0, 1, 0, 0.2, 1, 0, 0, 0, 0, 1, 16, 7],
    [0, -1, 0, 0.2, 1, 0, 0, 0, 0, 1, 16, 7],
    [0, 0, 1, 3.5, 1, 0, 0, 0, 1, 0, 16, 0.4],
    [0, 0, -1, 3.5, 1, 0, 0, 0, 1, 0, 16, 0.4],
    [1, 0, 0, 8, 0, 0, 1, 0, 1, 0, 7, 0.4],
    [-1, 0, 0, 8, 0, 0, 1, 0, 1, 0, 7, 0.4],
  ]
  sides.forEach(([x, y, z, d, a, b, c, e, f, g, w, h], i) =>
    flats.set(
      [x, y, z, d, ...[a, b, c, w / 2, e, f, g, h / 2].map((v) => v * each), w * each, h * each],
      14 * i,
    ),
  )
  const slabs = []
  const own = strewn(slab, 0.5, 1)
  const flatCoat = {
    near: own,
    rough: own,
    size: [1, 1, 1],
    flats,
    of: (matrix) => ({ near: new Uint32Array((2 * own.places.length) / 3), matrix }),
    placed: (copy, { matrix }) => slabs.push([copy, matrix]),
  }
  const tiled = paintOf(1)
  for (const wall of [0, 1]) {
    const mesh = new T.Mesh(slab, tiled)
    mesh.position.set(0, wall ? 3 : -3, wall ? -9 : 2)
    mesh.rotation.x = wall ? Math.PI / 2 - 0.1 : 0.05
    scene.add(mesh)
  }
  // The page of a side, as a trace would make it.
  const pageOf = (matrix, { face, level, x, y }) => {
    const m = new T.Matrix4().fromArray(matrix)
    const [nx, ny, nz, d, a, b, c, , e, f, g, , w, h] = flats.subarray(14 * face, 14 * face + 14)
    const p = new T.Vector3()
    const at = (u, v) =>
      p
        .set(nx * d, ny * d, nz * d)
        .addScaledVector(q.set(a, b, c), (u - w / 2) / each ** 2)
        .addScaledVector(q.set(e, f, g), (v - h / 2) / each ** 2)
        .applyMatrix4(m)
    const q = new T.Vector3()
    const [one, two, mask] = [
      new Uint8Array(4 * 64 * 64),
      new Uint8Array(4 * 64 * 64),
      new Uint8Array(256 * 256),
    ]
    for (let j = 0; j < 64; j++)
      for (let i = 0; i < 64; i++) {
        const there = at((63 * x + i) * 2 ** level, (63 * y + j) * 2 ** level)
        one[4 * (64 * j + i)] = Math.round(255 * flatAt(there))
        two[4 * (64 * j + i) + 2] = 255 * sunAt(there)
      }
    for (let j = 0; j < 256; j++)
      for (let i = 0; i < 256; i++)
        mask[256 * j + i] =
          255 * sunAt(at((63 * x + (i * 63) / 255) * 2 ** level, (63 * y + (j * 63) / 255) * 2 ** level))
    return { one, two, mask }
  }
  scene.updateMatrixWorld(true)
  scene.matrixWorldAutoUpdate = false
  camera.position.set(0, 0.5, 11)
  camera.updateMatrixWorld()
  const joined = joinParts(renderer, scene, { fine: true, coats: (g) => (g === slab ? flatCoat : coat) })
  while (joined.send(48e6));
  await joined.refine((job) => cutShape(job))
  const { turn, tear } = joined.coats()
  const all = []
  for (const [copy, matrix] of slabs)
    for (let face = 0; face < 6; face++)
      for (const level of [3, 0]) {
        const [w, h] = [12, 13].map((k) =>
          Math.max(1, Math.ceil(flats[14 * face + k] / 2 ** level / 63)),
        )
        for (let y = 0; y < h; y++)
          for (let x = 0; x < w; x++) all.push([copy, matrix, { face, level, x, y }])
      }
  let full = true
  for (const [copy, matrix, where] of all) full = turn(copy, where, pageOf(matrix, where)) && full
  if (!full) console.error('No room for the pages')
  const draw = () => {
    joined.prepare(camera, () => false, false)
    renderer.render(scene, camera)
    joined.done()
  }
  const settle = async () => {
    for (let still = 0, k = 0; still < 3 && k < 200; k++) {
      const from = joined.store().sent
      draw()
      await wait()
      still = k < 32 || joined.store().waits() || joined.store().sent > from ? 0 : still + 1
    }
    return Array.from(await read(wide, high))
  }
  const found = await settle()
  // Without its fine pages a face shows its coarse ones.
  for (const [copy, , where] of all) if (!where.level) tear(copy, where)
  const coarse = await settle()
  sampled.value = 0
  const right = await settle()
  const sides_ = { shown: 0, off: 0, bare: 0, edge: 0, coarse: 0 }
  let shown = 0,
    off = 0,
    bare = 0
  for (let i = 0; i < found.length; i += 4) {
    if (!right[i]) continue
    if (right[i + 1] === 0) {
      sides_.shown++
      if (found[i + 1]) sides_.bare++
      else if (Math.abs(found[i] - right[i]) > 8) sides_.off++
      if (Math.abs(found[i + 2] - right[i + 2]) > 128) sides_.edge++
      if (coarse[i + 1] || Math.abs(coarse[i] - right[i]) > 24) sides_.coarse++
      continue
    }
    shown++
    if (found[i] === 255 && !found[i + 1]) bare++
    else if (Math.abs(found[i] - right[i]) > 8) off++
  }
  return {
    shown,
    off,
    bare,
    samples: near.places.length / 3,
    rough: rough.places.length / 3,
    flat: sides_,
    found,
    right,
  }
}
