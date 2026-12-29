// Starting and ending a step costs the card time, even with nothing in it, and a picture has
// dozens of short computing steps. Those that follow each other, with no copy and no drawing
// between them, become one. The card still waits between two that need each other's numbers.

/** The same encoder, which joins its computing steps. */
export function inOne(encoder: GPUCommandEncoder): GPUCommandEncoder {
  let open: GPUComputePassEncoder | undefined
  const close = () => {
    if (!open) return
    GPUComputePassEncoder.prototype.end.call(open)
    open = undefined
  }
  const start = encoder.beginComputePass
  const own: Record<string, unknown> = {
    beginComputePass(how?: GPUComputePassDescriptor) {
      // One that is timed stays by itself.
      if (how?.timestampWrites) {
        close()
        return start.call(encoder, how)
      }
      // Whoever ends a step leaves it open for the next.
      return (open ??= Object.assign(start.call(encoder, how), { end() {} }))
    },
  }
  for (const does of [
    'beginRenderPass',
    'clearBuffer',
    'copyBufferToBuffer',
    'copyBufferToTexture',
    'copyTextureToBuffer',
    'copyTextureToTexture',
    'finish',
    'resolveQuerySet',
  ] as const) {
    const now = encoder[does] as (...all: unknown[]) => unknown
    own[does] = (...all: unknown[]) => {
      close()
      return now.apply(encoder, all)
    }
  }
  return Object.assign(encoder, own)
}
