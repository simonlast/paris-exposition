import * as T from 'three'
import { roomIn } from './room.ts'
import { across } from './sheet.ts'
import { perFlat, perPatch, samplesIn, type Flats, type Sampled } from './samples.ts'

// What each copy of a shape has for itself on its surface, such as the light that falls on it: its
// coat. Copies share a shape and all its pieces, but a wall in the sun and one in the shade
// are not alike. So the shape says where its samples lie (samples.ts), and each copy has two words
// for each. What the words mean is up to the finish that reads them.
//
// Two words that stand for a whole patch of samples are there from the start. Finer levels come and
// go with the distance: `lay` puts those of a neighbourhood on the card, `lift` takes them away.

/** A shape with samples. Tells what a copy with that matrix has, or nothing. */
export type Coat = Sampled & {
  of(matrix: ArrayLike<number>): Dress | undefined
  /** Hears by which number `lay`, `turn` and `tear` know the copy that got this. */
  placed?(copy: number, dress: Dress): void
}
/** Two words for each patch of a copy, which stand for all its samples. */
export type Dress = { words: Uint32Array }
/** Samples of one level for some patches of a copy. */
export type Run = { copy: number; level: number; patches: ArrayLike<number> }

const width = 1024

// The large flat faces of a copy have pictures, each cut in pages of 64 x 64 spots. Neighbours share
// a row of spots, so what lies between two pages is mixed from one. A coarser page has every
// second spot of a finer one, and stands in for four of them until they come. Where something has a
// sharp edge, such as the sun, a page also has a mask that is four times as fine.
export const pageSize = 64
const step = pageSize - 1,
  fine = 4,
  abreast = across / pageSize,
  masksAbreast = across / (fine * pageSize)
/** `one` and `two` have four bytes for each spot, and `mask` one for each quarter of a spot. */
export type Page = { one: Uint8Array; two: Uint8Array; mask?: Uint8Array }
/** Which page of a copy: the number of the face, how often it is halved, and column and row. */
export type Where = { face: number; level: number; x: number; y: number }
export const pagesAlong = (spots: number) => Math.max(1, Math.ceil(spots / step))

/** The coats of all copies in one room on the card, `bytes` large at most. */
export function coatsOf(renderer: T.WebGLRenderer, bytes: number, pages = 4096, masks = 512) {
  const gl = renderer.getContext() as WebGL2RenderingContext
  const limit = Math.max(1, Math.floor(bytes / (8 * across)))
  const room = roomIn(limit)
  // Where the patches of each copy begin, by where its place is in the table of copies, and then the
  // pages and the frames of its faces. Nothing ever begins at nought.
  let places = new Int32Array(4 * width)
  const placed = () => {
    const texture = new T.DataTexture(places, width, places.length / 4 / width)
    texture.format = T.RGBAIntegerFormat
    texture.type = T.IntType
    texture.internalFormat = 'RGBA32I'
    texture.needsUpdate = true
    return texture
  }
  const lists = new T.ExternalTexture()
  const pictures = [0, 1, 2].map(() => new T.ExternalTexture())
  const uniforms = {
    joinedPagesOne: { value: pictures[0] as T.Texture },
    joinedPagesTwo: { value: pictures[1] as T.Texture },
    joinedMasks: { value: pictures[2] as T.Texture },
    joinedCoats: { value: placed() },
    joinedLists: { value: lists as T.Texture },
  }
  let rows = 0
  const make = (high: number) => {
    const next = gl.createTexture()!
    renderer.state.bindTexture(gl.TEXTURE_2D, next)
    gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RG32UI, across, high)
    for (const side of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER])
      gl.texParameteri(gl.TEXTURE_2D, side, gl.NEAREST)
    return next
  }
  function grow(to: number) {
    const old = lists.sourceTexture as WebGLTexture | null
    const next = make(to)
    if (old) {
      const frame = gl.createFramebuffer()
      const last = gl.getParameter(gl.READ_FRAMEBUFFER_BINDING)
      gl.bindFramebuffer(gl.READ_FRAMEBUFFER, frame)
      gl.framebufferTexture2D(gl.READ_FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, old, 0)
      gl.copyTexSubImage2D(gl.TEXTURE_2D, 0, 0, 0, 0, 0, across, rows)
      gl.bindFramebuffer(gl.READ_FRAMEBUFFER, last)
      gl.deleteFramebuffer(frame)
      gl.deleteTexture(old)
    }
    lists.sourceTexture = next
    renderer.properties.remove(lists)
    rows = to
  }
  grow(1)
  const first = room.take(1)
  if (first !== 0) throw Error('The first place must be the one that stands for nothing')
  /** Puts a list on the card. Tells where it begins, or nothing if there is no room. */
  function put(list: Uint32Array) {
    const many = list.length / 2
    const at = room.take(many)
    if (at === undefined) return
    if (room.rows() > rows) grow(Math.min(limit, Math.max(room.rows(), 2 * rows)))
    const { state } = renderer
    state.bindTexture(gl.TEXTURE_2D, lists.sourceTexture as WebGLTexture)
    state.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false)
    state.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false)
    state.pixelStorei(gl.UNPACK_ALIGNMENT, 4)
    const send = (from: number, wide: number, high: number) =>
      gl.texSubImage2D(
        gl.TEXTURE_2D,
        0,
        (at + from) % across,
        Math.floor((at + from) / across),
        wide,
        high,
        gl.RG_INTEGER,
        gl.UNSIGNED_INT,
        list,
        2 * from,
      )
    const full = Math.floor(many / across)
    if (full) send(0, across, full)
    if (many > full * across) send(full * across, many - full * across, 1)
    return at
  }
  // Sends a few of the entries of a list again.
  function send(at: number, list: Uint32Array) {
    renderer.state.bindTexture(gl.TEXTURE_2D, lists.sourceTexture as WebGLTexture)
    for (let i = 0; i < list.length / 2;) {
      const x = (at + i) % across
      const many = Math.min(list.length / 2 - i, across - x)
      const y = Math.floor((at + i) / across)
      gl.texSubImage2D(gl.TEXTURE_2D, 0, x, y, many, 1, gl.RG_INTEGER, gl.UNSIGNED_INT, list, 2 * i)
      i += many
    }
  }
  const kinds = [
    [abreast, pages, gl.RGBA8],
    [abreast, pages, gl.RGBA8],
    [masksAbreast, masks, gl.R8],
  ]
  pictures.forEach((picture, k) => {
    const [along, many, kind] = kinds[k]
    const texture = gl.createTexture()!
    renderer.state.bindTexture(gl.TEXTURE_2D, texture)
    gl.texStorage2D(gl.TEXTURE_2D, 1, kind, across, Math.ceil(many / along) * (across / along))
    for (const side of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER])
      gl.texParameteri(gl.TEXTURE_2D, side, gl.LINEAR)
    picture.sourceTexture = texture
  })
  const free = { pages: [...Array(pages).keys()].reverse(), masks: [...Array(masks).keys()].reverse() }
  function paint(k: number, number: number, numbers: Uint8Array) {
    const [along] = kinds[k]
    const side = across / along
    renderer.state.bindTexture(gl.TEXTURE_2D, pictures[k].sourceTexture as WebGLTexture)
    renderer.state.pixelStorei(gl.UNPACK_ALIGNMENT, 1)
    gl.texSubImage2D(
      gl.TEXTURE_2D,
      0,
      (number % along) * side,
      Math.floor(number / along) * side,
      side,
      side,
      k === 2 ? gl.RED : gl.RGBA,
      gl.UNSIGNED_BYTE,
      numbers,
    )
    renderer.state.pixelStorei(gl.UNPACK_ALIGNMENT, 4)
  }
  // Where the frames of the faces of a shape are, once for all its copies.
  const framed = new Map<Flats, number>()
  function frame(flats: Flats) {
    const many = flats.length / perFlat
    const list = new Float32Array(8 * many)
    for (let i = 0; i < many; i++) list.set(flats.subarray(perFlat * i + 4, perFlat * i + 12), 8 * i)
    const at = put(new Uint32Array(list.buffer))
    if (at !== undefined) framed.set(flats, at)
    return at
  }
  type Held = { page: number; mask: number }
  type Faces = {
    columns: Uint32Array
    rows: Uint32Array
    /** Where the pages of each face begin in the list, which holds two words a page. */
    from: Uint32Array
    list: Uint32Array
    at: number
    held: Map<string, Held>
  }
  const faces = new Map<number, Faces>()
  type Wearer = {
    many: number
    at: number
    table: Uint32Array
    finer: Map<number, { number: number; level: number; at: number }[]>
  }
  const wearers = new Map<number, Wearer>()
  const laid = new Map<number, { runs: Run[]; at: number; many: number }>()
  let numbers = 1
  // Has these patches read from the finest samples that are there.
  function show({ at, table, finer }: Wearer, patches: ArrayLike<number>) {
    for (let i = 0; i < patches.length;) {
      const first = patches[i]
      let last = first
      do {
        last = patches[i++]
        let best: { level: number; at: number } | undefined
        for (const one of finer.get(last) ?? []) if (!best || one.level < best.level) best = one
        table[4 * last] = best ? best.at | (best.level << 28) : 0
      } while (patches[i] === last + 1)
      send(at + 2 * first, table.subarray(4 * first, 4 * (last + 1)))
    }
  }
  const nameOf = ({ face, level, x, y }: Where) => [face, level, x, y].join()
  // Has each of the finest pages below this one read from the best that is there.
  function point(all: Faces, { face, level, x, y }: Where) {
    const columns = all.columns[face],
      rows = all.rows[face]
    const left = x << level,
      right = Math.min(columns, (x + 1) << level)
    for (let row = y << level; row < Math.min(rows, (y + 1) << level); row++) {
      const begin = all.from[face] + row * columns
      for (let column = left; column < right; column++) {
        const i = 2 * (begin + column)
        all.list[i] = all.list[i + 1] = 0
        for (let l = 0; 1 << l < 2 * Math.max(columns, rows); l++) {
          const found = all.held.get(nameOf({ face, level: l, x: column >> l, y: row >> l }))
          if (!found) continue
          all.list[i] = (found.page + 1) | (l << 24)
          all.list[i + 1] = found.mask + 1
          break
        }
      }
      send(all.at + begin + left, all.list.subarray(2 * (begin + left), 2 * (begin + right)))
    }
  }
  /** Takes a page away. What is coarser takes its place. */
  function tear(texel: number, where: Where) {
    const all = faces.get(texel)
    const found = all?.held.get(nameOf(where))
    if (!found) return
    all!.held.delete(nameOf(where))
    free.pages.push(found.page)
    if (found.mask >= 0) free.masks.push(found.mask)
    point(all!, where)
  }
  return {
    uniforms,
    /** Bytes on the card. */
    size: () => 8 * across * rows + places.byteLength,
    /** Gives the copy whose place begins at this texel of the table its coat, if there is room. */
    dress(texel: number, { many: samples, flats }: Sampled, { words }: Dress) {
      const to = 4 * (texel >> 2)
      if (to >= places.length) {
        const wider = new Int32Array(4 * width * Math.ceil((2 * (to + 4)) / (4 * width)))
        wider.set(places)
        places = wider
        uniforms.joinedCoats.value.dispose()
        uniforms.joinedCoats.value = placed()
      }
      // For each patch where its samples lie and how fine they are, and then what stands for all.
      const patches = Math.ceil(samples / perPatch)
      const table = new Uint32Array(4 * patches)
      for (let i = 0; i < patches; i++) table.set(words.subarray(2 * i, 2 * i + 2), 4 * i + 2)
      const begin = put(table)
      if (begin === undefined) return false
      places[to] = begin
      wearers.set(texel, { many: samples, at: begin, table, finer: new Map() })
      const many = flats ? flats.length / perFlat : 0
      const frames = many ? (framed.get(flats!) ?? frame(flats!)) : undefined
      if (frames !== undefined) {
        const [columns, rows] = [12, 13].map((k) =>
          Uint32Array.from({ length: many }, (_, i) => pagesAlong(flats![perFlat * i + k])),
        )
        const from = new Uint32Array(many)
        let all = many
        for (let i = 0; i < many; i++) {
          from[i] = all
          all += columns[i] * rows[i]
        }
        // First where the pages of each face begin and how many lie side by side, then the pages.
        const list = new Uint32Array(2 * all)
        for (let i = 0; i < many; i++) list.set([from[i] - i, columns[i] | (rows[i] << 16)], 2 * i)
        const at = put(list)
        if (at !== undefined) {
          places[to + 2] = at
          places[to + 3] = frames
          faces.set(texel, { columns, rows, from, list, at, held: new Map() })
        }
      }
      uniforms.joinedCoats.value.needsUpdate = true
      return true
    },
    /** Takes all of that away. */
    undress(texel: number) {
      const to = 4 * (texel >> 2)
      const wearer = wearers.get(texel)
      if (!wearer) return
      const own = faces.get(texel)
      for (const name of own?.held.keys() ?? []) {
        const [face, level, x, y] = name.split(',').map(Number)
        tear(texel, { face, level, x, y })
      }
      room.give(wearer.at, wearer.table.length / 2)
      if (own) room.give(own.at, own.list.length / 2)
      wearers.delete(texel)
      faces.delete(texel)
      places.fill(0, to, to + 4)
      uniforms.joinedCoats.value.needsUpdate = true
    },
    /**
     * Puts finer samples on the card, two words for each, patch by patch. Tells by which number
     * `lift` knows them, or nothing if there is no room.
     */
    lay(runs: Run[], words: Uint32Array) {
      const at = put(words)
      if (at === undefined) return
      const number = numbers++
      let from = at
      for (const { copy, level, patches } of runs) {
        const wearer = wearers.get(copy)!
        for (let i = 0; i < patches.length; i++) {
          const some = wearer.finer.get(patches[i]) ?? []
          wearer.finer.set(patches[i], [...some, { number, level, at: from }])
          from += samplesIn(wearer.many, patches[i], level)
        }
        show(wearer, patches)
      }
      laid.set(number, { runs, at, many: words.length / 2 })
      return number
    },
    /** Takes them away. What is coarser takes their place. */
    lift(number: number) {
      const { runs, at, many } = laid.get(number)!
      laid.delete(number)
      for (const { copy, patches } of runs) {
        const wearer = wearers.get(copy)
        if (!wearer) continue
        for (let i = 0; i < patches.length; i++) {
          const rest = (wearer.finer.get(patches[i]) ?? []).filter((one) => one.number !== number)
          if (rest.length) wearer.finer.set(patches[i], rest)
          else wearer.finer.delete(patches[i])
        }
        show(wearer, patches)
      }
      room.give(at, many)
    },
    /** Puts a page of a copy on the card. Tells whether there was room for it. */
    turn(texel: number, where: Where, { one, two, mask }: Page) {
      const all = faces.get(texel)
      if (!all || !free.pages.length || (mask && !free.masks.length)) return false
      const page = free.pages.pop()!,
        own = mask ? free.masks.pop()! : -1
      paint(0, page, one)
      paint(1, page, two)
      if (mask) paint(2, own, mask)
      tear(texel, where)
      all.held.set(nameOf(where), { page, mask: own })
      point(all, where)
      return true
    },
    tear,
    end() {
      for (const picture of pictures) gl.deleteTexture(picture.sourceTexture as WebGLTexture)
      gl.deleteTexture(lists.sourceTexture as WebGLTexture)
      uniforms.joinedCoats.value.dispose()
    },
  }
}
export type Coats = ReturnType<typeof coatsOf>

/**
 * For the vertex shader of a finish. `joinedSamples` gives the words of three samples and how much
 * each counts, or says that this copy has no coat, or not yet.
 */
export const coatGLSL = `
  #define JOINED_SAMPLES
  uniform highp isampler2D joinedCoats;
  uniform highp usampler2D joinedLists;
  // Where the place of the copy is in the table, and what its corner mixes. Below nought: nothing.
  int joinedCopy=0,joinedMixed=-1;
  // The flat face that the corner lies on, and where its frame is.
  int joinedFace=-1,joinedFrame=0;
  uvec2 joinedWords(int at){ return texelFetch(joinedLists,ivec2(at&${across - 1},at/${across}),0).rg; }
  // The patch that was asked for last, and where its samples lie.
  int joinedPatch=-1;
  uint joinedLies=0u;
  uvec2 joinedSample(int from,int which){
    int entry=from+2*(which>>${Math.log2(perPatch)});
    if(entry!=joinedPatch){ joinedPatch=entry;joinedLies=joinedWords(entry).x; }
    if(joinedLies==0u) return joinedWords(entry+1);
    return joinedWords(int(joinedLies&268435455u)+((which&${perPatch - 1})>>int(2u*(joinedLies>>28))));
  }
  bool joinedSamples(out uvec2 a,out uvec2 b,out uvec2 c,out vec3 share){
    a=b=c=uvec2(0u);
    share=vec3(1.,0.,0.);
    if(joinedMixed<0) return false;
    uvec4 words=texelFetch(joinedCorners,ivec2(joinedMixed&${across - 1},joinedMixed/${across}),0);
    uint kind=words.x>>30;
    if(kind!=1u&&kind!=2u) return false;
    int copy=joinedCopy>>2;
    ivec4 coat=texelFetch(joinedCoats,ivec2(copy&${width - 1},copy>>10),0);
    if(coat.x<=0) return false;
    if(kind==2u&&coat.z>0){
      joinedFace=coat.z+int(words.w);
      joinedFrame=coat.w+4*int(words.w);
    }
    share.yz=vec2((words.x>>24)&63u,(words.y>>24)&63u)/63.;
    share.x=1.-share.y-share.z;
    a=joinedSample(coat.x,int(words.x&16777215u));
    b=joinedSample(coat.x,int(words.y&16777215u));
    c=joinedSample(coat.x,int(words.z&16777215u));
    return true;
  }
  // Where a corner lies in the picture of its face, once \`joinedSamples\` was asked.
  vec4 joinedNumbers(int at){ return uintBitsToFloat(uvec4(joinedWords(at),joinedWords(at+1))); }
  vec2 joinedSpot(vec3 at){
    if(joinedFace<0) return vec2(0.);
    return vec2(dot(joinedNumbers(joinedFrame),vec4(at,1.)),dot(joinedNumbers(joinedFrame+2),vec4(at,1.)));
  }
`

/**
 * For the finish itself. `joinedPage` reads the picture of a face at a spot. The mask is below nought
 * if there is none.
 */
export const pageGLSL = `
  #define JOINED_PAGES
  uniform highp usampler2D joinedLists;
  uniform highp sampler2D joinedPagesOne;
  uniform highp sampler2D joinedPagesTwo;
  uniform highp sampler2D joinedMasks;
  bool joinedPage(int face,vec2 spot,out vec4 one,out vec4 two,out float mask){
    one=two=vec4(0.);
    mask=-1.;
    uvec2 head=texelFetch(joinedLists,ivec2(face&${across - 1},face/${across}),0).rg;
    ivec2 many=ivec2(head.y&65535u,head.y>>16);
    ivec2 page=clamp(ivec2(floor(spot/${step}.)),ivec2(0),many-1);
    int at=face+int(head.x)+page.y*many.x+page.x;
    uvec2 found=texelFetch(joinedLists,ivec2(at&${across - 1},at/${across}),0).rg;
    if(found.x==0u) return false;
    int level=int(found.x>>24),number=int(found.x&16777215u)-1;
    vec2 inside=clamp(spot/float(1<<level)-vec2(page>>level)*${step}.,0.,${step}.);
    vec2 from=(vec2(number%${abreast},number/${abreast})*${pageSize}.+.5+inside)/vec2(textureSize(joinedPagesOne,0));
    one=textureLod(joinedPagesOne,from,0.);
    two=textureLod(joinedPagesTwo,from,0.);
    if(found.y>0u){
      number=int(found.y)-1;
      // Its dots lie in the middle of quarters of the way between two spots.
      vec2 dots=clamp(inside*${((fine * pageSize - 1) / step).toFixed(6)}+.5,.5,${fine * pageSize}.-.5);
      mask=textureLod(joinedMasks,(vec2(number%${masksAbreast},number/${masksAbreast})*${fine * pageSize}.+dots)/vec2(textureSize(joinedMasks,0)),0.).r;
    }
    return true;
  }
`
