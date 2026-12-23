# The mannequins' head

`waved`, `waved-madrid`, `slick`, `knot` and `knot-suzy` are one carved woman's skull with four made faces and three ways to wear her hair. The `-small` ones have fewer points, for figures seen from afar. `../mannequin.mjs` places them, `../face.py` paints them, and `face.png` is that paint for the Ganterie, whose windows are coloured point by point.

- **Source:** full resolution scan of the plaster cast "Model of the Greek Slave" by Hiram Powers, Smithsonian American Art Museum. [3D package](https://3d-api.si.edu/content/document/3d_package:8edffe56-c358-4c3a-a61f-019f615ccef0/resources/greek-slave-plaster-cast-full_resolution-obj.zip), CC0, no conditions.
- **Made by:** `python tools/storefront/head_scan.py <the zip> <a work folder>`, about a minute a head after reading.
- **Kept from the scan:** ears and the shape of the head.
- **Faces:** `../face_shape.py` draws them after four figures Thérèse Bonney photographed about 1925 to 1927: [Siégel's head with a hat by Suzy](https://ids.si.edu/ids/deliveryService?max=1000&id=SIL-SIL-Bonney-MAN044-A) (`suzy`), [MAN030](https://ids.si.edu/ids/deliveryService?max=1000&id=SIL-SIL-Bonney-MAN030-A) (`worth`), Siégel's ["peau de pêche"](https://ids.si.edu/ids/deliveryService?max=1000&id=SIL-SIL-Bonney-MAN036-A) (`peche`) and [MAN023](https://ids.si.edu/ids/deliveryService?max=1000&id=SIL-SIL-Bonney-MAN023-A) with [MAN024](https://ids.si.edu/ids/deliveryService?max=1000&id=SIL-SIL-Bonney-MAN024-A) (`madrid`). Smithsonian Libraries, in copyright: measure and link, never publish.
- **Changed:** curls and bands beside the ears are evened out, the bun is closed over with the strands next to it, and the neck is straight and slim. Parting, finger waves and strands are carved by the script. The slick hair follows the figure in the photograph of Siégel's shop (Maciet 309-20-39).
- **Paint:** one even tone, small dark eyes, thin brows and a small dark mouth, as in those photographs. The colours are inferred, they are black and white.
- **Inferred:** which face stood in which shop. No photograph of the bridge shows one large enough to tell.

File: four counts (skin points, skin faces, hair points, hair faces), then for skin and hair the points in 1/100 mm, normals times 32,000 and faces, and for each point of the hair how far it lies from the parting and which strand passes, in 1/100 mm. Gzipped.
