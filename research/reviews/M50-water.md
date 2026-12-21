# Testing the requested dark olive Seine

## Four controlled variants

All retain M49 wind amplitude, current, phase, travel speed, shadow, atmospheric scattering, shelter and application settings. Each new variant uses linear RGB .040 .046 .034 for diffuse sky and .105 .098 .062 for direct sun. The previous olive study used .062 .075 .057 and .183 .178 .105 with 1.45× capillary and 1.16× wind slope, plus extra footprint filtering.

| Folder | Difference from the preceding row |
|---|---|
| body | Apply just the requested colour to stock |
| sigma | Multiply only the short-wave unresolved RMS slope coefficient .148 by 1.9 to .2812 |
| linked | Also use .2812 for the resolved capillary normals |
| linkedAA | Additionally let the unresolved bands spread the mirror footprint and the direct-sun lobe |

The sigma-only prototype affects the Fresnel and masking weights, and beneath the span it affects the secondary return. Where the pixel footprint fully resolves the ripples, this adjustment tends to zero. That is why a literal adjustment to sigma alone cannot produce stronger visible chop nearby. The multiplier on that component's variance is 1.9 squared, or 3.61. The linked version carries the same amplitude into surface normals and their incident light. Neither changes the shape of the water mesh.

The fourth treatment multiplies the existing mirror spread by sqrt(1 + 2.61 × ripple × (1 − chop)). As the intermediate waves are lost too the additional spread tapers out. It adds .01305 × ripple × shelter² to the angular variance of the solar Gaussian, with the existing inverse-variance scaling of its amplitude. This estimates the mixture around a directional light. The coefficient and taper are approximate, with no claim that they are a measured spectrum or that tone-mapped display luminance is preserved. No new textures, temporal feedback, production setting or scene branch.

## Observations

At 942 px width, in the two specified samples of open water in Rol 751 and Léon A73764X, sigma and linked agree in every RGB channel. The west sun patch differs by a maximum of two display levels. At 1884 × 1273 the two differ by more than two levels in one or more channels across 25.6% of the sun and 25.2% of the east sample. In the close diagnostic it is 37.9%. The more distant walk patch still shows no difference. Measured at t=0.

| Region on 942 px plate | Photograph mean ± SD | M49 | Olive | Body only | Sigma | Linked | LinkedAA |
|---|---:|---:|---:|---:|---:|---:|---:|
| Rol exposed x100–238 y445–523 | 162±12 | 133±12 | 133±11 | 122±13 | 119±13 | 119±13 | 119±12 |
| Rol shade x349–490 y430–484 | 52±9 | 75±6 | 76±6 | 59±4 | 60±4 | 60±4 | 60±4 |
| Léon x130–420 y519–643 | 149±13 | 130±17 | 128±15 | 123±18 | 118±17 | 118±17 | 119±15 |

The new colour substantially improves the impression of dark water beneath the deck, but loses most of the spatial contrast in the shade. It also makes both exposed samples darker than before. Nothing in the greyscale Rol negative can settle the hue. In the current May colour reproduction, exposed water averages RGB 145,149,156. Sigma and linked give 117,119,116 there. It would be unsafe to infer actual sediment in 1925 from the exposure. These changes are artistic interpretations of a murkier walk.

## Four fixed-view frames at 60 Hz, 1884 × 1273

These are display-luma RMS differences across three consecutive steps. The final column counts individual differences exceeding 32 display levels in the sun sample.

| Variant | Sun | East rail | West quay | Close inspection | Sun large steps |
|---|---:|---:|---:|---:|---:|
| Stock | 9.15 | 3.73 | 3.56 | 2.54 | 1.65% |
| Olive | 8.04 | 4.12 | 3.17 | 3.01 | .91% |
| Sigma | 10.18 | 4.02 | 3.75 | 2.90 | 2.06% |
| Linked | 11.51 | 4.34 | 3.75 | 3.87 | 2.48% |
| LinkedAA | 6.70 | 4.13 | 2.57 | 3.87 | .42% |

Prefer linkedAA for the requested body and strong short-wave treatment at high resolution. The direct linked change retains too many single-pixel sun glints, while the literal sigma change leaves most resolved waves unchanged. The large steps are an indicator of abrupt highlights, including real wave travel. They do not measure frame pacing or isolate aliasing. The main caveat with the extra filtering is the soft sun patch at 942 px. Its spatial SD drops to 17.7 compared to 30.7 with literal sigma, 27.2 stock and 21.6 olive. The previous olive study is a balanced alternative at low resolution. In the dark part of the close diagnostic the increased slope is still visible in linkedAA and can read as fine grain.

The diagnostic near x−34 z58 is over the channel, outside the walk. The sun, east and west quay tests started at the walking eye. All were fixed. There is no evidence here for actual GPU speed, moving camera stability or months of uniform river appearance. Check movement and timing separately before promotion.
