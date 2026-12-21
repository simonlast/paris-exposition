import { backedPane, beam, both, box, group } from './kit.ts'

// Mallet-Stevens, plot 106. Rol 751 catches the south dial. The gate
// photograph RP-F-2012-96-155 shows the other dial and both sets of fins.
export function tourism() {
  const white = 0xeeeae1,
    pale = 0xded8ca,
    reveal = 0xaca8a2,
    glazing = 0x344348
  // Hall, continuous strip light and rectangular skylight. The stained
  // panels are unresolved at street distance. Keep the ribbon unlettered.
  box(0, 0, -2.35, 9, 4.64, 22, white)
  box(0, 0, -2.35, 9.03, 0.23, 22.03, pale)
  box(0, 4.61, -2.35, 9.13, 0.14, 22.12, pale)
  box(0, 4.75, -2.35, 5.84, 0.24, 17.28, reveal)
  backedPane(0, 4.98, -2.35, 5.76, 0.083, 17.2, 0x5d7074)
  for (const j of both) {
    box(j * 4.56, 3.11, -2.35, 0.15, 0.085, 21.26, pale)
    backedPane(j * 4.51, 3.195, -2.35, 0.047, 0.65, 20.98, 0x565e61)
    box(j * 4.57, 3.845, -2.35, 0.16, 0.1, 21.26, pale)
    for (let i = -7; i <= 7; i++) box(j * 4.544, 3.19, -2.35 + i * 1.49, 0.04, 0.659, 0.033, reveal)
  }
  // The lower red plane comes from the architectural drawing. The three
  // eaves, vertical webs and dark entrance also appear on the stereo pair.
  box(0, 0, 10.54, 8.92, 3.95, 3.8, white)
  box(-3.04, 0, 12.469, 2.829, 3.13, 0.085, 0x995040)
  box(-3.04, 3.13, 12.29, 2.92, 0.13, 1.98, pale)
  for (let i = 0; i < 3; i++) box(-4.28 + i * 0.53, 3.26, 12.31, 0.08, 1.135, 1.88, white)
  for (let i = 0; i < 3; i++) box(-0.235, 2.53 + i * 0.86, 12.08, 5.67, 0.132, 2.6, white)
  for (const j of both) {
    box(-0.6 + j * 1.18, 0, 12.88, 0.23, 4.25, 0.9, pale)
    box(-0.6 + j * 2.36, 2.66, 12.86, 0.14, 1.59, 0.88, white)
    backedPane(-0.6 + j * 0.51, 0.09, 12.472, 1.01, 2.44, 0.08, glazing)
    box(-0.6 + j * 0.51, 0.09, 12.53, 0.055, 2.44, 0.05, reveal)
  }
  box(-0.6, 0, 12.874, 2.13, 0.09, 0.91, pale)
  box(-0.6, 0.09, 12.525, 0.079, 2.44, 0.079, reveal)
  box(-0.6, 2.03, 12.567, 2.13, 0.06, 0.04, reveal)
  box(0.03, 3.89, 10.55, 8.98, 0.51, 3.84, white)
  // Intersecting concrete blades rather than a solid red bell tower.
  group(-0.6, 0, 11.68, 0, () => {
    box(0, 4.382, 0, 4.06, 20.058, 0.2, white)
    box(0, 4.382, 0, 0.2, 19.67, 3.28, white)
    for (let i = 0; i < 4; i++) {
      box(0, 21.42 + 0.36 * i, 0, 1.62, 0.082, 1.56, pale)
      box(0, 25.14 + 0.938 * i, 0, 3.38, 0.134, 2.99, white)
    }
    box(0, 24.44, 0, 0.19, 3.545, 2.96, pale)
    const ink = 0x542d26
    for (const j of both)
      group(0, 0, 0, j < 0 ? 180 : 0, () => {
        box(0, 23.37, 1.56, 2.44, 5.63, 0.2, white)
        for (let i = 0; i < 12; i++) {
          const a = (i * Math.PI) / 6
          box(Math.sin(a), 27.78 + Math.cos(a), 1.677, 0.087, 0.111, 0.055, ink)
        }
        // Static hands as on the completed northern clock. Rol's centre
        // is already present in April but hands cannot be read there.
        beam(0, 27.836, 1.714, -0.69, 27.865, 1.714, 0.049, 0.047, ink)
        beam(0, 27.836, 1.752, 0.05, 27.235, 1.752, 0.059, 0.049, ink)
        box(0, 27.751, 1.708, 0.17, 0.17, 0.125, ink)
      })
    box(1.118, 28.98, 1.57, 0.047, 1.26, 0.047, reveal)
  })
}
