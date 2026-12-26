// Shapes that come after opening. Whatever they are, a lighter shape stands in
// until they are there. They are fetched in the order in which a visitor would miss
// them, and take their place where nobody sees it.
import * as T from 'three'

export type Late = {
  /** Where it stands, in one place or several. */
  balls: T.Sphere[]
  /** From how far away the lighter shape is drawn anyway. */
  reach: number
  /** Fetch it and make it ready to draw. Shapes that share this function wait for one call. */
  ready: () => Promise<unknown>
  /** Put it in the place of the lighter one. */
  show: () => void
  /** Seconds after which it may change in plain view, for someone who stands and waits. */
  patience?: number
}

/** Whether a visitor would not notice the change. `near` tells if one in view is within reach. */
export function unseen(late: Late, near: boolean, moved: number, waited: number) {
  return !near || moved > 1 || waited > (late.patience ?? Infinity)
}

/** `free` ends when nobody waits for anything else that is on the line. */
export function lateShapes(
  camera: T.Camera & { zoom: number },
  hands = 4,
  free: () => Promise<unknown> = async () => {},
) {
  const waiting = new Map<Late['ready'], Late[]>()
  const arrived: { late: Late; since: number; asked?: boolean }[] = []
  const eye = new T.Vector3(),
    last = new T.Vector3(Infinity),
    view = new T.Frustum(),
    all = new T.Matrix4()
  const look = () => {
    eye.setFromMatrixPosition(camera.matrixWorld)
    view.setFromProjectionMatrix(
      all.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse),
    )
  }
  const away = (ball: T.Sphere) => Math.max(0, ball.distanceToPoint(eye)) / camera.zoom
  const within = ({ balls, reach }: Late) => balls.some((ball) => away(ball) <= reach)
  // A still view is drawn once, so ask for another frame.
  const redraw = () => void globalThis.dispatchEvent?.(new Event('picture'))

  // How much nearer it would have to be to show, those behind the visitor later.
  const rank = ({ balls, reach }: Late) =>
    balls.reduce(
      (least, ball) =>
        Math.min(least, (away(ball) / reach + 0.01) * (view.intersectsSphere(ball) ? 1 : 2)),
      Infinity,
    )
  function next() {
    look()
    let best: Late['ready'] | undefined,
      least = Infinity
    for (const [ready, list] of waiting)
      for (const late of list) {
        const at = rank(late)
        if (at < least || !best) [best, least] = [ready, at]
      }
    return best
  }
  async function hand() {
    for (;;) {
      await free()
      const ready = next()
      if (!ready) break
      const list = waiting.get(ready)!
      waiting.delete(ready)
      try {
        await ready()
      } catch (error) {
        console.warn('A shape stays light', error)
        continue
      }
      for (const late of list) arrived.push({ late, since: performance.now() })
      // The others wait for the visitor's next step.
      look()
      if (list.some(within)) redraw()
    }
  }
  return {
    add(...list: Late[]) {
      for (const late of list) {
        const same = waiting.get(late.ready)
        if (same) same.push(late)
        else waiting.set(late.ready, [late])
      }
    },
    /** Fetch all of them. */
    start: () => Promise.all(Array.from({ length: hands }, hand)).then(() => {}),
    /** Call before each frame, with the camera in place. */
    step(now = performance.now()) {
      look()
      const moved = eye.distanceTo(last)
      last.copy(eye)
      for (let i = arrived.length - 1; i >= 0; i--) {
        const one = arrived[i]
        const { late, since } = one
        const near = late.balls.some((ball) => away(ball) <= late.reach && view.intersectsSphere(ball))
        if (!unseen(late, near, moved, (now - since) / 1000)) {
          if (late.patience !== undefined && !one.asked) setTimeout(redraw, late.patience * 1000)
          one.asked = true
          continue
        }
        arrived.splice(i, 1)
        late.show()
        // Whoever waits for the last of them needs another frame.
        if (!waiting.size && !arrived.length) redraw()
      }
    },
    left: () => waiting.size + arrived.length,
  }
}
export type LateShapes = ReturnType<typeof lateShapes>
