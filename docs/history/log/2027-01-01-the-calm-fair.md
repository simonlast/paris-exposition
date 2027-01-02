# The calm fair

_It is what everybody gets since 1 January 2027, 22:50 UTC, and its numbers are in `src/renderer/quality.ts` ([one dial](2027-01-02-one-dial.md))._

1 January 2027. Simon wants a fair that is smooth and has no bugs first, and may show less for it. `?calm` in the address, or the page calm.html, opens it. The usual fair is as it was.

- **One picture for each place.** It asks nowhere whether one moves. 1.2 million dots always, no larger sheet laid out from fewer, and each picture is made of itself alone. In a small scene 1.6 in a hundred dots changed by more than 12 levels after stopping while earlier pictures were taken in, and 1 in 10,000 without.
- **Mirrors are never old.** Each picture draws the pools and the river that it shows for just its own eye, 448 dots high for a whole view, with shapes three times as far off as in the view (`rough`). At first they took 7 of 10 to 16 ms: shapes were chosen for the height of the sheet that all mirrors share, and not for the part of it that one fills. The pictures of their surroundings from the build tore beside a pool: pillars fell into rows of dots. They stay for pools far off.
- **Windows** show the picture of the street from the build, all of it as if equally far away. Looked up by the depth of each dot it tore at every edge.
- **The eye** opens as in the usual fair. Set by the place alone, for a street in the sun, shade had a third of its light. The light in the air at a place doesn't tell it either: before a black shop front the eye opens six times as far as in the street, and the air there has two thirds of the street's light.
- **Steps left out:** the shade of corners, all that was taken from earlier pictures, the larger sheet, coarser copies of the picture. One step after the scene does the rest.
- **A short light** (`?calm=plain:0` has the full one): the sun with one shade, soft where a crown throws it, the soft light of the air, a plain gloss and the haze (`src/renderer/plainLight.ts`). In one colour all surfaces of a view took .3 to 1.8 ms and not 2.4 to 7.9, so how they are worked out is what a picture costs.
- **Its own pack.** `CALM=1` before a build records the shaders and ways to draw of the calm fair and not of the usual one.
- Its numbers stand in `src/renderer/calm.ts`. For trials others can stand in the address: `?calm=dots:1.6e6,corners:1`.

Seen here at six places, drawn in software. Its time on a card comes from the Mac mini.

The river's mirror is left out only where the street hides all water in the view (`riverBehindBank`). That is
a matter of measure, so it can't come late or blink, unlike the card's own answer, which comes some pictures
later. It used to ask of the whole river, 3 km long, whether the view holds it or not, so from a terrace at
2.4 m by the Esplanade the mirror was drawn in every picture, 5 of 9 ms, with no water in sight.

Going up, the river's mirror was sent 3.4 million triangles for 224 rows of dots, three times what the view
itself draws: it sees all that stands behind the banks, and nothing in it hides anything. Shapes three times
coarser don't help with what stands at its coarsest already. So it leaves out what is under three of its dots
(`sparse`), and far trees have plainer steps. By count, at 30 m over the entrance: 3.6 million before, 1.3 after.
The card's rule doesn't reach what three.js draws one by one, so `renderStatic` leaves small things out there by
the same measure, and the still waters of the fair, whose backs the mirrored eye would see (`userData.facesUp`).

Water gives back only what the mirrored eye sees through it, and it lies between its banks. So nothing counts
that is under the plane through that eye and the farthest water in view, or over the one through the nearest
(`betweenBanks`, handed on as `openings`). From 30 m up that is most of what stands behind the houses on a bank.
It loses nothing. Counted with the crowns as they were before calm-9: .9 million triangles for 2.8 at 30 m,
.5 for 2.5 at 60 m. See-through panes are left
out there too (`seenThrough`): four draws of them took a third of the mirror's colour.

Of 201 ways to lay colour on, 65 light tiny triangles at their corners. Each is one more way at the door and one more
draw for every group of its finish. The short light was thought to go without, but then a picture takes the card .6
to 1.2 ms longer (Mac mini, entrance, rising, flight, Moser). So they stay, `small:0` leaves them out, and those
draws now come behind all others, by way. Before, the way changed twice for every group.

Rising, the card stood still for 5 ms in every picture. The browser turns what it is handed into the card's own
commands first, 6.5 ms for a picture, and nothing was left to do meanwhile. To find out what shows now goes off as
soon as it is written and the colours after it: a picture every 16.7 ms rising at 30 m for 19, by the Mac mini.
All in one piece was tried as well and is worse: then the card waits before each picture (21 ms). `together` in
switches.ts brings the old way back for timing.

Repeated draws were meant to stand sorted by their program, but the names they were sorted by were lost when
programs came to be made ahead, so the program changed some 1,060 times a picture. Now draws of one program share
a part (`partFor` in again.ts), stand next to each other there, and the second draws for tiny triangles come behind
all others. In the test 600 draws change it at most 150 times, 1,200 before.

Where the card is the slow one, a picture was finished 36 ms after the page had begun it, and some 13 of those it
lay ready and waited. Now the calm fair begins it just early enough to lie ready 4 ms before its turn, by what the
last five took the card and the page (`until` in ahead.ts, `renderProbe.ready`, below 0 as before). If one comes
late, 4 ms more are kept in hand at once, and 2 % less with each picture after it. In the first try that hardly
faded, so one long picture a second was enough and none was younger. A card that keeps up with the screen is left
alone. Played by a made-up clock with a card of 18.5 ms and a page of 5: 28 ms and not 37 at the same pace. Begun
sooner than there is room, as tried before this, nothing was won: the card had its work in time already.

A million dots and a river without what is under six dots was tried for an hour and taken back: 95.3 for 94.8 % of
the screen's turns is not worth a softer picture. Simon, on the page with 1.2: smooth, but it looks bad. So what
time there is goes into looks now.

Simon saw upright bars and blurring in the reflections. Four things were wrong, each found by the picture beside
the full light and by leaving one thing out at a time:

- Windows showed a small picture of the street, taken from elsewhere. The three that stand largest before the eye
  now have a true mirror, drawn for every picture, and share 300,000 dots (`panes`, 0 as before). Smaller ones keep
  the street and fade over, also where the third and fourth change places.
- The bars were polished black columns. They took the sky for open all the way down. What is smoother than .55 now
  asks the traced light what stands on the side it mirrors (`polish`, 0 as before). In the gallery that looks like
  the full light.
- Carvings in the shade were flat, all statues of the fair: the light traced ahead was laid over the picture each
  one has of its own hollows. One factor, no switch, as it reads nothing new.
- The river's mirror took shapes three times too rough, so posts were missing (`river`, 3 as before).

The river's mirror keeps what it draws with, however long no water is in view. Set up anew it took the page 45 to
75 ms in one picture, just as somebody rose; in a container later rises fell to 22 ms. It was drawn once behind the
door as well, for the first rise, but on the Mac mini that won nothing and cost half a second. Taken out.

Seen on the Mac mini, Simon's spot was mended, and some things were left. The second round:

- A clear window got its own mirror only from 7 % of the view on, as in the full fair all smaller ones get theirs
  when one stops. Here it begins at 2 %. The three are chosen by what they fill within the view, one that fills less
  than an eighth of the largest gets none, and all share 200,000 dots.
- Shapes in panes and pools are as exact as in the view (`rough` 1 for 3): a hedge was a bush of leaves as large as
  hands. In return a pane leaves out what is under one of its dots, as the river does.
- Bent glass (DELZA, Weil) has a picture all round its middle, which the calm fair never took. Now a side comes
  every sixth picture within 40 m, half as large as before, and fades in.
- The short light forgot the matt half of the sky's light. Where light was traced ahead nobody sees it, but DELZA's
  front, which has its own, stood in the dark.

Only the window that stands largest before the eye has a mirror of its own, from 7 % of the view on. With three, and
from 2 % on, each drew the street once more: 3.9 ms of the card's time in the flight to the bridge and 5.4 on landing,
and 81 of 100 turns of the screen brought a new picture where 92 had.
