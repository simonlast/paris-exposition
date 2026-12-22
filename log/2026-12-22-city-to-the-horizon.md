# The city runs to the horizon, under a roof each

22 December 2026 · River and city

Simon, on release 8: the south end stops abruptly and turns into a gray mass, and the streets of Paris seen from above do not look great. Later: it should be a little hazier from the top, as if really flying.

## Worked
- The gray mass had three causes. The ground ended 1.35 km south, the camera drew nothing past 2.5 km, and a painted curtain of hills stood in front of the houses from 1.6 km. The survey now reaches 3.3 km, then real hills follow from IGN heights, out to 19 km.
- Every surveyed house has its own roof, built in `tools/parisCity.py` by stepping inwards from the open sides. Slopes end against party walls, which rise above them with their chimneys. Before, deep houses had a flat gray lid.
- Trees line every street with room for them, as A-144_0047 shows. Courts hold a few trees of their own.
- Buildings and trees inside courts are drawn only above 12 m.
- Haze is a layer that thins with height (`hazeDepth` in `src/renderer/air.ts`), so a longer look through lower air is hazier. The air at eye level is as before.

## Did not work
- Roads drawn a fixed distance from every front left dark blobs in courtyards. They now stay near a surveyed street.
- Haze in the colour of the horizon turned the view straight down beige. The veil over the ground is skylight, so it is bluer and dimmer.

## Open
- The haze stands for a visual range of 18 km. That is an estimate: no measured summer figure for Paris in the 1920s turned up.
- Release 9 was compared with the straight-down photograph. The right bank lies 15 to 20 m too far south, the Pont des Invalides leans the wrong way, and city blocks are 5 to 10 m out in places.
