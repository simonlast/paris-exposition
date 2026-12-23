import { look, valley } from './valley.ts'
import { stage } from './stage.ts'

// Drag to look, arrow keys or WASD to walk. ?plain draws with three.js alone, and
// ?walkers=5000 or ?trees=600 make more of it.
const asked = new URLSearchParams(location.search)
const number = (name: string) => (asked.has(name) ? Number(asked.get(name)) : undefined)
const canvas = document.querySelector('canvas')!

let [x, z, yaw, pitch] = [0, 9, 0, 0]
const held = new Set<string>()
addEventListener('keydown', ({ code }) => held.add(code))
addEventListener('keyup', ({ code }) => held.delete(code))
addEventListener('blur', () => held.clear())
canvas.addEventListener('pointermove', (e) => {
  if (!e.buttons) return
  yaw += e.movementX * 0.004
  pitch = Math.max(-1.2, Math.min(1.2, pitch + e.movementY * 0.004))
})
const pressed = (...names: string[]) => +names.some((name) => held.has(name))

/** Shows the valley. Gives back how to stop. */
async function open() {
  const world = valley({
    trees: number('trees'),
    grass: number('grass'),
    houses: number('houses'),
    walkers: number('walkers'),
  })
  const shown = await stage(canvas, world, { plain: asked.has('plain') })
  const fit = () => shown.size(innerWidth, innerHeight, Math.min(devicePixelRatio, 2))
  fit()
  addEventListener('resize', fit)
  let before = performance.now()
  shown.renderer.setAnimationLoop((now: number) => {
    const pace = 5 * Math.min(0.1, (now - before) / 1000)
    before = now
    const on = pressed('KeyW', 'ArrowUp') - pressed('KeyS', 'ArrowDown'),
      side = pressed('KeyD', 'ArrowRight') - pressed('KeyA', 'ArrowLeft')
    x += pace * (side * Math.cos(yaw) - on * Math.sin(yaw))
    z -= pace * (on * Math.cos(yaw) + side * Math.sin(yaw))
    look(world.camera, x, z, yaw, 1.7, pitch)
    world.step(now / 1000)
    shown.renderer.shadowMap.needsUpdate = true
    shown.draw()
  })
  Object.assign(window, { world, shown })
  return () => {
    removeEventListener('resize', fit)
    shown.renderer.setAnimationLoop(null)
    shown.renderer.dispose()
  }
}

let opened = performance.now()
let stop = open()
// A lost card takes everything with it. The valley is built anew where the visitor
// stands, unless the last one was lost right away.
canvas.addEventListener('webglcontextlost', async () => {
  if (performance.now() - opened < 10_000) return console.error('The card was lost twice in a row')
  opened = performance.now()
  ;(await stop)()
  stop = open()
})
