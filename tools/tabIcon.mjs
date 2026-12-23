// node tools/tabIcon.mjs • the tab and home screen icons, in public/icons
//
// Simon asked for "a small version of the red part of the intro illustration"
// (2026-12-23). The home screen sizes are Bonfils' print itself, cut from the
// opening poster. At tab size its lines turn to pink mush, so there the woman and
// her flower basket are redrawn over it as one solid shape, in the poster's own
// coordinates (911 wide) and red.
import { mkdirSync } from 'node:fs'
import sharp from 'sharp'

const out = 'public/icons'
mkdirSync(out, { recursive: true })
const paper = '#efe9dd'
const blossoms = [
  [456, 298, 36],
  [362, 314, 26],
  [550, 314, 26],
]
  .map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${paper}"/>`)
  .join('')
const figure = `
    <path fill="#e8393a" d="M238 362 262 318 250 300 292 292 300 262 345 268 372 238 410 250 456 230 502 250 540 238 567 268 612 262 620 292 662 300 650 318 676 362 662 440 640 400 628 455 604 372Q456 340 308 372L284 455 272 400 250 440Z"/>
    <g transform="translate(0 22)">
    <circle cx="452" cy="410" r="40" fill="#e8393a"/>
    <path d="M312 360Q330 440 392 474L505 462M520 455 592 356" fill="none" stroke="#e8393a" stroke-width="34" stroke-linecap="round" stroke-linejoin="round"/>
    <path fill="#e8393a" d="M490 446 545 440 588 505 582 590 565 670 535 745 495 774 435 748 350 712 375 665 412 610 478 566 500 530Z"/>
    <path fill="#e8393a" d="M556 440C650 480 690 590 608 668 625 600 612 535 580 490Z"/>
    <path d="M500 745 632 712 668 768" fill="none" stroke="#e8393a" stroke-width="38" stroke-linejoin="round"/>
    <path fill="#e8393a" d="M352 705 440 740 400 850 330 850Z"/>
    </g>`
const tab = (flowers) =>
  Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="227 226 458 458">
    <rect x="227" y="226" width="458" height="458" rx="55" fill="${paper}"/>${figure}${flowers}</svg>`)

// The blossoms are less than three pixels wide at 16, and only blur the basket.
for (const [size, flowers] of [
  [16, ''],
  [32, blossoms],
  [48, blossoms],
])
  await sharp(tab(flowers)).resize(size, size).png().toFile(`${out}/${size}.png`)
for (const size of [180, 192, 512])
  await sharp('public/poster.jpg')
    .extract({ left: 243, top: 309, width: 768, height: 768 })
    .resize(size, size)
    .png({ palette: true, colours: 64, dither: 0 })
    .toFile(`${out}/${size}.png`)
