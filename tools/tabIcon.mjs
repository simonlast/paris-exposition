// node tools/tabIcon.mjs • the tab and home screen icons, in public/icons
//
// Straight cuts from the opening poster, made smaller and nothing else. Simon did not
// want it redrawn: "just crop a nice part of it" (2026-12-23). At tab size only the
// large rose of the basket can be read. The home screen has room for the dancer.
import { mkdirSync } from 'node:fs'
import sharp from 'sharp'

const out = 'public/icons'
mkdirSync(out, { recursive: true })
const square = (left, top, width) => ({ left, top, width, height: width })
const rose = square(560, 351, 143)
const dancer = square(243, 309, 768)

for (const [part, sizes] of [
  [rose, [16, 32, 48]],
  [dancer, [180, 192, 512]],
])
  for (const size of sizes)
    await sharp('public/poster.jpg').extract(part).resize(size, size).png().toFile(`${out}/${size}.png`)
