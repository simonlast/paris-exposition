// Packs the pictures of the first steps (tools/makeOutlook.mjs) for src/loading/outlook.ts.
import { mkdirSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import sharp from 'sharp'
import { kept, names } from './outlook.mjs'

/**
 * `places` are where they were taken (`Way` in src/loading/outlook.worker.ts), the entrance first, and `shots` the six of each: the picture
 * and how far away all in it is, both `side` dots wide. The entrance keeps its size, as visitors
 * stand there longest. The others are for eyes that move.
 */
export async function keepOutlook(places, shots, side, wide = Math.min(side, 1536), deep = 1152) {
  mkdirSync(kept, { recursive: true })
  // What an earlier, longer way left would only lie there.
  for (const file of readdirSync(kept)) if (/^(sight|far)-/.test(file)) rmSync(join(kept, file))
  const sizes = []
  const write = async (picture, name, how) =>
    sizes.push([name, (await picture.webp(how).toFile(join(kept, name + '.webp'))).size])
  const together = (parts, size) =>
    sharp({ create: { width: 3 * size, height: 2 * size, channels: 3, background: '#000' } }).composite(
      parts.map((input, i) => ({ input, left: (i % 3) * size, top: Math.floor(i / 3) * size })),
    )
  for (const [k, faces] of shots.entries()) {
    if (!k) {
      for (const [i, { sight }] of faces.entries())
        await write(sharp(sight), names[i], { quality: 86, smartSubsample: true })
      const little = 256
      const parts = faces.map(async ({ sight }, i) => ({
        input: await sharp(sight).resize(little, little).png().toBuffer(),
        left: i * little,
        top: 0,
      }))
      const all = { width: 6 * little, height: little, channels: 3, background: '#000' }
      await write(sharp({ create: all }).composite(await Promise.all(parts)), 'small', { quality: 80 })
    } else {
      const parts = faces.map(({ sight }) => sharp(sight).resize(wide, wide).png().toBuffer())
      await write(together(await Promise.all(parts), wide), `sight-${k}`, {
        quality: 78,
        smartSubsample: true,
      })
    }
    // One dot stands for its neighbours. Distances that are mixed belong to nothing.
    const parts = faces.map(({ far }) =>
      sharp(far).resize(deep, deep, { kernel: 'nearest', fastShrinkOnLoad: false }).png().toBuffer(),
    )
    await write(together(await Promise.all(parts), deep), `far-${k}`, { lossless: true, effort: 6 })
  }
  writeFileSync(join(kept, 'way.json'), JSON.stringify(places) + '\n')
  console.log(sizes.map(([name, size]) => `${name} ${(size / 1e6).toFixed(2)}`).join(', ') + ' MB')
}
