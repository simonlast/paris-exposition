import * as T from 'three'
import { cutting } from '../../renderer/cutting.ts'
import { moment, windBearing } from './breeze.ts'
import { buntingMaterial, designNames, type DesignName } from './bunting.ts'
import { clothKind, type Kind } from './cloth.ts'
import { net } from './net.ts'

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
  // For a cloth cut longer or wider than its kind, or that swings less.
  stretch: [long: number, hoist: number, swing?: number]
  // For a cloth on a bar: the bar's slope, and how far the foot is drawn aside, both
  // for each metre along the hoist and down the cloth.
  slope: [bar: number, foot: number]
}
const flags: Flag[] = []

export { windBearing }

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
  gonfalon: [5.6, 1.2, 0],
}
export const hoists = (kind: string) => sheets[kind][1]
export const standoff = (kind: string) => sheets[kind][2]
export type Hung = Partial<Pick<Flag, 'bearing' | 'size' | 'begin' | 'tape' | 'stretch' | 'slope'>>

export function fly(
  kind: string,
  design: DesignName,
  at: T.Vector3 | [number, number, number],
  { bearing = windBearing, size = 1, begin, tape = true, stretch = [1, 1], slope = [0, 0] }: Hung = {},
) {
  flags.push({
    kind,
    design,
    at: Array.isArray(at) ? new T.Vector3(...at) : at.clone(),
    bearing,
    size,
    // Neighbours do not move in step.
    begin: begin ?? (flags.length * 7.7) % 28.8,
    tape,
    stretch,
    slope,
    sheet: [sheets[kind][0] * stretch[0], sheets[kind][1] * stretch[1]],
  })
}
// Those put up since the last ones were drawn.
export const flown = () => flags as readonly Flag[]

// Draws every flag put up so far. Returns what moves them.
export function hoistFlags(scene: T.Scene) {
  const all = flags.splice(0)
  // Without the pack, as in the unit tests, the poles stay bare.
  const names = [...new Set(all.map((f) => f.kind))].filter((k) => clothKind(k))
  const beats = { value: new Float32Array(2 * Math.max(1, all.length)) }
  const places = new Map(all.map((flag, i) => [flag, i]))
  const sets: { kind: Kind; mine: Flag[] }[] = []
  for (const name of names) {
    const kind = clothKind(name)!
    const mine = all.filter((f) => f.kind === name)
    const { shape, whole } = net(kind)
    const geometry = cutting ? shape : whole()
    const mesh = new T.InstancedMesh(geometry, buntingMaterial(kind, beats), mine.length)
    mesh.name = 'Flags ' + name
    mesh.userData.customFinish = true
    mesh.userData.beats = beats
    mesh.castShadow = mesh.receiveShadow = true
    const sewn = new Float32Array(4 * mine.length)
    const m = new T.Matrix4(),
      cut = new T.Matrix4()
    const reach = new T.Box3(),
      own = new T.Box3(new T.Vector3(...kind.low), new T.Vector3(...kind.high))
    mine.forEach((f, i) => {
      m.makeRotationY((-f.bearing * Math.PI) / 180)
        .scale(new T.Vector3(f.size, f.size, f.size))
        .setPosition(f.at)
      const [long, hoist, swing = 1] = f.stretch,
        [bar, foot] = f.slope
      m.multiply(cut.set(swing, 0, 0, 0, 0, long, bar * hoist, 0, 0, -foot * long, hoist, 0, 0, 0, 0, 1))
      mesh.setMatrixAt(i, m)
      reach.union(own.clone().applyMatrix4(m))
      sewn.set(
        [
          designNames.indexOf(f.design),
          f.sheet[0] * f.size,
          f.sheet[1] * f.size,
          2 * places.get(f)! + Number(f.tape),
        ],
        4 * i,
      )
    })
    // Room for the whole swing, whichever flag is in view.
    mesh.boundingBox = reach
    mesh.boundingSphere = reach.getBoundingSphere(new T.Sphere())
    geometry.setAttribute('sewn', new T.InstancedBufferAttribute(sewn, 4))
    scene.add(mesh)
    sets.push({ kind, mine })
  }
  return (seconds: number) => {
    for (const { kind, mine } of sets)
      mine.forEach((flag, i) => {
        const { begin, size, at } = flag
        const t = moment(seconds, begin, size, at.x, at.z, i)
        beats.value.set(
          [T.MathUtils.euclideanModulo(t * kind.fps, kind.count), size],
          2 * places.get(flag)!,
        )
      })
  }
}
