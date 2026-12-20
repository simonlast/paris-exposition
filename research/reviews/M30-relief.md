# Independent second review of the gallery reliefs

Keep R10. These marks cover the gallery surfaces seen during the turn and in three registered views only. The bridge, shop interiors and entire matched views are outside this judgment. The top mark of four requires indistinguishability at the observed resolution.

| Area | Technical / 4 | Aesthetic / 4 | Finding |
| --- | ---: | ---: | --- |
| Returning past the galley | 3.8 | 3.6 | The large patches changing between approaches have gone. Isolated edge differences remain. |
| A47154 shoulder and adjacent panel | 3.0 | 2.5 | Good pitch and curl placement. Broad soft relief changes abruptly into a comb of ridges near the sloping edge. |
| 751 shop roofs and lit rim | 3.1 | 2.8 | The pale shoulder, deep soffit and beaded shadow read correctly from afar. Interiors of the scrolls look too full and uniform near the lamp. |
| A45530 arch and soffit | 2.3 | 2.3 | Correct checker arrangement. The repeated silhouettes and their shadows differ substantially from the photographed ornament. |

## What changed

- In the 960 × 600 return diagnostic, frames 5, 10 and 15 have 4, 15 and 12 pixels differing by more than ten channel levels, with respective maxima 19, 33 and 30. At frame zero 17 still differ. Only nine matched positions were read. This tests return repeatability, leaving rapid shimmer along a single traversal and sun-map refreshes as separate questions.
- Independently comparing the decoded stock and R10 second captures with the same threshold gave 15 changed pixels in A45530, 38 in A47154, 201 in 751. Changes in Rol cluster mainly on the inclined crest behind the near lamp. None exceed the threshold in galley, across, galleryLow, the enlarged portal shoulder, adjoining shops or Rol shop roofs. The view named gallery sees a bare wall and adds no evidence. JPEG compression limits the precision of these comparisons.
- In 6f40704 only the vertical rim grids and the smaller display casts receive the transition. Position, normal and visibility move together as the projected batch error drops from 1.025 to 0.86 px. Shared corners stay fixed. The indices swap within a 0.80–0.86 px hysteresis interval. Reflections use fixed reduced indices. Three normalizes a blended normal before raster interpolation and again at the fragment, so interpolation will still differ slightly on steep facets. The shadow pass uses the active unmorphed indices. A stationary camera with successive forced shadow refreshes on both sides of the switch would isolate that risk.

## Strongest residuals

The **abrupt shoulder texture change** is the first problem to solve on the transitioned geometry. In the 1844 × 1394 A47154 shoulder pair inspect x1670–1775, y510–805 on the reconstruction. Spaced grooves start halfway through a curl. The photo has thin articulated dark strokes continuing across the change of surface. This defect survives from stock. The cheek uses slopes sampled from the repeating field while adjoining grids use triangle normals. Check the boundary with a common slope estimate limited to the hemisphere of the supporting face, then register it from a second oblique angle. Avoid retuning the whole facade. In grayscale with a two-pixel Gaussian blur the interior patch at x450–655, y720–901 in the photo has a 5th–95th percentile range of 130–174. At the same patch offset 912 px in the reconstruction the range is 124–160 in both versions. The modeled relief has less local separation and more diffuse troughs, with film grain and exposure confounding direct comparisons.

The **largest historical mismatch** lies outside the changed geometry. A45530 native x1050–1290, y340–580 shows rounded hollow flowers and angular pale branches spanning overlapping, differently shaded leaves. A47154 x2030–2360, y170–685 independently shows the deep layered infill. The model repeats a flat starburst spray over a large empty dark square. Model one evidenced tile with that overlapping structure before changing any global lighting. In 751 x6460–7430, y1330–2150 the lamp and deep shadow obscure the soffit, so use Rol for silhouette and shadow direction only.

## Registered recheck

Checked the assembled 751, A45530 and A47154 from the M30 registered export. Against the R10 trial both A47154 images and 751 shop roofs are pixel-identical after JPEG decode. A45530 full has zero changes above ten levels, and its enlarged facade has 140, 134 near the lower shop. The Rol full frame has 590, distributed between foreground rail, bridge and distant architecture with some near the lamp. Its lit crest and shadow shape remain coherent at native output size. No new blocker and no grade change. The frame differences compare builds and cannot isolate cause.
