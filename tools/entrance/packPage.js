// In the page of pack.mjs: says which pictures of a record a file of the site decodes to, to the last
// dot, by the browser's own decoder, as that is what a visitor's page will use.
const hash = async (bytes) =>
  [...new Uint8Array(await crypto.subtle.digest('SHA-1', bytes))]
    .slice(0, 10)
    .map((x) => x.toString(16).padStart(2, '0'))
    .join('')

/** `wanted`: by width, [height, numbers a dot] of every picture whose file is looked for. */
export async function hashFiles(names, wanted) {
  const adapter = await navigator.gpu.requestAdapter()
  const device = await adapter.requestDevice()
  const told = []
  const left = names.values()
  const some = async () => {
    for (const name of left) {
      const blob = await (await fetch('/' + name)).blob()
      const map = await createImageBitmap(blob, {
        premultiplyAlpha: 'none',
        colorSpaceConversion: 'none',
      })
      const { width, height } = map
      const wants = (wanted[width] ?? []).filter(([h]) => height % h === 0)
      if (!wants.length || Math.max(width, height) > 8192) {
        map.close()
        continue
      }
      const texture = device.createTexture({ size: [width, height], format: 'rgba8unorm', usage: 0x17 })
      device.queue.copyExternalImageToTexture({ source: map }, { texture }, [width, height])
      const row = Math.ceil((4 * width) / 256) * 256
      const buffer = device.createBuffer({ size: row * height, usage: 9 })
      const encoder = device.createCommandEncoder()
      encoder.copyTextureToBuffer({ texture }, { buffer, bytesPerRow: row }, [width, height])
      device.queue.submit([encoder.finish()])
      await buffer.mapAsync(1)
      const dots = new Uint8Array(buffer.getMappedRange())
      for (const [high, across] of wants)
        for (let y = 0; y < height; y += high)
          for (const flip of [0, 1]) {
            const slice = new Uint8Array(width * high * across)
            for (let r = 0; r < high; r++) {
              const from = row * (y + (flip ? high - 1 - r : r))
              const line = dots.subarray(from, from + 4 * width)
              if (across === 4) slice.set(line, r * width * 4)
              else
                for (let x = 0; x < width; x++)
                  for (let k = 0; k < across; k++) slice[(r * width + x) * across + k] = line[4 * x + k]
            }
            told.push([`${width}x${high}x${across} ${await hash(slice)}`, name, y, flip])
          }
      buffer.destroy()
      texture.destroy()
      map.close()
    }
  }
  await Promise.all([some(), some(), some(), some()])
  return told
}
