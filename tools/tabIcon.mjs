// node tools/tabIcon.mjs • the tab and home screen icons, in public/icons
//
// A rose seen from above, in the manner of 1925: a black disc with two rings cut out of it,
// each a little lower than the last. Simon picked it on 23 December 2026.
import { mkdirSync, writeFileSync } from 'node:fs'
import sharp from 'sharp'

const out = 'public/icons'
mkdirSync(out, { recursive: true })

const circle = (y, r) => `M${8 - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0Z`
// From the edge inwards, ink and gap by turns.
const rose = circle(8, 8) + circle(9, 6.125) + circle(9, 4.875) + circle(10, 3.325) + circle(10, 2.075)
const drawing = (inside, size = '') =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16"${size}>${inside}</svg>\n`

// Browsers that take a drawing show it white where the system is dark.
writeFileSync(
  `${out}/rose.svg`,
  drawing(
    `<style>@media (prefers-color-scheme:dark){path{fill:#fff}}</style><path fill-rule="evenodd" d="${rose}"/>`,
  ),
)
for (const size of [16, 32, 48, 180, 192, 512]) {
  // An iPhone puts black behind a transparent icon, which would hide a black rose.
  const phone = size === 180
  const inside = phone
    ? `<path fill="#f4efe6" d="M0 0h16v16H0z"/><g transform="translate(2.8 2.8) scale(.65)"><path fill-rule="evenodd" d="${rose}"/></g>`
    : `<path fill-rule="evenodd" d="${rose}"/>`
  await sharp(Buffer.from(drawing(inside, ` width="${size}" height="${size}"`)))
    .png()
    .toFile(`${out}/${size}.png`)
}
