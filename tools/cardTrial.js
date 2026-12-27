// The same field of plants chosen and drawn in two ways: by Marquetry, which chooses
// pieces on the processor and draws with WebGL, and with WebGPU, where the card itself
// looks at every piece, writes one list of corners and draws that. See cardTrial.mjs.
import * as T from 'three'
import { nursery, raisePlants } from '/src/plants/bedding.ts'
import { aim, inView, placedAt } from '/src/marquetry/aim.ts'
import { readPiece, readPieces, ready, together } from '/src/marquetry/file.ts'
import { listsOf, own, slotTable } from '/src/marquetry/lists.ts'
import { prepare } from '/src/marquetry/ready.ts'
import { cutShape } from '/src/marquetry/shape.ts'
import { across } from '/src/marquetry/sheet.ts'
import { storeOf } from '/src/marquetry/store.ts'

const wide = 1920,
  high = 1200
const lit = 'max(dot(n,normalize(vec3(.4,.8,.45))),0.)*.8+.2'

export async function field(kinds) {
  await ready
  const shapes = [],
    copies = []
  let seed = 7
  const rnd = () => ((seed = (Math.imul(seed, 48271) >>> 0) % 2147483647), seed / 2147483647)
  for (const [kind, many, apart] of kinds) {
    const [g] = raisePlants(
      nursery.findIndex((x) => x.kind === kind && x.form === 0),
      nursery.length,
    )
    // Words of a vertex: place 0 to 2, direction 4.
    const { job } = prepare(g)
    const { head, body } = await cutShape(job)
    g.computeBoundingBox()
    const shape = shapes.push({ kind, head, body, box: g.boundingBox, whole: g.index.count / 3 }) - 1
    for (let i = 0; i < many; i++)
      copies.push({
        shape,
        place: new T.Matrix4().compose(
          new T.Vector3((rnd() - 0.5) * apart, 0, (rnd() - 0.5) * apart),
          new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 1, 0), rnd() * 6.283),
          new T.Vector3().setScalar(0.8 + 0.4 * rnd()),
        ),
      })
  }
  return { shapes, copies }
}

async function onProcessor({ shapes, copies }) {
  const canvas = new OffscreenCanvas(wide, high)
  const renderer = new T.WebGLRenderer({ canvas, antialias: false })
  const gl = renderer.getContext()
  const store = storeOf(renderer, 15, 1024 * 2 ** 20)
  const slots = slotTable(renderer, 14)
  const lists = listsOf(gl, slots, store)
  const there = []
  for (const { head, body } of shapes)
    there.push(await store.add(head.slice(), (from, to) => body.subarray(from, to)))
  const rows = new Float32Array(16 * (copies.length + 1))
  const placed = copies.map(({ shape, place }, i) => {
    const m = place.elements
    for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) rows[16 * (i + 1) + 4 * r + c] = m[4 * c + r]
    return placedAt(place, there[shape], 4 * (i + 1), shapes[shape].box.clone().applyMatrix4(place))
  })
  const tall = Math.ceil(rows.length / 4096)
  const data = new Float32Array(4096 * tall)
  data.set(rows)
  const table = gl.createTexture()
  // Through three, which remembers what is bound.
  const bindPlaces = () => {
    renderer.state.activeTexture(gl.TEXTURE13)
    renderer.state.bindTexture(gl.TEXTURE_2D, table, gl.TEXTURE13)
  }
  bindPlaces()
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, 1024, tall, 0, gl.RGBA, gl.FLOAT, data)
  for (const side of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER])
    gl.texParameteri(gl.TEXTURE_2D, side, gl.NEAREST)
  const program = gl.createProgram()
  for (const [type, text] of [
    [
      gl.VERTEX_SHADER,
      `#version 300 es
      precision highp float; precision highp int;
      uniform highp usampler2D corners; uniform highp sampler2D slots,places; uniform mat4 view;
      out vec3 normal;
      vec4 row(int i){return texelFetch(places,ivec2(i&1023,i>>10),0);}
      uvec4 word(int i){return texelFetch(corners,ivec2(i&${across - 1},i/${across}),0);}
      void main(){
        int slot=gl_VertexID>>${own};
        vec4 held=texelFetch(slots,ivec2(slot&1023,slot>>10),0);
        if(held.x==0.){gl_Position=vec4(2.,2.,2.,1.);return;}
        int at=4*int(held.y)+2*(gl_VertexID&${(1 << own) - 1}),b=int(held.x);
        uvec4 p=word(at),q=word(at+1);
        vec4 x=row(b),y=row(b+1),z=row(b+2);
        vec4 v=vec4(uintBitsToFloat(p.xyz),1.);
        vec3 n=vec3(ivec3(int(q.x)<<24,int(q.x)<<16,int(q.x)<<8)>>24)/127.;
        normal=vec3(dot(x.xyz,n),dot(y.xyz,n),dot(z.xyz,n));
        gl_Position=view*vec4(dot(x,v),dot(y,v),dot(z,v),1.);
      }`,
    ],
    [
      gl.FRAGMENT_SHADER,
      `#version 300 es
      precision highp float; in vec3 normal; out vec4 colour;
      void main(){vec3 n=normalize(normal); if(!gl_FrontFacing) n=-n; colour=vec4(vec3(.35,.6,.25)*(${lit}),1.);}`,
    ],
  ]) {
    const s = gl.createShader(type)
    gl.shaderSource(s, text)
    gl.compileShader(s)
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(s))
    gl.attachShader(program, s)
  }
  gl.linkProgram(program)
  const at = (name) => gl.getUniformLocation(program, name)
  gl.enable(gl.DEPTH_TEST)
  const frustum = new T.Frustum()
  const pixel = new Uint8Array(4 * wide * high)
  return {
    frame(eye, look) {
      const began = performance.now()
      frustum.setFromProjectionMatrix(look)
      const view = {
        frustum,
        eye: eye.position,
        focal: (eye.projectionMatrix.elements[5] * high) / 2,
        error: 0.5,
      }
      lists.begin()
      let triangles = 0
      for (const copy of placed)
        if (frustum.intersectsBox(copy.box)) triangles += aim(lists, copy, view, store.strain)
      gl.bindVertexArray(null)
      lists.settle(inView(frustum))
      slots.send()
      store.load(4e6)
      gl.useProgram(program)
      gl.uniform1i(at('corners'), 15)
      gl.uniform1i(at('slots'), 14)
      gl.uniform1i(at('places'), 13)
      gl.uniformMatrix4fv(at('view'), false, look.elements)
      store.bind()
      slots.bind()
      bindPlaces()
      gl.viewport(0, 0, wide, high)
      renderer.state.disable(gl.CULL_FACE)
      gl.clearColor(0.6, 0.7, 0.8, 1)
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT)
      lists.draw()
      gl.flush()
      return [performance.now() - began, triangles, store.waits()]
    },
    async done(all) {
      gl.readPixels(0, 0, all ? wide : 1, all ? high : 1, gl.RGBA, gl.UNSIGNED_BYTE, pixel)
      return pixel
    },
  }
}

const words = 20
async function onCard({ shapes, copies }) {
  const adapter = await navigator.gpu?.requestAdapter({ powerPreference: 'high-performance' })
  if (!adapter) return
  const most = Math.min(adapter.limits.maxStorageBufferBindingSize, 2 ** 30)
  const device = await adapter.requestDevice({
    requiredLimits: { maxStorageBufferBindingSize: most, maxBufferSize: most },
  })
  device.addEventListener('uncapturederror', ({ error }) => console.error('WebGPU ' + error.message))
  const put = (data, usage = GPUBufferUsage.STORAGE) => {
    const size = Math.ceil(data.byteLength / 4) * 4
    const buffer = device.createBuffer({ size, usage: usage | GPUBufferUsage.COPY_DST })
    device.queue.writeBuffer(buffer, 0, data.buffer, data.byteOffset, data.byteLength)
    return buffer
  }
  const room = (size, usage) => device.createBuffer({ size, usage })
  // Every piece with its own vertices, all of them at once.
  let vertexCount = 0,
    cornerCount = 0,
    pieceCount = 0
  const read = shapes.map(({ head, body }) => {
    const pieces = readPieces(head.slice())
    const first = pieceCount
    pieceCount += pieces.count.length
    for (const n of pieces.vertices) vertexCount += n
    for (const n of pieces.count) cornerCount += n
    return { pieces, body, first }
  })
  const vertices = new Uint8Array(32 * vertexCount),
    corners = new Uint32Array(cornerCount),
    table = new Uint32Array(words * pieceCount)
  const real = new Float32Array(table.buffer)
  let vertex = 0,
    corner = 0
  for (const { pieces, body, first } of read) {
    const { count, begin, step, steps, ball } = pieces
    const taker = new Int32Array(count.length).fill(-1)
    for (let s = 0; s + 1 < begin.length; s++) taker.fill(s, begin[s], begin[s + 1])
    // What each step leaves, which the pieces it replaces are written against.
    const left = steps.length ? Array.from({ length: begin.length - 1 }, () => []) : []
    for (let i = 0; i < count.length; i++) {
      const piece = readPiece(pieces, i, body, 0, together(left[taker[i]] ?? []))
      if (step[i] >= 0) left[step[i]].push(piece)
      const { corner: list, rows } = piece
      vertices.set(rows, 32 * vertex)
      corners.set(list, corner)
      const at = words * (first + i)
      real.set(ball.subarray(4 * i, 4 * i + 4), at)
      const [mine, other] = [step[i], taker[i]]
      if (mine >= 0) real.set(steps.subarray(5 * mine, 5 * mine + 4), at + 4)
      if (other >= 0) real.set(steps.subarray(5 * other, 5 * other + 4), at + 8)
      real[at + 12] = mine < 0 ? 0 : steps[5 * mine + 4]
      real[at + 13] = other < 0 ? 1e20 : steps[5 * other + 4]
      table[at + 14] = corner
      table[at + 15] = list.length
      table[at + 16] = vertex
      vertex += pieces.vertices[i]
      corner += list.length
    }
  }
  let pairCount = 0
  for (const { shape } of copies) pairCount += read[shape].pieces.count.length
  const pairs = new Uint32Array(2 * pairCount),
    places = new Float32Array(16 * copies.length)
  let to = 0
  copies.forEach(({ shape, place }, i) => {
    const m = place.elements
    for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) places[16 * i + 4 * r + c] = m[4 * c + r]
    places[16 * i + 12] = Math.hypot(m[0], m[1], m[2])
    const { first, pieces } = read[shape]
    for (let k = 0; k < pieces.count.length; k++) {
      pairs[to++] = i
      pairs[to++] = first + k
    }
  })
  const S = GPUBufferUsage.STORAGE
  const cornersMost = 160e6,
    seenMost = 1048576
  const buffers = {
    pairs: put(pairs),
    table: put(table),
    places: put(places),
    vertices: put(vertices),
    corners: put(corners),
    seen: room(16 * seenMost, S),
    out: room(4 * cornersMost, S | GPUBufferUsage.INDEX),
    // How many pieces and corners, then what the second step and the draw read.
    count: room(64, S | GPUBufferUsage.COPY_DST | GPUBufferUsage.COPY_SRC),
    indirect: room(64, S | GPUBufferUsage.INDIRECT),
    look: device.createBuffer({ size: 256, usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST }),
    back: room(64, GPUBufferUsage.MAP_READ | GPUBufferUsage.COPY_DST),
  }
  const look = `struct Look{view:mat4x4f,sides:array<vec4f,6>,eye:vec3f,slope:f32,pairs:u32,};
    @group(0) @binding(0) var<uniform> look:Look;
    @group(0) @binding(1) var<storage,read> places:array<vec4f>;`
  const compile = (code) => device.createShaderModule({ code })
  const choose = device.createComputePipeline({
    layout: 'auto',
    compute: {
      module: compile(`${look}
      struct Piece{ball:vec4f,own:vec4f,parent:vec4f,errs:vec2f,first:u32,count:u32,vertex:u32,a:u32,b:u32,c:u32,};
      struct Seen{first:u32,count:u32,to:u32,vertex:u32,};
      @group(0) @binding(2) var<storage,read> pairs:array<vec2u>;
      @group(0) @binding(3) var<storage,read> pieces:array<Piece>;
      @group(0) @binding(4) var<storage,read_write> seen:array<vec4u>;
      @group(0) @binding(5) var<storage,read_write> count:array<atomic<u32>>;
      @compute @workgroup_size(128) fn main(@builtin(local_invocation_index) k:u32,@builtin(workgroup_id) g:vec3u){
        let id=(g.x+g.y*1024u)*128u+k;
        if(id>=look.pairs){return;}
        let pair=pairs[id];
        let x=places[4u*pair.x];let y=places[4u*pair.x+1u];let z=places[4u*pair.x+2u];let size=places[4u*pair.x+3u].x;
        let ball=pieces[pair.y].ball;
        let v=vec4f(ball.xyz,1.);let c=vec4f(dot(x,v),dot(y,v),dot(z,v),1.);
        for(var i=0;i<6;i++){if(dot(look.sides[i],c)< -ball.w*size){return;}}
        let errs=pieces[pair.y].errs;
        if(errs.x>0.){
          let o=vec4f(pieces[pair.y].own.xyz,1.);
          let away=distance(vec3f(dot(x,o),dot(y,o),dot(z,o)),look.eye)-pieces[pair.y].own.w*size;
          if(away<=0.||errs.x*size>look.slope*away){return;}
        }
        if(errs.y<1e19){
          let o=vec4f(pieces[pair.y].parent.xyz,1.);
          let away=distance(vec3f(dot(x,o),dot(y,o),dot(z,o)),look.eye)-pieces[pair.y].parent.w*size;
          if(away>0.&&errs.y*size<=look.slope*away){return;}
        }
        let n=pieces[pair.y].count;
        let slot=atomicAdd(&count[0],1u);
        let to=atomicAdd(&count[1],n);
        if(slot>=${seenMost / 2}u||to+n>${cornersMost}u){return;}
        seen[slot]=vec4u(pieces[pair.y].first,n,to,pieces[pair.y].vertex);
        // The draw finds its copy here.
        seen[slot+${seenMost / 2}u]=vec4u(pair.x,0u,0u,0u);
      }`),
      entryPoint: 'main',
    },
  })
  const tell = device.createComputePipeline({
    layout: 'auto',
    compute: {
      module: compile(`
      @group(0) @binding(0) var<storage,read_write> count:array<u32>;
      @group(0) @binding(1) var<storage,read_write> indirect:array<u32>;
      @compute @workgroup_size(1) fn main(){
        let n=min(count[0],${seenMost / 2}u);
        indirect[0]=min(n,1024u);indirect[1]=(n+1023u)/1024u;indirect[2]=1u;
        indirect[4]=min(count[1],${cornersMost}u);indirect[5]=1u;indirect[6]=0u;indirect[7]=0u;indirect[8]=0u;
        count[2]=n;
      }`),
      entryPoint: 'main',
    },
  })
  const spread = device.createComputePipeline({
    layout: 'auto',
    compute: {
      module: compile(`
      @group(0) @binding(0) var<storage,read> seen:array<vec4u>;
      @group(0) @binding(1) var<storage,read> corners:array<u32>;
      @group(0) @binding(2) var<storage,read_write> out:array<u32>;
      @group(0) @binding(3) var<storage,read> count:array<u32>;
      @compute @workgroup_size(64) fn main(@builtin(local_invocation_index) k:u32,@builtin(workgroup_id) g:vec3u){
        let slot=g.x+g.y*1024u;
        if(slot>=count[2]){return;}
        let s=seen[slot];
        for(var row=0u;row<24u;row++){
          let i=row*64u+k;
          if(i<s.y){out[s.z+i]=(slot<<11u)|corners[s.x+i];}
        }
      }`),
      entryPoint: 'main',
    },
  })
  const module = compile(`${look}
    @group(0) @binding(2) var<storage,read> seen:array<vec4u>;
    @group(0) @binding(3) var<storage,read> vertices:array<vec4u>;
    struct Out{@builtin(position) at:vec4f,@location(0) normal:vec3f,};
    @vertex fn vertex(@builtin(vertex_index) name:u32)->Out{
      let slot=name>>11u;
      let at=2u*(seen[slot].w+(name&2047u));let c=4u*seen[slot+${seenMost / 2}u].x;
      let p=vertices[at];let q=vertices[at+1u];
      let x=places[c];let y=places[c+1u];let z=places[c+2u];
      let v=vec4f(bitcast<vec3f>(p.xyz),1.);
      let n=unpack4x8snorm(q.x).xyz;
      var o:Out;
      o.normal=vec3f(dot(x.xyz,n),dot(y.xyz,n),dot(z.xyz,n));
      o.at=look.view*vec4f(dot(x,v),dot(y,v),dot(z,v),1.);
      return o;
    }
    @fragment fn fragment(o:Out,@builtin(front_facing) front:bool)->@location(0) vec4f{
      var n=normalize(o.normal);if(!front){n=-n;}
      return vec4f(vec3f(.35,.6,.25)*(${lit.replace('vec3(', 'vec3f(')}),1.);
    }`)
  const pipeline = device.createRenderPipeline({
    layout: 'auto',
    vertex: { module, entryPoint: 'vertex' },
    fragment: { module, entryPoint: 'fragment', targets: [{ format: 'rgba8unorm' }] },
    primitive: { topology: 'triangle-list' },
    depthStencil: { format: 'depth24plus', depthWriteEnabled: true, depthCompare: 'less' },
  })
  const group = (pipeline, ...list) =>
    device.createBindGroup({
      layout: pipeline.getBindGroupLayout(0),
      entries: list.map((buffer, binding) => ({ binding, resource: { buffer } })),
    })
  const b = buffers
  const groups = [
    group(choose, b.look, b.places, b.pairs, b.table, b.seen, b.count),
    group(tell, b.count, b.indirect),
    group(spread, b.seen, b.corners, b.out, b.count),
    group(pipeline, b.look, b.places, b.seen, b.vertices),
  ]
  const target = (format, usage = 0) =>
    device.createTexture({
      size: [wide, high],
      format,
      usage: GPUTextureUsage.RENDER_ATTACHMENT | usage,
    })
  const colour = target('rgba8unorm', GPUTextureUsage.COPY_SRC),
    depth = target('depth24plus')
  const picture = room(4 * wide * high, GPUBufferUsage.MAP_READ | GPUBufferUsage.COPY_DST)
  const told = new Float32Array(64)
  const frustum = new T.Frustum()
  let triangles = 0
  const flip = new T.Matrix4().set(1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0.5, 0.5, 0, 0, 0, 1)
  return {
    pairs: pairCount,
    megabytes: Object.values(buffers).reduce((n, { size }) => n + size / 1e6, 0),
    frame(eye, view) {
      const began = performance.now()
      told.set(flip.clone().multiply(view).elements)
      frustum
        .setFromProjectionMatrix(view)
        .planes.forEach(({ normal, constant }, i) =>
          told.set([normal.x, normal.y, normal.z, constant], 16 + 4 * i),
        )
      told.set(eye.position.toArray(), 40)
      told[43] = 0.5 / ((eye.projectionMatrix.elements[5] * high) / 2)
      new Uint32Array(told.buffer)[44] = pairCount
      device.queue.writeBuffer(b.look, 0, told)
      const encoder = device.createCommandEncoder()
      encoder.clearBuffer(b.count)
      const run = (pipeline, i, go) => {
        const pass = encoder.beginComputePass()
        pass.setPipeline(pipeline)
        pass.setBindGroup(0, groups[i])
        go(pass)
        pass.end()
      }
      const jobs = Math.ceil(pairCount / 128)
      run(choose, 0, (pass) => pass.dispatchWorkgroups(Math.min(1024, jobs), Math.ceil(jobs / 1024)))
      run(tell, 1, (pass) => pass.dispatchWorkgroups(1))
      run(spread, 2, (pass) => pass.dispatchWorkgroupsIndirect(b.indirect, 0))
      const draw = encoder.beginRenderPass({
        colorAttachments: [
          {
            view: colour.createView(),
            clearValue: [0.6, 0.7, 0.8, 1],
            loadOp: 'clear',
            storeOp: 'store',
          },
        ],
        depthStencilAttachment: {
          view: depth.createView(),
          depthClearValue: 1,
          depthLoadOp: 'clear',
          depthStoreOp: 'store',
        },
      })
      draw.setPipeline(pipeline)
      draw.setBindGroup(0, groups[3])
      draw.setIndexBuffer(b.out, 'uint32')
      draw.drawIndexedIndirect(b.indirect, 16)
      draw.end()
      device.queue.submit([encoder.finish()])
      return [performance.now() - began, triangles, false]
    },
    async done(all) {
      if (!all) return device.queue.onSubmittedWorkDone()
      const encoder = device.createCommandEncoder()
      encoder.copyTextureToBuffer({ texture: colour }, { buffer: picture, bytesPerRow: 4 * wide }, [
        wide,
        high,
      ])
      encoder.copyBufferToBuffer(b.count, 0, b.back, 0, 16)
      device.queue.submit([encoder.finish()])
      await Promise.all([picture.mapAsync(GPUMapMode.READ), b.back.mapAsync(GPUMapMode.READ)])
      const [seen, corners] = new Uint32Array(b.back.getMappedRange())
      triangles = corners / 3
      if (seen > seenMost / 2 || corners > cornersMost) throw Error('No room for what is in view')
      const pixels = new Uint8Array(picture.getMappedRange()).slice()
      picture.unmap()
      b.back.unmap()
      return pixels
    },
  }
}

const middle = (list) => [...list].sort((a, b) => a - b)[list.length >> 1]
export async function trial(kinds, frames) {
  const what = await field(kinds)
  const ways = { WebGL: await onProcessor(what), WebGPU: await onCard(what) }
  if (!ways.WebGPU) return { missing: 'This browser has no WebGPU' }
  const eye = new T.PerspectiveCamera(60, wide / high, 0.1, 500)
  const look = (i) => {
    eye.position.set(0, 1.7, 45 - 0.06 * i)
    eye.rotation.set(-0.12, 0.25 * Math.sin(i / 9), 0, 'YXZ')
    eye.updateMatrixWorld()
    return new T.Matrix4().multiplyMatrices(eye.projectionMatrix, eye.matrixWorldInverse)
  }
  // Until everything has come, and both draw the same picture.
  for (let i = 0; i < 60 && (i < 3 || ways.WebGL.frame(eye, look(0))[2]); i++) {
    ways.WebGL.frame(eye, look(0))
    await ways.WebGL.done()
  }
  ways.WebGL.frame(eye, look(0))
  const a = (await ways.WebGL.done(true)).slice()
  ways.WebGPU.frame(eye, look(0))
  const b = await ways.WebGPU.done(true)
  let apart = 0
  // One counts its rows from the bottom.
  for (let y = 0; y < high; y++)
    for (let x = 0; x < wide; x++)
      if (Math.abs(a[4 * (y * wide + x)] - b[4 * ((high - 1 - y) * wide + x)]) > 24) apart++
  const rows = {}
  for (const moves of [true, false])
    for (const [name, way] of Object.entries(ways)) {
      const own = [],
        all = []
      let triangles = 0
      for (let i = 0; i < frames + 5; i++) {
        const began = performance.now()
        const [ms, n] = way.frame(eye, look(moves ? i : 0))
        await way.done()
        if (i < 5) continue
        own.push(ms)
        all.push(performance.now() - began)
        triangles = n
      }
      rows[`${name}, ${moves ? 'moving' : 'standing still'}`] = {
        'our own code, ms': +middle(own).toFixed(1),
        'whole frame, ms': +middle(all).toFixed(1),
        'slowest, ms': +Math.max(...all).toFixed(1),
        'million triangles': +(triangles / 1e6).toFixed(2),
      }
    }
  const picture = (list, up) => {
    const c = document.createElement('canvas')
    ;[c.width, c.height] = [wide, high]
    const data = new ImageData(wide, high)
    for (let y = 0; y < high; y++)
      data.data.set(list.subarray(4 * wide * y, 4 * wide * (y + 1)), 4 * wide * (up ? high - 1 - y : y))
    c.getContext('2d').putImageData(data, 0, 0)
    return c.toDataURL('image/png')
  }
  return {
    rows,
    apart: apart / (wide * high),
    copies: what.copies.length,
    pairs: ways.WebGPU.pairs,
    megabytes: Math.round(ways.WebGPU.megabytes),
    whole: what.copies.reduce((n, { shape }) => n + what.shapes[shape].whole, 0),
    pictures: [picture(a, true), picture(b)],
  }
}
