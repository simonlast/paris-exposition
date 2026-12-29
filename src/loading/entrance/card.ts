import { crispFor, seenBy, type Eye } from './eye.ts'
import type { Command, Entrance, Pictured, Raw, Thing } from './entrance.ts'

const whole = `struct V{@builtin(position) p:vec4f,@location(0) uv:vec2f};
@vertex fn v(@builtin(vertex_index) i:u32)->V{let q=vec2f(f32(i&1u),f32(i>>1u))*2.;return V(vec4f(q*vec2f(2.,-2.)+vec2f(-1.,1.),0.,1.),q);}`

/** Makes again what a record of the entrance names, and tells the card what it was told. */
export function cardOf(
  device: GPUDevice,
  told: Entrance,
  data: Uint8Array<ArrayBuffer>,
  shown: () => GPUTexture,
) {
  const made = new Map<number, any>()
  let picture: GPUTexture | undefined
  /** A value of the record with what it names in place of the names. */
  function real(value: any): any {
    if (value === null || typeof value !== 'object') return value
    if ('$' in value) return get(value.$)
    if (typeof value.d === 'number') {
      const [from, many] = told.places[value.d]
      return data.subarray(from, from + many)
    }
    if (Array.isArray(value)) return value.map(real)
    return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, real(v)]))
  }
  const argsOf = (thing: Thing) => {
    const args = (thing.args ?? []).map(real)
    if (args[0]?.mappedAtCreation) delete args[0].mappedAtCreation
    return args
  }
  function get(id: number): any {
    if (made.has(id)) return made.get(id)
    const thing = told.objects[id]
    // The canvas has another picture each time.
    if (thing.kind === 'canvas') return (picture ??= shown())
    if (thing.kind === 'view' && told.objects[thing.by!].kind === 'canvas')
      return get(thing.by!).createView(...argsOf(thing))
    let one
    if (thing.kind === 'bundle') {
      const encoder = device.createRenderBundleEncoder(real(thing.args![0]))
      run(encoder, thing.cmds!)
      one = encoder.finish()
    } else one = (thing.by ? get(thing.by) : device)[thing.how](...argsOf(thing))
    made.set(id, one)
    return one
  }
  function run(to: any, commands: Command[]) {
    for (const [name, args, inner] of commands) {
      const pass = to[name](...args.map(real))
      if (inner) run(pass, inner)
    }
  }

  const helpers = new Map<string, GPURenderPipeline>()
  function helper(
    name: string,
    fragment: string,
    more: Partial<GPURenderPipelineDescriptor>,
    targets: GPUColorTargetState[],
  ) {
    if (!helpers.has(name)) {
      const module = device.createShaderModule({ code: whole + fragment })
      helpers.set(
        name,
        device.createRenderPipeline({
          layout: 'auto',
          vertex: { module },
          fragment: { module, targets },
          ...more,
        }),
      )
    }
    return helpers.get(name)!
  }
  const smooth = device.createSampler({ minFilter: 'linear', magFilter: 'linear' })
  const side = (texture: GPUTexture, mip: number, z: number) =>
    texture.createView({
      dimension: '2d',
      baseMipLevel: mip,
      mipLevelCount: 1,
      baseArrayLayer: z,
      arrayLayerCount: 1,
    })
  function steps(texture: GPUTexture, z: number) {
    const { format } = texture
    const pipeline = helper(
      format,
      `@group(0) @binding(0) var t:texture_2d<f32>;@group(0) @binding(1) var s:sampler;
      @fragment fn f(i:V)->@location(0) vec4f{return textureSampleLevel(t,s,i.uv,0.);}`,
      {},
      [{ format }],
    )
    const encoder = device.createCommandEncoder()
    for (let mip = 1; mip < texture.mipLevelCount; mip++) {
      const pass = encoder.beginRenderPass({
        colorAttachments: [{ view: side(texture, mip, z), loadOp: 'clear', storeOp: 'store' }],
      })
      pass.setPipeline(pipeline)
      pass.setBindGroup(
        0,
        device.createBindGroup({
          layout: pipeline.getBindGroupLayout(0),
          entries: [
            { binding: 0, resource: side(texture, mip - 1, z) },
            { binding: 1, resource: smooth },
          ],
        }),
      )
      pass.draw(3)
      pass.end()
    }
    device.queue.submit([encoder.finish()])
  }
  /** Depth can only be drawn. */
  function depth(
    texture: GPUTexture,
    { mip, z, x = 0, y, size: [w, h] }: Raw & { mip: number },
    bytes: Uint8Array<ArrayBuffer>,
  ) {
    const few = texture.format === 'depth16unorm'
    const plain = device.createTexture({ size: [w, h], format: few ? 'r16uint' : 'r32float', usage: 6 })
    device.queue.writeTexture({ texture: plain }, bytes, { bytesPerRow: (few ? 2 : 4) * w }, [w, h])
    const pipeline = helper(
      'depth ' + texture.format,
      `@group(0) @binding(0) var t:texture_2d<${few ? 'u32' : 'f32'}>;@group(0) @binding(1) var<uniform> begin:vec4i;
      @fragment fn f(i:V)->@builtin(frag_depth) f32{let v=textureLoad(t,vec2i(i.p.xy)-begin.xy,0).r;return ${few ? 'f32(v)/65535.' : 'v'};}`,
      { depthStencil: { format: texture.format, depthWriteEnabled: true, depthCompare: 'always' } },
      [],
    )
    const from = device.createBuffer({ size: 16, usage: 72 })
    device.queue.writeBuffer(from, 0, new Int32Array([x, y, 0, 0]))
    const encoder = device.createCommandEncoder()
    const pass = encoder.beginRenderPass({
      colorAttachments: [],
      depthStencilAttachment: {
        view: side(texture, mip, z),
        depthLoadOp: 'load',
        depthStoreOp: 'store',
      },
    })
    pass.setPipeline(pipeline)
    pass.setBindGroup(
      0,
      device.createBindGroup({
        layout: pipeline.getBindGroupLayout(0),
        entries: [
          { binding: 0, resource: plain.createView() },
          { binding: 1, resource: { buffer: from } },
        ],
      }),
    )
    pass.setScissorRect(x, y, w, h)
    pass.draw(3)
    pass.end()
    device.queue.submit([encoder.finish()])
    plain.destroy()
    from.destroy()
  }

  let before: Eye | undefined
  const seen = new DataView(data.buffer, data.byteOffset)
  function look(eye: Eye) {
    eye = { ...eye, size: [told.canvas.width, told.canvas.height], crisp: crispFor(eye, before) }
    const is = seenBy(eye, told.lens.eye, before)
    before = eye
    for (const mark of told.lens.marks) {
      const value = is(mark.kind, mark.was, mark.of)
      if (mark.run === undefined)
        device.queue.writeBuffer(get(mark.id), mark.at, Float32Array.from(value))
      else {
        const from = told.places[mark.run][0] + mark.at
        for (let i = 0; i < value.length; i++) seen.setFloat32(from + 4 * i, value[i], true)
      }
      if (mark.more) {
        const [run, places] = mark.more
        const [from] = told.places[run]
        places.forEach((at, i) => at < 0 || seen.setFloat32(from + at, value[i], true))
      }
    }
  }

  return {
    get,
    /** Every way to draw, side by side, as many at a time as `most`. */
    async ways(most = 16) {
      const of = told.order.filter((id) => told.objects[id].kind.endsWith('Pipeline'))
      const long = (id: number) => {
        const { fragment } = told.objects[id].args![0]
        return fragment ? told.objects[fragment.module.$].args![0].code.length : 0
      }
      const left = of.sort((a, b) => long(b) - long(a)).values()
      const some = async () => {
        for (const id of left) {
          const thing = told.objects[id]
          made.set(id, await (device as any)[thing.how + 'Async'](...argsOf(thing)))
        }
      }
      await Promise.all(Array.from({ length: most }, some))
    },
    put(raw: Raw, bytes: Uint8Array<ArrayBuffer>) {
      const one = get(raw.id)
      if (raw.mip === undefined) return device.queue.writeBuffer(one, raw.at!, bytes)
      if (one.format.startsWith('depth')) return depth(one, raw, bytes)
      device.queue.writeTexture(
        { texture: one, mipLevel: raw.mip, origin: [raw.x ?? 0, raw.y, raw.z] },
        bytes,
        { bytesPerRow: raw.row, rowsPerImage: raw.size[1] },
        [...raw.size, 1],
      )
    },
    paint({ id, z, size, y, flip }: Pictured, map: ImageBitmap) {
      const texture = get(id) as GPUTexture
      device.queue.copyExternalImageToTexture(
        { source: map, origin: [0, y], flipY: !!flip },
        { texture, origin: [0, 0, z] },
        size,
      )
      if (texture.mipLevelCount > 1) steps(texture, z)
    },
    /** Draws it for the eye of the record, or for another one. */
    draw(eye = told.lens.eye) {
      picture = undefined
      look(eye)
      const { queue } = device
      for (const [name, args] of told.frame)
        if (name === 'writeBuffer') queue.writeBuffer(get(args[0].$), args[1], real(args[2]))
        else if (name === 'writeTexture')
          queue.writeTexture(real(args[0]), real(args[1]), args[2], args[3])
        else if (name === 'submit')
          for (const id of args) {
            const encoder = device.createCommandEncoder()
            run(encoder, told.objects[id].cmds!)
            queue.submit([encoder.finish()])
          }
      const encoder = device.createCommandEncoder()
      for (const [drawn, read] of told.last) {
        const texture = get(drawn) as GPUTexture
        encoder.copyTextureToTexture({ texture }, { texture: get(read) }, [
          texture.width,
          texture.height,
        ])
      }
      queue.submit([encoder.finish()])
      return picture as GPUTexture | undefined
    },
  }
}
