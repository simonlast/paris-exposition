# Pomone garden · east stair and gallery

## Photographic evidence

[A45587S, Roger Dumas, 22 June 1925](../public/photos/full/A45587S.jpg) shows five bright tread edges, sloping borders, a railing and two planted urns flanking the top of the stair. A third urn stands farther left. A low rectangular plinth is visible under the nearer left urn. Behind them the gallery has recessed openings, narrow grids on the piers and repeated beaded curves across a dark band. [Musée départemental Albert-Kahn](https://collections.albert-kahn.hauts-de-seine.fr/document/l-exposition-des-arts-decoratifs-au-bon-marche-pavillon-pomone/617a7a42cf8b8968b337a3b6), Département des Hauts-de-Seine, [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/).

[A47096S, Auguste Léon, 24 September 1925](../public/photos/full/A47096S.jpg) looks across the garden from the Pavillon du Gant. The stair, flanking urns and gallery repeat at right. Use it to check their arrangement. The foreground pavilion still obstructs a reliable match from this position in the model. [Musée départemental Albert-Kahn](https://collections.albert-kahn.hauts-de-seine.fr/document/l-exposition-des-arts-decoratifs-pavillon-du-gant-grenoble-sur-l-esplanade-des-invalides/617a7a42cf8b8968b337a517), [CC0](https://creativecommons.org/publicdomain/zero/1.0/).

## Registration

On the full 2560 × 1900 June scan, the bright stair bands at x = 1650 fall near rows 1687, 1655, 1626, 1600 and 1568 from bottom to top. The three rim centres read approximately (1378, 1363), (1598, 1347) and (2183, 1310), measured from the top left. The visible bodies span about 116, 156 and 234 pixels. The railing partly conceals the first.

[The projection test](../tests/garden.test.mjs) uses the [registered camera](../src/matches.ts) and the built instances. It checks the five bands separately and measures ten landmarks at the lowest and highest step ends and the feet and rims of all three vessels. Each edge must be within 16 pixels, roughly half a tread interval. Landmark limits are 1% of plate width RMS and 1.5% maximum. The ends partly disappear behind the borders. These checks measure agreement with a photograph used in fitting.

The [model](../src/model.ts) estimates a 5.35 m clear width, 1.40 m run and 0.634 m rise. [Walking tests](../tests/pomone.test.mjs) check the ascent, planting borders and gaps between piers. The [garden geometry](../src/pomoneGarden.ts) approximates the gallery depth, vessel profiles, planting and frieze. The photographs do not resolve the precise finishes or individual tesserae.

## The chairs, planting and covered walk

Five pale chair backs cross the low bed in the June photograph. Their approximate centres lie at x = 690, 768, 843, 914 and 985 near y = 1535. A separated chair near x = 671 shows the crossed legs in profile. The upper seats overlap at x = 1687–1800 and help distinguish the landing from the opening behind it. The [layout](../src/pomoneSeats.ts) estimates depth from these sight lines and assumes equal-sized chairs on the two levels. The upper row is less certain. Its back rails project about 30 pixels too high. The partial seat at the lower right is placed at (41.02, 136.91). The [walk test](../tests/pomone.test.mjs) now blocks x = 41, z = 122.56 because this point lies inside the raised bed already visible in the model.

From x = 2074–2290, y = 1200–1330 the largest vessel resolves several upright stems, small pale blossoms and leaves that hang past its rim. The back of the long bed rises above a low strip of flowers at x = 400–1190. The rough planting left of the apron and a single tree above the gallery cornice are approximate. The location of the crown constrains a viewing ray. Its depth and 11.71 m height are a paired estimate. Species, colour, density and exact limits of the beds remain uncertain.

Rectifying the strip at x = 1874–2468 reveals four intervals between successive pier axes. The [gallery](../src/pomoneBeds.ts) repeats a lower hoop over a pier, two beaded hoops flanking a broader ring, and a dark ribbon interrupted by that larger ring. The number of beads, tile pattern, projecting fan profiles and concealed parts at either end are interpretations. The depth of the glazing and the shapes behind the dark panes cannot be read reliably. The floor uses a half-plane estimate of diffuse sky visibility.

## The garden and the arcade view

The turf edge in [A45587S](../public/photos/full/A45587S.jpg) runs approximately from (465, 1634) to (708, 1801). At ground level the two rays reach (36.39, 124.20) and (36.94, 132.51) metres. The limit nearest the seat and the thickness of the turf remain estimates. On the right bank a low green surface leads up to a thin pale strip, with a darker red-brown planting immediately below the railing. Between (2074, 1200) and (2290, 1330) the pale heads stand above a loose upright spray, with a few stems dropping below the lip. Individual species and petal counts cannot be read from the scan.

The crown above the arcade occupies x ≈ 1670–2020. At a fixed depth, widening the crown improved the June outline and made the left edge of [A47152S](../public/photos/full/A47152S.jpg) worse. A shorter tree closer to the June camera places the crown largely behind the pavilion on the October sight line. [The test](../tests/gardenCanopy.test.mjs) compares the model canopy with six skyline patches, checks the front sight line and intersects both foliage layers with the surrounding buildings plus 40 cm for moving tips and projection beyond the wall. In the unregistered A47096S crop, a crown is also visible between the pavilion and the gallery at roughly x = 1790–1920. The identity and depth of the trees cannot be proven. The distant row behind this area and structure visible at the far left of A47152S remain provisional.

## The recessed windows

Two pale rectangular frames in A45587S occupy x = 2026–2086 and 2291–2369, y ≈ 1250–1418. A47096S at x = 2060–2480, y = 825–1175 also shows a lighter outer panel beside a darker centre. Holding pier spacing and the June camera fixed, intersect the eight corner rays with a vertical plane. At x = 54.55 m the two widths are 1.19 and 1.15 m, with centres about 1.12 and 1.26 m to the right of their bay axes. These observations motivate a common frame 1.15 m wide at 1.20 m from the middle. Neither the exact setback nor the material behind the glass is independently known. Open returns preserve daylight seen at the far end. The opposite end repeats the section by inference.

[The projection test](../tests/garden.test.mjs) measures the built frames against these same eight picks. RMS in native pixels went from 45.1 to 5.6, with a maximum of 8.2. Exposed gold lines and chair backs can bias colour measurements. After a 1.8 px Gaussian blur, the average green values inside two mostly clear rectangles (2034,1290; 39 × 102) and (2299,1266; 61 × 85) are 83 and 69 in the scan. The earlier render read 48 and 45. The revised trial reads 75 and 71. These are approximate comparisons across different lighting and photographic processes.

[The shader](../src/pomoneBeds.ts) clips the reflected ray against the pier, roof and terrace before sampling the opposite court. Each bay has an outward view at x = 51.41 m, y = 2.354 m. An initial depth lookup corrects the radiance lookup for observer motion. A 14–30 m limit reduces stretching where a nearer object ends against the skyline. Two glass interfaces contribute a fraction 2F/(1+F) of the returned light, where F is Schlick reflectance with F₀ = 0.04. A small exposure adjustment of +0.18 EV is artistic. Local shadows and ambient shelter are already present in the capture. Applying shelter to these reflections again made the glass unnaturally dark. A single capture for every bay stretched distant reflections at the ends. Re-rendering the entire court each frame gave better parallax but cost another pass. The selected approach softens nearby reflections, especially at steep angles, and freezes foliage and sky in the reflected field.

After changing the surrounding architecture, trees or lighting, rebuild with Chrome and Python 3 with NumPy and Pillow installed. The [capture tool](../tools/gardenProbe.mjs) uses the normal scene and a 4× linear-resolution offscreen pass per bay. The [packer](../tools/gardenProbe.py) combines square-root encoded colour and compressed optical depth in one 420 × 750 WebP. Keep the existing atlas available while loading the scene. The outward cameras exclude the windows themselves.

```sh
node tools/gardenProbe.mjs
node --test tests/garden.test.mjs tests/pomone.test.mjs
```

Set `PYTHON` to select a Python executable. A first argument to the capture command writes an alternate WebP for comparison. Inspect [across the terrace](https://simonlast.org/paris-exposition/#0,48.34,128.29,1.72,90,0,0,-1,explore), [under the roof](https://simonlast.org/paris-exposition/#0,52.45,129.37,1.72,65,-4,0,-1,explore) and [toward the end opening](https://simonlast.org/paris-exposition/#0,52.9,127.91,1.72,160,0,0,-1,explore). Compare side by side with A45587S and check the A47152S street view for any new obstruction.
