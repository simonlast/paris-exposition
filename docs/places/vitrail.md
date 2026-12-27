# Pavillon du Vitrail

Plot 53, on posts over the low quay east of the Pont Alexandre III: a dark hall where the makers of stained glass hung their windows with the daylight behind them. The museum's captions call it the Galerie des Vitraux.

## Evidence

- **Plan.** Plan V of the official report (plate 0022, 1:400): two arms entered from the Quai d'Orsay by footbridges, and a hall with folded walls between them. The wall lines in `src/places/vitrail/plan.ts` are read off it to about 10 cm. The whole stands 1 m further from the street than the plan says, so that it meets our street wall.
- **Outside.** A-144_0025 and A-144_0029 of 24 May 1925 show it from the street side and from the river: large lights under two rows of five small panes, a roof of rough boards, posts on the quay. The heights come from both by a flat fit and are good to about 0.7 m. The windows were not yet hung that day.
- **Inside.** 27 Albert-Kahn colour plates of the windows, September and October 1925. They show a lining of blackened leaded panes, about 12.7 by 20.6 cm, iron bars, lit cloth below the glass and cards pinned on it. No plate shows the floor, the ceiling, the doors or two walls at once, so those are plain guesses.

Two captions differ on La Pêche. Commons says the gallery of the Cour des Métiers, for the dining room of a French embassy. The museum's own caption says Galerie des Vitraux. Its dark squares, bars and lit cloth are those of the other windows here, so it hangs here.

The four comparison cameras in `src/places/vitrail/survey.ts` were solved from the corners of the glass. With the museum's usual lens all four stand 5.2 to 5.5 m from the wall at chest height, which fits the hall and supports the sizes given to the windows.

## Which windows may be shown

Only the work of makers who died before 1956, at least 70 years ago.

| Window                          | Plates                             | Makers                                                       | State        |
| ------------------------------- | ---------------------------------- | ------------------------------------------------------------ | ------------ |
| La Pêche                        | A47240S, A47241S                   | Jacques Gruber, 1870 to 1936                                 | Hung         |
| L'Assomption                    | A47218S, A47219S, A47238S, A47239S | Jacques Gruber                                               | Hung         |
| La Mer                          | A47226S to A47229S                 | Léon-Paul Fargue, died 1947, with Georges Bastard, died 1939 | Hung         |
| Titania                         | A47232S, A47233S                   | Émile and Henri-Charles Tournel, died 1935 and 1942          | Hung         |
| The Calvary and the Last Supper | A47204S, A47205S                   | Signed M. Damon, formerly the house of Louis-Jacques Galland | Dates needed |
| Three windows of fruit          | A47230S, A47231S                   | Schneider, after L. Woog                                     | Dates needed |
| St George                       | A47202S, A47203S                   | Marcel Imbs and A. Gerrer                                    | Dates needed |
| L'Apocalypse                    | A47179, A47221                     | J.-K. Ray and A. Chanson                                     | Dates needed |
| L'Adoration des mages           | A47178, A47220                     | Barillet's workshop. Le Chevallier died in 1987              | Leave out    |
| Paysans normands                | A47180, A47234S, A47235S           | Raphaël Lardeur, died 1967                                   | Leave out    |
| Small windows                   | A47236S, A47237S                   | Hébert-Stevens, Peugniez and Rinuy. Peugniez died in 1987    | Leave out    |

Galland lived from 1855 to 1922 and Alfred Damon took over his workshop at 13 rue Verniquet. One inventory guesses that M. Damon is Marthe Damon, without dates. The glass dealer Louis Damon is someone else. No dates were found for Imbs, Gerrer, Ray, Chanson, Schneider or Woog, so their windows stay plain leaded glass.

## How it works

- `tools/vitrail.py` copies the windows, draws the lining and the floor, and traces the light of the hall into three small pictures. Run its `light` step after moving a window or changing the walking sun.
- The windows, the lit cloth, the two doorways and the sun through the glass are the only lights. Nothing is added, so a corner that none of them reaches is nearly black, as beside the glass on the plates. All of it is in the tones of the plate, on one scale with the glass (`DIM` in the tool, `strength` in `gallery.ts`).
- The boards and the blackened glass mirror the windows as soft patches of their mean tone. The folds of the wall hide them where they should.
- The hall is lit only by those pictures. It has no share in the probes of the site, whose steps of 1.7 m would let daylight through its walls, and no haze.
- Eight windows of plain leaded glass keep the places of the works that may not be shown yet. They are ours, not copies.
- Which wall held which window is not recorded. La Pêche has one that the evening sun reaches, so its colours fall on the floor.
- The scale of a window rests on the museum's usual lens and the depth of the hall. La Pêche is then 1.9 by 3.39 m. The others follow from the same lens at about the same distance.
- The iron bars are traced on the plates and are real round bars. Those of La Pêche carry on across the lining, as its plate shows once it is brightened. No other plate shows that.
- The glass changes a little as you walk, because each pane leans its own way in its lead. From the place of the camera it is the plate. The lean is ours.
- The foot of the palm card, below the edge of the plate, is ours. So are the weave and the hem of the cloth.

- The panes of the lining take a little more or less light as you pass, each its own way. That is ours too.

## Open

- A critic still finds the room less convincing than the glass: joints without relief, cards nearly flush with the cloth, a floor and plain windows that no plate shows.
- The name over the doors, if there was one.
- The low quay ends in a wall 138 m from the bridge. In 1925 it ran on to the Pont de la Concorde.
