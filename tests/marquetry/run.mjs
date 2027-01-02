// The renderer drawn in a browser, against three.js alone.
//   npm run test:renderer -- motion       every frame while the eye moves and files come late
//   npm run test:renderer -- webgpu       WebGPU draws what WebGL draws
//   npm run test:renderer -- hard [name]  things added early, a full store, a lost card
//   npm run test:renderer -- walkUp       fine ornament keeps its tone as one walks up to it
//   npm run test:renderer -- fewerDots    fewer dots in motion, but the same shapes
//   npm run test:renderer -- rough        a scene at a lower level has no holes and is the same whenever one stops
//   npm run test:renderer -- scale        a scene a thousand times larger is drawn from the same pieces
//   npm run test:renderer -- small        tiny triangles finished at their corners look as before
//   npm run test:renderer -- recalled     a table on the card has a place for every piece in view
//   npm run test:renderer -- roofGlass    sun past the thin bars of a roof light falls without stairs
//   npm run test:renderer -- closer       a picture close by gets all its dots, and gives them back
//   npm run test:renderer -- between      a picture moved to where the eye is looks like one drawn there
// Without a name the first two run. What follows the name is handed on.
import { spawnSync } from 'node:child_process'

const [name, ...more] = process.argv.slice(2)
const all = [
  'motion',
  'webgpu',
  'hard',
  'walkUp',
  'fewerDots',
  'rough',
  'small',
  'scale',
  'between',
  'closer',
  'recalled',
  'roofGlass',
]
if (name && !all.includes(name)) {
  console.error('Choose one of: ' + all.join(', '))
  process.exit(1)
}
for (const test of name ? [name] : all.slice(0, 2)) {
  const { status } = spawnSync('node', [`tests/marquetry/${test}.mjs`, ...more], { stdio: 'inherit' })
  if (status !== 0) process.exit(status ?? 1)
}
