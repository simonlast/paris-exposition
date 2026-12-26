import * as T from 'three'
import { roomIn } from './room.ts'
import { across } from './sheet.ts'
import { perFlat, perPatch, roundest, samplesIn, type Flats, type Sampled } from './samples.ts'

// What each copy of a shape has for itself on its surface, such as the light that falls on it: its
// coat. Copies share a shape and all its pieces, but a wall in the sun and one in the shade
// are not alike. So the shape says where its samples lie (samples.ts), and each copy has two words
// for each. What the words mean is up to the finish that reads them.
//
// Two words that stand for a whole patch of samples come first and stay (`dress`). Finer levels come and
// go with the distance: `lay` puts those of a neighbourhood on the card, `lift` takes them away.

/** A shape with samples. */
export type Coat = Sampled & {
  /** Hears by which number `dress`, `lay`, `turn` and `tear` know the copy with that matrix. */
  placed?(copy: number, matrix: ArrayLike<number>): void
}
/** Two words for each patch of a copy, which stand for all its samples. */
export type Dress = { copy: number; words: Uint32Array }
/** Samples of one level for some patches of a copy. */
export type Run = { copy: number; level: number; patches: ArrayLike<number> }

const width = 1024

// The flat faces of a copy have pictures, each cut in tiles of up to 64 x 64 spots. Neighbours share
// a row of spots, so what lies between two tiles is mixed from one. A coarser tile has every
// second spot of a finer one, and stands in for four of them until they come. Where something has a
// sharp edge, such as the sun, a tile also has a mask that is four times as fine.
// Most faces are far smaller than that, so tiles of a neighbourhood lie side by side in one page.
export const pageSize = 64
const step = pageSize - 1,
  fine = 4,
  abreast = across / pageSize,
  masksAbreast = across / (fine * pageSize)
// All of it is one texture with three layers, as a finish can only have so many.
const layers = 3
/** `one` and `two` have four bytes for each of 64 x 64 spots. */
export type Page = { one: Uint8Array; two: Uint8Array }
/** Which tile of a copy: the number of the face, how often it is halved, and column and row. */
export type Where = { face: number; level: number; x: number; y: number }
/** A tile, the page it lies in, and where. The same for its mask, in fours of quarter
 * spots. Four masks lie in one another, one in each channel, so theirs is four times the number of the place
 * and then the channel. */
export type Tile = Where & {
  copy: number
  page: number
  at: ArrayLike<number>
  mask?: number
  maskAt?: ArrayLike<number>
}
export const pagesAlong = (spots: number) => Math.max(1, Math.ceil(spots / step))

/** The coats of all copies in one room on the card, `bytes` large at most. */
export function coatsOf(renderer: T.WebGLRenderer, bytes: number, pages = 4096, masks = pages / 16) {
  const gl = renderer.getContext() as WebGL2RenderingContext
  const limit = Math.max(1, Math.floor(bytes / (8 * across)))
  const room = roomIn(limit)
  // Where the patches of each copy begin, by where its place is in the table of copies, and then the
  // pages and the frames of its faces. Nothing ever begins at nought.
  let places = new Int32Array(0)
  const begins = new T.ExternalTexture()
  const lists = new T.ExternalTexture()
  const pictures = new T.ExternalTexture()
  const uniforms = {
    joinedPages: { value: pictures as T.Texture },
    joinedCoats: { value: begins as T.Texture },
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
  // Has the card know where the coats of these copies begin.
  function tell(copies: number[]) {
    const most = copies.reduce((most, copy) => Math.max(most, copy), 0)
    const { state } = renderer
    let changed = [...new Set(copies.map((copy) => Math.floor(copy / 4 / width)))].sort((a, b) => a - b)
    if (most >= places.length) {
      const wider = new Int32Array(4 * width * Math.ceil((2 * (most + 4)) / (4 * width)))
      wider.set(places)
      places = wider
      if (begins.sourceTexture) gl.deleteTexture(begins.sourceTexture as WebGLTexture)
      const next = gl.createTexture()!
      state.bindTexture(gl.TEXTURE_2D, next)
      gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA32I, width, places.length / 4 / width)
      for (const side of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER])
        gl.texParameteri(gl.TEXTURE_2D, side, gl.NEAREST)
      begins.sourceTexture = next
      renderer.properties.remove(begins)
      changed = [...Array(places.length / 4 / width).keys()]
    }
    return () => {
      state.bindTexture(gl.TEXTURE_2D, begins.sourceTexture as WebGLTexture)
      state.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false)
      state.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false)
      state.pixelStorei(gl.UNPACK_ALIGNMENT, 4)
      // Rows that follow one another go together.
      for (let i = 0, from = 0; i < changed.length; i++) {
        if (changed[i + 1] === changed[i] + 1) continue
        const [first, high] = [changed[from], i + 1 - from]
        const list = places.subarray(4 * width * first, 4 * width * (first + high))
        gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, first, width, high, gl.RGBA_INTEGER, gl.INT, list)
        from = i + 1
      }
    }
  }
  tell([0])()
  grow(1)
  /** Puts a list on the card. Tells where it begins, or nothing if there is no room. */
  function put(list: Uint32Array) {
    const many = list.length / 2
    // The first place stands for nothing. Whoever gets it leaves it and takes another.
    const at = room.take(many) || room.take(many)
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
    // To the end of its first row, then whole rows, then what is left.
    const begin = Math.min(many, (across - (at % across)) % across),
      full = Math.floor((many - begin) / across),
      done = begin + full * across
    if (begin) send(0, begin, 1)
    if (full) send(begin, across, full)
    if (many > done) send(done, many - done, 1)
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
  {
    const high = Math.max(
      Math.ceil(pages / abreast) * pageSize,
      Math.ceil(masks / masksAbreast) * fine * pageSize,
    )
    const texture = gl.createTexture()!
    renderer.state.bindTexture(gl.TEXTURE_2D_ARRAY, texture)
    gl.texStorage3D(gl.TEXTURE_2D_ARRAY, 1, gl.RGBA8, across, high, layers)
    for (const side of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER])
      gl.texParameteri(gl.TEXTURE_2D_ARRAY, side, gl.LINEAR)
    pictures.sourceTexture = texture
  }
  const free = { pages: [...Array(pages).keys()].reverse(), masks: [...Array(masks).keys()].reverse() }
  function paint(layer: number, number: number, numbers: Uint8Array) {
    const along = layer === 2 ? masksAbreast : abreast
    const side = across / along
    const { state } = renderer
    state.bindTexture(gl.TEXTURE_2D_ARRAY, pictures.sourceTexture as WebGLTexture)
    state.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false)
    state.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false)
    state.pixelStorei(gl.UNPACK_ALIGNMENT, 4)
    const at = [(number % along) * side, Math.floor(number / along) * side, layer] as const
    gl.texSubImage3D(gl.TEXTURE_2D_ARRAY, 0, ...at, side, side, 1, gl.RGBA, gl.UNSIGNED_BYTE, numbers)
  }
  // For each face six texels: where its tiles begin and how many lie side by side, how large it is, and
  // what tells where a place of the shape lies in its picture. Then the tiles have a texel each.
  const perFace = 6
  type Face = { columns: number; rows: number; at: number; list: Uint32Array; held: Map<string, Tile> }
  type Faces = { at: number; many: number; known: Map<number, Face>; blocks: number[][] }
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
  function strip(copy: number) {
    const { at, table } = wearers.get(copy)!
    room.give(at, table.length / 2)
    const own = faces.get(copy)
    if (own) {
      room.give(own.at, perFace * own.many)
      for (const [at, many] of own.blocks) room.give(at, many)
    }
    wearers.delete(copy)
    faces.delete(copy)
    places.fill(0, 4 * (copy >> 2), 4 * (copy >> 2) + 4)
  }
  const nameOf = ({ level, x, y }: Where) => [level, x, y].join()
  // Has each of the finest tiles below this one read from the best that is there.
  function point({ columns, rows, at, list, held }: Face, { face, level, x, y }: Where) {
    const left = x << level,
      right = Math.min(columns, (x + 1) << level)
    for (let row = y << level; row < Math.min(rows, (y + 1) << level); row++) {
      for (let column = left; column < right; column++) {
        const i = 2 * (row * columns + column)
        list[i] = list[i + 1] = 0
        for (let l = 0; 1 << l < 2 * Math.max(columns, rows, 128); l++) {
          const found = held.get(nameOf({ face, level: l, x: column >> l, y: row >> l }))
          if (!found) continue
          const { page, at, mask, maskAt } = found
          list[i] = (page + 1) | (at[0] << 16) | (at[1] << 22) | (l << 28)
          if (mask !== undefined) list[i + 1] = (mask + 1) | (maskAt![0] << 16) | (maskAt![1] << 22)
          break
        }
      }
      send(
        at + row * columns + left,
        list.subarray(2 * (row * columns + left), 2 * (row * columns + right)),
      )
    }
  }
  return {
    uniforms,
    /** Bytes on the card. */
    size: () => 8 * across * rows + places.byteLength,
    /** Gives copies of a shape their coats. Those without room get none. */
    dress({ many: samples }: Sampled, those: Dress[]) {
      if (!those.length) return
      // For each patch where its samples lie and how fine they are, and then what stands for all.
      const patches = Math.ceil(samples / perPatch)
      const told = tell(those.map(({ copy }) => 4 * (copy >> 2)))
      // As many at once as fit in a row, and each begins where it can be given back alone.
      const each = room.size(2 * patches)
      const abreast = Math.max(1, Math.floor(across / each))
      for (let from = 0; from < those.length; from += abreast) {
        const some = those.slice(from, from + abreast)
        const all = new Uint32Array(2 * each * some.length)
        some.forEach(({ words }, k) => {
          for (let i = 0; i < patches; i++)
            all.set(words.subarray(2 * i, 2 * i + 2), 2 * each * k + 4 * i + 2)
        })
        for (const { copy } of some) if (wearers.has(copy)) strip(copy)
        const begin = put(all)
        if (begin === undefined) continue
        some.forEach(({ copy }, k) => {
          const at = begin + each * k
          const table = all.subarray(2 * each * k, 2 * each * k + 4 * patches)
          places[4 * (copy >> 2)] = at
          wearers.set(copy, { many: samples, at, table, finer: new Map() })
        })
      }
      told()
    },
    /** Whether it has one. */
    dressed: (copy: number) => wearers.has(copy),
    /** Takes all of that away. */
    undress(copy: number) {
      if (!wearers.has(copy)) return
      strip(copy)
      tell([4 * (copy >> 2)])()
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
    /** Tells some faces of a copy. Those it knows already stay as they are. */
    face(copy: number, many: number, { ids, numbers }: Flats) {
      let own = faces.get(copy)
      if (!own) {
        if (!wearers.has(copy)) return
        const at = put(new Uint32Array(2 * perFace * many))
        if (at === undefined) return
        faces.set(copy, (own = { at, many, known: new Map(), blocks: [] }))
        places[4 * (copy >> 2) + 2] = at
        tell([4 * (copy >> 2)])()
      }
      const anew = Array.from(ids, (id, i) => [id, i]).filter(([id]) => !own.known.has(id))
      const sizes = anew.map(([, i]) => [12, 13].map((k) => pagesAlong(numbers[perFlat * i + k])))
      const all = sizes.reduce((sum, [columns, rows]) => sum + columns * rows, 0)
      const block = all ? put(new Uint32Array(2 * all)) : undefined
      if (block === undefined) return
      own.blocks.push([block, all])
      let at = block
      anew.forEach(([id, i], n) => {
        const [columns, rows] = sizes[n]
        const list = new Uint32Array(2 * columns * rows)
        own.known.set(id, { columns, rows, at, list, held: new Map() })
        const head = new Uint32Array(2 * perFace)
        const told = numbers.subarray(perFlat * i, perFlat * (i + 1))
        // A ring says so in the last bit.
        const ring = told[3] === 1 && !told[0] && !told[1] && !told[2]
        head.set([at, (columns | (rows << 16) | (+ring << 31)) >>> 0])
        const floats = new Float32Array(head.buffer)
        floats.set([told[12], told[13], ...told.subarray(4, 12)], 2)
        send(own.at + perFace * id, head)
        at += columns * rows
      })
    },
    /** Puts a page on the card. Tells its number, or nothing if there is no room. */
    page({ one, two }: Page) {
      const page = free.pages.pop()
      if (page === undefined) return
      paint(0, page, one)
      paint(1, page, two)
      return page
    },
    /** The same for 256 x 256 quarter spots with four masks in one another. */
    mask(numbers: Uint8Array) {
      const mask = free.masks.pop()
      if (mask !== undefined) paint(2, mask, numbers)
      return mask
    },
    /** Shows tiles of pages that are there. */
    turn(tiles: Tile[]) {
      for (const tile of tiles) {
        const face = faces.get(tile.copy)?.known.get(tile.face)
        if (!face) continue
        face.held.set(nameOf(tile), tile)
        point(face, tile)
      }
    },
    /** Takes tiles away, and the pages and masks they lay in. What is coarser takes their place. */
    tear(tiles: Tile[], pages: number[], masks: number[]) {
      for (const tile of tiles) {
        const face = faces.get(tile.copy)?.known.get(tile.face)
        if (face?.held.get(nameOf(tile)) !== tile) continue
        face.held.delete(nameOf(tile))
        point(face, tile)
      }
      free.pages.push(...pages)
      free.masks.push(...masks)
    },
    end() {
      gl.deleteTexture(pictures.sourceTexture as WebGLTexture)
      gl.deleteTexture(lists.sourceTexture as WebGLTexture)
      gl.deleteTexture(begins.sourceTexture as WebGLTexture)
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
  // The face with a picture that the corner lies on, and how far round, from 0 to 1.
  int joinedFace=-1;
  float joinedRound=0.;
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
      joinedFace=coat.z+6*int(words.w&262143u);
      joinedRound=float(words.w>>18)/${roundest}.;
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
  // The third number is another way to say the first for a ring, without a leap where that has one.
  vec3 joinedSpot(vec3 at){
    if(joinedFace<0) return vec3(0.);
    float wide=uintBitsToFloat(joinedWords(joinedFace+1).x);
    vec2 spot=vec2(dot(joinedNumbers(joinedFace+2),vec4(at,1.)),dot(joinedNumbers(joinedFace+4),vec4(at,1.)));
    spot.x+=joinedRound*wide;
    return vec3(spot,(fract(joinedRound+.5)-.5)*wide);
  }
`

/**
 * For the finish itself. `joinedPage` reads the picture of a face at a spot. The mask is below nought
 * if there is none, and `wide` tells how many dots of the screen one dot of it covers.
 */
export const pageGLSL = `
  #define JOINED_PAGES
  uniform highp usampler2D joinedLists;
  uniform highp sampler2DArray joinedPages;
  uvec2 joinedList(int at){ return texelFetch(joinedLists,ivec2(at&${across - 1},at/${across}),0).rg; }
  bool joinedPage(int face,vec3 at,out vec4 one,out vec4 two,out float mask,out float wide){
    one=two=vec4(0.);
    wide=0.;
    mask=-1.;
    uvec2 head=joinedList(face);
    if(head.x==0u) return false;
    ivec2 many=ivec2(head.y&65535u,(head.y>>16)&32767u);
    vec2 size=uintBitsToFloat(joinedList(face+1)),spot=at.xy;
    // A triangle that crosses the cut of a ring leaps in one way of saying it, and not in the other.
    float leap=fwidth(at.x),other=fwidth(at.z);
    vec2 across=dFdx(at.xy),down=dFdy(at.xy);
    if(head.y>>31>0u&&other<.99*leap) spot.x=at.z<0. ? at.z+size.x : at.z;
    spot=clamp(spot,vec2(0.),size);
    ivec2 tile=clamp(ivec2(floor(spot/${step}.)),ivec2(0),many-1);
    uvec2 found=joinedList(int(head.x)+tile.y*many.x+tile.x);
    if(found.x==0u) return false;
    int level=int(found.x>>28),number=int(found.x&65535u)-1;
    vec2 inside=clamp(spot/float(1<<level)-vec2(tile>>level)*${step}.,0.,${step}.);
    vec2 place=vec2((found.x>>16)&63u,(found.x>>22)&63u)+.5+inside;
    place=(vec2(number%${abreast},number/${abreast})*${pageSize}.+place)/vec2(textureSize(joinedPages,0).xy);
    one=textureLod(joinedPages,vec3(place,0.),0.);
    two=textureLod(joinedPages,vec3(place,1.),0.);
    if(found.y>0u){
      wide=float(1<<level)/(${fine}.*max(1e-6,min(length(across),length(down))));
      number=int(found.y&65535u)-1;
      vec2 last=min(vec2(${step}.),ceil(size/float(1<<level))-vec2(tile>>level)*${step}.);
      // A dot of the mask stands for a quarter of the way between two spots, and lies in its middle.
      place=vec2((found.y>>16)&63u,(found.y>>22)&63u)*${fine}.+clamp(inside*${fine}.,vec2(.5),last*${fine}.-.5);
      int four=number>>2;
      place=(vec2(four%${masksAbreast},four/${masksAbreast})*${fine * pageSize}.+place)/vec2(textureSize(joinedPages,0).xy);
      mask=textureLod(joinedPages,vec3(place,2.),0.)[number&3];
    }
    return true;
  }
`
