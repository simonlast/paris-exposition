// AFGC clear span and rise. Mouton gives 110 m for the opening. The exact
// endpoints may differ. Keep rail stations independent of that figure.
// Use the oblique station b for every rib. Inverse projection near the
// west key gives roughly -0.4 m in Rol 751 and -0.65 m in A73764X.
// The airborne survey has no direct return at the central soffit.
export const halfSpan = 53.5
export const rise = (2 * halfSpan) / 17
export const crown = -0.52
export const archSoffit = (b: number) => crown - rise * (b / halfSpan) ** 2

// Mouton gives a metre at the key and 1.42 m in the haunches.
// Smooth interpolation between sections is an estimate.
export const ribDepth = (b: number) => 1 + 0.42 * (b / halfSpan) ** 2
export const ribTop = (b: number) => archSoffit(b) + ribDepth(b)
