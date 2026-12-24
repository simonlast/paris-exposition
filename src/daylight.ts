// How the daylight of the walk looks. The hour and strength of its sun are in
// parisLight.ts, since the bounced light is traced from them. Simon chose this on
// 23 December 2026 from pictures of five places: warm, but white stone stays white.
export const daylight = {
  // Light from the open sky and off sunlit things, against what was traced.
  shade: 1.5,
  bounce: 1.2,
  colour: 0xffeed7,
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

// The one look of light, colour and exposure for walk and photographs. The thread "Make the
// light look photographic" sets it; these are the numbers of option A of the garden, chosen
// on 23 December 2026, and nothing else in the picture's last step may tune tones. Until it
// is settled only the stored light of the walk (fine.ts) reads it.
export const globalLook = {
  // The exposure that suits the walk is still that thread's to give.
  exposure: 0.8,
  balance: [1, 1, 1],
  // Light and shade part by a power around middle grey, with a short foot.
  gamma: 1.08,
  foot: 0.0006,
  // Above the knee a shoulder that ends below white, and how much of it goes by brightness.
  knee: 0.45,
  white: 0.95,
  keep: 0.35,
}
