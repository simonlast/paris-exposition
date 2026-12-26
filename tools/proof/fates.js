// Runs in the page before its own scripts: what becomes of every triangle that is drawn bare to
// find out what shows. See fates.mjs.
export function installFates() {
  if (!window.GPUDevice) return
  const card = GPUDevice.prototype
  const made = new WeakMap()
  /** Keeps with each thing what it was made of. */
  const keep = (name, change = (how) => how) => {
    const make = card[name]
    card[name] = function (how) {
      const what = change(how)
      const thing = make.call(this, what)
      const note = (one) => (made.set(one, { how: what, device: this }), one)
      return name.endsWith('Async') ? thing.then(note) : note(thing)
    }
  }
  keep('createShaderModule')
  keep('createRenderPipeline')
  keep('createRenderPipelineAsync')
  // The lists are read here once they are made.
  keep('createBuffer', (how) =>
    how.usage & GPUBufferUsage.MAP_READ ? how : { ...how, usage: how.usage | GPUBufferUsage.COPY_SRC },
  )
  const view = GPUTexture.prototype.createView
  GPUTexture.prototype.createView = function (...how) {
    const one = view.apply(this, how)
    made.set(one, this)
    return one
  }
  // The steps after the bare draws tell which bits belong to which picture and to which draws.
  const drawsOf = new Map(),
    bitsOf = new Map()
  const bind = card.createBindGroup
  card.createBindGroup = function (how) {
    const group = bind.call(this, how)
    const entries = [...how.entries].map(({ resource }) => resource)
    if (entries.length === 8 && entries[0].buffer && entries[4].buffer)
      drawsOf.set(entries[2].buffer, entries[0].buffer)
    const picture = made.get(entries[0])
    if (entries.length === 2 && picture?.format === 'rg16uint' && entries[1].buffer)
      bitsOf.set(picture, entries[1].buffer)
    return group
  }
  // What is drawn in the bare passes, also from bundles.
  const states = new WeakMap(),
    bundles = new WeakMap()
  const stateOf = (pass) => {
    if (!states.has(pass)) states.set(pass, { groups: [], draws: [] })
    return states.get(pass)
  }
  for (const { prototype } of [GPURenderBundleEncoder, GPURenderPassEncoder]) {
    const { setPipeline, setBindGroup, drawIndexedIndirect } = prototype
    prototype.setPipeline = function (pipeline) {
      stateOf(this).pipeline = pipeline
      return setPipeline.call(this, pipeline)
    }
    prototype.setBindGroup = function (i, group, offsets, from, many) {
      const own = many === undefined ? [...(offsets ?? [])] : [...offsets.subarray(from, from + many)]
      stateOf(this).groups[i] = [group, own]
      return setBindGroup.apply(this, arguments)
    }
    prototype.drawIndexedIndirect = function (from, at) {
      const { pipeline, groups, draws } = stateOf(this)
      draws.push({ pipeline, groups: [...groups], at })
      return drawIndexedIndirect.call(this, from, at)
    }
  }
  const finish = GPURenderBundleEncoder.prototype.finish
  GPURenderBundleEncoder.prototype.finish = function (...how) {
    const bundle = finish.apply(this, how)
    bundles.set(bundle, stateOf(this).draws)
    return bundle
  }
  const execute = GPURenderPassEncoder.prototype.executeBundles
  GPURenderPassEncoder.prototype.executeBundles = function (list) {
    const all = [...list]
    for (const bundle of all) stateOf(this).draws.push(...(bundles.get(bundle) ?? []))
    return execute.call(this, all)
  }
  const last = new Map()
  const begin = GPUCommandEncoder.prototype.beginRenderPass
  GPUCommandEncoder.prototype.beginRenderPass = function (how) {
    const pass = begin.call(this, how)
    if (how.label?.startsWith('shows: bare')) {
      const picture = made.get([...how.colorAttachments][0].view)
      if (!last.has(picture)) last.set(picture, {})
      last.get(picture)[how.label] = pass
    }
    return pass
  }

  // Each triangle becomes a point of its own in a picture, by its number among all in the list.
  const wide = 4096,
    high = 8192
  const kinds = 9
  /** The same vertex shader, asked for all three corners of a triangle at once. */
  function shaderFor(code, size, cull, face) {
    const own = code.match(/@vertex\s*\nfn main\(.*\) -> VertexOutput \{/)
    const [, group] = code.match(/@group\(3\) @binding\(0\)\s*var<uniform> (\w+)/) ?? []
    const [, draws] = code.match(/@group\(3\) @binding\(1\)\s*var<storage[^>]*> (\w+)/) ?? []
    if (!own || !group || !draws) return
    return `${code.replace(own[0], 'fn oneCorner(gl_VertexIndex:u32,gl_InstanceIndex:u32)->VertexOutput {')}
struct Fate{@builtin(position) at:vec4f,@location(0) @interpolate(flat) kind:u32,};
const dots=vec2f(${size.map((n) => n + '.').join()});
fn fateOf(a4:vec4f,b4:vec4f,c4:vec4f)->u32{
  if(all(a4==b4)&&all(b4==c4)){return 9u;}
  if(all(a4==b4)||all(b4==c4)||all(c4==a4)){return 1u;}
  // Reaches behind the eye: taken as large.
  if(min(a4.w,min(b4.w,c4.w))<=0.){return select(8u,2u,max(a4.w,max(b4.w,c4.w))<=0.);}
  if(all(vec3f(a4.z,b4.z,c4.z)>vec3f(a4.w,b4.w,c4.w))||all(vec3f(a4.z,b4.z,c4.z)<vec3f(0.))){return 2u;}
  let a=(a4.xy/a4.w*vec2f(.5,-.5)+.5)*dots;
  let b=(b4.xy/b4.w*vec2f(.5,-.5)+.5)*dots;
  let c=(c4.xy/c4.w*vec2f(.5,-.5)+.5)*dots;
  let lo=min(a,min(b,c));let hi=max(a,max(b,c));
  if(any(hi<vec2f(0.))||any(lo>dots)){return 2u;}
  let area=(b.x-a.x)*(c.y-a.y)-(b.y-a.y)*(c.x-a.x);
  if(area==0.){return 1u;}
  // With y downwards a triangle that runs clockwise has a positive area.
  if(${cull === 'none' ? 'false' : `${(cull === 'back') === (face === 'cw') ? '-area' : 'area'}>0.`}){return 3u;}
  let size=max(hi.x-lo.x,hi.y-lo.y);
  if(size<=3.){
    let four=array<vec2f,4>(vec2f(.375,.125),vec2f(.875,.375),vec2f(.125,.625),vec2f(.625,.875));
    let s=sign(area);var hit=false;
    for(var y=floor(lo.y);y<=hi.y;y+=1.){for(var x=floor(lo.x);x<=hi.x;x+=1.){for(var i=0u;i<4u;i++){
      let p=vec2f(x,y)+four[i];
      let e=s*vec3f((b.x-a.x)*(p.y-a.y)-(b.y-a.y)*(p.x-a.x),(c.x-b.x)*(p.y-b.y)-(c.y-b.y)*(p.x-b.x),(a.x-c.x)*(p.y-c.y)-(a.y-c.y)*(p.x-c.x));
      hit=hit||all(e>=vec3f(-.02*size));
    }}}
    if(!hit){return 4u;}
  }
  if(size<=1.){return 5u;}
  if(size<=4.){return 6u;}
  return select(8u,7u,size<=16.);
}
@vertex fn fates(@builtin(vertex_index) i:u32)->Fate{
  let of_=5u*${group}.group.x;
  let many=${draws}.draws[of_]/3u;
  if(i>=many){return Fate(vec4f(2.,2.,2.,1.),0u);}
  let n=${draws}.draws[of_+2u]/3u+i;
  let a=oneCorner(3u*n,0u).gl_Position;
  let b=oneCorner(3u*n+1u,0u).gl_Position;
  let c=oneCorner(3u*n+2u,0u).gl_Position;
  let at=(vec2f(vec2u(n%${wide}u,n/${wide}u))+.5)/vec2f(${wide}.,${high}.);
  return Fate(vec4f(at.x*2.-1.,1.-at.y*2.,.5,1.),fateOf(a,b,c));
}
@fragment fn told(@location(0) @interpolate(flat) kind:u32)->@location(0) vec4u{return vec4u(kind,0u,0u,0u);}`
  }

  window.proofFates = async () => {
    window.dispatchEvent(new Event('picture'))
    await new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)))
    // The eye's picture is the largest with four points a dot.
    const picture = [...last.keys()]
      .filter((one) => one?.sampleCount === 4 && bitsOf.has(one))
      .reduce((a, b) => (a && a.width * a.height > b.width * b.height ? a : b), undefined)
    if (!picture) return
    const bits = bitsOf.get(picture),
      draws = drawsOf.get(bits),
      { device } = made.get(draws)
    const list = Object.entries(last.get(picture)).flatMap(([label, pass]) =>
      stateOf(pass).draws.map((draw) => ({ ...draw, go: label.endsWith('go') ? 2 : 1 })),
    )
    const { COPY_DST, MAP_READ, INDIRECT } = GPUBufferUsage
    const buffer = (size, usage) => device.createBuffer({ size, usage })
    const words = Math.min(bits.size / 2, (wide * high) / 8)
    const counts = buffer(draws.size, COPY_DST | MAP_READ),
      shown = buffer(4 * Math.floor(words / 4), COPY_DST | MAP_READ),
      back = buffer(wide * high, COPY_DST | MAP_READ),
      orders = buffer(16 * list.length + 16, COPY_DST | INDIRECT)
    const told = device.createTexture({
      size: [wide, high],
      format: 'r8uint',
      usage: GPUTextureUsage.RENDER_ATTACHMENT | GPUTextureUsage.COPY_SRC,
    })
    // Made first, so that all that follows is one go on the card, right after a picture.
    const jobs = new Map(),
      left = []
    for (const { pipeline } of list) {
      if (jobs.has(pipeline)) continue
      jobs.set(pipeline, undefined)
      const { how } = made.get(pipeline) ?? {}
      const cull = how?.primitive?.cullMode ?? 'none',
        face = how?.primitive?.frontFace ?? 'ccw'
      const code =
        how && !how.vertex.buffers?.length
          ? shaderFor(made.get(how.vertex.module).how.code, [picture.width, picture.height], cull, face)
          : undefined
      if (!code) {
        left.push(how?.label ?? 'without a name')
        continue
      }
      const module = device.createShaderModule({ code })
      const { constants } = how.vertex
      jobs.set(
        pipeline,
        await device.createRenderPipelineAsync({
          layout: how.layout,
          vertex: { module, entryPoint: 'fates', ...(constants ? { constants } : {}) },
          fragment: { module, entryPoint: 'told', targets: [{ format: 'r8uint' }] },
          primitive: { topology: 'point-list' },
        }),
      )
    }
    const encoder = device.createCommandEncoder()
    encoder.copyBufferToBuffer(draws, 0, counts, 0, draws.size)
    encoder.copyBufferToBuffer(bits, 0, shown, 0, shown.size)
    list.forEach(({ at }, i) => encoder.copyBufferToBuffer(draws, at, orders, 16 * i, 4))
    // One copy each, from the first corner on.
    device.queue.writeBuffer(
      orders,
      0,
      new Uint32Array(4 * list.length + 4).fill(1).map((_, i) => +(i % 4 === 1)),
    )
    const pass = encoder.beginRenderPass({
      colorAttachments: [
        { view: told.createView(), clearValue: [0, 0, 0, 0], loadOp: 'clear', storeOp: 'store' },
      ],
    })
    list.forEach(({ pipeline, groups }, i) => {
      const job = jobs.get(pipeline)
      if (!job) return
      pass.setPipeline(job)
      groups.forEach((one, k) => one && pass.setBindGroup(k, ...one))
      pass.drawIndirect(orders, 16 * i)
    })
    pass.end()
    encoder.copyTextureToBuffer({ texture: told }, { buffer: back, bytesPerRow: wide }, [wide, high])
    device.queue.submit([encoder.finish()])
    await Promise.all([counts, shown, back].map((one) => one.mapAsync(GPUMapMode.READ)))
    const [count, bit] = [counts, shown].map((one) => new Uint32Array(one.getMappedRange()))
    const fate = new Uint8Array(back.getMappedRange())
    const rows = list.map(({ pipeline, at, go }) => {
      const first = count[at / 4 + 2] / 3,
        many = Math.min(count[at / 4] / 3, wide * high - first)
      const all = new Array(kinds + 1).fill(0),
        seen = new Array(kinds + 1).fill(0)
      // Blocks of 16: all, those with nothing that shows, and those with nothing left once what is
      // beside the picture, turned away or between its points is gone.
      let blocks = 0,
        unseen = 0,
        empty = 0
      for (let b = 0; b < many; b += 16) {
        let shows = false,
          stays = false
        for (let i = first + b; i < first + Math.min(b + 16, many); i++) {
          const its = (bit[i >> 5] >> (i & 31)) & 1
          all[fate[i]]++
          seen[fate[i]] += its
          shows ||= !!its
          stays ||= fate[i] > 4 && fate[i] < 9
        }
        blocks++
        unseen += +!shows
        empty += +!stays
      }
      const { how } = made.get(pipeline)
      const names = made.get(how.vertex.module)?.how.code.matchAll(/\bfn ([a-zA-Z]\w*?)(?:_u\w*)?\s*\(/g)
      return {
        group: (at / 20) % 1024,
        go,
        cull: how.primitive?.cullMode ?? 'none',
        names: [...new Set([...(names ?? [])].map(([, name]) => name))],
        all,
        seen,
        blocks,
        unseen,
        empty,
      }
    })
    for (const one of [counts, shown, back, orders, told]) one.destroy()
    return { rows, left, size: [picture.width, picture.height] }
  }
}
