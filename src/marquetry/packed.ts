import type { Piece, Pieces } from './file.ts'
import type { Card } from './gl.ts'
import { across } from './sheet.ts'

// Shapes on their way to the card, packed. In a piece all vertices lie close together, so each of
// their numbers is written as how far it is from the least one, in as few bits as the piece needs.
// That is two to three times less for the page to hand over. The card itself lays the vertices and
// corners out as everything that draws reads them, bit by bit what they were.
//
// A piece in words:
//   vertices | words of a vertex << 16, four more of them if it has a mix (samples.ts) and then the last bit
//   corners | bits of a corner << 16
//   bits of a vertex | fields << 16
//   for each field: where it goes and how it is kept, the least one, the grain
//   the vertices, then the corners from the next whole word on

/** Pieces packed, one behind the other. `at` says in which word each begins, and where the last ends. */
export type Parcel = { data: Uint32Array<ArrayBuffer>; at: Uint32Array<ArrayBuffer> }
export const isParcel = (list: Piece[] | Parcel): list is Parcel => 'data' in list

const intro = 3
const each = 3
// How a field is kept: as it is, or as so many times the grain, a float or a short.
const plain = 0,
  real = 1,
  short = 2

const bitsFor = (most: number) => (most ? 32 - Math.clz32(most) : 0)
const float = new Float32Array(1),
  asWord = new Uint32Array(float.buffer)
const wordOf = (value: number) => ((float[0] = value), asWord[0])

// The fields of the piece at hand, six numbers each, and how many times the grain each one is.
const fields = new Float64Array(6 * 64)
let used = 0
let held: Int32Array[] = []
function add(word: number, shift: number, mode: number, base: number, bits: number, step: number) {
  if (!bits && !base) return
  const at = 6 * used++
  fields[at] = word
  fields[at + 1] = shift
  fields[at + 2] = mode
  fields[at + 3] = base
  fields[at + 4] = bits
  fields[at + 5] = step
}

/** Packs the pieces of a step. What does not fit its grain to the last bit is kept as it is. */
export function packUp(list: Piece[], { stride, grains }: Pick<Pieces, 'stride' | 'grains'>): Parcel {
  const at = new Uint32Array(list.length + 1)
  const words = stride / 4
  // Never much more than it was.
  const most = list.reduce(
    (sum, { rows, corner, mix }) =>
      sum +
      intro +
      4 * each * words +
      rows.length / 4 +
      Math.ceil(corner.length / 2) +
      2 +
      (mix ? 4 * 4 * each + mix.length : 0),
    0,
  )
  const data = new Uint32Array(most),
    whole = new Int32Array(data.buffer)
  let to = 0
  list.forEach(({ rows, corner, mix }, k) => {
    at[k] = to
    to = packOne(whole, to, rows, corner, words, grains, mix)
  })
  at[list.length] = to
  return { data: data.slice(0, to), at }
}

/** The grain that the number at this byte of a vertex is a multiple of. */
const grainOf = (grains: Pieces['grains'], byte: number, isReal: boolean) =>
  grains.find((g) => g.real === isReal && byte >= g.at && byte < g.at + (isReal ? 4 : 2) * g.size)

// Every `words`th number from the first one on, in grains. Says whether all are whole ones.
function reals(from: Float32Array, first: number, words: number, step: number, many: number) {
  const list = held[used]
  let least = 2 ** 24,
    most = -(2 ** 24)
  for (let v = 0, i = first; v < many; v++, i += words) {
    const one = from[i],
      times = Math.round(one / step)
    if (Math.fround(times * step) !== one || (one === 0 && 1 / one < 0)) return false
    if (times < least) least = times
    if (times > most) most = times
    list[v] = times
  }
  if (least <= -(2 ** 24) || most >= 2 ** 24) return false
  add(first, 0, real, least, bitsFor(most - least), step)
  return true
}
function shorts(from: Int16Array, first: number, words: number, step: number, many: number) {
  const list = held[used]
  let least = 2 ** 24,
    most = -(2 ** 24)
  for (let v = 0, i = first; v < many; v++, i += 2 * words) {
    const one = from[i],
      times = Math.round(one / step)
    if (times * step !== one) return false
    if (times < least) least = times
    if (times > most) most = times
    list[v] = times
  }
  add(first >> 1, 16 * (first & 1), short, least, bitsFor(most - least), step)
  return true
}
// The least and the most of a part of every `words`th word, in `ends`.
const ends = new Float64Array(2 * 7)
function range(
  from: Int32Array,
  first: number,
  words: number,
  many: number,
  shift: number,
  mask: number,
  k: number,
) {
  let least = 2 ** 32,
    most = 0
  for (let v = 0, i = first; v < many; v++, i += words) {
    const one = ((from[i] >>> shift) & mask) >>> 0
    if (one < least) least = one
    if (one > most) most = one
  }
  ends[2 * k] = least
  ends[2 * k + 1] = most
}
// A word as a whole, in halves or in four parts.
const ways = [
  [[0, 32]],
  [
    [0, 16],
    [16, 16],
  ],
  [
    [0, 8],
    [8, 8],
    [16, 8],
    [24, 8],
  ],
]
const maskOf = (bits: number) => (bits === 32 ? -1 : 2 ** bits - 1)
/** Fills `ends` for a word as a whole, for its halves and for its four parts, in one go. */
function allEnds(from: Int32Array, first: number, words: number, many: number) {
  // Whole words are held against each other with the first bit turned, as numbers with a sign
  // are far quicker.
  let a = 0x7fffffff,
    z = -0x80000000
  let a0 = 0xffff,
    z0 = 0,
    a1 = 0xffff,
    z1 = 0
  let p0 = 255,
    q0 = 0,
    p1 = 255,
    q1 = 0,
    p2 = 255,
    q2 = 0,
    p3 = 255,
    q3 = 0
  for (let v = 0, i = first; v < many; v++, i += words) {
    const one = from[i] | 0,
      turned = one ^ -0x80000000
    if (turned < a) a = turned
    if (turned > z) z = turned
    const low = one & 0xffff,
      high = one >>> 16
    if (low < a0) a0 = low
    if (low > z0) z0 = low
    if (high < a1) a1 = high
    if (high > z1) z1 = high
    const b0 = one & 255,
      b1 = low >>> 8,
      b2 = high & 255,
      b3 = high >>> 8
    if (b0 < p0) p0 = b0
    if (b0 > q0) q0 = b0
    if (b1 < p1) p1 = b1
    if (b1 > q1) q1 = b1
    if (b2 < p2) p2 = b2
    if (b2 > q2) q2 = b2
    if (b3 < p3) p3 = b3
    if (b3 > q3) q3 = b3
  }
  ends[0] = (a ^ -0x80000000) >>> 0
  ends[1] = (z ^ -0x80000000) >>> 0
  ends[2] = a0
  ends[3] = z0
  ends[4] = a1
  ends[5] = z1
  ends[6] = p0
  ends[7] = q0
  ends[8] = p1
  ends[9] = q1
  ends[10] = p2
  ends[11] = q2
  ends[12] = p3
  ends[13] = q3
}
function parted(from: Int32Array, first: number, words: number, many: number, word = first) {
  // Many words are the same in all vertices of a piece.
  const one = from[first] >>> 0
  let same = true
  for (let v = 1, i = first + words; same && v < many; v++, i += words) same = from[i] >>> 0 === one
  if (same) return add(word, 0, plain, one, 0, 1)
  allEnds(from, first, words, many)
  let best = 0,
    fewest = Infinity
  for (let way = 0, k = 0; way < 3; way++) {
    let bits = 0
    for (let n = 0; n < ways[way].length; n++, k++) {
      const own = bitsFor(ends[2 * k + 1] - ends[2 * k])
      if (own || ends[2 * k]) bits += own + 1
    }
    if (bits < fewest) {
      best = way
      fewest = bits
    }
  }
  for (let n = 0; n < ways[best].length; n++) {
    const k = 2 * (n + (best && 2 * best - 1))
    add(word, ways[best][n][0], plain, ends[k], bitsFor(ends[k + 1] - ends[k]), 1)
  }
}

// The same for a part of a word of every vertex, which is not kept in a list first.
function layPart(
  out: Int32Array,
  bit: number,
  wide: number,
  from: Int32Array,
  first: number,
  words: number,
  f: number,
  many: number,
) {
  const base = fields[f + 3] | 0,
    bits = fields[f + 4] | 0,
    part = fields[f + 1] | 0
  if (!bits) return
  // What stands above the part goes, as what is left has no more than so many bits.
  const next = f + 6 < 6 * used && fields[f + 6] === fields[f] ? fields[f + 7] : 32,
    mask = maskOf(next - part) | 0
  for (let v = 0, i = first; v < many; v++, i += words, bit += wide) {
    const value = (((from[i] >>> part) & mask) - base) | 0,
      to = bit >>> 5,
      shift = bit & 31
    out[to] |= value << shift
    if (shift + bits > 32) out[to + 1] |= value >>> (32 - shift)
  }
}
// Writes one field of every vertex, `wide` bits apart.
function lay(out: Int32Array, first: number, wide: number, list: Int32Array, f: number, many: number) {
  const base = fields[f + 3] | 0,
    bits = fields[f + 4] | 0
  if (!bits) return
  for (let v = 0, bit = first; v < many; v++, bit += wide) {
    const value = (list[v] - base) | 0,
      i = bit >>> 5,
      shift = bit & 31
    out[i] |= value << shift
    if (shift + bits > 32) out[i + 1] |= value >>> (32 - shift)
  }
}

// Corners come one after the other, so a word is written once it is full.
function layCorners(out: Int32Array, to: number, corner: Uint16Array, small: number) {
  let word = 0,
    shift = 0
  for (let c = 0; c < corner.length; c++) {
    const one = corner[c]
    word |= one << shift
    shift += small
    if (shift < 32) continue
    out[to++] = word
    shift -= 32
    word = shift ? one >>> (small - shift) : 0
  }
  if (shift) out[to] = word
}

function packOne(
  out: Int32Array,
  start: number,
  rows: Uint8Array,
  corner: Uint16Array,
  words: number,
  grains: Pieces['grains'],
  mix?: Uint32Array,
) {
  const many = rows.length / 4 / words
  const whole = new Int32Array(rows.buffer, rows.byteOffset, rows.length / 4),
    floats = new Float32Array(rows.buffer, rows.byteOffset, rows.length / 4),
    halves = new Int16Array(rows.buffer, rows.byteOffset, rows.length / 2)
  if (!held.length || held[0].length < many)
    held = Array.from({ length: 65 }, () => new Int32Array(2 * many))
  used = 0
  for (let w = 0; w < words; w++) {
    const grain = grainOf(grains, 4 * w, true)
    if (grain) {
      if (!reals(floats, w, words, grain.step, many)) parted(whole, w, words, many)
      continue
    }
    const two = [0, 1].map((half) => grainOf(grains, 4 * w + 2 * half, false))
    if (!two[0] && !two[1]) {
      parted(whole, w, words, many)
      continue
    }
    two.forEach((one, half) => {
      if (one && shorts(halves, 2 * w + half, words, one.step, many)) return
      range(whole, w, words, many, 16 * half, 0xffff, 0)
      add(w, 16 * half, plain, ends[0], bitsFor(ends[1] - ends[0]), 1)
    })
  }
  // The mixes come behind, as four more words of every vertex.
  const mixes = mix && new Int32Array(mix.buffer, mix.byteOffset, mix.length)
  if (mixes) for (let w = 0; w < 4; w++) parted(mixes, w, 4, many, words + w)
  let wide = 0
  let to = start + intro
  for (let f = 0; f < 6 * used; f += 6) {
    const bits = fields[f + 4]
    out[to++] = fields[f] | (fields[f + 1] << 5) | (fields[f + 2] << 10) | (bits << 12) | (wide << 18)
    out[to++] = fields[f + 3]
    out[to++] = wordOf(fields[f + 5])
    wide += bits
  }
  let largest = 0
  for (let c = 0; c < corner.length; c++) if (corner[c] > largest) largest = corner[c]
  const small = bitsFor(largest)
  out[start] = many | ((words + (mix ? 4 : 0)) << 16) | (mix ? 1 << 31 : 0)
  out[start + 1] = corner.length | (small << 16)
  out[start + 2] = wide | (used << 16)
  for (let f = 0, bit = 32 * to; f < 6 * used; bit += fields[f + 4], f += 6) {
    if (fields[f + 2] !== plain) lay(out, bit, wide, held[f / 6], f, many)
    else if (fields[f] < words) layPart(out, bit, wide, whole, fields[f], words, f, many)
    else layPart(out, bit, wide, mixes!, fields[f] - words, 4, f, many)
  }
  to += Math.ceil((many * wide) / 32)
  if (small) layCorners(out, to, corner, small)
  return to + Math.ceil((corner.length * small) / 32)
}

/** The same as the card does it: whole texels of vertices, then of corners, two in a word, then the mixes. */
export function unpacked({ data }: Parcel, from: number): Uint32Array<ArrayBuffer> {
  const many = data[from] & 0xffff,
    mixes = data[from] >>> 31,
    words = ((data[from] >>> 16) & 0x7fff) - 4 * mixes,
    corners = data[from + 1] & 0xffff,
    small = data[from + 1] >>> 16,
    wide = data[from + 2] & 0xffff,
    own = data[from + 2] >>> 16
  const behindAll = many * words + 4 * Math.ceil(corners / 8)
  const out = new Uint32Array(behindAll + 4 * many * mixes)
  const read = (bit: number, bits: number) => {
    if (!bits) return 0
    const i = bit >>> 5,
      shift = bit & 31
    let value = data[i] >>> shift
    if (shift + bits > 32) value |= data[i + 1] << (32 - shift)
    return bits === 32 ? value >>> 0 : (value & (2 ** bits - 1)) >>> 0
  }
  const first = 32 * (from + intro + each * own)
  for (let v = 0; v < many; v++)
    for (let f = 0; f < own; f++) {
      const [how, base, step] = data.subarray(from + intro + each * f)
      const one = (base + read(first + v * wide + (how >>> 18), (how >>> 12) & 63)) | 0
      const mode = (how >>> 10) & 3
      float[0] = 0
      const grain = ((asWord[0] = step), float[0])
      const value = mode === plain ? one : mode === real ? wordOf(one * grain) : (one * grain) & 0xffff
      const word = how & 31
      out[word < words ? v * words + word : behindAll + 4 * v + word - words] |=
        value << ((how >>> 5) & 31)
    }
  const behind = 32 * Math.ceil((first + many * wide) / 32)
  for (let c = 0; c < corners; c++)
    out[many * words + (c >> 1)] |= read(behind + c * small, small) << (16 * (c & 1))
  return out
}

const group = 64
const shader = /* wgsl */ `
struct Job { at:u32, to:u32, first:u32, corners:u32 }
@group(0) @binding(0) var<storage,read> data:array<u32>;
@group(0) @binding(1) var<storage,read> jobs:array<Job>;
@group(0) @binding(2) var store:texture_storage_2d<rgba32uint,write>;
fn bitsAt(bit:u32,bits:u32)->u32{
  if(bits==0u){ return 0u; }
  let i=bit>>5u; let shift=bit&31u;
  var value=data[i]>>shift;
  if(shift+bits>32u){ value|=data[i+1u]<<(32u-shift); }
  return select(value&((1u<<(bits&31u))-1u),value,bits==32u);
}
fn lay(at:u32,texel:vec4u){ textureStore(store,vec2u(at%${across}u,at/${across}u),texel); }
@compute @workgroup_size(${group}) fn main(@builtin(workgroup_id) own:vec3u,@builtin(local_invocation_index) k:u32){
  let job=jobs[own.x+own.y*${2 ** 15}u];
  let a=data[job.at]; let b=data[job.at+1u]; let c=data[job.at+2u];
  let many=a&0xffffu; let mixes=a>>31u; let all=(a>>16u)&0x7fffu; let words=all-4u*mixes; let corners=b&0xffffu; let small=b>>16u;
  let wide=c&0xffffu; let fields=c>>16u;
  let first=32u*(job.at+${intro}u+${each}u*fields);
  let i=job.first+k;
  if(job.corners==0u){
    if(i>=many){ return; }
    var out:array<u32,20>;
    for(var f=0u;f<fields;f++){
      let at=job.at+${intro}u+${each}u*f;
      let how=data[at];
      let one=data[at+1u]+bitsAt(first+i*wide+(how>>18u),(how>>12u)&63u);
      let mode=(how>>10u)&3u;
      var value=one;
      if(mode==${real}u){ value=bitcast<u32>(f32(bitcast<i32>(one))*bitcast<f32>(data[at+2u])); }
      if(mode==${short}u){ value=u32(bitcast<i32>(one)*i32(bitcast<f32>(data[at+2u])))&0xffffu; }
      out[how&31u]|=value<<((how>>5u)&31u);
    }
    for(var t=0u;t<all/4u;t++){
      let to=select(job.to+many*(words/4u)+(corners+7u)/8u+i,job.to+i*(words/4u)+t,t<words/4u);
      lay(to,vec4u(out[4u*t],out[4u*t+1u],out[4u*t+2u],out[4u*t+3u]));
    }
    return;
  }
  if(8u*i>=corners){ return; }
  let behind=32u*((first+many*wide+31u)/32u);
  var texel=vec4u(0u);
  for(var j=0u;j<8u;j++){
    let c=8u*i+j;
    if(c<corners){ texel[j>>1u]|=bitsAt(behind+c*small,small)<<(16u*(j&1u)); }
  }
  lay(job.to+many*(words/4u)+i,texel);
}`

/** Lays packed pieces out in a picture on the card. */
export type Layer = {
  waits(): boolean
  /** A packed piece goes to this texel and those behind it. */
  add(piece: Uint32Array, to: number): void
  /** Lays out all that was added, at once and in no order. */
  send(texture: WebGLTexture): void
  /** For tests: packs here what no worker has packed. */
  pack?: typeof packUp
}
export function layerOf(card: Pick<Card, 'device' | 'submit' | 'textureOf' | 'hands'>): Layer {
  const { device } = card
  const pipeline = device.createComputePipeline({
    label: 'pieces laid out',
    layout: 'auto',
    compute: { module: device.createShaderModule({ code: shader }), entryPoint: 'main' },
  })
  const listOf = (words: number) => {
    let numbers = new Uint32Array(words)
    let buffer: GPUBuffer | undefined
    return {
      used: 0,
      /** Room for so many more. */
      room(more: number) {
        if (this.used + more <= numbers.length) return numbers
        const longer = new Uint32Array(2 * (this.used + more))
        longer.set(numbers.subarray(0, this.used))
        return (numbers = longer)
      },
      send() {
        if (!buffer || buffer.size < 4 * this.used) {
          buffer?.destroy()
          buffer = device.createBuffer({
            size: 4 * numbers.length,
            usage: GPUBufferUsage.STORAGE | GPUBufferUsage.COPY_DST,
          })
          bound = undefined
        }
        device.queue.writeBuffer(buffer, 0, numbers, 0, this.used)
        this.used = 0
        return buffer
      },
    }
  }
  let bound: { texture: GPUTexture; group: GPUBindGroup } | undefined
  const data = listOf(2 ** 18),
    jobs = listOf(2 ** 12)
  return {
    waits: () => jobs.used > 0,
    add(piece, to) {
      const from = data.used
      data.room(piece.length).set(piece, from)
      data.used += piece.length
      const many = piece[0] & 0xffff,
        corners = piece[1] & 0xffff
      const list = (first: number, of: number) => {
        jobs.room(4).set([from, to, first, of], jobs.used)
        jobs.used += 4
      }
      for (let i = 0; i < many; i += group) list(i, 0)
      for (let i = 0; i < corners / 8; i += group) list(i, 1)
    },
    send(picture) {
      if (!jobs.used) return
      // What was drawn so far still reads what was there.
      card.submit()
      const texture = card.textureOf(picture)
      card.hands(4 * (data.used + jobs.used))
      // A pass has at most 65,535 groups one way. What is over in the last row does nothing.
      const wide = 2 ** 15
      if (jobs.used > 4 * wide)
        while (jobs.used % (4 * wide)) {
          jobs.room(4).set([0, 0, 65536, 0], jobs.used)
          jobs.used += 4
        }
      const many = jobs.used / 4
      const buffers = [data.send(), jobs.send()]
      if (bound?.texture !== texture)
        bound = {
          texture,
          group: device.createBindGroup({
            layout: pipeline.getBindGroupLayout(0),
            entries: [
              ...buffers.map((buffer, binding) => ({ binding, resource: { buffer } })),
              { binding: 2, resource: texture.createView() },
            ],
          }),
        }
      const encoder = device.createCommandEncoder()
      const pass = encoder.beginComputePass()
      pass.setPipeline(pipeline)
      pass.setBindGroup(0, bound.group)
      pass.dispatchWorkgroups(Math.min(many, wide), Math.ceil(many / wide))
      pass.end()
      device.queue.submit([encoder.finish()])
    },
  }
}
