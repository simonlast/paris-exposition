import { Matrix4 } from 'three'
import { arches, cafe, village } from './plan.ts'

const turn = (x: number, z: number, bearing: number) =>
  new Matrix4().makeRotationY((-bearing * Math.PI) / 180).setPosition(x, 0, z)
export const villageFrame = () => turn(village.x, village.z, village.bearing)
export const cafeFrame = () => turn(cafe.x, cafe.z, 0)
export const archFrames = [arches.north, arches.east].map(
  (a) => () => villageFrame().multiply(turn(a.x, a.z, a.turn)),
)
