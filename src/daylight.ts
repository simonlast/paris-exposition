// How the daylight of the walk looks. The hour and strength of its sun are in
// parisLight.ts, since the bounced light is traced from them. Simon chose this on
// 23 December 2026 from pictures of five places: warm, but white stone stays white.
export const daylight = {
  // Light from the open sky and off sunlit things, against what was traced.
  shade: 1.5,
  bounce: 1.2,
  colour: 0xfff0db,
  // How far the light of the sky leans from blue to the warmth of the sun.
  warm: 0.06,
  balance: [1, 1, 1.01],
  // How far light and shade part on the film.
  depth: 1.25,
  // Stops by which the eye opens out of doors, and how many more towards deep shade.
  // A room that is darker still keeps its own.
  open: 0.4,
  glance: 1.4,
}
