// The gate's own extra work for the card, so that it is as late as a slower one.
;(function loader() {
  window.gateLoad = (device) => {
    const code = `@group(0) @binding(0) var<uniform> n:vec4u;
      @vertex fn v(@builtin(vertex_index) i:u32)->@builtin(position) vec4f{return vec4f(f32(i&1)*4-1,f32(i>>1)*4-1,0,1);}
      @fragment fn f(@builtin(position) p:vec4f)->@location(0) vec4f{var a=p.x;for(var i=0u;i<n.x;i++){a=fract(sin(a+p.y)*43758.5);}return vec4f(a);}`
    const module = device.createShaderModule({ code })
    const pipeline = device.createRenderPipeline({
      layout: 'auto',
      vertex: { module },
      fragment: { module, targets: [{ format: 'rgba8unorm' }] },
    })
    const target = device
      .createTexture({ size: [1024, 1024], format: 'rgba8unorm', usage: 16 })
      .createView()
    const buffer = device.createBuffer({ size: 16, usage: 72 })
    const group = device.createBindGroup({
      layout: pipeline.getBindGroupLayout(0),
      entries: [{ binding: 0, resource: { buffer } }],
    })
    return (times) => {
      device.queue.writeBuffer(buffer, 0, new Uint32Array([times, 0, 0, 0]))
      const encoder = device.createCommandEncoder()
      const pass = encoder.beginRenderPass({
        colorAttachments: [{ view: target, loadOp: 'clear', storeOp: 'store' }],
      })
      pass.setPipeline(pipeline)
      pass.setBindGroup(0, group)
      pass.draw(3)
      pass.end()
      return encoder.finish()
    }
  }
})()
