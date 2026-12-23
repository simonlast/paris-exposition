// node tools/tabIcon.mjs • the tab and home screen icons, in public/icons
//
// The year as Bonfils drew it on the opening poster, 19 above 25, black on a transparent
// background, as Simon asked (2026-12-23). tools/yearTrace.py follows the poster's digits.
import { mkdirSync, readFileSync } from 'node:fs'
import sharp from 'sharp'

const out = 'public/icons'
mkdirSync(out, { recursive: true })
const { high, wide, ...digits } = JSON.parse(readFileSync('tools/year.json', 'utf8'))

for (const size of [16, 32, 48, 180, 192, 512]) {
  // An iPhone puts black behind a transparent icon, which would hide black digits, and it
  // rounds the corners off.
  const phone = size === 180,
    room = phone ? 122 : size
  // At 16 px the rows and the stem of the 1 fall on whole pixels.
  const tall = size === 16 ? 7 : room * (15 / 32),
    between = room - 2 * tall,
    scale = tall / high
  const apart = (wide / 2 + 0.11 * high) * scale
  const columns = size === 16 ? [4, 11.5] : [size / 2 - apart, size / 2 + apart]
  const paths = [...'1925'].map((d, i) => {
    const y = (size - room) / 2 + (i > 1 ? tall + between : 0)
    return `<path transform="translate(${columns[i % 2]} ${y}) scale(${scale})" d="${digits[d]}"/>`
  })
  const paper = phone ? `<rect width="${size}" height="${size}" fill="#f4efe6"/>` : ''
  // Drawn eight times as large and made smaller, for clean edges.
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${size} ${size}" width="${8 * size}" height="${8 * size}">${paper}<g fill-rule="evenodd">${paths.join('')}</g></svg>`
  await sharp(await sharp(Buffer.from(svg)).png().toBuffer())
    .resize(size, size, { kernel: 'cubic' })
    .png()
    .toFile(`${out}/${size}.png`)
}
