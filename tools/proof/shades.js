// Runs in the page before its own scripts: how often each dot of the eye's picture is finished.
// See shades.mjs.
export function installShades() {
  if (!window.GPUDevice) return
  const make = GPUDevice.prototype.createTexture
  GPUDevice.prototype.createTexture = function (how) {
    const made = make.call(this, how)
    // The eye's picture is the largest, and the last of that size.
    if (how.format === 'rg16uint' && how.sampleCount === 4) {
      const before = window.shadesFrom?.[1]
      if (!before || made.width * made.height >= before.width * before.height)
        window.shadesFrom = [this, made]
    }
    return made
  }
  // The step that writes down what shows takes the draws of all groups first, and two pictures
  // after six buffers. Later versions have two more buffers there.
  const bind = GPUDevice.prototype.createBindGroup
  GPUDevice.prototype.createBindGroup = function (how) {
    const things = [...how.entries].map(({ resource }) => resource)
    if (things.length >= 8 && things.slice(0, 8).every((x, i) => !!x.buffer === i < 6))
      Object.assign(window, {
        drawsFrom: how.entries[0].resource,
        lessFrom: how.entries[3].resource.buffer,
      })
    return bind.call(this, how)
  }
  // Which finish draws which group: its number is where its draw stands in the list of draws.
  const texts = new WeakMap(),
    names = new WeakMap(),
    now = new WeakMap(),
    drawn = new WeakMap()
  const card = GPUDevice.prototype
  const shader = card.createShaderModule
  card.createShaderModule = function (how) {
    const made = shader.call(this, how)
    texts.set(made, how.code)
    return made
  }
  const note = (made, how) => {
    const own = new Set()
    for (const { module } of [how.vertex, how.fragment].filter(Boolean))
      for (const [, name] of (texts.get(module) ?? '').matchAll(/\bfn ([a-zA-Z]\w*?)(?:_u\w*)?\s*\(/g))
        own.add(name)
    names.set(made, [...own])
    return made
  }
  for (const kind of ['createRenderPipeline', 'createRenderPipelineAsync']) {
    const make = card[kind]
    card[kind] = function (how) {
      const made = make.call(this, how)
      return kind.endsWith('Async') ? made.then((p) => note(p, how)) : note(made, how)
    }
  }
  for (const { prototype } of [GPURenderBundleEncoder, GPURenderPassEncoder]) {
    const { setPipeline, drawIndexedIndirect } = prototype
    prototype.setPipeline = function (pipeline) {
      now.set(this, pipeline)
      return setPipeline.call(this, pipeline)
    }
    prototype.drawIndexedIndirect = function (from, at) {
      if (!drawn.has(from)) drawn.set(from, new Map())
      drawn.get(from).set((at / 20) % 1024, names.get(now.get(this)) ?? [])
      return drawIndexedIndirect.call(this, from, at)
    }
  }
  // Sums for each group: dots and triangles there, blocks and triangles there, dots, and blocks.
  const code = `
@group(0) @binding(0) var names:texture_multisampled_2d<u32>;
@group(0) @binding(1) var<storage,read_write> sums:array<atomic<u32>>;
@group(0) @binding(2) var<storage,read> draws:array<u32>;
// A name counts the triangles of all groups on, one group after the other. Beyond them come the
// meshes that are drawn by themselves, taken as one here.
fn groupOf(name:vec2u)->u32{
  let i=(name.x|(name.y<<16u))-1u;
  if(i>=${16 * 2 ** 22}u){return 4095u;}
  var found=4094u;var begin=0u;
  for(var g=0u;g<2048u;g++){
    let from_=draws[5u*g+2u]/3u;
    if(draws[5u*g+4u]>0u||draws[5u*g+1u]>0u){if(from_<=i&&i-from_<draws[5u*g]/3u){return g%1024u;}}
  }
  return found;
}
@compute @workgroup_size(8,8) fn main(@builtin(global_invocation_id) id:vec3u){
  let size=textureDimensions(names);
  if(any(2u*id.xy>=size)){return;}
  var seen:array<vec2u,16>;var kind:array<u32,16>;
  for(var dot=0u;dot<4u;dot++){
    let at=min(2u*id.xy+vec2u(dot&1u,dot>>1u),size-1u);
    for(var s=0u;s<4u;s++){
      let i=4u*dot+s;
      seen[i]=textureLoad(names,at,i32(s)).xy;
      let own=seen[i];
      if(all(own==vec2u(0u))){kind[i]=5000u;continue;}
      // Neighbours mostly show the same.
      if(i>0u&&all(own==seen[i-1u])){kind[i]=kind[i-1u];}else{kind[i]=groupOf(own);}
      // First of its kind in the dot, and in the block.
      var triangleInDot=true;var groupInDot=true;var triangleInBlock=true;var groupInBlock=true;
      for(var k=0u;k<i;k++){
        let there=k>=4u*dot;
        if(all(seen[k]==own)){triangleInBlock=false;if(there){triangleInDot=false;}}
        if(kind[k]==kind[i]){groupInBlock=false;if(there){groupInDot=false;}}
      }
      let g=6u*kind[i];
      if(triangleInDot){atomicAdd(&sums[g],1u);}
      if(triangleInBlock){atomicAdd(&sums[g+1u],1u);}
      if(groupInDot){atomicAdd(&sums[g+2u],1u);}
      if(groupInBlock){atomicAdd(&sums[g+3u],1u);}
      if(s==0u){atomicAdd(&sums[g+4u],1u);}
    }
  }
}`
  window.proofShades = async () => {
    window.dispatchEvent(new Event('picture'))
    await new Promise((d) => requestAnimationFrame(() => requestAnimationFrame(d)))
    const [device, names] = window.shadesFrom
    const size = 4 * 6 * 4096
    const { STORAGE, COPY_SRC, COPY_DST, MAP_READ } = GPUBufferUsage
    const [sums, back] = [STORAGE | COPY_SRC, COPY_DST | MAP_READ].map((usage) =>
      device.createBuffer({ size, usage }),
    )
    const module = device.createShaderModule({ code })
    const pipeline = await device.createComputePipelineAsync({ layout: 'auto', compute: { module } })
    const encoder = device.createCommandEncoder()
    const pass = encoder.beginComputePass()
    pass.setPipeline(pipeline)
    pass.setBindGroup(
      0,
      device.createBindGroup({
        layout: pipeline.getBindGroupLayout(0),
        entries: [names.createView(), { buffer: sums }, window.drawsFrom].map((resource, binding) => ({
          binding,
          resource,
        })),
      }),
    )
    pass.dispatchWorkgroups(Math.ceil(names.width / 16), Math.ceil(names.height / 16))
    pass.end()
    encoder.copyBufferToBuffer(sums, 0, back, 0, size)
    device.queue.submit([encoder.finish()])
    await back.mapAsync(GPUMapMode.READ)
    return {
      finishOf: [...(drawn.get(window.lessFrom) ?? [])],
      sums: [...new Uint32Array(back.getMappedRange())],
      dots: names.width * names.height,
    }
  }
}
