// Distances in metres. Ease only speed, so collisions and turns never
// leave the camera coasting along an old heading.
const walk = 1.45,
  quick = 4,
  ramp = 0.24

// Integral of smoothstep from 0 to u, including time after the ramp.
function area(u: number) {
  return u < 1 ? u * u * u * (1 - u * 0.5) : u - 0.5
}

export function createStride() {
  let from = 0,
    target = 0,
    elapsed = 0,
    // Seconds since setting off without a stop or a turn back.
    held = 0,
    oldF = 0,
    oldR = 0
  function stop() {
    from = target = elapsed = held = oldF = oldR = 0
  }

  function step(dt: number, f: number, r: number, fast: boolean) {
    if (!f && !r) {
      stop()
      return 0
    }
    if (f * oldF + r * oldR < 0) stop()
    oldF = f
    oldR = r
    held += dt
    const next = fast ? quick : walk
    if (next !== target) {
      const u = elapsed / ramp
      // A fast start with Shift already held keeps the previous brisk
      // pace. Shift changes in motion start at the current velocity.
      from = fast && !target ? quick : from + (target - from) * u * u * (3 - 2 * u)
      target = next
      elapsed = 0
    }
    const length = Math.hypot(f, r)
    if (elapsed === ramp || from === target) return (target * dt) / length
    const end = elapsed + dt
    const distance = from * dt + (target - from) * ramp * (area(end / ramp) - area(elapsed / ramp))
    elapsed = Math.min(end, ramp)
    return distance / length
  }
  /** Metres a second at full speed. */
  const speed = (fast: boolean) => (fast ? quick : walk)
  return { step, stop, speed, held: () => held }
}
