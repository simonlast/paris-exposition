// AFGC clear span and rise. Mouton gives 110 m for the opening. The exact
// endpoints may differ. Keep rail stations independent of that figure.
// The plate constrains crown height only relative to the street and river.
export const halfSpan = 53.5
export const rise = (2 * halfSpan) / 17
export const crown = -0.52
export const archSoffit = (z: number) => crown - rise * (z / halfSpan) ** 2

// Mouton gives a metre at the key and 1.42 m in the haunches.
// Smooth interpolation between sections is an estimate.
export const ribDepth = (z: number) => 1 + 0.42 * (z / halfSpan) ** 2
export const ribTop = (z: number) => archSoffit(z) + ribDepth(z)
