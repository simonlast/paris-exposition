# The same rose in another size

28 December 2026 · Keep nearby detail loaded while turning

Whoever jumped to [[A45494]] right after the door opened saw the roses in the basin as large torn triangles for 3 s and more. They have had a rough form that reads as a rose since the 27th, in the file of outlines, and it never came.

- **Cause:** that form is found by the shape's mark, and a mark begins with the size at which the first copy stands. New planting elsewhere puts another copy first. The rose was the same, its mark was not, and a mark that fits nothing is passed over in silence.
- **How many:** of 1,178 shapes in `tools/places/looks.json.gz` 315 were lost on release 55.53, and 301 of them had only changed in size. Of the 3,620 in the lists of places it is 81 of 634. The others did change.
- **Changed:** `tools/alike.mjs` finds a shape by all other numbers of its mark, and of several takes the one nearest in size. The file of outlines and the files of places go by it. The page itself still goes by the whole mark.
- **Size:** 1.15 MB more at the very end of the file of outlines, which comes once the door is open. What comes before is the same.
- **Checked:** the tied rose was drawn alone at each step. At its coarsest it is one large triangle on a stick, with what now comes along it has its stake, leaves and heads. The file was made from a whole library here, and both roses of the basin are in it, which were lost before. The jump itself has to come from the Mac mini.
- **Open:** 553 shapes in the lists of places have really changed. Newer lists for everything made the files too large, so `tools/mendPlaces.mjs` adds only what is missing, what is missed most first, up to 3 MB a place. Tried here with older lists: all that is missed more than six times has room in the middle place.

## Afterwards: the 24 places that have a file

The Mac mini made new lists for those on release 55.53. Taken whole, the file of the middle place would grow from 27 to 50 MB. `mendPlaces.mjs` took 344 shapes from them and left the rest as it was: 28 MB in the middle, 59 instead of 58 at most, and the first picture 11.3 for 10.2 MB. The near arch of [[A45494]] is in its list now, it was in none before. The other 265 places keep their old lists.
