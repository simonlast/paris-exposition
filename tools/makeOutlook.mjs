// Takes the view all round from the entrance, in which visitors look about while the fair is still
// being built behind it (src/outlook.ts). Run it on a Mac after the build whose view it shows, and
// commit tools/outlook. In software (HERE=1) it takes most of an hour: only for trying things out.
//   MARQUETRY=1 npm run build && node tools/makeOutlook.mjs [--side=2304]
import { mkdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import sharp from 'sharp'
import { root } from './library.mjs'
import { kept, names } from './outlook.mjs'
import { visit } from './visit.mjs'

const side = Number(process.argv.find((a) => a.startsWith('--side='))?.slice(7) ?? 2304)
const more = 1.1
const mac = process.platform === 'darwin'
if (!mac && !process.env.HERE) throw Error('Only a Mac draws this in good time')
process.env.MARQUETRY = '1'
process.env.LIBRARY ??= 'near'
const wide = 2 * Math.round((side * more) / 2)
const pictures = await visit({
  module: '/tools/outlookPage.js',
  call: 'allRound',
  before: `const none = () => {}
window.renderProbe = { begin: none, end: none, frame: none, present: none, unseen: true }
${mac ? '' : readFileSync(join(root, 'tools/soft.js'), 'utf8')}`,
  word: 'outlook',
  say: console.log,
  width: wide,
  height: wide,
})
mkdirSync(kept, { recursive: true })
const edge = (wide - side) / 2
const cut = await Promise.all(
  pictures.map((text) =>
    sharp(Buffer.from(text, 'base64'))
      .removeAlpha()
      .extract({ left: edge, top: edge, width: side, height: side })
      .png()
      .toBuffer(),
  ),
)
const sizes = []
for (const [i, picture] of cut.entries())
  sizes.push(
    (
      await sharp(picture)
        .webp({ quality: 86, smartSubsample: true })
        .toFile(join(kept, names[i] + '.webp'))
    ).size,
  )
const little = 256
const parts = await Promise.all(
  cut.map(async (picture, i) => ({
    input: await sharp(picture).resize(little, little).png().toBuffer(),
    left: i * little,
    top: 0,
  })),
)
const small = await sharp({
  create: { width: 6 * little, height: little, channels: 3, background: '#000' },
})
  .composite(parts)
  .webp({ quality: 80 })
  .toFile(join(kept, 'small.webp'))
console.log(
  `${sizes.map((n) => (n / 1e6).toFixed(1)).join(', ')} MB, small ${(small.size / 1e3).toFixed(0)} kB`,
)
process.exit()
