// What the drawn tests share: a browser with WebGPU, and pictures side by side.
import { chromium } from 'playwright'
import { existsSync } from 'node:fs'
import { deflateSync } from 'node:zlib'

const local = '/opt/pw-browsers/chromium'

/** Whether the tests draw on the graphics card of a Mac. They draw in software otherwise. */
export const onCard = process.argv.includes('--gpu')

export const openBrowser = () =>
  chromium.launch({
    ...(onCard ? { channel: 'chromium' } : {}),
    ...(existsSync(local) ? { executablePath: local } : {}),
    args: onCard
      ? ['--use-angle=metal', '--ignore-gpu-blocklist', '--enable-unsafe-webgpu']
      : [
          '--use-angle=swiftshader',
          '--enable-unsafe-swiftshader',
          '--enable-unsafe-webgpu',
          '--enable-features=Vulkan',
          '--use-webgpu-adapter=swiftshader',
          // As many pictures a stage as a Mac has, 48. They are rounded down to 16 otherwise.
          '--disable-dawn-features=tiered_adapter_limits',
        ],
  })

function png(width, height, rows) {
  const table = Array.from({ length: 256 }, (_, n) => {
    for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1
    return n >>> 0
  })
  const chunk = (name, data) => {
    const body = Buffer.concat([Buffer.from(name), data])
    let crc = 0xffffffff
    for (const v of body) crc = table[(crc ^ v) & 255] ^ (crc >>> 8)
    const [size, end] = [Buffer.alloc(4), Buffer.alloc(4)]
    size.writeUInt32BE(data.length)
    end.writeUInt32BE((crc ^ 0xffffffff) >>> 0)
    return Buffer.concat([size, body, end])
  }
  const head = Buffer.alloc(13)
  head.writeUInt32BE(width)
  head.writeUInt32BE(height, 4)
  head.set([8, 2], 8)
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk('IHDR', head),
    chunk('IDAT', deflateSync(rows)),
    chunk('IEND', Buffer.alloc(0)),
  ])
}
/** Two pictures and where they differ, side by side. */
export function sheet(a, b, width, height) {
  const rows = Buffer.alloc(height * (1 + 9 * width))
  for (let y = 0; y < height; y++)
    for (let x = 0; x < width; x++)
      for (let k = 0; k < 3; k++) {
        const from = 4 * ((height - 1 - y) * width + x) + k,
          to = y * (1 + 9 * width) + 1 + 3 * x + k
        rows[to] = a[from]
        rows[to + 3 * width] = b[from]
        rows[to + 6 * width] = Math.min(255, 4 * Math.abs(a[from] - b[from]))
      }
  return png(3 * width, height, rows)
}
