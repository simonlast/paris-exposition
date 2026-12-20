import assert from 'node:assert/strict'
import { inflateSync } from 'node:zlib'
import * as T from 'three'

// Read the linear, single-channel, unfiltered PNG emitted by planarSky.
// Match the texture's bilinear samples, including TextureLoader's Y flip.
export function visibility(png) {
  const w = png.readUInt32BE(16),
    h = png.readUInt32BE(20)
  const start = png.indexOf('IDAT') + 4
  const data = inflateSync(png.subarray(start, start + png.readUInt32BE(start - 8)))
  assert.equal(data.length, (w + 1) * h)
  for (let i = 0; i < h; i++) assert.equal(data[i * (w + 1)], 0)
  return ({ x: u, y: v }) => {
    const x = u * w - 0.5,
      y = (1 - v) * h - 0.5
    const i = Math.floor(x),
      j = Math.floor(y)
    assert.ok(i >= 0 && j >= 0 && i + 1 < w && j + 1 < h)
    const offset = j * (w + 1) + 1 + i
    const line = (k) => T.MathUtils.lerp(data[k], data[k + 1], x - i)
    return T.MathUtils.lerp(line(offset), line(offset + w + 1), y - j) / 255
  }
}
