# The April hull at the north landing

**Keep this craft out of the shared summer scene.** [Agence Rol 100132, 21 April 1925](https://gallica.bnf.fr/ark:/12148/btv1b53145086f) shows more than 20 m of an open vessel across the river. In [Auguste Léon A73765X, 12 May](https://collections.albert-kahn.hauts-de-seine.fr/document/exposition-des-arts-decoratifs-le-port-des-champs-elysees-avec-la-peniche-delices-de-paul-poiret-le-restaurant-turc-la-corne-d-or-devant-le-grand-palais-et-le-restaurant-la-tamise-vu-depuis-le-quai-d-orsay/617a7a42cf8b8968b337dafb) stone and water show through the same projected position. Neither photograph establishes how long the boat stayed.

## Reconstruct the visible section

In [751](../../public/photos/full/751.jpg), inspect the long rounded object at x600–1227, stacked material x1250–1350, inclined pieces x1465–1518 and end rising towards the bridge at x1675. At 45 stations x160–1480 take 25-column median profiles and pick the steepest darkening below the pale stripe after Gaussian smoothing at σ 1.8 px. Fit every third station. The other 30 give 0.65 px RMS against v = 3721.09 − 0.07218u.

With the [Rol camera](rol/README.md) and water Y −8 m, place the waterline 0–15 px below that edge. The inferred side runs about 7.7–8.2° off the quay if the stripe is level. With 10 px, Z = −39.50 + 0.0348X. The trial 5 m beam clears the north coping by 2.84 m. Projected gunwale and stripe edges fit the same 45 cuts to 1.48 and 0.68 px RMS. This fit does not establish the beam, mooring, direction of travel or cargo. The model ends at the left scan margin. Its opposite side and the depth of the load are estimates.

## Check other views

- [Rol 100133](https://gallica.bnf.fr/ark:/12148/btv1b53145055r), [750 camera](rol750.md), same day. The projected section crosses the cabin roof and staging at x6191–6531, y2734–2831. Exposed upper shapes are inconclusive.
- [A73765X](../../public/photos/full/A73765X.jpg), [palace and landing fit](may-depth.md). The stack would occupy x2087–2128, y956–982. The coping and water edges at y969 and 996 continue across this region at y971 and 995. Exclude everything left of x2000 to clear the yellow parasol. Across this fit and the [landing-only fit](north.md), varying Z by ±2 m, the dry silhouette still covers about 6,700–9,200 pixels to the right. This is projected area from convex sections, before other occlusions.
- [PC26](https://www.arianamartin.com/blog/paris-expo-1925) and [A73764X](leon/README.md). The April section projects beyond x2338 in the 1500 px card and left of x−700 in the May view. The two [downstream silhouettes](invalides.md) occupy different berths.

Run from the repository root with NumPy, SciPy and Pillow. Omit `--out` for measurements alone. The optional outlines show where the section would project even behind foreground objects.

```sh
python research/bridge-survey/april-hull.py --out /tmp/april-hull
```

Rol scans courtesy BnF Gallica, public domain. Léon scans courtesy Musée départemental Albert-Kahn, Département des Hauts-de-Seine, CC0. The A.P. postcard reproduced by Ariana Martin has uncertain rights and date. The calculation uses only existing survey marks from the card.
