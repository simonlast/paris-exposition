// For a page that draws WebGPU in software . There a picture that is sent
// as an ImageBitmap takes three times its size until the whole frame is done, and a first view
// of the fair needs more than the browser can hold. The same bytes sent as plain numbers, with
// the card told to begin now and then, take their size once.
{
  const queue = GPUQueue.prototype
  const copy = queue.copyExternalImageToTexture,
    write = queue.writeTexture
  let gl, picture
  const bytesOf = (bitmap, x, y, w, h) => {
    if (!gl) {
      gl = new OffscreenCanvas(1, 1).getContext('webgl2')
      picture = gl.createTexture()
      gl.bindTexture(gl.TEXTURE_2D, picture)
      gl.bindFramebuffer(gl.FRAMEBUFFER, gl.createFramebuffer())
      gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE)
    }
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, bitmap)
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, picture, 0)
    const bytes = new Uint8Array(4 * w * h)
    gl.readPixels(x, y, w, h, gl.RGBA, gl.UNSIGNED_BYTE, bytes)
    return bytes
  }
  let sent = 0
  const told = (on, bytes) => {
    if ((sent += bytes) < 64e6) return
    sent = 0
    on.submit([])
  }
  queue.copyExternalImageToTexture = function (from, to, size) {
    const [w, h = 1] = size
    const plain =
      from.source instanceof ImageBitmap &&
      !from.flipY &&
      !to.premultipliedAlpha &&
      /^rgba8unorm/.test(to.texture.format)
    if (!plain) return copy.call(this, from, to, size)
    const [x = 0, y = 0] = from.origin ?? []
    const { texture, mipLevel, origin } = to
    write.call(
      this,
      { texture, mipLevel, origin },
      bytesOf(from.source, x, y, w, h),
      { bytesPerRow: 4 * w },
      [w, h],
    )
    told(this, 4 * w * h)
  }
  queue.writeTexture = function (to, data, layout, size) {
    write.call(this, to, data, layout, size)
    const [w, h = 1, d = 1] = size
    told(this, (layout.bytesPerRow ?? 4 * w) * h * d)
  }

  // While shapes are still on their way there is no need to work out light or shadow. With
  // `blind` only the choice of shapes goes on, and what hides what. Pictures with four samples
  // stay empty, and no triangle is listed for shadows, which takes most of the time.
  // The great shadow map is made square by square and never again, so it is left alone.
  const soft = (window.soft = { blind: false })
  const great = 8192
  const lit = new WeakSet(),
    shade = new WeakSet(),
    spared = new WeakSet(),
    // What the eye sees is listed first without a finish, and that says what hides what.
    names = new WeakSet(),
    needed = new WeakSet()
  const look = GPUTexture.prototype.createView
  GPUTexture.prototype.createView = function (how) {
    const view = look.call(this, how)
    if (this.sampleCount > 1 && this.format === 'rg11b10ufloat') lit.add(view)
    if (this.format === 'r8unorm' && this.width < great) shade.add(view)
    if (this.format === 'rg16uint') names.add(view)
    return view
  }
  // The list that the card made last, for the picture that comes next.
  let list
  const { beginRenderPass, beginComputePass } = GPUCommandEncoder.prototype
  GPUCommandEncoder.prototype.beginComputePass = function (what) {
    const pass = beginComputePass.call(this, what)
    if (/^pieces: (corners|whole)/.test(what?.label ?? '')) {
      const go = pass.dispatchWorkgroupsIndirect
      pass.dispatchWorkgroupsIndirect = function (args, at) {
        list = args
        if (!(soft.blind && spared.has(args) && !needed.has(args))) go.call(this, args, at)
      }
    }
    return pass
  }
  GPUCommandEncoder.prototype.beginRenderPass = function (what) {
    const pass = beginRenderPass.call(this, what)
    const views = [...what.colorAttachments].filter(Boolean).map(({ view }) => view)
    const light = views.some((view) => lit.has(view)),
      dark = views.some((view) => shade.has(view))
    if (list && views.some((view) => names.has(view))) needed.add(list)
    if (list && dark && !needed.has(list)) spared.add(list)
    if (views.length) list = undefined
    if (soft.blind && (light || dark)) {
      const none = () => {}
      for (const way of ['draw', 'drawIndexed', 'drawIndirect', 'drawIndexedIndirect', 'executeBundles'])
        pass[way] = none
    }
    return pass
  }
  /** Shadows wait while `blind`, and are all drawn anew after it, as mirrors are. */
  soft.hold = (joined) => {
    const { recast, mirrorsLate } = joined
    let owed = 0,
      dim = 0
    joined.recast = () => !soft.blind && (owed-- > 0 || recast())
    // Mirrors stay empty while blind, but tell what they need, or nothing gets finer again.
    joined.mirrorsLate = () => (!soft.blind && dim-- > 0) || mirrorsLate()
    soft.open = () => {
      soft.blind = false
      owed = dim = 1
    }
  }
}
