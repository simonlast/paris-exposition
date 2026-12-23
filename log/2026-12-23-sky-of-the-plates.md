# The sky of the photographs

23 December 2026 · Views out of the fair, then the sky

Judges found the photo views under an empty white or lilac sky. Eighty plates that show the sky were laid side by side.

## Worked
- **What the plates show.** Most were taken in the sun, under a pale sky that is palest at the horizon and darkens evenly upwards (A45494, A46338S, A47125S). Some have soft, broken cloud (A45499S, A45505). A closed grey sky is rare.
- **Haze by degrees.** Everything above haze 0.4 used to get the closed grey scan, although those plates have sun and shadows. Now haze pales the clear scan: at 0.25 its cloud still has volume, at 0.6 a clean gradient with faint cloud is left. The grey scan comes in only between 0.76 and 0.92, a little less lilac.
- **The horizon.** Away from the sun it was beige. It is now a neutral grey, and since distance haze takes its colour from it, the two agree.
- **The walk** reads one scan where it read two for every pixel of sky.

- **Mist.** At haze 0.95 the Eiffel Tower fades to a ghost, as in A48037S (`mist` in `src/backdrop/haze.ts`). It had less haze than the Trocadéro, because clear air high up lets a tall thing stand out dark.
- **Distance under the printed sky.** The sky of a photograph is printed darker (`held`), but the haze before far things was not, so hills and towers glowed against it. Both now share `skyHeld`.

## Learned
- A sky at radiance 1 comes out white after the film. The plates' light grey of 205 to 215 needs about 0.6. A hazy photograph has an exposure of its own, so `sky.held` in `src/world.ts` takes that out again: the printed sky has one tone whatever the ground needs.
- Two changes that both darken the sky made A45492 stormy. Only `sky.held` sets its brightness, and `veil` its cloud.

## Inferred
- Which clouds stood over the fair. They are those of the walk, turned to the sun of each photograph.
