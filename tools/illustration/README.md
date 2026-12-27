# The pavilion of L'Illustration

Run in a folder of your own that holds the two pictures, which we may link but not publish: `plate.jpg`, [the colour plate](https://www.worldfairs.info/expopavillondetails.php?expo_id=33&pavillon_id=2816), and `door.jpg`, [the print of the door](https://www.cca.qc.ca/en/search/details/collection/object/361424), 1400 pixels wide.

| Step                                                                                                                                                            | What it does                                                               |
| --------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------- |
| `flat.py`                                                                                                                                                       | Lays the side of the roof square on, as `frieze.png`                       |
| `punch.py`                                                                                                                                                      | Sets every hole of the frieze and writes `src/places/illustration/frieze.json`    |
| `../sculpture/relief.py door.jpg medal.npz --quad 509,706,857,706,857,1054,509,1054 --size 768,768 --metres 0.552 --shrink 0 --broad 0.35 --ledge 1 --fine 0.4` | Reads the folds and leaves of the medallion                                |
| `medal.py`                                                                                                                                                      | Raises the two women, whose outlines are traced by hand, under that detail |
| `../sculpture/panel.py medallion.npz public/sculpture/illustration-medallion --faces 30000 --far 1500 --back 0.002 --cut`                                       | Packs it                                                                   |
| `tone.py`                                                                                                                                                       | Darkens the ground between the leaves in the packed map, as on old bronze  |

A threshold on the plate gave ragged holes. Marking the lines of the scrolls by hand and setting even holes along them gave the work of a punch.
