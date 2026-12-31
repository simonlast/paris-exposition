// Runs in the page before anything else. The card then says that it can do what one in a Mac
// can, and makes neither shaders nor pipelines for drawing, and draws nothing. So a page
// without a graphics card asks for just what a visitor's page will ask for.
const none = () => {}
const has = Object.getOwnPropertyDescriptor(GPUAdapter.prototype, 'features').get
for (const kind of [GPUAdapter, GPUDevice])
  Object.defineProperty(kind.prototype, 'features', { get: () => ({ has: () => true }) })
const request = GPUAdapter.prototype.requestDevice
GPUAdapter.prototype.requestDevice = function ({ requiredFeatures, ...rest }) {
  const real = has.call(this)
  return request.call(this, { ...rest, requiredFeatures: requiredFeatures.filter((f) => real.has(f)) })
}
const drawn = new WeakSet()
const { createShaderModule, createRenderPipeline } = GPUDevice.prototype
// Those that only work inside the card stay real, as they say themselves how they are laid out.
GPUDevice.prototype.createShaderModule = function (text) {
  if (!text.code.startsWith('diagnostic')) return createShaderModule.call(this, text)
  const shader = { getCompilationInfo: async () => ({ messages: [] }) }
  drawn.add(shader)
  return shader
}
GPUDevice.prototype.createRenderPipeline = function (way) {
  if (!drawn.has(way.vertex.module)) return createRenderPipeline.call(this, way)
  const pipeline = { label: '' }
  drawn.add(pipeline)
  return pipeline
}
const { createRenderPipelineAsync } = GPUDevice.prototype
GPUDevice.prototype.createRenderPipelineAsync = async function (way) {
  return drawn.has(way.vertex.module)
    ? this.createRenderPipeline(way)
    : createRenderPipelineAsync.call(this, way)
}
for (const { prototype } of [GPURenderPassEncoder, GPURenderBundleEncoder]) {
  const { setPipeline } = prototype
  prototype.setPipeline = function (pipeline) {
    if (!drawn.has(pipeline)) setPipeline.call(this, pipeline)
  }
  for (const name of ['draw', 'drawIndexed', 'drawIndirect', 'drawIndexedIndirect'])
    prototype[name] = none
}
// Nor does anyone look at what is sent to it, which would take 5 GB.
for (const name of ['writeBuffer', 'writeTexture', 'copyExternalImageToTexture'])
  GPUQueue.prototype[name] = none
for (const name of ['dispatchWorkgroups', 'dispatchWorkgroupsIndirect'])
  GPUComputePassEncoder.prototype[name] = none
