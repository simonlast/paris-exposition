// The settings of the finish, apart from its code, which is fetched only when one of them is turned.

/** Every number is neutral in `plainFinish`. */
export const plainFinish = {
  /** Stops. */
  exposure: 0,
  /** How far the eye follows the light of the view, from 0 to 1. */
  adapts: 1,
  /** The power by which light and shade part round middle grey. */
  contrast: 1,
  /** What is brighter and what is darker than middle grey, up or down. */
  highlights: 0,
  shadows: 0,
  black: 0,
  /** From blue to amber, and from green to magenta. */
  warmth: 0,
  tint: 0,
  saturation: 1,
  /** A colour laid over the light or the dark tones, and how much of it. */
  lightColour: '#ffd9a0',
  lightColoured: 0,
  darkColour: '#5a78b4',
  darkColoured: 0,
  bloom: 0,
  /** From which brightness on, where 1 is about white. */
  bloomFrom: 1,
  bloomSize: 0.6,
  softness: 0,
  beams: 0,
  /** Metres. */
  beamsReach: 60,
  motes: 0,
  autochrome: 0,
  grain: 0,
  vignette: 0,
}
export type FinishLook = typeof plainFinish
/** The parts that draw something of their own, whose cost can be told. */
export const passes = ['bloom', 'softness', 'beams', 'motes'] as const
export type Pass = (typeof passes)[number]
