import * as T from 'three'
import type { Card } from '../marquetry/gl.ts'

// Most of what the sun meets is all lit or all in shade for a hand's breadth around, and a finish
// asked the shadow map 16 to 48 times to find that out. So the map keeps, in its own smaller
// steps, the nearest and the farthest depth of each block of its dots and of a rim around it. One
// look at each tells whether all those samples would give the same (`sunSame` in shadow.ts). The
// steps lie in the map itself, as some finishes read as many pictures as a card allows.
//
// Level ground lies aslant to the sun, and within one block its near end would seem to shade its
// far end. So every depth is told as it would be in the middle of its block if the tilt of level
// ground were taken out, and whoever asks does the same with theirs. Any tilt gives a right
// answer, as long as both use the same. A dot where nothing stands counts as further than all.
const block = 8
/** Which step holds what: the rim, in blocks, and whether it is the farthest depth. */
const steps = [
  { level: 3, rim: 1, farthest: false },
  { level: 4, rim: 1, farthest: true },
  { level: 5, rim: 2, farthest: false },
  { level: 6, rim: 2, farthest: true },
]
/** How far around a spot the near steps and the wide ones hold good, in dots of the map. */
export const holds = [block, 2 * block] as const

const gathering = `
@group(0) @binding(0) var map:texture_depth_2d;
@group(0) @binding(1) var out:texture_storage_2d<rg32float,write>;
struct Part{first:vec4u,tilt:vec2f}
@group(0) @binding(2) var<uniform> part:Part;
@compute @workgroup_size(8,8) fn main(@builtin(global_invocation_id) id:vec3u){
  if(any(id.xy>=part.first.zw)){return;}
  let own=part.first.xy+id.xy;
  var most=vec2f(2.,0.);
  for(var i=0u;i<${block ** 2}u;i++){
    let dot_=vec2u(i%${block}u,i/${block}u);
    var depth=textureLoad(map,own*${block}u+dot_,0);
    if(depth<1.){depth-=dot(part.tilt,vec2f(dot_)-${(block - 1) / 2});}else{depth=2.;}
    most=vec2f(min(most.x,depth),max(most.y,depth));
  }
  textureStore(out,own,vec4f(most,0.,0.));
}`
// The picture of the map repeats, so a rim runs on at the other side.
const laying = ({ level, rim, farthest }: (typeof steps)[number]) => {
  const wide = 2 ** level / block
  return `
@group(0) @binding(0) var blocks:texture_2d<f32>;
struct Part{first:vec4u,tilt:vec2f}
@group(0) @binding(1) var<uniform> part:Part;
@vertex fn corner(@builtin(vertex_index) i:u32)->@builtin(position) vec4f{
  return vec4f(f32(i&1u)*4.-1.,f32(i>>1u)*4.-1.,0.,1.);
}
@fragment fn main(@builtin(position) at:vec4f)->@builtin(frag_depth) f32{
  let size=vec2i(textureDimensions(blocks));
  let own=vec2i(at.xy)*${wide};
  var most=${farthest ? '0.' : '2.'};
  for(var y=-${rim};y<${wide + rim};y++){for(var x=-${rim};x<${wide + rim};x++){
    let one=textureLoad(blocks,(own+vec2i(x,y)+size)%size,0);
    let off=dot(part.tilt,${block}.*(vec2f(vec2i(x,y))-${(wide - 1) / 2}));
    most=${farthest ? 'max(most,one.y-off)' : 'min(most,one.x-off)'};
  }}
  return clamp(most,0.,1.);
}`
}

export type Part = { x: number; y: number; width: number; height: number }
/** Gives a shadow map its steps. To be called once it is on the card and before it is drawn into. */
export function shadowSteps(renderer: T.WebGLRenderer, map: T.WebGLRenderTarget) {
  const gl = renderer.getContext() as WebGL2RenderingContext
  const card = gl.getExtension('MARQUETRY_card') as Card | null
  if (!card) return
  const { device } = card
  const { __webglTexture: picture } = renderer.properties.get(map.depthTexture!) as {
    __webglTexture: WebGLTexture
  }
  const before = card.textureOf(picture)
  const { width, height, format } = before
  const gpu = device.createTexture({
    label: 'shadow map with steps',
    size: [width, height],
    format,
    mipLevelCount: 1 + steps.at(-1)!.level,
    usage: before.usage,
  })
  card.pictureFrom(gpu, picture)
  gl.bindTexture(gl.TEXTURE_2D, picture)
  for (const name of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER])
    gl.texParameteri(gl.TEXTURE_2D, name, gl.LINEAR)
  renderer.resetState()
  card.after(() => before.destroy())

  const blocks = device.createTexture({
    label: 'shadow map in blocks',
    size: [width / block, height / block],
    format: 'rg32float',
    usage: GPUTextureUsage.STORAGE_BINDING | GPUTextureUsage.TEXTURE_BINDING,
  })
  const gather = device.createComputePipeline({
    label: 'shadow steps',
    layout: 'auto',
    compute: { module: device.createShaderModule({ code: gathering }) },
  })
  const lays = steps.map((step) => {
    const module = device.createShaderModule({ code: laying(step) })
    const pipeline = device.createRenderPipeline({
      label: 'shadow steps',
      layout: 'auto',
      vertex: { module },
      fragment: { module, targets: [] },
      depthStencil: { format, depthWriteEnabled: true, depthCompare: 'always' },
    })
    return {
      pipeline,
      view: gpu.createView({ baseMipLevel: step.level, mipLevelCount: 1 }),
    }
  })
  const full = gpu.createView({ baseMipLevel: 0, mipLevelCount: 1, aspect: 'depth-only' })
  /**
   * Once a part of the map was drawn, and before anybody reads it. `tilt` is how much depth
   * level ground gains from dot to dot, the same for all parts of one map.
   */
  return (part: Part, tilt: T.Vector2) => {
    const [x, y] = [part.x, part.y].map((n) => Math.floor(n / block))
    const wide = Math.ceil((part.x + part.width) / block) - x,
      high = Math.ceil((part.y + part.height) / block) - y
    // Several parts may be drawn before anything is handed over, and each needs its own numbers.
    const first = device.createBuffer({
      size: 32,
      usage: GPUBufferUsage.UNIFORM,
      mappedAtCreation: true,
    })
    const numbers = first.getMappedRange()
    new Uint32Array(numbers).set([x, y, wide, high])
    new Float32Array(numbers).set([tilt.x, tilt.y], 4)
    first.unmap()
    const encoder = card.encoder(true)
    const pass = encoder.beginComputePass({ label: 'shadow steps' })
    pass.setPipeline(gather)
    pass.setBindGroup(
      0,
      device.createBindGroup({
        layout: gather.getBindGroupLayout(0),
        entries: [
          { binding: 0, resource: full },
          { binding: 1, resource: blocks.createView() },
          { binding: 2, resource: { buffer: first } },
        ],
      }),
    )
    pass.dispatchWorkgroups(Math.ceil(wide / 8), Math.ceil(high / 8))
    pass.end()
    for (const { pipeline, view } of lays) {
      const pass = encoder.beginRenderPass({
        label: 'shadow steps',
        colorAttachments: [],
        depthStencilAttachment: {
          view,
          depthLoadOp: 'clear',
          depthClearValue: 1,
          depthStoreOp: 'store',
        },
      })
      pass.setPipeline(pipeline)
      pass.setBindGroup(
        0,
        device.createBindGroup({
          layout: pipeline.getBindGroupLayout(0),
          entries: [
            { binding: 0, resource: blocks.createView() },
            { binding: 1, resource: { buffer: first } },
          ],
        }),
      )
      pass.draw(3)
      pass.end()
    }
    card.after(() => first.destroy())
  }
}
