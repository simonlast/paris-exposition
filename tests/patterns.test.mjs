import assert from 'node:assert/strict'
import test from 'node:test'
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import sharp from 'sharp'

for (const one of readdirSync('tools/patterns')) {
  const name = one.replace('.glsl', ''),
    file = `public/patterns/${name}.webp`
  test(`${name}: its picture is there, keeps how far things stand out, and begins again without a seam`, async () => {
    assert.ok(existsSync(file), `node tools/patterns.mjs ${name}`)
    const { data, info } = await sharp(file).raw().toBuffer({ resolveWithObject: true })
    const { width, height, channels } = info
    assert.equal(channels, 4)
    // A side that is a power of two has coarser copies that repeat as well.
    for (const side of [width, height]) assert.equal(Math.log2(side) % 1, 0)
    // From one edge over to the other it changes no more than anywhere within.
    const off = (a, b, n, step) => {
      let sum = 0
      for (let i = 0; i < n; i++)
        sum += Math.abs(data[4 * (a + i * step) + 3] - data[4 * (b + i * step) + 3])
      return sum / n
    }
    const columns = Array.from({ length: width - 1 }, (_, x) => off(x, x + 1, height, width))
    const rows = Array.from({ length: height - 1 }, (_, y) => off(y * width, (y + 1) * width, width, 1))
    assert.ok(off(width - 1, 0, height, width) <= Math.max(...columns), 'left and right')
    assert.ok(off((height - 1) * width, 0, width, 1) <= Math.max(...rows), 'top and foot')
  })
}
test('No finish lays its own bricks where a picture of them is', () => {
  const text = readFileSync('src/places/italy/materials.ts', 'utf8')
  assert.ok(!/brickSize|float far=/.test(text))
})
