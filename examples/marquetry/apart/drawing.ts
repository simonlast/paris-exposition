import * as T from 'three'
import { ground, look, valley } from '../valley.ts'
import { stage } from '../stage.ts'

/** What the page tells whoever draws: where the visitor looks, and when that was. */
export type Turn = { yaw: number; at: number }
/** One picture: when its turn began, when it was handed over, and the newest look in it. */
export type Picture = [due: number, began: number, ended: number, at: number]

/** Milliseconds on the clock that the page and its workers share. */
export const clock = () => performance.timeOrigin + performance.now()

/** Panes of clear glass between the houses. They are never joined, so each is a draw of its own. */
function panes(scene: T.Scene, many: number) {
  for (let i = 0; i < many; i++) {
    const a = i * 2.4,
      r = 6 + 0.12 * i
    const material = new T.MeshStandardMaterial({
      color: new T.Color().setHSL((i % 12) / 12, 0.3, 0.6),
      roughness: 0.1,
      transparent: true,
      opacity: 0.25,
      depthWrite: false,
    })
    const pane = new T.Mesh(new T.PlaneGeometry(0.5, 0.7), material)
    pane.position.set(r * Math.cos(a), ground(r * Math.cos(a), r * Math.sin(a)) + 1.4, r * Math.sin(a))
    pane.rotation.y = a
    scene.add(pane)
  }
}

/** Draws the valley from here on, on the page or in a worker: the code is the same. */
export async function drawing(
  canvas: HTMLCanvasElement | OffscreenCanvas,
  width: number,
  height: number,
  single: number,
  size: Parameters<typeof valley>[0],
  show: boolean,
) {
  const world = valley(size)
  panes(world.scene, single)
  const shown = await stage(canvas as HTMLCanvasElement, world, { show })
  shown.size(width, height)
  let turn: Turn = { yaw: 0, at: 0 },
    pictures: Picture[] = [],
    ends = false
  const begin = clock()
  function draw(now: number) {
    if (ends) return
    requestAnimationFrame(draw)
    const began = clock()
    const { yaw, at } = turn
    // Eight metres to and fro at walking pace, so that hardly two pictures are alike.
    const s = (began - begin) / 1000
    look(world.camera, 0, 9 - 4 * Math.sin(s / 2), yaw)
    world.step(s)
    shown.renderer.shadowMap.needsUpdate = true
    shown.draw()
    pictures.push([performance.timeOrigin + now, began, clock(), at])
  }
  await shown.ready
  requestAnimationFrame(draw)
  return {
    turn: (next: Turn) => void (turn = next),
    /** Hands over what was drawn since the last time. */
    take() {
      const had = pictures
      pictures = []
      return had
    },
    /** The last picture. Nothing is drawn after it. */
    read() {
      ends = true
      return shown.read()
    },
    end() {
      ends = true
      shown.end()
    },
  }
}
