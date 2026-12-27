// Make baked files again. Without a name it lists them.
//   npm run bake -- shelter
import { spawnSync } from 'node:child_process'
import { assets } from './assets.mjs'

const [name, ...more] = process.argv.slice(2)
const bakes = assets.filter((a) => a.make)
const one = bakes.find((a) => a.name === name)
if (!one) {
  if (name) console.error(`Nothing here is called ${name}.`)
  console.log(bakes.map((a) => `${a.name.padEnd(14)}${a.make}`).join('\n'))
  process.exit(name ? 1 : 0)
}
process.exit(spawnSync('node', [...one.make.split(' '), ...more], { stdio: 'inherit' }).status ?? 1)
