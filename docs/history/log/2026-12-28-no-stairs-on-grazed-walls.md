# No stairs on walls that the sun grazes

Judges saw shadows like stairs on Ruhlmann's rotunda (A45579S). Drawn without each shadow in turn: they come from
`farSun` in `src/renderer/steady.ts` alone, not from a coarse square of the map. It looks towards the sun in six leaps. On a
face that the sun only grazes these lie up to half a metre apart, and a ledge threw its shadow six times. Now it lets go of
such faces, and asks nothing there.

## Open

The black torn patches between the brackets of Italy's cornice (A47919S) come from the same step. That wall lies in shade already,
but the soft light there is so bright that the step takes it for sunlit and darkens it once more, in patches. Tried: asking the large map first
whether a spot has any sun (clean, but the whole underside turns pale), more contact shade there (hardly shows), and no limit to how
thick the thing in front may be (patches stay). The soft light under such a ledge is what is wrong, as its cells are half a metre
wide and more.
