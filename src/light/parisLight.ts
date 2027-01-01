import { sunAt } from '../renderer/sky.ts'

// The one light of the fair: 21 June, half past nine in the morning by the clocks of 1925, an hour
// ahead of the time here, the sun 43 degrees up in the east. Simon chose it on 24 December 2026, and
// on 26 December that photographs are compared in it too. The hours at which they were taken are in
// tools/light/photoHours.ts. The bridge axis faces 4 degrees east of true north (research/README.md).
// Change bounceGrid.json with the strengths, and trace all light again.
/** At another hour (UTC) only for trials: what is traced and stored knows the sun of this one. */
export const parisLight = (hour = 8.5) => ({
  sun: sunAt(172, hour, 48.863646, 2.313536, 4),
  haze: 0,
  strength: 4.9,
  // The sky used to give twice its part against the sun, and every shade looked lit from within.
  sky: 0.6 * 0.57,
  environment: 0.62 * 0.57,
})
