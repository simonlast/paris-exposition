# Reflected aperture

From the repository root run `node research/bridge-survey/water/probe.mjs 301` and `node research/bridge-survey/water/aperture.mjs`. Both run without a browser.

## What an inclined facet sees

The Léon A73764X comparison at (170,459) including the title strip corresponds to frame (170,434) in [the earlier 1D study](rays.py). Both methods place the point at roughly (−37.64,−8,7.65) m. The smooth reflected ray clears the bridge. Tilting this ray at the water can reach a large portion of the soffit. Tilting a ray from the virtual eye instead reaches different geometry.

The first script uses the reconstructed district, its simplified river layers and a virtual eye with a single depth lookup. It samples all three wave bands together as a correlated Gaussian over four standard deviations in two axes, checks projected visible area and integrates Fresnel and Smith weighting. Each group of four numbers is a percentage of the reflected weight hitting sky, low span below +0.2 m, upper span or other solids. These are visibility estimates. Transparent surfaces and alpha cuts, actual gusts, sky radiance, repeated scattering, mip filtering and explicit wave phases are outside this test.

| Léon x170 row | Range m | Visible low span from water | Simplified geometry from water | Virtual eye approximation |
|---|---:|---:|---:|---:|
|417|349|0%|0%|12%|
|459|190|28%|28%|12%|
|469|172|48%|48%|12%|
|481|154|43%|43%|12%|
|510|123|23%|23%|24%|

The three central rows lose the soffit even when the mirror geometry retains it. The error changes sign behind the bridge, so broad darkening would make other views worse.

## A bounded approximation

Restrict the estimate to rays crossing both outer girders. Transform into [survey axes](../../../src/archive/surveys/bridgeSurvey.ts) and project the [rib profile](../../../src/places/bridge/bridgeProfile.ts) from the water. Approximate the along-ray Gaussian with an equal-variance parabolic density. Its half-width is sqrt(5) times the effective RMS slope, about 1.5 times the unfiltered slope after bilinear and directional attenuation. Integrate the density over the two edge elevations, weighted by projected facet area and a linear Fresnel term. Center this interval on the explicit reflected direction. Fade toward the ordinary mirror as the resolved direction enters the span or the chord approaches the haunches. Take one filtered radiance sample at the projected midpoint. These fades are conservative estimates. They cannot reconstruct hidden colour or every obstruction, particularly for shallow angles at a boat or side opening.

The second script checks the frame against station and transverse coordinates, verifies the polynomial by independent quadrature and sweeps headings at fixed surface points. Of 504,140 samples, 29,496 have positive corrections. All 664 inverted intervals are rejected by the weight test. No accepted sample exceeds unity. The largest weight change over 0.1° is 0.0254 or less before Fresnel and screen-edge attenuation. This tests a CPU equivalent of the correction. Camera reprojection, mip changes, specular motion and driver performance require a separate browser check.

## Visual controls

The [existing river regions](../../reviews/river.py) give Léon dark-band luma and 90th–10th percentile spread of 145.4 and 44.0 before, 125.6 and 27.6 after, versus 113.6 and 25.4 in the scan. Opening luma stays at 155.1. Foreground 125.0 and 51.9 changes to 124.8 and 51.7. The full 751 paired image is unchanged. The distant band improves while the foreground remains too dark and high contrast. At 1 m above the water the transition is still wide and comparatively straight. A first version including clipped chords darkened the return beside the southern landing. Requiring both faces keeps those local reflections largely unchanged. The change introduces arithmetic and divergent branches on grazing water and a conditional mirror read, without allocating another render target. Test the river and whole frame on the target GPU.
