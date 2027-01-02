// The table of what showed lately (src/marquetry/recalled.ts) by itself, on the card: how many pieces find no
// place in it while the eye turns past more than any place of a scene has.
import { recalling, rowsFor } from '../../src/marquetry/recalled.ts'

const program = /* wgsl */ `
struct Look{eye:vec3f,slope:f32,past:mat4x4f,pastLens:vec4f,pastSize:vec2f,pastNear:f32,pasts:u32,turns:u32,nth:u32,moved:f32,first:u32,many:u32,};
@group(0) @binding(0) var<uniform> look:Look;
@group(0) @binding(1) var<storage,read_write> rows:array<atomic<u32>>;
@group(0) @binding(2) var<storage,read_write> told:array<atomic<u32>>;
${recalling}
@compute @workgroup_size(64) fn main(@builtin(global_invocation_id) at:vec3u){
  if(at.x>=look.many){return;}
  // Forty copies of each piece, as in a hedge.
  let i=look.first+at.x;
  let known=recall(i/40u,i%40u,56u,vec3f(0.,0.,-9.),.01);
  atomicAdd(&told[2u*look.nth+select(1u,0u,known.y>0u)],1u);
}`

/** For each picture, the share of its pieces that had no place. `leaves` go with each, and as many come. */
export async function without({ many, leaves, pictures }) {
  const device = await (await navigator.gpu.requestAdapter()).requestDevice()
  const { UNIFORM, STORAGE, COPY_DST, COPY_SRC, MAP_READ } = GPUBufferUsage
  const make = (size, usage) => device.createBuffer({ size, usage })
  const look = make(256, UNIFORM | COPY_DST),
    rows = make(rowsFor.bytes, STORAGE),
    told = make(8 * (pictures + 1), STORAGE | COPY_SRC),
    back = make(told.size, COPY_DST | MAP_READ)
  const pipeline = device.createComputePipeline({
    layout: 'auto',
    compute: { module: device.createShaderModule({ code: program }) },
  })
  const group = device.createBindGroup({
    layout: pipeline.getBindGroupLayout(0),
    entries: [look, rows, told].map((buffer, binding) => ({ binding, resource: { buffer } })),
  })
  for (let nth = 1; nth <= pictures; nth++) {
    const words = new Float32Array(64)
    words[3] = 1e-3
    new Uint32Array(words.buffer).set([0, 8, nth], 27)
    new Uint32Array(words.buffer).set([nth * leaves, many], 31)
    device.queue.writeBuffer(look, 0, words)
    const encoder = device.createCommandEncoder()
    const pass = encoder.beginComputePass()
    pass.setPipeline(pipeline)
    pass.setBindGroup(0, group)
    pass.dispatchWorkgroups(Math.ceil(many / 64))
    pass.end()
    device.queue.submit([encoder.finish()])
  }
  const encoder = device.createCommandEncoder()
  encoder.copyBufferToBuffer(told, 0, back, 0, told.size)
  device.queue.submit([encoder.finish()])
  await back.mapAsync(GPUMapMode.READ)
  const got = [...new Uint32Array(back.getMappedRange())]
  device.destroy()
  return Array.from({ length: pictures }, (_, k) => {
    const [found, none] = got.slice(2 * k + 2)
    if (found + none !== many) throw Error(`Picture ${k + 1} counted ${found + none} of ${many}`)
    return none / many
  })
}
