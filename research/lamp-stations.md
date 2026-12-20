# Bridge lamp stations

The [Archives nationales deck plan, CP/F/12/4445/M/3, pièce 3](https://www.archives-nationales.culture.gouv.fr/archives-la-loupe/le-pont-alexandre-iii-raconte-par-les-archives) shows the bridge for the 1900 exhibition. Its two rows of ordinary lamps each have seven standards on either side of the central sculpture. Across the sculpture the lamps are three post intervals apart. Elsewhere the interval is two posts. Fitting one perspective projection along the west row in [Rol 751](../public/photos/full/751.jpg) gives a horizontal RMS of 3.9 pixels. Reducing the centre gap to two raises it to 24 pixels.

## Scale and skew

We measured the same rows on two IGN aerial views available via Géoplateforme. The 100 × 200 m Lambert 93 crop was sampled at ten pixels per metre. Starting at pixel (500, 1000), take the along-bridge direction towards the south as (−0.084, 1) and normalize. Count post positions as ±1.5, ±3.5, …, ±13.5. Fit each row separately by least squares, excluding one obscured lamp in each image.

| IGN layer | West pitch | East pitch | West centre south of east centre |
| --- | ---: | ---: | ---: |
| [THR](https://data.geopf.fr/wms-r?SERVICE=WMS&VERSION=1.3.0&REQUEST=GetMap&LAYERS=THR.ORTHOIMAGERY.ORTHOPHOTOS&STYLES=&CRS=EPSG%3A2154&BBOX=649589.01%2C6862742.68%2C649689.01%2C6862942.68&WIDTH=1000&HEIGHT=2000&FORMAT=image%2Fjpeg) | 3.65 m | 3.66 m | 4.51 m |
| [2021–23](https://data.geopf.fr/wms-r?SERVICE=WMS&VERSION=1.3.0&REQUEST=GetMap&LAYERS=ORTHOIMAGERY.ORTHOPHOTOS2021-2023&STYLES=&CRS=EPSG%3A2154&BBOX=649589.01%2C6862742.68%2C649689.01%2C6862942.68&WIDTH=1000&HEIGHT=2000&FORMAT=image%2Fjpeg) | 3.63 m | 3.64 m | 4.43 m |

A [transcription of the 1998 IOA inspection summary](https://fr.doczz.net/doc/5534719/pont-alexandre-iii-sur-la-seine-%C3%A0-paris) reports a 20 m carriageway and 40.25 m overall width. In the [2000 × 1428 plan](https://s3.fr-par.scw.cloud/an-p0-bucket/an-public/files/D%C3%A9couvrir/Archives%20%C3%A0%20la%20loupe/Pont%20Alexandre%20III/visuel_pont_alexandreIII.3.jpg?VersionId=1780578787588331), the carriageway spans 218–219 pixels perpendicular to the axis and the railing lines span 439–440. The ratio suggests about 40.2 m between rows. The exact positions of the coping edges and lamp bases remain uncertain. Independently scaling the plan along the bridge by the observed post pitch gives a 4.43 m stagger.

## Geometry trial

Test a post pitch of **3.64 m**, with west row centre at z **+2.23 m** and east at **−2.23 m**. Keep the [107 m structural span](https://www.afgc.asso.fr/history-heritage/pont-alexandre-iii-a-paris/) as a separate control. The observed pitch has a spread of about 3 cm and is sensitive to source resolution. Neither the transverse width nor the plan fixes the exact end returns.

With existing cameras held fixed, the trial reduced ordinary lamp column RMS from 160 to 46 pixels in Rol, while [A73764X](../public/photos/full/A73764X.jpg) rose from 17 to 75 pixels. Refitting the lenses with alternating lamps and pylon controls left the other lamp columns within 3.8 and 1.3 pixels RMS respectively. The southwest candelabrum still projected 262 pixels too high in Rol. A [modern southwest view](https://commons.wikimedia.org/wiki/File:Pont_Alexandre-III_Paris,_France_-_panoramio_(12).jpg) also disagreed on its height. Resolve the footing, return and lamp heights together before adopting a new camera or scaling the bronze.
