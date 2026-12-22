import * as T from 'three'
import { movesAlone } from '../renderer/joined.ts'
import { buntingMaterial, designNames, type DesignName } from './bunting.ts'
import { clothKind, movement, net, pose, shapes, type Kind } from './cloth.ts'

// Flags are put up by the code of their building, through fly(), and drawn
// together here once all of them stand. See crafts/flags.md.
export type Flag = {
  kind: string
  design: DesignName
  // The top of the hoist, in the world.
  at: T.Vector3
  // Which way the free end is blown, turned from +x towards +z, in degrees.
  // Flags on a pole follow the wind of the whole fair.
  bearing: number
  size: number
  // Length and hoist of the sheet, before its size.
  sheet: [number, number]
  // Seconds into its movement when the clock is at 0, as in a comparison.
  begin: number
  tape: boolean
}
const flags: Flag[] = []

// The air of the whole fair moves along the line of the trees and the river. It
// comes from the west, as the flags in A45530 and A73765X show.
export const windBearing = (Math.atan2(-0.36, 0.93) * 180) / Math.PI

// Length and hoist of each kind, and how far from the middle of the pole it was
// hung. These repeat tools/flags/kinds.mjs, and a test compares them.
export const sheets: Record<string, [long: number, hoist: number, away: number]> = {
  streamer: [8.4, 1.9, 0.09],
  calm: [6, 1.1, 0.075],
  square: [2.4, 1.6, 0.065],
  swallow: [2.7, 1.35, 0.06],
  pennon: [1.5, 1, 0.045],
  bunt: [0.55, 0.42, 0.025],
  limp: [3.9, 2.6, 0.07],
  strip: [5.1, 0.68, 0],
}
export const hoists = (kind: string) => sheets[kind][1]
export const standoff = (kind: string) => sheets[kind][2]
export type Hung = Partial<Pick<Flag, 'bearing' | 'size' | 'begin' | 'tape'>>

export function fly(
  kind: string,
  design: DesignName,
  at: T.Vector3 | [number, number, number],
  { bearing = windBearing, size = 1, begin, tape = true }: Hung = {},
) {
  flags.push({
    kind,
    design,
    at: Array.isArray(at) ? new T.Vector3(...at) : at.clone(),
    bearing,
    size,
    // Neighbours do not move in step.
    begin: begin ?? (flags.length * 7.7) % 24,
    tape,
    sheet: [sheets[kind][0], sheets[kind][1]],
  })
}
// Those put up since the last ones were drawn.
export const flown = () => flags as readonly Flag[]

// The simulated air is a light breeze. Slowed a little, it reads as a still
// summer day.
const calm = 0.7

// Draws every flag put up so far. Returns what moves them.
export function hoistFlags(scene: T.Scene) {
  const all = flags.splice(0)
  // Without the pack, as in the unit tests, the poles stay bare.
  const names = [...new Set(all.map((f) => f.kind))].filter((k) => clothKind(k))
  const { texture, starts } = movement(names.map((k) => clothKind(k)!))
  const material = buntingMaterial(texture)
  const sets: { kind: Kind; mesh: T.InstancedMesh; mine: Flag[]; poses: T.InstancedBufferAttribute[]; ranges: [number, number][]; start: number }[] = []
  for (const [n, name] of names.entries()) {
    const kind = clothKind(name)!
    const mine = all.filter((f) => f.kind === name)
    const { geometry, ranges } = net(kind)
    const mesh = new T.InstancedMesh(geometry, material, mine.length)
    mesh.name = 'Flags ' + name
    mesh.userData.customFinish = true
    mesh.castShadow = mesh.receiveShadow = true
    const sewn = new Float32Array(4 * mine.length)
    const m = new T.Matrix4()
    const reach = new T.Box3()
    mine.forEach((f, i) => {
      m.makeRotationY((-f.bearing * Math.PI) / 180)
        .scale(new T.Vector3(f.size, f.size, f.size))
        .setPosition(f.at)
      mesh.setMatrixAt(i, m)
      reach.union(kind.box.clone().applyMatrix4(m))
      sewn.set([designNames.indexOf(f.design), f.sheet[0] * f.size, f.sheet[1] * f.size, Number(f.tape)], 4 * i)
    })
    // Room for the whole swing, whichever flag is in view.
    mesh.boundingBox = reach
    mesh.boundingSphere = reach.getBoundingSphere(new T.Sphere())
    geometry.setAttribute('sewn', new T.InstancedBufferAttribute(sewn, 4))
    const poses = ['poseA', 'poseB', 'poseC', 'poseD'].map((k) => {
      const a = new T.InstancedBufferAttribute(new Float32Array(4 * mine.length), 4)
      a.setUsage(T.DynamicDrawUsage)
      geometry.setAttribute(k, a)
      return a
    })
    movesAlone(mesh)
    scene.add(mesh)
    sets.push({ kind, mesh, mine, poses, ranges, start: starts[n] })
  }
  const now = new Float32Array(16)
  const near = new T.Vector3()
  return (seconds: number, eye?: T.Vector3) => {
    for (const { kind, mesh, mine, poses, ranges, start } of sets) {
      let closest = Infinity
      mine.forEach((f, i) => {
        // Small cloths swing faster than large ones, like short pendulums.
        pose(kind, f.begin + (calm * seconds) / Math.sqrt(f.size), now, 0)
        now[shapes] = f.size
        now[shapes + 1] = start
        poses.forEach((a, k) => (a.array as Float32Array).set(now.subarray(4 * k, 4 * k + 4), 4 * i))
        if (eye) closest = Math.min(closest, near.copy(f.at).distanceTo(eye) / f.size)
      })
      for (const a of poses) a.needsUpdate = true
      const [first, count] = ranges[eye ? (closest < 45 ? 0 : closest < 140 ? 1 : 2) : 0]
      mesh.geometry.setDrawRange(first, count)
    }
  }
}
