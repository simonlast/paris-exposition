# A47154 shoulder relief

Compare the central plaster as the upright meets the inclined band. The older casting had a comb of grooves cutting across the leaf at this joint. Changing the diagonal on the rising side reduces its projected crop’s median in-plane diagonal from 62.5 to 34.5 mm. The face normals reconstructed from depth then agree more closely with the interpolated normals. The improvement survives the gallery walk view. There are no additional triangles.

## Reproduce

Install Pillow and NumPy. Run `npm run compare -- --details` and pass the original-size detail pair to `python3 research/reviews/shoulder.py PATH/TO/A47154-portal-shoulder.jpg`. The script reads the reference directly from public/photos/full/A47154.jpg. It independently crops the native 2560 × 1900 scan at (1440,144), size 558 × 826, and resizes to 900 × 1332. It checks the export’s left pane against this reference, rejects duplicated or reversed panes, and measures the rendered right pane.

Three 50-pixel-wide windows begin at reconstruction x1644, x1677 and x1708 in the 1844 × 1394 pair. All start at y646, with heights 191, 117 and 117. The shared edge projects to x1695–1703 through the middle window. Values below are cheek / joint / slope in eight-bit luma.

| Input | P95 absolute horizontal step | Broad P95–P05 range after 3 px blur |
| --- | --- | --- |
| A47154 scan | 13 / 13 / 11 | 40 / 45 / 33 |
| M31 | 10 / 17 / 22 | 27 / 34 / 33 |
| M31 with 120 columns | 10 / 17 / 23 | 27 / 35 / 37 |
| M31 without direct shadows | 10 / 17 / 22 | 27 / 33 / 33 |
| M31 without contact | 4 / 6 / 8 | 16 / 19 / 17 |
| Short diagonal, 80 columns | 10 / 11 / 11 | 27 / 33 / 31 |

The checker tolerates a 40% increase over each photo step and 50% over the model’s own cheek at the joint and incline. It also requires 55% of the scan’s broad tonal span in each strip. These loose bands admit film grain, different sun and print response while rejecting both the old corrugations and a washed-out casting. The checks must hold over nine window placements offset by up to two pixels in each axis. The new slope stays at 10–11 versus 21–22.4 for M31. Run the geometry tests separately for the common vertex positions and both fold topologies.

The strongest remaining discrepancy is the much rounder, softer carving. The original has slender, sharply incised dark stems within the curl and more variation between the lobes. The cheek’s broad separation remains 27 levels versus 40 on the plate. The measured slope score cannot establish fidelity of those shapes or motion stability. A local grade of 3.4/4 for construction and 3.1/4 for appearance applies to this shoulder alone.
