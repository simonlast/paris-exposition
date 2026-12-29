// How far the clouds have moved, in heights of the cloud layer. A closed path
// round the scan's own place avoids a reset or a visible change of direction.
export function cloudDrift(seconds: number): [number, number] {
  const t = (seconds * Math.PI) / 240
  return [0.2 * Math.sin(t), 0.09 * Math.sin(2 * t)]
}
