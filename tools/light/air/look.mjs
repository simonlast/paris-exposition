// Draws random places at eye height with the soft light in the air and as the page is today, one beside the other
// in name, to look for dark patches and hard edges that chosen views miss.
//   node tools/light/air/look.mjs <folder> [--gpu | --new] --air=NAME [--part=0/3] [--places=42] [--seed=7] [--only=air]
//     [--truth]  as a third, light traced for every dot, from public/light/truth (truth.py)
//     [--rest=240]  frames until the picture is taken: in software the light needs more to come in whole
//     [--at=bridge:13,0,1.72,-90,5;…]  places of one's own and larger pictures: name:x,z,height,yaw,pitch
// Each place gives NN-air.jpg and NN-today.jpg, and places.json tells where it is.
import { mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { leads } from '../../../src/app/flight.ts'
import { walkable } from '../../../src/world/model.ts'
import { openStage } from '../../stage.mjs'

const args = process.argv.slice(2)
const option = (name, fallback) =>
  args.find((a) => a.startsWith('--' + name + '='))?.slice(name.length + 3) ?? fallback
const folder = args.find((a) => !a.startsWith('--'))
const [part, parts] = option('part', '0/1').split('/').map(Number)
let seed = Number(option('seed', 7))
const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647
const at = option('at', '')
const places = at
  ? at.split(';').map((text) => {
      const [name, pose] = text.split(':')
      const [x, z, y, yaw, pitch] = pose.split(',').map(Number)
      return { name, x, z, y, yaw, pitch }
    })
  : []
while (!at && places.length < Number(option('places', 42))) {
  const [x, z] = [-724 + 1126 * random(), -290 + 876 * random()]
  const yaw = 360 * random()
  if (walkable(x, z) && leads(x, z)) places.push({ x, z, yaw })
}
// Neighbours go together, as they share most of what has to be loaded.
const mine = places
  .map((place, i) => ({ name: String(i).padStart(2, '0'), y: 1.62, pitch: -4, ...place }))
  .sort((a, b) => a.x - b.x)
  .filter((_, i, all) => Math.floor((i * parts) / all.length) === part)
mkdirSync(folder, { recursive: true })
writeFileSync(join(folder, `places-${part}.json`), JSON.stringify(mine, null, 1))
const long = at ? 1920 : 1280
for (const [name, query, those = mine] of [
  ['today', ''],
  ...(option('air') ? [['air', '&air=' + option('air')]] : []),
  ...(args.includes('--truth') ? mine.map((one) => ['truth', '&truth=' + one.name, [one]]) : []),
]) {
  if (option('only', name) !== name) continue
  const view = (one) => ({ ...one, walk: true, aspect: 1.6, rest: Number(option('rest', 60)) })
  const { page, close } = await openStage({
    width: long + 100,
    height: long / 1.6 + 100,
    gpu: args.includes('--gpu'),
    asSite: true,
    query,
  })
  // An import that fails names only the first file of all, so the one at fault is told here.
  page.on('response', (r) => r.status() >= 400 && console.warn(r.status(), r.url()))
  page.on('requestfailed', (r) => console.warn(r.failure()?.errorText, r.url()))
  await page.evaluate(async (first) => {
    const { start } = await import('/tools/locatePage.js')
    window.locate = await start(window.view, first)
  }, view(those[0]))
  for (const one of those) {
    const { picture } = await page.evaluate(([v, l]) => window.locate(v, l), [view(one), long])
    writeFileSync(join(folder, `${one.name}-${name}.jpg`), Buffer.from(picture.split(',')[1], 'base64'))
    console.log(one.name, name, Math.round(process.uptime()) + ' s')
  }
  await close()
}
