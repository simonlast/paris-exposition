import { sunAt } from './renderer/sky.ts'

// Daylight to choose from on the walk: ?day=C in the address, or `daylight` on the window.
// The bounced light was traced for the sun of A and B, and scaled for the others. Hours
// are UTC, one behind the clocks of a summer day in 1925.
export const usual = 'B'
const at = (day: number, hour: number) => sunAt(day, hour, 48.863646, 2.313536, 4)
type Day = {
  sun: ReturnType<typeof at>
  strength: number
  // Light from the open sky and off sunlit things, against that of A.
  shade: number
  bounce: number
  colour: number
  // How far the light of the sky leans from blue to the warmth of the sun.
  warm: number
  balance: [number, number, number]
  depth: number
  // Stops by which the eye opens out of doors, and how many more towards deep shade.
  // A room that is darker still keeps its own.
  open: number
  glance: number
}
const days: Record<string, Day> = {
  A: {
    sun: at(240, 9),
    strength: 4.9,
    shade: 1,
    bounce: 1,
    colour: 0xffefd9,
    warm: 0,
    balance: [0.93, 1, 1.115],
    depth: 1.5,
    open: 0,
    glance: 0,
  },
  B: {
    sun: at(240, 9),
    strength: 4.9,
    shade: 1.5,
    bounce: 1.35,
    colour: 0xffe6c2,
    warm: 0.45,
    balance: [1.02, 1, 0.97],
    depth: 1.3,
    open: 0.4,
    glance: 0.9,
  },
  C: {
    sun: at(196, 13),
    strength: 4.9,
    shade: 1.6,
    bounce: 1.25,
    colour: 0xffeccf,
    warm: 0.45,
    balance: [1.02, 1, 0.96],
    depth: 1.25,
    open: 0.35,
    glance: 0.9,
  },
  G: {
    sun: at(196, 15.2),
    strength: 4.9,
    shade: 1.5,
    bounce: 1.2,
    colour: 0xffeed9,
    warm: 0.05,
    balance: [0.98, 1, 1.04],
    depth: 1.25,
    open: 0.4,
    glance: 0.9,
  },
  H: {
    sun: at(196, 15.2),
    strength: 4.9,
    shade: 1.5,
    bounce: 1.2,
    colour: 0xffead0,
    warm: 0.2,
    balance: [1, 1, 1.01],
    depth: 1.25,
    open: 0.4,
    glance: 0.9,
  },
  D: {
    sun: at(196, 15.2),
    strength: 4.9,
    shade: 1.5,
    bounce: 1.25,
    colour: 0xffe2b6,
    warm: 0.55,
    balance: [1.03, 1, 0.94],
    depth: 1.25,
    open: 0.4,
    glance: 0.9,
  },
  E: {
    sun: at(196, 17.3),
    strength: 4.8,
    shade: 1.3,
    bounce: 1.3,
    colour: 0xffcf96,
    warm: 0.65,
    balance: [1.03, 1, 0.94],
    depth: 1.25,
    open: 0.45,
    glance: 0.9,
  },
}
export function daylight() {
  const asked = (globalThis as { daylight?: string }).daylight
  const key = asked ?? new URLSearchParams(globalThis.location?.search ?? '').get('day') ?? usual
  return { key: days[key] ? key : usual, ...(days[key] ?? days[usual]) }
}
