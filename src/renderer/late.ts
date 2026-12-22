// Shapes that come after opening. Whatever they are, a lighter shape stands in
// until they are there. They are fetched in the order in which a visitor would miss
// them, and take their place where nobody sees it.
import * as T from 'three'

export type Late = {
  /** Where it stands. */
  ball: T.Sphere
  /** From how far away the lighter shape is drawn anyway. */
  reach: number
  /** Fetch it and make it ready to draw. Shapes that share this function wait for one call. */
  ready: () => Promise<unknown>
  /** Put it in the place of the lighter one. */
  show: () => void
  /** Seconds after which it may change in plain view, for someone who stands and waits. */
  patience?: number
}

/** Whether a visitor would not notice the change. */
export function unseen(away: number, late: Late, inView: boolean, moved: number, waited: number) {
  return away > late.reach || !inView || moved > 1 || waited > (late.patience ?? Infinity)
}

export function lateShapes(camera: T.Camera & { zoom: number }, hands = 4) {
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
  const away = ({ ball }: Late) => Math.max(0, ball.distanceToPoint(eye)) / camera.zoom
  // A still view is drawn once, so ask for another frame.
  const redraw = () => void globalThis.dispatchEvent?.(new Event('picture'))

  // How much nearer it would have to be to show, those behind the visitor later.
  const rank = (late: Late) =>
    (away(late) / late.reach + 0.01) * (view.intersectsSphere(late.ball) ? 1 : 2)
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
    for (let ready = next(); ready; ready = next()) {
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
      if (list.some((late) => away(late) <= late.reach)) redraw()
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
        const inView = view.intersectsSphere(late.ball)
        if (!unseen(away(late), late, inView, moved, (now - since) / 1000)) {
          if (late.patience !== undefined && !one.asked) setTimeout(redraw, late.patience * 1000)
          one.asked = true
          continue
        }
        arrived.splice(i, 1)
        late.show()
      }
    },
    left: () => waiting.size + arrived.length,
  }
}
export type LateShapes = ReturnType<typeof lateShapes>
