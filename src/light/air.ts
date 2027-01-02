import * as T from 'three'
import { arrivePart, unzip } from '../loading/arrive.ts'
import bounceGrid from '../baked/bounceGrid.json' with { type: 'json' }
import { airName, airStart } from './name.ts'
import { litFrom } from './hues.ts'
import { readCells, type Cells } from './cells.ts'
import { cellsBeside } from './cellsBeside.ts'
import { brightStops, tooBright } from './covered.ts'

// The soft light of the walk, traced ahead and kept in cells of the air (docs/soft-light.md): how much comes from
// all sides, and where most of it comes from. Each surface takes what falls on its own side, whatever it is: a
// wall, a leaf, or a shape newer than the trace. The sun is not in it. tools/light/air/air.py makes the files.

// A block has so many cells along each side, and the card holds five by five of them around the visitor for each
// level. All levels lie over each other in one texture, as a finish can only read so many, each twice: first the
// light, then the way it comes from. Columns and rows repeat, so a block has its place whoever stands where.
const block = 32,
  wide = 5 * block
type Start = {
  /** How wide a cell of each level is, in metres. The last level is all there from the start. */
  cells: number[]
  /** Where the lowest cells begin. */
  low: number
  /** The file with the blocks of the others, and where each lies in it. */
  file: string
  blocks: [level: number, x: number, z: number, from: number, to: number][]
}
let start: Start | undefined
let first = new Uint8Array(0)

// The unit of the store is the open clear sky: ground of paint 1 under it alone has the
// brightness 1. This is what such ground gets from the sky in the walk's own numbers.
const luma = [0.2126, 0.7152, 0.0722]
export const softUnit = 1.23 * bounceGrid.sky.reduce((sum, v, i) => sum + v * luma[i], 0)

/** What the traced light is multiplied with, for another strength or tint than it was traced with. */
export const softTone = { value: new T.Vector3(1, 1, 1) }
/** 1 on the walk. A photograph has a sun and a sky of its own. */
export const walking = { value: 1 }
/** How much of the light around the visitor comes from the cells, from 0 to 1. They know what stands within a
 * few steps, so nothing else may darken corners there a second time (src/renderer/contact.ts). */
export const softHere = { value: 0 }
export const airUniforms: Record<string, T.IUniform> = {
  airCells: { value: null },
  airEye: { value: new T.Vector2() },
  // For each level how far its light reaches around the visitor, and how much of it is mixed in.
  airReach: { value: [] as T.Vector2[] },
  walking,
  softTone,
}

/** The first file, and then the light of the place where the visit begins. */
export async function loadAir(at?: { x: number; z: number }) {
  if (!airName) return
  const file = await unzip(airStart)
  const long = new DataView(file.buffer, file.byteOffset).getUint32(0, true)
  start = JSON.parse(new TextDecoder().decode(file.subarray(4, 4 + long))) as Start
  first = file.subarray(4 + long)
  const map = new T.Data3DTexture(null, wide, 2 * block * start.cells.length, wide)
  map.internalFormat = 'RGBA8'
  map.magFilter = map.minFilter = T.LinearFilter
  map.wrapS = map.wrapR = T.RepeatWrapping
  // Only its room is wanted. Blocks fill it.
  map.source.dataReady = false
  map.needsUpdate = true
  airUniforms.airCells.value = map
  airUniforms.airReach.value = start.cells.map(() => new T.Vector2())
  spans = spansOf(start)
  if (at) expectAir(at)
}

// Which blocks have come and are not on the card yet, and which are on their way.
const came = new Map<string, Cells>()
const asked = new Set<string>()
// Those of the place somebody is about to be.
let goal = new Set<string>()
let heading: { x: number; z: number } | undefined
const nameOf = (level: number, x: number, z: number) => [level, x, z].join()

/** The names of all blocks that belong around a place, each with how far off it is in blocks. */
export function blocksAround(cells: number[], x: number, z: number) {
  const names: { level: number; i: number; j: number; name: string; away: number }[] = []
  for (let level = 0; level < cells.length - 1; level++) {
    const side = block * cells[level]
    const [cx, cz] = [Math.floor(x / side), Math.floor(z / side)]
    for (let i = cx - 2; i <= cx + 2; i++)
      for (let j = cz - 2; j <= cz + 2; j++) {
        const away = Math.max(Math.abs((i + 0.5) * side - x), Math.abs((j + 0.5) * side - z)) / side
        names.push({ level, i, j, name: nameOf(level, i, j), away })
      }
  }
  return names
}
/** Joins what lies close together in the file, so that a place takes some fifteen requests and not seventy-five. */
export function runsOf<R extends { from: number; to: number }>(spans: R[], gap = 32768) {
  const runs: R[][] = []
  for (const one of [...spans].sort((a, b) => a.from - b.from)) {
    const last = runs.at(-1)
    if (last && one.from - last.at(-1)!.to <= gap) last.push(one)
    else runs.push([one])
  }
  return runs
}
let spans = new Map<string, { name: string; from: number; to: number }>()
const spansOf = ({ blocks }: Start) =>
  new Map(
    blocks.map(([level, x, z, from, to]) => {
      const name = nameOf(level, x, z)
      return [name, { name, from, to }]
    }),
  )

async function fetchBlocks(names: string[]) {
  const wanted = names.flatMap((name) =>
    asked.has(name) || came.has(name) || !spans.has(name) ? [] : [spans.get(name)!],
  )
  for (const { name } of wanted) asked.add(name)
  const base = new URL(start!.file, new URL(airStart, location.href)).href
  await Promise.all(
    runsOf(wanted).map(async (run) => {
      const [begin, end] = [run[0].from, run.at(-1)!.to]
      try {
        const all = await arrivePart(base, begin, end)
        await Promise.all(
          run.map(async ({ name, from, to }) => {
            const packed = all.slice(from - begin, to - begin).stream()
            const plain = packed.pipeThrough(new DecompressionStream('gzip'))
            const file = new Uint8Array(await new Response(plain).arrayBuffer())
            came.set(name, await cellsBeside(file, [block, block, block]))
          }),
        )
        window.dispatchEvent(new Event('picture'))
      } catch (error) {
        console.warn('Light of a place is missing', error)
        // Whoever stands there does without, and the coarser cells answer.
        for (const { name } of run) spans.delete(name)
      } finally {
        for (const { name } of run) asked.delete(name)
      }
    }),
  )
}
/** Fetches the light of a place somebody goes to, so that it is there when they are. */
export function expectAir({ x, z }: { x: number; z: number }) {
  if (!start) return
  const names = blocksAround(start.cells, x, z).map(({ name }) => name)
  goal = new Set(names)
  heading = { x, z }
  void fetchBlocks(names)
}

/**
 * How many blocks go to the card in a frame, and in how many seconds a level comes in. `after` is how long ago he
 * last flew. Until the fine levels stand, a room has the coarsest cells, and those hold the day outside as well:
 * up to six times too much light in the Polish hall. So whoever lands gets them almost at once, however late they
 * come, and only what comes once that place was whole comes slowly. (Until 29 December that began two seconds after
 * landing, and light that came later took four more.)
 */
export const paceOf = (leaps: boolean, flies: boolean, after: number) =>
  leaps
    ? { most: Infinity, slowly: 0 }
    : flies
      ? { most: 8, slowly: 0.4 }
      : after < 2
        ? { most: 12, slowly: 0.25 }
        : { most: 2, slowly: 4 }

/** Brings the blocks around the visitor to the card, a few in each frame. */
export function airWalk(renderer: T.WebGLRenderer) {
  if (!start) return
  const { cells } = start
  const map = airUniforms.airCells.value as T.Data3DTexture
  const gl = renderer.getContext() as WebGL2RenderingContext
  renderer.initTexture(map)
  const card = (renderer.properties.get(map) as { __webglTexture: WebGLTexture }).__webglTexture
  function send(level: number, x: number, z: number, side: number, both: Uint8Array[]) {
    const { state } = renderer
    state.bindTexture(gl.TEXTURE_3D, card)
    state.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false)
    state.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false)
    state.pixelStorei(gl.UNPACK_ALIGNMENT, 4)
    const size = [side, block, side] as const
    both.forEach((data, half) =>
      gl.texSubImage3D(
        ...([gl.TEXTURE_3D, 0, x, (2 * level + half) * block, z] as const),
        ...([...size, gl.RGBA, gl.UNSIGNED_BYTE, data] as const),
      ),
    )
  }
  const last = cells.length - 1
  const whole = readCells(first, [wide, block, wide])
  send(last, 0, 0, wide, [whole.light, whole.way])
  first = new Uint8Array(0)
  // Until the finer cells stand in a room, the coarsest around it are darkened by as much as they are too bright
  // there. Once the finer ones cover them nobody sees them, and they get their own light back.
  const coarse = whole.light
  let dimmed: { i: number; k: number; stops: number } | undefined
  function dim(to?: { x: number; z: number; stops: number }) {
    const around = to && {
      i: Math.floor(to.x / cells[last] - 0.5) - 1,
      k: Math.floor(to.z / cells[last] - 0.5) - 1,
      stops: to.stops,
    }
    if (around?.i === dimmed?.i && around?.k === dimmed?.k && around?.stops === dimmed?.stops) return
    const column = new Uint8Array(4 * block)
    for (const [patch, stops] of [
      [dimmed, 0],
      [around, around?.stops ?? 0],
    ] as const)
      for (let n = 0; patch && n < 16; n++) {
        const [x, z] = [patch.i + (n % 4), patch.k + (n >> 2)].map((v) => ((v % wide) + wide) % wide)
        for (let y = 0; y < block; y++) {
          const at = 4 * (x + wide * (y + block * z))
          column.set(coarse.subarray(at, at + 4), 4 * y)
          column[4 * y] = Math.max(0, column[4 * y] - (stops * 255) / brightStops)
        }
        send(last, x, z, 1, [column])
      }
    dimmed = around
  }
  const none = new Uint8Array(4 * block ** 3)
  for (let level = 0; level < last; level++)
    for (let place = 0; place < 25; place++)
      send(level, (place % 5) * block, Math.floor(place / 5) * block, block, [none, none])
  // Which block stands at each place of the card.
  const stands = new Map<string, string>()
  // Whether anything was traced for a block, by its place on the card.
  const holds = new Map<string, boolean>()
  const five = (v: number) => ((v % 5) + 5) % 5
  // How far a level reaches: as far as every block stands that belongs there. Light never changes in one step. So
  // a level comes in over some time (`paceOf`), all of it at once, as a ring that grows would be seen.
  const reach = airUniforms.airReach.value as T.Vector2[]
  let then = 0,
    flew = -Infinity
  function spread(x: number, z: number, step: number, slowly: number) {
    let grows = false
    for (let level = 0; level < last; level++) {
      const side = block * cells[level]
      const [cx, cz] = [Math.floor(x / side), Math.floor(z / side)]
      let far = 2 * side
      for (let i = cx - 2; i <= cx + 2; i++)
        for (let j = cz - 2; j <= cz + 2; j++)
          if (stands.get(nameOf(level, five(i), five(j))) !== nameOf(level, i, j))
            far = Math.min(
              far,
              Math.max(Math.abs((i + 0.5) * side - x), Math.abs((j + 0.5) * side - z)) - side / 2,
            )
      const one = reach[level]
      if (far < side) one.set(0, 0)
      // Cells of 1 and 2 m still hold some of the day outside. In a room that waits for its light the finest come
      // first, or it would brighten once more on the way.
      else if (level && dimmed && slowly && reach[0].y < 1) one.set(far, 0)
      // A block that comes in at the rim spreads as slowly as one walks.
      else if (!slowly || !one.y) one.set(far, slowly ? step / slowly : 1)
      else one.set(Math.min(far, one.x + 4 * step), Math.min(1, one.y + step / slowly))
      if (one.x && (one.x < far || one.y < 1)) grows = true
    }
    // The blocks of 32 m that he stands in and beside.
    const near = blocksAround(cells, x, z).filter(({ level, away }) => level === 1 && away < 1)
    const known = near.filter(({ level, i, j }) => holds.get(nameOf(level, five(i), five(j)))).length
    const goal = (reach[1].y * known) / near.length
    const part = slowly ? step / slowly : 1
    if (softHere.value !== goal) grows = true
    softHere.value += T.MathUtils.clamp(goal - softHere.value, -part, part)
    if (grows) window.dispatchEvent(new Event('picture'))
  }
  let wanted = 0
  // Before anything was drawn, all that has come goes to the card at once.
  let begun = false
  // Whether the light of the place where he came down has not been whole yet. Until then he has seen no light
  // of it that could change, and so what comes after two seconds isn't late, but the first.
  let lands = true
  const was = new T.Vector3()
  return {
    follow([x, y, z]: number[], all = false) {
      const now = performance.now() / 1000
      const step = Math.min(now - then, 0.1)
      const far = was.distanceTo(new T.Vector3(x, y, z))
      const flies = far > 12 * Math.max(now - then, 0.001)
      if (flies) {
        flew = now
        lands = true
      }
      // Farther in one frame than anybody flies.
      const pace = paceOf(all || !begun || far > 60, flies, lands ? 0 : now - flew)
      was.set(x, y, z)
      then = now
      airUniforms.airEye.value.set(x, z)
      const here = blocksAround(cells, x, z)
      const lacks = here.filter(
        ({ level, i, j, name }) => stands.get(nameOf(level, five(i), five(j))) !== name,
      )
      // The coarse ones first: they answer until the finer ones are there.
      lacks.sort((a, b) => a.away - 3 * a.level - (b.away - 3 * b.level))
      const names = new Set(here.map(({ name }) => name))
      for (const name of came.keys()) if (!names.has(name) && !goal.has(name)) came.delete(name)
      // What one flies past is over before its light comes. That of the goal is on its way (`expectAir`).
      if (!flies || all) {
        const missing = lacks.filter(
          ({ name }) => spans.has(name) && !came.has(name) && !asked.has(name),
        )
        if (missing.length && asked.size < 40) void fetchBlocks(missing.map(({ name }) => name))
      }
      let sent = 0
      wanted = 0
      for (const { level, i, j, name } of lacks) {
        const got = came.get(name)
        // Where nothing was traced, what stood at its place has to go all the same.
        if (!got && spans.has(name)) {
          wanted++
          continue
        }
        if (sent >= pace.most) {
          wanted++
          continue
        }
        const { light, way } = got ?? { light: none, way: none }
        send(level, five(i) * block, five(j) * block, block, [light, way])
        stands.set(nameOf(level, five(i), five(j)), name)
        holds.set(nameOf(level, five(i), five(j)), !!got)
        came.delete(name)
        sent++
      }
      if (sent && wanted) window.dispatchEvent(new Event('picture'))
      spread(x, z, step, pace.slowly)
      const at = !flies || far > 60 ? { x, z } : heading
      const lit = reach.slice(0, last).every(({ y }) => y >= 1)
      if (lit && !wanted) lands = false
      const stops =
        !at || lit || y > 6 || Math.hypot(at.x - x, at.z - z) > 40 ? 0 : tooBright(at.x, at.z)
      dim(at && stops ? { ...at, stops } : undefined)
      begun = true
    },
    waits: () => wanted + asked.size,
    /** What the last place lacks of its light. `waits` counts that of the next one too. */
    lacks: () => wanted,
  }
}

const f = (v: number) => v.toFixed(5)
/** For the fragment shader: the light on a point, and what a grain in the surface makes of it. */
export function airLightGLSL() {
  if (!start) return ''
  const { cells, low } = start
  const last = cells.length - 1
  const halves = 2 * block * cells.length
  return `
  #define SOFT
  uniform highp sampler3D airCells;
  uniform vec2 airEye,airReach[${cells.length}];
  uniform float walking;
  uniform vec3 softTone;
  // Where most of the light comes from, and how much stronger it is than from the other side.
  vec3 softWay=vec3(0.);
  float airSide(vec3 n){ return max(.08,1.+2.*dot(softWay,n)); }
  // How much more or less of it a grain or a joint gets that is turned away from its face.
  float softRelief(vec3 grain,vec3 face){ return clamp(airSide(grain)/airSide(face),.2,2.5); }
  ${litFrom}
  float softLight(vec3 p,vec3 n,out vec4 got){
    got=vec4(0.);
    if(walking<.5) return 0.;
    const float cells[${cells.length}]=float[](${cells.map(f).join()});
    vec2 off=abs(p.xz-airEye);
    float away=max(off.x,off.y),left=1.;
    vec4 light=vec4(0.);
    vec4 way=vec4(0.);
    for(int level=0;level<${cells.length};level++){
      float cell=cells[level];
      // A whole cell before the face, so that only cells in front of it are asked: what lies behind a thin wall, a
      // dark room or the day outside, would show on it.
      vec3 at=(p+n*cell-vec3(0.,${f(low)},0.))/cell;
      float here=level==${last} ? 1. : airReach[level].y*(1.-smoothstep(.75,1.,away/max(airReach[level].x,.01)))*(1.-smoothstep(${f(block - 2)},${f(block - 0.5)},at.y));
      if(here<=0.) continue;
      at.y=clamp(at.y,.5,${f(block - 0.5)})+${f(2 * block)}*float(level);
      at/=vec3(${f(wide)},${f(halves)},${f(wide)});
      vec4 one=textureLod(airCells,at,0.);
      if(one.a<=0.) continue;
      light+=left*here*one;
      way+=left*here*textureLod(airCells,at+vec3(0.,${f(block / halves)},0.),0.);
      left*=1.-here*one.a;
      if(left<.004) break;
    }
    if(light.a<.02) return 0.;
    light/=light.a;
    way/=max(1.-left,.02);
    softWay=way.xyz*2.-1.;
    // Light from above is bluer than what walls and ground throw back (TILT in air.py).
    light.gb=clamp(light.gb+(way.w-.5)*.5*n.y*vec2(-.5,1.),0.,1.);
    // What ground and walls throw back was traced with the warm sun of the photographs, and the walk's is whiter
    // (walkSun). In the plates white plaster under a roof is hardly warmer than in the open. So half of what is
    // redder and less blue than white goes, at the same brightness.
    light.gb-=.5*vec2(max(light.g-.4,0.),min(light.b-.4,0.));
    // Against light traced for every dot, shade was too dark and too blue in 20 of 22 places, by this much:
    // a cell takes the mean of what stands in it, and warm light from a wall close by is thinned out.
    got.rgb=litFrom(light.r,light.gb)*airSide(n)*${f(softUnit)}*vec3(1.08,1.06,1.005)*softTone;
    return min(1.,(1.-left)*1.02);
  }
`
}
