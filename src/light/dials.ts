import * as T from 'three'
import { dayLight } from './look.ts'
import { parisLight } from './parisLight.ts'

// The light and the air of the walk, turned away from how they were made. At `plainDials` all is as it was. The
// panel of src/app/tuning turns them, and what Simon settles on goes into look.ts, daylight.ts and parisLight.ts.
export const plainDials = {
  /** By the clocks of 1925, which were an hour ahead of UTC. */
  hour: 9.5,
  sun: 1,
  /** From blue to amber. */
  sunWarmth: 0,
  /** The light in the shade out of doors. */
  shade: 1,
  shadeWarmth: 0,
  /** Metres by which the edges of shadows are softer. */
  soft: 0,
  /** How much of the sky is veiled, from 0 to 1. */
  clouds: 0,
  sky: 1,
  skyBlue: 1,
  haze: 1,
  /** Metres before it begins. */
  hazeFrom: 90,
  hazeLight: 1,
  hazeColour: '#ffffff',
  mist: 0,
}
export type Dials = typeof plainDials

const luma = [0.2126, 0.7152, 0.0722]
const lightOf = (c: number[]) => c.reduce((sum, v, i) => sum + v * luma[i], 0)
/** Red, green and blue of a warmth from -1 to 1, as bright as white. */
export function warmed(by: number) {
  const c = [1 + 0.25 * by, 1, 1 - 0.38 * by]
  const light = lightOf(c)
  return c.map((v) => v / light) as [number, number, number]
}

/** What dials make of the light of the walk, each against how it was made. */
export function dialled(dials: Dials) {
  const made = parisLight()
  const now = dials.hour === plainDials.hour ? made : parisLight(dials.hour - 1)
  const [from, to] = [dayLight(made.sun.y, 0).sun, dayLight(now.sun.y, dials.clouds).sun]
  const warm = warmed(dials.sunWarmth)
  const sun = to.map((v, i) => (v / from[i]) * warm[i] * dials.sun) as [number, number, number]
  // The clear sky gives less as the sun sinks, by measured days about with this power of its height. What walls and
  // ground throw back goes with the sun that falls on them. In open shade both give about half.
  const sky = (now.sun.y / made.sun.y) ** 0.6
  const falls = ({ sun: { x, y, z } }: typeof made) => (y + 0.45 * Math.hypot(x, z)) / 1.6
  const thrown = sun.map((v) => (v * falls(now)) / falls(made))
  const shadeWarm = warmed(dials.shadeWarmth)
  const shade = thrown.map((v, i) => (0.5 * sky + 0.5 * v) * shadeWarm[i] * dials.shade)
  const air = new T.Color(dials.hazeColour)
  const bright = Math.max(0.02, lightOf([air.r, air.g, air.b]))
  return {
    /** Towards the sun. */
    towards: now.sun,
    /** The light of the sun, of the sky and in the shade. */
    sun,
    sky,
    shade: shade as [number, number, number],
    air: [air.r, air.g, air.b].map((v) => Math.min(4, v / bright) * dials.hazeLight * sky) as [
      number,
      number,
      number,
    ],
  }
}
