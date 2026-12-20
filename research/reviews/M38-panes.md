# Large casts in shop mirrors

A reflected camera sees a wide area beyond the small windows that sample its image. The glass already defines conservative sampling regions from the projected corners of its panes, motion of the reflected highlights and three extra texels for filtering. The same regions that trim fixed instance groups can exclude large unbatched meshes such as the north steps and British facade. This changes the number of submitted triangles without reducing texture resolution, reflected scene detail or frame frequency.

For ordinary, opaque, fixed meshes of at least 6,000 triangles, test the world box with a 3 mm margin on each side. Leave the whole mesh visible if even one pane could use it. If no pane can, temporarily give the geometry an empty draw range for this submission and restore it immediately afterwards. Changing scene visibility before rendering would also remove shadow casters from a newly refreshed light map. The mask applies only to the camera that produced it. Ground with its own drawing hooks, instanced meshes, skinned objects, displacement, morphs and wind-driven geometry are excluded. New vertex animation will need its own conservative bounds or an explicit exclusion.

Run `node tests/visibility.mjs` to compare untrimmed and optimized frames with cached and refreshed shadows. The test verifies that the avenue camera actually excludes some static meshes. It also exercises oblique glass, the corner of a reveal and both sides of each mirror-plane cutoff. All 80 comparisons were identical in RGB in the isolated test.

Run `node tests/railSavings.mjs --panes` for a component-only control. This holds the clock at 1.5 s in two fresh worlds and disables only this registration in the control. It counts nonempty perspective submissions, checks that the river pass is unchanged and compares SHA-256 digests of the full 1569 × 1019 RGBA framebuffer. For a four-second path sampled every 0.2 s, the avenue starts at X 0, Z 21 and moves at 4 m/s. The west river flight starts at X −103, Z 10 and moves at 12 m/s with the motion suite's yaw sweep. Nine oblique and corner views are separate controls.

| Trial on the gallery build | Identical frames | Mean submissions before → after | Mean triangles before → after |
| --- | ---: | ---: | ---: |
| Avenue | 21 | 831 → 818 | 3,343,439 → 3,149,308 |
| River | 21 | 849 → 849 | 3,320,546 → 3,320,546 |
| Reveals | 9 | 494 → 492 | 2,025,820 → 2,000,752 |

These counts measure submission work in a specific build. They do not measure GPU time or establish a frame-rate improvement. Additional showcases can change the totals and need their own mirror controls.
## Rear mirror checks

The actual opaque jamb boxes are at z17.849–17.907 and z21.654–21.712 in the studied build. The rear glass covers z18.867–20.749 and y1.282–4.390. The inner edges are 1.0105 and 0.9809 pane widths from its centre. The rejection threshold of 1.02 and 0.99 respectively leaves about 17 mm on both sides. At x −8.55 the section is still 15.5 mm inside the cheek. Test the lowest and highest rays against the finite height of the lining and require every candidate intersection beyond the near plane. At x15.9 z0 a ray can reach the pane through the crossing. It has to stay live.

With 30,000 seeded positions, varied near planes, pitch, roll and heading, the algorithm rejected 7,719 camera cones. All 192,975 rays cast on a 5 × 5 grid through these panes intersected opaque stone beyond the near plane. The shorter regression in tests/westShops.test.mjs uses actual mesh triangles at the four corners. The two selected blocked controls in tests/visibility.mjs must run without rejection and omit their captures with it. Two open controls must still draw in both modes.

With a 288 × 480 target and the same static pane masks in both arms, 186 Chrome comparisons were identical by full-frame RGBA hashes. These included 128 deliberately oblique poses, both sides of the aperture, partial reveals, two motion routes sampled every 0.2 s and additional fixed controls. The 63 skipped passes on this biased grid do not represent an average walk. The z24 control removed 704,422 perspective triangles and the z8 control removed 445,502. The normal avenue and river routes already lie outside the viewing cone. The cheaper 192 × 320 texture was not used for those checks.

A second trial explicitly enabled the opaque shop-wall test only for this off-axis camera. Mirror layers 4 and 5 include both reflected rows. Never enable the ordinary view layer 3, as that would reintroduce glass in its own capture. Only an opaque source on a visible row can block other meshes, and its minimum signed depth must clear the mirror near plane by over 40 mm. The virtual eye is behind the wall and the near plane is on the physical mirror, so testing eye distance alone would falsely reject the shop and the lettering. Shifted perspective does not invalidate this depth test, but an oblique clipping plane would require its own validation.

Across 54 obliques and control views, the wall trial preserved every frame. At nine near poses the mean mirror count fell by about 7,000 triangles out of 316,000 and zero draws. Grazing views and the oblique photo saw no saving. It is unlikely to warrant another pass over the wall list and an extra layer exception. Keep only the physical jamb test unless subsequent measurements show a stronger case.
