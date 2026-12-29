import type { Eye } from './eye.ts'

/** The eye of somebody who stands at a place and looks round by `yaw` and up by `pitch`. */
export function eyeAt(
  [x, y, z]: [x: number, y: number, z: number],
  yaw: number,
  pitch: number,
  lens: Eye['lens'],
): Eye {
  const [c, s, up, by] = [Math.cos(yaw), Math.sin(yaw), Math.cos(pitch), Math.sin(pitch)]
  const rows = [
    [c, 0, -s],
    [s * by, up, c * by],
    [s * up, -by, c * up],
  ]
  const across = [0, 1, 2].flatMap((k) => [...rows.map((row) => row[k]), 0])
  return { view: [...across, ...rows.map((r) => -(r[0] * x + r[1] * y + r[2] * z)), 1], lens }
}
